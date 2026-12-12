import { memo, useEffect, useImperativeHandle, useRef, useState, forwardRef } from "react"
import { select } from "d3-selection"
import { drag } from "d3-drag"
import { geoCentroid, geoGraticule, geoOrthographic, geoPath, geoBounds, type GeoPermissibleObjects } from "d3-geo"
import { interpolate, interpolateRgb } from "d3-interpolate"
import { easeCubicInOut, easeCubicOut } from "d3-ease"
import { timer, type Timer } from "d3-timer"
import { feature } from "topojson-client"
import type { Feature, Geometry } from "geojson"
import { byIsoN, byIso3, coverColor, changeColor, NO_DATA, type Row } from "@/lib/forest"
import { useTooltip } from "./Tooltip"

export type MapMode = "2000" | "2020" | "change"
type Country = Feature<Geometry, { name: string }> & { id: string }
type Props = {
  width: number
  height: number
  mode: MapMode
  visible: Set<string>
  selected: string | null
  onSelect: (iso3: string | null) => void
}
export type GlobeHandle = {
  flyTo: (lnglat: [number, number], zoom?: number) => void
  zoomBy: (k: number) => void
  reset: () => void
}

const INITIAL_ROT: [number, number] = [60, -12]
const ZOOM_MIN = 0.85, ZOOM_MAX = 8, SPIN = 0.06, FLY_MS = 1100, COLOR_MS = 650

const fillFor = (mode: MapMode, r: Row | undefined) =>
  !r ? NO_DATA : mode === "change" ? changeColor(r.change_pp) : coverColor(mode === "2000" ? r.f2000 : r.f2020)

let worldPromise: Promise<Country[]> | null = null
const loadWorld = () =>
  (worldPromise ??= fetch("/countries-110m.json")
    .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
    .then(topo => (feature(topo, topo.objects.countries) as any).features as Country[]))

/** Zoom que encaja un país en ~45 % del lado menor de la pantalla. */
function fitZoom(f: Country) {
  const [[x0, y0], [x1, y1]] = geoBounds(f)
  const span = Math.max(x1 - x0 < 0 ? x1 - x0 + 360 : x1 - x0, (y1 - y0) * 1.4)
  return Math.max(1.2, Math.min(ZOOM_MAX, 95 / Math.max(span, 4)))
}

const GlobeViz = forwardRef<GlobeHandle, Props>(function GlobeViz({ width, height, mode, visible, selected, onSelect }, ref) {
  const svgRef = useRef<SVGSVGElement>(null)
  const redrawRef = useRef<() => void>(() => {})
  const rot = useRef<[number, number]>([...INITIAL_ROT])
  const zoom = useRef(1)
  const userActive = useRef(false)
  const onScreen = useRef(true)
  const fly = useRef<Timer | null>(null)
  const [world, setWorld] = useState<Country[] | null>(null)
  const [error, setError] = useState(false)
  const { show, hide } = useTooltip()
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  useEffect(() => { loadWorld().then(setWorld, () => setError(true)) }, [])

  const animateTo = (to: [number, number], toZoom: number) => {
    fly.current?.stop()
    userActive.current = true
    const ir = interpolate(rot.current, to), iz = interpolate(zoom.current, toZoom)
    fly.current = timer(el => {
      const k = easeCubicInOut(Math.min(1, el / FLY_MS))
      rot.current = ir(k) as [number, number]
      zoom.current = iz(k)
      redrawRef.current()
      if (k >= 1) fly.current?.stop()
    })
  }

  useImperativeHandle(ref, () => ({
    flyTo: ([lng, lat], z = 1.6) => animateTo([-lng, -lat], z),
    zoomBy: k => animateTo(rot.current, Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zoom.current * k))),
    reset: () => { animateTo([...INITIAL_ROT], 1); setTimeout(() => { userActive.current = false }, FLY_MS) },
  }), [])

  // Construcción del SVG: solo cuando cambian los datos o el tamaño.
  useEffect(() => {
    const el = svgRef.current
    if (!world || !el || width <= 0 || height <= 0) return
    const svg = select(el)
    svg.selectAll("*").remove()
    const R = Math.min(width, height) * 0.44
    const cx = width / 2, cy = height / 2
    const proj = geoOrthographic().translate([cx, cy]).clipAngle(90).precision(0.4)
    const path = geoPath(proj)

    const defs = svg.append("defs")
    const ocean = defs.append("radialGradient").attr("id", "ocean").attr("cx", "35%").attr("cy", "30%")
    ocean.append("stop").attr("offset", "0%").attr("stop-color", "#1f5a43")
    ocean.append("stop").attr("offset", "60%").attr("stop-color", "#0f2f22")
    ocean.append("stop").attr("offset", "100%").attr("stop-color", "#06150e")
    const shade = defs.append("radialGradient").attr("id", "shade").attr("cx", "30%").attr("cy", "25%")
    shade.append("stop").attr("offset", "0%").attr("stop-color", "#fff").attr("stop-opacity", 0.10)
    shade.append("stop").attr("offset", "55%").attr("stop-color", "#fff").attr("stop-opacity", 0)
    shade.append("stop").attr("offset", "100%").attr("stop-color", "#000").attr("stop-opacity", 0.28)
    const haloG = defs.append("radialGradient").attr("id", "halo")
    haloG.append("stop").attr("offset", "80%").attr("stop-color", "#7ee2a8").attr("stop-opacity", 0.22)
    haloG.append("stop").attr("offset", "100%").attr("stop-color", "#7ee2a8").attr("stop-opacity", 0)

    const halo = svg.append("circle").attr("cx", cx).attr("cy", cy).attr("fill", "url(#halo)").style("pointer-events", "none")
    const sphere = svg.append("path").datum({ type: "Sphere" } as GeoPermissibleObjects)
      .attr("fill", "url(#ocean)").on("click", () => onSelectRef.current(null))
    const grat = svg.append("path").datum(geoGraticule().step([15, 15])())
      .attr("fill", "none").attr("stroke", "#7ee2a8").attr("stroke-opacity", 0.07).style("pointer-events", "none")
    const countries = svg.append("g").selectAll<SVGPathElement, Country>("path").data(world).join("path")
      .attr("class", "country")
      .style("cursor", d => (byIsoN.has(d.id) ? "pointer" : "default"))
      .on("mouseenter", function (_e, d) {
        if (!byIsoN.has(d.id)) return
        select(this).raise().classed("is-hover", true)
      })
      .on("mousemove", (e: MouseEvent, d) => { const r = byIsoN.get(d.id); if (r) show(r, e) })
      .on("mouseleave", function () { select(this).classed("is-hover", false); hide() })
      .on("click", (e: MouseEvent, d) => {
        e.stopPropagation()
        const r = byIsoN.get(d.id)
        if (r) onSelectRef.current(r.iso3)
      })
    const gloss = svg.append("path").datum({ type: "Sphere" } as GeoPermissibleObjects)
      .attr("fill", "url(#shade)").style("pointer-events", "none")
    const rim = svg.append("path").datum({ type: "Sphere" } as GeoPermissibleObjects)
      .attr("fill", "none").attr("stroke", "#7ee2a8").attr("stroke-opacity", 0.35).style("pointer-events", "none")

    const redraw = () => {
      proj.rotate(rot.current).scale(R * zoom.current)
      sphere.attr("d", path); grat.attr("d", path); countries.attr("d", path)
      gloss.attr("d", path); rim.attr("d", path)
      halo.attr("r", R * zoom.current * 1.12)
    }
    redrawRef.current = redraw
    redraw()

    svg.call(
      drag<SVGSVGElement, unknown>()
        .on("start", () => { fly.current?.stop(); userActive.current = true; hide(); svg.classed("dragging", true) })
        .on("drag", e => {
          const k = 0.3 / zoom.current
          rot.current = [rot.current[0] + e.dx * k, Math.max(-85, Math.min(85, rot.current[1] - e.dy * k))]
          redraw()
        })
        .on("end", () => svg.classed("dragging", false)),
    )
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      fly.current?.stop()
      zoom.current = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zoom.current * Math.exp(-e.deltaY * 0.0015)))
      userActive.current = true
      redraw()
    }
    el.addEventListener("wheel", onWheel, { passive: false })

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const io = new IntersectionObserver(([e]) => { onScreen.current = e.isIntersecting })
    io.observe(el)
    const spin = timer(() => {
      if (userActive.current || reduce || !onScreen.current) return
      rot.current = [rot.current[0] + SPIN, rot.current[1]]
      redraw()
    })
    return () => {
      spin.stop(); io.disconnect()
      el.removeEventListener("wheel", onWheel)
      svg.on(".drag", null)
    }
  }, [world, width, height, show, hide])

  // Color con transición suave al cambiar de año o de métrica.
  const firstPaint = useRef(true)
  useEffect(() => {
    if (!svgRef.current || !world) return
    const paths = select(svgRef.current).selectAll<SVGPathElement, Country>("path.country")
    const targets = paths.nodes().map(n => fillFor(mode, byIsoN.get((select(n).datum() as Country).id)))
    if (firstPaint.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      paths.attr("fill", (_d, i) => targets[i])
      firstPaint.current = false
      return
    }
    const from = paths.nodes().map(n => n.getAttribute("fill") ?? NO_DATA)
    const ips = from.map((c, i) => interpolateRgb(c, targets[i]))
    const t = timer(el => {
      const k = easeCubicOut(Math.min(1, el / COLOR_MS))
      paths.attr("fill", (_d, i) => ips[i](k))
      if (k >= 1) t.stop()
    })
    return () => t.stop()
  }, [world, width, height, mode])

  // Filtro y selección.
  useEffect(() => {
    if (!svgRef.current || !world) return
    select(svgRef.current).selectAll<SVGPathElement, Country>("path.country")
      .each(function (d) {
        const r = byIsoN.get(d.id)
        const isSel = !!r && r.iso3 === selected
        select(this)
          .classed("is-dim", !!r && !visible.has(r.iso3))
          .classed("is-selected", isSel)
        if (isSel) select(this).raise()
      })
  }, [world, width, height, visible, selected])

  // Volar y acercarse al país seleccionado.
  useEffect(() => {
    if (!selected || !world) return
    const f = world.find(w => byIsoN.get(w.id)?.iso3 === selected)
    const r = byIso3.get(selected)
    const c = f ? geoCentroid(f) : r?.lng != null && r.lat != null ? [r.lng, r.lat] : null
    if (!c) return
    animateTo([-c[0], -c[1]], f ? fitZoom(f) : 3)
  }, [selected, world])

  // Teclado: flechas giran, +/− acercan, Esc deselecciona.
  const onKey = (e: React.KeyboardEvent) => {
    const step = 8 / zoom.current
    const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    if (moves[e.key]) {
      e.preventDefault(); userActive.current = true
      rot.current = [rot.current[0] + moves[e.key][0], Math.max(-85, Math.min(85, rot.current[1] + moves[e.key][1]))]
      redrawRef.current()
    } else if (e.key === "+" || e.key === "=") { zoom.current = Math.min(ZOOM_MAX, zoom.current * 1.2); redrawRef.current() }
    else if (e.key === "-") { zoom.current = Math.max(ZOOM_MIN, zoom.current / 1.2); redrawRef.current() }
    else if (e.key === "Escape") onSelect(null)
  }

  return (
    <>
      {error && <p className="absolute inset-0 grid place-items-center text-amber-200 text-sm">No se pudo cargar el mapa base.</p>}
      {!world && !error && <div className="absolute inset-0 grid place-items-center text-moss-300 animate-pulse">Cargando globo…</div>}
      <svg ref={svgRef} width={width} height={height} role="application" tabIndex={0} onKeyDown={onKey}
        aria-label="Globo interactivo de cobertura forestal. Arrastra o usa las flechas para girar; rueda o más y menos para acercar; Escape para deseleccionar."
        className="globe absolute inset-0 touch-none select-none focus:outline-none" />
    </>
  )
})

export default memo(GlobeViz)

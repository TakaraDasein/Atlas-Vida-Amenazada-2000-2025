import { memo, useMemo, useState } from "react"
import { max } from "d3-array"
import { scaleLinear, scaleLog, scaleSqrt } from "d3-scale"
import { type Row, nameEs, changeColor, regionByKey, fmtPP, maxKm2, FOREST_LAST } from "@/lib/forest"
import { DRIVERS, gfw, lpi, indicatorById, type IndicatorId } from "@/lib/indicators"
import { EMITTER_SECTORS, emitters, type Emitter, type EmitterSector } from "@/lib/emitters"
import { useTooltip } from "./Tooltip"

type ChartProps = { data: Row[]; selected: string | null; onSelect: (iso3: string) => void; width: number }

/** Barras divergentes: los N países con más pérdida y más ganancia, en puntos porcentuales. */
export const RankingChart = memo(function RankingChart({ data, selected, onSelect, width }: ChartProps) {
  const { show, hide } = useTooltip()
  const N = 10
  const items = useMemo(() => {
    const s = [...data].sort((a, b) => a.change_pp - b.change_pp)
    const loss = s.filter(r => r.change_pp < 0).slice(0, N)
    const gain = s.filter(r => r.change_pp > 0).slice(-N)
    return [...loss, ...gain]
  }, [data])
  const ROW = 22, m = { t: 8, r: 54, b: 24, l: 150 }
  const h = Math.max(80, items.length * ROW + m.t + m.b)
  const ext = max(items, r => Math.abs(r.change_pp)) ?? 1
  const x = scaleLinear().domain([-ext, ext]).range([m.l, width - m.r]).nice()
  if (width <= 0) return null
  if (!items.length) return <Empty />
  return (
    <svg width={width} height={h} role="img" aria-label={`Ranking de países por cambio de cobertura forestal 2000–${FOREST_LAST}`}>
      {x.ticks(5).map(t => (
        <g key={t} transform={`translate(${x(t)},0)`}>
          <line y1={m.t} y2={h - m.b} stroke="#cfe8d6" strokeOpacity={t === 0 ? 0.5 : 0.08} />
          <text y={h - 8} textAnchor="middle" className="fill-moss-400 text-[10px] tabular-nums">{t > 0 ? `+${t}` : t}</text>
        </g>
      ))}
      {items.map((r, i) => {
        const y = m.t + i * ROW
        const x0 = x(Math.min(0, r.change_pp)), x1 = x(Math.max(0, r.change_pp))
        const sel = r.iso3 === selected
        return (
          <g key={r.iso3} className="cursor-pointer" onClick={() => onSelect(r.iso3)}
            onMouseMove={e => show(r, e)} onMouseLeave={hide} opacity={selected && !sel ? 0.55 : 1}>
            <rect x={0} y={y} width={width} height={ROW} fill="transparent" />
            <text x={m.l - 8} y={y + ROW / 2} dy="0.35em" textAnchor="end"
              className={`text-[12px] ${sel ? "fill-cream font-semibold" : "fill-moss-200"}`}>
              {truncate(nameEs(r), 20)}{r.flags.includes("no_verificado") ? " *" : ""}
            </text>
            <rect x={x0} y={y + 4} width={Math.max(1, x1 - x0)} height={ROW - 8} rx={3}
              fill={changeColor(r.change_pp)} stroke={sel ? "#fff7d6" : "none"} />
            <text x={r.change_pp < 0 ? x0 - 4 : x1 + 4} y={y + ROW / 2} dy="0.35em"
              textAnchor={r.change_pp < 0 ? "end" : "start"} className="fill-moss-300 text-[10px] tabular-nums"
              style={{ display: r.change_pp < 0 && x0 - m.l < 40 ? "none" : undefined }}>
              {fmtPP(r.change_pp)}
            </text>
          </g>
        )
      })}
    </svg>
  )
})

/** Dispersión 2000 vs último año: sobre la diagonal ganó bosque, bajo la diagonal perdió. Área = km² de bosque. */
export const ScatterChart = memo(function ScatterChart({ data, selected, onSelect, width }: ChartProps) {
  const { show, hide } = useTooltip()
  const h = Math.min(width, 380), m = { t: 12, r: 12, b: 36, l: 42 }
  const x = scaleLinear().domain([0, 100]).range([m.l, width - m.r])
  const y = scaleLinear().domain([0, 100]).range([h - m.b, m.t])
  const rr = scaleSqrt().domain([0, maxKm2]).range([2, 22])
  const sorted = useMemo(() => [...data].sort((a, b) => (b.km2Now ?? 0) - (a.km2Now ?? 0)), [data])
  if (width <= 0) return null
  if (!data.length) return <Empty />
  return (
    <svg width={width} height={h} role="img" aria-label={`Dispersión de cobertura forestal 2000 frente a ${FOREST_LAST} por país`}>
      {[0, 25, 50, 75, 100].map(t => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={m.t} y2={h - m.b} stroke="#cfe8d6" strokeOpacity={0.07} />
          <line x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} stroke="#cfe8d6" strokeOpacity={0.07} />
          <text x={x(t)} y={h - m.b + 14} textAnchor="middle" className="fill-moss-400 text-[10px]">{t}</text>
          <text x={m.l - 6} y={y(t)} dy="0.35em" textAnchor="end" className="fill-moss-400 text-[10px]">{t}</text>
        </g>
      ))}
      <line x1={x(0)} y1={y(0)} x2={x(100)} y2={y(100)} stroke="#fff7d6" strokeOpacity={0.35} strokeDasharray="4 4" />
      <text x={x(96)} y={y(99)} textAnchor="end" className="fill-moss-300 text-[10px]">sin cambio</text>
      <text x={(m.l + width - m.r) / 2} y={h - 4} textAnchor="middle" className="fill-moss-300 text-[11px]">% de bosque en 2000</text>
      <text transform={`translate(12,${(h - m.b + m.t) / 2}) rotate(-90)`} textAnchor="middle" className="fill-moss-300 text-[11px]">% en {FOREST_LAST}</text>
      {sorted.map(r => {
        const sel = r.iso3 === selected
        return (
          <circle key={r.iso3} cx={x(r.f2000)} cy={y(r.fNow)} r={rr(r.km2Now ?? 0)}
            fill={regionByKey[r.region]?.color ?? "#888"} fillOpacity={sel ? 1 : 0.6}
            stroke={sel ? "#fff7d6" : "#0b1f17"} strokeWidth={sel ? 2 : 0.6}
            className="cursor-pointer" onClick={() => onSelect(r.iso3)}
            onMouseMove={e => show(r, e)} onMouseLeave={hide} />
        )
      })}
    </svg>
  )
})

const truncate = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s)
const Empty = () => <p className="text-moss-300 text-sm py-8 text-center">Ningún país cumple los filtros.</p>

const SP_KEYS = [
  { k: "mam", label: "Mamíferos", color: "#e39a5e" },
  { k: "bir", label: "Aves", color: "#d9b44a" },
  { k: "fsh", label: "Peces", color: "#4fb3d9" },
] as const

/** Barras apiladas de fauna amenazada (mamíferos, aves, peces) con las plantas como columna aparte. */
export const SpeciesChart = memo(function SpeciesChart({ data, selected, onSelect, width }: ChartProps) {
  const { show, hide } = useTooltip()
  const items = useMemo(() => data
    .filter(r => r.species)
    .map(r => ({ r, fauna: (r.species!.mam ?? 0) + (r.species!.bir ?? 0) + (r.species!.fsh ?? 0) }))
    .sort((a, b) => b.fauna - a.fauna)
    .slice(0, 15), [data])
  if (width <= 0) return null
  if (!items.length) return <Empty />
  const ROW = 24, m = { t: 26, r: 80, b: 8, l: 150 }
  const h = items.length * ROW + m.t + m.b
  const x = scaleLinear().domain([0, max(items, d => d.fauna) ?? 1]).range([m.l, width - m.r]).nice()
  return (
    <svg width={width} height={h} role="img" aria-label="Especies amenazadas por país">
      <g transform={`translate(${m.l},10)`} className="text-[10px]">
        {SP_KEYS.map((s, i) => (
          <g key={s.k} transform={`translate(${i * 82},0)`}>
            <rect width={9} height={9} y={-8} rx={2} fill={s.color} />
            <text x={13} className="fill-moss-300">{s.label}</text>
          </g>
        ))}
        <text x={width - m.l - 4} textAnchor="end" className="fill-moss-300">Plantas</text>
      </g>
      {items.map(({ r }, i) => {
        const y = m.t + i * ROW
        const sel = r.iso3 === selected
        let acc = 0
        return (
          <g key={r.iso3} className="cursor-pointer" onClick={() => onSelect(r.iso3)}
            onMouseMove={e => show(r, e)} onMouseLeave={hide} opacity={selected && !sel ? 0.55 : 1}>
            <rect x={0} y={y} width={width} height={ROW} fill="transparent" />
            <text x={m.l - 8} y={y + ROW / 2} dy="0.35em" textAnchor="end"
              className={`text-[12px] ${sel ? "fill-cream font-semibold" : "fill-moss-200"}`}>{truncate(nameEs(r), 20)}</text>
            {SP_KEYS.map(s => {
              const v = r.species![s.k] ?? 0
              const x0 = x(acc); acc += v
              return <rect key={s.k} x={x0} y={y + 5} width={Math.max(0, x(acc) - x0)} height={ROW - 10} fill={s.color} />
            })}
            <text x={x(acc) + 5} y={y + ROW / 2} dy="0.35em" className="fill-moss-300 text-[10px] tabular-nums">{acc}</text>
            <text x={width - 4} y={y + ROW / 2} dy="0.35em" textAnchor="end" className="fill-[#c58af9] text-[11px] tabular-nums">
              {r.species!.plt?.toLocaleString("es") ?? "—"}
            </text>
          </g>
        )
      })}
    </svg>
  )
})

/** Ranking de un indicador cualquiera: los N países con el valor más grave. */
export const IndicatorRanking = memo(function IndicatorRanking({ data, selected, onSelect, width, id, n = 15 }: ChartProps & { id: IndicatorId; n?: number }) {
  const { show, hide } = useTooltip()
  const ind = indicatorById[id]
  const items = useMemo(() => data
    .map(r => ({ r, v: ind.get(r) }))
    .filter((d): d is { r: Row; v: number } => d.v != null)
    .sort((a, b) => (ind.highIsWorse === false ? a.v - b.v : b.v - a.v))
    .slice(0, n), [data, ind, n])
  if (width <= 0) return null
  if (!items.length) return <Empty />
  const ROW = 22, m = { t: 4, r: 86, b: 4, l: 150 }
  const h = items.length * ROW + m.t + m.b
  const x = scaleLinear().domain([0, max(items, d => Math.abs(d.v)) ?? 1]).range([m.l, width - m.r])
  return (
    <svg width={width} height={h} role="img" aria-label={`Ranking: ${ind.title}`}>
      {items.map(({ r, v }, i) => {
        const y = m.t + i * ROW
        const sel = r.iso3 === selected
        return (
          <g key={r.iso3} className="cursor-pointer" onClick={() => onSelect(r.iso3)}
            onMouseMove={e => show(r, e)} onMouseLeave={hide} opacity={selected && !sel ? 0.55 : 1}>
            <rect x={0} y={y} width={width} height={ROW} fill="transparent" />
            <text x={m.l - 8} y={y + ROW / 2} dy="0.35em" textAnchor="end"
              className={`text-[12px] ${sel ? "fill-cream font-semibold" : "fill-moss-200"}`}>
              <tspan className="fill-moss-400 text-[10px]">{i + 1}. </tspan>{truncate(nameEs(r), 18)}
            </text>
            <rect x={m.l} y={y + 4} width={Math.max(1, x(Math.abs(v)) - m.l)} height={ROW - 8} rx={3}
              fill={ind.color(v)} stroke={sel ? "#fff7d6" : "none"} />
            <text x={x(Math.abs(v)) + 5} y={y + ROW / 2} dy="0.35em" className="fill-moss-300 text-[10px] tabular-nums">{ind.fmt(v)}</text>
          </g>
        )
      })}
    </svg>
  )
})

/** Dispersión con eje X logarítmico: responsabilidad (emisiones) frente a impacto (salud). */
export const ImpactScatter = memo(function ImpactScatter({ data, selected, onSelect, width, xId, yId }: ChartProps & { xId: IndicatorId; yId: IndicatorId }) {
  const { show, hide } = useTooltip()
  const xi = indicatorById[xId], yi = indicatorById[yId]
  const pts = useMemo(() => data
    .map(r => ({ r, x: xi.get(r), y: yi.get(r) }))
    .filter((d): d is { r: Row; x: number; y: number } => d.x != null && d.y != null && d.x > 0), [data, xi, yi])
  if (width <= 0) return null
  if (!pts.length) return <Empty />
  const h = Math.min(width * 0.7, 400), m = { t: 12, r: 14, b: 38, l: 44 }
  const x = scaleLog().domain([Math.max(0.01, Math.min(...pts.map(p => p.x))), Math.max(...pts.map(p => p.x))]).range([m.l, width - m.r]).nice()
  const y = scaleLinear().domain([0, max(pts, p => p.y) ?? 1]).range([h - m.b, m.t]).nice()
  const xt = x.ticks().filter(t => [1, 2, 5].includes(Math.round(t / Math.pow(10, Math.floor(Math.log10(t) + 1e-9)))))
  const labelled = new Set([...pts].sort((a, b) => b.y - a.y).slice(0, 4).concat([...pts].sort((a, b) => b.x - a.x).slice(0, 4)).map(p => p.r.iso3))
  return (
    <svg width={width} height={h} role="img" aria-label={`${xi.title} frente a ${yi.title}`}>
      {xt.map(t => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={m.t} y2={h - m.b} stroke="#cfe8d6" strokeOpacity={0.07} />
          <text x={x(t)} y={h - m.b + 14} textAnchor="middle" className="fill-moss-400 text-[10px] tabular-nums">{t.toLocaleString("es")}</text>
        </g>
      ))}
      {y.ticks(5).map(t => (
        <g key={t}>
          <line x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} stroke="#cfe8d6" strokeOpacity={0.07} />
          <text x={m.l - 6} y={y(t)} dy="0.35em" textAnchor="end" className="fill-moss-400 text-[10px] tabular-nums">{t}</text>
        </g>
      ))}
      <text x={(m.l + width - m.r) / 2} y={h - 4} textAnchor="middle" className="fill-moss-300 text-[11px]">{xi.title} → más responsabilidad</text>
      <text transform={`translate(12,${(h - m.b + m.t) / 2}) rotate(-90)`} textAnchor="middle" className="fill-moss-300 text-[11px]">{yi.label} → más impacto</text>
      {pts.map(({ r, x: vx, y: vy }) => {
        const sel = r.iso3 === selected
        return (
          <g key={r.iso3}>
            <circle cx={x(vx)} cy={y(vy)} r={sel ? 7 : 4.5}
              fill={regionByKey[r.region]?.color ?? "#888"} fillOpacity={sel ? 1 : 0.7}
              stroke={sel ? "#fff7d6" : "#0b1f17"} strokeWidth={sel ? 2 : 0.6}
              className="cursor-pointer" onClick={() => onSelect(r.iso3)}
              onMouseMove={e => show(r, e)} onMouseLeave={hide} />
            {(labelled.has(r.iso3) || sel) && (
              <text x={x(vx) + 7} y={y(vy)} dy="0.35em" className="fill-moss-200 text-[10px] pointer-events-none">{truncate(nameEs(r), 14)}</text>
            )}
          </g>
        )
      })}
    </svg>
  )
})

const fmtMha = (v: number) => `${(v / 1e6).toLocaleString("es", { maximumFractionDigits: 1 })} M ha`

function DriverLegend({ width }: { width: number }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-moss-300" style={{ maxWidth: width }}>
      {DRIVERS.map(d => (
        <span key={d.key} className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: d.color, outline: d.permanent ? "1px solid #fff7d6" : undefined }} />{d.label}
        </span>
      ))}
      <span className="text-moss-400">· borde claro = deforestación permanente</span>
    </div>
  )
}

/** Barras apiladas por causa: los países con más pérdida de cobertura arbórea acumulada. */
export const DriversChart = memo(function DriversChart({ data, selected, onSelect, width }: ChartProps) {
  const { show, hide } = useTooltip()
  const items = useMemo(() => data
    .map(r => { const d = gfw.drivers[r.iso3]; return { r, d, tot: d ? DRIVERS.reduce((a, k) => a + (d[k.key] ?? 0), 0) : 0 } })
    .filter(x => x.tot > 0)
    .sort((a, b) => b.tot - a.tot)
    .slice(0, 15), [data])
  if (width <= 0) return null
  if (!items.length) return <Empty />
  const ROW = 22, m = { t: 4, r: 70, b: 4, l: 150 }
  const h = items.length * ROW + m.t + m.b
  const x = scaleLinear().domain([0, items[0].tot]).range([m.l, width - m.r])
  return (
    <div>
      <DriverLegend width={width} />
      <svg width={width} height={h} className="mt-2" role="img" aria-label="Pérdida de cobertura arbórea por causa y país">
        {items.map(({ r, d, tot }, i) => {
          const y = m.t + i * ROW
          const sel = r.iso3 === selected
          let acc = 0
          return (
            <g key={r.iso3} className="cursor-pointer" onClick={() => onSelect(r.iso3)}
              onMouseMove={e => show(r, e)} onMouseLeave={hide} opacity={selected && !sel ? 0.55 : 1}>
              <rect x={0} y={y} width={width} height={ROW} fill="transparent" />
              <text x={m.l - 8} y={y + ROW / 2} dy="0.35em" textAnchor="end"
                className={`text-[12px] ${sel ? "fill-cream font-semibold" : "fill-moss-200"}`}>{truncate(nameEs(r), 20)}</text>
              {DRIVERS.map(k => {
                const v = d![k.key] ?? 0
                const x0 = x(acc); acc += v
                return <rect key={k.key} x={x0} y={y + 4} width={Math.max(0, x(acc) - x0)} height={ROW - 8} fill={k.color} />
              })}
              <text x={x(tot) + 5} y={y + ROW / 2} dy="0.35em" className="fill-moss-300 text-[10px] tabular-nums">{fmtMha(tot)}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
})

/** Pérdida mundial por año y causa (barras apiladas). El año activo se resalta y se puede elegir con clic. */
export const WorldLossChart = memo(function WorldLossChart({ width, year, onYear }: { width: number; year: number; onYear: (y: number) => void }) {
  const totals = gfw.world.loss
  if (width <= 0) return null
  const h = 260, m = { t: 10, r: 8, b: 24, l: 44 }
  const n = gfw.years.length
  const bw = (width - m.l - m.r) / n
  const y = scaleLinear().domain([0, Math.max(...totals)]).range([h - m.b, m.t]).nice()
  return (
    <div>
      <DriverLegend width={width} />
      <svg width={width} height={h} className="mt-2" role="img" aria-label="Pérdida mundial de cobertura arbórea por año y causa">
        {y.ticks(4).map(t => (
          <g key={t}>
            <line x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} stroke="#cfe8d6" strokeOpacity={0.07} />
            <text x={m.l - 6} y={y(t)} dy="0.35em" textAnchor="end" className="fill-moss-400 text-[10px] tabular-nums">{t / 1e6} M</text>
          </g>
        ))}
        {gfw.years.map((yr, i) => {
          let acc = 0
          const x0 = m.l + i * bw
          return (
            <g key={yr} className="cursor-pointer" onClick={() => onYear(yr)} opacity={yr === year ? 1 : 0.62}>
              <title>{`${yr}: ${fmtMha(totals[i])}`}</title>
              <rect x={x0} y={m.t} width={bw} height={h - m.b - m.t} fill="transparent" />
              {DRIVERS.map(k => {
                const v = gfw.world.drivers[k.key][i] ?? 0
                const y1 = y(acc); acc += v
                return <rect key={k.key} x={x0 + 1} y={y(acc)} width={Math.max(1, bw - 2)} height={Math.max(0, y1 - y(acc))} fill={k.color} />
              })}
              {((i % 4 === 0 && Math.abs(yr - year) > 1) || yr === year) && (
                <text x={x0 + bw / 2} y={h - 8} textAnchor="middle" className={`text-[10px] tabular-nums ${yr === year ? "fill-cream font-semibold" : "fill-moss-400"}`}>{yr}</text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
})

const LPI_COLORS: Record<string, string> = {
  "Mundo": "#fff7d6", "América Latina y Caribe": "#2f9e6b", "África": "#d9b44a", "Asia y Pacífico": "#3c8dbc",
  "Norteamérica": "#6fbf73", "Europa y Asia Central": "#a3c95a",
  "Agua dulce": "#4fb3d9", "Marino": "#3c6fbc", "Terrestre": "#c98f4a",
}
const LPI_GROUPS = { regiones: ["América Latina y Caribe", "África", "Asia y Pacífico", "Norteamérica", "Europa y Asia Central"], habitats: ["Agua dulce", "Terrestre", "Marino"] }

/** Living Planet Index: cuánto han caído, de media, las poblaciones de vertebrados vigiladas desde 1970. */
export const LpiChart = memo(function LpiChart({ width, group }: { width: number; group: keyof typeof LPI_GROUPS }) {
  if (width <= 0) return null
  const series = lpi.filter(l => l.label === "Mundo" || LPI_GROUPS[group].includes(l.label))
  const h = 300, m = { t: 12, r: 196, b: 24, l: 36 }
  const years = series.flatMap(l => l.points.map(p => p[0]))
  const x = scaleLinear().domain([Math.min(...years), Math.max(...years)]).range([m.l, width - m.r])
  const y = scaleLinear().domain([0, Math.max(110, ...series.flatMap(l => l.points.map(p => p[1])))]).range([h - m.b, m.t]).nice()
  // Etiquetas finales sin solaparse: se separan al menos 12 px.
  const ends = series.map(l => ({ l, v: l.points[l.points.length - 1][1] })).sort((a, b) => b.v - a.v)
  let last = -Infinity
  const labelY = new Map(ends.map(({ l, v }) => { const yy = Math.max(y(v), last + 12); last = yy; return [l.label, yy] }))
  return (
    <svg width={width} height={h} role="img" aria-label="Living Planet Index por región o hábitat, 1970 = 100">
      {y.ticks(5).concat(y.ticks(5).includes(100) ? [] : [100]).map(t => (
        <g key={t}>
          <line x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} stroke="#cfe8d6" strokeOpacity={t === 100 ? 0.3 : 0.07} strokeDasharray={t === 100 ? "4 4" : undefined} />
          <text x={m.l - 6} y={y(t)} dy="0.35em" textAnchor="end" className="fill-moss-400 text-[10px] tabular-nums">{t}</text>
        </g>
      ))}
      {x.ticks(6).map(t => <text key={t} x={x(t)} y={h - 6} textAnchor="middle" className="fill-moss-400 text-[10px] tabular-nums">{t}</text>)}
      {series.map(l => {
        const d = l.points.map(([yr, v], i) => `${i ? "L" : "M"}${x(yr).toFixed(1)},${y(v).toFixed(1)}`).join("")
        const world = l.label === "Mundo"
        const end = l.points[l.points.length - 1]
        return (
          <g key={l.label}>
            <path d={d} fill="none" stroke={LPI_COLORS[l.label] ?? "#888"} strokeWidth={world ? 3 : 1.8} strokeOpacity={world ? 1 : 0.85} />
            <circle cx={x(end[0])} cy={y(end[1])} r={3} fill={LPI_COLORS[l.label]} />
            <text x={width - m.r + 8} y={labelY.get(l.label)} dy="0.35em" className={`text-[11px] ${world ? "fill-cream font-semibold" : "fill-moss-200"}`}>
              {l.label} <tspan className="tabular-nums" fill={LPI_COLORS[l.label]}>{Math.round(end[1] - 100)} %</tspan>
            </text>
          </g>
        )
      })}
    </svg>
  )
})

/** Los mayores focos puntuales de emisión del planeta, coloreados por sector. */
export const EmittersChart = memo(function EmittersChart({ width, visible, onPick }: { width: number; visible: Set<string>; onPick: (e: Emitter) => void }) {
  const { showEmitter, hide } = useTooltip()
  const [sector, setSector] = useState<EmitterSector | null>(null)
  const items = useMemo(() => emitters.filter(e => visible.has(e.iso3) && (!sector || e.sector === sector)).sort((a, b) => b.mt - a.mt).slice(0, 20), [visible, sector])
  if (width <= 0) return null
  const ROW = 22, m = { t: 4, r: 60, b: 4, l: 230 }
  const h = items.length * ROW + m.t + m.b
  const x = scaleLinear().domain([0, items[0].mt]).range([m.l, width - m.r])
  return (
    <div>
      <div className="switcher w-fit max-w-full overflow-x-auto" role="group" aria-label="Sector">
        <button type="button" aria-pressed={!sector} onClick={() => setSector(null)} style={!sector ? { background: "#e0795b" } : undefined}>Todos</button>
        {(Object.keys(EMITTER_SECTORS) as EmitterSector[]).map(k => {
          const t = EMITTER_SECTORS[k]
          return (
            <button key={k} type="button" aria-pressed={sector === k} onClick={() => setSector(k)} style={sector === k ? { background: t.color } : undefined}>
              <t.icon className="w-3.5 h-3.5" style={sector === k ? undefined : { color: t.color }} aria-hidden />{t.label}
            </button>
          )
        })}
      </div>
      {!items.length && <Empty />}
      <svg width={width} height={h} className="mt-2" role="img" aria-label="Mayores focos de emisión">
        {items.map((e, i) => {
          const y = m.t + i * ROW
          const t = EMITTER_SECTORS[e.sector]
          return (
            <g key={e.id} className="cursor-pointer" onClick={() => onPick(e)} onMouseMove={ev => showEmitter(e, ev)} onMouseLeave={hide}>
              <rect x={0} y={y} width={width} height={ROW} fill="transparent" />
              <text x={m.l - 8} y={y + ROW / 2} dy="0.35em" textAnchor="end" className="text-[12px] fill-moss-200">
                {truncate(e.name, 30)} <tspan className="fill-moss-400 text-[10px]">{e.iso3}</tspan>
              </text>
              <rect x={m.l} y={y + 4} width={Math.max(1, x(e.mt) - m.l)} height={ROW - 8} rx={3} fill={t.color} />
              <text x={x(e.mt) + 5} y={y + ROW / 2} dy="0.35em" className="fill-moss-300 text-[10px] tabular-nums">{e.mt.toLocaleString("es", { maximumFractionDigits: 0 })} Mt</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
})

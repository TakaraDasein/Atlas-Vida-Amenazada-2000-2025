import { useCallback, useRef, useState } from "react"
import { ChevronDown, Minus, Plus, RotateCcw } from "lucide-react"
import GlobeViz, { type GlobeHandle, type MapMode } from "./GlobeViz"
import { RankingChart, ScatterChart } from "./Charts"
import { TooltipProvider } from "./Tooltip"
import FilterBar from "./sections/FilterBar"
import { CountryCard, Hint, Legend } from "./sections/SidePanel"
import { Footer, HeroText, QualityPanel, RegionCards, Sources } from "./sections/StaticSections"
import { byIso3, regionCenter, type RegionKey } from "@/lib/forest"
import { useFilters } from "@/lib/useFilters"
import { useSize, useWidth } from "@/lib/useWidth"

export default function ForestDensityApp() {
  const [mode, setMode] = useState<MapMode>("2020")
  const [selected, setSelected] = useState<string | null>(null)
  const f = useFilters()
  const globe = useRef<GlobeHandle>(null)
  const [stageRef, stage] = useSize<HTMLElement>()
  const [rankRef, rankW] = useWidth<HTMLDivElement>()
  const [scatRef, scatW] = useWidth<HTMLDivElement>()

  /** Clic sobre el país ya seleccionado lo deselecciona; `null` siempre deselecciona. */
  const onSelect = useCallback((iso3: string | null) => setSelected(s => (s === iso3 ? null : iso3)), [])
  /** Seleccionar desde fuera del globo: sube al globo y vuela al país. */
  const pick = useCallback((iso3: string) => {
    setSelected(iso3)
    document.getElementById("globo")?.scrollIntoView({ behavior: "smooth" })
  }, [])
  const close = useCallback(() => setSelected(null), [])
  const onRegion = useCallback((k: RegionKey, added: boolean) => {
    if (!added) return
    setSelected(null)
    globe.current?.flyTo(regionCenter[k], 1.5)
  }, [])
  const pickRegion = useCallback((k: RegionKey) => {
    f.onlyRegion(k)
    setSelected(null)
    document.getElementById("globo")?.scrollIntoView({ behavior: "smooth" })
    globe.current?.flyTo(regionCenter[k], 1.5)
  }, [f.onlyRegion])
  const sel = selected ? byIso3.get(selected) ?? null : null

  return (
    <TooltipProvider>
      <div className="forest-bg text-cream pb-28">
        {/* ─── Escenario: el globo ocupa toda la pantalla ─── */}
        <section id="globo" ref={stageRef} className="stage" aria-label="Globo de cobertura forestal">
          <div className="stage-glow" aria-hidden />
          <GlobeViz ref={globe} width={stage.width} height={stage.height} mode={mode}
            visible={f.visible} selected={selected} onSelect={onSelect} />

          <img src="/animals/toucan.webp" alt="" aria-hidden className="cutout absolute right-[3%] top-[6%] w-28 md:w-44 -scale-x-100 float-slow hidden sm:block" />
          <img src="/animals/jaguar.webp" alt="" aria-hidden className="cutout absolute left-[2%] bottom-[10%] w-48 md:w-72 xl:w-80 hidden md:block z-[5]" />

          <div className="stage-scrim" aria-hidden />
          <div className="absolute left-5 md:left-10 top-6 md:top-10 z-10"><HeroText /></div>

          <aside className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 z-10 w-[min(330px,calc(100%-2rem))] hidden sm:flex flex-col gap-3" aria-live="polite">
            {sel ? <CountryCard r={sel} onClose={close} /> : <Hint />}
            <Legend mode={mode} />
          </aside>

          <div className="absolute right-4 md:right-8 bottom-28 z-10 flex flex-col gap-1.5" role="group" aria-label="Controles del globo">
            <button type="button" className="ctrl has-tip tip-left" data-tip="Acercar" aria-label="Acercar" onClick={() => globe.current?.zoomBy(1.5)}><Plus className="w-4 h-4" /></button>
            <button type="button" className="ctrl has-tip tip-left" data-tip="Alejar" aria-label="Alejar" onClick={() => globe.current?.zoomBy(1 / 1.5)}><Minus className="w-4 h-4" /></button>
            <button type="button" className="ctrl has-tip tip-left" data-tip="Vista inicial" aria-label="Vista inicial" onClick={() => { setSelected(null); globe.current?.reset() }}><RotateCcw className="w-4 h-4" /></button>
          </div>

          <a href="#analisis" className="absolute left-1/2 -translate-x-1/2 bottom-24 z-10 text-moss-300 hover:text-leaf flex flex-col items-center text-[11px] gap-0.5">
            Análisis<ChevronDown className="w-4 h-4 animate-bounce" aria-hidden />
          </a>

          {/* Ficha en móvil: debajo, a ancho completo */}
          {sel && <div className="sm:hidden absolute inset-x-3 bottom-24 z-20"><CountryCard r={sel} onClose={close} /></div>}
        </section>

        <FilterBar f={f} mode={mode} setMode={setMode} onRegion={onRegion} onPick={pick} />

        <main id="analisis" className="container py-14 space-y-12">
          <section className="grid lg:grid-cols-2 gap-6">
            <div className="panel p-5">
              <h2 className="h2">Quién pierde y quién gana</h2>
              <p className="sub">Diez mayores caídas y subidas, en puntos porcentuales (pp) de superficie terrestre. Se usa pp y no % relativo porque un país con 0,1 % de bosque que pierde 0,1 aparece como −100 %.</p>
              <div ref={rankRef} className="mt-3"><RankingChart data={f.filtered} selected={selected} onSelect={pick} width={rankW} /></div>
            </div>
            <div className="panel p-5">
              <h2 className="h2">2000 frente a 2020</h2>
              <p className="sub">Cada punto es un país; el tamaño es su superficie de bosque y el color su región. Bajo la diagonal, perdió cobertura.</p>
              <div ref={scatRef} className="mt-3"><ScatterChart data={f.filtered} selected={selected} onSelect={pick} width={scatW} /></div>
            </div>
          </section>

          <RegionCards onPick={pickRegion} />
          <QualityPanel onSelect={pick} />
          <Sources />
        </main>
        <Footer />
      </div>
    </TooltipProvider>
  )
}

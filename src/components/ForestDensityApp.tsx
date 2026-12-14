import { useCallback, useMemo, useRef, useState } from "react"
import { ChevronDown, Minus, Plus, RotateCcw } from "lucide-react"
import GlobeViz, { type GlobeHandle } from "./GlobeViz"
import { DriversChart, EmittersChart, ImpactScatter, LpiChart, IndicatorRanking, RankingChart, ScatterChart, SpeciesChart, WorldLossChart } from "./Charts"
import Timeline from "./Timeline"
import SiteCarousel from "./SiteCarousel"
import { TooltipProvider } from "./Tooltip"
import FilterBar from "./sections/FilterBar"
import { CountryCard, Hint, Legend } from "./sections/SidePanel"
import { Footer, HeroText, QualityPanel, RegionCards, Sources } from "./sections/StaticSections"
import { byIso3, nameEs, regionCenter, FOREST_LAST, type RegionKey } from "@/lib/forest"
import { sites, sitesByIso3, type SiteType } from "@/lib/sites"
import { emitters, emittersMeta, type Emitter } from "@/lib/emitters"
import { spills, type Spill } from "@/lib/spills"
import SpillsSection from "./sections/SpillsSection"
import AnalysisSection from "./sections/AnalysisSection"
import { useFilters } from "@/lib/useFilters"
import { useSize, useWidth } from "@/lib/useWidth"
import { GFW_LAST, axisByKey, indicatorById, indicatorsOf, type AxisKey, type IndicatorId } from "@/lib/indicators"

export default function ForestDensityApp() {
  const [mode, setMode] = useState<IndicatorId>("fnow")
  const axis = indicatorById[mode].axis
  const lastByAxis = useRef<Partial<Record<AxisKey, IndicatorId>>>({})
  const pickMode = useCallback((m: IndicatorId) => { lastByAxis.current[indicatorById[m].axis] = m; setMode(m) }, [])
  const setAxis = useCallback((a: AxisKey) => setMode(lastByAxis.current[a] ?? indicatorsOf(a)[0].id), [])
  const [year, setYear] = useState(GFW_LAST)
  const hasSeries = !!indicatorById[mode].series
  const [emitId, setEmitId] = useState<IndicatorId>("co2_total")
  const [healthId, setHealthId] = useState<IndicatorId>("mort_air")
  const [selected, setSelected] = useState<string | null>(null)
  const f = useFilters()
  const globe = useRef<GlobeHandle>(null)
  const [stageRef, stage] = useSize<HTMLElement>()
  const [rankRef, rankW] = useWidth<HTMLDivElement>()
  const [scatRef, scatW] = useWidth<HTMLDivElement>()
  const [specRef, specW] = useWidth<HTMLDivElement>()
  const [emitRef, emitW] = useWidth<HTMLDivElement>()
  const [healthRef, healthW] = useWidth<HTMLDivElement>()
  const [impRef, impW] = useWidth<HTMLDivElement>()
  const [drvRef, drvW] = useWidth<HTMLDivElement>()
  const [lpiRef, lpiW] = useWidth<HTMLDivElement>()
  const [lpiGroup, setLpiGroup] = useState<"regiones" | "habitats">("regiones")
  const [bioId, setBioId] = useState<IndicatorId>("rli_change")
  const [bioRef, bioW] = useWidth<HTMLDivElement>()
  const [wlRef, wlW] = useWidth<HTMLDivElement>()
  /** Elegir un año desde el gráfico de abajo pinta la pérdida anual en el globo. */
  const pickYear = useCallback((y: number) => { setYear(y); pickMode("gfw_loss") }, [pickMode])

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

  // Sitios documentados: los del país seleccionado o, si no hay, todos los que pasan los filtros.
  const [activeSite, setActiveSite] = useState<string | null>(null)
  const [siteTypes, setSiteTypes] = useState<Set<SiteType>>(() => new Set())
  const [showSites, setShowSites] = useState(true)
  const [showEmitters, setShowEmitters] = useState(false)
  const visibleEmitters = useMemo(() => emitters.filter(e => f.visible.has(e.iso3)), [f.visible])
  const [emRef, emW] = useWidth<HTMLDivElement>()
  const [showSpills, setShowSpills] = useState(false)
  const visibleSpills = useMemo(() => spills.filter(s => f.visible.has(s.iso3)), [f.visible])
  const pickSpill = useCallback((s: Spill) => {
    setShowSpills(true)
    document.getElementById("globo")?.scrollIntoView({ behavior: "smooth" })
    globe.current?.flyTo([s.lng, s.lat], 3.5)
  }, [])
  /** Desde el gráfico: muestra la capa, sube al globo y vuela al foco. */
  const pickEmitter = useCallback((e: Emitter) => {
    setShowEmitters(true)
    document.getElementById("globo")?.scrollIntoView({ behavior: "smooth" })
    globe.current?.flyTo([e.lng, e.lat], 3.5)
  }, [])
  const toggleType = useCallback((t: SiteType) => setSiteTypes(s => { const n = new Set(s); n.has(t) ? n.delete(t) : n.add(t); return n }), [])
  const byType = useCallback((list: typeof sites) => (siteTypes.size ? list.filter(x => siteTypes.has(x.type)) : list), [siteTypes])
  const countrySites = sel ? byType(sitesByIso3.get(sel.iso3) ?? []) : []
  const filteredSites = useMemo(
    () => byType(sites).filter(x => x.iso3.length === 0 || x.iso3.some(c => f.visible.has(c))),
    [byType, f.visible],
  )
  const carouselItems = sel && countrySites.length ? countrySites : filteredSites
  const carouselTitle = sel
    ? countrySites.length ? `Sitios en ${nameEs(sel)}` : `Sin sitios en ${nameEs(sel)} · todos`
    : "Sitios documentados"
  const onSite = useCallback((id: string) => setActiveSite(a => (a === id ? null : id)), [])

  return (
    <TooltipProvider mode={mode} year={year}>
      <div className="forest-bg text-cream pb-28">
        {/* ─── Escenario: el globo ocupa toda la pantalla ─── */}
        <section id="globo" ref={stageRef} className="stage" aria-label="Globo del atlas">
          <div className="stage-glow" aria-hidden />
          <GlobeViz ref={globe} width={stage.width} height={stage.height} mode={mode} year={year}
            visible={f.visible} selected={selected} onSelect={onSelect}
            sites={showSites ? filteredSites : []} activeSite={activeSite} onSiteSelect={onSite}
            emitters={showEmitters ? visibleEmitters : []} spills={showSpills ? visibleSpills : []} />

          <img src="/animals/toucan.webp" alt="" aria-hidden className="cutout absolute right-8 top-20 w-28 md:w-32 -scale-x-100 float-slow hidden sm:block" />

          <div className="stage-scrim" aria-hidden />
          <div className="absolute left-4 md:left-8 top-5 bottom-24 z-10 w-[min(340px,calc(100%-2rem))] flex flex-col gap-3">
            <HeroText axis={axis} />
            {showSites && (
              <div className="hidden sm:flex flex-1 min-h-0">
                <SiteCarousel items={carouselItems} title={carouselTitle} activeSite={activeSite}
                  onActivate={onSite} types={siteTypes} onToggleType={toggleType} />
              </div>
            )}
          </div>

          <aside className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 z-10 w-[min(330px,calc(100%-2rem))] hidden sm:flex flex-col gap-3" aria-live="polite">
            {sel ? <CountryCard r={sel} onClose={close} siteCount={(sitesByIso3.get(sel.iso3) ?? []).length} axis={axis} mode={mode} onMode={pickMode} onSpill={pickSpill} /> : <Hint axis={axis} />}
            <Legend mode={mode} year={hasSeries ? year : undefined} />
          </aside>

          {hasSeries && (
            <div className="absolute left-1/2 -translate-x-1/2 bottom-36 z-10 hidden md:block">
              <Timeline year={year} onYear={setYear} forest={mode === "fnow"} />
            </div>
          )}

          <div className="absolute left-1/2 -translate-x-1/2 z-10 bottom-[12.5rem] md:bottom-auto md:top-5 max-w-[calc(100%-1.5rem)] md:max-w-[calc(100%-46rem)] overflow-x-auto no-scrollbar">
            <div className="switcher" role="group" aria-label={`Indicadores de ${axisByKey[axis].label}`}>
              {indicatorsOf(axis).map(i => (
                <button key={i.id} type="button" aria-pressed={i.id === mode} onClick={() => pickMode(i.id)} title={i.desc}
                  style={i.id === mode ? { background: axisByKey[axis].color } : undefined}>
                  <i.icon className="w-3.5 h-3.5" aria-hidden />{i.label}
                </button>
              ))}
            </div>
          </div>

          <div className="absolute right-4 md:right-8 top-5 z-10 flex gap-1.5" role="group" aria-label="Controles del globo">
            <button type="button" className="ctrl has-tip tip-below" data-tip="Acercar" aria-label="Acercar" onClick={() => globe.current?.zoomBy(1.5)}><Plus className="w-4 h-4" /></button>
            <button type="button" className="ctrl has-tip tip-below" data-tip="Alejar" aria-label="Alejar" onClick={() => globe.current?.zoomBy(1 / 1.5)}><Minus className="w-4 h-4" /></button>
            <button type="button" className="ctrl has-tip tip-below" data-tip="Vista inicial" aria-label="Vista inicial" onClick={() => { setSelected(null); globe.current?.reset() }}><RotateCcw className="w-4 h-4" /></button>
          </div>

          <a href="#analisis" className="absolute left-1/2 -translate-x-1/2 bottom-24 z-10 text-moss-300 hover:text-leaf flex flex-col items-center text-[11px] gap-0.5">
            Análisis<ChevronDown className="w-4 h-4 animate-bounce" aria-hidden />
          </a>

          {/* Ficha en móvil: debajo, a ancho completo */}
          {sel && <div className="sm:hidden absolute inset-x-3 bottom-24 z-20"><CountryCard r={sel} onClose={close} siteCount={(sitesByIso3.get(sel.iso3) ?? []).length} axis={axis} mode={mode} onMode={pickMode} onSpill={pickSpill} /></div>}
        </section>

        <FilterBar f={f} axis={axis} setAxis={setAxis} mode={mode} onRegion={onRegion} onPick={pick} showSites={showSites} toggleSites={() => setShowSites(v => !v)}
          showEmitters={showEmitters} toggleEmitters={() => setShowEmitters(v => !v)}
          showSpills={showSpills} toggleSpills={() => setShowSpills(v => !v)} />

        <main id="analisis" className="container py-14 space-y-12">
          <AxisHeading k="bosque" />
          <section className="grid lg:grid-cols-2 gap-6">
            <div className="panel p-5">
              <h2 className="h2">Quién pierde y quién gana</h2>
              <p className="sub">Diez mayores caídas y subidas, en puntos porcentuales (pp) de superficie terrestre. Se usa pp y no % relativo porque un país con 0,1 % de bosque que pierde 0,1 aparece como −100 %.</p>
              <div ref={rankRef} className="mt-3"><RankingChart data={f.filtered} selected={selected} onSelect={pick} width={rankW} /></div>
            </div>
            <div className="panel p-5">
              <h2 className="h2">2000 frente a {FOREST_LAST}</h2>
              <p className="sub">Cada punto es un país; el tamaño es su superficie de bosque y el color su región. Bajo la diagonal, perdió cobertura.</p>
              <div ref={scatRef} className="mt-3"><ScatterChart data={f.filtered} selected={selected} onSelect={pick} width={scatW} /></div>
            </div>
          </section>

          <section className="grid lg:grid-cols-2 gap-6">
            <div className="panel p-5">
              <h2 className="h2">El mundo pierde bosque cada año</h2>
              <p className="sub">Pérdida mundial de cobertura arbórea por causa, según satélite (Global Forest Watch). Los años récord son 2016 y 2024; en 2024 los incendios causaron casi la mitad de la pérdida. Clic en un año para verlo en el globo.</p>
              <div ref={wlRef} className="mt-3"><WorldLossChart width={wlW} year={year} onYear={pickYear} /></div>
            </div>
            <div className="panel p-5">
              <h2 className="h2">Por qué se pierde</h2>
              <p className="sub">Pérdida acumulada 2001–{GFW_LAST} y su causa dominante. La agricultura permanente, la minería y la urbanización son deforestación: el bosque no vuelve. Incendios, tala y cultivo itinerante pueden regenerarse.</p>
              <div ref={drvRef} className="mt-3"><DriversChart data={f.filtered} selected={selected} onSelect={pick} width={drvW} /></div>
            </div>
          </section>

          <AxisHeading k="vida" />
          <section className="grid lg:grid-cols-2 gap-6">
            <div className="panel p-5">
              <h2 className="h2">La vida silvestre se desploma</h2>
              <p className="sub">Living Planet Index: cambio medio de casi 35 000 poblaciones de vertebrados vigiladas desde 1970 (1970 = 100). No es el número de animales perdidos, sino cuánto ha caído, de media, cada población.</p>
              <div className="switcher mt-3 w-fit" role="group" aria-label="Agrupar por">
                {(["regiones", "habitats"] as const).map(g => (
                  <button key={g} type="button" aria-pressed={lpiGroup === g} onClick={() => setLpiGroup(g)}
                    style={lpiGroup === g ? { background: axisByKey.vida.color } : undefined}>{g === "regiones" ? "Regiones" : "Hábitats"}</button>
                ))}
              </div>
              <div ref={lpiRef} className="mt-3"><LpiChart width={lpiW} group={lpiGroup} /></div>
            </div>
            <div className="panel p-5">
              <h2 className="h2">Riesgo de extinción y protección</h2>
              <p className="sub">Países donde las especies se acercan más a la extinción (Red List Index) y cuánto territorio protegen frente a la meta 30×30.</p>
              <Tabs ids={["rli_change", "rli", "prot_land", "prot_marine"]} value={bioId} onChange={setBioId} />
              <div ref={bioRef} className="mt-3"><IndicatorRanking id={bioId} data={f.filtered} selected={selected} onSelect={pick} width={bioW} /></div>
            </div>
          </section>
          <section className="panel p-5">
            <h2 className="h2">Especies amenazadas por país</h2>
            <p className="sub">Los 15 países con más especies amenazadas según la Lista Roja de la UICN (en peligro crítico, en peligro o vulnerables). Barras: mamíferos, aves y peces; la columna derecha, plantas. Respeta los filtros.</p>
            <div ref={specRef} className="mt-3"><SpeciesChart data={f.filtered} selected={selected} onSelect={pick} width={specW} /></div>
          </section>

          <AxisHeading k="emisiones" />
          <section className="grid lg:grid-cols-2 gap-6">
            <div className="panel p-5">
              <h2 className="h2">Quién contamina depende de cómo se mida</h2>
              <p className="sub">El ranking cambia por completo según se cuente el total del país, lo que emite cada habitante, lo acumulado desde 1750 o lo que consume (importaciones incluidas). Ninguna medida sola cuenta la historia.</p>
              <Tabs ids={indicatorsOf("emisiones").map(i => i.id)} value={emitId} onChange={setEmitId} />
              <div ref={emitRef} className="mt-3"><IndicatorRanking id={emitId} data={f.filtered} selected={selected} onSelect={pick} width={emitW} /></div>
            </div>
            <div className="panel p-5">
              <h2 className="h2">Dónde mata la contaminación</h2>
              <p className="sub">Exposición a partículas finas y muertes atribuibles al aire contaminado y al agua insegura (OMS). Las tasas están estandarizadas por edad para comparar países.</p>
              <Tabs ids={indicatorsOf("salud").map(i => i.id)} value={healthId} onChange={setHealthId} />
              <div ref={healthRef} className="mt-3"><IndicatorRanking id={healthId} data={f.filtered} selected={selected} onSelect={pick} width={healthW} /></div>
            </div>
          </section>

          <section className="panel p-5">
            <h2 className="h2">Los mayores focos de emisión del planeta</h2>
            <p className="sub">Instalaciones y zonas que más gases de efecto invernadero emitieron en {emittersMeta.year}, según Climate TRACE (estimación por satélite e IA, en CO₂ equivalente). Los mayores son cuencas de petróleo y gas (Siberia occidental, Irán, Alberta, Irak) e incendios forestales en Canadá y Australia. Clic para verlos en el globo; también puedes activar la capa con el botón de fábrica de la barra.</p>
            <div ref={emRef} className="mt-3"><EmittersChart width={emW} visible={f.visible} onPick={pickEmitter} /></div>
          </section>

          <SpillsSection onPick={pickSpill} />

          <section className="panel p-5">
            <h2 className="h2">Responsabilidad frente a impacto</h2>
            <p className="sub">Cada punto es un país: a la derecha, los que más CO₂ emiten por habitante; arriba, donde más gente muere por el aire contaminado. Los países que más emiten no son los que más sufren: la mortalidad se concentra en países de ingresos bajos, sobre todo por el humo de cocinas de leña y carbón. Escala horizontal logarítmica.</p>
            <div ref={impRef} className="mt-3"><ImpactScatter xId="co2_pc" yId="mort_air" data={f.filtered} selected={selected} onSelect={pick} width={impW} /></div>
          </section>

          <AnalysisSection onSelect={pick} selected={selected} />

          <RegionCards onPick={pickRegion} />
          <QualityPanel onSelect={pick} />
          <Sources />
        </main>
        <Footer />
      </div>
    </TooltipProvider>
  )
}

function AxisHeading({ k }: { k: AxisKey }) {
  const a = axisByKey[k]
  return (
    <div className="flex items-center gap-3 pt-4">
      <span className="grid place-items-center w-9 h-9 rounded-full" style={{ background: `${a.color}22`, color: a.color }}><a.icon className="w-5 h-5" aria-hidden /></span>
      <div>
        <div className="text-xs uppercase tracking-widest" style={{ color: a.color }}>{a.label}</div>
        <div className="font-display text-xl text-cream">{a.question}</div>
      </div>
    </div>
  )
}

function Tabs({ ids, value, onChange }: { ids: IndicatorId[]; value: IndicatorId; onChange: (id: IndicatorId) => void }) {
  return (
    <div className="switcher mt-3 w-fit max-w-full overflow-x-auto" role="group">
      {ids.map(id => {
        const i = indicatorById[id]
        return (
          <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)} title={i.desc}
            style={id === value ? { background: axisByKey[i.axis].color } : undefined}>
            <i.icon className="w-3.5 h-3.5" aria-hidden />{i.label}
          </button>
        )
      })}
    </div>
  )
}

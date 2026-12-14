import { createContext, memo, useContext, useMemo, useRef, useState, type ReactNode } from "react"
import { AlertTriangle } from "lucide-react"
import { SITE_TYPES, siteArt, type Site } from "@/lib/sites"
import { EMITTER_SECTORS, emittersMeta, type Emitter } from "@/lib/emitters"
import { SPILL_PRODUCTS, fmtTonnes, type Spill } from "@/lib/spills"
import {
  type Row, nameEs, regionByKey, trendByKey, trendOf, fmtPct, fmtPP, fmtKm2, changeColor, FLAG_TEXT,
} from "@/lib/forest"
import { indicatorById, rankOf, textColor, type IndicatorId } from "@/lib/indicators"

type Point = { clientX: number; clientY: number }
type Actions = { show: (row: Row, e: Point) => void; showSite: (site: Site, e: Point) => void; showEmitter: (em: Emitter, e: Point) => void; showSpill: (sp: Spill, e: Point) => void; hide: () => void }

const Ctx = createContext<Actions>({ show: () => {}, showSite: () => {}, showEmitter: () => {}, showSpill: () => {}, hide: () => {} })
/** Las acciones son estables: usar el tooltip no vuelve a renderizar al componente que lo usa. */
export const useTooltip = () => useContext(Ctx)

/** Un único tooltip compartido por el globo y los gráficos. Las actualizaciones se agrupan por fotograma. */
export function TooltipProvider({ children, mode = "fnow", year = 0 }: { children: ReactNode; mode?: IndicatorId; year?: number }) {
  const [tip, setTip] = useState<({ x: number; y: number; row?: Row; site?: Site; em?: Emitter; sp?: Spill }) | null>(null)
  const frame = useRef(0)
  const actions = useMemo<Actions>(() => ({
    show: (row, { clientX, clientY }) => {
      cancelAnimationFrame(frame.current)
      frame.current = requestAnimationFrame(() => setTip({ row, x: clientX, y: clientY }))
    },
    showSite: (site, { clientX, clientY }) => {
      cancelAnimationFrame(frame.current)
      frame.current = requestAnimationFrame(() => setTip({ site, x: clientX, y: clientY }))
    },
    showEmitter: (em, { clientX, clientY }) => {
      cancelAnimationFrame(frame.current)
      frame.current = requestAnimationFrame(() => setTip({ em, x: clientX, y: clientY }))
    },
    showSpill: (sp, { clientX, clientY }) => {
      cancelAnimationFrame(frame.current)
      frame.current = requestAnimationFrame(() => setTip({ sp, x: clientX, y: clientY }))
    },
    hide: () => {
      cancelAnimationFrame(frame.current)
      setTip(null)
    },
  }), [])
  return (
    <Ctx.Provider value={actions}>
      {children}
      {tip?.row && <CountryTip row={tip.row} x={tip.x} y={tip.y} mode={mode} year={year} />}
      {tip?.site && <SiteTip site={tip.site} x={tip.x} y={tip.y} />}
      {tip?.em && <EmitterTip em={tip.em} x={tip.x} y={tip.y} />}
      {tip?.sp && <SpillTip sp={tip.sp} x={tip.x} y={tip.y} />}
    </Ctx.Provider>
  )
}

const TIP_W = 270, TIP_H = 260, OFFSET = 16

const CountryTip = memo(function CountryTip({ row, x, y, mode, year }: { row: Row; x: number; y: number; mode: IndicatorId; year: number }) {
  const ind = indicatorById[mode]
  const v = ind.series ? ind.series(row, year) : ind.get(row)
  const rk = ind.series ? null : rankOf(mode, row.iso3)
  const forestMode = ind.axis === "bosque" && mode !== "co2_luc"
  const region = regionByKey[row.region]
  const trend = trendByKey[trendOf(row)]
  const left = Math.min(x + OFFSET, window.innerWidth - TIP_W - OFFSET)
  const top = Math.min(y + OFFSET, window.innerHeight - TIP_H)
  return (
    <div role="tooltip" className="tip" style={{ left, top, width: TIP_W }}>
      <div className="flex items-center gap-2 mb-1">
        {region && <region.icon className="w-4 h-4" style={{ color: region.color }} aria-hidden />}
        <span className="font-display text-base leading-tight">{nameEs(row)}</span>
      </div>
      <div className="text-[11px] text-moss-300 mb-2">{region?.label ?? "Sin región"}</div>
      {!forestMode && (
        <div className="mb-2 pb-2 border-b border-white/10">
          <div className="text-[11px] text-moss-300">{ind.title}{ind.series ? ` · ${year}` : ""}</div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xl font-semibold tabular-nums" style={{ color: v == null ? undefined : textColor(ind.color(v)) }}>{ind.fmt(v)}</span>
            {rk && <span className="text-[11px] text-moss-300 tabular-nums">#{rk[0]} de {rk[1]}</span>}
          </div>
        </div>
      )}
      <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-sm tabular-nums">
        <dt className="text-moss-300">2000</dt><dd className="text-right">{fmtPct(row.f2000)}</dd>
        <dt className="text-moss-300">2020</dt><dd className="text-right">{fmtPct(row.f2020)}</dd>
        {row.yNow !== 2020 && <><dt className="text-moss-300">{row.yNow}</dt><dd className="text-right">{fmtPct(row.fNow)}</dd></>}
        <dt className="text-moss-300">Cambio</dt>
        <dd className="text-right font-semibold" style={{ color: changeColor(row.change_pp) }}>{fmtPP(row.change_pp)}</dd>
        {row.km2Now != null && (<>
          <dt className="text-moss-300">Bosque {row.yNow}</dt><dd className="text-right">{fmtKm2(row.km2Now)}</dd>
        </>)}
      </dl>
      <div className="mt-2 text-[11px] flex items-center gap-1" style={{ color: trend.color }}>
        <trend.icon className="w-3.5 h-3.5" aria-hidden /> {trend.label}
      </div>
      {forestMode && row.flags.length > 0 && (
        <ul className="mt-2 pt-2 border-t border-white/10 space-y-1">
          {row.flags.map(f => (
            <li key={f} className="text-[11px] text-amber-200/90 flex gap-1">
              <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" aria-hidden />{FLAG_TEXT[f]}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 text-[10px] text-moss-400">
        Fuente: {forestMode ? (row.source === "wb_fao" ? "FAO FRA vía Banco Mundial (AG.LND.FRST.ZS)" : "dato original del proyecto (sin verificar)") : `${ind.source.name}, ${ind.year}`}
      </div>
    </div>
  )
})

const SiteTip = memo(function SiteTip({ site, x, y }: { site: Site; x: number; y: number }) {
  const t = SITE_TYPES[site.type]
  const left = Math.min(x + OFFSET, window.innerWidth - TIP_W - OFFSET)
  const top = Math.min(y + OFFSET, window.innerHeight - 230)
  return (
    <div role="tooltip" className="tip overflow-hidden !p-0" style={{ left, top, width: TIP_W }}>
      {site.image
        ? <img src={site.image.src} alt="" className="w-full h-28 object-cover" />
        : <div className="h-28 grid place-items-center" style={{ background: `radial-gradient(circle at 30% 20%, ${t.color}55, transparent 70%)` }}><img src={siteArt(site.id)} alt="" className="h-24 w-24" /></div>}
      <div className="p-3 relative">
        {site.image && <img src={siteArt(site.id)} alt="" className="absolute right-2 -top-7 w-14 h-14 drop-shadow-lg" />}
        <div className="flex items-center gap-1.5 text-[11px]" style={{ color: t.color }}><t.icon className="w-3.5 h-3.5" aria-hidden />{t.label} · {site.year}</div>
        <div className="font-display text-base leading-tight mt-1">{site.name}</div>
        <div className="text-[11px] text-moss-300 mt-1">Clic para ver la ficha</div>
      </div>
    </div>
  )
})

const EmitterTip = memo(function EmitterTip({ em, x, y }: { em: Emitter; x: number; y: number }) {
  const t = EMITTER_SECTORS[em.sector]
  const left = Math.min(x + OFFSET, window.innerWidth - TIP_W - OFFSET)
  const top = Math.min(y + OFFSET, window.innerHeight - 170)
  return (
    <div role="tooltip" className="tip" style={{ left, top, width: TIP_W }}>
      <div className="flex items-center gap-1.5 text-[11px]" style={{ color: t.color }}><t.icon className="w-3.5 h-3.5" aria-hidden />{t.label} · gran emisor</div>
      <div className="font-display text-base leading-tight mt-1">{em.name}</div>
      <div className="flex items-baseline justify-between mt-2">
        <span className="text-xl font-semibold tabular-nums" style={{ color: t.color }}>{em.mt.toLocaleString("es", { maximumFractionDigits: 1 })} Mt</span>
        <span className="text-[11px] text-moss-300">CO₂e en {emittersMeta.year}</span>
      </div>
      {em.owner && <div className="text-[11px] text-moss-300 mt-1">Propietario: {em.owner}</div>}
      <div className="text-[10px] text-moss-400 mt-2">Estimación de Climate TRACE (satélite e IA)</div>
    </div>
  )
})

const SpillTip = memo(function SpillTip({ sp, x, y }: { sp: Spill; x: number; y: number }) {
  const t = SPILL_PRODUCTS[sp.product]
  const left = Math.min(x + OFFSET, window.innerWidth - TIP_W - OFFSET)
  const top = Math.min(y + OFFSET, window.innerHeight - 260)
  return (
    <div role="tooltip" className="tip" style={{ left, top, width: TIP_W }}>
      <div className="flex items-center gap-1.5 text-[11px]" style={{ color: t.color }}><t.icon className="w-3.5 h-3.5" aria-hidden />Derrame · {t.label} · {sp.date.slice(0, 4)}</div>
      <div className="font-display text-base leading-tight mt-1">{sp.name}</div>
      <div className="text-lg font-semibold tabular-nums mt-1" style={{ color: t.color }}>{fmtTonnes(sp.tonnes)}</div>
      {sp.operator && <div className="text-[11px] text-moss-300">Responsable: {sp.operator}</div>}
      {sp.legal && <div className="text-[11px] text-amber-100 mt-1.5">⚖ {sp.legal}</div>}
    </div>
  )
})

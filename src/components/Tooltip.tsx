import { createContext, memo, useContext, useMemo, useRef, useState, type ReactNode } from "react"
import { AlertTriangle } from "lucide-react"
import {
  type Row, nameEs, regionByKey, trendByKey, trendOf, fmtPct, fmtPP, fmtKm2, changeColor, FLAG_TEXT,
} from "@/lib/forest"

type Point = { clientX: number; clientY: number }
type Actions = { show: (row: Row, e: Point) => void; hide: () => void }

const Ctx = createContext<Actions>({ show: () => {}, hide: () => {} })
/** Las acciones son estables: usar el tooltip no vuelve a renderizar al componente que lo usa. */
export const useTooltip = () => useContext(Ctx)

/** Un único tooltip compartido por el globo y los gráficos. Las actualizaciones se agrupan por fotograma. */
export function TooltipProvider({ children }: { children: ReactNode }) {
  const [tip, setTip] = useState<{ row: Row; x: number; y: number } | null>(null)
  const frame = useRef(0)
  const actions = useMemo<Actions>(() => ({
    show: (row, { clientX, clientY }) => {
      cancelAnimationFrame(frame.current)
      frame.current = requestAnimationFrame(() => setTip({ row, x: clientX, y: clientY }))
    },
    hide: () => {
      cancelAnimationFrame(frame.current)
      setTip(null)
    },
  }), [])
  return (
    <Ctx.Provider value={actions}>
      {children}
      {tip && <CountryTip {...tip} />}
    </Ctx.Provider>
  )
}

const TIP_W = 270, TIP_H = 260, OFFSET = 16

const CountryTip = memo(function CountryTip({ row, x, y }: { row: Row; x: number; y: number }) {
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
      <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-sm tabular-nums">
        <dt className="text-moss-300">2000</dt><dd className="text-right">{fmtPct(row.f2000)}</dd>
        <dt className="text-moss-300">2020</dt><dd className="text-right">{fmtPct(row.f2020)}</dd>
        <dt className="text-moss-300">Cambio</dt>
        <dd className="text-right font-semibold" style={{ color: changeColor(row.change_pp) }}>{fmtPP(row.change_pp)}</dd>
        {row.km2_2020 != null && (<>
          <dt className="text-moss-300">Bosque 2020</dt><dd className="text-right">{fmtKm2(row.km2_2020)}</dd>
        </>)}
      </dl>
      <div className="mt-2 text-[11px] flex items-center gap-1" style={{ color: trend.color }}>
        <trend.icon className="w-3.5 h-3.5" aria-hidden /> {trend.label}
      </div>
      {row.flags.length > 0 && (
        <ul className="mt-2 pt-2 border-t border-white/10 space-y-1">
          {row.flags.map(f => (
            <li key={f} className="text-[11px] text-amber-200/90 flex gap-1">
              <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" aria-hidden />{FLAG_TEXT[f]}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 text-[10px] text-moss-400">
        Fuente: {row.source === "wb_fao" ? "FAO FRA vía Banco Mundial (AG.LND.FRST.ZS)" : "dato original del proyecto (sin verificar)"}
      </div>
    </div>
  )
})

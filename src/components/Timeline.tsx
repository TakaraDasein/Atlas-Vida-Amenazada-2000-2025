import { memo, useEffect, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"
import { gfw, GFW_FIRST, GFW_LAST } from "@/lib/indicators"
import { meta } from "@/lib/forest"

const STEP_MS = 900
const W_MAX = Math.max(...gfw.world.loss)

/**
 * Línea de tiempo de la pérdida anual: cada barra es la pérdida mundial de ese año.
 * Clic o arrastre en las barras para elegir año; ▶ recorre 2001–2024.
 */
function Timeline({ year, onYear, forest = false }: { year: number; onYear: (y: number) => void; forest?: boolean }) {
  const [playing, setPlaying] = useState(false)
  const yearRef = useRef(year)
  yearRef.current = year

  useEffect(() => {
    if (!playing) return
    if (yearRef.current >= GFW_LAST) onYear(GFW_FIRST)
    const id = setInterval(() => {
      const next = yearRef.current + 1
      if (next > GFW_LAST) { setPlaying(false); return }
      onYear(next)
    }, STEP_MS)
    return () => clearInterval(id)
  }, [playing, onYear])

  const fromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const t = Math.max(0, Math.min(0.9999, (e.clientX - r.left) / r.width))
    onYear(GFW_FIRST + Math.floor(t * gfw.years.length))
  }
  const worldNow = gfw.world.loss[year - GFW_FIRST]
  const ws = meta.world.series as (number | null)[]
  let wy = Math.min(year, 2000 + ws.length - 1)
  while (wy > 2000 && ws[wy - 2000] == null) wy--
  const worldForest = ws[wy - 2000] ?? null

  return (
    <div className="switcher !rounded-2xl !px-3 !py-2 gap-3 fade-in" role="group" aria-label="Línea de tiempo de pérdida de bosque">
      <button type="button" onClick={() => setPlaying(p => !p)} aria-label={playing ? "Pausar" : "Reproducir 2001–2024"}
        className="!p-2 !bg-leaf !text-[#0b1f17] hover:!bg-cream">
        {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
      </button>
      <div className="flex flex-col">
        <div className="flex items-end gap-[2px] h-8 cursor-pointer touch-none" style={{ width: gfw.years.length * 9 }}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setPlaying(false); fromPointer(e) }}
          onPointerMove={e => { if (e.buttons) fromPointer(e) }}
          role="slider" aria-label="Año" aria-valuemin={GFW_FIRST} aria-valuemax={GFW_LAST} aria-valuenow={year} tabIndex={0}
          onKeyDown={e => {
            if (e.key === "ArrowLeft") onYear(Math.max(GFW_FIRST, year - 1))
            if (e.key === "ArrowRight") onYear(Math.min(GFW_LAST, year + 1))
          }}>
          {gfw.world.loss.map((v, i) => {
            const y = GFW_FIRST + i
            return <span key={y} title={`${y}: ${(v / 1e6).toLocaleString("es", { maximumFractionDigits: 1 })} M ha en el mundo`}
              className="flex-1 rounded-sm transition-colors"
              style={{ height: `${(v / W_MAX) * 100}%`, background: y === year ? "#fff7d6" : y < year ? "#e0795b" : "rgba(207,232,214,.25)" }} />
          })}
        </div>
        <div className="flex justify-between text-[9px] text-moss-400 tabular-nums mt-0.5"><span>{GFW_FIRST}</span><span>{GFW_LAST}</span></div>
      </div>
      <div className="text-right leading-tight">
        <div className="font-display text-xl tabular-nums text-cream">{year}</div>
        <div className="text-[10px] text-moss-300 tabular-nums whitespace-nowrap">
          {forest
            ? (worldForest == null ? "bosque mundial: s. d." : `bosque mundial ${worldForest.toLocaleString("es", { maximumFractionDigits: 1 })} %${wy !== year ? ` (${wy})` : ""}`)
            : `${(worldNow / 1e6).toLocaleString("es", { maximumFractionDigits: 1 })} M ha perdidas`}
        </div>
      </div>
    </div>
  )
}
export default memo(Timeline)

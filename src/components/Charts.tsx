import { memo, useMemo } from "react"
import { max } from "d3-array"
import { scaleLinear, scaleSqrt } from "d3-scale"
import { type Row, nameEs, changeColor, regionByKey, fmtPP, maxKm2 } from "@/lib/forest"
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
    <svg width={width} height={h} role="img" aria-label="Ranking de países por cambio de cobertura forestal 2000–2020">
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

/** Dispersión 2000 vs 2020: sobre la diagonal ganó bosque, bajo la diagonal perdió. Área = km² de bosque. */
export const ScatterChart = memo(function ScatterChart({ data, selected, onSelect, width }: ChartProps) {
  const { show, hide } = useTooltip()
  const h = Math.min(width, 380), m = { t: 12, r: 12, b: 36, l: 42 }
  const x = scaleLinear().domain([0, 100]).range([m.l, width - m.r])
  const y = scaleLinear().domain([0, 100]).range([h - m.b, m.t])
  const rr = scaleSqrt().domain([0, maxKm2]).range([2, 22])
  const sorted = useMemo(() => [...data].sort((a, b) => (b.km2_2020 ?? 0) - (a.km2_2020 ?? 0)), [data])
  if (width <= 0) return null
  if (!data.length) return <Empty />
  return (
    <svg width={width} height={h} role="img" aria-label="Dispersión de cobertura forestal 2000 frente a 2020 por país">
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
      <text transform={`translate(12,${(h - m.b + m.t) / 2}) rotate(-90)`} textAnchor="middle" className="fill-moss-300 text-[11px]">% en 2020</text>
      {sorted.map(r => {
        const sel = r.iso3 === selected
        return (
          <circle key={r.iso3} cx={x(r.f2000)} cy={y(r.f2020)} r={rr(r.km2_2020 ?? 0)}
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

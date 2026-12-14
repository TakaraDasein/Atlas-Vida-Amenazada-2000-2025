import { memo, useEffect, useState } from "react"
import { AlertTriangle, Bird, Droplet, ExternalLink, Factory, Fish, Flower2, Info, MapPin, PawPrint, X } from "lucide-react"
import { type Row, regionByKey, nameEs, fmtPct, FLAG_TEXT, NO_DATA, INCOME_LABEL } from "@/lib/forest"
import { spills, SPILL_PRODUCTS, fmtTonnes, type Spill } from "@/lib/spills"
import { emitters } from "@/lib/emitters"
import { AXES, indicatorById, indicatorsOf, rankOf, textColor, type AxisKey, type IndicatorId } from "@/lib/indicators"

export function Hint({ axis }: { axis: AxisKey }) {
  const a = AXES.find(x => x.key === axis)!
  return (
    <div className="panel p-5 text-sm text-moss-200 space-y-2">
      <div className="flex items-center gap-2 text-xs" style={{ color: a.color }}><a.icon className="w-4 h-4" aria-hidden />{a.label}</div>
      <h2 className="h2 !text-lg">{a.question}</h2>
      <ul className="space-y-1.5 text-[13px]">
        <li><b className="text-cream">Pasa el cursor</b> sobre un país para ver su valor y su puesto.</li>
        <li><b className="text-cream">Haz clic</b> para abrir su ficha con los cuatro ejes.</li>
        <li>Cambia de eje en la barra inferior y de indicador arriba.</li>
        <li>Los <b className="text-cream">puntos pulsantes</b> son focos de deforestación o contaminación documentados.</li>
      </ul>
    </div>
  )
}

/** Minigráfica del % de bosque año a año (2000–último año). */
function ForestSpark({ r }: { r: Row }) {
  const pts = (r.series ?? []).map((v, i) => [2000 + i, v] as const).filter((d): d is readonly [number, number] => d[1] != null)
  if (pts.length < 3) return null
  const W = 260, H = 44, lo = Math.min(...pts.map(d => d[1])), hi = Math.max(...pts.map(d => d[1]))
  const pad = Math.max(0.5, (hi - lo) * 0.15)
  const x = (y: number) => ((y - pts[0][0]) / (pts[pts.length - 1][0] - pts[0][0])) * W
  const y = (v: number) => H - ((v - lo + pad) / (hi - lo + 2 * pad)) * H
  const d = pts.map(([a, v], i) => `${i ? "L" : "M"}${x(a).toFixed(1)},${y(v).toFixed(1)}`).join("")
  const up = pts[pts.length - 1][1] >= pts[0][1]
  const c = up ? "#4cc38a" : "#e39a5e"
  return (
    <figure className="mt-3">
      <figcaption className="flex justify-between text-[10px] text-moss-300 tabular-nums">
        <span>Bosque {pts[0][0]}: {fmtPct(pts[0][1])}</span><span>{pts[pts.length - 1][0]}: <b style={{ color: c }}>{fmtPct(pts[pts.length - 1][1])}</b></span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-11 mt-1" role="img" aria-label={`Evolución del bosque en ${nameEs(r)}`}>
        <path d={`${d}L${W},${H}L0,${H}Z`} fill={c} fillOpacity={0.12} />
        <path d={d} fill="none" stroke={c} strokeWidth={1.6} />
      </svg>
    </figure>
  )
}

/** Lo que el atlas sabe del país fuera de los indicadores: derrames, grandes emisores y sitios. */
function InCountry({ r, siteCount, onSpill }: { r: Row; siteCount: number; onSpill?: (s: Spill) => void }) {
  const sp = spills.filter(s => s.iso3 === r.iso3)
  const em = emitters.filter(e => e.iso3 === r.iso3)
  if (!sp.length && !em.length && !siteCount) return null
  const mt = em.reduce((a, e) => a + e.mt, 0)
  return (
    <div className="mt-3 pt-3 border-t border-white/10 space-y-1.5 text-xs">
      <div className="text-[11px] text-moss-300">En este país</div>
      {siteCount > 0 && <p className="flex items-center gap-1.5 text-amber-100"><MapPin className="w-3.5 h-3.5 text-amber-300" aria-hidden />{siteCount} {siteCount === 1 ? "foco documentado" : "focos documentados"} en el carrusel</p>}
      {em.length > 0 && <p className="flex items-center gap-1.5"><Factory className="w-3.5 h-3.5 text-[#ff8a5c]" aria-hidden />{em.length} de los 80 mayores emisores del planeta · {mt.toLocaleString("es", { maximumFractionDigits: 0 })} Mt CO₂e</p>}
      {sp.map(s => (
        <button key={s.id} type="button" onClick={() => onSpill?.(s)} className="w-full text-left flex items-start gap-1.5 hover:text-leaf">
          <Droplet className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: SPILL_PRODUCTS[s.product].color }} aria-hidden />
          <span>Derrame {s.date.slice(0, 4)}: {s.name} <span className="text-moss-400">· {fmtTonnes(s.tonnes)}</span></span>
        </button>
      ))}
    </div>
  )
}

export const CountryCard = memo(function CountryCard({ r, onClose, siteCount = 0, axis, mode, onMode, onSpill }:
  { r: Row; onClose: () => void; siteCount?: number; axis: AxisKey; mode: IndicatorId; onMode: (m: IndicatorId) => void; onSpill?: (s: Spill) => void }) {
  const reg = regionByKey[r.region]
  const [tab, setTab] = useState<AxisKey>(axis)
  useEffect(() => setTab(axis), [axis])
  return (
    <div className="panel p-5 relative overflow-hidden max-h-[calc(100vh-12rem)] overflow-y-auto">
      {reg?.animal && <img src={reg.animal.src} alt="" aria-hidden loading="lazy" className="cutout absolute right-10 top-3 h-14 w-auto opacity-95" />}
      <button type="button" onClick={onClose} className="absolute top-3 right-3 text-moss-300 hover:text-cream" aria-label="Cerrar ficha">
        <X className="w-4 h-4" />
      </button>
      <div className="flex items-center gap-2 text-xs" style={{ color: reg?.color }}>{reg && <reg.icon className="w-4 h-4" aria-hidden />}{reg?.label}</div>
      <h2 className="font-display text-2xl mt-1 pr-16">{nameEs(r)}</h2>
      {r.income && <div className="text-[11px] text-moss-300 mt-0.5">{INCOME_LABEL[r.income] ?? r.income} (Banco Mundial)</div>}

      <div role="tablist" aria-label="Ejes" className="flex gap-1 mt-3">
        {AXES.map(a => (
          <button key={a.key} type="button" role="tab" aria-selected={tab === a.key} onClick={() => setTab(a.key)}
            className={`flex-1 flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] transition-colors ${tab === a.key ? "bg-white/10 text-cream" : "text-moss-300 hover:bg-white/5"}`}>
            <a.icon className="w-4 h-4" style={{ color: a.color }} aria-hidden />{a.label}
          </button>
        ))}
      </div>

      <ul className="mt-3 space-y-1" role="tabpanel">
        {indicatorsOf(tab).map(ind => {
          const v = ind.get(r)
          const rk = rankOf(ind.id, r.iso3)
          const active = ind.id === mode
          return (
            <li key={ind.id}>
              <button type="button" onClick={() => onMode(ind.id)} title="Ver en el globo"
                className={`w-full text-left rounded-lg px-2.5 py-1.5 transition-colors ${active ? "bg-white/10 ring-1 ring-white/15" : "hover:bg-white/5"}`}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] text-moss-300 truncate">{ind.title}</span>
                  {rk && <span className="text-[10px] text-moss-400 tabular-nums shrink-0">#{rk[0]}/{rk[1]}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold tabular-nums" style={{ color: v == null ? undefined : textColor(ind.color(v)) }}>{ind.fmt(v)}</span>
                  {rk && <span className="flex-1 h-1 rounded-full bg-white/10 overflow-hidden" aria-hidden>
                    <span className="block h-full rounded-full" style={{ width: `${100 - ((rk[0] - 1) / rk[1]) * 100}%`, background: v == null ? NO_DATA : ind.color(v) }} />
                  </span>}
                </div>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="text-[10px] text-moss-400 mt-1.5">Puesto 1 = el caso más grave. Clic en un indicador para pintarlo en el globo.</p>

      {tab === "vida" && r.species && (
        <div className="mt-3 pt-3 border-t border-white/10">
          <div className="text-[11px] text-moss-300 mb-1.5">Por grupo (UICN, {r.species.year})</div>
          <div className="grid grid-cols-4 gap-1.5 text-center">
            <Sp icon={PawPrint} n={r.species.mam} label="Mamíferos" />
            <Sp icon={Bird} n={r.species.bir} label="Aves" />
            <Sp icon={Fish} n={r.species.fsh} label="Peces" />
            <Sp icon={Flower2} n={r.species.plt} label="Plantas" />
          </div>
        </div>
      )}
      {tab === "bosque" && <ForestSpark r={r} />}
      {tab === "bosque" && r.flags.length > 0 && (
        <ul className="mt-3 space-y-1.5 relative">
          {r.flags.map(f => (
            <li key={f} className="text-xs text-amber-200/90 flex gap-1.5"><AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden />{FLAG_TEXT[f]}</li>
          ))}
          {r.flags.includes("difiere_v0") && <li className="text-xs text-moss-300 pl-5">Original: {fmtPct(r.v0_2000)} → {fmtPct(r.v0_2020)}</li>}
        </ul>
      )}
      <InCountry r={r} siteCount={siteCount} onSpill={onSpill} />
      <a className="inline-flex items-center gap-1 text-xs text-leaf mt-3" target="_blank" rel="noreferrer"
        href={`https://data.worldbank.org/country/${r.iso2 ?? r.iso3}`}>
        Ficha del país en el Banco Mundial <ExternalLink className="w-3 h-3" aria-hidden />
      </a>
    </div>
  )
})

const Sp = ({ icon: I, n, label }: { icon: typeof Bird; n?: number; label: string }) => (
  <div className="rounded-lg bg-white/5 py-1.5 has-tip" data-tip={label}>
    <I className="w-3.5 h-3.5 mx-auto text-moss-300" aria-hidden />
    <div className="text-sm font-semibold tabular-nums mt-0.5">{n ?? "—"}</div>
    <span className="sr-only">{label}</span>
  </div>
)

export const Legend = memo(function Legend({ mode, year }: { mode: IndicatorId; year?: number }) {
  const ind = indicatorById[mode]
  return (
    <div className="panel p-4">
      <div className="text-sm font-medium mb-2 flex items-start gap-1.5">
        <span className="flex-1">{ind.title}{ind.series && year ? <b className="text-leaf tabular-nums"> · {year}</b> : null}</span>
        <span className="has-tip tip-left text-moss-300" data-tip={ind.desc} tabIndex={0} aria-label={ind.desc}><Info className="w-3.5 h-3.5 mt-0.5" /></span>
      </div>
      <div className="h-3 rounded-full" style={{ background: ind.gradient }} />
      <div className="flex justify-between text-[10px] text-moss-300 mt-1 tabular-nums">{ind.ticks.map(t => <span key={t}>{t}</span>)}</div>
      <div className="flex items-center justify-between gap-2 text-[11px] text-moss-300 mt-2">
        <span className="flex items-center gap-2 shrink-0"><span className="w-3 h-3 rounded-sm inline-block" style={{ background: NO_DATA }} />Sin datos</span>
        <a href={ind.source.url} target="_blank" rel="noreferrer" className="text-leaf hover:underline truncate">{ind.source.name}</a>
      </div>
    </div>
  )
})

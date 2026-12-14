import { memo, useState } from "react"
import { ChevronDown, ExternalLink, GraduationCap, Scale } from "lucide-react"
import { SPILL_PRODUCTS, fmtTonnes, spillRadius, spills, spillsMeta, type Spill } from "@/lib/spills"
import { researchOf } from "@/lib/research"
import { nameEs, byIso3 } from "@/lib/forest"
import { useWidth } from "@/lib/useWidth"
import { useTooltip } from "../Tooltip"

const T0 = Date.UTC(2020, 0, 1), T1 = Date.UTC(2026, 11, 31)
const country = (iso3: string) => { const r = byIso3.get(iso3); return r ? nameEs(r) : iso3 }

/** Franja temporal: cada gota es un derrame, con área proporcional al volumen. */
function Strip({ onPick, active, setActive }: { onPick: (s: Spill) => void; active: string | null; setActive: (id: string) => void }) {
  const [ref, w] = useWidth<HTMLDivElement>()
  const { showSpill, hide } = useTooltip()
  const H = 86, m = 16
  const x = (d: string) => m + ((Date.parse(d) - T0) / (T1 - T0)) * (w - 2 * m)
  return (
    <div ref={ref}>
      {w > 0 && (
        <svg width={w} height={H} role="img" aria-label="Derrames 2020–2026 en el tiempo">
          <line x1={m} x2={w - m} y1={H - 22} y2={H - 22} stroke="#cfe8d6" strokeOpacity={0.15} />
          {[2020, 2021, 2022, 2023, 2024, 2025, 2026].map(y => (
            <text key={y} x={x(`${y}-07-01`)} y={H - 6} textAnchor="middle" className="fill-moss-400 text-[10px] tabular-nums">{y}</text>
          ))}
          {spills.map(s => {
            const r = spillRadius(s.tonnes) * 1.4, c = SPILL_PRODUCTS[s.product].color
            return (
              <circle key={s.id} cx={x(s.date)} cy={H - 22 - r - 2} r={r} fill={c} fillOpacity={active === s.id ? 1 : 0.75}
                stroke={active === s.id ? "#fff7d6" : "#0b1f17"} strokeWidth={active === s.id ? 2 : 1} className="cursor-pointer"
                onMouseMove={e => showSpill(s, e)} onMouseLeave={hide} onClick={() => { setActive(s.id); onPick(s) }} />
            )
          })}
        </svg>
      )}
    </div>
  )
}

/** Registro curado de derrames graves 2020–2026, con situación judicial, investigación y fuentes. */
function SpillsSection({ onPick }: { onPick: (s: Spill) => void }) {
  const [open, setOpen] = useState<string | null>(null)
  const judged = spills.filter(s => s.legal).length
  const tonnes = spills.reduce((a, s) => a + (s.tonnes ?? 0), 0)
  return (
    <section className="panel p-5">
      <h2 className="h2">Derrames graves 2020–2026 y quién responde</h2>
      <p className="sub">
        {spills.length} derrames de petróleo y químicos con fuente pública: al menos {tonnes.toLocaleString("es")} t vertidas,
        y {judged} con sanción o proceso judicial conocido. No es un censo: solo en Nigeria se registran cientos de derrames
        al año (NOSDRA). Área de cada gota proporcional al volumen; las pequeñas no tienen cifra fiable.
      </p>
      <div className="flex flex-wrap gap-3 mt-2 text-[11px] text-moss-300">
        {Object.entries(SPILL_PRODUCTS).map(([k, p]) => (
          <span key={k} className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} />{p.label}</span>
        ))}
      </div>
      <div className="mt-2"><Strip onPick={onPick} active={open} setActive={setOpen} /></div>

      <ul className="mt-2 divide-y divide-white/5">
        {spills.map(s => {
          const t = SPILL_PRODUCTS[s.product], isOpen = open === s.id, rs = researchOf(s.id)
          return (
            <li key={s.id}>
              <button type="button" onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen}
                className="w-full flex items-center gap-2 py-2 text-left hover:bg-white/[0.03] rounded-lg px-1">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: t.color }} />
                <span className="text-[11px] text-moss-400 tabular-nums w-20 shrink-0">{s.date}</span>
                <span className="text-sm flex-1 min-w-0 truncate">{s.name} <span className="text-moss-400 text-xs">· {country(s.iso3)}</span></span>
                {s.legal && <Scale className="w-3.5 h-3.5 text-amber-200 shrink-0" aria-label="Con proceso judicial" />}
                <span className="text-[11px] text-moss-300 tabular-nums shrink-0 hidden sm:inline">{s.tonnes == null ? "—" : fmtTonnes(s.tonnes)}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-moss-400 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden />
              </button>
              {isOpen && (
                <div className="pl-[6.25rem] pr-2 pb-3 text-xs space-y-1.5">
                  <p className="text-moss-200">{s.cause}.{s.operator && <> Responsable: <span className="text-cream">{s.operator}</span>.</>}</p>
                  {s.legal && <p className="text-amber-100 flex gap-1.5"><Scale className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden />{s.legal}</p>}
                  {rs && <p className="flex gap-1.5 text-moss-300"><GraduationCap className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden />
                    <a href={rs.url} target="_blank" rel="noreferrer" className="hover:text-leaf">{rs.n.toLocaleString("es")} publicaciones académicas lo mencionan (OpenAlex)</a></p>}
                  <div className="flex flex-wrap gap-x-3">
                    <button type="button" onClick={() => onPick(s)} className="text-leaf">Ver en el globo</button>
                    {s.refs.map(([l, u]) => (
                      <a key={u} href={u} target="_blank" rel="noreferrer" className="text-leaf inline-flex items-center gap-1">{l}<ExternalLink className="w-3 h-3" aria-hidden /></a>
                    ))}
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <p className="text-[11px] text-moss-400 mt-3">
        Registros sistemáticos: {spillsMeta.sources.map(([l, u], i) => (
          <span key={u}>{i > 0 && " · "}<a href={u} target="_blank" rel="noreferrer" className="text-leaf">{l}</a></span>
        ))}
      </p>
    </section>
  )
}

export default memo(SpillsSection)

import { memo, useMemo, useState, type ReactNode } from "react"
import { ArrowLeftRight, CalendarDays, Search, ShieldCheck, X, type LucideIcon } from "lucide-react"
import { REGIONS, TRENDS, counts, rows, nameEs, regionByKey, fmtPct, type RegionKey } from "@/lib/forest"
import type { Filters } from "@/lib/useFilters"
import type { MapMode } from "../GlobeViz"

const MODES: { key: MapMode; label: string; icon: LucideIcon; tip: string }[] = [
  { key: "2000", label: "2000", icon: CalendarDays, tip: "Cobertura forestal en 2000" },
  { key: "2020", label: "2020", icon: CalendarDays, tip: "Cobertura forestal en 2020" },
  { key: "change", label: "Cambio", icon: ArrowLeftRight, tip: "Cambio 2000–2020 en puntos porcentuales" },
]

type Props = {
  f: Filters
  mode: MapMode
  setMode: (m: MapMode) => void
  onRegion: (k: RegionKey, added: boolean) => void
  onPick: (iso3: string) => void
}

/** Dock flotante de filtros: siempre visible, afecta al globo y a todos los gráficos. */
function FilterBar({ f, mode, setMode, onRegion, onPick }: Props) {
  const [open, setOpen] = useState(false)
  const suggestions = useMemo(() => (f.query.trim() ? f.filtered.slice(0, 6) : []), [f.query, f.filtered])
  const pick = (iso3: string) => { onPick(iso3); f.setQuery(""); setOpen(false) }

  return (
    <nav aria-label="Filtros" className="dock">
      <Group label="Mapa">
        {MODES.map(m => (
          <IconChip key={m.key} active={mode === m.key} onClick={() => setMode(m.key)} tip={m.tip}>
            <m.icon className="w-4 h-4" aria-hidden /><span className="hidden sm:inline">{m.label}</span>
          </IconChip>
        ))}
      </Group>
      <Divider />
      <Group label="Región">
        {REGIONS.map(r => (
          <IconChip key={r.key} active={f.regions.has(r.key)} color={r.color} label={r.label}
            tip={`${r.label} · ${counts.byRegion[r.key]} territorios`}
            onClick={() => { onRegion(r.key, !f.regions.has(r.key)); f.toggleRegion(r.key) }}>
            <r.icon className="w-4 h-4" aria-hidden />
          </IconChip>
        ))}
      </Group>
      <Divider />
      <Group label="Tendencia">
        {TRENDS.map(t => (
          <IconChip key={t.key} active={f.trends.has(t.key)} onClick={() => f.toggleTrend(t.key)} tip={t.hint} color={t.color} label={t.label}>
            <t.icon className="w-4 h-4" aria-hidden />
          </IconChip>
        ))}
        <IconChip active={f.verifiedOnly} onClick={f.toggleVerified} color="#7ee2a8" label="Solo verificados"
          tip={`Solo datos oficiales (oculta ${counts.unverified} sin verificar)`}>
          <ShieldCheck className="w-4 h-4" aria-hidden />
        </IconChip>
      </Group>
      <Divider />
      <div className="relative">
        <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-moss-400" aria-hidden />
        <input type="search" value={f.query} placeholder="Buscar país…" aria-label="Buscar país"
          role="combobox" aria-expanded={open && suggestions.length > 0} aria-controls="sugerencias" autoComplete="off"
          onChange={e => { f.setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={e => { if (e.key === "Enter" && suggestions[0]) pick(suggestions[0].iso3) }}
          className="bg-white/5 border border-white/10 rounded-full pl-8 pr-3 py-1.5 text-sm w-40 focus:w-52 transition-all focus:outline-none focus:ring-2 focus:ring-leaf/60" />
        {open && suggestions.length > 0 && (
          <ul id="sugerencias" role="listbox" className="absolute bottom-full mb-2 left-0 w-64 panel-solid p-1">
            {suggestions.map(r => {
              const reg = regionByKey[r.region]
              return (
                <li key={r.iso3} role="option" aria-selected={false}>
                  <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => pick(r.iso3)}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm hover:bg-white/10 text-left">
                    <reg.icon className="w-3.5 h-3.5 shrink-0" style={{ color: reg.color }} aria-hidden />
                    <span className="flex-1 truncate">{nameEs(r)}</span>
                    <span className="text-xs text-moss-300 tabular-nums">{fmtPct(r.f2020)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <span className="text-xs text-moss-300 tabular-nums px-1" aria-live="polite" title="Territorios visibles">{f.filtered.length}/{rows.length}</span>
      {f.active > 0 && (
        <button type="button" onClick={f.clear} className="chip has-tip !px-2" data-tip="Quitar todos los filtros" aria-label="Quitar filtros">
          <X className="w-4 h-4" aria-hidden />
        </button>
      )}
    </nav>
  )
}
export default memo(FilterBar)

const Divider = () => <span className="hidden md:block w-px h-6 bg-white/10" aria-hidden />

function Group({ label, children }: { label: string; children: ReactNode }) {
  return <div className="flex items-center gap-1" role="group" aria-label={label}>{children}</div>
}

function IconChip({ active, onClick, tip, color, label, children }:
  { active: boolean; onClick: () => void; tip: string; color?: string; label?: string; children: ReactNode }) {
  const style = active && color ? { background: color, borderColor: color, color: "#0b1f17" } : color ? { color } : undefined
  return (
    <button type="button" onClick={onClick} aria-pressed={active} aria-label={label} data-tip={tip}
      className={`chip has-tip ${label ? "!px-2" : ""} ${active ? "chip-on" : ""}`} style={style}>
      {children}
    </button>
  )
}

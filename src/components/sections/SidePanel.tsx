import { memo } from "react"
import { range } from "d3-array"
import { AlertTriangle, ExternalLink, X } from "lucide-react"
import {
  type Row, regionByKey, rankByIso3, rows, nameEs, coverColor, changeColor, fmtPct, fmtPP, fmtKm2,
  FLAG_TEXT, COVER_MAX, CHANGE_MAX, NO_DATA,
} from "@/lib/forest"
import type { MapMode } from "../GlobeViz"

export function Hint() {
  return (
    <div className="panel p-5 text-sm text-moss-200 space-y-2">
      <h2 className="h2 !text-lg">Explora</h2>
      <ul className="space-y-1.5 text-[13px]">
        <li><b className="text-cream">Pasa el cursor</b> sobre un país para ver su ficha.</li>
        <li><b className="text-cream">Haz clic</b> y el globo vuela y se acerca a él.</li>
        <li><b className="text-cream">Arrastra</b> o usa las flechas para girar; <b className="text-cream">rueda</b> o +/− para acercar.</li>
        <li>Los <b className="text-cream">iconos del dock</b> filtran por región y tendencia, y llevan el globo a la región elegida.</li>
      </ul>
    </div>
  )
}

export const CountryCard = memo(function CountryCard({ r, onClose }: { r: Row; onClose: () => void }) {
  const reg = regionByKey[r.region]
  return (
    <div className="panel p-5 relative overflow-hidden">
      {reg?.animal && <img src={reg.animal.src} alt="" aria-hidden loading="lazy" className="cutout absolute right-10 top-3 h-14 w-auto opacity-95" />}
      <button type="button" onClick={onClose} className="absolute top-3 right-3 text-moss-300 hover:text-cream" aria-label="Cerrar ficha">
        <X className="w-4 h-4" />
      </button>
      <div className="flex items-center gap-2 text-xs" style={{ color: reg?.color }}>{reg && <reg.icon className="w-4 h-4" aria-hidden />}{reg?.label}</div>
      <h2 className="font-display text-2xl mt-1 pr-6">{nameEs(r)}</h2>
      <dl className="grid grid-cols-2 gap-3 mt-4 relative">
        <Kpi label="Bosque 2000" v={fmtPct(r.f2000)} />
        <Kpi label="Bosque 2020" v={fmtPct(r.f2020)} />
        <Kpi label="Cambio" v={fmtPP(r.change_pp)} color={changeColor(r.change_pp)} />
        <Kpi label="Cambio relativo" v={r.change_rel == null ? "—" : `${r.change_rel > 0 ? "+" : ""}${fmtPct(r.change_rel)}`} dim={r.flags.includes("base_pequena")} />
        <Kpi label="Superficie 2020" v={fmtKm2(r.km2_2020)} />
        <Kpi label="Puesto mundial" v={`${rankByIso3.get(r.iso3)} de ${rows.length}`} />
      </dl>
      {r.flags.length > 0 && (
        <ul className="mt-4 space-y-1.5 relative">
          {r.flags.map(f => (
            <li key={f} className="text-xs text-amber-200/90 flex gap-1.5"><AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden />{FLAG_TEXT[f]}</li>
          ))}
          {r.flags.includes("difiere_v0") && <li className="text-xs text-moss-300 pl-5">Original: {fmtPct(r.v0_2000)} → {fmtPct(r.v0_2020)}</li>}
        </ul>
      )}
      <a className="inline-flex items-center gap-1 text-xs text-leaf mt-4 relative" target="_blank" rel="noreferrer"
        href={`https://data.worldbank.org/indicator/AG.LND.FRST.ZS?locations=${r.iso2 ?? r.iso3}`}>
        Ver serie en el Banco Mundial <ExternalLink className="w-3 h-3" aria-hidden />
      </a>
    </div>
  )
})

const Kpi = ({ label, v, color, dim }: { label: string; v: string; color?: string; dim?: boolean }) => (
  <div className={dim ? "opacity-50" : ""}>
    <dt className="text-[11px] text-moss-300">{label}</dt>
    <dd className="text-lg font-semibold tabular-nums" style={{ color }}>{v}</dd>
  </div>
)

const STOPS = range(0, 1.0001, 0.1)
const GRADIENTS = {
  cover: `linear-gradient(90deg, ${STOPS.map(t => coverColor(t * COVER_MAX)).join(",")})`,
  change: `linear-gradient(90deg, ${STOPS.map(t => changeColor(-CHANGE_MAX + t * 2 * CHANGE_MAX)).join(",")})`,
}

export const Legend = memo(function Legend({ mode }: { mode: MapMode }) {
  const isChange = mode === "change"
  return (
    <div className="panel p-4">
      <div className="text-sm font-medium mb-2">{isChange ? "Cambio 2000–2020 (pp)" : `Bosque en ${mode} (% de la tierra)`}</div>
      <div className="h-3 rounded-full" style={{ background: isChange ? GRADIENTS.change : GRADIENTS.cover }} />
      <div className="flex justify-between text-[10px] text-moss-300 mt-1 tabular-nums">
        {isChange
          ? <><span>≤ −{CHANGE_MAX}</span><span>0</span><span>≥ +{CHANGE_MAX}</span></>
          : <><span>0</span><span>{Math.round(COVER_MAX / 2)}</span><span>≥ {COVER_MAX}</span></>}
      </div>
      <div className="flex items-center gap-2 text-[11px] text-moss-300 mt-2">
        <span className="w-3 h-3 rounded-sm inline-block" style={{ background: NO_DATA }} />Sin datos (p. ej. Taiwán, Antártida)
      </div>
    </div>
  )
})

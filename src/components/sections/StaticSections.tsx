import { memo, type CSSProperties } from "react"
import { BookOpen, Building2, ExternalLink, ShieldCheck } from "lucide-react"
import {
  type RegionKey, rows, meta, counts, regionStats, discrepancies, nameEs, fmtPct, fmtKm2, STABLE_PP, REGIONS,
} from "@/lib/forest"
import { INSTITUTIONS, PAPERS, EXTRA_CREDITS } from "@/data/sources"

/* Secciones que no dependen de los filtros: se memorizan y solo se renderizan una vez. */

/** Titular superpuesto al globo. */
export const HeroText = memo(function HeroText() {
  const w = meta.world
  return (
    <div className="pointer-events-none max-w-xl">
      <p className="eyebrow">Atlas de datos · FAO FRA / Banco Mundial</p>
      <h1 className="font-display text-4xl md:text-5xl xl:text-[3.6rem] leading-[1.02] mt-2 text-shadow">
        Densidad forestal<br />global <span className="text-leaf whitespace-nowrap">2000–2020</span>
      </h1>
      <p className="text-moss-200 mt-3 text-sm md:text-base text-shadow">
        El mundo pasó de {fmtPct(w.f2000)} a {fmtPct(w.f2020)} de tierra con bosque:
        <strong className="text-cream"> {fmtKm2(w.km2_2000 - w.km2_2020)} menos</strong>, más que la superficie de Francia.
      </p>
      <div className="flex gap-2 mt-4">
        <Stat label="territorios" value={rows.length} />
        <Stat label="pierden ≥ 1 pp" value={counts.loss} color="#e39a5e" />
        <Stat label="ganan ≥ 1 pp" value={counts.gain} color="#4cc38a" />
      </div>
    </div>
  )
})

const Stat = ({ label, value, color }: { label: string; value: number; color?: string }) => (
  <div className="glass px-3 py-2">
    <div className="text-xl font-display tabular-nums leading-none" style={{ color }}>{value}</div>
    <div className="text-[10px] text-moss-300 mt-1">{label}</div>
  </div>
)

export const RegionCards = memo(function RegionCards({ onPick }: { onPick: (k: RegionKey) => void }) {
  return (
    <section>
      <h2 className="h2">Las regiones y sus bosques</h2>
      <p className="sub mb-4">Balance de superficie forestal (km²) por región del Banco Mundial. Haz clic para filtrar todo el tablero por esa región.</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {regionStats.map(({ reg, km2_2020, delta, rel, n }) => {
          const up = delta >= 0
          return (
            <button type="button" key={reg.key} onClick={() => onPick(reg.key)}
              className="region-card group text-left" style={{ "--accent": reg.color } as CSSProperties}>
              <div className="region-art">
                {reg.animal
                  ? <img src={reg.animal.src} alt={reg.animal.name} title={reg.animal.name} loading="lazy"
                      className="cutout h-full w-auto max-w-[85%] object-contain transition-transform duration-500 group-hover:scale-105 group-hover:-translate-y-1" />
                  : <reg.icon className="w-14 h-14 opacity-60" style={{ color: reg.color }} aria-hidden />}
              </div>
              <div className="p-4 pt-3">
                <div className="flex items-center gap-2 text-sm font-medium" style={{ color: reg.color }}>
                  <reg.icon className="w-4 h-4" aria-hidden />{reg.label}
                </div>
                <div className="text-2xl font-display mt-2 tabular-nums" style={{ color: up ? "#4cc38a" : "#e39a5e" }}>
                  {up ? "+" : "−"}{fmtKm2(Math.abs(delta))}
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden" aria-hidden>
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.abs(rel) * 8)}%`, background: up ? "#4cc38a" : "#e39a5e" }} />
                </div>
                <div className="flex justify-between text-xs text-moss-300 mt-2 tabular-nums">
                  <span>{rel > 0 ? "+" : ""}{rel.toFixed(1)} %</span><span>{fmtKm2(km2_2020)}</span>
                </div>
                <div className="text-[11px] text-moss-400 mt-1">{n} territorios · clic para filtrar</div>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
})

const smallBase = rows.filter(r => r.flags.includes("base_pequena")).length

export const QualityPanel = memo(function QualityPanel({ onSelect }: { onSelect: (iso3: string) => void }) {
  return (
    <section className="panel p-6">
      <div className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-leaf" aria-hidden /><h2 className="h2 !mb-0">Auditoría de calidad de datos</h2></div>
      <p className="sub mt-1">Qué se corrigió respecto a la versión original del proyecto (forest_density_v0.json).</p>
      <div className="grid md:grid-cols-4 gap-3 mt-4">
        <QStat n={discrepancies.length} t="países difieren > 1 pp de la serie oficial FAO/Banco Mundial; ahora se usa la oficial" />
        <QStat n={counts.unverified} t="territorios sin dato oficial: se conserva el valor original con aviso" />
        <QStat n={smallBase} t="con cobertura < 1 %, donde el cambio relativo exageraba (Egipto: −100 %)" />
        <QStat n={1} t="fila agregada «World» mezclada con países, sin nombre; retirada" />
      </div>
      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        <div>
          <h3 className="text-sm font-medium mb-2">Mayores discrepancias (clic para ver)</h3>
          <table className="w-full text-xs tabular-nums">
            <thead className="text-moss-400"><tr>
              <th className="text-left font-normal">País</th><th className="text-right font-normal">Original 2000→2020</th>
              <th className="text-right font-normal">FAO/BM</th><th className="text-right font-normal">Dif.</th>
            </tr></thead>
            <tbody>
              {discrepancies.slice(0, 10).map(({ r, d }) => (
                <tr key={r.iso3} className="border-t border-white/5 hover:bg-white/5 cursor-pointer" onClick={() => onSelect(r.iso3)}>
                  <td className="py-1">{nameEs(r)}</td>
                  <td className="text-right text-moss-300">{r.v0_2000} → {r.v0_2020}</td>
                  <td className="text-right">{r.f2000.toFixed(1)} → {r.f2020.toFixed(1)}</td>
                  <td className="text-right text-amber-200">{d.toFixed(1)} pp</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[11px] text-moss-400 mt-2">Lista completa en <code>docs/discrepancias_v0.csv</code>. Se regenera con <code>pnpm data:build</code>.</p>
        </div>
        <ul className="text-sm text-moss-200 space-y-2 list-disc pl-5">
          <li><b className="text-cream">Mapa base caído.</b> El GeoJSON se cargaba desde un CDN de CodePen que hoy responde «Access Denied»: el globo salía vacío. Ahora se sirve localmente (world-atlas, Natural Earth 1:110m).</li>
          <li><b className="text-cream">Cruce por nombre.</b> Países y polígonos se unían normalizando nombres en inglés. Ahora se cruzan por código ISO 3166 numérico.</li>
          <li><b className="text-cream">Sin procedencia.</b> El JSON no indicaba fuente, fecha ni definición de «bosque». Ahora cada fila lleva fuente y avisos, y el script deja trazabilidad.</li>
          <li><b className="text-cream">Campos ambiguos.</b> <code>forest_trend</code> era cambio relativo y <code>value</code> su valor absoluto ×10, sin documentar. Se sustituyen por <code>change_pp</code> y <code>change_rel</code>.</li>
          <li><b className="text-cream">Coordenadas nulas</b> en 126 de 227 filas; se completan con el Banco Mundial.</li>
          <li><b className="text-cream">Umbral de estabilidad:</b> se clasifica «estable» un cambio menor de {STABLE_PP} pp en 20 años.</li>
        </ul>
      </div>
    </section>
  )
})

const QStat = ({ n, t }: { n: number; t: string }) => (
  <div className="rounded-xl bg-white/5 p-3"><div className="text-2xl font-display text-amber-200 tabular-nums">{n}</div><div className="text-xs text-moss-300">{t}</div></div>
)

export const Sources = memo(function Sources() {
  return (
    <section className="grid lg:grid-cols-2 gap-6">
      <div className="panel p-6">
        <div className="flex items-center gap-2 mb-3"><Building2 className="w-5 h-5 text-leaf" aria-hidden /><h2 className="h2 !mb-0">Red institucional</h2></div>
        <ul className="space-y-3">
          {INSTITUTIONS.map(i => (
            <li key={i.name}>
              <a href={i.url} target="_blank" rel="noreferrer" className="text-sm text-cream hover:text-leaf inline-flex items-center gap-1">
                {i.name}<ExternalLink className="w-3 h-3" aria-hidden />
              </a>
              <p className="text-xs text-moss-300">{i.note}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="panel p-6">
        <div className="flex items-center gap-2 mb-3"><BookOpen className="w-5 h-5 text-leaf" aria-hidden /><h2 className="h2 !mb-0">Fuentes académicas</h2></div>
        <p className="text-xs text-moss-300 mb-3">Nota de método: FAO mide <em>uso</em> del suelo forestal (informes nacionales); Hansen/GFW mide <em>cobertura arbórea</em> por satélite. Sus cifras no son intercambiables.</p>
        <ol className="space-y-2 text-xs text-moss-200 list-decimal pl-4">
          {PAPERS.map(p => (
            <li key={p.doi}>{p.cite} <a className="text-leaf" href={`https://doi.org/${p.doi}`} target="_blank" rel="noreferrer">doi:{p.doi}</a></li>
          ))}
        </ol>
      </div>
    </section>
  )
})

export const Footer = memo(function Footer() {
  return (
    <footer className="container py-10 text-xs text-moss-400 border-t border-white/10 space-y-1">
      <p>Datos: {meta.source}, compilado {meta.built}. {meta.definition}</p>
      <p>Fotos recortadas de Wikimedia Commons:{" "}
        {REGIONS.filter(r => r.animal).map(r => `${r.animal!.name} — ${r.animal!.credit} (${r.animal!.license})`).join(" · ")}
        {" "}· {EXTRA_CREDITS}. Fondos eliminados para esta visualización.</p>
    </footer>
  )
})

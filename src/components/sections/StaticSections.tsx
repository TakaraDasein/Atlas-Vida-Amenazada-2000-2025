import { memo, type CSSProperties, type ReactNode } from "react"
import { BookOpen, Building2, ExternalLink, ShieldCheck } from "lucide-react"
import {
  type RegionKey, rows, meta, counts, regionStats, discrepancies, nameEs, fmtPct, fmtKm2, STABLE_PP, REGIONS, byIso3, speciesTotal,
} from "@/lib/forest"
import { axisByKey, extYear, gfw, lpi, fmtNum, indicatorById, world, type AxisKey, type IndicatorId } from "@/lib/indicators"
import { INSTITUTIONS, PAPERS, EXTRA_CREDITS } from "@/data/sources"

/* Secciones que no dependen de los filtros: se memorizan y solo se renderizan una vez. */

/** Titular superpuesto al globo: el dato clave cambia con el eje elegido. */
export const HeroText = memo(function HeroText({ axis }: { axis: AxisKey }) {
  const w = meta.world
  const a = axisByKey[axis]
  const body: Record<AxisKey, ReactNode> = {
    bosque: <>El mundo pasó de {fmtPct(w.f2000)} en 2000 a {fmtPct(w.fNow)} en {w.yNow} de tierra con bosque:
      <strong className="text-cream"> {fmtKm2(w.km2_2000 - w.km2Now)} menos</strong>. Por satélite, desde 2001 se perdieron
      <strong className="text-cream"> {fmtNum(gfw.world.loss.reduce((a, b) => a + b, 0) / 1e6)} M ha</strong> de cobertura arbórea.</>,
    vida: <>Las poblaciones de vertebrados vigiladas cayeron de media un <strong className="text-cream">{LPI_WORLD} %</strong> desde 1970,
      y un {LPI_LAC} % en América Latina. Más especies amenazadas: <strong className="text-cream">{SP.top.map(r => nameEs(r)).join(", ")}</strong>.</>,
    emisiones: <>En {extYear("co2_total")} se emitieron <strong className="text-cream">{fmtNum(world.co2_total! / 1000, 1)} Gt de CO₂</strong> fósil.
      Del total emitido desde 1750, EE. UU. carga con {fmtNum(share("USA"), 1)} % y China con {fmtNum(share("CHN"), 1)} %.</>,
    salud: <>La población respira de media <strong className="text-cream">{fmtNum(world.pm25!, 1)} µg/m³ de PM2,5</strong>, {fmtNum(world.pm25! / 5, 1)} veces
      la guía de la OMS. El aire contaminado causa {fmtNum(world.mort_air!)} muertes por cada 100 000 personas.</>,
  }
  const stats: Record<AxisKey, [string, string | number, string?][]> = {
    bosque: [["territorios", rows.length], ["pierden ≥ 1 pp", counts.loss, "#e39a5e"], ["ganan ≥ 1 pp", counts.gain, "#4cc38a"]],
    vida: [["vida silvestre desde 1970", `${LPI_WORLD} %`, "#e0795b"], ["Red List Index", fmtNum(world.rli!, 2), "#e3b04b"], ["tierra protegida", `${fmtNum(world.prot_land!, 1)} %`, "#4cc38a"]],
    emisiones: [["t CO₂ / persona", fmtNum(world.co2_pc!, 1)], ["países > 10 t", over("co2_pc", 10), "#e0795b"], ["Gt desde 1750", fmtNum(world.co2_cum! / 1000), "#d66ba0"]],
    salud: [["sobre guía OMS", `${over("pm25", 5)}/${count("pm25")}`, "#d66ba0"], ["muertes/100 000", fmtNum(world.mort_air!), "#e0795b"], ["agua insegura", fmtNum(world.mort_wash!, 1), "#9d8fe0"]],
  }
  return (
    <div className="pointer-events-none">
      <p className="eyebrow">Bosque · Especies · Emisiones · Salud</p>
      <h1 className="font-display text-3xl md:text-[2.4rem] leading-[1.03] mt-1.5 text-shadow">
        Atlas de la vida<br /><span style={{ color: a.color }} className="transition-colors">amenazada</span>
      </h1>
      <p key={axis} className="text-moss-200 mt-2 text-[13px] leading-snug text-shadow fade-in">{body[axis]}</p>
      <div className="flex gap-2 mt-3">
        {stats[axis].map(([label, value, color]) => <Stat key={label} label={label} value={value} color={color} />)}
      </div>
    </div>
  )
})

const SP = (() => {
  const vs = rows.map(r => ({ r, v: speciesTotal(r) })).filter(d => d.v != null) as { r: (typeof rows)[number]; v: number }[]
  vs.sort((a, b) => b.v - a.v)
  return { n: vs.length, top: vs.slice(0, 3).map(d => d.r), max: vs[0]?.v ?? 0, over500: vs.filter(d => d.v > 500).length }
})()
const lpiEnd = (label: string) => { const l = lpi.find(x => x.label === label); return l ? Math.round(l.points[l.points.length - 1][1] - 100) : 0 }
const LPI_WORLD = lpiEnd("Mundo"), LPI_LAC = lpiEnd("América Latina y Caribe")
const share = (iso3: string) => { const r = byIso3.get(iso3); return r ? indicatorById.co2_cum_share.get(r) ?? 0 : 0 }
const over = (id: IndicatorId, t: number) => rows.filter(r => (indicatorById[id].get(r) ?? -Infinity) > t).length
const count = (id: IndicatorId) => rows.filter(r => indicatorById[id].get(r) != null).length

const Stat = ({ label, value, color }: { label: string; value: number | string; color?: string }) => (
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
        {regionStats.map(({ reg, km2Now, delta, rel, n }) => {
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
                  <span>{rel > 0 ? "+" : ""}{rel.toFixed(1)} %</span><span>{fmtKm2(km2Now)}</span>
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
      <p>Datos: {meta.source}; Global Carbon Project vía Our World in Data (CC BY 4.0); OMS y UICN vía Banco Mundial. Compilado {meta.built}. {meta.definition}</p>
      <p>Fotos recortadas de Wikimedia Commons:{" "}
        {REGIONS.filter(r => r.animal).map(r => `${r.animal!.name} — ${r.animal!.credit} (${r.animal!.license})`).join(" · ")}
        {" "}· {EXTRA_CREDITS}. Fondos eliminados para esta visualización.</p>
    </footer>
  )
})

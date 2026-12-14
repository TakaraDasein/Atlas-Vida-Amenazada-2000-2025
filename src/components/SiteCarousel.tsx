import { memo, useEffect, useRef, type CSSProperties } from "react"
import { ChevronDown, ChevronUp, ExternalLink, GraduationCap, MapPin, Scale } from "lucide-react"
import { researchOf } from "@/lib/research"
import { SITE_TYPES, siteArt, type Site, type SiteType } from "@/lib/sites"
import { byIso3, nameEs } from "@/lib/forest"

type Props = {
  items: Site[]
  title: string
  activeSite: string | null
  onActivate: (id: string) => void
  types: Set<SiteType>
  onToggleType: (t: SiteType) => void
}

/** Carrusel vertical de sitios documentados. Se sincroniza con los marcadores del globo. */
function SiteCarousel({ items, title, activeSite, onActivate, types, onToggleType }: Props) {
  const listRef = useRef<HTMLDivElement>(null)

  // Al activar un sitio desde el globo, desplazar su tarjeta a la vista.
  useEffect(() => {
    const list = listRef.current
    const card = activeSite ? list?.querySelector<HTMLElement>(`[data-site="${activeSite}"]`) : null
    if (list && card) list.scrollTo({ top: card.offsetTop - list.offsetTop, behavior: "smooth" })
  }, [activeSite])

  const step = (dir: 1 | -1) => {
    const list = listRef.current
    if (!list) return
    const idx = Math.max(0, items.findIndex(s => s.id === activeSite))
    const next = items[Math.min(items.length - 1, Math.max(0, activeSite ? idx + dir : 0))]
    if (next) onActivate(next.id)
  }

  return (
    <section className="carousel glass flex flex-col min-h-0" aria-label="Sitios documentados">
      <header className="px-3 pt-3 pb-2 border-b border-white/10">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium flex items-center gap-1.5"><MapPin className="w-4 h-4 text-leaf" aria-hidden />{title}</h2>
          <span className="text-[11px] text-moss-300 tabular-nums">{items.length}</span>
        </div>
        <div className="flex flex-wrap gap-1 mt-2" role="group" aria-label="Tipo de impacto">
          {(Object.keys(SITE_TYPES) as SiteType[]).map(k => {
            const t = SITE_TYPES[k]
            const on = types.has(k)
            return (
              <button key={k} type="button" aria-pressed={on} aria-label={t.label} data-tip={t.label}
                onClick={() => onToggleType(k)}
                className={`has-tip tip-below grid place-items-center w-7 h-7 rounded-full border transition ${on ? "" : "border-white/10 bg-white/5 hover:bg-white/10"}`}
                style={on ? { background: t.color, borderColor: t.color, color: "#0b1f17" } : { color: t.color }}>
                <t.icon className="w-3.5 h-3.5" aria-hidden />
              </button>
            )
          })}
        </div>
      </header>

      <div className="relative flex-1 min-h-0">
        <div ref={listRef} className="h-full overflow-y-auto snap-y snap-mandatory scroll-smooth px-2 py-2 space-y-2 carousel-list">
          {items.length === 0 && <p className="text-xs text-moss-300 p-3">No hay sitios documentados con estos filtros.</p>}
          {items.map(s => <SiteCard key={s.id} s={s} active={s.id === activeSite} onActivate={onActivate} />)}
        </div>
        <div className="absolute right-2 bottom-2 flex flex-col gap-1">
          <button type="button" className="ctrl !w-7 !h-7" aria-label="Sitio anterior" onClick={() => step(-1)}><ChevronUp className="w-4 h-4" /></button>
          <button type="button" className="ctrl !w-7 !h-7" aria-label="Sitio siguiente" onClick={() => step(1)}><ChevronDown className="w-4 h-4" /></button>
        </div>
      </div>
    </section>
  )
}
export default memo(SiteCarousel)

const SiteCard = memo(function SiteCard({ s, active, onActivate }: { s: Site; active: boolean; onActivate: (id: string) => void }) {
  const t = SITE_TYPES[s.type]
  const countries = s.iso3.map(c => byIso3.get(c)).filter(Boolean).map(r => nameEs(r!)).join(", ") || "Aguas internacionales"
  return (
    <article data-site={s.id} className={`site-card snap-start ${active ? "is-active" : ""}`} style={{ "--accent": t.color } as CSSProperties}>
      <button type="button" className="block w-full text-left" onClick={() => onActivate(s.id)} aria-label={`Ver ${s.name} en el globo`}>
        <div className="relative h-32 overflow-hidden rounded-t-xl">
          {s.image
            ? <img src={s.image.src} alt={s.name} loading="lazy" className="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
            : <Illustration site={s} />}
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
            style={{ background: t.color, color: "#0b1f17" }}>
            <t.icon className="w-3 h-3" aria-hidden />{t.label}
          </span>
          <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px]">{s.year}</span>
          {s.image && <img src={siteArt(s.id)} alt="" aria-hidden className="absolute left-2 bottom-2 w-12 h-12 drop-shadow-lg" loading="lazy" />}
        </div>
      </button>
      <div className="p-3">
        <h3 className="font-display text-[15px] leading-tight">{s.name}</h3>
        <p className="text-[11px] text-moss-300 mt-0.5">{countries}</p>
        <p className="text-xs text-moss-200 mt-2 leading-snug">{s.desc}</p>
        {s.legal?.length ? (
          <ul className="mt-2 space-y-1">
            {s.legal.map(([txt, url]) => (
              <li key={txt} className="text-[11px] text-amber-100 leading-snug flex gap-1">
                <Scale className="w-3 h-3 shrink-0 mt-0.5" aria-hidden />
                {url ? <a href={url} target="_blank" rel="noreferrer" className="hover:underline">{txt}</a> : txt}
              </li>
            ))}
          </ul>
        ) : null}
        {s.studies?.length ? (
          <ul className="mt-2 space-y-1">
            {s.studies.map(([txt, url]) => (
              <li key={url} className="text-[11px] leading-snug flex gap-1">
                <GraduationCap className="w-3 h-3 shrink-0 mt-0.5 text-moss-300" aria-hidden />
                <a href={url} target="_blank" rel="noreferrer" className="text-leaf hover:underline">{txt}</a>
              </li>
            ))}
          </ul>
        ) : null}
        <ResearchLine id={s.id} />
        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-[11px]">
          <a href={s.wiki} target="_blank" rel="noreferrer" className="text-leaf inline-flex items-center gap-0.5">Wikipedia<ExternalLink className="w-3 h-3" aria-hidden /></a>
          {s.refs.map(([label, url]) => (
            <a key={url} href={url} target="_blank" rel="noreferrer" className="text-leaf inline-flex items-center gap-0.5">{label}<ExternalLink className="w-3 h-3" aria-hidden /></a>
          ))}
        </div>
        <p className="text-[10px] text-moss-400 mt-2">
          {s.image
            ? <>Foto: <a href={s.image.page} target="_blank" rel="noreferrer" className="underline">{s.image.artist || "Wikimedia Commons"}</a> · {s.image.license}</>
            : "Ilustración: sin foto con licencia libre disponible"}
        </p>
      </div>
    </article>
  )
})

/** Ilustración generada para sitios sin foto libre: icono del impacto sobre curvas de nivel. */
/** Sin foto libre: la ilustración dibujada del caso, grande, sobre un fondo del color del tipo. */
function Illustration({ site }: { site: Site }) {
  const t = SITE_TYPES[site.type]
  return (
    <div className="w-full h-full relative grid place-items-center" style={{ background: `radial-gradient(120% 90% at 30% 20%, ${t.color}55, #0b1f17 70%)` }}>
      <img src={siteArt(site.id)} alt={`Ilustración: ${site.name}`} className="h-[88%] w-auto drop-shadow-xl" loading="lazy" />
    </div>
  )
}

/** Atención académica: cuántos estudios mencionan el sitio (OpenAlex). */
function ResearchLine({ id }: { id: string }) {
  const r = researchOf(id)
  if (!r) return null
  return (
    <a href={r.url} target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-1 text-[11px] text-moss-300 hover:text-leaf">
      <GraduationCap className="w-3 h-3 shrink-0" aria-hidden />
      {r.n.toLocaleString("es")} estudios desde 2000 · {r.n2020.toLocaleString("es")} desde 2020 (OpenAlex)
    </a>
  )
}

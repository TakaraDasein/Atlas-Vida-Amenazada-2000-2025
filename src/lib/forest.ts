import { sum } from "d3-array"
import { scaleDiverging, scaleSequential, scaleSequentialLog } from "d3-scale"
import { interpolateBrBG, interpolateYlGn, interpolateYlOrRd } from "d3-scale-chromatic"
import raw from "@/data/forest.json"
import {
  Palmtree, TreePine, TreeDeciduous, Sun, Leaf, Waves, MountainSnow,
  TrendingDown, TrendingUp, Minus, type LucideIcon,
} from "lucide-react"

/* ───────── tipos ───────── */

export type RegionKey =
  | "americas_lac" | "americas_n" | "europe_ca" | "africa_ss" | "mena" | "asia_pac" | "asia_s"
export type TrendKey = "loss" | "stable" | "gain"
export type Flag = "no_verificado" | "base_pequena" | "difiere_v0" | "serie_corta"

export type Row = {
  iso3: string
  iso2: string | null
  isoN: string | null
  name: string
  region: RegionKey
  income: string | null
  f2000: number
  f2020: number
  km2_2000: number | null
  km2_2020: number | null
  /** Último año disponible (FAO vía Banco Mundial; 2024 en casi todos los países). */
  fNow: number
  km2Now: number | null
  yNow: number
  /** % de bosque por año desde 2000 (índice = año − 2000). */
  series: (number | null)[] | null
  change_pp: number
  change_rel: number | null
  lat: number | null
  lng: number | null
  source: "wb_fao" | "v0"
  v0_2000: number | null
  v0_2020: number | null
  flags: Flag[]
  /** Especies amenazadas (Lista Roja UICN vía Banco Mundial): mamíferos, aves, peces, plantas. */
  species: { mam?: number; bir?: number; fsh?: number; plt?: number; year: number } | null
}

export type Region = {
  key: RegionKey
  label: string
  icon: LucideIcon
  color: string
  animal?: { src: string; name: string; credit: string; license: string }
}

/* ───────── datos e índices (se calculan una sola vez) ───────── */

export const meta = raw.meta
/** Último año de la serie forestal (FAO vía Banco Mundial). */
export const FOREST_LAST: number = raw.meta.lastYear
export const forestAt = (r: Row, y: number) => r.series?.[y - 2000] ?? (y === 2000 ? r.f2000 : null)
export const rows = raw.rows as Row[]
export const byIso3 = new Map(rows.map(r => [r.iso3, r]))
export const byIsoN = new Map(rows.filter(r => r.isoN).map(r => [r.isoN!, r]))
/** Puesto mundial por % de bosque en el último año (1 = más boscoso). */
export const rankByIso3 = new Map(
  [...rows].sort((a, b) => b.fNow - a.fNow).map((r, i) => [r.iso3, i + 1]),
)

/** |cambio| < 1 pp desde 2000 se considera estable. */
export const STABLE_PP = 1
export const trendOf = (r: Row): TrendKey =>
  r.change_pp <= -STABLE_PP ? "loss" : r.change_pp >= STABLE_PP ? "gain" : "stable"

/* ───────── nombres en español ───────── */

const displayNames = typeof Intl !== "undefined" && "DisplayNames" in Intl
  ? new Intl.DisplayNames(["es"], { type: "region" })
  : null
const nameCache = new Map<string, string>()
export function nameEs(r: Row): string {
  let n = nameCache.get(r.iso3)
  if (n) return n
  n = r.name
  if (r.iso2 && displayNames) {
    try {
      const es = displayNames.of(r.iso2)
      if (es && es !== r.iso2) n = es
    } catch { /* código no reconocido por Intl */ }
  }
  nameCache.set(r.iso3, n)
  return n
}

/* ───────── regiones y tendencias ───────── */

export const REGIONS: Region[] = [
  { key: "americas_lac", label: "América Latina y Caribe", icon: Palmtree, color: "#2f9e6b",
    animal: { src: "/animals/jaguar.webp", name: "Jaguar (Panthera onca)", credit: "USFWS", license: "Dominio público" } },
  { key: "americas_n", label: "Norteamérica", icon: TreePine, color: "#6fbf73" },
  { key: "europe_ca", label: "Europa y Asia Central", icon: TreeDeciduous, color: "#a3c95a",
    animal: { src: "/animals/lynx.webp", name: "Lince euroasiático (Lynx lynx)", credit: "Aconcagua, Wikimedia Commons", license: "CC BY-SA 3.0" } },
  { key: "africa_ss", label: "África subsahariana", icon: Sun, color: "#d9b44a",
    animal: { src: "/animals/okapi.webp", name: "Okapi (Okapia johnstoni)", credit: "Daniel Jolivet, Wikimedia Commons", license: "CC BY 2.0" } },
  { key: "mena", label: "Oriente Medio y Norte de África", icon: Leaf, color: "#c98f4a" },
  { key: "asia_s", label: "Asia meridional", icon: MountainSnow, color: "#4fb3a9",
    animal: { src: "/animals/redpanda.webp", name: "Panda rojo (Ailurus fulgens)", credit: "Mathias Appel, Wikimedia Commons", license: "CC0" } },
  { key: "asia_pac", label: "Asia oriental y Pacífico", icon: Waves, color: "#3c8dbc",
    animal: { src: "/animals/koala.webp", name: "Koala (Phascolarctos cinereus)", credit: "Diliff, Wikimedia Commons", license: "CC BY-SA 3.0" } },
]
export const regionByKey = Object.fromEntries(REGIONS.map(r => [r.key, r])) as Record<RegionKey, Region>

export const TRENDS: { key: TrendKey; label: string; icon: LucideIcon; color: string; hint: string }[] = [
  { key: "loss", label: "Pérdida", icon: TrendingDown, color: "#c8763a", hint: `Bosque: bajó ${STABLE_PP} pp o más entre 2000 y ${raw.meta.lastYear}` },
  { key: "stable", label: "Estable", icon: Minus, color: "#9fb8a6", hint: `Bosque: cambio menor de ${STABLE_PP} pp` },
  { key: "gain", label: "Ganancia", icon: TrendingUp, color: "#4cc38a", hint: `Bosque: subió ${STABLE_PP} pp o más` },
]
export const trendByKey = Object.fromEntries(TRENDS.map(t => [t.key, t])) as Record<TrendKey, (typeof TRENDS)[number]>

/* ───────── estadísticas estáticas ───────── */

export const counts = {
  loss: rows.filter(r => trendOf(r) === "loss").length,
  gain: rows.filter(r => trendOf(r) === "gain").length,
  unverified: rows.filter(r => r.source === "v0").length,
  byRegion: Object.fromEntries(REGIONS.map(g => [g.key, rows.filter(r => r.region === g.key).length])) as Record<RegionKey, number>,
}

export const regionStats = REGIONS.map(reg => {
  const rs = rows.filter(r => r.region === reg.key && r.km2_2000 != null && r.km2Now != null)
  const a = sum(rs, r => r.km2_2000!), b = sum(rs, r => r.km2Now!)
  return { reg, km2Now: b, delta: b - a, rel: a ? ((b - a) / a) * 100 : 0, n: counts.byRegion[reg.key] }
})

export const discrepancies = rows
  .filter(r => r.flags.includes("difiere_v0"))
  .map(r => ({ r, d: Math.max(Math.abs(r.v0_2000! - r.f2000), Math.abs(r.v0_2020! - r.f2020)) }))
  .sort((a, b) => b.d - a.d)

/** Centro aproximado de cada región (media ponderada por superficie forestal) para girar el globo. */
export const regionCenter = Object.fromEntries(REGIONS.map(g => {
  const rs = rows.filter(r => r.region === g.key && r.lat != null && r.lng != null)
  const w = (r: Row) => Math.max(1, r.km2Now ?? 1)
  const W = sum(rs, w)
  return [g.key, [sum(rs, r => r.lng! * w(r)) / W, sum(rs, r => r.lat! * w(r)) / W] as [number, number]]
})) as Record<RegionKey, [number, number]>

export const maxKm2 = Math.max(...rows.map(r => r.km2Now ?? 0))

/* ───────── escalas y formato ───────── */

export const COVER_MAX = 85
export const CHANGE_MAX = 15
export const NO_DATA = "#24342b"
/** Total de especies amenazadas (fauna + plantas). */
export const speciesTotal = (r: Row) =>
  r.species ? (r.species.mam ?? 0) + (r.species.bir ?? 0) + (r.species.fsh ?? 0) + (r.species.plt ?? 0) : null
export const SPECIES_MAX = Math.max(...rows.map(r => speciesTotal(r) ?? 0))
// Escala logarítmica: los valores van de 1 a más de 3.000 especies.
export const speciesColor = scaleSequentialLog((t: number) => interpolateYlOrRd(0.1 + t * 0.85)).domain([5, SPECIES_MAX]).clamp(true)
export const coverColor = scaleSequential(interpolateYlGn).domain([0, COVER_MAX]).clamp(true)
// Se recortan los extremos de BrBG: casi negros, se perdían sobre el fondo oscuro.
export const changeColor = scaleDiverging((t: number) => interpolateBrBG(0.1 + t * 0.8)).domain([-CHANGE_MAX, 0, CHANGE_MAX]).clamp(true)

const nf1 = new Intl.NumberFormat("es", { maximumFractionDigits: 1, minimumFractionDigits: 1 })
const nf0 = new Intl.NumberFormat("es", { maximumFractionDigits: 0 })
export const fmtPct = (v: number | null | undefined) => (v == null ? "—" : `${nf1.format(v)} %`)
export const fmtPP = (v: number | null | undefined) => (v == null ? "—" : `${v > 0 ? "+" : ""}${nf1.format(v)} pp`)
export const fmtKm2 = (v: number | null | undefined) => (v == null ? "—" : `${nf0.format(v)} km²`)

export const INCOME_LABEL: Record<string, string> = {
  HIC: "Ingreso alto", UMC: "Ingreso medio-alto", LMC: "Ingreso medio-bajo", LIC: "Ingreso bajo",
}

export const FLAG_TEXT: Record<Flag, string> = {
  no_verificado: "Sin dato del Banco Mundial: se muestra el valor original del proyecto, sin fuente verificable.",
  base_pequena: "Cobertura inicial < 1 %: el cambio relativo (%) es engañoso; usa los puntos porcentuales.",
  difiere_v0: "El valor original del proyecto difería más de 1 pp de la serie FAO/Banco Mundial.",
  serie_corta: "El Banco Mundial aún no publica el último año para este territorio: se usa su dato más reciente.",
}

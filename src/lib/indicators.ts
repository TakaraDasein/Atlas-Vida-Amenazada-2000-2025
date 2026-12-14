import { range } from "d3-array"
import { interpolateRgb } from "d3-interpolate"
import { scaleDiverging, scaleDivergingSymlog, scaleSequential, scaleSequentialLog } from "d3-scale"
import {
  interpolateBrBG, interpolateYlGn, interpolateYlOrRd, interpolateOrRd, interpolatePuRd, interpolateRdPu, interpolateBuPu, interpolateGreens, interpolateBlues, interpolateRdYlGn,
} from "d3-scale-chromatic"
import {
  ArrowLeftRight, Axe, CalendarDays, ClipboardList, TrendingDown, Mountain, Anchor, Factory, Flame, Sigma, Tractor, HeartPulse, History, PawPrint, ShoppingBag, Trees, UserRound, Wind, Droplets,
  type LucideIcon,
} from "lucide-react"
import raw from "@/data/indicators.json"
import { rows, speciesTotal, forestAt, FOREST_LAST, type Row } from "./forest"

/* ───────── ejes del atlas ───────── */

export type AxisKey = "bosque" | "vida" | "emisiones" | "salud"
export const AXES: { key: AxisKey; label: string; icon: LucideIcon; color: string; question: string }[] = [
  { key: "bosque", label: "Bosque", icon: Trees, color: "#4cc38a", question: "¿Cuánto bosque queda y cuánto se pierde?" },
  { key: "vida", label: "Especies", icon: PawPrint, color: "#e3b04b", question: "¿Qué vida está en peligro?" },
  { key: "emisiones", label: "Emisiones", icon: Factory, color: "#e0795b", question: "¿Quién contamina? Total, per cápita, histórico y por consumo." },
  { key: "salud", label: "Salud", icon: HeartPulse, color: "#d66ba0", question: "¿Dónde mata la contaminación?" },
]
export const axisByKey = Object.fromEntries(AXES.map(a => [a.key, a])) as Record<AxisKey, (typeof AXES)[number]>

/* ───────── catálogo ───────── */

type Ext = keyof typeof raw.indicators
const ext = raw.indicators
const extVal = (k: Ext) => (r: Row) => (ext[k].values as Record<string, number>)[r.iso3] ?? null

export type IndicatorId =
  | "f2000" | "fnow" | "change" | "gfw_loss" | "gfw_cum" | "gfw_perm" | "co2_luc"
  | "species" | "rli" | "rli_change" | "prot_land" | "prot_marine"
  | "co2_total" | "co2_pc" | "co2_cum_share" | "co2_cons_pc"
  | "pm25" | "mort_air" | "mort_wash"

export type Indicator = {
  id: IndicatorId
  axis: AxisKey
  label: string
  title: string
  desc: string
  icon: LucideIcon
  year: string
  source: { name: string; url: string }
  get: (r: Row) => number | null
  /** Serie anual (solo algunos indicadores): valor en un año concreto, para la línea de tiempo. */
  series?: (r: Row, year: number) => number | null
  color: (v: number) => string
  fmt: (v: number | null | undefined) => string
  /** Para los rankings: valores altos son peores (true), mejores (false) o es bidireccional (null). */
  highIsWorse: boolean | null
  gradient: string
  ticks: string[]
}

const nf = (d: number) => new Intl.NumberFormat("es", { maximumFractionDigits: d, minimumFractionDigits: d })
const nf0 = nf(0), nf1 = nf(1), nf2 = nf(2)
const unit = (f: Intl.NumberFormat, u: string, sign = false) =>
  (v: number | null | undefined) => (v == null ? "—" : `${sign && v > 0 ? "+" : ""}${f.format(v)}${u ? ` ${u}` : ""}`)

const STOPS = range(0, 1.0001, 0.1)
const clipped = (i: (t: number) => string, a = 0.08, b = 0.92) => (t: number) => i(a + t * (b - a))
const linGrad = (c: (v: number) => string, vs: number[]) => `linear-gradient(90deg, ${vs.map(c).join(",")})`

function seq(i: (t: number) => string, max: number, min = 0) {
  const s = scaleSequential(clipped(i)).domain([min, max]).clamp(true)
  return { color: (v: number) => s(v), gradient: linGrad(s, STOPS.map(t => min + t * (max - min))) }
}
function log(i: (t: number) => string, min: number, max: number) {
  const s = scaleSequentialLog(clipped(i)).domain([min, max]).clamp(true)
  return { color: (v: number) => s(Math.max(min, v)), gradient: linGrad(s, STOPS.map(t => min * Math.pow(max / min, t))) }
}
function div(i: (t: number) => string, ext: number, symlog = false) {
  const s = (symlog ? scaleDivergingSymlog(clipped(i, 0.1, 0.9)) : scaleDiverging(clipped(i, 0.1, 0.9))).domain([-ext, 0, ext]).clamp(true)
  const xs = symlog
    ? STOPS.map(t => { const u = t * 2 - 1; return Math.sign(u) * (Math.pow(ext + 1, Math.abs(u)) - 1) })
    : STOPS.map(t => -ext + t * 2 * ext)
  return { color: (v: number) => s(v), gradient: linGrad(s, xs) }
}

/* ───────── Global Forest Watch: pérdida anual de cobertura arbórea ───────── */

export const gfw = raw.gfw as {
  years: number[]
  loss: Record<string, (number | null)[]>
  drivers: Record<string, Partial<Record<DriverKey, number>>>
  world: { loss: number[]; drivers: Record<DriverKey, number[]> }
}
export type DriverKey = "agri" | "commod" | "settle" | "shift" | "logging" | "fire" | "natural"
/** Causas de pérdida (modelo de WRI). Las tres primeras son deforestación permanente. */
export const DRIVERS: { key: DriverKey; label: string; color: string; permanent: boolean }[] = [
  { key: "agri", label: "Agricultura permanente", color: "#e0795b", permanent: true },
  { key: "commod", label: "Minería y energía", color: "#b0563c", permanent: true },
  { key: "settle", label: "Urbanización e infraestructura", color: "#d9b44a", permanent: true },
  { key: "shift", label: "Agricultura itinerante", color: "#c9a46a", permanent: false },
  { key: "logging", label: "Tala forestal", color: "#6fbf73", permanent: false },
  { key: "fire", label: "Incendios", color: "#f2a541", permanent: false },
  { key: "natural", label: "Otras perturbaciones naturales", color: "#4fb3a9", permanent: false },
]
export const GFW_FIRST = gfw.years[0], GFW_LAST = gfw.years[gfw.years.length - 1]
const lossAt = (r: Row, y: number) => gfw.loss[r.iso3]?.[y - GFW_FIRST] ?? null
const lossCum = (r: Row) => { const s = gfw.loss[r.iso3]; return s ? s.reduce<number>((a, v) => a + (v ?? 0), 0) : null }
export const permShare = (r: Row) => {
  const d = gfw.drivers[r.iso3]
  if (!d) return null
  const tot = DRIVERS.reduce((a, k) => a + (d[k.key] ?? 0), 0)
  return tot < 1000 ? null : (DRIVERS.filter(k => k.permanent).reduce((a, k) => a + (d[k.key] ?? 0), 0) / tot) * 100
}
const fmtHa = (v: number | null | undefined) =>
  v == null ? "—" : v >= 1e6 ? `${nf1.format(v / 1e6)} M ha` : v >= 1e4 ? `${nf0.format(v / 1e3)} mil ha` : `${nf0.format(v)} ha`
const GFW = { name: "Global Forest Watch vía Our World in Data", url: "https://www.globalforestwatch.org/dashboards/global/" }

const FAO = { name: "FAO FRA vía Banco Mundial", url: "https://data.worldbank.org/indicator/AG.LND.FRST.ZS" }
const GCP = { name: "Global Carbon Project vía Our World in Data", url: "https://ourworldindata.org/co2-and-greenhouse-gas-emissions" }
const yr = (k: Ext) => String(ext[k].year)

const speciesMax = Math.max(...rows.map(r => speciesTotal(r) ?? 0))

export const INDICATORS: Indicator[] = [
  { id: "fnow", axis: "bosque", label: String(FOREST_LAST), title: "Bosque (% de la tierra)", icon: CalendarDays, year: String(FOREST_LAST),
    desc: `Superficie forestal como porcentaje de la superficie terrestre (FAO), serie anual 2000–${FOREST_LAST}. Mueve la línea de tiempo para ver cada año.`, source: FAO,
    get: r => r.fNow, series: forestAt, fmt: unit(nf1, "%"), highIsWorse: false, ...seq(interpolateYlGn, 85), ticks: ["0", "42", "≥ 85"] },
  { id: "f2000", axis: "bosque", label: "2000", title: "Bosque en 2000 (% de la tierra)", icon: CalendarDays, year: "2000",
    desc: "Superficie forestal como porcentaje de la superficie terrestre (FAO).", source: FAO,
    get: r => r.f2000, fmt: unit(nf1, "%"), highIsWorse: false, ...seq(interpolateYlGn, 85), ticks: ["0", "42", "≥ 85"] },
  { id: "change", axis: "bosque", label: "Cambio", title: `Cambio de bosque 2000–${FOREST_LAST} (pp)`, icon: ArrowLeftRight, year: `2000–${FOREST_LAST}`,
    desc: "Diferencia en puntos porcentuales de superficie terrestre con bosque.", source: FAO,
    get: r => r.change_pp, fmt: unit(nf1, "pp", true), highIsWorse: false, ...div(interpolateBrBG, 15), ticks: ["≤ −15", "0", "≥ +15"] },
  { id: "gfw_loss", axis: "bosque", label: "Anual", title: "Pérdida de cobertura arbórea (ha/año, log.)", icon: Axe, year: String(GFW_LAST),
    desc: "Hectáreas de cobertura arbórea perdidas cada año, por satélite (Landsat). Incluye incendios y tala que pueden regenerarse: no toda pérdida es deforestación.", source: GFW,
    get: r => lossAt(r, GFW_LAST), series: lossAt, fmt: fmtHa, highIsWorse: true, ...log(interpolateYlOrRd, 100, 3e6), ticks: ["≤ 100 ha", "17 mil", "≥ 3 M"] },
  { id: "gfw_cum", axis: "bosque", label: "Acumulada", title: `Pérdida acumulada ${GFW_FIRST}–${GFW_LAST} (ha, log.)`, icon: Sigma, year: `${GFW_FIRST}–${GFW_LAST}`,
    desc: "Suma de toda la cobertura arbórea perdida desde 2001 (Global Forest Watch).", source: GFW,
    get: lossCum, fmt: fmtHa, highIsWorse: true, ...log(interpolateOrRd, 1000, 7e7), ticks: ["≤ 1 mil", "260 mil", "≥ 70 M"] },
  { id: "gfw_perm", axis: "bosque", label: "Permanente", title: "Pérdida que es deforestación permanente (%)", icon: Tractor, year: `${GFW_FIRST}–${GFW_LAST}`,
    desc: "Parte de la pérdida causada por agricultura permanente, minería y energía, o urbanización: el bosque no vuelve. El resto (incendios, tala, cultivo itinerante) puede regenerarse.", source: GFW,
    get: permShare, fmt: unit(nf0, "%"), highIsWorse: true, ...seq(interpolateYlOrRd, 80), ticks: ["0", "40", "≥ 80"] },
  { id: "co2_luc", axis: "bosque", label: "CO₂", title: `CO₂ por cambio de uso del suelo, ${yr("co2_luc")} (Mt)`, icon: Flame, year: yr("co2_luc"),
    desc: "Emisiones netas por deforestación y cambio de uso del suelo. Negativo: el país absorbe más de lo que emite por este concepto.", source: GCP,
    get: extVal("co2_luc"), fmt: unit(nf1, "Mt"), highIsWorse: true, ...div((t: number) => interpolateBrBG(1 - t), 1000, true), ticks: ["sumidero", "0", "≥ 1000 Mt"] },

  { id: "species", axis: "vida", label: "Amenazadas", title: "Especies amenazadas (escala log.)", icon: PawPrint, year: "2022",
    desc: "Mamíferos, aves, peces y plantas en peligro crítico, en peligro o vulnerables (Lista Roja de la UICN).",
    source: { name: "UICN vía Banco Mundial", url: "https://data.worldbank.org/indicator/EN.MAM.THRD.NO" },
    get: speciesTotal, fmt: unit(nf0, ""), highIsWorse: true, ...log(interpolateYlOrRd, 5, speciesMax), ticks: ["≤ 5", String(Math.round(Math.sqrt(5 * speciesMax))), nf0.format(speciesMax)] },

  { id: "rli", axis: "vida", label: "Red List Index", title: `Índice de la Lista Roja, ${yr("rli")}`, icon: ClipboardList, year: yr("rli"),
    desc: "Riesgo de extinción agregado de las especies del país (ODS 15.5.1). 1 = ninguna amenazada; 0 = todas extintas. Cuanto más bajo, peor.",
    source: { name: "UICN / ONU (ODS 15.5.1) vía OWID", url: "https://ourworldindata.org/grapher/red-list-index" },
    get: extVal("rli"), fmt: unit(nf2, ""), highIsWorse: false, ...seq(interpolateRdYlGn, 1, 0.5), ticks: ["≤ 0,50", "0,75", "1"] },
  { id: "rli_change", axis: "vida", label: "Deterioro", title: `Cambio del índice de la Lista Roja, 2000–${yr("rli")}`, icon: TrendingDown, year: `2000–${yr("rli")}`,
    desc: "Diferencia del Red List Index desde 2000. Negativo: las especies del país están hoy más cerca de la extinción. En territorios muy pequeños es menos fiable.",
    source: { name: "UICN / ONU (ODS 15.5.1) vía OWID", url: "https://ourworldindata.org/grapher/red-list-index" },
    get: extVal("rli_change"), fmt: unit(nf2, "", true), highIsWorse: false, ...div(interpolateRdYlGn, 0.1), ticks: ["≤ −0,10", "0", "≥ +0,10"] },
  { id: "prot_land", axis: "vida", label: "Protegido tierra", title: `Superficie terrestre protegida, ${yr("prot_land")} (%)`, icon: Mountain, year: yr("prot_land"),
    desc: "Porcentaje de la tierra en áreas protegidas (WDPA). Meta mundial 30×30 (Marco de Kunming-Montreal): 30 % en 2030.",
    source: { name: "UNEP-WCMC vía Banco Mundial", url: "https://data.worldbank.org/indicator/ER.LND.PTLD.ZS" },
    get: extVal("prot_land"), fmt: unit(nf1, "%"), highIsWorse: false, ...seq(interpolateGreens, 45), ticks: ["0", "meta 30", "≥ 45"] },
  { id: "prot_marine", axis: "vida", label: "Protegido mar", title: `Aguas territoriales protegidas, ${yr("prot_marine")} (%)`, icon: Anchor, year: yr("prot_marine"),
    desc: "Porcentaje de las aguas territoriales en áreas marinas protegidas (WDPA). Meta 30×30: 30 % en 2030.",
    source: { name: "UNEP-WCMC vía Banco Mundial", url: "https://data.worldbank.org/indicator/ER.MRN.PTMR.ZS" },
    get: extVal("prot_marine"), fmt: unit(nf1, "%"), highIsWorse: false, ...seq(interpolateBlues, 45), ticks: ["0", "meta 30", "≥ 45"] },

  { id: "co2_total", axis: "emisiones", label: "Total", title: `CO₂ fósil emitido en ${yr("co2_total")} (Mt, log.)`, icon: Factory, year: yr("co2_total"),
    desc: "Emisiones territoriales de CO₂ de combustibles fósiles y cemento. Las del último año son una estimación preliminar del Global Carbon Project.", source: GCP,
    get: extVal("co2_total"), fmt: unit(nf1, "Mt"), highIsWorse: true, ...log(interpolateOrRd, 1, 12000), ticks: ["≤ 1", "110", "≥ 12 000"] },
  { id: "co2_pc", axis: "emisiones", label: "Per cápita", title: `CO₂ por habitante, ${yr("co2_pc")} (t)`, icon: UserRound, year: yr("co2_pc"),
    desc: "Toneladas de CO₂ fósil por persona y año. Muestra el estilo de vida, no el tamaño del país.", source: GCP,
    get: extVal("co2_pc"), fmt: unit(nf2, "t"), highIsWorse: true, ...seq(interpolateOrRd, 20), ticks: ["0", "10", "≥ 20"] },
  { id: "co2_cum_share", axis: "emisiones", label: "Histórico", title: "Parte del CO₂ emitido desde 1750 (%, log.)", icon: History, year: `1750–${yr("co2_cum_share")}`,
    desc: "Porcentaje de todo el CO₂ fósil acumulado en la atmósfera desde la Revolución Industrial: la responsabilidad histórica.", source: GCP,
    get: extVal("co2_cum_share"), fmt: unit(nf2, "%"), highIsWorse: true, ...log(interpolateRdPu, 0.01, 20), ticks: ["≤ 0,01", "0,45", "≥ 20"] },
  { id: "co2_cons_pc", axis: "emisiones", label: "Consumo", title: `CO₂ por consumo por habitante, ${yr("co2_cons_pc")} (t)`, icon: ShoppingBag, year: yr("co2_cons_pc"),
    desc: "Emisiones atribuidas a lo que el país consume, incluidas las importaciones y restando las exportaciones. Solo 120 países.", source: GCP,
    get: extVal("co2_cons_pc"), fmt: unit(nf2, "t"), highIsWorse: true, ...seq(interpolateBuPu, 20), ticks: ["0", "10", "≥ 20"] },

  { id: "pm25", axis: "salud", label: "PM2,5", title: `Exposición a PM2,5, ${yr("pm25")} (µg/m³, log.)`, icon: Wind, year: yr("pm25"),
    desc: "Concentración media anual de partículas finas que respira la población. Guía de la OMS: 5 µg/m³.",
    source: { name: "Banco Mundial (EN.ATM.PM25.MC.M3)", url: "https://data.worldbank.org/indicator/EN.ATM.PM25.MC.M3" },
    get: extVal("pm25"), fmt: unit(nf1, "µg/m³"), highIsWorse: true, ...log(interpolatePuRd, 3, 80), ticks: ["≤ 3", "15", "≥ 80"] },
  { id: "mort_air", axis: "salud", label: "Muertes aire", title: `Muertes por aire contaminado, ${yr("mort_air")} (por 100 000)`, icon: HeartPulse, year: yr("mort_air"),
    desc: "Mortalidad atribuida a la contaminación del aire exterior y doméstica, estandarizada por edad (OMS).",
    source: { name: "OMS vía Banco Mundial (SH.STA.AIRP.P5)", url: "https://data.worldbank.org/indicator/SH.STA.AIRP.P5" },
    get: extVal("mort_air"), fmt: unit(nf0, "/100 000"), highIsWorse: true, ...seq(interpolateYlOrRd, 250), ticks: ["0", "125", "≥ 250"] },
  { id: "mort_wash", axis: "salud", label: "Muertes agua", title: `Muertes por agua insegura, ${yr("mort_wash")} (por 100 000)`, icon: Droplets, year: yr("mort_wash"),
    desc: "Mortalidad atribuida a agua no potable, saneamiento inseguro y falta de higiene (OMS).",
    source: { name: "OMS vía Banco Mundial (SH.STA.WASH.P5)", url: "https://data.worldbank.org/indicator/SH.STA.WASH.P5" },
    get: extVal("mort_wash"), fmt: unit(nf1, "/100 000"), highIsWorse: true, ...log(interpolateBuPu, 0.1, 100), ticks: ["≤ 0,1", "3", "≥ 100"] },
]
export const indicatorById = Object.fromEntries(INDICATORS.map(i => [i.id, i])) as Record<IndicatorId, Indicator>
export const indicatorsOf = (a: AxisKey) => INDICATORS.filter(i => i.axis === a)

/** Puesto de cada país en cada indicador (1 = el peor o el que más). */
const rankCache = new Map<IndicatorId, Map<string, [number, number]>>()
export function rankOf(id: IndicatorId, iso3: string): [number, number] | null {
  let m = rankCache.get(id)
  if (!m) {
    const ind = indicatorById[id]
    const vs = rows.map(r => [r.iso3, ind.get(r)] as const).filter((x): x is readonly [string, number] => x[1] != null)
    vs.sort((a, b) => (ind.highIsWorse === false ? a[1] - b[1] : b[1] - a[1]))
    m = new Map(vs.map(([k], i) => [k, [i + 1, vs.length]]))
    rankCache.set(id, m)
  }
  return m.get(iso3) ?? null
}

export const world = raw.meta.world
export const extYear = (k: Ext) => ext[k].year
export const fmtNum = (v: number, d = 0) => nf(d).format(v)

/** Color de texto legible sobre fondo oscuro: el color del valor, aclarado. */
export const textColor = (c: string) => interpolateRgb(c, "#fff7d6")(0.4)

/** Living Planet Index (WWF/ZSL): abundancia media de poblaciones de vertebrados vigiladas, 1970 = 100. */
export const lpi = raw.lpi as { label: string; points: [number, number][] }[]

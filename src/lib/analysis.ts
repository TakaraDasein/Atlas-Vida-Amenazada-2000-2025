import { median } from "d3-array"
import { rows, type Row } from "./forest"
import { indicatorById, type IndicatorId } from "./indicators"

/**
 * Análisis transversal sin índice compuesto: no se suman valores con pesos,
 * solo se cuenta en cuántos indicadores un país está en el 20 % peor.
 */

/** Indicadores de daño sufrido (no de responsabilidad). Para cada uno, qué extremo es el peor. */
export const PRESSURE: IndicatorId[] = ["change", "gfw_perm", "species", "rli_change", "prot_land", "pm25", "mort_air", "mort_wash"]
const WORST = 0.2
const MIN_DATA = 6

const cutoffs = Object.fromEntries(PRESSURE.map(id => {
  const ind = indicatorById[id]
  const vs = rows.map(r => ind.get(r)).filter((v): v is number => v != null).sort((a, b) => a - b)
  const low = ind.highIsWorse === false
  const q = low ? vs[Math.floor(vs.length * WORST)] : vs[Math.ceil(vs.length * (1 - WORST)) - 1]
  return [id, { q, low }]
})) as Record<IndicatorId, { q: number; low: boolean }>

export type Pressure = { r: Row; hits: IndicatorId[]; n: number }
export const pressure: Pressure[] = rows
  .filter(r => r.source === "wb_fao")
  .map(r => {
    const have = PRESSURE.filter(id => indicatorById[id].get(r) != null)
    const hits = have.filter(id => { const v = indicatorById[id].get(r)!, c = cutoffs[id]; return c.low ? v <= c.q : v >= c.q })
    return { r, hits, n: have.length }
  })
  .filter(p => p.n >= MIN_DATA)
  .sort((a, b) => b.hits.length - a.hits.length || b.hits.length / b.n - a.hits.length / a.n)

/* ───────── brecha por nivel de ingreso ───────── */

export const INCOME_ORDER = ["HIC", "UMC", "LMC", "LIC"] as const
export const INCOME_COLS: IndicatorId[] = ["co2_pc", "co2_cons_pc", "change", "pm25", "mort_air", "mort_wash"]
export const byIncome = INCOME_ORDER.map(k => {
  const rs = rows.filter(r => r.income === k)
  return {
    k, n: rs.length,
    med: Object.fromEntries(INCOME_COLS.map(id => [id, median(rs, r => indicatorById[id].get(r) ?? undefined) ?? null])) as Record<IndicatorId, number | null>,
  }
})
const m = (k: string, id: IndicatorId) => byIncome.find(g => g.k === k)!.med[id] ?? NaN
/** Cuántas veces más emite por persona el ingreso alto que el bajo, y cuántas veces más mata el aire en el bajo. */
export const incomeGap = {
  co2: m("HIC", "co2_pc") / m("LIC", "co2_pc"),
  cons: m("HIC", "co2_cons_pc") / m("LIC", "co2_cons_pc"),
  air: m("LIC", "mort_air") / m("HIC", "mort_air"),
  water: m("LIC", "mort_wash") / m("HIC", "mort_wash"),
}

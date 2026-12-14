import { useCallback, useDeferredValue, useMemo, useState } from "react"
import { rows, nameEs, trendOf, type RegionKey, type TrendKey } from "./forest"

const toggled = <K,>(set: Set<K>, k: K) => {
  const n = new Set(set)
  if (n.has(k)) n.delete(k)
  else n.add(k)
  return n
}
const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
const searchIndex = new Map(rows.map(r => [r.iso3, `${norm(nameEs(r))} ${norm(r.name)} ${r.iso3.toLowerCase()}`]))

/** Búsqueda síncrona (para Enter): primero los nombres que empiezan por la consulta. */
export function searchRows(query: string) {
  const q = norm(query.trim())
  if (!q) return []
  const hits = rows.filter(r => searchIndex.get(r.iso3)!.includes(q))
  return hits.sort((a, b) => Number(!norm(nameEs(a)).startsWith(q)) - Number(!norm(nameEs(b)).startsWith(q)))
}

/** Estado de filtros del tablero. La búsqueda ignora tildes y busca en español, inglés e ISO-3. */
export function useFilters() {
  const [regions, setRegions] = useState<Set<RegionKey>>(() => new Set())
  const [trends, setTrends] = useState<Set<TrendKey>>(() => new Set())
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [query, setQuery] = useState("")
  const deferredQuery = useDeferredValue(query)

  const filtered = useMemo(() => {
    const q = norm(deferredQuery.trim())
    return rows.filter(r =>
      (!regions.size || regions.has(r.region)) &&
      (!trends.size || trends.has(trendOf(r))) &&
      (!verifiedOnly || r.source === "wb_fao") &&
      (!q || searchIndex.get(r.iso3)!.includes(q)))
  }, [regions, trends, verifiedOnly, deferredQuery])
  const visible = useMemo(() => new Set(filtered.map(r => r.iso3)), [filtered])

  return {
    regions, trends, verifiedOnly, query, filtered, visible,
    active: regions.size + trends.size + Number(verifiedOnly) + Number(!!query),
    toggleRegion: useCallback((k: RegionKey) => setRegions(s => toggled(s, k)), []),
    onlyRegion: useCallback((k: RegionKey) => setRegions(new Set([k])), []),
    toggleTrend: useCallback((k: TrendKey) => setTrends(s => toggled(s, k)), []),
    toggleVerified: useCallback(() => setVerifiedOnly(v => !v), []),
    setQuery,
    clear: useCallback(() => { setRegions(new Set()); setTrends(new Set()); setVerifiedOnly(false); setQuery("") }, []),
  }
}
export type Filters = ReturnType<typeof useFilters>

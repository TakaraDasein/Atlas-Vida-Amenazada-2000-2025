import raw from "@/data/research.json"

export type Research = { n: number; n2020: number; url: string }
const items = raw.items as Record<string, { n: number | null; n2020: number | null; url: string }>

/** Publicaciones en OpenAlex que mencionan el lugar en título o resumen (desde 2000). */
export const researchOf = (id: string): Research | null => {
  const r = items[id]
  return r && r.n != null && r.n2020 != null ? { n: r.n, n2020: r.n2020, url: r.url } : null
}
export const researchMeta = raw.meta

import raw from "@/data/sites.json"
import { Axe, Flame, Radiation, Trash2, Droplets, Factory, Pickaxe, FlaskConical, Fuel, type LucideIcon } from "lucide-react"

export type SiteType =
  | "deforestacion" | "fuego" | "radiactivo" | "residuos" | "agua" | "metales" | "quimico" | "petroleo" | "mineria"

export type Site = {
  id: string
  name: string
  iso3: string[]
  type: SiteType
  lat: number
  lng: number
  year: string
  desc: string
  wiki: string
  refs: [string, string][]
  /** Sentencias, acuerdos y litigios: [texto, url o null]. */
  legal?: [string, string | null][]
  /** Estudios académicos revisados por pares: [cita, DOI]. */
  studies?: [string, string][]
  image: { src: string; license: string; artist: string; page: string } | null
}

export const SITE_TYPES: Record<SiteType, { label: string; icon: LucideIcon; color: string; group: "bosque" | "contaminacion" }> = {
  deforestacion: { label: "Deforestación", icon: Axe, color: "#e39a5e", group: "bosque" },
  fuego: { label: "Incendios", icon: Flame, color: "#ff7a45", group: "bosque" },
  mineria: { label: "Minería", icon: Pickaxe, color: "#c9a26b", group: "contaminacion" },
  metales: { label: "Metales pesados", icon: Factory, color: "#d5dde8", group: "contaminacion" },
  quimico: { label: "Químicos", icon: FlaskConical, color: "#c58af9", group: "contaminacion" },
  petroleo: { label: "Petróleo", icon: Fuel, color: "#c49a6c", group: "contaminacion" },
  agua: { label: "Agua", icon: Droplets, color: "#4fb3d9", group: "contaminacion" },
  residuos: { label: "Residuos", icon: Trash2, color: "#9fb86a", group: "contaminacion" },
  radiactivo: { label: "Radiactivo", icon: Radiation, color: "#f2d04b", group: "contaminacion" },
}

export const sites = raw as Site[]
export const siteById = new Map(sites.map(s => [s.id, s]))
export const sitesByIso3 = new Map<string, Site[]>()
for (const s of sites) for (const c of s.iso3) sitesByIso3.set(c, [...(sitesByIso3.get(c) ?? []), s])

/** Ilustración dibujada propia de cada sitio (scripts/build_site_art.py). */
export const siteArt = (id: string) => `/sites/art/${id}.svg`

import { Droplet, Fuel, FlaskConical, Droplets, type LucideIcon } from "lucide-react"
import raw from "@/data/spills.json"

export type SpillProduct = "crudo" | "fuel" | "diesel" | "quimico"

export type Spill = {
  id: string
  name: string
  iso3: string
  date: string
  lat: number
  lng: number
  product: SpillProduct
  /** Toneladas aproximadas; null si las fuentes no dan una cifra fiable. */
  tonnes: number | null
  operator: string | null
  cause: string
  /** Situación judicial o sanción conocida. */
  legal: string | null
  refs: [string, string][]
}

export const SPILL_PRODUCTS: Record<SpillProduct, { label: string; icon: LucideIcon; color: string }> = {
  crudo: { label: "Crudo", icon: Droplet, color: "#e8a33d" },
  fuel: { label: "Fuelóleo", icon: Fuel, color: "#d0703c" },
  diesel: { label: "Diésel", icon: Droplets, color: "#f2d04b" },
  quimico: { label: "Químicos y plástico", icon: FlaskConical, color: "#9b6fd0" },
}

export const spillsMeta = raw.meta
export const spills = (raw.spills as Spill[]).slice().sort((a, b) => b.date.localeCompare(a.date))
const MAX_T = Math.max(...spills.map(s => s.tonnes ?? 0))
/** Radio proporcional al área; tamaño fijo pequeño si no hay volumen fiable. */
export const spillRadius = (t: number | null) => (t == null ? 4 : 4 + 10 * Math.sqrt(t / MAX_T))
export const fmtTonnes = (t: number | null) => (t == null ? "volumen sin cifra fiable" : `≈ ${t.toLocaleString("es")} t`)

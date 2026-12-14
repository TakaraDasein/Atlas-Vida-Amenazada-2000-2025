import { Axe, Factory, Flame, Fuel, Mountain, Pickaxe, Zap, Building, type LucideIcon } from "lucide-react"
import raw from "@/data/emitters.json"

export type EmitterSector =
  | "electricity-generation" | "iron-and-steel" | "cement" | "oil-and-gas-refining"
  | "coal-mining" | "oil-and-gas-production" | "forest-land-fires" | "forest-land-clearing"

export type Emitter = {
  id: string
  name: string
  iso3: string
  sector: EmitterSector
  type: string | null
  lat: number
  lng: number
  /** Millones de toneladas de CO₂e (100 años) en el año de referencia. */
  mt: number
  owner: string | null
  url: string
}

export const EMITTER_SECTORS: Record<EmitterSector, { label: string; icon: LucideIcon; color: string }> = {
  "electricity-generation": { label: "Central eléctrica", icon: Zap, color: "#ff8a5c" },
  "iron-and-steel": { label: "Acería", icon: Factory, color: "#c9cdd6" },
  "cement": { label: "Cementera", icon: Building, color: "#b8a99a" },
  "oil-and-gas-refining": { label: "Refinería", icon: Fuel, color: "#d68a3c" },
  "coal-mining": { label: "Mina de carbón", icon: Pickaxe, color: "#8c8c8c" },
  "oil-and-gas-production": { label: "Petróleo y gas", icon: Mountain, color: "#e0b04b" },
  "forest-land-fires": { label: "Incendio forestal", icon: Flame, color: "#ff5a36" },
  "forest-land-clearing": { label: "Desmonte forestal", icon: Axe, color: "#e07b9b" },
}

export const emittersMeta = raw.meta
export const emitters = raw.emitters as Emitter[]
export const emitterById = new Map(emitters.map(e => [e.id, e]))
export const EMITTER_MAX = Math.max(...emitters.map(e => e.mt))
/** Radio del rombo: proporcional al área. */
export const emitterRadius = (mt: number) => 3 + 9 * Math.sqrt(mt / EMITTER_MAX)

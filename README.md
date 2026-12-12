# Densidad Forestal Global 2000–2020

Atlas interactivo (Astro + React + d3) de la cobertura forestal por país, con datos de FAO FRA publicados por el Banco Mundial (WDI).

## Requisitos
- Node ≥ 20
- **pnpm 9.15.4**, el único gestor admitido. Con corepack: `corepack enable`. Todas las dependencias tienen versión exacta y el lockfile es la fuente de verdad.

## Comandos
| Comando | Qué hace |
|---|---|
| `pnpm install --frozen-lockfile` | Instala exactamente lo que fija el lockfile |
| `pnpm dev` | Servidor de desarrollo |
| `pnpm build` | Verificación de tipos (`astro check`) y compilación |
| `pnpm preview` | Sirve la compilación |
| `pnpm data:build` | Regenera `src/data/forest.json` desde la API del Banco Mundial (requiere `pip install pycountry`) |

## Estructura
```
scripts/build_data.py          ETL: Banco Mundial → forest.json + docs/discrepancias_v0.csv
src/data/forest.json           datos limpios (generado)
src/data/forest_density_v0.json datos originales (solo como respaldo y para comparar)
src/data/sources.ts            fuentes institucionales y académicas
src/lib/forest.ts              tipos, índices, escalas, formato
src/lib/useFilters.ts          estado de filtros
src/components/                globo, gráficos, tooltip, secciones
public/countries-110m.json     mapa base local (world-atlas)
public/animals/                recortes de animales (créditos en el pie de página)
docs/AUDITORIA.md              hallazgos de calidad de datos
```

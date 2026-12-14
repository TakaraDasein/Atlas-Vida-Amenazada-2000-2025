# Atlas de la vida amenazada

Atlas interactivo (Astro + React + d3) de las presiones sobre la vida en el planeta, por país, en cuatro ejes:

| Eje | Indicadores | Fuente |
|---|---|---|
| Bosque | serie anual de cobertura 2000–2024 y cambio en pp; pérdida anual 2001–2024 (línea de tiempo), acumulada y su causa; CO₂ por cambio de uso del suelo | FAO FRA vía Banco Mundial; Global Forest Watch; Global Carbon Project |
| Especies | especies amenazadas; Red List Index y su deterioro desde 2000; áreas protegidas terrestres y marinas; Living Planet Index por región y hábitat | UICN, ONU (ODS 15.5.1), UNEP-WCMC, WWF/ZSL |
| Emisiones | CO₂ total, per cápita, acumulado desde 1750, por consumo | Global Carbon Project vía Our World in Data |
| Salud | exposición a PM2,5, muertes por aire contaminado y por agua insegura | Banco Mundial; OMS |

Además, 35 focos documentados de deforestación y contaminación con fuentes, litigios y estudios; un registro de derrames graves 2020–2026 con su situación judicial; y una capa con los 80 mayores focos de emisión del planeta (Climate TRACE). Los indicadores se muestran por separado; no se combinan en un índice único con pesos arbitrarios.

Proyecto nacido como «Densidad Forestal Global 2000–2020».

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
| `pnpm data:sites` | Regenera `src/data/sites.json` y `public/sites/` desde `scripts/build_indicators.py    ETL: OWID/GCP + Banco Mundial (OMS) → indicators.json
scripts/build_emitters.py      ETL: Climate TRACE → emitters.json (mayores focos por sector)
scripts/build_site_art.py      ilustración vectorial propia de cada sitio → public/sites/art/{id}.svg
scripts/sites_curated.json` (comprueba licencias en Commons; requiere `pip install pillow`) |
| `pnpm data:indicators` | Regenera `src/data/indicators.json` (emisiones y salud) desde Our World in Data y el Banco Mundial |
| `pnpm data:emitters` | Regenera `src/data/emitters.json` desde la API de Climate TRACE |
| (manual) | `src/data/spills.json`: registro curado de derrames 2020–2026; se edita a mano |
| `pnpm data:art` | Regenera las ilustraciones dibujadas de cada sitio en `public/sites/art/` |
| `pnpm data:build` | Regenera `src/data/forest.json` desde la API del Banco Mundial (requiere `pip install pycountry`) |

## Estructura
```
scripts/build_data.py          ETL: Banco Mundial (bosque + especies UICN) → forest.json
scripts/build_indicators.py    ETL: OWID/GCP + Banco Mundial (OMS) → indicators.json
scripts/build_emitters.py      ETL: Climate TRACE → emitters.json (mayores focos por sector)
scripts/sites_curated.json     35 sitios documentados (deforestación y contaminación), editable a mano
scripts/build_sites.py         imágenes libres de Commons → public/sites/ + src/data/sites.json
src/data/forest.json           datos limpios (generado)
src/data/forest_density_v0.json datos originales (solo como respaldo y para comparar)
src/data/sources.ts            fuentes institucionales y académicas
src/lib/forest.ts              tipos, índices, escalas, formato
src/lib/indicators.ts          catálogo de indicadores por eje: valor, escala de color, leyenda, fuente, ranking
src/lib/useFilters.ts          estado de filtros
src/components/                globo, gráficos, tooltip, secciones
public/countries-110m.json     mapa base local (world-atlas)
public/animals/                recortes de animales (créditos en el pie de página)
docs/AUDITORIA.md              hallazgos de calidad de datos
```

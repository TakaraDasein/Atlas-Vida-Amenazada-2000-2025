# Auditoría de calidad de datos — Densidad Forestal Global 2000–2020

| # | Hallazgo | Gravedad | Corrección |
|---|----------|----------|------------|
| 1 | El GeoJSON se cargaba desde `assets.codepen.io` y hoy da *Access Denied*: el globo salía vacío | Crítica | Mapa local `public/countries-110m.json` (world-atlas / Natural Earth) |
| 2 | 81 países difieren > 1 pp de la serie FAO/Banco Mundial (p. ej. Vanuatu 36 % frente a 79 %) | Alta | Datos rehechos desde WDI `AG.LND.FRST.ZS`; lista en `discrepancias_v0.csv` |
| 3 | Sin fuente, fecha ni definición de «bosque» | Alta | Campos `source`, `flags` y bloque `meta` |
| 4 | Países y polígonos se unían por nombre en inglés | Media | Unión por código ISO 3166 numérico |
| 5 | `forest_trend` era cambio relativo (Egipto −100 %) y `value` era su valor ×10, sin documentar | Media | `change_pp` (principal) y `change_rel` con aviso `base_pequena` |
| 6 | Fila agregada «World» sin nombre, mezclada con los países | Baja | Retirada y movida a `meta.world` |
| 7 | 126 de 227 filas sin lat/lng | Baja | Completadas con el Banco Mundial |
| 8 | 26 territorios sin dato oficial | — | Se conserva el valor original con el aviso `no_verificado` |

Para regenerar los datos: `pip install pycountry && python scripts/build_data.py`

## Deuda técnica saldada
- pnpm 9.15.4 fijado (`packageManager`, `engines`, `package-manager-strict`) con versiones exactas en todas las dependencias, sin `^` ni `~`. Se quitó `shamefully-hoist` y `strict-peer-dependencies` pasó a `true`. Un `pnpm-workspace.yaml` propio aísla el proyecto.
- Se eliminaron dependencias y código sin uso: `d3` completo (sustituido por sus submódulos), `@astrojs/tailwind`, `@radix-ui/react-slot`, `class-variance-authority`, `clsx`, `tailwind-merge`, `tailwindcss-animate`, `components/ui/*`, `lib/utils.ts`, `Particles.tsx` y los restos de la plantilla shadcn en la configuración de Tailwind y en el CSS.
- `astro check` forma parte de `pnpm build`.
- Rendimiento: el tooltip ya no vuelve a renderizar los gráficos (acciones de contexto estables, una actualización por fotograma); índices y estadísticas se precalculan al cargar; componentes memorizados; el globo se pausa fuera de pantalla; el GeoJSON se carga una sola vez. JS principal: 66 → 55 kB gzip.
- Se quitaron el truco `__redraw` sobre el DOM (ahora es un ref) y el listener de rueda que no se limpiaba. La búsqueda ignora tildes.

## Reencuadre: de «densidad forestal» a atlas de presiones sobre la vida

- **Pregunta central:** dónde y por qué se pierde vida en el planeta, y quién es responsable.
- **Cuatro ejes, sin índice compuesto:**
  - Bosque, especies, emisiones y salud.
  - Cada indicador conserva su unidad, año y fuente.
  - No se suman ejes con pesos arbitrarios.
- **«Quién contamina» se muestra con cuatro medidas:** total, per cápita, histórico desde 1750 y por consumo, porque cada una da un ranking distinto.
- **Biodiversidad y salud humana se separan.** Las muertes por contaminación (OMS) no se mezclan con la pérdida de biodiversidad.
- **Años de referencia:**
  - CO₂ 2025: estimación preliminar del Global Carbon Project.
  - CO₂ por consumo: 2024, solo 120 países.
  - PM2,5: 2023.
  - Mortalidad: 2019, último dato de la OMS.
  - Especies: casi todo 2022.
- **Pendiente:**

## Fase 2: pérdida anual de bosque (Global Forest Watch)

- **Datos:** pérdida de cobertura arbórea 2001–2024 por país y causa dominante (modelo de causas de WRI), vía Our World in Data (CC BY 4.0).
- **Cobertura frente a bosque:** GFW mide cobertura arbórea por satélite y FAO mide uso forestal declarado por los países. Las cifras no son comparables y se muestran como indicadores distintos.
- **No toda pérdida es deforestación.** El indicador «Permanente» separa agricultura permanente, minería y energía, y urbanización (el bosque no vuelve) de incendios, tala y cultivo itinerante (pueden regenerarse).
- **Mínimo de datos:** el porcentaje permanente se omite en países con menos de 1000 ha de pérdida total, porque ahí no es estable.

## Fase 3: biodiversidad

- **Red List Index (ODS 15.5.1):** nivel en 2025 y cambio desde 2000.
  - Las versiones nacionales se desagregan del índice global ponderando por área de distribución.
  - En territorios muy pequeños (Mónaco, isla de Navidad) los cambios son poco fiables; la descripción del indicador lo avisa.
- **Living Planet Index (WWF/ZSL, 2024):**
  - Mide el cambio medio de las poblaciones vigiladas, no el número de animales perdidos. El gráfico lo aclara.
  - Solo existe por región y hábitat, no por país.
- **Áreas protegidas (WDPA):** el porcentaje protegido se compara con la meta 30×30.
- **Corrección:** buscar un país y pulsar Enter podía seleccionar uno equivocado, porque usaba la lista filtrada antes de que se actualizara. Ahora busca de forma síncrona.

## Fase 4: grandes focos de emisión

- **Climate TRACE (API v6, 2024):** los 10 mayores focos de cada sector, en total 80 rombos en el globo con tamaño proporcional a las emisiones.
  - Sectores: centrales eléctricas, acerías, cementeras, refinerías, minas de carbón, campos de petróleo y gas, incendios forestales y desmonte forestal.
  - Se descartan agregados sin ubicación concreta («OtherBasins», «OtherResources»).
- **Cifras modeladas.** Son estimaciones por satélite e IA, en CO₂ equivalente a 100 años; no son cifras declaradas por las empresas. La interfaz lo indica.
- **Incendios activos (NASA FIRMS).** No se incluyeron porque la API exige una clave personal (MAP_KEY, gratuita). Se pueden añadir cuando haya clave.

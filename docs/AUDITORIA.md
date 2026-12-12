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

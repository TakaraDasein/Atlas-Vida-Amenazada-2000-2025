# Auditoría 2026: vigencia de los datos y fuentes nuevas sobre contaminación, derrames y litigios

Fecha: 2026-12-14. Revisa todo el proyecto. Busca dos cosas: qué datos se quedaron en 2020 cuando ya hay series más recientes, y qué fuentes académicas, judiciales y de registro de derrames se pueden sumar.

## 1. Vigencia de cada dataset

| Archivo / indicador | Último año en el proyecto | Último año disponible hoy | Estado | Acción |
|---|---|---|---|---|
| `forest.json` bosque FAO (WDI `AG.LND.FRST.ZS`) | **2020** (fijado en código) | **2024** por país, 2023 mundial (API Banco Mundial, comprobado); **2025** en FAO FRA 2025 (publicado el 21-10-2025) | **Desfasado 4–5 años** | Ver §2 |
| `forest.json` especies amenazadas (UICN vía WDI) | 2022 | Red List 2025 (vía API UICN, requiere token) | Desfasado | Migrar a API UICN v4 |
| `gfw` pérdida de cobertura (GFW vía OWID) | 2024 | 2025 si GFW ya publicó la serie anual (sale a mediados de año); verificar en OWID | Probablemente desfasado 1 año | Volver a ejecutar `pnpm data:indicators` |
| CO₂ total, per cápita, acumulado, cambio de uso del suelo (GCP) | 2025 (preliminar) | 2025; la edición 2026 del GCP sale en noviembre–diciembre | Vigente | Volver a ejecutar cuando salga el GCP 2026 |
| CO₂ por consumo | 2024 | 2024 | Vigente | — |
| PM2,5 | 2023 | 2023 | Vigente | — |
| Mortalidad por aire y agua (OMS) | **2019** | OMS sigue en 2019; **GBD 2023 (IHME, Lancet 2025)** da serie hasta 2023 | **Desfasado** | Usar GBD como fuente principal y mostrar la OMS al lado |
| Áreas protegidas, Red List Index | 2025 | 2025 | Vigente | — |
| Living Planet Index | 2020 (informe 2024) | Ídem; próximo informe previsto para 2026 | Vigente | Vigilar |
| `emitters.json` Climate TRACE | 2024 | Climate TRACE publica datos mensuales; 2025 completo | Desfasado 1 año | Cambiar `year` en `build_emitters.py` |
| `sites_curated.json` (35 sitios) | rangos como «1964–1992», «2000–2021» | — | Sin situación judicial ni derrames recientes | Ver §3 y §4 |

### Por qué el proyecto se quedó en 2000–2020
- `scripts/build_data.py:49` pide `date=2000:2020` y todo el esquema usa campos fijos `f2000`, `f2020`, `km2_2000`, `km2_2020`, `change_pp`.
- La interfaz (`src/lib/forest.ts`, `Charts.tsx`, `Tooltip.tsx`) lee esos nombres, así que cambiar el año exige tocar el esquema, no solo el ETL.
- El nombre original del proyecto, «Densidad Forestal Global 2000–2020», viene de ahí.

## 2. Propuesta para extender bosque hasta 2024–2025

1. **Serie anual en vez de dos puntos.** Guardar `forest: {años: [...], pct: [...], km2: [...]}` de 1990 a 2024 y calcular el cambio en el cliente con años elegibles. La línea de tiempo (`Timeline.tsx`) ya existe para GFW.
2. **Fuente:** API del Banco Mundial sin rango (`mrv` o `date=1990:2025`). Comprobado hoy: Brasil 2024 = 58,5 %, Colombia 2024 = 53,7 %, mundo 2023 = 31,10 %.
3. **FAO FRA 2025:** añade el año 2025 y la deforestación bruta 2015–2025 (10,9 Mha/año según la FAO). Esto sirve para separar deforestación de cambio neto, algo que hoy el proyecto no puede hacer.
4. Mantener `f2000`/`f2020` como alias durante la transición para no romper componentes.
5. Advertencia de método: las cifras FRA posteriores a 2020 son en muchos países extrapolaciones nacionales y no mediciones. Hay que marcarlas con un `flag`.

## 3. Registros de derrames y contaminación por petróleo (fuentes con datos hasta 2025–2026)

| Fuente | Qué ofrece | Cobertura | Acceso |
|---|---|---|---|
| **SkyTruth Cerulean** | Manchas de petróleo detectadas por radar Sentinel-1, atribuidas a buques (AIS) o infraestructura; casi en tiempo real desde 2026 | Mundial costera, 2020–hoy | API OGC gratuita (skytruth.org/cerulean-api). Son manchas *potenciales* |
| **ITOPF** | Derrames de petroleros >7 t desde 1970; 2025: 6 derrames, ~4000 t | Mundial, buques tanque | Informe anual; también en Our World in Data |
| **NOSDRA Oil Spill Monitor** (Nigeria) | Incidente por incidente: fecha, operador, causa, volumen, coordenadas | 2006–hoy | oilspillmonitor.ng (público) |
| **NUPRC** (Nigeria) | 357 derrames en 2025, 49,6 % por sabotaje según el regulador | 2025 | Informes |
| **OEFA** (Perú) | Emergencias ambientales del Oleoducto Norperuano: 50 en el Tramo II entre 2011 y 2023, y 4 solo en el primer cuatrimestre de 2025 | 2011–2026 | gob.pe/oefa, repositorio.oefa.gob.pe |
| **PHMSA** (EE. UU.) | Incidentes en oleoductos y gasoductos con volumen y coordenadas | 1986–hoy | Descarga CSV; el sitio bloquea peticiones automáticas (403), así que hay que bajarlo a mano |
| **BSEE** (EE. UU.) | Incidentes y derrames costa afuera | 1964–hoy | CSV |
| **NOAA IncidentNews** | Fichas de derrames con respuesta federal | Mundial / EE. UU. | Web |
| **Global Energy Monitor** (GOGET, oleoductos) | Campos petroleros y oleoductos con operador y coordenadas | Mundial | CC BY 4.0 |
| **Global Tailings Portal** (GRID-Arendal) | Presas de relaves mineros declaradas | Mundial | Relevante para Mariana y Brumadinho |

**Para pensar el diseño:** Cerulean + NOSDRA + OEFA permitirían una capa nueva «Derrames 2020–2026» en el globo, con el mismo patrón que `emitters.json`. Un script nuevo, `build_spills.py`, la generaría.

## 4. Litigios contra petroleras y empresas contaminantes

### Bases de datos sistemáticas
- **Sabin Center (Columbia) – Climate Change Litigation Databases** (climatecasechart.com): casos de EE. UU. y del resto del mundo, con país, demandado y estado.
- **LSE Grantham Institute – Global Trends in Climate Change Litigation** (edición 2026, junio de 2026): más de 3000 casos acumulados desde 1986 sobre datos del Sabin Center. Hay que comprobar las cifras exactas de la edición 2026 en el informe antes de publicarlas.
- **EJAtlas (ICTA-UAB)**: más de 4300 conflictos socioambientales georreferenciados. Según su análisis de 2024, el petróleo es el producto en disputa en el 11 % de los casos y los combustibles fósiles con la generación de energía causan el 19 %. Es **la fuente académica más útil para el atlas**: incluye coordenadas, empresas e intensidad del conflicto. No ofrece descarga masiva pública; se puede pedir el volcado al equipo.
- **Business & Human Rights Resource Centre**: seguimiento de demandas contra empresas.

### Casos vinculados a los sitios que el proyecto ya tiene
| Sitio (`id`) | Situación judicial a 2025–2026 |
|---|---|
| `ogoniland` | *Alame y otros contra Shell* ([2025] EWHC 1539 (KB), 20-06-2025): el Tribunal Superior de Londres resolvió que Shell plc y su antigua filial pueden ser responsables de la contaminación heredada en Bille y Ogale, y rechazó la prescripción. Es una decisión preliminar: el juicio de fondo está previsto para 2027. Antecedentes: *Okpabi contra Shell* (Tribunal Supremo del Reino Unido, 2021) y el caso de los cuatro agricultores contra Shell (La Haya, 2021) |
| `lago-agrio` | Caso Chevron–Ecuador: sentencia ecuatoriana de 9500 M USD (2011), anulada en la práctica por el laudo arbitral de La Haya a favor de Chevron (2018). Aquí conviene sumar la sentencia de 2021 sobre los **mecheros** (Sucumbíos), que ordena eliminar la quema de gas |
| `la-oroya` | Corte Interamericana, *Habitantes de La Oroya contra Perú*: sentencia condenatoria contra el Estado, notificada en 2024. Es el primer fallo de la Corte IDH sobre contaminación atmosférica |
| `deepwater` | Acuerdos de BP por más de 60 000 M USD; está cerrado |
| `mariana` / `brumadinho` | Acuerdo de reparación de Mariana con Samarco, Vale y BHP en Brasil (2024) y juicio contra BHP en Londres. Hay que verificar el estado del fallo |

### Precedentes generales que conviene citar en el atlas
- Opinión consultiva de la **Corte Internacional de Justicia** sobre las obligaciones climáticas de los Estados (julio de 2025).
- **Corte Interamericana, OC-32/25** sobre emergencia climática y derechos humanos (2025).
- *Lliuya contra RWE* (Hamm, mayo de 2025): la demanda se desestimó, pero el tribunal aceptó en principio que un gran emisor puede ser responsable.
- *Milieudefensie contra Shell* (apelación, noviembre de 2024): se revocó la orden de reducir el 45 %, pero se mantuvo que Shell tiene un deber de reducción.

## 5. Literatura académica de referencia

| Tema | Referencia |
|---|---|
| Delta del Níger | PNUMA, *Environmental Assessment of Ogoniland* (2011); programa de limpieza HYPREP |
| Mortalidad infantil y derrames | Bruederle y Hodler (2019), *PNAS*: los derrames cercanos duplican la mortalidad neonatal en Nigeria |
| Amazonía ecuatoriana | San Sebastián y Hurtig (2004), *Rev. Panam. Salud Pública*: cáncer y explotación petrolera; trabajos de la UDAPT y la Universidad Andina Simón Bolívar |
| Amazonía peruana | Estudios del Minsa/CENSOPAS y de la PUCP sobre metales en las cuencas del Corrientes, Pastaza, Tigre y Marañón (Lotes 1AB/192) |
| Carga global | Comisión *Lancet* sobre contaminación y salud (2017; actualización de Fuller et al., 2022, *Lancet Planetary Health*): unos 9 millones de muertes al año |
| Conflictos | Temper, Del Bene y Martínez-Alier (2015), *J. Political Ecology* (EJAtlas) |
| Vertidos de buques | SkyTruth / Dong et al. (2022, *Science*): manchas oceánicas de origen humano |

Para ampliar la búsqueda: OpenAlex (API abierta) con filtros `concept: oil spill` + país + `from_publication_date:2020`. Así se obtiene un conteo de publicaciones por país y universidad y se puede mostrar **qué zonas contaminadas tienen poca investigación**.

## 6. Prioridades recomendadas

1. **Alta:** extender bosque a 1990–2024/2025 con serie anual (§2).
2. **Alta:** cambiar la mortalidad 2019 de la OMS por GBD 2023.
3. **Alta:** crear la capa de derrames 2020–2026 con Cerulean, NOSDRA y OEFA.
4. **Media:** añadir a `sites_curated.json` los campos `litigios: [{caso, tribunal, año, estado, url}]` y `estudios: [...]`, y mostrarlos en `SiteCarousel`.
5. **Media:** volver a ejecutar GFW y Climate TRACE con el año 2025.
6. **Baja:** capa EJAtlas (pedir el volcado) y mapa de densidad de investigación (OpenAlex).

## Aviso
Las cifras de prensa sobre Nigeria no coinciden entre sí: para 2024 se citan 589 y 1170 derrames, según quién analice los datos de NOSDRA. Hay que usar la base original y documentar el corte. Los estados judiciales marcados para verificar deben confirmarse antes de publicarse.

## 7. Estado de la ejecución (2026-12-14)

| # | Tarea | Estado |
|---|---|---|
| 1 | Bosque con serie anual hasta el último año | **Hecho.** `build_data.py` descarga 2000–último año (2024 en 202 territorios; mundo 2023). Campos nuevos: `fNow`, `km2Now`, `yNow` y `series`; `f2020` se conserva. El cambio se mide de 2000 a `yNow`. El indicador «Bosque» admite la línea de tiempo y muestra cualquier año desde 2001. La alerta `serie_corta` marca los países sin el último año. |
| 2 | Mortalidad con GBD 2023 | **Bloqueado.** IHME prohíbe redistribuir los datos y OWID responde 403 a las descargas. Hay que bajarlos a mano del GBD Results Tool (cuenta gratuita) y añadir un lector. Mientras tanto sigue la OMS 2019. |
| 3 | Capa de derrames 2020–2026 | **Hecho (registro curado).** `src/data/spills.json` tiene 12 derrames con volumen, responsable, situación judicial y fuente. Se ven en el globo (botón de gota), en un tooltip y en una sección propia. La API de Cerulean tarda más de 60 s por consulta y NOSDRA no ofrece descarga, así que no se automatizó. |
| 4 | Litigios y estudios en los sitios | **Hecho.** Campos `legal` y `studies` en 7 sitios (Ogoniland, Lago Agrio, La Oroya, Deepwater, Mariana, Brumadinho, Bhopal). Los 5 DOI están verificados en Crossref. Se muestran en el carrusel. |
| 5 | Climate TRACE y GFW 2025 | Climate TRACE pasa a **2025**: se comprobó que es un año completo (mediana 2025/2024 = 0,997 en 94 centrales). GFW sigue en 2024 porque OWID no ha publicado 2025. |
| 6 | EJAtlas y OpenAlex | Pendiente: hay que pedir el volcado al equipo del EJAtlas. |

Para verificar antes de publicar: las situaciones judiciales escritas sin enlace (Chevron, BP, Samarco/Vale, Bhopal, los fallos de La Haya y Okpabi) son hechos muy documentados, pero conviene añadirles la fuente primaria.

## 8. Segunda ronda: interfaz y análisis (2026-12-14)

**Nuevo en la interfaz**
- **Ficha del país:**
  - nivel de ingreso del Banco Mundial;
  - minigráfica del % de bosque 2000–2024;
  - bloque «En este país»: focos documentados, grandes emisores con sus Mt de CO₂e y derrames, que llevan al globo con un clic.
- **Derrames:** franja temporal 2020–2026 con gotas a escala y una lista plegable con responsable, situación judicial, investigación y fuentes. Sustituye a las 12 tarjetas abiertas.
- **«Quien emite no es quien sufre»:** medianas por grupo de ingreso. Una persona en un país de ingreso alto emite 33 veces más CO₂ que una en un país de ingreso bajo, y 41 veces más si se cuenta el consumo. En los países de ingreso bajo el aire contaminado mata 11,6 veces más y el agua insegura 17 veces más.
- **«Donde se acumulan las presiones»:** en cuántos de los 8 indicadores de daño cae cada país dentro del 20 % peor. No es un índice compuesto. Encabezan la lista Eritrea, Burundi, Benín, Costa de Marfil, Camerún y Madagascar.
- **Atención académica (OpenAlex):** n.º de estudios sobre cada sitio y derrame (`scripts/build_research.py` → `src/data/research.json`).
- **Línea de tiempo:** con el indicador «Bosque» muestra el % mundial de cada año, y el último disponible si falta el año elegido.
- **Fuentes:** FRA 2025, ITOPF, Cerulean, NOSDRA, OEFA, Sabin Center, EJAtlas y OpenAlex. Se suman cuatro estudios con DOI verificado.

**Hallazgos de los datos de investigación**
- Hay mucha investigación sobre algunos desastres y muy poca sobre otros. Deepwater Horizon tiene unas 5400 publicaciones y Ogoniland unas 600, con décadas de contaminación.
- Entre los derrames recientes, X-Press Pearl (93) y Norilsk (87) están bien estudiados. La rotura del río Coca (18), Princess Empress (12), Huntington Beach (6) y la bahía de Manila (2) casi no lo están.

**Pendiente**
- Aral, Riachuelo, Mariana y Citarum: OpenAlex devolvió 429 (cuota diaria). Ejecutar `python3 scripts/build_research.py` otro día. Hasta entonces no muestran cifra.
- GBD 2023 (descarga manual) y el volcado del EJAtlas, como en la sección 7.

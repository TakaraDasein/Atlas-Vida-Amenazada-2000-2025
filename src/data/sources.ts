export const INSTITUTIONS = [
  { name: "FAO — Global Forest Resources Assessment 2020", url: "https://www.fao.org/forest-resources-assessment/2020/en/", note: "Fuente estadística oficial de área forestal por país (informes nacionales)." },
  { name: "Banco Mundial — WDI, AG.LND.FRST.ZS", url: "https://data.worldbank.org/indicator/AG.LND.FRST.ZS", note: "Redistribuye la serie FAO con API abierta; fuente de este tablero." },
  { name: "Global Forest Watch (WRI)", url: "https://www.globalforestwatch.org/", note: "Pérdida de cobertura arbórea anual 2001–2024 por satélite (Landsat) y su causa dominante; fuente de la línea de tiempo (vía Our World in Data)." },
  { name: "UNEP-WCMC — Protected Planet (WDPA)", url: "https://www.protectedplanet.net/", note: "Áreas protegidas terrestres y marinas por país (vía Banco Mundial), frente a la meta 30×30." },
  { name: "WWF / ZSL — Living Planet Index", url: "https://www.livingplanetindex.org/", note: "Tendencia media de ~35 000 poblaciones de vertebrados desde 1970 (Living Planet Report 2024)." },
  { name: "ONU — ODS 15.5.1, Red List Index", url: "https://unstats.un.org/sdgs/metadata/?Text=&Goal=15&Target=15.5", note: "Riesgo de extinción agregado por país (UICN y BirdLife)." },
  { name: "Comisión Europea JRC — TMF", url: "https://forobs.jrc.ec.europa.eu/TMF", note: "Bosques tropicales húmedos: deforestación y degradación 1990–hoy." },
  { name: "UICN — Lista Roja (vía Banco Mundial EN.*.THRD.NO)", url: "https://www.iucnredlist.org/", note: "Especies amenazadas por país: mamíferos, aves, peces y plantas." },
  { name: "Pure Earth (antes Blacksmith Institute)", url: "https://www.pureearth.org/", note: "Informes sobre los lugares más contaminados del mundo (2006, 2007 y posteriores)." },
  { name: "PNUMA — Evaluación ambiental de Ogonilandia (2011)", url: "https://www.unep.org/topics/disasters-and-conflicts/country-presence/nigeria/environmental-assessment-ogoniland-report", note: "Referencia sobre contaminación petrolera en el delta del Níger." },
  { name: "Global Carbon Project", url: "https://globalcarbonbudget.org/", note: "Emisiones de CO₂ fósil y por cambio de uso del suelo, territoriales y por consumo, desde 1750." },
  { name: "Our World in Data — CO₂ and GHG emissions", url: "https://github.com/owid/co2-data", note: "Redistribuye los datos del Global Carbon Project por país (CC BY 4.0); fuente del eje Emisiones." },
  { name: "OMS — Global Health Observatory", url: "https://www.who.int/data/gho", note: "Mortalidad atribuible a la contaminación del aire y al agua insegura (vía Banco Mundial, SH.STA.AIRP.P5 / SH.STA.WASH.P5)." },
  { name: "Banco Mundial — PM2,5 (EN.ATM.PM25.MC.M3)", url: "https://data.worldbank.org/indicator/EN.ATM.PM25.MC.M3", note: "Exposición media anual a partículas finas por país." },
  { name: "Climate TRACE", url: "https://climatetrace.org/", note: "Emisiones por instalación (centrales, acerías, cementeras, refinerías, minas, campos de petróleo y gas) e incendios, estimadas por satélite e IA (CC BY 4.0)." },
  { name: "Wikimedia Commons", url: "https://commons.wikimedia.org/", note: "Fotos de los sitios con licencia libre; el crédito figura en cada tarjeta." },
] as const

/** DOI verificados en Crossref. */
export const PAPERS = [
  { cite: "Hansen, M. C. et al. (2013). High-resolution global maps of 21st-century forest cover change. Science, 342, 850–853.", doi: "10.1126/science.1244693" },
  { cite: "FAO (2020). Global Forest Resources Assessment 2020: Main report. Roma.", doi: "10.4060/ca9825en" },
  { cite: "Keenan, R. J. et al. (2015). Dynamics of global forest area: Results from the FAO FRA 2015. Forest Ecology and Management, 352, 9–20.", doi: "10.1016/j.foreco.2015.06.014" },
  { cite: "Curtis, P. G. et al. (2018). Classifying drivers of global forest loss. Science, 361, 1108–1111.", doi: "10.1126/science.aau3445" },
  { cite: "Potapov, P. et al. (2017). The last frontiers of wilderness: Tracking loss of intact forest landscapes from 2000 to 2013. Science Advances, 3, e1600821.", doi: "10.1126/sciadv.1600821" },
  { cite: "Vancutsem, C. et al. (2021). Long-term (1990–2019) monitoring of forest cover changes in the humid tropics. Science Advances, 7, eabe1603.", doi: "10.1126/sciadv.abe1603" },
  { cite: "Pendrill, F. et al. (2022). Disentangling the numbers behind agriculture-driven tropical deforestation. Science, 377, eabm9267.", doi: "10.1126/science.abm9267" },
  { cite: "Landrigan, P. J. et al. (2018). The Lancet Commission on pollution and health. The Lancet, 391, 462–512.", doi: "10.1016/S0140-6736(17)32345-0" },
  { cite: "Fuller, R. et al. (2022). Pollution and health: a progress update. The Lancet Planetary Health, 6, e535–e547.", doi: "10.1016/S2542-5196(22)00090-0" },
  { cite: "Friedlingstein, P. et al. (2025). Global Carbon Budget 2024. Earth System Science Data, 17, 965–1039.", doi: "10.5194/essd-17-965-2025" },
] as const

export const EXTRA_CREDITS = "Tucán pico iris — Charles J. Sharp (CC BY-SA 4.0)"

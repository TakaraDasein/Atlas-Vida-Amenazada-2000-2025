export const INSTITUTIONS = [
  { name: "FAO — Global Forest Resources Assessment 2020", url: "https://www.fao.org/forest-resources-assessment/2020/en/", note: "Fuente estadística oficial de área forestal por país (informes nacionales)." },
  { name: "Banco Mundial — WDI, AG.LND.FRST.ZS", url: "https://data.worldbank.org/indicator/AG.LND.FRST.ZS", note: "Redistribuye la serie FAO con API abierta; fuente de este tablero." },
  { name: "Global Forest Watch (WRI)", url: "https://www.globalforestwatch.org/", note: "Pérdida de cobertura arbórea anual por satélite (Landsat)." },
  { name: "UNEP-WCMC — Protected Planet", url: "https://www.protectedplanet.net/", note: "Áreas protegidas, útil para cruzar con pérdida forestal." },
  { name: "Comisión Europea JRC — TMF", url: "https://forobs.jrc.ec.europa.eu/TMF", note: "Bosques tropicales húmedos: deforestación y degradación 1990–hoy." },
  { name: "IUCN Red List", url: "https://www.iucnredlist.org/", note: "Estado de conservación de las especies forestales (como las ilustradas)." },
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
] as const

export const EXTRA_CREDITS = "Tucán pico iris — Charles J. Sharp (CC BY-SA 4.0)"

"""Construye src/data/indicators.json: indicadores de presión sobre la vida por país.

Fuentes (todas abiertas):
  - Our World in Data, CO2 and GHG emissions dataset (datos del Global Carbon
    Project; CC BY 4.0): emisiones territoriales, per cápita, acumuladas desde
    1750, por consumo y por cambio de uso del suelo.
    https://github.com/owid/co2-data
  - Banco Mundial, WDI:
      EN.ATM.PM25.MC.M3  exposición media a PM2,5 (µg/m³)
      SH.STA.AIRP.P5     mortalidad por contaminación del aire (por 100 000, estandarizada por edad; OMS)
      SH.STA.WASH.P5     mortalidad por agua insegura y falta de saneamiento (por 100 000; OMS)

  - Global Forest Watch (WRI / Universidad de Maryland, Hansen et al. 2013) vía
    Our World in Data: pérdida anual de cobertura arbórea 2001–2024 por país y
    su causa dominante (modelo de causas de WRI, Sims et al. 2025; CC BY 4.0).

  - Red List Index (ODS 15.5.1, UICN/BirdLife vía Naciones Unidas y Our World in Data).
  - Living Planet Index por región (WWF/ZSL, Living Planet Report 2024, vía Our World in Data).
  - Áreas protegidas terrestres y marinas (UNEP-WCMC, WDPA, vía Banco Mundial ER.LND.PTLD.ZS / ER.MRN.PTMR.ZS).

Cada indicador toma un único año de referencia (el último con dato mundial
o el más frecuente), para que los países sean comparables entre sí.

Uso:  python scripts/build_indicators.py
"""
import csv
import io
import json
import pathlib
import urllib.request
from collections import Counter
from datetime import date

ROOT = pathlib.Path(__file__).resolve().parent.parent
UA = {"User-Agent": "life-atlas-build/1.0"}
OWID = "https://raw.githubusercontent.com/owid/co2-data/master/owid-co2-data.csv"
WB = "https://api.worldbank.org/v2"

# id -> (columna OWID, decimales)
OWID_COLS = {
    "co2_total": ("co2", 1),                       # Mt CO2/año
    "co2_pc": ("co2_per_capita", 2),               # t/persona/año
    "co2_cum": ("cumulative_co2", 0),              # Mt CO2 acumuladas desde 1750
    "co2_cum_share": ("share_global_cumulative_co2", 2),  # % del total histórico mundial
    "co2_cons_pc": ("consumption_co2_per_capita", 2),     # t/persona/año por consumo
    "co2_luc": ("land_use_change_co2", 1),         # Mt CO2/año por cambio de uso del suelo
}
WB_CODES = {
    "pm25": ("EN.ATM.PM25.MC.M3", 1),
    "mort_air": ("SH.STA.AIRP.P5", 1),
    "mort_wash": ("SH.STA.WASH.P5", 1),
    "prot_land": ("ER.LND.PTLD.ZS", 1),
    "prot_marine": ("ER.MRN.PTMR.ZS", 1),
}
GRAPHER = "https://ourworldindata.org/grapher/{}.csv?v=1&csvType=full&useColumnShortNames=true"
LPI_REGIONS = {
    "World": "Mundo", "Latin America and the Caribbean": "América Latina y Caribe", "Africa": "África",
    "Asia and Pacific": "Asia y Pacífico", "North America": "Norteamérica", "Europe and Central Asia": "Europa y Asia Central",
    "Freshwater": "Agua dulce", "Marine": "Marino", "Terrestrial": "Terrestre",
}


def grapher(slug):
    return list(csv.DictReader(io.StringIO(fetch(GRAPHER.format(slug)).decode("utf-8"))))


def biodiversity():
    """Red List Index (último año y 2000, para medir el deterioro) y Living Planet Index por región."""
    rli = grapher("red-list-index")
    col = "_15_5_1__er_rsk_lst"
    year = max(int(r["year"]) for r in rli)
    now = {r["code"]: float(r[col]) for r in rli if int(r["year"]) == year and len(r["code"]) == 3 and r[col]}
    base = {r["code"]: float(r[col]) for r in rli if r["year"] == "2000" and len(r["code"]) == 3 and r[col]}
    w = {r["year"]: float(r[col]) for r in rli if r["code"] == "OWID_WRL" and r[col]}
    ind = {
        "rli": {"year": year, "values": {k: round(v, 3) for k, v in now.items()}},
        "rli_change": {"year": year, "values": {k: round(now[k] - base[k], 3) for k in now if k in base}},
    }
    world = {"rli": w.get(str(year)), "rli_change": round(w[str(year)] - w["2000"], 3) if str(year) in w and "2000" in w else None}
    lpi_rows = grapher("living-planet-index-by-region")
    lpi = {}
    for r in lpi_rows:
        if r["entity"] in LPI_REGIONS and r["lpi_final"]:
            lpi.setdefault(r["entity"], {"label": LPI_REGIONS[r["entity"]], "points": []})["points"].append([int(r["year"]), round(float(r["lpi_final"]), 2)])
    for v in lpi.values():
        v["points"].sort()
    return ind, world, list(lpi.values())


def fetch(url, timeout=180):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
        return r.read()


def owid():
    rows = list(csv.DictReader(io.StringIO(fetch(OWID).decode("utf-8"))))
    out, world = {}, {}
    for key, (col, nd) in OWID_COLS.items():
        years = [int(r["year"]) for r in rows if r["country"] == "World" and r[col]]
        # el acumulado por país puede publicarse antes que el mundial: se usa el último año con ambos
        year = max(years)
        vals = {}
        for r in rows:
            iso = r["iso_code"]
            if len(iso) == 3 and int(r["year"]) == year and r[col]:
                vals[iso] = round(float(r[col]), nd)
        if len(vals) < 100:  # año aún incompleto para los países: un año atrás
            year -= 1
            vals = {r["iso_code"]: round(float(r[col]), nd) for r in rows
                    if len(r["iso_code"]) == 3 and int(r["year"]) == year and r[col]}
        w = next(r for r in rows if r["country"] == "World" and int(r["year"]) == year)
        out[key] = {"year": year, "values": vals}
        world[key] = round(float(w[col]), nd) if w[col] else None
    return out, world


def wb(code, nd):
    data = json.loads(fetch(f"{WB}/country/all/indicator/{code}?format=json&per_page=20000&mrnev=1"))[1]
    meta = {c["id"] for c in json.loads(fetch(f"{WB}/country?format=json&per_page=400"))[1]
            if c["region"]["value"].strip() != "Aggregates"}
    year = Counter(r["date"] for r in data if r["value"] is not None).most_common(1)[0][0]
    vals = {r["countryiso3code"]: round(r["value"], nd) for r in data
            if r["value"] is not None and r["date"] == year and r["countryiso3code"] in meta}
    w = next((r["value"] for r in data if r["countryiso3code"] == "WLD" and r["date"] == year), None)
    return {"year": int(year), "values": vals}, (round(w, nd) if w is not None else None)


GFW_TOTAL = "https://ourworldindata.org/grapher/tree-cover-loss.csv?v=1&csvType=full&useColumnShortNames=true"
GFW_DRIVERS = "https://ourworldindata.org/grapher/tree-cover-loss-by-dominant-driver.csv?v=1&csvType=full&useColumnShortNames=true"
DRIVERS = {  # clave corta -> columna OWID
    "agri": "permanent_agriculture", "commod": "hard_commodities", "settle": "settlements__and__infrastructure",
    "shift": "shifting_cultivation", "logging": "logging", "fire": "wildfire", "natural": "other_natural_disturbances",
}


def gfw():
    tot = list(csv.DictReader(io.StringIO(fetch(GFW_TOTAL).decode("utf-8"))))
    drv = list(csv.DictReader(io.StringIO(fetch(GFW_DRIVERS).decode("utf-8"))))
    years = sorted({int(r["year"]) for r in tot})
    idx = {y: i for i, y in enumerate(years)}
    loss = {}
    for r in tot:
        code = "WLD" if r["code"] == "OWID_WRL" else r["code"]
        if len(code) != 3 or not r["tree_cover_loss_ha__category_total"]:
            continue
        loss.setdefault(code, [None] * len(years))[idx[int(r["year"])]] = round(float(r["tree_cover_loss_ha__category_total"]))
    drivers, world_drv = {}, {k: [0] * len(years) for k in DRIVERS}
    for r in drv:
        code = "WLD" if r["code"] == "OWID_WRL" else r["code"]
        if len(code) != 3:
            continue
        for k, col in DRIVERS.items():
            v = r[f"tree_cover_loss_ha__category_{col}"]
            if not v:
                continue
            v = float(v)
            if code == "WLD":
                world_drv[k][idx[int(r["year"])]] = round(v)
            else:
                d = drivers.setdefault(code, {})
                d[k] = d.get(k, 0) + v
    drivers = {c: {k: round(v) for k, v in d.items()} for c, d in drivers.items()}
    if not any(sum(v) for v in world_drv.values()):  # sin fila mundial: se suma por países
        for r in drv:
            if len(r["code"]) == 3:
                for k, col in DRIVERS.items():
                    v = r[f"tree_cover_loss_ha__category_{col}"]
                    if v:
                        world_drv[k][idx[int(r["year"])]] += round(float(v))
    world_loss = loss.pop("WLD", None)
    return {"years": years, "loss": loss, "drivers": drivers, "world": {"loss": world_loss, "drivers": world_drv}}


def main():
    ind, world = owid()
    for key, (code, nd) in WB_CODES.items():
        ind[key], world[key] = wb(code, nd)
    g = gfw()
    bio, bio_world, lpi = biodiversity()
    ind.update(bio)
    world.update(bio_world)
    out = {"meta": {"built": date.today().isoformat(), "world": world}, "indicators": ind, "gfw": g, "lpi": lpi}
    (ROOT / "src/data/indicators.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    for k, v in ind.items():
        print(f"{k:14} {v['year']}  {len(v['values']):3} países  mundo={world[k]}")
    print(f"gfw            {g['years'][0]}–{g['years'][-1]}  {len(g['loss'])} países  causas={len(g['drivers'])}  mundo {g['world']['loss'][-1]} ha")


if __name__ == "__main__":
    main()

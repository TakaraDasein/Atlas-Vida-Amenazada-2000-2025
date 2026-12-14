"""Construye src/data/emitters.json: los mayores focos de emisión del planeta.

Fuente: Climate TRACE (API v6, CC BY 4.0), https://climatetrace.org
Estimaciones por satélite e IA de emisiones de gases de efecto invernadero
(CO2e a 100 años) por instalación o unidad territorial.

Se toman los N mayores de cada sector con fuente puntual (centrales,
acerías, cementeras, refinerías, minas de carbón, campos de petróleo y gas)
y los mayores incendios y desmontes forestales por provincia o municipio.
Se descartan agregados sin ubicación concreta («OtherBasins», «OtherResources»).

Uso:  python scripts/build_emitters.py
"""
import json
import pathlib
import re
import time
import urllib.request
from datetime import date

ROOT = pathlib.Path(__file__).resolve().parent.parent
API = "https://api.climatetrace.org/v6/assets"
UA = {"User-Agent": "life-atlas-build/1.0"}
YEAR = 2024
N = 10
SECTORS = [
    "electricity-generation", "iron-and-steel", "cement", "oil-and-gas-refining",
    "coal-mining", "oil-and-gas-production", "forest-land-fires", "forest-land-clearing",
]
SKIP = re.compile(r"OtherBasins|OtherResources", re.I)


def fetch(sector):
    url = f"{API}?limit=200&year={YEAR}&subsectors={sector}"
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                return json.load(r)["assets"]
        except Exception as e:  # la API a veces corta: se reintenta
            print(f"  {sector}: {e}; reintento")
            time.sleep(3 * (attempt + 1))
    raise RuntimeError(sector)


def clean(name):
    # «Russia_Central Sub-basin - West Siberia_Conventional onshore» -> «Central Sub-basin - West Siberia (Russia)»
    if "_" in name:
        parts = [p for p in name.split("_") if p]
        country, rest = parts[0], parts[1:]
        rest = [p for p in rest if not re.match(r"Conventional|Unconventional|Oil sands", p, re.I)] or parts[1:2]
        return f"{' · '.join(rest)} ({country})"
    return name


def main():
    out = []
    for s in SECTORS:
        assets = [a for a in fetch(s) if not SKIP.search(a["Name"]) and a.get("Centroid") and a["Sector"] == s]
        assets.sort(key=lambda a: -(a["EmissionsSummary"][0]["EmissionsQuantity"] or 0))
        for a in assets[:N]:
            e = next((x for x in a["EmissionsSummary"] if x["Gas"] == "co2e_100yr"), a["EmissionsSummary"][0])
            lng, lat = a["Centroid"]["Geometry"]
            out.append({
                "id": f"ct-{a['Id']}",
                "name": clean(a["Name"]),
                "iso3": a["Country"],
                "sector": s,
                "type": a.get("AssetType") or None,
                "lat": round(lat, 4), "lng": round(lng, 4),
                "mt": round(e["EmissionsQuantity"] / 1e6, 2),
                "owner": (a.get("Owners") or [{}])[0].get("CompanyName"),
                "url": f"https://climatetrace.org/explore?asset={a['Id']}",
            })
        print(f"{s:24} {min(N, len(assets))}")
    data = {"meta": {"built": date.today().isoformat(), "year": YEAR, "source": "Climate TRACE v6 (CC BY 4.0)"}, "emitters": out}
    (ROOT / "src/data/emitters.json").write_text(json.dumps(data, ensure_ascii=False, indent=0))
    print(f"{len(out)} focos")


if __name__ == "__main__":
    main()

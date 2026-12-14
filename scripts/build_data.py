"""Reconstruye src/data/forest.json a partir de fuentes institucionales.

Fuente primaria: Banco Mundial, WDI, indicadores
  AG.LND.FRST.ZS  (área forestal, % de la superficie terrestre)
  AG.LND.FRST.K2  (área forestal, km²)
ambos derivados de FAO, Global Forest Resources Assessment (FRA), y
  EN.MAM/BIR/FSH/HPT.THRD.NO (especies amenazadas, Lista Roja de la UICN).

Fuente secundaria: src/data/forest_density_v0.json (versión original del
proyecto, sin procedencia documentada). Solo se usa cuando el Banco Mundial
no publica el territorio, y se marca como "no verificado".

Uso:  python scripts/build_data.py      (requiere: pip install pycountry)
"""
import json
import pathlib
import urllib.request
from datetime import date

import pycountry

ROOT = pathlib.Path(__file__).resolve().parent.parent
WB = "https://api.worldbank.org/v2"
UA = {"User-Agent": "forest-density-build/1.0"}

# Regiones del Banco Mundial -> clave corta usada en la interfaz
REGION = {
    "LCN": "americas_lac", "NAC": "americas_n", "ECS": "europe_ca",
    "SSF": "africa_ss", "MEA": "mena", "EAS": "asia_pac", "SAS": "asia_s",
}
# Territorios que el BM no cubre: región asignada a mano
REGION_FALLBACK = {
    "AIA": "americas_lac", "BES": "americas_lac", "CUW": "americas_lac", "GUF": "americas_lac",
    "GLP": "americas_lac", "MTQ": "americas_lac", "MSR": "americas_lac", "BLM": "americas_lac",
    "MAF": "americas_lac", "SXM": "americas_lac", "SPM": "americas_n", "COK": "asia_pac",
    "NIU": "asia_pac", "NFK": "asia_pac", "PCN": "asia_pac", "WLF": "asia_pac",
    "GGY": "europe_ca", "JEY": "europe_ca", "MNE": "europe_ca", "SRB": "europe_ca",
    "MYT": "africa_ss", "REU": "africa_ss", "SHN": "africa_ss", "SSD": "africa_ss",
    "SDN": "africa_ss", "ESH": "mena",
}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return json.load(r)


def indicator(code):
    rows = get(f"{WB}/country/all/indicator/{code}?date=2000:2030&format=json&per_page=20000")[1]
    out = {}
    for r in rows:
        if r["value"] is not None:
            out[(r["countryiso3code"], int(r["date"]))] = r["value"]
    return out


SPECIES = {"mam": "EN.MAM.THRD.NO", "bir": "EN.BIR.THRD.NO", "fsh": "EN.FSH.THRD.NO", "plt": "EN.HPT.THRD.NO"}


def latest(code):
    """Último valor disponible por país (especies amenazadas UICN, publicadas por el BM)."""
    rows = get(f"{WB}/country/all/indicator/{code}?format=json&per_page=20000&mrnev=1")[1]
    return {r["countryiso3code"]: (r["value"], int(r["date"])) for r in rows if r["value"] is not None}


def main():
    sp = {k: latest(code) for k, code in SPECIES.items()}
    pct = indicator("AG.LND.FRST.ZS")
    km2 = indicator("AG.LND.FRST.K2")
    meta = {c["id"]: c for c in get(f"{WB}/country?format=json&per_page=400")[1]}
    v0 = {r["country_code"]: r for r in json.loads((ROOT / "src/data/forest_density_v0.json").read_text())}

    # Último año con dato para la mayoría de países (el BM publica con 1–2 años de retraso)
    by_year = {}
    for (c, y) in pct:
        by_year[y] = by_year.get(y, 0) + 1
    LAST = max(y for y, n in by_year.items() if n >= 150)
    YEARS = list(range(2000, LAST + 1))

    codes = {c for c, m in meta.items() if m["region"]["value"].strip() != "Aggregates"} | (set(v0) - {"WLD"})
    rows, issues = [], []
    for iso3 in sorted(codes):
        m, old = meta.get(iso3), v0.get(iso3)
        a, b = pct.get((iso3, 2000)), pct.get((iso3, 2020))
        flags = []
        if a is not None and b is not None:
            source = "wb_fao"
        elif old:
            a, b, source = old["forest_2000"], old["forest_2020"], "v0"
            flags.append("no_verificado")
        else:
            continue  # sin datos en ninguna fuente
        pc = pycountry.countries.get(alpha_3=iso3)
        if iso3 == "XKX":
            pc = None
        region = REGION.get(m["region"]["id"]) if m else None
        region = region or REGION_FALLBACK.get(iso3)
        lat = float(m["latitude"]) if m and m["latitude"] else None
        lng = float(m["longitude"]) if m and m["longitude"] else None

        if source == "wb_fao":
            ys = [y for y in YEARS if (iso3, y) in pct]
            yn = ys[-1]
            now, now_km2 = pct[(iso3, yn)], km2.get((iso3, yn))
            series = [round(pct[(iso3, y)], 2) if (iso3, y) in pct else None for y in YEARS]
            if yn < LAST:
                flags.append("serie_corta")
        else:
            yn, now, now_km2, series = 2020, b, None, None
        change_pp = round(now - a, 2)
        change_rel = round((now - a) / a * 100, 1) if a > 0 else None
        if a < 1:
            flags.append("base_pequena")  # el % relativo es inestable con bases < 1 %
        disc = None
        if old and source == "wb_fao":
            disc = round(max(abs(old["forest_2000"] - a), abs(old["forest_2020"] - b)), 1)
            if disc > 1:
                flags.append("difiere_v0")
                issues.append((iso3, old["forest_2000"], round(a, 1), old["forest_2020"], round(b, 1), disc))
        rows.append({
            "iso3": iso3,
            "iso2": (pc.alpha_2 if pc else (m["iso2Code"] if m else None)),
            "isoN": (pc.numeric if pc else None),
            "name": (m["name"] if m else old["country_name"]),
            "region": region,
            "income": (m["incomeLevel"]["id"] if m and m["incomeLevel"]["id"] != "NA" else None),
            "f2000": round(a, 2), "f2020": round(b, 2),
            "km2_2000": round(km2[(iso3, 2000)]) if (iso3, 2000) in km2 else None,
            "km2_2020": round(km2[(iso3, 2020)]) if (iso3, 2020) in km2 else None,
            "fNow": round(now, 2), "km2Now": round(now_km2) if now_km2 is not None else None, "yNow": yn,
            "series": series,
            "change_pp": change_pp, "change_rel": change_rel,
            "lat": lat if lat is not None else (old or {}).get("lat"),
            "lng": lng if lng is not None else (old or {}).get("lng"),
            "source": source,
            "v0_2000": old["forest_2000"] if old else None,
            "v0_2020": old["forest_2020"] if old else None,
            "flags": flags,
            "species": (
                {k: sp[k][iso3][0] for k in SPECIES if iso3 in sp[k]} | {"year": max(sp[k][iso3][1] for k in SPECIES if iso3 in sp[k])}
                if any(iso3 in sp[k] for k in SPECIES) else None
            ),
        })

    WY = max(y for (c, y) in pct if c == "WLD")
    out = {
        "meta": {
            "built": date.today().isoformat(),
            "indicator": "AG.LND.FRST.ZS / AG.LND.FRST.K2",
            "source": "World Bank WDI (FAO Global Forest Resources Assessment)",
            "definition": "Bosque: tierra > 0,5 ha con árboles > 5 m y cubierta de copas > 10 % (FAO FRA). No incluye uso agrícola o urbano.",
            "n": len(rows),
            "years": YEARS, "lastYear": LAST,
            "world": {"f2000": round(pct[("WLD", 2000)], 2), "f2020": round(pct[("WLD", 2020)], 2),
                      "km2_2000": round(km2[("WLD", 2000)]), "km2_2020": round(km2[("WLD", 2020)]),
                      "yNow": WY, "fNow": round(pct[("WLD", WY)], 2), "km2Now": round(km2[("WLD", WY)]),
                      "series": [round(pct[("WLD", y)], 2) if ("WLD", y) in pct else None for y in YEARS]},
        },
        "rows": rows,
    }
    (ROOT / "src/data/forest.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
    issues.sort(key=lambda r: -r[-1])
    with open(ROOT / "docs/discrepancias_v0.csv", "w") as f:
        f.write("iso3,v0_2000,wb_2000,v0_2020,wb_2020,max_diff_pp\n")
        for r in issues:
            f.write(",".join(map(str, r)) + "\n")
    print(f"{len(rows)} filas · {sum(r['source']=='v0' for r in rows)} sin verificar · {len(issues)} difieren >1 pp de v0")


if __name__ == "__main__":
    main()

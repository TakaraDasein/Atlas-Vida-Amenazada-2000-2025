"""Atención académica a cada sitio y derrame: n.º de publicaciones en OpenAlex
cuyo título o resumen menciona el lugar (desde 2000), y cuántas desde 2020.

Uso: python3 scripts/build_research.py   → src/data/research.json
Las consultas se definen a mano para evitar homónimos (p. ej. «Bhopal» solo con gas).
"""
import json, pathlib, time, urllib.parse, urllib.request
from datetime import date

ROOT = pathlib.Path(__file__).resolve().parent.parent
API = "https://api.openalex.org/works"
UA = {"User-Agent": "life-atlas-build/1.0"}

Q = {
 # sitios documentados
 "amazonia-arco": '"arc of deforestation"', "amazonia-incendios-2019": '"2019" AND Amazon AND (fires OR wildfires)',
 "riau-palma": 'Riau AND (deforestation OR "oil palm")', "bruma-2015": '"2015" AND Indonesia AND haze',
 "gran-chaco": '"Gran Chaco" AND deforestation', "cuenca-congo": '"Congo Basin" AND deforestation',
 "madagascar": 'Madagascar AND deforestation', "tai-cacao": '("Côte d\'Ivoire" OR "Ivory Coast") AND cocoa AND deforestation',
 "bosawas": 'Bosawas', "prey-lang": '"Prey Lang"', "verano-negro": '"Black Summer" AND bushfire',
 "chernobyl": 'Chernobyl OR Chornobyl', "fukushima": 'Fukushima AND (radioactive OR radiation OR cesium OR caesium)',
 "mailuu-suu": '"Mailuu-Suu" OR "Mailuu Suu"', "agbogbloshie": 'Agbogbloshie', "citarum": 'Citarum',
 "norilsk": 'Norilsk', "dzerzhinsk": 'Dzerzhinsk AND (pollution OR chemical)', "lago-agrio": '("Lago Agrio" OR Sucumbíos OR Texaco) AND (oil OR petroleum)',
 "ogoniland": 'Ogoniland OR (Ogoni AND oil)', "deepwater": '"Deepwater Horizon"', "riachuelo": '("Matanza-Riachuelo" OR Riachuelo) AND (pollution OR contamination OR basin) AND Buenos',
 "kabwe": 'Kabwe AND lead', "la-oroya": '"La Oroya"', "cerro-de-pasco": '"Cerro de Pasco"',
 "mariana": '(Fundão OR Samarco OR "Doce River" OR "Rio Doce") AND (dam OR tailings)', "brumadinho": 'Brumadinho', "sukinda": 'Sukinda',
 "bhopal": 'Bhopal AND (gas OR "methyl isocyanate" OR disaster)', "hazaribagh": 'Hazaribagh AND tannery', "tianying": 'Tianying',
 "minamata": '"Minamata disease"', "love-canal": '"Love Canal"', "aral": 'Aral AND (desiccation OR shrinking OR "Aral Sea basin" OR Aralkum OR Amu)',
 "gran-mancha-pacifico": '"Great Pacific Garbage Patch" OR "North Pacific garbage patch"',
 # derrames 2020–2026
 "norilsk-2020": 'Norilsk AND (diesel OR "oil spill")', "coca-2020": '"Coca River" AND (oil OR erosion)',
 "wakashio-2020": 'Wakashio', "xpress-pearl-2021": '"X-Press Pearl"', "orange-county-2021": '"Huntington Beach" AND "oil spill"',
 "callao-2022": '(Callao OR Ventanilla OR Repsol) AND "oil spill"', "keystone-2022": 'Keystone AND pipeline AND spill',
 "princess-empress-2023": '"Princess Empress" OR (Mindoro AND "oil spill")', "tobago-2024": 'Tobago AND "oil spill"',
 "manila-2024": '"Terranova" AND "oil spill"', "kerch-2024": '(Kerch OR Anapa) AND (oil OR "fuel oil" OR mazut) AND spill',
 "norperuano-2025": '("Norperuano" OR "North Peruvian pipeline" OR "Northern Peruvian Pipeline")',
}


def count(q, since):
    url = API + "?" + urllib.parse.urlencode({"filter": f"title_and_abstract.search:{q},from_publication_date:{since}", "per_page": 1})
    for _ in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.load(r)["meta"]["count"]
        except Exception as e:
            print("  reintento", e); time.sleep(3)
    return None


def main():
    out = {}
    for k, q in Q.items():
        a, b = count(q, "2000-01-01"), count(q, "2020-01-01")
        out[k] = {"n": a, "n2020": b, "url": "https://openalex.org/works?filter=" + urllib.parse.quote(f"title_and_abstract.search:{q}")}
        print(f"{k:24} {a!s:>6} {b!s:>6}")
        time.sleep(0.2)
    meta = {"built": date.today().isoformat(), "source": "OpenAlex (CC0)", "desc": "Publicaciones con el lugar en título o resumen, desde 2000 y desde 2020."}
    (ROOT / "src/data/research.json").write_text(json.dumps({"meta": meta, "items": out}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()

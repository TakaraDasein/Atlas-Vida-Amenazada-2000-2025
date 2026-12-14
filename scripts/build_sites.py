"""Genera src/data/sites.json y public/sites/*.webp a partir de scripts/sites_curated.json.

Para cada sitio con imagen, consulta en Wikimedia Commons su licencia y autoría,
descarta lo que no sea libre (dominio público, CC0, CC BY, CC BY-SA) y guarda una
miniatura WebP de 640 px. Los sitios sin imagen libre se muestran con ilustración.

Uso:  python scripts/build_sites.py      (requiere: pip install pillow)
"""
import io
import json
import pathlib
import re
import time
import urllib.error
import urllib.parse
import urllib.request

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
UA = {"User-Agent": "ForestDensityAtlas/1.0 (open-data research)"}
FREE = re.compile(r"^(public domain|pd|cc0|cc[ -]by(-sa)?[ -]?\d)", re.I)


def get(url, binary=False):
    for attempt in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                data = r.read()
                return data if binary else json.loads(data)
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(int(e.headers.get("Retry-After") or 15 * (attempt + 1)))
    raise RuntimeError(f"límite de peticiones: {url}")


def commons_info(files):
    q = {
        "action": "query", "format": "json", "formatversion": "2", "prop": "imageinfo",
        "iiprop": "url|extmetadata", "iiurlwidth": "640",
        "iiextmetadatafilter": "LicenseShortName|Artist|LicenseUrl",
        "titles": "|".join("File:" + f for f in files),
    }
    d = get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(q))
    norm = {n["to"]: n["from"] for n in d["query"].get("normalized", [])}
    out = {}
    for p in d["query"]["pages"]:
        if "imageinfo" not in p:
            continue
        ii = p["imageinfo"][0]
        m = ii.get("extmetadata", {})
        title = norm.get(p["title"], p["title"])[5:]
        out[title] = {
            "thumb": ii["thumburl"],
            "page": ii["descriptionurl"],
            "license": m.get("LicenseShortName", {}).get("value", ""),
            "artist": re.sub(r"<[^>]+>", "", m.get("Artist", {}).get("value", "")).strip()[:80],
        }
    return out


def main():
    sites = json.loads((ROOT / "scripts/sites_curated.json").read_text())
    files = [s["image"] for s in sites if s["image"]]
    info = {}
    for i in range(0, len(files), 40):
        info.update(commons_info(files[i:i + 40]))
        time.sleep(1)
    outdir = ROOT / "public/sites"
    outdir.mkdir(parents=True, exist_ok=True)
    result, skipped = [], []
    for s in sites:
        img = None
        meta = info.get(s["image"]) if s["image"] else None
        if meta and FREE.match(meta["license"]):
            dest = outdir / f"{s['id']}.webp"
            if not dest.exists():
                im = Image.open(io.BytesIO(get(meta["thumb"], binary=True))).convert("RGB")
                im.thumbnail((640, 640))
                im.save(dest, "WEBP", quality=78)
                time.sleep(0.5)
            img = {"src": f"/sites/{s['id']}.webp", "license": meta["license"], "artist": meta["artist"], "page": meta["page"]}
        elif s["image"]:
            skipped.append((s["id"], meta["license"] if meta else "no encontrada en Commons"))
        result.append({k: v for k, v in s.items() if k != "image"} | {"image": img})
    (ROOT / "src/data/sites.json").write_text(json.dumps(result, ensure_ascii=False, indent=1))
    print(f"{len(result)} sitios · {sum(1 for r in result if r['image'])} con foto libre")
    for sid, why in skipped:
        print(f"  sin foto: {sid} ({why})")


if __name__ == "__main__":
    main()

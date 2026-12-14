"""Genera public/sites/art/{id}.svg: una ilustración dibujada para cada sitio documentado.

Cada dibujo es un medallón circular de 64×64 con el color del tipo de impacto
y un motivo propio del caso (el reactor de Chernóbil, la plataforma Deepwater
Horizon, el barco varado del mar de Aral…). Se usan en los marcadores del
globo, el tooltip y el carrusel.

Uso:  python scripts/build_site_art.py
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public/sites/art"

C, D = "#fff7d6", "#0b1f17"          # crema y fondo
GREEN, DGREEN = "#3fa66b", "#1f6b45"
FIRE, FIRE2 = "#ff7a45", "#ffd166"
WATER, OIL, MUD, ROCK = "#4fb3d9", "#141414", "#8a5a3b", "#9a8c7a"
SMOKE = "#6b6f6a"

TYPE_COLOR = {
    "deforestacion": "#e39a5e", "fuego": "#ff7a45", "mineria": "#c9a26b", "metales": "#d5dde8",
    "quimico": "#c58af9", "petroleo": "#c49a6c", "agua": "#4fb3d9", "residuos": "#9fb86a", "radiactivo": "#f2d04b",
}

# ───────── primitivas ─────────

def tree(x, y, s=1.0, c=GREEN):
    return (f'<rect x="{x - .8 * s}" y="{y - 4 * s}" width="{1.6 * s}" height="{4 * s}" fill="{MUD}"/>'
            f'<circle cx="{x}" cy="{y - 7 * s}" r="{4.2 * s}" fill="{c}"/>'
            f'<circle cx="{x - 2.4 * s}" cy="{y - 5 * s}" r="{3 * s}" fill="{c}"/><circle cx="{x + 2.4 * s}" cy="{y - 5 * s}" r="{3 * s}" fill="{c}"/>')

def pine(x, y, s=1.0, c=DGREEN):
    return f'<path d="M{x} {y - 12 * s}L{x + 4 * s} {y - 2 * s}H{x - 4 * s}Z" fill="{c}"/><rect x="{x - .6 * s}" y="{y - 2 * s}" width="{1.2 * s}" height="{2 * s}" fill="{MUD}"/>'

def stump(x, y, s=1.0):
    return f'<rect x="{x - 1.6 * s}" y="{y - 2.6 * s}" width="{3.2 * s}" height="{2.6 * s}" fill="{MUD}"/><ellipse cx="{x}" cy="{y - 2.6 * s}" rx="{1.6 * s}" ry=".7" fill="#d9b48a"/>'

def palm(x, y, s=1.0):
    return (f'<path d="M{x} {y}V{y - 9 * s}" stroke="{MUD}" stroke-width="{1.2 * s}"/>'
            f'<path d="M{x} {y - 9 * s}q-4 -1 -6 2M{x} {y - 9 * s}q4 -1 6 2M{x} {y - 9 * s}q-2 -3 -5 -3M{x} {y - 9 * s}q2 -3 5 -3" stroke="{GREEN}" stroke-width="{1.4 * s}" fill="none" stroke-linecap="round"/>')

def flame(x, y, s=1.0):
    return (f'<path d="M{x} {y}c-{3 * s} 0 -{4 * s} -{3 * s} -{2.5 * s} -{6 * s}c.5 {1.5 * s} {1.5 * s} {2 * s} {1.5 * s} {2 * s}c0 -{2 * s} .5 -{4 * s} {2.5 * s} -{6 * s}c-.5 {2.5 * s} {2.5 * s} {4 * s} {2.5 * s} {7 * s}c0 {1.8 * s} -{1.8 * s} {3 * s} -{4 * s} {3 * s}z" fill="{FIRE}"/>'
            f'<path d="M{x} {y}c-{1.2 * s} 0 -{1.8 * s} -{1.2 * s} -{1 * s} -{2.6 * s}c.4 .6 .8 .8 .8 .8c0 -{1 * s} .4 -{1.8 * s} {1.2 * s} -{2.6 * s}c0 {1.4 * s} {1.2 * s} {2 * s} {1.2 * s} {3.2 * s}c0 {.8 * s} -.8 {1.2 * s} -{2.2 * s} {1.2 * s}z" fill="{FIRE2}"/>')

def smoke(x, y, s=1.0, c=SMOKE, o=.85):
    return (f'<g fill="{c}" opacity="{o}"><circle cx="{x}" cy="{y}" r="{2.5 * s}"/><circle cx="{x + 3 * s}" cy="{y - 3 * s}" r="{3.2 * s}"/>'
            f'<circle cx="{x + 7 * s}" cy="{y - 5 * s}" r="{3.8 * s}"/><circle cx="{x + 12 * s}" cy="{y - 6 * s}" r="{4.2 * s}"/></g>')

def chimney(x, y, h, w=3, c=C, stripes=False):
    out = f'<rect x="{x - w / 2}" y="{y - h}" width="{w}" height="{h}" fill="{c}"/>'
    if stripes:
        out += "".join(f'<rect x="{x - w / 2}" y="{y - h + i * h / 6}" width="{w}" height="{h / 12}" fill="#c0392b"/>' for i in range(0, 6, 2))
    return out

def factory(x, y, w=18, h=8, c=C):
    teeth = "".join(f"l{w / 4} -3v3" for _ in range(4))
    return f'<path d="M{x} {y}V{y - h}{teeth}V{y}Z" fill="{c}"/>'

def house(x, y, s=1.0, c=C, roof="#c0392b"):
    return f'<rect x="{x - 3 * s}" y="{y - 4 * s}" width="{6 * s}" height="{4 * s}" fill="{c}"/><path d="M{x - 3.8 * s} {y - 4 * s}L{x} {y - 7 * s}L{x + 3.8 * s} {y - 4 * s}Z" fill="{roof}"/>'

def drum(x, y, s=1.0, c="#e0b04b", sym=None):
    out = f'<rect x="{x - 2.5 * s}" y="{y - 6 * s}" width="{5 * s}" height="{6 * s}" rx=".8" fill="{c}"/><path d="M{x - 2.5 * s} {y - 4 * s}h{5 * s}M{x - 2.5 * s} {y - 2 * s}h{5 * s}" stroke="{D}" stroke-width=".5"/>'
    if sym == "rad":
        out += trefoil(x, y - 3 * s, 1.6 * s)
    return out

def trefoil(x, y, r, c=D):
    import math
    blades = ""
    for k in range(3):
        a0 = math.radians(-90 + k * 120 - 30); a1 = math.radians(-90 + k * 120 + 30)
        blades += (f'<path d="M{x + .35 * r * math.cos(a0):.2f} {y + .35 * r * math.sin(a0):.2f}L{x + r * math.cos(a0):.2f} {y + r * math.sin(a0):.2f}'
                   f'A{r} {r} 0 0 1 {x + r * math.cos(a1):.2f} {y + r * math.sin(a1):.2f}L{x + .35 * r * math.cos(a1):.2f} {y + .35 * r * math.sin(a1):.2f}Z" fill="{c}"/>')
    return blades + f'<circle cx="{x}" cy="{y}" r="{.22 * r}" fill="{c}"/>'

def waves(y, c=WATER, amp=1.5, n=8, o=1):
    d = f"M0 {y}" + "".join(f"q4 -{amp} 8 0" for _ in range(n)) + f"V64H0Z"
    return f'<path d="{d}" fill="{c}" opacity="{o}"/>'

def ground(y, c="#5b4630"):
    return f'<rect x="0" y="{y}" width="64" height="{64 - y}" fill="{c}"/>'

def mountains(y, c=ROCK):
    return f'<path d="M0 {y}L12 {y - 14}L20 {y - 6}L30 {y - 20}L42 {y - 8}L50 {y - 14}L64 {y}Z" fill="{c}"/><path d="M30 {y - 20}l-3 4h6zM12 {y - 14}l-2.4 3h4.8z" fill="{C}"/>'

def bottle(x, y, r=0, c="#9fd3e6"):
    return f'<g transform="rotate({r} {x} {y})"><rect x="{x - 1.2}" y="{y - 4}" width="2.4" height="5" rx=".8" fill="{c}"/><rect x="{x - .6}" y="{y - 5.2}" width="1.2" height="1.4" fill="#e74c3c"/></g>'

def fish(x, y, s=1.0, c=C, dead=False):
    eye = f'<path d="M{x + 2.6 * s} {y - .9 * s}l1 1m0 -1l-1 1" stroke="{D}" stroke-width=".5"/>' if dead else f'<circle cx="{x + 3 * s}" cy="{y - .5 * s}" r=".5" fill="{D}"/>'
    return f'<path d="M{x - 4 * s} {y}q4 -4 9 0q-5 4 -9 0zM{x - 4 * s} {y}l-2.5 -2v4z" fill="{c}"/>' + eye

# ───────── un dibujo por sitio ─────────

ART = {
    "amazonia-arco": lambda: ground(40, "#7a5a3a") + "".join(tree(x, 40, 1.05) for x in (8, 15, 22)) + "".join(stump(x, 44) for x in (34, 42, 50, 57))
        + '<path d="M28 64L33 40" stroke="#c8a774" stroke-width="2.5"/>' + '<ellipse cx="46" cy="50" rx="4" ry="2.2" fill="' + C + '"/><rect x="43" y="51" width=".9" height="3" fill="' + C + '"/><rect x="48" y="51" width=".9" height="3" fill="' + C + '"/><circle cx="50.5" cy="48.5" r="1.4" fill="' + C + '"/>',
    "amazonia-incendios-2019": lambda: smoke(18, 20, 1.3) + ground(42, "#3a2a1c") + "".join(tree(x, 42, 1, DGREEN) for x in (10, 22, 46, 56)) + flame(28, 44, 1.6) + flame(38, 44, 1.3) + flame(20, 46, 1),
    "riau-palma": lambda: ground(40, "#3b2a1a") + "".join(palm(x, 40 + (i % 2) * 6, .95) for i, x in enumerate((10, 20, 30, 40, 50))) + '<path d="M0 50h64M0 56h64" stroke="#5a3d22" stroke-width="1"/>',
    "bruma-2015": lambda: '<rect width="64" height="64" fill="#e0a060" opacity=".25"/>' + '<circle cx="40" cy="24" r="7" fill="#ff9a4d" opacity=".9"/>'
        + '<path d="M8 46V34h5v12M15 46V28h6v18M24 46V36h4v10M31 46V30h5v16M40 46V38h6v8M48 46V32h5v14" fill="' + D + '" opacity=".75"/>'
        + "".join(f'<rect x="0" y="{y}" width="64" height="3" fill="#b5a28a" opacity=".55"/>' for y in (22, 30, 38)) + ground(46, "#3b2a1a"),
    "gran-chaco": lambda: ground(42, "#a37b4c") + "".join(f'<path d="M{x} 42V33M{x} 36l-3 -3M{x} 35l3 -4M{x} 38l2.5 -2" stroke="#6b4f2a" stroke-width="1.2" fill="none"/>' for x in (8, 16)) + tree(14, 42, .7, "#7f9a4a")
        + "".join(f'<path d="M26 {y}H64" stroke="#c9b25a" stroke-width="1.4"/>' for y in (46, 50, 54, 58)) + '<rect x="40" y="36" width="10" height="5" rx="1" fill="#e0b04b"/><rect x="36" y="38" width="4" height="4" fill="' + C + '"/><circle cx="42" cy="42" r="1.6" fill="' + D + '"/><circle cx="48" cy="42" r="1.6" fill="' + D + '"/>',
    "cuenca-congo": lambda: "".join(tree(x, 40 + (i % 3) * 2, 1.25, (GREEN, DGREEN)[i % 2]) for i, x in enumerate((6, 14, 22, 30, 38, 46, 54, 62)))
        + '<path d="M0 52C18 46 30 58 64 50V64H0Z" fill="' + WATER + '"/>' + '<path d="M44 26l8 8" stroke="#c8a774" stroke-width="1.6"/><path d="M50 24l5 2-3 4z" fill="' + C + '"/>',
    "madagascar": lambda: ground(44, "#a0522d") + '<path d="M18 44V28q-1 -2 2 -2h4q3 0 2 2V44z" fill="#9a7b5a"/><path d="M16 26q6 -6 12 0M17 24l-3 -3M27 24l3 -3M22 22v-4" stroke="' + DGREEN + '" stroke-width="1.6" fill="none"/>'
        + smoke(38, 30, .9) + flame(42, 46, 1) + flame(50, 47, .8)
        + '<path d="M54 30c0 -3 4 -3 4 0" stroke="' + C + '" stroke-width="1" fill="none"/>',
    "tai-cacao": lambda: "".join(tree(x, 44, 1.2, DGREEN) for x in (8, 18)) + ground(44, "#5b4630")
        + '<g transform="rotate(-20 42 30)"><ellipse cx="42" cy="30" rx="8" ry="12" fill="#e39a3e"/><path d="M38 20q-2 10 0 20M42 18v24M46 20q2 10 0 20" stroke="#b0652a" stroke-width="1" fill="none"/></g>'
        + '<path d="M46 14q2 -4 6 -4" stroke="' + DGREEN + '" stroke-width="1.5" fill="none"/>',
    "bosawas": lambda: "".join(tree(x, 40, 1.15, (GREEN, DGREEN)[i % 2]) for i, x in enumerate((6, 14, 22, 30))) + ground(40, "#86a356")
        + "".join(f'<rect x="{x}" y="36" width="1.2" height="8" fill="{MUD}"/>' for x in (36, 44, 52, 60)) + '<path d="M36 38H62M36 41H62" stroke="#c8a774" stroke-width=".7"/>'
        + '<ellipse cx="50" cy="51" rx="4" ry="2.2" fill="' + C + '"/><circle cx="54.5" cy="49.5" r="1.4" fill="' + C + '"/>',
    "prey-lang": lambda: "".join(tree(x, 38, 1.1, DGREEN) for x in (10, 20)) + ground(38, "#6b5134")
        + "".join(f'<circle cx="{x}" cy="{y}" r="3.6" fill="#c8a774" stroke="#8a5a3b"/><circle cx="{x}" cy="{y}" r="1.4" fill="none" stroke="#8a5a3b" stroke-width=".6"/>' for x, y in ((34, 50), (42, 50), (50, 50), (38, 44), (46, 44), (42, 38))),
    "verano-negro": lambda: '<rect width="64" height="40" fill="#c0392b" opacity=".35"/>' + ground(44, "#2a1c12")
        + '<path d="M14 44V24M14 30l-5 -4M14 28l5 -5" stroke="#3a2a1c" stroke-width="1.8" fill="none"/>' + flame(26, 46, 1.6) + flame(36, 46, 1.2)
        + '<path d="M44 44q0 -8 4 -10q-1 -4 2 -6l1 3q3 1 2 4q3 3 2 9h-2l-1 -4l-3 4zM46 44q-4 0 -7 3" fill="' + D + '" stroke="' + D + '" stroke-width=".8"/>',
    "chernobyl": lambda: ground(46, "#4d5b3a") + '<path d="M6 46V36q14 -20 30 0V46z" fill="#c9cdd6"/><path d="M8 46V37q13 -18 26 0V46" stroke="#8a95a5" fill="none"/>'
        + '<rect x="38" y="30" width="16" height="16" fill="' + C + '"/>' + chimney(48, 30, 18, 3.4, C, stripes=True) + trefoil(16, 22, 6, "#f2d04b") + "".join(pine(x, 52, .8) for x in (10, 22, 56)),
    "fukushima": lambda: '<rect x="10" y="26" width="10" height="12" fill="' + C + '"/><rect x="22" y="24" width="10" height="14" fill="#c9cdd6"/><rect x="34" y="26" width="10" height="12" fill="' + C + '"/>' + smoke(24, 22, .7, "#b5b5b5")
        + '<path d="M0 44q10 -4 20 0q8 4 16 -2q6 -10 16 -8q-6 2 -6 8q8 0 18 -4V64H0Z" fill="' + WATER + '"/><path d="M46 36q-4 2 -3 6" stroke="' + C + '" stroke-width="1.3" fill="none"/>' + trefoil(52, 18, 4.5, "#f2d04b"),
    "mailuu-suu": lambda: mountains(42, "#8c7c66") + ground(42, "#6b5c48") + '<path d="M20 64C24 54 34 50 44 42" stroke="' + WATER + '" stroke-width="3" fill="none"/>'
        + drum(12, 54, 1.1, "#f2d04b", "rad") + drum(50, 56, 1.1, "#f2d04b", "rad") + drum(56, 50, .9, "#f2d04b", "rad"),
    "agbogbloshie": lambda: smoke(16, 22, 1.4, "#2b2b2b") + ground(46, "#5b4630")
        + '<rect x="10" y="36" width="12" height="9" rx="1" fill="#9aa3ad"/><rect x="12" y="38" width="8" height="5" fill="#2c3e50"/><rect x="24" y="40" width="10" height="7" rx="1" fill="#c9cdd6"/><rect x="26" y="41.5" width="6" height="4" fill="#34495e"/>'
        + '<path d="M36 46l4 -8l8 2l-2 6z" fill="#7f8c8d"/><path d="M42 44l10 -2l2 4z" fill="#e67e22"/>' + flame(30, 50, 1.2) + '<path d="M44 50q4 -2 8 0" stroke="#e74c3c" stroke-width="1" fill="none"/>',
    "citarum": lambda: factory(6, 30, 20, 8, "#c9cdd6") + chimney(10, 22, 6, 2.5, "#c9cdd6") + ground(30, "#5b6b48")
        + '<path d="M0 40C20 34 40 46 64 38V64H0Z" fill="#6b8f5a"/><path d="M22 32v6" stroke="#8a5a3b" stroke-width="2"/><path d="M22 38q2 3 6 3" stroke="#a0522d" stroke-width="2" fill="none"/>'
        + "".join(bottle(x, y, r) for x, y, r in ((14, 50, 30), (34, 46, -40), (44, 54, 70), (54, 46, 10), (26, 56, -10)))
        + '<rect x="38" y="50" width="4" height="3" fill="#e74c3c" transform="rotate(15 40 51)"/><rect x="18" y="44" width="4" height="3" fill="#f1c40f"/>',
    "norilsk": lambda: '<rect width="64" height="42" fill="#d8c35a" opacity=".25"/>' + ground(42, "#e8eef2")
        + factory(8, 42, 26, 8, "#8a95a5") + chimney(16, 34, 18, 3) + chimney(26, 34, 22, 3) + smoke(16, 14, 1, "#d8c35a") + smoke(26, 10, 1.1, "#c9b14a")
        + "".join(f'<path d="M{x} 50v-9M{x} 44l-2 -2M{x} 46l2 -2" stroke="#4a3a2a" stroke-width="1" fill="none"/>' for x in (42, 48, 54, 60)),
    "dzerzhinsk": lambda: ground(46, "#5a6b2a") + '<rect x="6" y="30" width="12" height="16" rx="6" fill="#c9cdd6"/><rect x="20" y="34" width="10" height="12" rx="5" fill="#aab3bf"/>'
        + '<path d="M40 22h6M41 22v8l-6 12h16l-6 -12v-8" stroke="' + C + '" stroke-width="1.4" fill="#c58af9"/><circle cx="43" cy="36" r="1" fill="' + C + '"/>'
        + '<path d="M0 52q12 -4 24 0t24 0t16 -2V64H0Z" fill="#9acd32" opacity=".8"/><path d="M8 58l2 -2M30 56l2 2M48 58l2 -2" stroke="' + D + '" stroke-width=".8"/>',
    "lago-agrio": lambda: "".join(tree(x, 36, 1.1, DGREEN) for x in (6, 14, 54, 62)) + ground(36, "#4e6b36")
        + '<ellipse cx="32" cy="50" rx="20" ry="7" fill="' + OIL + '"/><ellipse cx="26" cy="48" rx="5" ry="1.2" fill="#6b5aa8" opacity=".6"/>'
        + '<path d="M26 36L34 24L44 28" stroke="' + C + '" stroke-width="2" fill="none"/><path d="M34 24v12M30 36h8" stroke="' + C + '" stroke-width="1.6"/><rect x="43" y="27" width="4" height="5" fill="' + C + '"/>',
    "ogoniland": lambda: '<path d="M0 44q32 -6 64 0V64H0Z" fill="' + OIL + '"/><path d="M6 44q20 -4 40 0" stroke="#6b5aa8" stroke-width="1" fill="none" opacity=".7"/>'
        + "".join(f'<path d="M{x} 44c-2 -6 2 -6 0 -12M{x} 38l-3 6M{x} 38l3 6" stroke="#5a4632" stroke-width="1.2" fill="none"/><circle cx="{x}" cy="29" r="4.5" fill="{DGREEN}"/>' for x in (10, 22))
        + '<path d="M46 44V22" stroke="' + C + '" stroke-width="2"/>' + flame(46, 22, 1.5) + smoke(48, 10, .8, "#2b2b2b"),
    "deepwater": lambda: waves(40, "#1f5a7a") + '<ellipse cx="38" cy="50" rx="22" ry="5" fill="' + OIL + '" opacity=".85"/>'
        + '<path d="M18 40V30h20v10M22 30V22M34 30V22M20 22h16" stroke="' + C + '" stroke-width="1.6" fill="none"/><path d="M28 22V8l3 4" stroke="' + C + '" stroke-width="1.4" fill="none"/>'
        + flame(28, 30, 2) + smoke(30, 10, 1, "#2b2b2b"),
    "riachuelo": lambda: factory(4, 30, 18, 8, "#c9cdd6") + factory(40, 30, 18, 8, "#aab3bf") + ground(30, "#6b6b5a")
        + '<path d="M0 40C20 36 44 44 64 38V64H0Z" fill="#4b5b3a"/><path d="M8 46q6 -2 12 0M30 50q6 -2 12 0" stroke="#8a7a3a" fill="none"/>'
        + '<path d="M26 52l14 0l-3 5h-9z" fill="#8a5a3b" transform="rotate(-12 33 54)"/><path d="M33 50v-6" stroke="#8a5a3b" stroke-width="1.2" transform="rotate(-12 33 54)"/>',
    "kabwe": lambda: ground(44, "#8a8a7a") + '<path d="M10 44L16 22L22 44M12 36h8M14 28h4" stroke="' + C + '" stroke-width="1.5" fill="none"/><circle cx="16" cy="22" r="2.4" fill="none" stroke="' + C + '" stroke-width="1.2"/>'
        + factory(30, 44, 22, 8, "#aab3bf") + chimney(46, 36, 14, 3) + smoke(46, 18, .9, "#9a9a9a")
        + '<text x="32" y="58" font-family="Georgia,serif" font-size="11" font-weight="bold" fill="' + C + '">Pb</text>',
    "la-oroya": lambda: mountains(46, "#7a6a58") + ground(46, "#5b4f42") + factory(18, 46, 18, 7, "#aab3bf") + chimney(38, 46, 30, 3.6, C) + smoke(38, 12, 1.1, "#b5a46a")
        + '<path d="M0 54q16 -3 32 0t32 -2" stroke="#8a7a4a" stroke-width="2" fill="none"/>',
    "cerro-de-pasco": lambda: '<ellipse cx="32" cy="42" rx="26" ry="14" fill="#7a6a58"/><ellipse cx="32" cy="43" rx="20" ry="10" fill="#6b5c48"/><ellipse cx="32" cy="44" rx="14" ry="7" fill="#5b4f42"/><ellipse cx="32" cy="45" rx="8" ry="3.6" fill="#3fa1a0"/>'
        + "".join(house(x, y, .8, C, "#4a6fa5") for x, y in ((10, 30), (18, 28), (46, 28), (54, 30), (28, 26))),
    "mariana": lambda: '<path d="M0 30h18l4 -4h10l4 4" stroke="' + ROCK + '" stroke-width="3" fill="none"/><path d="M22 26l4 6l-4 2z" fill="' + D + '"/>'
        + '<path d="M18 30C26 34 30 44 64 44V64H0V40C8 38 14 34 18 30Z" fill="#a0522d"/><path d="M10 48q10 -3 20 0t20 0" stroke="#c87a4a" stroke-width="1.2" fill="none"/>'
        + house(44, 46, 1, C) + '<path d="M40 42l8 -2" stroke="#a0522d" stroke-width="2"/>' + house(54, 50, .9, C),
    "brumadinho": lambda: ground(40, "#5b6b48") + '<path d="M4 26h20l6 6" stroke="' + ROCK + '" stroke-width="3" fill="none"/>'
        + '<path d="M24 26C34 30 40 40 64 42V64H0V48C10 46 18 36 24 26Z" fill="#b5532a"/>'
        + '<path d="M0 56H64" stroke="#5a4632" stroke-width="1.4"/>' + "".join(f'<path d="M{x} 54v4" stroke="#5a4632" stroke-width="1"/>' for x in range(4, 64, 6))
        + '<rect x="40" y="48" width="12" height="5" rx="1" fill="' + C + '" transform="rotate(-18 46 50)"/>',
    "sukinda": lambda: '<path d="M0 30h64v34H0z" fill="#5b4f42"/><path d="M6 30l8 14h36l8 -14" fill="#4a3f34"/><path d="M14 44l4 6h28l4 -6" fill="#3a3028"/>'
        + "".join(f'<circle cx="{x}" cy="{y}" r="1.8" fill="#2c2c2c"/>' for x, y in ((22, 40), (30, 42), (40, 38))) + '<path d="M0 58C20 52 40 62 64 56V64H0Z" fill="#e8d44a"/>'
        + '<text x="4" y="24" font-family="Georgia,serif" font-size="10" font-weight="bold" fill="' + C + '">Cr⁶⁺</text>',
    "bhopal": lambda: ground(46, "#5b4f42") + '<rect x="8" y="32" width="22" height="10" rx="5" fill="' + C + '"/><path d="M12 42v4M26 42v4" stroke="' + C + '" stroke-width="1.6"/>'
        + factory(32, 46, 22, 8, "#aab3bf") + '<g fill="#d7e8a0" opacity=".75"><circle cx="22" cy="24" r="6"/><circle cx="32" cy="20" r="8"/><circle cx="44" cy="22" r="7"/><circle cx="54" cy="26" r="6"/></g>'
        + '<text x="11" y="40" font-family="sans-serif" font-size="5" font-weight="bold" fill="' + D + '">MIC</text>',
    "hazaribagh": lambda: '<path d="M4 18h56" stroke="' + C + '" stroke-width="1"/>'
        + "".join(f'<path d="M{x} 18l-4 3l1 10l3 2l3 -2l1 -10z" fill="{c}"/>' for x, c in ((12, "#c8a774"), (24, "#a0522d"), (36, "#d2b48c"), (48, "#8b5a2b")))
        + ground(42, "#4a3f34") + '<path d="M0 48C16 44 30 52 64 46V58C40 62 20 54 0 58Z" fill="#2e86ab"/><path d="M0 58C20 54 40 62 64 58V64H0Z" fill="#a83232"/>',
    "tianying": lambda: smoke(34, 16, 1, "#8a8a8a") + chimney(36, 34, 14, 3) + ground(46, "#6b6b5a")
        + "".join(f'<rect x="{x}" y="{y}" width="10" height="7" rx="1" fill="#2c3e50"/><rect x="{x + 2}" y="{y - 1.4}" width="2" height="1.4" fill="#e74c3c"/><rect x="{x + 6}" y="{y - 1.4}" width="2" height="1.4" fill="{C}"/>' for x, y in ((8, 46), (20, 46), (14, 38), (40, 46), (50, 46)))
        + '<text x="44" y="40" font-family="Georgia,serif" font-size="10" font-weight="bold" fill="' + C + '">Pb</text>',
    "minamata": lambda: factory(4, 28, 20, 8, "#aab3bf") + chimney(8, 20, 6, 2.4) + ground(28, "#5b6b48")
        + '<path d="M0 34C20 30 40 36 64 32V64H0Z" fill="#2e6f8e"/><path d="M18 28v6q2 4 8 4" stroke="#8a5a3b" stroke-width="2" fill="none"/>'
        + fish(40, 46, 1.4, C, dead=True) + '<path d="M36 46h8M38 44v4M41 44v4M44 44v4" stroke="' + D + '" stroke-width=".5"/>' + fish(22, 54, 1, "#c9cdd6", dead=True)
        + '<text x="46" y="24" font-family="Georgia,serif" font-size="10" font-weight="bold" fill="' + C + '">Hg</text>',
    "love-canal": lambda: '<rect x="0" y="34" width="64" height="30" fill="#5b4630"/><rect x="0" y="34" width="64" height="4" fill="#6b8f3a"/>'
        + "".join(house(x, 34, 1.1, C) for x in (12, 28, 44)) + "".join(drum(x, y, 1, "#c58af9") for x, y in ((10, 52), (18, 56), (30, 54), (40, 58), (50, 52), (56, 58)))
        + '<path d="M22 50q2 -4 4 -2t4 -2M44 48q2 -3 4 -1" stroke="#9acd32" stroke-width="1" fill="none"/>',
    "aral": lambda: '<rect y="30" width="64" height="34" fill="#d8c08a"/><path d="M0 30h64" stroke="#b89a5a"/><path d="M44 52q10 -3 20 -2V64H40Z" fill="' + WATER + '" opacity=".8"/>'
        + '<path d="M10 46h26l-4 6H14z" fill="#8a5a3b"/><path d="M14 46V36h10v10" fill="#a0694a"/><path d="M19 36V26" stroke="#5a3d22" stroke-width="1.2"/><path d="M12 52h24" stroke="#5a3d22"/>'
        + "".join(f'<circle cx="{x}" cy="{y}" r=".6" fill="#b89a5a"/>' for x, y in ((40, 40), (48, 36), (54, 42), (6, 58), (30, 60))),
    "gran-mancha-pacifico": lambda: waves(26, "#1f6a8a") + waves(34, "#2e86ab", 1.2, 8, .7)
        + "".join(bottle(x, y, r) for x, y, r in ((10, 40, 20), (22, 48, -30), (46, 42, 60), (54, 54, -10), (30, 58, 40)))
        + '<path d="M36 50q4 -6 8 0q-4 3 -8 0z" fill="#9fd3e6" opacity=".7"/><rect x="14" y="54" width="5" height="3" fill="#f1c40f" transform="rotate(20 16 55)"/>'
        + '<ellipse cx="34" cy="40" rx="6" ry="4" fill="#6b8f3a"/><circle cx="41" cy="39" r="2" fill="#6b8f3a"/><path d="M29 43l-3 2M38 43l2 3M30 37l-3 -2" stroke="#6b8f3a" stroke-width="1.6"/>',
}


def render(site_id, typ):
    col = TYPE_COLOR[typ]
    body = ART[site_id]()
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">'
            f'<defs><radialGradient id="g" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="{col}" stop-opacity=".55"/><stop offset="1" stop-color="{D}"/></radialGradient>'
            f'<clipPath id="c"><circle cx="32" cy="32" r="30"/></clipPath></defs>'
            f'<circle cx="32" cy="32" r="31" fill="{D}"/><g clip-path="url(#c)"><rect width="64" height="64" fill="url(#g)"/>{body}</g>'
            f'<circle cx="32" cy="32" r="30.5" fill="none" stroke="{col}" stroke-width="2"/></svg>')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    data = json.loads((ROOT / "src/data/sites.json").read_text())
    sites = data["sites"] if isinstance(data, dict) else data
    missing = [s["id"] for s in sites if s["id"] not in ART]
    if missing:
        raise SystemExit(f"Faltan dibujos: {missing}")
    for s in sites:
        (OUT / f"{s['id']}.svg").write_text(render(s["id"], s["type"]))
    print(f"{len(sites)} ilustraciones en {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

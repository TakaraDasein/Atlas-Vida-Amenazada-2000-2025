"""Genera public/sites/art/{id}.svg: una ilustración detallada para cada sitio documentado.

Cada dibujo es un medallón circular (lienzo 128×128) con una escena propia del
caso: cielo con su luz, planos de fondo con perspectiva atmosférica, elementos
característicos del lugar (el arco de Chernóbil y la noria de Prípiat, el río
rojo de Norilsk, las casas de La Boca en el Riachuelo, los barcos varados del
Aral…), sombras, texturas y partículas. El borde lleva el color del tipo de
impacto. Se usan en los marcadores del globo, el tooltip y el carrusel.

Uso:  python scripts/build_site_art.py
"""
import json
import math
import pathlib
import random

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public/sites/art"

C, D = "#fff7d6", "#0b1f17"
TYPE_COLOR = {
    "deforestacion": "#e39a5e", "fuego": "#ff7a45", "mineria": "#c9a26b", "metales": "#d5dde8",
    "quimico": "#c58af9", "petroleo": "#c49a6c", "agua": "#4fb3d9", "residuos": "#9fb86a", "radiactivo": "#f2d04b",
}


class Art:
    """Acumula definiciones (degradados) y capas de una escena."""

    def __init__(self, seed):
        self.defs, self.body, self.n = [], [], 0
        self.rnd = random.Random(seed)

    def add(self, *parts):
        self.body.extend(parts)
        return self

    # ───── degradados ─────
    def lg(self, stops, x1=0, y1=0, x2=0, y2=1):
        self.n += 1
        gid = f"l{self.n}"
        st = "".join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a}"' if a is not None else "") + "/>" for o, c, a in [(s + (None,))[:3] for s in stops])
        self.defs.append(f'<linearGradient id="{gid}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{st}</linearGradient>')
        return f"url(#{gid})"

    def rg(self, stops, cx=.5, cy=.5, r=.5):
        self.n += 1
        gid = f"r{self.n}"
        st = "".join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a}"' if a is not None else "") + "/>" for o, c, a in [(s + (None,))[:3] for s in stops])
        self.defs.append(f'<radialGradient id="{gid}" cx="{cx}" cy="{cy}" r="{r}">{st}</radialGradient>')
        return f"url(#{gid})"

    # ───── entorno ─────
    def sky(self, top, bottom, horizon=80):
        return self.add(f'<rect width="128" height="{horizon + 4}" fill="{self.lg([(0, top), (1, bottom)])}"/>')

    def sun(self, x, y, r, c="#ffe7a3", glow=.5):
        g = self.rg([(0, c, glow), (1, c, 0)])
        return self.add(f'<circle cx="{x}" cy="{y}" r="{r * 3}" fill="{g}"/><circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>')

    def stars(self, n=18, ymax=60):
        return self.add(*(f'<circle cx="{self.rnd.uniform(4, 124):.1f}" cy="{self.rnd.uniform(4, ymax):.1f}" r="{self.rnd.uniform(.3, .8):.2f}" fill="{C}" opacity="{self.rnd.uniform(.4, .9):.2f}"/>' for _ in range(n)))

    def hills(self, y, c, amp=6, seed=0, step=16):
        r = random.Random(seed)
        pts = [(x, y - r.uniform(0, amp)) for x in range(0, 129, step)]
        d = f"M0 128L0 {pts[0][1]:.1f}" + "".join(f"Q{x - step / 2:.1f} {yy - amp * .6:.1f} {x} {yy:.1f}" for x, yy in pts[1:]) + "L128 128Z"
        return self.add(f'<path d="{d}" fill="{c}"/>')

    def mountains(self, y, c, peaks, snow=True):
        d = f"M0 {y}" + "".join(f"L{x} {y - h}" for x, h in peaks) + f"L128 {y}V128H0Z"
        out = f'<path d="{d}" fill="{c}"/>'
        if snow:
            for x, h in peaks:
                if h > 22:
                    out += f'<path d="M{x} {y - h}l-{h * .18:.1f} {h * .22:.1f}l{h * .07:.1f} -{h * .03:.1f}l{h * .06:.1f} {h * .05:.1f}l{h * .07:.1f} -{h * .06:.1f}l{h * .06:.1f} {h * .04:.1f}z" fill="{C}" opacity=".9"/>'
        return self.add(out)

    def ground(self, y, top, bottom, specks=None):
        self.add(f'<rect y="{y}" width="128" height="{128 - y}" fill="{self.lg([(0, top), (1, bottom)])}"/>')
        if specks:
            self.add(*(f'<circle cx="{self.rnd.uniform(0, 128):.1f}" cy="{self.rnd.uniform(y + 2, 126):.1f}" r="{self.rnd.uniform(.4, 1.1):.2f}" fill="{specks}" opacity=".5"/>' for _ in range(40)))
        return self

    def water(self, y, top, bottom, ripples=C, n=7):
        self.add(f'<rect y="{y}" width="128" height="{128 - y}" fill="{self.lg([(0, top), (1, bottom)])}"/>')
        for i in range(n):
            yy = y + 4 + i * (128 - y) / n
            x = self.rnd.uniform(4, 90)
            self.add(f'<path d="M{x:.1f} {yy:.1f}h{self.rnd.uniform(8, 26):.1f}" stroke="{ripples}" stroke-width=".8" opacity=".35" stroke-linecap="round"/>')
        return self

    def haze(self, y, h, c, a=.35):
        return self.add(f'<rect y="{y}" width="128" height="{h}" fill="{self.lg([(0, c, 0), (.5, c, a), (1, c, 0)])}"/>')

    # ───── vegetación ─────
    def tree(self, x, y, s=1.0, c="#2f8f5b", dark="#1d5e3c", light="#56b97c", trunk="#5a3d22"):
        self.add(f'<path d="M{x - 1.2 * s} {y}L{x - .8 * s} {y - 9 * s}L{x + .8 * s} {y - 9 * s}L{x + 1.2 * s} {y}Z" fill="{trunk}"/>',
                 f'<path d="M{x} {y - 7 * s}l-{3 * s} -{3 * s}M{x} {y - 8 * s}l{3 * s} -{3.5 * s}" stroke="{trunk}" stroke-width="{.8 * s}"/>')
        for dx, dy, r, col in ((-4, -12, 5, dark), (4, -12, 5, dark), (0, -16, 6, c), (-3, -15, 4, c), (3.5, -15.5, 4, c), (-1.5, -18, 3, light), (1.5, -13, 2.4, light)):
            self.add(f'<circle cx="{x + dx * s:.1f}" cy="{y + dy * s:.1f}" r="{r * s:.1f}" fill="{col}"/>')
        return self

    def canopy(self, y, colors, count=14, s=1.0, ymin=0):
        for i in range(count):
            x = -4 + i * (136 / count) + self.rnd.uniform(-3, 3)
            col = colors[i % len(colors)]
            self.add(f'<circle cx="{x:.1f}" cy="{y + self.rnd.uniform(-3, 3):.1f}" r="{self.rnd.uniform(6, 9) * s:.1f}" fill="{col}"/>')
        return self.add(f'<rect y="{y}" width="128" height="{max(0, 128 - y) if not ymin else ymin - y}" fill="{colors[0]}"/>')

    def pine(self, x, y, s=1.0, c="#1f5a3c", trunk="#4a3220", dead=False):
        if dead:
            return self.add(f'<path d="M{x} {y}V{y - 16 * s}M{x} {y - 6 * s}l-{3 * s} -{2 * s}M{x} {y - 9 * s}l{3 * s} -{2.5 * s}M{x} {y - 12 * s}l-{2.4 * s} -{1.8 * s}" stroke="{trunk}" stroke-width="{.9 * s}" fill="none"/>')
        return self.add(f'<rect x="{x - .7 * s}" y="{y - 3 * s}" width="{1.4 * s}" height="{3 * s}" fill="{trunk}"/>',
                        f'<path d="M{x} {y - 18 * s}L{x + 5 * s} {y - 8 * s}H{x + 2.4 * s}L{x + 6 * s} {y - 3 * s}H{x - 6 * s}L{x - 2.4 * s} {y - 8 * s}H{x - 5 * s}Z" fill="{c}"/>',
                        f'<path d="M{x} {y - 18 * s}L{x + 5 * s} {y - 8 * s}H{x + 2.4 * s}L{x + 6 * s} {y - 3 * s}H{x}Z" fill="#000" opacity=".18"/>')

    def palm(self, x, y, s=1.0, lean=0):
        tx, ty = x + lean * s, y - 16 * s
        out = f'<path d="M{x} {y}Q{x + lean * .3 * s} {y - 8 * s} {tx} {ty}" stroke="#6b4a2a" stroke-width="{1.6 * s}" fill="none"/>'
        out += "".join(f'<path d="M{x - .8 * s} {y - k * 3 * s}h{1.6 * s}" stroke="#4a3220" stroke-width=".5"/>' for k in range(1, 5))
        for ang, ln in ((-160, 9), (-120, 8), (-70, 8), (-20, 9), (-200, 7), (20, 7)):
            a = math.radians(ang)
            ex, ey = tx + math.cos(a) * ln * s, ty + math.sin(a) * ln * s + 4 * s
            out += f'<path d="M{tx} {ty}Q{(tx + ex) / 2:.1f} {ty - 3 * s:.1f} {ex:.1f} {ey:.1f}" stroke="#3f9a52" stroke-width="{1.8 * s}" fill="none" stroke-linecap="round"/>'
        return self.add(out)

    def stump(self, x, y, s=1.0):
        return self.add(f'<path d="M{x - 2.4 * s} {y}l.6 -{4 * s}h{3.6 * s}l.6 {4 * s}z" fill="#6b4a2a"/><ellipse cx="{x}" cy="{y - 4 * s}" rx="{1.8 * s}" ry="{.7 * s}" fill="#e0c08a"/><circle cx="{x}" cy="{y - 4 * s}" r="{.6 * s}" fill="none" stroke="#a0784a" stroke-width=".3"/>')

    def grass(self, y, c="#5a8a3a", n=20):
        return self.add(*(f'<path d="M{x:.1f} {y + o:.1f}l-1 -3M{x:.1f} {y + o:.1f}l.4 -3.6M{x:.1f} {y + o:.1f}l1.3 -2.6" stroke="{c}" stroke-width=".6"/>'
                          for x, o in ((self.rnd.uniform(0, 128), self.rnd.uniform(0, 30)) for _ in range(n))))

    # ───── fuego y humo ─────
    def flame(self, x, y, s=1.0, glow=True):
        if glow:
            self.add(f'<circle cx="{x}" cy="{y - 5 * s}" r="{11 * s}" fill="{self.rg([(0, "#ffb347", .55), (1, "#ff7a45", 0)])}"/>')
        for k, col in ((1, "#e8452c"), (.72, "#ff8c3a"), (.45, "#ffd166"), (.22, "#fff3b0")):
            w, h = 4.5 * s * k, 13 * s * k
            self.add(f'<path d="M{x} {y}C{x - w * 1.4:.1f} {y:.1f} {x - w * 1.2:.1f} {y - h * .55:.1f} {x - w * .2:.1f} {y - h:.1f}'
                     f'C{x + w * .1:.1f} {y - h * .6:.1f} {x + w * .9:.1f} {y - h * .75:.1f} {x + w * .7:.1f} {y - h * 1.15:.1f}'
                     f'C{x + w * 1.7:.1f} {y - h * .6:.1f} {x + w * 1.4:.1f} {y:.1f} {x} {y}Z" fill="{col}"/>')
        return self

    def smoke(self, x, y, s=1.0, c="#5b5f5a", drift=1, a=.85):
        for i in range(7):
            k = i / 6
            r = (3 + 5 * k) * s
            self.add(f'<circle cx="{x + drift * (k * 26 * s) + self.rnd.uniform(-1, 1):.1f}" cy="{y - k * 22 * s:.1f}" r="{r:.1f}" fill="{c}" opacity="{a * (1 - k * .55):.2f}"/>')
        return self

    def embers(self, n=16, y0=20, y1=90, c="#ffb347"):
        return self.add(*(f'<circle cx="{self.rnd.uniform(4, 124):.1f}" cy="{self.rnd.uniform(y0, y1):.1f}" r="{self.rnd.uniform(.4, 1):.2f}" fill="{c}" opacity="{self.rnd.uniform(.5, 1):.2f}"/>' for _ in range(n)))

    # ───── construcciones ─────
    def building(self, x, y, w, h, c="#c9cdd6", shade="#9aa3ad", win="#ffe7a3", rows=None, lit=.35):
        self.add(f'<rect x="{x}" y="{y - h}" width="{w}" height="{h}" fill="{c}"/>', f'<rect x="{x + w * .72:.1f}" y="{y - h}" width="{w * .28:.1f}" height="{h}" fill="{shade}"/>')
        rows = rows or max(1, int(h // 5))
        cols = max(1, int(w // 4))
        for r in range(rows):
            for k in range(cols):
                wx, wy = x + 1.2 + k * (w - 2) / cols, y - h + 2 + r * (h - 3) / rows
                if wy < y - 2:
                    col = win if self.rnd.random() < lit else "#3a4552"
                    self.add(f'<rect x="{wx:.1f}" y="{wy:.1f}" width="1.4" height="1.8" fill="{col}"/>')
        return self

    def factory(self, x, y, w, h, c="#aab3bf", shade="#7d8794"):
        teeth = "".join(f"l{w / 5:.1f} -5v5" for _ in range(5))
        self.add(f'<path d="M{x} {y}V{y - h}{teeth}V{y}Z" fill="{c}"/>', f'<rect x="{x}" y="{y - 3}" width="{w}" height="3" fill="{shade}"/>')
        for k in range(5):
            self.add(f'<path d="M{x + k * w / 5 + w / 5 - .6:.1f} {y - h - 5}v5" stroke="#8fd3ff" stroke-width=".8" opacity=".6"/>')
        return self

    def stack(self, x, y, h, w=4, c="#c9cdd6", stripes=None, smoke=None, drift=1):
        self.add(f'<path d="M{x - w / 2} {y}L{x - w * .38:.1f} {y - h}H{x + w * .38:.1f}L{x + w / 2} {y}Z" fill="{c}"/>',
                 f'<path d="M{x} {y}L{x + w * .02:.1f} {y - h}H{x + w * .38:.1f}L{x + w / 2} {y}Z" fill="#000" opacity=".15"/>',
                 f'<rect x="{x - w * .45:.1f}" y="{y - h - 1}" width="{w * .9:.1f}" height="1.4" fill="{c}"/>')
        if stripes:
            for k in range(0, 6, 2):
                yy = y - h + k * h / 7
                self.add(f'<rect x="{x - w * .42:.1f}" y="{yy:.1f}" width="{w * .84:.1f}" height="{h / 9:.1f}" fill="{stripes}"/>')
        if smoke:
            self.smoke(x, y - h - 3, w / 4.5, smoke, drift)
        return self

    def house(self, x, y, s=1.0, wall=C, roof="#b5432c", win="#3a4552"):
        return self.add(f'<rect x="{x - 4 * s}" y="{y - 5 * s}" width="{8 * s}" height="{5 * s}" fill="{wall}"/>',
                        f'<rect x="{x + 1.6 * s}" y="{y - 5 * s}" width="{2.4 * s}" height="{5 * s}" fill="#000" opacity=".12"/>',
                        f'<path d="M{x - 5 * s} {y - 5 * s}L{x} {y - 9 * s}L{x + 5 * s} {y - 5 * s}Z" fill="{roof}"/>',
                        f'<rect x="{x - 2.8 * s}" y="{y - 3.8 * s}" width="{1.6 * s}" height="{1.6 * s}" fill="{win}"/><rect x="{x - .2 * s}" y="{y - 3 * s}" width="{1.4 * s}" height="{3 * s}" fill="#6b4a2a"/>')

    def tank(self, x, y, w, h, c="#d8dde3"):
        return self.add(f'<rect x="{x}" y="{y - h}" width="{w}" height="{h}" fill="{c}"/>', f'<ellipse cx="{x + w / 2}" cy="{y - h}" rx="{w / 2}" ry="{w / 8}" fill="#eef1f4"/>',
                        f'<rect x="{x + w * .7:.1f}" y="{y - h}" width="{w * .3:.1f}" height="{h}" fill="#000" opacity=".12"/>',
                        f'<path d="M{x} {y - h * .66:.1f}h{w}M{x} {y - h * .33:.1f}h{w}" stroke="#9aa3ad" stroke-width=".4"/>')

    def sphere_tank(self, x, y, r, c="#e6e9ec"):
        return self.add(f'<path d="M{x - r * .7:.1f} {y}V{y - r}M{x + r * .7:.1f} {y}V{y - r}" stroke="#7d8794" stroke-width="1"/>',
                        f'<circle cx="{x}" cy="{y - r * 1.4:.1f}" r="{r}" fill="{self.rg([(0, "#ffffff"), (1, c)], .35, .3, .7)}"/>')

    def drum(self, x, y, s=1.0, c="#c8a03a", rust=True, sym=None):
        self.add(f'<rect x="{x - 3 * s}" y="{y - 7 * s}" width="{6 * s}" height="{7 * s}" rx="{.8 * s}" fill="{c}"/>',
                 f'<rect x="{x + 1 * s}" y="{y - 7 * s}" width="{2 * s}" height="{7 * s}" fill="#000" opacity=".18"/>',
                 f'<path d="M{x - 3 * s} {y - 4.8 * s}h{6 * s}M{x - 3 * s} {y - 2.2 * s}h{6 * s}" stroke="#000" stroke-width=".4" opacity=".5"/>',
                 f'<ellipse cx="{x}" cy="{y - 7 * s}" rx="{3 * s}" ry="{.8 * s}" fill="#e6d9a8" opacity=".7"/>')
        if rust:
            self.add(f'<path d="M{x - 2 * s} {y - 1 * s}q1 -2 2 -1t2 -2" stroke="#8a4a1a" stroke-width=".7" fill="none"/>')
        if sym == "rad":
            self.trefoil(x, y - 3.6 * s, 1.8 * s, "#111")
        return self

    def trefoil(self, x, y, r, c="#111"):
        out = ""
        for k in range(3):
            a0, a1 = math.radians(-90 + k * 120 - 30), math.radians(-90 + k * 120 + 30)
            out += (f'<path d="M{x + .32 * r * math.cos(a0):.2f} {y + .32 * r * math.sin(a0):.2f}L{x + r * math.cos(a0):.2f} {y + r * math.sin(a0):.2f}'
                    f'A{r} {r} 0 0 1 {x + r * math.cos(a1):.2f} {y + r * math.sin(a1):.2f}L{x + .32 * r * math.cos(a1):.2f} {y + .32 * r * math.sin(a1):.2f}Z" fill="{c}"/>')
        return self.add(out + f'<circle cx="{x}" cy="{y}" r="{.2 * r:.2f}" fill="{c}"/>')

    def sign(self, x, y, s=1.0, text=None, sym="rad"):
        self.add(f'<rect x="{x - .4 * s}" y="{y - 10 * s}" width="{.8 * s}" height="{10 * s}" fill="#6b4a2a"/>',
                 f'<path d="M{x} {y - 16 * s}l{5 * s} {7 * s}h-{10 * s}z" fill="#f2d04b" stroke="#111" stroke-width=".5"/>')
        if sym == "rad":
            self.trefoil(x, y - 11 * s, 2 * s)
        return self

    def label(self, x, y, txt, size=12, c=C, weight="bold"):
        return self.add(f'<text x="{x}" y="{y}" font-family="Georgia,serif" font-size="{size}" font-weight="{weight}" fill="{c}" stroke="{D}" stroke-width=".6" paint-order="stroke">{txt}</text>')

    # ───── animales y objetos ─────
    def cow(self, x, y, s=1.0, c="#f1ece0", spots="#3a3a3a"):
        return self.add(f'<ellipse cx="{x}" cy="{y - 4 * s}" rx="{5 * s}" ry="{2.8 * s}" fill="{c}"/>',
                        f'<rect x="{x - 4 * s}" y="{y - 2 * s}" width="{1 * s}" height="{2.6 * s}" fill="{c}"/><rect x="{x + 3 * s}" y="{y - 2 * s}" width="{1 * s}" height="{2.6 * s}" fill="{c}"/>',
                        f'<ellipse cx="{x + 5.6 * s}" cy="{y - 5.6 * s}" rx="{1.8 * s}" ry="{1.3 * s}" fill="{c}"/><path d="M{x + 5 * s} {y - 7 * s}l-.6 -1M{x + 6.4 * s} {y - 7 * s}l.6 -1" stroke="{c}" stroke-width=".6"/>',
                        f'<ellipse cx="{x - 1 * s}" cy="{y - 4.6 * s}" rx="{1.4 * s}" ry="{1 * s}" fill="{spots}"/><path d="M{x - 5 * s} {y - 5 * s}q-2 1 -1.4 3" stroke="{c}" stroke-width=".6" fill="none"/>')

    def bottle(self, x, y, rot=0, c="#9fd3e6", cap="#e74c3c"):
        return self.add(f'<g transform="rotate({rot} {x} {y})"><rect x="{x - 1.4}" y="{y - 5}" width="2.8" height="6" rx="1" fill="{c}" opacity=".9"/>'
                        f'<rect x="{x - .7}" y="{y - 6.4}" width="1.4" height="1.6" fill="{cap}"/><rect x="{x - 1.4}" y="{y - 3}" width="2.8" height="1.2" fill="#fff" opacity=".6"/></g>')

    def fish(self, x, y, s=1.0, c="#c9d6de", dead=False, rot=0):
        eye = (f'<path d="M{x + 3 * s} {y - 1.1 * s}l1 1m0 -1l-1 1" stroke="#111" stroke-width=".5"/>' if dead
               else f'<circle cx="{x + 3.4 * s}" cy="{y - .6 * s}" r=".55" fill="#111"/>')
        return self.add(f'<g transform="rotate({rot} {x} {y})"><path d="M{x - 5 * s} {y}q5 -5 10 0q-5 5 -10 0zM{x - 5 * s} {y}l-3 -2.6v5.2z" fill="{c}"/>'
                        f'<path d="M{x - 1 * s} {y - 2.2 * s}q1 2.2 0 4.4" stroke="#8a9aa6" stroke-width=".4" fill="none"/>{eye}</g>')

    def truck(self, x, y, s=1.0, c="#e0b04b", load=None):
        self.add(f'<rect x="{x}" y="{y - 5 * s}" width="{11 * s}" height="{4 * s}" fill="{c}"/>', f'<path d="M{x + 11 * s} {y - 1 * s}V{y - 5 * s}h{3 * s}l{2 * s} {2 * s}V{y - 1 * s}z" fill="{c}"/>',
                 f'<rect x="{x + 11.6 * s}" y="{y - 4.4 * s}" width="{2 * s}" height="{1.6 * s}" fill="#8fd3ff"/>',
                 f'<circle cx="{x + 3 * s}" cy="{y - .6 * s}" r="{1.5 * s}" fill="#222"/><circle cx="{x + 13 * s}" cy="{y - .6 * s}" r="{1.5 * s}" fill="#222"/>')
        if load == "logs":
            for k in range(3):
                self.add(f'<rect x="{x - 1 * s}" y="{y - (6.6 + k * 1.6) * s:.1f}" width="{12 * s}" height="{1.6 * s}" rx=".8" fill="#a0784a" stroke="#6b4a2a" stroke-width=".3"/>')
        return self

    def boat(self, x, y, s=1.0, c="#8a5a3b"):
        return self.add(f'<path d="M{x - 7 * s} {y - 2 * s}h{14 * s}l-{2.5 * s} {3 * s}h-{9 * s}z" fill="{c}"/>', f'<path d="M{x - 7 * s} {y - 2 * s}h{14 * s}" stroke="#d9b48a" stroke-width=".6"/>')

    # ───── salida ─────
    def svg(self, ring):
        defs = "".join(self.defs)
        body = "".join(self.body)
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">'
                f'<defs>{defs}<clipPath id="clip"><circle cx="64" cy="64" r="60"/></clipPath>'
                f'<radialGradient id="vig" cx=".5" cy=".45" r=".6"><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs>'
                f'<circle cx="64" cy="64" r="63" fill="{D}"/><g clip-path="url(#clip)">{body}<rect width="128" height="128" fill="url(#vig)"/></g>'
                f'<circle cx="64" cy="64" r="61" fill="none" stroke="{ring}" stroke-width="4"/><circle cx="64" cy="64" r="58.6" fill="none" stroke="{C}" stroke-opacity=".35" stroke-width=".8"/></svg>')


# ═════════════ escenas ═════════════

def amazonia_arco(a):
    a.sky("#8fc6e8", "#e8d9b0", 66).sun(98, 24, 6).smoke(96, 62, .9, "#9a9488", 1, .6)
    a.hills(66, "#4a8a5a", 3, 1).ground(66, "#a7894f", "#7a5a32", "#5a3d22")
    for i in range(10):
        a.tree(4 + i * 5.4, 82 + (i % 3) * 3, 1.05 + (i % 2) * .15)
    a.add('<path d="M58 128C62 100 70 84 84 66" stroke="#c8a774" stroke-width="7" fill="none"/><path d="M58 128C62 100 70 84 84 66" stroke="#e0c08a" stroke-width="1" stroke-dasharray="3 4" fill="none"/>')
    for x, y in ((80, 96), (92, 88), (104, 100), (114, 86), (98, 112), (118, 108)):
        a.stump(x, y, 1.1)
    a.cow(94, 104, 1.1).cow(108, 94, .9, "#d9cbb0")
    a.truck(64, 86, 1.1, "#e0b04b", "logs").grass(96, "#8a7a3a", 14)


def amazonia_incendios(a):
    a.sky("#3a1d1a", "#e0763a", 70).sun(30, 30, 5, "#ffcf8a", .6)
    a.smoke(54, 70, 2.2, "#3a3330", 1.2, .9).smoke(86, 72, 1.6, "#4a403a", 1, .8)
    a.hills(70, "#2a1a14", 4, 2).ground(72, "#3a2418", "#1a100a")
    for i in range(9):
        a.tree(6 + i * 14, 84 + (i % 2) * 6, 1.1, "#24402a", "#18301f", "#2f5a3a", "#2a1a10")
    for x, s in ((22, 1.4), (46, 1.9), (70, 1.6), (94, 2.1), (114, 1.3)):
        a.flame(x, 96, s)
    a.add('<rect y="94" width="128" height="34" fill="#140a06" opacity=".7"/>').embers(30, 20, 92)


def riau(a):
    a.sky("#d9c79a", "#f0e0b8", 62).haze(40, 24, "#c9a46a", .5).sun(94, 30, 5, "#fff1c4", .4)
    a.ground(62, "#3b2a1a", "#22170e", "#5a3d22")
    for row in range(4):
        y = 70 + row * 14
        s = .55 + row * .22
        for k in range(7 - row):
            a.palm(8 + k * (120 / (7 - row)) + row * 6, y, s, (k % 3 - 1) * 2)
    a.add('<path d="M70 128L76 62" stroke="#2d4a5a" stroke-width="6"/><path d="M70 128L76 62" stroke="#8fc6e8" stroke-width="1.2" opacity=".6"/>')
    a.add('<path d="M18 64V40l-2 -6M18 46l5 -6" stroke="#6b5a48" stroke-width="2" fill="none"/>')


def bruma(a):
    a.sky("#a87a4a", "#e0a060", 80).sun(84, 40, 9, "#ff9a4d", .35)
    for k, (x, w, h) in enumerate(((6, 12, 34), (20, 10, 46), (32, 14, 30), (48, 9, 54), (60, 14, 38), (76, 10, 48), (88, 16, 28), (106, 12, 42))):
        a.building(x, 92, w, h, "#7a6a5a", "#5a4d40", "#ffcf8a", lit=.25)
    for y, op in ((40, .45), (58, .55), (74, .6), (86, .5)):
        a.haze(y, 16, "#c9a070", op)
    a.ground(92, "#4a3a2a", "#2a2018")
    a.add('<circle cx="40" cy="112" r="3" fill="#2a2018"/><path d="M40 115v8M36 118h8M40 123l-2 5M40 123l2 5" stroke="#2a2018" stroke-width="1.4"/><rect x="38.6" y="111.6" width="2.8" height="1.6" fill="#e8e8e8"/>')


def chaco(a):
    a.sky("#9fd0f0", "#f0e2b8", 64).sun(26, 22, 6)
    a.ground(64, "#b08a55", "#8a6a3a", "#6b4a2a")
    for x, y, s in ((10, 80, 1), (22, 76, .8), (34, 82, 1.1)):
        a.add(f'<path d="M{x} {y}V{y - 16 * s}M{x} {y - 10 * s}l-5 -5M{x} {y - 12 * s}l6 -7M{x} {y - 6 * s}l4 -3" stroke="#5a4028" stroke-width="{1.6 * s}" fill="none"/>')
        a.add(f'<circle cx="{x - 4}" cy="{y - 17 * s}" r="{4 * s}" fill="#7f9a4a"/><circle cx="{x + 5}" cy="{y - 20 * s}" r="{4.4 * s}" fill="#6f8a3a"/>')
    a.add('<path d="M44 92q8 -6 18 -2t20 -1" stroke="#6b4a2a" stroke-width="4" fill="none" stroke-linecap="round"/>')
    for k in range(7):
        a.add(f'<path d="M{48 + k * 10} 128L{70 + k * 8} 66" stroke="#c9b25a" stroke-width="1.6" opacity=".8"/>')
    a.add('<rect x="56" y="72" width="22" height="10" rx="2" fill="#e0b04b"/><rect x="72" y="64" width="8" height="9" fill="#e0b04b"/><rect x="73.4" y="65.4" width="5" height="4" fill="#8fd3ff"/>'
          '<path d="M50 84h30" stroke="#333" stroke-width="5" stroke-linecap="round"/><path d="M50 84h30" stroke="#555" stroke-width="1" stroke-dasharray="2 2"/>'
          '<path d="M56 74l-8 4v8" stroke="#c89a2a" stroke-width="2" fill="none"/><rect x="44" y="76" width="4" height="12" fill="#bbb"/>')
    a.smoke(64, 62, .6, "#555", 1, .5)


def congo(a):
    a.sky("#bfe3d8", "#e8f0d0", 50).haze(30, 24, "#ffffff", .5)
    a.canopy(52, ["#1f6b45", "#2f8f5b", "#256f4a"], 12, 1.1, 70).canopy(66, ["#2f8f5b", "#1d5e3c", "#3fa66b"], 10, 1.4, 84)
    a.add('<path d="M0 96C30 84 54 104 84 92S128 88 128 88V128H0Z" fill="#8c7a52"/>')
    a.water(100, "#6b8a7a", "#3f6b5a").add('<path d="M0 100C30 92 60 108 128 96V128H0Z" fill="#7a9a8a" opacity=".5"/>')
    a.boat(48, 108, 1.3, "#5a3d22").add('<path d="M44 106l4 -12" stroke="#3a2a1a" stroke-width=".8"/><circle cx="47" cy="102" r="1.4" fill="#3a2a1a"/><path d="M47 103v4" stroke="#3a2a1a" stroke-width="1.6"/>')
    a.add('<path d="M100 84L128 76" stroke="#b5532a" stroke-width="5"/>').truck(102, 84, .9, "#c0392b", "logs")


def madagascar(a):
    a.sky("#ffb37a", "#ffe2b0", 72).sun(90, 50, 9, "#ffd08a", .6)
    a.ground(72, "#b5532a", "#7a3a1a", "#5a2a10")
    for x, s in ((26, 1.2), (52, .9)):
        a.add(f'<path d="M{x - 4 * s} 76L{x - 3 * s} {76 - 34 * s}H{x + 3 * s}L{x + 4 * s} 76Z" fill="#9a7b5a"/><path d="M{x + 1 * s} 76V{76 - 34 * s}" stroke="#7a5b3a" stroke-width="{2 * s}"/>')
        a.add(f'<path d="M{x} {76 - 34 * s}q-8 -6 -12 -2M{x} {76 - 34 * s}q8 -7 12 -3M{x} {76 - 34 * s}q-2 -8 -6 -9M{x} {76 - 34 * s}q3 -8 7 -8" stroke="#7a5b3a" stroke-width="{1.6 * s}" fill="none"/>')
        for dx, dy in ((-12, -38), (12, -39), (-6, -45), (7, -44)):
            a.add(f'<circle cx="{x + dx * s:.1f}" cy="{76 + dy * s:.1f}" r="{3.4 * s:.1f}" fill="#3f7a3a"/>')
    a.smoke(90, 74, 1.1, "#6b5a4a", -1, .7).flame(88, 96, 1.3).flame(104, 100, 1)
    a.add('<path d="M40 52q8 0 10 4" stroke="#7a5b3a" stroke-width="1.4" fill="none"/><ellipse cx="44" cy="49" rx="3" ry="2.4" fill="#cfc6b8"/><circle cx="47" cy="46.6" r="1.8" fill="#cfc6b8"/><circle cx="47.6" cy="46.3" r=".5" fill="#111"/>'
          '<path d="M41 50q-6 4 -4 12q1 4 3 3" stroke="#111" stroke-width="1.8" fill="none" stroke-dasharray="1.6 1.6"/><path d="M41 50q-6 4 -4 12q1 4 3 3" stroke="#f1ece0" stroke-width="1.8" fill="none" stroke-dasharray="1.6 1.6" stroke-dashoffset="1.6"/>')


def tai(a):
    a.sky("#a8d8c0", "#e0f0d0", 56)
    a.canopy(58, ["#1d5e3c", "#2f8f5b"], 9, 1.4, 74).ground(74, "#6b5134", "#4a3520", "#3a2a1a")
    a.add('<path d="M54 128V36" stroke="#5a3d22" stroke-width="7"/><path d="M54 70l-16 -12M54 58l14 -10" stroke="#5a3d22" stroke-width="3"/>')
    for cx, cy in ((36, 54), (60, 44), (72, 52), (44, 40)):
        a.add(f'<circle cx="{cx}" cy="{cy}" r="9" fill="#2f8f5b"/>')
    for x, y, col, r in ((50, 80, "#e39a3e", -15), (59, 92, "#c0662a", 20), (49, 104, "#e8b84a", -10), (60, 70, "#d9822e", 15)):
        a.add(f'<g transform="rotate({r} {x} {y})"><ellipse cx="{x}" cy="{y}" rx="4" ry="7" fill="{col}"/><path d="M{x - 2} {y - 6}q-1 6 0 12M{x} {y - 7}v14M{x + 2} {y - 6}q1 6 0 12" stroke="#7a3a1a" stroke-width=".5" fill="none" opacity=".6"/></g>')
    a.add('<path d="M84 124q-2 -14 6 -16h14q8 2 6 16z" fill="#c8a774"/><path d="M86 112h22" stroke="#8a6a3a"/><text x="88" y="121" font-size="5" font-family="sans-serif" fill="#5a3d22">CACAO</text>')
    for k in range(6):
        a.add(f'<ellipse cx="{90 + k * 3}" cy="{110 - (k % 2)}" rx="1.4" ry="1" fill="#5a2a10"/>')


def bosawas(a):
    a.sky("#9fd0f0", "#e0f0e8", 58).sun(100, 20, 5)
    a.canopy(62, ["#1d5e3c", "#2f8f5b", "#256f4a"], 6, 1.4, 128)
    a.add('<path d="M56 50L128 46V128H64Z" fill="#9ab85a"/>').grass(70, "#6f8a3a", 20)
    for x in range(64, 128, 10):
        a.add(f'<rect x="{x}" y="64" width="1.6" height="12" fill="#6b4a2a"/>')
    a.add('<path d="M60 66H128M60 70H128" stroke="#c8a774" stroke-width=".7"/>')
    a.cow(84, 92, 1.3).cow(108, 100, 1.1, "#c8a07a", "#6b4a2a").stump(72, 108, 1.2).stump(98, 118, 1)
    a.add('<path d="M30 30q6 -6 12 0q-6 -2 -12 0z" fill="#e0392b"/><path d="M36 30l6 4l-4 -1z" fill="#3a8ad9"/><circle cx="31" cy="29" r="1.4" fill="#e0392b"/><path d="M29 29l-2 .6" stroke="#f1c40f"/>')


def prey_lang(a):
    a.sky("#b8e0d0", "#eaf2d8", 60)
    a.canopy(60, ["#1d5e3c", "#2f8f5b"], 8, 1.2, 76).ground(76, "#7a5a3a", "#4a3520", "#3a2a1a")
    a.add('<path d="M20 128V24" stroke="#7a5b3a" stroke-width="6"/><circle cx="20" cy="22" r="12" fill="#2f8f5b"/><circle cx="12" cy="28" r="7" fill="#1d5e3c"/><circle cx="28" cy="28" r="7" fill="#256f4a"/>')
    for x, y in ((64, 112), (76, 112), (88, 112), (100, 112), (70, 101), (82, 101), (94, 101), (76, 90), (88, 90)):
        a.add(f'<circle cx="{x}" cy="{y}" r="6" fill="#d9b48a" stroke="#7a5b3a" stroke-width="1"/><circle cx="{x}" cy="{y}" r="3.4" fill="none" stroke="#a0784a" stroke-width=".5"/><circle cx="{x}" cy="{y}" r="1.4" fill="none" stroke="#a0784a" stroke-width=".5"/>')
    a.add('<path d="M40 100l12 -4l2 4l-12 4z" fill="#e0a020"/><path d="M52 98l10 -3" stroke="#888" stroke-width="2"/><path d="M52 98l10 -3" stroke="#555" stroke-width=".6" stroke-dasharray="1 1"/>')


def verano_negro(a):
    a.sky("#5a0d0d", "#e0482a", 78).sun(98, 34, 7, "#ff6a3a", .7)
    a.smoke(20, 70, 2, "#2a0f0a", 1, .8).ground(80, "#2a1208", "#120804")
    for x, s in ((14, 1.2), (40, 1.4), (64, 1.1)):
        a.add(f'<path d="M{x} 92V{92 - 30 * s}M{x} {92 - 18 * s}l-7 -6M{x} {92 - 22 * s}l6 -7M{x} {92 - 26 * s}l-4 -4" stroke="#140804" stroke-width="{1.8 * s}" fill="none"/>')
        a.flame(x, 92 - 22 * s, .9 * s, False)
    a.flame(30, 100, 2.2).flame(58, 102, 1.8)
    a.add('<path d="M96 104q-2 -14 6 -18q-2 -8 3 -12l2 5q5 2 3 7q5 5 3 16h-3l-2 -7l-5 7zM98 104q-8 0 -14 6" fill="#140804" stroke="#140804" stroke-width="1.4"/><path d="M104 74l-1 -5l2 4" stroke="#140804" stroke-width="1.2"/>')
    a.embers(40, 10, 110, "#ffcf6a")


def chernobyl(a):
    a.sky("#7a8a9a", "#c9d2d8", 70).haze(50, 20, "#ffffff", .3)
    a.ground(76, "#6b6a3a", "#4a4a2a", "#8a8a5a")
    a.add('<g transform="translate(96 44)">' + "".join(f'<path d="M0 0L{14 * math.cos(math.radians(k * 30)):.1f} {14 * math.sin(math.radians(k * 30)):.1f}" stroke="#c9cdd6" stroke-width=".6"/>' for k in range(12))
          + '<circle r="14" fill="none" stroke="#e0b04b" stroke-width="1.4"/>' + "".join(f'<rect x="{14 * math.cos(math.radians(k * 45)) - 1.6:.1f}" y="{14 * math.sin(math.radians(k * 45)) - 1:.1f}" width="3.2" height="2.6" fill="#e0b04b"/>' for k in range(8))
          + '<path d="M-3 0L-6 32M3 0L6 32" stroke="#c9cdd6" stroke-width="1.4"/></g>')
    a.add('<path d="M4 84V66Q34 22 64 66V84Z" fill="' + a.lg([(0, "#e6e9ec"), (1, "#9aa3ad")], 0, 0, 1, 0) + '"/>')
    a.add(*(f'<path d="M{8 + k * 7} 84V{66 - math.sin(math.pi * (k + 1) / 9) * 30:.1f}" stroke="#7d8794" stroke-width=".7"/>' for k in range(8)))
    a.add('<rect x="66" y="58" width="22" height="26" fill="#d8dde3"/><rect x="80" y="58" width="8" height="26" fill="#aab3bf"/>')
    a.stack(74, 58, 30, 5, "#e6e9ec", "#c0392b")
    a.add(*(f'<rect x="{68 + k * 4}" y="66" width="1.6" height="2.4" fill="#3a4552"/>' for k in range(4)))
    for x, y in ((10, 100), (22, 108), (36, 98), (50, 112), (64, 102), (80, 110), (100, 98), (116, 106)):
        a.pine(x, y, 1.1, "#b5532a")
    a.sign(112, 122, 1.1)


def fukushima(a):
    a.sky("#8fb8d8", "#d8e6ee", 62)
    for k, x in enumerate((14, 34, 54, 74)):
        a.building(x, 70, 16, 18 + (k % 2) * 3, "#e6e9ec", "#b5bec8", "#3a4552", rows=3, lit=0)
        if k in (0, 2):
            a.add(f'<path d="M{x} {52 - (k % 2) * 3}l4 4l3 -3l3 5l3 -4l3 3" stroke="#555" stroke-width="1.2" fill="none"/>')
    a.smoke(36, 46, .9, "#b5b5b5", 1, .7)
    a.add('<rect y="70" width="128" height="6" fill="#9aa3ad"/>')
    a.add('<path d="M0 84Q20 76 40 84T70 80Q82 58 104 56Q122 56 126 70Q112 64 104 72Q100 80 110 84H128V128H0Z" fill="' + a.lg([(0, "#3a8ad9"), (1, "#1a4a7a")]) + '"/>')
    a.add('<path d="M104 56Q122 56 126 70Q112 64 104 72" fill="#e8f4ff"/><path d="M84 66q4 -6 10 -8M90 74q4 -4 8 -4" stroke="#e8f4ff" stroke-width="1.4" fill="none"/>')
    a.add(*(f'<circle cx="{a.rnd.uniform(70, 126):.1f}" cy="{a.rnd.uniform(56, 76):.1f}" r="{a.rnd.uniform(.6, 1.4):.1f}" fill="#e8f4ff"/>' for _ in range(14)))
    a.water(98, "#1a4a7a", "#0f2f4f", "#8fc6e8", 5)
    a.add('<circle cx="20" cy="24" r="9" fill="#f2d04b"/>').trefoil(20, 24, 7.4, "#111")


def mailuu_suu(a):
    a.sky("#9fc8e8", "#e8eef2", 60).mountains(64, "#8c7c66", ((10, 26), (34, 40), (58, 22), (84, 44), (112, 30), (128, 20)))
    a.mountains(76, "#6b5c48", ((0, 10), (24, 20), (50, 12), (80, 24), (104, 14), (128, 18)), False)
    a.ground(76, "#7a6a52", "#5b4c38", "#4a3a2a")
    a.add('<path d="M30 128C40 108 58 96 70 76" stroke="' + a.lg([(0, "#4fb3d9"), (1, "#2a7aa5")]) + '" stroke-width="9" fill="none"/><path d="M34 124C42 108 58 96 68 80" stroke="#c8ecff" stroke-width=".8" fill="none" opacity=".6"/>')
    for x, y, w in ((10, 96, 22), (80, 92, 26), (96, 112, 24)):
        a.add(f'<path d="M{x} {y}q{w / 2} -12 {w} 0z" fill="#9a8c6a"/><path d="M{x + 3} {y - 3}q{w / 2 - 3} -7 {w - 6} 0" stroke="#bdb08a" stroke-width=".7" fill="none"/>')
    a.drum(20, 116, 1.3, "#f2d04b", sym="rad").drum(30, 120, 1.1, "#d9b43a", sym="rad").sign(112, 96, 1.1)
    a.add('<path d="M74 102h20" stroke="#888" stroke-width=".6" stroke-dasharray="1 1.4"/>' + "".join(f'<rect x="{74 + k * 5}" y="98" width=".8" height="6" fill="#666"/>' for k in range(5)))


def agbogbloshie(a):
    a.sky("#d9c79a", "#a89a7a", 66).smoke(30, 66, 2, "#1a1a1a", 1, .9).smoke(80, 70, 1.4, "#2a2a2a", 1, .8)
    a.ground(76, "#5b4630", "#3a2a1a", "#2a1a10")
    for x, y, w, h, scr in ((10, 92, 18, 13, "#2c3e50"), (30, 96, 14, 11, "#34495e"), (16, 106, 16, 12, "#22313f"), (88, 98, 18, 13, "#2c3e50"), (104, 108, 16, 11, "#34495e")):
        a.add(f'<rect x="{x}" y="{y - h}" width="{w}" height="{h}" rx="1.4" fill="#b5bcc4"/><rect x="{x + 2}" y="{y - h + 2}" width="{w - 4}" height="{h - 5}" fill="{scr}"/><path d="M{x + 3} {y - h + 3}l4 4" stroke="#8fd3ff" stroke-width=".6" opacity=".6"/>')
    a.add('<path d="M44 112q10 -16 28 -4" stroke="#e67e22" stroke-width="2.2" fill="none"/><path d="M46 116q10 -10 24 -2" stroke="#c0392b" stroke-width="2" fill="none"/><path d="M48 118q12 -6 22 0" stroke="#3a8ad9" stroke-width="1.6" fill="none"/>')
    a.add('<rect x="70" y="112" width="16" height="5" rx="1" fill="#555"/>' + "".join(f'<rect x="{71 + k * 2}" y="113" width="1.4" height="1.2" fill="#999"/>' for k in range(7)))
    a.flame(58, 112, 1.6).embers(14, 70, 110)


def citarum(a):
    a.sky("#a8c8b8", "#d8e2c8", 54)
    a.factory(4, 64, 34, 12, "#c9cdd6").factory(86, 62, 38, 10, "#aab3bf").stack(20, 52, 14, 3.4, "#c9cdd6", None, "#8a8a8a").stack(104, 52, 12, 3.4, "#c9cdd6", None, "#9a9a9a")
    a.ground(64, "#5b6b48", "#4a5a3a")
    a.water(72, "#6b8f5a", "#4a6a3a", "#d8e2c8", 6)
    a.add('<path d="M34 64v8q0 4 4 6" stroke="#666" stroke-width="3" fill="none"/><path d="M38 78q10 2 20 -2" stroke="#7a3a6a" stroke-width="3" fill="none" opacity=".8"/><path d="M96 64v6q0 4 -4 6" stroke="#666" stroke-width="3" fill="none"/><path d="M92 76q-8 4 -18 2" stroke="#2e86ab" stroke-width="3" fill="none" opacity=".7"/>')
    for _ in range(26):
        x, y = a.rnd.uniform(4, 124), a.rnd.uniform(80, 124)
        kind = a.rnd.random()
        if kind < .45:
            a.bottle(x, y, a.rnd.uniform(-80, 80))
        elif kind < .75:
            a.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{a.rnd.uniform(3, 6):.1f}" height="{a.rnd.uniform(2, 4):.1f}" fill="{a.rnd.choice(["#e74c3c", "#f1c40f", "#ecf0f1", "#2ecc71", "#9b59b6"])}" transform="rotate({a.rnd.uniform(-40, 40):.0f} {x:.1f} {y:.1f})"/>')
        else:
            a.add(f'<path d="M{x:.1f} {y:.1f}q3 -4 6 0q-3 2 -6 0z" fill="#ecf0f1" opacity=".85"/>')
    a.boat(64, 100, 1.3, "#2e6f8e").add('<path d="M62 98l-2 -10" stroke="#3a2a1a" stroke-width=".8"/><circle cx="63" cy="92" r="1.6" fill="#3a2a1a"/><path d="M63 94v4" stroke="#3a2a1a" stroke-width="1.8"/>')


def norilsk(a):
    a.sky("#b8b070", "#e8e2b0", 62).haze(20, 40, "#d8c35a", .55)
    a.ground(70, "#eef2f4", "#cfd8de")
    a.factory(6, 72, 50, 12, "#8a95a5", "#6b7684").building(58, 72, 20, 16, "#9aa3ad", "#7d8794", "#ffd27a", lit=.5)
    a.stack(16, 60, 34, 5, "#b5bec8", "#c0392b", "#d8c35a", 1.2).stack(32, 60, 42, 5.4, "#c9cdd6", "#c0392b", "#c9b14a", 1.3).stack(46, 60, 28, 4.4, "#aab3bf", None, "#d8c35a", 1)
    a.add('<path d="M0 104C30 96 60 112 128 100V112C70 122 30 108 0 116Z" fill="#c0392b"/><path d="M10 106q20 -4 40 2" stroke="#e86a5a" stroke-width=".8" fill="none"/>')
    for x in (86, 96, 106, 118, 78):
        a.pine(x, 96 - (x % 3) * 2, 1.1, "#4a3a2a", "#3a2a1a", dead=True)
    a.add(*(f'<circle cx="{a.rnd.uniform(0, 128):.1f}" cy="{a.rnd.uniform(4, 70):.1f}" r=".7" fill="#fff" opacity=".7"/>' for _ in range(24)))


def dzerzhinsk(a):
    a.sky("#9aa88a", "#d0d8b8", 60)
    a.sphere_tank(20, 72, 9).sphere_tank(40, 72, 7).tank(52, 72, 12, 22).tank(66, 72, 10, 16, "#c9cdd6").factory(80, 72, 40, 10)
    a.add('<path d="M0 64h128" stroke="#7d8794" stroke-width="1.2"/><path d="M28 60h44v-6h20" stroke="#9aa3ad" stroke-width="1.6" fill="none"/>')
    a.stack(96, 62, 20, 3.6, "#c9cdd6", None, "#b5c86a", 1)
    a.ground(72, "#5a6b3a", "#3a4a2a")
    a.add('<path d="M4 128C10 96 50 88 80 96S126 104 128 112V128Z" fill="' + a.lg([(0, "#f2f4e8"), (1, "#c8d0b0")]) + '"/>')
    a.add('<path d="M20 110q10 -4 24 0M54 102q12 -4 26 2M70 118q14 -4 28 0" stroke="#a8b08a" stroke-width=".8" fill="none"/>')
    for x in (8, 112, 120):
        a.pine(x, 100, 1, "#4a3a2a", "#3a2a1a", dead=True)
    a.add('<path d="M100 84h8M101 84v10l-6 12h20l-6 -12v-10" stroke="' + C + '" stroke-width="1.4" fill="#c58af9"/><circle cx="104" cy="102" r="1.2" fill="' + C + '"/><circle cx="108" cy="99" r=".8" fill="' + C + '"/>')


def lago_agrio(a):
    a.sky("#9fd0c0", "#e0f0d8", 56)
    a.canopy(58, ["#1d5e3c", "#2f8f5b", "#256f4a"], 10, 1.3, 70).ground(70, "#4e6b36", "#3a5228")
    a.add('<ellipse cx="60" cy="100" rx="44" ry="15" fill="' + a.rg([(0, "#2a2a2a"), (1, "#0a0a0a")]) + '"/>')
    a.add('<ellipse cx="48" cy="96" rx="12" ry="2.6" fill="' + a.lg([(0, "#7a5aa8"), (.5, "#3a8a9a"), (1, "#a8a03a")], 0, 0, 1, 0) + '" opacity=".55"/><ellipse cx="74" cy="104" rx="8" ry="1.6" fill="#5a7aa8" opacity=".4"/>')
    a.add('<path d="M88 72L100 50L116 58" stroke="#e0b04b" stroke-width="3" fill="none"/><path d="M100 50v22M94 72h12" stroke="#c89a2a" stroke-width="2.4"/><rect x="114" y="56" width="6" height="8" fill="#e0b04b"/><path d="M86 70l2 -6" stroke="#333" stroke-width="1"/>')
    a.add('<path d="M0 82h40" stroke="#888" stroke-width="2.6"/><path d="M12 82v3M28 82v3" stroke="#666" stroke-width="1.4"/><path d="M38 82q4 2 4 8" stroke="#111" stroke-width="1.6" fill="none"/>')
    a.add('<path d="M14 60V40" stroke="#888" stroke-width="1.6"/>').flame(14, 40, .8)


def ogoniland(a):
    a.sky("#2a1a2a", "#c86a3a", 70).sun(30, 56, 6, "#ffb070", .5)
    a.add('<path d="M96 76V30" stroke="#aab3bf" stroke-width="2.4"/>').flame(96, 32, 2.2).smoke(98, 10, 1, "#1a1a1a", 1, .8)
    for x in (10, 28, 46, 112):
        a.add(f'<path d="M{x} 82c-3 -8 3 -8 0 -16M{x} 74l-5 8M{x} 74l5 8M{x} 70l-7 12" stroke="#3a2a1a" stroke-width="1.4" fill="none"/>')
        a.add(f'<circle cx="{x - 4}" cy="58" r="7" fill="#1f4a2a"/><circle cx="{x + 4}" cy="56" r="8" fill="#245a32"/><circle cx="{x}" cy="50" r="6" fill="#2f6a3a"/>')
    a.add('<path d="M0 82Q64 74 128 82V128H0Z" fill="' + a.lg([(0, "#1a1a1a"), (1, "#050505")]) + '"/>')
    a.add('<path d="M10 90q20 -3 40 1M60 98q24 -4 50 2M20 110q30 -4 60 0" stroke="' + a.lg([(0, "#7a5aa8"), (.5, "#3a8a9a"), (1, "#a87a3a")], 0, 0, 1, 0) + '" stroke-width="1.4" fill="none" opacity=".6"/>')
    a.boat(70, 92, 1.4, "#6b4a2a").add('<path d="M0 104h50" stroke="#777" stroke-width="2.4"/><path d="M50 104q4 2 2 8" stroke="#111" stroke-width="2" fill="none"/>')


def deepwater(a):
    a.sky("#0f1a2a", "#4a2a2a", 76).stars(14, 40)
    a.water(78, "#1a3a5a", "#0a1a2a", "#e0763a", 8)
    a.add('<ellipse cx="64" cy="102" rx="60" ry="14" fill="#0a0a0a" opacity=".85"/><ellipse cx="50" cy="100" rx="20" ry="2.4" fill="#6b4a8a" opacity=".4"/>')
    a.add('<path d="M36 80V66h56v14M44 66V52M84 66V52M40 52h48" stroke="#c9cdd6" stroke-width="2.4" fill="none"/><path d="M44 80l-4 10M84 80l4 10" stroke="#9aa3ad" stroke-width="2.6"/>')
    a.add('<path d="M58 52V18l6 8" stroke="#c9cdd6" stroke-width="1.8" fill="none"/>' + "".join(f'<path d="M{56 + (k % 2) * 4} {50 - k * 6}l4 -6" stroke="#c9cdd6" stroke-width=".7"/>' for k in range(5)))
    a.flame(64, 66, 3.2).smoke(60, 26, 1.6, "#1a1a1a", 1, .9)
    a.add('<path d="M100 96h18l-3 4h-12z" fill="#c0392b"/><path d="M106 96v-6h6v6" fill="#e6e9ec"/><path d="M110 90q-10 -14 -22 -18" stroke="#8fd3ff" stroke-width="1.4" fill="none" opacity=".8"/>')
    a.add('<path d="M14 98q4 -6 10 -4q2 -4 6 -2l-2 2q-2 4 -6 6z" fill="#3a3028"/><path d="M28 92l6 -1" stroke="#c8a03a" stroke-width="1.4"/>')


def riachuelo(a):
    a.sky("#a8c8e0", "#e0e8ee", 56)
    a.add('<path d="M70 56V20M110 56V20M66 20h48M70 24h40" stroke="#5a5a5a" stroke-width="2.2" fill="none"/>' + "".join(f'<path d="M{70 + k * 5} 24l5 6" stroke="#5a5a5a" stroke-width=".7"/>' for k in range(8)))
    a.add('<rect x="82" y="34" width="16" height="5" fill="#5a5a5a"/><path d="M90 24v10" stroke="#5a5a5a"/>')
    for x, w, h, c in ((2, 12, 18, "#e0392b"), (14, 10, 22, "#3a8ad9"), (24, 12, 16, "#f1c40f"), (36, 10, 20, "#2ecc71"), (46, 12, 14, "#e67e22")):
        a.add(f'<rect x="{x}" y="{64 - h}" width="{w}" height="{h}" fill="{c}"/><path d="M{x - 1} {64 - h}h{w + 2}l-2 -3h-{w - 2}z" fill="#7a7a7a"/><rect x="{x + 2}" y="{64 - h + 4}" width="2.4" height="3" fill="#3a4552"/><rect x="{x + w - 5}" y="{64 - h + 4}" width="2.4" height="3" fill="#3a4552"/>')
    a.ground(60, "#7a7a6a", "#5a5a4a")
    a.water(68, "#3a4a2a", "#1f2a14", "#7a8a4a", 8)
    a.add('<path d="M10 82q14 -3 30 1M60 90q20 -4 44 2" stroke="#9a8a3a" stroke-width="1.2" fill="none" opacity=".7"/>')
    a.add('<g transform="rotate(-14 70 104)"><path d="M48 100h44l-6 10h-32z" fill="#6b4a2a"/><path d="M58 100V86h16v14" fill="#8a5a3b"/><rect x="61" y="89" width="3" height="3" fill="#2a1a10"/><rect x="67" y="89" width="3" height="3" fill="#2a1a10"/><path d="M66 86V74" stroke="#4a3220" stroke-width="1.4"/></g>')
    a.add('<path d="M48 104q4 -1 6 2" stroke="#a03a1a" stroke-width="1.2" fill="none"/>')


def kabwe(a):
    a.sky("#d8c8a0", "#efe4c8", 66).haze(40, 30, "#b8a888", .5)
    a.ground(72, "#9a8f78", "#7a705a", "#5a5040")
    a.add('<path d="M14 80L24 34L34 80M17 66h14M20 52h8M22 42h4M16 72l16 -18M32 72l-16 -18" stroke="#c9cdd6" stroke-width="1.6" fill="none"/><circle cx="24" cy="34" r="4" fill="none" stroke="#c9cdd6" stroke-width="1.6"/><path d="M24 34l14 12" stroke="#c9cdd6" stroke-width=".8"/>')
    a.factory(46, 80, 46, 12, "#aab3bf").stack(80, 68, 24, 4.6, "#c9cdd6", None, "#8a8a7a", 1)
    a.add('<path d="M96 80q14 -18 32 -6V80Z" fill="#6b6a5a"/><path d="M100 78q12 -12 26 -4" stroke="#8a8a7a" stroke-width=".7" fill="none"/>')
    for x in (20, 36, 52):
        a.house(x, 104, 1.1, "#d8cdb8", "#8a6a4a")
    a.add('<rect x="72" y="92" width="36" height="22" rx="4" fill="#2a2a2a" opacity=".55"/>').label(76, 110, "Pb", 18)


def la_oroya(a):
    a.sky("#9fc0e0", "#e8eef2", 52).mountains(76, "#7a6a58", ((0, 30), (20, 46), (44, 28), (70, 36), (96, 50), (128, 34)))
    a.mountains(84, "#5b4f42", ((0, 16), (30, 24), (60, 14), (90, 22), (128, 18)), False)
    a.factory(14, 92, 44, 12, "#aab3bf").building(60, 92, 18, 14, "#9aa3ad", "#7d8794", "#ffd27a", lit=.3)
    a.stack(86, 92, 62, 6, "#d8dde3", None, "#b8a86a", 1.3)
    a.ground(92, "#5b4f42", "#3a3028")
    a.add('<path d="M0 112C30 104 70 120 128 108V118C80 126 30 112 0 120Z" fill="#7a7a4a"/><path d="M10 112q20 -3 40 1" stroke="#a8a86a" stroke-width=".8" fill="none"/>')
    for x in (16, 26, 104, 114):
        a.house(x, 108, .7, "#d8cdb8", "#8a6a4a")


def cerro_de_pasco(a):
    a.sky("#8fb8e0", "#d8e6f0", 40)
    a.ground(40, "#8a7a62", "#6b5c48")
    for k, (rx, ry, c) in enumerate(((58, 34, "#8a7a62"), (48, 28, "#7a6a54"), (38, 22, "#6b5c48"), (28, 16, "#5b4f42"), (18, 10, "#4a4036"))):
        a.add(f'<ellipse cx="64" cy="{84 + k * 2}" rx="{rx}" ry="{ry}" fill="{c}"/><ellipse cx="64" cy="{84 + k * 2}" rx="{rx}" ry="{ry}" fill="none" stroke="#a8987a" stroke-width=".6"/>')
    a.add('<ellipse cx="64" cy="94" rx="12" ry="5" fill="' + a.lg([(0, "#3fa1a0"), (1, "#2a7a6a")]) + '"/>')
    a.truck(36, 80, .7, "#e0b04b").truck(78, 96, .6, "#e0b04b")
    a.add('<path d="M44 78q20 -8 40 2" stroke="#c8b88a" stroke-width="1.4" fill="none" stroke-dasharray="2 2"/>')
    for x, y in ((8, 52), (18, 48), (28, 46), (40, 44), (88, 44), (100, 46), (112, 50), (122, 54)):
        a.house(x, y, 1, a.rnd.choice(["#e8dcc0", "#d8a87a", "#a8c8d8"]), a.rnd.choice(["#b5432c", "#6b6b6b", "#3a6a9a"]))


def mariana(a):
    a.sky("#a8d0e8", "#e8eee0", 52).hills(52, "#5a8a4a", 8, 3)
    a.add('<path d="M0 40h22l6 -6h14l6 6" stroke="#9a8c7a" stroke-width="5" fill="none"/><path d="M28 34l8 10l-6 3z" fill="#0b1f17"/>')
    a.add('<path d="M0 40h30l8 6" fill="#b5532a"/>')
    a.add('<path d="M30 42C40 52 44 70 128 74V128H0V58C10 54 22 50 30 42Z" fill="' + a.lg([(0, "#b5632a"), (1, "#7a3a1a")]) + '"/>')
    for y in (70, 84, 98, 112):
        a.add(f'<path d="M{a.rnd.uniform(0, 30):.0f} {y}q20 -4 40 0t40 0t40 -2" stroke="#d08a5a" stroke-width="1" fill="none" opacity=".7"/>')
    a.add('<rect x="84" y="62" width="10" height="18" fill="#e8e2d0"/><path d="M84 62l5 -8l5 8z" fill="#9a8c7a"/><path d="M89 54v-5M87 51h4" stroke="#9a8c7a" stroke-width="1"/><rect x="87" y="66" width="4" height="5" fill="#3a4552"/>')
    a.add('<rect x="78" y="76" width="22" height="8" fill="#7a3a1a"/>')
    a.house(108, 84, 1.2, "#e8e2d0", "#b5432c").house(60, 92, 1, "#d8cdb8", "#8a4a2a")
    a.add('<path d="M54 94h14" stroke="#7a3a1a" stroke-width="4"/><path d="M104 88h14" stroke="#7a3a1a" stroke-width="5"/>')
    a.add('<path d="M18 104l8 -4l2 3l-8 4z" fill="#6b4a2a"/><circle cx="40" cy="110" r="2.4" fill="#4a3a2a"/>')


def brumadinho(a):
    a.sky("#a8d0e8", "#e8eee0", 46).hills(46, "#4a7a3a", 10, 4)
    a.building(84, 50, 18, 10, "#e6e9ec", "#b5bec8", "#3a4552", 2, 0).add('<rect x="104" y="42" width="14" height="8" fill="#c9cdd6"/>')
    a.add('<path d="M0 36h40l12 10" stroke="#9a8c7a" stroke-width="5" fill="none"/>')
    a.add('<path d="M40 38C52 50 58 66 128 70V128H0V50C16 48 30 44 40 38Z" fill="' + a.lg([(0, "#c8502a"), (1, "#8a2a10")]) + '"/>')
    a.add('<path d="M50 48q-6 10 -4 20M60 56q-4 8 -2 16M74 62q-2 6 0 12" stroke="#e08a5a" stroke-width="1.2" fill="none" opacity=".8"/>')
    a.add('<path d="M0 100H128" stroke="#3a2a1a" stroke-width="2"/>' + "".join(f'<path d="M{x} 97v6" stroke="#5a3a2a" stroke-width="1.4"/>' for x in range(4, 128, 8)))
    a.add('<g transform="rotate(-22 88 92)"><rect x="76" y="86" width="22" height="8" rx="1" fill="#e0b04b"/><rect x="78" y="88" width="4" height="3" fill="#3a4552"/><circle cx="80" cy="95" r="1.6" fill="#222"/><circle cx="94" cy="95" r="1.6" fill="#222"/></g>')
    a.add('<g transform="rotate(14 40 112)"><rect x="28" y="106" width="22" height="9" fill="#8a5a3b"/><rect x="32" y="108" width="14" height="4" fill="#5a3a2a"/></g>')
    a.pine(118, 86, .9, "#2a4a2a").pine(10, 90, .8, "#2a4a2a")


def sukinda(a):
    a.sky("#d8d0a8", "#ece4c8", 40).haze(28, 24, "#c8b888", .5)
    a.ground(40, "#6b5c48", "#4a3f34")
    for k, (y, w) in enumerate(((46, 128), (58, 110), (70, 90), (82, 70), (94, 50))):
        a.add(f'<path d="M{64 - w / 2} {y}h{w}l-6 12h-{w - 12}z" fill="{["#5b4f42", "#4a4036", "#3f362e", "#342c26", "#2a241f"][k]}"/><path d="M{64 - w / 2} {y}h{w}" stroke="#7a6a58" stroke-width=".8"/>')
    for x, y in ((40, 64), (78, 76), (56, 88), (86, 54)):
        a.add(f'<circle cx="{x}" cy="{y}" r="2.6" fill="#1a1a1a"/><circle cx="{x - .8}" cy="{y - .8}" r=".8" fill="#6a6a7a"/>')
    a.add('<path d="M0 112C30 104 70 120 128 108V128H0Z" fill="' + a.lg([(0, "#e8d44a"), (1, "#b8a42a")]) + '"/><path d="M10 116q20 -4 40 0t40 -2" stroke="#fff3a0" stroke-width=".8" fill="none"/>')
    a.truck(20, 58, .8, "#e0b04b").truck(84, 70, .7, "#e0b04b").smoke(30, 52, .5, "#a8987a", 1, .5)
    a.label(24, 34, "Cr", 16).label(44, 26, "6+", 9)


def bhopal(a):
    a.sky("#1a1a3a", "#4a4a6a", 70).stars(20, 46).sun(104, 18, 4, "#f0f0d0", .3)
    a.tank(12, 70, 26, 14, "#d8dde3").add('<path d="M12 60h26" stroke="#9aa3ad"/>').factory(42, 70, 34, 12, "#9aa3ad").stack(64, 58, 20, 3.4, "#c9cdd6")
    a.add('<path d="M10 58h4v-6h20" stroke="#7d8794" stroke-width="1.4" fill="none"/>').label(16, 66, "MIC", 6, "#111", "bold")
    a.ground(70, "#3a3a3a", "#1a1a1a")
    for x, y in ((80, 96), (92, 100), (104, 94), (116, 102), (86, 112), (100, 116), (114, 118)):
        a.house(x, y, 1.1, "#8a8070", "#5a4a3a", "#ffd27a")
    a.add('<g opacity=".75">' + "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#c8e0a0"/>' for x, y, r in ((30, 52, 8), (44, 46, 10), (60, 50, 12), (76, 60, 13), (94, 72, 14), (110, 82, 12), (124, 90, 10))) + '</g>')
    a.add('<rect y="84" width="128" height="44" fill="#c8e0a0" opacity=".18"/>')


def hazaribagh(a):
    a.sky("#d8c8a8", "#efe4c8", 56)
    a.building(4, 60, 30, 24, "#b8a88a", "#8a7a5a", "#3a3a3a", lit=0).building(96, 60, 30, 20, "#a8987a", "#7a6a4a", "#3a3a3a", lit=0)
    a.add('<path d="M30 30h70" stroke="#5a4a3a" stroke-width="1"/><path d="M30 44h70" stroke="#5a4a3a" stroke-width="1"/>')
    for x, c in ((36, "#c8a774"), (50, "#a0522d"), (64, "#d2b48c"), (78, "#8b5a2b"), (92, "#c08a5a")):
        a.add(f'<path d="M{x} 30l-5 4l1.4 10l3.6 3l3.6 -3l1.4 -10z" fill="{c}"/><path d="M{x} 44l-4 3l1 7l3 2l3 -2l1 -7z" fill="{c}" opacity=".85"/>')
    a.ground(60, "#4a3f34", "#2a241f")
    a.add('<path d="M0 84C30 76 64 92 128 80V96C70 106 30 92 0 100Z" fill="#2e86ab"/><path d="M0 100C40 92 80 108 128 96V112C70 120 30 106 0 114Z" fill="#a83232"/><path d="M0 114C40 108 80 120 128 112V128H0Z" fill="#3a6a2a"/>')
    a.drum(20, 78, 1.4, "#3a6a8a").drum(32, 80, 1.2, "#8a3a2a").drum(110, 76, 1.3, "#5a5a5a")
    a.add('<path d="M10 92q10 -2 20 0M60 104q12 -3 24 1" stroke="#fff" stroke-width=".7" fill="none" opacity=".4"/>')


def tianying(a):
    a.sky("#9a9a8a", "#c8c8b8", 60).haze(30, 40, "#8a8a7a", .6)
    a.factory(54, 72, 54, 12, "#9aa3ad").stack(70, 60, 30, 4.6, "#b5bec8", None, "#6b6b6b", 1.2).stack(92, 60, 24, 4, "#aab3bf", None, "#7a7a7a", 1)
    a.ground(72, "#6b6b5a", "#4a4a3a", "#3a3a2a")
    for x, y in ((8, 100), (22, 100), (36, 100), (14, 90), (28, 90), (21, 80), (60, 112), (74, 112), (88, 112), (67, 102), (81, 102), (100, 118), (114, 118)):
        a.add(f'<rect x="{x}" y="{y}" width="12" height="9" rx="1" fill="#2c3e50"/><rect x="{x}" y="{y}" width="12" height="2" fill="#3a5068"/><rect x="{x + 2}" y="{y - 1.6}" width="2.4" height="1.6" fill="#c0392b"/><rect x="{x + 7.6}" y="{y - 1.6}" width="2.4" height="1.6" fill="#bbb"/>')
    a.add('<rect x="78" y="78" width="28" height="22" rx="4" fill="#2a2a2a" opacity=".55"/>').label(82, 95, "Pb", 18)


def minamata(a):
    a.sky("#a8cce0", "#e0eef2", 50).hills(50, "#4a7a4a", 8, 5)
    a.factory(6, 60, 40, 12, "#c9cdd6").stack(16, 48, 16, 3.4, "#d8dde3", None, "#a8a8a8").stack(28, 48, 12, 3, "#d8dde3")
    a.ground(58, "#6b7a5a", "#5a6a4a").add('<rect y="58" width="128" height="4" fill="#8a8a6a"/>')
    a.water(64, "#2e6f8e", "#1a4a6a", "#c8e8f8", 6)
    a.add('<path d="M38 60v6q0 4 8 6" stroke="#777" stroke-width="3" fill="none"/><path d="M46 72q12 4 28 0" stroke="#6a5a3a" stroke-width="3" fill="none" opacity=".7"/>')
    a.boat(96, 74, 1.4, "#c0392b").add('<path d="M96 72V60l8 10" stroke="#e8e2d0" stroke-width="1" fill="#e8e2d0"/>')
    a.fish(50, 96, 1.7, "#c9d6de", True, 180).fish(80, 106, 1.3, "#b8c6d0", True, 170).fish(30, 112, 1.2, "#c9d6de", True, -170)
    a.add('<path d="M100 104q-2 -6 2 -8l1 -3l2 2l2 -2l1 3q4 2 2 8z" fill="#3a3028"/><path d="M106 104q4 -2 6 -8" stroke="#3a3028" stroke-width="1.4" fill="none"/><circle cx="101" cy="97" r=".5" fill="#f1c40f"/><circle cx="104" cy="97" r=".5" fill="#f1c40f"/>')
    a.label(80, 36, "Hg", 18)


def love_canal(a):
    a.sky("#a8d0f0", "#e8f0f4", 56).sun(104, 20, 5)
    a.add('<rect y="58" width="128" height="8" fill="#6b9a3a"/>').grass(56, "#4a7a2a", 14)
    for x, wall, roof in ((18, "#e8dcc0", "#8a4a2a"), (46, "#c8d8e8", "#4a5a6a"), (74, "#f0e0c0", "#6b3a2a"), (104, "#e0e0d0", "#3a4a3a")):
        a.house(x, 60, 2, wall, roof)
    a.add('<rect y="66" width="128" height="62" fill="' + a.lg([(0, "#6b5134"), (1, "#3a2a1a")]) + '"/>')
    a.add('<path d="M0 66h128" stroke="#8a6a4a"/><path d="M0 80h128" stroke="#5a4028" stroke-dasharray="3 3" opacity=".6"/>')
    for x, y, rot, c in ((14, 100, -8, "#c58af9"), (30, 108, 12, "#8a6ab8"), (48, 96, -4, "#c8a03a"), (64, 110, 18, "#c58af9"), (82, 100, -14, "#8a8a8a"), (98, 112, 6, "#c58af9"), (114, 98, -10, "#c8a03a")):
        a.add(f'<g transform="rotate({rot} {x} {y})">')
        a.drum(x, y, 1.4, c)
        a.add('</g>')
    for x in (20, 56, 90):
        a.add(f'<path d="M{x} 92q2 -8 -2 -14q4 -4 0 -10" stroke="#9acd32" stroke-width="1.6" fill="none" opacity=".8"/>')
    a.add('<ellipse cx="60" cy="120" rx="30" ry="4" fill="#9acd32" opacity=".35"/>')


def aral(a):
    a.sky("#9fd0f0", "#f0e2c0", 58).sun(100, 22, 6)
    a.ground(58, "#e0c890", "#c8a868", "#a8884a")
    a.add('<path d="M70 64q30 -4 58 -2V70q-30 2 -58 0z" fill="' + a.lg([(0, "#4fb3d9"), (1, "#2a8ab8")], 0, 0, 1, 0) + '"/><path d="M60 72q34 -3 68 0" stroke="#d8c088" stroke-width="1.2" fill="none"/>')
    for y in (78, 88, 100):
        a.add(f'<path d="M0 {y}q32 -3 64 0t64 0" stroke="#c8a868" stroke-width=".8" fill="none" opacity=".7"/>')
    for x, y, s, rot in ((30, 96, 1.6, -4), (78, 90, 1.1, 6), (104, 110, 1.3, -8)):
        a.add(f'<g transform="rotate({rot} {x} {y})"><path d="M{x - 14 * s} {y - 6 * s}h{28 * s}l-{4 * s} {7 * s}h-{20 * s}z" fill="#8a4a2a"/>'
              f'<path d="M{x - 12 * s} {y - 4 * s}h{22 * s}" stroke="#a8603a" stroke-width="{.8 * s}"/>'
              f'<rect x="{x - 6 * s}" y="{y - 14 * s}" width="{12 * s}" height="{8 * s}" fill="#a0694a"/><rect x="{x - 4 * s}" y="{y - 12 * s}" width="{2.4 * s}" height="{2 * s}" fill="#3a2a1a"/><rect x="{x + 1 * s}" y="{y - 12 * s}" width="{2.4 * s}" height="{2 * s}" fill="#3a2a1a"/>'
              f'<path d="M{x} {y - 14 * s}V{y - 24 * s}" stroke="#5a3d22" stroke-width="{1.2 * s}"/>'
              f'<path d="M{x - 8 * s} {y}q4 -3 8 -1" stroke="#c87a3a" stroke-width="{.8 * s}" fill="none"/></g>')
    a.add('<path d="M60 116q2 -8 6 -8q2 -6 6 -4q4 -4 6 2l2 10h-2l-1 -6h-10l-1 6z" fill="#8a6a3a"/><path d="M78 106l4 -6l2 1" stroke="#8a6a3a" stroke-width="1.6" fill="none"/>')


def gran_mancha(a):
    a.sky("#8fd0f0", "#e0f4ff", 40).sun(26, 18, 6)
    a.water(40, "#2e86ab", "#0f3a5a", "#c8ecff", 10)
    a.add('<path d="M0 44q8 -3 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0" stroke="#c8ecff" stroke-width="1" fill="none" opacity=".6"/>')
    for _ in range(18):
        a.bottle(a.rnd.uniform(4, 124), a.rnd.uniform(48, 124), a.rnd.uniform(-90, 90), a.rnd.choice(["#9fd3e6", "#c8e8c8", "#e8e8e8"]), a.rnd.choice(["#e74c3c", "#3a8ad9", "#f1c40f"]))
    for _ in range(14):
        x, y = a.rnd.uniform(4, 124), a.rnd.uniform(50, 124)
        a.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{a.rnd.uniform(2, 5):.1f}" height="{a.rnd.uniform(1.4, 3):.1f}" fill="{a.rnd.choice(["#e74c3c", "#f1c40f", "#ecf0f1", "#2ecc71", "#e67e22"])}" transform="rotate({a.rnd.uniform(-60, 60):.0f} {x:.1f} {y:.1f})"/>')
    a.add('<path d="M70 76q8 -8 16 0q-8 5 -16 0z" fill="#e8f4ff" opacity=".6"/>')
    a.add('<ellipse cx="58" cy="94" rx="14" ry="9" fill="#5a7a3a"/><path d="M50 90l6 3l6 -3l6 4M48 96l10 2l10 -2" stroke="#3a5a2a" stroke-width="1" fill="none"/>'
          '<ellipse cx="74" cy="92" rx="4.4" ry="3.6" fill="#7a9a4a"/><circle cx="76" cy="91" r=".7" fill="#111"/>'
          '<path d="M48 88l-8 -6M50 100l-8 6M66 100l6 6M66 88l6 -6" stroke="#7a9a4a" stroke-width="3" stroke-linecap="round"/>'
          '<path d="M38 84L80 104M40 104L78 82M44 80l30 28" stroke="#3aa8a0" stroke-width=".8" opacity=".9"/>')


SCENES = {
    "amazonia-arco": amazonia_arco, "amazonia-incendios-2019": amazonia_incendios, "riau-palma": riau, "bruma-2015": bruma,
    "gran-chaco": chaco, "cuenca-congo": congo, "madagascar": madagascar, "tai-cacao": tai, "bosawas": bosawas,
    "prey-lang": prey_lang, "verano-negro": verano_negro, "chernobyl": chernobyl, "fukushima": fukushima,
    "mailuu-suu": mailuu_suu, "agbogbloshie": agbogbloshie, "citarum": citarum, "norilsk": norilsk, "dzerzhinsk": dzerzhinsk,
    "lago-agrio": lago_agrio, "ogoniland": ogoniland, "deepwater": deepwater, "riachuelo": riachuelo, "kabwe": kabwe,
    "la-oroya": la_oroya, "cerro-de-pasco": cerro_de_pasco, "mariana": mariana, "brumadinho": brumadinho, "sukinda": sukinda,
    "bhopal": bhopal, "hazaribagh": hazaribagh, "tianying": tianying, "minamata": minamata, "love-canal": love_canal,
    "aral": aral, "gran-mancha-pacifico": gran_mancha,
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    data = json.loads((ROOT / "src/data/sites.json").read_text())
    sites = data["sites"] if isinstance(data, dict) else data
    missing = [s["id"] for s in sites if s["id"] not in SCENES]
    if missing:
        raise SystemExit(f"Faltan escenas: {missing}")
    for s in sites:
        art = Art(s["id"])
        SCENES[s["id"]](art)
        (OUT / f"{s['id']}.svg").write_text(art.svg(TYPE_COLOR[s["type"]]))
    print(f"{len(sites)} ilustraciones en {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

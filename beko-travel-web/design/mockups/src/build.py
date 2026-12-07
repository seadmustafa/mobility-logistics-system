"""Builds the self-contained mockups in design/mockups/ from design/mockups/src/.

Each page in src/pages/*.html may use these markers:
  <!--@head-->            fonts (embedded) + base.css
  <!--@js:name,name-->    inline scripts from src/<name>.js (geo = geo.json as BEKO.GEO)
  <!--@css:name-->        inline src/<name>.css
  <!--@three-->           three.js source as an inert text block, imported on demand
Run: python3 build.py
"""
import base64
import json
import pathlib
import re

SRC = pathlib.Path(__file__).parent
OUT = SRC.parent


def font_face():
    faces = []
    for name, rng in (
        ("archivo-latin-standard-normal.woff2",
         "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"),
        ("archivo-latin-ext-standard-normal.woff2",
         "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C0,U+A720-A7FF"),
    ):
        data = base64.b64encode((SRC / name).read_bytes()).decode()
        faces.append(
            "@font-face{font-family:'Archivo';font-style:normal;font-display:swap;font-weight:100 900;"
            f"font-stretch:62% 125%;src:url(data:font/woff2;base64,{data}) format('woff2');unicode-range:{rng}}}"
        )
    return "\n".join(faces)


def script(name):
    if name == "geo":
        return "window.BEKO=window.BEKO||{};BEKO.GEO=" + (SRC / "geo.json").read_text() + ";"
    return (SRC / f"{name}.js").read_text()


def build(page):
    html = page.read_text()
    head = f"<style>{font_face()}\n{(SRC / 'base.css').read_text()}</style>"
    html = html.replace("<!--@head-->", head)
    html = re.sub(
        r"<!--@js:([\w,]+)-->",
        lambda m: "".join(f"<script>{script(n)}</script>" for n in m.group(1).split(",")),
        html,
    )
    html = re.sub(r"<!--@css:(\w+)-->", lambda m: f"<style>{(SRC / (m.group(1) + '.css')).read_text()}</style>", html)
    if "<!--@three-->" in html:
        three = (SRC / "three.module.min.js").read_text()
        assert "</script" not in three
        html = html.replace("<!--@three-->", f'<script type="text/plain" id="three-src">{three}</script>')
    (OUT / page.name).write_text(html)
    print(f"{page.name}: {len(html) // 1024} KB")


for p in sorted((SRC / "pages").glob("*.html")):
    build(p)

#!/usr/bin/env python3
"""Télécharge les images réelles des cartes citées par un épisode (champ « tcg ») vers public/cards/<id>.png.
  python3 scripts/fetch_cards.py ep004-charizard-1st-edition
  python3 scripts/fetch_cards.py --find "mew" [fr|en|ja]     cherche des cartes (TCGdex) : identifiant, nom, image
Ordre de recherche : 1. déjà là ; 2. bloc « cards » d'episode.json : {"mew-antique": {"url": "https://…png", "page": "https://…"}} ;
3. pokemontcg.io (ex. « base1-4 ») ; 4. TCGdex (« fr:base1-4 », « ja:PMCG1-006 » : version dans cette langue).
Les petites images sont agrandies (Lanczos + netteté) pour supporter les gros plans du gabarit macro.
Visuels officiels (© Nintendo / Creatures / GAME FREAK), utilisés pour illustrer le propos."""
import io, json, os, sys, time, urllib.parse, urllib.request
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DST = os.path.join(ROOT, "public", "cards")


def collect(o, out):
    if isinstance(o, list):
        for v in o: collect(v, out)
    elif isinstance(o, dict):
        for k, v in o.items():
            if k == "tcg" and isinstance(v, str): out.add(v)
            else: collect(v, out)
    return out


def get(url, tries=3):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "secrets-de-dresseur/2.0"}), timeout=40) as r:
                return r.read()
        except Exception:
            if k == tries - 1: raise
            time.sleep(2 ** (k + 1))


def tcgdex(cid):
    lang, _, i = cid.rpartition(":")
    meta = json.loads(get(f"https://api.tcgdex.net/v2/{lang or 'en'}/cards/{urllib.parse.quote(i)}"))
    if not meta.get("image"): raise RuntimeError(f"TCGdex connaît {cid} ({meta.get('name')}) mais n'a pas d'image")
    return get(meta["image"] + "/high.png"), f"TCGdex · {meta['name']} ({meta['set']['name']})"


def ptcg(cid):
    meta = json.loads(get("https://api.pokemontcg.io/v2/cards/" + cid, 2))["data"]
    return get(meta["images"]["large"]), f"pokemontcg.io · {meta['name']} ({meta['set']['name']})"


def main():
    if sys.argv[1] == "--find":
        lang = sys.argv[3] if len(sys.argv) > 3 else "fr"
        for c in json.loads(get(f"https://api.tcgdex.net/v2/{lang}/cards?name={urllib.parse.quote(sys.argv[2])}")):
            print(f"{lang}:{c['id']:<16} {c['name']:<28} {'image' if c.get('image') else '—'}")
        return
    spec = json.load(open(os.path.join(ROOT, "episodes", sys.argv[1], "episode.json")))
    ids = sorted(collect([spec["scenes"], spec.get("thumbnail", {})], set()))
    os.makedirs(DST, exist_ok=True)
    for cid in ids:
        dst = os.path.join(DST, cid + ".png")
        if os.path.exists(dst): print(f"carte {cid} : déjà là"); continue
        custom = spec.get("cards", {}).get(cid)
        if custom: data, name = get(custom["url"]), custom.get("page", custom["url"])
        elif ":" in cid: data, name = tcgdex(cid)
        else:
            try: data, name = ptcg(cid)
            except Exception as e: print(f"pokemontcg.io : {e} ; essai TCGdex"); data, name = tcgdex(cid)
        im = Image.open(io.BytesIO(data)).convert("RGBA")
        if custom and custom.get("crop"):  # [x, y, l, h] en fractions : écarte un logo officiel, par exemple
            x, y, l, h = custom["crop"]; im = im.crop((round(x * im.width), round(y * im.height), round((x + l) * im.width), round((y + h) * im.height)))
        if im.width < 1000:
            im = im.resize((1500, round(1500 * im.height / im.width)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2.2, 90, 2))
        im.save(dst, optimize=True)
        print(f"carte {cid} : {name} -> {im.width}×{im.height}")
    print(f"{len(ids)} carte(s) réelle(s)")


main()

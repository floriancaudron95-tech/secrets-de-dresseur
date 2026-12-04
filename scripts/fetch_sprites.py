#!/usr/bin/env python3
"""Télécharge les sprites officiels des Pokémon utilisés (archive PokéAPI/sprites, GitHub)
et les noms français. Les sprites Pokémon sont © Nintendo / Creatures / GAME FREAK.
Usage : python3 scripts/fetch_sprites.py"""
import csv, io, json, os, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "pokemon")
B = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions"
os.makedirs(OUT, exist_ok=True)

def get(url):
    import time
    for attempt in range(8):
        try:
            return urllib.request.urlopen(url, timeout=30).read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503) or attempt == 7:
                raise
            time.sleep(2 * 2 ** attempt)

def save(rel, url):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    if not os.path.exists(p) or os.path.getsize(p) == 0:
        data = get(url)
        if not data:
            raise RuntimeError("fichier vide : " + url)
        open(p, "wb").write(data)
    return p

jobs = [(f"frlg/{i}.png", f"{B}/generation-iii/firered-leafgreen/{i}.png") for i in range(1, 152)]
jobs += [(f"icons/{i}.png", f"{B}/generation-vii/icons/{i}.png") for i in (151, 150, 25)]
jobs += [("rb/151.png", f"{B}/generation-i/red-blue/transparent/151.png"),
         ("rb/150.png", f"{B}/generation-i/red-blue/transparent/150.png"),
         ("emerald/151.png", f"{B}/generation-iii/emerald/151.png"),
         ("bw/151.gif", f"{B}/generation-v/black-white/animated/151.gif")]
with ThreadPoolExecutor(3) as ex:
    list(ex.map(lambda j: save(*j), jobs))

# GIF animé -> planche horizontale + durées
g = Image.open(os.path.join(OUT, "bw/151.gif"))
frames, durs = [], []
for k in range(g.n_frames):
    g.seek(k); frames.append(g.convert("RGBA")); durs.append(g.info.get("duration", 100))
w, h = frames[0].size
strip = Image.new("RGBA", (w * len(frames), h))
for k, f in enumerate(frames):
    strip.paste(f, (k * w, 0))
strip.save(os.path.join(OUT, "bw/151_strip.png"))
json.dump({"w": w, "h": h, "frames": len(frames), "durations_ms": durs}, open(os.path.join(OUT, "bw/151_strip.json"), "w"))

# Noms français (langue 5) des 151 premiers
rows = csv.DictReader(io.StringIO(get("https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species_names.csv").decode()))
names = {int(r["pokemon_species_id"]): r["name"] for r in rows if r["local_language_id"] == "5" and int(r["pokemon_species_id"]) <= 151}
json.dump([names[i] for i in range(1, 152)], open(os.path.join(ROOT, "src", "data", "names_fr.json"), "w"), ensure_ascii=False)
print("ok", len(names), "noms ;", sum(len(f) for _, _, f in os.walk(OUT)), "fichiers")

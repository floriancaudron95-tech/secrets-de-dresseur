#!/usr/bin/env python3
"""Télécharge les images réelles des cartes citées par un épisode (champ « tcg » d'episode.json,
identifiant pokemontcg.io, ex. « base1-4 » = Dracaufeu du Set de Base) vers public/cards/<id>.png.
  python3 scripts/fetch_cards.py ep004-charizard-1st-edition
Trouver un identifiant : https://api.pokemontcg.io/v2/cards?q=name:charizard set.id:base1
Les images sont des visuels officiels (© Nintendo / Creatures / GAME FREAK), utilisées pour illustrer le propos."""
import json, os, sys, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = "https://api.pokemontcg.io/v2/cards/"


def collect(o, out):
    if isinstance(o, list):
        for v in o: collect(v, out)
    elif isinstance(o, dict):
        for k, v in o.items():
            if k == "tcg" and isinstance(v, str): out.add(v)
            else: collect(v, out)
    return out


def get(url):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "secrets-de-dresseur"}), timeout=60) as r:
                return r.read()
        except Exception as e:
            if attempt == 3: raise
            time.sleep(2 ** (attempt + 1))


slug = sys.argv[1]
spec = json.load(open(os.path.join(ROOT, "episodes", slug, "episode.json")))
ids = sorted(collect(spec["scenes"], set()))
os.makedirs(os.path.join(ROOT, "public", "cards"), exist_ok=True)
for cid in ids:
    dst = os.path.join(ROOT, "public", "cards", f"{cid}.png")
    if os.path.exists(dst):
        print(f"carte {cid} : déjà là"); continue
    meta = json.loads(get(API + cid))["data"]
    data = get(meta["images"]["large"])
    open(dst, "wb").write(data)
    print(f"carte {cid} : {meta['name']} ({meta['set']['name']}) -> {dst}")
print(f"{len(ids)} carte(s) réelle(s)")

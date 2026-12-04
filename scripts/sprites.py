#!/usr/bin/env python3
"""Sprites officiels à la demande (archive PokéAPI/sprites sur GitHub) et noms français de toutes les espèces.
Les sprites Pokémon sont © Nintendo / Creatures / GAME FREAK ; décors et interfaces restent du pixel art original.

  python3 scripts/sprites.py --episode ep002-pikachu-illustrator   # tous les Pokémon cités par l'épisode
  python3 scripts/sprites.py 25 151 386                           # numéros précis

Sources, par ordre de préférence (style GBA d'abord) :
  face : Émeraude (n° 1–386) → Noir/Blanc (387–649) → sprite par défaut (650+)
  dos  : Rubis/Saphir (1–386) → Noir/Blanc (387–649) → sprite de dos par défaut
  icône : icônes 7G (1–807) → sinon la face, réduite par le moteur
Sorties : public/pokemon/{front,back,icon}/<n>.png et src/data/names_fr_all.json
"""
import csv, io, json, os, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "pokemon")
NAMES = os.path.join(ROOT, "src", "data", "names_fr_all.json")
B = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon"
V = B + "/versions"


def get(url):
    for attempt in range(6):
        try:
            return urllib.request.urlopen(url, timeout=30).read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if attempt == 5:
                raise
        except urllib.error.URLError:
            if attempt == 5:
                raise
        time.sleep(2 * 2 ** attempt)


def candidates(kind, n):
    if kind == "front":
        return ([f"{V}/generation-iii/emerald/{n}.png"] if n <= 386 else []) + \
               ([f"{V}/generation-v/black-white/{n}.png"] if n <= 649 else []) + [f"{B}/{n}.png"]
    if kind == "back":
        return ([f"{V}/generation-iii/ruby-sapphire/back/{n}.png"] if n <= 386 else []) + \
               ([f"{V}/generation-v/black-white/back/{n}.png"] if n <= 649 else []) + [f"{B}/back/{n}.png"]
    return ([f"{V}/generation-vii/icons/{n}.png"] if n <= 807 else []) + [f"{B}/{n}.png"]


def fetch(job):
    kind, n = job
    p = os.path.join(OUT, kind, f"{n}.png")
    if os.path.exists(p) and os.path.getsize(p) > 0:
        return kind, n, "cache"
    os.makedirs(os.path.dirname(p), exist_ok=True)
    for url in candidates(kind, n):
        data = get(url)
        if data:
            open(p, "wb").write(data)
            return kind, n, url.split("/sprites/pokemon/")[-1]
    raise SystemExit(f"aucun sprite {kind} pour le n° {n}")


def names():
    if os.path.exists(NAMES):
        return json.load(open(NAMES, encoding="utf-8"))
    raw = get("https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species_names.csv").decode()
    d = {r["pokemon_species_id"]: r["name"] for r in csv.DictReader(io.StringIO(raw)) if r["local_language_id"] == "5"}
    json.dump(d, open(NAMES, "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
    return d


def collect(o, out):
    """Même règle que collectPokemon (src/series/core.ts)."""
    if isinstance(o, list):
        for v in o:
            collect(v, out)
    elif isinstance(o, dict):
        for k, v in o.items():
            if k in ("pokemon", "rare", "ally", "foe") and isinstance(v, int):
                out.add(v)
            elif k == "pokemons" and isinstance(v, list):
                out.update(x for x in v if isinstance(x, int))
            else:
                collect(v, out)
    return out


def main():
    args = sys.argv[1:]
    ids = set()
    if args and args[0] == "--episode":
        spec = json.load(open(os.path.join(ROOT, "episodes", args[1], "episode.json"), encoding="utf-8"))
        ids = collect({"scenes": spec["scenes"], "thumbnail": spec.get("thumbnail", {})}, set())
    else:
        ids = {int(a) for a in args}
    bad = [n for n in ids if not 1 <= n <= 1025]
    if bad:
        raise SystemExit(f"numéros invalides : {bad}")
    jobs = [(k, n) for n in sorted(ids) for k in ("front", "back", "icon")]
    with ThreadPoolExecutor(4) as ex:
        res = list(ex.map(fetch, jobs))
    nm = names()
    print(f"{len(ids)} Pokémon :", ", ".join(f"{n} {nm.get(str(n), '?')}" for n in sorted(ids)))
    print(sum(1 for r in res if r[2] != "cache"), "fichiers téléchargés,", sum(1 for r in res if r[2] == "cache"), "déjà présents")


if __name__ == "__main__":
    main()

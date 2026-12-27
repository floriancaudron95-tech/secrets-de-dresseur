#!/usr/bin/env python3
"""Recherche vérifiable : lire de vraies pages, puis prouver chaque fait par une citation retrouvée dans la page.
  python3 scripts/research.py read <url> [mot…]    texte de la page (ou seulement les passages autour des mots)
  python3 scripts/research.py verify <slug>        contrôle episodes/<slug>/research.json (code 1 si un fait n'est pas prouvé)
research.json : {"facts": [{"claim": "…", "said": "extrait du script (optionnel)", "proofs": [
   {"source": "Poképédia", "url": "https://…", "quote": "passage exact de la page"},          -> citation contrôlée
   {"source": "Carte (image)", "image": "mew-antique", "quote": "ce qu'on y lit"},              -> preuve par l'objet montré
   {"source": "Bulbapedia", "url": "https://…", "excerpt": "extrait du moteur de recherche"}]}]}  -> page bloquée, preuve faible
Règle : 2 sources différentes par fait, dont au moins une citation contrôlée (ou l'image de l'objet)."""
import concurrent.futures as cf, html, json, os, re, sys, unicodedata, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cache = {}


def text(url):
    if url in cache: return cache[url]
    u = urllib.parse.quote(urllib.parse.unquote(url), safe=":/?&=%#+,;()!'@~")
    with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "secrets-de-dresseur-research/2.0"}), timeout=30) as r:
        t = r.read().decode("utf8", "replace")
    t = re.sub(r"(?s)<(script|style)[^>]*>.*?</\1>", " ", t)
    cache[url] = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t)))
    return cache[url]


def norm(s):
    s = unicodedata.normalize("NFKD", s.lower()).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9$]+", " ", s).strip()


def check(p):
    if p.get("image"):
        return ("image", os.path.exists(os.path.join(ROOT, "public", "cards", p["image"] + ".png")), "image " + p["image"])
    if p.get("quote"):
        try: return ("citation", norm(p["quote"]) in norm(text(p["url"])), "citation absente de la page")
        except Exception as e: return ("citation", False, f"page illisible : {e}")
    return ("extrait", bool(p.get("excerpt") and p.get("url")), "extrait de recherche")


def verify(slug):
    facts = json.load(open(os.path.join(ROOT, "episodes", slug, "research.json")))["facts"]
    with cf.ThreadPoolExecutor(8) as ex: list(ex.map(lambda u: _try(u), {p["url"] for f in facts for p in f["proofs"] if p.get("quote") and p.get("url")}))
    ok = True
    for f in facts:
        res = [(p["source"], *check(p)) for p in f["proofs"]]
        good = {r[0] for r in res if r[2]}
        fine = len(good) >= 2 and any(r[2] and r[1] in ("citation", "image") for r in res) and all(r[2] for r in res)
        ok &= fine
        print(("✔ " if fine else "✘ ") + f["claim"] + "\n     " + " · ".join(f"{r[0]} ({r[1]}{'' if r[2] else ' ✘ ' + r[3]})" for r in res))
    print("RECHERCHE :", "OK" if ok else "ÉCHEC", f"({len(facts)} faits)")
    return ok


def _try(u):
    try: text(u)
    except Exception: pass


if __name__ == "__main__":
    if sys.argv[1] == "read":
        t = text(sys.argv[2]); words = sys.argv[3:]
        if not words: print(t[:9000])
        for w in words:
            for m in list(re.finditer(re.escape(w), t, re.I))[:4]: print(f"[{w}] …{t[max(0, m.start()-220):m.end()+280]}…\n")
    else: sys.exit(0 if verify(sys.argv[2]) else 1)

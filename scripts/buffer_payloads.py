#!/usr/bin/env python3
"""Prépare les 3 publications Buffer (paramètres de create_post) d'un épisode, d'après publish.json.
  python3 scripts/buffer_payloads.py ep002-x --youtube 2026-12-05T16:00:00+01:00 --tiktok … --facebook … --asset <id>
Buffer attache les vidéos par identifiant : d'abord upload_asset (organizationId, url de la branche media), attendre « ready » (list_assets), puis passer --asset.
Mention « contenu généré par IA » activée sur YouTube et TikTok (test de l'auteur, à partir de l'épisode #005 : comparer les statistiques avec #002–#004, publiés sans).
Le texte Facebook porte les sources (le 1er commentaire est réservé aux offres payantes de Buffer)."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
slug = sys.argv[1]
arg = lambda k: sys.argv[sys.argv.index(k) + 1]
p = json.load(open(os.path.join(ROOT, "episodes", slug, "publish.json")))
ch = json.load(open(os.path.join(ROOT, "editorial", "slots.json")))["channels"]
url = f"https://raw.githubusercontent.com/floriancaudron95-tech/secrets-de-dresseur/media/{slug}.mp4"
asset = arg("--asset") if "--asset" in sys.argv else f"<id rendu par upload_asset(url={url})>"
cover = int(p.get("coverMs", 3000))
yt = p["youtube"]
posts = [
    {"channelId": ch["youtube"], "schedulingType": "automatic", "mode": "customScheduled", "dueAt": arg("--youtube"), "text": yt["text"],
     "assets": [{"video": {"id": asset, "metadata": {"thumbnailOffset": cover, "title": yt["title"]}}}],
     "metadata": {"youtube": {"type": "short", "title": yt["title"], "categoryId": "20", "isAiGenerated": True, "madeForKids": False,
                              "privacy": "public", "notifySubscribers": True, "license": "youtube", "embeddable": True}}},
    {"channelId": ch["tiktok"], "schedulingType": "automatic", "mode": "customScheduled", "dueAt": arg("--tiktok"), "text": p["tiktok"]["text"],
     "assets": [{"video": {"id": asset, "metadata": {"thumbnailOffset": cover}}}], "metadata": {"tiktok": {"isAiGenerated": True}}},
    {"channelId": ch["facebook"], "schedulingType": "automatic", "mode": "customScheduled", "dueAt": arg("--facebook"), "text": p["facebook"]["text"],
     "assets": [{"video": {"id": asset, "metadata": {"thumbnailOffset": cover}}}], "metadata": {"facebook": {"type": "reel"}}},
]
for post in posts:
    assert len(post["text"]) < 2200, "texte trop long"
print(json.dumps(posts, ensure_ascii=False, indent=1))

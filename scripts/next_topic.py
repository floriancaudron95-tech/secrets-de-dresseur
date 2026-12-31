#!/usr/bin/env python3
"""Choisit le prochain sujet : la catégorie la plus en retard sur le mix cible (50/25/10/10/5), puis le premier sujet
« idée » de cette catégorie dans editorial/backlog.json. Affiche aussi le numéro et le slug proposés.
  python3 scripts/next_topic.py"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
b = json.load(open(os.path.join(ROOT, "editorial", "backlog.json")))
h = json.load(open(os.path.join(ROOT, "editorial", "history.json")))["episodes"]
n = len(h)
count = {c: sum(1 for e in h if e["category"] == c) for c in b["mix"]}
deficit = sorted(b["mix"], key=lambda c: -(b["mix"][c] * (n + 1) - count[c]))
num = max(e["num"] for e in h) + 1 if h else 1
for cat in deficit:
    t = next((t for t in b["topics"] if t["category"] == cat and t["status"] == "idée"), None)
    if t:
        print(json.dumps({"num": num, "slug": f"ep{num:03d}-{t['id']}", "category": cat, "topic": t,
                          "mix_actuel": count, "ordre_des_besoins": deficit}, ensure_ascii=False, indent=1))
        break
else:
    _b = json.load(open(os.path.join(ROOT, "editorial", "backlog.json")))
    _r = [x for x in (_b if isinstance(_b, list) else _b.get("topics", [])) if x.get("status") == "prêt"]
    if _r: print(json.dumps({"reprendre": _r[0], "consigne": "épisode déjà fabriqué : ne rien produire, reprendre à l'étape 11"}, ensure_ascii=False, indent=1)); raise SystemExit
    print("backlog vide : ajouter des sujets")

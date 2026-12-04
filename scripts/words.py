#!/usr/bin/env python3
"""Affiche les mots de la voix off avec leur index et leur temps, pour écrire episode.json (repères « word », « reveal »…).
  python3 scripts/words.py ep002-pikachu-illustrator"""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(ROOT, "episodes", sys.argv[1], "words.json")))
para = None
for i, w in enumerate(d["words"]):
    if w.get("para") != para:
        para = w.get("para"); print(f"\n¶{para}", end="")
    print(f" {i}:{w['text']}@{w['start']:.1f}", end="")
print(f"\n\n{len(d['words'])} mots, {d['duration']:.1f} s de voix")

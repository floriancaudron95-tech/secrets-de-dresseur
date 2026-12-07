#!/usr/bin/env python3
"""Prochain jour de publication libre, selon editorial/slots.json (heure de Paris).
Règle : un jour = un seul épisode, publié ce jour-là sur les 3 réseaux (chacun à son heure) ;
un jour où une publication est déjà programmée, sur n'importe quel réseau, est exclu.
  python3 scripts/next_slots.py taken.json [--after 2026-12-05T12:00]
taken.json : {"youtube": ["2026-12-04T19:00:00+01:00", …], "tiktok": […], "facebook": […]}
(les dates des publications déjà programmées, relevées dans Buffer avec list_posts).
Sortie JSON : {"day": "2026-12-09 (mer)", "youtube": {"dueAt": "...+01:00", "queued": 3, "full": false}, …} ;
"full": true si la file de ce réseau atteint le plafond (dans ce cas, ne rien programmer) ;
"too_far": true si ce jour est à plus de max_lead_days jours (dans ce cas, ne rien produire)."""
import json, os, sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARIS = ZoneInfo("Europe/Paris")
NETS = ("youtube", "tiktok", "facebook")
DAYS = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"]
cfg = json.load(open(os.path.join(ROOT, "editorial", "slots.json")))
taken = json.load(open(sys.argv[1])) if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else {}
now = datetime.now(PARIS)
if "--after" in sys.argv:
    now = datetime.fromisoformat(sys.argv[sys.argv.index("--after") + 1]).replace(tzinfo=PARIS)
earliest = now + timedelta(hours=cfg.get("min_lead_hours", 6))
posts = {n: [datetime.fromisoformat(t).astimezone(PARIS) for t in taken.get(n, [])] for n in NETS}
busy_days = {t.date() for n in NETS for t in posts[n]}
out = None
for k in range(0, 90):
    date = (now + timedelta(days=k)).date()
    slot = next((d for d in cfg["days"] if d["day"] == DAYS[date.weekday()]), None)
    if not slot or date in busy_days:
        continue
    times = {n: datetime(date.year, date.month, date.day, *map(int, slot[n].split(":")), tzinfo=PARIS) for n in NETS}
    if min(times.values()) < earliest:
        continue
    out = {"day": f"{date.isoformat()} ({slot['day']})"}
    for n in NETS:
        queued = sum(1 for t in posts[n] if t > now)
        out[n] = {"dueAt": times[n].isoformat(), "queued": queued, "full": queued >= cfg.get("max_queue", 7)}
    # avance maximale : pas de production si le prochain jour libre est trop loin
    lead = cfg.get("max_lead_days")
    out["too_far"] = bool(lead) and min(times.values()) > now + timedelta(days=lead)
    break
print(json.dumps(out or {"error": "aucun jour libre dans les 90 prochains jours"}, ensure_ascii=False, indent=1))

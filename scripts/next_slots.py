#!/usr/bin/env python3
"""Prochain jour de publication libre, selon editorial/slots.json (heure de Paris).
Règle : un jour = un seul épisode, publié ce jour-là sur les 3 réseaux (chacun à son heure) ; un jour où une
publication est déjà programmée, sur n'importe quel réseau, est exclu, et un nouvel épisode passe toujours après
le dernier déjà programmé (l'ordre des épisodes est le même partout).
  python3 scripts/next_slots.py taken.json [--after 2026-12-05T12:00]
taken.json : {"youtube": ["2026-12-04T19:00:00+01:00", …], "tiktok": […], "facebook": […]}
(les dates des publications déjà programmées, relevées dans Buffer avec list_posts).
Sortie JSON : {"day": "2026-12-12 (sam)", "youtube": {"dueAt": "...+01:00", "queued": 3, "full": false}, …, "upcoming": 2, "enough": bool} ;
"full": true si la file de ce réseau atteint le plafond (dans ce cas, ne rien programmer) ;
"enough": true si au moins buffer_episodes épisodes sont déjà programmés à venir (dans ce cas, ne rien produire) ;
"upcoming": nombre d'épisodes programmés à venir (un jour de publication = un épisode)."""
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
future = [t for n in NETS for t in posts[n] if t > now]
busy_days = {t.date() for n in NETS for t in posts[n]}
last_day = max((t.date() for t in future), default=None)
out = None
for k in range(0, 90):
    date = (now + timedelta(days=k)).date()
    if DAYS[date.weekday()] not in cfg["days"] or date in busy_days or (last_day and date <= last_day):
        continue
    times = {n: datetime(date.year, date.month, date.day, *map(int, cfg["times"][n].split(":")), tzinfo=PARIS) for n in NETS}
    if min(times.values()) < earliest:
        continue
    out = {"day": f"{date.isoformat()} ({DAYS[date.weekday()]})"}
    for n in NETS:
        queued = sum(1 for t in posts[n] if t > now)
        out[n] = {"dueAt": times[n].isoformat(), "queued": queued, "full": queued >= cfg.get("max_queue", 7)}
    break
upcoming = len({t.date() for t in future})
if out is not None:
    out["upcoming"] = upcoming
    out["enough"] = upcoming >= cfg.get("buffer_episodes", 2)
print(json.dumps(out or {"error": "aucun jour libre dans les 90 prochains jours"}, ensure_ascii=False, indent=1))

#!/usr/bin/env python3
"""Prochains créneaux libres d'un épisode, réseau par réseau, selon editorial/slots.json (heure de Paris).
Règles : chaque réseau a ses propres jours ; sur un réseau, au plus un épisode par jour ; l'ordre des épisodes
est le même partout (chaque réseau prend simplement son prochain créneau libre). Un même épisode peut donc
sortir des jours différents selon le réseau.
  python3 scripts/next_slots.py taken.json [--after 2026-12-05T12:00]
taken.json : {"youtube": ["2026-12-04T19:00:00+01:00", …], "tiktok": […], "facebook": […]}
(les dates des publications déjà programmées, relevées dans Buffer avec list_posts).
Sortie JSON : {"youtube": {"dueAt": "...+01:00", "day": "2026-12-11 (ven)", "queued": 3, "full": false}, …,
"too_far": bool} ; "full": true si la file de ce réseau atteint le plafond (dans ce cas, ne rien programmer) ;
"too_far": true si un des créneaux est à plus de max_lead_days jours (dans ce cas, ne rien produire)."""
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
out = {}
for n in NETS:
    posts = [datetime.fromisoformat(t).astimezone(PARIS) for t in taken.get(n, [])]
    busy = {t.date() for t in posts}
    last = max([t for t in posts if t > now], default=None)  # l'ordre des épisodes : jamais avant le dernier programmé
    slot_by_day = {s["day"]: s["time"] for s in cfg["slots"][n]}
    for k in range(0, 90):
        date = (now + timedelta(days=k)).date()
        tm = slot_by_day.get(DAYS[date.weekday()])
        if not tm or date in busy:
            continue
        t = datetime(date.year, date.month, date.day, *map(int, tm.split(":")), tzinfo=PARIS)
        if t < earliest or (last and t <= last):
            continue
        queued = sum(1 for p in posts if p > now)
        out[n] = {"dueAt": t.isoformat(), "day": f"{date.isoformat()} ({DAYS[date.weekday()]})", "queued": queued,
                  "full": queued >= cfg.get("max_queue", 7)}
        break
    else:
        out[n] = {"error": "aucun créneau libre dans les 90 prochains jours"}
lead = cfg.get("max_lead_days")
out["too_far"] = bool(lead) and any("dueAt" in out[n] and datetime.fromisoformat(out[n]["dueAt"]) > now + timedelta(days=lead) for n in NETS)
print(json.dumps(out, ensure_ascii=False, indent=1))

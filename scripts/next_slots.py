#!/usr/bin/env python3
"""Prochains créneaux libres de publication, par réseau, selon editorial/slots.json (heure de Paris).
  python3 scripts/next_slots.py taken.json [--after 2026-12-05T12:00]
taken.json : {"youtube": ["2026-12-04T19:00:00+01:00", …], "tiktok": […], "facebook": […]}
(les dates des publications déjà programmées, relevées dans Buffer avec list_posts).
Sortie JSON : {"youtube": {"dueAt": "...+01:00", "queued": 3}, …} ; "full": true si la file dépasse le plafond."""
import json, os, sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARIS = ZoneInfo("Europe/Paris")
cfg = json.load(open(os.path.join(ROOT, "editorial", "slots.json")))
taken = json.load(open(sys.argv[1])) if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else {}
now = datetime.now(PARIS)
if "--after" in sys.argv:
    now = datetime.fromisoformat(sys.argv[sys.argv.index("--after") + 1]).replace(tzinfo=PARIS)
earliest = now + timedelta(hours=cfg.get("min_lead_hours", 6))
DAYS = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"]
out = {}
for net, slots in cfg["slots"].items():
    busy = {datetime.fromisoformat(t).astimezone(PARIS).replace(second=0, microsecond=0) for t in taken.get(net, [])}
    queued = sum(1 for t in busy if t > now)
    cand = None
    for day in range(0, 60):
        date = (earliest + timedelta(days=day)).date()
        for s in slots:
            if DAYS[date.weekday()] != s["day"]:
                continue
            h, m = map(int, s["time"].split(":"))
            t = datetime(date.year, date.month, date.day, h, m, tzinfo=PARIS)
            if t >= earliest and t not in busy and (cand is None or t < cand):
                cand = t
        if cand:
            break
    out[net] = {"dueAt": cand.isoformat(), "queued": queued, "full": queued >= cfg.get("max_queue", 7)}
print(json.dumps(out, ensure_ascii=False, indent=1))

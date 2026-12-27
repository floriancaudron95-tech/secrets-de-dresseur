#!/usr/bin/env python3
"""Contrôle qualité automatique d'un épisode avant publication. Code de sortie 1 si un critère bloquant échoue.
  python3 scripts/qa.py ep002-pikachu-illustrator     -> out/<slug>/qa.json
Bloquant : format 1080×1920 30 i/s, durée 60–95 s, son −14 LUFS ±1 et crête ≤ −1 dBTP, fichier < 95 Mo,
diction (Scribe) ≥ 0,97, métadonnées de publication complètes (titres, textes, sources)."""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
slug = sys.argv[1]
d = os.path.join(ROOT, "episodes", slug)
mp4 = os.path.join(ROOT, "out", slug, f"{slug}.mp4")
checks = []
def check(name, ok, detail, blocking=True):
    checks.append({"check": name, "ok": bool(ok), "detail": detail, "blocking": blocking})

if not os.path.exists(mp4):
    check("vidéo", False, f"{mp4} absent")
else:
    pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", mp4], capture_output=True, text=True).stdout)
    v = next(s for s in pr["streams"] if s["codec_type"] == "video")
    a = [s for s in pr["streams"] if s["codec_type"] == "audio"]
    dur = float(pr["format"]["duration"]); size = os.path.getsize(mp4) / 1e6
    num, den = map(int, v["r_frame_rate"].split("/"))
    check("format", v["width"] == 1080 and v["height"] == 1920 and abs(num / den - 30) < 0.01 and v["codec_name"] == "h264",
          f'{v["width"]}×{v["height"]} {num / den:.2f} i/s {v["codec_name"]}')
    check("piste audio", len(a) == 1 and a[0]["codec_name"] == "aac", f"{len(a)} piste(s)")
    check("durée", 60 <= dur <= 95, f"{dur:.1f} s (60–95 s)")
    check("taille", size < 95, f"{size:.1f} Mo (< 95 Mo)")
    log = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", mp4, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    summ = log[log.rfind("Summary:"):]
    I = float(re.search(r"I:\s+(-?[\d.]+) LUFS", summ).group(1))
    peak = float(re.search(r"Peak:\s+(-?[\d.]+|-inf) dBFS", summ).group(1))
    check("volume", abs(I + 14) <= 1, f"{I:.1f} LUFS (−14 ±1)")
    check("crête", peak <= -1.0, f"{peak:.1f} dBTP (≤ −1)")

qa = os.path.join(d, "voice_qa.json")
if os.path.exists(qa):
    r = json.load(open(qa))["ratio"]
    check("diction", r >= 0.97, f"Scribe {r:.3f} (≥ 0,97)")
else:
    check("diction", False, "voice_qa.json absent")

pub = os.path.join(d, "publish.json")
if os.path.exists(pub):
    p = json.load(open(pub))
    yt, tt, fb = p.get("youtube", {}), p.get("tiktok", {}), p.get("facebook", {})
    check("titre YouTube", 0 < len(yt.get("title", "")) <= 100, f'{len(yt.get("title", ""))} car. (≤ 100)')
    check("textes", all(len(x.get("text", "")) > 40 for x in (yt, tt, fb)), "texte YouTube, TikTok, Facebook")
    check("sources", len(p.get("sources", [])) >= 2 and all(s.get("url", "").startswith("http") for s in p["sources"]), f'{len(p.get("sources", []))} source(s) (≥ 2)')
    check("faits vérifiés", len(p.get("facts", [])) >= 3 and all(f.get("sources") for f in p["facts"]), f'{len(p.get("facts", []))} affirmation(s) sourcée(s)')
    check("mention Pokémon", "Nintendo" in fb.get("text", "") and "Nintendo" in yt.get("text", ""), "« Pokémon © Nintendo / Creatures / GAME FREAK »")
    check("YouTube #shorts", "#shorts" in yt.get("title", "").lower() + yt.get("text", "").lower(), "#shorts")
else:
    check("publication", False, "publish.json absent")

# Recherche vérifiable (v2) : chaque fait prouvé par une citation retrouvée dans la page (scripts/research.py)
if json.load(open(os.path.join(d, "episode.json"))).get("v", 1) >= 2:
    r = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "research.py"), "verify", slug], capture_output=True, text=True)
    check("preuves", r.returncode == 0, (r.stdout.strip().splitlines() or [r.stderr[-200:]])[-1])

ok = all(c["ok"] for c in checks if c["blocking"])
json.dump({"slug": slug, "ok": ok, "checks": checks}, open(os.path.join(ROOT, "out", slug, "qa.json"), "w"), ensure_ascii=False, indent=1)
for c in checks:
    print(("✔" if c["ok"] else "✘") + f' {c["check"]:<16} {c["detail"]}')
print("QA :", "OK" if ok else "ÉCHEC")
sys.exit(0 if ok else 1)

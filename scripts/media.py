#!/usr/bin/env python3
"""Héberge la vidéo finale sur la branche « media » du dépôt public (URL brute lue par Buffer)
et purge les vidéos qui ne sont plus programmées : la branche est recréée à chaque fois (un seul commit).
  python3 scripts/media.py push ep003-x --keep ep002-y.mp4 ep001-mew.mp4
--keep : fichiers déjà sur la branche encore nécessaires (publications pas encore parties). Affiche l'URL brute."""
import os, shutil, subprocess, sys, tempfile, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = "https://raw.githubusercontent.com/floriancaudron95-tech/secrets-de-dresseur/media/"
def git(*a, cwd=ROOT, check=True):
    return subprocess.run(["git", *a], cwd=cwd, check=check, capture_output=True, text=True).stdout.strip()

slug = sys.argv[2]
keep = sys.argv[sys.argv.index("--keep") + 1:] if "--keep" in sys.argv else []
src = os.path.join(ROOT, "out", slug, f"{slug}.mp4")
if not os.path.exists(src):
    sys.exit(f"{src} absent : lancez scripts/build.sh {slug}")
for attempt in range(4):
    try:
        git("fetch", "origin", "media"); break
    except subprocess.CalledProcessError:
        time.sleep(2 ** (attempt + 1))
tmp = tempfile.mkdtemp(prefix="media-")
try:
    present = set(git("ls-tree", "--name-only", "origin/media").split())
    for f in keep:
        if f not in present:
            print(f"attention : {f} absent de la branche media (ignoré)")
            continue
        data = subprocess.run(["git", "show", f"origin/media:{f}"], cwd=ROOT, check=True, capture_output=True).stdout
        open(os.path.join(tmp, f), "wb").write(data)
    shutil.copy(src, os.path.join(tmp, f"{slug}.mp4"))
    open(os.path.join(tmp, "README.md"), "w").write("Vidéos en attente de publication (Secrets de Dresseur). Branche recréée à chaque épisode.\n")
    git("init", "-q", "-b", "media", cwd=tmp)
    git("add", "-A", cwd=tmp)
    names = sorted(f for f in os.listdir(tmp) if f.endswith(".mp4"))
    subprocess.run(["git", "-c", "user.name=Secrets de Dresseur", "-c", "user.email=noreply@users.noreply.github.com", "commit", "-q", "-m",
                    "Vidéos programmées : " + ", ".join(names)], cwd=tmp, check=True)
    url = git("remote", "get-url", "origin")
    for attempt in range(4):
        r = subprocess.run(["git", "push", "-q", "--force", url, "media:media"], cwd=tmp, capture_output=True, text=True)
        if r.returncode == 0:
            break
        print("push refusé, nouvel essai :", r.stderr.strip()[-200:]); time.sleep(2 ** (attempt + 1))
    else:
        sys.exit("échec du push de la branche media")
finally:
    shutil.rmtree(tmp, ignore_errors=True)
# l'URL brute doit servir la vidéo complète avant de la donner à Buffer
target = RAW + f"{slug}.mp4"
size = os.path.getsize(src)
for attempt in range(10):
    try:
        req = urllib.request.Request(target, method="HEAD")
        n = int(urllib.request.urlopen(req, timeout=30).headers.get("Content-Length", 0))
        if n == size:
            break
    except Exception as e:
        n = str(e)
    time.sleep(6)
else:
    sys.exit(f"URL brute pas encore servie correctement ({n} / {size}) : {target}")
print(f"branche media : {', '.join(names)}")
print(target)

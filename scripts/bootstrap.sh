#!/usr/bin/env bash
# Prépare un conteneur neuf (le cloud peut en recréer un entre deux productions) :
# dépendances Node et Python, bibliothèque de bruitages originaux. Sans effet si tout est déjà là.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d node_modules/remotion ] || npm ci --no-audit --no-fund --loglevel=error
python3 -c "import numpy, scipy, PIL" 2>/dev/null || pip install -q numpy scipy pillow
command -v ffmpeg >/dev/null || { apt-get update -qq && apt-get install -y -qq ffmpeg; }
[ -f public/sfx/jingle_end.wav ] || python3 scripts/audio.py sfx
git config user.name >/dev/null || git config user.name "Secrets de Dresseur"
echo "bootstrap : OK"

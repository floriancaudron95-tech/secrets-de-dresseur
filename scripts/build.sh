#!/usr/bin/env bash
# Production complète d'un épisode du moteur générique, de la voix déjà générée à la vidéo finale contrôlée.
#   scripts/build.sh ep002-pikachu-illustrator
# Prérequis : episodes/<slug>/{script.txt, episode.json, publish.json} et la voix (scripts/voice.py <slug>).
# Sorties : out/<slug>/<slug>.mp4 (vidéo finale), miniature.png, review/sheet.png, qa.json
set -euo pipefail
cd "$(dirname "$0")/.."
SLUG="$1"; EP="${SLUG%%-*}"; DIR="episodes/$SLUG"; OUT="out/$SLUG"
mkdir -p "$OUT"
for f in episode.json words.json publish.json; do [ -f "$DIR/$f" ] || { echo "manque $DIR/$f"; exit 1; }; done
[ -f "public/$EP/voice.wav" ] || python3 scripts/voice.py "$SLUG" --reuse   # voix reconstruite depuis voice_raw.mp3
echo "── 1/6 sprites et cartes"; python3 scripts/sprites.py --episode "$SLUG"; python3 scripts/fetch_cards.py "$SLUG"
echo "── 2/6 storyboard + bruitages"; npx tsx scripts/cues.ts "$SLUG"
echo "── 3/6 musique"; python3 scripts/audio.py music "$SLUG"
echo "── 4/6 mixage des bruitages"; python3 scripts/audio.py sfxmix "$SLUG"
echo "── 5/6 rendu vidéo"
node -e "const fs=require('fs');const d='$DIR';fs.writeFileSync('$OUT/props.json',JSON.stringify({spec:JSON.parse(fs.readFileSync(d+'/episode.json')),words:JSON.parse(fs.readFileSync(d+'/words.json')),withAudio:true,showSafe:false}))"
npx remotion render Episode "$OUT/raw.mp4" --props="$OUT/props.json" --crf=20 --x264-preset=slow --log=error
bash scripts/master.sh "$OUT/raw.mp4" "$OUT/$SLUG.mp4"
rm -f "$OUT/raw.mp4"
echo "── 6/6 contrôle"
node scripts/review.mjs "$SLUG" 2>&1 | grep -v -i -E "memory|docker|cgroup|lower amount" || true
python3 scripts/qa.py "$SLUG"

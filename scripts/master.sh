#!/usr/bin/env bash
# Mastering final : normalisation du son pour les réseaux sociaux (-14 LUFS intégrés, crête vraie -1,5 dBTP),
# vidéo copiée telle quelle (aucune recompression de l'image). Usage : scripts/master.sh out/ep001-mew-raw.mp4 out/ep001-mew.mp4
set -euo pipefail
IN="$1"; OUT="$2"
# 1re passe : mesure
STATS=$(ffmpeg -hide_banner -nostats -i "$IN" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$STATS" | python3 -c "import json,sys; print(json.load(sys.stdin)['$1'])"; }
# 2e passe : correction linéaire calée sur la mesure
ffmpeg -hide_banner -loglevel error -y -i "$IN" -c:v copy \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true,aresample=48000" \
  -c:a aac -b:a 256k -ar 48000 -movflags +faststart "$OUT"
echo "Master : $OUT"
ffmpeg -hide_banner -nostats -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | grep -A12 Summary | grep -E "I:|Peak:" || true

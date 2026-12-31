#!/usr/bin/env bash
# Contrôle rapide avant rendu complet (environ 1 min) : images fixes choisies, en parallèle.
#   bash scripts/check_frames.sh <slug> 0 60 130 …   -> out/<slug>/frames/planche.png
cd "$(dirname "$0")/.."; E=$1; shift; O=out/$E; S=out/$E/frames; mkdir -p $S
python3 scripts/sprites.py --episode $E >/dev/null && python3 scripts/fetch_cards.py $E >/dev/null || exit 1
node -e "const fs=require('fs'),d='episodes/$E';fs.writeFileSync('$O/props.json',JSON.stringify({spec:JSON.parse(fs.readFileSync(d+'/episode.json')),words:JSON.parse(fs.readFileSync(d+'/words.json')),withAudio:false,showSafe:false}))"
rm -rf $S/bundle $S/st*.png; npx remotion bundle --out-dir="$PWD/$S/bundle" --log=error >/dev/null 2>&1
printf '%s\n' "$@" | xargs -P 4 -I{} sh -c "npx remotion still $S/bundle Episode $S/st{}.png --props=$O/props.json --frame={} --scale=0.3 --log=error 2>&1 | grep -i 'error' | head -2"
python3 -c "
from PIL import Image
import glob,re
F=sorted(glob.glob('$S/st*.png'),key=lambda p:(re.findall(r'st(\d+)',p) or ['0'])[0].zfill(6)); F=[f for f in F if re.search(r'st\d+\.png',f)]
im=[Image.open(f).convert('RGB') for f in F]; w,h=im[0].size; n=7
M=Image.new('RGB',(w*n,h*((len(im)+n-1)//n)))
for i,x in enumerate(im): M.paste(x,(i%n*w,i//n*h))
M.save('$S/planche.png'); print(len(im),'images')"

# Secrets de Dresseur — projet source (Remotion)

Série d'anecdotes Pokémon en vidéo verticale 1080×1920, 30 i/s, en pixel art GBC/GBA. Épisode 001 : **Mew**.
Voir `CHARTE.md` (identité de série) et `episodes/ep001-mew/LIVRABLES.md` (titre, description, sources, droits).

## Installation

```bash
npm install
```

- Python 3 avec `numpy`, `scipy` et `pillow` pour l'audio et les sprites.
- `ffmpeg` pour le mastering.

```bash
pip install numpy scipy pillow
```

## Chaîne de fabrication d'un épisode

| Étape | Commande | Produit |
|---|---|---|
| 1. Script | éditer `episodes/ep001-mew/script.txt` | texte, pauses `<0.3>`, balises d'émotion `[excited]`, prononciations `{Mew\|Miou}` |
| 2. Voix | `npm run voice:ep001` (ou sans `--reuse` pour régénérer) | `public/ep001/voice.wav` et `src/episodes/ep001/words.json` (mots horodatés) |
| 3. Sprites | `npm run sprites` | `public/pokemon/…` (archive PokéAPI/sprites) |
| 4. Bruitages | `npm run audio:sfx` | `public/sfx/*.wav`, bibliothèque originale |
| 5. Musique et calage des bruitages | `npm run audio:ep001` | `public/ep001/music.wav` et `sfx.wav` |
| 6. Aperçu | `npm run studio` | composition `Ep001Preview`, avec zones de sécurité affichées |
| 7. Rendu et master | `npm run render:ep001` | `out/ep001-mew.mp4` (−14 LUFS) |
| 8. Miniature | `npm run still:ep001` | `out/ep001-miniature.png` |

**Voix** :
- ElevenLabs, voix « Florian », modèle `eleven_v4` (stabilité 0,3, similarité 1,0).
- Options `--model`, `--stability` et `--similarity` disponibles.
- La clé API n'est jamais écrite dans le projet. Le script envoie l'en-tête `xi-api-key`, que le proxy de l'environnement renseigne. Hors de cet environnement, définissez la variable `ELEVENLABS_API_KEY` dans votre shell.

**Synchronisation** : le texte n'est calé qu'une fois. `storyboard.json` ancre chaque scène sur **un numéro de mot** de la voix. Si la voix est régénérée, les scènes, les sous-titres, la musique et les bruitages se recalent automatiquement.

## Arborescence

```
src/
  brand/theme.ts          palette, typos, grille 180×320 ×6, zones de sécurité
  engine/                 moteur pixel : PixelStage (caméra), primitives, sprites, préchargement
  engine/art.ts           bibliothèque de pixel art original (décors, objets, personnages, police 3×5)
  ui/kit.tsx              composants d'interface réutilisables + transition signature PixelWipe
  ui/Subtitles.tsx        sous-titres dynamiques mot à mot
  episodes/ep001/         storyboard, timing, scènes A/B, mots-clés, bruitages, miniature
scripts/
  voice.py                voix ElevenLabs + alignement forcé + contrôle qualité Scribe
  fetch_sprites.py        téléchargement des sprites officiels (PokéAPI/sprites)
  audio.py                synthèse des bruitages, de la musique et du pré-mix (100 % original)
  export_cues.ts          export du calage des bruitages
  master.sh               normalisation −14 LUFS / −1,5 dBTP
  stills.mjs, sheet.py    planches de contrôle visuel
```

## Nouvel épisode

1. Copier `src/episodes/ep001` vers `ep002`, et `episodes/ep001-mew` vers `ep002-xxx`.
2. Écrire le script, puis générer la voix.
3. Ancrer les scènes dans `storyboard.json`, avec pour chacune un mot et un style musical : `hook`, `context`, `secret`, `build`, `playful`, `slow`, `glitch`, `hype`, `triumph`, `dream` ou `outro`.
4. Composer les scènes à partir de `engine/art.ts` et `ui/kit.tsx`, puis caler les bruitages dans `sfx.ts`.
5. Enregistrer les compositions dans `src/Root.tsx`.

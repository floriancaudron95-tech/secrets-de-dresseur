# Secrets de Dresseur

Série vidéo verticale d'anecdotes Pokémon (Remotion, pixel art GBC/GBA, voix ElevenLabs « Florian »).

- **Production d'un épisode :** suivre `AUTOMATION.md` étape par étape.
- **Charte graphique et sonore :** `CHARTE.md`.
- **Moteur :** `src/series/`.
  - Un épisode est entièrement décrit par `episodes/<slug>/episode.json` et `words.json`, sans code à écrire.
- **Épisode #001 :** codé à la main, dans `src/episodes/ep001`.

Règles :
- ne jamais inventer un fait ;
- aucune musique officielle ; visuels officiels limités aux sprites de Pokémon et aux images réelles des cartes dont parle l'épisode ;
- ne jamais toucher `.claude/settings.json` ;
- ne jamais écrire de clé d'API.

# SECRETS DE DRESSEUR — Charte de série

> Anecdotes Pokémon vérifiées, en vidéo verticale, dans un pixel art coloré façon GBC/GBA.
> Ton : un dresseur qui te confie un secret (curieux, complice, jamais putaclic).

## 1. Identité

| Élément | Règle |
|---|---|
| Nom | **SECRETS DE DRESSEUR** (logo sur deux lignes : « SECRETS DE » en or, « DRESSEUR » en craie) |
| Numérotation | Aucune, ni à l'écran ni dans les textes publiés : chaque épisode est indépendant et republiable à tout moment. Après l'accroche, étiquette compacte en haut (v2 : logo + titre, l'image reste visible ; l'ancien tampon plein écran « DOSSIER SECRET » ne sert plus qu'aux épisodes v1). (Les numéros `epXXX` ne servent qu'en interne, pour les dossiers et l'historique.) |
| Titre d'épisode | 2 à 4 mots en capitales, dans le tampon (ex. « LE POKÉMON CACHÉ ») |
| Accent d'épisode | 1 couleur dominante par épisode (ex. rose pour Mew) |
| Fin d'épisode | Carte de fin : logo, question, « Dis-le en commentaire ! », « Abonne-toi pour d'autres secrets » (jamais d'annonce d'un épisode précis) |

## 2. Palette « Dresseur »

Inspirée des tons GBC/GBA : **jamais limitée au vert Game Boy**, qui est réservé aux écrans de console.

| Nom | Hex | Usage |
|---|---|---|
| nuit | `#12122a` | fond, contours, ombres portées |
| encre | `#25264a` | panneaux sombres, boîtes de dialogue |
| craie | `#f6f2e4` | texte clair, panneaux clairs |
| or | `#ffd23f` | logo, titres, **noms propres** |
| lagon | `#3fc1e0` | **chiffres et dates** |
| rose | `#ff8fc8` | **Mew** / accent de l'épisode 001 |
| braise | `#ff8a3d` | **alertes** (bug, rumeur, interdit) |
| rouge | `#e83f3f` | tampons, bandeaux d'action |
| herbe / forêt | `#5cc94e` / `#2e8a4f` | décors extérieurs |
| océan / violet | `#2e64cc` / `#7a4bd0` | ciels, ambiances mystère |
| GB 0→3 | `#0f380f` `#306230` `#8bac0f` `#9bbc0f` | écrans Game Boy uniquement |

Code de couleur des sous-titres : noms → or · chiffres et dates → lagon · Pokémon vedette → rose · alertes → braise.

## 3. Typographies (toutes sous licence SIL OFL, usage commercial autorisé)

| Rôle | Police | Corps de référence |
|---|---|---|
| Logo, titres, compteurs | **Press Start 2P** | 28 à 104 px |
| Textes « dans le jeu » (UI, bulles, plaques) | **Pixelify Sans** 500/700 | 40 à 66 px |
| Sous-titres | **Rubik** 800 | 72 px, contour pixel de 6 px |
| Texte dessiné dans le décor | police pixel 3×5 maison | ×1 à ×4 |

## 4. Grille et rendu pixel

- Scène virtuelle de **180 × 320** pixels, agrandie **×6** au plus proche voisin, sans aucun flou → 1080 × 1920.
- Caméra (cadrage, zoom, tremblement) gérée par le moteur. Elle ne sort jamais du décor : zoom minimal et bords prolongés.
- Léger voile LCD (6 %) sur toute la vidéo.
- Sprites des Pokémon : sprites officiels. Cartes citées : image réelle de la carte (pokemontcg.io, TCGdex, Poképédia). Décors, personnages, interfaces et objets : pixel art original.

## 5. Zones de sécurité (TikTok, Reels, Shorts, Facebook)

- Haut : 220 px réservés (aucun texte important).
- Bas : 440 px réservés (légende, boutons).
- Droite : 150 px réservés entre y = 880 et y = 1480 (boutons J'aime / commentaires).
- Sous-titres centrés sur **y ≈ 1300**, avec 60 px de marge à gauche et 150 px à droite.
- Miniature : l'essentiel tient dans la bande **y = 240 → 1680** (recadrage 3:4 des grilles de profil).

## 6. Bibliothèque de composants (`src/ui/kit.tsx`, `src/engine/art.ts`)

**Interface** :
- Panel (double bordure GBA)
- Banner (lieu et date)
- DialogBox (texte tapé)
- Stamp (tampon)
- NamePlate (nom et fonction)
- SourceTag (source citée à l'écran)
- BigText (chiffre ou mot géant)
- EpisodeStamp
- SeriesLogo
- Flash
- Glitch
- LcdOverlay
- Sous-titres dynamiques (`src/ui/Subtitles.tsx`)

**Décors et objets** :
- console portable générique (sans logo)
- cartouche
- bureau, ville, route, port, navire, camion
- boîte aux lettres, enveloppe, carte postale, magazine
- graphique, grille mémoire, ciel étoilé
- rayons, flammes, nuages, arbres, maisons

**Personnages** : dresseur en vue de dessus (4 directions, marche), émotes `!` `?` `♪` `…`.

## 7. Transitions signature

- **Volet de pixels en diagonale** (« PixelWipe ») : blocs de 60 px, éclats de la couleur d'accent, ±6 images autour de la coupe.
- Coupes internes : flash, glitch, zoom ou dézoom caméra.
- Gros plans continus sur la vraie carte (v2, gabarit `macro`) : cadre de visée or, reste de la carte assombri.
- Un changement visuel toutes les **2 à 4 s** : aucun plan fixe long, aucun mur de texte.

## 8. Signature sonore

- **Jingle de série** : motif chiptune original A-D-E-F… A-G-D (ré mineur).
  - version courte sous le tampon « DOSSIER SECRET » ;
  - version longue sur la carte de fin.
  - la musique s'efface sous chacun des deux jingles.
- Musique : chiptune original, en sections qui suivent la narration (mystère, enquête, révélation, euphorie, rêve). Elle est atténuée automatiquement sous la voix : −14 dB, et la zone 0,9–3,5 kHz est creusée.
- Bruitages 8 bits originaux, au nombre de 31 :
  - interface : blip, select, type, tick
  - transitions : wipe, whoosh
  - temps forts : reveal, appear, sparkle
  - incidents : glitch, error, alarm
  - impacts : stamp, lock
  - combat : battle, fanfare
  - etc.
- Chaque bruitage passe au moins 16 dB sous la voix quand elle parle.
- La voix reste toujours au premier plan : marge médiane d'environ 20 dB avec le fond.
- Master : −14 LUFS intégrés, crête vraie −1,5 dBTP.

## 9. Structure narrative (v2 : 60 à 72 s ; le détail est dans `AUTOMATION.md`, le tableau ci-dessous décrit la v1)

| Temps | Partie | Rôle |
|---|---|---|
| 0–4 s | Accroche | une phrase-choc et une image intrigante, puis le tampon « DOSSIER SECRET » |
| 4–20 s | Contexte | lieu et date (bandeau), objet du mystère |
| 20–50 s | Développement | l'enquête, preuves à l'écran |
| 50–75 s | Révélation | le chiffre ou le fait clé, avec la source affichée si possible |
| 75–90 s | Conclusion | rumeur ou ouverture, puis question au spectateur, puis carte de fin |

## 10. Ligne éditoriale (épisodes suivants)

| Thème | Part |
|---|---|
| Cartes | 50 % |
| Jeux vidéo | 25 % |
| Origines et création | 10 % |
| Anime | 10 % |
| Pop culture | 5 % |

Sujets « cartes » : quand l'épisode parle d'une carte précise, on montre la vraie carte (image officielle en haute définition), posée dans un décor pixel art. La carte redessinée en pixel art ne sert plus que pour une carte générique ou introuvable.

Règles éditoriales :
- Chaque fait est sourcé avant l'écriture.
- Les rumeurs sont présentées comme des rumeurs.
- Aucun chiffre n'est inventé.

# Cartes en Mains — habillage du distributeur

Habillage pixel art (rétro 8/16 bits, bleu et or, paysage continu) d'un distributeur
de cartes à collectionner : façade 650 × 1850 mm et deux côtés 490 × 1850 mm,
livrés en SVG et PDF vectoriels à l'échelle 1:1.

Projet indépendant de la série vidéo du dépôt : il n'utilise ni Remotion ni les
scripts de `scripts/`.

**Livrables et notice pour le fabricant : [`output/README.md`](output/README.md).**
C'est un habillage nominal, pas un bon à tirer.

## Construire

Depuis ce dossier :

```bash
python3 src/build.py
```

Cette commande refait tout `output/` en quelques secondes :

- les trois panneaux en SVG et PDF ;
- le gabarit de réserves non imprimable ;
- les aperçus PNG ;
- `RAPPORT_VERIFICATIONS.md`, par appel de `src/verify.py` ;
- `README.md` ;
- l'archive `Cartes_en_Mains_habillage_fournisseur.zip`.

Options :

- `--fast` : SVG et PDF seulement ;
- `--fond-perdu 10` : en plus, des variantes avec 10 mm de fond perdu dans `output/variantes_fond_perdu/`.

Pour relancer seulement les contrôles :

```bash
python3 src/verify.py
```

Dépendances :

- Python 3 avec numpy, CairoSVG, Pillow et pypdf ;
- poppler-utils (`pdftoppm`, `pdfimages`, `pdffonts`).

## Organisation

| Chemin | Rôle |
|---|---|
| `src/config.py` | Toutes les valeurs à modifier : dimensions, grilles, réserves, mise en page, textes |
| `src/palette.py` | Palette sRVB nommée et couleurs du logo |
| `src/raster.py` | Calques de pixels (grilles d'entiers) et primitives de dessin |
| `src/scene.py` | Paysage continu sur 1630 mm : ciel, montagnes, falaise, eau, forêt, décor |
| `src/sprites.py` | Petits motifs originaux : arbres, nuages, cristaux, cartes, château, coffre… |
| `src/pixelfont.py` | Police pixel avec accents et cédille |
| `src/ui.py` | Fenêtres de menu, macarons de prix, textes stylés |
| `src/logo.py` | Logo redessiné en vectoriel (approximation, faute de fichier maître) |
| `src/svgout.py` | Grilles de pixels vers tracés SVG (fusion en rectangles, un tracé par couleur) |
| `src/build.py` | Construction complète, exports PDF et PNG, option de fond perdu |
| `src/previews.py` | Planche, raccords, superposition des réserves, simulation 3D, gabarit |
| `src/verify.py` | Contrôles automatiques et rapport |
| `src/package.py` | README fournisseur et archive ZIP |
| `references/` | Pièces du client, conservées telles quelles (ne pas écraser) |
| `output/` | Fichiers générés |

## Références

`references/` contient :

- `maquette_pixel_art.png` : proposition 05, la référence pixel art ;
- `apercu_vectoriel_precedent.png` : proposition 06 ;
- `LISEZ-MOI_archive_client.txt` : le texte fourni avec l'archive du client.

Les propositions 01 à 04 contiennent des références reconnaissables à une licence existante. Elles n'ont servi qu'à lire les proportions et ne sont pas copiées ici.

Fichiers attendus mais absents de l'archive :

- `machine_fournisseur.png` ;
- `logo_original.png` ;
- les SVG de `version_precedente/`.

Les réserves de la façade (écran, terminal, trappe) ont été estimées à partir d'une photo d'un distributeur du même type, envoyée en cours de projet. Cette photo n'est pas dans le dépôt. Pour la conserver, l'ajouter sous `references/machine_fournisseur.png`.

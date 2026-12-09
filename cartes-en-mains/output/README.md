# Cartes en Mains — habillage du distributeur de cartes

> **Habillage nominal à l'échelle 1:1, à caler sur le gabarit du fabricant. Ce n'est pas un bon à tirer.** Avant impression, il manque le gabarit de découpe, le fond perdu et le profil couleur du fabricant, puis une épreuve validée (voir § 9 et § 10).

## 1. Fichiers

| Fichier | Contenu |
|---|---|
| `01_facade_650x1850mm.svg` et `.pdf` | Façade, 650 × 1850 mm — **fichier d'impression** |
| `02_cote_gauche_490x1850mm.svg` et `.pdf` | Côté gauche, 490 × 1850 mm — **fichier d'impression** |
| `03_cote_droit_490x1850mm.svg` et `.pdf` | Côté droit, 490 × 1850 mm — **fichier d'impression** |
| `04_gabarit_reserves_indicatif_NON_IMPRIMABLE.svg` et `.pdf` | Gabarit de contrôle des trois panneaux : réserves estimées (magenta), angles et zones de sécurité (cyan). **À ne pas imprimer sur l'habillage.** |
| `RAPPORT_VERIFICATIONS.md` | Résultat des contrôles automatiques |
| `apercus/*.png` | Aperçus de contrôle (planche, raccords, réserves superposées, simulation 3D) : **pas des fichiers d'impression** |
| `Cartes_en_Mains_habillage_fournisseur.zip` | Archive de tout ce qui précède, à transmettre au fabricant |

« Côté gauche » et « côté droit » s'entendent **face à la machine** : de gauche à droite, côté gauche | façade | côté droit. Le décor est continu sur cette bande de 1630 mm et se prolonge d'un panneau à l'autre aux deux angles (`apercus/bande_continue_raccords.png`). Si le fabricant nomme les côtés autrement, il faut changer l'ordre dans `src/config.py` et régénérer, pas seulement renommer les fichiers.

## 2. Formats

| Panneau | Format nominal | SVG | PDF (MediaBox) |
|---|---|---|---|
| Façade | 650 × 1850 mm | `width="650mm" height="1850mm" viewBox="0 0 650 1850"` | 1842,52 × 5244,09 pt |
| Côté gauche | 490 × 1850 mm | `width="490mm" height="1850mm" viewBox="0 0 490 1850"` | 1388,98 × 5244,09 pt |
| Côté droit | 490 × 1850 mm | `width="490mm" height="1850mm" viewBox="0 0 490 1850"` | 1388,98 × 5244,09 pt |

- 1 unité SVG = 1 mm. Le PDF est exporté depuis le SVG à l'échelle 1:1, sans redimensionnement : imprimer à 100 %.
- Le format du fichier est le format fini nominal : pas de fond perdu, pas de traits de coupe, pas de TrimBox ni de BleedBox (voir § 9).
- Une page par PDF, un panneau par fichier.

## 3. Composition

Pixel art 8/16 bits d'inspiration jeu vidéo rétro : ciel bleu nuit étoilé, montagnes, forêt, rivière, cristaux ; interface façon menu de jeu de rôle (fenêtres bleu marine à biseau or, curseur) ; macarons de prix dorés.

- **Façade** : en haut, la zone de l'écran ne contient que du décor de fond (ciel étoilé, nuages, sommets). Plus bas : éventail de cartes à gauche du terminal, macaron « DÈS 2 € » à droite, logo sur cartouche crème à droite de la trappe, fenêtre « DISTRIBUTEUR DE / CARTES À / COLLECTIONNER », prairie et cristaux en pied.
- **Côté gauche** : logo en haut, menu « COLLECTIONNE / DÉCOUVRE / ÉCHANGE » avec curseur, macaron de prix, château sur une falaise, cascade et rivière.
- **Côté droit** : logo en haut, « CARTES À COLLECTIONNER », macaron de prix, montagnes, forêt, ruisseau, pont, chemin, grotte aux cristaux, lac, coffre et panneau.

Hauteur des capitales (lisibilité à distance) : prix « 2 € » 80 mm sur les côtés et 60 mm en façade ; « DÈS », « CARTES À », « COLLECTIONNER » et les trois verbes 40 mm ; « DISTRIBUTEUR DE » 20 mm. Le logo mesure environ 364 mm de large en haut de chaque côté et 329 mm en façade.

Aucune référence à une licence : pas de personnage, d'objet, de logo ni de nom issus d'une franchise existante. Les cartes dessinées ont un dos original (cadre or, fond bleu, gemme). Les éléments de décor (château, cristaux, coffre, panneau) sont des dessins génériques créés pour ce projet.

## 4. Méthode

- Tout est produit par un générateur Python (`src/`, graine aléatoire fixe 2026) : relancer la construction redonne le même dessin.
- Grille : l'illustration est dessinée à 5 mm par pixel sur une bande continue de 326 × 370 pixels, l'interface et les textes à 2,5 mm par pixel. Tous les pixels sont alignés sur ces grilles, sans pixel intermédiaire ni anticrénelage.
- Chaque pixel devient un rectangle vectoriel ; les pixels voisins de même couleur sont fusionnés en rectangles, avec un tracé par couleur et par calque. Aucun bitmap.
- Chaque aplat déborde de 0,12 mm à droite et en bas sur son voisin pour éviter les filets clairs entre pixels dans les visionneuses ; ce débord reste dans le format.
- Textes : police pixel dessinée pour le projet (`src/pixelfont.py`, accents et cédille compris), écrite directement en tracés. Aucune police dans les fichiers.
- Logo : tracés vectoriels lisses (non pixelisé), posé sur un cartouche crème pour garder le contraste sur le décor bleu.
- Export PDF : CairoSVG 2.9.1 (cairo 1.18.0), depuis le SVG, sans redimensionnement. Les aperçus PNG sont rendus depuis les PDF (poppler 24.02.0, `pdftoppm`) : ils montrent le contenu réel des PDF.

## 5. Calques des SVG

| Calque | Contenu |
|---|---|
| 1 Ciel | dégradé tramé, étoiles, nuages |
| 2 Paysage | montagnes, collines, falaise, eau, forêt, sol |
| 3 Décor | arbres, rochers, fleurs, cristaux, château, pont, coffre, cartes… |
| 4 Cadres et macarons | fenêtres, cartouches, macarons de prix |
| 5 Textes (vectorisés) | tous les textes, en tracés |
| 6 Logo | logo vectoriel (isolé pour être remplacé par le fichier maître) |

Les calques sont des groupes `<g>` au format Inkscape (`inkscape:groupmode="layer"`) ; les autres logiciels les ouvrent comme des groupes nommés (`calque-1-ciel` … `calque-6-logo`).

## 6. Couleurs

- Espace de travail **RVB (sRVB)**, valeurs hexadécimales ci-dessous. Aucun profil ICC incorporé, aucun « output intent ». Dans les PDF, toutes les couleurs sont en DeviceRGB (contrôlé).
- cairo déclare un groupe de transparence de page (`/Group /S /Transparency /CS /DeviceRGB`) et un état graphique d'opacité 1 : il n'y a aucune transparence effective (contrôlé).
- La conversion vers l'espace du traceur (CMJN ou autre) est à faire par le fabricant avec son profil. **Une épreuve couleur est recommandée** : les bleus électriques du ciel et de l'eau, les cyans et magentas des cristaux et les jaunes de l'or sont des couleurs RVB très saturées, souvent hors du gamut d'une impression CMJN ; elles peuvent sortir plus ternes.
- Palette limitée : 84 couleurs pour le pixel art et l'interface (liste complète en annexe), 5 pour le logo.

| Couleur | sRVB | Usage |
|---|---|---|
| `sky0` | `#0b1a5e` | ciel, haut (bleu nuit) |
| `sky4` | `#1f54d6` | ciel, bleu électrique |
| `sky7` | `#5c9ff2` | ciel, horizon |
| `navy1` | `#10216a` | fond des fenêtres de texte |
| `ink` | `#050a24` | contours des textes et cadres |
| `gold1` | `#ffe066` | textes or (clair) |
| `gold2` | `#fcc62a` | textes or, macarons, cadres |
| `gold3` | `#e09a12` | or ombré |
| `cream` | `#fff7e2` | cartouches du logo |
| `g3` | `#22863e` | végétation |
| `w2` | `#2f86ea` | eau |
| `cy1` | `#7ff4ff` | cristaux cyan |
| `mg1` | `#ff8fe0` | cristaux magenta |
| — | `#0d0f14` | logo : noir (cartes, main, « CARTES ») |
| — | `#d4a02a` | logo : or (« EN MAINS », filets, dos des cartes) |
| — | `#e8b840` | logo : or clair (reflets) |
| — | `#ffffff` | logo : blanc |
| — | `#fff7e2` | logo : fond crème du cartouche |

## 7. Contrôles

`src/verify.py` vérifie chaque fichier et écrit `RAPPORT_VERIFICATIONS.md` :

- SVG : unités en mm, dimensions nominales, viewBox, aucune balise image, texte, police, script ou filtre, aucune ressource externe, tracés dans les limites, couleurs de la palette ;
- PDF : une page, MediaBox au format nominal (± 0,5 pt), aucune image (y compris en ligne), aucune police, aucune transparence effective, couleurs en DeviceRGB ; confirmation par `pdfimages -list` et `pdffonts` ;
- composition : textes, cadres et logo hors des réserves provisoires ; textes dans les marges de sécurité (40 mm sur les côtés, 30 mm en haut, 40 mm en bas) ; prix « DÈS 2 € » ; aucun nom de licence dans les textes.

**Bilan de cette construction : tous les contrôles automatiques sont passés.** Le rapport liste aussi ce que ces contrôles ne couvrent pas.

## 8. Réserves provisoires (façade)

Les fichiers d'impression ne contiennent **ni faux écran, ni faux terminal, ni fausse trappe**. Les zones ci-dessous ne portent que du décor de fond (ciel, montagnes, prairie), sans texte, cadre ni logo : elles peuvent être découpées ou recouvertes sans perte. Elles sont tracées uniquement dans `04_gabarit_reserves_indicatif_NON_IMPRIMABLE` et dans les aperçus.

| Réserve | x | y | largeur | hauteur |
|---|---|---|---|---|
| Écran tactile (zone estimée) | 68 | 22 | 512 | 852 |
| Terminal de paiement (estimé) | 178 | 882 | 214 | 218 |
| Trappe de retrait (estimée) | 42 | 1196 | 180 | 256 |

En mm, origine en haut à gauche de la façade. **Ce sont des estimations, pas un tracé de découpe** : elles ont été relevées à l'œil sur une photo en perspective d'un distributeur du même type, transmise par le client en cours de projet ; l'erreur peut atteindre plusieurs centimètres. Les côtés n'ont pas de réserve. Le gabarit montre aussi des bandes d'angle de 25 mm le long des arêtes verticales et de 25 mm en haut (arrondis supposés du caisson).

## 9. Limites connues

- **Fichiers attendus absents de l'archive reçue** : `machine_fournisseur.png`, `logo_original.png` et les SVG de `version_precedente/`.
- **Logo** : faute de fichier maître, il a été redessiné en vectoriel d'après les maquettes (propositions 05 et 06). C'est une approximation : il faut le remplacer par le fichier vectoriel du client avant impression (calque « 6 Logo » ; emplacements dans `src/config.py`, `LAYOUT`).
- **Réserves** : estimées (§ 8), à remplacer par les cotes du fabricant ; la composition de la façade devra peut-être être recalée.
- **Fond perdu** : aucun, faute de consigne. Le générateur sait prolonger le décor : `python3 src/build.py --fond-perdu 10` écrit des variantes avec 10 mm de fond perdu sur chaque bord dans `output/variantes_fond_perdu/` (multiple de 5 mm ; aux angles, le décor du panneau voisin ; ailleurs, le décor reflété ; textes et logo inchangés). Ces variantes ne sont pas contrôlées par `verify.py`.
- **Angles et plis** : arrondis supposés (25 mm) ; les textes restent à 40 mm au moins des arêtes, mais les cadres des fenêtres des côtés approchent à 25 mm du bord.
- **PDF** : PDF 1.7 ordinaires produits par cairo, **pas des PDF/X**.
- **Aperçus et simulation 3D** : illustrations de contrôle. La simulation dessine un écran, un terminal et une trappe pour situer l'habillage : ils n'existent pas dans les fichiers d'impression.

## 10. Questions pour le fabricant

1. Gabarit de découpe coté (DXF, PDF ou SVG) : écran, terminal, trappe, serrure, aérations, vis, plis et rayons d'angle.
2. Fond perdu et marges de sécurité attendus, et format de livraison (un fichier par panneau, ou une bande continue).
3. Support et procédé d'impression, profil ICC à utiliser, besoin d'une épreuve.
4. Sens des côtés : « gauche » et « droit » vus de face, comme ici ?
5. Mentions obligatoires éventuelles à réserver (consignes, vidéosurveillance, coordonnées de l'exploitant) et emplacement d'un libellé sur la trappe si besoin.

## 11. Modifier et régénérer

Textes (`TXT_*`), positions (`LAYOUT`), réserves (`RESERVES`) et marges sont dans `src/config.py`. Puis, depuis le dossier `cartes-en-mains/` :

```bash
python3 src/build.py
```

Cette commande refait les SVG, les PDF, les aperçus, le gabarit, le rapport, ce README et l'archive ZIP. Dépendances : Python 3 avec numpy, CairoSVG, Pillow et pypdf ; poppler-utils (`pdftoppm`, `pdfimages`, `pdffonts`).

## Annexe — palette complète (sRVB)

| Nom | sRVB | Nom | sRVB | Nom | sRVB |
|---|---|---|---|---|---|
| `sky0` | `#0b1a5e` | `cream2` | `#f3e3b8` | `dirt1` | `#a8763f` |
| `sky1` | `#10267f` | `mfar0` | `#b9cff8` | `dirt2` | `#d1a463` |
| `sky2` | `#14339f` | `mfar1` | `#86a3ea` | `dirt3` | `#ecd08f` |
| `sky3` | `#1942bd` | `mfar2` | `#6a84d8` | `w0` | `#123a96` |
| `sky4` | `#1f54d6` | `mfar3` | `#5163c2` | `w1` | `#1c5dcc` |
| `sky5` | `#2968e4` | `mfar4` | `#3e4aa3` | `w2` | `#2f86ea` |
| `sky6` | `#3d82ec` | `snow0` | `#ffffff` | `w3` | `#62b4fa` |
| `sky7` | `#5c9ff2` | `snow1` | `#d7e7fb` | `w4` | `#a9e0ff` |
| `sky8` | `#88bff7` | `snow2` | `#a9c0ea` | `cy0` | `#e6ffff` |
| `sky9` | `#b6dcfa` | `rock0` | `#c3cbe6` | `cy1` | `#7ff4ff` |
| `cloud0` | `#ffffff` | `rock1` | `#8f9bc8` | `cy2` | `#2cc6ea` |
| `cloud1` | `#e2f0ff` | `rock2` | `#6672a8` | `cy3` | `#1580b8` |
| `cloud2` | `#b9d6f7` | `rock3` | `#474f84` | `cy4` | `#0c4a7c` |
| `cloud3` | `#89acea` | `rock4` | `#2f3463` | `mg0` | `#ffe3fa` |
| `cloud4` | `#5f82d2` | `rock5` | `#1d1f45` | `mg1` | `#ff8fe0` |
| `gold0` | `#fff3b0` | `g0` | `#0b2d2a` | `mg2` | `#d94cc0` |
| `gold1` | `#ffe066` | `g1` | `#0f4636` | `mg3` | `#8e2a92` |
| `gold2` | `#fcc62a` | `g2` | `#17653c` | `mg4` | `#4d1a62` |
| `gold3` | `#e09a12` | `g3` | `#22863e` | `red0` | `#ff5a5f` |
| `gold4` | `#a8650a` | `g4` | `#3aa83f` | `red1` | `#c22a3f` |
| `gold5` | `#6b3c06` | `g5` | `#67c847` | `pink` | `#ffa6d8` |
| `ink` | `#050a24` | `g6` | `#a3e05a` | `orange` | `#ff9a3c` |
| `navy0` | `#0a1442` | `g7` | `#d7f584` | `cas0` | `#9fb0e0` |
| `navy1` | `#10216a` | `wood0` | `#3b200f` | `cas1` | `#7385c4` |
| `navy2` | `#17318f` | `wood1` | `#62361a` | `cas2` | `#54649f` |
| `navy3` | `#2448b8` | `wood2` | `#8e5428` | `cas3` | `#3c4680` |
| `white` | `#ffffff` | `wood3` | `#bb7c3c` | `roof0` | `#4f78e0` |
| `cream` | `#fff7e2` | `dirt0` | `#7a4f2a` | `roof1` | `#2c4aa8` |

# Rapport de vérifications automatiques

Généré par `src/verify.py` après `src/build.py`. Chaque ligne indique le contrôle, le résultat et la valeur mesurée.

## 02_cote_gauche_490x1850mm

- Taille SVG : 496 Kio ; PDF : 262 Kio
- 129 tracés vectoriels, 76 couleurs

| Contrôle | Résultat | Mesure |
|---|---|---|
| width/height en mm | OK | 490mm x 1850mm |
| dimensions nominales | OK | attendu 490 x 1850 mm |
| viewBox cohérent | OK | 0 0 490 1850 |
| aucune balise image/texte/police/script/filtre | OK | aucune |
| aucune ressource externe (href, url(), @import) | OK | 0 occurrence(s) |
| tracés dans les limites du panneau | OK | 0 hors limites / 129 |
| couleurs limitées à la palette documentée | OK | 76 couleurs |
| 1 page | OK | 1 |
| format 1:1 (MediaBox = mm x 72 / 25,4 ± 0,5 pt) | OK | 1388.98 x 5244.09 pt (attendu 1388.98 x 5244.09) = 490.00 x 1850.00 mm |
| aucune image matricielle (XObject /Image) | OK | 0 |
| aucune image en ligne (BI … EI) | OK | 0 |
| aucune police (textes vectorisés) | OK | 0 |
| aucune transparence effective (opacité 1, sans masque ni mode de fusion) | OK | 1 état(s) graphique(s), opacité 1 |
| couleurs en DeviceRGB uniquement (opérateurs rg/RG) | OK | 121 rg/RG, 0 autre(s) |
| pdfimages -list : aucune image | OK | 0 ligne(s) |
| pdffonts : aucune police | OK | 0 ligne(s) |

## 01_facade_650x1850mm

- Taille SVG : 558 Kio ; PDF : 289 Kio
- 123 tracés vectoriels, 64 couleurs

| Contrôle | Résultat | Mesure |
|---|---|---|
| width/height en mm | OK | 650mm x 1850mm |
| dimensions nominales | OK | attendu 650 x 1850 mm |
| viewBox cohérent | OK | 0 0 650 1850 |
| aucune balise image/texte/police/script/filtre | OK | aucune |
| aucune ressource externe (href, url(), @import) | OK | 0 occurrence(s) |
| tracés dans les limites du panneau | OK | 0 hors limites / 123 |
| couleurs limitées à la palette documentée | OK | 64 couleurs |
| 1 page | OK | 1 |
| format 1:1 (MediaBox = mm x 72 / 25,4 ± 0,5 pt) | OK | 1842.52 x 5244.09 pt (attendu 1842.52 x 5244.09) = 650.00 x 1850.00 mm |
| aucune image matricielle (XObject /Image) | OK | 0 |
| aucune image en ligne (BI … EI) | OK | 0 |
| aucune police (textes vectorisés) | OK | 0 |
| aucune transparence effective (opacité 1, sans masque ni mode de fusion) | OK | 1 état(s) graphique(s), opacité 1 |
| couleurs en DeviceRGB uniquement (opérateurs rg/RG) | OK | 116 rg/RG, 0 autre(s) |
| pdfimages -list : aucune image | OK | 0 ligne(s) |
| pdffonts : aucune police | OK | 0 ligne(s) |

## 03_cote_droit_490x1850mm

- Taille SVG : 497 Kio ; PDF : 264 Kio
- 127 tracés vectoriels, 74 couleurs

| Contrôle | Résultat | Mesure |
|---|---|---|
| width/height en mm | OK | 490mm x 1850mm |
| dimensions nominales | OK | attendu 490 x 1850 mm |
| viewBox cohérent | OK | 0 0 490 1850 |
| aucune balise image/texte/police/script/filtre | OK | aucune |
| aucune ressource externe (href, url(), @import) | OK | 0 occurrence(s) |
| tracés dans les limites du panneau | OK | 0 hors limites / 127 |
| couleurs limitées à la palette documentée | OK | 74 couleurs |
| 1 page | OK | 1 |
| format 1:1 (MediaBox = mm x 72 / 25,4 ± 0,5 pt) | OK | 1388.98 x 5244.09 pt (attendu 1388.98 x 5244.09) = 490.00 x 1850.00 mm |
| aucune image matricielle (XObject /Image) | OK | 0 |
| aucune image en ligne (BI … EI) | OK | 0 |
| aucune police (textes vectorisés) | OK | 0 |
| aucune transparence effective (opacité 1, sans masque ni mode de fusion) | OK | 1 état(s) graphique(s), opacité 1 |
| couleurs en DeviceRGB uniquement (opérateurs rg/RG) | OK | 120 rg/RG, 0 autre(s) |
| pdfimages -list : aucune image | OK | 0 ligne(s) |
| pdffonts : aucune police | OK | 0 ligne(s) |

## Composition (les trois panneaux)

| Contrôle | Résultat | Mesure |
|---|---|---|
| Côté gauche : textes dans les marges de sécurité (40 mm côtés, 30 haut, 40 bas) | OK | marges mesurées : g 50, d 42.5, h 552.5, b 872.5 mm |
| Façade : textes, cadres et logo hors des réserves provisoires | OK | 3 réserve(s) libres |
| Façade : textes dans les marges de sécurité (40 mm côtés, 30 haut, 40 bas) | OK | marges mesurées : g 105, d 75, h 927.5, b 180 mm |
| Côté droit : textes dans les marges de sécurité (40 mm côtés, 30 haut, 40 bas) | OK | marges mesurées : g 47.5, d 42.5, h 545, b 932.5 mm |
| prix affiché « DÈS 2 € » (jamais 1 €) | OK | DÈS 2 € |
| aucun nom de licence dans les textes | OK | aucun |

## 04_gabarit_reserves_indicatif_NON_IMPRIMABLE (document de contrôle)

| Contrôle | Résultat | Mesure |
|---|---|---|
| width/height en mm | OK | 1870mm x 2170mm |
| dimensions nominales | OK | attendu 1870 x 2170 mm |
| viewBox cohérent | OK | 0 0 1870 2170 |
| aucune balise image/texte/police/script/filtre | OK | aucune |
| aucune ressource externe (href, url(), @import) | OK | 0 occurrence(s) |
| tracés dans les limites du panneau | OK | 0 hors limites / 37 |
| 1 page | OK | 1 |
| format 1:1 (MediaBox = mm x 72 / 25,4 ± 0,5 pt) | OK | 5300.79 x 6151.18 pt (attendu 5300.79 x 6151.18) = 1870.00 x 2170.00 mm |
| aucune image matricielle (XObject /Image) | OK | 0 |
| aucune image en ligne (BI … EI) | OK | 0 |
| aucune police (textes vectorisés) | OK | 0 |
| aucune transparence effective (opacité 1, sans masque ni mode de fusion) | info (non imprimable) | [(1.0, 1.0, '/None', '/Normal'), (0.18, 0.18, '/None', '/Normal'), (0.08, 0.08, '/None', '/Normal'), (0.55, 0.55, '/None', '/Normal')] |
| couleurs en DeviceRGB uniquement (opérateurs rg/RG) | OK | 25 rg/RG, 0 autre(s) |
| pdfimages -list : aucune image | OK | 0 ligne(s) |
| pdffonts : aucune police | OK | 0 ligne(s) |

**Bilan : tous les contrôles automatiques sont passés.**

## Ce que ces contrôles ne couvrent pas

- Conformité au gabarit mécanique réel (non fourni) : positions de l'écran, du terminal, de la trappe, des serrures, des angles et des plis. Le contrôle « hors des réserves » porte sur des réserves estimées, pas sur des cotes du fabricant.
- Absence de propriété intellectuelle de tiers dans le dessin : relue visuellement, elle ne peut pas être prouvée par un script (le contrôle automatique ne porte que sur les textes).
- Fidélité du logo : redessiné d'après les maquettes, le fichier maître du client n'ayant pas été fourni.
- Fonds perdus, traits de coupe et marges de pose : non définis, à fixer avec le fabricant.
- Rendu colorimétrique : fichiers en RVB (sRVB), sans profil de sortie ; la conversion vers l'espace du traceur (CMJN ou autre) reste à faire avec le profil du fabricant et à valider sur une épreuve.
- Conformité PDF/X : non vérifiée ; les PDF ne sont pas présentés comme PDF/X.
- Les aperçus PNG et la simulation 3D sont des contrôles visuels ; ils ne font pas partie des fichiers d'impression.
- Variantes avec fond perdu (`--fond-perdu`), si elles ont été générées : non vérifiées par ce script.

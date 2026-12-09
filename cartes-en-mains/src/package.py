"""README fournisseur (output/README.md) et archive ZIP des livrables.

Appelé par build.py après les vérifications. Le README est régénéré à
chaque construction : dimensions, réserves, palette et versions d'outils
viennent du code, pas d'une saisie manuelle.
"""
import os
import subprocess
import zipfile

import cairosvg

import config as C
from palette import COLORS, LOGO_BLACK, LOGO_CREAM, LOGO_GOLD, LOGO_GOLD_LIGHT, LOGO_WHITE

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "output")
ZIP_NAME = "Cartes_en_Mains_habillage_fournisseur.zip"
ZIP_DIR = "Cartes_en_Mains_habillage"
ZIP_DATE = (2026, 1, 1, 0, 0, 0)   # date fixe : archive identique d'une construction à l'autre
PT = 72.0 / 25.4
TEMPLATE = "04_gabarit_reserves_indicatif_NON_IMPRIMABLE"

KEY_COLORS = [
    ("sky0", "ciel, haut (bleu nuit)"),
    ("sky4", "ciel, bleu électrique"),
    ("sky7", "ciel, horizon"),
    ("navy1", "fond des fenêtres de texte"),
    ("ink", "contours des textes et cadres"),
    ("gold1", "textes or (clair)"),
    ("gold2", "textes or, macarons, cadres"),
    ("gold3", "or ombré"),
    ("cream", "cartouches du logo"),
    ("g3", "végétation"),
    ("w2", "eau"),
    ("cy1", "cristaux cyan"),
    ("mg1", "cristaux magenta"),
]
LOGO_COLORS = [
    (LOGO_BLACK, "logo : noir (cartes, main, « CARTES »)"),
    (LOGO_GOLD, "logo : or (« EN MAINS », filets, dos des cartes)"),
    (LOGO_GOLD_LIGHT, "logo : or clair (reflets)"),
    (LOGO_WHITE, "logo : blanc"),
    (LOGO_CREAM, "logo : fond crème du cartouche"),
]


def mm(v):
    return f"{v:g}".replace(".", ",")


def tool_versions():
    cairo = "cairo"
    try:
        import cairocffi
        cairo = f"cairo {cairocffi.cairo_version_string()}"
    except Exception:
        pass
    poppler = "poppler"
    try:
        out = subprocess.run(["pdftoppm", "-v"], capture_output=True, text=True)
        line = (out.stderr or out.stdout).splitlines()[0]
        poppler = "poppler " + line.split()[-1]
    except Exception:
        pass
    return f"CairoSVG {cairosvg.__version__} ({cairo})", poppler


def zip_members():
    files = []
    for key, fname, label, w in C.PANELS:
        files += [fname + ".svg", fname + ".pdf"]
    files.sort()
    files += [TEMPLATE + ".svg", TEMPLATE + ".pdf", "README.md", "RAPPORT_VERIFICATIONS.md"]
    prev = os.path.join(OUT, "apercus")
    files += sorted("apercus/" + f for f in os.listdir(prev) if f.endswith(".png"))
    return files


def pdf_version():
    with open(os.path.join(OUT, C.PANELS[0][1] + ".pdf"), "rb") as f:
        head = f.read(8).decode("ascii", "replace")
    return head[5:] if head.startswith("%PDF-") else "?"


def readme(all_ok):
    cairo_v, poppler_v = tool_versions()
    by_key = {k: (f, lab, w) for k, f, lab, w in C.PANELS}
    L = []
    a = L.append
    a("# Cartes en Mains — habillage du distributeur de cartes")
    a("")
    a("> **Habillage nominal à l'échelle 1:1, à caler sur le gabarit du fabricant. "
      "Ce n'est pas un bon à tirer.** Avant impression, il manque le gabarit de découpe, "
      "le fond perdu et le profil couleur du fabricant, puis une épreuve validée "
      "(voir § 9 et § 10).")
    a("")
    a("## 1. Fichiers")
    a("")
    a("| Fichier | Contenu |")
    a("|---|---|")
    for key, fname, label, w in sorted(C.PANELS, key=lambda p: p[1]):
        a(f"| `{fname}.svg` et `.pdf` | {label}, {mm(w)} × {mm(C.PANEL_H)} mm — **fichier d'impression** |")
    a(f"| `{TEMPLATE}.svg` et `.pdf` | Gabarit de contrôle des trois panneaux : réserves estimées "
      "(magenta), angles et zones de sécurité (cyan). **À ne pas imprimer sur l'habillage.** |")
    a("| `RAPPORT_VERIFICATIONS.md` | Résultat des contrôles automatiques |")
    a("| `apercus/*.png` | Aperçus de contrôle (planche, raccords, réserves superposées, "
      "simulation 3D) : **pas des fichiers d'impression** |")
    a(f"| `{ZIP_NAME}` | Archive de tout ce qui précède, à transmettre au fabricant |")
    a("")
    a("« Côté gauche » et « côté droit » s'entendent **face à la machine** : de gauche à droite, "
      "côté gauche | façade | côté droit. Le décor est continu sur cette bande de "
      f"{mm(sum(p[3] for p in C.PANELS))} mm et se prolonge d'un panneau à l'autre aux deux angles "
      "(`apercus/bande_continue_raccords.png`). Si le fabricant nomme les côtés autrement, "
      "il faut changer l'ordre dans `src/config.py` et régénérer, pas seulement renommer les fichiers.")
    a("")
    a("## 2. Formats")
    a("")
    a("| Panneau | Format nominal | SVG | PDF (MediaBox) |")
    a("|---|---|---|---|")
    for key, fname, label, w in sorted(C.PANELS, key=lambda p: p[1]):
        wpt = f"{w * PT:.2f}".replace(".", ",")
        hpt = f"{C.PANEL_H * PT:.2f}".replace(".", ",")
        a(f"| {label} | {mm(w)} × {mm(C.PANEL_H)} mm | `width=\"{w:g}mm\" height=\"{C.PANEL_H:g}mm\" "
          f"viewBox=\"0 0 {w:g} {C.PANEL_H:g}\"` | {wpt} × {hpt} pt |")
    a("")
    a("- 1 unité SVG = 1 mm. Le PDF est exporté depuis le SVG à l'échelle 1:1, sans "
      "redimensionnement : imprimer à 100 %.")
    a("- Le format du fichier est le format fini nominal : pas de fond perdu, pas de traits de "
      "coupe, pas de TrimBox ni de BleedBox (voir § 9).")
    a("- Une page par PDF, un panneau par fichier.")
    a("")
    a("## 3. Composition")
    a("")
    a("Pixel art 8/16 bits d'inspiration jeu vidéo rétro : ciel bleu nuit étoilé, montagnes, "
      "forêt, rivière, cristaux ; interface façon menu de jeu de rôle (fenêtres bleu marine "
      "à biseau or, curseur) ; macarons de prix dorés.")
    a("")
    a("- **Façade** : en haut, la zone de l'écran ne contient que du décor de fond (ciel étoilé, "
      "nuages, sommets). Plus bas : éventail de cartes à gauche du terminal, macaron "
      f"« {C.TXT_PRIX_DES} {C.TXT_PRIX.replace(chr(0x202f), ' ')} » à droite, logo sur cartouche "
      "crème à droite de la trappe, fenêtre « "
      f"{C.TXT_DISTRIB} / {C.TXT_CARTES_A} / {C.TXT_COLLECT} », prairie et cristaux en pied.")
    a("- **Côté gauche** : logo en haut, menu « " + " / ".join(C.TXT_VERBES) + " » avec curseur, "
      "macaron de prix, château sur une falaise, cascade et rivière.")
    a(f"- **Côté droit** : logo en haut, « {C.TXT_CARTES_A} {C.TXT_COLLECT} », macaron de prix, "
      "montagnes, forêt, ruisseau, pont, chemin, grotte aux cristaux, lac, coffre et panneau.")
    a("")
    a("Hauteur des capitales (lisibilité à distance) : prix « 2 € » 80 mm sur les côtés et 60 mm "
      "en façade ; « DÈS », « CARTES À », « COLLECTIONNER » et les trois verbes 40 mm ; "
      "« DISTRIBUTEUR DE » 20 mm. Le logo mesure environ 364 mm de large en haut de chaque côté "
      "et 329 mm en façade.")
    a("")
    a("Aucune référence à une licence : pas de personnage, d'objet, de logo ni de nom issus "
      "d'une franchise existante. Les cartes dessinées ont un dos original (cadre or, fond bleu, "
      "gemme). Les éléments de décor (château, cristaux, coffre, panneau) sont des dessins "
      "génériques créés pour ce projet.")
    a("")
    a("## 4. Méthode")
    a("")
    a("- Tout est produit par un générateur Python (`src/`, graine aléatoire fixe "
      f"{C.SEED}) : relancer la construction redonne le même dessin.")
    a(f"- Grille : l'illustration est dessinée à {mm(C.ART)} mm par pixel sur une bande continue "
      f"de {int(sum(p[3] for p in C.PANELS) / C.ART)} × {int(C.PANEL_H / C.ART)} pixels, "
      f"l'interface et les textes à {mm(C.CELL)} mm par pixel. Tous les pixels sont alignés sur "
      "ces grilles, sans pixel intermédiaire ni anticrénelage.")
    a("- Chaque pixel devient un rectangle vectoriel ; les pixels voisins de même couleur sont "
      "fusionnés en rectangles, avec un tracé par couleur et par calque. Aucun bitmap.")
    a(f"- Chaque aplat déborde de {mm(C.EPS)} mm à droite et en bas sur son voisin pour éviter les "
      "filets clairs entre pixels dans les visionneuses ; ce débord reste dans le format.")
    a("- Textes : police pixel dessinée pour le projet (`src/pixelfont.py`, accents et cédille "
      "compris), écrite directement en tracés. Aucune police dans les fichiers.")
    a("- Logo : tracés vectoriels lisses (non pixelisé), posé sur un cartouche crème pour garder "
      "le contraste sur le décor bleu.")
    a(f"- Export PDF : {cairo_v}, depuis le SVG, sans redimensionnement. Les aperçus PNG sont "
      f"rendus depuis les PDF ({poppler_v}, `pdftoppm`) : ils montrent le contenu réel des PDF.")
    a("")
    a("## 5. Calques des SVG")
    a("")
    a("| Calque | Contenu |")
    a("|---|---|")
    a("| 1 Ciel | dégradé tramé, étoiles, nuages |")
    a("| 2 Paysage | montagnes, collines, falaise, eau, forêt, sol |")
    a("| 3 Décor | arbres, rochers, fleurs, cristaux, château, pont, coffre, cartes… |")
    a("| 4 Cadres et macarons | fenêtres, cartouches, macarons de prix |")
    a("| 5 Textes (vectorisés) | tous les textes, en tracés |")
    a("| 6 Logo | logo vectoriel (isolé pour être remplacé par le fichier maître) |")
    a("")
    a("Les calques sont des groupes `<g>` au format Inkscape (`inkscape:groupmode=\"layer\"`) ; "
      "les autres logiciels les ouvrent comme des groupes nommés (`calque-1-ciel` … `calque-6-logo`).")
    a("")
    a("## 6. Couleurs")
    a("")
    a("- Espace de travail **RVB (sRVB)**, valeurs hexadécimales ci-dessous. Aucun profil ICC "
      "incorporé, aucun « output intent ». Dans les PDF, toutes les couleurs sont en DeviceRGB "
      "(contrôlé).")
    a("- cairo déclare un groupe de transparence de page (`/Group /S /Transparency /CS /DeviceRGB`) "
      "et un état graphique d'opacité 1 : il n'y a aucune transparence effective (contrôlé).")
    a("- La conversion vers l'espace du traceur (CMJN ou autre) est à faire par le fabricant avec "
      "son profil. **Une épreuve couleur est recommandée** : les bleus électriques du ciel et de "
      "l'eau, les cyans et magentas des cristaux et les jaunes de l'or sont des couleurs RVB "
      "très saturées, souvent hors du gamut d'une impression CMJN ; elles peuvent sortir plus ternes.")
    a(f"- Palette limitée : {len(COLORS)} couleurs pour le pixel art et l'interface "
      "(liste complète en annexe), 5 pour le logo.")
    a("")
    a("| Couleur | sRVB | Usage |")
    a("|---|---|---|")
    for name, use in KEY_COLORS:
        a(f"| `{name}` | `{COLORS[name]}` | {use} |")
    for hx, use in LOGO_COLORS:
        a(f"| — | `{hx}` | {use} |")
    a("")
    a("## 7. Contrôles")
    a("")
    a("`src/verify.py` vérifie chaque fichier et écrit `RAPPORT_VERIFICATIONS.md` :")
    a("")
    a("- SVG : unités en mm, dimensions nominales, viewBox, aucune balise image, texte, police, "
      "script ou filtre, aucune ressource externe, tracés dans les limites, couleurs de la palette ;")
    a("- PDF : une page, MediaBox au format nominal (± 0,5 pt), aucune image (y compris en ligne), "
      "aucune police, aucune transparence effective, couleurs en DeviceRGB ; confirmation par "
      "`pdfimages -list` et `pdffonts` ;")
    a("- composition : textes, cadres et logo hors des réserves provisoires ; textes dans les "
      f"marges de sécurité ({mm(C.SAFE_SIDE)} mm sur les côtés, {mm(C.SAFE_TOP)} mm en haut, "
      f"{mm(C.SAFE_BOTTOM)} mm en bas) ; prix « DÈS 2 € » ; aucun nom de licence dans les textes.")
    a("")
    a("**Bilan de cette construction : "
      + ("tous les contrôles automatiques sont passés." if all_ok else "AU MOINS UN CONTRÔLE ÉCHOUE, "
         "voir le rapport.") + "** Le rapport liste aussi ce que ces contrôles ne couvrent pas.")
    a("")
    a("## 8. Réserves provisoires (façade)")
    a("")
    a("Les fichiers d'impression ne contiennent **ni faux écran, ni faux terminal, ni fausse "
      "trappe**. Les zones ci-dessous ne portent que du décor de fond (ciel, montagnes, prairie), "
      "sans texte, cadre ni logo : elles peuvent être découpées ou recouvertes sans perte. "
      f"Elles sont tracées uniquement dans `{TEMPLATE}` et dans les aperçus.")
    a("")
    a("| Réserve | x | y | largeur | hauteur |")
    a("|---|---|---|---|---|")
    for rid, lab, (x, y, w, h) in C.RESERVES["facade"]:
        a(f"| {lab} | {mm(x)} | {mm(y)} | {mm(w)} | {mm(h)} |")
    a("")
    a("En mm, origine en haut à gauche de la façade. **Ce sont des estimations, pas un tracé de "
      "découpe** : elles ont été relevées à l'œil sur une photo en perspective d'un distributeur "
      "du même type, transmise par le client en cours de projet ; l'erreur peut atteindre "
      "plusieurs centimètres. Les côtés n'ont pas de réserve. Le gabarit montre aussi des bandes "
      f"d'angle de {mm(C.CORNER_BAND)} mm le long des arêtes verticales et de {mm(C.TOP_BAND)} mm "
      "en haut (arrondis supposés du caisson).")
    a("")
    a("## 9. Limites connues")
    a("")
    a("- **Fichiers attendus absents de l'archive reçue** : `machine_fournisseur.png`, "
      "`logo_original.png` et les SVG de `version_precedente/`.")
    a("- **Logo** : faute de fichier maître, il a été redessiné en vectoriel d'après les maquettes "
      "(propositions 05 et 06). C'est une approximation : il faut le remplacer par le fichier "
      "vectoriel du client avant impression (calque « 6 Logo » ; emplacements dans "
      "`src/config.py`, `LAYOUT`).")
    a("- **Réserves** : estimées (§ 8), à remplacer par les cotes du fabricant ; la composition de "
      "la façade devra peut-être être recalée.")
    a("- **Fond perdu** : aucun, faute de consigne. Le générateur sait prolonger le décor : "
      "`python3 src/build.py --fond-perdu 10` écrit des variantes avec 10 mm de fond perdu sur "
      "chaque bord dans `output/variantes_fond_perdu/` (multiple de 5 mm ; aux angles, le décor "
      "du panneau voisin ; ailleurs, le décor reflété ; textes et logo inchangés). Ces variantes "
      "ne sont pas contrôlées par `verify.py`.")
    a(f"- **Angles et plis** : arrondis supposés ({mm(C.CORNER_BAND)} mm) ; les textes restent à "
      f"{mm(C.SAFE_SIDE)} mm au moins des arêtes, mais les cadres des fenêtres des côtés "
      "approchent à 25 mm du bord.")
    a(f"- **PDF** : PDF {pdf_version()} ordinaires produits par cairo, **pas des PDF/X**.")
    a("- **Aperçus et simulation 3D** : illustrations de contrôle. La simulation dessine un écran, "
      "un terminal et une trappe pour situer l'habillage : ils n'existent pas dans les fichiers "
      "d'impression.")
    a("")
    a("## 10. Questions pour le fabricant")
    a("")
    a("1. Gabarit de découpe coté (DXF, PDF ou SVG) : écran, terminal, trappe, serrure, "
      "aérations, vis, plis et rayons d'angle.")
    a("2. Fond perdu et marges de sécurité attendus, et format de livraison (un fichier par "
      "panneau, ou une bande continue).")
    a("3. Support et procédé d'impression, profil ICC à utiliser, besoin d'une épreuve.")
    a("4. Sens des côtés : « gauche » et « droit » vus de face, comme ici ?")
    a("5. Mentions obligatoires éventuelles à réserver (consignes, vidéosurveillance, "
      "coordonnées de l'exploitant) et emplacement d'un libellé sur la trappe si besoin.")
    a("")
    a("## 11. Modifier et régénérer")
    a("")
    a("Textes (`TXT_*`), positions (`LAYOUT`), réserves (`RESERVES`) et marges sont dans "
      "`src/config.py`. Puis, depuis le dossier `cartes-en-mains/` :")
    a("")
    a("```bash")
    a("python3 src/build.py")
    a("```")
    a("")
    a("Cette commande refait les SVG, les PDF, les aperçus, le gabarit, le rapport, ce README et "
      "l'archive ZIP. Dépendances : Python 3 avec numpy, CairoSVG, Pillow et pypdf ; "
      "poppler-utils (`pdftoppm`, `pdfimages`, `pdffonts`).")
    a("")
    a("## Annexe — palette complète (sRVB)")
    a("")
    a("| Nom | sRVB | Nom | sRVB | Nom | sRVB |")
    a("|---|---|---|---|---|---|")
    items = list(COLORS.items())
    rows = (len(items) + 2) // 3
    for r in range(rows):
        cells = []
        for col in range(3):
            i = col * rows + r
            cells += ([f"`{items[i][0]}`", f"`{items[i][1]}`"] if i < len(items) else ["", ""])
        a("| " + " | ".join(cells) + " |")
    a("")
    return "\n".join(L)


def write_readme(all_ok):
    path = os.path.join(OUT, "README.md")
    with open(path, "w", encoding="utf-8") as f:
        f.write(readme(all_ok))
    print("ok README.md")
    return path


def make_zip():
    path = os.path.join(OUT, ZIP_NAME)
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for rel in zip_members():
            info = zipfile.ZipInfo(f"{ZIP_DIR}/{rel}", date_time=ZIP_DATE)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            with open(os.path.join(OUT, rel), "rb") as f:
                z.writestr(info, f.read())
    print("ok", ZIP_NAME)
    return path

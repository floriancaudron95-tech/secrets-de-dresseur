"""Paramètres de l'habillage « Cartes en Mains » (tout est en millimètres).

Toutes les valeurs de composition sont ici : dimensions nominales des panneaux,
grille de pixels, zones de réserve provisoires et textes. Modifier ce fichier
puis relancer `python3 src/build.py` régénère l'ensemble des livrables.
"""

# --- Panneaux (dimensions nominales du fournisseur, échelle 1:1) -------------
PANEL_H = 1850.0
PANELS = [
    # clé, nom de fichier, libellé, largeur
    ("cote_gauche", "02_cote_gauche_490x1850mm", "Côté gauche", 490.0),
    ("facade", "01_facade_650x1850mm", "Façade", 650.0),
    ("cote_droit", "03_cote_droit_490x1850mm", "Côté droit", 490.0),
]
# Ordre physique autour du caisson (vue de face) : gauche | façade | droite.
# Le paysage est calculé sur cette bande continue (490 + 650 + 490 = 1630 mm)
# puis découpé : les raccords d'angle se prolongent d'un panneau à l'autre.

# --- Grille ------------------------------------------------------------------
CELL = 2.5          # sous-grille : textes et cadres de menus (1 pixel = 2,5 mm)
ART = 5.0           # illustration : 1 pixel = 5 mm (= 2 x 2 cellules)
ART_SCALE = int(ART / CELL)

# Recouvrement anti-liseré : chaque aplat déborde de EPS mm à droite et en bas
# sur son voisin, pour éviter les filets clairs entre pixels voisins dans les
# visionneuses anticrénelées. Invisible à l'impression (0,12 mm sur 5 mm).
EPS = 0.12

# --- Fond perdu (option du générateur, désactivée par défaut) -----------------
# Aucun fond perdu définitif n'est fixé : le fabricant doit l'indiquer. Avec
# `python3 src/build.py --fond-perdu 10`, le décor est prolongé de 10 mm sur
# chaque bord (raccords d'angle : prolongement réel du panneau voisin ;
# bords extérieurs, haut et bas : prolongement du dernier pixel) dans
# output/variantes_fond_perdu/. Valeur en mm, multiple de 5.
BLEED = 0.0

# --- Zones de sécurité ---------------------------------------------------------
# Marges sans texte important le long des angles arrondis / plis supposés et
# des bords haut/bas. À remplacer par le tracé du fabricant.
SAFE_SIDE = 40.0
SAFE_TOP = 30.0
SAFE_BOTTOM = 40.0

# --- Réserves provisoires (estimations, pas un tracé de découpe) --------------
# Estimées d'après la photo d'un distributeur du même type transmise par le
# client en cours de projet (écran vertical en haut de façade, terminal sous
# l'écran légèrement à gauche, trappe « PUSH » en bas à gauche). Mesures
# relevées à l'œil sur une vue en perspective : marge d'erreur de plusieurs
# centimètres. Coordonnées (x, y, largeur, hauteur) dans le repère de chaque
# panneau, origine en haut à gauche.
RESERVES = {
    "facade": [
        ("ecran", "Écran tactile (zone estimée)", (68.0, 22.0, 512.0, 852.0)),
        ("terminal", "Terminal de paiement (estimé)", (178.0, 882.0, 214.0, 218.0)),
        ("trappe", "Trappe de retrait (estimée)", (42.0, 1196.0, 180.0, 256.0)),
    ],
    "cote_gauche": [],
    "cote_droit": [],
}
# Bandes d'angle (arrondis du caisson) : largeur estimée de chaque côté des
# arêtes verticales, et haut arrondi.
CORNER_BAND = 25.0
TOP_BAND = 25.0

# --- Mise en page (mm, repère de chaque panneau) ------------------------------
LAYOUT = {
    "facade": {
        "prix": {"cx": 515.0, "cy": 990.0, "r": 106.0},
        "logo": (238.0, 1112.0, 612.0, 1444.0),          # cartouche crème, logo empilé
        "texte": (34.0, 1462.0, 616.0, 1704.0),          # fenêtre « Distributeur de… »
        "cartes": (24.0, 900.0),                          # éventail de cartes (déco)
    },
    "cote_gauche": {
        "logo": (40.0, 52.0, 450.0, 472.0),
        "menu": (25.0, 508.0, 465.0, 790.0),             # COLLECTIONNE / DÉCOUVRE / ÉCHANGE
        "prix": {"cx": 300.0, "cy": 904.0, "r": 110.0},
    },
    "cote_droit": {
        "logo": (40.0, 52.0, 450.0, 472.0),
        "texte": (25.0, 508.0, 465.0, 708.0),            # CARTES À / COLLECTIONNER
        "prix": {"cx": 245.0, "cy": 845.0, "r": 115.0},
    },
}

# --- Textes ------------------------------------------------------------------
TXT_DISTRIB = "DISTRIBUTEUR DE"
TXT_CARTES_A = "CARTES À"
TXT_COLLECT = "COLLECTIONNER"
TXT_PRIX_DES = "DÈS"
TXT_PRIX = "2\u202f€"   # espace fine insécable avant le symbole euro
TXT_VERBES = ["COLLECTIONNE", "DÉCOUVRE", "ÉCHANGE"]

SEED = 2026

"""Palette maîtrisée (RVB, sRGB). Chaque pixel de l'illustration et de
l'interface utilise uniquement ces couleurs ; le logo vectoriel utilise les
quatre couleurs de marque (LOGO_*).
"""

COLORS = {
    # Ciel : du bleu profond (haut) au bleu électrique puis clair (horizon)
    "sky0": "#0b1a5e",
    "sky1": "#10267f",
    "sky2": "#14339f",
    "sky3": "#1942bd",
    "sky4": "#1f54d6",
    "sky5": "#2968e4",
    "sky6": "#3d82ec",
    "sky7": "#5c9ff2",
    "sky8": "#88bff7",
    "sky9": "#b6dcfa",
    # Nuages
    "cloud0": "#ffffff",
    "cloud1": "#e2f0ff",
    "cloud2": "#b9d6f7",
    "cloud3": "#89acea",
    "cloud4": "#5f82d2",
    # Or
    "gold0": "#fff3b0",
    "gold1": "#ffe066",
    "gold2": "#fcc62a",
    "gold3": "#e09a12",
    "gold4": "#a8650a",
    "gold5": "#6b3c06",
    # Encre / interface
    "ink": "#050a24",
    "navy0": "#0a1442",
    "navy1": "#10216a",
    "navy2": "#17318f",
    "navy3": "#2448b8",
    "white": "#ffffff",
    "cream": "#fff7e2",
    "cream2": "#f3e3b8",
    # Montagnes lointaines (bleu-violet, brume)
    "mfar0": "#b9cff8",
    "mfar1": "#86a3ea",
    "mfar2": "#6a84d8",
    "mfar3": "#5163c2",
    "mfar4": "#3e4aa3",
    "snow0": "#ffffff",
    "snow1": "#d7e7fb",
    "snow2": "#a9c0ea",
    # Montagnes / falaises proches
    "rock0": "#c3cbe6",
    "rock1": "#8f9bc8",
    "rock2": "#6672a8",
    "rock3": "#474f84",
    "rock4": "#2f3463",
    "rock5": "#1d1f45",
    # Végétation
    "g0": "#0b2d2a",
    "g1": "#0f4636",
    "g2": "#17653c",
    "g3": "#22863e",
    "g4": "#3aa83f",
    "g5": "#67c847",
    "g6": "#a3e05a",
    "g7": "#d7f584",
    # Bois / terre
    "wood0": "#3b200f",
    "wood1": "#62361a",
    "wood2": "#8e5428",
    "wood3": "#bb7c3c",
    "dirt0": "#7a4f2a",
    "dirt1": "#a8763f",
    "dirt2": "#d1a463",
    "dirt3": "#ecd08f",
    # Eau
    "w0": "#123a96",
    "w1": "#1c5dcc",
    "w2": "#2f86ea",
    "w3": "#62b4fa",
    "w4": "#a9e0ff",
    # Cristaux
    "cy0": "#e6ffff",
    "cy1": "#7ff4ff",
    "cy2": "#2cc6ea",
    "cy3": "#1580b8",
    "cy4": "#0c4a7c",
    "mg0": "#ffe3fa",
    "mg1": "#ff8fe0",
    "mg2": "#d94cc0",
    "mg3": "#8e2a92",
    "mg4": "#4d1a62",
    # Fleurs et détails
    "red0": "#ff5a5f",
    "red1": "#c22a3f",
    "pink": "#ffa6d8",
    "orange": "#ff9a3c",
    # Château lointain
    "cas0": "#9fb0e0",
    "cas1": "#7385c4",
    "cas2": "#54649f",
    "cas3": "#3c4680",
    "roof0": "#4f78e0",
    "roof1": "#2c4aa8",
}

NAMES = list(COLORS.keys())
INDEX = {n: i for i, n in enumerate(NAMES)}

# Couleurs du logo (fidèles aux maquettes : noir, or, blanc ; contraste adapté)
LOGO_BLACK = "#0d0f14"
LOGO_GOLD = "#d4a02a"
LOGO_GOLD_LIGHT = "#e8b840"
LOGO_WHITE = "#ffffff"
LOGO_CREAM = "#fff7e2"


def c(name):
    """Indice de palette d'une couleur nommée."""
    return INDEX[name]


def hex_of(idx):
    return COLORS[NAMES[idx]]

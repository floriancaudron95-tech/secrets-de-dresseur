// ─────────────────────────────────────────────────────────────
//  SECRETS DE DRESSEUR — charte graphique (palette, typos, mesures)
// ─────────────────────────────────────────────────────────────
import '@fontsource/press-start-2p/400.css';
import '@fontsource/pixelify-sans/500.css';
import '@fontsource/pixelify-sans/700.css';
import '@fontsource/rubik/700.css';
import '@fontsource/rubik/800.css';

/** Palette « Dresseur » : inspirée des tons GBC/GBA, jamais limitée au vert Game Boy. */
export const C = {
  nuit: '#12122a', encre: '#25264a', ardoise: '#454a7c', brume: '#8a92c9', craie: '#f6f2e4', blanc: '#ffffff',
  rouge: '#e83f3f', rougeFonce: '#a8243a', braise: '#ff8a3d', or: '#ffd23f', orFonce: '#d99a1e',
  herbe: '#5cc94e', herbeClair: '#9be36a', foret: '#2e8a4f', foretFonce: '#1d5a3c',
  lagon: '#3fc1e0', ocean: '#2e64cc', oceanFonce: '#1f3f8f',
  rose: '#ff8fc8', roseClair: '#ffc8e6', roseFonce: '#d2568f', violet: '#7a4bd0', violetFonce: '#4a2a8a',
  sable: '#ecc77f', brun: '#8c5a3a', brunFonce: '#5a3826', gris: '#b9b8c8', grisFonce: '#6d6c80',
  // Écran Game Boy d'origine (réservé aux écrans de console)
  gb0: '#0f380f', gb1: '#306230', gb2: '#8bac0f', gb3: '#9bbc0f',
} as const;

/** Couleurs de mise en valeur des mots-clés dans les sous-titres. */
export const KW = {nom: C.or, nombre: C.lagon, mew: C.rose, alerte: C.braise} as const;

/** Accent par épisode : chaque dossier a sa couleur dominante. */
export const EPISODE_ACCENT = {ep001: {main: C.rose, dark: C.violetFonce, glow: C.roseClair}};

export const FONT = {
  titre: '"Press Start 2P", monospace',          // logos, titres, compteurs
  jeu: '"Pixelify Sans", "Press Start 2P", sans-serif', // textes d'interface « dans le jeu »
  sousTitre: 'Rubik, "Arial Black", sans-serif',  // sous-titres : lisibilité smartphone
} as const;

export const FONTS_TO_LOAD = [
  '24px "Press Start 2P"', '500 24px "Pixelify Sans"', '700 24px "Pixelify Sans"', '800 24px Rubik', '700 24px Rubik',
];

/** Grille : 1 pixel « art » = 6 px vidéo (scène virtuelle 180 × 320). */
export const VW = 180, VH = 320, PX = 6;
export const W = 1080, H = 1920, FPS = 30;

/** Zones de sécurité communes TikTok / Reels / Shorts (en px vidéo). */
export const SAFE = {top: 220, bottom: 440, right: 150, left: 60, subY: 1300};

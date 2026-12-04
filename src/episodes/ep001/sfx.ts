// Calage des effets sonores (bibliothèque originale : public/sfx, générée par scripts/audio.py).
// Tous les repères sont exprimés en images (30 i/s), ancrés sur les mots de la voix off
// ou sur le début des scènes : si la voix est régénérée, le bruitage suit automatiquement.
import {scene, SCENES, STAMP_FROM, wf} from './timing';

export type Cue = {at: number; name: string; vol?: number; len?: number};

const S = (id: string) => scene(id).from;
const cues: Cue[] = [];
const add = (at: number, name: string, vol = 1, len?: number) => cues.push({at: Math.max(0, Math.round(at)), name, vol, len});
const every = (from: number, to: number, step: number, name: string, vol: number) => {
  for (let t = from; t < to; t += step) add(t, name, vol, 0.2);
};

// ── transitions signature (volet de pixels) ──
const WIPED = ['japon', 'office', 'morimoto', 'prank', 'sales', 'rumors', 'corocoro', 'mail', 'count', 'iwata', 'mythical', 'truck'];
SCENES.forEach((s) => { if (WIPED.includes(s.id)) add(s.from - 6, 'wipe', 0.32, 0.6); });

// 1. Accroche
add(1, 'beep', 0.35);
add(wf(3), 'glitch', 0.4, 0.5);              // « jamais »
add(wf(17) - 2, 'appear', 0.45);             // « sauvé »
add(STAMP_FROM, 'jingle', 0.62, 3.4);        // signature de série + tampon #001

// 2. Japon 1996
add(wf(20), 'whoosh', 0.35);                 // bandeau JAPON
add(wf(25), 'drop', 0.55);                   // cartouche Rouge
add(wf(27), 'drop', 0.55);                   // cartouche Verte
add(wf(28), 'whoosh', 0.3);                  // la console monte
add(wf(28) + 26, 'select', 0.4);             // allumage
add(wf(32) - 4, 'select', 0.4);              // ouverture du Pokédex
every(wf(32), wf(37) - 4, 3, 'tick', 0.16);  // défilement 001 → 150
add(wf(37), 'glitch', 0.45, 0.5);            // « Enfin… » : le 151e apparaît
add(wf(37) + 2, 'stamp', 0.5);               // tampon « 151 ? »

// 3. Game Freak
add(wf(49) - 4, 'whoosh', 0.3);              // bandeau GAME FREAK
{
  const pTerm = wf(53) - 6, pLock = wf(58) - 4;
  const step = (pLock - pTerm - 18) / 5;
  add(pTerm, 'beep', 0.3);
  for (let k = 0; k < 5; k++) {
    const t0 = pTerm + 8 + k * step;
    every(t0, t0 + 6, 2, 'type', 0.3);
    add(t0 + step * 0.55, 'blip', 0.3);       // « suppr. … OK »
  }
  add(pLock, 'lock', 0.6);                    // la cartouche est verrouillée
  add(wf(59) + 4, 'alarm', 0.18, 1);          // « stricte »
  add(wf(62), 'stamp', 0.55);                 // NE TOUCHEZ À RIEN !
  add(wf(66), 'blip', 0.35);                  // « 1 bit »
}

// 4. La mémoire libérée
add(wf(69), 'glitch', 0.22, 0.5);
every(wf(69), wf(69) + 26, 2, 'tick', 0.12); // les octets s'effacent
add(wf(72), 'coin', 0.45);                   // 300 octets
add(wf(74), 'whoosh', 0.4);                  // « Presque rien » (dézoom)

// 5. Morimoto glisse Mew
add(wf(81) - 2, 'select', 0.4);              // plaque nominative
add(wf(85) - 4, 'beep', 0.3);
add(wf(89) - 48, 'rise', 0.38, 1.7);         // montée vers la révélation
add(wf(89), 'reveal', 0.7, 2.3);             // « Mew ! »

// 6. La farce
add(S('prank') + 10, 'pop', 0.35);           // Mew dépasse de l'écran
add(S('prank') + 9, 'bubble', 0.25);
add(wf(94) - 4, 'beep', 0.28);               // rayons X
add(wf(99) - 2, 'select', 0.4);              // fiche Pokédex
add(wf(100) - 4, 'whoosh', 0.35);            // la Poké Ball est lancée…
add(wf(100) + 10, 'error', 0.4);             // … et rebondit
add(wf(103) - 6, 'stamp', 0.55);             // INTROUVABLE

// 7–8. Démarrage lent, puis le bug
add(wf(115), 'glitch', 0.5, 0.6);            // « bug »
add(wf(117) - 10, 'battle', 0.5);            // un Mew sauvage apparaît
add(wf(117), 'select', 0.3);

// 9. Les rumeurs
[2, 7, 12, 17, 22, 27].forEach((d) => add(S('rumors') + d, 'bubble', 0.32));
add(wf(124) - 2, 'whoosh', 0.45);            // « s'enflamment »
add(wf(124), 'boom', 0.3);

// 10. CoroCoro
add(wf(127), 'stamp', 0.6);                  // le magazine claque
add(wf(131) - 2, 'coin', 0.4);               // CONCOURS !
add(wf(132), 'fanfare', 0.38, 1.6);          // 20 Mew à gagner

// 11. La cartouche par la poste
add(wf(139) - 2, 'select', 0.32);
add(wf(142), 'mail', 0.5);                   // la boîte aux lettres
add(wf(145) - 3, 'whoosh', 0.35);            // l'atelier
every(wf(148) - 4, wf(149) + 2, 3, 'tick', 0.15); // progression AJOUT DE MEW
add(wf(149), 'appear', 0.5);

// 12. 78 000
add(S('count') + 2, 'whoosh', 0.25);         // la carte solitaire
add(wf(151) - 1, 'boom', 0.6);
every(wf(151), wf(151) + 26, 2, 'tick', 0.18); // compteur
for (let k = 0; k < 6; k++) add(wf(151) + 4 + k * 8, 'mail', 0.16 + 0.02 * (k % 2), 0.4); // l'avalanche

// 13. Iwata
add(S('iwata') + 2, 'clock', 0.35, 1.3);
add(wf(157) - 4, 'select', 0.35);
add(wf(162) - 2, 'whoosh', 0.35);
add(wf(169) - 4, 'rocket', 0.45);            // « basculé »
for (let q = 0; q < 3; q++) add(wf(169) + 4 + q * 9, 'pop', 0.4);

// 14. Le tout premier fabuleux
add(S('mythical') + 2, 'glitch', 0.2, 0.4);
add(wf(175), 'coin', 0.4);                   // 300 octets
add(wf(177) - 4, 'reveal', 0.45, 2.3);
add(wf(182), 'sparkle', 0.5);                // « fabuleux »

// 15. La rumeur du camion
{
  const from = wf(186) - 4, to = wf(194) - 4;
  every(from, to, 8, 'step', 0.28);
  add(wf(188), 'bubble', 0.35);               // il imagine Mew
  add(wf(194), 'blip', 0.4);                  // « ! »
  add(wf(194) + 6, 'push', 0.45, 1);          // il pousse le camion
  add(wf(196) - 6, 'whoosh', 0.3);            // CARMIN SUR MER
}

// 16. Fin
add(S('outro') + 2, 'stamp', 0.6);           // RUMEUR : FAUSSE
add(S('outro') + 36, 'jingle_end', 0.62, 4.2);

export const SFX: Cue[] = cues.sort((a, b) => a.at - b.at);

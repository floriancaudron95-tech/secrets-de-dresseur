#!/usr/bin/env python3
"""Bande-son 100 % originale de « Secrets de Dresseur » (aucun échantillon tiers).

  python3 scripts/audio.py sfx            -> public/sfx/*.wav  (bibliothèque d'effets 8-bit + signature sonore)
  python3 scripts/audio.py music ep001    -> public/ep001/music.wav (musique chiptune calée sur le storyboard,
                                             atténuée automatiquement sous la voix)
"""
import json, os, sys
import numpy as np
from scipy.signal import butter, lfilter, sosfilt, fftconvolve
from scipy.io import wavfile

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ── Réglages de mixage (la voix reste toujours au premier plan) ──
MIX = dict(
    music_peak=0.24,         # niveau crête de la musique (avant mastering) — v3 : -2 dB
    duck_db=-14.0,           # atténuation de la musique pendant la parole
    sfx_gain=0.5,            # niveau global des bruitages (-6 dB)
    sfx_under_voice_db=16.0, # pendant la parole, chaque bruitage passe au moins 16 dB sous la voix…
    sfx_max_cut_db=18.0,     # …avec au plus 18 dB de réduction
)
rng = np.random.default_rng(151)

# ───────────────────────── synthèse de base ─────────────────────────
def t_(d): return np.arange(int(d * SR)) / SR
def mtof(m): return 440.0 * 2 ** ((np.asarray(m, dtype=float) - 69) / 12)

def phase(freq, n):
    f = np.broadcast_to(np.asarray(freq, dtype=float), (n,))
    return np.cumsum(f) / SR

def pulse(freq, d, duty=0.5):
    n = int(d * SR); ph = phase(freq, n) % 1.0
    return np.where(ph < duty, 1.0, -1.0) - (2 * duty - 1)  # sans composante continue

def tri(freq, d):
    n = int(d * SR); ph = phase(freq, n) % 1.0
    w = 4 * np.abs(ph - 0.5) - 1
    return np.round(w * 8) / 8  # triangle 4 bits façon NES

def saw(freq, d):
    n = int(d * SR); ph = phase(freq, n) % 1.0
    return 2 * ph - 1

def sine(freq, d):
    n = int(d * SR); return np.sin(2 * np.pi * phase(freq, n))

def noise(d, lofi=1):
    n = int(d * SR); x = rng.uniform(-1, 1, n // lofi + 1)
    return np.repeat(x, lofi)[:n]

def adsr(n, a=0.005, dcy=0.05, s=0.6, r=0.05, total=None):
    a, dcy, r = int(a * SR), int(dcy * SR), int(r * SR)
    e = np.ones(n) * s
    a = min(a, n); e[:a] = np.linspace(0, 1, a, endpoint=False) if a else e[:a]
    d2 = min(dcy, n - a)
    if d2 > 0: e[a:a + d2] = np.linspace(1, s, d2)
    if r > 0 and n > r: e[-r:] *= np.linspace(1, 0, r)
    return e

def expdec(n, tau): return np.exp(-np.arange(n) / (tau * SR))

def lp(x, fc, order=2):
    sos = butter(order, min(fc, SR / 2 - 100) / (SR / 2), 'low', output='sos'); return sosfilt(sos, x)
def hp(x, fc, order=2):
    sos = butter(order, fc / (SR / 2), 'high', output='sos'); return sosfilt(sos, x)
def bp(x, f1, f2, order=2):
    sos = butter(order, [f1 / (SR / 2), f2 / (SR / 2)], 'band', output='sos'); return sosfilt(sos, x)

def crush(x, bits=4, down=4):
    y = np.round(x * (2 ** (bits - 1))) / (2 ** (bits - 1))
    return np.repeat(y[::down], down)[:len(x)]

def place(buf, x, at, gain=1.0, pan=0.0):
    """Ajoute x (mono) dans buf stéréo (n,2) à la seconde `at`."""
    i = int(at * SR)
    if i >= len(buf) or i + len(x) <= 0: return
    if i < 0: x = x[-i:]; i = 0
    x = x[:len(buf) - i]
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(x), 0] += x * gain * l * 1.414
    buf[i:i + len(x), 1] += x * gain * r * 1.414

def reverb_ir(dur=1.8, decay=0.45, seed=3):
    g = np.random.default_rng(seed)
    n = int(dur * SR)
    ir = g.standard_normal((n, 2)) * np.exp(-np.arange(n) / (decay * SR))[:, None]
    ir[:, 0] = lp(ir[:, 0], 6000); ir[:, 1] = lp(ir[:, 1], 5500)
    ir[: int(0.012 * SR)] = 0
    return ir / np.sqrt(np.sum(ir ** 2, axis=0))

def reverb(x, wet=0.2, dur=1.8, decay=0.45):
    ir = reverb_ir(dur, decay)
    out = np.zeros((len(x) + len(ir) - 1, 2))
    for ch in range(2): out[:, ch] = fftconvolve(x[:, ch], ir[:, ch])
    out = out[:len(x)]
    return x * (1 - wet) + out * wet * 0.6

def norm(x, peak=0.9):
    m = np.max(np.abs(x)); return x / m * peak if m > 0 else x

def write(path, x):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if x.ndim == 1: x = np.stack([x, x], 1)
    wavfile.write(path, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))

# ───────────────────────── instruments ─────────────────────────
def i_lead(m, d, vib=True, duty=0.25):
    n = int(d * SR); tt = np.arange(n) / SR
    f = mtof(m) * (1 + (0.006 * np.sin(2 * np.pi * 5.5 * tt) * np.clip((tt - 0.12) * 4, 0, 1) if vib else 0))
    x = pulse(f, d, duty) * 0.6 + pulse(f * 1.003, d, 0.5) * 0.25
    return lp(x, 7000) * adsr(n, 0.005, 0.08, 0.7, min(0.06, d / 3))

def i_arp(m, d, duty=0.125):
    n = int(d * SR)
    return lp(pulse(mtof(m), d, duty), 6000) * expdec(n, 0.09) * adsr(n, 0.002, 0, 1, 0.01)

def i_pluck(m, d):
    n = int(d * SR)
    return lp(pulse(mtof(m), d, 0.5), 3500) * expdec(n, 0.05)

def i_bass(m, d):
    n = int(d * SR)
    x = tri(mtof(m), d) * 0.9 + lp(pulse(mtof(m), d, 0.5), 600) * 0.35
    return x * adsr(n, 0.004, 0.05, 0.85, min(0.03, d / 4))

def i_pad(chord, d):
    n = int(d * SR); x = np.zeros(n)
    for m in chord:
        for det in (-0.08, 0.0, 0.07):
            x += saw(mtof(m + det), d)
    x = lp(x / (len(chord) * 3), 1800, 2)
    return x * adsr(n, min(0.35, d / 3), 0.1, 0.9, min(0.5, d / 3))

def i_bell(m, d):
    n = int(d * SR)
    x = sine(mtof(m), d) + 0.4 * sine(mtof(m) * 2.76, d) * expdec(n, 0.15) + 0.2 * sine(mtof(m) * 5.4, d) * expdec(n, 0.05)
    return x * expdec(n, 0.6) * 0.6

def d_kick(d=0.32):
    n = int(d * SR); tt = np.arange(n) / SR
    f = 45 + 120 * np.exp(-tt * 28)
    x = sine(f, d) * expdec(n, 0.12) + 0.3 * noise(d)[:n] * expdec(n, 0.004)
    return np.tanh(x * 1.6)

def d_snare(d=0.22):
    n = int(d * SR)
    x = bp(noise(d), 900, 7000) * expdec(n, 0.07) * 0.9 + sine(185, d) * expdec(n, 0.05) * 0.5
    return x

def d_hat(d=0.06, open_=False):
    n = int((0.25 if open_ else d) * SR)
    return hp(noise(n / SR), 7000) * expdec(n, 0.08 if open_ else 0.015) * 0.5

def d_crash(d=1.6):
    n = int(d * SR)
    return hp(noise(d), 3500) * expdec(n, 0.5) * 0.45

# ───────────────────────── effets sonores ─────────────────────────
def sweep(f0, f1, d, kind='square', duty=0.5):
    n = int(d * SR); f = np.geomspace(f0, f1, n)
    return pulse(f, d, duty) if kind == 'square' else sine(f, d) if kind == 'sine' else tri(f, d)

def seq(notes, step, fn):
    out = np.zeros(int((len(notes) * step + 0.4) * SR))
    for k, m in enumerate(notes):
        if m is None: continue
        x = fn(m, step * 1.5); i = int(k * step * SR); out[i:i + len(x)] += x[:len(out) - i]
    return out

def jingle(end=False):
    """Signature sonore originale de la série (motif « A-D-E-F… A-G-D »).
    Version courte (tampon d'épisode) ou longue (carte de fin)."""
    bpm = 140 if end else 156; s = 60 / bpm / 4
    last = 12 if end else 6
    mel = [(0, 69, 2), (2, 74, 2), (4, 76, 2), (6, 77, 3), (9, 81, 1), (10, 79, 4), (14, 74, last)]
    harm = [(0, 62, 8), (8, 58, 6), (14, 62, last + 2)]
    L = (14 + last) * s + 1.4
    buf = np.zeros((int(L * SR), 2))
    for st, m, ln in mel:
        place(buf, i_lead(m, ln * s + 0.05, vib=ln > 3), st * s, 0.42, 0.15)
        place(buf, i_arp(m + 12, ln * s), st * s + s / 2, 0.12, -0.4)
    for st, m, ln in harm:
        place(buf, i_bass(m - 12, ln * s), st * s, 0.5)
        place(buf, i_pad([m, m + 3 if m == 62 else m + 4, m + 7], ln * s + 0.3), st * s, 0.22)
    for k in range(0, 14, 2): place(buf, i_arp(74 + [0, 3, 7, 12][k // 2 % 4] + 12, s), k * s, 0.08, 0.5)
    if end:
        for k, m in enumerate([86, 89, 93, 98]): place(buf, i_arp(m, s * 2), (14 + k) * s, 0.12, 0.3 - 0.2 * k)
    place(buf, d_crash(1.4), 14 * s, 0.35)
    place(buf, d_kick(), 0, 0.7); place(buf, d_kick(), 14 * s, 0.7); place(buf, d_snare(), 6 * s, 0.4)
    out = reverb(buf, 0.25)
    fade = int(0.25 * SR); out[-fade:] *= np.linspace(1, 0, fade)[:, None]
    return norm(out, 0.85)

def build_sfx():
    out = os.path.join(ROOT, 'public', 'sfx')
    S = {}
    S['blip'] = pulse(1250, 0.05, 0.25) * expdec(int(0.05 * SR), 0.02) * 0.5
    S['select'] = np.concatenate([pulse(988, 0.05, 0.5) * 0.4, pulse(1480, 0.09, 0.5) * expdec(int(0.09 * SR), 0.04) * 0.4])
    S['type'] = pulse(1900, 0.018, 0.5) * 0.25
    S['tick'] = pulse(2400, 0.012, 0.5) * 0.3
    n = int(0.32 * SR); S['whoosh'] = bp(noise(0.32), 400, 6000) * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.8
    w = np.zeros(int(0.42 * SR)); arp = [88, 84, 81, 76, 72, 69]
    for k, m in enumerate(arp):
        x = i_arp(m, 0.08); i = int(k * 0.035 * SR); w[i:i + len(x)] += x * 0.35
    w += bp(noise(0.42), 1500, 9000) * np.sin(np.linspace(0, np.pi, len(w))) ** 3 * 0.35
    S['wipe'] = w
    S['drop'] = sweep(220, 60, 0.16, 'square', 0.5) * expdec(int(0.16 * SR), 0.05) * 0.6 + np.pad(noise(0.02) * 0.5, (0, int(0.14 * SR)))[:int(0.16 * SR)]
    S['appear'] = seq([84, 88, 91, 96, 100], 0.045, lambda m, d: i_arp(m, d, 0.25)) * 0.6
    b_ = i_bell(96, 0.8) * 0.3; ap = np.zeros(int(0.2 * SR) + len(b_)); ap[:len(S['appear'])] += S['appear']; ap[int(0.2 * SR):] += b_
    S['appear'] = ap
    # grande révélation : souffle + accord lumineux
    L = 2.2; n = int(L * SR); rev = np.zeros(n)
    rev += hp(noise(L), 2500) * expdec(n, 0.25) * 0.5
    for m in (74, 78, 81, 86, 90): rev += i_bell(m, L) * 0.22
    for k, m in enumerate([86, 90, 93, 98, 102, 105]):
        x = i_arp(m, 0.1); i = int(k * 0.05 * SR); rev[i:i + len(x)] += x * 0.25
    k_ = d_kick(0.5); rev[:len(k_)] += k_ * 0.7
    S['reveal'] = rev
    g = np.concatenate([pulse(100 + rng.uniform(0, 1800), 0.03, rng.choice([0.125, 0.5])) for _ in range(14)])
    S['glitch'] = crush(g * 0.45 + noise(len(g) / SR) * 0.15, 3, 6)
    S['error'] = np.concatenate([pulse(330, 0.12, 0.5), pulse(220, 0.2, 0.5)]) * 0.35
    n = int(0.3 * SR); S['stamp'] = (lp(noise(0.3), 1200) * expdec(n, 0.03) * 1.0 + sine(70, 0.3) * expdec(n, 0.08)) * 0.8
    n = int(0.35 * SR); S['lock'] = (pulse(1600, 0.35, 0.5) * expdec(n, 0.02) * 0.4 + bp(noise(0.35), 2000, 8000) * expdec(n, 0.04) * 0.6 + sine(90, 0.35) * expdec(n, 0.07) * 0.6)
    tt = t_(0.9); S['alarm'] = pulse(np.where((tt * 6).astype(int) % 2, 660, 880), 0.9, 0.5) * 0.22 * adsr(len(tt), 0.01, 0, 1, 0.1)
    tt = t_(0.35); S['scratch'] = bp(noise(0.35), 300, 3000) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * tt)) * expdec(len(tt), 0.15) * 0.9 + sweep(900, 150, 0.35, 'square', 0.25) * 0.15
    S['coin'] = np.concatenate([pulse(988, 0.07, 0.5), pulse(1319, 0.25, 0.5) * expdec(int(0.25 * SR), 0.08)]) * 0.35
    S['jingle'] = jingle(False)
    S['jingle_end'] = jingle(True)
    S['pop'] = sweep(500, 1600, 0.07, 'sine') * expdec(int(0.07 * SR), 0.03) * 0.6
    S['step'] = lp(noise(0.05), 1500) * expdec(int(0.05 * SR), 0.012) * 0.6
    n = int(0.9 * SR); S['push'] = lp(noise(0.9), 300) * adsr(n, 0.05, 0.1, 0.8, 0.3) * 1.2 + sine(55, 0.9) * adsr(n, 0.05, 0.1, 0.6, 0.3) * 0.4
    S['fanfare'] = norm(jingle_fanfare(), 0.8)
    n = int(0.9 * SR); S['boom'] = d_kick(0.9) * 0.9 + lp(noise(0.9), 400) * expdec(n, 0.2) * 0.6
    tt = t_(0.9); S['rocket'] = bp(noise(0.9), 600, 5000) * np.linspace(0.2, 1, len(tt)) * expdec(len(tt), 0.6) * 0.6 + sweep(200, 1400, 0.9, 'square', 0.125) * 0.12
    clk = np.zeros(int(1.2 * SR))
    for k in range(12):
        x = pulse(2000 if k % 2 else 1500, 0.015, 0.5) * 0.35; i = int(k * 0.1 * SR); clk[i:i + len(x)] += x
    S['clock'] = clk
    S['mail'] = np.concatenate([bp(noise(0.18), 800, 6000) * np.sin(np.linspace(0, np.pi, int(0.18 * SR))) * 0.5, S['drop'][:int(0.12 * SR)]])
    S['beep'] = pulse(1760, 0.07, 0.5) * 0.25
    S['battle'] = seq([76, 81, 74, 79, 72, 77, 70, 75, 69, 74, 81, 88], 0.035, lambda m, d: i_arp(m, d, 0.5)) * 0.5
    tt = t_(1.6); S['rise'] = (sweep(200, 1600, 1.6, 'square', 0.125) * 0.12 + bp(noise(1.6), 1000, 8000) * np.linspace(0, 1, len(tt)) ** 2 * 0.5) * np.linspace(0.2, 1, len(tt))
    S['sparkle'] = seq([96, 100, 103, 108], 0.03, lambda m, d: i_arp(m, d, 0.25) * 0.5)
    S['bubble'] = sweep(700, 1300, 0.09, 'square', 0.25) * expdec(int(0.09 * SR), 0.04) * 0.3
    for k, x in S.items():
        x = np.asarray(x, dtype=float)
        if x.ndim == 1:
            x = reverb(np.stack([x, x], 1), 0.12 if k not in ('type', 'tick', 'blip') else 0.0, 0.8, 0.2)
        write(os.path.join(out, k + '.wav'), np.clip(x, -1, 1) * 0.98)
    print('sfx :', len(S), 'effets ->', out)

def jingle_fanfare():
    s = 0.09; buf = np.zeros((int(1.6 * SR), 2))
    for k, m in enumerate([74, 78, 81, 86]): place(buf, i_lead(m, s * 1.2, False, 0.5), k * s, 0.4)
    place(buf, i_lead(86, 0.8), 4 * s, 0.45); place(buf, i_lead(90, 0.8), 4 * s, 0.25, 0.4)
    place(buf, i_bass(50, 0.8), 4 * s, 0.6); place(buf, d_crash(1.2), 4 * s, 0.4); place(buf, d_kick(), 4 * s, 0.6)
    return reverb(buf, 0.2)

# ───────────────────────── musique ─────────────────────────
PC = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'Ab': 8, 'A': 9, 'Bb': 10, 'B': 11}
def chord(name):
    q = 'm' if name.endswith('m') and not name.endswith('maj') else ''
    for suffix in ('maj7', 'm7', 'm9', 'sus', '7', 'm', ''):
        if name.endswith(suffix) and name[:len(name) - len(suffix)] in PC:
            root = PC[name[:len(name) - len(suffix)]]; q = suffix; break
    iv = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'maj7': [0, 4, 7, 11], 'm9': [0, 3, 7, 14], 'sus': [0, 5, 7]}[q]
    return root, iv

# Styles de section : accords (1 par mesure), motifs 16 pas, mélodie (pas, degré MIDI, durée en pas)
STYLES = {
    'hook':    dict(ch=['Dm', 'Bb', 'Gm', 'A'], kick='', snare='', hat='', bass='x...............', arp='x.x.x.x.x.x.x.x.', arpOct=1, pad=0.5, lead=None, vol=0.75, bell=True),
    'context': dict(ch=['F', 'C', 'Dm', 'Bb'], kick='x...x...x...x...', snare='....x.......x...', hat='x.x.x.x.x.x.x.x.', bass='x.x.x.x.x.x.x.x.', arp='x.xx.xx.x.xx.xx.', arpOct=1, pad=0.25,
                    lead=[(0, 72, 3), (3, 74, 1), (4, 77, 4), (8, 76, 2), (10, 74, 2), (12, 72, 4), (16, 69, 3), (19, 72, 1), (20, 74, 6), (28, 72, 4)], vol=0.85),
    'secret':  dict(ch=['Dm', 'Dm', 'Bb', 'A'], kick='x.......x.......', snare='', hat='..x...x...x...x.', bass='x..x..x.x..x..x.', arp='x...x...x...x...', arpOct=0, pad=0.3, pluck=True,
                    lead=[(0, 74, 1), (2, 77, 1), (4, 76, 1), (6, 74, 1), (8, 73, 4), (16, 74, 1), (18, 77, 1), (20, 81, 2), (22, 79, 2), (24, 76, 6)], vol=0.7, leadDuty=0.125),
    'build':   dict(ch=['Bb', 'C', 'Dm', 'Dm'], kick='x...x...x...x...', snare='....x.......x.x.', hat='xxxxxxxxxxxxxxxx', bass='xxxxxxxxxxxxxxxx', arp='xxxxxxxxxxxxxxxx', arpOct=1, pad=0.35, lead=None, vol=0.85, roll=True),
    'playful': dict(ch=['F', 'Dm', 'Bb', 'C'], kick='x.....x...x.....', snare='....x.......x...', hat='x.x.x.x.x.x.x.x.', bass='x...x.x.x...x.x.', arp='.x.x.x.x.x.x.x.x', arpOct=1, pad=0.0, pluck=True,
                    lead=[(0, 77, 1), (2, 81, 1), (4, 84, 2), (6, 81, 1), (8, 79, 2), (12, 77, 2), (16, 74, 1), (18, 77, 1), (20, 81, 2), (24, 79, 1), (26, 76, 1), (28, 77, 3)], vol=0.75, leadDuty=0.5),
    'slow':    dict(ch=['Dm', 'Gm'], kick='x...............', snare='', hat='', bass='x.......x.......', arp='x.......x.......', arpOct=0, pad=0.4, lead=[(0, 69, 6), (8, 67, 6)], vol=0.55, detune=-0.4, half=True),
    'glitch':  dict(ch=['Dm', 'Dm', 'Eb', 'Dm'], kick='x..x..x.x..x..x.', snare='....x.......x...', hat='xxxxxxxxxxxxxxxx', bass='xxxxxxxxxxxxxxxx', arp='xxxxxxxxxxxxxxxx', arpOct=2, pad=0.0, lead=None, vol=0.8, crush=True),
    'hype':    dict(ch=['Bb', 'C', 'Dm', 'F'], kick='x...x...x...x...', snare='....x.......x...', hat='x.xxx.xxx.xxx.xx', bass='x.xxx.xxx.xxx.xx', arp='xxxxxxxxxxxxxxxx', arpOct=1, pad=0.3,
                    lead=[(0, 74, 2), (2, 77, 2), (4, 81, 4), (8, 79, 2), (10, 77, 2), (12, 76, 4), (16, 74, 2), (18, 77, 2), (20, 81, 3), (23, 84, 1), (24, 82, 4), (28, 81, 4)], vol=0.95),
    'triumph': dict(ch=['Bb', 'C', 'F', 'F'], kick='x.......x.......', snare='....x.......x...', hat='x.x.x.x.x.x.x.x.', bass='x.......x.......', arp='x.x.x.x.x.x.x.x.', arpOct=1, pad=0.5,
                    lead=[(0, 77, 4), (4, 79, 4), (8, 81, 8), (16, 84, 4), (20, 82, 4), (24, 81, 8)], vol=0.9),
    'dream':   dict(ch=['Fmaj7', 'Em7', 'Dm9', 'Cmaj7'], kick='', snare='', hat='', bass='x...............', arp='x.x.x.x.x.x.x.x.', arpOct=1, pad=0.55, lead=None, vol=0.7, bell=True),
    'outro':   dict(ch=['Bb', 'A', 'Dm'], kick='x...............', snare='', hat='', bass='x...............', arp='x...x...x...x...', arpOct=1, pad=0.4, lead=None, vol=0.5),
}

def render_section(buf, style, t0, t1, bpm=120, key=0):
    """key : transposition en demi-tons (chaque épisode a sa tonalité, la série garde ses thèmes)."""
    st = STYLES[style]
    s16 = 60 / bpm / 4 * (2 if st.get('half') else 1)
    nsteps = int(round((t1 - t0) / s16))
    det = st.get('detune', 0) + key
    for k in range(nsteps):
        t = t0 + k * s16; bar = k // 16; step = k % 16
        root, iv = chord(st['ch'][bar % len(st['ch'])])
        base = 60 + root if root < 6 else 48 + root
        tones = [base + i for i in iv]
        vol = st['vol']
        if st['kick'] and st['kick'][step] == 'x': place(buf, d_kick(), t, 0.85 * vol)
        if st['snare'] and st['snare'][step] == 'x': place(buf, d_snare(), t, 0.45 * vol, 0.05)
        if st.get('roll') and k >= nsteps - 16: place(buf, d_snare(0.1), t, 0.25 * vol * (k - (nsteps - 16)) / 16)
        if st['hat'] and st['hat'][step] == 'x': place(buf, d_hat(), t, (0.22 if step % 2 else 0.3) * vol, 0.3)
        if st['bass'][step] == 'x':
            m = base - 12 + (0 if (step // 4) % 2 == 0 or not st['kick'] else 12 if step % 8 == 6 else 0) + det
            place(buf, i_bass(m - 12 if base - 12 > 50 else m, s16 * (4 if st['bass'].count('x') <= 2 else 0.95)), t, 0.5 * vol)
        if st['arp'][step] == 'x':
            m = tones[k % len(tones)] + 12 * st['arpOct'] + det
            x = i_arp(m, s16 * 1.8)
            if st.get('crush'): x = crush(x, 3, 3)
            place(buf, x, t, 0.16 * vol, -0.45 if k % 2 else 0.45)
        if st.get('pluck') and step in (0, 6, 10):
            place(buf, i_pluck(tones[0] + 12 + det, s16 * 2), t, 0.18 * vol, -0.2)
        if st.get('bell') and step == 0:
            place(buf, i_bell(tones[-1] + 24, 2.0), t, 0.16 * vol, 0.3)
        if step == 0 and st['pad'] > 0:
            dur = min(16 * s16, t1 - t)
            place(buf, i_pad([x + det for x in tones], dur + 0.2), t, 0.3 * st['pad'] * vol, 0)
    if st.get('lead'):
        loop = 32
        for rep in range(0, nsteps, loop):
            for (p, m, ln) in st['lead']:
                k = rep + p
                if k >= nsteps: continue
                t = t0 + k * s16
                place(buf, i_lead(m + det, ln * s16 * 0.95, ln > 2, st.get('leadDuty', 0.25)), t, 0.2 * st['vol'], 0.15)

def episode_paths(ep):
    """« ep001 » : ancien épisode écrit à la main (src/episodes/ep001). Sinon un slug du moteur générique
    (episodes/<slug>/episode.json + words.json + sfx_cues.json), audio rendu dans public/<epXXX>/."""
    gen = os.path.join(ROOT, 'episodes', ep, 'episode.json')
    if os.path.exists(gen):
        d = os.path.join(ROOT, 'episodes', ep)
        return dict(generic=True, spec=gen, words=os.path.join(d, 'words.json'), cues=os.path.join(d, 'sfx_cues.json'),
                    pub=os.path.join(ROOT, 'public', ep.split('-')[0]))
    d = os.path.join(ROOT, 'src', 'episodes', ep)
    return dict(generic=False, spec=os.path.join(d, 'storyboard.json'), words=os.path.join(d, 'words.json'),
                cues=os.path.join(d, 'sfx_cues.json'), pub=os.path.join(ROOT, 'public', ep))

def build_music(ep):
    P = episode_paths(ep)
    board = json.load(open(P['spec']))
    words = json.load(open(P['words']))
    W = words['words']; fps = board['fps']; lead = board['lead']
    total = words['duration'] + board['tail']
    ws = lambda i: W[max(0, min(len(W) - 1, i))]
    starts = [0.0] + [round((ws(s['word'])['start'] - lead) * fps) / fps for s in board['scenes'][1:]]
    # fusion des scènes consécutives de même style
    sections = []
    for k, s in enumerate(board['scenes']):
        t0 = starts[k]; t1 = starts[k + 1] if k + 1 < len(starts) else total
        if sections and sections[-1][0] == s['music']: sections[-1][2] = t1
        else: sections.append([s['music'], t0, t1])
    buf = np.zeros((int((total + 2) * SR), 2))
    # tonalité et tempo propres à chaque épisode du moteur générique (ep001 : ré mineur, 120 BPM)
    key = board.get('key', (board.get('num', 1) * 5) % 7 - 3) if P['generic'] else 0
    bpm = board.get('bpm', 120)
    for name, t0, t1 in sections:
        render_section(buf, name, t0, t1 + 0.05, bpm, key)
    # accents ponctuels (temps forts de la narration)
    hit = lambda i: ws(i)['start']
    if P['generic']:
        hits = [(i, 1.0) for i in board.get('hits', [])]
        hook_end = board['hookEnd']
        outro = board['scenes'][-1]
        out_from = round(ws(outro['word'])['start'] * fps) - round(lead * fps)
        endcard = (round(ws(outro['card'])['start'] * fps) if 'card' in outro else out_from + 36) / fps
        resume = round(ws(hook_end + 1)['start'] * fps) / fps - lead
    else:
        hits = ((89, 1.0), (151, 1.0), (169, 0.8), (182, 0.8))  # « Mew ! », « 78 000 », « basculé », « fabuleux »
        hook_end = 19
        outro = [s for s in board['scenes'] if s['id'] == 'outro'][0]
        endcard = (round(W[outro['word']]['start'] * fps) - round(lead * fps) + 36) / fps
        resume = starts[1]
    for i, g in hits:
        place(buf, d_crash(), hit(i), 0.5 * g); place(buf, d_kick(0.5), hit(i), 0.8 * g)
    # respirations : la musique s'efface sous le jingle d'épisode et sous la carte de fin
    stamp = (round(ws(hook_end)['end'] * fps) + 4) / fps
    v2 = board.get('v', 1) >= 2
    for a_, b_ in ((stamp - 0.05, resume - 0.02), (endcard - 0.1, total + 1)):
        if b_ - a_ < 0.3: continue
        ia, ib = int(a_ * SR), min(int(b_ * SR), len(buf)); fo = int(0.12 * SR)
        low = 0.0
        if v2 and a_ < endcard - 0.2:  # étiquette v2 : la musique s'efface à moitié, 2 s, sans casser l'élan
            low, ib = 0.4, min(ib, ia + int(2.0 * SR))
        buf[ia:ib] *= low
        buf[ia - fo:ia] *= np.linspace(1, low, fo)[:, None]
        if ib < int(total * SR): buf[ib:ib + fo] *= np.linspace(low, 1, fo)[:, None]
    # fondu de fin
    end = int(total * SR); fade = int(1.2 * SR)
    buf[end - fade:end] *= np.linspace(1, 0, fade)[:, None]; buf[end:] = 0
    buf = reverb(buf, 0.16, 1.6, 0.4)
    buf = hp(buf.T, 35).T
    # ── ducking sous la voix (compression « sidechain ») ──
    sr_v, v = wavfile.read(os.path.join(P['pub'], 'voice.wav'))
    v = v.astype(float) / 32768
    if v.ndim > 1: v = v.mean(1)
    if sr_v != SR: raise SystemExit('fréquence voix inattendue')
    win = int(0.03 * SR)
    env = np.sqrt(np.convolve(v ** 2, np.ones(win) / win, 'same'))
    env = env / (np.percentile(env[env > 1e-4], 90) + 1e-9)
    act = np.clip(env * 1.6, 0, 1)
    # attaque rapide, relâchement lent
    a_c, r_c = np.exp(-1 / (0.02 * SR)), np.exp(-1 / (0.35 * SR))
    sm = np.zeros_like(act); y = 0.0
    for i in range(0, len(act), 64):  # pas de 64 échantillons : assez précis, rapide
        x = act[i:i + 64].max()
        c = a_c ** 64 if x > y else r_c ** 64
        y = c * y + (1 - c) * x
        sm[i:i + 64] = y
    # EQ dynamique : on creuse la zone de présence de la voix (0,9–3,5 kHz) seulement quand elle parle
    smf = np.ones(len(buf)) * 0; smf[:len(sm)] = sm
    for ch in range(2):
        band = bp(buf[:, ch], 900, 3500)
        buf[:, ch] -= 0.5 * smf * band
    duck_db = MIX['duck_db'] * sm
    gain = 10 ** (duck_db / 20)
    g = np.ones(len(buf)); g[:len(gain)] = gain
    buf *= g[:, None]
    buf = norm(buf, MIX['music_peak'])
    write(os.path.join(P['pub'], 'music.wav'), buf[:int((total + 0.2) * SR)])
    print('musique :', f'tonalité {key:+d}, {bpm} BPM,', [(n, round(a, 2), round(b, 2)) for n, a, b in sections])

def mix_sfx(ep):
    """Pré-mixe tous les bruitages calés (sfx_cues.json) en une seule piste public/<ep>/sfx.wav."""
    P = episode_paths(ep)
    d = json.load(open(P['cues']))
    fps, total = d['fps'], d['totalFrames'] / d['fps']
    buf = np.zeros((int((total + 0.1) * SR), 2))
    cache = {}
    # niveau de la voix dans la bande d'intelligibilité (300 Hz – 4 kHz), pour que chaque bruitage reste sous elle
    _, v = wavfile.read(os.path.join(P['pub'], 'voice.wav'))
    v = v.astype(float) / 32768
    v = bp(v.mean(1) if v.ndim > 1 else v, 300, 4000)
    rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
    tamed = 0
    for c in d['cues']:
        if c['name'] not in cache:
            _, x = wavfile.read(os.path.join(ROOT, 'public', 'sfx', c['name'] + '.wav'))
            cache[c['name']] = x.astype(float) / 32768
        x = cache[c['name']]
        if c.get('len'): x = x[:int(c['len'] * SR)]
        i = int(round(c['at'] / fps * SR)); x = x[:max(0, len(buf) - i)]
        g = c.get('vol', 1) * MIX['sfx_gain']
        xb = bp(x.mean(1), 300, 4000) * g
        hop = int(0.05 * SR); nh = (len(x) + hop - 1) // hop
        red = np.zeros(nh)  # réduction (dB) par tranche de 50 ms
        for h in range(nh):
            a_, b_ = h * hop, min(len(x), h * hop + 2 * hop)
            if i + a_ >= len(v): break
            vdb, sdb = rms(v[i + a_:i + b_]), rms(xb[a_:b_])
            u = MIX['sfx_under_voice_db']
            if vdb > -36 and sdb > vdb - u: red[h] = max(vdb - u - sdb, -MIX['sfx_max_cut_db'])
        if red.min() < 0:
            tamed += 1
            # attaque anticipée et relâchement doux (min glissant puis lissage)
            k = 4; red = np.array([red[max(0, h - 2):h + k].min() for h in range(nh)])
            red = np.convolve(np.pad(red, 1, mode='edge'), np.ones(3) / 3, 'valid')
            curve = np.interp(np.arange(len(x)), np.arange(nh) * hop + hop / 2, 10 ** (red / 20))
            buf[i:i + len(x)] += x * g * curve[:, None]
        else:
            buf[i:i + len(x)] += x * g
    fo = int(0.45 * SR); buf[-fo:] *= np.linspace(1, 0, fo)[:, None]
    pk = np.max(np.abs(buf))
    if pk > 0.98: buf *= 0.98 / pk
    write(os.path.join(P['pub'], 'sfx.wav'), buf)
    print('sfx mixés :', len(d['cues']), 'repères,', tamed, 'atténués sous la voix, crête', round(float(pk), 3))

if __name__ == '__main__':
    if sys.argv[1] == 'sfx': build_sfx()
    elif sys.argv[1] == 'music': build_music(sys.argv[2])
    elif sys.argv[1] == 'sfxmix': mix_sfx(sys.argv[2])

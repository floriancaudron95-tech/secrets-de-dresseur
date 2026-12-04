#!/usr/bin/env python3
"""Génère la voix off d'un épisode avec ElevenLabs (voix « Florian »), puis :
  - insère les silences dramatiques marqués <x.x> dans le script,
  - produit les timings mot à mot (pour les sous-titres et la synchro des animations),
  - vérifie la diction avec la transcription ElevenLabs Scribe.

Usage : python3 scripts/voice.py ep002-pikachu-illustrator [--seed 151] [--takes 3] [--target 85] [--reuse]
        [--model eleven_v4] [--stability 0.3] [--similarity 1.0]
La clé API est lue dans ELEVENLABS_API_KEY (dans le cloud, le proxy l'injecte).
"""
import argparse, base64, json, os, re, subprocess, sys, urllib.request, uuid
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE_ID = "K4gf2y9A1ZTjGheuhAQa"  # « Florian » (voix clonée du compte)
MODEL = "eleven_v4"
# v4 : stabilité basse (narration expressive) et similarité maximale. Ces réglages gardent le timbre
# de la voix clonée : F0 médiane ≈ 119 Hz, contre 131 Hz avec les réglages par défaut (0,5 / 0,85).
SETTINGS = {"stability": 0.3, "similarity_boost": 1.0}
SR = 44100
API_KEY = os.environ.get("ELEVENLABS_API_KEY", "proxy-injected")

TOKEN = re.compile(r"\[[^\]]+\]|<[\d.]+>|\{[^}]+\}|\S+")
PUNCT_ONLY = re.compile(r"^[:;!?…,.»«]+$")


def parse(script_path):
    lines = [l.strip() for l in open(script_path, encoding="utf-8") if l.strip() and not l.startswith("#")]
    tts, words, pauses = "", [], []
    spk = ""  # texte prononcé sans balises (pour l'alignement forcé)
    opener = ""
    for li, line in enumerate(lines):
        if tts:
            tts += " "
        for m in TOKEN.finditer(line):
            tok = m.group(0)
            if tok.startswith("<"):
                if words:
                    pauses.append({"after": len(words) - 1, "sec": float(tok[1:-1])})
                continue
            if tok.startswith("["):
                tts += tok + " "
                continue
            if tok.startswith("{"):
                disp, spoken = tok[1:-1].split("|", 1)
            else:
                disp = spoken = tok
            if tts and not tts.endswith(" "):
                tts += " "
            if spk:
                spk += " "
            a, sa = len(tts), len(spk)
            tts += spoken
            spk += spoken
            if disp == "«":
                opener = "«\u00a0"  # guillemet ouvrant : collé au mot suivant
            elif PUNCT_ONLY.match(disp) and words:
                sep = "\u202f" if disp[0] in ":;!?" else "\u00a0" if disp[0] == "»" else ""
                words[-1]["text"] += sep + disp
                words[-1]["b"], words[-1]["sb"] = len(tts), len(spk)
            else:
                words.append({"text": opener + disp.replace(" ", "\u00a0"), "a": a, "b": len(tts),
                              "sa": sa, "sb": len(spk), "para": li})
                opener = ""
    return tts, spk, words, pauses


def tts_request(text, seed):
    body = {"text": text, "model_id": MODEL, "language_code": "fr", "voice_settings": SETTINGS, "seed": seed}
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}/with-timestamps?output_format=mp3_44100_192",
        data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "xi-api-key": API_KEY})
    return json.loads(urllib.request.urlopen(req, timeout=600).read())


def decode(mp3):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", mp3, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def scribe(wav_path):
    body, ctype = multipart([("model_id", "scribe_v1"), ("language_code", "fra")], open(wav_path, "rb").read(), "voice.wav", "audio/wav")
    req = urllib.request.Request("https://api.elevenlabs.io/v1/speech-to-text", data=body,
                                 headers={"Content-Type": ctype, "xi-api-key": API_KEY})
    return json.loads(urllib.request.urlopen(req, timeout=600).read())


def multipart(fields, file_bytes, filename, ctype):
    boundary = uuid.uuid4().hex
    parts = [f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in fields]
    parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{filename}"\r\n'
                 f'Content-Type: {ctype}\r\n\r\n'.encode() + file_bytes + b"\r\n")
    parts.append(f"--{boundary}--\r\n".encode())
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


def forced_alignment(audio, text):
    """Alignement forcé ElevenLabs : timings caractère par caractère sur l'audio réel."""
    wav = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-f", "wav", "-c:a", "pcm_s16le", "-"],
                         input=audio.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    body, ctype = multipart([("text", text)], wav, "voice.wav", "audio/wav")
    req = urllib.request.Request("https://api.elevenlabs.io/v1/forced-alignment", data=body,
                                 headers={"Content-Type": ctype, "xi-api-key": API_KEY})
    return json.loads(urllib.request.urlopen(req, timeout=600).read())


def norm(s):
    s = s.lower().replace("\u2019", "'")
    s = re.sub(r"(?<=\d)[\s\u00a0\u202f.,](?=\d{3}\b)", "", s)  # « 16 492 000 » = « 16492000 »
    s = s.replace("\u00a0", " ").replace("\u202f", "")
    return re.findall(r"[\w']+", s)


def main():
    global MODEL, SETTINGS
    ap = argparse.ArgumentParser()
    ap.add_argument("episode")
    ap.add_argument("--seed", type=int, default=151)
    ap.add_argument("--reuse", action="store_true", help="réutilise la dernière génération brute (pas d'appel TTS)")
    ap.add_argument("--takes", type=int, default=1, help="nombre de prises (graines seed, seed+1, …)")
    ap.add_argument("--target", type=float, default=85.0, help="durée visée (s) pour choisir la prise")
    ap.add_argument("--model", default=MODEL, help="modèle ElevenLabs (eleven_v4, eleven_v3…)")
    ap.add_argument("--stability", type=float, default=SETTINGS["stability"])
    ap.add_argument("--similarity", type=float, default=SETTINGS["similarity_boost"])
    args = ap.parse_args()
    MODEL = args.model
    SETTINGS = {"stability": args.stability, "similarity_boost": args.similarity}
    ep_dir = os.path.join(ROOT, "episodes", args.episode)
    pub = os.path.join(ROOT, "public", args.episode.split("-")[0])
    os.makedirs(pub, exist_ok=True)
    tts, spk, words, pauses = parse(os.path.join(ep_dir, "script.txt"))
    raw_json = os.path.join(ep_dir, "voice_raw.json")
    raw_mp3 = os.path.join(ep_dir, "voice_raw.mp3")
    print(f"{len(words)} mots, {len(tts)} caractères envoyés au modèle {MODEL}")
    if not args.reuse:
        from concurrent.futures import ThreadPoolExecutor
        seeds = list(range(args.seed, args.seed + args.takes))
        with ThreadPoolExecutor(3) as ex:
            results = list(ex.map(lambda sd: tts_request(tts, sd), seeds))
        added = sum(p["sec"] for p in pauses)
        best = None
        for sd, d in zip(seeds, results):
            ends = d["alignment"]["character_end_times_seconds"]; starts = d["alignment"]["character_start_times_seconds"]
            est = ends[-1] - starts[next(i for i, c in enumerate(d["alignment"]["characters"]) if c.strip() and c != "[" )] + added
            print(f"  prise seed={sd}: ~{est:.1f} s")
            if best is None or abs(est - args.target) < abs(best[2] - args.target):
                best = (sd, d, est)
        sd, d, _ = best
        print(f"  -> prise retenue : seed={sd}")
        meta_seed = sd
        open(raw_mp3, "wb").write(base64.b64decode(d["audio_base64"]))
        json.dump({"text": tts, "alignment": d["alignment"], "seed": sd, "model": MODEL, "settings": SETTINGS}, open(raw_json, "w"), ensure_ascii=False)
    saved = json.load(open(raw_json))
    MODEL, SETTINGS = saved.get("model", MODEL), saved.get("settings", SETTINGS)
    assert saved["text"] == tts, "le script a changé depuis la génération : relancez sans --reuse"
    audio = decode(raw_mp3)
    # Début réel de la parole (énergie), indépendamment des balises de jeu qui décalent l'horodatage TTS.
    hop = 441
    env = np.array([np.sqrt(np.mean(audio[i:i + hop] ** 2)) for i in range(0, len(audio) - hop, hop)])
    onset = int(np.argmax(20 * np.log10(env + 1e-9) > -45)) * hop
    audio = audio[max(0, onset - int(0.06 * SR)):]

    fa = forced_alignment(audio, spk)
    chars = fa["characters"]
    if "".join(c["text"] for c in chars) != spk:
        sys.exit("alignement forcé : le texte renvoyé diffère du texte envoyé")
    for w in words:
        idx = [i for i in range(w["sa"], w["sb"]) if chars[i]["text"].strip()]
        w["start"], w["end"] = chars[idx[0]]["start"], chars[idx[-1]]["end"]
    print(f"alignement forcé : perte moyenne {fa.get('loss', 0):.3f}")

    # Insertion des silences dramatiques, au point le plus calme entre deux mots.
    # Les coupes se cherchent sur la ligne de temps d'ORIGINE (avant tout décalage), sinon chaque
    # silence glisse de la somme des pauses précédentes et tombe au milieu d'un mot.
    orig = [(w["start"], w["end"]) for w in words]
    fade = int(0.004 * SR)  # micro-fondus de 4 ms de part et d'autre de chaque coupe (aucun clic)
    shift_total = 0.0
    out, cursor = [], 0
    for p in sorted(pauses, key=lambda p: p["after"]):
        i = p["after"]
        if i + 1 >= len(words):
            continue
        g0, g1 = orig[i][1], orig[i + 1][0]
        a, b = int(g0 * SR), max(int(g0 * SR) + 1, int(g1 * SR))
        seg = audio[a:b]
        if len(seg) > 400:
            win = 256
            e = np.convolve(seg ** 2, np.ones(win) / win, mode="same")
            cut = a + int(np.argmin(e[win // 2: -win // 2 or None]) + win // 2)
        else:
            cut = (a + b) // 2
        seg_out = audio[cursor:cut].copy()
        if len(seg_out) > fade: seg_out[-fade:] *= np.linspace(1, 0, fade)
        if cursor > 0 and len(seg_out) > fade: seg_out[:fade] *= np.linspace(0, 1, fade)
        out.append(seg_out)
        n = int(p["sec"] * SR)
        out.append(np.zeros(n, dtype=np.float32))
        cursor = cut
        for w in words[i + 1:]:
            w["start"] += n / SR; w["end"] += n / SR
        shift_total += n / SR
    last = audio[cursor:].copy()
    if cursor > 0 and len(last) > fade: last[:fade] *= np.linspace(0, 1, fade)
    out.append(last)
    audio = np.concatenate(out)
    audio = np.concatenate([audio, np.zeros(int(0.15 * SR), dtype=np.float32)])
    peak = np.max(np.abs(audio))
    audio = audio / peak * 0.89 if peak > 0 else audio

    wav_path = os.path.join(pub, "voice.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    "-c:a", "pcm_s16le", wav_path], input=audio.astype(np.float32).tobytes(), check=True)
    dur = len(audio) / SR
    meta = {"duration": dur, "model": MODEL, "voice": "Florian", "settings": SETTINGS, "seed": saved.get("seed", args.seed),
            "pauses_added": shift_total,
            "words": [{"text": w["text"], "start": round(w["start"], 3), "end": round(w["end"], 3), "para": w["para"]} for w in words]}
    # ep001 garde son ancien emplacement ; les épisodes du moteur générique ont tout dans episodes/<slug>/
    words_path = os.path.join(ROOT, "src", "episodes", "ep001", "words.json") if args.episode == "ep001-mew" \
        else os.path.join(ep_dir, "words.json")
    json.dump(meta, open(words_path, "w"), ensure_ascii=False, indent=1)
    print(f"voix : {dur:.2f} s (dont {shift_total:.2f} s de silences ajoutés) -> {wav_path}")

    # Contrôle qualité : transcription Scribe et comparaison mot à mot.
    tr = scribe(wav_path)
    got, want = norm(tr.get("text", "")), norm(" ".join(w["text"] for w in words))
    import difflib
    sm = difflib.SequenceMatcher(a=want, b=got)
    diffs = [(op, want[i1:i2], got[j1:j2]) for op, i1, i2, j1, j2 in sm.get_opcodes() if op != "equal"]
    print(f"Scribe : similarité {sm.ratio():.3f}")
    for d in diffs:
        print("  ", d)
    json.dump({"transcript": tr.get("text"), "ratio": sm.ratio(), "diffs": diffs},
              open(os.path.join(ep_dir, "voice_qa.json"), "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()

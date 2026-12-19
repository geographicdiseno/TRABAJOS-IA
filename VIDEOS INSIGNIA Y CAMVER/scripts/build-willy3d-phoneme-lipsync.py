"""
Obtiene marcas de tiempo exactas por palabra (milisegundos) de willy3d-voice.mp3 usando
gemini-transcribe-1 (v1beta), las convierte en una pista precisa de fonemas/visemas del
español y genera una cadencia stop-motion profesional ("on twos", 15 fps limpios, cero
parpadeos de 1 frame) en src/config/willy3dTiming.ts.

Visemas (sólidos, sin mezclas fantasma):
  0 = CLOSED (silencio, P, B, M)
  1 = SMALL  (S, Z, C, T, D, N, L, R, F, V, I, Y)
  2 = ROUND  (O, U)
  3 = MID    (E, A átona)
  4 = WIDE   (A tónica / máxima apertura vocal)
"""
import base64
import json
import math
import re
import subprocess
import unicodedata
import wave
from pathlib import Path
import numpy as np
from google import genai

ROOT = Path(__file__).resolve().parent.parent
W3D = ROOT / "public" / "assets" / "willy3d"
WORDS_CACHE = W3D / "willy3d-words.json"
VOICE_MP3 = W3D / "willy3d-voice.mp3"
FFMPEG = str(ROOT / "node_modules" / "@remotion" / "compositor-win32-x64-msvc" / "ffmpeg.exe")

FPS = 30
SR = 44100


def parse_offset_sec(val) -> float:
    if val is None:
        return 0.0
    if isinstance(val, (int, float)):
        return float(val)
    s = str(val).strip()
    if s.endswith("s"):
        return float(s[:-1])
    return float(s)


def fetch_word_timestamps() -> list[dict]:
    if WORDS_CACHE.exists():
        data = json.loads(WORDS_CACHE.read_text(encoding="utf-8"))
        if data:
            print(f"[CACHE] Loaded {len(data)} word timestamps from {WORDS_CACHE.name}")
            return data

    client = genai.Client(http_options={"api_version": "v1beta"})
    mp3_bytes = VOICE_MP3.read_bytes()
    resp = client.interactions.create(
        model="gemini-transcribe-1",
        input=[
            {
                "type": "user_input",
                "content": [
                    {
                        "type": "audio",
                        "data": base64.b64encode(mp3_bytes).decode("ascii"),
                        "mime_type": "audio/mpeg",
                    }
                ],
            }
        ],
        generation_config={
            "transcription_config": {
                "mode": {
                    "type": "verbatim",
                    "timestamp_granularities": ["word"],
                }
            }
        },
    )

    words = []
    dumped = resp.model_dump(mode="json")

    def walk(obj):
        if isinstance(obj, dict):
            if obj.get("type") == "word_info":
                words.append(
                    {
                        "text": obj.get("text", ""),
                        "startSec": round(parse_offset_sec(obj.get("start_offset")), 3),
                        "endSec": round(parse_offset_sec(obj.get("end_offset")), 3),
                    }
                )
            for v in obj.values():
                walk(v)
        elif isinstance(obj, list):
            for item in obj:
                walk(item)

    walk(dumped)
    if not words:
        raise RuntimeError(f"No word_info found in response: {json.dumps(dumped)[:1000]}")

    WORDS_CACHE.write_text(json.dumps(words, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[TRANSCRIBE] Extracted {len(words)} words -> {WORDS_CACHE.name}")
    return words


def decode_mp3_mono(mp3_path: Path) -> np.ndarray:
    tmp_wav = W3D / ".tmp-phoneme-dec.wav"
    subprocess.run(
        [FFMPEG, "-y", "-v", "error", "-i", str(mp3_path), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(tmp_wav)],
        check=True,
    )
    with wave.open(str(tmp_wav), "rb") as wf:
        raw = wf.readframes(wf.getnframes())
    tmp_wav.unlink(missing_ok=True)
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def strip_accents(s: str) -> str:
    return "".join(ch for ch in unicodedata.normalize("NFD", s) if unicodedata.category(ch) != "Mn")


def word_to_viseme_sequence(word_raw: str) -> list[tuple[int, float]]:
    """
    Convierte una palabra española en una secuencia ponderada de (visema, peso_duracion):
      0=CLOSED (p/b/m), 1=SMALL (consonantes dentales/sibilantes/i), 2=ROUND (o/u), 3=MID (e/a), 4=WIDE (a fuerte)
    """
    w = word_raw.lower().strip()
    # Expand numbers if transcribed as digits ("2027")
    if "2027" in w:
        w = "dos mil veintisiete"
    w = re.sub(r"[^a-záéíóúüñ ]", "", w).strip()
    if not w:
        return [(0, 1.0)]

    # Words with strong stressed 'a' get WIDE (4) on their primary 'a'
    strong_a_words = {"gracias", "participar", "camver", "camber", "cámver", "esperamos", "pierdan", "insignia", "a"}
    w_plain = strip_accents(w)
    is_strong_a = any(tok in strong_a_words for tok in w_plain.split())

    seq: list[tuple[int, float]] = []
    i = 0
    while i < len(w):
        ch = w[i]
        ch_plain = strip_accents(ch)
        if ch == " ":
            seq.append((0, 0.5))
            i += 1
            continue
        # Handle digraphs
        nxt = strip_accents(w[i + 1]) if i + 1 < len(w) else ""
        if ch_plain == "q" and nxt == "u":
            seq.append((1, 0.5))
            i += 2
            continue
        if ch_plain in ("c", "l", "r") and nxt == ch_plain:
            seq.append((1, 0.6))
            i += 2
            continue
        if ch_plain == "h":
            i += 1
            continue

        # Bilabials: TRUE LIP CLOSURE!
        if ch_plain in ("p", "b", "m"):
            seq.append((0, 0.85))
        elif ch_plain == "v":
            # In Spanish, initial/post-nasal 'v' (like 'veintisiete', 'cámver') is bilabial [b] -> CLOSED!
            seq.append((0, 0.80))
        elif ch_plain == "a":
            # Stressed 'a' -> WIDE (4), otherwise MID (3)
            vis = 4 if (ch == "á" or is_strong_a) else 3
            seq.append((vis, 1.55))
        elif ch_plain == "e":
            seq.append((3, 1.35))
        elif ch_plain in ("o", "u"):
            seq.append((2, 1.45))
        elif ch_plain in ("i", "y"):
            seq.append((1, 1.05))
        else:
            # S, C, Z, T, D, N, L, R, G, K, J, F -> SMALL narrow consonant shape
            seq.append((1, 0.58))
        i += 1

    # Collapse consecutive identical visemes to avoid excessive clutter while summing duration
    collapsed: list[tuple[int, float]] = []
    for vis, wt in seq:
        if collapsed and collapsed[-1][0] == vis:
            collapsed[-1] = (vis, collapsed[-1][1] + wt * 0.7)
        else:
            collapsed.append((vis, wt))
    return collapsed or [(1, 1.0)]


def main() -> None:
    words = fetch_word_timestamps()
    print("\n--- WORD TIMESTAMPS ---")
    for w in words:
        print(f"  {w['startSec']:5.2f}s - {w['endSec']:5.2f}s : {w['text']}")

    mono = decode_mp3_mono(VOICE_MP3)
    voice_dur_sec = len(mono) / SR
    voice_frames = int(math.ceil(voice_dur_sec * FPS))

    # Frame RMS energy for silence gating & expressive accent curve
    spf = SR / FPS
    frame_rms = np.zeros(voice_frames, dtype=np.float32)
    for f in range(voice_frames):
        s0 = int(f * spf)
        s1 = min(len(mono), int((f + 1) * spf))
        seg = mono[s0:s1]
        frame_rms[f] = float(np.sqrt(np.mean(seg * seg))) if len(seg) > 0 else 0.0

    max_rms = float(np.max(frame_rms)) + 1e-6
    silence_thresh = max(0.014, max_rms * 0.045)

    # Lead-in greeting wave = 36f (1.20s), Farewell radiant smile + wave = 60f (2.00s)
    lead_frames = 36
    farewell_frames = 60
    scene1_frames = lead_frames + voice_frames + farewell_frames
    scene2_frames = 240
    scene3_frames = 135
    total_frames = scene1_frames + scene2_frames + scene3_frames

    # Build exact phoneme viseme array over voice_frames
    raw_vis = [0] * voice_frames
    for idx_w, w in enumerate(words):
        t0 = w["startSec"]
        t1 = w["endSec"]
        if t1 <= t0:
            t1 = t0 + 0.14
        # Slight look-ahead (-0.025s = ~1 frame early) because human lips anticipate audio!
        f0 = max(0, int(round((t0 - 0.025) * FPS)))
        f1 = min(voice_frames, max(f0 + 2, int(round(t1 * FPS))))

        # Trim trailing/leading silence inside long word boxes (e.g. "2027." includes the 0.8s pause before "Los"!)
        active_in_word = [f for f in range(f0, f1) if frame_rms[f] >= silence_thresh]
        if active_in_word:
            f0 = max(f0, active_in_word[0] - 1)
            f1 = min(f1, active_in_word[-1] + 2)
            f1 = max(f0 + 2, f1)

        seq = word_to_viseme_sequence(w["text"])
        total_wt = sum(wt for _, wt in seq)
        span = max(1, f1 - f0)
        cursor = 0.0
        for vis, wt in seq:
            s_start = f0 + int(round((cursor / total_wt) * span))
            cursor += wt
            s_end = f0 + int(round((cursor / total_wt) * span))
            # Guarantee bilabial closures (0) and strong vowels (2,4) get at least 2 frames when possible
            if s_end <= s_start:
                s_end = min(f1, s_start + 1)
            for f in range(max(0, s_start), min(voice_frames, s_end)):
                raw_vis[f] = vis

        # Force crisp 2-frame closure if there's a real pause (>= 0.14s) after this word
        if idx_w + 1 < len(words):
            gap = words[idx_w + 1]["startSec"] - t1
            if gap >= 0.12:
                for f in range(f1, min(voice_frames, int(round((words[idx_w + 1]["startSec"] - 0.025) * FPS)))):
                    raw_vis[f] = 0

    # Gate true audio silences cleanly to CLOSED (0)
    for f in range(voice_frames):
        if frame_rms[f] < silence_thresh:
            # Allow 1-frame visual anticipation right before vocal onset
            nxt_active = (f + 1 < voice_frames) and (frame_rms[f + 1] >= silence_thresh)
            if not nxt_active:
                raw_vis[f] = 0

    # Quantize to clean STOP-MOTION ON TWOS (15 fps): every odd frame copies its pair's dominant viseme
    # unless a bilabial closure (0) or peak vowel (4/2) needs to hold cleanly for 2 frames!
    # This eliminates ALL 1-frame jitter and gives genuine tactile Laika / Aardman stop-motion cadence!
    snapped = list(raw_vis)
    for f in range(0, voice_frames, 2):
        if f + 1 < voice_frames:
            a, b = snapped[f], snapped[f + 1]
            if a != b:
                # Prioritize crisp bilabial/silence closure (0) or strong distinctive vowels (4, 2) over generic small (1)
                if a == 0 or b == 0:
                    chosen = 0 if (frame_rms[f] < silence_thresh * 1.4 or frame_rms[f + 1] < silence_thresh * 1.4) else max(a, b)
                elif a in (4, 2):
                    chosen = a
                elif b in (4, 2):
                    chosen = b
                else:
                    chosen = max(a, b)
                snapped[f] = chosen
                snapped[f + 1] = chosen

    # Smooth expressive speech accent (0..1) for eyebrows & subtle lively breathing
    norm_e = np.clip(frame_rms / max(1e-6, float(np.percentile(frame_rms[frame_rms > silence_thresh], 92))), 0.0, 1.0)
    accent_k = np.array([0.08, 0.14, 0.20, 0.24, 0.18, 0.10, 0.06], dtype=np.float32)
    accent_sm = np.convolve(norm_e, accent_k, mode="same")
    accent_sm = np.clip(accent_sm / max(1e-6, float(np.max(accent_sm))), 0.0, 1.0)

    visemes_full = [0] * lead_frames + snapped
    accent_full = [0.0] * lead_frames + [round(float(v), 3) for v in accent_sm]

    # Distribution stats
    counts = {k: snapped.count(k) for k in range(5)}
    print(f"\n[VISEMES] Distribution over {voice_frames}f: 0(CLOSED)={counts[0]}, 1(SMALL)={counts[1]}, 2(ROUND)={counts[2]}, 3(MID)={counts[3]}, 4(WIDE)={counts[4]}")

    ts_path = ROOT / "src" / "config" / "willy3dTiming.ts"
    ts_lines = [
        "// Auto-generated by scripts/build-willy3d-phoneme-lipsync.py (gemini-transcribe-1 word timestamps)",
        f"export const WILLY3D_FPS = {FPS};",
        f"export const WILLY3D_VOICE_START_FRAME = {lead_frames};",
        f"export const WILLY3D_VOICE_DURATION_FRAMES = {voice_frames};",
        f"export const WILLY3D_FAREWELL_START_FRAME = {lead_frames + voice_frames};",
        f"export const WILLY3D_SCENE1_FRAMES = {scene1_frames};",
        f"export const WILLY3D_SCENE2_START_FRAME = {scene1_frames};",
        f"export const WILLY3D_SCENE2_FRAMES = {scene2_frames};",
        f"export const WILLY3D_SCENE3_START_FRAME = {scene1_frames + scene2_frames};",
        f"export const WILLY3D_SCENE3_FRAMES = {scene3_frames};",
        f"export const WILLY3D_TOTAL_FRAMES = {total_frames};",
        "",
        "/** Visemas sólidos por frame (on twos = 15fps stop-motion): 0=CLOSED(P/B/M), 1=SMALL(S/T/D/N/I), 2=ROUND(O/U), 3=MID(E/A), 4=WIDE(A fuerte) */",
        f"export const WILLY3D_PHONEME_VISEMES: readonly number[] = {json.dumps(visemes_full)};",
        "",
        "/** Curva suave de énfasis expresivo 0.00..1.00 para cejas */",
        f"export const WILLY3D_SPEECH_ACCENT: readonly number[] = {json.dumps(accent_full)};",
        "",
    ]
    ts_path.write_text("\n".join(ts_lines), encoding="utf-8")
    print(f"[OK] Updated {ts_path} (Total={total_frames}f / {total_frames/FPS:.2f}s)")


if __name__ == "__main__":
    main()

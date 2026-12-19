"""
Genera la voz tierna y varonil de Willy con Gemini 3.8 Flash TTS (Voice Design, v1beta),
calcula la envolvente exacta de lip-sync a 30 fps (0=cerrada, 1=media, 2=abierta) para cada frame,
y sintetiza SFX sutiles de desconexión webcam años 2000 y clics suaves de teclado retro.
"""
import base64
import hashlib
import json
import math
import os
import subprocess
import sys
import tempfile
import time
import wave
from pathlib import Path

import numpy as np
from google import genai

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(line_buffering=True)

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "assets" / "willy3d"
OUT_DIR.mkdir(parents=True, exist_ok=True)
CACHE_DIR = Path(tempfile.gettempdir()) / "camver-willy3d-tts-cache-v1"
CACHE_DIR.mkdir(parents=True, exist_ok=True)

FFMPEG = str(
    ROOT
    / "node_modules"
    / "@remotion"
    / "compositor-win32-x64-msvc"
    / "ffmpeg.exe"
)

FPS = 30
SR = 44100
TTS_MODEL = "gemini-3.8-flash-tts"
TTS_ALT_MODEL = "gemini-3.8-flash-lite-tts"

VOICE_PROFILE = {
    "display_name": "Willy Camver Tierno Varonil CL v1",
    "gender": "male",
    "language_code": "es-419",
    "prompt": (
        "Warm, tender, deeply affectionate yet unmistakably manly Latin American / Chilean young man "
        "in his late 20s with a rich gentle soft-baritone voice. Speaks with a genuine caring smile, "
        "heartwarming camp-brotherhood intimacy, calm expressive cadence, and crisp natural Spanish diction. "
        "Tender and comforting like a beloved animated-film friend thanking his community, yet clearly masculine, "
        "grounded, warm, and heartfelt—never cartoonish, never shouty, never robotic."
    ),
}

PHRASES = [
    {
        "id": "p1_gracias",
        "text": "Gracias a todos por participar en el concurso insignia dos mil veintisiete.",
        "style": (
            "Tender, heartfelt, warm smiling masculine voice greeting friends through a cozy webcam, "
            "grateful and sincere, gentle unhurried pace with clear loving emphasis on 'Gracias a todos' "
            "and 'dos mil veintisiete'."
        ),
        "pauseAfterSec": 0.28,
    },
    {
        "id": "p2_camver",
        "text": "Los esperamos en Cámver...",
        "style": (
            "Warm, inviting, affectionate manly tone brimming with hopeful camp excitement and a soft smile, "
            "saying 'Cámver' clearly and proudly."
        ),
        "pauseAfterSec": 0.20,
    },
    {
        "id": "p3_nopierdan",
        "text": "¡No se lo pierdan!",
        "style": (
            "Cheerful, warm, tender and encouraging closing invitation with a bright friendly smile and "
            "affectionate masculine warmth—inviting, never pushy."
        ),
        "pauseAfterSec": 0.0,
    },
]


def call_with_retry(fn, label: str, max_retries: int = 5):
    delay = 4.0
    for attempt in range(max_retries):
        try:
            return fn()
        except Exception as exc:
            msg = str(exc)
            if "per day" in msg.lower() or "daily" in msg.lower():
                raise
            is_transient = any(k in msg for k in ("429", "RESOURCE_EXHAUSTED", "503", "UNAVAILABLE", "Timeout", "timeout"))
            if not is_transient or attempt == max_retries - 1:
                raise
            print(f"[Retry {attempt+1}/{max_retries}] {label}: waiting {delay:.1f}s...", flush=True)
            time.sleep(delay)
            delay = min(25.0, delay * 1.6)


def ensure_voice(client: genai.Client) -> str:
    resp = call_with_retry(lambda: client.voices.list(type_=["prompted"], page_size=100), "voices.list")
    target = VOICE_PROFILE["display_name"]
    for v in resp.voices or []:
        if v.display_name == target:
            print(f"[VOICE] Reusing voice: {v.id} ({target})", flush=True)
            return v.id

    created = call_with_retry(
        lambda: client.voices.create(
            store=True,
            voice={
                "model": TTS_MODEL,
                "type": "prompted",
                "display_name": target,
                "gender": VOICE_PROFILE["gender"],
                "language_code": VOICE_PROFILE["language_code"],
                "prompted": {"input": VOICE_PROFILE["prompt"]},
            },
        ),
        "voices.create",
    )
    print(f"[VOICE] Created voice: {created.id} ({target})", flush=True)
    return created.id


def decode_wav_mono(wav_bytes: bytes, tag: str) -> np.ndarray:
    raw_wav = CACHE_DIR / f".tmp-{tag}.in.wav"
    res_wav = CACHE_DIR / f".tmp-{tag}.44k.wav"
    raw_wav.write_bytes(wav_bytes)
    subprocess.run(
        [FFMPEG, "-y", "-v", "error", "-i", str(raw_wav), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(res_wav)],
        check=True,
    )
    with wave.open(str(res_wav), "rb") as wf:
        raw = wf.readframes(wf.getnframes())
    raw_wav.unlink(missing_ok=True)
    res_wav.unlink(missing_ok=True)
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def trim_and_fade(x: np.ndarray, thresh: float = 0.008, pad_sec: float = 0.035, fade_sec: float = 0.015) -> np.ndarray:
    idx = np.where(np.abs(x) > thresh)[0]
    if len(idx) == 0:
        return x
    pad = int(pad_sec * SR)
    y = x[max(0, int(idx[0]) - pad) : min(len(x), int(idx[-1]) + pad)].copy()
    fn = min(int(fade_sec * SR), len(y) // 4)
    if fn > 1:
        t = np.linspace(0.0, math.pi * 0.5, fn, dtype=np.float32)
        y[:fn] *= np.sin(t)
        y[-fn:] *= np.cos(t)
    return y


def biquad_filter(x: np.ndarray, b0: float, b1: float, b2: float, a0: float, a1: float, a2: float) -> np.ndarray:
    b0, b1, b2 = b0 / a0, b1 / a0, b2 / a0
    a1, a2 = a1 / a0, a2 / a0
    n = len(x)
    nfft = 1 << (n - 1).bit_length()
    X = np.fft.rfft(x, n=nfft)
    w = 2.0 * math.pi * np.fft.rfftfreq(nfft)
    z1 = np.exp(-1j * w)
    z2 = np.exp(-2j * w)
    H = (b0 + b1 * z1 + b2 * z2) / (1.0 + a1 * z1 + a2 * z2)
    return np.fft.irfft(X * H, n=nfft)[:n].astype(np.float32)


def highpass(x: np.ndarray, fc: float, q: float = 0.707) -> np.ndarray:
    w0 = 2.0 * math.pi * fc / SR
    alpha = math.sin(w0) / (2.0 * q)
    cw = math.cos(w0)
    return biquad_filter(x, (1 + cw) / 2, -(1 + cw), (1 + cw) / 2, 1 + alpha, -2 * cw, 1 - alpha)


def peaking_eq(x: np.ndarray, fc: float, gain_db: float, q: float = 1.0) -> np.ndarray:
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * fc / SR
    alpha = math.sin(w0) / (2.0 * q)
    cw = math.cos(w0)
    return biquad_filter(x, 1 + alpha * A, -2 * cw, 1 - alpha * A, 1 + alpha / A, -2 * cw, 1 - alpha / A)


def synth_phrase(client: genai.Client, voice_id: str, item: dict) -> np.ndarray:
    sig = hashlib.sha1(f"{voice_id}|{item['text']}|{item['style']}".encode("utf-8")).hexdigest()[:12]
    cache_wav = CACHE_DIR / f"{item['id']}-{sig}.wav"
    if cache_wav.exists():
        print(f"  [cache] {item['id']}", flush=True)
        return trim_and_fade(decode_wav_mono(cache_wav.read_bytes(), item["id"]))

    def _run(model_name: str):
        return client.interactions.create(
            model=model_name,
            timeout=45.0,
            input=[
                {
                    "type": "user_input",
                    "content": [
                        {
                            "type": "text",
                            "text": item["text"],
                            "annotations": [{"type": "speech_metadata", "style": item["style"]}],
                        }
                    ],
                }
            ],
            response_format={"type": "audio"},
            generation_config={"speech_config": [{"voice": voice_id}]},
        )

    print(f"  [tts] {item['id']}: {item['text']}", flush=True)
    try:
        interaction = call_with_retry(lambda: _run(TTS_MODEL), item["id"])
    except Exception as exc:
        if "429" in str(exc) or "per day" in str(exc).lower():
            print(f"  [fallback] trying {TTS_ALT_MODEL}", flush=True)
            interaction = call_with_retry(lambda: _run(TTS_ALT_MODEL), item["id"] + "-alt")
        else:
            raise

    if not interaction.output_audio or not interaction.output_audio.data:
        raise RuntimeError(f"No audio returned for {item['id']}")

    wav_bytes = base64.b64decode(interaction.output_audio.data)
    cache_wav.write_bytes(wav_bytes)
    return trim_and_fade(decode_wav_mono(wav_bytes, item["id"]))


def master_warm_voice(mono: np.ndarray, active_mask: np.ndarray) -> np.ndarray:
    # Warm intimate chest presence (180Hz) + gentle vocal clarity (2.8kHz) + clean highpass (75Hz)
    y = highpass(mono, 75.0)
    y = peaking_eq(y, 190.0, 1.8, q=0.85)
    y = peaking_eq(y, 2850.0, 1.5, q=0.95)
    y = peaking_eq(y, 6800.0, 0.8, q=1.0)

    speech = y[active_mask] if np.any(active_mask) else y
    rms = float(np.sqrt(np.mean(speech * speech))) + 1e-6
    target_rms = 10.0 ** (-14.5 / 20.0)
    y = y * min(3.5, target_rms / rms)

    # Soft limiting
    thr, ceil = 0.74, 0.91
    hr = ceil - thr
    ay = np.abs(y)
    over = ay > thr
    if np.any(over):
        y[over] = np.sign(y[over]) * (thr + hr * np.tanh((ay[over] - thr) / hr))
    return np.clip(y, -ceil, ceil).astype(np.float32)


def compute_lipsync_states(mono: np.ndarray, lead_frames: int) -> list[int]:
    """
    Devuelve una lista de estados por frame (30 fps) para toda la voz (incluyendo lead-in inicial):
    0 = boca cerrada (sonrisa), 1 = boca semiabierta (hablando), 2 = boca abierta (énfasis vocálico).
    Usa ventana suavizada con histéresis para movimiento natural tipo stop-motion sin parpadeo nervioso.
    """
    spf = SR / FPS
    n_frames = int(math.ceil(len(mono) / spf))
    rms_vals = []
    for f in range(n_frames):
        s0 = int(f * spf)
        s1 = min(len(mono), int((f + 1) * spf))
        seg = mono[s0:s1]
        r = float(np.sqrt(np.mean(seg * seg))) if len(seg) > 0 else 0.0
        rms_vals.append(r)

    nonzero = [v for v in rms_vals if v > 0.015]
    p50 = float(np.percentile(nonzero, 45)) if nonzero else 0.08
    p80 = float(np.percentile(nonzero, 78)) if nonzero else 0.16

    states = [0] * lead_frames
    prev = 0
    for i, r in enumerate(rms_vals):
        # Smooth with immediate neighbors for stop-motion readability (hold ~2 frames)
        r_smooth = r
        if i > 0:
            r_smooth = 0.65 * r + 0.35 * rms_vals[i - 1]
        if r_smooth < 0.018:
            st = 0
        elif r_smooth >= p80:
            st = 2
        elif r_smooth >= max(0.032, p50 * 0.55):
            st = 1
        else:
            st = 1 if prev == 2 else 0
        states.append(st)
        prev = st

    # Quantize transitions slightly to ~15fps stop-motion cadence (hold odd frames gently where helpful)
    sm = list(states)
    for i in range(1, len(sm) - 1):
        if sm[i - 1] == sm[i + 1] and sm[i] != sm[i - 1]:
            sm[i] = sm[i - 1]
    return sm


def save_mp3_mono(mono: np.ndarray, out_mp3: Path) -> None:
    wav_tmp = OUT_DIR / f".tmp-{out_mp3.stem}.wav"
    stereo = np.column_stack([mono, mono])
    pcm = (np.clip(stereo, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(str(wav_tmp), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    subprocess.run(
        [FFMPEG, "-y", "-v", "error", "-i", str(wav_tmp), "-c:a", "libmp3lame", "-b:a", "192k", str(out_mp3)],
        check=True,
    )
    wav_tmp.unlink(missing_ok=True)


def synth_sfx() -> None:
    rng = np.random.default_rng(2027)

    # 1. Soft retro 2000s webcam click/chime when pulling out of webcam mode (0.6s)
    dur_cam = 0.55
    t = np.arange(int(SR * dur_cam), dtype=np.float32) / SR
    click = np.exp(-t * 160.0) * np.sin(2 * math.pi * 1450.0 * t) * 0.35
    chime1 = np.exp(-np.maximum(0.0, t - 0.04) * 14.0) * (t >= 0.04) * np.sin(2 * math.pi * 784.0 * t) * 0.28
    chime2 = np.exp(-np.maximum(0.0, t - 0.14) * 11.0) * (t >= 0.14) * np.sin(2 * math.pi * 1046.5 * t) * 0.24
    cam_sfx = (click + chime1 + chime2).astype(np.float32)
    cam_sfx /= max(1e-6, float(np.max(np.abs(cam_sfx))))
    save_mp3_mono(cam_sfx * 0.55, OUT_DIR / "sfx-webcam-out.mp3")

    # 2. Gentle warm retro beige keyboard typing clicks (8.5s, fading with distance)
    dur_kbd = 8.5
    n_kbd = int(SR * dur_kbd)
    kbd = np.zeros(n_kbd, dtype=np.float32)
    tk = 0.25
    while tk < dur_kbd - 0.8:
        idx = int(tk * SR)
        clen = int(0.030 * SR)
        if idx + clen < n_kbd:
            tt = np.arange(clen, dtype=np.float32) / SR
            noise = rng.normal(0, 1, clen).astype(np.float32)
            smooth = np.convolve(noise, np.ones(6, dtype=np.float32) / 6.0, mode="same")
            env_hit = np.exp(-tt * 230.0)
            env_body = np.exp(-tt * 105.0)
            f1 = rng.uniform(540.0, 860.0)
            f2 = rng.uniform(2200.0, 3100.0)
            key_snd = (
                0.55 * smooth * env_hit
                + 0.32 * np.sin(2 * math.pi * f1 * tt) * env_body
                + 0.13 * np.sin(2 * math.pi * f2 * tt) * env_hit
            )
            kbd[idx : idx + clen] += key_snd * rng.uniform(0.22, 0.38)
        tk += rng.uniform(0.22, 0.36) if rng.random() < 0.16 else rng.uniform(0.09, 0.17)

    fade_dist = np.linspace(1.0, 0.16, n_kbd, dtype=np.float32) ** 1.35
    kbd *= fade_dist
    kbd /= max(1e-6, float(np.max(np.abs(kbd))))
    save_mp3_mono(kbd * 0.45, OUT_DIR / "sfx-retro-keyboard.mp3")

    # 3. Warm storybook marimba sparkle for closing title ("Se viene nuestro campamento...")
    dur_end = 1.8
    te = np.arange(int(SR * dur_end), dtype=np.float32) / SR
    notes = [(0.00, 523.25), (0.11, 659.25), (0.22, 783.99), (0.34, 1046.50)]
    end_chime = np.zeros_like(te)
    for start, freq in notes:
        mask = te >= start
        dt = np.maximum(0.0, te - start)
        env = np.exp(-dt * 4.2) * (1.0 - np.exp(-dt * 140.0)) * mask
        # Warm marimba harmonic (fundamental + soft 4th harmonic mallet attack)
        tone = 0.80 * np.sin(2 * math.pi * freq * dt) + 0.20 * np.sin(2 * math.pi * (freq * 4.0) * dt) * np.exp(-dt * 24.0)
        end_chime += tone * env * 0.35
    end_chime /= max(1e-6, float(np.max(np.abs(end_chime))))
    save_mp3_mono(end_chime * 0.50, OUT_DIR / "sfx-title-marimba.mp3")
    print("[SFX] Generated webcam-out, retro-keyboard, and title-marimba SFX.", flush=True)


def main() -> None:
    client = genai.Client(http_options={"api_version": "v1beta", "timeout": 60_000})
    voice_id = ensure_voice(client)

    chunks = []
    masks = []
    phrase_timings = []
    cursor_sec = 0.0
    # Willy waves warmly for 1.1s (33 frames) before speaking his first word
    lead_sec = 1.10
    lead_frames = int(round(lead_sec * FPS))

    for p in PHRASES:
        wav = synth_phrase(client, voice_id, p)
        dur = len(wav) / SR
        phrase_timings.append(
            {
                "id": p["id"],
                "text": p["text"],
                "startSec": round(lead_sec + cursor_sec, 3),
                "endSec": round(lead_sec + cursor_sec + dur, 3),
            }
        )
        chunks.append(wav)
        masks.append(np.abs(wav) > 0.015)
        cursor_sec += dur
        if p["pauseAfterSec"] > 0:
            pause_n = int(round(p["pauseAfterSec"] * SR))
            chunks.append(np.zeros(pause_n, dtype=np.float32))
            masks.append(np.zeros(pause_n, dtype=bool))
            cursor_sec += p["pauseAfterSec"]

    voice_body = np.concatenate(chunks)
    active_mask = np.concatenate(masks)
    mastered = master_warm_voice(voice_body, active_mask)

    voice_mp3 = OUT_DIR / "willy3d-voice.mp3"
    save_mp3_mono(mastered, voice_mp3)

    voice_dur_sec = len(mastered) / SR
    voice_frames = int(math.ceil(voice_dur_sec * FPS))
    lipsync = compute_lipsync_states(mastered, lead_frames=lead_frames)

    # Scene durations (30fps):
    # Scene 1 (Webcam Greeting + Speech + Farewell Smile): lead_frames + voice_frames + 54 frames (1.8s warm farewell wave & smile)
    farewell_frames = 54
    scene1_frames = lead_frames + voice_frames + farewell_frames
    # Scene 2 (Pull out of CRT -> Medium desk typing -> Pull back to full room -> Hold): 240 frames (8.0s)
    scene2_frames = 240
    # Scene 3 (Full room gently settling + Closing Title "Se viene nuestro campamento..." + CAMVER 2027 + Logo): 135 frames (4.5s)
    scene3_frames = 135
    total_frames = scene1_frames + scene2_frames + scene3_frames

    meta = {
        "fps": FPS,
        "voiceStartFrame": lead_frames,
        "voiceDurationFrames": voice_frames,
        "voiceDurationSec": round(voice_dur_sec, 3),
        "farewellStartFrame": lead_frames + voice_frames,
        "scene1Frames": scene1_frames,
        "scene2StartFrame": scene1_frames,
        "scene2Frames": scene2_frames,
        "scene3StartFrame": scene1_frames + scene2_frames,
        "scene3Frames": scene3_frames,
        "totalFrames": total_frames,
        "totalSec": round(total_frames / FPS, 2),
        "phrases": phrase_timings,
        "lipSyncStates": lipsync,
    }

    meta_json = OUT_DIR / "willy3d-voice-meta.json"
    meta_json.write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")

    # Also write typed TypeScript config
    ts_path = ROOT / "src" / "config" / "willy3dTiming.ts"
    ts_lines = [
        "// Auto-generated by scripts/generate-willy3d-voice.py",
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
        "/** 0 = boca cerrada (sonrisa), 1 = semiabierta, 2 = abierta */",
        f"export const WILLY3D_LIPSYNC_STATES: readonly number[] = {json.dumps(lipsync)};",
        "",
    ]
    ts_path.write_text("\n".join(ts_lines), encoding="utf-8")

    synth_sfx()
    print(
        f"[DONE] Voice={voice_dur_sec:.2f}s ({voice_frames}f) | Scene1={scene1_frames}f | Total={total_frames}f ({total_frames/FPS:.2f}s)",
        flush=True,
    )


if __name__ == "__main__":
    main()

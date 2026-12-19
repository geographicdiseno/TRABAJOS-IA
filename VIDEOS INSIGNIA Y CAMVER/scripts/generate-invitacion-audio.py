import argparse
import base64
import glob
import hashlib
import json
import math
import os
import shutil
import subprocess
import tempfile
import time
import wave
from typing import Dict, List, Tuple

import numpy as np
from google import genai
from google.genai import types

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VO_DIR = os.path.join(ROOT, "public", "assets", "voiceover")
AUDIO_DIR = os.path.join(ROOT, "public", "assets", "audio")
TIMING_TS_PATH = os.path.join(ROOT, "src", "config", "invitacionTiming.ts")
BG_SOURCE_MP3 = os.path.join(AUDIO_DIR, "votaciones-fresh-bg.mp3")
BG_OUT_MP3 = os.path.join(AUDIO_DIR, "invitacion-summer-bg.mp3")
CACHE_DIR = os.path.join(tempfile.gettempdir(), "camver-invitacion-tts-cache-v1")

os.makedirs(VO_DIR, exist_ok=True)
os.makedirs(AUDIO_DIR, exist_ok=True)
os.makedirs(os.path.dirname(TIMING_TS_PATH), exist_ok=True)
os.makedirs(CACHE_DIR, exist_ok=True)

FPS = 30
SR = 44100
VOICE_DESIGN_MODEL = "gemini-3.8-flash-tts"
TTS_PRIMARY_MODEL = "gemini-3.8-flash-tts"
TTS_ALT_MODEL = "gemini-3.8-flash-lite-tts"

VOICE_PROFILE = {
    "display_name": "Camver Invitacion Joven Potente CL",
    "gender": "male",
    "language_code": "es-419",
    "prompt": (
        "Charismatic, super energetic, joyful Chilean young man in his early 20s with a powerful, "
        "magnetic, bright resonant voice. Speaks with infectious enthusiasm, genuine smile, dynamic "
        "vocal range, punchy upbeat rhythm, and crisp Latin American Spanish diction—like a beloved "
        "camp leader and youth festival host exciting his friends to join an awesome summer event. "
        "Warm, radiant, persuasive, never aggressive, never robotic."
    ),
}

SCENES = [
    {
        "id": "s1",
        "file": "invitacion-s1.mp3",
        "voiceDelayFrames": 8,
        "postPadFrames": 12,
        "minSceneFrames": 84,
        "phrases": [
            {
                "text": "¡Ey! ¡Ya puedes elegir la insignia oficial de nuestro próximo campamento de verano!",
                "style": (
                    "Explosive, radiant, smiling young male greeting his friends with contagious "
                    "summer energy, punchy upbeat cadence, crystal clear diction."
                ),
                "pauseAfterSec": 0.0,
                "dspEffect": "subtle_opening_slap",
            }
        ],
    },
    {
        "id": "s2",
        "file": "invitacion-s2.mp3",
        "voiceDelayFrames": 6,
        "postPadFrames": 18,
        "minSceneFrames": 255,
        "phrases": [
            {
                "text": "¡Mira todas las insignias que están en competencia!",
                "style": (
                    "Excited, bright, dynamic young host introducing the competing designs with "
                    "infectious curiosity and a big smile."
                ),
                "pauseAfterSec": 0.30,
            },
            {
                "text": "A mano, digitales y con I A...",
                "style": (
                    "Rhythmic, punchy, celebratory beat on each of the three categories, building "
                    "momentum with upbeat youth energy."
                ),
                "pauseAfterSec": 1.50,
            },
            {
                "text": "¡Todas geniales!",
                "style": (
                    "Joyful, emphatic, admiring punchline with bright vocal lift and genuine "
                    "enthusiasm on '¡Todas geniales!'."
                ),
                "pauseAfterSec": 0.0,
            },
        ],
    },
    {
        "id": "s3",
        "file": "invitacion-s3.mp3",
        "voiceDelayFrames": 6,
        "postPadFrames": 12,
        "minSceneFrames": 135,
        "phrases": [
            {
                "text": "¡Aprovecha! Quedan pocos días para que puedas elegir al ganador de nuestra insignia para campamento de verano.",
                "style": (
                    "Warm, cheerful, inviting young man—exciting and positive, never pushy or "
                    "aggressive—highlighting '¡Aprovecha!' and 'pocos días' with a bright smile."
                ),
                "pauseAfterSec": 0.18,
            },
            {
                "text": "También puedes seguir subiendo la tuya, ¡no te quedes fuera!",
                "style": (
                    "Friendly, encouraging, close companionable tone inviting creators to join in "
                    "with an upbeat finish on '¡no te quedes fuera!'."
                ),
                "pauseAfterSec": 0.0,
            },
        ],
    },
    {
        "id": "s4",
        "file": "invitacion-s4.mp3",
        "voiceDelayFrames": 6,
        "postPadFrames": 20,
        "minSceneFrames": 96,
        "phrases": [
            {
                "text": "Porque la aventura ya empezó...",
                "style": (
                    "Rising excitement, warm cinematic anticipation building right into the big reveal."
                ),
                "pauseAfterSec": 0.14,
            },
            {
                "text": "¡Se viene Cámver dos mil veintisiete!",
                "style": (
                    "Powerful, radiant, stadium-host youthful climax announcing 'Cámver dos mil "
                    "veintisiete' with thrilling energy and pride."
                ),
                "pauseAfterSec": 0.0,
                "dspEffect": "hero_slapback",
            },
        ],
    },
    {
        "id": "s5",
        "file": "invitacion-s5.mp3",
        "voiceDelayFrames": 8,
        "postPadFrames": 36,
        "minSceneFrames": 145,
        "phrases": [
            {
                "text": "¡Ingresa ahora a nuestra página, sube la tuya, elige tu favorita y sé parte de esta historia!",
                "style": (
                    "Magnetic, bright, fast-paced yet super clear closing invitation, emphasizing "
                    "'sube la tuya' and 'elige tu favorita' with high youthful enthusiasm."
                ),
                "pauseAfterSec": 0.22,
            },
            {
                "text": "¡Te esperamos!",
                "style": (
                    "Warm, powerful, smiling final sign-off with heartfelt camp camaraderie."
                ),
                "pauseAfterSec": 0.0,
            },
        ],
    },
]

_ACTIVE_MODEL = TTS_PRIMARY_MODEL


def find_tool(name: str) -> str:
    t = shutil.which(name)
    if t:
        return t
    matches = glob.glob(
        os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", f"{name}*"),
        recursive=True,
    )
    for m in matches:
        if m.lower().endswith(".exe"):
            return m
    raise RuntimeError(f"No se encontró {name} en PATH ni en node_modules/@remotion.")


def call_with_retry(fn, label: str, max_retries: int = 6):
    delay = 5.0
    for attempt in range(max_retries):
        try:
            return fn()
        except Exception as exc:
            msg = str(exc)
            if "per day" in msg.lower() or "daily" in msg.lower():
                raise
            is_transient = any(
                k in msg
                for k in (
                    "429",
                    "RESOURCE_EXHAUSTED",
                    "503",
                    "UNAVAILABLE",
                    "timeout",
                    "Timeout",
                    "TimedOut",
                    "ReadTimeout",
                )
            )
            if not is_transient or attempt == max_retries - 1:
                raise
            print(
                f"[Retry {attempt + 1}/{max_retries}] {label}: esperando {delay:.1f}s ({exc.__class__.__name__})",
                flush=True,
            )
            time.sleep(delay)
            delay = min(35.0, delay * 1.65)


def ensure_voice(client: genai.Client) -> str:
    resp = call_with_retry(
        lambda: client.voices.list(type_=["prompted"], page_size=100),
        "voices.list",
    )
    target_name = VOICE_PROFILE["display_name"]
    for v in resp.voices or []:
        if v.display_name == target_name:
            print(f"Voz reutilizada: {v.id} ({target_name})", flush=True)
            return v.id

    created = call_with_retry(
        lambda: client.voices.create(
            store=True,
            voice={
                "model": VOICE_DESIGN_MODEL,
                "type": "prompted",
                "display_name": target_name,
                "gender": VOICE_PROFILE["gender"],
                "language_code": VOICE_PROFILE["language_code"],
                "prompted": {"input": VOICE_PROFILE["prompt"]},
            },
        ),
        "voices.create",
    )
    print(f"Voz creada: {created.id} ({target_name})", flush=True)
    return created.id


def decode_wav_to_mono_float(ffmpeg_bin: str, wav_bytes: bytes, tag: str) -> np.ndarray:
    raw_wav = os.path.join(CACHE_DIR, f".tmp-{tag}.in.wav")
    resamp_wav = os.path.join(CACHE_DIR, f".tmp-{tag}.44k.wav")
    with open(raw_wav, "wb") as f:
        f.write(wav_bytes)
    subprocess.run(
        [
            ffmpeg_bin,
            "-y",
            "-v",
            "error",
            "-i",
            raw_wav,
            "-ac",
            "1",
            "-ar",
            str(SR),
            "-c:a",
            "pcm_s16le",
            resamp_wav,
        ],
        check=True,
    )
    with wave.open(resamp_wav, "rb") as w:
        raw = w.readframes(w.getnframes())
    os.remove(raw_wav)
    os.remove(resamp_wav)
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def trim_and_fade_phrase(
    x: np.ndarray,
    thresh: float = 0.008,
    pad_sec: float = 0.032,
    fade_sec: float = 0.012,
) -> np.ndarray:
    idx = np.where(np.abs(x) > thresh)[0]
    if len(idx) == 0:
        return x
    pad = int(pad_sec * SR)
    y = x[max(0, int(idx[0]) - pad) : min(len(x), int(idx[-1]) + pad)].copy()
    fade_n = min(int(fade_sec * SR), len(y) // 4)
    if fade_n > 1:
        t = np.linspace(0.0, math.pi * 0.5, fade_n, dtype=np.float32)
        y[:fade_n] *= np.sin(t) ** 2
        y[-fade_n:] *= np.cos(t) ** 2
    return y


def biquad_filter(
    x: np.ndarray,
    b0: float,
    b1: float,
    b2: float,
    a0: float,
    a1: float,
    a2: float,
) -> np.ndarray:
    b0, b1, b2, a1, a2 = b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0
    n = len(x)
    nfft = 1 << int(math.ceil(math.log2(max(256, n + 2048))))
    X = np.fft.rfft(x, n=nfft)
    w = 2.0 * math.pi * np.fft.rfftfreq(nfft, d=1.0)
    z1 = np.exp(-1j * w)
    z2 = np.exp(-2j * w)
    H = (b0 + b1 * z1 + b2 * z2) / (1.0 + a1 * z1 + a2 * z2)
    return np.fft.irfft(X * H, n=nfft)[:n].astype(np.float32)


def highpass(x: np.ndarray, fc: float, q: float = 0.707) -> np.ndarray:
    w0 = 2.0 * math.pi * fc / SR
    alpha = math.sin(w0) / (2.0 * q)
    cw = math.cos(w0)
    return biquad_filter(x, (1 + cw) / 2, -(1 + cw), (1 + cw) / 2, 1 + alpha, -2 * cw, 1 - alpha)


def lowpass(x: np.ndarray, fc: float, q: float = 0.707) -> np.ndarray:
    w0 = 2.0 * math.pi * fc / SR
    alpha = math.sin(w0) / (2.0 * q)
    cw = math.cos(w0)
    return biquad_filter(x, (1 - cw) / 2, 1 - cw, (1 - cw) / 2, 1 + alpha, -2 * cw, 1 - alpha)


def bandpass(x: np.ndarray, f_low: float, f_high: float) -> np.ndarray:
    return lowpass(highpass(x, f_low), f_high)


def peaking_eq(x: np.ndarray, fc: float, gain_db: float, q: float = 1.0) -> np.ndarray:
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * fc / SR
    alpha = math.sin(w0) / (2.0 * q)
    cw = math.cos(w0)
    return biquad_filter(
        x,
        1 + alpha * A,
        -2 * cw,
        1 - alpha * A,
        1 + alpha / A,
        -2 * cw,
        1 - alpha / A,
    )


def apply_stereo_slapback(mono: np.ndarray, mode: str) -> np.ndarray:
    """Añade eco slapback estéreo filtrado y limpio sobre el remate o apertura sin embarrar la dicción."""
    if mode == "hero_slapback":
        wet = bandpass(mono, 700.0, 3200.0)
        t1 = int(0.145 * SR)
        t2 = int(0.290 * SR)
        g1 = 10.0 ** (-13.0 / 20.0)
        g2 = 10.0 ** (-20.0 / 20.0)
        tail = t2 + int(0.18 * SR)
        out = np.zeros((len(mono) + tail, 2), dtype=np.float32)
        out[: len(mono), 0] = mono
        out[: len(mono), 1] = mono
        out[t1 : t1 + len(wet), 0] += wet * g1 * 0.90
        out[t1 : t1 + len(wet), 1] += wet * g1 * 0.45
        out[t2 : t2 + len(wet), 0] += wet * g2 * 0.40
        out[t2 : t2 + len(wet), 1] += wet * g2 * 0.95
        # Suave fade out de cola
        fade_n = int(0.12 * SR)
        out[-fade_n:, :] *= np.linspace(1.0, 0.0, fade_n, dtype=np.float32)[:, None]
        return out

    if mode == "subtle_opening_slap":
        # Solo aplica al primer ~0.55s para realzar el ataque "¡Ey!"
        attack_len = min(len(mono), int(0.55 * SR))
        wet = bandpass(mono[:attack_len], 850.0, 3000.0)
        env = np.ones(attack_len, dtype=np.float32)
        fade_a = min(attack_len, int(0.20 * SR))
        env[-fade_a:] = np.linspace(1.0, 0.0, fade_a, dtype=np.float32)
        wet *= env
        t1 = int(0.115 * SR)
        g1 = 10.0 ** (-17.5 / 20.0)
        out = np.column_stack([mono, mono]).astype(np.float32)
        end_idx = min(len(mono), t1 + len(wet))
        slice_len = end_idx - t1
        if slice_len > 0:
            out[t1:end_idx, 0] += wet[:slice_len] * g1 * 0.55
            out[t1:end_idx, 1] += wet[:slice_len] * g1 * 0.85
        return out

    return np.column_stack([mono, mono]).astype(np.float32)


def synth_phrase(
    client: genai.Client,
    ffmpeg_bin: str,
    voice_id: str,
    text: str,
    style: str,
    tag: str,
    use_cache: bool = True,
) -> np.ndarray:
    global _ACTIVE_MODEL
    effective_model = _ACTIVE_MODEL or TTS_PRIMARY_MODEL
    sig = hashlib.sha1(f"{voice_id}|{text}|{style}".encode("utf-8")).hexdigest()[:12]
    cache_wav = os.path.join(CACHE_DIR, f"{tag}-{sig}.wav")

    if use_cache and os.path.exists(cache_wav):
        with open(cache_wav, "rb") as f:
            wav_bytes = f.read()
        print(f"  [cache] {tag}", flush=True)
        return trim_and_fade_phrase(decode_wav_to_mono_float(ffmpeg_bin, wav_bytes, tag))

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
                            "text": text,
                            "annotations": [{"type": "speech_metadata", "style": style}],
                        }
                    ],
                }
            ],
            response_format={"type": "audio"},
            generation_config={"speech_config": [{"voice": voice_id}]},
        )

    print(f"  [tts:{effective_model}] {tag}: {text}", flush=True)
    try:
        interaction = call_with_retry(lambda: _run(effective_model), f"tts({tag})")
    except Exception as exc:
        alt = TTS_ALT_MODEL if effective_model == TTS_PRIMARY_MODEL else TTS_PRIMARY_MODEL
        if "per day" in str(exc).lower() or "429" in str(exc):
            print(f"  [fallback] {effective_model} sin cuota -> intentando {alt}", flush=True)
            _ACTIVE_MODEL = alt
            interaction = call_with_retry(lambda: _run(alt), f"tts-alt({tag})")
        else:
            raise

    if not interaction.output_audio or not interaction.output_audio.data:
        raise RuntimeError(f"Sin audio en respuesta TTS para {tag}")

    wav_bytes = base64.b64decode(interaction.output_audio.data)
    with open(cache_wav, "wb") as f:
        f.write(wav_bytes)
    return trim_and_fade_phrase(decode_wav_to_mono_float(ffmpeg_bin, wav_bytes, tag))


def master_studio_voice_stereo(stereo: np.ndarray, active_mask: np.ndarray) -> Tuple[np.ndarray, float, float]:
    ch_out = []
    for c in range(2):
        y = highpass(stereo[:, c].astype(np.float32), 80.0)
        y = peaking_eq(y, 3000.0, 1.8, q=0.9)
        y = peaking_eq(y, 7500.0, 1.2, q=1.0)
        ch_out.append(y)
    y = np.column_stack(ch_out).astype(np.float32)

    mono_ref = 0.5 * (y[:, 0] + y[:, 1])
    speech_samples = mono_ref[active_mask] if np.any(active_mask) else mono_ref
    rms = float(np.sqrt(np.mean(speech_samples * speech_samples))) + 1e-6
    target_rms = 10.0 ** (-14.5 / 20.0)
    gain = min(3.4, target_rms / rms)
    y = y * gain

    threshold = 0.72
    ceiling = 0.90
    headroom = ceiling - threshold
    abs_y = np.abs(y)
    over = abs_y > threshold
    if np.any(over):
        sign = np.sign(y[over])
        y[over] = sign * (threshold + headroom * np.tanh((abs_y[over] - threshold) / headroom))
    y = np.clip(y, -ceiling, ceiling)

    final_mono = 0.5 * (y[:, 0] + y[:, 1])
    final_speech = final_mono[active_mask] if np.any(active_mask) else final_mono
    rms_db = 20.0 * math.log10(max(1e-6, float(np.sqrt(np.mean(final_speech * final_speech)))))
    peak_db = 20.0 * math.log10(max(1e-6, float(np.max(np.abs(y)))))
    return y, rms_db, peak_db


def save_mp3(ffmpeg_bin: str, audio: np.ndarray, out_mp3: str, bitrate: str = "192k") -> None:
    if audio.ndim == 1:
        audio = np.column_stack([audio, audio])
    pcm = np.clip(np.round(audio * 32767.0), -32767, 32767).astype(np.int16)
    wav_tmp = out_mp3 + ".tmp.wav"
    with wave.open(wav_tmp, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    subprocess.run(
        [ffmpeg_bin, "-y", "-v", "error", "-i", wav_tmp, "-c:a", "libmp3lame", "-b:a", bitrate, out_mp3],
        check=True,
    )
    os.remove(wav_tmp)


def probe_duration(ffprobe_bin: str, mp3_path: str) -> float:
    p = subprocess.run(
        [ffprobe_bin, "-v", "error", "-show_entries", "format=duration", "-of", "json", mp3_path],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(json.loads(p.stdout)["format"]["duration"])


def detect_speech_windows(stereo: np.ndarray, scene_from: int, delay_frames: int) -> List[List[float]]:
    mono = 0.5 * (stereo[:, 0] + stereo[:, 1])
    win = int(0.02 * SR)  # 20ms bins
    n_bins = len(mono) // win
    if n_bins == 0:
        return []
    bins = np.sqrt(np.mean(mono[: n_bins * win].reshape(n_bins, win) ** 2, axis=1))
    active = bins > 0.018

    # Merge gaps < 240ms (12 bins)
    gap_bins = 12
    idx = 0
    while idx < len(active):
        if active[idx]:
            end = idx
            while end + 1 < len(active) and active[end + 1]:
                end += 1
            next_on = end + 1
            while next_on < len(active) and not active[next_on] and (next_on - end) <= gap_bins:
                next_on += 1
            if next_on < len(active) and active[next_on]:
                active[end + 1 : next_on] = True
                continue
            idx = end + 1
        else:
            idx += 1

    windows: List[List[float]] = []
    i = 0
    while i < len(active):
        if active[i]:
            j = i
            while j + 1 < len(active) and active[j + 1]:
                j += 1
            start_f = scene_from + delay_frames + round((i * 0.02) * FPS, 1)
            end_f = scene_from + delay_frames + round(((j + 1) * 0.02) * FPS, 1)
            windows.append([start_f, end_f])
            i = j + 1
        else:
            i += 1
    return windows


def synth_typewriter_sfx(ffmpeg_bin: str) -> None:
    rng = np.random.default_rng(2027)
    # 4 subtle mechanical typewriter key variations
    for k in range(1, 5):
        dur = 0.095
        n = int(dur * SR)
        t = np.arange(n, dtype=np.float32) / SR

        # Metallic strike transient
        noise = rng.standard_normal(n).astype(np.float32)
        click_hi = bandpass(noise, 2100.0 + k * 140.0, 5600.0 + k * 180.0) * np.exp(-t / 0.0085)
        # Body/chassis mechanical thud
        f_body = 250.0 + k * 24.0
        body = np.sin(2.0 * math.pi * f_body * t * np.exp(-t * 4.0)) * np.exp(-t / 0.014)
        # Paper platen snap
        snap = bandpass(noise, 6200.0, 10500.0) * np.exp(-t / 0.0045)
        # Secondary faint lever rebound at ~22ms
        reb_idx = int(0.021 * SR)
        rebound = np.zeros(n, dtype=np.float32)
        rebound[reb_idx:] = bandpass(noise[:-reb_idx], 1600.0, 3800.0) * np.exp(-t[:-reb_idx] / 0.007) * 0.25

        sig = click_hi * 0.95 + body * 0.34 + snap * 0.45 + rebound
        sig = sig / (float(np.max(np.abs(sig))) + 1e-6) * 0.68
        # Slight stereo pan variation for realism
        pan = 0.46 + (k % 3) * 0.04
        stereo = np.column_stack([sig * (1.0 - pan + 0.5), sig * (pan + 0.5)]).astype(np.float32)
        stereo = np.clip(stereo, -0.78, 0.78)
        save_mp3(ffmpeg_bin, stereo, os.path.join(AUDIO_DIR, f"sfx-type-{k}.mp3"))

    # Carriage return ding + crisp slide
    dur_d = 0.68
    n_d = int(dur_d * SR)
    td = np.arange(n_d, dtype=np.float32) / SR
    noise_d = rng.standard_normal(n_d).astype(np.float32)
    slide = bandpass(noise_d, 900.0, 2800.0) * np.exp(-td / 0.045) * 0.22
    bell_start = int(0.035 * SR)
    tb = np.maximum(0.0, td - 0.035)
    bell_mask = (td >= 0.035).astype(np.float32)
    bell = (
        np.sin(2.0 * math.pi * 2480.0 * tb) * np.exp(-tb / 0.22) * 0.58
        + np.sin(2.0 * math.pi * 4968.0 * tb) * np.exp(-tb / 0.13) * 0.28
        + np.sin(2.0 * math.pi * 6220.0 * tb) * np.exp(-tb / 0.08) * 0.14
    ) * bell_mask
    ding = slide + bell
    ding = ding / (float(np.max(np.abs(ding))) + 1e-6) * 0.72
    save_mp3(ffmpeg_bin, np.column_stack([ding * 0.96, ding]), os.path.join(AUDIO_DIR, "sfx-carriage-ding.mp3"))

    # Bright transition whoosh
    dur_w = 0.28
    n_w = int(dur_w * SR)
    tw = np.arange(n_w, dtype=np.float32) / SR
    env_w = np.sin(math.pi * tw / dur_w) ** 1.7
    nw = bandpass(rng.standard_normal(n_w).astype(np.float32), 450.0, 4200.0) * env_w
    nw = nw / (float(np.max(np.abs(nw))) + 1e-6) * 0.52
    save_mp3(ffmpeg_bin, np.column_stack([nw * 0.92, nw]), os.path.join(AUDIO_DIR, "sfx-whoosh-bright.mp3"))

    # Pop + bright chime for Willy & CTA reveal
    dur_p = 0.36
    n_p = int(dur_p * SR)
    tp = np.arange(n_p, dtype=np.float32) / SR
    f_pop = 260.0 + 460.0 * np.exp(-tp / 0.025)
    pop = np.sin(2.0 * math.pi * np.cumsum(f_pop) / SR) * np.exp(-tp / 0.035) * 0.60
    chime = (
        np.sin(2.0 * math.pi * 1318.5 * tp) * np.exp(-tp / 0.12) * 0.32
        + np.sin(2.0 * math.pi * 1975.5 * tp) * np.exp(-tp / 0.11) * 0.22
    )
    cta_sfx = pop + chime
    cta_sfx = cta_sfx / (float(np.max(np.abs(cta_sfx))) + 1e-6) * 0.65
    save_mp3(ffmpeg_bin, np.column_stack([cta_sfx, cta_sfx * 0.96]), os.path.join(AUDIO_DIR, "sfx-pop-cta.mp3"))
    print("SFX generados: sfx-type-1..4.mp3, sfx-carriage-ding.mp3, sfx-whoosh-bright.mp3, sfx-pop-cta.mp3", flush=True)


def prepare_summer_music(ffmpeg_bin: str, total_seconds: float) -> None:
    if not os.path.exists(BG_SOURCE_MP3):
        raise RuntimeError(f"No se encontró música base: {BG_SOURCE_MP3}")
    # Slice from 12.14s (Drop 1 tropical de Ikson - Fresh) into WAV, apply smooth NumPy fades, encode MP3
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_wav = tmp.name
    try:
        subprocess.run(
            [
                ffmpeg_bin,
                "-y",
                "-v",
                "error",
                "-ss",
                "12.14",
                "-t",
                f"{total_seconds:.3f}",
                "-i",
                BG_SOURCE_MP3,
                "-ac",
                "2",
                "-ar",
                str(SR),
                "-c:a",
                "pcm_s16le",
                tmp_wav,
            ],
            check=True,
        )
        with wave.open(tmp_wav, "rb") as w:
            raw = w.readframes(w.getnframes())
    finally:
        if os.path.exists(tmp_wav):
            os.remove(tmp_wav)

    stereo = (np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0).reshape(-1, 2).copy()
    target_n = int(round(total_seconds * SR))
    if len(stereo) < target_n:
        pad = np.zeros((target_n - len(stereo), 2), dtype=np.float32)
        stereo = np.vstack([stereo, pad])
    else:
        stereo = stereo[:target_n]

    in_n = min(len(stereo) // 4, int(round(0.35 * SR)))
    out_n = min(len(stereo) // 3, int(round(1.25 * SR)))
    if in_n > 1:
        t_in = np.linspace(0.0, math.pi * 0.5, in_n, dtype=np.float32)[:, None]
        stereo[:in_n] *= np.sin(t_in) ** 2
    if out_n > 1:
        t_out = np.linspace(0.0, math.pi * 0.5, out_n, dtype=np.float32)[:, None]
        stereo[-out_n:] *= np.cos(t_out) ** 2

    save_mp3(ffmpeg_bin, stereo, BG_OUT_MP3)
    print(f"Música veraniega generada: {BG_OUT_MP3} ({total_seconds:.2f}s)", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--scenes", nargs="*", default=None)
    parser.add_argument("--model", default=TTS_PRIMARY_MODEL, choices=[TTS_PRIMARY_MODEL, TTS_ALT_MODEL])
    parser.add_argument("--no-cache", action="store_true")
    args = parser.parse_args()

    global _ACTIVE_MODEL
    _ACTIVE_MODEL = args.model
    target_scenes = set(args.scenes) if args.scenes else None

    ffmpeg_bin = find_tool("ffmpeg")
    ffprobe_bin = find_tool("ffprobe")
    client = genai.Client(
        http_options=types.HttpOptions(
            api_version="v1beta",
            timeout=45000,
            retry_options=types.HttpRetryOptions(attempts=1),
        )
    )

    voice_id = ensure_voice(client)
    synth_typewriter_sfx(ffmpeg_bin)

    scene_records: Dict[str, dict] = {}
    speech_blocks: List[List[float]] = []
    cursor_frame = 0

    for sc in SCENES:
        sid = sc["id"]
        out_mp3 = os.path.join(VO_DIR, sc["file"])
        delay = sc["voiceDelayFrames"]
        pad = sc["postPadFrames"]
        min_frames = sc["minSceneFrames"]
        meta_cache = os.path.join(CACHE_DIR, f"{sid}-phrases-meta.json")

        should_synth = (
            target_scenes is None
            or sid in target_scenes
            or not os.path.exists(out_mp3)
            or not os.path.exists(meta_cache)
        )
        if should_synth:
            print(f"Generando {sid} ({sc['file']})...", flush=True)
            chunks_stereo: List[np.ndarray] = []
            mask_chunks: List[np.ndarray] = []
            phrase_frames: List[dict] = []
            sample_cursor = 0

            for idx, ph in enumerate(sc["phrases"]):
                x_mono = synth_phrase(
                    client,
                    ffmpeg_bin,
                    voice_id,
                    ph["text"],
                    ph["style"],
                    f"{sid}-p{idx}",
                    use_cache=not args.no_cache,
                )
                ph_rms = float(np.sqrt(np.mean(x_mono * x_mono))) + 1e-6
                x_mono = x_mono * min(2.2, (10.0 ** (-15.5 / 20.0)) / ph_rms)

                dsp_effect = ph.get("dspEffect")
                if dsp_effect:
                    x_st = apply_stereo_slapback(x_mono, dsp_effect)
                else:
                    x_st = np.column_stack([x_mono, x_mono]).astype(np.float32)

                start_sec = sample_cursor / SR
                end_sec = (sample_cursor + len(x_st)) / SR
                phrase_frames.append(
                    {
                        "startFrame": delay + int(round(start_sec * FPS)),
                        "endFrame": delay + int(round(end_sec * FPS)),
                    }
                )
                chunks_stereo.append(x_st)
                # Mask only active dry speech length
                active_part = np.zeros(len(x_st), dtype=bool)
                active_part[: len(x_mono)] = True
                mask_chunks.append(active_part)
                sample_cursor += len(x_st)

                pause_n = int(round(ph["pauseAfterSec"] * SR))
                if pause_n > 0:
                    chunks_stereo.append(np.zeros((pause_n, 2), dtype=np.float32))
                    mask_chunks.append(np.zeros(pause_n, dtype=bool))
                    sample_cursor += pause_n

                time.sleep(0.20)

            full_stereo = np.vstack(chunks_stereo)
            active_mask = np.concatenate(mask_chunks)
            mastered, rms_db, peak_db = master_studio_voice_stereo(full_stereo, active_mask)
            save_mp3(ffmpeg_bin, mastered, out_mp3)
            scene_windows = detect_speech_windows(mastered, 0, delay)
            with open(meta_cache, "w", encoding="utf-8") as mf:
                json.dump(
                    {
                        "phrases": phrase_frames,
                        "localWindows": scene_windows,
                        "rms_db": round(rms_db, 2),
                        "peak_db": round(peak_db, 2),
                    },
                    mf,
                )
        else:
            with open(meta_cache, "r", encoding="utf-8") as mf:
                meta = json.load(mf)
            phrase_frames = meta["phrases"]
            scene_windows = meta.get("localWindows", [])
            rms_db = meta["rms_db"]
            peak_db = meta["peak_db"]

        dur = probe_duration(ffprobe_bin, out_mp3)
        audio_frames = math.ceil(dur * FPS)
        scene_dur = max(min_frames, delay + audio_frames + pad)

        for w_start, w_end in scene_windows:
            speech_blocks.append([round(cursor_frame + w_start, 1), round(cursor_frame + w_end, 1)])

        scene_records[sid] = {
            "from": cursor_frame,
            "dur": scene_dur,
            "voiceDelay": delay,
            "audioSeconds": round(dur, 3),
            "audioFrames": audio_frames,
            "phrases": phrase_frames,
        }
        print(
            f"{sc['file']}: {dur:.2f}s ({audio_frames}f) | scene=[{cursor_frame}, +{scene_dur}f] "
            f"| rms={rms_db:.1f} dBFS | peak={peak_db:.1f} dBFS | phrases={phrase_frames}",
            flush=True,
        )
        cursor_frame += scene_dur

    total_frames = cursor_frame
    prepare_summer_music(ffmpeg_bin, total_frames / FPS)

    # Calculate flash timing for 15 badges inside s2
    s2_dur = scene_records["s2"]["dur"]
    flash_start = 10
    flash_frames_per_badge = max(14, (s2_dur - flash_start - 14) // 15)

    print(
        f"TOTAL_FRAMES = {total_frames} ({total_frames / FPS:.2f}s @ {FPS}fps) | "
        f"FLASH = start:{flash_start}, perBadge:{flash_frames_per_badge}f",
        flush=True,
    )

    ts_lines = [
        "// Generado automáticamente por scripts/generate-invitacion-audio.py",
        f"export const INVITACION_FPS = {FPS} as const;",
        f"export const INVITACION_TOTAL_FRAMES = {total_frames} as const;",
        "",
        "export const INVITACION_TIMING = {",
    ]
    for sid, rec in scene_records.items():
        key = sid.upper()
        ts_lines.append(f"  {key}_FROM: {rec['from']},")
        ts_lines.append(f"  {key}_DUR: {rec['dur']},")
        ts_lines.append(f"  {key}_VOICE_DELAY: {rec['voiceDelay']},")
    ts_lines.append(f"  FLASH_START_FRAME: {flash_start},")
    ts_lines.append(f"  FLASH_FRAMES_PER_BADGE: {flash_frames_per_badge},")
    ts_lines.append(f"  TOTAL_FRAMES: {total_frames},")
    ts_lines.append("} as const;")
    ts_lines.append("")
    ts_lines.append("export const INVITACION_PHRASES = {")
    for sid, rec in scene_records.items():
        ts_lines.append(f"  {sid}: {json.dumps(rec['phrases'], ensure_ascii=False)},")
    ts_lines.append("} as const;")
    ts_lines.append("")
    ts_lines.append(
        "export const INVITACION_SPEECH_BLOCKS: ReadonlyArray<readonly [number, number]> = "
        + json.dumps(speech_blocks, ensure_ascii=False)
        + ";"
    )
    ts_lines.append("")

    with open(TIMING_TS_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(ts_lines))
    print(f"Escrito: {TIMING_TS_PATH}", flush=True)


if __name__ == "__main__":
    main()

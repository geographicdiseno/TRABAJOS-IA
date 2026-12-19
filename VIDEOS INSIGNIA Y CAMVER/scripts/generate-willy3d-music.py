"""
Genera la música instrumental alegre tipo película animada (marimba + cuerdas livianas + guitarra cálida)
con Lyria 4 (v1beta) y sintetiza clics suaves de teclado años 2000 para la escena de alejamiento.
"""
import base64
import os
import subprocess
import sys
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

FFMPEG = str(
    ROOT
    / "node_modules"
    / "@remotion"
    / "compositor-win32-x64-msvc"
    / "ffmpeg.exe"
)


def generate_music() -> Path:
    out_mp3 = OUT_DIR / "willy3d-music-bg.mp3"
    client = genai.Client(http_options={"api_version": "v1beta", "timeout": 300_000})

    prompt = (
        "Purely instrumental joyful Pixar and Laika stop-motion animated movie soundtrack, "
        "warm, tender, optimistic, and heartwarming. "
        "Features playful wooden marimba melodies, light pizzicato and warm legato strings, "
        "gentle acoustic nylon guitar strumming, soft glockenspiel sparkles, and a cozy light brush percussion groove "
        "at 108 BPM in C major. "
        "Starts bright and welcoming with an endearing gentle melody that leaves clean midrange space for spoken voiceover, "
        "builds softly into an inspiring hopeful swell around the middle, and resolves with a charming warm storybook chord cadence. "
        "Strictly instrumental, NO vocals, NO singing, NO humming, NO lyrics, NO harsh drums."
    )

    models = ["lyria-4", "lyria-3-clip-preview"]
    last_err = None
    for model in models:
        t0 = time.time()
        print(f"[MUSIC] Generating with {model}...", flush=True)
        try:
            interaction = client.interactions.create(
                model=model,
                input=prompt,
            )
            audio = interaction.output_audio
            if not audio or not audio.data:
                raise RuntimeError(f"No output_audio returned by {model}")
            raw = base64.b64decode(audio.data)
            out_mp3.write_bytes(raw)
            print(
                f"[MUSIC] Saved {out_mp3.name} ({len(raw)//1024} KB) via {model} in {time.time()-t0:.1f}s",
                flush=True,
            )
            if interaction.output_text:
                print(f"[MUSIC] Notes: {interaction.output_text[:300]}", flush=True)
            return out_mp3
        except Exception as exc:
            last_err = exc
            print(f"[MUSIC] {model} failed after {time.time()-t0:.1f}s: {exc}", flush=True)

    raise RuntimeError(f"Music generation failed: {last_err}")


def synthesize_retro_keyboard_sfx(duration_s: float = 8.0) -> Path:
    """
    Genera clics suaves y cálidos de teclado plástico años 2000 (tipo membrana/mecánico beige)
    que acompañan discretamente a Willy tecleando mientras la cámara se aleja.
    """
    sr = 44100
    n_samples = int(sr * duration_s)
    audio = np.zeros(n_samples, dtype=np.float32)
    rng = np.random.default_rng(2027)

    # Natural typing rhythm with small pauses
    t = 0.25
    while t < duration_s - 0.6:
        idx = int(t * sr)
        click_len = int(0.032 * sr)
        if idx + click_len < n_samples:
            tt = np.arange(click_len, dtype=np.float32) / sr
            # Plastic key cap thock (band-limited impulse + short resonant body)
            noise = rng.normal(0, 1, click_len).astype(np.float32)
            # Simple low/band shaping via moving average difference
            kernel_lp = np.ones(6, dtype=np.float32) / 6.0
            smooth = np.convolve(noise, kernel_lp, mode="same")
            env_hit = np.exp(-tt * 240.0)
            env_body = np.exp(-tt * 110.0)
            freq_body = rng.uniform(520.0, 880.0)
            freq_top = rng.uniform(2100.0, 3200.0)
            click = (
                0.55 * smooth * env_hit
                + 0.30 * np.sin(2 * np.pi * freq_body * tt) * env_body
                + 0.15 * np.sin(2 * np.pi * freq_top * tt) * env_hit
            )
            gain = rng.uniform(0.18, 0.36)
            audio[idx : idx + click_len] += click * gain
        # Next keystroke interval
        if rng.random() < 0.14:
            t += rng.uniform(0.22, 0.38)
        else:
            t += rng.uniform(0.085, 0.165)

    # Fade out gently as the camera pulls further away
    fade_curve = np.linspace(1.0, 0.18, n_samples, dtype=np.float32) ** 1.3
    audio *= fade_curve
    peak = np.max(np.abs(audio)) + 1e-6
    audio = (audio / peak) * 0.42

    wav_tmp = OUT_DIR / "_tmp_kbd.wav"
    out_mp3 = OUT_DIR / "sfx-retro-keyboard.mp3"
    pcm = (np.clip(audio, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(str(wav_tmp), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())

    subprocess.run(
        [FFMPEG, "-y", "-i", str(wav_tmp), "-c:a", "libmp3lame", "-b:a", "192k", str(out_mp3)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    wav_tmp.unlink(missing_ok=True)
    print(f"[SFX] Saved {out_mp3.name}", flush=True)
    return out_mp3


if __name__ == "__main__":
    generate_music()
    synthesize_retro_keyboard_sfx()

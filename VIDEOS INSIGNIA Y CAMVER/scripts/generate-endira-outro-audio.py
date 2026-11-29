"""
Genera los activos de audio del Outro final de ENDIRA sin modificar nada de Parte 1 ni Parte 2:
  1) `public/audio/endira/voice-outro-fecha.mp3`
     Usa EXACTAMENTE la voz guardada del líder con escoba (`Endira Hype Leader CL`)
     vía Gemini 3.8 TTS + masterización `master_euphoric_shout` idéntica al inicio (`s1`/`s5`).
  2) `public/audio/endira/take-on-me-outro.mp3`
     Continuidad exacta de `take-on-me-endira.mp3` desde `f=1805` (`30.0833s`), para
     reproducción standalone en `EndiraOutro` / `EndiraOutro-16x9` sin tocar las pistas previas.
"""

import argparse
import importlib.util
import json
import math
import os
import subprocess
import tempfile
import wave
import numpy as np
from google import genai
from google.genai import types

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO_OUT = os.path.join(ROOT, "public", "audio", "endira")
GEN_PATH = os.path.join(ROOT, "scripts", "generate-endira-audio.py")

spec = importlib.util.spec_from_file_location("gen_endira", GEN_PATH)
gen = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gen)

FPS = 60
SR = 44100
CORE_END_FRAMES = 1805  # Parte 1 (961f) + Parte 2 Mapa Ruta (844f)


def slice_outro_music(ffmpeg_bin: str, ffprobe_bin: str) -> dict:
    src_master = os.path.join(AUDIO_OUT, "take-on-me-endira.mp3")
    out_outro = os.path.join(AUDIO_OUT, "take-on-me-outro.mp3")
    if not os.path.exists(src_master):
        raise FileNotFoundError(f"No se encontró {src_master}")

    start_sec = CORE_END_FRAMES / FPS
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_in = tmp.name
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_out = tmp.name
    try:
        subprocess.run(
            [
                ffmpeg_bin,
                "-y",
                "-v",
                "error",
                "-i",
                src_master,
                "-ac",
                "2",
                "-ar",
                str(SR),
                "-c:a",
                "pcm_s16le",
                tmp_in,
            ],
            check=True,
        )
        with wave.open(tmp_in, "rb") as w:
            raw = w.readframes(w.getnframes())
        stereo = (np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0).reshape(-1, 2)
        i0 = int(round(start_sec * SR))
        seg = stereo[i0:].copy()
        fi = min(len(seg), int(round(0.008 * SR)))
        if fi > 0:
            seg[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)[:, None]

        pcm = np.clip(np.round(seg * 32767.0), -32767, 32767).astype(np.int16)
        with wave.open(tmp_out, "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(pcm.tobytes())
        subprocess.run(
            [ffmpeg_bin, "-y", "-v", "error", "-i", tmp_out, "-c:a", "libmp3lame", "-b:a", "256k", out_outro],
            check=True,
        )
    finally:
        for p in (tmp_in, tmp_out):
            if os.path.exists(p):
                os.remove(p)

    dur = gen.probe_duration(ffprobe_bin, out_outro)
    return {
        "file": "audio/endira/take-on-me-outro.mp3",
        "startSec": round(start_sec, 4),
        "durSec": round(dur, 3),
        "frames": math.floor(dur * FPS),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--no-cache", action="store_true")
    parser.add_argument("--model", default=gen.TTS_PRIMARY_MODEL)
    args = parser.parse_args()
    gen._ACTIVE_MODEL = args.model

    ffmpeg_bin = gen.find_tool("ffmpeg")
    ffprobe_bin = gen.find_tool("ffprobe")

    music_info = slice_outro_music(ffmpeg_bin, ffprobe_bin)
    print(
        f"OK take-on-me-outro.mp3 (desde {music_info['startSec']}s): "
        f"{music_info['durSec']}s ({music_info['frames']}f @ {FPS}fps)",
        flush=True,
    )

    client = genai.Client(
        http_options=types.HttpOptions(
            api_version="v1beta",
            timeout=30000,
            retry_options=types.HttpRetryOptions(attempts=1),
        )
    )

    voices = gen.ensure_voices(client)
    leader_voice_id = voices["leader"]
    print(f"Usando voz exacta del líder con escoba: {leader_voice_id}", flush=True)

    out_mp3 = os.path.join(AUDIO_OUT, "voice-outro-fecha.mp3")
    text = "¡Que no se te olvide que es este sábado veintiocho de noviembre!"
    style = (
        "screaming loudly in peak comedic euphoria, ecstatic Chilean stadium hype announcer "
        "and scout rally leader yelling joyfully at maximum energy just like an explosive intro shout, "
        "booming thrilled voice and crystal-clear Latin American Spanish diction"
    )

    raw = gen.synth_gemini_tts(
        client,
        ffmpeg_bin,
        args.model,
        leader_voice_id,
        text,
        style,
        "outro-leader-fecha",
        use_cache=not args.no_cache,
    )
    mixed = gen.mix_stereo([(raw, 0.0, 0.0, 1.0)])
    final_st = gen.master_euphoric_shout(mixed, space_wet=0.12)
    gen.save_stereo_mp3(ffmpeg_bin, final_st, out_mp3)

    dur = gen.probe_duration(ffprobe_bin, out_mp3)
    frames = math.ceil(dur * FPS)
    voice_info = {
        "file": "audio/endira/voice-outro-fecha.mp3",
        "durSec": round(dur, 3),
        "audioFrames": frames,
    }
    print(f"OK voice-outro-fecha.mp3: {dur:.3f}s ({frames}f @ {FPS}fps)", flush=True)
    print("SUMMARY_JSON:", json.dumps({"music": music_info, "voice": voice_info}))


if __name__ == "__main__":
    main()

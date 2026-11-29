"""
Genera la narración TTS de la Parte 2 (Scene07_MapaRuta) usando EXACTAMENTE la voz
del personaje con escoba en la mano (`Endira Hype Leader CL`) vía Gemini 3.8 TTS.
Produce 2 locuciones sincronizadas con los beats del mapa sin tocar s1..s6:
  - public/audio/endira/voice-s7a-salida.mp3   (Origen: Grupo Santa Isabel)
  - public/audio/endira/voice-s7b-destino.mp3  (Destino: Parque Dany Lorca / Parque Mailef)
"""

import argparse
import importlib.util
import json
import math
import os
import time
from google import genai
from google.genai import types

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO_OUT = os.path.join(ROOT, "public", "audio", "endira")
GEN_PATH = os.path.join(ROOT, "scripts", "generate-endira-audio.py")

spec = importlib.util.spec_from_file_location("gen_endira", GEN_PATH)
gen = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gen)

FPS = 60


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--no-cache", action="store_true")
    parser.add_argument("--model", default=gen.TTS_PRIMARY_MODEL)
    args = parser.parse_args()
    gen._ACTIVE_MODEL = args.model

    ffmpeg_bin = gen.find_tool("ffmpeg")
    ffprobe_bin = gen.find_tool("ffprobe")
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

    cues = [
        {
            "id": "s7a",
            "file": "voice-s7a-salida.mp3",
            "text": "¡Partimos desde nuestro Grupo Santa Isabel!",
            "style": (
                "ecstatic, upbeat, high-energy Chilean scout rally leader shouting joyfully "
                "to launch an adventure trip, booming smile in voice and crystal-clear Latin American Spanish diction"
            ),
            "space_wet": 0.11,
        },
        {
            "id": "s7b",
            "file": "voice-s7b-destino.mp3",
            "text": "¡Directo al Parque Dany Lorca, nuestro querido Parque Mailef!",
            "style": (
                "thrilled, enthusiastic Chilean scout rally leader announcing the epic destination "
                "with joyful excitement, clear energetic pronunciation of Parque Dany Lorca and Parque Mailef"
            ),
            "space_wet": 0.12,
        },
    ]

    results = {}
    for cue in cues:
        out_mp3 = os.path.join(AUDIO_OUT, cue["file"])
        raw = gen.synth_gemini_tts(
            client,
            ffmpeg_bin,
            args.model,
            leader_voice_id,
            cue["text"],
            cue["style"],
            f"{cue['id']}-leader",
            use_cache=not args.no_cache,
        )
        mixed = gen.mix_stereo([(raw, 0.0, 0.0, 1.0)])
        final_st = gen.master_euphoric_shout(mixed, space_wet=cue["space_wet"])
        gen.save_stereo_mp3(ffmpeg_bin, final_st, out_mp3)
        dur = gen.probe_duration(ffprobe_bin, out_mp3)
        frames = math.ceil(dur * FPS)
        results[cue["id"]] = {"file": f"audio/endira/{cue['file']}", "durSec": round(dur, 3), "audioFrames": frames}
        print(f"OK {cue['file']}: {dur:.3f}s ({frames}f @ {FPS}fps)", flush=True)
        time.sleep(0.4)

    print("SUMMARY_JSON:", json.dumps(results))


if __name__ == "__main__":
    main()

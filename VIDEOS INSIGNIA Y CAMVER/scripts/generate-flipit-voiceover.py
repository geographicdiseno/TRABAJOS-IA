import asyncio
import glob
import json
import math
import os
import shutil
import struct
import subprocess
import wave
import edge_tts

OUT_DIR = os.path.join("public", "assets", "voiceover")
os.makedirs(OUT_DIR, exist_ok=True)

VOICE = "es-CL-CatalinaNeural"
RATE_SCALE = 0.89
TEMPO_COMP = 1.0 / RATE_SCALE
FPS = 30
MAX_VOICE_SECONDS = 6.15

SCENES = [
    {
        "id": "s1",
        "file": "flipit-s1.mp3",
        "text": (
            "¡Participa en la insignia Cámver dos mil veintisiete! "
            "Primera categoría: A Mano. Dibuja en papel, tómale una foto y gana treinta mil pesos."
        ),
        "rate": "+14%",
        "pitch": "-17Hz",
    },
    {
        "id": "s2",
        "file": "flipit-s2.mp3",
        "text": (
            "Segunda categoría: Diseño Digital. Usa Illustrator, Photoshop, Canva o Figma, "
            "exporta en alta resolución y compite por veinte mil pesos."
        ),
        "rate": "+14%",
        "pitch": "-17Hz",
    },
    {
        "id": "s3",
        "file": "flipit-s3.mp3",
        "text": (
            "Tercera categoría: Inteligencia Artificial. Escribe tu prompt, genera tu insignia "
            "y súbela por diez mil pesos. ¡Abierto a todas las ramas!"
        ),
        "rate": "+14%",
        "pitch": "-17Hz",
    },
    {
        "id": "s4",
        "file": "flipit-s4.mp3",
        "text": (
            "¡El Gran Campeón Final suma diez mil pesos adicionales y borda la insignia oficial! "
            "Sube hasta el dieciocho de diciembre en concurso insignia punto netlify punto app."
        ),
        "rate": "+15%",
        "pitch": "-16Hz",
    },
]


def find_tool(name: str):
    t = shutil.which(name)
    if t:
        return t
    matches = glob.glob(f"node_modules/@remotion/compositor-*/{name}*", recursive=True)
    for m in matches:
        if m.lower().endswith(".exe"):
            return m
    return None


def probe_duration(ffprobe_bin: str, path: str) -> float:
    probe = subprocess.run(
        [ffprobe_bin, "-v", "error", "-show_entries", "format=duration", "-of", "json", path],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(json.loads(probe.stdout)["format"]["duration"])


def process_and_fit(ffmpeg_bin: str, ffprobe_bin: str, mp3_path: str):
    raw_mp3 = mp3_path + ".raw.mp3"
    wav_in = mp3_path + ".in.wav"
    wav_out = mp3_path + ".out.wav"
    os.replace(mp3_path, raw_mp3)

    af = f"asetrate=24000*{RATE_SCALE:.4f},atempo={TEMPO_COMP:.4f},aresample=24000"
    subprocess.run(
        [
            ffmpeg_bin, "-y", "-v", "error", "-i", raw_mp3,
            "-af", af, "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", wav_in,
        ],
        check=True,
    )

    with wave.open(wav_in, "rb") as w:
        sr = w.getframerate()
        n = w.getnframes()
        pcm = w.readframes(n)

    vals = struct.unpack(f"<{n}h", pcm)
    rms = math.sqrt(sum(v * v for v in vals) / max(1, n)) / 32768.0
    target_rms = 10 ** (-16.0 / 20.0)
    gain = min(2.4, target_rms / max(rms, 1e-6))

    scaled = []
    for v in vals:
        x = (v / 32768.0) * gain
        if abs(x) > 0.85:
            sign = 1.0 if x > 0 else -1.0
            x = sign * (0.85 + 0.12 * math.tanh((abs(x) - 0.85) / 0.12))
        scaled.append(max(-32767, min(32767, int(round(x * 32767)))))

    with wave.open(wav_out, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(struct.pack(f"<{len(scaled)}h", *scaled))

    subprocess.run(
        [ffmpeg_bin, "-y", "-v", "error", "-i", wav_out, "-c:a", "libmp3lame", "-b:a", "128k", mp3_path],
        check=True,
    )

    dur = probe_duration(ffprobe_bin, mp3_path)
    if dur > MAX_VOICE_SECONDS:
        speedup = min(1.5, dur / 6.05)
        tmp_fast = mp3_path + ".fast.mp3"
        subprocess.run(
            [
                ffmpeg_bin, "-y", "-v", "error", "-i", mp3_path,
                "-af", f"atempo={speedup:.4f}",
                "-c:a", "libmp3lame", "-b:a", "128k", tmp_fast,
            ],
            check=True,
        )
        os.replace(tmp_fast, mp3_path)
        dur = probe_duration(ffprobe_bin, mp3_path)

    for tmp in (raw_mp3, wav_in, wav_out):
        if os.path.exists(tmp):
            os.remove(tmp)

    return dur


async def main():
    ffmpeg_bin = find_tool("ffmpeg")
    ffprobe_bin = find_tool("ffprobe")
    if not ffmpeg_bin or not ffprobe_bin:
        raise RuntimeError("No se encontró ffmpeg/ffprobe en PATH ni en node_modules/@remotion.")

    for s in SCENES:
        out_path = os.path.join(OUT_DIR, s["file"])
        communicate = edge_tts.Communicate(
            text=s["text"],
            voice=VOICE,
            rate=s["rate"],
            pitch=s["pitch"],
        )
        await communicate.save(out_path)
        dur = process_and_fit(ffmpeg_bin, ffprobe_bin, out_path)
        frames = math.ceil(dur * FPS)
        print(f"{s['file']}: {dur:.2f}s ({frames}f) [<= {MAX_VOICE_SECONDS:.2f}s]")


if __name__ == "__main__":
    asyncio.run(main())

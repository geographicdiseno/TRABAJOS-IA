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

# Voz base con timbre agudo infantil/juvenil para SantaBot (Niño Robot)
VOICE = "es-CL-CatalinaNeural"

SCENES = [
    {
        "file": "ia-s1.mp3",
        "text": "¡Bip bup! ¡Hola explorador! Soy SantaBot, tu agente digital. ¿Listo para crear la insignia Cámver dos mil veintisiete con inteligencia artificial?",
        "rate": "+11%",
        "pitch": "+28Hz",
    },
    {
        "file": "ia-s2.mp3",
        "text": "¡Atención! Te presento la tercera categoría oficial del concurso: ¡Creación con Inteligencia Artificial! Donde tus ideas y palabras se transforman en diseño.",
        "rate": "+11%",
        "pitch": "+28Hz",
    },
    {
        "file": "ia-s3.mp3",
        "text": "¡Participar es súper fácil! Paso uno: escribe una instrucción creativa con tu idea. Paso dos: genera tu insignia con inteligencia artificial. ¡Y paso tres: descárgala y súbela a la web!",
        "rate": "+11%",
        "pitch": "+28Hz",
    },
    {
        "file": "ia-s4.mp3",
        "text": "Recuerda: yo pongo los algoritmos y los circuitos... ¡pero la imaginación, las ideas y el corazón scout son cien por ciento tuyos!",
        "rate": "+10%",
        "pitch": "+28Hz",
    },
    {
        "file": "ia-s5.mp3",
        "text": "¡Haz que tu idea llegue al futuro! Entra hoy a la página oficial, sube tu insignia y participa. ¡Cambio y fuera, nos vemos en Cámver dos mil veintisiete!",
        "rate": "+11%",
        "pitch": "+28Hz",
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


def apply_kid_robot_dsp_and_normalize(ffmpeg_bin: str, ffprobe_bin: str, mp3_path: str):
    raw_mp3 = mp3_path + ".raw.mp3"
    wav_in = mp3_path + ".in.wav"
    wav_out = mp3_path + ".out.wav"
    os.replace(mp3_path, raw_mp3)

    # Decode TTS MP3 to PCM WAV 24kHz mono
    subprocess.run(
        [ffmpeg_bin, "-y", "-v", "error", "-i", raw_mp3, "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", wav_in],
        check=True,
    )

    with wave.open(wav_in, "rb") as w:
        sr = w.getframerate()
        n = w.readframes(w.getnframes())
        num_samples = len(n) // 2

    vals = [v / 32768.0 for v in struct.unpack(f"<{num_samples}h", n)]

    # Efecto acústico "Niño Robot" (SantaBot):
    # Doble micro-resonador metálico corto (11.5ms y 18.5ms) + modulación sutil de timbre robótico
    d1 = int(0.0115 * sr)
    d2 = int(0.0185 * sr)
    robot_vals = [0.0] * num_samples

    for i in range(num_samples):
        dry = vals[i]
        echo1 = vals[i - d1] if i >= d1 else 0.0
        echo2 = vals[i - d2] if i >= d2 else 0.0
        # Sutil modulación de amplitud rápida (75 Hz al 8%) para textura de droide amigable sin perder dicción
        mod = 1.0 + 0.07 * math.sin(2.0 * math.pi * 75.0 * (i / sr))
        mixed = (dry * 0.78 + echo1 * 0.24 - echo2 * 0.12) * mod
        robot_vals[i] = mixed

    # Normalización RMS a -16.5 dBFS con limitador suave tanh
    rms = math.sqrt(sum(v * v for v in robot_vals) / max(1, num_samples))
    target_rms = 10 ** (-16.5 / 20.0)
    gain = min(2.4, target_rms / max(rms, 1e-6))

    scaled = []
    for v in robot_vals:
        x = v * gain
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

    for tmp in (raw_mp3, wav_in, wav_out):
        if os.path.exists(tmp):
            os.remove(tmp)

    probe = subprocess.run(
        [ffprobe_bin, "-v", "error", "-show_entries", "format=duration", "-of", "json", mp3_path],
        capture_output=True, text=True, check=True,
    )
    dur = float(json.loads(probe.stdout)["format"]["duration"])
    final_rms_db = 20 * math.log10(math.sqrt(sum((s / 32768.0) ** 2 for s in scaled) / len(scaled)))
    return dur, final_rms_db


async def main():
    ffmpeg_bin = find_tool("ffmpeg")
    ffprobe_bin = find_tool("ffprobe")

    for s in SCENES:
        out_path = os.path.join(OUT_DIR, s["file"])
        raw_leftover = out_path + ".raw.mp3"
        if os.path.exists(raw_leftover):
            os.remove(raw_leftover)

        communicate = edge_tts.Communicate(
            text=s["text"],
            voice=VOICE,
            rate=s["rate"],
            pitch=s["pitch"],
        )
        await communicate.save(out_path)
        if ffmpeg_bin and ffprobe_bin:
            dur, rms_db = apply_kid_robot_dsp_and_normalize(ffmpeg_bin, ffprobe_bin, out_path)
        else:
            dur = os.path.getsize(out_path) / 6000.0
            rms_db = -21.0
        frames = int(round(dur * 30))
        print(f"{s['file']}: {dur:.2f}s ({frames} frames @ 30fps) | rms={rms_db:.1f} dBFS | {os.path.getsize(out_path)} bytes")


if __name__ == "__main__":
    asyncio.run(main())


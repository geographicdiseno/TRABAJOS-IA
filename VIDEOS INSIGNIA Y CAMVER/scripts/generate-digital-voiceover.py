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

# Voz masculina joven, dinámica y carismática (acento local es-CL)
VOICE = "es-CL-LorenzoNeural"

SCENES = [
    {
        "file": "digital-s1.mp3",
        "text": "¡Ey! ¿Lo tuyo es diseñar en pantalla? ¡Abre tu programa favorito, porque la próxima insignia Cámver dos mil veintisiete empieza con un clic!",
        "rate": "+10%",
        "pitch": "+10Hz",
    },
    {
        "file": "digital-s2.mp3",
        "text": "¡Te presentamos la categoría Diseño Digital! Usa Photoshop, Illustrator, Canva o tu programa favorito y lleva tu creatividad al siguiente nivel.",
        "rate": "+10%",
        "pitch": "+10Hz",
    },
    {
        "file": "digital-s3.mp3",
        "text": "¡Participar es súper fácil! Uno: abre tu programa favorito. Dos: diseña la insignia Cámver dos mil veintisiete. ¡Y tres: expórtala en alta calidad!",
        "rate": "+10%",
        "pitch": "+10Hz",
    },
    {
        "file": "digital-s4.mp3",
        "text": "Domina cada capa, cada vector y cada color... ¡cien por ciento ingenio digital y todo tu talento scout!",
        "rate": "+10%",
        "pitch": "+10Hz",
    },
    {
        "file": "digital-s5.mp3",
        "text": "¡Haz que tu diseño digital haga historia! Entra hoy a la página oficial, sube tu insignia y participa.",
        "rate": "+10%",
        "pitch": "+10Hz",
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

def normalize_and_probe(ffmpeg_bin: str, ffprobe_bin: str, mp3_path: str):
    raw_mp3 = mp3_path + ".raw.mp3"
    wav_in = mp3_path + ".in.wav"
    wav_out = mp3_path + ".out.wav"
    os.replace(mp3_path, raw_mp3)

    # Decode TTS MP3 to PCM WAV
    subprocess.run(
        [ffmpeg_bin, "-y", "-v", "error", "-i", raw_mp3, "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", wav_in],
        check=True,
    )

    with wave.open(wav_in, "rb") as w:
        sr = w.getframerate()
        n = w.getnframes()
        pcm = w.readframes(n)

    vals = struct.unpack(f"<{n}h", pcm)
    rms = math.sqrt(sum(v * v for v in vals) / n) / 32768.0
    # Target -16.5 dBFS RMS (~0.1496) with smooth tanh soft-limiting above 0.85 to preserve punch without clipping
    target_rms = 10 ** (-16.5 / 20.0)
    gain = min(2.2, target_rms / max(rms, 1e-6))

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
            dur, rms_db = normalize_and_probe(ffmpeg_bin, ffprobe_bin, out_path)
        else:
            dur = os.path.getsize(out_path) / 6000.0
            rms_db = -21.0
        frames = int(round(dur * 30))
        print(f"{s['file']}: {dur:.2f}s ({frames} frames @ 30fps) | rms={rms_db:.1f} dBFS | {os.path.getsize(out_path)} bytes")

if __name__ == "__main__":
    asyncio.run(main())

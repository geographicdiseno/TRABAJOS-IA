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
TIMING_TS_PATH = os.path.join("src", "config", "premiacionVoiceTiming.ts")
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(os.path.dirname(TIMING_TS_PATH), exist_ok=True)

# Voz juvenil, fluida, energética y de timbre neutro (sin distinción marcada hombre/mujer):
# Base neural es-CL-CatalinaNeural con pitch=-17Hz, rate=+13% y desplazamiento suave de formantes (0.89x)
# compensado por atempo=1/0.89 para mantener velocidad ágil y naturalidad humana 100% limpia.
VOICE = "es-CL-CatalinaNeural"
RATE_SCALE = 0.89
TEMPO_COMP = 1.0 / RATE_SCALE
FPS = 30

SCENES = [
    {
        "id": "s1",
        "file": "premiacion-s1.mp3",
        "text": (
            "¡Atención Grupo Santa Isabel de Hungría! ¿De qué rama saldrá la insignia oficial del Cámver dos mil veintisiete? "
            "Golondrinas, Manada, Compañía, Tropa, Avanzada o Clan... "
            "¡no tienes que ser experto, hoy es tu turno de participar!"
        ),
        "rate": "+13%",
        "pitch": "-17Hz",
        "voiceDelayFrames": 10,
        "postPadFrames": 16,
        "keywords": ["Golondrinas", "Manada", "Compañía", "Tropa", "Avanzada", "Clan"],
    },
    {
        "id": "s2",
        "file": "premiacion-s2.mp3",
        "text": (
            "Cada categoría tiene su propio premio en efectivo: "
            "si participas en A Mano, te llevas treinta mil pesos; "
            "en Diseño Digital, veinte mil pesos; "
            "y en Inteligencia Artificial, diez mil pesos."
        ),
        "rate": "+12%",
        "pitch": "-17Hz",
        "voiceDelayFrames": 8,
        "postPadFrames": 18,
        "keywords": ["Mano", "treinta", "Digital", "veinte", "Inteligencia", "diez"],
    },
    {
        "id": "s3",
        "file": "premiacion-s3.mp3",
        "text": "¿Pero creías que eso era todo?",
        "rate": "+4%",
        "pitch": "-17Hz",
        # 48 frames (1.60s) de silencio absoluto previo antes de la pregunta en Scene 3
        "voiceDelayFrames": 48,
        "postPadFrames": 14,
        "keywords": ["creías", "todo"],
    },
    {
        "id": "s4",
        "file": "premiacion-s4.mp3",
        "text": (
            "¡No! Entre los tres ganadores de categoría saldrá el gran campeón final, "
            "quien convertirá su diseño en la insignia oficial del campamento y sumará diez mil pesos adicionales a su premio inicial."
        ),
        "rate": "+13%",
        "pitch": "-16Hz",
        "voiceDelayFrames": 10,
        "postPadFrames": 18,
        "keywords": ["campeón", "insignia", "diez", "adicionales"],
    },
    {
        "id": "s5",
        "file": "premiacion-s5.mp3",
        "text": (
            "Participar es muy fácil: sube tu diseño y vota en la página web hasta el dieciocho de diciembre. "
            "¡Y el diecinueve de diciembre, en plena Navidad Scout, elegiremos en vivo entre los tres finalistas al gran ganador!"
        ),
        "rate": "+13%",
        "pitch": "-17Hz",
        "voiceDelayFrames": 8,
        "postPadFrames": 16,
        "keywords": ["sube", "dieciocho", "diecinueve", "Navidad", "vivo"],
    },
    {
        "id": "s6",
        "file": "premiacion-s6.mp3",
        "text": (
            "¡Anímate, comparte el link con tu unidad y sube tu creación hoy en concurso insignia punto netlify punto app! "
            "¡Tú puedes ganar!"
        ),
        "rate": "+13%",
        "pitch": "-16Hz",
        "voiceDelayFrames": 8,
        "postPadFrames": 24,
        "keywords": ["concurso", "ganar"],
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


def apply_neutral_youth_and_normalize(ffmpeg_bin: str, ffprobe_bin: str, mp3_path: str):
    raw_mp3 = mp3_path + ".raw.mp3"
    wav_in = mp3_path + ".in.wav"
    wav_out = mp3_path + ".out.wav"
    os.replace(mp3_path, raw_mp3)

    # Desplazamiento limpio de formantes hacia registro neutro juvenil + resampleo PCM 24kHz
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
    if not ffmpeg_bin or not ffprobe_bin:
        raise RuntimeError("No se encontró ffmpeg/ffprobe en PATH ni en node_modules/@remotion.")

    scene_records = {}
    cursor_frame = 0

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
            boundary="WordBoundary",
        )

        word_events = []
        with open(out_path, "wb") as f:
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    f.write(chunk["data"])
                elif chunk["type"] == "WordBoundary":
                    word_events.append({
                        "text": chunk["text"],
                        "sec": chunk["offset"] / 10_000_000.0,
                    })

        dur, rms_db = apply_neutral_youth_and_normalize(ffmpeg_bin, ffprobe_bin, out_path)
        audio_frames = math.ceil(dur * FPS)
        delay = s["voiceDelayFrames"]
        pad = s["postPadFrames"]
        scene_dur = delay + audio_frames + pad

        kw_frames = {}
        for kw in s["keywords"]:
            kw_lower = kw.lower()
            found_frame = None
            for ev in word_events:
                if kw_lower in ev["text"].lower():
                    found_frame = delay + int(round(ev["sec"] * FPS))
                    break
            kw_frames[kw] = found_frame

        scene_records[s["id"]] = {
            "from": cursor_frame,
            "dur": scene_dur,
            "voiceDelay": delay,
            "audioSeconds": round(dur, 3),
            "audioFrames": audio_frames,
            "keywords": kw_frames,
        }
        print(
            f"{s['file']}: {dur:.2f}s ({audio_frames}f) | scene=[{cursor_frame}, +{scene_dur}f] "
            f"| rms={rms_db:.1f} dBFS | keywords={kw_frames}"
        )
        cursor_frame += scene_dur

    total_frames = cursor_frame
    print(f"TOTAL_FRAMES = {total_frames} ({total_frames / FPS:.2f}s @ {FPS}fps)")

    ts_lines = [
        "// Generado automáticamente por scripts/generate-premiacion-voiceover.py",
        f"export const PREMIACION_FPS = {FPS} as const;",
        f"export const PREMIACION_TOTAL_FRAMES = {total_frames} as const;",
        "",
        "export const PREMIACION_TIMING = {",
    ]
    for sid, rec in scene_records.items():
        key = sid.upper()
        ts_lines.append(f"  {key}_FROM: {rec['from']},")
        ts_lines.append(f"  {key}_DUR: {rec['dur']},")
        ts_lines.append(f"  {key}_VOICE_DELAY: {rec['voiceDelay']},")
    ts_lines.append(f"  TOTAL_FRAMES: {total_frames},")
    ts_lines.append("} as const;")
    ts_lines.append("")
    ts_lines.append("export const PREMIACION_WORD_FRAMES = {")
    for sid, rec in scene_records.items():
        ts_lines.append(f"  {sid}: {json.dumps(rec['keywords'], ensure_ascii=False)},")
    ts_lines.append("} as const;")
    ts_lines.append("")

    with open(TIMING_TS_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(ts_lines))
    print(f"Escrito: {TIMING_TS_PATH}")


if __name__ == "__main__":
    asyncio.run(main())


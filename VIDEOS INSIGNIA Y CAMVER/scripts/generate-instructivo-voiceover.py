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
TIMING_TS_PATH = os.path.join("src", "config", "instructivoVoiceTiming.ts")
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(os.path.dirname(TIMING_TS_PATH), exist_ok=True)

# Voz femenina natural, luminosa y dinámica (sin desplazamiento hacia abajo)
VOICE = "es-CL-CatalinaNeural"
FPS = 30
SAMPLE_RATE = 24000

# Cada escena se divide en frases con distinta intención, tono y velocidad
# para lograr una locución femenina entusiasta, variada y orientada a la acción.
SCENES = [
    {
        "id": "s1",
        "file": "instructivo-s1.mp3",
        "voiceDelayFrames": 8,
        "postPadFrames": 16,
        "phrases": [
            {
                "text": "¡Tu insignia puede ser la oficial del Cámver dos mil veintisiete!",
                "rate": "+14%",
                "pitch": "+10Hz",
                "pauseAfterSec": 0.11,
            },
            {
                "text": "Entra a la página, escribe tu correo en la ventana de bienvenida y pulsa Continuar.",
                "rate": "+12%",
                "pitch": "+5Hz",
                "pauseAfterSec": 0.10,
            },
            {
                "text": "¡Así de rápido quedas listo para subir tu diseño y votar por tu favorito!",
                "rate": "+15%",
                "pitch": "+9Hz",
                "pauseAfterSec": 0.0,
            },
        ],
        "keywords": ["correo", "Continuar", "diseño", "votar"],
    },
    {
        "id": "s2",
        "file": "instructivo-s2.mp3",
        "voiceDelayFrames": 8,
        "postPadFrames": 16,
        "phrases": [
            {
                "text": "¿Ya tienes tu diseño listo? ¡Súbelo en segundos!",
                "rate": "+15%",
                "pitch": "+11Hz",
                "pauseAfterSec": 0.10,
            },
            {
                "text": "Haz clic en Subir mi diseño en el inicio, o baja hasta Haz que las cosas sucedan y pulsa Enviar mi insignia ahora.",
                "rate": "+13%",
                "pitch": "+6Hz",
                "pauseAfterSec": 0.10,
            },
            {
                "text": "Se abrirá la ventana para soltar tu archivo o buscarlo en tu equipo en PNG, JPG o PDF.",
                "rate": "+14%",
                "pitch": "+8Hz",
                "pauseAfterSec": 0.0,
            },
        ],
        "keywords": ["Subir", "Enviar", "soltar", "equipo", "PNG"],
    },
    {
        "id": "s3",
        "file": "instructivo-s3.mp3",
        "voiceDelayFrames": 8,
        "postPadFrames": 18,
        "phrases": [
            {
                "text": "¡Ahora completa tus datos para entrar oficialmente al concurso!",
                "rate": "+15%",
                "pitch": "+10Hz",
                "pauseAfterSec": 0.10,
            },
            {
                "text": "Escribe tu nombre completo, el título de tu diseño, selecciona tu Rama o Unidad, y elige tu categoría:",
                "rate": "+13%",
                "pitch": "+5Hz",
                "pauseAfterSec": 0.08,
            },
            {
                "text": "A Mano, Talento Digital o Talento IA. ¡Pulsa Enviar propuesta y participa!",
                "rate": "+15%",
                "pitch": "+9Hz",
                "pauseAfterSec": 0.0,
            },
        ],
        "keywords": ["nombre", "título", "Rama", "Mano", "Digital", "IA", "Enviar"],
    },
    {
        "id": "s4",
        "file": "instructivo-s4.mp3",
        "voiceDelayFrames": 8,
        "postPadFrames": 16,
        "phrases": [
            {
                "text": "¡Y atención, tú también eliges la insignia ganadora!",
                "rate": "+15%",
                "pitch": "+11Hz",
                "pauseAfterSec": 0.11,
            },
            {
                "text": "Busca la tarjeta Elige tu favorita y pulsa Ver categorías.",
                "rate": "+13%",
                "pitch": "+6Hz",
                "pauseAfterSec": 0.09,
            },
            {
                "text": "¡Descubre todas las propuestas en competencia de A Mano, Talento Digital y Talento IA!",
                "rate": "+14%",
                "pitch": "+9Hz",
                "pauseAfterSec": 0.0,
            },
        ],
        "keywords": ["favorita", "categorías", "Mano", "Digital", "IA"],
    },
    {
        "id": "s5",
        "file": "instructivo-s5.mp3",
        "voiceDelayFrames": 8,
        "postPadFrames": 18,
        "phrases": [
            {
                "text": "Desliza el carrusel con las flechas, elige la que más te guste y presiona Votar.",
                "rate": "+13%",
                "pitch": "+7Hz",
                "pauseAfterSec": 0.09,
            },
            {
                "text": "Luego dale a Confirmar voto ¡y listo!",
                "rate": "+16%",
                "pitch": "+11Hz",
                "pauseAfterSec": 0.10,
            },
            {
                "text": "Recuerda: tienes un voto por categoría y puedes cambiarlo cuando quieras.",
                "rate": "+14%",
                "pitch": "+7Hz",
                "pauseAfterSec": 0.0,
            },
        ],
        "keywords": ["carrusel", "Votar", "Confirmar", "categoría", "cambiarlo"],
    },
    {
        "id": "s6",
        "file": "instructivo-s6.mp3",
        "voiceDelayFrames": 8,
        "postPadFrames": 24,
        "phrases": [
            {
                "text": "¡No te quedes fuera! Tienes hasta el dieciocho de diciembre para subir tu diseño y votar.",
                "rate": "+14%",
                "pitch": "+9Hz",
                "pauseAfterSec": 0.11,
            },
            {
                "text": "Entra ya a concurso insignia guión g g s s i h punto netlify punto app. ¡Participa y haz que tu voto cuente!",
                "rate": "+15%",
                "pitch": "+11Hz",
                "pauseAfterSec": 0.0,
            },
        ],
        "keywords": ["dieciocho", "diciembre", "concurso", "Participa"],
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


def decode_to_pcm(ffmpeg_bin: str, mp3_path: str) -> list[int]:
    wav_path = mp3_path + ".dec.wav"
    subprocess.run(
        [
            ffmpeg_bin, "-y", "-v", "error", "-i", mp3_path,
            "-ac", "1", "-ar", str(SAMPLE_RATE), "-c:a", "pcm_s16le", wav_path,
        ],
        check=True,
    )
    with wave.open(wav_path, "rb") as w:
        n = w.getnframes()
        pcm = w.readframes(n)
    os.remove(wav_path)
    return list(struct.unpack(f"<{n}h", pcm))


def trim_silence(samples: list[int], thresh: int = 220, pad_samples: int = 900) -> tuple[list[int], int]:
    """Recorta silencios extremos al inicio/fin para evitar baches planos entre frases."""
    n = len(samples)
    start = 0
    while start < n and abs(samples[start]) < thresh:
        start += 1
    end = n
    while end > start and abs(samples[end - 1]) < thresh:
        end -= 1
    start = max(0, start - pad_samples)
    end = min(n, end + pad_samples)
    return samples[start:end], start


async def generate_scene_audio(ffmpeg_bin: str, ffprobe_bin: str, scene: dict):
    out_path = os.path.join(OUT_DIR, scene["file"])
    all_samples: list[int] = []
    word_events: list[dict] = []

    for idx, ph in enumerate(scene["phrases"]):
        tmp_mp3 = out_path + f".ph{idx}.mp3"
        communicate = edge_tts.Communicate(
            text=ph["text"],
            voice=VOICE,
            rate=ph["rate"],
            pitch=ph["pitch"],
            boundary="WordBoundary",
        )
        ph_words = []
        with open(tmp_mp3, "wb") as f:
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    f.write(chunk["data"])
                elif chunk["type"] == "WordBoundary":
                    ph_words.append({
                        "text": chunk["text"],
                        "sec": chunk["offset"] / 10_000_000.0,
                    })

        raw_samples = decode_to_pcm(ffmpeg_bin, tmp_mp3)
        os.remove(tmp_mp3)
        trimmed, cut_start = trim_silence(raw_samples)
        phrase_start_sec = len(all_samples) / SAMPLE_RATE
        cut_sec = cut_start / SAMPLE_RATE

        for ev in ph_words:
            adj_sec = max(0.0, ev["sec"] - cut_sec) + phrase_start_sec
            word_events.append({"text": ev["text"], "sec": adj_sec})

        all_samples.extend(trimmed)
        if ph["pauseAfterSec"] > 0:
            all_samples.extend([0] * int(round(ph["pauseAfterSec"] * SAMPLE_RATE)))

    # Normalización RMS a -15.5 dBFS con limitador suave tanh para presencia clara sobre el beat
    n = len(all_samples)
    rms = math.sqrt(sum(v * v for v in all_samples) / max(1, n)) / 32768.0
    target_rms = 10 ** (-15.5 / 20.0)
    gain = min(2.6, target_rms / max(rms, 1e-6))

    scaled = []
    for v in all_samples:
        x = (v / 32768.0) * gain
        if abs(x) > 0.86:
            sign = 1.0 if x > 0 else -1.0
            x = sign * (0.86 + 0.11 * math.tanh((abs(x) - 0.86) / 0.11))
        scaled.append(max(-32767, min(32767, int(round(x * 32767)))))

    wav_out = out_path + ".final.wav"
    with wave.open(wav_out, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SAMPLE_RATE)
        w.writeframes(struct.pack(f"<{len(scaled)}h", *scaled))

    subprocess.run(
        [ffmpeg_bin, "-y", "-v", "error", "-i", wav_out, "-c:a", "libmp3lame", "-b:a", "128k", out_path],
        check=True,
    )
    os.remove(wav_out)

    probe = subprocess.run(
        [ffprobe_bin, "-v", "error", "-show_entries", "format=duration", "-of", "json", out_path],
        capture_output=True, text=True, check=True,
    )
    dur = float(json.loads(probe.stdout)["format"]["duration"])
    final_rms_db = 20 * math.log10(math.sqrt(sum((s / 32768.0) ** 2 for s in scaled) / len(scaled)))
    return dur, final_rms_db, word_events


async def main():
    ffmpeg_bin = find_tool("ffmpeg")
    ffprobe_bin = find_tool("ffprobe")
    if not ffmpeg_bin or not ffprobe_bin:
        raise RuntimeError("No se encontró ffmpeg/ffprobe en PATH ni en node_modules/@remotion.")

    scene_records = {}
    cursor_frame = 0

    for s in SCENES:
        dur, rms_db, word_events = await generate_scene_audio(ffmpeg_bin, ffprobe_bin, s)
        audio_frames = math.ceil(dur * FPS)
        delay = s["voiceDelayFrames"]
        pad = s["postPadFrames"]
        scene_dur = delay + audio_frames + pad

        kw_frames = {}
        last_idx = 0
        for kw in s["keywords"]:
            kw_lower = kw.lower()
            found_frame = None
            for i in range(last_idx, len(word_events)):
                ev = word_events[i]
                if kw_lower in ev["text"].lower():
                    found_frame = delay + int(round(ev["sec"] * FPS))
                    last_idx = i + 1
                    break
            if found_frame is None:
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
        "// Generado automáticamente por scripts/generate-instructivo-voiceover.py",
        f"export const INSTRUCTIVO_FPS = {FPS} as const;",
        f"export const INSTRUCTIVO_TOTAL_FRAMES = {total_frames} as const;",
        "",
        "export const INSTRUCTIVO_TIMING = {",
    ]
    for sid, rec in scene_records.items():
        key = sid.upper()
        ts_lines.append(f"  {key}_FROM: {rec['from']},")
        ts_lines.append(f"  {key}_DUR: {rec['dur']},")
        ts_lines.append(f"  {key}_VOICE_DELAY: {rec['voiceDelay']},")
    ts_lines.append(f"  TOTAL_FRAMES: {total_frames},")
    ts_lines.append("} as const;")
    ts_lines.append("")
    ts_lines.append("export const INSTRUCTIVO_WORD_FRAMES = {")
    for sid, rec in scene_records.items():
        ts_lines.append(f"  {sid}: {json.dumps(rec['keywords'], ensure_ascii=False)},")
    ts_lines.append("} as const;")
    ts_lines.append("")

    with open(TIMING_TS_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(ts_lines))
    print(f"Escrito: {TIMING_TS_PATH}")


if __name__ == "__main__":
    asyncio.run(main())

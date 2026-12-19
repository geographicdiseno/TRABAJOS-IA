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
import numpy as np
from google import genai
from google.genai import types

OUT_DIR = os.path.join("public", "assets", "voiceover")
TIMING_TS_PATH = os.path.join("src", "config", "votacionesVoiceTiming.ts")
CACHE_DIR = os.path.join(tempfile.gettempdir(), "votaciones-gemini-tts-cache-v1")
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(os.path.dirname(TIMING_TS_PATH), exist_ok=True)
os.makedirs(CACHE_DIR, exist_ok=True)

FPS = 30
SR = 44100
VOICE_DESIGN_MODEL = "gemini-3.8-flash-tts"
TTS_PRIMARY_MODEL = "gemini-3.8-flash-tts"
TTS_ALT_MODEL = "gemini-3.8-flash-lite-tts"

VOICE_PROFILE = {
    "display_name": "Camver Votaciones Locutora Natural CL",
    "gender": "female",
    "language_code": "es-419",
    "prompt": (
        "Warm, joyful, friendly Chilean young woman in her mid-20s with a bright, natural, "
        "approachable voice. Speaks with a genuine smile, lively conversational rhythm, "
        "crisp yet relaxed Latin American Spanish diction, subtle natural breathiness and "
        "authentic human warmth—like a cheerful community host inviting friends to participate, "
        "never robotic, never overly formal or announcer-like."
    ),
}

SCENES = [
    {
        "id": "s1",
        "file": "votaciones-s1.mp3",
        "voiceDelayFrames": 10,
        "postPadFrames": 16,
        "phrases": [
            {
                "text": "¡Hola! ¿Sabías que tú puedes ayudar a elegir la insignia del Cámver dos mil veintisiete?",
                "style": (
                    "Warm, bright, smiling Chilean young woman greeting friends naturally, "
                    "cheerful and inviting, conversational medium pace, authentic human enthusiasm."
                ),
                "pauseAfterSec": 0.22,
            },
            {
                "text": "Es súper fácil: entra a la página y pulsa el botón verde, Elige tu favorita.",
                "style": (
                    "Friendly, clear, encouraging tone, lightly emphasizing 'Elige tu favorita' "
                    "with a warm smile, smooth natural phrasing."
                ),
                "pauseAfterSec": 0.0,
            },
        ],
    },
    {
        "id": "s2",
        "file": "votaciones-s2.mp3",
        "voiceDelayFrames": 8,
        "postPadFrames": 16,
        "phrases": [
            {
                "text": (
                    "Al tocarlo, se abre al tiro la tarjeta con todas las insignias participantes, "
                    "ordenadas en tres categorías: A Mano, Talento Digital y Talento I A."
                ),
                "style": (
                    "Lively, crystal-clear, helpful young woman explaining excitedly with gentle "
                    "upbeat cadence on each of the three categories, natural Latin American Spanish."
                ),
                "pauseAfterSec": 0.20,
            },
            {
                "text": "Entra a la que quieras, desliza para mirar cada diseño y toca Votar en tu favorito.",
                "style": (
                    "Warm, friendly, easygoing step-by-step guidance, smiling voice with light "
                    "emphasis on 'Votar'."
                ),
                "pauseAfterSec": 0.0,
            },
        ],
    },
    {
        "id": "s3",
        "file": "votaciones-s3.mp3",
        "voiceDelayFrames": 8,
        "postPadFrames": 18,
        "phrases": [
            {
                "text": "La primera vez que votes, te va a pedir tu correo. ¡Ojo con esto!",
                "style": (
                    "Friendly, attentive, conversational tone, playfully alerting the listener on "
                    "'¡Ojo con esto!' like a helpful friend sharing a key tip."
                ),
                "pauseAfterSec": 0.22,
            },
            {
                "text": "Solo tienes que ingresarlo una única vez y pulsar Continuar y guardar.",
                "style": (
                    "Clear, slightly unhurried, reassuring and warm emphasis on 'una única vez', "
                    "effortless natural human speech."
                ),
                "pauseAfterSec": 0.20,
            },
            {
                "text": "Queda guardado en tu dispositivo, confirmas tu voto ¡y listo! Ya tienes tu primer voto registrado.",
                "style": (
                    "Upbeat, cheerful, satisfied celebration on '¡y listo!', bright warm smile in the voice."
                ),
                "pauseAfterSec": 0.0,
            },
        ],
    },
    {
        "id": "s4",
        "file": "votaciones-s4.mp3",
        "voiceDelayFrames": 8,
        "postPadFrames": 18,
        "phrases": [
            {
                "text": "Y aquí viene lo más importante: no te quedes solo con un voto.",
                "style": (
                    "Engaging, warm, leaned-in conversational emphasis, building friendly clarity."
                ),
                "pauseAfterSec": 0.20,
            },
            {
                "text": (
                    "Con ese mismo correo, sin volver a escribirlo, puedes dar un voto en A Mano, "
                    "un voto en Talento Digital y un voto en Talento I A."
                ),
                "style": (
                    "Crystal clear, rhythmic, upbeat enumeration stressing 'sin volver a escribirlo' "
                    "and giving a cheerful beat to each of the three categories."
                ),
                "pauseAfterSec": 0.22,
            },
            {
                "text": "Un voto por cada categoría, ¡y si después cambias de opinión, también lo puedes cambiar!",
                "style": (
                    "Warm, reassuring, joyful smile in the voice, natural conversational flow."
                ),
                "pauseAfterSec": 0.0,
            },
        ],
    },
    {
        "id": "s5",
        "file": "votaciones-s5.mp3",
        "voiceDelayFrames": 8,
        "postPadFrames": 26,
        "phrases": [
            {
                "text": "¡Anímate a participar y apoya los diseños de nuestro grupo!",
                "style": (
                    "Joyful, enthusiastic, heartfelt community warmth, inviting everyone to participate."
                ),
                "pauseAfterSec": 0.22,
            },
            {
                "text": "Entra ahora a la página, elige tus favoritos en las tres categorías ¡y haz que tu voto cuente!",
                "style": (
                    "Bright, smiling, energetic yet cordial closing call to action, "
                    "natural uplifting ending cadence."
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
    matches = glob.glob(f"node_modules/@remotion/compositor-*/{name}*", recursive=True)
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
    pad_sec: float = 0.035,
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
        ramp_in = np.sin(t) ** 2
        ramp_out = np.cos(t) ** 2
        y[:fade_n] *= ramp_in
        y[-fade_n:] *= ramp_out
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
    return biquad_filter(
        x, (1 + cw) / 2, -(1 + cw), (1 + cw) / 2, 1 + alpha, -2 * cw, 1 - alpha
    )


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
                            "annotations": [
                                {
                                    "type": "speech_metadata",
                                    "style": style,
                                }
                            ],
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


def master_studio_voice(mono: np.ndarray, active_mask: np.ndarray) -> tuple[np.ndarray, float, float]:
    y = highpass(mono.astype(np.float32), 80.0)
    y = peaking_eq(y, 2800.0, 1.2, q=0.9)
    y = peaking_eq(y, 6500.0, 0.8, q=1.0)

    speech_samples = y[active_mask] if np.any(active_mask) else y
    rms = float(np.sqrt(np.mean(speech_samples * speech_samples))) + 1e-6
    target_rms = 10.0 ** (-15.5 / 20.0)
    gain = min(3.2, target_rms / rms)
    y = y * gain

    # Limitador suave tanh manteniendo pico máximo <= 0.90 (sin clipping ni dureza)
    threshold = 0.72
    ceiling = 0.90
    headroom = ceiling - threshold
    abs_y = np.abs(y)
    over = abs_y > threshold
    if np.any(over):
        sign = np.sign(y[over])
        y[over] = sign * (threshold + headroom * np.tanh((abs_y[over] - threshold) / headroom))
    y = np.clip(y, -ceiling, ceiling)

    final_speech = y[active_mask] if np.any(active_mask) else y
    rms_db = 20.0 * math.log10(max(1e-6, float(np.sqrt(np.mean(final_speech * final_speech)))))
    peak_lin = max(1e-6, float(np.max(np.abs(y))))
    peak_db = 20.0 * math.log10(peak_lin)
    return y, rms_db, peak_db


def save_mono_mp3(ffmpeg_bin: str, audio: np.ndarray, out_mp3: str):
    pcm = np.clip(np.round(audio * 32767.0), -32767, 32767).astype(np.int16)
    wav_tmp = out_mp3 + ".tmp.wav"
    with wave.open(wav_tmp, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    subprocess.run(
        [ffmpeg_bin, "-y", "-v", "error", "-i", wav_tmp, "-c:a", "libmp3lame", "-b:a", "192k", out_mp3],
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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--scenes", nargs="*", default=None, help="IDs de escenas a regenerar (ej: s1 s3)")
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

    scene_records = {}
    cursor_frame = 0

    for sc in SCENES:
        sid = sc["id"]
        out_mp3 = os.path.join(OUT_DIR, sc["file"])
        delay = sc["voiceDelayFrames"]
        pad = sc["postPadFrames"]
        meta_cache = os.path.join(CACHE_DIR, f"{sid}-phrases-meta.json")

        should_synth = target_scenes is None or sid in target_scenes or not os.path.exists(out_mp3) or not os.path.exists(meta_cache)
        if should_synth:
            print(f"Generando {sid} ({sc['file']})...", flush=True)
            chunks: list[np.ndarray] = []
            mask_chunks: list[np.ndarray] = []
            phrase_frames: list[dict] = []
            sample_cursor = 0

            for idx, ph in enumerate(sc["phrases"]):
                x = synth_phrase(
                    client,
                    ffmpeg_bin,
                    voice_id,
                    ph["text"],
                    ph["style"],
                    f"{sid}-p{idx}",
                    use_cache=not args.no_cache,
                )
                # Nivelación suave inter-frase para coherencia antes del master global
                ph_rms = float(np.sqrt(np.mean(x * x))) + 1e-6
                x = x * min(2.0, (10.0 ** (-16.0 / 20.0)) / ph_rms)

                start_sec = sample_cursor / SR
                end_sec = (sample_cursor + len(x)) / SR
                phrase_frames.append(
                    {
                        "startFrame": delay + int(round(start_sec * FPS)),
                        "endFrame": delay + int(round(end_sec * FPS)),
                    }
                )
                chunks.append(x)
                mask_chunks.append(np.ones(len(x), dtype=bool))
                sample_cursor += len(x)

                pause_n = int(round(ph["pauseAfterSec"] * SR))
                if pause_n > 0:
                    chunks.append(np.zeros(pause_n, dtype=np.float32))
                    mask_chunks.append(np.zeros(pause_n, dtype=bool))
                    sample_cursor += pause_n

                time.sleep(0.25)

            full_audio = np.concatenate(chunks)
            active_mask = np.concatenate(mask_chunks)
            mastered, rms_db, peak_db = master_studio_voice(full_audio, active_mask)
            save_mono_mp3(ffmpeg_bin, mastered, out_mp3)
            with open(meta_cache, "w", encoding="utf-8") as mf:
                json.dump({"phrases": phrase_frames, "rms_db": round(rms_db, 2), "peak_db": round(peak_db, 2)}, mf)
        else:
            with open(meta_cache, "r", encoding="utf-8") as mf:
                meta = json.load(mf)
            phrase_frames = meta["phrases"]
            rms_db = meta["rms_db"]
            peak_db = meta["peak_db"]

        dur = probe_duration(ffprobe_bin, out_mp3)
        audio_frames = math.ceil(dur * FPS)
        scene_dur = delay + audio_frames + pad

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
    print(f"TOTAL_FRAMES = {total_frames} ({total_frames / FPS:.2f}s @ {FPS}fps)", flush=True)

    ts_lines = [
        "// Generado automáticamente por scripts/generate-votaciones-voiceover.py",
        f"export const VOTACIONES_FPS = {FPS} as const;",
        f"export const VOTACIONES_TOTAL_FRAMES = {total_frames} as const;",
        "",
        "export const VOTACIONES_TIMING = {",
    ]
    for sid, rec in scene_records.items():
        key = sid.upper()
        ts_lines.append(f"  {key}_FROM: {rec['from']},")
        ts_lines.append(f"  {key}_DUR: {rec['dur']},")
        ts_lines.append(f"  {key}_VOICE_DELAY: {rec['voiceDelay']},")
    ts_lines.append(f"  TOTAL_FRAMES: {total_frames},")
    ts_lines.append("} as const;")
    ts_lines.append("")
    ts_lines.append("export const VOTACIONES_PHRASES = {")
    for sid, rec in scene_records.items():
        ts_lines.append(f"  {sid}: {json.dumps(rec['phrases'], ensure_ascii=False)},")
    ts_lines.append("} as const;")
    ts_lines.append("")

    with open(TIMING_TS_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(ts_lines))
    print(f"Escrito: {TIMING_TS_PATH}", flush=True)


if __name__ == "__main__":
    main()

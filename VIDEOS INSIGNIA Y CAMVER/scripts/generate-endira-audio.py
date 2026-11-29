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

AUDIO_OUT = os.path.join("public", "audio", "endira")
TIMING_TS = os.path.join("src", "endira", "config", "endiraVoiceTiming.ts")
CACHE_DIR = os.path.join(tempfile.gettempdir(), "endira-gemini-tts-cache-v2")
os.makedirs(AUDIO_OUT, exist_ok=True)
os.makedirs(os.path.dirname(TIMING_TS), exist_ok=True)
os.makedirs(CACHE_DIR, exist_ok=True)

FPS = 60
SR = 44100
VOICE_DESIGN_MODEL = "gemini-3.8-flash-tts"
TTS_PRIMARY_MODEL = "gemini-3.8-flash-lite-tts"
TTS_ALT_MODEL = "gemini-3.8-flash-tts"

# Voces con energía eufórica de estadio/fogón integrada en el perfil base (Voice Design).
# Así Gemini 3.8 TTS proyecta gritos humanos reales con dicción chilena/latina clara sin sonar pasivo ni robótico.
VOICE_PROFILES = {
    "leader": {
        "display_name": "Endira Hype Leader CL",
        "gender": "male",
        "language_code": "es-419",
        "prompt": (
            "Loud, ecstatic, high-energy Chilean stadium announcer and rally leader in his early 20s, "
            "always shouting joyfully with booming euphoric excitement and clear Latin American Spanish diction."
        ),
    },
    "squad_salto": {
        "display_name": "Endira Hype Salto CL",
        "gender": "female",
        "language_code": "es-419",
        "prompt": (
            "Loud, ecstatic, overjoyed Chilean young woman in her early 20s cheering and shouting "
            "with explosive festival euphoria, bright enthusiastic voice, and crisp Latin American Spanish diction."
        ),
    },
    "squad_brazos": {
        "display_name": "Endira Hype Brazos CL",
        "gender": "male",
        "language_code": "es-419",
        "prompt": (
            "Loud, hyper-enthusiastic young adult man in his early 20s shouting joyfully like an ecstatic "
            "sports fan celebrating a victory, high energy and clear Latin American Spanish diction."
        ),
    },
    "squad_intenso": {
        "display_name": "Endira Hype Intenso CL",
        "gender": "male",
        "language_code": "es-419",
        "prompt": (
            "Booming, passionate Chilean young adult man in his early 20s shouting with triumphant pride "
            "and huge outdoor rally euphoria, powerful clear Latin American Spanish diction."
        ),
    },
    "squad_pelo": {
        "display_name": "Endira Hype Pelo CL",
        "gender": "female",
        "language_code": "es-419",
        "prompt": (
            "Exuberant, thrilled young adult woman in her early 20s shouting and cheering joyfully "
            "at a massive summer camp celebration, bright animated Latin American Spanish diction."
        ),
    },
}

# Mezcla coral estéreo apretada (clave de perfil, micro-retardo humano en seg, paneo L/R, ganancia)
SQUAD_CHORUS_LAYOUT = [
    ("squad_salto",   0.000, -0.58, 0.96),
    ("squad_brazos",  0.010, -0.18, 0.94),
    ("squad_intenso", 0.020, +0.22, 1.00),
    ("squad_pelo",    0.030, +0.58, 0.94),
]


def find_tool(name: str) -> str:
    t = shutil.which(name)
    if t:
        return t
    matches = glob.glob(f"node_modules/@remotion/compositor-*/{name}*", recursive=True)
    for m in matches:
        if m.lower().endswith(".exe"):
            return m
    raise RuntimeError(f"No se encontró {name}")


def call_with_retry(fn, label: str, max_retries: int = 6):
    """Reintenta ante límites RPM / errores transitorios; falla rápido ante cuota diaria agotada."""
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
                for k in ("429", "RESOURCE_EXHAUSTED", "503", "UNAVAILABLE", "timeout", "Timeout", "TimedOut", "ReadTimeout")
            )
            if not is_transient or attempt == max_retries - 1:
                raise
            print(f"[Retry {attempt + 1}/{max_retries}] {label}: esperando {delay:.1f}s ({exc.__class__.__name__})", flush=True)
            time.sleep(delay)
            delay = min(35.0, delay * 1.65)


def ensure_voices(client: genai.Client) -> dict[str, str]:
    """Recupera o crea las 5 voces eufóricas personalizadas de Endira en Gemini Voice Design."""
    existing = {}
    resp = call_with_retry(
        lambda: client.voices.list(type_=["prompted"], page_size=100),
        "voices.list",
    )
    for v in resp.voices or []:
        if v.display_name:
            existing[v.display_name] = v.id

    resolved: dict[str, str] = {}
    for key, spec in VOICE_PROFILES.items():
        dname = spec["display_name"]
        if dname in existing:
            resolved[key] = existing[dname]
            print(f"Voz reutilizada: {key} -> {resolved[key]} ({dname})", flush=True)
            continue

        created = call_with_retry(
            lambda s=spec: client.voices.create(
                store=True,
                voice={
                    "model": VOICE_DESIGN_MODEL,
                    "type": "prompted",
                    "display_name": s["display_name"],
                    "gender": s["gender"],
                    "language_code": s["language_code"],
                    "prompted": {"input": s["prompt"]},
                },
            ),
            f"voices.create({key})",
        )
        resolved[key] = created.id
        print(f"Voz creada: {key} -> {resolved[key]} ({dname})", flush=True)
        time.sleep(0.5)
    return resolved


def decode_wav_to_mono_float(ffmpeg_bin: str, wav_bytes: bytes, tag: str) -> np.ndarray:
    raw_wav = os.path.join(CACHE_DIR, f".tmp-{tag}.in.wav")
    resamp_wav = os.path.join(CACHE_DIR, f".tmp-{tag}.44k.wav")
    with open(raw_wav, "wb") as f:
        f.write(wav_bytes)
    subprocess.run(
        [ffmpeg_bin, "-y", "-v", "error", "-i", raw_wav, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", resamp_wav],
        check=True,
    )
    with wave.open(resamp_wav, "rb") as w:
        raw = w.readframes(w.getnframes())
    os.remove(raw_wav)
    os.remove(resamp_wav)
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def trim_silence(x: np.ndarray, thresh: float = 0.018, pad_sec: float = 0.018) -> np.ndarray:
    idx = np.where(np.abs(x) > thresh)[0]
    if len(idx) == 0:
        return x
    pad = int(pad_sec * SR)
    return x[max(0, int(idx[0]) - pad):min(len(x), int(idx[-1]) + pad)]


_ACTIVE_MODEL = TTS_PRIMARY_MODEL


def synth_gemini_tts(
    client: genai.Client,
    ffmpeg_bin: str,
    model_name: str,
    voice_id: str,
    text: str,
    style: str,
    tag: str,
    use_cache: bool = True,
) -> np.ndarray:
    """Sintetiza un grito expresivo con Gemini 3.8 TTS, fallback automático entre flash y flash-lite y caché por toma."""
    global _ACTIVE_MODEL
    effective_model = _ACTIVE_MODEL or model_name
    sig = hashlib.sha1(f"{voice_id}|{text}|{style}".encode("utf-8")).hexdigest()[:12]
    cache_wav = os.path.join(CACHE_DIR, f"{tag}-{sig}.wav")

    if use_cache and os.path.exists(cache_wav):
        with open(cache_wav, "rb") as f:
            wav_bytes = f.read()
        print(f"  [cache] {tag}", flush=True)
        return trim_silence(decode_wav_to_mono_float(ffmpeg_bin, wav_bytes, tag))

    def _run(m: str):
        return client.interactions.create(
            model=m,
            timeout=30.0,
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
    return trim_silence(decode_wav_to_mono_float(ffmpeg_bin, wav_bytes, tag))


def align_chorus_takes(ffmpeg_bin: str, takes: list[np.ndarray], tag_prefix: str) -> list[np.ndarray]:
    """
    Sincroniza las 4 voces del coro a una duración común con atempo transparente (0.82x..1.32x)
    para lograr un grito grupal compacto, alegre y explosivo sin efecto ardilla ni eco desfasado.
    """
    lengths = sorted(len(x) for x in takes)
    target_len = lengths[min(1, len(lengths) - 1)]
    aligned = []
    for idx, x in enumerate(takes):
        ratio = len(x) / max(1, target_len)
        tempo = max(0.82, min(1.32, ratio))
        if abs(tempo - 1.0) < 0.04:
            aligned.append(x)
            continue
        w_in = os.path.join(CACHE_DIR, f".al_in_{tag_prefix}_{idx}.wav")
        w_out = os.path.join(CACHE_DIR, f".al_out_{tag_prefix}_{idx}.wav")
        pcm = np.clip(np.round(x * 32767.0), -32767, 32767).astype(np.int16)
        with wave.open(w_in, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes(pcm.tobytes())
        subprocess.run(
            [ffmpeg_bin, "-y", "-v", "error", "-i", w_in, "-af", f"atempo={tempo:.3f}", "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", w_out],
            check=True,
        )
        with wave.open(w_out, "rb") as wf:
            y = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
        os.remove(w_in)
        os.remove(w_out)
        aligned.append(trim_silence(y))
    return aligned


def biquad_filter(x: np.ndarray, b0: float, b1: float, b2: float, a0: float, a1: float, a2: float) -> np.ndarray:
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


def peaking_eq(x: np.ndarray, fc: float, gain_db: float, q: float = 1.0) -> np.ndarray:
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * fc / SR
    alpha = math.sin(w0) / (2.0 * q)
    cw = math.cos(w0)
    return biquad_filter(
        x,
        1 + alpha * A, -2 * cw, 1 - alpha * A,
        1 + alpha / A, -2 * cw, 1 - alpha / A,
    )


def master_euphoric_shout(stereo: np.ndarray, space_wet: float = 0.13) -> np.ndarray:
    """
    Masterización natural de grito eufórico al aire libre:
    - Limpia retumbes graves (< 115 Hz) sin adelgazar el timbre
    - Presencia vocal clara (+2.6 dB @ 2.4 kHz, +1.5 dB @ 4.5 kHz) para energía viva
    - Reflexiones sutiles de patio/campamento para sensación real de amplitud y fiesta
    - Nivel RMS firme (-14.8 dBFS) con limitador suave transparente
    """
    reflections_lr = [
        [(0.019, 0.28), (0.043, 0.18), (0.079, 0.11), (0.122, 0.06)],
        [(0.023, 0.28), (0.050, 0.17), (0.088, 0.10), (0.135, 0.06)],
    ]
    tail_pad = int(0.18 * SR)
    out_ch = []

    for ch in range(2):
        x = stereo[:, ch].astype(np.float32)
        y = highpass(x, 115.0)
        y = peaking_eq(y, 2400.0, 2.6, q=0.9)
        y = peaking_eq(y, 4500.0, 1.5, q=1.1)

        rms = float(np.sqrt(np.mean(y * y))) + 1e-6
        target_rms = 10 ** (-14.8 / 20.0)
        gain = min(3.4, target_rms / rms)
        y = y * gain

        wet_src = lowpass(highpass(y, 300.0), 4400.0)
        buf = np.zeros(len(y) + tail_pad, dtype=np.float32)
        buf[:len(y)] += y
        for d_sec, g_tap in reflections_lr[ch]:
            d = int(d_sec * SR)
            buf[d:d + len(wet_src)] += wet_src * (g_tap * space_wet)
        out_ch.append(buf)

    res = np.stack(out_ch, axis=1)
    peak = float(np.max(np.abs(res))) if res.size else 1.0
    if peak > 0.92:
        res = np.tanh(res * (0.92 / peak) * 1.10) / math.tanh(1.10) * 0.94

    energy = np.max(np.abs(res), axis=1)
    nz = np.where(energy > 0.005)[0]
    if len(nz) > 0:
        res = res[:min(len(res), int(nz[-1]) + int(0.045 * SR))]
    return np.clip(res, -0.98, 0.98)


def mix_stereo(tracks: list[tuple[np.ndarray, float, float, float]]) -> np.ndarray:
    max_len = max(int(d * SR) + len(x) for x, d, _, _ in tracks)
    out = np.zeros((max_len, 2), dtype=np.float32)
    for x, delay_sec, pan, gain in tracks:
        st = int(delay_sec * SR)
        angle = (pan + 1.0) * math.pi * 0.25
        gl = math.cos(angle) * gain
        gr = math.sin(angle) * gain
        out[st:st + len(x), 0] += x * gl
        out[st:st + len(x), 1] += x * gr
    return out


def save_stereo_mp3(ffmpeg_bin: str, stereo: np.ndarray, out_mp3: str):
    if stereo.ndim == 1:
        stereo = np.stack([stereo, stereo], axis=1)
    pcm = np.clip(np.round(stereo * 32767.0), -32767, 32767).astype(np.int16)
    wav_tmp = out_mp3 + ".tmp.wav"
    with wave.open(wav_tmp, "wb") as w:
        w.setnchannels(2)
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
        capture_output=True, text=True, check=True,
    )
    return float(json.loads(p.stdout)["format"]["duration"])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--scenes", nargs="*", default=None, help="IDs de escenas a regenerar (ej: s1 s2 s6)")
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
            timeout=30000,
            retry_options=types.HttpRetryOptions(attempts=1),
        )
    )

    voices = ensure_voices(client)

    scene_specs = [
        {
            "id": "s1",
            "file": "voice-s1-quienes.mp3",
            "role": "leader",
            "text": "¡¿QUIÉNES SOMOS?!",
            "style": "screaming loudly in euphoria, ecstatic stadium hype announcer yelling to a cheering crowd",
            "voice_delay_f": 10,
            "post_pad_f": 24,
            "space_wet": 0.11,
        },
        {
            "id": "s2",
            "file": "voice-s2-scouts.mp3",
            "role": "squad",
            "text": "¡LOS ESCAUTS!",
            "styles": [
                "screaming joyfully in unison, ecstatic cheering stadium crowd",
                "shouting explosively and proudly like celebrating a goal",
                "roaring loudly in triumphant camp euphoria",
                "cheering and yelling with thrilled festival excitement",
            ],
            "voice_delay_f": 10,
            "post_pad_f": 24,
            "space_wet": 0.13,
        },
        {
            "id": "s3",
            "file": "voice-s3-grupo.mp3",
            "role": "leader",
            "text": "¡¿DE QUÉ GRUPO?!",
            "style": "screaming even louder in ecstatic rally hype, thrilled booming stadium energy",
            "voice_delay_f": 10,
            "post_pad_f": 22,
            "space_wet": 0.12,
        },
        {
            "id": "s4",
            "file": "voice-s4-santaisabel.mp3",
            "role": "squad",
            "text": "¡DEL SANTA ISABEL!",
            "styles": [
                "screaming proudly in pure euphoria, ecstatic cheering scout crowd",
                "shouting loudly and passionately with explosive team pride",
                "booming triumphant stadium yell full of joy",
                "cheering exuberantly at full happy festival volume",
            ],
            "voice_delay_f": 10,
            "post_pad_f": 26,
            "space_wet": 0.14,
        },
        {
            "id": "s5",
            "file": "voice-s5-donde.mp3",
            "role": "leader",
            "text": "¡¿Y DÓNDE VAMOS?!",
            "style": "screaming at absolute peak comedic euphoria, explosive thrilled stadium host yelling at maximum hype",
            "voice_delay_f": 10,
            "post_pad_f": 20,
            "space_wet": 0.13,
        },
        {
            "id": "s6",
            "file": "voice-s6-endira.mp3",
            "role": "squad",
            "text": "¡AL ENDIRA!",
            "styles": [
                "screaming in absolute victorious euphoria, explosive festival roar",
                "yelling at maximum ecstatic hype celebrating a huge trip",
                "roaring loudly in pure triumph and camp celebration",
                "screaming and cheering wildly with overwhelming joy",
            ],
            "add_cheers": True,
            "voice_delay_f": 12,
            "post_pad_f": 48,
            "space_wet": 0.17,
        },
    ]

    timing_data = {}
    cursor = 0

    for spec in scene_specs:
        sid = spec["id"]
        out_mp3 = os.path.join(AUDIO_OUT, spec["file"])

        if target_scenes is None or sid in target_scenes or not os.path.exists(out_mp3):
            print(f"Generando {sid} ({spec['file']})...", flush=True)
            if spec["role"] == "leader":
                lead = synth_gemini_tts(
                    client,
                    ffmpeg_bin,
                    args.model,
                    voices["leader"],
                    spec["text"],
                    spec["style"],
                    f"{sid}-leader",
                    use_cache=not args.no_cache,
                )
                mixed = mix_stereo([(lead, 0.0, 0.0, 1.0)])
                final_st = master_euphoric_shout(mixed, space_wet=spec["space_wet"])
                save_stereo_mp3(ffmpeg_bin, final_st, out_mp3)
            else:
                raw_takes = []
                for idx, (vkey, _, _, _) in enumerate(SQUAD_CHORUS_LAYOUT):
                    x = synth_gemini_tts(
                        client,
                        ffmpeg_bin,
                        args.model,
                        voices[vkey],
                        spec["text"],
                        spec["styles"][idx],
                        f"{sid}-{vkey}",
                        use_cache=not args.no_cache,
                    )
                    raw_takes.append(x)
                    time.sleep(0.3)

                aligned_takes = align_chorus_takes(ffmpeg_bin, raw_takes, sid)
                tracks = [
                    (aligned_takes[idx], vdelay, vpan, vgain)
                    for idx, (_, vdelay, vpan, vgain) in enumerate(SQUAD_CHORUS_LAYOUT)
                ]

                if spec.get("add_cheers"):
                    core_end = max(d + len(x) / SR for x, d, _, _ in tracks)
                    cheer_start = max(0.55, core_end - 0.12)
                    cheers = [
                        ("¡WOOO! <cheer>", "squad_salto",  "ecstatic joyful cheering", 0.00, -0.55, 0.56),
                        ("¡SÍÍÍ! <cheer>", "squad_brazos", "explosive happy cheering", 0.04, +0.55, 0.54),
                    ]
                    for c_idx, (ctext, cvkey, cstyle, coff, cpan, cgain) in enumerate(cheers):
                        cx = synth_gemini_tts(
                            client,
                            ffmpeg_bin,
                            args.model,
                            voices[cvkey],
                            ctext,
                            cstyle,
                            f"{sid}-cheer{c_idx}",
                            use_cache=not args.no_cache,
                        )
                        tracks.append((cx, cheer_start + coff, cpan, cgain))
                        time.sleep(0.3)

                mixed = mix_stereo(tracks)
                final_st = master_euphoric_shout(mixed, space_wet=spec["space_wet"])
                save_stereo_mp3(ffmpeg_bin, final_st, out_mp3)

        dur = probe_duration(ffprobe_bin, out_mp3)
        audio_frames = math.ceil(dur * FPS)
        min_dur = 180 if sid == "s6" else 108
        scene_dur = max(min_dur, spec["voice_delay_f"] + audio_frames + spec["post_pad_f"])
        timing_data[sid] = {
            "from": cursor,
            "dur": scene_dur,
            "voiceDelay": spec["voice_delay_f"],
            "audioFrames": audio_frames,
            "file": f"audio/endira/{spec['file']}",
        }
        print(
            f"{spec['file']}: {dur:.2f}s ({audio_frames}f) -> "
            f"scene=[{cursor}, +{scene_dur}f] ({scene_dur / FPS:.2f}s)",
            flush=True,
        )
        cursor += scene_dur

    outro_dur = 165
    print(f"TOTAL 6 ESCENAS = {cursor}f ({cursor / FPS:.2f}s @ {FPS}fps)", flush=True)

    ts = [
        "// Generado automáticamente por scripts/generate-endira-audio.py",
        f"export const ENDIRA_FPS = {FPS} as const;",
        f"export const ENDIRA_OUTRO_FRAMES = {outro_dur} as const;",
        f"export const ENDIRA_CORE_TOTAL_FRAMES = {cursor} as const;",
        "",
        "export const ENDIRA_SCENE_TIMING = {",
    ]
    for sid, rec in timing_data.items():
        ts.append(f"  {sid}: {{")
        ts.append(f"    from: {rec['from']},")
        ts.append(f"    dur: {rec['dur']},")
        ts.append(f"    voiceDelay: {rec['voiceDelay']},")
        ts.append(f"    audioFrames: {rec['audioFrames']},")
        ts.append(f"    file: '{rec['file']}',")
        ts.append("  },")
    ts.append("} as const;")
    ts.append("")
    ts.append("export const ENDIRA_SFX = {")
    ts.append("  pop: 'audio/endira/sfx-pop.mp3',")
    ts.append("  boom: 'audio/endira/sfx-boom.mp3',")
    ts.append("  boing: 'audio/endira/sfx-boing.mp3',")
    ts.append("  climax: 'audio/endira/sfx-climax.mp3',")
    ts.append("} as const;")
    ts.append("")

    with open(TIMING_TS, "w", encoding="utf-8") as f:
        f.write("\n".join(ts))
    print(f"Wrote {TIMING_TS}", flush=True)


if __name__ == "__main__":
    main()

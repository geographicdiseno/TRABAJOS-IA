"""
Prepara la pista musical de fondo aprobada ("Fresh - Ikson" @ aRDEyTeVZg8) para VotacionesVideo (74.333s = 2230 frames @ 30fps):
- Ajuste de tempo sutil (+2.2%, ~118.5 BPM, 1 compás = 2.025s) preservando tono para clavar las caídas con cada escena:
  1) Act 1 (0.00..12.14s | Bar 2..7): intro cálida de piano/marimba + subida justo al clic inicial
  2) Act 2 (12.14..28.34s | Bar 8..15): Drop 1 tropical al abrir "Elige tu categoría"
  3) Act 3 (28.34..44.54s | Bar 40..47): Breakdown de piano enfocado en "correo 1 vez" + redoble hacia Escena 4
  4) Act 4 (44.54..64.79s | Bar 64..73): Gran coro con saxo al abrir "Los 3 votos"
  5) Act 5 (64.79..74.33s | Bar 82..85 + Bar 88): Cierre cálido de piano/saxo con acorde resolutivo sostenido
- Ecualización Mid/Side (corte limpio de subgraves, bolsillo vocal Mid en 220 Hz / 1.6 kHz / 3.2 kHz manteniendo brillo Side)
  y techo suave en -3.2 dBFS para sumar con la locución sin clipping.
"""

import glob
import math
import os
import shutil
import subprocess
import tempfile
import wave
import numpy as np
from scipy.signal import sosfiltfilt

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_WAV = r"C:\Users\user\.gemini\antigravity\brain\445c1f6b-bfaa-4447-ba5d-d7a7bf4c9de4\scratch\votaciones-music-alt-raw.wav"
OUT_MP3 = os.path.join(ROOT, "public", "assets", "audio", "votaciones-fresh-bg.mp3")
TEST_MIX_MP3 = r"C:\Users\user\.gemini\antigravity\brain\445c1f6b-bfaa-4447-ba5d-d7a7bf4c9de4\scratch\votaciones-mix-test.mp3"

SR = 48000
FPS = 30
TOTAL_FRAMES = 2230
TARGET_DURATION_S = TOTAL_FRAMES / FPS  # 74.3333s
TEMPO_SCALE = 1.022

# Downbeats medidos sobre Ikson - Fresh (48 kHz)
B2 = 4.285
B8 = 16.696
B16 = 33.246
B40 = 82.896
B48 = 99.456
B64 = 132.542
B74 = 153.247
B82 = 169.805
B86 = 178.084
B88 = 182.260
XFADE_S = 0.036

SCENE_VOICE = [
    ("votaciones-s1.mp3", 0, 10),
    ("votaciones-s2.mp3", 349, 8),
    ("votaciones-s3.mp3", 858, 8),
    ("votaciones-s4.mp3", 1343, 8),
    ("votaciones-s5.mp3", 1920, 8),
]

# Ventanas reales de voz activa (idéntico a VOTACIONES_SPEECH_BLOCKS en src/VotacionesVideo.tsx)
SPEECH_BLOCKS = [
    (14.5, 168.1), (182.5, 217.0), (226.3, 289.0), (299.8, 330.1),
    (357.0, 552.3), (569.1, 582.6), (597.0, 711.9), (721.8, 838.5),
    (866.0, 935.6), (947.9, 966.8), (982.7, 1322.0),
    (1351.0, 1402.3), (1414.9, 1898.5),
    (1928.0, 2029.7), (2040.5, 2201.9),
]

VOICE_VOLUME = 0.90
SHORT_VOL = 0.56
MID_VOL = 0.68
OPEN_VOL = 0.88


def find_tool(name: str) -> str:
    t = shutil.which(name)
    if t:
        return t
    matches = glob.glob(
        os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", f"{name}*"),
        recursive=True,
    )
    for m in matches:
        if m.lower().endswith(".exe"):
            return m
    raise RuntimeError(f"No se encontró {name}")


def db(x: np.ndarray) -> float:
    return 20.0 * math.log10(float(np.sqrt(np.mean(x * x))) + 1e-12)


def peak_db(x: np.ndarray) -> float:
    return 20.0 * math.log10(float(np.max(np.abs(x))) + 1e-12)


def decode_audio(ffmpeg_bin: str, path: str, channels: int = 2) -> np.ndarray:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_path = tmp.name
    try:
        subprocess.run(
            [ffmpeg_bin, "-y", "-v", "error", "-i", path, "-ac", str(channels), "-ar", str(SR), "-c:a", "pcm_s16le", tmp_path],
            check=True,
        )
        with wave.open(tmp_path, "rb") as w:
            raw = w.readframes(w.getnframes())
        arr = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
        return arr.reshape(-1, channels) if channels > 1 else arr
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def encode_mp3(ffmpeg_bin: str, stereo: np.ndarray, out_mp3: str):
    os.makedirs(os.path.dirname(out_mp3), exist_ok=True)
    pcm = np.clip(np.round(stereo * 32767.0), -32767, 32767).astype(np.int16)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_wav = tmp.name
    try:
        with wave.open(tmp_wav, "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(pcm.tobytes())
        subprocess.run(
            [ffmpeg_bin, "-y", "-v", "error", "-i", tmp_wav, "-c:a", "libmp3lame", "-b:a", "192k", out_mp3],
            check=True,
        )
    finally:
        if os.path.exists(tmp_wav):
            os.remove(tmp_wav)


def time_stretch_ffmpeg(ffmpeg_bin: str, stereo: np.ndarray, factor: float) -> np.ndarray:
    pcm = np.clip(np.round(stereo * 32767.0), -32767, 32767).astype(np.int16)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as ti, tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as to:
        tmp_in, tmp_out = ti.name, to.name
    try:
        with wave.open(tmp_in, "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(pcm.tobytes())
        subprocess.run(
            [ffmpeg_bin, "-y", "-v", "error", "-i", tmp_in, "-af", f"atempo={factor:.5f}", "-c:a", "pcm_s16le", tmp_out],
            check=True,
        )
        with wave.open(tmp_out, "rb") as w:
            raw = w.readframes(w.getnframes())
        return (np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0).reshape(-1, 2)
    finally:
        for p in (tmp_in, tmp_out):
            if os.path.exists(p):
                os.remove(p)


def biquad_sos_highpass(fc: float, q: float = 0.707) -> np.ndarray:
    w0 = 2.0 * math.pi * fc / SR
    alpha = math.sin(w0) / (2.0 * q)
    cw = math.cos(w0)
    b0, b1, b2 = (1.0 + cw) / 2.0, -(1.0 + cw), (1.0 + cw) / 2.0
    a0, a1, a2 = 1.0 + alpha, -2.0 * cw, 1.0 - alpha
    return np.array([[b0 / a0, b1 / a0, b2 / a0, 1.0, a1 / a0, a2 / a0]], dtype=np.float64)


def biquad_sos_peaking(fc: float, gain_db: float, q: float = 0.8) -> np.ndarray:
    a_amp = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * fc / SR
    alpha = math.sin(w0) / (2.0 * q)
    cw = math.cos(w0)
    b0, b1, b2 = 1.0 + alpha * a_amp, -2.0 * cw, 1.0 - alpha * a_amp
    a0, a1, a2 = 1.0 + alpha / a_amp, -2.0 * cw, 1.0 - alpha / a_amp
    return np.array([[b0 / a0, b1 / a0, b2 / a0, 1.0, a1 / a0, a2 / a0]], dtype=np.float64)


def apply_zero_phase(x: np.ndarray, sos: np.ndarray) -> np.ndarray:
    return sosfiltfilt(sos, x.astype(np.float64)).astype(np.float32)


def splice_equal_power(a: np.ndarray, b: np.ndarray, xfade_sec: float = XFADE_S) -> np.ndarray:
    xf = max(16, int(round(xfade_sec * SR)))
    t = np.linspace(0.0, 1.0, xf, dtype=np.float32)[:, None]
    out = np.zeros((len(a) + len(b) - xf, 2), dtype=np.float32)
    out[: len(a) - xf] = a[:-xf]
    out[len(a) - xf : len(a)] = a[-xf:] * np.cos(t * math.pi * 0.5) + b[:xf] * np.sin(t * math.pi * 0.5)
    out[len(a) :] = b[xf:]
    return out


def sl(src: np.ndarray, t0: float, t1: float, xf_pad_s: float = 0.0) -> np.ndarray:
    return src[int(round(t0 * SR)) : int(round((t1 + xf_pad_s) * SR))].copy()


def build_arranged_bed(ffmpeg_bin: str, raw: np.ndarray) -> np.ndarray:
    src = time_stretch_ffmpeg(ffmpeg_bin, raw, TEMPO_SCALE)
    scale = 1.0 / TEMPO_SCALE
    xs = XFADE_S

    s1 = sl(src, B2 * scale, B8 * scale, xs) * (10.0 ** (4.8 / 20.0))
    s2 = sl(src, B8 * scale, B16 * scale, xs) * (10.0 ** (-0.5 / 20.0))

    s3 = sl(src, B40 * scale, B48 * scale, xs)
    t_s3 = np.arange(len(s3), dtype=np.float32) / SR
    s3 *= (10.0 ** (np.interp(t_s3, [0.0, 11.5, 16.2], [5.4, 5.4, 3.0]) / 20.0))[:, None]

    s4 = sl(src, B64 * scale, B74 * scale, xs) * (10.0 ** (-1.4 / 20.0))
    s5 = sl(src, B82 * scale, B86 * scale, xs) * (10.0 ** (4.8 / 20.0))

    bed_pre = splice_equal_power(splice_equal_power(splice_equal_power(splice_equal_power(s1, s2, xs), s3, xs), s4, xs), s5, xs)
    target_n = int(round(TARGET_DURATION_S * SR))
    need_tail = target_n - (len(bed_pre) - int(round(xs * SR)))

    i_b88 = int(round(B88 * scale * SR))
    s6 = src[i_b88 : i_b88 + max(need_tail, int(1.0 * SR))].copy()
    if len(s6) < need_tail:
        s6 = np.vstack([s6, np.zeros((need_tail - len(s6), 2), dtype=np.float32)])
    s6 = s6[:need_tail]
    t_s6 = np.arange(len(s6), dtype=np.float32) / SR
    s6 *= (10.0 ** (np.interp(t_s6, [0.0, 0.5, 1.3, 1.5], [5.5, 7.5, 11.5, 11.5]) / 20.0))[:, None]

    bed = splice_equal_power(bed_pre, s6, xs)[:target_n]

    fi = int(0.025 * SR)
    bed[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)[:, None]
    fo = int(0.320 * SR)
    bed[-fo:] *= (np.cos(np.linspace(0.0, math.pi * 0.5, fo, dtype=np.float32)) ** 2)[:, None]
    return bed


def master_musical_bed(stereo: np.ndarray) -> np.ndarray:
    mid = 0.5 * (stereo[:, 0] + stereo[:, 1])
    side = 0.5 * (stereo[:, 0] - stereo[:, 1])

    mid = apply_zero_phase(mid, biquad_sos_highpass(42.0))
    side = apply_zero_phase(side, biquad_sos_highpass(130.0))
    mid = apply_zero_phase(mid, biquad_sos_peaking(220.0, -0.9 * 0.5, q=0.80))
    mid = apply_zero_phase(mid, biquad_sos_peaking(1600.0, -2.6 * 0.5, q=0.70))
    mid = apply_zero_phase(mid, biquad_sos_peaking(3200.0, -2.0 * 0.5, q=0.90))

    res = np.stack([mid + side, mid - side], axis=1)

    ref = res[int(12.2 * SR) : int(28.0 * SR)]
    rms = float(np.sqrt(np.mean(ref * ref))) + 1e-9
    res *= (10.0 ** (-15.4 / 20.0)) / rms

    ceil = 10.0 ** (-3.2 / 20.0)
    thresh = 0.58
    if float(np.max(np.abs(res))) > ceil:
        abs_r = np.abs(res)
        over = np.maximum(0.0, abs_r - thresh)
        mag = np.where(abs_r <= thresh, abs_r, thresh + (ceil - thresh) * np.tanh(over / (ceil - thresh + 1e-9)))
        res = np.sign(res) * mag
    return res.astype(np.float32)


def speech_floor(frame_f: float) -> float:
    t = frame_f / FPS
    if t < 12.14 or (28.34 <= t < 41.0) or t >= 64.79:
        return 0.44
    return 0.36


def compute_ducking_curve() -> np.ndarray:
    keys = [0.0, 3.0]
    vols = [0.0, 0.82]
    for i, (st, en) in enumerate(SPEECH_BLOCKS):
        prev_en = 0.0 if i == 0 else SPEECH_BLOCKS[i - 1][1]
        gap_before = st - prev_en
        gap_vol = OPEN_VOL if gap_before >= 19.0 else (MID_VOL if gap_before >= 12.0 else SHORT_VOL)
        att_start = max(3.5 if i == 0 else keys[-1] + 0.5, st - 4.0)
        keys.extend([att_start, st])
        vols.extend([0.82 if i == 0 else gap_vol, speech_floor(st)])

        next_st = TOTAL_FRAMES if i + 1 == len(SPEECH_BLOCKS) else SPEECH_BLOCKS[i + 1][0]
        gap_after = next_st - en
        next_vol = (0.90 if i + 1 == len(SPEECH_BLOCKS) else OPEN_VOL) if gap_after >= 19.0 else (MID_VOL if gap_after >= 12.0 else SHORT_VOL)
        rel_end = min(next_st - 4.5, en + 6.0)
        if rel_end <= en + 0.5:
            rel_end = en + max(1.0, gap_after * 0.45)
        keys.extend([en, rel_end])
        vols.extend([speech_floor(en), next_vol])

    keys.extend([TOTAL_FRAMES - 10.0, float(TOTAL_FRAMES)])
    vols.extend([0.90, 0.0])

    sample_frames = np.arange(int(round(TARGET_DURATION_S * SR)), dtype=np.float32) * (FPS / SR)
    return np.interp(sample_frames, keys, vols).astype(np.float32)[:, None]


def main():
    ffmpeg_bin = find_tool("ffmpeg")
    if not os.path.exists(RAW_WAV):
        raise FileNotFoundError(f"Falta archivo descargado: {RAW_WAV}")

    raw = decode_audio(ffmpeg_bin, RAW_WAV, channels=2)
    bed = master_musical_bed(build_arranged_bed(ffmpeg_bin, raw))
    encode_mp3(ffmpeg_bin, bed, OUT_MP3)
    print(f"Generado: {OUT_MP3} | dur={len(bed)/SR:.3f}s | peak={peak_db(bed):.1f} dBFS")

    env = compute_ducking_curve()
    music_bed = bed[: len(env)] * env
    mix = music_bed.copy()
    for fname, s_from, delay in SCENE_VOICE:
        vo_path = os.path.join(ROOT, "public", "assets", "voiceover", fname)
        vo = decode_audio(ffmpeg_bin, vo_path, channels=1) * (VOICE_VOLUME * 0.7071)
        st = int(round(((s_from + delay) / FPS) * SR))
        en = min(len(mix), st + len(vo))
        mix[st:en, 0] += vo[: en - st]
        mix[st:en, 1] += vo[: en - st]

    encode_mp3(ffmpeg_bin, np.clip(mix, -0.98, 0.98), TEST_MIX_MP3)
    print(f"Mezcla de prueba Remotion-fiel lista: {TEST_MIX_MP3} | peak={peak_db(mix):.2f} dBFS | rms={db(mix):.2f} dBFS")


if __name__ == "__main__":
    main()

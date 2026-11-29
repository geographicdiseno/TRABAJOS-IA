"""
Prepara las pistas instrumentales continuas de "Take on Me" (a-ha) para ENDIRA:
1) `public/audio/endira/take-on-me-endira.mp3` (Video maestro encadenado):
   - [0.000s .. 15.634s]: Tambores pickup + riff clásico (`18.792s -> 34.426s`, Compases 0..11)
     cubre íntegramente Escenas 01..06 (`15.32s`) y aterriza en Beat 1 justo al abrir el mapa.
   - [15.634s .. 27.018s]: Puente instrumental viajero/aventurero de Take On Me (`122.761s -> 134.145s`,
     8 compases = 11.38s de teclados/synth en movimiento continuo sin voces) unido exactamente en Beat 1
     para acompañar toda la Escena 07 (`Scene07_MapaRuta`).
   - [27.018s .. 42.496s]: Reprise instrumental del synth principal (`139.867s -> 155.345s`, 15.48s)
     para futuras escenas con personajes y Outro sin ningún ingreso vocal.
2) `public/audio/endira/take-on-me-ruta.mp3` (Composición aislada `EndiraMapaRuta` / `16x9`):
   - Inicia limpio en Beat 1 del puente viajero (`122.761s -> 134.145s` + cola del reprise).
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
SRC_MP3 = os.path.join(ROOT, "public", "audio", "endira", "Take On Me.mp3")
OUT_MASTER_MP3 = os.path.join(ROOT, "public", "audio", "endira", "take-on-me-endira.mp3")
OUT_RUTA_MP3 = os.path.join(ROOT, "public", "audio", "endira", "take-on-me-ruta.mp3")

SR = 44100

# Timestamps exactos medidos por detección de transiente de bombo (1 compás = 1.4230s @ 168.66 BPM):
DRUM_PICKUP_START_S = 18.792  # Bar 0 Beat 1 (kick @ 18.831s)
BAR11_SPLIT_S = 34.426        # Bar 11 Beat 1 (kick @ 34.465s) -> 15.634s en master (f938, apertura mapa)
TRAVEL_START_S = 122.761      # Bar 73 Beat 1 (kick @ 122.800s) -> puente synth viajero puro instrumental
TRAVEL_END_S = 134.145        # Bar 81 Beat 1 (8 compases = 11.384s exactos)
REPRISE_START_S = 139.867     # Bar 85 Beat 1 (kick @ 139.906s) -> reprise synth instrumental
REPRISE_END_S = 155.345       # Bar 96 Beat 1 (antes de la voz del verso 3)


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


def decode_stereo(ffmpeg_bin: str, path: str) -> np.ndarray:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_path = tmp.name
    try:
        subprocess.run(
            [ffmpeg_bin, "-y", "-v", "error", "-i", path, "-ac", "2", "-ar", str(SR), "-c:a", "pcm_s16le", tmp_path],
            check=True,
        )
        with wave.open(tmp_path, "rb") as w:
            raw = w.readframes(w.getnframes())
        return (np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0).reshape(-1, 2)
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def encode_mp3(ffmpeg_bin: str, stereo: np.ndarray, out_mp3: str):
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
            [ffmpeg_bin, "-y", "-v", "error", "-i", tmp_wav, "-c:a", "libmp3lame", "-b:a", "256k", out_mp3],
            check=True,
        )
    finally:
        if os.path.exists(tmp_wav):
            os.remove(tmp_wav)


def biquad_sos_highpass(fc: float, q: float = 0.707) -> np.ndarray:
    w0 = 2.0 * math.pi * fc / SR
    alpha = math.sin(w0) / (2.0 * q)
    cw = math.cos(w0)
    b0, b1, b2 = (1 + cw) / 2, -(1 + cw), (1 + cw) / 2
    a0, a1, a2 = 1 + alpha, -2 * cw, 1 - alpha
    return np.array([[b0 / a0, b1 / a0, b2 / a0, 1.0, a1 / a0, a2 / a0]], dtype=np.float64)


def biquad_sos_peaking(fc: float, gain_db: float, q: float = 1.0) -> np.ndarray:
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * fc / SR
    alpha = math.sin(w0) / (2.0 * q)
    cw = math.cos(w0)
    b0, b1, b2 = 1 + alpha * A, -2 * cw, 1 - alpha * A
    a0, a1, a2 = 1 + alpha / A, -2 * cw, 1 - alpha / A
    return np.array([[b0 / a0, b1 / a0, b2 / a0, 1.0, a1 / a0, a2 / a0]], dtype=np.float64)


def biquad_sos_highshelf(fc: float, gain_db: float, s: float = 0.85) -> np.ndarray:
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * fc / SR
    cw = math.cos(w0)
    sw = math.sin(w0)
    alpha = (sw / 2.0) * math.sqrt((A + 1.0 / A) * (1.0 / s - 1.0) + 2.0)
    t = 2.0 * math.sqrt(A) * alpha
    b0 = A * ((A + 1) + (A - 1) * cw + t)
    b1 = -2 * A * ((A - 1) + (A + 1) * cw)
    b2 = A * ((A + 1) + (A - 1) * cw - t)
    a0 = (A + 1) - (A - 1) * cw + t
    a1 = 2 * ((A - 1) - (A + 1) * cw)
    a2 = (A + 1) - (A - 1) * cw - t
    return np.array([[b0 / a0, b1 / a0, b2 / a0, 1.0, a1 / a0, a2 / a0]], dtype=np.float64)


def apply_zero_phase(x: np.ndarray, sos: np.ndarray) -> np.ndarray:
    return sosfiltfilt(sos, x.astype(np.float64)).astype(np.float32)


def eq_peaking(x: np.ndarray, fc: float, gain_db: float, q: float = 1.0) -> np.ndarray:
    return apply_zero_phase(x, biquad_sos_peaking(fc, gain_db * 0.5, q))


def eq_highshelf(x: np.ndarray, fc: float, gain_db: float, s: float = 0.85) -> np.ndarray:
    return apply_zero_phase(x, biquad_sos_highshelf(fc, gain_db * 0.5, s))


def eq_highpass(x: np.ndarray, fc: float, q: float = 0.707) -> np.ndarray:
    return apply_zero_phase(x, biquad_sos_highpass(fc, q))


def splice_equal_power(a: np.ndarray, b: np.ndarray, xfade_sec: float = 0.032) -> np.ndarray:
    xf = max(16, int(round(xfade_sec * SR)))
    t = np.linspace(0.0, 1.0, xf, dtype=np.float32)[:, None]
    w_out = np.cos(t * math.pi * 0.5)
    w_in = np.sin(t * math.pi * 0.5)
    out = np.zeros((len(a) + len(b) - xf, 2), dtype=np.float32)
    out[: len(a) - xf] = a[:-xf]
    out[len(a) - xf : len(a)] = a[-xf:] * w_out + b[:xf] * w_in
    out[len(a) :] = b[xf:]
    return out


def match_rms(seg: np.ndarray, target_rms: float) -> np.ndarray:
    cur = float(np.sqrt(np.mean(seg * seg))) + 1e-9
    return seg * (target_rms / cur)


def build_arrangements(src: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    i0 = int(round(DRUM_PICKUP_START_S * SR))
    i11 = int(round(BAR11_SPLIT_S * SR))
    it0 = int(round(TRAVEL_START_S * SR))
    it1 = int(round(TRAVEL_END_S * SR))
    ir0 = int(round(REPRISE_START_S * SR))
    ir1 = int(round(REPRISE_END_S * SR))

    part1 = src[i0:i11].copy()
    fi = int(0.006 * SR)
    part1[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)[:, None]

    # Igualar RMS del puente viajero y del reprise al cuerpo del riff de Parte 1
    ref_rms = float(np.sqrt(np.mean(part1[int(2.0 * SR) : int(14.5 * SR)] ** 2))) + 1e-9
    travel = match_rms(src[it0:it1].copy(), ref_rms * 1.02)
    reprise = match_rms(src[ir0:ir1].copy(), ref_rms * 1.00)

    # 1) Master continuo: Parte 1 -> Puente viajero (en Beat 1 exacto) -> Reprise instrumental
    master = splice_equal_power(part1, travel, xfade_sec=0.036)
    master = splice_equal_power(master, reprise, xfade_sec=0.036)

    fo_end = int(0.350 * SR)
    master[-fo_end:] *= np.linspace(1.0, 0.0, fo_end, dtype=np.float32)[:, None]

    # 2) Track standalone para composición aislada EndiraMapaRuta: arranca directo en el puente viajero
    ruta_only = splice_equal_power(travel.copy(), reprise[: int(4.5 * SR)].copy(), xfade_sec=0.036)
    ruta_only[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)[:, None]
    ruta_only[-fo_end:] *= np.linspace(1.0, 0.0, fo_end, dtype=np.float32)[:, None]

    return master, ruta_only


def master_inspiring_track(stereo: np.ndarray) -> np.ndarray:
    mid = 0.5 * (stereo[:, 0] + stereo[:, 1])
    side = 0.5 * (stereo[:, 0] - stereo[:, 1])

    mid = eq_highpass(mid, 34.0)
    side = eq_highpass(side, 130.0)

    mid = eq_peaking(mid, 72.0, +2.6, q=0.95)
    mid = eq_peaking(mid, 130.0, +1.2, q=1.10)
    mid = eq_peaking(mid, 2200.0, -2.2, q=0.85)
    mid = eq_peaking(mid, 4200.0, -1.2, q=1.10)

    side = eq_peaking(side, 3800.0, +1.5, q=0.90)
    side = eq_highshelf(side, 8000.0, +1.2, s=0.85)
    side = side * (10.0 ** (2.0 / 20.0))

    res = np.stack([mid + side, mid - side], axis=1)

    ref = res[int(1.5 * SR) : min(len(res), int(14.5 * SR))]
    rms = float(np.sqrt(np.mean(ref * ref))) + 1e-9
    target_rms = 10.0 ** (-10.8 / 20.0)
    res = res * (target_rms / rms)

    drive = 1.28
    ceiling = 10.0 ** (-0.8 / 20.0)
    res = (np.tanh(res * drive) / math.tanh(drive)) * ceiling

    peak = float(np.max(np.abs(res)))
    if peak > ceiling:
        res = res * (ceiling / peak)
    return res.astype(np.float32)


def main():
    if not os.path.exists(SRC_MP3):
        raise FileNotFoundError(f"No se encontró el origen: {SRC_MP3}")
    ffmpeg_bin = find_tool("ffmpeg")
    print(f"Decodificando {SRC_MP3}...")
    src = decode_stereo(ffmpeg_bin, SRC_MP3)

    master_arr, ruta_arr = build_arrangements(src)
    master_fin = master_inspiring_track(master_arr)
    ruta_fin = master_inspiring_track(ruta_arr)

    encode_mp3(ffmpeg_bin, master_fin, OUT_MASTER_MP3)
    encode_mp3(ffmpeg_bin, ruta_fin, OUT_RUTA_MP3)

    print(f"Generado MASTER: {OUT_MASTER_MP3} ({len(master_fin)/SR:.2f}s)")
    print(f"Generado RUTA  : {OUT_RUTA_MP3} ({len(ruta_fin)/SR:.2f}s)")


if __name__ == "__main__":
    main()

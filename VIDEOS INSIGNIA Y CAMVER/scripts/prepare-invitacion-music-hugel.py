"""
Arreglo musical a medida de "Movin' To The Sun" (HUGEL, Ultra Naté, Imael Angel)
para InvitacionCamverVideo (1280 frames @ 30fps = 42.667s, 125.00 BPM exactos, 1 compás = 1.920s):

Estructura 100% alineada a frases de 4/8 compases y a las 5 escenas del video:
  1) 0.00s ..  5.76s (Bars 14-16, 3 compases): Pre-Coro + pausa de tensión sobre Escena 1 (Gancho Verano 0-5.30s)
  2) 5.76s .. 21.12s (Bars 17-24, 8 compases completos): DROP 1 explota justo al abrir Escena 2 (Flash 15 insignias)
     y sostiene toda la ráfaga + apertura de Escena 3
  3) 21.12s .. 24.96s (Bars 55-56, 2 compases): Buildup 2 eleva la energía en "¡no te quedes fuera!"
  4) 24.96s .. 40.32s (Bars 65-72, 8 compases completos): DROP 2 final potencia Escena 4 ("¡Se viene CAMVER 2027!")
     y Escena 5 (Página Web + Willy)
  5) 40.32s .. 42.57s (Bar 73, 2.25s): Final REAL natural de la canción cayendo exacto en "¡Te esperamos!" + guiño de Willy

Mastering:
  - Crossfades equal-power (36ms) en downbeats exactos (fase medida = 0.180s).
  - EQ Mid/Side: corte subgrave 34Hz, bolsillo vocal sutil en canal Mid (280Hz / 1.6kHz / 3.1kHz)
    para que las voces de la canción nunca compitan con nuestro locutor, manteniendo brillo y pegada Side.
  - Normalización RMS igualada a -14.5 dBFS + limitador suave para calzar con el ducking de Remotion sin clipping.
"""
import glob
import math
import os
import shutil
import subprocess
import sys
import tempfile
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_MP3 = os.path.join(ROOT, "public", "assets", "audio", "invitacion-hugel-bg.mp3")
VO_DIR = os.path.join(ROOT, "public", "assets", "voiceover")

SR = 44100
FPS = 30
TOTAL_FRAMES = 1280
TOTAL_S = TOTAL_FRAMES / FPS  # 42.6667s

PHASE = 0.180
BAR = 1.920  # 125.00 BPM exacto
XFADE_S = 0.036

# Bloques de voz activa globales (idéntico a src/config/invitacionTiming.ts) para QA de mezcla
SPEECH_BLOCKS = [
    (17.0, 144.8), (165.6, 257.4), (273.0, 293.4), (304.2, 371.4), (417.6, 471.0),
    (514.4, 672.2), (680.0, 766.4), (789.2, 820.4), (828.8, 860.0), (878.6, 918.2),
    (929.0, 1000.4), (1051.6, 1205.8), (1214.2, 1241.2),
]
SCENE_VO = [
    ("invitacion-s1.mp3", 0, 8),
    ("invitacion-s2.mp3", 159, 6),
    ("invitacion-s3.mp3", 506, 6),
    ("invitacion-s4.mp3", 782, 6),
    ("invitacion-s5.mp3", 1037, 8),
]


def find_ffmpeg() -> str:
    t = shutil.which("ffmpeg")
    if t:
        return t
    for m in glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", "ffmpeg*.exe")):
        return m
    raise RuntimeError("No se encontró ffmpeg")


FFMPEG = find_ffmpeg()


def locate_raw() -> str:
    for base in (os.path.join(ROOT, "public", "assets", "audio"), os.path.join(ROOT, "public", "assets"), ROOT):
        for pat in ("*movin*", "*moving*to*the*sun*", "*hugel*"):
            for f in glob.glob(os.path.join(base, pat)):
                if f.lower().endswith((".m4a", ".mp3", ".wav", ".flac", ".ogg", ".aac")) and "invitacion-hugel-bg" not in f:
                    return f
    raise FileNotFoundError("No se encontró el archivo original de Movin' To The Sun en public/assets/audio/")


def decode_stereo(path: str) -> np.ndarray:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        wav = tmp.name
    try:
        subprocess.run(
            [FFMPEG, "-y", "-v", "error", "-i", path, "-ac", "2", "-ar", str(SR), "-c:a", "pcm_s16le", wav],
            check=True,
        )
        with wave.open(wav, "rb") as w:
            raw = w.readframes(w.getnframes())
    finally:
        if os.path.exists(wav):
            os.remove(wav)
    return (np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0).reshape(-1, 2)


def encode_mp3(stereo: np.ndarray, out_path: str) -> None:
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    pcm = np.clip(np.round(stereo * 32767.0), -32767, 32767).astype(np.int16)
    tmp = out_path + ".tmp.wav"
    with wave.open(tmp, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    subprocess.run([FFMPEG, "-y", "-v", "error", "-i", tmp, "-c:a", "libmp3lame", "-b:a", "192k", out_path], check=True)
    os.remove(tmp)


def biquad(x: np.ndarray, b0: float, b1: float, b2: float, a0: float, a1: float, a2: float) -> np.ndarray:
    b0, b1, b2, a1, a2 = b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0
    n = len(x)
    nfft = 1 << int(math.ceil(math.log2(max(256, n + 4096))))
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
    return biquad(x, (1 + cw) / 2, -(1 + cw), (1 + cw) / 2, 1 + alpha, -2 * cw, 1 - alpha)


def peaking_eq(x: np.ndarray, fc: float, gain_db: float, q: float = 1.0) -> np.ndarray:
    A = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * fc / SR
    alpha = math.sin(w0) / (2.0 * q)
    cw = math.cos(w0)
    return biquad(x, 1 + alpha * A, -2 * cw, 1 - alpha * A, 1 + alpha / A, -2 * cw, 1 - alpha / A)


def bar_s(idx: int) -> float:
    return PHASE + idx * BAR


def slice_seg(x: np.ndarray, t0: float, t1: float) -> np.ndarray:
    i0 = max(0, int(round(t0 * SR)))
    i1 = min(len(x), int(round(t1 * SR)))
    return x[i0:i1].copy()


def concat_xfade(segments, xfade_s: float = XFADE_S) -> np.ndarray:
    xf = int(round(xfade_s * SR))
    out = segments[0].copy()
    for seg in segments[1:]:
        n = min(xf, len(out) // 2, len(seg) // 2)
        t = np.linspace(0.0, math.pi * 0.5, n, dtype=np.float32)[:, None]
        fade_out = np.cos(t)
        fade_in = np.sin(t)
        overlap = out[-n:] * fade_out + seg[:n] * fade_in
        out = np.vstack([out[:-n], overlap, seg[n:]])
    return out


def rms_db(x: np.ndarray) -> float:
    return 20.0 * math.log10(float(np.sqrt(np.mean(x * x))) + 1e-12)


def peak_db(x: np.ndarray) -> float:
    return 20.0 * math.log10(float(np.max(np.abs(x))) + 1e-12)


def mid_side_vocal_pocket(stereo: np.ndarray) -> np.ndarray:
    mid = 0.5 * (stereo[:, 0] + stereo[:, 1])
    side = 0.5 * (stereo[:, 0] - stereo[:, 1])

    # Limpieza subgrave + bolsillo vocal en el centro (Mid) para dejar brillar al locutor
    mid = highpass(mid, 34.0)
    mid = peaking_eq(mid, 280.0, -2.0, q=1.0)
    mid = peaking_eq(mid, 1600.0, -3.2, q=0.9)
    mid = peaking_eq(mid, 3100.0, -2.6, q=1.0)

    # Brillo fresco y amplitud veraniega en los lados (Side)
    side = highpass(side, 95.0)
    side = peaking_eq(side, 4600.0, +0.9, q=0.9)

    return np.column_stack([mid + side, mid - side]).astype(np.float32)


def verify_mix_qa(music: np.ndarray) -> None:
    target_n = len(music)
    # Simula la curva de ducking de Remotion (SPEECH_BG_VOL=0.25, OPEN_BG_VOL=0.58)
    speech_mask = np.zeros(target_n, dtype=bool)
    for st_f, en_f in SPEECH_BLOCKS:
        i0 = max(0, int(round((st_f / FPS) * SR)))
        i1 = min(target_n, int(round((en_f / FPS) * SR)))
        speech_mask[i0:i1] = True

    gain_curve = np.where(speech_mask, 0.25, 0.58).astype(np.float32)
    ducked_music = music * gain_curve[:, None]

    vo_track = np.zeros((target_n, 2), dtype=np.float32)
    for fname, sc_from, delay in SCENE_VO:
        vp = os.path.join(VO_DIR, fname)
        if not os.path.exists(vp):
            continue
        vo = decode_stereo(vp) * 0.94
        start = int(round(((sc_from + delay) / FPS) * SR))
        end = min(target_n, start + len(vo))
        if end > start:
            vo_track[start:end] += vo[: end - start]

    mix = ducked_music + vo_track
    vo_rms = rms_db(vo_track[speech_mask])
    bg_under_vo_rms = rms_db(ducked_music[speech_mask])
    bg_open_rms = rms_db(ducked_music[~speech_mask])
    mix_pk = peak_db(mix)
    print(
        f"QA MEZCLA | Voz={vo_rms:.1f} dBFS | Música bajo voz={bg_under_vo_rms:.1f} dBFS "
        f"(separación {vo_rms - bg_under_vo_rms:+.1f} dB) | Música abierta={bg_open_rms:.1f} dBFS | Pico mezcla={mix_pk:.2f} dBFS"
    )


def main() -> int:
    raw_path = locate_raw()
    print(f"Fuente: {raw_path}")
    src = decode_stereo(raw_path)
    src_dur = len(src) / SR

    # 3 segmentos alineados exactamente al compás (125.00 BPM, fase 0.180s)
    # 1) Bars 14..25 (27.06s .. 48.18s) = 21.12s: Buildup 1 (5.76s -> Escena 1) + Drop 1 completo (8 compases -> Escena 2 Flash + inicio Escena 3)
    seg1 = slice_seg(src, bar_s(14), bar_s(25) + XFADE_S)
    # 2) Bars 55..57 (105.78s .. 109.62s) = 3.84s: Buildup 2 elevando en "¡no te quedes fuera!"
    seg2 = slice_seg(src, bar_s(55), bar_s(57) + XFADE_S)
    # 3) Bars 65..Fin real (124.98s .. 142.57s) = 17.59s: Drop 2 completo (8 compases -> CAMVER 2027 + Cierre) + final real en guiño de Willy
    seg3 = slice_seg(src, bar_s(65), src_dur)

    arranged = concat_xfade([seg1, seg2, seg3], XFADE_S)

    target_n = int(round(TOTAL_S * SR))
    if len(arranged) < target_n:
        arranged = np.vstack([arranged, np.zeros((target_n - len(arranged), 2), dtype=np.float32)])
    else:
        arranged = arranged[:target_n]

    # EQ Mid/Side con bolsillo vocal limpio
    arranged = mid_side_vocal_pocket(arranged)

    # Fade-in instantáneo limpio (120ms) y cierre suave natural en el último tramo del final real (650ms)
    fi = int(0.12 * SR)
    fo = int(0.65 * SR)
    arranged[:fi] *= (np.sin(np.linspace(0.0, math.pi * 0.5, fi, dtype=np.float32)) ** 2)[:, None]
    arranged[-fo:] *= (np.cos(np.linspace(0.0, math.pi * 0.5, fo, dtype=np.float32)) ** 2)[:, None]

    # Normalizar RMS activo a -14.2 dBFS + limitador suave en -1.8 dBFS
    active = arranged[: int(40.0 * SR)]
    target_rms_db = -14.2
    gain = 10.0 ** ((target_rms_db - rms_db(active)) / 20.0)
    arranged *= gain

    thresh, ceil = 0.74, 0.84
    headroom = ceil - thresh
    abs_a = np.abs(arranged)
    over = abs_a > thresh
    if np.any(over):
        arranged[over] = np.sign(arranged[over]) * (thresh + headroom * np.tanh((abs_a[over] - thresh) / headroom))
    arranged = np.clip(arranged, -ceil, ceil)

    print(
        f"Arreglo HUGEL listo: {len(arranged)/SR:.2f}s | RMS activo={rms_db(arranged[:int(40*SR)]):.1f} dBFS | Pico={peak_db(arranged):.2f} dBFS"
    )
    print(
        "Mapa sincronizado -> 0.00-5.76s: Pre-Coro/Tensión (Escena 1) | 5.76s: DROP 1 (Escena 2 Flash) | "
        "21.12-24.96s: Buildup 2 (Escena 3) | 24.96s: DROP 2 (Escena 4-5) | 40.32s: Final real (Willy guiño)"
    )
    verify_mix_qa(arranged)
    encode_mp3(arranged, OUT_MP3)
    print(f"Guardado -> {OUT_MP3}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

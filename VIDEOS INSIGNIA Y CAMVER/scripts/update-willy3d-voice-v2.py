"""
Promueve la toma aprobada de voz alegre/tierna/varonil (willy3d-voice-v2-alt.mp3)
a willy3d-voice.mp3 y calcula curvas suaves de sincronía labial a 30 fps
(apertura continua 0..1, redondeo vocálico 0..1 y énfasis expresivo 0..1)
para animación stop-motion profesional y fluida en Remotion.
"""
import json
import math
import shutil
import subprocess
import wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "assets" / "willy3d"
FFMPEG = str(ROOT / "node_modules" / "@remotion" / "compositor-win32-x64-msvc" / "ffmpeg.exe")

FPS = 30
SR = 44100


def decode_mp3_mono(mp3_path: Path) -> np.ndarray:
    tmp_wav = OUT_DIR / ".tmp-decode-v2.wav"
    subprocess.run(
        [FFMPEG, "-y", "-v", "error", "-i", str(mp3_path), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(tmp_wav)],
        check=True,
    )
    with wave.open(str(tmp_wav), "rb") as wf:
        raw = wf.readframes(wf.getnframes())
    tmp_wav.unlink(missing_ok=True)
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def compute_vocal_curves(mono: np.ndarray, lead_frames: int):
    spf = SR / FPS
    n_frames = int(math.ceil(len(mono) / spf))

    raw_amp = np.zeros(n_frames, dtype=np.float32)
    raw_round = np.zeros(n_frames, dtype=np.float32)

    win_half = int(0.024 * SR)  # 48ms centered analysis window per 33ms frame
    for f in range(n_frames):
        center = int((f + 0.5) * spf)
        s0 = max(0, center - win_half)
        s1 = min(len(mono), center + win_half)
        seg = mono[s0:s1]
        if len(seg) < 64:
            continue
        windowed = seg * np.hanning(len(seg))
        spec = np.abs(np.fft.rfft(windowed, n=2048))
        freqs = np.fft.rfftfreq(2048, 1.0 / SR)

        # Speech vocal band (180Hz - 3600Hz)
        vocal_mask = (freqs >= 180) & (freqs <= 3600)
        low_mask = (freqs >= 220) & (freqs <= 780)     # O / U formants
        high_mask = (freqs >= 850) & (freqs <= 3000)   # A / E / I formants

        vocal_e = float(np.sqrt(np.mean(spec[vocal_mask] ** 2)))
        low_e = float(np.sqrt(np.mean(spec[low_mask] ** 2))) + 1e-6
        high_e = float(np.sqrt(np.mean(spec[high_mask] ** 2))) + 1e-6

        raw_amp[f] = vocal_e
        # Higher ratio of low_e vs high_e => rounded vowel (o/u)
        ratio = low_e / (low_e + high_e * 1.45)
        raw_round[f] = float(np.clip((ratio - 0.36) / 0.34, 0.0, 1.0))

    nonzero = raw_amp[raw_amp > np.max(raw_amp) * 0.04]
    p15 = float(np.percentile(nonzero, 10)) if len(nonzero) else 0.05
    p92 = float(np.percentile(nonzero, 92)) if len(nonzero) else 1.0

    # Normalize loudness to 0..1 with gentle perceptual gamma
    norm = np.clip((raw_amp - p15 * 0.65) / max(1e-6, (p92 - p15 * 0.65)), 0.0, 1.0)
    norm = np.where(raw_amp < p15 * 0.72, 0.0, norm ** 0.82)

    # Organic syllable-following smoothing (fast attack 0.68, graceful release 0.44 -> silky fluid jaw!)
    smooth_open = np.zeros_like(norm)
    cur = 0.0
    for i, val in enumerate(norm):
        alpha = 0.72 if val > cur else 0.46
        cur = cur + alpha * (float(val) - cur)
        if cur < 0.045 and val < 0.04:
            cur = 0.0
        smooth_open[i] = cur

    # Smooth roundness & slower expressive accent envelope (for head-nod & eyebrow lift)
    smooth_round = np.convolve(raw_round, np.array([0.2, 0.6, 0.2], dtype=np.float32), mode="same")
    accent_kernel = np.array([0.08, 0.14, 0.20, 0.24, 0.18, 0.10, 0.06], dtype=np.float32)
    accent = np.convolve(smooth_open, accent_kernel, mode="same")
    if np.max(accent) > 1e-6:
        accent = np.clip(accent / np.percentile(accent[accent > 0.05], 95), 0.0, 1.0)

    # Prepend lead_frames zeros
    openness = [0.0] * lead_frames + [round(float(v), 3) for v in smooth_open]
    roundness = [0.0] * lead_frames + [round(float(v), 3) for v in smooth_round]
    emphasis = [0.0] * lead_frames + [round(float(v), 3) for v in accent]
    legacy_states = [0 if v < 0.14 else (2 if v >= 0.62 else 1) for v in openness]
    return openness, roundness, emphasis, legacy_states


def main() -> None:
    chosen = OUT_DIR / "willy3d-voice-v2-alt.mp3"
    target = OUT_DIR / "willy3d-voice.mp3"
    if not chosen.exists():
        raise FileNotFoundError(f"Missing approved voice take: {chosen}")
    shutil.copy2(chosen, target)

    mono = decode_mp3_mono(target)
    voice_dur_sec = len(mono) / SR
    voice_frames = int(math.ceil(voice_dur_sec * FPS))

    # 1.20s cheerful opening wave before speaking, 2.00s radiant farewell smile + wave after speech
    lead_frames = 36
    farewell_frames = 60
    scene1_frames = lead_frames + voice_frames + farewell_frames
    scene2_frames = 240
    scene3_frames = 135
    total_frames = scene1_frames + scene2_frames + scene3_frames

    openness, roundness, emphasis, legacy_states = compute_vocal_curves(mono, lead_frames=lead_frames)

    meta = {
        "fps": FPS,
        "voiceVersion": "v2-alegre-tierno-varonil-alt",
        "voiceStartFrame": lead_frames,
        "voiceDurationFrames": voice_frames,
        "voiceDurationSec": round(voice_dur_sec, 3),
        "farewellStartFrame": lead_frames + voice_frames,
        "scene1Frames": scene1_frames,
        "scene2StartFrame": scene1_frames,
        "scene2Frames": scene2_frames,
        "scene3StartFrame": scene1_frames + scene2_frames,
        "scene3Frames": scene3_frames,
        "totalFrames": total_frames,
        "totalSec": round(total_frames / FPS, 2),
        "lipSyncStates": legacy_states,
    }
    (OUT_DIR / "willy3d-voice-meta.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")

    ts_path = ROOT / "src" / "config" / "willy3dTiming.ts"
    ts_lines = [
        "// Auto-generated by scripts/update-willy3d-voice-v2.py",
        f"export const WILLY3D_FPS = {FPS};",
        f"export const WILLY3D_VOICE_START_FRAME = {lead_frames};",
        f"export const WILLY3D_VOICE_DURATION_FRAMES = {voice_frames};",
        f"export const WILLY3D_FAREWELL_START_FRAME = {lead_frames + voice_frames};",
        f"export const WILLY3D_SCENE1_FRAMES = {scene1_frames};",
        f"export const WILLY3D_SCENE2_START_FRAME = {scene1_frames};",
        f"export const WILLY3D_SCENE2_FRAMES = {scene2_frames};",
        f"export const WILLY3D_SCENE3_START_FRAME = {scene1_frames + scene2_frames};",
        f"export const WILLY3D_SCENE3_FRAMES = {scene3_frames};",
        f"export const WILLY3D_TOTAL_FRAMES = {total_frames};",
        "",
        "/** 0 = boca cerrada (sonrisa), 1 = semiabierta, 2 = abierta (compatibilidad) */",
        f"export const WILLY3D_LIPSYNC_STATES: readonly number[] = {json.dumps(legacy_states)};",
        "",
        "/** Apertura vocal continua 0.00..1.00 por frame (30 fps) para stop-motion fluido */",
        f"export const WILLY3D_LIPSYNC_OPENNESS: readonly number[] = {json.dumps(openness)};",
        "",
        "/** Tendencia vocálica redondeada (o/u) 0.00..1.00 por frame */",
        f"export const WILLY3D_LIPSYNC_ROUNDNESS: readonly number[] = {json.dumps(roundness)};",
        "",
        "/** Curva suave de énfasis expresivo 0.00..1.00 para cejas y leve movimiento de cabeza */",
        f"export const WILLY3D_SPEECH_ACCENT: readonly number[] = {json.dumps(emphasis)};",
        "",
    ]
    ts_path.write_text("\n".join(ts_lines), encoding="utf-8")

    # Clean up temporary preview mp3 copies so public/assets/willy3d stays tidy
    for tmp in ("willy3d-voice-v2-preview.mp3", "willy3d-voice-v2-alt.mp3"):
        p = OUT_DIR / tmp
        if p.exists():
            p.unlink()

    print(
        f"[OK] Voice={voice_dur_sec:.2f}s ({voice_frames}f) | Scene1={scene1_frames}f | Total={total_frames}f ({total_frames/FPS:.2f}s) | Active frames={(sum(1 for v in openness if v > 0.08))}",
        flush=True,
    )


if __name__ == "__main__":
    main()

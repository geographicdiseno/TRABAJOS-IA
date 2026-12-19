"""
Genera los dos clips 3D continuos con Gemini Omni 1.2 Flash (gemini-omni-1.2-flash):
  - Clip 1 (10s, 9:16, 1080p): Desde la vista webcam 2000s (kf1-webcam.png), Willy saluda y dice el mensaje con voz tierna y varonil, cerrando con sonrisa de despedida.
  - Extracción exacta del último fotograma de Clip 1 con ffmpeg.
  - Clip 2 (8s, 9:16, 1080p): Transición continua (first-frame = último frame Clip 1 -> last-frame = kf2-wide-room.png),
    Willy vuelve a teclear en su PC años 2000 mientras la cámara se aleja por completo mostrando toda la habitación diorama.
"""
import argparse
import os
import subprocess
import sys
import time
from pathlib import Path

from google import genai
from google.genai import types

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(line_buffering=True)

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "public" / "assets"
WILLY_REF = ASSETS_DIR / "willy_muñeco.jpeg_fc0fceb5.jpg"
ROOM_REF = ASSETS_DIR / "Habitacion willy.jpg"
OUT_DIR = ASSETS_DIR / "willy3d"
OUT_DIR.mkdir(parents=True, exist_ok=True)

FFMPEG = str(
    ROOT
    / "node_modules"
    / "@remotion"
    / "compositor-win32-x64-msvc"
    / "ffmpeg.exe"
)
FFPROBE = str(
    ROOT
    / "node_modules"
    / "@remotion"
    / "compositor-win32-x64-msvc"
    / "ffprobe.exe"
)

OMNI_MODEL = "gemini-omni-1.2-flash"


def upload_and_wait(client: genai.Client, path: Path) -> tuple[str, str]:
    print(f"[UPLOAD] Uploading {path.name}...", flush=True)
    f = client.files.upload(file=str(path))
    while getattr(f, "state", None) and str(f.state).endswith("PROCESSING"):
        time.sleep(2)
        f = client.files.get(name=f.name)
    uri = f.uri
    mime = f.mime_type or ("image/png" if path.suffix.lower() == ".png" else "image/jpeg")
    print(f"[UPLOAD] Active: {path.name} -> {mime}", flush=True)
    return uri, mime


def download_video(client: genai.Client, video_obj, out_path: Path) -> Path:
    print(f"[DOWNLOAD] Saving to {out_path.name}...", flush=True)
    target = getattr(video_obj, "uri", video_obj)
    data = client.files.download(file=target)
    out_path.write_bytes(data)
    print(f"[DOWNLOAD] Saved {out_path.name} ({len(data) / (1024*1024):.2f} MB)", flush=True)
    return out_path


def extract_last_frame(video_path: Path, frame_out: Path) -> Path:
    # Probe duration to seek accurately near end
    probe = subprocess.run(
        [
            FFPROBE,
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(video_path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    dur = float(probe.stdout.strip())
    seek = max(0.0, dur - 0.15)
    subprocess.run(
        [
            FFMPEG,
            "-y",
            "-ss",
            f"{seek:.3f}",
            "-i",
            str(video_path),
            "-vf",
            "select=eq(n\\,0)",
            "-frames:v",
            "1",
            str(frame_out),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    # Fallback grab exact very last frame via sseof
    subprocess.run(
        [
            FFMPEG,
            "-y",
            "-sseof",
            "-0.06",
            "-i",
            str(video_path),
            "-update",
            "1",
            "-frames:v",
            "1",
            str(frame_out),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    print(f"[FRAME] Extracted last frame -> {frame_out.name} (from dur={dur:.2f}s)", flush=True)
    return frame_out


def generate_clip1(client: genai.Client, kf1_uri: str, kf1_mime: str, willy_uri: str, willy_mime: str, room_uri: str, room_mime: str) -> Path:
    out_path = OUT_DIR / "willy3d-clip1-saludo.mp4"
    prompt = (
        "Use the first image as the starting frame, and use the second and third images strictly as character and bedroom "
        "appearance references. "
        "Single continuous, unbroken fixed-camera handcrafted 3D stop-motion felt puppet shot from the webcam lens on Willy's "
        "year-2000 computer. Strictly NO scene cuts and NO camera jumps. "
        "[0-1.5s] Willy, the fuzzy felt Scout puppet doll in the purple hoodie and red-and-cream neckerchief, waves his raised "
        "felt hand warmly at the camera with a tender, radiant smile and sparkling button eyes behind his round glasses. "
        "[1.0-8.4s] Lowering his hand naturally into warm expressive storytelling gestures, Willy speaks directly into the webcam "
        "with clear, natural stop-motion lip-sync, affectionate head tilts, and gentle eye blinks. "
        "He speaks in crisp, heartfelt Latin American Spanish with a tender, warm, affectionate yet manly young male voice "
        "(voz tierna y varonil, cálida, cercana y alegre), saying clearly word for word: "
        "\"¡Gracias a todos por participar en el concurso insignia dos mil veintisiete! Los esperamos en Camver... ¡no se lo pierdan!\" "
        "[8.4-10s] After finishing his last word, Willy gives a sweet, proud closing smile and a gentle warm goodbye wave "
        "directly to the camera while the colorful fairy lights softly glow in his cozy cardboard bedroom behind him. "
        "Audio design: ONLY Willy's clean, warm, tender and manly Latin American Spanish voice with subtle cozy room tone. "
        "Strictly NO background music, NO extra sound effects, NO overlaid text, NO subtitles, NO watermarks."
    )

    t0 = time.time()
    print("[CLIP1] Generating 10s 9:16 1080p video with gemini-omni-1.2-flash...", flush=True)
    interaction = client.interactions.create(
        model=OMNI_MODEL,
        input=[
            {"type": "image", "uri": kf1_uri, "mime_type": kf1_mime},
            {"type": "image", "uri": willy_uri, "mime_type": willy_mime},
            {"type": "image", "uri": room_uri, "mime_type": room_mime},
            {"type": "text", "text": prompt},
        ],
        response_format={
            "type": "video",
            "delivery": "uri",
            "aspect_ratio": "9:16",
            "duration": "10s",
            "resolution": "1080p",
        },
    )
    print(f"[CLIP1] Completed in {time.time()-t0:.1f}s (id={interaction.id})", flush=True)
    if not interaction.output_video or not interaction.output_video.uri:
        raise RuntimeError(f"Clip 1 returned no video: {interaction}")
    return download_video(client, interaction.output_video, out_path)


def generate_clip2(
    client: genai.Client,
    start_uri: str,
    start_mime: str,
    end_uri: str,
    end_mime: str,
    willy_uri: str,
    willy_mime: str,
    room_uri: str,
    room_mime: str,
) -> Path:
    out_path = OUT_DIR / "willy3d-clip2-pullback.mp4"
    prompt = (
        "Use the first image as the starting frame and the second image as the final frame, smoothly transitioning in one "
        "single continuous unbroken handcrafted 3D stop-motion camera pull-back shot with NO cuts. "
        "Use the third and fourth images strictly as character and cardboard diorama room consistency references. "
        "[0-1.5s] Starting from the exact first image where Willy finishes his warm goodbye smile and wave, he gently lowers "
        "his fuzzy felt hand, turns happily toward his glowing year-2000 beige CRT computer monitor on the rustic twig desk, "
        "and places both felt hands on his chunky retro beige keyboard. "
        "[1.5-8s] Smooth, steady, magical cinematic camera dolly-out: the camera pulls smoothly backward out of the webcam view, "
        "revealing the chunky beige year-2000 CRT monitor with the tiny round clip-on webcam perched on top, and glides all the "
        "way back across the cozy miniature cardboard-box bedroom while Willy happily types on his retro keyboard with subtle "
        "lively hand and head movements. The camera continues pulling back smoothly until it settles precisely onto the exact "
        "second image, showing the entire miniature cardboard diorama bedroom completely framed with glowing warm fairy lights, "
        "green felt bed, colorful patchwork rug, sunny window, and 'Camping Don Memo' map. "
        "Audio design: Soft cozy room ambience with gentle, realistic year-2000 beige plastic keyboard typing clicks fading softly "
        "as the camera pulls further back. Strictly NO dialogue, NO voices, NO background music, NO overlaid text, NO subtitles."
    )

    t0 = time.time()
    print("[CLIP2] Generating 8s 9:16 1080p pull-back transition with gemini-omni-1.2-flash...", flush=True)
    interaction = client.interactions.create(
        model=OMNI_MODEL,
        input=[
            {"type": "image", "uri": start_uri, "mime_type": start_mime},
            {"type": "image", "uri": end_uri, "mime_type": end_mime},
            {"type": "image", "uri": willy_uri, "mime_type": willy_mime},
            {"type": "image", "uri": room_uri, "mime_type": room_mime},
            {"type": "text", "text": prompt},
        ],
        response_format={
            "type": "video",
            "delivery": "uri",
            "aspect_ratio": "9:16",
            "duration": "8s",
            "resolution": "1080p",
        },
    )
    print(f"[CLIP2] Completed in {time.time()-t0:.1f}s (id={interaction.id})", flush=True)
    if not interaction.output_video or not interaction.output_video.uri:
        raise RuntimeError(f"Clip 2 returned no video: {interaction}")
    return download_video(client, interaction.output_video, out_path)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", choices=["all", "clip1", "clip2"], default="all")
    args = parser.parse_args()

    kf1 = OUT_DIR / "kf1-webcam.png"
    kf2 = OUT_DIR / "kf2-wide-room.png"
    if not kf1.exists() or not kf2.exists():
        raise FileNotFoundError("Missing kf1-webcam.png or kf2-wide-room.png")

    client = genai.Client(http_options=types.HttpOptions(timeout=900_000))

    willy_uri, willy_mime = upload_and_wait(client, WILLY_REF)
    room_uri, room_mime = upload_and_wait(client, ROOM_REF)

    clip1_path = OUT_DIR / "willy3d-clip1-saludo.mp4"
    last_frame_path = OUT_DIR / "clip1-lastframe.png"

    if args.only in ("all", "clip1"):
        kf1_uri, kf1_mime = upload_and_wait(client, kf1)
        generate_clip1(client, kf1_uri, kf1_mime, willy_uri, willy_mime, room_uri, room_mime)
        extract_last_frame(clip1_path, last_frame_path)

    if args.only in ("all", "clip2"):
        if not last_frame_path.exists():
            extract_last_frame(clip1_path, last_frame_path)
        start_uri, start_mime = upload_and_wait(client, last_frame_path)
        end_uri, end_mime = upload_and_wait(client, kf2)
        generate_clip2(client, start_uri, start_mime, end_uri, end_mime, willy_uri, willy_mime, room_uri, room_mime)

    print("ALL 3D CLIPS READY!", flush=True)


if __name__ == "__main__":
    main()

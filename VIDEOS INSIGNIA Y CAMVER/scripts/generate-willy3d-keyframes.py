import base64
import io
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from google import genai
from PIL import Image

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(line_buffering=True)

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "public" / "assets"
WILLY_REF = ASSETS_DIR / "willy_muñeco.jpeg_fc0fceb5.jpg"
ROOM_REF = ASSETS_DIR / "Habitacion willy.jpg"
OUT_DIR = ASSETS_DIR / "willy3d"
OUT_DIR.mkdir(parents=True, exist_ok=True)

ARTIFACT_DIR = Path(
    r"C:\Users\user\.gemini\antigravity\brain\c8dda9f6-6331-4971-a9b7-ab7715574895"
)


def load_resized_b64(path: Path, max_side: int = 1280) -> tuple[str, str]:
    im = Image.open(path).convert("RGB")
    if max(im.size) > max_side:
        im.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="JPEG", quality=88)
    raw = buf.getvalue()
    print(f"Prepared ref {path.name}: {im.size[0]}x{im.size[1]}, {len(raw)//1024} KB", flush=True)
    return base64.b64encode(raw).decode("utf-8"), "image/jpeg"


def generate_keyframe(
    name: str,
    prompt: str,
    out_path: Path,
    ref_payloads: list[tuple[str, str]],
) -> Path:
    parts = [
        {"type": "image", "mime_type": mime, "data": b64}
        for b64, mime in ref_payloads
    ]
    parts.append({"type": "text", "text": prompt})

    models_to_try = [
        ("gemini-nano-banana-3", {"thinking_level": "minimal"}, {"type": "image", "aspect_ratio": "9:16", "image_size": "2K"}),
        ("gemini-nano-banana-2.1", None, {"type": "image", "aspect_ratio": "9:16", "image_size": "2K"}),
    ]

    last_err = None
    for model, gen_cfg, resp_fmt in models_to_try:
        t0 = time.time()
        print(f"[{name}] Calling {model}...", flush=True)
        try:
            client = genai.Client(http_options={"timeout": 120_000})
            kwargs = {
                "model": model,
                "input": parts,
                "response_format": resp_fmt,
            }
            if gen_cfg:
                kwargs["generation_config"] = gen_cfg
            interaction = client.interactions.create(**kwargs)
            img_out = interaction.output_image
            if not img_out or not img_out.data:
                raise RuntimeError(f"Empty output_image from {model}")
            raw_bytes = base64.b64decode(img_out.data)
            im = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
            im.save(out_path, format="PNG")
            print(
                f"[{name}] Done with {model} in {time.time()-t0:.1f}s -> {out_path.name} ({im.size[0]}x{im.size[1]})",
                flush=True,
            )
            return out_path
        except Exception as exc:
            last_err = exc
            print(f"[{name}] {model} failed after {time.time()-t0:.1f}s: {exc}", flush=True)

    raise RuntimeError(f"[{name}] All models failed: {last_err}")


def make_1x1_crop(src: Path, dst: Path, y_center_ratio: float = 0.50) -> Path:
    im = Image.open(src).convert("RGB")
    w, h = im.size
    cy = int(h * y_center_ratio)
    top = max(0, min(h - w, cy - w // 2))
    crop = im.crop((0, top, w, top + w))
    crop.save(dst, format="PNG")
    print(f"Saved 1:1 crop {dst.name} ({crop.size[0]}x{crop.size[1]}, top={top})", flush=True)
    return dst


def main() -> None:
    if not WILLY_REF.exists():
        raise FileNotFoundError(WILLY_REF)
    if not ROOM_REF.exists():
        raise FileNotFoundError(ROOM_REF)

    ref_payloads = [
        load_resized_b64(WILLY_REF, 1280),
        load_resized_b64(ROOM_REF, 1280),
    ]

    prompt_kf1 = (
        "Handcrafted 3D stop-motion felt puppet and miniature cardboard diorama film still, "
        "captured from the slightly wide-angle point-of-view of a retro year-2000 webcam sitting on top of a computer monitor. "
        "Use the first reference image for the exact character design of Willy: a warm-tan fuzzy fleece/felt plush puppet doll "
        "with tightly coiled dark-brown yarn curly hair, round thin black wire-frame glasses over glossy dark button eyes, "
        "a soft plush nose, neat dark felt mustache, tiny goatee, and thin chinstrap beard, wearing his exact purple fleece "
        "hoodie with the small purple 'SCOUTS' patch on the left chest, red-and-cream diagonally striped Scout neckerchief "
        "with a brown wooden woggle, and a peek of green t-shirt collar underneath. "
        "Willy is seated at his wooden twig desk, centered squarely in the middle of the vertical 9:16 frame (so he fits cleanly "
        "inside both a 9:16 vertical frame and a centered 1:1 square crop), leaning warmly toward the camera with a big gentle "
        "affectionate smile and raising his right fuzzy felt hand in a cheerful welcoming wave. "
        "Use the second reference image for the exact miniature bedroom background behind Willy: corrugated cardboard walls, "
        "vertical wooden popsicle-stick wainscoting, warm glowing colorful mini fairy lights draped across rustic twig ceiling "
        "rafters above him, colorful triangular felt Scout pennants, the wooden doll bed with green whipstitched felt blanket "
        "and patchwork pillows softly out of focus behind him, the 4-pane window with patchwork plaid curtains letting in warm "
        "golden afternoon sunlight, and the orange and green Scout flags on sticks. "
        "At the very lower edge of the frame, show just a soft out-of-focus hint of the wooden twig desk surface and the upper "
        "corner of a chunky retro year-2000 beige keyboard. "
        "Tactile Laika/Aardman miniature stop-motion lighting, visible soft felt fibers, warm golden afternoon glow, cozy bokeh, "
        "cinema-grade 3D craft texture. Strictly NO overlaid text, NO UI graphics, NO REC badge, NO watermarks."
    )

    prompt_kf2 = (
        "Handcrafted 3D stop-motion felt puppet and miniature cardboard diorama film still, wide pulled-back full establishing shot "
        "of the ENTIRE miniature cardboard-box bedroom from the second reference image, seen straight-on from across the room "
        "and pulled completely back so the full width of the corrugated cardboard box diorama fits cleanly inside the vertical 9:16 "
        "frame, centered vertically in the middle 1:1 square zone (with warm dark-wood workshop tabletop and cozy out-of-focus dark "
        "ambient studio space visible cleanly above the cardboard box roof and below the cardboard box floor edge). "
        "Preserve EVERY exact detail of the second reference image: corrugated cardboard walls and floor, vertical wooden "
        "popsicle-stick wainscoting, wooden twig roof rafters strung with glowing warm colorful mini fairy lights, hanging "
        "colorful Scout bunting on left and right walls, patchwork fabric backpack hanging on the left, wooden bed with green "
        "whipstitched felt blanket and patchwork pillows on the left, floor cushions, vibrant colorful patchwork felt rug in the center, "
        "4-pane window with plaid patchwork curtains showing cardboard pine trees and snowy cardboard mountain outside, orange and "
        "green Scout flags left of the window, the hand-drawn 'Camping / Don Memo' map taped with yellow strips on the back-right wall, "
        "the rustic twig desk with the small burlap button-shaded lamp underneath the map, and the right-side twig shelves with mini "
        "books and tiny white-button-head doll. "
        "ADDED ON THE RIGHT-SIDE TWIG DESK (under the 'Camping / Don Memo' map, beside the little button lamp): a charming handcrafted "
        "miniature year-2000 chunky beige CRT desktop computer matching the exact miniature diorama craft aesthetic — deep curved beige "
        "CRT monitor softly glowing warm light, a tiny round retro silver-and-beige clip-on webcam perched on top of the monitor, "
        "a chunky beige retro keyboard, a beige ball mouse, and a mini beige PC tower tucked on the lower shelf of the twig desk. "
        "SEATED AT THE DESK ON A TINY WOODEN STOOL: Willy (exact felt plush puppet from the first reference image — curly dark-brown "
        "yarn hair, round black glasses, purple fleece Scout hoodie, red-and-cream striped Scout neckerchief visible around his collar, "
        "dark cuffed denim jeans, brown boots), positioned in a charming three-quarter back-side view facing his glowing CRT monitor "
        "with a happy warm side-profile smile and both little fuzzy felt hands actively typing on the chunky beige retro keyboard. "
        "Warm golden afternoon sunlight from the window mixed with glowing fairy lights and soft CRT monitor glow. "
        "Tactile Laika/Aardman stop-motion miniature photography. Strictly NO overlaid text, NO borders, NO UI, NO watermarks."
    )

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(generate_keyframe, "KF1", prompt_kf1, OUT_DIR / "kf1-webcam.png", ref_payloads)
        f2 = pool.submit(generate_keyframe, "KF2", prompt_kf2, OUT_DIR / "kf2-wide-room.png", ref_payloads)
        kf1 = f1.result()
        kf2 = f2.result()

    Image.open(kf1).save(ARTIFACT_DIR / "willy3d-kf1-webcam-9x16.png")
    Image.open(kf2).save(ARTIFACT_DIR / "willy3d-kf2-room-9x16.png")
    make_1x1_crop(kf1, ARTIFACT_DIR / "willy3d-kf1-webcam-1x1.png", y_center_ratio=0.48)
    make_1x1_crop(kf2, ARTIFACT_DIR / "willy3d-kf2-room-1x1.png", y_center_ratio=0.50)

    print("ALL KEYFRAMES READY!", flush=True)


if __name__ == "__main__":
    main()

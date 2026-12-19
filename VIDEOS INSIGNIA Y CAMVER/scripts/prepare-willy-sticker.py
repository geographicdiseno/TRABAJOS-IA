import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
GEN_WILLY = r"C:\Users\user\.gemini\antigravity\brain\c8dda9f6-6331-4971-a9b7-ab7715574895\willy_gen_1797133308199.jpg"
FALLBACK_WILLY = os.path.join(ROOT, "public", "assets", "willy_muñeco.jpeg_fc0fceb5.jpg")
WINK_WILLY = r"C:\Users\user\.gemini\antigravity\brain\c8dda9f6-6331-4971-a9b7-ab7715574895\willy_wink_1797139183333.jpg"
OUT_STICKER = os.path.join(ROOT, "public", "assets", "insignias-cutout", "willy-sticker.png")
OUT_WINK = os.path.join(ROOT, "public", "assets", "insignias-cutout", "willy-wink.png")

CANVAS_SIZE = 800
SUBJECT_MAX = 710
WHITE_BORDER_PX = 16.0
DARK_STROKE_PX = 3.2


def keep_largest(mask: np.ndarray) -> np.ndarray:
    labeled, num = ndimage.label(mask)
    if num <= 1:
        return mask
    sizes = ndimage.sum(mask, labeled, range(1, num + 1))
    return labeled == (int(np.argmax(sizes)) + 1)


def extract_subject(src_path: str, is_fallback: bool = False) -> Image.Image:
    im = Image.open(src_path).convert("RGB")
    if is_fallback:
        w, h = im.size
        im = im.crop((int(w * 0.40), int(h * 0.03), int(w * 0.72), int(h * 0.97)))

    arr = np.asarray(im, dtype=np.float32)
    max_c = arr.max(axis=2)
    min_c = arr.min(axis=2)
    chroma = max_c - min_c

    if is_fallback:
        # Neutral gray studio background
        is_bg = (chroma < 18.0) & (min_c > 110.0) & (max_c < 175.0)
    else:
        # Pure white studio background
        is_bg = (min_c > 236.0) & (chroma < 22.0)

    labeled, _ = ndimage.label(is_bg)
    border_labels = np.unique(
        np.concatenate([labeled[0, :], labeled[-1, :], labeled[:, 0], labeled[:, -1]])
    )
    border_labels = border_labels[border_labels > 0]
    ext_bg = np.isin(labeled, border_labels) if len(border_labels) > 0 else np.zeros_like(is_bg)
    fg = ndimage.binary_fill_holes(~ext_bg)
    fg = keep_largest(fg)

    dist = ndimage.distance_transform_edt(fg)
    alpha = (np.clip((dist - 0.7) / 1.3, 0.0, 1.0) * 255.0).astype(np.uint8)
    out = im.convert("RGBA")
    out.putalpha(Image.fromarray(alpha, mode="L"))
    return out


def subject_bbox(subject: Image.Image):
    alpha_arr = np.asarray(subject.getchannel("A"))
    ys, xs = np.where(alpha_arr > 128)
    if len(xs) == 0:
        raise RuntimeError("No foreground pixels found for Willy sticker")
    return (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)


def make_diecut_sticker(subject: Image.Image, bbox=None) -> Image.Image:
    # bbox compartido => ambos stickers (ojos abiertos / guiño) quedan perfectamente alineados
    cropped = subject.crop(bbox or subject_bbox(subject))
    cw, ch = cropped.size
    scale = SUBJECT_MAX / float(max(cw, ch))
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)

    base = Image.new("RGBA", (CANVAS_SIZE, CANVAS_SIZE), (0, 0, 0, 0))
    ox = (CANVAS_SIZE - nw) // 2
    oy = (CANVAS_SIZE - nh) // 2
    base.paste(resized, (ox, oy), resized)

    fg_mask = np.asarray(base.getchannel("A")) > 120
    # Smooth any tiny interior concavities cleanly for a genuine vinyl sticker die-cut contour
    fg_smooth = ndimage.binary_closing(fg_mask, iterations=4)
    fg_smooth = ndimage.binary_fill_holes(fg_smooth)
    dist_out = ndimage.distance_transform_edt(~fg_smooth)

    # Layer 1: crisp dark outline (#121826)
    total_r = WHITE_BORDER_PX + DARK_STROKE_PX
    dark_alpha = (np.clip((total_r + 0.8 - dist_out) / 1.4, 0.0, 1.0) * 255.0).astype(np.uint8)
    dark_layer = Image.new("RGBA", (CANVAS_SIZE, CANVAS_SIZE), (18, 24, 38, 0))
    dark_layer.putalpha(Image.fromarray(dark_alpha, mode="L"))

    # Layer 2: thick vinyl white border (#FFFFFF)
    white_alpha = (np.clip((WHITE_BORDER_PX + 0.8 - dist_out) / 1.4, 0.0, 1.0) * 255.0).astype(np.uint8)
    white_layer = Image.new("RGBA", (CANVAS_SIZE, CANVAS_SIZE), (255, 255, 255, 0))
    white_layer.putalpha(Image.fromarray(white_alpha, mode="L"))

    sticker = Image.alpha_composite(dark_layer, white_layer)
    sticker = Image.alpha_composite(sticker, base)
    return sticker


def main() -> int:
    os.makedirs(os.path.dirname(OUT_STICKER), exist_ok=True)
    use_gen = os.path.exists(GEN_WILLY)
    src = GEN_WILLY if use_gen else FALLBACK_WILLY
    subject = extract_subject(src, is_fallback=not use_gen)
    bbox = subject_bbox(subject)
    sticker = make_diecut_sticker(subject, bbox)
    sticker.save(OUT_STICKER, format="PNG", optimize=True)
    print(f"Willy sticker saved -> {OUT_STICKER} (source: {os.path.basename(src)})")

    if os.path.exists(WINK_WILLY):
        wink_subject = extract_subject(WINK_WILLY, is_fallback=False)
        wink = make_diecut_sticker(wink_subject, bbox)
        wink.save(OUT_WINK, format="PNG", optimize=True)
        print(f"Willy wink saved -> {OUT_WINK}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

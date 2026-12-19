import json
import os
import sys
from collections import namedtuple
from typing import Dict, List, Tuple

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage

WORKSPACE_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC_DIR = os.path.join(WORKSPACE_ROOT, "public", "assets", "Insignias")
OUT_DIR = os.path.join(WORKSPACE_ROOT, "public", "assets", "insignias-cutout")

ARTIFACT_DIR = r"C:\Users\user\.gemini\antigravity\brain\c8dda9f6-6331-4971-a9b7-ab7715574895"
SCRATCH_DIR = os.path.join(ARTIFACT_DIR, "scratch")
QA_PATH = os.path.join(SCRATCH_DIR, "insignias-cutout-qa.png")
GRID_PATH = os.path.join(ARTIFACT_DIR, "paso2-grilla-15-insignias.png")
GIF_PATH = os.path.join(ARTIFACT_DIR, "paso2-flash-15-insignias.gif")
CLOSING_PATH = os.path.join(ARTIFACT_DIR, "paso2-cierre-1x1-vs-9x16.png")

TARGET_SIZE = 900
CONTENT_MAX = 820
PORTAL_URL = "concurso-insignia-ggssih.netlify.app"

PALETTE = {
    "bg": "#FFFDF5",
    "bg_lime": "#ECFFCC",
    "ink": "#121826",
    "blue": "#0284C7",
    "coral": "#FF4D6D",
    "lime": "#B4F556",
    "white": "#FFFFFF",
    "muted": "#4B5563",
    "stage_dark": "#0E1420",
}

CAT_STYLES = {
    "innato": {"label": "A Mano", "bg": PALETTE["coral"], "fg": PALETTE["white"]},
    "digital": {"label": "Talento Digital", "bg": PALETTE["blue"], "fg": PALETTE["white"]},
    "ia": {"label": "Talento IA", "bg": PALETTE["lime"], "fg": PALETTE["ink"]},
}

BadgeSpec = namedtuple(
    "BadgeSpec",
    ["id", "rel_path", "slug", "name", "category", "category_key", "strategy", "flash_order"],
)

# 15 unique badges (Innato/new_world__new_person3.jpg excluded as duplicate of new_world__new_person.jpg)
BADGE_SPECS: List[BadgeSpec] = [
    BadgeSpec(1, "Innato/en_la_fogata.jpg", "01-en-la-fogata", "En la Fogata", "A Mano", "innato", "ellipse_dark_ring", 1),
    BadgeSpec(2, "Innato/to_my_scouts_.jpg", "02-to-my-scouts", "To My Scouts", "A Mano", "innato", "flood_paper", 4),
    BadgeSpec(3, "Innato/new_world__new_person.jpg", "03-new-world-new-person", "New World, New Person", "A Mano", "innato", "ellipse_manual", 8),
    BadgeSpec(4, "Digital/juntos_en_el_fuego.jpg", "04-juntos-en-el-fuego", "Juntos en el Fuego", "Talento Digital", "digital", "flood_black", 2),
    BadgeSpec(5, "Digital/scouts____assemble.jpg", "05-scouts-assemble", "Scouts... Assemble", "Talento Digital", "digital", "flood_white", 6),
    BadgeSpec(6, "IA/camver_2027.jpg", "06-camver-2027", "Camver 2027", "Talento IA", "ia", "flood_black_strict", 3),
    BadgeSpec(7, "IA/campver_2027.jpg", "07-campver-2027", "Campver 2027", "Talento IA", "ia", "flood_white", 12),
    BadgeSpec(
        8,
        "IA/el_mejor_dise_o_de_insignia_echo_por_ia_de_parte_de_un_caminante.jpg",
        "08-diseno-caminante",
        "Diseño de un Caminante",
        "Talento IA",
        "ia",
        "flood_white_cloth",
        14,
    ),
    BadgeSpec(9, "IA/entre_pinos_y_fogatas.jpg", "09-entre-pinos-y-fogatas", "Entre Pinos y Fogatas", "Talento IA", "ia", "circle_from_checkerboard", 7),
    BadgeSpec(10, "IA/fluimos_con_fuerza.jpg", "10-fluimos-con-fuerza", "Fluimos con Fuerza", "Talento IA", "ia", "flood_white", 5),
    BadgeSpec(11, "IA/la_fogata.jpg", "11-la-fogata", "La Fogata", "Talento IA", "ia", "ellipse_nonwhite_rim", 10),
    BadgeSpec(12, "IA/se_viene_el_2027.jpg", "12-se-viene-el-2027", "Se Viene el 2027", "Talento IA", "ia", "trim_then_flood_white_shield", 9),
    BadgeSpec(13, "IA/siempre_juntos.jpg", "13-siempre-juntos", "Siempre Juntos", "Talento IA", "ia", "trim_then_flood_white_ribbons", 11),
    BadgeSpec(14, "IA/todos_juntos.jpg", "14-todos-juntos", "Todos Juntos", "Talento IA", "ia", "rounded_card", 15),
    BadgeSpec(15, "IA/unidos_por_la_aventura.jpg", "15-unidos-por-la-aventura", "Unidos por la Aventura", "Talento IA", "ia", "flood_white", 13),
]


def load_font(candidates: List[str], size: int) -> ImageFont.FreeTypeFont:
    fonts_dir = r"C:\Windows\Fonts"
    for name in candidates:
        path = os.path.join(fonts_dir, name)
        if os.path.exists(path):
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


FONT_DISPLAY = ["seguibl.ttf", "ariblk.ttf", "segoeuib.ttf", "arialbd.ttf"]
FONT_BOLD = ["segoeuib.ttf", "arialbd.ttf", "calibrib.ttf"]
FONT_REG = ["segoeui.ttf", "arial.ttf"]
FONT_MONO = ["consolab.ttf", "lucon.ttf", "courbd.ttf"]


def keep_largest_component(mask: np.ndarray) -> np.ndarray:
    labeled, num = ndimage.label(mask)
    if num <= 1:
        return mask
    sizes = ndimage.sum(mask, labeled, range(1, num + 1))
    largest_label = int(np.argmax(sizes)) + 1
    return labeled == largest_label


def border_flood_fg(
    is_bg: np.ndarray,
    erode_px: float = 0.65,
    feather_px: float = 1.25,
    keep_largest: bool = True,
    fill_holes: bool = True,
) -> np.ndarray:
    labeled, _ = ndimage.label(is_bg)
    border_labels = np.unique(
        np.concatenate(
            [
                labeled[0, :],
                labeled[-1, :],
                labeled[:, 0],
                labeled[:, -1],
            ]
        )
    )
    border_labels = border_labels[border_labels > 0]
    ext_bg = np.isin(labeled, border_labels) if len(border_labels) > 0 else np.zeros_like(is_bg)
    fg = ~ext_bg
    if fill_holes:
        fg = ndimage.binary_fill_holes(fg)
    if keep_largest:
        fg = keep_largest_component(fg)
    dist = ndimage.distance_transform_edt(fg)
    alpha = np.clip((dist - erode_px) / feather_px, 0.0, 1.0) * 255.0
    return alpha.astype(np.uint8)


def elliptical_alpha(
    h: int, w: int, cx: float, cy: float, rx: float, ry: float, feather_px: float = 2.0
) -> np.ndarray:
    yy, xx = np.ogrid[:h, :w]
    d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    scale = min(rx, ry)
    alpha = np.clip((1.0 - d) * (scale / feather_px), 0.0, 1.0) * 255.0
    return alpha.astype(np.uint8)


def cut_badge(img: Image.Image, strategy: str) -> Image.Image:
    rgb_img = img.convert("RGB")
    arr = np.asarray(rgb_img, dtype=np.float32)
    h, w, _ = arr.shape
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    max_c = arr.max(axis=2)
    min_c = arr.min(axis=2)
    chroma = max_c - min_c

    if strategy == "ellipse_dark_ring":
        # Opening removes thin grid paper lines while keeping the full double black outer ring
        dark = ndimage.binary_opening(lum < 90.0, iterations=2)
        dark = ndimage.binary_fill_holes(dark)
        ys, xs = np.where(dark)
        x0, x1 = xs.min(), xs.max()
        y0, y1 = ys.min(), ys.max()
        cx = (x0 + x1) / 2.0
        cy = (y0 + y1) / 2.0
        rx = (x1 - x0) / 2.0 + 1.0
        ry = (y1 - y0) / 2.0 + 1.0
        alpha = elliptical_alpha(h, w, cx, cy, rx, ry, feather_px=1.8)

    elif strategy == "flood_paper":
        # Light warm/beige paper background (chroma up to ~70)
        is_bg = (lum > 152.0) & (chroma < 72.0)
        alpha = border_flood_fg(is_bg, erode_px=0.8, feather_px=1.5, keep_largest=True)

    elif strategy == "ellipse_manual":
        cx = 0.500 * w
        cy = 0.498 * h
        rx = 0.482 * w
        ry = 0.478 * h
        alpha = elliptical_alpha(h, w, cx, cy, rx, ry, feather_px=4.0)

    elif strategy == "flood_black":
        is_bg = max_c < 22.0
        alpha = border_flood_fg(is_bg, erode_px=0.7, feather_px=1.3, keep_largest=True)

    elif strategy == "flood_black_strict":
        is_bg = max_c < 13.0
        alpha = border_flood_fg(is_bg, erode_px=0.6, feather_px=1.2, keep_largest=True)

    elif strategy == "flood_white":
        is_bg = (min_c > 234.0) & (chroma < 24.0)
        alpha = border_flood_fg(is_bg, erode_px=0.8, feather_px=1.3, keep_largest=True)

    elif strategy == "flood_white_cloth":
        is_bg = (lum > 214.0) & (chroma < 30.0)
        alpha = border_flood_fg(is_bg, erode_px=0.9, feather_px=1.5, keep_largest=True)

    elif strategy == "circle_from_checkerboard":
        non_chk = (chroma > 20.0) | (lum < 172.0)
        non_chk = ndimage.binary_closing(non_chk, iterations=2)
        non_chk = ndimage.binary_fill_holes(non_chk)
        non_chk = keep_largest_component(non_chk)
        ys, xs = np.where(non_chk)
        x0, x1 = xs.min(), xs.max()
        y0, y1 = ys.min(), ys.max()
        cx = (x0 + x1) / 2.0
        cy = (y0 + y1) / 2.0
        radius = min(x1 - x0, y1 - y0) / 2.0 - 1.5
        alpha = elliptical_alpha(h, w, cx, cy, radius, radius, feather_px=1.6)

    elif strategy == "ellipse_nonwhite_rim":
        rim = min_c < 244.0
        rim = ndimage.binary_closing(rim, iterations=2)
        rim = ndimage.binary_fill_holes(rim)
        rim = keep_largest_component(rim)
        ys, xs = np.where(rim)
        x0, x1 = xs.min(), xs.max()
        y0, y1 = ys.min(), ys.max()
        cx = (x0 + x1) / 2.0
        cy = (y0 + y1) / 2.0
        rx = (x1 - x0) / 2.0 - 0.5
        ry = (y1 - y0) / 2.0 - 0.5
        alpha = elliptical_alpha(h, w, cx, cy, rx, ry, feather_px=1.6)

    elif strategy == "trim_then_flood_white_shield":
        rgb_img = rgb_img.crop((0, 8, w, h - 6))
        arr = np.asarray(rgb_img, dtype=np.float32)
        h, w, _ = arr.shape
        max_c, min_c = arr.max(axis=2), arr.min(axis=2)
        is_bg = (min_c > 228.0) & ((max_c - min_c) < 26.0)
        alpha = border_flood_fg(is_bg, erode_px=0.8, feather_px=1.3, keep_largest=True)

    elif strategy == "trim_then_flood_white_ribbons":
        rgb_img = rgb_img.crop((0, 16, w, h - 44))
        arr = np.asarray(rgb_img, dtype=np.float32)
        h, w, _ = arr.shape
        max_c, min_c = arr.max(axis=2), arr.min(axis=2)
        is_bg = (min_c > 228.0) & ((max_c - min_c) < 26.0)
        alpha = border_flood_fg(is_bg, erode_px=0.8, feather_px=1.3, keep_largest=True)

    elif strategy == "rounded_card":
        scale = 2
        mask_hi = Image.new("L", (w * scale, h * scale), 0)
        d = ImageDraw.Draw(mask_hi)
        d.rounded_rectangle(
            (0, 0, w * scale - 1, h * scale - 1),
            radius=60 * scale,
            fill=255,
        )
        mask = mask_hi.resize((w, h), Image.Resampling.LANCZOS)
        out = rgb_img.convert("RGBA")
        out.putalpha(mask)
        # Clean editorial dark border around rounded card
        border_hi = Image.new("RGBA", (w * scale, h * scale), (0, 0, 0, 0))
        db = ImageDraw.Draw(border_hi)
        db.rounded_rectangle(
            (0, 0, w * scale - 1, h * scale - 1),
            radius=60 * scale,
            outline=PALETTE["ink"],
            width=6 * scale,
        )
        border = border_hi.resize((w, h), Image.Resampling.LANCZOS)
        out = Image.alpha_composite(out, border)
        return out

    else:
        raise ValueError(f"Unknown strategy: {strategy}")

    out = rgb_img.convert("RGBA")
    out.putalpha(Image.fromarray(alpha, mode="L"))
    return out


def normalize_to_square(rgba: Image.Image, canvas_size: int = TARGET_SIZE, content_max: int = CONTENT_MAX) -> Image.Image:
    alpha_arr = np.asarray(rgba.getchannel("A"))
    ys, xs = np.where(alpha_arr > 128)
    if len(xs) == 0:
        raise RuntimeError("No opaque foreground pixels found after cut.")
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    cropped = rgba.crop((x0, y0, x1, y1))

    cw, ch = cropped.size
    scale = content_max / float(max(cw, ch))
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    ox = (canvas_size - nw) // 2
    oy = (canvas_size - nh) // 2
    canvas.paste(resized, (ox, oy), resized)
    return canvas


def add_drop_shadow(rgba: Image.Image, offset: Tuple[int, int] = (0, 10), radius: int = 12, opacity: int = 75) -> Image.Image:
    pad = radius * 2 + max(abs(offset[0]), abs(offset[1])) + 4
    w, h = rgba.size
    canvas = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    alpha = rgba.getchannel("A")
    shadow = Image.new("RGBA", (w, h), (18, 24, 38, 0))
    shadow_alpha = alpha.point(lambda p: int(p * (opacity / 255.0)))
    shadow.putalpha(shadow_alpha)
    canvas.paste(shadow, (pad + offset[0], pad + offset[1]))
    canvas = canvas.filter(ImageFilter.GaussianBlur(radius=radius))
    canvas.paste(rgba, (pad, pad), rgba)
    return canvas


def draw_rounded_card_with_offset_shadow(
    draw: ImageDraw.ImageDraw,
    box: Tuple[int, int, int, int],
    radius: int,
    fill: str,
    outline: str,
    border_w: int = 3,
    shadow_offset: int = 6,
) -> None:
    x0, y0, x1, y1 = box
    draw.rounded_rectangle(
        (x0 + shadow_offset, y0 + shadow_offset, x1 + shadow_offset, y1 + shadow_offset),
        radius=radius,
        fill=outline,
    )
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=border_w)


def draw_pill(
    draw: ImageDraw.ImageDraw,
    pos: Tuple[int, int],
    text: str,
    font: ImageFont.FreeTypeFont,
    bg: str,
    fg: str,
    px: int = 14,
    py: int = 7,
    border: str = None,
    border_w: int = 2,
    anchor: str = "tl",
) -> Tuple[int, int, int, int]:
    tb = draw.textbbox((0, 0), text, font=font)
    tw = tb[2] - tb[0]
    th = tb[3] - tb[1]
    pw = tw + px * 2
    ph = th + py * 2
    x, y = pos
    if anchor == "tr":
        x = x - pw
    elif anchor == "tc":
        x = x - pw // 2
    elif anchor == "br":
        x = x - pw
        y = y - ph
    elif anchor == "bl":
        y = y - ph
    elif anchor == "c":
        x = x - pw // 2
        y = y - ph // 2
    box = (x, y, x + pw, y + ph)
    draw.rounded_rectangle(box, radius=ph // 2, fill=bg, outline=border, width=border_w if border else 0)
    tx = x + px - tb[0]
    ty = y + py - tb[1]
    draw.text((tx, ty), text, font=font, fill=fg)
    return box


def build_qa_sheet(items: List[Tuple[BadgeSpec, Image.Image]]) -> None:
    cols, rows = 5, 3
    cell_w, cell_h = 340, 360
    pad = 24
    W = cols * cell_w + pad * 2
    H = rows * cell_h + pad * 2 + 56
    sheet = Image.new("RGB", (W, H), "#222733")
    draw = ImageDraw.Draw(sheet)

    f_title = load_font(FONT_BOLD, 24)
    f_lbl = load_font(FONT_BOLD, 16)
    f_sub = load_font(FONT_MONO, 13)
    draw.text((pad, 16), "QA INTERNA RECORTES (Izquierda Claro #FFFDF5 | Derecha Oscuro #121826)", font=f_title, fill="#FFFFFF")

    for idx, (spec, badge_img) in enumerate(items):
        r = idx // cols
        c = idx % cols
        x0 = pad + c * cell_w + 8
        y0 = pad + 56 + r * cell_h + 8
        cw = cell_w - 16
        ch = cell_h - 16
        # Split background: left light, right dark
        draw.rectangle((x0, y0, x0 + cw // 2, y0 + ch - 50), fill=PALETTE["bg"])
        draw.rectangle((x0 + cw // 2, y0, x0 + cw, y0 + ch - 50), fill=PALETTE["ink"])
        draw.rectangle((x0, y0, x0 + cw, y0 + ch), outline="#4B5563", width=2)

        thumb_size = 260
        thumb = badge_img.resize((thumb_size, thumb_size), Image.Resampling.LANCZOS)
        tx = x0 + (cw - thumb_size) // 2
        ty = y0 + (ch - 50 - thumb_size) // 2
        sheet.paste(thumb, (tx, ty), thumb)

        draw.rectangle((x0, y0 + ch - 50, x0 + cw, y0 + ch), fill="#1A202C")
        draw.text((x0 + 10, y0 + ch - 44), f"{spec.id:02d}. {spec.name}", font=f_lbl, fill="#FFFFFF")
        draw.text((x0 + 10, y0 + ch - 22), f"{spec.category} · {spec.strategy}", font=f_sub, fill="#B4F556")

    sheet.save(QA_PATH)


def build_grid_deliverable(items: List[Tuple[BadgeSpec, Image.Image]]) -> None:
    cols, rows = 5, 3
    W = 1600
    header_h = 155
    margin_x = 46
    gap_x = 24
    gap_y = 24
    card_w = (W - margin_x * 2 - gap_x * (cols - 1)) // cols
    card_h = 316
    H = header_h + rows * card_h + (rows - 1) * gap_y + 46

    img = Image.new("RGBA", (W, H), PALETTE["bg"])
    draw = ImageDraw.Draw(img)

    # Top summer stripe header
    draw.rectangle((0, 0, W, header_h - 14), fill=PALETTE["bg_lime"])
    draw.line((0, header_h - 14, W, header_h - 14), fill=PALETTE["ink"], width=3)

    f_h1 = load_font(FONT_DISPLAY, 40)
    f_sub = load_font(FONT_BOLD, 19)
    f_pill = load_font(FONT_BOLD, 13)
    f_name = load_font(FONT_BOLD, 17)
    f_num = load_font(FONT_MONO, 13)

    draw_pill(draw, (margin_x, 22), "CAMVER 2027", f_pill, PALETTE["ink"], PALETTE["lime"], px=14, py=5)
    draw_pill(draw, (W - margin_x, 22), "15 INSIGNIAS PARTICIPANTES", f_pill, PALETTE["coral"], PALETTE["white"], px=14, py=5, anchor="tr")
    draw.text((margin_x, 58), "INSIGNIAS RECORTADAS E IGUALADAS", font=f_h1, fill=PALETTE["ink"])
    draw.text((margin_x, 108), "Paleta Cítrico Lima · Tipografía Juvenil Bold · Solo Nombre y Categoría", font=f_sub, fill=PALETTE["blue"])

    for idx, (spec, badge_img) in enumerate(items):
        r = idx // cols
        c = idx % cols
        x0 = margin_x + c * (card_w + gap_x)
        y0 = header_h + 14 + r * (card_h + gap_y)
        x1 = x0 + card_w
        y1 = y0 + card_h

        draw_rounded_card_with_offset_shadow(
            draw, (x0, y0, x1, y1), radius=20, fill=PALETTE["white"], outline=PALETTE["ink"], border_w=3, shadow_offset=6
        )

        # Subtle top-left number
        draw.text((x0 + 14, y0 + 12), f"#{spec.id:02d}", font=f_num, fill=PALETTE["muted"])

        # Category pill top-right
        cat_st = CAT_STYLES[spec.category_key]
        draw_pill(
            draw,
            (x1 - 12, y0 + 10),
            cat_st["label"].upper(),
            f_pill,
            cat_st["bg"],
            cat_st["fg"],
            px=10,
            py=4,
            border=PALETTE["ink"] if spec.category_key == "ia" else None,
            border_w=2,
            anchor="tr",
        )

        # Badge centered with soft shadow
        b_size = 200
        thumb = badge_img.resize((b_size, b_size), Image.Resampling.LANCZOS)
        shadowed = add_drop_shadow(thumb, offset=(0, 6), radius=8, opacity=65)
        bx = x0 + (card_w - shadowed.width) // 2
        by = y0 + 46 + (214 - shadowed.height) // 2
        img.paste(shadowed, (bx, by), shadowed)

        # Name centered at bottom
        nb = draw.textbbox((0, 0), spec.name, font=f_name)
        nw = nb[2] - nb[0]
        if nw > card_w - 20:
            f_small = load_font(FONT_BOLD, 15)
            nb = draw.textbbox((0, 0), spec.name, font=f_small)
            nw = nb[2] - nb[0]
            draw.text((x0 + (card_w - nw) // 2, y1 - 38), spec.name, font=f_small, fill=PALETTE["ink"])
        else:
            draw.text((x0 + (card_w - nw) // 2, y1 - 38), spec.name, font=f_name, fill=PALETTE["ink"])

    img.convert("RGB").save(GRID_PATH)


def build_flash_gif(items: List[Tuple[BadgeSpec, Image.Image]]) -> None:
    ordered = sorted(items, key=lambda pair: pair[0].flash_order)
    S = 540
    frames: List[Image.Image] = []
    durations: List[int] = []

    f_brand = load_font(FONT_BOLD, 16)
    f_cat = load_font(FONT_BOLD, 15)
    f_name = load_font(FONT_MONO, 21)
    f_cta = load_font(FONT_BOLD, 16)
    f_num = load_font(FONT_MONO, 14)

    total = len(ordered)

    for step, (spec, badge_img) in enumerate(ordered):
        bg_hex = PALETTE["bg"] if step % 2 == 0 else PALETTE["bg_lime"]
        frame = Image.new("RGBA", (S, S), bg_hex)
        draw = ImageDraw.Draw(frame)

        # Dynamic geometric diagonal band in background (alternating blue/lime/coral subtly)
        stripe_colors = [PALETTE["blue"], PALETTE["lime"], PALETTE["coral"]]
        stripe_hex = stripe_colors[step % len(stripe_colors)]
        overlay = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        odraw = ImageDraw.Draw(overlay)
        rgb_tuple = tuple(int(stripe_hex[i : i + 2], 16) for i in (1, 3, 5))
        odraw.polygon([(0, 290), (S, 190), (S, 280), (0, 380)], fill=(*rgb_tuple, 42))
        frame = Image.alpha_composite(frame, overlay)
        draw = ImageDraw.Draw(frame)

        # Z1 Top-Left: CAMVER 2027
        draw_pill(draw, (24, 22), "CAMVER 2027", f_brand, PALETTE["ink"], PALETTE["lime"], px=14, py=7)

        # Z2 Top-Right: Category Pill
        cat_st = CAT_STYLES[spec.category_key]
        draw_pill(
            draw,
            (S - 24, 22),
            cat_st["label"].upper(),
            f_cat,
            cat_st["bg"],
            cat_st["fg"],
            px=14,
            py=7,
            border=PALETTE["ink"] if spec.category_key == "ia" else None,
            border_w=2,
            anchor="tr",
        )

        # Z3 Center: Large equalized cutout badge + typewriter nameplate
        b_size = 310
        thumb = badge_img.resize((b_size, b_size), Image.Resampling.LANCZOS)
        shadowed = add_drop_shadow(thumb, offset=(0, 8), radius=10, opacity=85)
        frame.paste(shadowed, ((S - shadowed.width) // 2, 74), shadowed)

        # Typewriter name plate
        label_txt = f"> {spec.name}_"
        tb = draw.textbbox((0, 0), label_txt, font=f_name)
        tw = tb[2] - tb[0]
        box_w = min(S - 48, tw + 36)
        bx0 = (S - box_w) // 2
        by0 = 406
        draw_rounded_card_with_offset_shadow(
            draw,
            (bx0, by0, bx0 + box_w, by0 + 44),
            radius=10,
            fill=PALETTE["white"],
            outline=PALETTE["ink"],
            border_w=3,
            shadow_offset=4,
        )
        draw.text((bx0 + (box_w - tw) // 2, by0 + 10), label_txt, font=f_name, fill=PALETTE["ink"])

        # Z4 Bottom Row: progress indicator + CTA question
        draw.text((24, S - 42), f"[{step + 1:02d}/{total:02d}]", font=f_num, fill=PALETTE["muted"])
        draw_pill(
            draw,
            (S - 24, S - 22),
            "¿CUÁL ES TU FAVORITA?",
            f_cta,
            PALETTE["ink"],
            PALETTE["white"],
            px=14,
            py=7,
            anchor="br",
        )

        frames.append(frame.convert("P", palette=Image.Palette.ADAPTIVE, colors=255))
        durations.append(550)

        # Brief crisp white/lime shutter flash frame between cuts
        flash_bg = PALETTE["white"] if step % 2 == 0 else PALETTE["bg_lime"]
        flash_frame = Image.new("RGB", (S, S), flash_bg)
        frames.append(flash_frame.convert("P", palette=Image.Palette.ADAPTIVE, colors=64))
        durations.append(70)

    frames[0].save(
        GIF_PATH,
        save_all=True,
        append_images=frames[1:],
        duration=durations,
        loop=0,
        optimize=True,
    )


def draw_closing_mockup(
    canvas: Image.Image,
    rect: Tuple[int, int, int, int],
    is_portrait: bool,
) -> None:
    x0, y0, w, h = rect
    sub = Image.new("RGBA", (w, h), PALETTE["bg"])
    d = ImageDraw.Draw(sub)

    # Background summer lime block accent (clean flat graphic, anti-AI)
    d.ellipse((w - int(w * 0.48), -int(h * 0.12), w + int(w * 0.16), int(h * 0.36)), fill=PALETTE["bg_lime"])
    d.ellipse((-int(w * 0.2), h - int(h * 0.25), int(w * 0.35), h + int(h * 0.15)), fill="#DDF3FF")

    pad = 28 if is_portrait else 34
    f_brand = load_font(FONT_BOLD, 16 if is_portrait else 18)
    f_h1 = load_font(FONT_DISPLAY, 36 if is_portrait else 44)
    f_sub = load_font(FONT_BOLD, 15 if is_portrait else 18)
    f_mono = load_font(FONT_MONO, 13 if is_portrait else 16)
    f_cta = load_font(FONT_DISPLAY, 17 if is_portrait else 20)

    # Z1: CAMVER 2027 (Top-Left)
    draw_pill(d, (pad, pad), "CAMVER 2027", f_brand, PALETTE["ink"], PALETTE["lime"], px=14, py=7)

    # Z2: ¡VOTA HOY! (Top-Right)
    draw_pill(d, (w - pad, pad), "¡VOTA HOY!", f_brand, PALETTE["coral"], PALETTE["white"], px=14, py=7, anchor="tr")

    # Z3: Center Hero + URL Card (NO QR)
    cy = int(h * (0.24 if is_portrait else 0.24))
    d.text((pad, cy), "SE VIENE CAMVER 2027", font=load_font(FONT_MONO, 14 if is_portrait else 15), fill=PALETTE["coral"])
    cy += 28

    line1 = "INGRESA A LA"
    line2 = "PÁGINA Y VOTA"
    d.text((pad, cy), line1, font=f_h1, fill=PALETTE["ink"])
    cy += (44 if is_portrait else 52)
    d.text((pad, cy), line2, font=f_h1, fill=PALETTE["blue"])
    cy += (62 if is_portrait else 68)

    # Highlighted URL Card
    card_h = 98 if is_portrait else 108
    draw_rounded_card_with_offset_shadow(
        d,
        (pad, cy, w - pad, cy + card_h),
        radius=16,
        fill=PALETTE["white"],
        outline=PALETTE["ink"],
        border_w=3,
        shadow_offset=6,
    )
    d.text((pad + 16, cy + 14), "PÁGINA OFICIAL DE VOTACIÓN", font=load_font(FONT_BOLD, 13), fill=PALETTE["muted"])
    url_box = (pad + 14, cy + 40, w - pad - 14, cy + card_h - 14)
    d.rounded_rectangle(url_box, radius=10, fill=PALETTE["ink"])
    ub = d.textbbox((0, 0), PORTAL_URL, font=f_mono)
    uw = ub[2] - ub[0]
    uh = ub[3] - ub[1]
    ux = url_box[0] + ((url_box[2] - url_box[0]) - uw) // 2
    uy = url_box[1] + ((url_box[3] - url_box[1]) - uh) // 2 - ub[1]
    d.text((ux, uy), PORTAL_URL, font=f_mono, fill=PALETTE["lime"])

    if is_portrait:
        sy = cy + card_h + 26
        d.rounded_rectangle(
            (pad, sy, w - pad, sy + 72),
            radius=12,
            fill=(255, 255, 255, 210),
            outline=PALETTE["blue"],
            width=2,
        )
        txt_s1 = "Zona libre para pegar"
        txt_s2 = "Sticker de Enlace en Stories"
        d.text((pad + 18, sy + 14), txt_s1, font=f_sub, fill=PALETTE["blue"])
        d.text((pad + 18, sy + 38), txt_s2, font=load_font(FONT_REG, 14), fill=PALETTE["ink"])

    # Z4: Bottom Row — NO QR, crisp CAMVER 2027 left anchor + CTA Button bottom-right
    footer_lbl = "CAMVER 2027" if is_portrait else "C · A · M · V · E · R  2027"
    d.text((pad, h - pad - 24), footer_lbl, font=load_font(FONT_MONO, 13 if is_portrait else 15), fill=PALETTE["muted"])
    cta_txt = "ELIGE TU FAVORITA"
    tb = d.textbbox((0, 0), cta_txt, font=f_cta)
    arrow_w = 18
    bw = (tb[2] - tb[0]) + 34 + arrow_w
    bh = (tb[3] - tb[1]) + 22
    bx0, by0 = w - pad - bw, h - pad - bh
    draw_rounded_card_with_offset_shadow(
        d, (bx0, by0, bx0 + bw, by0 + bh), radius=bh // 2, fill=PALETTE["lime"], outline=PALETTE["ink"], border_w=3, shadow_offset=4
    )
    d.text((bx0 + 16, by0 + 10 - tb[1]), cta_txt, font=f_cta, fill=PALETTE["ink"])
    # Draw crisp vector diagonal arrow inside CTA button
    ax1 = bx0 + bw - 16
    ay1 = by0 + bh // 2 - 5
    ax0 = ax1 - 10
    ay0 = ay1 + 10
    d.line((ax0, ay0, ax1, ay1), fill=PALETTE["ink"], width=3)
    d.line((ax1 - 7, ay1, ax1, ay1), fill=PALETTE["ink"], width=3)
    d.line((ax1, ay1, ax1, ay1 + 7), fill=PALETTE["ink"], width=3)

    # Outer frame border
    d.rounded_rectangle((0, 0, w - 1, h - 1), radius=24, outline=PALETTE["ink"], width=4)
    # Apply rounded corner mask to mockup
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=24, fill=255)
    canvas.paste(sub, (x0, y0), mask)


def build_closing_comparison() -> None:
    W, H = 1600, 920
    canvas = Image.new("RGBA", (W, H), PALETTE["stage_dark"])
    draw = ImageDraw.Draw(canvas)

    f_top = load_font(FONT_DISPLAY, 30)
    f_sub = load_font(FONT_REG, 18)
    f_lbl = load_font(FONT_BOLD, 18)

    draw.text((64, 34), "CIERRE DEFINITIVO · PATRÓN Z (CÍTRICO LIMA · JUVENIL BOLD · SIN QR)", font=f_top, fill="#FFFFFF")
    draw.text((64, 76), "Comparativa lado a lado de la escena final en 1:1 (Feed) y 9:16 (Reels / Stories)", font=f_sub, fill="#B4F556")

    # Left: 1:1 (620x620)
    draw.text((90, 126), "FORMATO 1:1 (1080×1080 · Feed)", font=f_lbl, fill="#38BDF8")
    draw_closing_mockup(canvas, (90, 162, 620, 620), is_portrait=False)

    # Right: 9:16 (405x720)
    rx = 940
    draw.text((rx, 126), "FORMATO 9:16 (1080×1920 · Stories / Reels)", font=f_lbl, fill="#FF758F")
    draw_closing_mockup(canvas, (rx, 162, 405, 720), is_portrait=True)

    canvas.convert("RGB").save(CLOSING_PATH)


def main() -> int:
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(SCRATCH_DIR, exist_ok=True)

    processed: List[Tuple[BadgeSpec, Image.Image]] = []
    manifest_items: List[Dict] = []

    for spec in BADGE_SPECS:
        src_path = os.path.join(SRC_DIR, spec.rel_path)
        if not os.path.exists(src_path):
            print(f"ERROR: Missing source file: {src_path}", file=sys.stderr)
            return 1

        with Image.open(src_path) as im:
            cut = cut_badge(im, spec.strategy)
            norm = normalize_to_square(cut, TARGET_SIZE, CONTENT_MAX)

        out_filename = f"{spec.slug}.png"
        out_path = os.path.join(OUT_DIR, out_filename)
        norm.save(out_path, format="PNG", optimize=True)
        processed.append((spec, norm))

        manifest_items.append(
            {
                "id": spec.id,
                "slug": spec.slug,
                "file": f"assets/insignias-cutout/{out_filename}",
                "source": spec.rel_path.replace("\\", "/"),
                "name": spec.name,
                "category": spec.category,
                "categoryKey": spec.category_key,
                "width": TARGET_SIZE,
                "height": TARGET_SIZE,
                "flashOrder": spec.flash_order,
            }
        )
        print(f"OK [{spec.id:02d}/15] {spec.name} ({spec.category}) -> {out_filename}")

    manifest_path = os.path.join(OUT_DIR, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "brand": "CAMVER 2027",
                "portalUrl": PORTAL_URL,
                "total": len(manifest_items),
                "excludedDuplicate": "Innato/new_world__new_person3.jpg",
                "items": manifest_items,
            },
            f,
            ensure_ascii=False,
            indent=2,
        )

    build_qa_sheet(processed)
    build_grid_deliverable(processed)
    build_flash_gif(processed)
    build_closing_comparison()
    print("Generated QA sheet and 3 Paso 2 visual deliverables successfully.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

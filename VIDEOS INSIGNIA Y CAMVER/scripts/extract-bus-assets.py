import os
import shutil
import sys
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC_IMAGE = os.path.join("public", "assets", "galeria", "Contexto bus.jfif")
OUT_DIR = os.path.join("public", "assets")
AUDIO_DIR = os.path.join("public", "audio")
LOGO_SRC = os.path.join("public", "assets", "logo", "LOGO_SANTA.png")
LOGO_DEST = os.path.join(OUT_DIR, "logo-scout.png")
CHECK_SHEET = r"C:\Users\user\.gemini\antigravity\brain\58b584ab-5386-47d9-8171-016de21ab7e6\scratch\bus-cutouts-check.png"

CROPS = [
    # (output_name, mode, (x0, y0, x1, y1), bg_gray_min, grad_max)
    ("bus-top.png", "top", (150, 80, 1970, 580), 118, 18.5),
    ("bus-side.png", "side", (145, 595, 1925, 1086), 145, 13.5),
    ("bus-34-front.png", "34", (25, 1130, 1045, 1582), 140, 14.0),
    ("bus-34-rear.png", "34", (1040, 1130, 2025, 1580), 140, 14.0),
    ("bus-front.png", "front_rear", (565, 1586, 990, 2042), 236, 7.2),
    ("bus-rear.png", "front_rear", (1085, 1586, 1455, 2044), 236, 7.2),
]


def sobel_gradient(gray: np.ndarray) -> np.ndarray:
    p = np.pad(gray.astype(np.float32), 1, mode="edge")
    gx = (
        -p[:-2, :-2] + p[:-2, 2:]
        - 2.0 * p[1:-1, :-2] + 2.0 * p[1:-1, 2:]
        - p[2:, :-2] + p[2:, 2:]
    ) / 4.0
    gy = (
        -p[:-2, :-2] - 2.0 * p[:-2, 1:-1] - p[:-2, 2:]
        + p[2:, :-2] + 2.0 * p[2:, 1:-1] + p[2:, 2:]
    ) / 4.0
    return np.hypot(gx, gy)


def bfs_from_seeds(passable: np.ndarray, seeds: list[tuple[int, int]] | None = None) -> np.ndarray:
    h, w = passable.shape
    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()

    if seeds is None:
        for x in range(w):
            for y in (0, h - 1):
                if passable[y, x] and not visited[y, x]:
                    visited[y, x] = True
                    q.append((y, x))
        for y in range(h):
            for x in (0, w - 1):
                if passable[y, x] and not visited[y, x]:
                    visited[y, x] = True
                    q.append((y, x))
    else:
        for sy, sx in seeds:
            if 0 <= sy < h and 0 <= sx < w and passable[sy, sx] and not visited[sy, sx]:
                visited[sy, sx] = True
                q.append((sy, sx))

    while q:
        cy, cx = q.popleft()
        if cy > 0 and passable[cy - 1, cx] and not visited[cy - 1, cx]:
            visited[cy - 1, cx] = True
            q.append((cy - 1, cx))
        if cy + 1 < h and passable[cy + 1, cx] and not visited[cy + 1, cx]:
            visited[cy + 1, cx] = True
            q.append((cy + 1, cx))
        if cx > 0 and passable[cy, cx - 1] and not visited[cy, cx - 1]:
            visited[cy, cx - 1] = True
            q.append((cy, cx - 1))
        if cx + 1 < w and passable[cy, cx + 1] and not visited[cy, cx + 1]:
            visited[cy, cx + 1] = True
            q.append((cy, cx + 1))

    return visited


def largest_components(mask: np.ndarray, min_area: int = 1200) -> np.ndarray:
    h, w = mask.shape
    visited = np.zeros((h, w), dtype=bool)
    keep = np.zeros((h, w), dtype=bool)
    for sy in range(h):
        for sx in range(w):
            if mask[sy, sx] and not visited[sy, sx]:
                pts: list[tuple[int, int]] = []
                q = deque([(sy, sx)])
                visited[sy, sx] = True
                while q:
                    cy, cx = q.popleft()
                    pts.append((cy, cx))
                    for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not visited[ny, nx]:
                            visited[ny, nx] = True
                            q.append((ny, nx))
                if len(pts) >= min_area:
                    for py, px in pts:
                        keep[py, px] = True
    return keep


def remove_under_chassis_floor_and_shadows(
    fg_mask: np.ndarray,
    gray: np.ndarray,
    sat: np.ndarray,
    mode: str,
) -> np.ndarray:
    """Elimina bolsones blancos atrapados bajo el chasis y barras de sombra del suelo sin cortar neumaticos."""
    h, w = fg_mask.shape
    fg = fg_mask.copy()

    if mode == "top":
        # Eliminar filamentos delgados neutrales externos (aros o halos del piso en vista cenital)
        # Conservamos intacta toda estructura oscura (<105), pintada (>14 sat) y el techo blanco central.
        solid_core = fg & ((gray < 105) | (sat > 14))
        ys_core = np.where(solid_core.any(axis=1))[0]
        xs_core = np.where(solid_core.any(axis=0))[0]
        if len(ys_core) and len(xs_core):
            y_top_lim = max(0, int(ys_core.min()) - 4)
            y_bot_lim = min(h, int(ys_core.max()) + 6)
            x_left_lim = max(0, int(xs_core.min()))
            x_right_lim = min(w, int(xs_core.max()))
            neutral_fringe = (sat <= 12) & (gray >= 115)
            # Limpiar fuera del rectangulo envolvente exterior sin tocar ninguna columna del techo interior
            fg[:y_top_lim, :] &= ~neutral_fringe[:y_top_lim, :]
            fg[y_bot_lim:, :] &= ~neutral_fringe[y_bot_lim:, :]
            fg[:, :x_left_lim] &= ~neutral_fringe[:, :x_left_lim]
            fg[:, x_right_lim:] &= ~neutral_fringe[:, x_right_lim:]

            # En extremos izquierdo/derecho fuera del techo principal o sobre/bajo contorno por columna:
            # Solo limpiamos por encima del borde superior o por debajo del borde inferior del chasis en cada X.
            for x in range(w):
                ys_c = np.where(solid_core[:, x])[0]
                if len(ys_c):
                    y0_c, y1_c = int(ys_c.min()), int(ys_c.max())
                    fg[max(0, y1_c + 4):, x] &= ~neutral_fringe[max(0, y1_c + 4):, x]
                    fg[:max(0, y0_c - 6), x] &= ~neutral_fringe[:max(0, y0_c - 6), x]

            # Cerrar cualquier hendidura vertical fina donde el blanco del techo trasero se conecta
            # opticamente al fondo entre la carroceria trasera y el aleron/vidrio posterior.
            rear_x0 = int(w * 0.65)
            for y in range(y_top_lim + 18, y_bot_lim - 18):
                row_fg = fg[y, rear_x0:]
                xs_true = np.where(row_fg)[0]
                if len(xs_true) >= 2:
                    diffs = np.diff(xs_true)
                    for idx in np.where((diffs > 1) & (diffs <= 32))[0]:
                        x_a = rear_x0 + int(xs_true[idx])
                        x_b = rear_x0 + int(xs_true[idx + 1])
                        fg[y, x_a:x_b + 1] = True
        return largest_components(fg, min_area=1500)

    # Vistas "side" y "34": limpiar piso blanco encerrado bajo chasis + linea de sombra de piso
    ys_fg = np.where(fg.any(axis=1))[0]
    if not len(ys_fg):
        return fg
    y_min, y_max = int(ys_fg.min()), int(ys_fg.max())
    bus_h = y_max - y_min
    lower_y = y_min + int(bus_h * 0.78)

    # 1) Bolsones grandes de piso blanco puro atrapados debajo del chasis (evita tocar pintura/rines <=236)
    floor_white = fg & (gray >= 237) & (sat <= 5)
    floor_white[:lower_y, :] = False

    bg_extra = np.zeros((h, w), dtype=bool)
    visited = np.zeros((h, w), dtype=bool)
    for sy in range(lower_y, h):
        for sx in range(w):
            if floor_white[sy, sx] and not visited[sy, sx]:
                pts: list[tuple[int, int]] = []
                q = deque([(sy, sx)])
                visited[sy, sx] = True
                touches_mid_body = False
                while q:
                    cy, cx = q.popleft()
                    pts.append((cy, cx))
                    if cy <= lower_y + 2:
                        touches_mid_body = True
                    for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                        if lower_y <= ny < h and 0 <= nx < w and floor_white[ny, nx] and not visited[ny, nx]:
                            visited[ny, nx] = True
                            q.append((ny, nx))
                if not touches_mid_body and len(pts) >= 260:
                    for py, px in pts:
                        bg_extra[py, px] = True

    fg[bg_extra] = False

    # 2) Unicamente en columnas que realmente cruzan un bolson de aire abierto bg_extra,
    #    borrar la sombra plana de piso que queda inmediatamente debajo de ese bolson abierto.
    for x in range(w):
        hole_ys = np.where(bg_extra[:, x])[0]
        if len(hole_ys):
            y_hole_bot = int(hole_ys.max())
            fg[y_hole_bot:, x] = False

    # 3) Eliminar sombra gris suave remanente en bordes externos del suelo inferior
    bottom_halo_y = max(0, y_max - 28)
    soft_shadow = np.zeros((h, w), dtype=bool)
    soft_shadow[bottom_halo_y:, :] = (sat[bottom_halo_y:, :] <= 7) & (gray[bottom_halo_y:, :] >= 125)
    shadow_seeds = [(y, x) for y in range(bottom_halo_y, h) for x in range(w) if not fg[y, x]]
    passable_shadow = (~fg) | soft_shadow
    eaten_shadow = bfs_from_seeds(passable_shadow, shadow_seeds)
    fg[eaten_shadow & soft_shadow] = False

    return largest_components(fg, min_area=1500)


def extract_clean_cutout(
    rgb: np.ndarray,
    mode: str,
    box: tuple[int, int, int, int],
    bg_gray_min: float,
    grad_max: float,
) -> Image.Image:
    x0, y0, x1, y1 = box
    crop = rgb[y0:y1, x0:x1].copy()
    arr = crop.astype(np.float32)
    gray = arr.mean(axis=2)
    sat = arr.max(axis=2) - arr.min(axis=2)
    grad = sobel_gradient(gray)

    if mode == "front_rear":
        passable = ((gray >= 250) & (sat <= 6)) | (
            (sat <= 7) & (grad < grad_max) & (gray >= bg_gray_min)
        )
    else:
        passable = ((gray >= 238) & (sat <= 12)) | (
            (sat <= 11) & (grad < grad_max) & (gray >= bg_gray_min)
        )

    bg_mask = bfs_from_seeds(passable)
    fg_mask = largest_components(~bg_mask, min_area=1200)
    if mode != "front_rear":
        fg_mask = remove_under_chassis_floor_and_shadows(fg_mask, gray, sat, mode)
    else:
        # Limpiar unicamente la sombra suave gris externa en los 22px inferiores junto a los neumaticos
        ys_fg = np.where(fg_mask.any(axis=1))[0]
        if len(ys_fg):
            y_max = int(ys_fg.max())
            bot_y = max(0, y_max - 22)
            soft_shadow = np.zeros_like(fg_mask)
            soft_shadow[bot_y:, :] = (sat[bot_y:, :] <= 7) & (gray[bot_y:, :] >= 135)
            seeds = [(y, x) for y in range(bot_y, fg_mask.shape[0]) for x in range(fg_mask.shape[1]) if not fg_mask[y, x]]
            eaten = bfs_from_seeds((~fg_mask) | soft_shadow, seeds)
            fg_mask[eaten & soft_shadow] = False
        fg_mask = largest_components(fg_mask, min_area=1500)

    # Anti-aliasing suave en 0.65px + ajuste alfa limpio sin halo blanco
    alpha_img = Image.fromarray((fg_mask.astype(np.uint8) * 255), mode="L")
    alpha_smooth = alpha_img.filter(ImageFilter.GaussianBlur(radius=0.65))
    alpha_arr = np.array(alpha_smooth, dtype=np.float32) / 255.0
    alpha_arr = np.clip((alpha_arr - 0.16) / 0.84, 0.0, 1.0)
    alpha_u8 = (alpha_arr * 255).astype(np.uint8)

    rgba = np.dstack([crop, alpha_u8])
    out = Image.fromarray(rgba, mode="RGBA")

    bbox = out.getbbox()
    if bbox:
        bx0, by0, bx1, by1 = bbox
        pad = 10
        bx0 = max(0, bx0 - pad)
        by0 = max(0, by0 - pad)
        bx1 = min(out.width, bx1 + pad)
        by1 = min(out.height, by1 + pad)
        out = out.crop((bx0, by0, bx1, by1))

    return out


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(AUDIO_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(CHECK_SHEET), exist_ok=True)

    only_names: set[str] | None = None
    if "--only" in sys.argv:
        idx = sys.argv.index("--only")
        only_names = set(sys.argv[idx + 1:])

    src_rgb = np.array(Image.open(SRC_IMAGE).convert("RGB"))
    cutouts = []

    for name, mode, box, bg_min, g_max in CROPS:
        if only_names is not None and name not in only_names:
            continue
        out_img = extract_clean_cutout(src_rgb, mode, box, bg_min, g_max)
        out_path = os.path.join(OUT_DIR, name)
        out_img.save(out_path, "PNG")
        print(f"Saved {out_path}: {out_img.size}")
        cutouts.append((name, out_img))

    if only_names is None and os.path.exists(LOGO_SRC):
        shutil.copyfile(LOGO_SRC, LOGO_DEST)
        print(f"Copied logo: {LOGO_DEST}")

    sheet_path = (
        os.path.join(os.path.dirname(CHECK_SHEET), "bus-front-rear-check.png")
        if only_names is not None
        else CHECK_SHEET
    )
    sheet_w = 1400
    cell_h = 340
    sheet = Image.new("RGB", (sheet_w, cell_h * max(1, len(cutouts))), (255, 214, 0))
    draw = ImageDraw.Draw(sheet)
    for idx, (name, cut) in enumerate(cutouts):
        max_w = sheet_w - 80
        max_h = cell_h - 60
        scale = min(max_w / cut.width, max_h / cut.height)
        resized = cut.resize(
            (max(1, int(cut.width * scale)), max(1, int(cut.height * scale))),
            Image.Resampling.LANCZOS,
        )
        px = (sheet_w - resized.width) // 2
        py = idx * cell_h + (cell_h - resized.height) // 2
        sheet.paste(resized, (px, py), resized)
        draw.text((20, idx * cell_h + 12), f"{name} ({cut.width}x{cut.height})", fill=(0, 0, 0))
        draw.line([(0, (idx + 1) * cell_h - 1), (sheet_w, (idx + 1) * cell_h - 1)], fill=(0, 0, 0), width=3)

    sheet.save(sheet_path, "PNG")
    print(f"Saved visual verification sheet: {sheet_path}")


if __name__ == "__main__":
    main()

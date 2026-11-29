import os
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = os.path.join("public", "assets", "endira", "personajes-endira-scout.jpg")
OUT_DIR = os.path.join("public", "assets", "endira")
VERIFY_SHEET = r"C:\Users\user\.gemini\antigravity\brain\ccbed6c2-d91e-4048-8f11-d5f79685dee1\scratch\endira-prod-sprites-check.png"
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(os.path.dirname(VERIFY_SHEET), exist_ok=True)

img = Image.open(SRC).convert("RGB")
arr = np.array(img)
H, W, _ = arr.shape
gray = arr.mean(axis=2)
dark = gray < 80
row_dark_counts = dark.sum(axis=1)
floor_candidates = [y for y in range(int(H * 0.7), H) if row_dark_counts[y] > W * 0.45]
FLOOR_Y = int(np.median(floor_candidates)) if floor_candidates else 462
print(f"Source {W}x{H}, FLOOR_Y={FLOOR_Y}")


def bfs_mask(passable: np.ndarray, seeds: list[tuple[int, int]] | None = None) -> np.ndarray:
    h, w = passable.shape
    vis = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    if seeds is None:
        for x in range(w):
            for y in (0, h - 1):
                if passable[y, x] and not vis[y, x]:
                    vis[y, x] = True
                    q.append((y, x))
        for y in range(h):
            for x in (0, w - 1):
                if passable[y, x] and not vis[y, x]:
                    vis[y, x] = True
                    q.append((y, x))
    else:
        for sy, sx in seeds:
            if 0 <= sy < h and 0 <= sx < w and passable[sy, sx] and not vis[sy, sx]:
                vis[sy, sx] = True
                q.append((sy, sx))
    while q:
        cy, cx = q.popleft()
        if cy > 0 and passable[cy - 1, cx] and not vis[cy - 1, cx]:
            vis[cy - 1, cx] = True
            q.append((cy - 1, cx))
        if cy + 1 < h and passable[cy + 1, cx] and not vis[cy + 1, cx]:
            vis[cy + 1, cx] = True
            q.append((cy + 1, cx))
        if cx > 0 and passable[cy, cx - 1] and not vis[cy, cx - 1]:
            vis[cy, cx - 1] = True
            q.append((cy, cx - 1))
        if cx + 1 < w and passable[cy, cx + 1] and not vis[cy, cx + 1]:
            vis[cy, cx + 1] = True
            q.append((cy, cx + 1))
    return vis


def get_components(mask: np.ndarray) -> list[list[tuple[int, int]]]:
    h, w = mask.shape
    vis = np.zeros((h, w), dtype=bool)
    comps = []
    for sy in range(h):
        for sx in range(w):
            if mask[sy, sx] and not vis[sy, sx]:
                pts = []
                q = deque([(sy, sx)])
                vis[sy, sx] = True
                while q:
                    cy, cx = q.popleft()
                    pts.append((cy, cx))
                    for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not vis[ny, nx]:
                            vis[ny, nx] = True
                            q.append((ny, nx))
                comps.append(pts)
    return comps


def keep_large(mask: np.ndarray, min_area: int = 350) -> np.ndarray:
    out = np.zeros_like(mask)
    for pts in get_components(mask):
        if len(pts) >= min_area:
            for py, px in pts:
                out[py, px] = True
    return out


def remove_floor_strip(fg: np.ndarray, floor_y: int) -> np.ndarray:
    h, w = fg.shape
    out = fg.copy()
    band_top = max(0, floor_y - 3)
    band_bot = min(h, floor_y + 4)
    for x in range(w):
        above = out[max(0, band_top - 8):band_top, x].any()
        below = out[band_bot:min(h, band_bot + 8), x].any()
        if not above and not below:
            out[band_top:band_bot, x] = False
    return out


def make_rgba(rgb_crop: np.ndarray, fg_mask: np.ndarray, pad: int = 8) -> tuple[Image.Image, tuple[int, int, int, int]]:
    alpha_img = Image.fromarray((fg_mask.astype(np.uint8) * 255), mode="L")
    alpha_blur = alpha_img.filter(ImageFilter.GaussianBlur(radius=0.5))
    a = np.array(alpha_blur, dtype=np.float32) / 255.0
    a = np.clip((a - 0.16) / 0.84, 0.0, 1.0)
    rgba = np.dstack([rgb_crop, (a * 255).astype(np.uint8)])
    im = Image.fromarray(rgba, mode="RGBA")
    bbox = im.getbbox()
    if bbox:
        x0 = max(0, bbox[0] - pad)
        y0 = max(0, bbox[1] - pad)
        x1 = min(im.width, bbox[2] + pad)
        y1 = min(im.height, bbox[3] + pad)
        return im.crop((x0, y0, x1, y1)), (x0, y0, x1, y1)
    return im, (0, 0, im.width, im.height)


# ============================================================
# 1. PERSONAJE DE LA ESCOBA + EXPLOSIÓN ORIGINAL
# ============================================================
bx0, by0, bx1, by1 = 0, 60, 412, 540
broom_rgb = arr[by0:by1, bx0:bx1].copy()
r, g, b = broom_rgb[:, :, 0].astype(int), broom_rgb[:, :, 1].astype(int), broom_rgb[:, :, 2].astype(int)
br_gray = broom_rgb.mean(axis=2)
br_sat = broom_rgb.max(axis=2) - broom_rgb.min(axis=2)
fy_rel = FLOOR_Y - by0

white_pass = (br_gray > 235) & (br_sat < 22)
bg_white = bfs_mask(white_pass)
if white_pass[435 - by0, 175]:
    bg_white |= bfs_mask(white_pass, [(435 - by0, 175)])
fg_broom_with_burst = remove_floor_strip(~bg_white, fy_rel)

# Limpieza de explosión amarilla detrás de la escoba
is_bright_yellow_burst = (r > 210) & (g > 195) & (b < 150)
is_white_or_yellow = is_bright_yellow_burst | ((br_gray > 228) & (br_sat < 26)) | ((r > 220) & (g > 210) & (b > 125) & (r - b > 22))
is_pink_or_red = (r - g > 28)
is_dark = (br_gray < 150)
pass_yw = is_white_or_yellow & (~is_pink_or_red) & (~is_dark)

neon_yellow_seeds = []
ys_ny, xs_ny = np.where((r > 235) & (g > 225) & (b < 65))
for yy, xx in zip(ys_ny[::4], xs_ny[::4]):
    neon_yellow_seeds.append((int(yy), int(xx)))

bg_all_broom = bfs_mask(pass_yw) | bfs_mask(pass_yw, [(435 - by0, 175)] + neon_yellow_seeds)
# Expandir 1px en bordes amarillo-brillante sueltos alrededor del cuello/pañoleta (quita la hilacha amarilla superior derecha)
bg_exp_b = bg_all_broom.copy()
bg_exp_b[1:, :] |= bg_all_broom[:-1, :]
bg_exp_b[:-1, :] |= bg_all_broom[1:, :]
bg_exp_b[:, 1:] |= bg_all_broom[:, :-1]
bg_exp_b[:, :-1] |= bg_all_broom[:, 1:]
bg_all_broom |= bg_exp_b & is_bright_yellow_burst & (~is_dark) & (~is_pink_or_red)

fg_broom_clean = remove_floor_strip(~bg_all_broom, fy_rel)
# Quitar la línea fina amarilla suelta que salía arriba-derecha de la pañoleta (sin tocar la paja de la escoba)
# La paja está en crop x > 315, y > 175; arriba de y=170 y derecha de x=275 solo existe el destello amarillo suelto
stray_yellow_top = np.zeros_like(fg_broom_clean)
stray_yellow_top[:168, 285:] = (r[:168, 285:] > 165) & (g[:168, 285:] > 145) & (b[:168, 285:] < 140)
fg_broom_clean &= ~stray_yellow_top

fg_broom_clean = keep_large(fg_broom_clean, min_area=500)
fg_burst_only = fg_broom_with_burst & (~fg_broom_clean)

im_broom_clean, _ = make_rgba(broom_rgb, fg_broom_clean)
im_burst_only, _ = make_rgba(broom_rgb, fg_burst_only)
im_broom_clean.save(os.path.join(OUT_DIR, "escoba-solo.png"), "PNG")
im_burst_only.save(os.path.join(OUT_DIR, "explosion-original.png"), "PNG")
print(f"Saved escoba-solo.png {im_broom_clean.size} & explosion-original.png {im_burst_only.size}")


# ============================================================
# 2. LOS OTROS 4 PERSONAJES (SQUAD COMPLETO + 4 INDIVIDUALES!)
# ============================================================
ox0, oy0, ox1, oy1 = 404, 40, W, 515
otros_rgb = arr[oy0:oy1, ox0:ox1].copy()
or_, og, ob = otros_rgb[:, :, 0].astype(int), otros_rgb[:, :, 1].astype(int), otros_rgb[:, :, 2].astype(int)
ogray = otros_rgb.mean(axis=2)
osat = otros_rgb.max(axis=2) - otros_rgb.min(axis=2)
fy_o = FLOOR_Y - oy0

left_yellow = np.zeros((otros_rgb.shape[0], otros_rgb.shape[1]), dtype=bool)
left_yellow[:, :30] = (or_[:, :30] > 200) & (og[:, :30] > 180) & (ob[:, :30] < 150)

owhite_strict = ((ogray > 243) & (osat < 15)) | left_yellow
ink = ~owhite_strict
ink_dil = ink.copy()
ink_dil[1:, :] |= ink[:-1, :]
ink_dil[:-1, :] |= ink[1:, :]
ink_dil[:, 1:] |= ink[:, :-1]
ink_dil[:, :-1] |= ink[:, 1:]
owhite = (~ink_dil) | left_yellow
bg_otros = bfs_mask(owhite)

air_seeds = []
for x in range(otros_rgb.shape[1]):
    for dy in (5, 10, 16):
        sy = fy_o - dy
        if 0 <= sy < otros_rgb.shape[0] and owhite[sy, x]:
            air_seeds.append((sy, x))
for sy in range(55, 140, 8):
    for sx in range(65, 185, 8):
        if owhite[sy, sx]:
            air_seeds.append((sy, sx))
for sy in range(215, 305, 8):
    for sx in list(range(155, 195, 8)) + list(range(296, 345, 8)):
        if owhite[sy, sx]:
            air_seeds.append((sy, sx))
for sy in range(285, 360, 8):
    for sx in range(560, 615, 8):
        if owhite[sy, sx]:
            air_seeds.append((sy, sx))

bg_otros |= bfs_mask(owhite, air_seeds)
bg_exp = bg_otros.copy()
bg_exp[1:, :] |= bg_otros[:-1, :]
bg_exp[:-1, :] |= bg_otros[1:, :]
bg_exp[:, 1:] |= bg_otros[:, :-1]
bg_exp[:, :-1] |= bg_otros[:, 1:]
bg_otros = bg_otros | (bg_exp & ((ogray > 236) & (osat < 18)))

fg_otros = remove_floor_strip(~bg_otros, fy_o)
fg_otros[:, :14] &= ~((or_[:, :14] > 180) & (og[:, :14] > 160) & (ob[:, :14] < 160))
fg_otros = keep_large(fg_otros, min_area=12)

im_otros, squad_box = make_rgba(otros_rgb, fg_otros)
im_otros.save(os.path.join(OUT_DIR, "otros-4-squad.png"), "PNG")
print(f"Saved otros-4-squad.png {im_otros.size}")

# Separar los 4 personajes individuales mediante componentes conectados + corte limpio en el punto mínimo entre Char 3 y Char 4!
fg_sep = fg_otros.copy()
# Si Char 3 y Char 4 se rozan en un dedo (alrededor de x=330..375), buscamos la columna de contacto mínimo y abrimos 1px
col_counts = fg_sep.sum(axis=0)
cut_x = 335 + int(np.argmin(col_counts[335:372]))
print(f"Minimum seam column between Char 3 & Char 4: x={cut_x} (height={col_counts[cut_x]}px)")
fg_sep[:, cut_x:cut_x + 2] = False
comps = get_components(fg_sep)
big_comps = sorted([c for c in comps if len(c) >= 4000], key=lambda pts: np.mean([p[1] for p in pts]))
print(f"Found {len(big_comps)} big character components in squad:", [(len(c), round(float(np.mean([p[1] for p in c])), 1)) for c in big_comps])

char_names = ["char-salto.png", "char-brazos.png", "char-intenso.png", "char-pelo.png"]
char_imgs = []
if len(big_comps) == 4:
    # Asignar cada componente pequeña (gotas de sudor, líneas de movimiento, pelo suelto) al personaje grande más cercano
    char_masks = [np.zeros_like(fg_otros) for _ in range(4)]
    big_masks = [np.zeros_like(fg_otros) for _ in range(4)]
    big_centroids = []
    for idx, pts in enumerate(big_comps):
        for py, px in pts:
            char_masks[idx][py, px] = True
            big_masks[idx][py, px] = True
        ys_c = np.array([p[0] for p in pts])
        xs_c = np.array([p[1] for p in pts])
        big_centroids.append((ys_c, xs_c))

    small_comps = [c for c in comps if len(c) < 4000]
    for pts in small_comps:
        cy = float(np.mean([p[0] for p in pts]))
        cx = float(np.mean([p[1] for p in pts]))
        # Distancia mínima a puntos de cada personaje grande (submuestreados)
        best_i = 0
        best_d = 1e9
        for idx, (ys_c, xs_c) in enumerate(big_centroids):
            d = float(np.min(np.hypot(ys_c[::6] - cy, xs_c[::6] - cx)))
            if d < best_d:
                best_d = d
                best_i = idx
        if best_d < 48:
            for py, px in pts:
                char_masks[best_i][py, px] = True

    # Guardar los 4 sprites individuales + imprimir sus coordenadas relativas al cuadro del squad para composición exacta!
    sx0, sy0, sx1, sy1 = squad_box
    squad_w = sx1 - sx0
    squad_h = sy1 - sy0
    for idx, cname in enumerate(char_names):
        cim, cbox = make_rgba(otros_rgb, char_masks[idx], pad=6)
        cim.save(os.path.join(OUT_DIR, cname), "PNG")
        rel_x = (cbox[0] - sx0) / squad_w
        rel_y = (cbox[1] - sy0) / squad_h
        rel_w = (cbox[2] - cbox[0]) / squad_w
        rel_h = (cbox[3] - cbox[1]) / squad_h
        print(f"  {cname}: size={cim.size}, rel=({rel_x:.4f}, {rel_y:.4f}, {rel_w:.4f}, {rel_h:.4f})")
        char_imgs.append((cname, cim))
else:
    print("WARNING: Did not get exactly 4 components; check splits!")

# Hoja de verificación visual sobre fondo blanco + tablero
sheet = Image.new("RGB", (1400, 960), (240, 242, 246))
draw = ImageDraw.Draw(sheet)
for yy in range(0, 960, 20):
    for xx in range(0, 1400, 20):
        if ((xx // 20) + (yy // 20)) % 2 == 0:
            draw.rectangle([xx, yy, xx + 19, yy + 19], fill=(224, 228, 236))

items = [("escoba-solo.png", im_broom_clean), ("explosion-original.png", im_burst_only), ("otros-4-squad.png", im_otros)] + char_imgs
cols = 4
cw, ch = 330, 440
for i, (name, im) in enumerate(items):
    r_idx, c_idx = divmod(i, cols)
    x0 = 20 + c_idx * (cw + 14)
    y0 = 36 + r_idx * (ch + 36)
    draw.rectangle([x0, y0, x0 + cw, y0 + ch], outline=(20, 20, 20), width=2)
    draw.text((x0 + 6, y0 - 18), f"{name} {im.size}", fill=(10, 10, 10))
    sc = min((cw - 16) / im.width, (ch - 16) / im.height)
    rz = im.resize((max(1, int(im.width * sc)), max(1, int(im.height * sc))), Image.Resampling.LANCZOS)
    sheet.paste(rz, (x0 + (cw - rz.width) // 2, y0 + (ch - rz.height) // 2), rz)

sheet.save(VERIFY_SHEET, "PNG")
print(f"Saved verify sheet: {VERIFY_SHEET}")

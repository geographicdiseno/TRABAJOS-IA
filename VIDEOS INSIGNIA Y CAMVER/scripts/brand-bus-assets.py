import os
import numpy as np
from PIL import Image, ImageDraw

RAW_DIR = os.path.join("public", "assets", "bus-raw")
OUT_DIR = os.path.join("public", "assets")
LOGO_PATH = os.path.join("public", "assets", "logo-scout.png")
CHECK_SHEET = r"C:\Users\user\.gemini\antigravity\brain\58b584ab-5386-47d9-8171-016de21ab7e6\scratch\bus-branded-check.png"


def find_perspective_coeffs(
    src_pts: list[tuple[float, float]],
    dst_pts: list[tuple[float, float]],
) -> tuple[float, ...]:
    """Calcula los 8 coeficientes de homografia PIL (mapea dst -> src)."""
    matrix = []
    for s, d in zip(src_pts, dst_pts):
        matrix.append([d[0], d[1], 1, 0, 0, 0, -s[0] * d[0], -s[0] * d[1]])
        matrix.append([0, 0, 0, d[0], d[1], 1, -s[1] * d[0], -s[1] * d[1]])
    A = np.array(matrix, dtype=np.float64)
    B = np.array(src_pts, dtype=np.float64).reshape(8)
    res = np.linalg.solve(A, B)
    return tuple(float(v) for v in res)


def stamp_logo_quad(
    bus_img: Image.Image,
    logo_rgba: Image.Image,
    dst_quad: list[tuple[float, float]],
    opacity: float = 0.94,
    lighting_strength: float = 0.72,
) -> Image.Image:
    """
    Proyecta el logo sobre un cuadrilatero en perspectiva (TL, TR, BR, BL)
    mezclando sutilmente la iluminacion de la carroceria para look de vinilo real.
    """
    bw, bh = bus_img.size
    lw, lh = logo_rgba.size
    src_quad = [(0.0, 0.0), (float(lw), 0.0), (float(lw), float(lh)), (0.0, float(lh))]
    coeffs = find_perspective_coeffs(src_quad, dst_quad)

    warped = logo_rgba.transform(
        (bw, bh),
        Image.Transform.PERSPECTIVE,
        coeffs,
        resample=Image.Resampling.BICUBIC,
    )

    bus_arr = np.array(bus_img, dtype=np.float32)
    logo_arr = np.array(warped, dtype=np.float32)

    # Mascarear por el alfa real del bus (nunca sobresale fuera de la carroceria)
    bus_alpha = bus_arr[:, :, 3:4] / 255.0
    logo_alpha = (logo_arr[:, :, 3:4] / 255.0) * opacity * (bus_alpha > 0.5)

    # Preservar sombreado y lineas de panel de la pintura blanca subyacente
    paint_lum = bus_arr[:, :, :3].mean(axis=2, keepdims=True) / 224.0
    shade = np.clip(1.0 - lighting_strength + lighting_strength * paint_lum, 0.74, 1.04)
    shaded_logo_rgb = np.clip(logo_arr[:, :, :3] * shade, 0.0, 255.0)

    out_rgb = bus_arr[:, :, :3] * (1.0 - logo_alpha) + shaded_logo_rgb * logo_alpha
    out_arr = np.concatenate([out_rgb, bus_arr[:, :, 3:4]], axis=2)
    return Image.fromarray(np.clip(out_arr, 0, 255).astype(np.uint8), mode="RGBA")


def rect_quad(cx: float, cy: float, w: float, h: float) -> list[tuple[float, float]]:
    hw, hh = w * 0.5, h * 0.5
    return [(cx - hw, cy - hh), (cx + hw, cy - hh), (cx + hw, cy + hh), (cx - hw, cy + hh)]


def main():
    logo = Image.open(LOGO_PATH).convert("RGBA")
    results: list[tuple[str, Image.Image]] = []

    # 1. bus-top.png (pre-volteado mirando a la derecha para lectura natural sin flipX en Remotion)
    top = Image.open(os.path.join(RAW_DIR, "bus-top.png")).convert("RGBA").transpose(
        Image.Transpose.FLIP_LEFT_RIGHT
    )
    # Techo delantero limpio (entre escotilla delantera y parabrisas) y techo trasero limpio
    top = stamp_logo_quad(top, logo, rect_quad(1415, 190, 152, 152), opacity=0.95, lighting_strength=0.65)
    top = stamp_logo_quad(top, logo, rect_quad(232, 190, 152, 152), opacity=0.95, lighting_strength=0.65)
    top.save(os.path.join(OUT_DIR, "bus-top.png"), "PNG")
    results.append(("bus-top.png", top))

    # 2. bus-side.png (flanco lateral principal blanco bajo las ventanas, delante de la puerta central)
    side = Image.open(os.path.join(RAW_DIR, "bus-side.png")).convert("RGBA")
    side = stamp_logo_quad(side, logo, rect_quad(1085, 258, 120, 120), opacity=0.95, lighting_strength=0.72)
    side.save(os.path.join(OUT_DIR, "bus-side.png"), "PNG")
    results.append(("bus-side.png", side))

    # 3. bus-34-front.png (flanco lateral en perspectiva 3D + emblema frontal entre focos)
    f34 = Image.open(os.path.join(RAW_DIR, "bus-34-front.png")).convert("RGBA")
    # Flanco lateral derecho limpio detras de la rueda delantera (escorzo horizontal realista)
    f34_side_quad = [
        (542, 178),  # TL
        (634, 180),  # TR
        (634, 274),  # BR
        (542, 282),  # BL
    ]
    # Trompa delantera centrada justo entre ambos focos (encima de la patente)
    f34_nose_quad = [
        (114, 294),  # TL
        (160, 298),  # TR
        (160, 340),  # BR
        (114, 336),  # BL
    ]
    f34 = stamp_logo_quad(f34, logo, f34_side_quad, opacity=0.95, lighting_strength=0.75)
    f34 = stamp_logo_quad(f34, logo, f34_nose_quad, opacity=0.95, lighting_strength=0.68)
    f34.save(os.path.join(OUT_DIR, "bus-34-front.png"), "PNG")
    results.append(("bus-34-front.png", f34))

    # 4. bus-34-rear.png (compuerta trasera central en perspectiva + flanco izquierdo en perspectiva)
    r34 = Image.open(os.path.join(RAW_DIR, "bus-34-rear.png")).convert("RGBA")
    # Flanco izquierdo limpio delante de la curva amarilla trasera
    r34_side_quad = [
        (292, 188),  # TL
        (382, 184),  # TR
        (382, 280),  # BR
        (292, 272),  # BL
    ]
    # Panel trasero blanco centrado exactamente entre ambas rejillas laterales
    r34_back_quad = [
        (782, 212),  # TL
        (852, 208),  # TR
        (852, 288),  # BR
        (782, 292),  # BL
    ]
    r34 = stamp_logo_quad(r34, logo, r34_side_quad, opacity=0.95, lighting_strength=0.75)
    r34 = stamp_logo_quad(r34, logo, r34_back_quad, opacity=0.95, lighting_strength=0.72)
    r34.save(os.path.join(OUT_DIR, "bus-34-rear.png"), "PNG")
    results.append(("bus-34-rear.png", r34))

    # 5. bus-front.png (centro exacto de la trompa blanca entre los focos, sobre la patente)
    front = Image.open(os.path.join(RAW_DIR, "bus-front.png")).convert("RGBA")
    front = stamp_logo_quad(front, logo, rect_quad(201, 328, 52, 52), opacity=0.96, lighting_strength=0.65)
    front.save(os.path.join(OUT_DIR, "bus-front.png"), "PNG")
    results.append(("bus-front.png", front))

    # 6. bus-rear.png (centro exacto del portalón blanco entre las rejillas, sobre la patente)
    rear = Image.open(os.path.join(RAW_DIR, "bus-rear.png")).convert("RGBA")
    rear = stamp_logo_quad(rear, logo, rect_quad(169, 258, 84, 84), opacity=0.96, lighting_strength=0.72)
    rear.save(os.path.join(OUT_DIR, "bus-rear.png"), "PNG")
    results.append(("bus-rear.png", rear))

    # Hoja de verificacion visual de los 6 angulos con logo integrado
    os.makedirs(os.path.dirname(CHECK_SHEET), exist_ok=True)
    sheet_w = 1500
    cell_h = 330
    sheet = Image.new("RGB", (sheet_w, cell_h * len(results)), (255, 214, 0))
    draw = ImageDraw.Draw(sheet)
    for idx, (name, img) in enumerate(results):
        max_w = sheet_w - 80
        max_h = cell_h - 56
        scale = min(max_w / img.width, max_h / img.height)
        resized = img.resize(
            (max(1, int(img.width * scale)), max(1, int(img.height * scale))),
            Image.Resampling.LANCZOS,
        )
        px = (sheet_w - resized.width) // 2
        py = idx * cell_h + (cell_h - resized.height) // 2
        sheet.paste(resized, (px, py), resized)
        draw.text((20, idx * cell_h + 10), f"{name} ({img.width}x{img.height})", fill=(0, 0, 0))
        draw.line([(0, (idx + 1) * cell_h - 1), (sheet_w, (idx + 1) * cell_h - 1)], fill=(0, 0, 0), width=3)

    sheet.save(CHECK_SHEET, "PNG")
    print(f"Branded all 6 bus assets -> {CHECK_SHEET}")


if __name__ == "__main__":
    main()

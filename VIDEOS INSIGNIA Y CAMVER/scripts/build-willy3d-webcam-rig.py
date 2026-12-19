"""
Construye el kit profesional de capas stop-motion pixel-locked para la Escena 1 (Webcam)
a partir de la vista aprobada con la cama detrás (1080x1920) y las texturas reales en
fieltro 3D (bocas, parpadeo y mano saludando).

Genera en public/assets/willy3d/rig/:
  - base.png            (1080x1920, fondo y Willy base 100% fijos)
  - mouth-small.png     (capa transparente de boca semi-cerrada suave)
  - mouth-round.png     (capa transparente de boca redondeada o/u)
  - mouth-mid.png       (capa transparente de boca media real en fieltro 3D)
  - mouth-wide.png      (capa transparente de boca abierta expresiva en fieltro 3D)
  - mouth-smile.png     (capa transparente de sonrisa radiante final en fieltro 3D)
  - blink.png           (capa transparente de párpados cerrados dentro de los lentes)
  - brows-up.png        (capa transparente de cejas elevadas expresivas)
  - arm-lifted-patch.png (parche limpio del hombro derecho alzado + alfombra restaurada)
  - wave-hand.png       (mano de fieltro + puño morado articulable para saludo fluido)
"""
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import affine_transform, binary_closing, binary_fill_holes, gaussian_filter, map_coordinates

ROOT = Path(__file__).resolve().parent.parent
W3D = ROOT / "public" / "assets" / "willy3d"
RIG_DIR = W3D / "rig"
RIG_DIR.mkdir(parents=True, exist_ok=True)

SCRATCH = Path(r"C:\Users\user\.gemini\antigravity\brain\c8dda9f6-6331-4971-a9b7-ab7715574895\scratch")
V2_SRC = Path(r"C:\Users\user\.gemini\antigravity\brain\c8dda9f6-6331-4971-a9b7-ab7715574895\willy3d-v2-preview-webcam-9x16.png")


def load_rgb(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGB"), dtype=np.float32)


def compute_similarity_matrix(src_pts: np.ndarray, dst_pts: np.ndarray):
    """Fit similarity transform (scale, rot, tx, ty) mapping dst -> src for scipy.ndimage.affine_transform."""
    # Solve dst = s * R * src + t, then invert to map dst coords -> src coords
    s0, s1 = src_pts[0], src_pts[1]
    d0, d1 = dst_pts[0], dst_pts[1]
    vs = s1 - s0
    vd = d1 - d0
    scale = float(np.linalg.norm(vd) / np.linalg.norm(vs))
    ang_s = math.atan2(vs[1], vs[0])
    ang_d = math.atan2(vd[1], vd[0])
    theta = ang_d - ang_s
    c, s = math.cos(theta), math.sin(theta)
    # Forward (x, y): d = scale * [[c, -s],[s, c]] @ (p - s0) + d0
    # Inverse (x, y): p = (1/scale) * [[c, s],[-s, c]] @ (q - d0) + s0
    inv_s = 1.0 / scale
    # scipy affine_transform uses (row=y, col=x) coordinates!
    # x_src = inv_s*(c*(x_dst - d0x) + s*(y_dst - d0y)) + s0x
    # y_src = inv_s*(-s*(x_dst - d0x) + c*(y_dst - d0y)) + s0y
    M = np.array(
        [
            [inv_s * c, -inv_s * s],
            [inv_s * s, inv_s * c],
        ],
        dtype=np.float64,
    )
    d0_yx = np.array([d0[1], d0[0]], dtype=np.float64)
    s0_yx = np.array([s0[1], s0[0]], dtype=np.float64)
    offset = s0_yx - M @ d0_yx
    return M, offset


def warp_v1_to_v2(img_v1: np.ndarray, M: np.ndarray, offset: np.ndarray, out_hw=(1920, 1080)) -> np.ndarray:
    out = np.zeros((out_hw[0], out_hw[1], 3), dtype=np.float32)
    for c in range(3):
        out[:, :, c] = affine_transform(
            img_v1[:, :, c],
            M,
            offset=offset,
            output_shape=out_hw,
            order=3,
            mode="nearest",
        )
    return np.clip(out, 0, 255)


def refine_shift_ncc(ref: np.ndarray, mov: np.ndarray, box: tuple[int, int, int, int], max_shift: int = 12):
    """Find best integer (dy, dx) shifting mov to maximize NCC with ref inside box (x0,y0,x1,y1)."""
    x0, y0, x1, y1 = box
    r_gray = np.mean(ref[y0:y1, x0:x1], axis=2)
    r_gray = r_gray - np.mean(r_gray)
    r_norm = float(np.linalg.norm(r_gray)) + 1e-6

    best_score = -1e9
    best_shift = (0, 0)
    for dy in range(-max_shift, max_shift + 1):
        for dx in range(-max_shift, max_shift + 1):
            m_patch = np.mean(mov[y0 - dy : y1 - dy, x0 - dx : x1 - dx], axis=2)
            m_patch = m_patch - np.mean(m_patch)
            score = float(np.sum(r_gray * m_patch)) / (r_norm * (float(np.linalg.norm(m_patch)) + 1e-6))
            if score > best_score:
                best_score = score
                best_shift = (dy, dx)
    return best_shift, best_score


def shift_image(img: np.ndarray, dy: int, dx: int) -> np.ndarray:
    out = np.zeros_like(img)
    h, w = img.shape[:2]
    src_y0 = max(0, -dy)
    src_y1 = min(h, h - dy)
    dst_y0 = max(0, dy)
    dst_y1 = dst_y0 + (src_y1 - src_y0)

    src_x0 = max(0, -dx)
    src_x1 = min(w, w - dx)
    dst_x0 = max(0, dx)
    dst_x1 = dst_x0 + (src_x1 - src_x0)
    out[dst_y0:dst_y1, dst_x0:dst_x1] = img[src_y0:src_y1, src_x0:src_x1]
    return out


def match_color_region(src: np.ndarray, ref: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """Match per-channel mean & std of src to ref over boolean mask (skin/felt tone lock)."""
    out = src.copy()
    for c in range(3):
        s_vals = src[:, :, c][mask]
        r_vals = ref[:, :, c][mask]
        s_mean, s_std = float(np.mean(s_vals)), float(np.std(s_vals)) + 1e-5
        r_mean, r_std = float(np.mean(r_vals)), float(np.std(r_vals)) + 1e-5
        # Clamp std gain slightly so shadows/mouth darkness stay rich and natural
        gain = float(np.clip(r_std / s_std, 0.82, 1.22))
        out[:, :, c] = (src[:, :, c] - s_mean) * gain + r_mean
    return np.clip(out, 0, 255)


def elliptical_mask(h: int, w: int, cx: float, cy: float, rx: float, ry: float, feather: float = 16.0) -> np.ndarray:
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dist = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    # Smooth cosine falloff between (1 - feather_frac) and 1.0
    t = np.clip((1.0 - dist) / max(0.05, feather / min(rx, ry)), 0.0, 1.0)
    mask = 0.5 - 0.5 * np.cos(math.pi * t)
    return mask.astype(np.float32)


def save_rgba_crop(rgb: np.ndarray, alpha: np.ndarray, box: tuple[int, int, int, int], out_path: Path):
    x0, y0, x1, y1 = box
    crop_rgb = np.clip(rgb[y0:y1, x0:x1], 0, 255).astype(np.uint8)
    crop_a = np.clip(alpha[y0:y1, x0:x1] * 255.0, 0, 255).astype(np.uint8)
    rgba = np.dstack([crop_rgb, crop_a])
    Image.fromarray(rgba, mode="RGBA").save(out_path)


def warp_local_vertical_squeeze(rgb: np.ndarray, cx: float, cy: float, rx: float, ry: float, scale_x: float, scale_y: float) -> np.ndarray:
    """Smoothly remap region around mouth center (cx, cy) to form rounded O/U or subtle small mouth."""
    h, w = rgb.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx = (xx - cx) / rx
    dy = (yy - cy) / ry
    r2 = dx * dx + dy * dy
    weight = np.exp(-1.5 * r2)
    # Inverse warp: to make visual mouth narrower (scale_x < 1), sample further out -> divide by scale_x
    sx = 1.0 + weight * ((1.0 / scale_x) - 1.0)
    sy = 1.0 + weight * ((1.0 / scale_y) - 1.0)
    src_x = cx + (xx - cx) * sx
    src_y = cy + (yy - cy) * sy
    out = np.zeros_like(rgb)
    for c in range(3):
        out[:, :, c] = map_coordinates(rgb[:, :, c], [src_y, src_x], order=3, mode="nearest")
    return np.clip(out, 0, 255)


def build_brows_up_layer(base: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Subtle elastic eyebrow raise over Willy's real wool-felt brows."""
    h, w = base.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # Left brow center (585, 956), Right brow center (764, 956)
    g1 = np.exp(-(((xx - 585.0) / 48.0) ** 2 + ((yy - 954.0) / 22.0) ** 2))
    g2 = np.exp(-(((xx - 764.0) / 48.0) ** 2 + ((yy - 954.0) / 22.0) ** 2))
    lift = (g1 + g2) * 11.0  # Pulls eyebrows UP visually by sampling lower pixels
    src_y = yy + lift
    src_x = xx
    out = np.zeros_like(base)
    for c in range(3):
        out[:, :, c] = map_coordinates(base[:, :, c], [src_y, src_x], order=3, mode="nearest")
    # Mask strictly above the eyeglass rims (y < 982) and below curly hair
    m1 = elliptical_mask(h, w, 585, 952, 62, 30, feather=14)
    m2 = elliptical_mask(h, w, 764, 952, 62, 30, feather=14)
    alpha = np.clip(np.maximum(m1, m2), 0.0, 1.0)
    # Never touch glass rims below y=976
    rim_fade = np.clip((978.0 - yy) / 14.0, 0.0, 1.0)
    alpha *= rim_fade
    return np.clip(out, 0, 255), alpha


def build_waving_arm_assets(v2: np.ndarray, v1_wave: np.ndarray, v1_closed: np.ndarray):
    """
    Extrae con MATTE POR DIFERENCIA EXACTA (kf1-webcam vs kf1-talk-closed) la mano de fieltro
    y el brazo morado alzado de Willy — cero artefactos de fondo, contorno de lana perfecto —
    y los separa en dos piezas articuladas:
      1) arm-lifted-patch.png : cubre limpiamente el brazo bajado con la alfombra real clonada
      2) wave-elbow.png       : manga morada doblada conectada al hombro derecho de Willy
      3) wave-hand.png        : puño morado + mano de 4 dedos en fieltro lista para rotar desde el codo
    """
    h, w = v2.shape[:2]
    from scipy.ndimage import binary_dilation, binary_erosion, label as nd_label

    # --- A. Exact Difference Matte in native v1 space (kf1-webcam vs kf1-talk-closed) ---
    # Crop ROI covering the entire raised right arm from fingertips to right shoulder seam (x: 10..275, y: 710..1045)
    x0, y0, x1, y1 = 10, 710, 275, 1045
    w_patch = v1_wave[y0:y1, x0:x1].copy()
    c_patch = v1_closed[y0:y1, x0:x1].copy()
    ph, pw = w_patch.shape[:2]
    yy_l, xx_l = np.mgrid[0:ph, 0:pw].astype(np.float32)

    # Pixel-wise RGB difference between waving frame and arms-down frame
    diff = np.sqrt(np.mean((w_patch - c_patch) ** 2, axis=2))

    # Also detect purple hoodie sleeve pixels in w_patch (including deep shadowed purple folds!)
    R, G, B = w_patch[:, :, 0], w_patch[:, :, 1], w_patch[:, :, 2]
    is_purple = (B > G + 8) & (R >= G) & (B > 38)

    # Difference threshold isolates the raised hand + raised forearm + bent elbow against the exact same static room!
    diff_fg = (diff > 22.0) & (yy_l >= 8) & (yy_l <= 325) & (xx_l >= 8) & (xx_l <= 264)

    # Combine difference foreground + overlapping upper-right purple shoulder sleeve
    shoulder_purple = is_purple & (yy_l >= 135) & (yy_l <= 320) & (xx_l >= 105) & (xx_l <= 264)
    raw = diff_fg | shoulder_purple

    # Below y_local=212, keep ALL purple sleeve (including dark folds) and strong sleeve diff, excluding faint rug shadow
    not_elbow_shadow = ~((yy_l > 212) & (~is_purple) & (diff < 48.0))
    raw = raw & not_elbow_shadow

    # Clean morphology WITHOUT eroding rounded wool fingertips!
    clean = binary_closing(raw, iterations=4)
    clean = binary_fill_holes(clean)
    labeled, n_comp = nd_label(clean)
    if n_comp > 0:
        counts = np.bincount(labeled.ravel())
        counts[0] = 0
        clean = labeled == int(np.argmax(counts))

    # Color-match purple sleeve & brown wool-felt hand to v2's exact lighting
    v2_purple_ref = v2[1410:1550, 480:590]
    v2_felt_ref = v2[1660:1730, 360:425]
    matched = w_patch.copy()

    p_mask = is_purple & clean
    if np.sum(p_mask) > 50:
        for c in range(3):
            s_m, s_s = float(np.mean(w_patch[:, :, c][p_mask])), float(np.std(w_patch[:, :, c][p_mask])) + 1e-5
            r_m, r_s = float(np.mean(v2_purple_ref[:, :, c])), float(np.std(v2_purple_ref[:, :, c])) + 1e-5
            g = float(np.clip(r_s / s_s, 0.85, 1.18))
            matched[:, :, c] = np.where(
                is_purple,
                np.clip((w_patch[:, :, c] - s_m) * g + r_m, 0, 255),
                matched[:, :, c],
            )

    h_mask = (~is_purple) & clean & (yy_l < 208)
    if np.sum(h_mask) > 50:
        for c in range(3):
            s_m, s_s = float(np.mean(w_patch[:, :, c][h_mask])), float(np.std(w_patch[:, :, c][h_mask])) + 1e-5
            r_m, r_s = float(np.mean(v2_felt_ref[:, :, c])), float(np.std(v2_felt_ref[:, :, c])) + 1e-5
            g = float(np.clip(r_s / s_s, 0.85, 1.18))
            blended_felt = np.clip((w_patch[:, :, c] - s_m) * g + r_m, 0, 255)
            w_f = np.clip((206.0 - yy_l) / 22.0, 0.0, 1.0) * (~is_purple)
            matched[:, :, c] = w_f * blended_felt + (1.0 - w_f) * matched[:, :, c]

    # Soft natural wool-felt alpha edge (1.2px)
    base_alpha = gaussian_filter(clean.astype(np.float32), sigma=1.15)
    base_alpha = np.clip((base_alpha - 0.14) / 0.78, 0.0, 1.0)

    # Split seamlessly into TWO articulated sprites around the bent elbow crease (x_local ≈ 158, y_local ≈ 238):
    #   1) wave-elbow.png: static upper arm connecting smoothly from Willy's right shoulder to elbow!
    #   2) wave-hand.png: pivoting forearm cuff + 4-finger felt hand that rotates cleanly around the elbow!
    # Smooth diagonal split line passing through cuff-elbow bend so overlap is always solid purple!
    # Elbow sprite covers right/bottom part (shoulder -> bent elbow cup), fades softly on the right torso seam
    torso_seam_fade = np.clip((262.0 - xx_l) / 24.0, 0.0, 1.0)
    elbow_region = np.clip((xx_l - 88.0) / 26.0, 0.0, 1.0) * np.clip((yy_l - 165.0) / 24.0, 0.0, 1.0)
    elbow_alpha = base_alpha * elbow_region * torso_seam_fade

    # Hand + cuff sprite covers the hand + purple wrist cuff down into the rounded elbow pivot (xx_l <= 190, yy_l <= 278)
    hand_cut_x = np.clip((188.0 - xx_l) / 34.0, 0.0, 1.0)
    hand_cut_y = np.clip((276.0 - yy_l) / 34.0, 0.0, 1.0)
    hand_alpha = base_alpha * hand_cut_x * hand_cut_y

    scale_arm = 1.09
    new_w = int(round(pw * scale_arm))
    new_h = int(round(ph * scale_arm))

    elbow_pil = Image.fromarray(
        np.dstack([matched.astype(np.uint8), (elbow_alpha * 255).astype(np.uint8)]), mode="RGBA"
    ).resize((new_w, new_h), Image.Resampling.LANCZOS)
    elbow_pil.save(RIG_DIR / "wave-elbow.png")

    hand_pil = Image.fromarray(
        np.dstack([matched.astype(np.uint8), (hand_alpha * 255).astype(np.uint8)]), mode="RGBA"
    ).resize((new_w, new_h), Image.Resampling.LANCZOS)
    hand_pil.save(RIG_DIR / "wave-hand.png")

    # --- B. Clean rug fill covering Willy's lowered right arm when his arm lifts up to wave ---
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    torso_edge_x = 480.0 + (yy - 1365.0) * (12.0 / 415.0)
    Rr, Gr, Br = v2[:, :, 0], v2[:, :, 1], v2[:, :, 2]

    in_arm_roi = (xx >= 320) & (xx <= torso_edge_x + 6) & (yy >= 1365) & (yy <= 1790)
    arm_purple = (Br > Gr + 14) & (Rr > Gr + 4) & (Br > 72)
    arm_mitten = (
        (yy >= 1615) & (yy <= 1785) & (xx >= 322) & (xx <= 456)
        & ((Rr - Gr) < 28) & ((Rr - Br) < 46) & (Rr > 65) & (Gr > 55)
    )
    arm_mask = in_arm_roi & (arm_purple | arm_mitten)
    # Also include the tiny arm-torso gap (x: 420..torso_edge, y: 1495..1620) so the rug flows smoothly behind the waist
    gap_patch = (xx >= 415) & (xx <= torso_edge_x + 3) & (yy >= 1495) & (yy <= 1625)
    arm_mask = arm_mask | gap_patch
    arm_mask = binary_fill_holes(binary_closing(arm_mask, iterations=4))
    arm_mask = binary_dilation(arm_mask, iterations=10)
    # Keep upper shoulder curve (y < 1490 near torso) so wave-elbow joins naturally onto the shoulder with zero gap!
    shoulder_keep = (yy < 1495) & (xx > 410)
    arm_mask = arm_mask & (~shoulder_keep) & (xx < torso_edge_x + 4)

    rug_fill = v2.copy()
    for y in range(1360, 1798):
        for x in range(315, 508):
            # Clean mirror across x=323 preserves real diagonal patchwork weave with zero horizontal clamping smear!
            src_x = max(130, min(322, 646 - x))
            src_y = int(round(y - (x - src_x) * 0.14))
            src_y = max(1250, min(h - 1, src_y))
            rug_fill[y, x] = v2[src_y, src_x]

    ao = 1.0 - 0.24 * np.exp(-((torso_edge_x - xx) / 34.0) ** 2) * (xx <= torso_edge_x + 6)
    rug_fill = np.clip(rug_fill * ao[:, :, None], 0, 255)

    arm_alpha = gaussian_filter(arm_mask.astype(np.float32), sigma=4.0)
    arm_alpha = np.clip(arm_alpha * 1.15, 0.0, 1.0)
    torso_protect = np.clip((torso_edge_x - xx) / 8.0, 0.0, 1.0)
    arm_alpha *= torso_protect

    patch_box = (310, 1360, 515, 1800)
    save_rgba_crop(rug_fill, arm_alpha, patch_box, RIG_DIR / "arm-lifted-patch.png")
    return elbow_pil, hand_pil, patch_box


def main():
    import sys
    arm_only = "--arm-only" in sys.argv
    v2 = load_rgb(V2_SRC)
    h, w = v2.shape[:2]
    assert (w, h) == (1080, 1920), f"Unexpected v2 size: {w}x{h}"

    mouth_box = (520, 1118, 836, 1264)
    blink_box = (520, 965, 836, 1086)
    brows_box = (510, 905, 845, 990)

    v1_closed = load_rgb(W3D / "kf1-talk-closed.png")
    v1_wave = load_rgb(W3D / "kf1-webcam.png")

    if not arm_only:
        # 1. Save clean locked base image
        Image.fromarray(v2.astype(np.uint8), mode="RGB").save(RIG_DIR / "base.png")

        # 2. Compute similarity transform from v1 (756x1344) -> v2 (1080x1920) using eye centers
        v1_eyes = np.array([[290.0, 578.0], [469.0, 571.0]], dtype=np.float64)
        v2_eyes = np.array([[583.0, 1025.0], [770.0, 1025.0]], dtype=np.float64)
        M, offset = compute_similarity_matrix(v1_eyes, v2_eyes)

        v1_mid = load_rgb(W3D / "kf1-talk-mid.png")
        v1_wide = load_rgb(W3D / "kf1-talk-wide.png")
        v1_bye = load_rgb(W3D / "kf1-bye-smile.png")
        v1_blink = load_rgb(W3D / "kf1-blink.png")

        w_closed = warp_v1_to_v2(v1_closed, M, offset)
        shift_mouth, score_m = refine_shift_ncc(v2, w_closed, (585, 1105, 768, 1185), max_shift=14)
        shift_eyes, score_e = refine_shift_ncc(v2, w_closed, (515, 955, 835, 1090), max_shift=14)
        print(f"[ALIGN] Mouth NCC shift={shift_mouth} (r={score_m:.3f}) | Eyes NCC shift={shift_eyes} (r={score_e:.3f})")

        yy, xx = np.mgrid[0:h, 0:w]
        cheek_mask = (
            ((yy >= 1110) & (yy <= 1205) & (xx >= 525) & (xx <= 582))
            | ((yy >= 1110) & (yy <= 1205) & (xx >= 772) & (xx <= 828))
        )

        def prep_mouth_plate(v1_img: np.ndarray) -> np.ndarray:
            warped = shift_image(warp_v1_to_v2(v1_img, M, offset), shift_mouth[0], shift_mouth[1])
            return match_color_region(warped, v2, cheek_mask)

        p_mid_raw = prep_mouth_plate(v1_mid)
        p_wide = prep_mouth_plate(v1_wide)
        p_bye = prep_mouth_plate(v1_bye)

        # Build 5 GENUINELY DISTINCT, 100%-OPAQUE sculpted wool-felt visemes (zero harsh box masks, pure felt texture!):
        #   1. SMALL (S/T/D/N/L/R/I): clean narrow gentle parting sculpted smoothly from real wool-felt mid mouth
        p_small = warp_local_vertical_squeeze(p_mid_raw, cx=677.0, cy=1157.0, rx=92.0, ry=46.0, scale_x=0.80, scale_y=0.52)

        #   2. ROUND (O/U): cute compact rounded "O" mouth with tight radius so outer cheek wool stays 100% crisp & unstretched!
        p_round = warp_local_vertical_squeeze(p_mid_raw, cx=677.0, cy=1161.0, rx=74.0, ry=48.0, scale_x=0.56, scale_y=0.95)

        #   3. MID (E / unstressed A): balanced medium-open speaking mouth
        p_mid = warp_local_vertical_squeeze(p_mid_raw, cx=677.0, cy=1160.0, rx=104.0, ry=56.0, scale_x=0.94, scale_y=0.86)

        # Solid 100% opaque inner core over entire mouth & chin-patch so CLOSED smile line NEVER bleeds through,
        # feathering smoothly ONLY across the outer wool-felt cheek skin & strictly below mustache top (y >= 1134)!
        stache_protect = np.clip((yy.astype(np.float32) - 1133.0) / 11.0, 0.0, 1.0)
        mouth_alpha = elliptical_mask(h, w, cx=677.0, cy=1178.0, rx=118.0, ry=56.0, feather=18.0) * stache_protect
        m_alpha_wide = elliptical_mask(h, w, cx=677.0, cy=1182.0, rx=126.0, ry=62.0, feather=18.0) * stache_protect

        save_rgba_crop(p_small, mouth_alpha, mouth_box, RIG_DIR / "mouth-small.png")
        save_rgba_crop(p_round, mouth_alpha, mouth_box, RIG_DIR / "mouth-round.png")
        save_rgba_crop(p_mid, mouth_alpha, mouth_box, RIG_DIR / "mouth-mid.png")
        save_rgba_crop(p_wide, m_alpha_wide, mouth_box, RIG_DIR / "mouth-wide.png")
        save_rgba_crop(p_bye, m_alpha_wide, mouth_box, RIG_DIR / "mouth-smile.png")

        # Also save a tight 200% zoomed 3x2 face-only QA sheet of ALL 6 distinct visemes!
        base_rgb_img = Image.open(RIG_DIR / "base.png").convert("RGB")
        def _comp(path_p: Path) -> Image.Image:
            o = base_rgb_img.copy().convert("RGBA")
            o.alpha_composite(Image.open(path_p).convert("RGBA"), dest=(mouth_box[0], mouth_box[1]))
            return o.convert("RGB")
        vis_tiles = [
            base_rgb_img,
            _comp(RIG_DIR / "mouth-small.png"),
            _comp(RIG_DIR / "mouth-round.png"),
            _comp(RIG_DIR / "mouth-mid.png"),
            _comp(RIG_DIR / "mouth-wide.png"),
            _comp(RIG_DIR / "mouth-smile.png"),
        ]
        ftw, fth = 380, 380
        fsheet = Image.new("RGB", (ftw * 3, fth * 2), (24, 18, 12))
        for idx_t, im_t in enumerate(vis_tiles):
            # Tight zoom right on Willy's face (glasses + mustache + mouth + chin beard)
            fc = im_t.crop((470, 910, 885, 1325)).resize((ftw, fth), Image.Resampling.LANCZOS)
            fsheet.paste(fc, ((idx_t % 3) * ftw, (idx_t // 3) * fth))
        fsheet.save(SCRATCH / "rig_qa_6visemes_zoom.png")

        w_blink = shift_image(warp_v1_to_v2(v1_blink, M, offset), shift_eyes[0], shift_eyes[1])
        forehead_mask = (yy >= 905) & (yy <= 948) & (xx >= 610) & (xx <= 740)
        p_blink = match_color_region(w_blink, v2, forehead_mask)
        lens_l = elliptical_mask(h, w, cx=583.0, cy=1025.0, rx=51.0, ry=51.0, feather=7.0)
        lens_r = elliptical_mask(h, w, cx=770.0, cy=1025.0, rx=51.0, ry=51.0, feather=7.0)
        blink_alpha = np.clip(np.maximum(lens_l, lens_r), 0.0, 1.0)
        save_rgba_crop(p_blink, blink_alpha, blink_box, RIG_DIR / "blink.png")

        brows_rgb, brows_alpha = build_brows_up_layer(v2)
        save_rgba_crop(brows_rgb, brows_alpha, brows_box, RIG_DIR / "brows-up.png")

    # 5. Articulated Waving Arm Assets (exact difference matte!)
    elbow_pil, hand_pil, patch_box = build_waving_arm_assets(v2, v1_wave, v1_closed)

    # 6. Build 3-angle waving QA strip (-13 deg, 0 deg, +13 deg) to verify elbow join & wool-felt silhouette
    def composite_layer(bg_img: Image.Image, layer_path: Path, box: tuple[int, int, int, int]) -> Image.Image:
        out = bg_img.copy().convert("RGBA")
        lay = Image.open(layer_path).convert("RGBA")
        out.alpha_composite(lay, dest=(box[0], box[1]))
        return out

    base_pil = Image.open(RIG_DIR / "base.png").convert("RGB")
    arm_dest = (224, 1216)  # Aligns wave-elbow seamlessly onto Willy's right shoulder (x=475, y=1350..1535)
    pivot_local = (int(hand_pil.width * 0.56), int(hand_pil.height * 0.72))  # Elbow pivot inside sprite

    wave_tiles = []
    for deg in (-14, 0, 14):
        frame_img = composite_layer(base_pil, RIG_DIR / "mouth-smile.png", mouth_box)
        frame_img = composite_layer(frame_img, RIG_DIR / "arm-lifted-patch.png", patch_box)
        # Elbow base connects shoulder cleanly
        frame_img.alpha_composite(elbow_pil, dest=arm_dest)
        # Rotate hand+cuff around elbow pivot
        rot_hand = hand_pil.rotate(-deg, resample=Image.Resampling.BICUBIC, center=pivot_local)
        frame_img.alpha_composite(rot_hand, dest=arm_dest)
        wave_tiles.append(frame_img.convert("RGB"))

    tw, th = 430, 560
    strip = Image.new("RGB", (tw * 3, th), (24, 18, 12))
    for i, im in enumerate(wave_tiles):
        crop = im.crop((160, 760, 1020, 1880)).resize((tw, th), Image.Resampling.LANCZOS)
        strip.paste(crop, (i * tw, 0))
    strip.save(SCRATCH / "rig_qa_wave_arc.png")
    print(f"[OK] Wave arm rig updated: size={hand_pil.size}, arm_dest={arm_dest}, pivot={pivot_local}", flush=True)


if __name__ == "__main__":
    main()

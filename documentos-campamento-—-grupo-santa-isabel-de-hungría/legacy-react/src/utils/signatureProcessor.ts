export interface RgbaColor {
  r: number;
  g: number;
  b: number;
}

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export interface ProcessedSignatureResult {
  dataUrl: string;
  hadOpaqueBackground: boolean;
  width: number;
  height: number;
}

/**
 * Crisp transparent SVG sample signature for the "Cargar ejemplo" demo flow.
 * Rasterized automatically to PNG on PDF export.
 */
export const SAMPLE_SIGNATURE_DATA_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 110" width="360" height="110">` +
      `<path d="M 34 74 C 24 54, 42 20, 68 22 C 84 24, 72 56, 52 72 C 44 78, 56 80, 74 66 C 84 58, 92 48, 98 52 C 102 55, 92 70, 102 70 C 112 70, 122 52, 130 52 C 136 52, 132 68, 142 68 C 154 68, 168 38, 178 24 C 182 18, 174 52, 168 70 C 174 64, 188 52, 196 54 C 202 56, 198 68, 208 68 C 218 68, 228 54, 238 54 C 244 54, 240 68, 250 67 C 264 66, 286 50, 314 48" fill="none" stroke="#18181B" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M 62 84 C 132 76, 224 72, 326 68" fill="none" stroke="#18181B" stroke-width="2" stroke-linecap="round" opacity="0.88"/>` +
    `</svg>`
  );

/**
 * Checks whether a stored signature data URL contains an actual image payload.
 */
export function hasSignatureData(dataUrl: string | undefined | null): boolean {
  if (!dataUrl) return false;
  const trimmed = dataUrl.trim();
  return (
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('data:image/svg+xml')
  ) && trimmed.length > 40;
}

/**
 * Detects whether an uploaded RGBA pixel buffer already has a transparent background
 * (e.g., a PNG exported without background).
 */
export function hasExistingTransparency(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): boolean {
  if (width <= 0 || height <= 0) return false;

  let borderCount = 0;
  let borderTransparent = 0;
  for (let x = 0; x < width; x++) {
    const topAlpha = rgba[x * 4 + 3];
    const bottomAlpha = rgba[((height - 1) * width + x) * 4 + 3];
    borderCount += 2;
    if (topAlpha < 235) borderTransparent += 1;
    if (bottomAlpha < 235) borderTransparent += 1;
  }
  for (let y = 1; y < height - 1; y++) {
    const leftAlpha = rgba[y * width * 4 + 3];
    const rightAlpha = rgba[(y * width + (width - 1)) * 4 + 3];
    borderCount += 2;
    if (leftAlpha < 235) borderTransparent += 1;
    if (rightAlpha < 235) borderTransparent += 1;
  }

  if (borderCount > 0 && borderTransparent / borderCount >= 0.35) {
    return true;
  }

  const totalPixels = width * height;
  let transparentPixels = 0;
  const step = Math.max(1, Math.floor(totalPixels / 8000));
  let sampled = 0;
  for (let p = 0; p < totalPixels; p += step) {
    sampled += 1;
    if (rgba[p * 4 + 3] < 235) {
      transparentPixels += 1;
    }
  }
  return sampled > 0 && transparentPixels / sampled >= 0.2;
}

/**
 * Estimates the paper/background RGB color from border pixels, taking the upper
 * luminance half so stray ink strokes near an edge never skew the estimate.
 */
export function estimateBackgroundColor(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): RgbaColor {
  const samples: Array<{ r: number; g: number; b: number; lum: number }> = [];

  const pushPixel = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    if (rgba[idx + 3] < 180) return;
    const r = rgba[idx];
    const g = rgba[idx + 1];
    const b = rgba[idx + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    samples.push({ r, g, b, lum });
  };

  const stepX = Math.max(1, Math.floor(width / 60));
  const stepY = Math.max(1, Math.floor(height / 40));

  for (let x = 0; x < width; x += stepX) {
    pushPixel(x, 0);
    if (height > 1) pushPixel(x, height - 1);
  }
  for (let y = 0; y < height; y += stepY) {
    pushPixel(0, y);
    if (width > 1) pushPixel(width - 1, y);
  }

  if (samples.length === 0) {
    return { r: 255, g: 255, b: 255 };
  }

  samples.sort((a, b) => a.lum - b.lum);
  const start = Math.floor(samples.length * 0.45);
  const brightSlice = samples.slice(start);
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  for (const s of brightSlice) {
    rSum += s.r;
    gSum += s.g;
    bSum += s.b;
  }
  return {
    r: Math.round(rSum / brightSlice.length),
    g: Math.round(gSum / brightSlice.length),
    b: Math.round(bSum / brightSlice.length),
  };
}

/**
 * Removes an opaque paper/light background from an RGBA buffer in place,
 * keeping smooth anti-aliased stroke edges and preserving dark/blue pen ink.
 *
 * @param sensitivity Value from 15 (gentle) to 85 (aggressive background removal). Default 55.
 */
export function removeSignatureBackground(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  sensitivity = 55
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba);
  const bg = estimateBackgroundColor(rgba, width, height);
  const bgLum = 0.299 * bg.r + 0.587 * bg.g + 0.114 * bg.b;

  const clamped = Math.max(15, Math.min(85, sensitivity));
  // Higher sensitivity raises the distance threshold needed to keep a pixel as ink
  // so slightly shadowed paper becomes fully transparent.
  const lowThreshold = 14 + (clamped - 15) * 0.85; // ~48 at default 55
  const featherRange = 46;
  const highThreshold = lowThreshold + featherRange;

  for (let i = 0; i < out.length; i += 4) {
    const origAlpha = out[i + 3];
    if (origAlpha === 0) continue;

    const r = out[i];
    const g = out[i + 1];
    const b = out[i + 2];

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const dr = bg.r - r;
    const dg = bg.g - g;
    const db = bg.b - b;
    const colorDist = Math.sqrt(dr * dr + dg * dg + db * db) / 1.732;
    const darkerThanBg = Math.max(0, bgLum - lum);

    // Combine darkness relative to paper and chromatic separation (helps blue ink on cream paper)
    const inkStrength = Math.max(darkerThanBg, colorDist * 0.92);

    if (inkStrength <= lowThreshold) {
      out[i + 3] = 0;
    } else if (inkStrength >= highThreshold) {
      // Keep full opacity and gently deepen faint ink for crisp PDF legibility
      out[i] = Math.round(r * 0.82);
      out[i + 1] = Math.round(g * 0.82);
      out[i + 2] = Math.round(b * 0.85);
      out[i + 3] = origAlpha;
    } else {
      const t = (inkStrength - lowThreshold) / featherRange;
      const smoothAlpha = t * t * (3 - 2 * t); // smoothstep feathering
      out[i] = Math.round(r * 0.85);
      out[i + 1] = Math.round(g * 0.85);
      out[i + 2] = Math.round(b * 0.88);
      out[i + 3] = Math.round(origAlpha * smoothAlpha);
    }
  }

  return out;
}

/**
 * Finds the tight bounding box of visible ink pixels (alpha >= alphaThreshold).
 */
export function findVisibleBounds(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  alphaThreshold = 16
): BoundingBox | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    for (let x = 0; x < width; x++) {
      const alpha = rgba[(rowOffset + x) * 4 + 3];
      if (alpha >= alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };
}

/**
 * Computes proportional width & height to fit a signature cleanly inside a target box.
 */
export function computeContainedSignatureSize(
  imgW: number,
  imgH: number,
  maxW: number,
  maxH: number
): { width: number; height: number } {
  if (imgW <= 0 || imgH <= 0 || maxW <= 0 || maxH <= 0) {
    return { width: maxW, height: maxH };
  }
  const scale = Math.min(maxW / imgW, maxH / imgH);
  return {
    width: imgW * scale,
    height: imgH * scale,
  };
}

/**
 * Crops excess transparent whitespace around a canvas and returns a transparent PNG data URL.
 */
export function exportTrimmedCanvasPng(
  sourceCanvas: HTMLCanvasElement,
  padding = 12
): { dataUrl: string; width: number; height: number } | null {
  const ctx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const { width, height } = sourceCanvas;
  if (width === 0 || height === 0) return null;

  const imgData = ctx.getImageData(0, 0, width, height);
  const bounds = findVisibleBounds(imgData.data, width, height, 14);
  if (!bounds) return null;

  const cropX = Math.max(0, bounds.minX - padding);
  const cropY = Math.max(0, bounds.minY - padding);
  const cropRight = Math.min(width - 1, bounds.maxX + padding);
  const cropBottom = Math.min(height - 1, bounds.maxY + padding);
  const cropW = cropRight - cropX + 1;
  const cropH = cropBottom - cropY + 1;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = cropW;
  outCanvas.height = cropH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return null;

  outCtx.drawImage(sourceCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return {
    dataUrl: outCanvas.toDataURL('image/png'),
    width: cropW,
    height: cropH,
  };
}

/**
 * Loads an uploaded image File into an HTMLImageElement for local processing.
 */
export function loadImageElementFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Processes an uploaded HTMLImageElement: normalizes resolution, detects transparency,
 * removes opaque background when needed, trims empty borders, and outputs transparent PNG.
 */
export function processSignatureImageElement(
  img: HTMLImageElement,
  sensitivity = 55
): ProcessedSignatureResult | null {
  const maxDim = 1000;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const alreadyTransparent = hasExistingTransparency(imageData.data, w, h);

  if (!alreadyTransparent) {
    const cleaned = removeSignatureBackground(imageData.data, w, h, sensitivity);
    imageData.data.set(cleaned);
    ctx.putImageData(imageData, 0, 0);
  }

  const trimmed = exportTrimmedCanvasPng(workCanvas, 12);
  if (!trimmed) return null;

  return {
    dataUrl: trimmed.dataUrl,
    hadOpaqueBackground: !alreadyTransparent,
    width: trimmed.width,
    height: trimmed.height,
  };
}

/**
 * Ensures any signature data URL (including SVG sample signature) is ready as a PNG
 * with known dimensions for embedding inside jsPDF.
 */
export function rasterizeSignatureForPdf(
  dataUrl: string
): Promise<{ pngDataUrl: string; width: number; height: number } | null> {
  return new Promise((resolve) => {
    if (!hasSignatureData(dataUrl)) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || 360;
      const h = img.naturalHeight || 110;
      if (dataUrl.startsWith('data:image/png;base64,')) {
        resolve({ pngDataUrl: dataUrl, width: w, height: h });
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = w * 2;
      canvas.height = h * 2;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve({
        pngDataUrl: canvas.toDataURL('image/png'),
        width: canvas.width,
        height: canvas.height,
      });
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

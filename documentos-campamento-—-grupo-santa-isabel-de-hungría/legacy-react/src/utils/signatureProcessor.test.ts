import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeContainedSignatureSize,
  estimateBackgroundColor,
  findVisibleBounds,
  hasExistingTransparency,
  hasSignatureData,
  removeSignatureBackground,
  SAMPLE_SIGNATURE_DATA_URL,
} from './signatureProcessor';

function createSolidBuffer(
  width: number,
  height: number,
  r: number,
  g: number,
  b: number,
  a = 255
): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < buf.length; i += 4) {
    buf[i] = r;
    buf[i + 1] = g;
    buf[i + 2] = b;
    buf[i + 3] = a;
  }
  return buf;
}

function setPixel(
  buf: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  a = 255
) {
  const idx = (y * width + x) * 4;
  buf[idx] = r;
  buf[idx + 1] = g;
  buf[idx + 2] = b;
  buf[idx + 3] = a;
}

test('hasExistingTransparency detects transparent PNGs vs opaque photos', () => {
  const transparentPng = createSolidBuffer(20, 10, 0, 0, 0, 0);
  // Draw a small opaque stroke in the center
  for (let x = 5; x <= 14; x++) {
    setPixel(transparentPng, 20, x, 5, 20, 20, 25, 255);
  }
  assert.equal(hasExistingTransparency(transparentPng, 20, 10), true);

  const opaquePhoto = createSolidBuffer(20, 10, 248, 245, 240, 255);
  for (let x = 5; x <= 14; x++) {
    setPixel(opaquePhoto, 20, x, 5, 20, 30, 80, 255);
  }
  assert.equal(hasExistingTransparency(opaquePhoto, 20, 10), false);
});

test('estimateBackgroundColor recovers light paper color even with ink on edge', () => {
  const buf = createSolidBuffer(20, 10, 245, 240, 232, 255);
  // Dark smudge on top-left corner
  setPixel(buf, 20, 0, 0, 15, 15, 15, 255);
  setPixel(buf, 20, 1, 0, 15, 15, 15, 255);
  const bg = estimateBackgroundColor(buf, 20, 10);
  assert.equal(bg.r, 245);
  assert.equal(bg.g, 240);
  assert.equal(bg.b, 232);
});

test('removeSignatureBackground strips white/cream paper and preserves dark and blue pen ink', () => {
  const w = 24;
  const h = 12;
  const buf = createSolidBuffer(w, h, 246, 242, 234, 255);

  // Draw black ink stroke at (6..10, 5) and blue pen ink at (12..16, 6)
  for (let x = 6; x <= 10; x++) {
    setPixel(buf, w, x, 5, 20, 20, 22, 255);
  }
  for (let x = 12; x <= 16; x++) {
    setPixel(buf, w, x, 6, 28, 65, 150, 255);
  }

  const cleaned = removeSignatureBackground(buf, w, h, 55);

  // Corner paper pixel must be fully transparent
  assert.equal(cleaned[3], 0);
  // Black ink pixel must remain visible
  assert.equal(cleaned[(5 * w + 8) * 4 + 3], 255);
  // Blue ink pixel must remain visible
  assert.equal(cleaned[(6 * w + 14) * 4 + 3], 255);

  // Tight bounding box should wrap only the ink strokes (x: 6..16, y: 5..6)
  const bounds = findVisibleBounds(cleaned, w, h);
  assert.ok(bounds);
  assert.equal(bounds.minX, 6);
  assert.equal(bounds.maxX, 16);
  assert.equal(bounds.minY, 5);
  assert.equal(bounds.maxY, 6);
});

test('computeContainedSignatureSize preserves aspect ratio within PDF signature box', () => {
  const wide = computeContainedSignatureSize(400, 100, 68, 22);
  assert.equal(wide.width, 68);
  assert.equal(wide.height, 17);

  const tall = computeContainedSignatureSize(100, 100, 68, 22);
  assert.equal(tall.width, 22);
  assert.equal(tall.height, 22);
});

test('hasSignatureData validates real signature data URLs and sample signature', () => {
  assert.equal(hasSignatureData(''), false);
  assert.equal(hasSignatureData('   '), false);
  assert.equal(hasSignatureData('data:image/png;base64,abc'), false);
  assert.equal(hasSignatureData(SAMPLE_SIGNATURE_DATA_URL), true);
  assert.equal(
    hasSignatureData('data:image/png;base64,' + 'A'.repeat(60)),
    true
  );
});

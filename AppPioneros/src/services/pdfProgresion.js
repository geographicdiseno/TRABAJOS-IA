import { jsPDF } from 'jspdf';
import { calcularEdad, formatRut, normalizarComunidad } from '../utils/helpers.js';
import { extractDriveFileId, getDriveThumbUrl } from '../utils/image.js';
import { getPhotosBase64Api, uploadPdfApi } from './api.js';

export const AVANZADA_NOMBRE = 'Avanzada de Pioneros Alegre Juventud';
export const GRUPO_NOMBRE = 'Grupo Guías y Scouts Santa Isabel de Hungría';
export const UNIDAD_DESTINO = 'Clan Pumanque';

export const COMPETENCIAS_OFICIALES = [
  'Medio Ambiente',
  'Cultura',
  'Comunicación',
  'Actividad Física',
  'Innovación',
  'Ciudadanía',
  'Trabajo en Equipo',
];

export const STAGE_STEPS = [
  { key: 'CRUZ DEL SUR', label: 'Cruz del Sur' },
  { key: 'SENDERO', label: 'Sendero' },
  { key: 'CUMBRE', label: 'Cumbre' },
];

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const PARTICULAS_APELLIDO = new Set([
  'de',
  'del',
  'la',
  'las',
  'los',
  'da',
  'das',
  'do',
  'dos',
  'di',
  'san',
  'santa',
  'mc',
  'mac',
]);

// Paleta "Bitácora Estelar" (Indigo & Gold)
const COLORS = {
  indigoDeep: [46, 8, 84],
  indigoAccent: [63, 16, 104],
  indigoMain: [75, 0, 130],
  indigoLight: [123, 65, 179],
  indigoSoft: [244, 238, 252],
  indigoSoftBorder: [198, 174, 232],
  goldBright: [255, 215, 0],
  goldMain: [230, 184, 0],
  goldDark: [154, 114, 0],
  goldSoft: [255, 248, 220],
  goldCardBg: [255, 253, 244],
  textMain: [33, 9, 56],
  textMuted: [95, 83, 112],
  textLightMuted: [132, 119, 150],
  border: [226, 217, 238],
  borderStrong: [206, 191, 228],
  surface: [255, 255, 255],
  surfaceWarm: [251, 249, 254],
  surfacePending: [250, 250, 252],
  success: [22, 121, 79],
  successSoft: [233, 247, 240],
  successBorder: [184, 230, 207],
  warning: [154, 103, 0],
  warningSoft: [255, 246, 220],
  warningBorder: [243, 220, 139],
  neutralSoft: [241, 236, 248],
  footerBg: [247, 245, 252],
};

const PAGE_W = 215.9;
const PAGE_H = 279.4;
const MARGIN_X = 14;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const FOOTER_H = 11.5;
const FOOTER_Y = PAGE_H - FOOTER_H;

let cachedLogoDataUrl = null;
const photoCache = new Map();

/**
 * Limpia caracteres fuera de Latin-1/Windows-1252 (p. ej. emojis en notas)
 * conservando tildes, ñ, Ñ, puntuación española y saltos de línea.
 */
export function pdfSafeText(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/\r\n/g, '\n')
    .replace(/[•●◦▪]/g, '-')
    .replace(/[→➔➜]/g, '->')
    .replace(/[✓✔]/g, '*')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, '-')
    .replace(/[^\u0009\u000A\u0020-\u007E\u00A0-\u00FF]/g, '');
}

function normalizeSearch(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function formatDownloadDate(date = new Date()) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export function formatDisplayDate(date = new Date()) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mmm = MESES_CORTOS[d.getMonth()] || 'ene';
  const yyyy = d.getFullYear();
  return `${dd} ${mmm} ${yyyy}`;
}

export function formatBirthDate(raw) {
  if (!raw) return 'Sin registrar';
  const str = String(raw).trim();
  if (!str) return 'Sin registrar';
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    const [y, m, d] = str.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(str)) {
    const [d, m, y] = str.split('/');
    return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
  }
  return pdfSafeText(str) || 'Sin registrar';
}

function sanitizeFilePart(value) {
  return String(value || '')
    .replace(/[\u0000-\u001F\\/:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extrae primer nombre y primer apellido (agrupando partículas compuestas como "de la Fuente").
 * Ej: "Sofía Belén Valenzuela Paredes" -> "Sofía Valenzuela"
 *     "Sofía Valenzuela Paredes"       -> "Sofía Valenzuela"
 *     "María José de la Fuente Rojas"  -> "María de la Fuente"
 */
export function getFirstNameAndLastName(fullName) {
  const clean = sanitizeFilePart(fullName);
  if (!clean) return 'Pionero';

  const tokens = clean.split(' ').filter(Boolean);
  if (tokens.length <= 1) return tokens[0] || 'Pionero';

  // Agrupar partículas con la palabra que sigue (ej. "de la Fuente" -> un solo grupo)
  const groups = [];
  let i = 0;
  while (i < tokens.length) {
    let chunk = tokens[i];
    while (PARTICULAS_APELLIDO.has(normalizeSearch(tokens[i])) && i + 1 < tokens.length) {
      i += 1;
      chunk += ` ${tokens[i]}`;
    }
    groups.push(chunk);
    i += 1;
  }

  if (groups.length <= 1) return groups[0] || clean;
  if (groups.length === 2 || groups.length === 3) {
    return `${groups[0]} ${groups[1]}`;
  }
  // 4 o más grupos: normalmente [PrimerNombre, SegundoNombre..., PrimerApellido, SegundoApellido]
  return `${groups[0]} ${groups[2]}`;
}

export function buildPasoClanFilename(pionero, date = new Date()) {
  const shortName = sanitizeFilePart(getFirstNameAndLastName(pionero?.name)) || 'Pionero';
  return `${shortName} - ${formatDownloadDate(date)}.pdf`;
}

export function buildConsejoFilename(comunidadFiltro = '', date = new Date()) {
  const fecha = formatDownloadDate(date);
  const cleanFilter = sanitizeFilePart(comunidadFiltro);
  if (!cleanFilter || cleanFilter === 'ALL') {
    return `Seguimiento consejo - ${fecha}.pdf`;
  }
  return `Seguimiento consejo - ${cleanFilter} - ${fecha}.pdf`;
}

function getPromesaCanonical(raw) {
  const clean = normalizeSearch(raw);
  if (clean.includes('solicita') || clean.includes('proceso')) return 'Solicita promesa';
  if (!clean || clean === 'no promesado' || clean === 'sin promesa' || clean === 'no') {
    return 'No promesado';
  }
  return 'Promesado';
}

function normalizeEtapaKey(rawEtapa) {
  const upper = String(rawEtapa || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
  if (!upper) return '';
  if (upper === 'ENTREGA CRUZ DEL SUR' || upper.includes('CRUZ DEL SUR')) return 'CRUZ DEL SUR';
  if (upper.includes('SENDERO')) return 'SENDERO';
  if (upper.includes('CUMBRE')) return 'CUMBRE';
  const valid = STAGE_STEPS.map((s) => s.key);
  return valid.includes(upper) ? upper : '';
}

function getEtapaLabel(rawEtapa) {
  const key = normalizeEtapaKey(rawEtapa);
  const found = STAGE_STEPS.find((s) => s.key === key);
  if (found) return found.label;
  const raw = pdfSafeText(String(rawEtapa || '').trim());
  return raw || 'Sin etapa asignada';
}

function parseCompetencias(csv) {
  if (!csv) return [];
  const rawItems = String(csv)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  const unique = [];
  rawItems.forEach((entry) => {
    const normEntry = normalizeSearch(entry);
    const official = COMPETENCIAS_OFICIALES.find((c) => normalizeSearch(c) === normEntry);
    const finalName = official || pdfSafeText(entry);
    if (finalName && !unique.includes(finalName)) {
      unique.push(finalName);
    }
  });
  return unique;
}

function getInitials(name) {
  const parts = pdfSafeText(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

// ============================================================================
// CARGA DE LOGO Y FOTOS REALES (Recorte cuadrado sin deformación ni CORS)
// ============================================================================

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer el blob de imagen.'));
    reader.readAsDataURL(blob);
  });
}

async function loadOfficialLogoDataUrl() {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return null;

  try {
    const base = import.meta.env.BASE_URL || '/';
    const logoUrl = `${base.endsWith('/') ? base : `${base}/`}logo.png`;
    const res = await fetch(logoUrl);
    if (!res.ok) return null;
    const blob = await res.blob();
    const dataUrl = await blobToDataUrl(blob);
    if (dataUrl.startsWith('data:image/')) {
      cachedLogoDataUrl = dataUrl;
      return dataUrl;
    }
    return null;
  } catch {
    return null;
  }
}

function cropImageToSquareDataUrl(sourceUrl, targetSize = 260) {
  return new Promise((resolve) => {
    if (!sourceUrl || typeof document === 'undefined') {
      resolve(null);
      return;
    }

    const img = new Image();
    if (!sourceUrl.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve(null);
          return;
        }

        const side = Math.min(w, h);
        const sx = (w - side) / 2;
        // Leve sesgo superior para respetar rostros en retratos verticales
        const sy = h > side ? (h - side) * 0.25 : 0;

        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetSize, targetSize);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

        resolve(canvas.toDataURL('image/jpeg', 0.84));
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = sourceUrl;
  });
}

async function resolvePhotosMap(pioneros, pin = '') {
  const result = new Map();
  const pendingDriveIds = [];
  const driveIdByPioneroKey = new Map();

  for (const p of pioneros) {
    const key = p.id || p.rut || p.name;
    const rawPhoto = String(p.photoUrl || '').trim();
    if (!rawPhoto) continue;

    if (photoCache.has(rawPhoto)) {
      result.set(key, photoCache.get(rawPhoto));
      continue;
    }

    if (rawPhoto.startsWith('data:image/')) {
      const cropped = await cropImageToSquareDataUrl(rawPhoto, 260);
      if (cropped) {
        photoCache.set(rawPhoto, cropped);
        result.set(key, cropped);
      }
      continue;
    }

    const driveId = extractDriveFileId(rawPhoto);
    if (driveId) {
      driveIdByPioneroKey.set(key, { driveId, rawPhoto });
      if (!pendingDriveIds.includes(driveId)) {
        pendingDriveIds.push(driveId);
      }
    } else {
      const url = getDriveThumbUrl(rawPhoto, 400);
      const cropped = await cropImageToSquareDataUrl(url, 260);
      if (cropped) {
        photoCache.set(rawPhoto, cropped);
        result.set(key, cropped);
      }
    }
  }

  // Consultar fotos de Drive vía backend Apps Script en lotes para evitar CORS y timeouts
  const CHUNK_SIZE = 8;
  const fetchedByDriveId = {};
  for (let i = 0; i < pendingDriveIds.length; i += CHUNK_SIZE) {
    const chunk = pendingDriveIds.slice(i, i + CHUNK_SIZE);
    const batchPhotos = await getPhotosBase64Api(chunk, pin);
    Object.assign(fetchedByDriveId, batchPhotos || {});
  }

  for (const [key, info] of driveIdByPioneroKey.entries()) {
    const rawData = fetchedByDriveId[info.driveId];
    if (!rawData) continue;
    const cropped = await cropImageToSquareDataUrl(rawData, 260);
    if (cropped) {
      photoCache.set(info.rawPhoto, cropped);
      result.set(key, cropped);
    }
  }

  return result;
}

// ============================================================================
// PRIMITIVAS VECTORIALES ESTELARES (Sin emojis ni artefactos de fuente)
// ============================================================================

function drawStar5(doc, cx, cy, outerR, innerR, rgb) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const angle = (-Math.PI / 2) + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
  }
  const rel = [];
  for (let i = 1; i < pts.length; i++) {
    rel.push([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]);
  }
  doc.setFillColor(...rgb);
  doc.lines(rel, pts[0][0], pts[0][1], [1, 1], 'F', true);
}

function drawCheckmark(doc, cx, cy, size, rgb) {
  doc.setDrawColor(...rgb);
  doc.setLineWidth(size * 0.24);
  doc.setLineCap('round');
  doc.setLineJoin('round');
  const x1 = cx - size * 0.42;
  const y1 = cy + size * 0.04;
  const x2 = cx - size * 0.1;
  const y2 = cy + size * 0.36;
  const x3 = cx + size * 0.44;
  const y3 = cy - size * 0.32;
  doc.line(x1, y1, x2, y2);
  doc.line(x2, y2, x3, y3);
  doc.setLineCap('butt');
  doc.setLineJoin('miter');
}

function drawConstellation(doc, baseX, baseY) {
  const stars = [
    [baseX + 8, baseY + 8, 0.85, COLORS.goldBright],
    [baseX + 24, baseY + 16, 1.0, COLORS.goldBright],
    [baseX + 41, baseY + 7, 0.75, [255, 255, 255]],
    [baseX + 58, baseY + 19, 1.1, COLORS.goldBright],
    [baseX + 74, baseY + 9, 0.8, [255, 255, 255]],
    [baseX + 33, baseY + 29, 0.7, [230, 215, 250]],
    [baseX + 51, baseY + 31, 0.85, COLORS.goldBright],
  ];

  const edges = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [1, 5],
    [5, 6],
    [6, 3],
  ];

  doc.setDrawColor(148, 108, 196);
  doc.setLineWidth(0.32);
  doc.setLineDashPattern([1.2, 1.2], 0);
  edges.forEach(([a, b]) => {
    doc.line(stars[a][0], stars[a][1], stars[b][0], stars[b][1]);
  });
  doc.setLineDashPattern([], 0);

  stars.forEach(([sx, sy, sr, rgb]) => {
    doc.setFillColor(...rgb);
    doc.circle(sx, sy, sr, 'F');
  });
}

function drawHeroHeader(doc, { badgeText, titleText, subtitleText, logoDataUrl, emitDateText, compact = false }) {
  const heroH = compact ? 30 : 38;

  // Fondo Indigo Deep + facetas diagonales suaves
  doc.setFillColor(...COLORS.indigoDeep);
  doc.rect(0, 0, PAGE_W, heroH, 'F');

  doc.setFillColor(61, 16, 102);
  doc.triangle(PAGE_W * 0.48, 0, PAGE_W, 0, PAGE_W, heroH, 'F');

  doc.setFillColor(79, 25, 130);
  doc.triangle(PAGE_W * 0.72, 0, PAGE_W, 0, PAGE_W, heroH * 0.72, 'F');

  // Constelaciones en el costado derecho
  drawConstellation(doc, PAGE_W - 88, compact ? 1 : 3);

  // Barra de acento Gold inferior
  doc.setFillColor(...COLORS.goldBright);
  doc.rect(0, heroH, PAGE_W * 0.58, 1.6, 'F');
  doc.setFillColor(...COLORS.goldMain);
  doc.rect(PAGE_W * 0.58, heroH, PAGE_W * 0.27, 1.6, 'F');
  doc.setFillColor(...COLORS.indigoLight);
  doc.rect(PAGE_W * 0.85, heroH, PAGE_W * 0.15, 1.6, 'F');

  // Escudo oficial circular
  const logoR = compact ? 8.2 : 9.6;
  const logoCx = MARGIN_X + logoR;
  const logoCy = heroH / 2 - 0.5;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...COLORS.goldBright);
  doc.setLineWidth(0.7);
  doc.circle(logoCx, logoCy, logoR, 'FD');

  if (logoDataUrl) {
    const imgSize = logoR * 1.65;
    doc.addImage(
      logoDataUrl,
      'PNG',
      logoCx - imgSize / 2,
      logoCy - imgSize / 2,
      imgSize,
      imgSize,
      undefined,
      'FAST'
    );
  } else {
    drawStar5(doc, logoCx, logoCy, logoR * 0.55, logoR * 0.24, COLORS.indigoDeep);
  }

  // Jerarquía de textos: Avanzada -> Grupo Santa Isabel de Hungría -> Título
  const textX = MARGIN_X + logoR * 2 + 4.5;
  drawStar5(doc, textX + 1.4, compact ? 7.4 : 9.2, 1.5, 0.65, COLORS.goldBright);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...COLORS.goldBright);
  doc.text(AVANZADA_NOMBRE.toUpperCase(), textX + 4, compact ? 8.4 : 10.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(242, 232, 255);
  doc.text(GRUPO_NOMBRE, textX, compact ? 13.4 : 15.6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(compact ? 14 : 16.5);
  doc.setTextColor(255, 255, 255);
  doc.text(pdfSafeText(titleText), textX, compact ? 20.5 : 23.4);

  if (subtitleText) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(218, 203, 240);
    doc.text(pdfSafeText(subtitleText), textX, compact ? 25.5 : 29.2);
  }

  // Badge derecho + Fecha de emisión
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  const badgeLabel = pdfSafeText(badgeText);
  const badgeW = Math.max(36, doc.getTextWidth(badgeLabel) + 9);
  const badgeX = PAGE_W - MARGIN_X - badgeW;
  const badgeY = compact ? 6.5 : 8.5;

  doc.setFillColor(...COLORS.goldBright);
  doc.roundedRect(badgeX, badgeY, badgeW, 6.8, 3.4, 3.4, 'F');
  doc.setTextColor(...COLORS.indigoDeep);
  doc.text(badgeLabel, badgeX + badgeW / 2, badgeY + 4.6, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(228, 214, 246);
  doc.text(`Emitido: ${emitDateText}`, PAGE_W - MARGIN_X, badgeY + 11.4, { align: 'right' });

  return heroH + 1.6;
}

function drawPageFooter(doc, { mode, pageNum, totalPages }) {
  doc.setFillColor(...COLORS.footerBg);
  doc.rect(0, FOOTER_Y, PAGE_W, FOOTER_H, 'F');

  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.35);
  doc.line(0, FOOTER_Y, PAGE_W, FOOTER_Y);

  drawStar5(doc, MARGIN_X + 1.4, FOOTER_Y + 5.7, 1.3, 0.55, COLORS.goldMain);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...COLORS.indigoDeep);
  doc.text(
    `Avanzada Alegre Juventud · ${GRUPO_NOMBRE}`,
    MARGIN_X + 4.2,
    FOOTER_Y + 6.7
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(...COLORS.textMuted);
  const rightLabel =
    mode === 'paso_clan'
      ? `Paso de Unidad · ${UNIDAD_DESTINO}   |   Pág. ${pageNum} de ${totalPages}`
      : `Seguimiento Consejo · Uso interno Staff   |   Pág. ${pageNum} de ${totalPages}`;
  doc.text(rightLabel, PAGE_W - MARGIN_X, FOOTER_Y + 6.7, { align: 'right' });
}

function drawChip(doc, x, y, text, { bg, border, fg }) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  const safe = pdfSafeText(text);
  const w = doc.getTextWidth(safe) + 7;
  doc.setFillColor(...bg);
  doc.setDrawColor(...(border || bg));
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, w, 6.2, 2.2, 2.2, 'FD');
  doc.setTextColor(...fg);
  doc.text(safe, x + 3.5, y + 4.3);
  return w;
}

function getPromesaPalette(canonical) {
  if (canonical === 'Promesado') {
    return {
      bg: COLORS.successSoft,
      border: COLORS.successBorder,
      fg: COLORS.success,
    };
  }
  if (canonical === 'Solicita promesa') {
    return {
      bg: COLORS.warningSoft,
      border: COLORS.warningBorder,
      fg: COLORS.warning,
    };
  }
  return {
    bg: COLORS.neutralSoft,
    border: COLORS.borderStrong,
    fg: COLORS.textMuted,
  };
}

function drawSignatureBlock(doc, y) {
  const colW = (CONTENT_W - 18) / 2;
  const leftCx = MARGIN_X + colW / 2;
  const rightCx = MARGIN_X + colW + 18 + colW / 2;
  const lineY = y + 9.5;

  doc.setDrawColor(...COLORS.borderStrong);
  doc.setLineWidth(0.45);
  doc.line(MARGIN_X + 4, lineY, MARGIN_X + colW - 4, lineY);
  doc.line(MARGIN_X + colW + 22, lineY, PAGE_W - MARGIN_X - 4, lineY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...COLORS.indigoDeep);
  doc.text('Jefatura de Avanzada', leftCx, lineY + 4.2, { align: 'center' });
  doc.text(`Jefatura ${UNIDAD_DESTINO} / Consejo de Grupo`, rightCx, lineY + 4.2, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...COLORS.textMuted);
  doc.text(AVANZADA_NOMBRE, leftCx, lineY + 8, { align: 'center' });
  doc.text(GRUPO_NOMBRE, rightCx, lineY + 8, { align: 'center' });
}

// ============================================================================
// PÁGINA INDIVIDUAL DE PIONERO (Paso a Clan Pumanque o Ficha Consejo)
// ============================================================================

function drawPioneroLetterPage(doc, pionero, { mode, photoDataUrl, logoDataUrl, emitDateText }) {
  const isPasoClan = mode === 'paso_clan';

  drawHeroHeader(doc, {
    badgeText: isPasoClan ? `Paso a ${UNIDAD_DESTINO}` : 'Seguimiento Consejo',
    titleText: isPasoClan ? 'Bitácora de Progresión' : 'Seguimiento Consejo',
    subtitleText: isPasoClan
      ? `Registro oficial de progresión para traspaso a ${UNIDAD_DESTINO}`
      : 'Informe de seguimiento personal para Consejo de Grupo',
    logoDataUrl,
    emitDateText,
    compact: false,
  });

  // 2. Tarjeta de Identidad del Pionero (superpuesta al hero para efecto estudio)
  const cardX = MARGIN_X;
  const cardY = 34.8;
  const cardH = isPasoClan ? 55 : 39.5;

  doc.setFillColor(235, 227, 246);
  doc.roundedRect(cardX + 0.7, cardY + 0.9, CONTENT_W, cardH, 3.8, 3.8, 'F');

  doc.setFillColor(...COLORS.surfaceWarm);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.35);
  doc.roundedRect(cardX, cardY, CONTENT_W, cardH, 3.8, 3.8, 'FD');

  // Foto estilo Polaroid juvenil a la izquierda
  const polX = cardX + 4.5;
  const polY = cardY + 3.5;
  const polW = 26.5;
  const polH = 32;

  doc.setFillColor(228, 220, 240);
  doc.roundedRect(polX + 0.8, polY + 0.9, polW, polH, 2.5, 2.5, 'F');
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.35);
  doc.roundedRect(polX, polY, polW, polH, 2.5, 2.5, 'FD');

  const imgBoxX = polX + 1.6;
  const imgBoxY = polY + 1.6;
  const imgBoxSize = polW - 3.2;

  if (photoDataUrl) {
    const format = photoDataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
    doc.addImage(photoDataUrl, format, imgBoxX, imgBoxY, imgBoxSize, imgBoxSize, undefined, 'FAST');
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.25);
    doc.rect(imgBoxX, imgBoxY, imgBoxSize, imgBoxSize);
  } else {
    doc.setFillColor(...COLORS.indigoSoft);
    doc.roundedRect(imgBoxX, imgBoxY, imgBoxSize, imgBoxSize, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...COLORS.indigoAccent);
    doc.text(getInitials(pionero?.name), imgBoxX + imgBoxSize / 2, imgBoxY + imgBoxSize / 2 + 2.2, {
      align: 'center',
    });
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.7);
  doc.setTextColor(...COLORS.textMuted);
  doc.text('FOTO PIONER@', polX + polW / 2, polY + polH - 2.2, { align: 'center' });

  // Pin dorado sobre la esquina de la Polaroid
  doc.setFillColor(...COLORS.goldBright);
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.5);
  doc.circle(polX + polW - 1, polY + 1, 2.8, 'FD');
  drawStar5(doc, polX + polW - 1, polY + 1, 1.45, 0.65, COLORS.indigoDeep);

  // Datos principales a la derecha de la Polaroid
  const infoX = polX + polW + 5.5;
  const infoRight = cardX + CONTENT_W - 4.5;
  const infoW = infoRight - infoX;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...COLORS.indigoLight);
  doc.text(
    isPasoClan ? `PIONER@ · FICHA DE TRASPASO A ${UNIDAD_DESTINO.toUpperCase()}` : 'PIONER@ · FICHA DE SEGUIMIENTO',
    infoX,
    cardY + 7.2
  );

  const promesaCanonical = getPromesaCanonical(pionero?.promesa);
  const promPalette = getPromesaPalette(promesaCanonical);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  const promW = doc.getTextWidth(promesaCanonical) + 8;
  doc.setFillColor(...promPalette.bg);
  doc.setDrawColor(...promPalette.border);
  doc.setLineWidth(0.3);
  doc.roundedRect(infoRight - promW, cardY + 4, promW, 6.2, 3.1, 3.1, 'FD');
  doc.setTextColor(...promPalette.fg);
  doc.text(promesaCanonical, infoRight - promW / 2, cardY + 8.3, { align: 'center' });

  // Nombre del pionero (con ajuste si es largo)
  const fullName = pdfSafeText(pionero?.name || 'Sin nombre');
  let nameFontSize = 14.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(nameFontSize);
  while (doc.getTextWidth(fullName) > infoW - promW - 3 && nameFontSize > 10.5) {
    nameFontSize -= 0.5;
    doc.setFontSize(nameFontSize);
  }
  doc.setTextColor(...COLORS.textMain);
  doc.text(fullName, infoX, cardY + 13.8);

  // Chips esenciales (Comunidad, Etapa, Edad)
  const comunidadLabel = pdfSafeText(
    pionero?.comunidad && pionero.comunidad.trim()
      ? normalizarComunidad(pionero.comunidad)
      : 'Sin comunidad'
  );
  const etapaLabel = getEtapaLabel(pionero?.etapa);
  const edad = calcularEdad(pionero?.fechaNacimiento);
  const edadLabel = edad > 0 ? `${edad} años` : 'Edad s/r';

  let chipX = infoX;
  const chipY = cardY + 17.5;
  chipX += drawChip(doc, chipX, chipY, `Comunidad: ${comunidadLabel}`, {
    bg: COLORS.indigoSoft,
    border: COLORS.indigoSoftBorder,
    fg: COLORS.indigoDeep,
  }) + 2.2;
  chipX += drawChip(doc, chipX, chipY, `Etapa: ${etapaLabel}`, {
    bg: COLORS.goldSoft,
    border: COLORS.warningBorder,
    fg: COLORS.warning,
  }) + 2.2;
  drawChip(doc, chipX, chipY, edadLabel, {
    bg: COLORS.surface,
    border: COLORS.border,
    fg: COLORS.textMuted,
  });

  if (!isPasoClan) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...COLORS.textMuted);
    doc.text(
      'Ficha resumida para Consejo de Grupo (solo datos esenciales y progresión personal).',
      infoX,
      cardY + 31.2
    );
  } else {
    // Grilla completa de datos personales del pionero (Paso a Clan Pumanque)
    const gridTop = cardY + 26.8;
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.28);
    doc.line(infoX, gridTop, infoRight, gridTop);

    const col1W = infoW * 0.28;
    const col2W = infoW * 0.31;
    const col3W = infoW * 0.41;

    const drawField = (fx, fy, maxW, label, val) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...COLORS.textLightMuted);
      doc.text(label, fx, fy);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.1);
      doc.setTextColor(...COLORS.textMain);
      const safeVal = pdfSafeText(val || 'Sin registrar') || 'Sin registrar';
      const clipped = doc.splitTextToSize(safeVal, maxW - 2)[0] || safeVal;
      doc.text(clipped, fx, fy + 4.1);
    };

    const rutFormatted = pionero?.rut ? formatRut(pionero.rut) : 'Sin registrar';
    const birthFormatted = formatBirthDate(pionero?.fechaNacimiento);
    const phoneFormatted = pionero?.telefono ? `+${String(pionero.telefono).replace(/^\+/, '')}` : 'Sin registrar';

    drawField(infoX, gridTop + 4.2, col1W, 'RUT', rutFormatted);
    drawField(infoX + col1W, gridTop + 4.2, col2W, 'FECHA NACIMIENTO', birthFormatted);
    drawField(infoX + col1W + col2W, gridTop + 4.2, col3W, 'TELÉFONO', phoneFormatted);

    drawField(
      infoX,
      gridTop + 14.5,
      col1W + col2W,
      'DIRECCIÓN / COMUNA',
      pionero?.comuna || 'Sin registrar'
    );
    drawField(
      infoX + col1W + col2W,
      gridTop + 14.5,
      col3W,
      'CORREO ELECTRÓNICO',
      pionero?.email || 'Sin registrar'
    );
  }

  let cursorY = cardY + cardH + 4;

  // 3. Banda destacada de Paso de Unidad hacia Clan Pumanque (solo Paso de Unidad)
  if (isPasoClan) {
    const bandH = 10.5;
    doc.setFillColor(...COLORS.goldCardBg);
    doc.setDrawColor(...COLORS.warningBorder);
    doc.setLineWidth(0.35);
    doc.roundedRect(MARGIN_X, cursorY, CONTENT_W, bandH, 2.8, 2.8, 'FD');

    doc.setFillColor(...COLORS.goldMain);
    doc.roundedRect(MARGIN_X, cursorY, 2.2, bandH, 1.1, 1.1, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(...COLORS.textMuted);
    doc.text('ORIGEN:', MARGIN_X + 5.5, cursorY + 6.4);

    doc.setTextColor(...COLORS.indigoDeep);
    doc.setFontSize(8.2);
    doc.text(AVANZADA_NOMBRE, MARGIN_X + 19.5, cursorY + 6.4);

    const destPillW = 54;
    const destPillX = PAGE_W - MARGIN_X - destPillW - 3;
    doc.setFillColor(...COLORS.indigoDeep);
    doc.roundedRect(destPillX, cursorY + 2, destPillW, 6.5, 3.2, 3.2, 'F');
    drawStar5(doc, destPillX + 4.5, cursorY + 5.2, 1.4, 0.6, COLORS.goldBright);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.goldBright);
    doc.text(`Pasa a ${UNIDAD_DESTINO}`, destPillX + 8.5, cursorY + 6.3);

    cursorY += bandH + 4;
  }

  // 4. Fila de Ruta de Etapas (66%) + Hito de Promesa (34%)
  const rowH = 34;
  const stagesW = CONTENT_W * 0.66 - 2;
  const promesaW = CONTENT_W - stagesW - 4;
  const promesaX = MARGIN_X + stagesW + 4;

  // Caja Ruta de Etapas
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.35);
  doc.roundedRect(MARGIN_X, cursorY, stagesW, rowH, 3.2, 3.2, 'FD');

  doc.setFillColor(...COLORS.goldBright);
  doc.setDrawColor(...COLORS.indigoDeep);
  doc.setLineWidth(0.35);
  doc.circle(MARGIN_X + 5.5, cursorY + 6, 1.4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...COLORS.indigoDeep);
  doc.text('RUTA DE PROGRESIÓN PERSONAL', MARGIN_X + 9, cursorY + 7);

  const stageKey = normalizeEtapaKey(pionero?.etapa);
  const stageCount = STAGE_STEPS.length;
  const currentStageIdx = STAGE_STEPS.findIndex((s) => s.key === stageKey);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...COLORS.indigoLight);
  doc.text(
    currentStageIdx >= 0 ? `Etapa ${currentStageIdx + 1} de ${stageCount}` : 'Sin etapa',
    MARGIN_X + stagesW - 4.5,
    cursorY + 7,
    { align: 'right' }
  );

  const nodeSpacing = stagesW / stageCount;
  const trackY = cursorY + 16.5;
  const firstNodeX = MARGIN_X + nodeSpacing * 0.5;
  const lastNodeX = MARGIN_X + nodeSpacing * (stageCount - 0.5);

  // Línea base
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(1.1);
  doc.line(firstNodeX, trackY, lastNodeX, trackY);

  // Línea de progreso
  if (currentStageIdx > 0) {
    const progressEndX = MARGIN_X + nodeSpacing * (currentStageIdx + 0.5);
    doc.setDrawColor(...COLORS.indigoMain);
    doc.setLineWidth(1.2);
    doc.line(firstNodeX, trackY, progressEndX, trackY);
  }

  STAGE_STEPS.forEach((step, idx) => {
    const nx = MARGIN_X + nodeSpacing * (idx + 0.5);
    const isDone = currentStageIdx > idx;
    const isCurrent = currentStageIdx === idx;

    if (isDone) {
      doc.setFillColor(...COLORS.indigoDeep);
      doc.circle(nx, trackY, 4.4, 'F');
      drawCheckmark(doc, nx, trackY, 4, COLORS.goldBright);
    } else if (isCurrent) {
      doc.setFillColor(255, 240, 175);
      doc.circle(nx, trackY, 5.7, 'F');
      doc.setFillColor(...COLORS.goldBright);
      doc.setDrawColor(...COLORS.indigoDeep);
      doc.setLineWidth(0.75);
      doc.circle(nx, trackY, 4.4, 'FD');
      drawStar5(doc, nx, trackY, 2.2, 0.95, COLORS.indigoDeep);
    } else {
      doc.setFillColor(247, 246, 250);
      doc.setDrawColor(...COLORS.borderStrong);
      doc.setLineWidth(0.4);
      doc.setLineDashPattern([1, 1], 0);
      doc.circle(nx, trackY, 4.4, 'FD');
      doc.setLineDashPattern([], 0);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(...COLORS.textLightMuted);
      doc.text(String(idx + 1), nx, trackY + 2.6, { align: 'center' });
    }

    doc.setFont('helvetica', isCurrent ? 'bold' : isDone ? 'bold' : 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...(isDone || isCurrent ? COLORS.indigoDeep : COLORS.textMuted));
    const lines = doc.splitTextToSize(step.label, nodeSpacing - 3);
    doc.text(lines[0], nx, trackY + 8.6, { align: 'center' });
    if (lines[1]) {
      doc.text(lines[1], nx, trackY + 11.8, { align: 'center' });
    }

    const subY = lines[1] ? trackY + 15.2 : trackY + 12.6;
    doc.setFont('helvetica', isCurrent ? 'bold' : 'normal');
    doc.setFontSize(6.3);
    if (isDone) {
      doc.setTextColor(...COLORS.success);
      doc.text('Superada', nx, subY, { align: 'center' });
    } else if (isCurrent) {
      doc.setTextColor(...COLORS.goldDark);
      doc.text('Etapa actual', nx, subY, { align: 'center' });
    } else {
      doc.setTextColor(...COLORS.textLightMuted);
      doc.text(idx === stageCount - 1 ? 'Meta final' : 'Próxima', nx, subY, { align: 'center' });
    }
  });

  // Caja Hito de Promesa
  doc.setFillColor(...COLORS.goldCardBg);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.35);
  doc.roundedRect(promesaX, cursorY, promesaW, rowH, 3.2, 3.2, 'FD');

  drawStar5(doc, promesaX + 5.8, cursorY + 6, 1.7, 0.75, COLORS.goldMain);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...COLORS.indigoDeep);
  doc.text('HITO DE PROMESA', promesaX + 9.2, cursorY + 7);

  doc.setFillColor(...promPalette.bg);
  doc.setDrawColor(...promPalette.border);
  doc.setLineWidth(0.3);
  doc.roundedRect(promesaX + 4.5, cursorY + 10.5, promW, 6.2, 3.1, 3.1, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...promPalette.fg);
  doc.text(promesaCanonical, promesaX + 4.5 + promW / 2, cursorY + 14.8, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.6);
  doc.setTextColor(...COLORS.textLightMuted);
  doc.text('LUGAR DE PROMESA', promesaX + 4.5, cursorY + 21.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...COLORS.textMain);
  const lugarText = pdfSafeText(pionero?.lugarPromesa || 'Sin lugar registrado') || 'Sin lugar registrado';
  const lugarLines = doc.splitTextToSize(lugarText, promesaW - 9).slice(0, 3);
  doc.text(lugarLines, promesaX + 4.5, cursorY + 25.5);

  cursorY += rowH + 4;

  // 5. Competencias de Avanzada (7 áreas oficiales + barra de progreso)
  const doneCompetencias = parseCompetencias(pionero?.competencia);
  const extras = doneCompetencias.filter((c) => !COMPETENCIAS_OFICIALES.includes(c));
  const compItems = [
    ...COMPETENCIAS_OFICIALES.map((name) => ({ name, done: doneCompetencias.includes(name) })),
    ...extras.map((name) => ({ name, done: true })),
  ];
  const officialDoneCount = COMPETENCIAS_OFICIALES.filter((c) => doneCompetencias.includes(c)).length;
  const compRows = Math.ceil(compItems.length / 3);
  const compCardH = 14 + compRows * 11.4 + 2;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.35);
  doc.roundedRect(MARGIN_X, cursorY, CONTENT_W, compCardH, 3.2, 3.2, 'FD');

  doc.setFillColor(...COLORS.indigoMain);
  doc.circle(MARGIN_X + 5.5, cursorY + 6, 1.4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...COLORS.indigoDeep);
  doc.text('COMPETENCIAS DE AVANZADA', MARGIN_X + 9, cursorY + 7);

  // Barra de progreso de competencias
  const pct = Math.round((officialDoneCount / 7) * 100);
  const barW = 34;
  const barX = PAGE_W - MARGIN_X - 28 - barW;
  const barY = cursorY + 4.8;
  doc.setFillColor(237, 230, 247);
  doc.roundedRect(barX, barY, barW, 2.6, 1.3, 1.3, 'F');
  if (officialDoneCount > 0) {
    doc.setFillColor(...COLORS.indigoMain);
    doc.roundedRect(barX, barY, Math.max(3, (barW * officialDoneCount) / 7), 2.6, 1.3, 1.3, 'F');
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.indigoDeep);
  doc.text(`${officialDoneCount} de 7 · ${pct}%`, PAGE_W - MARGIN_X - 4.5, cursorY + 7, { align: 'right' });

  const pillGap = 3.2;
  const pillW = (CONTENT_W - 9 - pillGap * 2) / 3;
  const pillH = 9.4;
  const gridStartX = MARGIN_X + 4.5;
  const gridStartY = cursorY + 12.2;

  compItems.forEach((item, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const px = gridStartX + col * (pillW + pillGap);
    const py = gridStartY + row * (pillH + 2);

    if (item.done) {
      doc.setFillColor(...COLORS.indigoSoft);
      doc.setDrawColor(...COLORS.indigoSoftBorder);
      doc.setLineWidth(0.35);
      doc.roundedRect(px, py, pillW, pillH, 2.4, 2.4, 'FD');

      doc.setFillColor(...COLORS.indigoDeep);
      doc.circle(px + 5, py + pillH / 2, 2.5, 'F');
      drawCheckmark(doc, px + 5, py + pillH / 2, 2.4, COLORS.goldBright);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.indigoDeep);
      doc.text(pdfSafeText(item.name), px + 9.2, py + pillH / 2 + 1);
    } else {
      doc.setFillColor(...COLORS.surfacePending);
      doc.setDrawColor(221, 213, 234);
      doc.setLineWidth(0.35);
      doc.setLineDashPattern([1.2, 1], 0);
      doc.roundedRect(px, py, pillW, pillH, 2.4, 2.4, 'FD');
      doc.setLineDashPattern([], 0);

      doc.setDrawColor(...COLORS.borderStrong);
      doc.setLineWidth(0.35);
      doc.setLineDashPattern([0.8, 0.8], 0);
      doc.circle(px + 5, py + pillH / 2, 2.3, 'D');
      doc.setLineDashPattern([], 0);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.textLightMuted);
      doc.text(pdfSafeText(item.name), px + 9.2, py + pillH / 2 + 1);
    }
  });

  cursorY += compCardH + 4.5;

  // 6. Observaciones del Staff + 7. Bitácora Personal del Beneficiario
  // (paginación unificada para que ambos PDFs incluyan ambas secciones sin cortar firmas)
  const bottomLimitNoSig = FOOTER_Y - 4;
  const bottomLimitWithSig = FOOTER_Y - 4 - (isPasoClan ? 22 : 0);
  const lineHeightMm = 4.25;
  const bodyFontSize = 8.5;

  const addContinuationPage = (contTitle, contSubtitle) => {
    doc.addPage('letter', 'portrait');
    const nextY = drawHeroHeader(doc, {
      badgeText: isPasoClan ? `Paso a ${UNIDAD_DESTINO}` : 'Seguimiento Consejo',
      titleText: contTitle,
      subtitleText: contSubtitle,
      logoDataUrl,
      emitDateText,
      compact: true,
    });
    return nextY + 5;
  };

  const renderSectionHeading = (label, dotColor, yPos) => {
    doc.setFillColor(...dotColor);
    doc.circle(MARGIN_X + 2.2, yPos + 2.1, 1.3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.indigoDeep);
    doc.text(label, MARGIN_X + 5.8, yPos + 3.1);
  };

  const renderFlowSection = ({
    heading,
    text,
    isEmpty,
    fillColor,
    borderColor,
    accentColor,
    contTitle,
    contSubtitle,
    isFinalSection,
  }) => {
    doc.setFont('helvetica', isEmpty ? 'italic' : 'normal');
    doc.setFontSize(bodyFontSize);
    const lines = doc.splitTextToSize(text, CONTENT_W - 11);
    let offset = 0;
    let isFirstChunk = true;

    while (offset < lines.length) {
      const headerH = isFirstChunk ? 5.2 : 0;
      const availNoSig = bottomLimitNoSig - cursorY - headerH;
      const availWithSig = bottomLimitWithSig - cursorY - headerH;
      const isAtFreshPageTop = cursorY <= 60;

      if (availNoSig < 18 && !isAtFreshPageTop) {
        cursorY = addContinuationPage(contTitle, contSubtitle);
        continue;
      }

      const remainingCount = lines.length - offset;
      let chunkCount = 0;
      let hasMore = false;

      if (isFinalSection) {
        const neededH = Math.max(16, remainingCount * lineHeightMm + 7.5);
        if (neededH <= availWithSig) {
          chunkCount = remainingCount;
          hasMore = false;
        } else {
          const maxLinesNoSig = Math.max(1, Math.floor((availNoSig - 7.5) / lineHeightMm));
          if (remainingCount <= maxLinesNoSig && !isAtFreshPageTop) {
            if (isFirstChunk && remainingCount <= 4) {
              cursorY = addContinuationPage(contTitle, contSubtitle);
              continue;
            }
            chunkCount = Math.max(1, remainingCount - Math.min(3, remainingCount - 1));
            hasMore = true;
          } else {
            chunkCount = Math.min(remainingCount, maxLinesNoSig);
            hasMore = offset + chunkCount < lines.length;
          }
        }
      } else {
        const maxLines = Math.max(2, Math.floor((availNoSig - 7.5) / lineHeightMm));
        if (remainingCount <= maxLines) {
          chunkCount = remainingCount;
          hasMore = false;
        } else {
          chunkCount = maxLines;
          hasMore = true;
        }
      }

      if (isFirstChunk) {
        renderSectionHeading(heading, accentColor, cursorY);
      }

      const boxY = cursorY + headerH;
      const chunk = lines.slice(offset, offset + chunkCount);
      offset += chunk.length;

      const desiredH = Math.max(16, chunk.length * lineHeightMm + 7.5 + (hasMore ? 2.8 : 0));
      const maxAllowedH = hasMore ? availNoSig : (isFinalSection ? availWithSig : availNoSig);
      const boxH = isAtFreshPageTop && maxAllowedH < desiredH
        ? desiredH
        : Math.max(16, Math.min(maxAllowedH, desiredH));

      doc.setFillColor(...fillColor);
      doc.setDrawColor(...borderColor);
      doc.setLineWidth(0.35);
      doc.roundedRect(MARGIN_X, boxY, CONTENT_W, boxH, 2.8, 2.8, 'FD');

      doc.setFillColor(...accentColor);
      doc.roundedRect(MARGIN_X, boxY, 1.5, boxH, 0.8, 0.8, 'F');

      doc.setFont('helvetica', isEmpty ? 'italic' : 'normal');
      doc.setFontSize(bodyFontSize);
      doc.setTextColor(...(isEmpty ? COLORS.textMuted : COLORS.textMain));
      doc.text(chunk, MARGIN_X + 5.5, boxY + 5.2, { lineHeightFactor: 1.36 });

      if (hasMore) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.2);
        doc.setTextColor(...COLORS.indigoLight);
        doc.text('(Continúa en la página siguiente...)', PAGE_W - MARGIN_X - 4, boxY + boxH - 2.2, {
          align: 'right',
        });
        cursorY = addContinuationPage(contTitle, contSubtitle);
        isFirstChunk = false;
      } else {
        cursorY = boxY + boxH + 3.8;
        isFirstChunk = false;
      }
    }

    if (isFinalSection && isPasoClan) {
      drawSignatureBlock(doc, FOOTER_Y - 21);
    }
  };

  const rawComment = pdfSafeText(pionero?.comentario || '').trim();
  renderFlowSection({
    heading: 'OBSERVACIONES Y COMENTARIO DE PROGRESIÓN',
    text: rawComment || 'Sin observaciones registradas para este pioner@.',
    isEmpty: !rawComment,
    fillColor: COLORS.surfaceWarm,
    borderColor: COLORS.border,
    accentColor: COLORS.goldMain,
    contTitle: `${fullName} · Observaciones`,
    contSubtitle: 'Continuación de observaciones de progresión personal',
    isFinalSection: false,
  });

  const rawBitacora = pdfSafeText(pionero?.bitacora || '').trim();
  renderFlowSection({
    heading: 'BITÁCORA PERSONAL DEL BENEFICIARIO',
    text: rawBitacora || 'Sin apuntes registrados en bitácora personal.',
    isEmpty: !rawBitacora,
    fillColor: COLORS.indigoSoft,
    borderColor: COLORS.indigoSoftBorder,
    accentColor: COLORS.indigoMain,
    contTitle: `${fullName} · Bitácora Personal`,
    contSubtitle: 'Continuación de apuntes de Bitácora Personal del beneficiario',
    isFinalSection: true,
  });
}

// ============================================================================
// PORTADA RESUMEN DEL PDF GRUPAL "SEGUIMIENTO CONSEJO"
// ============================================================================

function drawConsejoCoverPage(doc, pioneros, { comunidadLabel, logoDataUrl, emitDateText }) {
  const scopeText =
    comunidadLabel && comunidadLabel !== 'ALL'
      ? `Comunidad ${comunidadLabel}`
      : 'Avanzada Completa (todas las comunidades)';

  let y = drawHeroHeader(doc, {
    badgeText: 'Seguimiento Consejo',
    titleText: 'Seguimiento Consejo',
    subtitleText: `Resumen general de progresión · ${scopeText}`,
    logoDataUrl,
    emitDateText,
    compact: false,
  });

  y += 6;

  // 1. 4 tarjetas KPI
  const total = pioneros.length;
  const promesados = pioneros.filter((p) => getPromesaCanonical(p.promesa) === 'Promesado').length;
  const solicitan = pioneros.filter((p) => getPromesaCanonical(p.promesa) === 'Solicita promesa').length;
  const totalComp = pioneros.reduce((sum, p) => sum + parseCompetencias(p.competencia).length, 0);
  const avgComp = total > 0 ? (totalComp / total).toFixed(1) : '0.0';

  const kpis = [
    { label: 'TOTAL PIONER@S', value: String(total), sub: scopeText.split(' (')[0], accent: COLORS.indigoMain },
    {
      label: 'PROMESADOS',
      value: String(promesados),
      sub: `${total > 0 ? Math.round((promesados / total) * 100) : 0}% de la lista`,
      accent: COLORS.success,
    },
    { label: 'SOLICITAN PROMESA', value: String(solicitan), sub: 'En preparación', accent: COLORS.goldMain },
    { label: 'PROM. COMPETENCIAS', value: `${avgComp} / 7`, sub: `${totalComp} registradas`, accent: COLORS.indigoLight },
  ];

  const kpiGap = 3.5;
  const kpiW = (CONTENT_W - kpiGap * 3) / 4;
  const kpiH = 24;

  kpis.forEach((k, idx) => {
    const kx = MARGIN_X + idx * (kpiW + kpiGap);
    doc.setFillColor(...COLORS.surfaceWarm);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.35);
    doc.roundedRect(kx, y, kpiW, kpiH, 2.8, 2.8, 'FD');

    doc.setFillColor(...k.accent);
    doc.roundedRect(kx, y, kpiW, 1.5, 0.7, 0.7, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...COLORS.textLightMuted);
    doc.text(k.label, kx + 3.5, y + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...COLORS.indigoDeep);
    doc.text(k.value, kx + 3.5, y + 14.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.9);
    doc.setTextColor(...COLORS.textMuted);
    doc.text(pdfSafeText(k.sub), kx + 3.5, y + 20.5);
  });

  y += kpiH + 6;

  // 2. Distribución por Etapa
  const stageCounts = [
    ...STAGE_STEPS.map((s) => ({
      label: s.label,
      count: pioneros.filter((p) => normalizeEtapaKey(p.etapa) === s.key).length,
    })),
    {
      label: 'Sin etapa asignada',
      count: pioneros.filter((p) => !normalizeEtapaKey(p.etapa)).length,
    },
  ];

  const distH = 14 + stageCounts.length * 7.8;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.35);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, distH, 3.2, 3.2, 'FD');

  doc.setFillColor(...COLORS.goldBright);
  doc.setDrawColor(...COLORS.indigoDeep);
  doc.circle(MARGIN_X + 5.5, y + 6, 1.4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(...COLORS.indigoDeep);
  doc.text('DISTRIBUCIÓN POR ETAPA DE PROGRESIÓN', MARGIN_X + 9, y + 7);

  let barRowY = y + 13.5;
  const maxBarW = CONTENT_W - 68;
  stageCounts.forEach((sc, i) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.textMain);
    doc.text(sc.label, MARGIN_X + 5, barRowY + 3);

    const trackX = MARGIN_X + 46;
    doc.setFillColor(240, 234, 249);
    doc.roundedRect(trackX, barRowY, maxBarW, 4, 2, 2, 'F');

    if (sc.count > 0 && total > 0) {
      const fillW = Math.max(4, (maxBarW * sc.count) / total);
      const barColor =
        i === stageCounts.length - 1
          ? COLORS.textLightMuted
          : i === STAGE_STEPS.length - 1
            ? COLORS.goldMain
            : COLORS.indigoMain;
      doc.setFillColor(...barColor);
      doc.roundedRect(trackX, barRowY, fillW, 4, 2, 2, 'F');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.indigoDeep);
    doc.text(`${sc.count}`, PAGE_W - MARGIN_X - 5, barRowY + 3, { align: 'right' });
    barRowY += 7.8;
  });

  y += distH + 6;

  // 3. Tabla resumen por Comunidad
  const comMap = new Map();
  pioneros.forEach((p) => {
    const com = p.comunidad && p.comunidad.trim() ? normalizarComunidad(p.comunidad) : 'Sin comunidad';
    if (!comMap.has(com)) comMap.set(com, []);
    comMap.get(com).push(p);
  });

  const comRows = Array.from(comMap.entries())
    .map(([name, list]) => ({
      name,
      count: list.length,
      promesados: list.filter((m) => getPromesaCanonical(m.promesa) === 'Promesado').length,
      solicitan: list.filter((m) => getPromesaCanonical(m.promesa) === 'Solicita promesa').length,
      competencias: list.reduce((sum, m) => sum + parseCompetencias(m.competencia).length, 0),
    }))
    .sort((a, b) => {
      if (a.name === 'Sin comunidad') return 1;
      if (b.name === 'Sin comunidad') return -1;
      return a.name.localeCompare(b.name, 'es');
    });

  const rowH = Math.min(8.2, Math.max(6.4, 86 / Math.max(1, comRows.length)));
  const tableH = Math.min(FOOTER_Y - y - 18, 18 + comRows.length * rowH + 4);

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.35);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, tableH, 3.2, 3.2, 'FD');

  doc.setFillColor(...COLORS.indigoMain);
  doc.circle(MARGIN_X + 5.5, y + 6, 1.4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(...COLORS.indigoDeep);
  doc.text('RESUMEN POR COMUNIDAD', MARGIN_X + 9, y + 7);

  // Encabezado de tabla
  const thY = y + 11;
  doc.setFillColor(...COLORS.indigoSoft);
  doc.rect(MARGIN_X + 3, thY, CONTENT_W - 6, 6.2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...COLORS.indigoDeep);
  doc.text('Comunidad', MARGIN_X + 6, thY + 4.3);
  doc.text('Integrantes', MARGIN_X + 102, thY + 4.3, { align: 'right' });
  doc.text('Promesados', MARGIN_X + 132, thY + 4.3, { align: 'right' });
  doc.text('Solicitan', MARGIN_X + 158, thY + 4.3, { align: 'right' });
  doc.text('Competencias', PAGE_W - MARGIN_X - 6, thY + 4.3, { align: 'right' });

  let trY = thY + 6.2;
  comRows.forEach((row, idx) => {
    if (trY + rowH > y + tableH - 2) return;
    if (idx % 2 === 1) {
      doc.setFillColor(250, 248, 253);
      doc.rect(MARGIN_X + 3, trY, CONTENT_W - 6, rowH, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...COLORS.textMain);
    doc.text(pdfSafeText(row.name), MARGIN_X + 6, trY + rowH * 0.68);

    doc.setFont('helvetica', 'normal');
    doc.text(String(row.count), MARGIN_X + 102, trY + rowH * 0.68, { align: 'right' });
    doc.text(String(row.promesados), MARGIN_X + 132, trY + rowH * 0.68, { align: 'right' });
    doc.text(String(row.solicitan), MARGIN_X + 158, trY + rowH * 0.68, { align: 'right' });
    doc.text(String(row.competencias), PAGE_W - MARGIN_X - 6, trY + rowH * 0.68, { align: 'right' });
    trY += rowH;
  });

  // Nota explicativa final
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.8);
  doc.setTextColor(...COLORS.textMuted);
  doc.text(
    'A continuación se incluye la hoja Carta individual de progresión para cada pioner@ listado.',
    MARGIN_X,
    Math.min(FOOTER_Y - 5, y + tableH + 8)
  );
}

// ============================================================================
// DESCARGA MULTI-DISPOSITIVO (PC, Android Chrome, Safari iOS / PWA iOS) + DRIVE
// ============================================================================

async function triggerDevicePdfDownload(blob, fileName) {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isStandaloneIOS =
    isIOS &&
    (window.navigator?.standalone === true ||
      window.matchMedia?.('(display-mode: standalone)')?.matches === true);

  // En PWA instalada en iPhone/iPad, navigator.share permite "Guardar en Archivos" o enviar directo
  if (isStandaloneIOS && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], fileName, { type: 'application/pdf' });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: fileName,
        });
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return;
      }
      // Si falla Web Share, continuamos con el fallback de descarga por enlace/pestaña
    }
  }

  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = fileName;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Si es PWA standalone iOS y el anchor download no abrió el visor, abrimos el PDF como respaldo
  if (isStandaloneIOS) {
    window.open(blobUrl, '_blank', 'noopener');
  }

  setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 60000);
}

function pdfBlobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf('base64,');
      resolve(idx !== -1 ? res.slice(idx + 7) : res);
    };
    reader.onerror = () => reject(new Error('Error convirtiendo PDF a base64.'));
    reader.readAsDataURL(blob);
  });
}

async function finalizeAndDeliverPdf(doc, { mode, fileName, folderType, pin }) {
  const totalPages = doc.getNumberOfPages();
  for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
    doc.setPage(pageNum);
    drawPageFooter(doc, { mode, pageNum, totalPages });
  }

  const blob = doc.output('blob');
  await triggerDevicePdfDownload(blob, fileName);

  let driveSaved = false;
  let driveUrl = '';
  let driveLegacy = false;
  let driveError = '';

  try {
    const base64 = await pdfBlobToBase64(blob);
    const res = await uploadPdfApi({ base64, fileName, folderType }, pin);
    if (res?.success) {
      driveSaved = true;
      driveUrl = res.url || '';
    } else if (res?.isLegacy) {
      driveLegacy = true;
      driveError = res.message || '';
    } else {
      driveError = res?.message || 'No se pudo guardar en Drive.';
    }
  } catch (err) {
    driveError = err?.message || 'Sin conexión para subir a Drive.';
  }

  return {
    fileName,
    downloaded: true,
    driveSaved,
    driveUrl,
    driveLegacy,
    driveError,
  };
}

// ============================================================================
// EXPORTS PRINCIPALES USADOS POR ProgresionView.vue
// ============================================================================

/**
 * Genera y descarga el PDF individual "Paso a Clan Pumanque" (ficha completa + firmas)
 * y lo respalda en la carpeta oficial de Drive con el nombre "<PrimerNombre> <PrimerApellido> - DD-MM-YYYY.pdf".
 */
export async function exportPioneroPasoClanPdf(pionero, { pin = '' } = {}) {
  if (!pionero) {
    throw new Error('No se encontró la ficha del pionero.');
  }

  const now = new Date();
  const fileName = buildPasoClanFilename(pionero, now);
  const emitDateText = formatDisplayDate(now);

  const [logoDataUrl, photosMap] = await Promise.all([
    loadOfficialLogoDataUrl(),
    resolvePhotosMap([pionero], pin),
  ]);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
    compress: true,
  });

  const pKey = pionero.id || pionero.rut || pionero.name;
  drawPioneroLetterPage(doc, pionero, {
    mode: 'paso_clan',
    photoDataUrl: photosMap.get(pKey) || null,
    logoDataUrl,
    emitDateText,
  });

  return finalizeAndDeliverPdf(doc, {
    mode: 'paso_clan',
    fileName,
    folderType: 'paso_clan',
    pin,
  });
}

/**
 * Genera y descarga 1 solo PDF grupal "Seguimiento Consejo" (Portada + 1 hoja Carta por pionero
 * con datos esenciales y progresión) y lo respalda en Drive como "Seguimiento consejo - DD-MM-YYYY.pdf".
 */
export async function exportSeguimientoConsejoPdf(pioneros, { comunidadLabel = 'ALL', pin = '' } = {}) {
  const list = Array.isArray(pioneros) ? [...pioneros] : [];
  if (list.length === 0) {
    throw new Error('No hay pioner@s para generar el informe.');
  }

  // Ordenar por Comunidad (Sin comunidad al final) y luego alfabéticamente por Nombre
  list.sort((a, b) => {
    const comA = a.comunidad && a.comunidad.trim() ? normalizarComunidad(a.comunidad) : 'Sin comunidad';
    const comB = b.comunidad && b.comunidad.trim() ? normalizarComunidad(b.comunidad) : 'Sin comunidad';
    if (comA !== comB) {
      if (comA === 'Sin comunidad') return 1;
      if (comB === 'Sin comunidad') return -1;
      return comA.localeCompare(comB, 'es');
    }
    return String(a.name || '').localeCompare(String(b.name || ''), 'es');
  });

  const now = new Date();
  const fileName = buildConsejoFilename(comunidadLabel, now);
  const emitDateText = formatDisplayDate(now);

  const [logoDataUrl, photosMap] = await Promise.all([
    loadOfficialLogoDataUrl(),
    resolvePhotosMap(list, pin),
  ]);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
    compress: true,
  });

  drawConsejoCoverPage(doc, list, {
    comunidadLabel,
    logoDataUrl,
    emitDateText,
  });

  list.forEach((pionero) => {
    doc.addPage('letter', 'portrait');
    const pKey = pionero.id || pionero.rut || pionero.name;
    drawPioneroLetterPage(doc, pionero, {
      mode: 'consejo',
      photoDataUrl: photosMap.get(pKey) || null,
      logoDataUrl,
      emitDateText,
    });
  });

  const result = await finalizeAndDeliverPdf(doc, {
    mode: 'consejo',
    fileName,
    folderType: 'consejo',
    pin,
  });

  return {
    ...result,
    count: list.length,
  };
}

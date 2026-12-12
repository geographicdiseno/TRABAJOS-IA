import type { jsPDF } from 'jspdf';
import { DOCUMENT_COPY, GROUP_INFO, getLogoUrl } from '../../domain';
import type { BeneficiarySummary, YesNo } from '../../domain';

export type RgbTuple = readonly [number, number, number];

export const PDF_MARGIN_MM = 14;
export const PDF_PAGE_W = 215.9;
export const PDF_PAGE_H = 279.4;
export const PDF_CONTENT_W = PDF_PAGE_W - PDF_MARGIN_MM * 2; // 187.9mm
export const PDF_HEADER_Y = 14;
export const PDF_HEADER_H = 23;
export const PDF_BENEFICIARY_H = 6.5;
export const PDF_FOOTER_RULE_Y = 262;
export const PDF_FOOTER_TEXT_Y = 266;

/**
 * Paleta oficial Propuesta A (Piedra Fría y Carmesí Heráldico) en RGB para jsPDF.
 * Paridad 1:1 con frontend/src/styles/tokens.css.
 */
export const PDF_COLORS = {
  brand: [155, 27, 24] as RgbTuple,           // #9B1B18
  onBrand: [252, 249, 248] as RgbTuple,       // #FCF9F8
  brandSub: [246, 221, 216] as RgbTuple,      // #F6DDD8
  ink: [22, 25, 29] as RgbTuple,              // #16191D
  muted: [71, 80, 92] as RgbTuple,            // #47505C
  border: [51, 58, 69] as RgbTuple,           // #333A45
  softBorder: [210, 215, 223] as RgbTuple,    // #D2D7DF
  sectionHead: [221, 226, 232] as RgbTuple,   // #DDE2E8
  labelFill: [231, 234, 238] as RgbTuple,     // #E7EAEE
  beneficiaryBand: [238, 241, 245] as RgbTuple, // #EEF1F5
  subtleSurface: [245, 247, 249] as RgbTuple, // #F5F7F9
  surface: [255, 255, 255] as RgbTuple,       // #FFFFFF
} as const;

export interface RasterizedSignature {
  pngDataUrl: string;
  width: number;
  height: number;
}

export interface PdfRenderContext {
  logoDataUrl: string | null;
  pdfSignature: RasterizedSignature | null;
  overflowWarnings: string[];
}

export interface CellOptions {
  fill?: RgbTuple;
  textColor?: RgbTuple;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  fontSize?: number;
  minFontSize?: number;
  vAlign?: 'middle' | 'top';
  padX?: number;
  padY?: number;
  fieldLabel?: string;
  overflowWarnings?: string[];
}

export interface UnifiedLetterheadOptions {
  logoDataUrl: string | null;
  title: string;
  subtitle?: string;
  pageCode: string;
  pageDetail?: string;
  beneficiary?: BeneficiarySummary | null;
}

/**
 * Sanitiza texto Unicode para fuentes estándar WinAnsi/Latin-1 de jsPDF (Helvetica),
 * preservando tildes, ñ, ¿¡, «», · y °, y convirtiendo caracteres fuera de rango
 * (como em-dash, comillas tipográficas, † o emojis) sin corromper bytes del PDF.
 */
export function sanitizePdfText(raw: string): string {
  if (!raw) return '';
  const mapped = raw
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '·')
    .replace(/\u2020/g, '(+)')
    .replace(/[\u200B-\u200D\uFEFF]/g, '');

  let out = '';
  for (let i = 0; i < mapped.length; i += 1) {
    const code = mapped.charCodeAt(i);
    if (code === 10 || (code >= 32 && code <= 126) || (code >= 160 && code <= 255)) {
      out += mapped[i];
    } else if (code >= 0xd800 && code <= 0xdfff) {
      // Omitir pares sustitutos (emojis / planos suplementarios)
      continue;
    } else {
      out += ' ';
    }
  }
  return out;
}

async function downscaleLogoBlobToPngDataUrl(
  blob: Blob,
  maxSizePx = 180,
): Promise<string | null> {
  if (
    typeof document === 'undefined' ||
    typeof Image === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return null;
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('logo_decode_failed'));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return null;

    const scale = Math.min(1, maxSizePx / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);
    const dataUrl = canvas.toDataURL('image/png');
    return dataUrl.startsWith('data:image/png') ? dataUrl : null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Carga la insignia oficial usando import.meta.env.BASE_URL con respaldo seguro
 * (retorna null sin lanzar excepción en entornos de test sin servidor de archivos).
 * En navegador la reduce a 180px para mantener el PDF ultraliviano sin perder nitidez en 17.5mm.
 */
export async function loadLogoDataUrl(customUrl?: string): Promise<string | null> {
  if (typeof fetch !== 'function') return null;
  const targetUrl = customUrl ?? getLogoUrl();
  try {
    const res = await fetch(targetUrl);
    if (!res.ok) return null;
    const blob = await res.blob();

    const optimized = await downscaleLogoBlobToPngDataUrl(blob, 180);
    if (optimized) return optimized;

    if (typeof FileReader !== 'undefined') {
      return await new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () =>
          resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Dibuja el membrete oficial unificado en las 5 páginas del expediente:
 * - Margen exterior uniforme de 14mm
 * - Fondo Carmesí Heráldico (#9B1B18)
 * - Escudo siempre a la izquierda
 * - Bloque de meta/código a la derecha
 * - Sub-banda opcional de trazabilidad del beneficiario en Págs. 2-5
 */
export function drawUnifiedLetterhead(
  doc: jsPDF,
  opts: UnifiedLetterheadOptions,
): number {
  const x = PDF_MARGIN_MM;
  const y = PDF_HEADER_Y;
  const w = PDF_CONTENT_W;
  const h = PDF_HEADER_H;

  // Barra principal carmesí
  doc.setFillColor(PDF_COLORS.brand[0], PDF_COLORS.brand[1], PDF_COLORS.brand[2]);
  doc.rect(x, y, w, h, 'F');

  // Logo siempre a la izquierda
  const logoSize = 17.5;
  const logoX = x + 3.5;
  const logoY = y + (h - logoSize) / 2;
  if (opts.logoDataUrl) {
    try {
      doc.addImage(opts.logoDataUrl, 'PNG', logoX, logoY, logoSize, logoSize, 'gsih_logo', 'FAST');
    } catch {
      // Fallback limpio si la imagen no se puede embeber en entorno headless/test
    }
  }

  // Bloque meta a la derecha con separador sutil
  const metaW = 45;
  const dividerX = x + w - metaW;
  doc.setDrawColor(235, 195, 190);
  doc.setLineWidth(0.2);
  doc.line(dividerX, y + 4.5, dividerX, y + h - 4.5);

  const metaRightX = x + w - 3.5;
  doc.setTextColor(PDF_COLORS.onBrand[0], PDF_COLORS.onBrand[1], PDF_COLORS.onBrand[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text(sanitizePdfText(opts.pageCode), metaRightX, y + 10.2, { align: 'right' });

  if (opts.pageDetail) {
    doc.setTextColor(PDF_COLORS.brandSub[0], PDF_COLORS.brandSub[1], PDF_COLORS.brandSub[2]);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.text(sanitizePdfText(opts.pageDetail), metaRightX, y + 15.2, { align: 'right' });
  }

  // Bloque central de título + subtítulo + línea de identidad
  const textX = opts.logoDataUrl ? logoX + logoSize + 4 : x + 4.5;
  const textMaxW = dividerX - textX - 4;
  const cleanTitle = sanitizePdfText(opts.title);
  const cleanSubtitle = sanitizePdfText(opts.subtitle?.trim() ?? '');
  const cleanIdentity = sanitizePdfText(GROUP_INFO.letterheadIdentityLine);

  doc.setTextColor(PDF_COLORS.onBrand[0], PDF_COLORS.onBrand[1], PDF_COLORS.onBrand[2]);
  doc.setFont('helvetica', 'bold');

  let titleSize = 13.5;
  doc.setFontSize(titleSize);
  while (titleSize > 10.2 && doc.getTextWidth(cleanTitle) > textMaxW) {
    titleSize -= 0.7;
    doc.setFontSize(titleSize);
  }
  const titleLines = doc.splitTextToSize(cleanTitle, textMaxW).slice(0, 1);

  if (cleanSubtitle) {
    doc.text(titleLines, textX, y + 8.8);
    doc.setTextColor(PDF_COLORS.brandSub[0], PDF_COLORS.brandSub[1], PDF_COLORS.brandSub[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    const subLines = doc.splitTextToSize(cleanSubtitle, textMaxW).slice(0, 1);
    doc.text(subLines, textX, y + 14.1);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.1);
    const idLines = doc.splitTextToSize(cleanIdentity, textMaxW).slice(0, 1);
    doc.text(idLines, textX, y + 18.9);
  } else {
    doc.text(titleLines, textX, y + 10.8);
    doc.setTextColor(PDF_COLORS.brandSub[0], PDF_COLORS.brandSub[1], PDF_COLORS.brandSub[2]);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    const idLines = doc.splitTextToSize(cleanIdentity, textMaxW).slice(0, 1);
    doc.text(idLines, textX, y + 16.5);
  }

  let nextY = y + h;

  // Sub-banda de trazabilidad de beneficiario (Págs. 2-5)
  if (opts.beneficiary) {
    doc.setFillColor(
      PDF_COLORS.beneficiaryBand[0],
      PDF_COLORS.beneficiaryBand[1],
      PDF_COLORS.beneficiaryBand[2],
    );
    doc.setDrawColor(PDF_COLORS.border[0], PDF_COLORS.border[1], PDF_COLORS.border[2]);
    doc.setLineWidth(0.22);
    doc.rect(x, nextY, w, PDF_BENEFICIARY_H, 'FD');

    const nombre = sanitizePdfText(opts.beneficiary.nombre.trim() || 'Sin completar en Autorización');
    const rut = sanitizePdfText(opts.beneficiary.rut.trim() || 'Pendiente');
    const unidad = sanitizePdfText(opts.beneficiary.unidad?.trim() ?? '');

    const bandTextY = nextY + 4.3;
    doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.text('Beneficiario:', x + 3, bandTextY);
    doc.setFont('helvetica', 'normal');
    const nameMaxW = w * 0.52;
    const nameLine = doc.splitTextToSize(nombre, nameMaxW).slice(0, 1);
    doc.text(nameLine, x + 21.5, bandTextY);

    const rightSummary = unidad
      ? `RUT: ${rut} · Unidad: ${unidad}`
      : `RUT: ${rut}`;
    doc.setFont('helvetica', 'bold');
    doc.text(sanitizePdfText(rightSummary), x + w - 3, bandTextY, { align: 'right' });

    nextY += PDF_BENEFICIARY_H;
  }

  doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
  return nextY;
}

/**
 * Pie de página hairline uniforme en las 5 páginas.
 */
export function drawUnifiedFooter(doc: jsPDF, pageLabel: string): void {
  const x = PDF_MARGIN_MM;
  const endX = PDF_PAGE_W - PDF_MARGIN_MM;

  doc.setDrawColor(PDF_COLORS.softBorder[0], PDF_COLORS.softBorder[1], PDF_COLORS.softBorder[2]);
  doc.setLineWidth(0.25);
  doc.line(x, PDF_FOOTER_RULE_Y, endX, PDF_FOOTER_RULE_Y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(PDF_COLORS.muted[0], PDF_COLORS.muted[1], PDF_COLORS.muted[2]);
  doc.text(sanitizePdfText(DOCUMENT_COPY.app.footerOrg), x, PDF_FOOTER_TEXT_Y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
  doc.text(sanitizePdfText(pageLabel), endX, PDF_FOOTER_TEXT_Y, { align: 'right' });
}

/**
 * Barra de sección uniforme para las tablas médicas.
 */
export function drawSectionBar(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
): void {
  drawCell(doc, x, y, w, h, title, {
    fill: PDF_COLORS.sectionHead,
    bold: true,
    align: 'center',
    fontSize: 7.8,
    minFontSize: 6.4,
    vAlign: 'middle',
    padX: 2.4,
    padY: 1,
  });
}

/**
 * Dibuja una celda tabular con sanitización WinAnsi, ajuste automático de tamaño de fuente
 * (hasta minFontSize, por defecto 6.2pt) para evitar truncamiento silencioso en textos largos,
 * y registro explícito en overflowWarnings solo si el texto aún excede la caja disponible.
 */
export function drawCell(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  opts: CellOptions = {},
): void {
  doc.setDrawColor(PDF_COLORS.border[0], PDF_COLORS.border[1], PDF_COLORS.border[2]);
  doc.setLineWidth(0.22);

  if (opts.fill) {
    doc.setFillColor(opts.fill[0], opts.fill[1], opts.fill[2]);
    doc.rect(x, y, w, h, 'FD');
  } else {
    doc.rect(x, y, w, h, 'S');
  }

  const sanitized = sanitizePdfText(text ?? '').trim();
  if (!sanitized) return;

  const baseFontSize = opts.fontSize ?? 7.8;
  const minFontSize = Math.min(baseFontSize, opts.minFontSize ?? 6.2);
  const padX = opts.padX ?? 1.8;
  const padY = opts.padY ?? 1.1;
  const usableW = Math.max(4, w - padX * 2);
  const usableH = Math.max(2.6, h - padY * 2);

  const color = opts.textColor ?? PDF_COLORS.ink;
  doc.setTextColor(color[0], color[1], color[2]);
  doc.setFont('helvetica', opts.bold ? 'bold' : 'normal');

  let chosenSize = baseFontSize;
  let lines: string[] = [];
  let lineStep = chosenSize * 0.41;

  for (let size = baseFontSize; size >= minFontSize - 0.01; size -= 0.4) {
    const candidateSize = Number(Math.max(minFontSize, size).toFixed(2));
    doc.setFontSize(candidateSize);
    const candidateLines = doc.splitTextToSize(sanitized, usableW) as string[];
    const candidateStep = candidateSize * 0.41;
    chosenSize = candidateSize;
    lines = candidateLines;
    lineStep = candidateStep;
    if (candidateLines.length * candidateStep <= usableH + 0.25) {
      break;
    }
    if (candidateSize <= minFontSize) {
      break;
    }
  }

  doc.setFontSize(chosenSize);
  const maxLines = Math.max(1, Math.floor((usableH + 0.25) / lineStep));
  let visible = lines;

  if (lines.length > maxLines) {
    visible = lines.slice(0, maxLines);
    const lastIdx = visible.length - 1;
    const rawLast = visible[lastIdx] ?? '';
    const trimmedLast = rawLast.length > 3 ? `${rawLast.slice(0, -3).trimEnd()}...` : `${rawLast}...`;
    visible[lastIdx] = trimmedLast;

    if (opts.overflowWarnings && opts.fieldLabel) {
      const warning = `El texto en "${opts.fieldLabel}" superó el espacio del recuadro impreso y fue ajustado al límite de la celda.`;
      if (!opts.overflowWarnings.includes(warning)) {
        opts.overflowWarnings.push(warning);
      }
    }
  }

  let textY: number;
  if (opts.vAlign === 'top') {
    textY = y + padY + chosenSize * 0.34;
  } else {
    const blockH = visible.length * lineStep;
    textY = y + (h - blockH) / 2 + chosenSize * 0.33;
  }

  const align = opts.align ?? 'left';
  const textX =
    align === 'center' ? x + w / 2 : align === 'right' ? x + w - padX : x + padX;

  doc.text(visible, textX, textY, {
    align,
    lineHeightFactor: 1.15,
  });

  doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
}

/**
 * Patrón único uniforme de 4 celdas Sí | [X] | No | [X] para TODAS las preguntas
 * de las 4 hojas de Ficha Médica (paridad 1:1 con web).
 */
export function drawYesNoBlock(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  value: YesNo,
): void {
  const q = w / 4;
  drawCell(doc, x, y, q, h, 'Sí', {
    fill: PDF_COLORS.labelFill,
    align: 'center',
    bold: true,
    fontSize: 7.6,
    padX: 0.6,
  });
  drawCell(doc, x + q, y, q, h, value === 'Si' ? 'X' : '', {
    align: 'center',
    bold: true,
    fontSize: 8.6,
    padX: 0.6,
  });
  drawCell(doc, x + q * 2, y, q, h, 'No', {
    fill: PDF_COLORS.labelFill,
    align: 'center',
    bold: true,
    fontSize: 7.6,
    padX: 0.6,
  });
  drawCell(doc, x + q * 3, y, q, h, value === 'No' ? 'X' : '', {
    align: 'center',
    bold: true,
    fontSize: 8.6,
    padX: 0.6,
  });
}

/**
 * Tabla de contactos de urgencia homologada de 3 columnas
 * (Nombre completo | Parentesco | Teléfono) usada en Pág. 1 y Pág. 5.
 */
export function drawEmergencyContactsTable(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  contacts: ReadonlyArray<{ nombre: string; parentesco: string; telefono: string }>,
  options: {
    includeSectionTitle?: string;
    overflowWarnings?: string[];
  } = {},
): number {
  let currentY = y;

  if (options.includeSectionTitle) {
    drawSectionBar(doc, x, currentY, w, 6, options.includeSectionTitle);
    currentY += 6;
  }

  const w1 = w * 0.45;
  const w2 = w * 0.25;
  const w3 = w - w1 - w2;
  const headH = 7.5;

  drawCell(doc, x, currentY, w1, headH, 'Nombre completo', {
    fill: PDF_COLORS.brand,
    textColor: PDF_COLORS.onBrand,
    bold: true,
    align: 'center',
    fontSize: 8.2,
  });
  drawCell(doc, x + w1, currentY, w2, headH, 'Parentesco', {
    fill: PDF_COLORS.brand,
    textColor: PDF_COLORS.onBrand,
    bold: true,
    align: 'center',
    fontSize: 8.2,
  });
  drawCell(doc, x + w1 + w2, currentY, w3, headH, 'Teléfono', {
    fill: PDF_COLORS.brand,
    textColor: PDF_COLORS.onBrand,
    bold: true,
    align: 'center',
    fontSize: 8.2,
  });
  currentY += headH;

  const rowH = 8.8;
  contacts.forEach((contact, idx) => {
    drawCell(doc, x, currentY, w1, rowH, contact.nombre, {
      fontSize: 8.6,
      minFontSize: 6.8,
      fieldLabel: `Contacto de urgencia ${idx + 1} (Nombre)`,
      overflowWarnings: options.overflowWarnings,
    });
    drawCell(doc, x + w1, currentY, w2, rowH, contact.parentesco, {
      align: 'center',
      fontSize: 8.6,
      minFontSize: 6.8,
    });
    drawCell(doc, x + w1 + w2, currentY, w3, rowH, contact.telefono, {
      align: 'center',
      fontSize: 8.6,
      minFontSize: 6.8,
    });
    currentY += rowH;
  });

  return currentY;
}

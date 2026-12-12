import { jsPDF } from 'jspdf';
import {
  buildPdfFilename,
  dataUrlToUint8Array,
  getAttachmentPageCount,
  getTotalAttachmentPages,
  rasterizeSignatureForPdf,
} from '../../domain';
import type { DocumentBundleV2, MedicalAttachment } from '../../domain';
import { renderAuthorizationPage } from './authorizationPage';
import {
  renderMedicalImageAttachmentPage,
  renderMedicalPage1,
  renderMedicalPage2,
  renderMedicalPage3,
  renderMedicalPage4,
} from './medicalPages';
import { loadLogoDataUrl } from './pdfPrimitives';
import type { PdfRenderContext, RasterizedSignature } from './pdfPrimitives';

export interface BuildPdfOptions {
  /**
   * Permite inyectar una imagen de logo explícita (o null) en entornos de prueba
   * sin realizar fetch de red.
   */
  logoDataUrl?: string | null;
  /**
   * Permite omitir la carga de red del logo cuando se requiera generación 100% offline.
   */
  skipLogoFetch?: boolean;
  /**
   * Permite inyectar una firma ya rasterizada (útil en tests sin soporte Canvas).
   */
  pdfSignature?: RasterizedSignature | null;
}

export interface BuiltBundlePdf {
  doc: jsPDF;
  /** Bytes finales listos para descargar (incluye fusión automática con pdf-lib cuando hay PDFs adjuntos) */
  pdfBytes: Uint8Array;
  filename: string;
  pageCount: number;
  overflowWarnings: string[];
}

export interface ExportBundlePdfResult {
  filename: string;
  pageCount: number;
  overflowWarnings: string[];
}

/**
 * Extrae el ancho y alto real de una imagen PNG o JPEG directamente desde sus bytes
 * (sin depender del DOM ni de canvas), con fallback seguro 3:4 si no se reconoce.
 */
function readImageDimensionsFromDataUrl(dataUrl: string): { width: number; height: number } {
  const fallback = { width: 1200, height: 1600 };
  if (!dataUrl) return fallback;

  try {
    const bytes = dataUrlToUint8Array(dataUrl);
    // PNG: firma 89 50 4E 47 0D 0A 1A 0A, IHDR width (bytes 16..19) y height (bytes 20..23)
    if (
      bytes.length >= 24 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    ) {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const width = view.getUint32(16, false);
      const height = view.getUint32(20, false);
      if (width > 0 && height > 0) return { width, height };
    }

    // JPEG: marcadores SOF0..SOF3 (0xFF 0xC0..0xC3)
    if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
      let offset = 2;
      while (offset + 9 < bytes.length) {
        if (bytes[offset] !== 0xff) {
          offset += 1;
          continue;
        }
        const marker = bytes[offset + 1];
        if (
          marker === 0xc0 ||
          marker === 0xc1 ||
          marker === 0xc2 ||
          marker === 0xc3
        ) {
          const height = (bytes[offset + 5] << 8) | bytes[offset + 6];
          const width = (bytes[offset + 7] << 8) | bytes[offset + 8];
          if (width > 0 && height > 0) return { width, height };
          break;
        }
        if (marker === 0xd8 || marker === 0xd9 || marker === 0x01) {
          offset += 2;
          continue;
        }
        const segmentLen = (bytes[offset + 2] << 8) | bytes[offset + 3];
        if (segmentLen < 2) break;
        offset += 2 + segmentLen;
      }
    }
  } catch {
    return fallback;
  }

  return fallback;
}

async function safeRasterizeSignature(
  dataUrl: string,
  override?: RasterizedSignature | null,
): Promise<RasterizedSignature | null> {
  if (override !== undefined) return override;
  if (!dataUrl || typeof Image === 'undefined' || typeof document === 'undefined') {
    return null;
  }
  try {
    return await rasterizeSignatureForPdf(dataUrl);
  } catch {
    return null;
  }
}

function createSingleImageAttachmentPdfBytes(
  bundle: DocumentBundleV2,
  ctx: PdfRenderContext,
  attachment: MedicalAttachment,
  annexNumber: number,
  totalAnnexPages: number,
  totalPages: number,
): Uint8Array {
  const tempDoc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
    compress: true,
  });
  const imageDataUrl = attachment.pageDataUrls[0] || attachment.thumbnailDataUrl || '';
  const dims = readImageDimensionsFromDataUrl(imageDataUrl);
  renderMedicalImageAttachmentPage(tempDoc, bundle, ctx, {
    imageDataUrl,
    imageWidth: dims.width,
    imageHeight: dims.height,
    label: attachment.name,
    sourceLabel: attachment.source === 'scan' ? 'Documento escaneado' : 'Imagen adjunta',
    annexNumber,
    totalAnnexPages,
    globalPageNumber: 5 + annexNumber,
    totalPages,
    addNewPage: false,
  });
  return new Uint8Array(tempDoc.output('arraybuffer'));
}

/**
 * Construye el expediente PDF completo tamaño Carta:
 * - Páginas 1-5: Autorización + Ficha Médica (4 hojas)
 * - Páginas 6+: Anexos médicos (imágenes en hojas Carta y archivos PDF fusionados automáticamente)
 */
export async function buildBundlePdfDocument(
  bundle: DocumentBundleV2,
  options: BuildPdfOptions = {},
): Promise<BuiltBundlePdf> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
    compress: true,
  });

  const logoDataUrl =
    options.logoDataUrl !== undefined
      ? options.logoDataUrl
      : options.skipLogoFetch
        ? null
        : await loadLogoDataUrl();

  const pdfSignature = await safeRasterizeSignature(
    bundle.authorization.firmaApoderadoDataUrl,
    options.pdfSignature,
  );

  const ctx: PdfRenderContext = {
    logoDataUrl,
    pdfSignature,
    overflowWarnings: [],
  };

  renderAuthorizationPage(doc, bundle, ctx);
  renderMedicalPage1(doc, bundle, ctx);
  renderMedicalPage2(doc, bundle, ctx);
  renderMedicalPage3(doc, bundle, ctx);
  renderMedicalPage4(doc, bundle, ctx);

  const attachments = bundle.medical.adjuntosMedicos ?? [];
  const totalAnnexPages = getTotalAttachmentPages(attachments);
  const totalPages = 5 + totalAnnexPages;
  const hasPdfAttachment = attachments.some(
    (item) => item.mimeType === 'application/pdf' && Boolean(item.pdfDataUrl),
  );

  const filename = buildPdfFilename(
    bundle.authorization.nombreBeneficiario || bundle.medical.nombreCompleto,
    bundle.camp,
  );

  // Caso 1: Sin archivos PDF adjuntos (0 anexos o solo imágenes JPG/PNG) -> todo en jsPDF
  if (!hasPdfAttachment) {
    let annexCounter = 0;
    for (const item of attachments) {
      annexCounter += 1;
      const imageDataUrl = item.pageDataUrls[0] || item.thumbnailDataUrl || '';
      const dims = readImageDimensionsFromDataUrl(imageDataUrl);
      renderMedicalImageAttachmentPage(doc, bundle, ctx, {
        imageDataUrl,
        imageWidth: dims.width,
        imageHeight: dims.height,
        label: item.name,
        sourceLabel: item.source === 'scan' ? 'Documento escaneado' : 'Imagen adjunta',
        annexNumber: annexCounter,
        totalAnnexPages,
        globalPageNumber: 5 + annexCounter,
        totalPages,
        addNewPage: true,
      });
    }

    const pdfBytes = new Uint8Array(doc.output('arraybuffer'));
    return {
      doc,
      pdfBytes,
      filename,
      pageCount: doc.getNumberOfPages(),
      overflowWarnings: ctx.overflowWarnings,
    };
  }

  // Caso 2: Incluye uno o más PDFs adjuntos -> fusión ordenada con pdf-lib
  const { PDFDocument } = await import('pdf-lib');
  const baseBytes = new Uint8Array(doc.output('arraybuffer'));
  const mergedPdf = await PDFDocument.load(baseBytes);

  let annexCounter = 0;
  for (const item of attachments) {
    if (item.mimeType === 'application/pdf' && item.pdfDataUrl) {
      try {
        const srcPdf = await PDFDocument.load(dataUrlToUint8Array(item.pdfDataUrl));
        const copiedPages = await mergedPdf.copyPages(srcPdf, srcPdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
        annexCounter += copiedPages.length;
      } catch {
        ctx.overflowWarnings.push(
          `No fue posible unir el PDF adjunto "${item.name}". Verifique que no esté dañado o protegido.`,
        );
        annexCounter += getAttachmentPageCount(item);
      }
    } else {
      annexCounter += 1;
      const imgPageBytes = createSingleImageAttachmentPdfBytes(
        bundle,
        ctx,
        item,
        annexCounter,
        totalAnnexPages,
        totalPages,
      );
      const imgPdf = await PDFDocument.load(imgPageBytes);
      const [copiedPage] = await mergedPdf.copyPages(imgPdf, [0]);
      if (copiedPage) {
        mergedPdf.addPage(copiedPage);
      }
    }
  }

  const finalBytes = await mergedPdf.save();
  return {
    doc,
    pdfBytes: finalBytes,
    filename,
    pageCount: mergedPdf.getPageCount(),
    overflowWarnings: ctx.overflowWarnings,
  };
}

export function triggerPdfBytesDownload(bytes: Uint8Array, filename: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const normalized = new Uint8Array(bytes.byteLength);
  normalized.set(bytes);
  const blob = new Blob([normalized], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Genera y descarga el archivo PDF combinado tamaño Carta (5 páginas base + anexos médicos).
 */
export async function exportBundleToPdf(
  bundle: DocumentBundleV2,
  options: BuildPdfOptions = {},
): Promise<ExportBundlePdfResult> {
  const built = await buildBundlePdfDocument(bundle, options);
  const hasPdfAttachment = (bundle.medical.adjuntosMedicos ?? []).some(
    (item) => item.mimeType === 'application/pdf' && Boolean(item.pdfDataUrl),
  );

  if (hasPdfAttachment) {
    triggerPdfBytesDownload(built.pdfBytes, built.filename);
  } else {
    built.doc.save(built.filename);
  }

  return {
    filename: built.filename,
    pageCount: built.pageCount,
    overflowWarnings: built.overflowWarnings,
  };
}

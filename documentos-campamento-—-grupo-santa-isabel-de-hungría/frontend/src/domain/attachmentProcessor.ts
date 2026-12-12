import type {
  MedicalAttachment,
  MedicalAttachmentMimeType,
  MedicalAttachmentSource,
} from './types';

export interface FlattenedAttachmentPage {
  attachment: MedicalAttachment;
  attachmentIndex: number;
  /** Índice base 0 dentro del archivo adjunto */
  pageIndexInAttachment: number;
  /** Número de página global dentro del expediente (empezando en 6) */
  globalPageNumber: number;
  /** Número de página anexo (1, 2, 3...) */
  annexNumber: number;
  /** Imagen renderizada de la hoja (para vista previa HTML e impresión) */
  imageDataUrl: string;
  /** Etiqueta descriptiva corta */
  label: string;
}

const MAX_PAGE_DIMENSION_PX = 1600;
const MAX_THUMB_DIMENSION_PX = 280;
const MAX_PDF_PAGES_RENDERED = 20;

export const ALLOWED_ATTACHMENT_ACCEPT = '.jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf';

export function createAttachmentId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `att-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function detectAttachmentMimeType(file: File): MedicalAttachmentMimeType | null {
  const mime = (file.type || '').toLowerCase().trim();
  if (mime === 'image/jpeg' || mime === 'image/jpg') return 'image/jpeg';
  if (mime === 'image/png') return 'image/png';
  if (mime === 'application/pdf') return 'application/pdf';

  const lowerName = (file.name || '').toLowerCase();
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.pdf')) return 'application/pdf';
  return null;
}

export function isSupportedAttachmentFile(file: File): boolean {
  return detectAttachmentMimeType(file) !== null;
}

export function getAttachmentPageCount(attachment: MedicalAttachment): number {
  const explicit = Number.isFinite(attachment.pageCount) ? Math.trunc(attachment.pageCount) : 0;
  return Math.max(1, explicit, attachment.pageDataUrls.length);
}

export function getTotalAttachmentPages(attachments: readonly MedicalAttachment[]): number {
  return attachments.reduce((sum, item) => sum + getAttachmentPageCount(item), 0);
}

/**
 * Expande los documentos adjuntos en páginas individuales (Página 6, 7, ...)
 * listas para el visor de vista previa y la pila de impresión.
 */
export function flattenAttachmentPages(
  attachments: readonly MedicalAttachment[],
  basePageCount: number = 5,
): FlattenedAttachmentPage[] {
  const pages: FlattenedAttachmentPage[] = [];
  let annexNumber = 0;

  attachments.forEach((attachment, attachmentIndex) => {
    const count = getAttachmentPageCount(attachment);
    for (let pageIdx = 0; pageIdx < count; pageIdx += 1) {
      annexNumber += 1;
      const imageDataUrl =
        attachment.pageDataUrls[pageIdx] ||
        attachment.thumbnailDataUrl ||
        '';
      const suffix = count > 1 ? ` (hoja ${pageIdx + 1}/${count})` : '';
      pages.push({
        attachment,
        attachmentIndex,
        pageIndexInAttachment: pageIdx,
        globalPageNumber: basePageCount + annexNumber,
        annexNumber,
        imageDataUrl,
        label: `${attachment.name}${suffix}`,
      });
    }
  });

  return pages;
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function arrayBufferToDataUrl(buffer: ArrayBuffer, mimeType: string): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`No se pudo leer el archivo ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo cargar la imagen seleccionada.'));
    img.src = src;
  });
}

function renderResizedCanvasDataUrl(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxDimension: number,
  outputMime: 'image/jpeg' | 'image/png',
  quality: number,
): string {
  const safeW = Math.max(1, srcWidth);
  const safeH = Math.max(1, srcHeight);
  const scale = Math.min(1, maxDimension / Math.max(safeW, safeH));
  const targetW = Math.max(1, Math.round(safeW * scale));
  const targetH = Math.max(1, Math.round(safeH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No fue posible inicializar el lienzo de imagen.');
  }

  // Fondo blanco limpio para evitar fondos negros al exportar JPEG desde PNG con transparencia
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, targetW, targetH);

  return outputMime === 'image/png'
    ? canvas.toDataURL('image/png')
    : canvas.toDataURL('image/jpeg', quality);
}

/**
 * Optimiza un data URL de imagen (proveniente de archivo o cámara) generando
 * la hoja optimizada y una miniatura ligera.
 */
export async function processImageDataUrlToAttachment(
  rawDataUrl: string,
  options: {
    name: string;
    mimeType: 'image/jpeg' | 'image/png';
    source: MedicalAttachmentSource;
  },
): Promise<MedicalAttachment> {
  let pageDataUrl = rawDataUrl;
  let thumbnailDataUrl = rawDataUrl;

  if (typeof document !== 'undefined' && typeof Image !== 'undefined') {
    try {
      const img = await loadHtmlImage(rawDataUrl);
      const naturalW = img.naturalWidth || img.width || 1200;
      const naturalH = img.naturalHeight || img.height || 1600;
      const exportMime: 'image/jpeg' | 'image/png' =
        options.mimeType === 'image/png' ? 'image/png' : 'image/jpeg';

      pageDataUrl = renderResizedCanvasDataUrl(
        img,
        naturalW,
        naturalH,
        MAX_PAGE_DIMENSION_PX,
        exportMime,
        0.84,
      );
      thumbnailDataUrl = renderResizedCanvasDataUrl(
        img,
        naturalW,
        naturalH,
        MAX_THUMB_DIMENSION_PX,
        'image/jpeg',
        0.78,
      );
    } catch {
      // Respaldo seguro en entornos sin canvas real
      pageDataUrl = rawDataUrl;
      thumbnailDataUrl = rawDataUrl;
    }
  }

  return {
    id: createAttachmentId(),
    name: options.name,
    mimeType: options.mimeType,
    source: options.source,
    createdAt: new Date().toISOString(),
    pageCount: 1,
    thumbnailDataUrl,
    pageDataUrls: [pageDataUrl],
  };
}

let pdfWorkerConfigured = false;

async function renderPdfPagesToImages(
  pdfBytes: Uint8Array,
): Promise<{ pageCount: number; pageDataUrls: string[]; thumbnailDataUrl: string }> {
  const pdfjs = await import('pdfjs-dist');
  if (!pdfWorkerConfigured) {
    try {
      const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
      if (workerModule?.default) {
        pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;
      }
    } catch {
      // Continúa si el entorno no resuelve el worker URL
    }
    pdfWorkerConfigured = true;
  }

  const loadingTask = pdfjs.getDocument({ data: pdfBytes.slice() });
  const pdfDoc = await loadingTask.promise;
  const totalPages = Math.max(1, pdfDoc.numPages);
  const pagesToRender = Math.min(totalPages, MAX_PDF_PAGES_RENDERED);

  const pageDataUrls: string[] = [];
  let thumbnailDataUrl = '';

  for (let pageNum = 1; pageNum <= pagesToRender; pageNum += 1) {
    const page = await pdfDoc.getPage(pageNum);
    const baseViewport = page.getViewport({ scale: 1 });
    const targetScale = Math.min(
      2.0,
      Math.max(1.0, 1400 / Math.max(baseViewport.width, baseViewport.height, 1)),
    );
    const viewport = page.getViewport({ scale: targetScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport,
      canvas,
    }).promise;

    pageDataUrls.push(canvas.toDataURL('image/jpeg', 0.84));

    if (pageNum === 1) {
      thumbnailDataUrl = renderResizedCanvasDataUrl(
        canvas,
        canvas.width,
        canvas.height,
        MAX_THUMB_DIMENSION_PX,
        'image/jpeg',
        0.78,
      );
    }
  }

  await loadingTask.destroy();

  return {
    pageCount: totalPages,
    pageDataUrls,
    thumbnailDataUrl,
  };
}

/**
 * Procesa un archivo PDF subido: conserva su binario original (pdfDataUrl)
 * para fusión vectorial al descargar, y renderiza sus páginas como imágenes
 * para la miniatura, la vista previa navegable y la impresión.
 */
export async function processPdfFileToAttachment(
  file: File,
  source: MedicalAttachmentSource = 'upload',
): Promise<MedicalAttachment> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const pdfDataUrl = arrayBufferToDataUrl(buffer, 'application/pdf');

  let pageCount = 1;
  let pageDataUrls: string[] = [];
  let thumbnailDataUrl = '';

  // 1. Validar integridad y contar páginas reales con pdf-lib
  try {
    const { PDFDocument } = await import('pdf-lib');
    const parsed = await PDFDocument.load(bytes, { ignoreEncryption: false });
    pageCount = Math.max(1, parsed.getPageCount());
  } catch {
    throw new Error(
      `El archivo "${file.name}" no parece ser un PDF válido o está protegido con contraseña.`,
    );
  }

  // 2. Renderizar miniaturas y páginas para vista previa / impresión
  if (typeof document !== 'undefined') {
    try {
      const rendered = await renderPdfPagesToImages(bytes);
      pageCount = rendered.pageCount;
      pageDataUrls = rendered.pageDataUrls;
      thumbnailDataUrl = rendered.thumbnailDataUrl;
    } catch {
      // Si pdfjs no puede renderizar en este entorno, conservamos el PDF para fusión al descargar
      pageDataUrls = [];
      thumbnailDataUrl = '';
    }
  }

  return {
    id: createAttachmentId(),
    name: file.name,
    mimeType: 'application/pdf',
    source,
    createdAt: new Date().toISOString(),
    pageCount,
    thumbnailDataUrl,
    pageDataUrls,
    pdfDataUrl,
  };
}

/**
 * Procesa cualquier archivo compatible (JPG, PNG o PDF) en un MedicalAttachment.
 */
export async function processAttachmentFile(
  file: File,
  source: MedicalAttachmentSource = 'upload',
): Promise<MedicalAttachment> {
  const mimeType = detectAttachmentMimeType(file);
  if (!mimeType) {
    throw new Error(
      `Formato no compatible en "${file.name}". Solo se permiten imágenes JPG, PNG o archivos PDF.`,
    );
  }

  if (mimeType === 'application/pdf') {
    return processPdfFileToAttachment(file, source);
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  return processImageDataUrlToAttachment(rawDataUrl, {
    name: file.name,
    mimeType,
    source,
  });
}

/**
 * Normaliza un array potencialmente parcial o heredado de adjuntos médicos.
 */
export function normalizeMedicalAttachments(raw: unknown): MedicalAttachment[] {
  if (!Array.isArray(raw)) return [];
  const result: MedicalAttachment[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<MedicalAttachment>;
    const mimeType = candidate.mimeType;
    if (
      mimeType !== 'image/jpeg' &&
      mimeType !== 'image/png' &&
      mimeType !== 'application/pdf'
    ) {
      continue;
    }

    const pageDataUrls = Array.isArray(candidate.pageDataUrls)
      ? candidate.pageDataUrls.filter((u): u is string => typeof u === 'string' && u.length > 0)
      : [];
    const thumbnailDataUrl =
      typeof candidate.thumbnailDataUrl === 'string' ? candidate.thumbnailDataUrl : '';
    const pdfDataUrl =
      typeof candidate.pdfDataUrl === 'string' && candidate.pdfDataUrl.length > 0
        ? candidate.pdfDataUrl
        : undefined;

    result.push({
      id: typeof candidate.id === 'string' && candidate.id.trim()
        ? candidate.id
        : createAttachmentId(),
      name: typeof candidate.name === 'string' && candidate.name.trim()
        ? candidate.name.trim()
        : 'Documento adjunto',
      mimeType,
      source: candidate.source === 'scan' ? 'scan' : 'upload',
      createdAt:
        typeof candidate.createdAt === 'string' && candidate.createdAt.trim()
          ? candidate.createdAt
          : new Date().toISOString(),
      pageCount: Math.max(
        1,
        typeof candidate.pageCount === 'number' && Number.isFinite(candidate.pageCount)
          ? Math.trunc(candidate.pageCount)
          : pageDataUrls.length || 1,
      ),
      thumbnailDataUrl,
      pageDataUrls,
      ...(pdfDataUrl ? { pdfDataUrl } : {}),
    });
  }

  return result;
}

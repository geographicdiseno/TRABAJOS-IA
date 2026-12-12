import { normalizeText, normalizeUnitCode } from './sanitize';
import type {
  DuplicateAction,
  SubmissionMetadata,
  ValidatedSubmissionPayload,
} from './types';

const MAX_CHUNK_BASE64_LEN = 3_600_000;
const MAX_SINGLE_BASE64_LEN = 5_000_000;
const MAX_PDF_SIZE_BYTES = 18_000_000;
const MAX_TOTAL_CHUNKS = 12;

export type ValidationResult =
  | { ok: true; value: ValidatedSubmissionPayload }
  | { ok: false; status: number; message: string };

export function cleanRut(raw: string): string {
  return raw.replace(/[^0-9kK]/g, '').toUpperCase().slice(0, 9);
}

export function validateRut(raw: string): boolean {
  const clean = cleanRut(raw);
  if (clean.length < 7 || clean.length > 9) return false;

  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);
  if (!/^\d+$/.test(body) || /^0+$/.test(body)) return false;

  let sum = 0;
  let multiplier = 2;
  for (let i = body.length - 1; i >= 0; i -= 1) {
    sum += Number(body[i]) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }

  const remainder = 11 - (sum % 11);
  const expected = remainder === 11 ? '0' : remainder === 10 ? 'K' : String(remainder);
  return dv === expected;
}

export function formatRut(raw: string): string {
  const clean = cleanRut(raw);
  if (clean.length <= 1) return clean;
  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${formattedBody}-${dv}`;
}

export function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 254 || /\s/.test(trimmed)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function isValidChilePhone(raw: string): boolean {
  const digitsOnly = raw.replace(/\D/g, '');
  const subscriber =
    digitsOnly.startsWith('56') && digitsOnly.length > 9
      ? digitsOnly.slice(2, 11)
      : digitsOnly;
  return subscriber.length === 9 && !/^0+$/.test(subscriber);
}

/**
 * Verifica que el Base64 recibido comience con los magic bytes "%PDF-" (0x25 0x50 0x44 0x46 0x2D).
 */
export function isValidPdfBase64(base64: string): boolean {
  if (!base64 || base64.length < 12) return false;
  try {
    const sample = base64.slice(0, 16);
    const bytes = Buffer.from(sample, 'base64');
    return (
      bytes.length >= 5 &&
      bytes[0] === 0x25 && // %
      bytes[1] === 0x50 && // P
      bytes[2] === 0x44 && // D
      bytes[3] === 0x46 && // F
      bytes[4] === 0x2d    // -
    );
  } catch {
    return false;
  }
}

function normalizeDuplicateAction(raw: unknown): DuplicateAction {
  if (raw === 'replace' || raw === 'new_version') return raw;
  return 'ask';
}

function validateMetadata(rawMeta: unknown): { ok: true; value: SubmissionMetadata } | { ok: false; message: string } {
  if (!rawMeta || typeof rawMeta !== 'object' || Array.isArray(rawMeta)) {
    return { ok: false, message: 'Faltan los metadatos del expediente.' };
  }
  const m = rawMeta as Record<string, unknown>;

  const submissionId = normalizeText(m.submissionId, 96);
  if (!/^[a-zA-Z0-9_-]{6,96}$/.test(submissionId)) {
    return { ok: false, message: 'Identificador de envío inválido.' };
  }

  const nombreApoderado = normalizeText(m.nombreApoderado, 160);
  const rutApoderado = formatRut(normalizeText(m.rutApoderado, 20));
  const correoApoderado = normalizeText(m.correoApoderado, 254).toLowerCase();
  const nombreBeneficiario = normalizeText(m.nombreBeneficiario, 160);
  const rutBeneficiario = formatRut(normalizeText(m.rutBeneficiario, 20));
  const unidad = normalizeUnitCode(m.unidad);
  const contacto1Nombre = normalizeText(m.contacto1Nombre, 140);
  const contacto1Parentesco = normalizeText(m.contacto1Parentesco, 60);
  const contacto1Telefono = normalizeText(m.contacto1Telefono, 32);
  const contacto2Nombre = normalizeText(m.contacto2Nombre, 140);
  const contacto2Parentesco = normalizeText(m.contacto2Parentesco, 60);
  const contacto2Telefono = normalizeText(m.contacto2Telefono, 32);

  if (!nombreApoderado) return { ok: false, message: 'Falta el nombre del apoderado.' };
  if (!validateRut(rutApoderado)) return { ok: false, message: 'El RUT del apoderado no es válido.' };
  if (!isValidEmail(correoApoderado)) return { ok: false, message: 'El correo del apoderado no es válido.' };
  if (!nombreBeneficiario) return { ok: false, message: 'Falta el nombre del beneficiario.' };
  if (!validateRut(rutBeneficiario)) return { ok: false, message: 'El RUT del beneficiario no es válido.' };
  if (!unidad) return { ok: false, message: 'La unidad seleccionada no es válida.' };
  if (!contacto1Nombre || !isValidChilePhone(contacto1Telefono)) {
    return { ok: false, message: 'El contacto de urgencia principal está incompleto o es inválido.' };
  }
  if (contacto2Telefono && !isValidChilePhone(contacto2Telefono)) {
    return { ok: false, message: 'El teléfono del segundo contacto de urgencia no es válido.' };
  }

  return {
    ok: true,
    value: {
      submissionId,
      campName: normalizeText(m.campName, 160) || 'Campamento Grupal',
      campYear: normalizeText(m.campYear, 8) || String(new Date().getFullYear()),
      ciudad: normalizeText(m.ciudad, 80) || 'Santiago',
      fechaTexto: normalizeText(m.fechaTexto, 40),
      nombreApoderado,
      rutApoderado,
      correoApoderado,
      nombreBeneficiario,
      rutBeneficiario,
      unidad,
      contacto1Nombre,
      contacto1Parentesco,
      contacto1Telefono,
      contacto2Nombre,
      contacto2Parentesco,
      contacto2Telefono,
      // Bandera booleana estricta: los diagnósticos detallados nunca pasan a la planilla
      alertaMedica: Boolean(m.alertaMedica),
      attachmentsCount:
        typeof m.attachmentsCount === 'number' && Number.isFinite(m.attachmentsCount)
          ? Math.max(0, Math.min(50, Math.trunc(m.attachmentsCount)))
          : 0,
      submittedAtClient: normalizeText(m.submittedAtClient, 50) || new Date().toISOString(),
    },
  };
}

export function validateSubmissionPayload(rawBody: unknown): ValidationResult {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return { ok: false, status: 400, message: 'Cuerpo de solicitud inválido.' };
  }

  const body = rawBody as Record<string, unknown>;
  const action = body.action;

  if (action === 'upload_chunk') {
    const uploadId = normalizeText(body.uploadId, 110);
    const chunkIndex = body.chunkIndex;
    const totalChunks = body.totalChunks;
    const chunkData = typeof body.chunkData === 'string' ? body.chunkData : '';

    if (!/^[a-zA-Z0-9_-]{8,110}$/.test(uploadId)) {
      return { ok: false, status: 400, message: 'Identificador de carga fragmentada inválido.' };
    }
    if (
      typeof chunkIndex !== 'number' ||
      typeof totalChunks !== 'number' ||
      !Number.isInteger(chunkIndex) ||
      !Number.isInteger(totalChunks) ||
      totalChunks < 1 ||
      totalChunks > MAX_TOTAL_CHUNKS ||
      chunkIndex < 0 ||
      chunkIndex >= totalChunks
    ) {
      return { ok: false, status: 400, message: 'Índices de fragmento inválidos.' };
    }
    if (!chunkData || chunkData.length > MAX_CHUNK_BASE64_LEN) {
      return { ok: false, status: 413, message: 'Fragmento PDF inválido o excede el tamaño máximo.' };
    }
    if (chunkIndex === 0 && !isValidPdfBase64(chunkData)) {
      return { ok: false, status: 400, message: 'El archivo fragmentado no corresponde a un PDF válido.' };
    }

    return {
      ok: true,
      value: {
        action: 'upload_chunk',
        uploadId,
        chunkIndex,
        totalChunks,
        chunkData,
      },
    };
  }

  if (action === 'submit' || action === 'finalize') {
    const metaCheck = validateMetadata(body.metadata);
    if (!metaCheck.ok) {
      return { ok: false, status: 400, message: metaCheck.message };
    }

    const rawPdf = body.pdf;
    if (!rawPdf || typeof rawPdf !== 'object' || Array.isArray(rawPdf)) {
      return { ok: false, status: 400, message: 'Faltan los datos del archivo PDF.' };
    }
    const p = rawPdf as Record<string, unknown>;
    const sizeBytes = typeof p.sizeBytes === 'number' && Number.isFinite(p.sizeBytes) ? p.sizeBytes : 0;
    const pageCount = typeof p.pageCount === 'number' && Number.isFinite(p.pageCount) ? Math.max(1, Math.trunc(p.pageCount)) : 5;
    const filename = normalizeText(p.filename, 180) || 'expediente.pdf';

    if (sizeBytes <= 0 || sizeBytes > MAX_PDF_SIZE_BYTES) {
      return { ok: false, status: 413, message: 'El archivo PDF supera el límite permitido de 18 MB.' };
    }

    const duplicateAction = normalizeDuplicateAction(body.duplicateAction);

    if (action === 'submit') {
      const base64 = typeof p.base64 === 'string' ? p.base64 : '';
      if (!base64 || base64.length > MAX_SINGLE_BASE64_LEN) {
        return { ok: false, status: 413, message: 'El PDF excede el límite por envío único.' };
      }
      if (!isValidPdfBase64(base64)) {
        return { ok: false, status: 400, message: 'El archivo enviado no tiene firma binaria PDF válida.' };
      }

      return {
        ok: true,
        value: {
          action: 'submit',
          duplicateAction,
          metadata: metaCheck.value,
          pdf: {
            filename,
            mimeType: 'application/pdf',
            pageCount,
            sizeBytes,
            base64,
          },
        },
      };
    }

    const uploadId = normalizeText(body.uploadId, 110);
    const totalChunks = body.totalChunks;
    if (
      !/^[a-zA-Z0-9_-]{8,110}$/.test(uploadId) ||
      typeof totalChunks !== 'number' ||
      !Number.isInteger(totalChunks) ||
      totalChunks < 1 ||
      totalChunks > MAX_TOTAL_CHUNKS
    ) {
      return { ok: false, status: 400, message: 'Referencia de finalización fragmentada inválida.' };
    }

    return {
      ok: true,
      value: {
        action: 'finalize',
        uploadId,
        totalChunks,
        duplicateAction,
        metadata: metaCheck.value,
        pdf: {
          filename,
          mimeType: 'application/pdf',
          pageCount,
          sizeBytes,
        },
      },
    };
  }

  return { ok: false, status: 400, message: 'Acción de envío no soportada.' };
}

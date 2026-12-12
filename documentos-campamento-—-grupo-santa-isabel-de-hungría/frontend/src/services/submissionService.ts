import { buildGuardianConfirmationMessage } from '../domain/sync';
import { normalizeEmail, hasMedicalAlert } from '../domain/validation';
import type { DocumentBundleV2 } from '../domain/types';
import { ApiClient, ApiError, apiClient } from './apiClient';
import { DuplicateSubmissionError } from './contracts';
import type {
  BuiltPdfTransfer,
  DuplicateAction,
  DuplicateSubmissionInfo,
  SubmissionReceipt,
  SubmissionService,
  SubmitBundleOptions,
} from './contracts';

const SUBMIT_TIMEOUT_MS = 60000;
const SINGLE_UPLOAD_BASE64_LIMIT = 4_200_000; // ~3.15 MB binarios (bajo el límite de 6 MB en Netlify)
const CHUNK_BASE64_SIZE = 2_800_000; // múltiplo de 4 caracteres (~2.1 MB por fragmento)
const MAX_PDF_SIZE_BYTES = 18_000_000;

export interface SubmissionMetadataPayload {
  submissionId: string;
  campName: string;
  campYear: string;
  ciudad: string;
  fechaTexto: string;
  nombreApoderado: string;
  rutApoderado: string;
  correoApoderado: string;
  nombreBeneficiario: string;
  rutBeneficiario: string;
  unidad: string;
  contacto1Nombre: string;
  contacto1Parentesco: string;
  contacto1Telefono: string;
  contacto2Nombre: string;
  contacto2Parentesco: string;
  contacto2Telefono: string;
  alertaMedica: boolean;
  attachmentsCount: number;
  submittedAtClient: string;
}

function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sub-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Codifica bytes a Base64 en bloques seguros sin desbordar la pila de llamadas.
 */
export function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

/**
 * Construye los metadatos administrativos mínimos para la planilla y el correo
 * (sin enviar detalles clínicos sensibles fuera del PDF).
 */
export function buildSubmissionMetadata(
  bundle: DocumentBundleV2,
  submissionId?: string,
): SubmissionMetadataPayload {
  const { camp, authorization: auth, medical } = bundle;
  const [c1, c2] = auth.contactosUrgencia;

  return {
    submissionId: submissionId?.trim() || bundle.submissionId?.trim() || createUuid(),
    campName: camp.nombreCampamento.trim(),
    campYear: camp.anio.trim(),
    ciudad: auth.ciudad.trim() || 'Santiago',
    fechaTexto: auth.fechaTexto.trim(),
    nombreApoderado: auth.nombreApoderado.trim(),
    rutApoderado: auth.rutApoderado.trim(),
    correoApoderado: normalizeEmail(auth.correoApoderado),
    nombreBeneficiario: auth.nombreBeneficiario.trim(),
    rutBeneficiario: auth.rutBeneficiario.trim(),
    unidad: (auth.unidadBeneficiario || medical.unidad).trim(),
    contacto1Nombre: c1.nombre.trim(),
    contacto1Parentesco: c1.parentesco.trim(),
    contacto1Telefono: c1.telefono.trim(),
    contacto2Nombre: c2.nombre.trim(),
    contacto2Parentesco: c2.parentesco.trim(),
    contacto2Telefono: c2.telefono.trim(),
    alertaMedica: hasMedicalAlert(medical),
    attachmentsCount: medical.adjuntosMedicos?.length ?? 0,
    submittedAtClient: new Date().toISOString(),
  };
}

function parseDuplicateConflict(
  error: ApiError,
  fallbackMetadata: SubmissionMetadataPayload,
): DuplicateSubmissionInfo {
  const raw =
    typeof error.payload === 'object' && error.payload !== null
      ? (error.payload as Record<string, unknown>)
      : {};
  const details =
    typeof raw.duplicate === 'object' && raw.duplicate !== null
      ? (raw.duplicate as Record<string, unknown>)
      : raw;

  return {
    message:
      typeof raw.message === 'string' && raw.message.trim()
        ? raw.message
        : `Ya existe un expediente registrado para ${fallbackMetadata.nombreBeneficiario}.`,
    beneficiaryName:
      typeof details.beneficiaryName === 'string' && details.beneficiaryName.trim()
        ? details.beneficiaryName
        : fallbackMetadata.nombreBeneficiario,
    beneficiaryRut:
      typeof details.beneficiaryRut === 'string' && details.beneficiaryRut.trim()
        ? details.beneficiaryRut
        : fallbackMetadata.rutBeneficiario,
    previousSubmittedAt:
      typeof details.previousSubmittedAt === 'string' ? details.previousSubmittedAt : undefined,
    previousFilename:
      typeof details.previousFilename === 'string' ? details.previousFilename : undefined,
    previousVersion:
      typeof details.previousVersion === 'number' ? details.previousVersion : undefined,
  };
}

export class HttpSubmissionService implements SubmissionService {
  private readonly client: ApiClient;

  constructor(client: ApiClient = apiClient) {
    this.client = client;
  }

  get enabled(): boolean {
    return this.client.enabled;
  }

  async submitPdfBundle(
    bundle: DocumentBundleV2,
    pdf: BuiltPdfTransfer,
    options: SubmitBundleOptions = {},
  ): Promise<SubmissionReceipt> {
    if (!this.client.enabled) {
      throw new ApiError(
        'El servidor de envío aún no está configurado (VITE_API_BASE_URL vacío).',
        0,
        'API_NOT_CONFIGURED',
      );
    }

    if (pdf.pdfBytes.byteLength > MAX_PDF_SIZE_BYTES) {
      throw new ApiError(
        'El expediente con sus anexos supera el máximo permitido (18 MB). Reduzca el peso de las imágenes adjuntas e intente nuevamente.',
        413,
        'PAYLOAD_TOO_LARGE',
      );
    }

    const duplicateAction: DuplicateAction = options.duplicateAction ?? 'ask';
    const submissionId = bundle.submissionId?.trim() || createUuid();
    const metadata = buildSubmissionMetadata(bundle, submissionId);
    const pdfBase64 = uint8ArrayToBase64(pdf.pdfBytes);

    try {
      let rawResponse: SubmissionReceipt;

      if (pdfBase64.length <= SINGLE_UPLOAD_BASE64_LIMIT) {
        rawResponse = await this.client.post<SubmissionReceipt>(
          '/submit',
          {
            action: 'submit',
            duplicateAction,
            metadata,
            pdf: {
              filename: pdf.filename,
              mimeType: 'application/pdf',
              pageCount: pdf.pageCount,
              sizeBytes: pdf.pdfBytes.byteLength,
              base64: pdfBase64,
            },
          },
          { timeoutMs: SUBMIT_TIMEOUT_MS, signal: options.signal },
        );
      } else {
        const uploadId = `${submissionId}-${Date.now()}`;
        const totalChunks = Math.ceil(pdfBase64.length / CHUNK_BASE64_SIZE);

        for (let idx = 0; idx < totalChunks; idx += 1) {
          const chunkData = pdfBase64.slice(
            idx * CHUNK_BASE64_SIZE,
            (idx + 1) * CHUNK_BASE64_SIZE,
          );
          await this.client.post<{ ok: true }>(
            '/submit',
            {
              action: 'upload_chunk',
              uploadId,
              chunkIndex: idx,
              totalChunks,
              chunkData,
            },
            { timeoutMs: SUBMIT_TIMEOUT_MS, signal: options.signal },
          );
        }

        rawResponse = await this.client.post<SubmissionReceipt>(
          '/submit',
          {
            action: 'finalize',
            uploadId,
            totalChunks,
            duplicateAction,
            metadata,
            pdf: {
              filename: pdf.filename,
              mimeType: 'application/pdf',
              pageCount: pdf.pageCount,
              sizeBytes: pdf.pdfBytes.byteLength,
            },
          },
          { timeoutMs: SUBMIT_TIMEOUT_MS, signal: options.signal },
        );
      }

      return {
        ...rawResponse,
        ok: true,
        submissionId: rawResponse.submissionId || metadata.submissionId,
        filename: rawResponse.filename || pdf.filename,
        confirmationMessage:
          buildGuardianConfirmationMessage(metadata.nombreBeneficiario),
        actionApplied: rawResponse.actionApplied ?? 'created',
        version: rawResponse.version ?? 1,
        submittedAt: rawResponse.submittedAt || new Date().toISOString(),
      };
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        throw new DuplicateSubmissionError(parseDuplicateConflict(error, metadata));
      }
      throw error;
    }
  }
}

export const submissionService = new HttpSubmissionService();

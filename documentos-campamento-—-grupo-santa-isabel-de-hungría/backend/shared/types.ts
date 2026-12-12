export const OFFICIAL_UNITS = [
  'MANADA',
  'GOLONDRINAS',
  'COMPAÑÍA',
  'TROPA',
  'AVANZADA',
  'CLAN',
] as const;

export type UnitCode = (typeof OFFICIAL_UNITS)[number];

export type DuplicateAction = 'ask' | 'replace' | 'new_version';

export interface SubmissionMetadata {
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
  unidad: UnitCode;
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

export interface SubmitPdfInfo {
  filename: string;
  mimeType: 'application/pdf';
  pageCount: number;
  sizeBytes: number;
  base64?: string;
}

export interface SubmitSingleRequest {
  action: 'submit';
  duplicateAction: DuplicateAction;
  metadata: SubmissionMetadata;
  pdf: SubmitPdfInfo & { base64: string };
}

export interface UploadChunkRequest {
  action: 'upload_chunk';
  uploadId: string;
  chunkIndex: number;
  totalChunks: number;
  chunkData: string;
}

export interface FinalizeUploadRequest {
  action: 'finalize';
  uploadId: string;
  totalChunks: number;
  duplicateAction: DuplicateAction;
  metadata: SubmissionMetadata;
  pdf: Omit<SubmitPdfInfo, 'base64'>;
}

export type ValidatedSubmissionPayload =
  | SubmitSingleRequest
  | UploadChunkRequest
  | FinalizeUploadRequest;

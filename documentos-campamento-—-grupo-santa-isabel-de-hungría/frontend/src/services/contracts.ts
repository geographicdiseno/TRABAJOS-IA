import type { CampDetails, DocumentBundleV2 } from '../domain/types';

export type SaveResult =
  | {
      ok: true;
      savedAt: string;
    }
  | {
      ok: false;
      reason: 'quota_exceeded' | 'storage_unavailable' | 'network_error';
      error?: unknown;
    };

export interface DocumentRepository {
  loadDraft(): Promise<DocumentBundleV2>;
  saveDraft(bundle: DocumentBundleV2): Promise<SaveResult>;
  clearDraft(): Promise<void>;
}

export interface CampConfigService {
  getActiveCamp(campSlug?: string): Promise<CampDetails>;
}

export type DuplicateAction = 'ask' | 'replace' | 'new_version';

export interface DuplicateSubmissionInfo {
  message: string;
  beneficiaryName: string;
  beneficiaryRut: string;
  previousSubmittedAt?: string;
  previousFilename?: string;
  previousVersion?: number;
}

export class DuplicateSubmissionError extends Error {
  readonly info: DuplicateSubmissionInfo;

  constructor(info: DuplicateSubmissionInfo) {
    super(info.message);
    this.name = 'DuplicateSubmissionError';
    this.info = info;
  }
}

export interface BuiltPdfTransfer {
  pdfBytes: Uint8Array;
  filename: string;
  pageCount: number;
}

export interface SubmitBundleOptions {
  duplicateAction?: DuplicateAction;
  signal?: AbortSignal;
}

export interface SubmissionReceipt {
  ok: true;
  submissionId: string;
  code?: string;
  filename: string;
  confirmationMessage: string;
  actionApplied: 'created' | 'replaced' | 'new_version';
  version: number;
  submittedAt: string;
  emailSentToGuardian?: boolean;
  unitCcCount?: number;
}

export interface SubmissionService {
  readonly enabled: boolean;
  submitPdfBundle(
    bundle: DocumentBundleV2,
    pdf: BuiltPdfTransfer,
    options?: SubmitBundleOptions,
  ): Promise<SubmissionReceipt>;
}

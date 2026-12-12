import { normalizeMedicalAttachments } from '../domain/attachmentProcessor';
import { createDefaultCampDetails, normalizeUnitName } from '../domain/constants';
import { createEmptyBundle } from '../domain/sampleBundle';
import { syncAuthorizationToMedical } from '../domain/sync';
import type {
  AuthorizationData,
  CampDetails,
  DocumentBundleV2,
  EmergencyContact,
  MedicalRecordData,
} from '../domain/types';
import type { CampConfigService, DocumentRepository, SaveResult } from './contracts';

export const STORAGE_KEY_V2 = 'gsidh_camp_documents_v2';
export const LEGACY_STORAGE_KEY_V1 = 'gsidh_camp_documents_v1';

interface RawLegacyOrV2Bundle {
  schemaVersion?: number;
  campId?: string | null;
  submissionId?: string | null;
  updatedAt?: string;
  camp?: Partial<CampDetails>;
  authorization?: Partial<AuthorizationData> & {
    contactosUrgencia?: Array<Partial<EmergencyContact>>;
  };
  medical?: Partial<MedicalRecordData> & {
    dirigenteResponsable?: unknown;
  };
  authorizationSaved?: unknown;
  medicalSaved?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isQuotaExceededError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { name?: string; code?: number };
  return (
    err.name === 'QuotaExceededError' ||
    err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    err.code === 22 ||
    err.code === 1014
  );
}

/**
 * Normaliza y migra cualquier payload v1 o v2 hacia DocumentBundleV2:
 * - Elimina campos muertos heredados (dirigenteResponsable, authorizationSaved, medicalSaved).
 * - Rellena cualquier campo faltante desde createEmptyBundle().
 * - Re-sincroniza Autorización -> Ficha Médica.
 */
export function normalizeAndMigrateBundle(raw: unknown): DocumentBundleV2 {
  const fallback = createEmptyBundle();
  if (!isRecord(raw)) return fallback;

  const parsed = raw as RawLegacyOrV2Bundle;
  const camp: CampDetails = {
    ...fallback.camp,
    ...(isRecord(parsed.camp) ? parsed.camp : {}),
  };

  const rawContacts = Array.isArray(parsed.authorization?.contactosUrgencia)
    ? parsed.authorization?.contactosUrgencia
    : [];

  const authorization: AuthorizationData = {
    ...fallback.authorization,
    ...(isRecord(parsed.authorization) ? parsed.authorization : {}),
    contactosUrgencia: [
      {
        ...fallback.authorization.contactosUrgencia[0],
        ...(isRecord(rawContacts[0]) ? rawContacts[0] : {}),
      },
      {
        ...fallback.authorization.contactosUrgencia[1],
        ...(isRecord(rawContacts[1]) ? rawContacts[1] : {}),
      },
    ],
  };

  const rawMedicalInput: Record<string, unknown> = isRecord(parsed.medical)
    ? { ...parsed.medical }
    : {};
  delete rawMedicalInput.dirigenteResponsable;

  const rawAuthUnit =
    typeof authorization.unidadBeneficiario === 'string' ? authorization.unidadBeneficiario : '';
  const legacyMedicalUnit =
    typeof rawMedicalInput.unidad === 'string' ? rawMedicalInput.unidad : '';
  const resolvedUnit = normalizeUnitName(rawAuthUnit) || normalizeUnitName(legacyMedicalUnit);

  authorization.correoApoderado =
    typeof authorization.correoApoderado === 'string'
      ? authorization.correoApoderado.trim()
      : '';
  authorization.unidadBeneficiario = resolvedUnit;

  const rawDiseases = isRecord(rawMedicalInput.enfermedades)
    ? rawMedicalInput.enfermedades
    : {};

  const mergedMedical: MedicalRecordData = {
    ...fallback.medical,
    ...(rawMedicalInput as Partial<MedicalRecordData>),
    enfermedades: {
      ...fallback.medical.enfermedades,
      ...(rawDiseases as Partial<MedicalRecordData['enfermedades']>),
    },
    adjuntosMedicos: normalizeMedicalAttachments(rawMedicalInput.adjuntosMedicos),
  };

  return {
    schemaVersion: 2,
    campId: typeof parsed.campId === 'string' ? parsed.campId : null,
    submissionId: typeof parsed.submissionId === 'string' ? parsed.submissionId : null,
    updatedAt:
      typeof parsed.updatedAt === 'string' && parsed.updatedAt.trim()
        ? parsed.updatedAt
        : fallback.updatedAt,
    camp,
    authorization,
    medical: syncAuthorizationToMedical(authorization, mergedMedical, camp.anio),
  };
}

export class LocalStorageDocumentRepository implements DocumentRepository {
  private readonly storage: Storage | null;
  private readonly keyV2: string;
  private readonly keyV1: string;

  constructor(
    storage?: Storage | null,
    keyV2: string = STORAGE_KEY_V2,
    keyV1: string = LEGACY_STORAGE_KEY_V1,
  ) {
    this.storage =
      storage !== undefined
        ? storage
        : typeof window !== 'undefined'
          ? window.localStorage
          : null;
    this.keyV2 = keyV2;
    this.keyV1 = keyV1;
  }

  loadDraftSync(): DocumentBundleV2 {
    if (!this.storage) return createEmptyBundle();

    try {
      const rawV2 = this.storage.getItem(this.keyV2);
      if (rawV2) {
        const parsed = JSON.parse(rawV2) as unknown;
        return normalizeAndMigrateBundle(parsed);
      }

      // Migración automática desde v1 sin modificar ni borrar la clave de respaldo v1
      const rawV1 = this.storage.getItem(this.keyV1);
      if (rawV1) {
        const parsedV1 = JSON.parse(rawV1) as unknown;
        const migrated = normalizeAndMigrateBundle(parsedV1);
        this.saveDraftSync(migrated);
        return migrated;
      }

      return createEmptyBundle();
    } catch {
      return createEmptyBundle();
    }
  }

  saveDraftSync(bundle: DocumentBundleV2): SaveResult {
    if (!this.storage) {
      return { ok: false, reason: 'storage_unavailable' };
    }

    const savedAt = new Date().toISOString();
    const payload: DocumentBundleV2 = {
      ...bundle,
      schemaVersion: 2,
      updatedAt: savedAt,
    };

    try {
      this.storage.setItem(this.keyV2, JSON.stringify(payload));
      return { ok: true, savedAt };
    } catch (error) {
      if (isQuotaExceededError(error) && payload.medical.adjuntosMedicos.length > 0) {
        // Los adjuntos binarios se persisten en IndexedDB; guardamos el borrador liviano en localStorage
        const lightweightPayload: DocumentBundleV2 = {
          ...payload,
          medical: {
            ...payload.medical,
            adjuntosMedicos: [],
          },
        };
        try {
          this.storage.setItem(this.keyV2, JSON.stringify(lightweightPayload));
          return { ok: true, savedAt };
        } catch (retryError) {
          if (isQuotaExceededError(retryError)) {
            return { ok: false, reason: 'quota_exceeded', error: retryError };
          }
          return { ok: false, reason: 'storage_unavailable', error: retryError };
        }
      }
      if (isQuotaExceededError(error)) {
        return { ok: false, reason: 'quota_exceeded', error };
      }
      return { ok: false, reason: 'storage_unavailable', error };
    }
  }

  clearDraftSync(): void {
    if (!this.storage) return;
    try {
      this.storage.removeItem(this.keyV2);
    } catch {
      // Sin acción si localStorage no está disponible
    }
  }

  async loadDraft(): Promise<DocumentBundleV2> {
    return this.loadDraftSync();
  }

  async saveDraft(bundle: DocumentBundleV2): Promise<SaveResult> {
    return this.saveDraftSync(bundle);
  }

  async clearDraft(): Promise<void> {
    this.clearDraftSync();
  }
}

export class LocalCampConfigService implements CampConfigService {
  async getActiveCamp(): Promise<CampDetails> {
    return createDefaultCampDetails();
  }
}

export const localStorageRepository = new LocalStorageDocumentRepository();
export const localCampConfigService = new LocalCampConfigService();

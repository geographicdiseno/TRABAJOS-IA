import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { DISEASES_REQUIRING_DETAIL } from '../domain/constants';
import { calculateAgeFromBirthDate, isEndDateOnOrAfterStartDate } from '../domain/dateCalendar';
import { createEmptyBundle, createSampleBundle } from '../domain/sampleBundle';
import { syncAuthorizationToMedical, updateCampDetailsWithSync } from '../domain/sync';
import type {
  AppStep,
  AuthorizationData,
  BeneficiarySummary,
  CampDetails,
  DiseaseKey,
  DocumentBundleV2,
  EmergencyContact,
  MedicalAttachment,
  MedicalRecordData,
  MedicalSheetId,
  SaveStatus,
  ValidationIssue,
  ValidationResult,
} from '../domain/types';
import {
  getBundleProgress,
  validateAuthorization,
  validateCampDetails,
  validateFullBundle,
  validateMedicalRecord,
} from '../domain/validation';
import type { DocumentRepository, SaveResult } from '../services/contracts';
import {
  clearDraftAttachmentsFromIndexedDb,
  loadDraftAttachmentsFromIndexedDb,
  saveDraftAttachmentsToIndexedDb,
} from '../services/attachmentStorage';
import {
  LocalStorageDocumentRepository,
  localStorageRepository,
} from '../services/localStorageRepository';

const AUTOSAVE_DEBOUNCE_MS = 400;

export interface InitializeStoreOptions {
  search?: string;
  repository?: DocumentRepository;
}

export interface LoadDemoOptions {
  /**
   * Si es true (modo ?demo=1), mantiene el borrador en memoria sin sobrescribir localStorage.
   */
  isolated?: boolean;
}

const CONDITIONAL_CLEAR_MAP: Partial<Record<keyof MedicalRecordData, string>> = {
  prevision: 'previsionOtroEspecifique',
  tieneSeguroComplementario: 'institucionConvenio',
  alergias: 'alergiasEspecifique',
  intoleranciaAlimentaria: 'intoleranciaEspecifique',
  diagnosticoSaludMental: 'diagnosticoSaludMentalEspecifique',
  altaSaludMental: 'altaSaludMentalAnio',
  controlSaludMental: 'controlSaludMentalEspecifique',
  haEstadoHospitalizado: 'hospitalizacionCausa',
  enfermedadUltimasDosSemanas: 'ultimasDosSemanasEspecifique',
  contactoInfectocontagioso: 'contactoInfectocontagiosoCual',
  viajoExtranjero: 'viajoExtranjeroPaisFecha',
  contactoViajeroExtranjero: 'contactoViajeroPais',
  viajaraAntesCampamento: 'viajaraAntesEspecifique',
  tratamientoDentalActual: 'tratamientoDentalEspecifique',
};

function parseStepFromQuery(params: URLSearchParams): AppStep {
  const autostart = (params.get('autostart') ?? '').trim().toLowerCase();
  if (autostart === 'medical') return 'medical';
  if (autostart === 'preview' || autostart === '1') return 'preview';
  return 'authorization';
}

export const useDocumentStore = defineStore('documents', () => {
  let repository: DocumentRepository = localStorageRepository;
  let saveTimer: ReturnType<typeof setTimeout> | null = null;
  let hydrationToken = 0;

  const bundle = ref<DocumentBundleV2>(createEmptyBundle());
  const step = ref<AppStep>('authorization');
  const activeMedicalSheet = ref<MedicalSheetId>(1);
  const issues = ref<ValidationIssue[]>([]);
  const saveStatus = ref<SaveStatus>('idle');
  const lastSavedAt = ref<string | null>(null);
  const isDemoMode = ref<boolean>(false);
  const focusedIssueField = ref<string | null>(null);
  const focusRequestSeq = ref<number>(0);
  const signatureBlockedCount = ref<number>(0);

  function cancelPendingSave(): void {
    if (saveTimer !== null) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
  }

  function applySaveResult(result: SaveResult): SaveResult {
    if (result.ok) {
      saveStatus.value = 'saved';
      lastSavedAt.value = result.savedAt;
    } else if (result.reason === 'quota_exceeded') {
      saveStatus.value = 'quota_error';
    } else {
      saveStatus.value = 'idle';
    }
    return result;
  }

  async function flushSave(): Promise<SaveResult> {
    cancelPendingSave();
    if (isDemoMode.value) {
      saveStatus.value = 'demo_mode';
      return { ok: true, savedAt: bundle.value.updatedAt };
    }

    if (repository instanceof LocalStorageDocumentRepository) {
      void saveDraftAttachmentsToIndexedDb(bundle.value.medical.adjuntosMedicos);
      return applySaveResult(repository.saveDraftSync(bundle.value));
    }

    const result = await repository.saveDraft(bundle.value);
    return applySaveResult(result);
  }

  function scheduleAutosave(): void {
    if (isDemoMode.value) {
      saveStatus.value = 'demo_mode';
      return;
    }

    saveStatus.value = 'saving';
    cancelPendingSave();
    saveTimer = setTimeout(() => {
      saveTimer = null;
      void flushSave();
    }, AUTOSAVE_DEBOUNCE_MS);
  }

  function touchBundleTimestamp(): void {
    bundle.value.updatedAt = new Date().toISOString();
  }

  function initialize(options: InitializeStoreOptions = {}): void {
    cancelPendingSave();
    repository = options.repository ?? localStorageRepository;

    const search =
      options.search !== undefined
        ? options.search
        : typeof window !== 'undefined'
          ? window.location.search
          : '';
    const params = new URLSearchParams(search);
    const demoRequested = params.get('demo') === '1';

    step.value = parseStepFromQuery(params);
    activeMedicalSheet.value = 1;
    issues.value = [];
    focusedIssueField.value = null;

    if (demoRequested) {
      isDemoMode.value = true;
      bundle.value = createSampleBundle();
      saveStatus.value = 'demo_mode';
      lastSavedAt.value = null;
      return;
    }

    isDemoMode.value = false;
    hydrationToken += 1;
    const activeToken = hydrationToken;

    if (repository instanceof LocalStorageDocumentRepository) {
      bundle.value = repository.loadDraftSync();
      saveStatus.value = 'saved';
      lastSavedAt.value = bundle.value.updatedAt;

      if (repository === localStorageRepository) {
        void loadDraftAttachmentsFromIndexedDb().then((storedAttachments) => {
          if (activeToken !== hydrationToken || isDemoMode.value) return;
          if (storedAttachments && storedAttachments.length > 0) {
            bundle.value.medical.adjuntosMedicos = storedAttachments;
          }
        });
      }
    } else {
      bundle.value = createEmptyBundle();
      saveStatus.value = 'idle';
      void repository.loadDraft().then((loaded) => {
        bundle.value = loaded;
        saveStatus.value = 'saved';
        lastSavedAt.value = loaded.updatedAt;
      });
    }
  }

  // Carga única inicial al instanciar el store
  initialize();

  // ==================== GETTERS ====================
  const progress = computed(() => getBundleProgress(bundle.value));

  const authIssues = computed(() =>
    issues.value.filter((issue) => issue.step === 'authorization'),
  );

  const medicalIssues = computed(() =>
    issues.value.filter((issue) => issue.step === 'medical'),
  );

  const medicalIssuesBySheet = computed<Record<MedicalSheetId, ValidationIssue[]>>(() => {
    const grouped: Record<MedicalSheetId, ValidationIssue[]> = {
      1: [],
      2: [],
      3: [],
      4: [],
    };
    for (const issue of medicalIssues.value) {
      if (issue.sheetId) {
        grouped[issue.sheetId].push(issue);
      }
    }
    return grouped;
  });

  const beneficiarySummary = computed<BeneficiarySummary>(() => ({
    nombre: bundle.value.authorization.nombreBeneficiario.trim(),
    rut: bundle.value.authorization.rutBeneficiario.trim(),
    unidad:
      bundle.value.medical.unidad.trim() ||
      bundle.value.authorization.unidadBeneficiario.trim() ||
      undefined,
  }));

  function getFieldIssue(field: string): ValidationIssue | undefined {
    return issues.value.find((item) => item.field === field);
  }

  function hasFieldIssue(field: string): boolean {
    return issues.value.some((item) => item.field === field);
  }

  // ==================== GESTIÓN GRANULAR DE ERRORES ====================
  function clearFieldIssue(field: string | string[]): void {
    const targets = Array.isArray(field) ? new Set(field) : new Set([field]);
    const next = issues.value.filter((item) => !targets.has(item.field));
    if (next.length !== issues.value.length) {
      issues.value = next;
    }
  }

  function clearStepIssues(targetStep: AppStep): void {
    issues.value = issues.value.filter((item) => item.step !== targetStep);
  }

  function jumpToIssue(issue: ValidationIssue): void {
    step.value = issue.step;
    if (issue.step === 'medical' && issue.sheetId) {
      activeMedicalSheet.value = issue.sheetId;
    }
    focusedIssueField.value = issue.field;
    focusRequestSeq.value += 1;
  }

  function signalSignatureBlocked(): void {
    signatureBlockedCount.value += 1;
    step.value = 'authorization';
    focusedIssueField.value = 'firmaApoderado';
    focusRequestSeq.value += 1;
  }

  // ==================== MUTACIONES CON SYNC AUTOMÁTICO ====================
  function updateCamp<K extends keyof CampDetails>(key: K, value: CampDetails[K]): void {
    const nextCamp = updateCampDetailsWithSync(bundle.value.camp, key, value);
    bundle.value.camp = nextCamp;
    bundle.value.medical = syncAuthorizationToMedical(
      bundle.value.authorization,
      bundle.value.medical,
      nextCamp.anio,
    );
    touchBundleTimestamp();

    clearFieldIssue(String(key));
    if (
      (key === 'fechaInicio' || key === 'fechaTermino') &&
      isEndDateOnOrAfterStartDate(nextCamp.fechaInicio, nextCamp.fechaTermino)
    ) {
      clearFieldIssue(['fechaInicio', 'fechaTermino']);
    }

    scheduleAutosave();
  }

  function replaceCamp(nextCamp: CampDetails): void {
    bundle.value.camp = { ...nextCamp };
    bundle.value.medical = syncAuthorizationToMedical(
      bundle.value.authorization,
      bundle.value.medical,
      nextCamp.anio,
    );
    touchBundleTimestamp();
    clearFieldIssue(['fechaInicio', 'fechaTermino']);
    scheduleAutosave();
  }

  function updateAuthorization<K extends keyof AuthorizationData>(
    key: K,
    value: AuthorizationData[K],
  ): void {
    bundle.value.authorization = {
      ...bundle.value.authorization,
      [key]: value,
    };
    bundle.value.medical = syncAuthorizationToMedical(
      bundle.value.authorization,
      bundle.value.medical,
      bundle.value.camp.anio,
    );
    touchBundleTimestamp();

    if (key === 'firmaApoderadoDataUrl') {
      clearFieldIssue('firmaApoderado');
    } else {
      clearFieldIssue(String(key));
    }

    scheduleAutosave();
  }

  function updateEmergencyContact(
    index: 0 | 1,
    field: keyof EmergencyContact,
    value: string,
  ): void {
    const contacts: [EmergencyContact, EmergencyContact] = [
      { ...bundle.value.authorization.contactosUrgencia[0] },
      { ...bundle.value.authorization.contactosUrgencia[1] },
    ];
    contacts[index] = {
      ...contacts[index],
      [field]: value,
    };

    bundle.value.authorization = {
      ...bundle.value.authorization,
      contactosUrgencia: contacts,
    };
    bundle.value.medical = syncAuthorizationToMedical(
      bundle.value.authorization,
      bundle.value.medical,
      bundle.value.camp.anio,
    );
    touchBundleTimestamp();

    const num = index + 1;
    if (field === 'nombre') {
      clearFieldIssue(`contactoUrgencia${num}Nombre`);
    } else if (field === 'telefono') {
      clearFieldIssue(`contactoUrgencia${num}Telefono`);
    }

    if (index === 1) {
      const c2 = contacts[1];
      const isEmpty = !c2.nombre.trim() && !c2.parentesco.trim() && !c2.telefono.trim();
      if (isEmpty) {
        clearFieldIssue(['contactoUrgencia2Nombre', 'contactoUrgencia2Telefono']);
      }
    }

    scheduleAutosave();
  }

  function updateMedical<K extends keyof MedicalRecordData>(
    key: K,
    value: MedicalRecordData[K],
  ): void {
    const nextMedical: MedicalRecordData = {
      ...bundle.value.medical,
      [key]: value,
    };

    if (key === 'fechaNacimiento') {
      nextMedical.edad = calculateAgeFromBirthDate(String(value));
    }

    bundle.value.medical = nextMedical;
    touchBundleTimestamp();

    clearFieldIssue(String(key));
    const dependentField = CONDITIONAL_CLEAR_MAP[key];
    if (dependentField) {
      if (key === 'prevision' && value !== 'Otro') {
        clearFieldIssue(dependentField);
      } else if (key !== 'prevision' && value !== 'Si') {
        clearFieldIssue(dependentField);
      }
    }

    scheduleAutosave();
  }

  function toggleDisease(key: DiseaseKey, checked?: boolean): void {
    const nextChecked = checked !== undefined ? checked : !bundle.value.medical.enfermedades[key];
    const nextDiseases = {
      ...bundle.value.medical.enfermedades,
      [key]: nextChecked,
    };

    bundle.value.medical = {
      ...bundle.value.medical,
      enfermedades: nextDiseases,
    };
    touchBundleTimestamp();

    const anyDetailRequired = (Object.keys(nextDiseases) as DiseaseKey[]).some(
      (k) => nextDiseases[k] && DISEASES_REQUIRING_DETAIL.has(k),
    );
    if (!anyDetailRequired) {
      clearFieldIssue('enfermedadesEspecifique');
    }

    scheduleAutosave();
  }

  // ==================== VALIDACIÓN Y NAVEGACIÓN ====================
  function validateStep(targetStep: 'authorization' | 'medical'): ValidationResult {
    if (targetStep === 'authorization') {
      const campRes = validateCampDetails(bundle.value.camp);
      const authRes = validateAuthorization(bundle.value.authorization);
      const stepIssues = [...campRes.issues, ...authRes.issues];
      issues.value = [
        ...issues.value.filter((item) => item.step !== 'authorization'),
        ...stepIssues,
      ];
      return { valid: stepIssues.length === 0, issues: stepIssues };
    }

    const medicalRes = validateMedicalRecord(bundle.value.medical);
    issues.value = [
      ...issues.value.filter((item) => item.step !== 'medical'),
      ...medicalRes.issues,
    ];
    return medicalRes;
  }

  function validateAll(): ValidationResult {
    const result = validateFullBundle(bundle.value);
    issues.value = result.issues;
    return result;
  }

  function setStep(nextStep: AppStep): void {
    step.value = nextStep;
  }

  function setActiveMedicalSheet(sheetId: MedicalSheetId): void {
    activeMedicalSheet.value = sheetId;
  }

  // ==================== ADJUNTOS MÉDICOS ====================
  function addMedicalAttachments(items: MedicalAttachment[]): void {
    if (items.length === 0) return;
    hydrationToken += 1;
    bundle.value.medical.adjuntosMedicos = [
      ...bundle.value.medical.adjuntosMedicos,
      ...items,
    ];
    touchBundleTimestamp();
    if (!isDemoMode.value && repository === localStorageRepository) {
      void saveDraftAttachmentsToIndexedDb(bundle.value.medical.adjuntosMedicos);
    }
    scheduleAutosave();
  }

  function removeMedicalAttachment(attachmentId: string): void {
    const next = bundle.value.medical.adjuntosMedicos.filter(
      (item) => item.id !== attachmentId,
    );
    if (next.length === bundle.value.medical.adjuntosMedicos.length) return;
    hydrationToken += 1;
    bundle.value.medical.adjuntosMedicos = next;
    touchBundleTimestamp();
    if (!isDemoMode.value && repository === localStorageRepository) {
      void saveDraftAttachmentsToIndexedDb(bundle.value.medical.adjuntosMedicos);
    }
    scheduleAutosave();
  }

  function clearMedicalAttachments(): void {
    if (bundle.value.medical.adjuntosMedicos.length === 0) return;
    hydrationToken += 1;
    bundle.value.medical.adjuntosMedicos = [];
    touchBundleTimestamp();
    if (!isDemoMode.value && repository === localStorageRepository) {
      void saveDraftAttachmentsToIndexedDb([]);
    }
    scheduleAutosave();
  }

  // ==================== DEMO Y REINICIO ====================
  function loadDemo(options: LoadDemoOptions = {}): void {
    cancelPendingSave();
    hydrationToken += 1;
    issues.value = [];
    focusedIssueField.value = null;
    bundle.value = createSampleBundle();

    if (options.isolated) {
      isDemoMode.value = true;
      saveStatus.value = 'demo_mode';
      return;
    }

    isDemoMode.value = false;
    void flushSave();
  }

  function ensureSubmissionId(): string {
    const current = bundle.value.submissionId?.trim();
    if (current) return current;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `sub-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    bundle.value.submissionId = generated;
    if (!isDemoMode.value) {
      scheduleAutosave();
    }
    return generated;
  }

  /**
   * Limpia de inmediato el borrador guardado (localStorage + IndexedDB) y los datos
   * sensibles en memoria tras un envío exitoso al backend, manteniendo la vista actual
   * hasta que el usuario decida iniciar otro expediente.
   */
  function clearSubmittedDraft(): void {
    cancelPendingSave();
    hydrationToken += 1;
    const keepDemoFlag = isDemoMode.value;
    bundle.value = createEmptyBundle();
    activeMedicalSheet.value = 1;
    issues.value = [];
    focusedIssueField.value = null;
    lastSavedAt.value = null;
    saveStatus.value = keepDemoFlag ? 'demo_mode' : 'idle';

    if (!keepDemoFlag) {
      if (repository instanceof LocalStorageDocumentRepository) {
        repository.clearDraftSync();
        if (repository === localStorageRepository) {
          void clearDraftAttachmentsFromIndexedDb();
        }
      } else {
        void repository.clearDraft();
      }
    }
  }

  function resetDraft(): void {
    cancelPendingSave();
    hydrationToken += 1;
    isDemoMode.value = false;
    bundle.value = createEmptyBundle();
    step.value = 'authorization';
    activeMedicalSheet.value = 1;
    issues.value = [];
    focusedIssueField.value = null;
    lastSavedAt.value = null;
    saveStatus.value = 'idle';

    if (repository instanceof LocalStorageDocumentRepository) {
      repository.clearDraftSync();
      if (repository === localStorageRepository) {
        void clearDraftAttachmentsFromIndexedDb();
      }
    } else {
      void repository.clearDraft();
    }
  }

  return {
    // State
    bundle,
    step,
    activeMedicalSheet,
    issues,
    saveStatus,
    lastSavedAt,
    isDemoMode,
    focusedIssueField,
    focusRequestSeq,
    signatureBlockedCount,

    // Getters
    progress,
    authIssues,
    medicalIssues,
    medicalIssuesBySheet,
    beneficiarySummary,
    getFieldIssue,
    hasFieldIssue,

    // Actions
    initialize,
    flushSave,
    clearFieldIssue,
    clearStepIssues,
    jumpToIssue,
    signalSignatureBlocked,
    updateCamp,
    replaceCamp,
    updateAuthorization,
    updateEmergencyContact,
    updateMedical,
    toggleDisease,
    addMedicalAttachments,
    removeMedicalAttachment,
    clearMedicalAttachments,
    validateStep,
    validateAll,
    setStep,
    setActiveMedicalSheet,
    loadDemo,
    resetDraft,
    ensureSubmissionId,
    clearSubmittedDraft,
  };
});

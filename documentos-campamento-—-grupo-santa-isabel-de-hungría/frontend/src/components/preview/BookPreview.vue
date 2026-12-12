<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { Component } from 'vue';
import { useBookPreview } from '../../composables/useBookPreview';
import type { PreviewPageMeta } from '../../composables/useBookPreview';
import {
  DOCUMENT_COPY,
  buildGuardianConfirmationMessage,
  flattenAttachmentPages,
  formatCampDate,
} from '../../domain';
import type { DocumentBundleV2, MedicalSheetId, ValidationIssue } from '../../domain';
import {
  ApiError,
  DuplicateSubmissionError,
  submissionService,
} from '../../services';
import type {
  DuplicateAction,
  DuplicateSubmissionInfo,
  SubmissionService,
} from '../../services';
import { buildBundlePdfDocument, triggerPdfBytesDownload } from '../../services/pdf';
import type { BuiltBundlePdf } from '../../services/pdf';
import { useDocumentStore } from '../../stores/useDocumentStore';
import AttachmentSheet from '../sheets/AttachmentSheet.vue';
import AuthorizationSheet from '../sheets/AuthorizationSheet.vue';
import LetterPaperScaler from '../sheets/LetterPaperScaler.vue';
import MedicalSheet1 from '../sheets/MedicalSheet1.vue';
import MedicalSheet2 from '../sheets/MedicalSheet2.vue';
import MedicalSheet3 from '../sheets/MedicalSheet3.vue';
import MedicalSheet4 from '../sheets/MedicalSheet4.vue';

export interface BookPreviewProps {
  /**
   * Contador incremental opcional para disparar el envío validado desde fuera.
   */
  exportTrigger?: number;
  /**
   * Servicio de envío inyectable (por defecto utiliza submissionService HTTP).
   */
  submissionClient?: SubmissionService;
}

interface SubmissionReceiptView {
  confirmationMessage: string;
  filename: string;
  guardianEmail: string;
  beneficiaryName: string;
  emailSentToGuardian: boolean;
  actionApplied: 'created' | 'replaced' | 'new_version';
  version: number;
}

const props = withDefaults(defineProps<BookPreviewProps>(), {
  exportTrigger: 0,
  submissionClient: undefined,
});

const emit = defineEmits<{
  'edit-authorization': [];
  'edit-medical': [sheetId?: MedicalSheetId];
}>();

const store = useDocumentStore();
const activeSubmissionService = computed<SubmissionService>(
  () => props.submissionClient ?? submissionService,
);

const flattenedAttachmentPages = computed(() =>
  flattenAttachmentPages(store.bundle.medical.adjuntosMedicos ?? []),
);

const extraPreviewPages = computed<PreviewPageMeta[]>(() =>
  flattenedAttachmentPages.value.map((annex, idx) => ({
    id: 5 + idx,
    pageNumber: annex.globalPageNumber,
    short: `${annex.globalPageNumber}. Anexo ${annex.annexNumber}`,
    compact: `${annex.globalPageNumber}. Anexo`,
    title: `Anexo Médico ${annex.annexNumber} · ${annex.label}`,
    step: 'medical',
    sheetId: 4,
    isAttachment: true,
  })),
);

const {
  pages,
  totalPages,
  currentPage,
  outgoingPage,
  turnDirection,
  isTurning,
  turnNonce,
  zoomMode,
  isNarrowViewport,
  prefersReducedMotion,
  canGoPrev,
  canGoNext,
  activePageMeta,
  goToPage,
  goPrev,
  goNext,
  toggleZoomMode,
  onTouchStart,
  onTouchEnd,
} = useBookPreview(extraPreviewPages);

const showCampEditor = ref(false);
const sending = ref(false);
const sendingPhase = ref<'building' | 'uploading' | null>(null);
const sendReceipt = ref<SubmissionReceiptView | null>(null);
const sendError = ref<{ message: string; isApiNotConfigured: boolean } | null>(null);
const duplicateConflict = ref<DuplicateSubmissionInfo | null>(null);
const transientBackupPdf = ref<{ bytes: Uint8Array; filename: string } | null>(null);
const lastPreparedSubmission = ref<{
  bundleSnapshot: DocumentBundleV2;
  builtPdf: BuiltBundlePdf;
} | null>(null);
const overflowWarnings = ref<string[]>([]);
const gateBlocked = ref(false);
const duplicateModalRef = ref<HTMLElement | null>(null);
const validationAlertRef = ref<HTMLElement | null>(null);

const SHEET_COMPONENTS: readonly Component[] = [
  AuthorizationSheet,
  MedicalSheet1,
  MedicalSheet2,
  MedicalSheet3,
  MedicalSheet4,
];

function getSheetComponent(index: number): Component {
  if (index >= SHEET_COMPONENTS.length) {
    return AttachmentSheet;
  }
  return SHEET_COMPONENTS[index] ?? MedicalSheet4;
}

function getSheetProps(index: number): Record<string, unknown> {
  if (index >= SHEET_COMPONENTS.length) {
    const annex = flattenedAttachmentPages.value[index - SHEET_COMPONENTS.length];
    return {
      bundle: store.bundle,
      page: annex,
      totalPages: totalPages.value,
      totalAnnexPages: flattenedAttachmentPages.value.length,
    };
  }
  return {
    bundle: store.bundle,
  };
}

function closeCampEditor(): void {
  showCampEditor.value = false;
}

function formatIssueLocation(issue: ValidationIssue): string {
  if (issue.step === 'authorization') {
    return 'Autorización';
  }
  if (issue.sheetId) {
    return `Ficha Médica · Hoja ${issue.sheetId}`;
  }
  return 'Ficha Médica';
}

function scrollValidationIntoView(): void {
  const el = validationAlertRef.value;
  if (el && typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({
      behavior: prefersReducedMotion.value ? 'auto' : 'smooth',
      block: 'nearest',
    });
  }
}

function runSendValidationGate(): boolean {
  const result = store.validateAll();
  if (!result.valid) {
    gateBlocked.value = true;
    sendError.value = null;
    overflowWarnings.value = [];
    requestAnimationFrame(() => scrollValidationIntoView());
    return false;
  }
  gateBlocked.value = false;
  return true;
}

const sendButtonLabel = computed(() => {
  if (!sending.value) return 'Enviar PDF';
  return sendingPhase.value === 'building' ? 'Generando PDF...' : 'Enviando PDF...';
});

async function executeUpload(
  bundleSnapshot: DocumentBundleV2,
  built: BuiltBundlePdf,
  duplicateAction: DuplicateAction,
): Promise<void> {
  sendingPhase.value = 'uploading';
  sendError.value = null;

  try {
    const receipt = await activeSubmissionService.value.submitPdfBundle(
      bundleSnapshot,
      {
        pdfBytes: built.pdfBytes,
        filename: built.filename,
        pageCount: built.pageCount,
      },
      { duplicateAction },
    );

    const backupFilename = receipt.filename || built.filename;
    transientBackupPdf.value = {
      bytes: built.pdfBytes,
      filename: backupFilename,
    };

    // Descarga automática de respaldo en el dispositivo del apoderado
    triggerPdfBytesDownload(built.pdfBytes, backupFilename);

    // Limpieza inmediata de almacenamiento local y datos sensibles tras envío confirmado
    store.clearSubmittedDraft();
    lastPreparedSubmission.value = null;
    duplicateConflict.value = null;

    sendReceipt.value = {
      confirmationMessage: buildGuardianConfirmationMessage(
        bundleSnapshot.authorization.nombreBeneficiario,
      ),
      filename: backupFilename,
      guardianEmail: bundleSnapshot.authorization.correoApoderado.trim(),
      beneficiaryName: bundleSnapshot.authorization.nombreBeneficiario.trim(),
      emailSentToGuardian: receipt.emailSentToGuardian !== false,
      actionApplied: receipt.actionApplied,
      version: receipt.version,
    };
  } catch (error) {
    if (error instanceof DuplicateSubmissionError) {
      duplicateConflict.value = error.info;
      return;
    }

    if (error instanceof ApiError && error.code === 'API_NOT_CONFIGURED') {
      sendError.value = {
        message:
          'El servidor de envío aún no está conectado. Puedes descargar una copia de respaldo en tu dispositivo para no perder este expediente.',
        isApiNotConfigured: true,
      };
      return;
    }

    sendError.value = {
      message:
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo enviar el archivo PDF. Verifique su conexión e intente nuevamente.',
      isApiNotConfigured: false,
    };
  }
}

async function handleSendPdf(): Promise<void> {
  if (sending.value) return;
  if (!runSendValidationGate()) return;

  store.ensureSubmissionId();
  const bundleSnapshot = JSON.parse(JSON.stringify(store.bundle)) as DocumentBundleV2;

  sending.value = true;
  sendingPhase.value = 'building';
  sendError.value = null;
  duplicateConflict.value = null;
  overflowWarnings.value = [];

  try {
    const built = await buildBundlePdfDocument(bundleSnapshot);
    overflowWarnings.value = built.overflowWarnings;
    transientBackupPdf.value = {
      bytes: built.pdfBytes,
      filename: built.filename,
    };
    lastPreparedSubmission.value = {
      bundleSnapshot,
      builtPdf: built,
    };

    await executeUpload(bundleSnapshot, built, 'ask');
  } catch {
    sendError.value = {
      message: 'No se pudo generar el archivo PDF. Intente nuevamente.',
      isApiNotConfigured: false,
    };
  } finally {
    sending.value = false;
    sendingPhase.value = null;
  }
}

async function handleDuplicateDecision(action: 'replace' | 'new_version'): Promise<void> {
  if (sending.value || !lastPreparedSubmission.value) return;
  const { bundleSnapshot, builtPdf } = lastPreparedSubmission.value;
  duplicateConflict.value = null;
  sending.value = true;

  try {
    await executeUpload(bundleSnapshot, builtPdf, action);
  } finally {
    sending.value = false;
    sendingPhase.value = null;
  }
}

function cancelDuplicateModal(): void {
  if (sending.value) return;
  duplicateConflict.value = null;
}

async function handleRetrySend(): Promise<void> {
  if (sending.value) return;
  if (!lastPreparedSubmission.value) {
    await handleSendPdf();
    return;
  }
  const { bundleSnapshot, builtPdf } = lastPreparedSubmission.value;
  sending.value = true;
  try {
    await executeUpload(bundleSnapshot, builtPdf, 'ask');
  } finally {
    sending.value = false;
    sendingPhase.value = null;
  }
}

function handleDownloadBackup(): void {
  if (!transientBackupPdf.value) return;
  triggerPdfBytesDownload(transientBackupPdf.value.bytes, transientBackupPdf.value.filename);
}

function handleStartNewSubmission(): void {
  sendReceipt.value = null;
  sendError.value = null;
  duplicateConflict.value = null;
  transientBackupPdf.value = null;
  lastPreparedSubmission.value = null;
  overflowWarnings.value = [];
  store.resetDraft();
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion.value ? 'auto' : 'smooth' });
  }
}

onBeforeUnmount(() => {
  transientBackupPdf.value = null;
  lastPreparedSubmission.value = null;
});

function handleEditCurrentPage(): void {
  const meta = activePageMeta.value;
  if (meta.step === 'authorization') {
    store.setStep('authorization');
    emit('edit-authorization');
    return;
  }
  if (meta.sheetId) {
    store.setActiveMedicalSheet(meta.sheetId);
  }
  store.setStep('medical');
  emit('edit-medical', meta.sheetId);
}

function handleJumpToIssue(issue: ValidationIssue): void {
  store.jumpToIssue(issue);
}

function handleConfirmCamp(): void {
  store.updateCamp('confirmado', true);
}

const currentEditLabel = computed(() => {
  if (activePageMeta.value.step === 'authorization') {
    return 'Editar Autorización';
  }
  if (activePageMeta.value.isAttachment) {
    return 'Editar adjuntos (Hoja 4)';
  }
  return `Editar Ficha Médica (Hoja ${activePageMeta.value.sheetId ?? 1})`;
});

const campDateRange = computed(() => {
  const start = formatCampDate(store.bundle.camp.fechaInicio) || DOCUMENT_COPY.camp.pendingLabel;
  const end = formatCampDate(store.bundle.camp.fechaTermino) || DOCUMENT_COPY.camp.pendingLabel;
  return `${start} al ${end}`;
});

const hasPendingValidation = computed(() => !store.progress.fullReady);

watch(
  () => duplicateConflict.value,
  (conflict) => {
    if (conflict) {
      requestAnimationFrame(() => duplicateModalRef.value?.focus());
    }
  },
);

watch(
  () => store.signatureBlockedCount,
  (count, prev) => {
    if (count > (prev ?? 0)) {
      runSendValidationGate();
    }
  },
);

watch(
  () => props.exportTrigger,
  (next, prev) => {
    if (next > (prev ?? 0)) {
      void handleSendPdf();
    }
  },
);

watch(
  () => store.progress.fullReady,
  (ready) => {
    if (ready && gateBlocked.value) {
      gateBlocked.value = false;
    }
  },
);

defineExpose({
  handleSendPdf,
  goToPage,
  currentPage,
});
</script>

<template>
  <section class="book-preview" aria-label="Vista previa y envío del expediente">
    <!-- Comprobante de envío confirmado (reemplaza la vista tras limpiar los datos sensibles) -->
    <div v-if="sendReceipt" class="ui-surface-sheet p-4 p-md-5 send-receipt-card" role="status">
      <div class="d-flex flex-column flex-sm-row align-items-start gap-3 mb-4">
        <div class="send-receipt-card__badge" aria-hidden="true">
          <i class="fa-solid fa-circle-check" />
        </div>
        <div>
          <h1 class="mb-2">{{ sendReceipt.confirmationMessage }}</h1>
          <p class="text-secondary text-ui-body mb-0 prose-measure">
            Se descargó una copia de respaldo en su dispositivo (<strong>{{ sendReceipt.filename }}</strong>)
            <template v-if="sendReceipt.emailSentToGuardian">
              y enviamos la confirmación junto al documento al correo
              <strong>{{ sendReceipt.guardianEmail }}</strong> (con copia a su unidad).
            </template>
            <template v-else>.</template>
          </p>
        </div>
      </div>

      <div class="ui-subtle-block mb-4 d-flex align-items-start gap-2">
        <i class="fa-solid fa-shield-halved fa-fw mt-1 flex-shrink-0 send-receipt-card__shield" aria-hidden="true" />
        <p class="text-ui-sm mb-0">
          <strong>Privacidad protegida:</strong> limpiamos automáticamente el borrador guardado en este
          navegador y los antecedentes médicos detallados permanecen resguardados únicamente dentro del
          archivo PDF enviado.
        </p>
      </div>

      <div class="d-flex flex-wrap align-items-center gap-2">
        <button
          type="button"
          class="btn btn-primary"
          @click="handleStartNewSubmission"
        >
          <i class="fa-solid fa-file-circle-plus fa-fw" aria-hidden="true" />
          <span>Completar otro expediente</span>
        </button>

        <button
          v-if="transientBackupPdf"
          type="button"
          class="btn btn-outline-secondary"
          @click="handleDownloadBackup"
        >
          <i class="fa-solid fa-file-arrow-down fa-fw" aria-hidden="true" />
          <span>Descargar respaldo nuevamente</span>
        </button>
      </div>
    </div>

    <template v-else>
    <!-- Encabezado principal (sin eyebrow kicker) -->
    <div class="row g-3 align-items-lg-end mb-4">
      <div class="col-12 col-lg-8">
        <h1 class="mb-1">Revise sus documentos y envíe el PDF</h1>
        <p class="text-secondary text-ui-body mb-0 prose-measure">
          Recorra las {{ totalPages }} hojas del expediente con los controles, las flechas del teclado o
          deslizando horizontalmente antes de enviarlo.
        </p>
      </div>

      <div class="col-12 col-lg-4">
        <div class="d-flex justify-content-lg-end">
          <button
            type="button"
            class="btn btn-primary w-100 w-sm-auto"
            :disabled="sending"
            @click="handleSendPdf"
          >
            <i
              class="fa-solid fa-fw"
              :class="sending ? 'fa-spinner fa-spin' : 'fa-paper-plane'"
              aria-hidden="true"
            />
            <span>{{ sendButtonLabel }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Gate de validación completo (bloqueo activo tras intentar enviar) -->
    <div
      v-if="gateBlocked && store.issues.length > 0"
      ref="validationAlertRef"
      role="alert"
      class="ui-alert-danger p-3 p-md-4 mb-4"
    >
      <div class="d-flex align-items-start gap-2 mb-3">
        <i class="fa-solid fa-circle-exclamation fa-fw mt-1 flex-shrink-0" aria-hidden="true" />
        <div>
          <p class="fw-semibold mb-1">
            Faltan datos obligatorios antes de enviar el expediente ({{ store.issues.length }}).
          </p>
          <p class="text-ui-sm mb-0">
            Seleccione cualquier punto pendiente para ir directamente al campo o firma que corresponde.
          </p>
        </div>
      </div>

      <ul class="validation-issue-list list-unstyled mb-0">
        <li
          v-for="(issue, idx) in store.issues"
          :key="`${issue.field}-${idx}`"
          class="validation-issue-item"
        >
          <div class="validation-issue-item__copy">
            <span class="validation-issue-item__where">{{ formatIssueLocation(issue) }}</span>
            <span class="validation-issue-item__msg">{{ issue.message }}</span>
          </div>
          <button
            type="button"
            class="btn btn-sm btn-outline-danger flex-shrink-0"
            @click="handleJumpToIssue(issue)"
          >
            <span>Completar</span>
            <i class="fa-solid fa-arrow-right fa-fw" aria-hidden="true" />
          </button>
        </li>
      </ul>
    </div>

    <!-- Aviso preventivo discreto si hay campos pendientes antes de pulsar Enviar PDF -->
    <div
      v-else-if="hasPendingValidation"
      role="status"
      class="ui-alert-warning p-3 mb-4 d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-3"
    >
      <div class="d-flex align-items-start gap-2">
        <i class="fa-solid fa-triangle-exclamation fa-fw mt-1 flex-shrink-0" aria-hidden="true" />
        <p class="text-ui-sm mb-0">
          El expediente todavía tiene datos obligatorios o la firma del apoderado pendientes.
          Al pulsar <strong>Enviar PDF</strong> le mostraremos el detalle exacto para completarlos.
        </p>
      </div>
      <button
        type="button"
        class="btn btn-sm btn-outline-secondary flex-shrink-0"
        @click="runSendValidationGate"
      >
        <i class="fa-solid fa-list-check fa-fw" aria-hidden="true" />
        <span>Ver pendientes</span>
      </button>
    </div>

    <!-- Error o estado sin conexión de envío -->
    <div
      v-if="sendError"
      role="alert"
      class="p-3 mb-4 d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3"
      :class="sendError.isApiNotConfigured ? 'ui-alert-warning' : 'ui-alert-danger'"
    >
      <div class="d-flex align-items-start gap-2">
        <i
          class="fa-solid fa-fw mt-1 flex-shrink-0"
          :class="sendError.isApiNotConfigured ? 'fa-circle-info' : 'fa-circle-exclamation'"
          aria-hidden="true"
        />
        <p class="text-ui-sm fw-medium mb-0">{{ sendError.message }}</p>
      </div>

      <div class="d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
        <button
          v-if="!sendError.isApiNotConfigured"
          type="button"
          class="btn btn-sm btn-outline-danger"
          :disabled="sending"
          @click="handleRetrySend"
        >
          <i class="fa-solid fa-rotate-right fa-fw" aria-hidden="true" />
          <span>Reintentar envío</span>
        </button>

        <button
          v-if="transientBackupPdf"
          type="button"
          class="btn btn-sm btn-outline-secondary"
          @click="handleDownloadBackup"
        >
          <i class="fa-solid fa-file-arrow-down fa-fw" aria-hidden="true" />
          <span>Descargar respaldo local</span>
        </button>
      </div>
    </div>

    <!-- Advertencias de desborde tipográfico en textos médicos extensos -->
    <div
      v-if="overflowWarnings.length > 0"
      role="status"
      class="ui-alert-warning p-3 mb-4"
    >
      <div class="d-flex align-items-start gap-2 mb-2">
        <i class="fa-solid fa-triangle-exclamation fa-fw mt-1 flex-shrink-0" aria-hidden="true" />
        <p class="text-ui-sm fw-semibold mb-0">
          Aviso sobre textos extensos en el PDF generado
        </p>
      </div>
      <ul class="text-ui-sm mb-0 ps-4">
        <li v-for="(warning, idx) in overflowWarnings" :key="idx">
          {{ warning }}
        </li>
      </ul>
    </div>

    <!-- Franja de confirmación y edición de datos del campamento -->
    <div class="ui-surface-sheet mb-4">
      <div class="camp-strip p-3 px-md-4 d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3">
        <div class="text-ui-sm">
          <div v-if="store.bundle.camp.confirmado" class="d-flex align-items-start gap-2 camp-strip__confirmed">
            <i class="fa-solid fa-circle-check fa-fw mt-1 flex-shrink-0" aria-hidden="true" />
            <span>
              <strong>Datos del campamento confirmados:</strong>
              {{ store.bundle.camp.lugarCampamento || DOCUMENT_COPY.camp.pendingLabel }} ·
              <span class="tabular-nums">{{ campDateRange }}</span>
            </span>
          </div>
          <div v-else class="d-flex align-items-start gap-2 text-secondary">
            <i class="fa-solid fa-tent fa-fw mt-1 flex-shrink-0 camp-strip__icon" aria-hidden="true" />
            <span>
              <strong class="text-dark">Datos del campamento referenciales:</strong>
              {{ store.bundle.camp.lugarCampamento || DOCUMENT_COPY.camp.pendingLabel }}
              (<span class="tabular-nums">{{ campDateRange }}</span>).
              Puede editarlos o confirmarlos antes de exportar.
            </span>
          </div>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
          <button
            v-if="!store.bundle.camp.confirmado"
            type="button"
            class="btn btn-sm btn-outline-secondary"
            @click="handleConfirmCamp"
          >
            <i class="fa-solid fa-check fa-fw" aria-hidden="true" />
            <span>Confirmar datos</span>
          </button>

          <button
            type="button"
            class="btn btn-sm btn-outline-primary"
            :aria-expanded="showCampEditor"
            @click="showCampEditor = !showCampEditor"
          >
            <i class="fa-solid fa-pen-to-square fa-fw" aria-hidden="true" />
            <span>{{ showCampEditor ? 'Cerrar editor' : 'Editar datos del campamento' }}</span>
          </button>
        </div>
      </div>

      <!-- Slot inyectado desde App.vue para CampDetailsEditor -->
      <div v-if="showCampEditor" class="camp-editor-host ui-hairline-top p-3 p-md-4">
        <slot name="camp-editor" :close="closeCampEditor" :camp="store.bundle.camp" />
      </div>
    </div>

    <!-- Escenario principal de vista previa (Hoja simple centrada) -->
    <div class="ui-surface-sheet preview-workspace">
      <!-- Barra superior de pestañas de las 5 páginas + edición rápida -->
      <div class="preview-toolbar ui-hairline-bottom px-3 px-md-4 py-3">
        <div class="d-flex flex-column flex-lg-row align-items-stretch align-items-lg-center justify-content-between gap-2">
          <nav
            aria-label="Páginas del expediente"
            class="page-tabs-scroll d-flex flex-nowrap overflow-x-auto gap-1"
          >
            <button
              v-for="page in pages"
              :key="page.id"
              type="button"
              class="page-tab-btn"
              :class="{ 'is-active': currentPage === page.id }"
              :aria-current="currentPage === page.id ? 'page' : undefined"
              @click="goToPage(page.id)"
            >
              <span class="d-none d-sm-inline">{{ page.short }}</span>
              <span class="d-inline d-sm-none">{{ page.compact }}</span>
            </button>
          </nav>

          <div class="d-flex align-items-center justify-content-between justify-content-lg-end gap-2 flex-shrink-0">
            <button
              v-if="isNarrowViewport"
              type="button"
              class="btn btn-sm btn-outline-secondary"
              :aria-pressed="zoomMode === 'readable'"
              @click="toggleZoomMode"
            >
              <i
                class="fa-solid fa-fw"
                :class="zoomMode === 'readable' ? 'fa-compress' : 'fa-magnifying-glass-plus'"
                aria-hidden="true"
              />
              <span>{{ zoomMode === 'readable' ? 'Ajustar hoja' : 'Zoom legible' }}</span>
            </button>

            <button
              type="button"
              class="btn btn-sm btn-outline-secondary"
              @click="handleEditCurrentPage"
            >
              <i class="fa-solid fa-pen-to-square fa-fw" aria-hidden="true" />
              <span>{{ currentEditLabel }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Mesa de lectura con navegación y hoja física -->
      <div class="preview-desk px-3 px-sm-4 px-lg-5 py-4">
        <!-- Controles Anterior / Indicador / Siguiente -->
        <div class="preview-nav-bar row g-2 align-items-center mb-4">
          <div class="col-6 col-sm-auto order-2 order-sm-1">
            <button
              type="button"
              class="btn btn-outline-secondary preview-nav-btn w-100"
              :disabled="!canGoPrev"
              @click="goPrev"
            >
              <i class="fa-solid fa-chevron-left fa-fw" aria-hidden="true" />
              <span class="d-none d-sm-inline">Página anterior</span>
              <span class="d-inline d-sm-none">Anterior</span>
            </button>
          </div>

          <div class="col-12 col-sm order-1 order-sm-2 text-center min-w-0">
            <p
              data-testid="book-page-indicator"
              class="preview-nav-indicator fw-semibold mb-0 tabular-nums"
            >
              Página {{ activePageMeta.pageNumber }} de {{ totalPages }}
            </p>
            <p class="preview-nav-subtitle text-ui-sm text-secondary mb-0 text-truncate">
              {{ activePageMeta.title }}
            </p>
          </div>

          <div class="col-6 col-sm-auto order-3 order-sm-3">
            <button
              type="button"
              class="btn btn-primary preview-nav-btn w-100"
              :disabled="!canGoNext"
              @click="goNext"
            >
              <span class="d-none d-sm-inline">Página siguiente</span>
              <span class="d-inline d-sm-none">Siguiente</span>
              <i class="fa-solid fa-chevron-right fa-fw" aria-hidden="true" />
            </button>
          </div>
        </div>

        <!-- Escenario 3D orgánico de Hoja Simple (sin preserve-3d en el padre base) -->
        <div
          class="dossier-stage"
          :class="{ 'is-turning': isTurning }"
          @touchstart.passive="onTouchStart"
          @touchend.passive="onTouchEnd"
        >
          <div class="dossier-frame">
            <!-- Pila física sutil de expediente detrás de la hoja activa (2 capas 3px / 6px) -->
            <div aria-hidden="true" class="dossier-stack-layer dossier-stack-layer--back" />
            <div aria-hidden="true" class="dossier-stack-layer dossier-stack-layer--mid" />

            <!-- Escenario de hojas con z-index explícito (cero Z-fighting) -->
            <div class="dossier-leaf-host">
              <!-- CASO 1: En reposo (una sola hoja nítida centrada) -->
              <div
                v-if="outgoingPage === null"
                :key="`rest-${currentPage}`"
                class="dossier-leaf dossier-leaf--rest"
              >
                <div aria-hidden="true" class="dossier-spine-shading" />
                <LetterPaperScaler :zoom-mode="zoomMode">
                  <component :is="getSheetComponent(currentPage)" v-bind="getSheetProps(currentPage)" />
                </LetterPaperScaler>
              </div>

              <!-- CASO 2: Avanzando (Ida) - nueva hoja se eleva debajo, hoja saliente gira orgánicamente -->
              <template v-else-if="turnDirection === 'next'">
                <div
                  :key="`under-next-${turnNonce}-${currentPage}`"
                  class="dossier-leaf dossier-leaf--rise-under"
                >
                  <div aria-hidden="true" class="dossier-spine-shading" />
                  <div aria-hidden="true" class="sheet-cast-shadow sheet-cast-shadow--reveal" />
                  <LetterPaperScaler :zoom-mode="zoomMode">
                    <component :is="getSheetComponent(currentPage)" v-bind="getSheetProps(currentPage)" />
                  </LetterPaperScaler>
                </div>

                <div
                  :key="`turn-out-${turnNonce}-${outgoingPage}`"
                  aria-hidden="true"
                  class="dossier-leaf dossier-leaf--overlay dossier-leaf--turn-out-next"
                >
                  <div class="sheet-fold-sheen sheet-fold-sheen--out" />
                  <LetterPaperScaler :zoom-mode="zoomMode">
                    <component :is="getSheetComponent(outgoingPage)" v-bind="getSheetProps(outgoingPage)" />
                  </LetterPaperScaler>
                </div>
              </template>

              <!-- CASO 3: Retrocediendo (Vuelta) - hoja actual se asienta debajo, anterior vuelve desde la izquierda -->
              <template v-else>
                <div
                  :key="`under-prev-${turnNonce}-${outgoingPage}`"
                  aria-hidden="true"
                  class="dossier-leaf dossier-leaf--overlay dossier-leaf--settle-under"
                >
                  <div class="sheet-cast-shadow sheet-cast-shadow--cover" />
                  <LetterPaperScaler :zoom-mode="zoomMode">
                    <component :is="getSheetComponent(outgoingPage)" v-bind="getSheetProps(outgoingPage)" />
                  </LetterPaperScaler>
                </div>

                <div
                  :key="`turn-in-${turnNonce}-${currentPage}`"
                  class="dossier-leaf dossier-leaf--turn-in-prev"
                >
                  <div aria-hidden="true" class="dossier-spine-shading" />
                  <div aria-hidden="true" class="sheet-fold-sheen sheet-fold-sheen--in" />
                  <LetterPaperScaler :zoom-mode="zoomMode">
                    <component :is="getSheetComponent(currentPage)" v-bind="getSheetProps(currentPage)" />
                  </LetterPaperScaler>
                </div>
              </template>
            </div>
          </div>
        </div>

        <!-- Puntos inferiores con objetivo táctil accesible de 44x44px -->
        <div
          class="preview-dots d-flex align-items-center justify-content-center mt-4"
          role="navigation"
          aria-label="Selección rápida de página"
        >
          <button
            v-for="page in pages"
            :key="page.id"
            type="button"
            class="preview-dot-btn"
            :class="{ 'is-active': currentPage === page.id }"
            :aria-label="`Ir a página ${page.pageNumber}: ${page.title}`"
            :aria-current="currentPage === page.id ? 'page' : undefined"
            @click="goToPage(page.id)"
          >
            <span class="preview-dot-pill" aria-hidden="true" />
          </button>
        </div>

        <p
          v-if="isNarrowViewport && zoomMode === 'readable'"
          class="text-center text-ui-sm text-secondary mt-2 mb-0"
        >
          Deslice lateralmente la hoja para leer los detalles. Pulse <strong>Ajustar hoja</strong>
          para reactivar el paso de página por gesto.
        </p>
      </div>
    </div>
    </template>

    <!-- Diálogo de confirmación cuando el RUT del beneficiario ya tiene un expediente enviado -->
    <div
      v-if="duplicateConflict"
      ref="duplicateModalRef"
      tabindex="-1"
      class="duplicate-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="duplicate-modal-title"
      @keydown.esc="cancelDuplicateModal"
    >
      <div class="duplicate-modal-card">
        <div class="d-flex align-items-start justify-content-between gap-3 mb-3">
          <div class="d-flex align-items-start gap-2">
            <i class="fa-solid fa-file-circle-question fa-fw mt-1 duplicate-modal-card__icon" aria-hidden="true" />
            <h2 id="duplicate-modal-title" class="mb-0">
              Ya existe un documento para este RUT
            </h2>
          </div>
          <button
            type="button"
            class="duplicate-modal-close"
            aria-label="Cerrar ventana"
            :disabled="sending"
            @click="cancelDuplicateModal"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>

        <p class="text-ui-body text-secondary mb-3">
          Ya registramos un expediente para
          <strong class="text-dark">{{ duplicateConflict.beneficiaryName }}</strong>
          (<span class="tabular-nums">{{ duplicateConflict.beneficiaryRut }}</span>)<template v-if="duplicateConflict.previousSubmittedAt">
            el {{ duplicateConflict.previousSubmittedAt }}</template>.
          ¿Cómo desea proceder?
        </p>

        <div class="ui-subtle-block mb-4 text-ui-sm text-secondary">
          <p class="mb-1">
            <strong>Reemplazar el archivo anterior:</strong> deja vigente este nuevo PDF y retira el anterior de la carpeta activa.
          </p>
          <p class="mb-0">
            <strong>Guardar como nueva versión:</strong> conserva el envío anterior y guarda este como versión actualizada.
          </p>
        </div>

        <div class="d-flex flex-column flex-sm-row justify-content-end gap-2">
          <button
            type="button"
            class="btn btn-outline-secondary"
            :disabled="sending"
            @click="cancelDuplicateModal"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-outline-primary"
            :disabled="sending"
            @click="handleDuplicateDecision('new_version')"
          >
            <i class="fa-solid fa-code-branch fa-fw" aria-hidden="true" />
            <span>Guardar como nueva versión</span>
          </button>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="sending"
            @click="handleDuplicateDecision('replace')"
          >
            <i class="fa-solid fa-arrows-rotate fa-fw" aria-hidden="true" />
            <span>Reemplazar archivo anterior</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.send-receipt-card__badge {
  width: 48px;
  height: 48px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background-color: var(--state-success-bg);
  color: var(--state-success);
  font-size: 1.5rem;
  flex-shrink: 0;
}

.send-receipt-card__shield {
  color: var(--brand-primary);
}

.duplicate-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1060;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background-color: rgba(22, 25, 29, 0.56);
}

.duplicate-modal-card {
  width: 100%;
  max-width: 560px;
  padding: 1.5rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-popover);
}

.duplicate-modal-card__icon {
  color: var(--brand-primary);
  font-size: 1.25rem;
}

.duplicate-modal-close {
  width: 36px;
  height: 36px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition:
    background-color var(--duration-fast) var(--ease-ui),
    color var(--duration-fast) var(--ease-ui),
    transform var(--duration-fast) var(--ease-ui);
}

.duplicate-modal-close:hover:not(:disabled) {
  background-color: var(--bg-subtle);
  color: var(--text-primary);
}

.duplicate-modal-close:active:not(:disabled) {
  transform: scale(0.98);
}

.validation-issue-list {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.validation-issue-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.625rem 1rem;
  padding-top: 0.625rem;
  border-top: 1px solid color-mix(in srgb, var(--state-danger) 20%, transparent);
}

.validation-issue-item__copy {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  flex: 1 1 240px;
}

.validation-issue-item__where {
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--state-danger);
}

.validation-issue-item__msg {
  font-size: var(--text-sm);
  color: var(--text-primary);
}

.camp-strip__confirmed {
  color: var(--state-success);
}

.camp-strip__icon {
  color: var(--brand-primary);
}

.camp-editor-host {
  background-color: var(--bg-subtle);
}

.preview-toolbar {
  background-color: var(--bg-surface);
}

.page-tabs-scroll {
  scrollbar-width: thin;
  padding-bottom: 2px;
}

.page-tab-btn {
  flex: 0 0 auto;
  min-height: 40px;
  padding: 0.4375rem 0.875rem;
  border-radius: var(--radius-md);
  border: 1px solid transparent;
  background-color: transparent;
  color: var(--text-secondary);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition:
    color var(--duration-fast) var(--ease-ui),
    background-color var(--duration-fast) var(--ease-ui),
    border-color var(--duration-fast) var(--ease-ui),
    transform var(--duration-fast) var(--ease-ui);
}

.page-tab-btn:hover:not(.is-active) {
  background-color: var(--bg-subtle);
  color: var(--text-primary);
}

.page-tab-btn:active {
  transform: scale(0.98);
}

.page-tab-btn.is-active {
  background-color: var(--brand-primary);
  border-color: var(--brand-primary);
  color: var(--brand-on-primary);
}

.preview-desk {
  background-color: #E7EAEE;
}

.preview-nav-bar {
  max-width: 820px;
  margin-inline: auto;
}

.preview-nav-btn {
  min-height: 44px;
}

.preview-nav-indicator {
  font-family: var(--font-display);
  font-size: var(--text-body);
  color: var(--text-primary);
}

.preview-nav-subtitle {
  max-width: 100%;
}

/* ==========================================================================
   Escenario físico 3D de Hoja Simple (Ida y Vuelta orgánicos)
   - perspective: 1800px SOLO en el escenario padre
   - SIN transform-style: preserve-3d en el contenedor padre (cero Z-fighting)
   ========================================================================== */
.dossier-stage {
  perspective: 1800px;
  display: flex;
  justify-content: center;
  padding-bottom: 10px;
  overflow-x: clip;
}

.dossier-frame {
  position: relative;
  width: 100%;
  max-width: 794px;
}

/* Pila de papel sutil detrás de la hoja activa (2 capas 3px / 6px) */
.dossier-stack-layer {
  position: absolute;
  inset: 0;
  border-radius: 3px;
  border: 1px solid #D2D7DF;
  pointer-events: none;
}

.dossier-stack-layer--mid {
  z-index: 2;
  background-color: #FBFBFC;
  transform: translate(3px, 3px);
  box-shadow: 0 2px 6px rgba(22, 25, 29, 0.05);
}

.dossier-stack-layer--back {
  z-index: 1;
  background-color: #F4F6F9;
  transform: translate(6px, 6px);
  box-shadow: 0 8px 22px rgba(22, 25, 29, 0.08);
}

.dossier-leaf-host {
  position: relative;
  width: 100%;
}

.dossier-leaf {
  position: relative;
  width: 100%;
  border-radius: 3px;
  overflow: hidden;
  background-color: #FFFFFF;
  box-shadow: var(--shadow-sheet);
  backface-visibility: hidden;
}

.dossier-leaf--rest {
  z-index: 20;
}

.dossier-leaf--overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

/* Sombra sutil de lomo izquierdo para lectura natural de expediente */
.dossier-spine-shading {
  position: absolute;
  inset: 0 auto 0 0;
  width: 24px;
  z-index: 6;
  pointer-events: none;
  background: linear-gradient(
    90deg,
    rgba(22, 25, 29, 0.07) 0%,
    rgba(22, 25, 29, 0.02) 48%,
    transparent 100%
  );
}

/* IDA: nueva hoja debajo elevándose suavemente (scale 0.986 -> 1) */
.dossier-leaf--rise-under {
  z-index: 10;
  transform-origin: center center;
  animation: sheetRiseUnder 620ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

/* IDA: hoja saliente se eleva, inclina esquina y gira orgánicamente desde el borde izquierdo */
.dossier-leaf--turn-out-next {
  z-index: 30;
  transform-origin: 0% 50%;
  will-change: transform, opacity;
  animation: leafTurnOutNext 620ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

/* VUELTA: hoja actual se asienta suavemente al fondo (scale 1 -> 0.986) */
.dossier-leaf--settle-under {
  z-index: 10;
  transform-origin: center center;
  animation: sheetSettleUnder 620ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

/* VUELTA: hoja anterior regresa físicamente desde la izquierda y aterriza amortiguada */
.dossier-leaf--turn-in-prev {
  z-index: 30;
  transform-origin: 0% 50%;
  will-change: transform, opacity;
  animation: leafTurnInPrev 620ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

/* Sombra proyectada sobre la hoja inferior */
.sheet-cast-shadow {
  position: absolute;
  inset: 0;
  z-index: 8;
  pointer-events: none;
}

.sheet-cast-shadow--reveal {
  background: linear-gradient(
    90deg,
    rgba(22, 25, 29, 0.24) 0%,
    rgba(22, 25, 29, 0.1) 42%,
    transparent 82%
  );
  animation: castShadowReveal 620ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.sheet-cast-shadow--cover {
  background: linear-gradient(
    90deg,
    rgba(22, 25, 29, 0.22) 0%,
    rgba(22, 25, 29, 0.08) 46%,
    transparent 84%
  );
  animation: castShadowCover 620ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

/* Gradiente dinámico de luz y pliegue deslizándose sobre la hoja en giro */
.sheet-fold-sheen {
  position: absolute;
  inset: 0;
  z-index: 12;
  pointer-events: none;
}

.sheet-fold-sheen--out {
  background: linear-gradient(
    96deg,
    rgba(22, 25, 29, 0.2) 0%,
    rgba(255, 255, 255, 0.34) 30%,
    rgba(22, 25, 29, 0.14) 56%,
    transparent 82%
  );
  animation: foldSheenOut 620ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.sheet-fold-sheen--in {
  background: linear-gradient(
    84deg,
    rgba(22, 25, 29, 0.18) 0%,
    rgba(255, 255, 255, 0.32) 34%,
    rgba(22, 25, 29, 0.12) 60%,
    transparent 85%
  );
  animation: foldSheenIn 620ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

@keyframes sheetRiseUnder {
  0% {
    transform: scale(0.986);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes sheetSettleUnder {
  0% {
    transform: scale(1);
    opacity: 1;
  }
  100% {
    transform: scale(0.986);
    opacity: 0.94;
  }
}

@keyframes leafTurnOutNext {
  0% {
    transform: translate3d(0, 0, 0) rotateY(0deg) rotateZ(0deg) scale(1);
    opacity: 1;
    box-shadow: 0 4px 16px rgba(22, 25, 29, 0.08);
  }
  18% {
    transform: translate3d(-2px, -4px, 0) rotateY(-12deg) rotateZ(-1.3deg) scale(1.008);
    opacity: 1;
    box-shadow: 12px 14px 32px rgba(22, 25, 29, 0.16);
  }
  56% {
    transform: translate3d(-15px, -2px, 0) rotateY(-64deg) rotateZ(-0.9deg) scale(0.996);
    opacity: 0.94;
    box-shadow: 24px 18px 40px rgba(22, 25, 29, 0.22);
  }
  84% {
    transform: translate3d(-22px, 0, 0) rotateY(-96deg) rotateZ(-0.3deg) scale(0.984);
    opacity: 0.34;
  }
  100% {
    transform: translate3d(-24px, 0, 0) rotateY(-106deg) rotateZ(0deg) scale(0.98);
    opacity: 0;
  }
}

@keyframes leafTurnInPrev {
  0% {
    transform: translate3d(-22px, -2px, 0) rotateY(-102deg) rotateZ(-1.2deg) scale(0.986);
    opacity: 0;
  }
  20% {
    transform: translate3d(-16px, -4px, 0) rotateY(-72deg) rotateZ(-1.2deg) scale(1.004);
    opacity: 0.82;
    box-shadow: 22px 16px 38px rgba(22, 25, 29, 0.2);
  }
  58% {
    transform: translate3d(-5px, -3px, 0) rotateY(-22deg) rotateZ(-0.55deg) scale(1.007);
    opacity: 1;
    box-shadow: 10px 12px 28px rgba(22, 25, 29, 0.14);
  }
  85% {
    transform: translate3d(-1px, -0.5px, 0) rotateY(-3deg) rotateZ(-0.1deg) scale(1.002);
    opacity: 1;
  }
  100% {
    transform: translate3d(0, 0, 0) rotateY(0deg) rotateZ(0deg) scale(1);
    opacity: 1;
    box-shadow: var(--shadow-sheet);
  }
}

@keyframes castShadowReveal {
  0% {
    opacity: 0.92;
    transform: translateX(0);
  }
  100% {
    opacity: 0;
    transform: translateX(-18%);
  }
}

@keyframes castShadowCover {
  0% {
    opacity: 0;
    transform: translateX(-16%);
  }
  100% {
    opacity: 0.85;
    transform: translateX(0);
  }
}

@keyframes foldSheenOut {
  0% {
    opacity: 0;
    transform: translateX(26%);
  }
  30% {
    opacity: 0.9;
    transform: translateX(4%);
  }
  100% {
    opacity: 0;
    transform: translateX(-34%);
  }
}

@keyframes foldSheenIn {
  0% {
    opacity: 0.25;
    transform: translateX(-32%);
  }
  42% {
    opacity: 0.85;
    transform: translateX(2%);
  }
  100% {
    opacity: 0;
    transform: translateX(28%);
  }
}

/* Dots inferiores con objetivos táctiles accesibles de 44x44px */
.preview-dots {
  gap: 0.125rem;
}

.preview-dot-btn {
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 999px;
  transition: background-color var(--duration-fast) var(--ease-ui);
}

.preview-dot-btn:hover {
  background-color: rgba(22, 25, 29, 0.06);
}

.preview-dot-pill {
  display: block;
  height: 10px;
  width: 10px;
  border-radius: 999px;
  background-color: #A8B1BE;
  transition:
    width 180ms var(--ease-ui),
    background-color 180ms var(--ease-ui);
}

.preview-dot-btn:hover .preview-dot-pill {
  background-color: color-mix(in srgb, var(--brand-primary) 65%, #A8B1BE);
}

.preview-dot-btn.is-active .preview-dot-pill {
  width: 28px;
  background-color: var(--brand-primary);
}

/* Degradación accesible a cross-fade suave de 180ms para movimiento reducido */
@media (prefers-reduced-motion: reduce) {
  .dossier-leaf--rise-under,
  .dossier-leaf--settle-under,
  .dossier-leaf--turn-out-next,
  .dossier-leaf--turn-in-prev {
    transform: none !important;
    animation-duration: 180ms !important;
    animation-timing-function: ease-out !important;
  }

  .dossier-leaf--rise-under,
  .dossier-leaf--turn-in-prev {
    animation-name: reducedFadeIn !important;
  }

  .dossier-leaf--turn-out-next,
  .dossier-leaf--settle-under {
    animation-name: reducedFadeOut !important;
  }

  .sheet-cast-shadow,
  .sheet-fold-sheen {
    display: none !important;
  }
}

@keyframes reducedFadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes reducedFadeOut {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}
</style>

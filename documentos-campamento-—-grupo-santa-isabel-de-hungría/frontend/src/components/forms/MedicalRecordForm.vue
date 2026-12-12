<script setup lang="ts">
import { computed, nextTick, watch } from 'vue';
import { DOCUMENT_COPY } from '../../domain/documentCopy';
import type { MedicalSheetId, ValidationIssue } from '../../domain/types';
import { useDocumentStore } from '../../stores/useDocumentStore';
import DocumentFormShell from '../shared/DocumentFormShell.vue';
import FormActionBar from '../shared/FormActionBar.vue';
import MedicalFormSheet1 from './MedicalFormSheet1.vue';
import MedicalFormSheet2 from './MedicalFormSheet2.vue';
import MedicalFormSheet3 from './MedicalFormSheet3.vue';
import MedicalFormSheet4 from './MedicalFormSheet4.vue';

const emit = defineEmits<{
  saved: [];
}>();

const store = useDocumentStore();

const SHEET_TABS: ReadonlyArray<{
  id: MedicalSheetId;
  title: string;
  subtitle: string;
}> = [
  { id: 1, title: 'Hoja 1', subtitle: 'Personales y médicos' },
  { id: 2, title: 'Hoja 2', subtitle: 'Hospitaliz. y enfermedades' },
  { id: 3, title: 'Hoja 3', subtitle: 'Viajes, dental y vacunas' },
  { id: 4, title: 'Hoja 4', subtitle: 'Declaración y cierre' },
];

const activeSheet = computed(() => store.activeMedicalSheet);
const letterheadPageCode = computed(() =>
  DOCUMENT_COPY.letterhead.medicalCode(activeSheet.value),
);
const letterheadSubtitle = computed(
  () => DOCUMENT_COPY.medical.sheetTitles[activeSheet.value],
);
const letterheadPageDetail = computed(() => `Hoja ${activeSheet.value} de 4`);

function selectSheet(sheetId: MedicalSheetId): void {
  store.setActiveMedicalSheet(sheetId);
}

function focusFieldInActiveSheet(field: string): void {
  void nextTick(() => {
    if (typeof document === 'undefined') return;
    const container = document.querySelector<HTMLElement>(`[data-field="${field}"]`);
    if (!container) return;

    container.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const focusable = container.matches('input, select, textarea, button')
      ? container
      : container.querySelector<HTMLElement>('input, select, textarea, button');
    focusable?.focus({ preventScroll: true });
  });
}

watch(
  () => store.focusRequestSeq,
  () => {
    if (store.step !== 'medical' || !store.focusedIssueField) return;
    const matchingIssue = store.medicalIssues.find(
      (issue) => issue.field === store.focusedIssueField,
    );
    if (matchingIssue?.sheetId && matchingIssue.sheetId !== store.activeMedicalSheet) {
      store.setActiveMedicalSheet(matchingIssue.sheetId);
    }
    focusFieldInActiveSheet(store.focusedIssueField);
  },
);

function handleSelectIssue(issue: ValidationIssue): void {
  store.jumpToIssue(issue);
}

function handleSecondaryAction(): void {
  if (activeSheet.value > 1) {
    store.setActiveMedicalSheet((activeSheet.value - 1) as MedicalSheetId);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  } else {
    store.setStep('authorization');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}

function handleNextSheet(): void {
  if (activeSheet.value < 4) {
    store.setActiveMedicalSheet((activeSheet.value + 1) as MedicalSheetId);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}

function handleSubmit(): void {
  if (activeSheet.value < 4) {
    handleNextSheet();
    return;
  }

  const result = store.validateStep('medical');
  if (!result.valid) {
    if (result.issues[0]) {
      store.jumpToIssue(result.issues[0]);
    }
    return;
  }

  store.setStep('preview');
  emit('saved');
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
</script>

<template>
  <DocumentFormShell
    title="Ficha médica oficial"
    description="Complete las 4 hojas médicas. Los datos del beneficiario, contactos de emergencia y firma de la Autorización se incorporan automáticamente."
    :letterhead-title="DOCUMENT_COPY.letterhead.medicalTitle"
    :letterhead-subtitle="letterheadSubtitle"
    :letterhead-page-code="letterheadPageCode"
    :letterhead-page-detail="letterheadPageDetail"
    :beneficiary-summary="store.beneficiarySummary"
    :issues="store.medicalIssues"
    issues-heading="Revise los campos obligatorios o condicionales de la Ficha Médica:"
    @submit="handleSubmit"
    @select-issue="handleSelectIssue"
  >
    <template #before-card>
      <!-- Navegación segmentada de las 4 hojas (row g-2, col-6 col-lg-3) -->
      <div
        role="tablist"
        aria-label="Hojas de la Ficha Médica"
        class="med-tabs ui-subtle-block p-2"
      >
        <div class="row g-2">
          <div
            v-for="tab in SHEET_TABS"
            :key="tab.id"
            class="col-6 col-lg-3"
          >
            <button
              type="button"
              role="tab"
              class="med-tabs__btn w-100"
              :class="{
                'is-active': activeSheet === tab.id,
                'has-errors': store.medicalIssuesBySheet[tab.id].length > 0,
              }"
              :aria-selected="activeSheet === tab.id"
              @click="selectSheet(tab.id)"
            >
              <div class="d-flex align-items-center justify-content-between gap-2">
                <span class="med-tabs__title">{{ tab.title }}</span>
                <span
                  v-if="store.medicalIssuesBySheet[tab.id].length > 0"
                  class="med-tabs__error tabular-nums"
                  :aria-label="`${store.medicalIssuesBySheet[tab.id].length} campos pendientes en ${tab.title}`"
                >
                  <i class="fa-solid fa-circle-exclamation fa-fw" aria-hidden="true" />
                  <span>{{ store.medicalIssuesBySheet[tab.id].length }}</span>
                </span>
              </div>
              <span class="med-tabs__subtitle">{{ tab.subtitle }}</span>
            </button>
          </div>
        </div>
      </div>
    </template>

    <!-- Hoja activa -->
    <MedicalFormSheet1 v-if="activeSheet === 1" />
    <MedicalFormSheet2 v-else-if="activeSheet === 2" />
    <MedicalFormSheet3 v-else-if="activeSheet === 3" />
    <MedicalFormSheet4 v-else />

    <template #footer>
      <FormActionBar
        :secondary-label="activeSheet > 1 ? 'Hoja anterior' : 'Autorización'"
        secondary-icon="fa-solid fa-arrow-left fa-fw"
        :primary-label="
          activeSheet < 4
            ? `Siguiente hoja (${activeSheet + 1} de 4)`
            : 'Guardar y ver vista previa'
        "
        :primary-icon="
          activeSheet < 4
            ? 'fa-solid fa-arrow-right fa-fw'
            : 'fa-solid fa-book-open fa-fw'
        "
        :primary-icon-position="activeSheet < 4 ? 'end' : 'start'"
        :primary-type="activeSheet < 4 ? 'button' : 'submit'"
        :save-status="store.saveStatus"
        @secondary="handleSecondaryAction"
        @primary="handleNextSheet"
      />
    </template>
  </DocumentFormShell>
</template>

<style scoped>
.med-tabs__btn {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  text-align: left;
  min-height: 60px;
  padding: 0.625rem 0.75rem;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background-color: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-ui),
    border-color var(--duration-fast) var(--ease-ui),
    color var(--duration-fast) var(--ease-ui);
}

.med-tabs__btn:hover:not(.is-active) {
  background-color: color-mix(in srgb, var(--bg-surface) 65%, transparent);
  color: var(--text-primary);
}

.med-tabs__btn.is-active {
  background-color: var(--bg-surface);
  border-color: var(--border-subtle);
  color: var(--text-primary);
  box-shadow: var(--shadow-surface);
}

.med-tabs__btn.has-errors:not(.is-active) {
  border-color: color-mix(in srgb, var(--state-danger) 40%, transparent);
}

.med-tabs__title {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--brand-primary);
  white-space: nowrap;
}

.med-tabs__subtitle {
  display: block;
  margin-top: 0.125rem;
  font-size: var(--text-sm);
  font-weight: 500;
  line-height: 1.3;
  color: inherit;
}

.med-tabs__error {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--state-danger);
}
</style>

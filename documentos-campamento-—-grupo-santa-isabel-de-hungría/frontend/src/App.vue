<script setup lang="ts">
import { nextTick, watch } from 'vue';
import CampDetailsEditor from './components/camp/CampDetailsEditor.vue';
import AuthorizationForm from './components/forms/AuthorizationForm.vue';
import MedicalRecordForm from './components/forms/MedicalRecordForm.vue';
import AppFooter from './components/layout/AppFooter.vue';
import AppHeader from './components/layout/AppHeader.vue';
import AppStatusStrip from './components/layout/AppStatusStrip.vue';
import BookPreview from './components/preview/BookPreview.vue';
import { useAutosave } from './composables/useAutosave';
import type { AppStep, MedicalSheetId } from './domain/types';
import { useDocumentStore } from './stores/useDocumentStore';

const store = useDocumentStore();
store.initialize({
  search: typeof window !== 'undefined' ? window.location.search : '',
});

const autosave = useAutosave({ attachLifecycle: true });

function scrollToTop(): void {
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

async function focusTargetSelector(selector: string): Promise<void> {
  await nextTick();
  await nextTick();
  if (typeof document === 'undefined') return;
  const container = document.querySelector<HTMLElement>(selector);
  if (!container) return;

  if (typeof container.scrollIntoView === 'function') {
    container.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const focusable = container.matches('input, select, textarea, button')
    ? container
    : container.querySelector<HTMLElement>('input, select, textarea, button');
  focusable?.focus({ preventScroll: true });
}

function handleNavigate(nextStep: AppStep): void {
  store.setStep(nextStep);
  scrollToTop();
}

function handleHeaderPrimaryAction(): void {
  if (store.step === 'authorization') {
    const result = store.validateStep('authorization');
    if (!result.valid) {
      if (result.issues[0]) {
        store.jumpToIssue(result.issues[0]);
      }
      return;
    }
    store.setStep('medical');
    scrollToTop();
    return;
  }

  if (store.step === 'medical') {
    const result = store.validateStep('medical');
    if (!result.valid) {
      if (result.issues[0]) {
        store.jumpToIssue(result.issues[0]);
      }
      return;
    }
    store.setStep('preview');
    scrollToTop();
  }
}

function handleEditAuthorization(): void {
  store.setStep('authorization');
  scrollToTop();
}

function handleEditMedical(sheetId?: MedicalSheetId): void {
  if (sheetId) {
    store.setActiveMedicalSheet(sheetId);
  }
  store.setStep('medical');
  scrollToTop();
}

watch(
  () => store.signatureBlockedCount,
  (count, prev) => {
    if (count > (prev ?? 0)) {
      if (store.step !== 'authorization') {
        store.setStep('authorization');
      }
      void focusTargetSelector('#firma-apoderado-section');
    }
  },
);

watch(
  () => store.focusRequestSeq,
  (seq, prev) => {
    if (seq > (prev ?? 0) && store.focusedIssueField) {
      const selector =
        store.focusedIssueField === 'firmaApoderado'
          ? '#firma-apoderado-section'
          : `[data-field="${store.focusedIssueField}"]`;
      void focusTargetSelector(selector);
    }
  },
);
</script>

<template>
  <div class="app-shell">
    <a href="#main-content" class="visually-hidden-focusable app-skip-link no-print">
      Ir al contenido principal
    </a>

    <AppHeader
      :step="store.step"
      :auth-ready="store.progress.authReady"
      :medical-ready="store.progress.medicalReady"
      @navigate="handleNavigate"
      @primary-action="handleHeaderPrimaryAction"
    />

    <div class="app-workspace flex-grow-1">
      <div class="container-xl pt-3 pb-4 pb-md-5">
        <AppStatusStrip
          :progress="store.progress"
          :save-status="store.saveStatus"
          :is-demo-mode="store.isDemoMode"
          @load-demo="store.loadDemo({ isolated: false })"
          @reset-draft="store.resetDraft()"
        />

        <main id="main-content" class="pt-4">
          <AuthorizationForm v-if="store.step === 'authorization'" />

          <MedicalRecordForm v-else-if="store.step === 'medical'" />

          <BookPreview
            v-else
            @edit-authorization="handleEditAuthorization"
            @edit-medical="handleEditMedical"
          >
            <template #camp-editor="{ camp, close }">
              <CampDetailsEditor
                :camp="camp"
                :show-close="true"
                @update:camp="store.replaceCamp"
                @close="close"
              />
            </template>
          </BookPreview>
        </main>
      </div>
    </div>

    <AppFooter :note="autosave.statusText.value" />
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--bg-canvas);
}

.app-skip-link:focus {
  position: fixed;
  top: 0.75rem;
  left: 0.75rem;
  z-index: 1080;
  padding: 0.5rem 0.875rem;
  border-radius: var(--radius-sm);
  background-color: var(--brand-primary);
  color: var(--brand-on-primary);
  font-weight: 600;
  text-decoration: none;
}
</style>

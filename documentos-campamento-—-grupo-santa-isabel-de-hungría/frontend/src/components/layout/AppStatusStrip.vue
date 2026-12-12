<script setup lang="ts">
import { ref } from 'vue';
import { GROUP_INFO } from '../../domain/constants';
import { DOCUMENT_COPY } from '../../domain/documentCopy';
import type { BundleProgress, SaveStatus } from '../../domain/types';

export interface AppStatusStripProps {
  progress: BundleProgress;
  saveStatus: SaveStatus;
  isDemoMode?: boolean;
}

withDefaults(defineProps<AppStatusStripProps>(), {
  isDemoMode: false,
});

const emit = defineEmits<{
  loadDemo: [];
  resetDraft: [];
}>();

const confirmClear = ref(false);

function handleLoadDemo(): void {
  confirmClear.value = false;
  emit('loadDemo');
}

function handleClearClick(): void {
  if (!confirmClear.value) {
    confirmClear.value = true;
    return;
  }
  confirmClear.value = false;
  emit('resetDraft');
}
</script>

<template>
  <section aria-label="Estado del expediente y utilidades" class="app-status-strip no-print">
    <div class="row g-2 align-items-center">
      <div class="col-12 col-lg-8">
        <div class="app-status-strip__meta">
          <span>{{ GROUP_INFO.fullName }}</span>
          <span aria-hidden="true" class="app-status-strip__sep">·</span>

          <span class="app-status-strip__item">
            <template v-if="progress.authReady">
              <i class="fa-solid fa-check fa-fw app-status-strip__ok" aria-hidden="true" />
              <span class="app-status-strip__ok">Autorización completa</span>
            </template>
            <span v-else>Autorización pendiente</span>
          </span>

          <span aria-hidden="true" class="app-status-strip__sep">·</span>

          <span class="app-status-strip__item">
            <template v-if="progress.medicalReady">
              <i class="fa-solid fa-check fa-fw app-status-strip__ok" aria-hidden="true" />
              <span class="app-status-strip__ok">Ficha médica completa</span>
            </template>
            <span v-else>Ficha médica pendiente</span>
          </span>

          <span aria-hidden="true" class="app-status-strip__sep">·</span>

          <span>
            {{ progress.campConfirmed ? 'Lugar confirmado' : 'Lugar referencial (por confirmar)' }}
          </span>

          <template v-if="isDemoMode">
            <span aria-hidden="true" class="app-status-strip__sep">·</span>
            <span class="app-status-strip__warn">Modo demostración</span>
          </template>
        </div>
      </div>

      <div class="col-12 col-lg-4 d-flex flex-wrap align-items-center justify-content-lg-end gap-3">
        <button
          type="button"
          class="app-status-strip__link app-status-strip__link--primary"
          @click="handleLoadDemo"
        >
          <i class="fa-solid fa-file-import fa-fw" aria-hidden="true" />
          <span>Cargar ejemplo</span>
        </button>

        <span aria-hidden="true" class="app-status-strip__sep">·</span>

        <template v-if="confirmClear">
          <div class="d-inline-flex align-items-center gap-2">
            <button
              type="button"
              class="app-status-strip__link app-status-strip__link--danger"
              @click="handleClearClick"
            >
              Confirmar limpieza
            </button>
            <button
              type="button"
              class="app-status-strip__link"
              @click="confirmClear = false"
            >
              Cancelar
            </button>
          </div>
        </template>
        <button
          v-else
          type="button"
          class="app-status-strip__link"
          @click="handleClearClick"
        >
          <i class="fa-solid fa-rotate-left fa-fw" aria-hidden="true" />
          <span>Limpiar borrador</span>
        </button>
      </div>
    </div>

    <div
      v-if="saveStatus === 'quota_error'"
      role="alert"
      class="ui-alert-danger px-3 py-2 mt-2 d-flex align-items-start gap-2 text-ui-sm"
    >
      <i class="fa-solid fa-circle-exclamation fa-fw mt-1 flex-shrink-0" aria-hidden="true" />
      <span>{{ DOCUMENT_COPY.app.autosaveQuotaError }}</span>
    </div>
  </section>
</template>

<style scoped>
.app-status-strip {
  padding-bottom: 0.875rem;
  border-bottom: 1px solid var(--border-subtle);
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.app-status-strip__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 0.5rem;
  line-height: 1.45;
}

.app-status-strip__item {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}

.app-status-strip__sep {
  color: var(--border-strong);
  user-select: none;
}

.app-status-strip__ok {
  color: var(--state-success);
  font-weight: 600;
}

.app-status-strip__warn {
  color: var(--state-warning);
  font-weight: 600;
}

.app-status-strip__link {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.25rem 0;
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: color var(--duration-fast) var(--ease-ui);
}

.app-status-strip__link:hover {
  color: var(--text-primary);
  text-decoration: underline;
}

.app-status-strip__link--primary {
  color: var(--brand-primary);
  font-weight: 600;
}

.app-status-strip__link--primary:hover {
  color: var(--brand-primary-hover);
}

.app-status-strip__link--danger {
  color: var(--state-danger);
  font-weight: 600;
}

.app-status-strip__link--danger:hover {
  color: var(--state-danger);
}
</style>

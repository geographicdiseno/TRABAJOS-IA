<script setup lang="ts">
import { computed } from 'vue';
import { DOCUMENT_COPY } from '../../domain/documentCopy';
import type { SaveStatus } from '../../domain/types';

export interface FormActionBarProps {
  primaryLabel: string;
  primaryIcon?: string;
  primaryIconPosition?: 'start' | 'end';
  primaryType?: 'submit' | 'button';
  primaryDisabled?: boolean;
  secondaryLabel?: string;
  secondaryIcon?: string;
  saveStatus?: SaveStatus;
  statusText?: string;
}

const props = withDefaults(defineProps<FormActionBarProps>(), {
  primaryIcon: 'fa-solid fa-arrow-right fa-fw',
  primaryIconPosition: 'end',
  primaryType: 'submit',
  primaryDisabled: false,
  secondaryLabel: '',
  secondaryIcon: 'fa-solid fa-arrow-left fa-fw',
  saveStatus: 'saved',
  statusText: '',
});

const emit = defineEmits<{
  primary: [];
  secondary: [];
}>();

const resolvedStatusText = computed(() => {
  if (props.statusText) return props.statusText;
  switch (props.saveStatus) {
    case 'demo_mode':
      return DOCUMENT_COPY.app.autosaveDemo;
    case 'quota_error':
      return DOCUMENT_COPY.app.autosaveQuotaError;
    case 'saving':
      return 'Guardando cambios en este navegador...';
    default:
      return DOCUMENT_COPY.app.autosaveActive;
  }
});

const statusClass = computed(() => {
  if (props.saveStatus === 'quota_error') return 'form-action-bar__status--danger';
  if (props.saveStatus === 'demo_mode') return 'form-action-bar__status--warning';
  return 'form-action-bar__status';
});
</script>

<template>
  <div class="form-action-bar">
    <div class="row g-2 g-sm-3 align-items-center">
      <div class="col-12 col-sm-6">
        <div
          v-if="secondaryLabel"
          class="d-flex flex-column align-items-stretch align-items-sm-start gap-2"
        >
          <button
            type="button"
            class="btn btn-outline-secondary form-action-bar__btn"
            @click="emit('secondary')"
          >
            <i v-if="secondaryIcon" :class="secondaryIcon" aria-hidden="true" />
            <span>{{ secondaryLabel }}</span>
          </button>
          <p :class="[statusClass, 'mb-0']">
            {{ resolvedStatusText }}
          </p>
        </div>
        <p v-else :class="[statusClass, 'mb-0']">
          {{ resolvedStatusText }}
        </p>
      </div>

      <div class="col-12 col-sm-6 text-sm-end">
        <button
          :type="primaryType"
          class="btn btn-primary form-action-bar__btn"
          :disabled="primaryDisabled"
          @click="primaryType === 'button' ? emit('primary') : undefined"
        >
          <i
            v-if="primaryIcon && primaryIconPosition === 'start'"
            :class="primaryIcon"
            aria-hidden="true"
          />
          <span>{{ primaryLabel }}</span>
          <i
            v-if="primaryIcon && primaryIconPosition === 'end'"
            :class="primaryIcon"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.form-action-bar__status,
.form-action-bar__status--warning,
.form-action-bar__status--danger {
  font-size: var(--text-sm);
  line-height: 1.4;
}

.form-action-bar__status {
  color: var(--text-muted);
}

.form-action-bar__status--warning {
  color: var(--state-warning);
  font-weight: 500;
}

.form-action-bar__status--danger {
  color: var(--state-danger);
  font-weight: 600;
}

.form-action-bar__btn {
  width: 100%;
  min-height: 44px;
}

@media (min-width: 576px) {
  .form-action-bar__btn {
    width: auto;
  }
}
</style>

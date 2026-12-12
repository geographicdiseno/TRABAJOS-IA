<script setup lang="ts">
import type { BeneficiarySummary, ValidationIssue } from '../../domain/types';
import DocumentLetterhead from './DocumentLetterhead.vue';

export interface DocumentFormShellProps {
  title: string;
  description?: string;
  letterheadTitle: string;
  letterheadSubtitle?: string;
  letterheadPageCode: string;
  letterheadPageDetail?: string;
  beneficiarySummary?: BeneficiarySummary | null;
  issues?: ValidationIssue[];
  issuesHeading?: string;
}

withDefaults(defineProps<DocumentFormShellProps>(), {
  description: '',
  letterheadSubtitle: '',
  letterheadPageDetail: '',
  beneficiarySummary: null,
  issues: () => [],
  issuesHeading: 'Revise los siguientes campos antes de continuar:',
});

const emit = defineEmits<{
  submit: [];
  selectIssue: [issue: ValidationIssue];
}>();
</script>

<template>
  <div class="container-lg px-0 doc-form-shell">
    <!-- Encabezado de paso: abre directo con h1, sin eyebrow kickers -->
    <div class="row g-3 align-items-md-end mb-4">
      <div :class="$slots['header-actions'] ? 'col-12 col-md-8' : 'col-12'">
        <h1 class="mb-0">{{ title }}</h1>
        <p v-if="description" class="doc-form-shell__desc prose-measure mb-0 mt-2">
          {{ description }}
        </p>
      </div>
      <div v-if="$slots['header-actions']" class="col-12 col-md-4 text-md-end">
        <slot name="header-actions" />
      </div>
    </div>

    <!-- Contenido previo a la hoja de formulario (ej. editor de campamento o tabs de 4 hojas) -->
    <div v-if="$slots['before-card']" class="mb-4">
      <slot name="before-card" />
    </div>

    <!-- Alerta consolidada de validación con salto directo a cada campo -->
    <div
      v-if="issues.length > 0"
      role="alert"
      class="ui-alert-danger p-3 p-sm-4 mb-4"
    >
      <div class="d-flex align-items-start gap-2">
        <i class="fa-solid fa-circle-exclamation fa-fw mt-1 flex-shrink-0" aria-hidden="true" />
        <div class="min-w-0 flex-grow-1">
          <p class="fw-semibold mb-2 text-ui-body">
            {{ issuesHeading }}
          </p>
          <ul class="doc-form-shell__issue-list mb-0">
            <li v-for="issue in issues" :key="`${issue.step}-${issue.field}`">
              <button
                type="button"
                class="doc-form-shell__issue-btn"
                @click="emit('selectIssue', issue)"
              >
                {{ issue.message }}
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Hoja principal del formulario -->
    <div class="ui-surface-sheet">
      <DocumentLetterhead
        variant="form"
        :title="letterheadTitle"
        :subtitle="letterheadSubtitle"
        :page-code="letterheadPageCode"
        :page-detail="letterheadPageDetail"
        :beneficiary-summary="beneficiarySummary"
        heading-tag="h2"
      />

      <form novalidate @submit.prevent="emit('submit')">
        <div class="doc-form-shell__body">
          <slot />
        </div>

        <div v-if="$slots.footer" class="doc-form-shell__footer ui-hairline-top">
          <slot name="footer" />
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.doc-form-shell {
  max-width: 960px;
}

.doc-form-shell__desc {
  color: var(--text-secondary);
  font-size: var(--text-body);
}

.doc-form-shell__issue-list {
  padding-left: 1.125rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: var(--text-sm);
}

.doc-form-shell__issue-btn {
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}

.doc-form-shell__issue-btn:hover {
  opacity: 0.85;
}

.doc-form-shell__body {
  padding: 1.5rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.doc-form-shell__footer {
  padding: 1.125rem 1.25rem;
  background-color: var(--bg-subtle);
}

@media (min-width: 576px) {
  .doc-form-shell__body {
    padding: 2rem 2rem;
    gap: 2.25rem;
  }

  .doc-form-shell__footer {
    padding: 1.25rem 2rem;
  }
}
</style>

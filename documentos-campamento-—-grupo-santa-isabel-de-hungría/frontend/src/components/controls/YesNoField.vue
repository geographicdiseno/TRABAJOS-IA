<script setup lang="ts">
import { computed, useId } from 'vue';
import type { YesNo } from '../../domain/types';

export interface YesNoFieldProps {
  modelValue: YesNo;
  question: string;
  hint?: string;
  ariaLabel?: string;
  required?: boolean;
  errorMessage?: string;
  subtle?: boolean;
  fieldName?: string;
}

const props = withDefaults(defineProps<YesNoFieldProps>(), {
  hint: '',
  ariaLabel: '',
  required: false,
  errorMessage: '',
  subtle: true,
  fieldName: undefined,
});

const emit = defineEmits<{
  'update:modelValue': [value: YesNo];
}>();

const uid = useId();
const labelId = computed(() => `yesno-label-${uid}`);
const errorId = computed(() => `yesno-error-${uid}`);

function selectOption(option: 'Si' | 'No'): void {
  const next: YesNo = props.modelValue === option ? '' : option;
  emit('update:modelValue', next);
}
</script>

<template>
  <div
    class="yes-no-field"
    :class="{
      'ui-subtle-block': subtle,
      'yes-no-field--invalid': Boolean(errorMessage),
    }"
    :data-field="fieldName"
  >
    <div
      class="d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-2"
    >
      <div class="min-w-0">
        <p :id="labelId" class="yes-no-field__question mb-0">
          {{ question }}<span v-if="required" class="required-mark" aria-hidden="true">*</span>
        </p>
        <p v-if="hint" class="yes-no-field__hint mb-0 mt-1">
          {{ hint }}
        </p>
      </div>

      <div
        role="radiogroup"
        :aria-label="ariaLabel || undefined"
        :aria-labelledby="!ariaLabel ? labelId : undefined"
        :aria-describedby="errorMessage ? errorId : undefined"
        class="btn-group ui-segmented-group yes-no-field__group flex-shrink-0"
      >
        <button
          type="button"
          role="radio"
          class="btn"
          :class="{ 'is-selected': modelValue === 'Si' }"
          :aria-checked="modelValue === 'Si'"
          @click="selectOption('Si')"
        >
          Sí
        </button>
        <button
          type="button"
          role="radio"
          class="btn"
          :class="{ 'is-selected': modelValue === 'No' }"
          :aria-checked="modelValue === 'No'"
          @click="selectOption('No')"
        >
          No
        </button>
      </div>
    </div>

    <div v-if="errorMessage" :id="errorId" class="invalid-feedback d-block" role="alert">
      {{ errorMessage }}
    </div>
  </div>
</template>

<style scoped>
.yes-no-field--invalid {
  background-color: var(--state-danger-bg);
}

.yes-no-field__question {
  font-size: var(--text-body);
  font-weight: 500;
  color: var(--text-primary);
  line-height: 1.45;
}

.yes-no-field__hint {
  font-size: var(--text-sm);
  color: var(--text-secondary);
  line-height: 1.4;
}

.yes-no-field__group .btn {
  min-width: 56px;
}
</style>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { cleanRut, formatRut, validateRut } from '../../domain/rut';

export interface RutInputProps {
  modelValue: string;
  id?: string;
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  required?: boolean;
  errorMessage?: string;
  disabled?: boolean;
  validateOnBlur?: boolean;
  fieldName?: string;
}

const props = withDefaults(defineProps<RutInputProps>(), {
  id: undefined,
  label: '',
  ariaLabel: undefined,
  placeholder: '12.345.678-9',
  required: false,
  errorMessage: '',
  disabled: false,
  validateOnBlur: true,
  fieldName: undefined,
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
  blur: [formattedValue: string];
}>();

const fallbackId = useId();
const inputId = computed(() => props.id ?? `rut-input-${fallbackId}`);
const errorId = computed(() => `${inputId.value}-error`);
const localError = ref('');

const resolvedError = computed(() => props.errorMessage || localError.value);

function handleInput(event: Event): void {
  const target = event.target as HTMLInputElement | null;
  if (!target) return;

  localError.value = '';
  const raw = target.value;
  const cleaned = cleanRut(raw);

  // Limita a máximo 9 caracteres válidos de RUT (8 dígitos + 1 DV) preservando edición fluida
  const filtered = raw.replace(/[^0-9kK.\-\s]/g, '');
  let nextValue = filtered;
  if (filtered.replace(/[^0-9kK]/g, '').length > cleaned.length) {
    nextValue = formatRut(cleaned);
  }
  if (nextValue.length > 12) {
    nextValue = nextValue.slice(0, 12);
  }

  if (target.value !== nextValue) {
    target.value = nextValue;
  }
  emit('update:modelValue', nextValue);
}

function handleBlur(): void {
  const trimmed = props.modelValue.trim();
  if (!trimmed) {
    localError.value = '';
    emit('blur', '');
    return;
  }

  const formatted = formatRut(trimmed);
  if (formatted !== props.modelValue) {
    emit('update:modelValue', formatted);
  }

  if (props.validateOnBlur && !validateRut(formatted)) {
    localError.value = 'RUT no válido. Verifique los dígitos y el dígito verificador.';
  } else {
    localError.value = '';
  }

  emit('blur', formatted);
}
</script>

<template>
  <div class="rut-input" :data-field="fieldName">
    <label v-if="label" :for="inputId" class="form-label">
      {{ label }}<span v-if="required" class="required-mark" aria-hidden="true">*</span>
    </label>

    <input
      :id="inputId"
      type="text"
      inputmode="text"
      autocomplete="off"
      maxlength="12"
      :value="modelValue"
      :placeholder="placeholder"
      :aria-label="!label ? ariaLabel : undefined"
      :aria-required="required ? 'true' : undefined"
      :aria-invalid="resolvedError ? 'true' : undefined"
      :aria-describedby="resolvedError ? errorId : undefined"
      :disabled="disabled"
      class="form-control tabular-nums"
      :class="{ 'is-invalid': Boolean(resolvedError) }"
      @input="handleInput"
      @blur="handleBlur"
    />

    <div v-if="resolvedError" :id="errorId" class="invalid-feedback d-block" role="alert">
      {{ resolvedError }}
    </div>
  </div>
</template>

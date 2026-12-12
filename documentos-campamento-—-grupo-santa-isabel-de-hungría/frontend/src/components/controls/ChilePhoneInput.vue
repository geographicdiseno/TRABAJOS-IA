<script setup lang="ts">
import { computed, ref, toRef, useId } from 'vue';
import { useChilePhone } from '../../composables/useChilePhone';

export interface ChilePhoneInputProps {
  modelValue: string;
  id?: string;
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  required?: boolean;
  errorMessage?: string;
  hint?: string;
  disabled?: boolean;
  fieldName?: string;
}

const props = withDefaults(defineProps<ChilePhoneInputProps>(), {
  id: undefined,
  label: '',
  ariaLabel: undefined,
  placeholder: '9 0000 0000',
  required: false,
  errorMessage: '',
  hint: '',
  disabled: false,
  fieldName: undefined,
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
  blur: [];
}>();

const fallbackId = useId();
const inputId = computed(() => props.id ?? `chile-phone-${fallbackId}`);
const errorId = computed(() => `${inputId.value}-error`);
const hintId = computed(() => `${inputId.value}-hint`);
const inputRef = ref<HTMLInputElement | null>(null);

const { displayLocal, handleKeyDown, handleInput } = useChilePhone({
  modelValue: toRef(props, 'modelValue'),
  onUpdate: (nextStored) => emit('update:modelValue', nextStored),
});

const describedBy = computed(() => {
  const ids: string[] = [];
  if (props.hint) ids.push(hintId.value);
  if (props.errorMessage) ids.push(errorId.value);
  return ids.length > 0 ? ids.join(' ') : undefined;
});

function focusInput(): void {
  inputRef.value?.focus();
}
</script>

<template>
  <div class="chile-phone" :data-field="fieldName">
    <label v-if="label" :for="inputId" class="form-label">
      {{ label }}<span v-if="required" class="required-mark" aria-hidden="true">*</span>
    </label>

    <div
      class="input-group"
      :class="{ 'chile-phone__group--invalid': Boolean(errorMessage) }"
      @click="focusInput"
    >
      <span class="input-group-text tabular-nums" aria-hidden="true">+56</span>
      <input
        :id="inputId"
        ref="inputRef"
        type="tel"
        inputmode="numeric"
        autocomplete="tel-national"
        maxlength="11"
        :value="displayLocal"
        :placeholder="placeholder"
        :disabled="disabled"
        :aria-label="!label ? ariaLabel : undefined"
        :aria-required="required ? 'true' : undefined"
        :aria-invalid="errorMessage ? 'true' : undefined"
        :aria-describedby="describedBy"
        class="form-control tabular-nums"
        :class="{ 'is-invalid': Boolean(errorMessage) }"
        @keydown="handleKeyDown"
        @input="handleInput"
        @blur="emit('blur')"
      />
    </div>

    <div v-if="hint" :id="hintId" class="form-text">
      {{ hint }}
    </div>

    <div v-if="errorMessage" :id="errorId" class="invalid-feedback d-block" role="alert">
      {{ errorMessage }}
    </div>
  </div>
</template>

<style scoped>
.chile-phone__group--invalid .input-group-text {
  border-color: var(--state-danger);
  color: var(--state-danger);
  background-color: var(--state-danger-bg);
}
</style>

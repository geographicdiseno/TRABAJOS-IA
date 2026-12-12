<script setup lang="ts">
import { computed, ref, toRef, useId } from 'vue';
import {
  useCalendarPicker,
  type DateDisplayFormat,
} from '../../composables/useCalendarPicker';
import {
  formatCampDate,
  MONTH_NAMES_ES,
  WEEKDAY_SHORT_ES,
} from '../../domain/dateCalendar';

export interface CalendarDatePickerProps {
  modelValue: string;
  id?: string;
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  displayFormat?: DateDisplayFormat;
  minYear?: number;
  maxYear?: number;
  align?: 'left' | 'right';
  required?: boolean;
  errorMessage?: string;
  disabled?: boolean;
  fieldName?: string;
}

const props = withDefaults(defineProps<CalendarDatePickerProps>(), {
  id: undefined,
  label: '',
  ariaLabel: 'Seleccionar fecha',
  placeholder: 'Seleccionar fecha',
  displayFormat: 'short',
  minYear: undefined,
  maxYear: undefined,
  align: 'left',
  required: false,
  errorMessage: '',
  disabled: false,
  fieldName: undefined,
});

const emit = defineEmits<{
  'update:modelValue': [isoDate: string];
}>();

const fallbackId = useId();
const triggerId = computed(() => props.id ?? `calendar-picker-${fallbackId}`);
const errorId = computed(() => `${triggerId.value}-error`);
const resolvedAriaLabel = computed(() => props.label || props.ariaLabel);

const containerRef = ref<HTMLElement | null>(null);
const triggerRef = ref<HTMLButtonElement | null>(null);
const popoverRef = ref<HTMLElement | null>(null);

const {
  open,
  isMobileSheet,
  popoverStyle,
  viewYear,
  viewMonth,
  cells,
  years,
  todayIso,
  canGoPrevMonth,
  canGoNextMonth,
  canSelectToday,
  formattedLabel,
  toggleOpen,
  close,
  goPrevMonth,
  goNextMonth,
  setMonth,
  setYear,
  selectDate,
  selectToday,
  clearDate,
} = useCalendarPicker({
  modelValue: toRef(props, 'modelValue'),
  minYear: toRef(props, 'minYear'),
  maxYear: toRef(props, 'maxYear'),
  align: toRef(props, 'align'),
  displayFormat: toRef(props, 'displayFormat'),
  onSelect: (iso) => emit('update:modelValue', iso),
  containerRef,
  triggerRef,
  popoverRef,
});

function handleMonthChange(event: Event): void {
  const target = event.target as HTMLSelectElement | null;
  if (!target) return;
  setMonth(Number(target.value));
}

function handleYearChange(event: Event): void {
  const target = event.target as HTMLSelectElement | null;
  if (!target) return;
  setYear(Number(target.value));
}
</script>

<template>
  <div ref="containerRef" class="calendar-picker" :data-field="fieldName">
    <label v-if="label" :for="triggerId" class="form-label">
      {{ label }}<span v-if="required" class="required-mark" aria-hidden="true">*</span>
    </label>

    <button
      :id="triggerId"
      ref="triggerRef"
      type="button"
      class="form-control calendar-picker__trigger tabular-nums"
      :class="{
        'is-invalid': Boolean(errorMessage),
        'is-open': open,
      }"
      :disabled="disabled"
      :aria-label="resolvedAriaLabel"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-invalid="errorMessage ? 'true' : undefined"
      :aria-describedby="errorMessage ? errorId : undefined"
      @click="toggleOpen"
    >
      <span
        class="calendar-picker__value text-truncate"
        :class="{ 'is-placeholder': !formattedLabel }"
      >
        {{ formattedLabel || placeholder }}
      </span>
      <i class="fa-regular fa-calendar fa-fw calendar-picker__icon" aria-hidden="true" />
    </button>

    <div v-if="errorMessage" :id="errorId" class="invalid-feedback d-block" role="alert">
      {{ errorMessage }}
    </div>

    <!-- Backdrop sutil solo en móvil (< 576px) -->
    <div
      v-if="open && isMobileSheet"
      class="calendar-picker__backdrop"
      aria-hidden="true"
      @click="close(true)"
    />

    <!-- Popover sm+ (con flip/shift) o diálogo centrado xs -->
    <div
      v-if="open"
      ref="popoverRef"
      role="dialog"
      :aria-modal="isMobileSheet ? 'true' : undefined"
      :aria-label="`Calendario: ${resolvedAriaLabel}`"
      class="calendar-picker__dialog"
      :class="{ 'calendar-picker__dialog--sheet': isMobileSheet }"
      :style="isMobileSheet ? undefined : popoverStyle"
    >
      <!-- Navegación mes / año -->
      <div class="calendar-picker__header">
        <button
          type="button"
          class="calendar-picker__nav-btn"
          aria-label="Mes anterior"
          :disabled="!canGoPrevMonth"
          @click="goPrevMonth"
        >
          <i class="fa-solid fa-chevron-left fa-fw" aria-hidden="true" />
        </button>

        <div class="calendar-picker__selects">
          <select
            aria-label="Seleccionar mes"
            class="calendar-picker__select"
            :value="viewMonth"
            @change="handleMonthChange"
          >
            <option
              v-for="(monthName, idx) in MONTH_NAMES_ES"
              :key="monthName"
              :value="idx + 1"
            >
              {{ monthName }}
            </option>
          </select>

          <select
            aria-label="Seleccionar año"
            class="calendar-picker__select tabular-nums"
            :value="viewYear"
            @change="handleYearChange"
          >
            <option v-for="y in years" :key="y" :value="y">
              {{ y }}
            </option>
          </select>
        </div>

        <button
          type="button"
          class="calendar-picker__nav-btn"
          aria-label="Mes siguiente"
          :disabled="!canGoNextMonth"
          @click="goNextMonth"
        >
          <i class="fa-solid fa-chevron-right fa-fw" aria-hidden="true" />
        </button>
      </div>

      <!-- Encabezados de días -->
      <div class="calendar-picker__grid calendar-picker__weekdays" aria-hidden="true">
        <div
          v-for="wd in WEEKDAY_SHORT_ES"
          :key="wd"
          class="calendar-picker__weekday"
        >
          {{ wd }}
        </div>
      </div>

      <!-- Celdas de días (42 celdas, 6 semanas) -->
      <div class="calendar-picker__grid">
        <button
          v-for="cell in cells"
          :key="cell.iso"
          type="button"
          class="calendar-picker__day tabular-nums"
          :class="{
            'is-selected': modelValue === cell.iso,
            'is-today': todayIso === cell.iso && modelValue !== cell.iso,
            'is-outside': !cell.inMonth,
          }"
          :disabled="cell.disabled"
          :aria-label="formatCampDate(cell.iso)"
          :aria-pressed="modelValue === cell.iso"
          @click="selectDate(cell.iso)"
        >
          {{ cell.day }}
        </button>
      </div>

      <!-- Acciones rápidas -->
      <div class="calendar-picker__footer ui-hairline-top">
        <button
          type="button"
          class="calendar-picker__footer-btn calendar-picker__footer-btn--primary"
          :disabled="!canSelectToday"
          @click="selectToday"
        >
          Hoy
        </button>

        <button
          v-if="modelValue"
          type="button"
          class="calendar-picker__footer-btn"
          @click="clearDate"
        >
          <i class="fa-solid fa-xmark fa-fw" aria-hidden="true" />
          <span>Limpiar</span>
        </button>
        <button
          v-else
          type="button"
          class="calendar-picker__footer-btn"
          @click="close(true)"
        >
          Cerrar
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.calendar-picker {
  position: relative;
  width: 100%;
}

.calendar-picker__trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  width: 100%;
  text-align: left;
  cursor: pointer;
}

.calendar-picker__trigger.is-open {
  border-color: var(--brand-primary);
  box-shadow: 0 0 0 var(--bs-focus-ring-width) var(--bs-focus-ring-color);
}

.calendar-picker__value {
  color: var(--text-primary);
}

.calendar-picker__value.is-placeholder {
  color: var(--text-placeholder);
  font-weight: 400;
}

.calendar-picker__icon {
  color: var(--text-secondary);
  flex-shrink: 0;
}

.calendar-picker__backdrop {
  position: fixed;
  inset: 0;
  background-color: rgba(22, 25, 29, 0.36);
  z-index: 1055;
}

.calendar-picker__dialog {
  width: min(300px, calc(100vw - 2rem));
  padding: 0.625rem;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-popover);
  z-index: 1060;
}

.calendar-picker__dialog--sheet {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.calendar-picker__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem;
  margin-bottom: 0.5rem;
}

.calendar-picker__selects {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  flex: 1 1 auto;
  min-width: 0;
}

.calendar-picker__select {
  height: 36px;
  padding: 0.25rem 0.375rem;
  background-color: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
}

.calendar-picker__select:focus {
  border-color: var(--brand-primary);
  outline: none;
  box-shadow: 0 0 0 2px var(--bs-focus-ring-color);
}

.calendar-picker__nav-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  flex-shrink: 0;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-ui),
    color var(--duration-fast) var(--ease-ui);
}

.calendar-picker__nav-btn:hover:not(:disabled) {
  background-color: var(--bg-subtle);
  color: var(--text-primary);
}

.calendar-picker__nav-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.calendar-picker__grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
}

.calendar-picker__weekdays {
  margin-bottom: 0.25rem;
}

.calendar-picker__weekday {
  text-align: center;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-muted);
  padding: 0.25rem 0;
  user-select: none;
}

.calendar-picker__day {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 40px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-primary);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-ui),
    color var(--duration-fast) var(--ease-ui);
}

.calendar-picker__day:hover:not(:disabled):not(.is-selected) {
  background-color: var(--bg-subtle);
}

.calendar-picker__day.is-outside {
  color: var(--text-muted);
  opacity: 0.65;
}

.calendar-picker__day.is-today {
  background-color: var(--brand-primary-soft);
  color: var(--brand-primary);
  font-weight: 700;
}

.calendar-picker__day.is-selected {
  background-color: var(--brand-primary);
  color: var(--brand-on-primary);
  font-weight: 700;
}

.calendar-picker__day:disabled {
  opacity: 0.28;
  cursor: not-allowed;
}

.calendar-picker__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 0.5rem;
  padding-top: 0.5rem;
}

.calendar-picker__footer-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  min-height: 36px;
  padding: 0.25rem 0.5rem;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
  transition:
    color var(--duration-fast) var(--ease-ui),
    background-color var(--duration-fast) var(--ease-ui);
}

.calendar-picker__footer-btn:hover:not(:disabled) {
  background-color: var(--bg-subtle);
  color: var(--text-primary);
}

.calendar-picker__footer-btn--primary {
  color: var(--brand-primary);
}

.calendar-picker__footer-btn--primary:hover:not(:disabled) {
  color: var(--brand-primary-hover);
}

.calendar-picker__footer-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>

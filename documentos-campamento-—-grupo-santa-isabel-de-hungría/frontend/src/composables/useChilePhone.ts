import { computed, nextTick, type Ref } from 'vue';
import {
  buildStoredChilePhone,
  CHILE_PHONE_DIGITS_LENGTH,
  extractChilePhoneDigits,
  formatChilePhoneLocal,
  hasChilePhoneDigits,
  isValidChilePhone,
} from '../domain/phone';

const ALLOWED_CONTROL_KEYS = new Set([
  'Backspace',
  'Delete',
  'Tab',
  'Escape',
  'Enter',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
]);

export interface UseChilePhoneOptions {
  modelValue: Ref<string>;
  onUpdate: (nextStoredValue: string) => void;
}

/**
 * Convierte un índice basado en cantidad de dígitos (0..9) a su posición exacta
 * de cursor dentro del texto formateado ("9 8412 3390").
 */
export function mapDigitIndexToFormattedCaret(formatted: string, digitIndex: number): number {
  if (digitIndex <= 0 || !formatted) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i += 1) {
    if (/\d/.test(formatted[i])) {
      seen += 1;
      if (seen === digitIndex) {
        return i + 1;
      }
    }
  }
  return formatted.length;
}

function countSubscriberDigitsBeforeCaret(raw: string, selectionStart: number): number {
  const safeSel = Math.max(0, Math.min(selectionStart, raw.length));
  const leadingSpaces = raw.length - raw.trimStart().length;
  const trimmed = raw.trimStart();

  if (trimmed.startsWith('+56')) {
    const prefixEnd = leadingSpaces + 3;
    if (safeSel <= prefixEnd) return 0;
    return raw.slice(prefixEnd, safeSel).replace(/\D/g, '').length;
  }

  const totalDigits = raw.replace(/\D/g, '');
  const digitsBefore = raw.slice(0, safeSel).replace(/\D/g, '').length;
  if (totalDigits.startsWith('56') && totalDigits.length > CHILE_PHONE_DIGITS_LENGTH) {
    return Math.max(0, digitsBefore - 2);
  }
  return digitsBefore;
}

function restoreCaret(input: HTMLInputElement, caretPos: number): void {
  try {
    if (typeof input.setSelectionRange === 'function') {
      input.setSelectionRange(caretPos, caretPos);
    }
  } catch {
    // Algunos entornos de test o inputs no soportan setSelectionRange cuando no están enfocados
  }
}

export function useChilePhone(options: UseChilePhoneOptions) {
  const digits = computed(() => extractChilePhoneDigits(options.modelValue.value));
  const displayLocal = computed(() => formatChilePhoneLocal(digits.value));
  const hasDigits = computed(() => hasChilePhoneDigits(options.modelValue.value));
  const isValid = computed(() => isValidChilePhone(options.modelValue.value));

  function handleKeyDown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const input = event.target as HTMLInputElement | null;

    // Si el usuario presiona Backspace justo después de un espacio separador,
    // elimina el dígito anterior limpiamente en lugar de quedarse atascado en el espacio.
    if (
      event.key === 'Backspace' &&
      input &&
      input.selectionStart !== null &&
      input.selectionEnd !== null &&
      input.selectionStart === input.selectionEnd &&
      input.selectionStart > 0 &&
      input.value[input.selectionStart - 1] === ' '
    ) {
      event.preventDefault();
      const digitsBeforeSpace = input.value
        .slice(0, input.selectionStart)
        .replace(/\D/g, '').length;
      if (digitsBeforeSpace <= 0) return;

      const currentDigits = extractChilePhoneDigits(input.value);
      const removeIdx = digitsBeforeSpace - 1;
      const nextDigits =
        currentDigits.slice(0, removeIdx) + currentDigits.slice(removeIdx + 1);
      const nextFormatted = formatChilePhoneLocal(nextDigits);
      const nextCaret = mapDigitIndexToFormattedCaret(nextFormatted, removeIdx);

      options.onUpdate(buildStoredChilePhone(nextDigits));
      void nextTick(() => {
        if (input.value !== nextFormatted) {
          input.value = nextFormatted;
        }
        restoreCaret(input, nextCaret);
      });
      return;
    }

    if (ALLOWED_CONTROL_KEYS.has(event.key)) return;
    if (/^\d$/.test(event.key)) return;
    event.preventDefault();
  }

  function handleInput(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    if (!input) return;

    const raw = input.value;
    const sel = input.selectionStart ?? raw.length;
    const digitsBefore = countSubscriberDigitsBeforeCaret(raw, sel);

    const nextDigits = extractChilePhoneDigits(raw);
    const nextStored = buildStoredChilePhone(nextDigits);
    const nextFormatted = formatChilePhoneLocal(nextDigits);
    const clampedDigitPos = Math.min(digitsBefore, nextDigits.length);
    const nextCaret = mapDigitIndexToFormattedCaret(nextFormatted, clampedDigitPos);

    options.onUpdate(nextStored);

    void nextTick(() => {
      if (input.value !== nextFormatted) {
        input.value = nextFormatted;
      }
      restoreCaret(input, nextCaret);
    });
  }

  return {
    digits,
    displayLocal,
    hasDigits,
    isValid,
    handleKeyDown,
    handleInput,
  };
}

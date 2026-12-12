import { computed, nextTick, onBeforeUnmount, ref, watch, type Ref } from 'vue';
import {
  buildCalendarMonthGrid,
  clampCalendarMonth,
  formatCampDate,
  formatDayMonthEs,
  formatShortDate,
  getDefaultCalendarYearBounds,
  getTodayIso,
  isIsoDateWithinYearBounds,
  parseIsoDate,
  stepCalendarMonth,
} from '../domain/dateCalendar';

export type DateDisplayFormat = 'short' | 'camp' | 'dayMonth';

export interface UseCalendarPickerOptions {
  modelValue: Ref<string>;
  minYear: Ref<number | undefined>;
  maxYear: Ref<number | undefined>;
  align: Ref<'left' | 'right'>;
  displayFormat: Ref<DateDisplayFormat>;
  onSelect: (isoDate: string) => void;
  containerRef?: Ref<HTMLElement | null>;
  triggerRef?: Ref<HTMLButtonElement | null>;
  popoverRef?: Ref<HTMLElement | null>;
}

const MOBILE_BREAKPOINT_PX = 576;
const VIEWPORT_MARGIN_PX = 12;
const POPOVER_GAP_PX = 6;
const DEFAULT_POPOVER_WIDTH_PX = 300;
const FALLBACK_POPOVER_HEIGHT_PX = 348;

export function useCalendarPicker(options: UseCalendarPickerOptions) {
  const containerRef = options.containerRef ?? ref<HTMLElement | null>(null);
  const triggerRef = options.triggerRef ?? ref<HTMLButtonElement | null>(null);
  const popoverRef = options.popoverRef ?? ref<HTMLElement | null>(null);

  const open = ref(false);
  const isMobileSheet = ref(false);
  const popoverStyle = ref<Record<string, string>>({});

  const defaultBounds = getDefaultCalendarYearBounds();

  const resolvedMinYear = computed(() => {
    const rawMin = options.minYear.value ?? defaultBounds.minYear;
    const rawMax = options.maxYear.value ?? defaultBounds.maxYear;
    return Math.min(rawMin, rawMax);
  });

  const resolvedMaxYear = computed(() => {
    const rawMin = options.minYear.value ?? defaultBounds.minYear;
    const rawMax = options.maxYear.value ?? defaultBounds.maxYear;
    return Math.max(rawMin, rawMax);
  });

  const todayIso = computed(() => getTodayIso());
  const parsedValue = computed(() => parseIsoDate(options.modelValue.value));

  function resolveInitialMonthYear(): { year: number; month: number } {
    const parsed = parsedValue.value ?? parseIsoDate(todayIso.value);
    const baseYear = parsed?.year ?? resolvedMaxYear.value;
    const baseMonth = parsed?.month ?? 1;
    return clampCalendarMonth(baseYear, baseMonth, resolvedMinYear.value, resolvedMaxYear.value);
  }

  const initial = resolveInitialMonthYear();
  const viewYear = ref<number>(initial.year);
  const viewMonth = ref<number>(initial.month);

  const cells = computed(() =>
    buildCalendarMonthGrid(viewYear.value, viewMonth.value, {
      minYear: resolvedMinYear.value,
      maxYear: resolvedMaxYear.value,
    }),
  );

  const years = computed(() => {
    const list: number[] = [];
    for (let y = resolvedMaxYear.value; y >= resolvedMinYear.value; y -= 1) {
      list.push(y);
    }
    return list;
  });

  const canGoPrevMonth = computed(
    () => !(viewYear.value <= resolvedMinYear.value && viewMonth.value <= 1),
  );

  const canGoNextMonth = computed(
    () => !(viewYear.value >= resolvedMaxYear.value && viewMonth.value >= 12),
  );

  const canSelectToday = computed(() =>
    isIsoDateWithinYearBounds(todayIso.value, resolvedMinYear.value, resolvedMaxYear.value),
  );

  const formattedLabel = computed(() => {
    const val = options.modelValue.value;
    if (!val) return '';
    if (options.displayFormat.value === 'camp') return formatCampDate(val);
    if (options.displayFormat.value === 'dayMonth') return formatDayMonthEs(val);
    return formatShortDate(val);
  });

  function syncViewToBounds(preferValue = false): void {
    if (preferValue && parsedValue.value) {
      const clamped = clampCalendarMonth(
        parsedValue.value.year,
        parsedValue.value.month,
        resolvedMinYear.value,
        resolvedMaxYear.value,
      );
      viewYear.value = clamped.year;
      viewMonth.value = clamped.month;
      return;
    }

    const clamped = clampCalendarMonth(
      viewYear.value,
      viewMonth.value,
      resolvedMinYear.value,
      resolvedMaxYear.value,
    );
    viewYear.value = clamped.year;
    viewMonth.value = clamped.month;
  }

  function updatePosition(): void {
    if (typeof window === 'undefined') return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    isMobileSheet.value = vw < MOBILE_BREAKPOINT_PX;

    if (isMobileSheet.value) {
      popoverStyle.value = {};
      return;
    }

    const trigger = triggerRef.value;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const popW = Math.min(DEFAULT_POPOVER_WIDTH_PX, Math.max(240, vw - VIEWPORT_MARGIN_PX * 2));
    const measuredH = popoverRef.value?.offsetHeight || FALLBACK_POPOVER_HEIGHT_PX;

    let top = rect.bottom + POPOVER_GAP_PX;
    if (top + measuredH > vh - VIEWPORT_MARGIN_PX) {
      const flippedTop = rect.top - POPOVER_GAP_PX - measuredH;
      if (flippedTop >= VIEWPORT_MARGIN_PX) {
        top = flippedTop;
      } else {
        top = Math.max(VIEWPORT_MARGIN_PX, vh - measuredH - VIEWPORT_MARGIN_PX);
      }
    }

    let left = options.align.value === 'right' ? rect.right - popW : rect.left;
    const maxLeft = Math.max(VIEWPORT_MARGIN_PX, vw - popW - VIEWPORT_MARGIN_PX);
    left = Math.max(VIEWPORT_MARGIN_PX, Math.min(left, maxLeft));

    popoverStyle.value = {
      position: 'fixed',
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
      width: `${Math.round(popW)}px`,
    };
  }

  function close(restoreFocus = false): void {
    if (!open.value) return;
    open.value = false;
    if (restoreFocus) {
      void nextTick(() => triggerRef.value?.focus());
    }
  }

  function toggleOpen(): void {
    if (open.value) {
      close(false);
      return;
    }
    syncViewToBounds(true);
    open.value = true;
    void nextTick(() => {
      updatePosition();
    });
  }

  function goPrevMonth(): void {
    if (!canGoPrevMonth.value) return;
    const next = stepCalendarMonth(
      viewYear.value,
      viewMonth.value,
      -1,
      resolvedMinYear.value,
      resolvedMaxYear.value,
    );
    viewYear.value = next.year;
    viewMonth.value = next.month;
  }

  function goNextMonth(): void {
    if (!canGoNextMonth.value) return;
    const next = stepCalendarMonth(
      viewYear.value,
      viewMonth.value,
      1,
      resolvedMinYear.value,
      resolvedMaxYear.value,
    );
    viewYear.value = next.year;
    viewMonth.value = next.month;
  }

  function setMonth(month1Based: number): void {
    const clamped = clampCalendarMonth(
      viewYear.value,
      month1Based,
      resolvedMinYear.value,
      resolvedMaxYear.value,
    );
    viewYear.value = clamped.year;
    viewMonth.value = clamped.month;
  }

  function setYear(year: number): void {
    const clamped = clampCalendarMonth(
      year,
      viewMonth.value,
      resolvedMinYear.value,
      resolvedMaxYear.value,
    );
    viewYear.value = clamped.year;
    viewMonth.value = clamped.month;
  }

  function selectDate(iso: string): void {
    if (!isIsoDateWithinYearBounds(iso, resolvedMinYear.value, resolvedMaxYear.value)) return;
    options.onSelect(iso);
    close(true);
  }

  function clearDate(): void {
    options.onSelect('');
    close(true);
  }

  function selectToday(): void {
    if (!canSelectToday.value) return;
    selectDate(todayIso.value);
  }

  function handleDocumentPointerDown(event: MouseEvent): void {
    const target = event.target as Node | null;
    if (!target) return;
    if (containerRef.value && !containerRef.value.contains(target)) {
      close(false);
    }
  }

  function handleDocumentKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
    }
  }

  function handleViewportChange(): void {
    if (open.value) {
      updatePosition();
    }
  }

  function attachOpenListeners(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('mousedown', handleDocumentPointerDown);
      document.addEventListener('keydown', handleDocumentKeyDown);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', handleViewportChange);
      window.addEventListener('scroll', handleViewportChange, true);
    }
  }

  function detachOpenListeners(): void {
    if (typeof document !== 'undefined') {
      document.removeEventListener('mousedown', handleDocumentPointerDown);
      document.removeEventListener('keydown', handleDocumentKeyDown);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    }
  }

  watch(open, (isOpen) => {
    if (isOpen) {
      attachOpenListeners();
      void nextTick(() => updatePosition());
    } else {
      detachOpenListeners();
    }
  });

  watch([resolvedMinYear, resolvedMaxYear], () => {
    syncViewToBounds(false);
  });

  watch(
    () => options.modelValue.value,
    () => {
      if (open.value && parsedValue.value) {
        syncViewToBounds(true);
      }
    },
  );

  onBeforeUnmount(() => {
    detachOpenListeners();
  });

  return {
    containerRef,
    triggerRef,
    popoverRef,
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
  };
}

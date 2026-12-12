import { computed, onBeforeUnmount, onMounted, ref, toValue, watch } from 'vue';
import type { MaybeRefOrGetter } from 'vue';
import type { AppStep, MedicalSheetId } from '../domain';

export interface PreviewPageMeta {
  id: number;
  pageNumber: number;
  short: string;
  compact: string;
  title: string;
  step: AppStep;
  sheetId?: MedicalSheetId;
  isAttachment?: boolean;
}

export const PREVIEW_PAGES: readonly PreviewPageMeta[] = [
  {
    id: 0,
    pageNumber: 1,
    short: '1. Autorización',
    compact: '1. Autoriz.',
    title: 'Autorización de Campamento',
    step: 'authorization',
  },
  {
    id: 1,
    pageNumber: 2,
    short: '2. Ficha · Hoja 1',
    compact: '2. Hoja 1',
    title: 'Ficha Médica · Datos personales, previsión y salud mental',
    step: 'medical',
    sheetId: 1,
  },
  {
    id: 2,
    pageNumber: 3,
    short: '3. Ficha · Hoja 2',
    compact: '3. Hoja 2',
    title: 'Ficha Médica · Hospitalizaciones, enfermedades y últimas 2 semanas',
    step: 'medical',
    sheetId: 2,
  },
  {
    id: 3,
    pageNumber: 4,
    short: '4. Ficha · Hoja 3',
    compact: '4. Hoja 3',
    title: 'Ficha Médica · Viajes, dental, vacunas y necesidades',
    step: 'medical',
    sheetId: 3,
  },
  {
    id: 4,
    pageNumber: 5,
    short: '5. Ficha · Hoja 4',
    compact: '5. Hoja 4',
    title: 'Ficha Médica · Contactos, avisos y declaración',
    step: 'medical',
    sheetId: 4,
  },
] as const;

export const PAGE_TURN_DURATION_MS = 620;
export const REDUCED_MOTION_DURATION_MS = 180;

export type PageTurnDirection = 'next' | 'prev';
export type SheetZoomMode = 'fit' | 'readable';

const SWIPE_MIN_DISTANCE_PX = 48;
const SWIPE_MAX_ELAPSED_MS = 700;

export function useBookPreview(
  extraPages?: MaybeRefOrGetter<readonly PreviewPageMeta[]>,
) {
  const currentPage = ref<number>(0);
  const outgoingPage = ref<number | null>(null);
  const turnDirection = ref<PageTurnDirection>('next');
  const isTurning = ref<boolean>(false);
  const turnNonce = ref<number>(0);
  const zoomMode = ref<SheetZoomMode>('fit');
  const isNarrowViewport = ref<boolean>(false);
  const prefersReducedMotion = ref<boolean>(false);

  let turnTimer: ReturnType<typeof setTimeout> | null = null;
  let narrowQuery: MediaQueryList | null = null;
  let motionQuery: MediaQueryList | null = null;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTime = 0;
  let touchTracking = false;

  const pages = computed<readonly PreviewPageMeta[]>(() => {
    const extras = extraPages ? toValue(extraPages) : [];
    return extras.length > 0 ? [...PREVIEW_PAGES, ...extras] : PREVIEW_PAGES;
  });
  const totalPages = computed(() => pages.value.length);
  const canGoPrev = computed(() => currentPage.value > 0);
  const canGoNext = computed(() => currentPage.value < totalPages.value - 1);
  const activePageMeta = computed<PreviewPageMeta>(
    () => pages.value[currentPage.value] ?? pages.value[0],
  );

  watch(totalPages, (nextTotal) => {
    if (currentPage.value >= nextTotal) {
      currentPage.value = Math.max(0, nextTotal - 1);
      outgoingPage.value = null;
      isTurning.value = false;
    }
  });

  function clearTurnTimer(): void {
    if (turnTimer !== null) {
      clearTimeout(turnTimer);
      turnTimer = null;
    }
  }

  function goToPage(targetIndex: number): void {
    const clamped = Math.max(0, Math.min(totalPages.value - 1, Math.trunc(targetIndex)));
    if (clamped === currentPage.value) return;

    clearTurnTimer();
    turnDirection.value = clamped > currentPage.value ? 'next' : 'prev';
    outgoingPage.value = currentPage.value;
    currentPage.value = clamped;
    turnNonce.value += 1;
    isTurning.value = true;

    const duration = prefersReducedMotion.value
      ? REDUCED_MOTION_DURATION_MS
      : PAGE_TURN_DURATION_MS;

    turnTimer = setTimeout(() => {
      outgoingPage.value = null;
      isTurning.value = false;
      turnTimer = null;
    }, duration + 20);
  }

  function goPrev(): void {
    if (canGoPrev.value) {
      goToPage(currentPage.value - 1);
    }
  }

  function goNext(): void {
    if (canGoNext.value) {
      goToPage(currentPage.value + 1);
    }
  }

  function setZoomMode(mode: SheetZoomMode): void {
    zoomMode.value = mode;
  }

  function toggleZoomMode(): void {
    zoomMode.value = zoomMode.value === 'fit' ? 'readable' : 'fit';
  }

  function handleKeyDown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const target = event.target as HTMLElement | null;
    if (target) {
      const tag = target.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.isContentEditable
      ) {
        return;
      }
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    } else if (event.key === 'Home') {
      event.preventDefault();
      goToPage(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      goToPage(totalPages.value - 1);
    }
  }

  function onTouchStart(event: TouchEvent): void {
    if (zoomMode.value === 'readable' || event.touches.length !== 1) {
      touchTracking = false;
      return;
    }
    const touch = event.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
    touchStartTime = Date.now();
    touchTracking = true;
  }

  function onTouchEnd(event: TouchEvent): void {
    if (!touchTracking || zoomMode.value === 'readable') {
      touchTracking = false;
      return;
    }
    touchTracking = false;

    const touch = event.changedTouches[0];
    if (!touch) return;

    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;
    const elapsed = Date.now() - touchStartTime;

    if (
      elapsed <= SWIPE_MAX_ELAPSED_MS &&
      Math.abs(dx) >= SWIPE_MIN_DISTANCE_PX &&
      Math.abs(dx) > Math.abs(dy) * 1.35
    ) {
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  }

  function onNarrowChange(ev: MediaQueryListEvent): void {
    isNarrowViewport.value = ev.matches;
    if (!ev.matches && zoomMode.value !== 'fit') {
      zoomMode.value = 'fit';
    }
  }

  function onMotionChange(ev: MediaQueryListEvent): void {
    prefersReducedMotion.value = ev.matches;
  }

  onMounted(() => {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', handleKeyDown);

    if (typeof window.matchMedia === 'function') {
      narrowQuery = window.matchMedia('(max-width: 639.98px)');
      isNarrowViewport.value = narrowQuery.matches;
      narrowQuery.addEventListener?.('change', onNarrowChange);

      motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      prefersReducedMotion.value = motionQuery.matches;
      motionQuery.addEventListener?.('change', onMotionChange);
    }
  });

  onBeforeUnmount(() => {
    clearTurnTimer();
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', handleKeyDown);
    }
    narrowQuery?.removeEventListener?.('change', onNarrowChange);
    motionQuery?.removeEventListener?.('change', onMotionChange);
  });

  return {
    pages,
    totalPages,
    currentPage,
    outgoingPage,
    turnDirection,
    isTurning,
    turnNonce,
    zoomMode,
    isNarrowViewport,
    prefersReducedMotion,
    canGoPrev,
    canGoNext,
    activePageMeta,
    goToPage,
    goPrev,
    goNext,
    setZoomMode,
    toggleZoomMode,
    onTouchStart,
    onTouchEnd,
  };
}

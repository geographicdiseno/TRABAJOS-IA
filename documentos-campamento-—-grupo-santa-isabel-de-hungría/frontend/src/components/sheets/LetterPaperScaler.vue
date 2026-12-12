<script lang="ts">
export const LETTER_SHEET_WIDTH = 794;
export const LETTER_SHEET_HEIGHT = 1028;

export interface LetterPaperScalerProps {
  /**
   * 'fit': ajusta proporcionalmente la hoja Carta (794x1028) al ancho disponible sin cortes.
   * 'readable': mantiene un zoom legible mínimo en pantallas estrechas con desplazamiento horizontal controlado.
   */
  zoomMode?: 'fit' | 'readable';
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { CSSProperties } from 'vue';

const READABLE_MIN_SCALE = 0.78;

const props = withDefaults(defineProps<LetterPaperScalerProps>(), {
  zoomMode: 'fit',
});

const emit = defineEmits<{
  'scale-change': [scale: number];
}>();

const containerRef = ref<HTMLElement | null>(null);
const availableWidth = ref<number>(LETTER_SHEET_WIDTH);
let resizeObserver: ResizeObserver | null = null;

function measure(): void {
  const el = containerRef.value;
  if (!el) return;
  const width = el.clientWidth;
  if (width > 0) {
    availableWidth.value = width;
    emit('scale-change', Math.min(1, width / LETTER_SHEET_WIDTH));
  }
}

const fitScale = computed(() => {
  if (availableWidth.value <= 0) return 1;
  return Math.min(1, availableWidth.value / LETTER_SHEET_WIDTH);
});

const effectiveScale = computed(() => {
  if (props.zoomMode === 'readable') {
    return Math.min(1, Math.max(fitScale.value, READABLE_MIN_SCALE));
  }
  return fitScale.value;
});

const scaledWidth = computed(() => Math.round(LETTER_SHEET_WIDTH * effectiveScale.value));
const scaledHeight = computed(() => Math.round(LETTER_SHEET_HEIGHT * effectiveScale.value));

const outerStyle = computed<CSSProperties>(() => {
  if (props.zoomMode === 'readable' && scaledWidth.value > availableWidth.value) {
    return {
      overflowX: 'auto',
      overflowY: 'hidden',
    };
  }
  return {
    height: `${scaledHeight.value}px`,
  };
});

const frameStyle = computed<CSSProperties>(() => ({
  width: `${scaledWidth.value}px`,
  height: `${scaledHeight.value}px`,
}));

const innerStyle = computed<CSSProperties>(() => ({
  transform: `scale(${effectiveScale.value})`,
}));

onMounted(() => {
  measure();
  if (typeof ResizeObserver !== 'undefined' && containerRef.value) {
    resizeObserver = new ResizeObserver(() => {
      measure();
    });
    resizeObserver.observe(containerRef.value);
  } else if (typeof window !== 'undefined') {
    window.addEventListener('resize', measure);
  }
});

onBeforeUnmount(() => {
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  } else if (typeof window !== 'undefined') {
    window.removeEventListener('resize', measure);
  }
});
</script>

<template>
  <div
    ref="containerRef"
    class="letter-sheet-scaler"
    :class="{ 'letter-sheet-scaler--readable': zoomMode === 'readable' }"
    :style="outerStyle"
  >
    <div class="letter-sheet-scaler__frame" :style="frameStyle">
      <div class="letter-sheet-scaler__inner" :style="innerStyle">
        <slot />
      </div>
    </div>
  </div>
</template>

<style scoped>
.letter-sheet-scaler {
  position: relative;
  width: 100%;
  overflow: hidden;
}

.letter-sheet-scaler--readable {
  -webkit-overflow-scrolling: touch;
  padding-bottom: 4px;
}

.letter-sheet-scaler__frame {
  position: relative;
  margin-inline: auto;
  overflow: hidden;
}

.letter-sheet-scaler__inner {
  width: 794px;
  height: 1028px;
  transform-origin: top left;
}

@media print {
  .letter-sheet-scaler,
  .letter-sheet-scaler__frame {
    width: auto !important;
    height: auto !important;
    overflow: visible !important;
    padding: 0 !important;
  }

  .letter-sheet-scaler__inner {
    transform: none !important;
    width: 8.5in !important;
    height: 11in !important;
  }
}
</style>

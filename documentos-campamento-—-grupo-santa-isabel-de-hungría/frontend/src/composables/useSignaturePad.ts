import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch, type Ref } from 'vue';
import {
  exportTrimmedCanvasPng,
  hasSignatureData,
  loadImageElementFromFile,
  normalizePoint,
  processSignatureImageElement,
  renderNormalizedStrokesToCanvas,
} from '../domain/signatureProcessor';
import type { NormalizedStroke } from '../domain/types';

export type SignatureMode = 'draw' | 'upload';
export type UploadBackgroundStatus = 'none' | 'transparent' | 'removed-bg';

export interface UseSignaturePadOptions {
  modelValue: Ref<string>;
  onUpdate: (nextDataUrl: string) => void;
  debounceMs?: number;
  canvasRef?: Ref<HTMLCanvasElement | null>;
  containerRef?: Ref<HTMLElement | null>;
  fileInputRef?: Ref<HTMLInputElement | null>;
}

const DEFAULT_SENSITIVITY = 55;
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const MIN_POINTER_DELTA_PX = 1.2;

export function useSignaturePad(options: UseSignaturePadOptions) {
  const debounceMs = options.debounceMs ?? 150;

  const mode = ref<SignatureMode>('draw');
  const strokeCount = ref(0);
  const isDrawing = ref(false);

  const dragActive = ref(false);
  const uploadError = ref<string | null>(null);
  const uploadStatus = ref<UploadBackgroundStatus>('none');
  const sensitivity = ref<number>(DEFAULT_SENSITIVITY);
  const processingUpload = ref(false);
  const thresholdCleared = ref(false);

  const canvasRef = options.canvasRef ?? ref<HTMLCanvasElement | null>(null);
  const containerRef = options.containerRef ?? ref<HTMLElement | null>(null);
  const fileInputRef = options.fileInputRef ?? ref<HTMLInputElement | null>(null);
  const uploadedImg = shallowRef<HTMLImageElement | null>(null);

  let strokes: NormalizedStroke[] = [];
  let activeStroke: NormalizedStroke | null = null;
  let lastPixelPoint: { x: number; y: number } | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let sensitivityTimer: ReturnType<typeof setTimeout> | null = null;

  const hasValue = computed(() => hasSignatureData(options.modelValue.value));
  const hasUploadedImage = computed(() => uploadedImg.value !== null);
  const showSavedOverlayInDraw = computed(
    () => mode.value === 'draw' && hasValue.value && strokeCount.value === 0 && !isDrawing.value,
  );

  function cancelSensitivityTimer(): void {
    if (sensitivityTimer !== null) {
      clearTimeout(sensitivityTimer);
      sensitivityTimer = null;
    }
  }

  function redrawCanvas(): void {
    const canvas = canvasRef.value;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderNormalizedStrokesToCanvas(ctx, strokes, rect.width, rect.height, '#16191D', 2.4);
  }

  function disconnectObserver(): void {
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
  }

  function connectObserver(): void {
    disconnectObserver();
    if (mode.value !== 'draw') return;
    redrawCanvas();

    const container = containerRef.value;
    if (!container || typeof ResizeObserver === 'undefined') return;
    resizeObserver = new ResizeObserver(() => {
      redrawCanvas();
    });
    resizeObserver.observe(container);
  }

  function commitCanvasToValue(): void {
    const canvas = canvasRef.value;
    if (!canvas || strokes.length === 0) {
      options.onUpdate('');
      return;
    }
    const exported = exportTrimmedCanvasPng(canvas, 14);
    options.onUpdate(exported ? exported.dataUrl : '');
  }

  function getPointerCoords(event: PointerEvent, canvas: HTMLCanvasElement) {
    const rect = canvas.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    return {
      px,
      py,
      norm: normalizePoint(px, py, rect.width, rect.height),
    };
  }

  function handlePointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const canvas = canvasRef.value;
    if (!canvas) return;

    event.preventDefault();
    if (typeof canvas.setPointerCapture === 'function') {
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Algunos entornos sintéticos de prueba no soportan capture
      }
    }

    // Iniciar trazo manual reemplaza cualquier imagen subida previamente
    cancelSensitivityTimer();
    uploadedImg.value = null;
    uploadStatus.value = 'none';
    uploadError.value = null;
    thresholdCleared.value = false;

    const { px, py, norm } = getPointerCoords(event, canvas);
    const stroke: NormalizedStroke = [norm];
    activeStroke = stroke;
    lastPixelPoint = { x: px, y: py };
    strokes = [...strokes, stroke];
    strokeCount.value = strokes.length;
    isDrawing.value = true;
    redrawCanvas();
  }

  function handlePointerMove(event: PointerEvent): void {
    if (!activeStroke || !canvasRef.value) return;
    event.preventDefault();

    const { px, py, norm } = getPointerCoords(event, canvasRef.value);
    if (lastPixelPoint) {
      const dist = Math.hypot(px - lastPixelPoint.x, py - lastPixelPoint.y);
      if (dist < MIN_POINTER_DELTA_PX) return;
    }

    activeStroke.push(norm);
    lastPixelPoint = { x: px, y: py };
    redrawCanvas();
  }

  function finishStroke(): void {
    if (!activeStroke) return;
    activeStroke = null;
    lastPixelPoint = null;
    isDrawing.value = false;
    redrawCanvas();
    commitCanvasToValue();
  }

  function undoStroke(): void {
    if (strokes.length === 0) return;
    strokes = strokes.slice(0, -1);
    strokeCount.value = strokes.length;
    redrawCanvas();
    commitCanvasToValue();
  }

  function clearSignature(): void {
    cancelSensitivityTimer();
    strokes = [];
    activeStroke = null;
    lastPixelPoint = null;
    uploadedImg.value = null;
    strokeCount.value = 0;
    uploadStatus.value = 'none';
    uploadError.value = null;
    thresholdCleared.value = false;
    if (fileInputRef.value) {
      fileInputRef.value.value = '';
    }
    redrawCanvas();
    options.onUpdate('');
  }

  function applyUploadProcessing(img: HTMLImageElement, nextSensitivity: number): void {
    const processed = processSignatureImageElement(img, nextSensitivity);
    if (!processed) {
      // Nunca desmontamos uploadedImg: conservamos el deslizador operable para bajar sensibilidad.
      thresholdCleared.value = true;
      if (uploadStatus.value === 'none') {
        uploadStatus.value = 'removed-bg';
      }
      uploadError.value =
        'No se detectaron trazos visibles con este nivel de limpieza. Reduzca la sensibilidad o seleccione otra imagen.';
      options.onUpdate('');
      return;
    }

    thresholdCleared.value = false;
    uploadError.value = null;
    uploadStatus.value = processed.hadOpaqueBackground ? 'removed-bg' : 'transparent';
    strokes = [];
    strokeCount.value = 0;
    options.onUpdate(processed.dataUrl);
  }

  async function handleFileSelected(file: File | null): Promise<void> {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      uploadError.value = 'Seleccione un archivo de imagen válido (PNG, JPG o WebP).';
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      uploadError.value =
        'La imagen supera los 12 MB. Intente con una captura o fotografía más liviana.';
      return;
    }

    cancelSensitivityTimer();
    processingUpload.value = true;
    uploadError.value = null;
    thresholdCleared.value = false;

    try {
      const img = await loadImageElementFromFile(file);
      uploadedImg.value = img;
      sensitivity.value = DEFAULT_SENSITIVITY;
      applyUploadProcessing(img, DEFAULT_SENSITIVITY);
    } catch {
      uploadError.value = 'No se pudo leer esa imagen. Intente con un archivo PNG o JPG.';
    } finally {
      processingUpload.value = false;
    }
  }

  function handleFileInputChange(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0] ?? null;
    if (input) {
      // Reiniciar value garantiza que volver a elegir el mismo archivo dispare `change`
      input.value = '';
    }
    void handleFileSelected(file);
  }

  function handleSensitivityChange(nextValue: number): void {
    const clamped = Math.max(15, Math.min(85, Math.round(nextValue)));
    sensitivity.value = clamped;
    const img = uploadedImg.value;
    if (!img) return;

    cancelSensitivityTimer();
    sensitivityTimer = setTimeout(() => {
      sensitivityTimer = null;
      if (uploadedImg.value === img) {
        applyUploadProcessing(img, clamped);
      }
    }, debounceMs);
  }

  function setMode(nextMode: SignatureMode): void {
    mode.value = nextMode;
  }

  // Re-conectar ResizeObserver al alternar a modo dibujo
  watch(mode, () => {
    void nextTick(() => {
      connectObserver();
    });
  });

  // Si el estado externo limpia la firma (ej. "Limpiar borrador"), limpiar trazos e imagen,
  // EXCEPTO cuando el vacío provino de un umbral extremo del slider (thresholdCleared).
  watch(hasValue, (nextHasValue) => {
    if (!nextHasValue && !thresholdCleared.value) {
      cancelSensitivityTimer();
      strokes = [];
      activeStroke = null;
      lastPixelPoint = null;
      strokeCount.value = 0;
      uploadedImg.value = null;
      uploadStatus.value = 'none';
      uploadError.value = null;
      redrawCanvas();
    }
  });

  onMounted(() => {
    connectObserver();
  });

  onBeforeUnmount(() => {
    cancelSensitivityTimer();
    disconnectObserver();
  });

  return {
    mode,
    setMode,
    strokeCount,
    isDrawing,
    dragActive,
    uploadError,
    uploadStatus,
    sensitivity,
    processingUpload,
    thresholdCleared,
    hasValue,
    hasUploadedImage,
    showSavedOverlayInDraw,
    canvasRef,
    containerRef,
    fileInputRef,
    handlePointerDown,
    handlePointerMove,
    finishStroke,
    undoStroke,
    clearSignature,
    handleFileSelected,
    handleFileInputChange,
    handleSensitivityChange,
    redrawCanvas,
  };
}

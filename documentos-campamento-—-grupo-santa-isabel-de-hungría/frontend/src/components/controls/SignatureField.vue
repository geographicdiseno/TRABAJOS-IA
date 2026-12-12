<script setup lang="ts">
import { ref, toRef } from 'vue';
import { useSignaturePad } from '../../composables/useSignaturePad';
import { DOCUMENT_COPY } from '../../domain/documentCopy';

export interface SignatureFieldProps {
  modelValue: string;
  apoderadoNombre?: string;
  apoderadoRut?: string;
  errorMessage?: string;
  sectionId?: string;
}

const props = withDefaults(defineProps<SignatureFieldProps>(), {
  apoderadoNombre: '',
  apoderadoRut: '',
  errorMessage: '',
  sectionId: 'firma-apoderado-section',
});

const emit = defineEmits<{
  'update:modelValue': [dataUrl: string];
}>();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const containerRef = ref<HTMLElement | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);

const {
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
  handlePointerDown,
  handlePointerMove,
  finishStroke,
  undoStroke,
  clearSignature,
  handleFileSelected,
  handleFileInputChange,
  handleSensitivityChange,
} = useSignaturePad({
  modelValue: toRef(props, 'modelValue'),
  onUpdate: (next) => emit('update:modelValue', next),
  canvasRef,
  containerRef,
  fileInputRef,
});

function handleDragOver(event: DragEvent): void {
  event.preventDefault();
  dragActive.value = true;
}

function handleDragLeave(): void {
  dragActive.value = false;
}

function handleDrop(event: DragEvent): void {
  event.preventDefault();
  dragActive.value = false;
  const droppedFile = event.dataTransfer?.files?.[0] ?? null;
  void handleFileSelected(droppedFile);
}

function handleRangeInput(event: Event): void {
  const target = event.target as HTMLInputElement | null;
  if (!target) return;
  handleSensitivityChange(Number(target.value));
}

function triggerFileDialog(): void {
  fileInputRef.value?.click();
}
</script>

<template>
  <div :id="sectionId" class="signature-field" data-field="firmaApoderado">
    <!-- Encabezado y selector de modo -->
    <div class="row g-2 align-items-sm-center mb-3">
      <div class="col-12 col-sm-7">
        <p class="signature-field__label mb-0">
          Firma única del apoderado<span class="required-mark" aria-hidden="true">*</span>
        </p>
        <p class="signature-field__help mb-0 mt-1">
          Obligatoria para exportar el PDF. Dibuje en pantalla o suba una imagen de su firma.
        </p>
      </div>

      <div class="col-12 col-sm-5 text-sm-end">
        <div
          role="tablist"
          aria-label="Modo de firma del apoderado"
          class="btn-group ui-segmented-group"
        >
          <button
            type="button"
            role="tab"
            class="btn"
            :class="{ 'is-selected': mode === 'draw' }"
            :aria-selected="mode === 'draw'"
            @click="setMode('draw')"
          >
            <i class="fa-solid fa-signature fa-fw" aria-hidden="true" />
            <span>Dibujar firma</span>
          </button>
          <button
            type="button"
            role="tab"
            class="btn"
            :class="{ 'is-selected': mode === 'upload' }"
            :aria-selected="mode === 'upload'"
            @click="setMode('upload')"
          >
            <i class="fa-solid fa-upload fa-fw" aria-hidden="true" />
            <span>Subir imagen</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Superficie principal (sin tarjetas anidadas con doble borde) -->
    <div
      class="ui-subtle-block signature-field__surface"
      :class="{ 'signature-field__surface--invalid': Boolean(errorMessage) && !hasValue }"
    >
      <!-- MODO DIBUJAR -->
      <div v-if="mode === 'draw'">
        <div ref="containerRef" class="signature-field__pad">
          <div aria-hidden="true" class="signature-field__baseline" />

          <div
            v-if="!hasValue && !isDrawing"
            aria-hidden="true"
            class="signature-field__placeholder"
          >
            <span>Firme aquí con el dedo, lápiz óptico o mouse</span>
          </div>

          <div v-if="showSavedOverlayInDraw" class="signature-field__overlay">
            <img
              :src="modelValue"
              alt="Firma registrada del apoderado"
              class="signature-field__preview-img"
            />
          </div>

          <canvas
            ref="canvasRef"
            data-testid="signature-canvas"
            aria-label="Área para dibujar la firma del apoderado"
            class="signature-field__canvas"
            @pointerdown="handlePointerDown"
            @pointermove="handlePointerMove"
            @pointerup="finishStroke"
            @pointercancel="finishStroke"
          />
        </div>

        <div class="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center justify-content-between gap-2 mt-3">
          <div class="signature-field__status">
            <template v-if="hasValue">
              <i class="fa-solid fa-check fa-fw signature-field__ok" aria-hidden="true" />
              <span class="signature-field__ok">Firma registrada</span>
            </template>
            <span v-else>Trazo libre · compatible con dedo, lápiz óptico o mouse</span>
          </div>

          <div class="d-flex flex-column flex-sm-row gap-2">
            <button
              type="button"
              class="btn btn-outline-secondary btn-sm signature-field__action-btn"
              :disabled="strokeCount === 0"
              @click="undoStroke"
            >
              <i class="fa-solid fa-rotate-left fa-fw" aria-hidden="true" />
              <span>Deshacer trazo</span>
            </button>
            <button
              type="button"
              class="btn btn-outline-danger btn-sm signature-field__action-btn"
              :disabled="!hasValue && strokeCount === 0"
              @click="clearSignature"
            >
              <i class="fa-regular fa-trash-can fa-fw" aria-hidden="true" />
              <span>Limpiar firma</span>
            </button>
          </div>
        </div>
      </div>

      <!-- MODO SUBIR IMAGEN -->
      <div v-else>
        <input
          ref="fileInputRef"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="Subir imagen de firma del apoderado"
          class="visually-hidden"
          @change="handleFileInputChange"
        />

        <!-- Zona de carga cuando no hay firma ni imagen retenida -->
        <div
          v-if="!hasValue && !hasUploadedImage"
          class="signature-field__dropzone"
          :class="{ 'is-dragging': dragActive }"
          @dragover="handleDragOver"
          @dragleave="handleDragLeave"
          @drop="handleDrop"
        >
          <i class="fa-solid fa-cloud-arrow-up fa-fw signature-field__upload-icon" aria-hidden="true" />
          <p class="signature-field__drop-title mb-0">
            Suba su firma en PNG sin fondo, JPG o fotografía en papel
          </p>
          <p class="signature-field__drop-desc mb-0">
            Si la imagen tiene fondo blanco o de papel, el sistema lo limpia automáticamente para
            conservar solo el trazo.
          </p>
          <button
            type="button"
            class="btn btn-primary btn-sm signature-field__action-btn mt-1"
            :disabled="processingUpload"
            @click="triggerFileDialog"
          >
            <i class="fa-solid fa-upload fa-fw" aria-hidden="true" />
            <span>{{ processingUpload ? 'Procesando firma...' : 'Seleccionar imagen' }}</span>
          </button>
        </div>

        <!-- Vista previa y ajuste (permanece visible aunque el slider extreme borre los trazos) -->
        <div v-else class="d-flex flex-column gap-3">
          <div class="signature-field__upload-preview">
            <template v-if="hasValue">
              <img
                :src="modelValue"
                alt="Vista previa de firma procesada"
                class="signature-field__preview-img"
              />
              <div aria-hidden="true" class="signature-field__preview-rule" />
            </template>
            <div v-else class="signature-field__empty-threshold" role="status">
              <i class="fa-solid fa-circle-exclamation fa-fw" aria-hidden="true" />
              <span>Sin trazos visibles en este nivel. Baje la sensibilidad del deslizador.</span>
            </div>
          </div>

          <!-- Deslizador de sensibilidad (nunca se desmonta si uploadedImg existe) -->
          <div
            v-if="hasUploadedImage && uploadStatus === 'removed-bg'"
            class="signature-field__slider-bar ui-hairline-top pt-3"
          >
            <div class="row g-2 align-items-center">
              <div class="col-12 col-sm-7">
                <p class="signature-field__slider-title mb-0">Limpieza automática de fondo</p>
                <p class="signature-field__slider-desc mb-0">
                  Ajuste el nivel si la foto tenía sombras o el trazo quedó demasiado tenue.
                </p>
              </div>
              <div class="col-12 col-sm-5">
                <div class="d-flex align-items-center justify-content-sm-end gap-2">
                  <span class="signature-field__range-label">Suave</span>
                  <input
                    type="range"
                    min="15"
                    max="85"
                    :value="sensitivity"
                    aria-label="Intensidad de limpieza de fondo"
                    class="form-range signature-field__range"
                    @input="handleRangeInput"
                  />
                  <span class="signature-field__range-label">Intenso</span>
                </div>
              </div>
            </div>
          </div>

          <div class="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center justify-content-between gap-2">
            <div class="signature-field__status">
              <template v-if="hasValue">
                <i class="fa-solid fa-check fa-fw signature-field__ok" aria-hidden="true" />
                <span class="signature-field__ok">
                  {{
                    uploadStatus === 'removed-bg'
                      ? 'Fondo eliminado automáticamente · solo se conservó el trazo'
                      : uploadStatus === 'transparent'
                        ? 'PNG transparente detectado · márgenes ajustados'
                        : 'Firma cargada y lista para el documento'
                  }}
                </span>
              </template>
              <span v-else-if="thresholdCleared" class="signature-field__warn-text">
                Ajuste la sensibilidad para recuperar la imagen cargada.
              </span>
            </div>

            <div class="d-flex flex-column flex-sm-row gap-2">
              <button
                type="button"
                class="btn btn-outline-secondary btn-sm signature-field__action-btn"
                @click="triggerFileDialog"
              >
                <i class="fa-solid fa-upload fa-fw" aria-hidden="true" />
                <span>Cambiar imagen</span>
              </button>
              <button
                type="button"
                class="btn btn-outline-danger btn-sm signature-field__action-btn"
                @click="clearSignature"
              >
                <i class="fa-regular fa-trash-can fa-fw" aria-hidden="true" />
                <span>Quitar firma</span>
              </button>
            </div>
          </div>
        </div>

        <div
          v-if="uploadError"
          role="alert"
          class="ui-alert-warning px-3 py-2 mt-3 d-flex align-items-start gap-2 text-ui-sm"
        >
          <i class="fa-solid fa-circle-exclamation fa-fw mt-1 flex-shrink-0" aria-hidden="true" />
          <span>{{ uploadError }}</span>
        </div>
      </div>

      <!-- Pie institucional de la firma única -->
      <div class="signature-field__caption ui-hairline-top pt-3 mt-3 text-center">
        <p class="signature-field__caption-title mb-0">
          {{ DOCUMENT_COPY.authorization.signatureLabel }}
        </p>
        <p class="signature-field__caption-note mb-0 mt-1">
          {{ DOCUMENT_COPY.authorization.signatureScopeNote }}
        </p>
        <p v-if="apoderadoNombre.trim()" class="signature-field__caption-person tabular-nums mb-0 mt-1">
          {{ apoderadoNombre.trim() }}
          <template v-if="apoderadoRut.trim()"> · {{ apoderadoRut.trim() }}</template>
        </p>
      </div>
    </div>

    <div v-if="errorMessage && !hasValue" role="alert" class="invalid-feedback d-block mt-2">
      {{ errorMessage }}
    </div>
  </div>
</template>

<style scoped>
.signature-field__label {
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--text-primary);
}

.signature-field__help {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.signature-field__surface--invalid {
  background-color: var(--state-danger-bg);
}

.signature-field__pad {
  position: relative;
  width: 100%;
  height: 190px;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  overflow: hidden;
}

@media (min-width: 576px) {
  .signature-field__pad {
    height: 164px;
  }
}

.signature-field__baseline {
  pointer-events: none;
  position: absolute;
  left: 1.5rem;
  right: 1.5rem;
  bottom: 2rem;
  border-bottom: 1px solid var(--border-subtle);
}

.signature-field__placeholder {
  pointer-events: none;
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 0 1rem;
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--text-placeholder);
}

.signature-field__overlay {
  pointer-events: none;
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.signature-field__preview-img {
  max-height: 112px;
  max-width: 85%;
  object-fit: contain;
}

.signature-field__canvas {
  position: relative;
  z-index: 2;
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  user-select: none;
  cursor: crosshair;
}

.signature-field__status {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.signature-field__ok {
  color: var(--state-success);
  font-weight: 600;
}

.signature-field__warn-text {
  color: var(--state-warning);
  font-weight: 600;
}

.signature-field__action-btn {
  min-height: 44px;
}

.signature-field__dropzone {
  min-height: 176px;
  padding: 1.5rem 1.25rem;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 0.5rem;
  transition:
    border-color var(--duration-fast) var(--ease-ui),
    background-color var(--duration-fast) var(--ease-ui);
}

.signature-field__dropzone.is-dragging {
  border-color: var(--brand-primary);
  background-color: var(--brand-primary-soft);
}

.signature-field__upload-icon {
  font-size: 1.5rem;
  color: var(--brand-primary);
}

.signature-field__drop-title {
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--text-primary);
}

.signature-field__drop-desc {
  max-width: 44ch;
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.signature-field__upload-preview {
  min-height: 152px;
  padding: 1.25rem 1rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.signature-field__preview-rule {
  width: min(240px, 80%);
  border-bottom: 1px solid var(--border-strong);
}

.signature-field__empty-threshold {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--state-warning);
  font-size: var(--text-sm);
  font-weight: 600;
  text-align: center;
}

.signature-field__slider-title {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-primary);
}

.signature-field__slider-desc {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.signature-field__range-label {
  font-size: var(--text-sm);
  color: var(--text-secondary);
  white-space: nowrap;
}

.signature-field__range {
  width: 128px;
  accent-color: var(--brand-primary);
}

.signature-field__caption-title {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--text-primary);
}

.signature-field__caption-note {
  font-size: var(--text-sm);
  color: var(--text-muted);
}

.signature-field__caption-person {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-secondary);
}
</style>

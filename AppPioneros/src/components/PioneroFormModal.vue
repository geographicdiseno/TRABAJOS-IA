<template>
  <Teleport to="body">
    <Transition name="modal-sheet">
      <div
        v-if="show"
        class="app-modal-backdrop"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="modalTitleId"
        @click.self="handleClose"
      >
        <div class="app-modal-panel pionero-form-panel">
          <div class="app-modal-header">
            <div class="d-flex align-items-center gap-2 min-w-0">
              <span class="modal-header-icon" aria-hidden="true">
                <i class="fa-solid" :class="isEditing ? 'fa-user-pen' : 'fa-user-plus'"></i>
              </span>
              <h2 :id="modalTitleId" class="text-truncate">
                {{ isEditing ? 'Editar pioner@' : 'Nuevo pioner@' }}
              </h2>
            </div>
            <button
              type="button"
              class="btn-app btn-app-ghost btn-app-icon"
              aria-label="Cerrar formulario"
              :disabled="isSubmitting"
              @click="handleClose"
            >
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>

          <form id="pionero-form" class="app-modal-body" @submit.prevent="handleSubmit">
            <!-- Sección de foto 100% Web (Cámara nativa + Galería en móvil / Subir foto en PC) -->
            <div class="photo-uploader">
              <div class="photo-preview-frame app-avatar">
                <img
                  v-if="effectivePhotoUrl && !previewFailed"
                  :src="effectivePhotoUrl"
                  alt="Vista previa de foto del pionero"
                  referrerpolicy="no-referrer"
                  @error="previewFailed = true"
                />
                <span v-else-if="formInitials" class="photo-initials" aria-hidden="true">
                  {{ formInitials }}
                </span>
                <i v-else class="fa-solid fa-camera photo-placeholder-icon" aria-hidden="true"></i>

                <div v-if="isCompressingPhoto || isUploadingPhoto" class="photo-loading-overlay">
                  <i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                </div>
              </div>

              <div class="photo-uploader-body">
                <div class="photo-actions-row">
                  <template v-if="isTouchDevice">
                    <button
                      type="button"
                      class="btn-app btn-app-primary btn-app-sm photo-action-btn"
                      :disabled="isCompressingPhoto || isUploadingPhoto || isSubmitting"
                      @click="triggerCameraPicker"
                    >
                      <i class="fa-solid fa-camera" aria-hidden="true"></i>
                      <span>Tomar foto</span>
                    </button>

                    <button
                      type="button"
                      class="btn-app btn-app-soft btn-app-sm photo-action-btn"
                      :disabled="isCompressingPhoto || isUploadingPhoto || isSubmitting"
                      @click="triggerGalleryPicker"
                    >
                      <i class="fa-solid fa-images" aria-hidden="true"></i>
                      <span>Galería</span>
                    </button>
                  </template>

                  <button
                    v-else
                    type="button"
                    class="btn-app btn-app-soft btn-app-sm"
                    :disabled="isCompressingPhoto || isUploadingPhoto || isSubmitting"
                    @click="triggerGalleryPicker"
                  >
                    <i class="fa-solid fa-image" aria-hidden="true"></i>
                    <span>{{ effectivePhotoUrl ? 'Cambiar foto' : 'Subir foto' }}</span>
                  </button>

                  <button
                    v-if="effectivePhotoUrl"
                    type="button"
                    class="btn-app btn-app-ghost btn-app-sm"
                    :disabled="isCompressingPhoto || isUploadingPhoto || isSubmitting"
                    @click="clearPhoto"
                  >
                    <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
                    <span>Quitar</span>
                  </button>
                </div>

                <!-- Dos inputs separados: cámara nativa trasera en móvil y galería/archivos -->
                <input
                  ref="cameraInputRef"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  class="visually-hidden"
                  @change="handlePhotoSelect"
                />
                <input
                  ref="galleryInputRef"
                  type="file"
                  accept="image/*"
                  class="visually-hidden"
                  @change="handlePhotoSelect"
                />

                <p v-if="isCompressingPhoto" class="photo-hint text-indigo">
                  Optimizando imagen para subida rápida...
                </p>
                <p v-else-if="isUploadingPhoto" class="photo-hint text-indigo">
                  Subiendo foto a Google Drive...
                </p>
                <p v-else-if="photoError" class="photo-hint photo-hint-error">
                  <i class="fa-solid fa-circle-exclamation me-1" aria-hidden="true"></i>
                  {{ photoError }}
                </p>
                <p v-else-if="pendingPhotoBase64" class="photo-hint photo-hint-ready tabular-nums">
                  <i class="fa-solid fa-circle-check me-1" aria-hidden="true"></i>
                  Foto lista (~{{ pendingPhotoKb }} KB). Se subirá a Drive al guardar.
                </p>
                <p v-else class="photo-hint">
                  {{
                    isTouchDevice
                      ? 'Usa la cámara o elige una foto de tu galería. Se optimiza automáticamente.'
                      : 'Sube una imagen desde tu equipo. Se optimiza automáticamente para Drive.'
                  }}
                </p>
              </div>
            </div>

            <div v-if="formError" class="form-alert-error" role="alert">
              <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
              <div class="flex-grow-1">
                <p>{{ formError }}</p>
                <div v-if="allowSaveWithoutPhoto" class="mt-2">
                  <button
                    type="button"
                    class="btn-app btn-app-ghost btn-app-sm"
                    :disabled="isSubmitting"
                    @click="saveIgnoringPendingPhoto"
                  >
                    Guardar ficha sin subir la foto nueva
                  </button>
                </div>
              </div>
            </div>

            <!-- Datos principales -->
            <div class="row g-3 mt-1">
              <div class="col-12 col-md-7">
                <label for="pf-name" class="label-app">Nombre completo *</label>
                <input
                  id="pf-name"
                  v-model.trim="form.name"
                  type="text"
                  class="input-app"
                  placeholder="Ej. Martina Ignacia Rojas"
                  autocomplete="name"
                  required
                />
              </div>

              <div class="col-12 col-md-5">
                <label for="pf-rut" class="label-app">RUT *</label>
                <input
                  id="pf-rut"
                  :value="form.rut"
                  type="text"
                  class="input-app tabular-nums"
                  placeholder="21.345.678-K"
                  inputmode="text"
                  maxlength="13"
                  required
                  @input="handleRutInput"
                />
              </div>

              <div class="col-12">
                <label for="pf-comunidad" class="label-app">Comunidad</label>
                <select id="pf-comunidad" v-model="form.comunidad" class="select-app">
                  <option value="">Seleccionar comunidad</option>
                  <option
                    v-for="com in comunidadOptions"
                    :key="com"
                    :value="com"
                  >
                    {{ com }}
                  </option>
                </select>
              </div>

              <div class="col-12 col-md-4">
                <label for="pf-birth" class="label-app d-flex justify-content-between align-items-center">
                  <span>Fecha de nacimiento</span>
                  <span v-if="calculatedAge > 0" class="age-inline tabular-nums">
                    {{ calculatedAge }} años
                  </span>
                </label>
                <input
                  id="pf-birth"
                  v-model="form.fechaNacimiento"
                  type="date"
                  class="input-app tabular-nums"
                />
              </div>

              <div class="col-12 col-md-4">
                <label for="pf-phone" class="label-app">Teléfono</label>
                <input
                  id="pf-phone"
                  v-model.trim="form.telefono"
                  type="tel"
                  class="input-app tabular-nums"
                  placeholder="+56 9 1234 5678"
                  autocomplete="tel"
                />
              </div>

              <div class="col-12 col-md-4">
                <label for="pf-email" class="label-app">Correo electrónico</label>
                <input
                  id="pf-email"
                  v-model.trim="form.email"
                  type="email"
                  class="input-app"
                  placeholder="correo@ejemplo.cl"
                  autocomplete="email"
                />
              </div>
            </div>

            <!-- Sección Dirección + Ubicación exacta (Google Places New + Google Maps interactivo) -->
            <div ref="locationSectionRef" class="location-section mt-3">
              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                <label for="pf-address" class="label-app mb-0">
                  Dirección y ubicación exacta
                </label>
                <span
                  v-if="hasCoords"
                  class="coords-status is-set tabular-nums"
                >
                  <i class="fa-solid fa-location-dot" aria-hidden="true"></i>
                  Pin fijado ({{ formattedCoords }})
                </span>
                <span v-else class="coords-status">
                  Sin pin GPS aún
                </span>
              </div>

              <div class="address-input-wrap">
                <input
                  id="pf-address"
                  ref="addressInputRef"
                  v-model="form.comuna"
                  type="text"
                  class="input-app address-input"
                  placeholder="Escribe calle, número y comuna en Chile"
                  autocomplete="off"
                  role="combobox"
                  aria-autocomplete="list"
                  :aria-expanded="showSuggestionsPanel"
                  aria-controls="pf-address-suggestions"
                  @input="handleAddressInput"
                  @focus="handleAddressFocus"
                  @blur="handleAddressBlur"
                  @keydown="handleAddressKeydown"
                />

                <div class="address-input-adornments">
                  <span
                    v-if="isLoadingSuggestions || isResolvingPlace"
                    class="address-spinner"
                    aria-hidden="true"
                  >
                    <i class="fa-solid fa-spinner fa-spin"></i>
                  </span>

                  <button
                    v-if="form.comuna"
                    type="button"
                    class="address-clear-btn"
                    aria-label="Limpiar dirección"
                    @mousedown.prevent
                    @click="clearAddressInput"
                  >
                    <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                  </button>

                  <span
                    v-else-if="placesAvailable"
                    class="places-indicator"
                    title="Autocompletado de Google Maps activo"
                    aria-hidden="true"
                  >
                    <i class="fa-solid fa-magnifying-glass-location"></i>
                  </span>
                </div>
              </div>

              <!-- Dropdown propio de sugerencias Google Places (New), en flujo normal para evitar recortes del modal -->
              <Transition name="dropdown-pop">
                <div
                  v-if="showSuggestionsPanel"
                  id="pf-address-suggestions"
                  class="address-suggestions-panel"
                  role="listbox"
                  aria-label="Sugerencias de direcciones en Chile"
                >
                  <div class="address-suggestions-head">
                    <span class="address-suggestions-title">
                      <i class="fa-solid fa-location-dot" aria-hidden="true"></i>
                      <span>Sugerencias en Chile</span>
                    </span>
                    <button
                      type="button"
                      class="address-suggestions-close"
                      aria-label="Cerrar sugerencias"
                      @mousedown.prevent
                      @click="closeSuggestions"
                    >
                      <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                      <span>Cerrar</span>
                    </button>
                  </div>

                  <div v-if="isLoadingSuggestions && addressSuggestions.length === 0" class="address-suggestions-state">
                    <i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                    <span>Buscando direcciones en Google Maps...</span>
                  </div>

                  <div v-else-if="suggestionsError" class="address-suggestions-state is-error">
                    <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
                    <span>{{ suggestionsError }}</span>
                  </div>

                  <ul v-else-if="addressSuggestions.length > 0" class="address-suggestions-list">
                    <li
                      v-for="(item, idx) in addressSuggestions"
                      :key="item.placeId || idx"
                      role="option"
                      :aria-selected="highlightedIndex === idx"
                    >
                      <button
                        type="button"
                        class="address-suggestion-item"
                        :class="{ 'is-highlighted': highlightedIndex === idx }"
                        :disabled="isResolvingPlace"
                        @mousedown.prevent
                        @click="selectSuggestion(item)"
                      >
                        <span class="address-suggestion-icon" aria-hidden="true">
                          <i class="fa-solid fa-map-pin"></i>
                        </span>
                        <span class="address-suggestion-copy">
                          <span class="address-suggestion-main">{{ item.mainText }}</span>
                          <span v-if="item.secondaryText" class="address-suggestion-sub">
                            {{ item.secondaryText }}
                          </span>
                        </span>
                        <i class="fa-solid fa-chevron-right address-suggestion-go" aria-hidden="true"></i>
                      </button>
                    </li>
                  </ul>

                  <div v-else class="address-suggestions-state">
                    <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
                    <span>Sin coincidencias exactas. Puedes escribir la dirección y fijar el pin en el mapa.</span>
                  </div>
                </div>
              </Transition>

              <div class="location-toolbar mt-2">
                <button
                  type="button"
                  class="btn-app btn-app-sm"
                  :class="showPinMap ? 'btn-app-primary' : 'btn-app-soft'"
                  @click="togglePinMap"
                >
                  <i class="fa-solid fa-map-pin" aria-hidden="true"></i>
                  <span>{{ showPinMap ? 'Ocultar mapa de pin' : 'Fijar pin exacto en el mapa' }}</span>
                </button>

                <button
                  type="button"
                  class="btn-app btn-app-ghost btn-app-sm"
                  :disabled="isLocatingGps"
                  @click="useCurrentGpsLocation"
                >
                  <i
                    class="fa-solid"
                    :class="isLocatingGps ? 'fa-spinner fa-spin' : 'fa-location-crosshairs'"
                    aria-hidden="true"
                  ></i>
                  <span>Usar mi ubicación GPS</span>
                </button>

                <button
                  v-if="hasCoords || form.comuna.trim()"
                  type="button"
                  class="btn-app btn-app-ghost btn-app-sm"
                  @click="openGoogleMaps(hasCoords ? form.coords : form.comuna)"
                >
                  <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
                  <span>Ver en Google Maps</span>
                </button>
              </div>

              <p v-if="locationNotice" class="location-notice" :class="{ 'is-error': locationNoticeError }">
                {{ locationNotice }}
              </p>

              <!-- Mini-mapa Google Maps interactivo (Calle / Satélite) para ajustar la casa exacta -->
              <Transition name="dropdown-pop">
                <div v-if="showPinMap" class="pin-map-box mt-2">
                  <div class="pin-map-help">
                    <span>
                      <i class="fa-solid fa-hand-pointer me-1" aria-hidden="true"></i>
                      Toca el mapa o arrastra el pin sobre la casa exacta (puedes cambiar a Satélite).
                    </span>
                    <div class="d-flex align-items-center gap-2">
                      <button
                        v-if="form.comuna.trim()"
                        type="button"
                        class="pin-inline-btn"
                        :disabled="isGeocodingAddress || isLoadingMiniMap"
                        @click="geocodeAddressToPin"
                      >
                        <i
                          class="fa-solid"
                          :class="isGeocodingAddress ? 'fa-spinner fa-spin' : 'fa-crosshairs'"
                          aria-hidden="true"
                        ></i>
                        <span>Centrar por dirección</span>
                      </button>
                      <button
                        v-if="hasCoords"
                        type="button"
                        class="pin-inline-btn is-danger"
                        @click="clearCoords"
                      >
                        <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                        <span>Limpiar pin</span>
                      </button>
                    </div>
                  </div>

                  <div class="pin-map-stage">
                    <div ref="miniMapEl" class="pin-map-canvas"></div>

                    <div v-if="isLoadingMiniMap" class="pin-map-overlay">
                      <i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                      <span>Cargando Google Maps...</span>
                    </div>

                    <div v-else-if="miniMapError" class="pin-map-overlay is-error" role="alert">
                      <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
                      <span>{{ miniMapError }}</span>
                      <button
                        v-if="placesAvailable"
                        type="button"
                        class="btn-app btn-app-soft btn-app-sm mt-1"
                        @click="initMiniMap"
                      >
                        Reintentar
                      </button>
                    </div>
                  </div>
                </div>
              </Transition>
            </div>
          </form>

          <div class="app-modal-footer">
            <button
              type="button"
              class="btn-app btn-app-ghost"
              :disabled="isSubmitting"
              @click="handleClose"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="pionero-form"
              class="btn-app btn-app-primary"
              :disabled="isSubmitting || isCompressingPhoto"
            >
              <i
                class="fa-solid"
                :class="isSubmitting ? 'fa-spinner fa-spin' : 'fa-floppy-disk'"
                aria-hidden="true"
              ></i>
              <span>{{ submitLabel }}</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { useAppStore } from '../stores/useAppStore';
import {
  calcularEdad,
  formatRut,
  openGoogleMaps,
  normalizarComunidad,
  claveComunidad,
} from '../utils/helpers';
import { getDriveThumbUrl, compressImageToBase64 } from '../utils/image';
import {
  hasGoogleMapsKey,
  loadGoogleMaps,
  createAutocompleteSessionToken,
  fetchChileAddressSuggestions,
  fetchAddressPlaceDetails,
  searchChileAddress,
} from '../services/googleMaps';

const DEFAULT_CENTER = { lat: -33.4569, lng: -70.6482 }; // Santiago, Chile
const OFFICIAL_COMMUNITIES = ['Kuyenquitral', 'Antumawida', 'Kayisaya', 'Quriqala'];
const AUTOCOMPLETE_DEBOUNCE_MS = 280;
const AUTOCOMPLETE_MIN_CHARS = 3;

function toInputDate(fechaStr) {
  if (!fechaStr) return '';
  const raw = String(fechaStr).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return raw.slice(0, 10);
  }
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(raw)) {
    const [d, m, y] = raw.split('/').map((v) => v.padStart(2, '0'));
    return `${y}-${m}-${d}`;
  }
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return '';
}

function parseIncomingCoords(rawCoords) {
  if (Array.isArray(rawCoords) && rawCoords.length >= 2) {
    const lat = Number(rawCoords[0]);
    const lng = Number(rawCoords[1]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return [lat, lng];
    }
  }
  if (typeof rawCoords === 'string' && rawCoords.includes(',')) {
    const parts = rawCoords.split(',').map((v) => Number(v.trim()));
    if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      return [parts[0], parts[1]];
    }
  }
  return null;
}

function createPinMarkerIcon(googleMaps) {
  const svg = `<svg width="34" height="44" viewBox="0 0 34 44" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M17 1.5C8.44 1.5 1.5 8.44 1.5 17C1.5 28.15 15.2 41.3 16.28 42.32C16.68 42.7 17.32 42.7 17.72 42.32C18.8 41.3 32.5 28.15 32.5 17C32.5 8.44 25.56 1.5 17 1.5Z" fill="#3F1068" stroke="#FFD700" stroke-width="2.5"/><circle cx="17" cy="16.5" r="5.5" fill="#FFD700"/></svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new googleMaps.Size(34, 44),
    anchor: new googleMaps.Point(17, 43),
  };
}

const props = defineProps({
  show: {
    type: Boolean,
    default: false,
  },
  pionero: {
    type: Object,
    default: null,
  },
});

const emit = defineEmits(['close', 'saved']);

const store = useAppStore();
const modalTitleId = 'pionero-form-modal-title';

const cameraInputRef = ref(null);
const galleryInputRef = ref(null);
const addressInputRef = ref(null);
const locationSectionRef = ref(null);
const miniMapEl = ref(null);

const isTouchDevice = ref(false);
const isCompressingPhoto = ref(false);
const isUploadingPhoto = ref(false);
const isSubmitting = ref(false);
const previewFailed = ref(false);
const pendingPhotoBase64 = ref('');
const photoError = ref('');
const formError = ref('');
const allowSaveWithoutPhoto = ref(false);

// Estado de Google Places (New) + Mini-mapa Google Maps
const placesAvailable = computed(() => hasGoogleMapsKey());
const addressSuggestions = ref([]);
const isSuggestionsOpen = ref(false);
const isLoadingSuggestions = ref(false);
const isResolvingPlace = ref(false);
const suggestionsError = ref('');
const hasSearchedSuggestions = ref(false);
const highlightedIndex = ref(-1);

const showPinMap = ref(false);
const isLoadingMiniMap = ref(false);
const miniMapError = ref('');
const isLocatingGps = ref(false);
const isGeocodingAddress = ref(false);
const locationNotice = ref('');
const locationNoticeError = ref(false);

let pointerMediaQuery = null;
let googleMapsRef = null;
let placesSessionToken = null;
let suggestionsDebounceTimer = null;
let blurCloseTimer = null;
let suggestionsRequestSeq = 0;

let miniMap = null;
let pinMarker = null;
let miniMapInitSeq = 0;

const form = reactive({
  id: '',
  name: '',
  rut: '',
  comunidad: '',
  fechaNacimiento: '',
  telefono: '',
  email: '',
  comuna: '',
  photoUrl: null,
  coords: null,
});

const isEditing = computed(() => Boolean(props.pionero));

const comunidadOptions = computed(() => {
  const seen = new Map();
  const addOption = (raw) => {
    const clean = normalizarComunidad(raw);
    if (!clean || clean === 'Sin comunidad') return;
    const key = claveComunidad(clean);
    if (!seen.has(key)) seen.set(key, clean);
  };
  OFFICIAL_COMMUNITIES.forEach(addOption);
  (store.comunidades || []).forEach(addOption);
  if (form.comunidad) addOption(form.comunidad);
  return Array.from(seen.values());
});

const effectivePhotoUrl = computed(() => {
  if (pendingPhotoBase64.value) return pendingPhotoBase64.value;
  if (!form.photoUrl) return '';
  return getDriveThumbUrl(form.photoUrl, 320);
});

const pendingPhotoKb = computed(() => {
  if (!pendingPhotoBase64.value) return 0;
  return Math.max(1, Math.round((pendingPhotoBase64.value.length * 0.75) / 1024));
});

const formInitials = computed(() => {
  const name = String(form.name || '').trim();
  if (!name) return '';
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
});

const calculatedAge = computed(() => calcularEdad(form.fechaNacimiento));

const hasCoords = computed(
  () =>
    Array.isArray(form.coords) &&
    form.coords.length >= 2 &&
    Number.isFinite(Number(form.coords[0])) &&
    Number.isFinite(Number(form.coords[1]))
);

const formattedCoords = computed(() => {
  if (!hasCoords.value) return '';
  return `${Number(form.coords[0]).toFixed(5)}, ${Number(form.coords[1]).toFixed(5)}`;
});

const showSuggestionsPanel = computed(
  () =>
    isSuggestionsOpen.value &&
    (isLoadingSuggestions.value ||
      Boolean(suggestionsError.value) ||
      addressSuggestions.value.length > 0 ||
      hasSearchedSuggestions.value)
);

const submitLabel = computed(() => {
  if (isUploadingPhoto.value) return 'Subiendo foto...';
  if (isSubmitting.value) return 'Guardando...';
  return isEditing.value ? 'Guardar cambios' : 'Guardar pioner@';
});

function syncPointerMode() {
  if (!pointerMediaQuery) return;
  isTouchDevice.value = Boolean(pointerMediaQuery.matches);
}

function resetSuggestionsState(resetToken = false) {
  if (suggestionsDebounceTimer) {
    clearTimeout(suggestionsDebounceTimer);
    suggestionsDebounceTimer = null;
  }
  if (blurCloseTimer) {
    clearTimeout(blurCloseTimer);
    blurCloseTimer = null;
  }
  suggestionsRequestSeq += 1;
  addressSuggestions.value = [];
  isSuggestionsOpen.value = false;
  isLoadingSuggestions.value = false;
  suggestionsError.value = '';
  hasSearchedSuggestions.value = false;
  highlightedIndex.value = -1;
  if (resetToken) {
    placesSessionToken = null;
  }
}

function closeSuggestions() {
  if (blurCloseTimer) {
    clearTimeout(blurCloseTimer);
    blurCloseTimer = null;
  }
  isSuggestionsOpen.value = false;
  highlightedIndex.value = -1;
}

function populateForm() {
  const p = props.pionero;
  form.id = p?.id || '';
  form.name = p?.name || '';
  form.rut = p?.rut ? formatRut(p.rut) : '';
  form.comunidad = p?.comunidad ? normalizarComunidad(p.comunidad) : '';
  form.fechaNacimiento = toInputDate(p?.fechaNacimiento);
  form.telefono = p?.telefono || '';
  form.email = p?.email || '';
  form.comuna = p?.comuna || '';
  form.photoUrl = p?.photoUrl || null;
  form.coords = parseIncomingCoords(p?.coords);

  pendingPhotoBase64.value = '';
  previewFailed.value = false;
  photoError.value = '';
  formError.value = '';
  allowSaveWithoutPhoto.value = false;
  locationNotice.value = '';
  locationNoticeError.value = false;
  miniMapError.value = '';
  showPinMap.value = false;
  resetSuggestionsState(true);
}

function handleRutInput(event) {
  form.rut = formatRut(event.target.value);
}

function triggerCameraPicker() {
  cameraInputRef.value?.click();
}

function triggerGalleryPicker() {
  galleryInputRef.value?.click();
}

async function handlePhotoSelect(event) {
  const file = event.target?.files?.[0];
  if (event.target) event.target.value = '';
  if (!file) return;

  photoError.value = '';
  formError.value = '';
  allowSaveWithoutPhoto.value = false;
  previewFailed.value = false;
  isCompressingPhoto.value = true;

  try {
    const compressed = await compressImageToBase64(file, 640, 0.78);
    pendingPhotoBase64.value = compressed;
  } catch (err) {
    photoError.value = err?.message || 'No se pudo procesar la imagen seleccionada.';
  } finally {
    isCompressingPhoto.value = false;
  }
}

function clearPhoto() {
  pendingPhotoBase64.value = '';
  form.photoUrl = null;
  photoError.value = '';
  previewFailed.value = false;
  allowSaveWithoutPhoto.value = false;
}

function ensurePlacesLoaded() {
  if (!hasGoogleMapsKey()) return Promise.resolve(null);
  return loadGoogleMaps()
    .then(({ googleMaps, placesLib }) => {
      googleMapsRef = googleMaps;
      return placesLib;
    })
    .catch(() => null);
}

function handleAddressInput() {
  if (suggestionsDebounceTimer) {
    clearTimeout(suggestionsDebounceTimer);
    suggestionsDebounceTimer = null;
  }

  const query = form.comuna.trim();
  suggestionsError.value = '';
  highlightedIndex.value = -1;

  if (query.length < AUTOCOMPLETE_MIN_CHARS) {
    suggestionsRequestSeq += 1;
    addressSuggestions.value = [];
    isLoadingSuggestions.value = false;
    hasSearchedSuggestions.value = false;
    isSuggestionsOpen.value = false;
    if (!query) {
      placesSessionToken = null;
    }
    return;
  }

  if (!hasGoogleMapsKey()) {
    isSuggestionsOpen.value = false;
    return;
  }

  isSuggestionsOpen.value = true;
  isLoadingSuggestions.value = true;
  hasSearchedSuggestions.value = false;

  const currentSeq = ++suggestionsRequestSeq;
  suggestionsDebounceTimer = setTimeout(async () => {
    try {
      const { googleMaps, placesLib } = await loadGoogleMaps();
      if (currentSeq !== suggestionsRequestSeq || !props.show) return;

      googleMapsRef = googleMaps;

      if (!placesSessionToken) {
        placesSessionToken = createAutocompleteSessionToken(placesLib);
      }

      const list = await fetchChileAddressSuggestions(query, placesSessionToken);
      if (currentSeq !== suggestionsRequestSeq || !props.show) return;

      addressSuggestions.value = list;
      hasSearchedSuggestions.value = true;
      isSuggestionsOpen.value = true;
      highlightedIndex.value = list.length > 0 ? 0 : -1;
    } catch (err) {
      if (currentSeq !== suggestionsRequestSeq || !props.show) return;
      addressSuggestions.value = [];
      hasSearchedSuggestions.value = true;
      suggestionsError.value =
        err?.message || 'No se pudieron cargar sugerencias de Google Maps en este momento.';
      isSuggestionsOpen.value = true;
    } finally {
      if (currentSeq === suggestionsRequestSeq) {
        isLoadingSuggestions.value = false;
      }
    }
  }, AUTOCOMPLETE_DEBOUNCE_MS);
}

function handleAddressFocus() {
  if (blurCloseTimer) {
    clearTimeout(blurCloseTimer);
    blurCloseTimer = null;
  }
  if (
    form.comuna.trim().length >= AUTOCOMPLETE_MIN_CHARS &&
    (addressSuggestions.value.length > 0 || Boolean(suggestionsError.value))
  ) {
    isSuggestionsOpen.value = true;
  }
}

function handleAddressBlur() {
  if (blurCloseTimer) clearTimeout(blurCloseTimer);
  blurCloseTimer = setTimeout(() => {
    isSuggestionsOpen.value = false;
  }, 160);
}

function handleAddressKeydown(event) {
  if (!showSuggestionsPanel.value) return;

  if (event.key === 'ArrowDown') {
    if (addressSuggestions.value.length > 0) {
      event.preventDefault();
      highlightedIndex.value = (highlightedIndex.value + 1) % addressSuggestions.value.length;
    }
    return;
  }

  if (event.key === 'ArrowUp') {
    if (addressSuggestions.value.length > 0) {
      event.preventDefault();
      highlightedIndex.value =
        highlightedIndex.value <= 0
          ? addressSuggestions.value.length - 1
          : highlightedIndex.value - 1;
    }
    return;
  }

  if (event.key === 'Enter') {
    event.preventDefault();
    const target =
      addressSuggestions.value[highlightedIndex.value] || addressSuggestions.value[0];
    if (target) {
      selectSuggestion(target);
    }
    return;
  }

  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    closeSuggestions();
  }
}

function clearAddressInput() {
  form.comuna = '';
  resetSuggestionsState(true);
  nextTick(() => {
    addressInputRef.value?.focus();
  });
}

async function selectSuggestion(item) {
  if (!item || isResolvingPlace.value) return;

  if (suggestionsDebounceTimer) {
    clearTimeout(suggestionsDebounceTimer);
    suggestionsDebounceTimer = null;
  }
  suggestionsRequestSeq += 1;
  isSuggestionsOpen.value = false;
  highlightedIndex.value = -1;
  suggestionsError.value = '';
  isResolvingPlace.value = true;
  locationNotice.value = 'Obteniendo coordenadas exactas...';
  locationNoticeError.value = false;

  // Muestra inmediatamente el texto mientras se resuelven coordenadas exactas
  form.comuna = item.fullText || item.mainText || form.comuna;

  try {
    const details = await fetchAddressPlaceDetails(item.prediction);
    // Reinicia el token de sesión tras completar la selección
    placesSessionToken = null;
    addressSuggestions.value = [];
    hasSearchedSuggestions.value = false;

    if (!props.show) return;

    if (details) {
      if (details.address) {
        form.comuna = details.address;
      }
      locationNotice.value =
        'Dirección y coordenadas exactas capturadas desde Google Maps. Puedes ajustar el pin si hace falta.';
      locationNoticeError.value = false;

      if (!showPinMap.value) {
        form.coords = [
          Number(Number(details.lat).toFixed(6)),
          Number(Number(details.lng).toFixed(6)),
        ];
        showPinMap.value = true;
        await initMiniMap();
      } else {
        setPinCoords(details.lat, details.lng, true, 17);
      }
    } else {
      locationNotice.value =
        'Dirección seleccionada. Abre el mapa si deseas afinar el pin manualmente.';
      locationNoticeError.value = false;
    }
  } catch {
    placesSessionToken = null;
    locationNotice.value =
      'No se pudieron obtener las coordenadas de esa sugerencia. Intenta fijar el pin en el mapa.';
    locationNoticeError.value = true;
  } finally {
    isResolvingPlace.value = false;
  }
}

function setPinCoords(lat, lng, shouldCenter = true, targetZoom = 17) {
  const cleanLat = Number(Number(lat).toFixed(6));
  const cleanLng = Number(Number(lng).toFixed(6));
  if (!Number.isFinite(cleanLat) || !Number.isFinite(cleanLng)) return;

  // Mantiene [lat, lng] para el store (useAppStore.js) y el backend convierte a "lat,lng" en code.gs
  form.coords = [cleanLat, cleanLng];

  if (miniMap && googleMapsRef) {
    const position = { lat: cleanLat, lng: cleanLng };
    if (!pinMarker) {
      pinMarker = new googleMapsRef.Marker({
        position,
        map: miniMap,
        draggable: true,
        title: 'Ubicación exacta del pioner@',
        icon: createPinMarkerIcon(googleMapsRef),
      });
      pinMarker.addListener('dragend', () => {
        const pos = pinMarker?.getPosition?.();
        if (!pos) return;
        form.coords = [Number(pos.lat().toFixed(6)), Number(pos.lng().toFixed(6))];
        locationNotice.value = 'Pin ajustado sobre la casa exacta.';
        locationNoticeError.value = false;
      });
    } else {
      pinMarker.setPosition(position);
      if (!pinMarker.getMap()) {
        pinMarker.setMap(miniMap);
      }
    }

    if (shouldCenter) {
      miniMap.panTo(position);
      miniMap.setZoom(targetZoom);
    }
  }
}

function clearCoords() {
  form.coords = null;
  if (pinMarker) {
    if (googleMapsRef?.event) {
      googleMapsRef.event.clearInstanceListeners(pinMarker);
    }
    pinMarker.setMap(null);
    pinMarker = null;
  }
  locationNotice.value = 'Coordenadas eliminadas.';
  locationNoticeError.value = false;
}

function destroyMiniMap() {
  miniMapInitSeq += 1;
  isLoadingMiniMap.value = false;

  if (pinMarker) {
    if (googleMapsRef?.event) {
      googleMapsRef.event.clearInstanceListeners(pinMarker);
    }
    pinMarker.setMap(null);
    pinMarker = null;
  }

  if (miniMap) {
    if (googleMapsRef?.event) {
      googleMapsRef.event.clearInstanceListeners(miniMap);
    }
    miniMap = null;
  }
}

async function initMiniMap() {
  await nextTick();
  if (!miniMapEl.value || !showPinMap.value || !props.show) return;

  destroyMiniMap();
  miniMapError.value = '';

  if (!hasGoogleMapsKey()) {
    miniMapError.value = 'Falta configurar VITE_GOOGLE_MAPS_KEY para mostrar el mapa de Google.';
    return;
  }

  const currentInit = ++miniMapInitSeq;
  isLoadingMiniMap.value = true;

  try {
    const { googleMaps, mapsLib } = await loadGoogleMaps();
    if (currentInit !== miniMapInitSeq || !miniMapEl.value || !showPinMap.value || !props.show) {
      return;
    }

    googleMapsRef = googleMaps;

    const initialCenter = hasCoords.value
      ? { lat: Number(form.coords[0]), lng: Number(form.coords[1]) }
      : DEFAULT_CENTER;
    const initialZoom = hasCoords.value ? 17 : 12;

    miniMap = new mapsLib.Map(miniMapEl.value, {
      center: initialCenter,
      zoom: initialZoom,
      mapTypeId: 'roadmap',
      mapTypeControl: true,
      mapTypeControlOptions: {
        position: googleMaps.ControlPosition.TOP_LEFT,
        style: googleMaps.MapTypeControlStyle.HORIZONTAL_BAR,
        mapTypeIds: ['roadmap', 'satellite'],
      },
      streetViewControl: false,
      fullscreenControl: false,
      zoomControl: true,
      gestureHandling: 'greedy',
    });

    if (hasCoords.value) {
      setPinCoords(form.coords[0], form.coords[1], false, 17);
    }

    miniMap.addListener('click', (event) => {
      const lat = event?.latLng?.lat?.();
      const lng = event?.latLng?.lng?.();
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      setPinCoords(lat, lng, false, 17);
      locationNotice.value = 'Pin actualizado en el punto seleccionado.';
      locationNoticeError.value = false;
    });
  } catch (err) {
    if (currentInit !== miniMapInitSeq) return;
    miniMapError.value = err?.message || 'No se pudo cargar Google Maps en este momento.';
  } finally {
    if (currentInit === miniMapInitSeq) {
      isLoadingMiniMap.value = false;
    }
  }
}

async function togglePinMap() {
  showPinMap.value = !showPinMap.value;
  if (showPinMap.value) {
    await initMiniMap();
  } else {
    destroyMiniMap();
  }
}

function useCurrentGpsLocation() {
  if (!navigator.geolocation) {
    locationNotice.value = 'Este navegador no admite geolocalización GPS.';
    locationNoticeError.value = true;
    return;
  }

  isLocatingGps.value = true;
  locationNotice.value = 'Obteniendo ubicación GPS...';
  locationNoticeError.value = false;

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords;
      isLocatingGps.value = false;
      locationNotice.value = 'Ubicación GPS capturada. Puedes ajustar el pin si hace falta.';
      locationNoticeError.value = false;

      if (!showPinMap.value) {
        form.coords = [Number(latitude.toFixed(6)), Number(longitude.toFixed(6))];
        showPinMap.value = true;
        await initMiniMap();
      } else {
        setPinCoords(latitude, longitude, true, 17);
      }
    },
    (err) => {
      isLocatingGps.value = false;
      locationNoticeError.value = true;
      if (err.code === 1) {
        locationNotice.value =
          'Permiso de ubicación denegado. Puedes fijar el pin manualmente en el mapa.';
      } else {
        locationNotice.value =
          'No se pudo obtener la señal GPS. Intenta fijar el pin manualmente.';
      }
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
  );
}

async function geocodeAddressToPin() {
  const query = form.comuna.trim();
  if (!query) return;

  if (!hasGoogleMapsKey()) {
    locationNotice.value = 'Falta configurar VITE_GOOGLE_MAPS_KEY para buscar la dirección.';
    locationNoticeError.value = true;
    return;
  }

  isGeocodingAddress.value = true;
  locationNotice.value = 'Buscando dirección exacta en Google Maps...';
  locationNoticeError.value = false;
  closeSuggestions();

  try {
    const result = await searchChileAddress(query);
    if (result) {
      setPinCoords(result.lat, result.lng, true, 17);
      locationNotice.value =
        'Pin centrado con Google Maps. Arrástralo en modo Satélite si necesitas afinar la casa.';
      locationNoticeError.value = false;
      return;
    }

    locationNotice.value =
      'No se encontró esa dirección exacta en Chile. Toca el mapa para fijar el pin manualmente.';
    locationNoticeError.value = true;
  } catch {
    locationNotice.value =
      'No se pudo buscar la dirección ahora. Fija el pin tocando el mapa.';
    locationNoticeError.value = true;
  } finally {
    isGeocodingAddress.value = false;
  }
}

function buildPayload(finalPhotoUrl) {
  const existing = props.pionero || {};
  return {
    ...existing,
    id: existing.id || form.rut.trim() || `pionero-${Date.now()}`,
    name: form.name.trim(),
    rut: formatRut(form.rut.trim()),
    comunidad: form.comunidad ? normalizarComunidad(form.comunidad) : '',
    etapa: existing.etapa ?? '',
    fechaNacimiento: form.fechaNacimiento || '',
    telefono: form.telefono.trim(),
    email: form.email.trim(),
    comuna: form.comuna.trim(),
    photoUrl: finalPhotoUrl || null,
    coords: hasCoords.value ? [Number(form.coords[0]), Number(form.coords[1])] : null,
  };
}

async function submitCore(skipPhotoUpload = false) {
  formError.value = '';
  photoError.value = '';
  allowSaveWithoutPhoto.value = false;

  if (!form.name.trim()) {
    formError.value = 'Ingresa el nombre completo del pionero o pionera.';
    return;
  }
  if (!form.rut.trim()) {
    formError.value = 'Ingresa el RUT para identificar la ficha en la planilla.';
    return;
  }

  isSubmitting.value = true;
  let finalPhotoUrl = form.photoUrl;

  try {
    if (pendingPhotoBase64.value && !skipPhotoUpload) {
      isUploadingPhoto.value = true;
      const uploadedUrl = await store.uploadPhoto(
        pendingPhotoBase64.value,
        form.name.trim(),
        formatRut(form.rut.trim())
      );
      isUploadingPhoto.value = false;

      if (!uploadedUrl) {
        photoError.value = 'No se pudo subir la foto a Google Drive.';
        formError.value =
          'Ocurrió un problema al subir la foto. Puedes reintentar o guardar la ficha conservando los demás datos.';
        allowSaveWithoutPhoto.value = true;
        return;
      }

      finalPhotoUrl = uploadedUrl;
      form.photoUrl = uploadedUrl;
      pendingPhotoBase64.value = '';
    }

    const payload = buildPayload(finalPhotoUrl);
    const ok = await store.savePionero(payload);
    if (ok) {
      emit('saved', payload);
      emit('close');
    } else {
      formError.value =
        store.error || 'No se pudo guardar la ficha. Revisa tu conexión e inténtalo nuevamente.';
    }
  } finally {
    isUploadingPhoto.value = false;
    isSubmitting.value = false;
  }
}

function handleSubmit() {
  submitCore(false);
}

function saveIgnoringPendingPhoto() {
  submitCore(true);
}

function handleClose() {
  if (isSubmitting.value) return;
  closeSuggestions();
  emit('close');
}

function handleKeydown(event) {
  if (event.key !== 'Escape' || !props.show || isSubmitting.value) return;
  if (showSuggestionsPanel.value) {
    closeSuggestions();
    return;
  }
  emit('close');
}

function handleDocumentPointerDown(event) {
  if (!isSuggestionsOpen.value) return;
  if (locationSectionRef.value && !locationSectionRef.value.contains(event.target)) {
    closeSuggestions();
  }
}

watch(
  () => [props.show, props.pionero],
  async ([isOpen]) => {
    if (isOpen) {
      populateForm();
      document.body.style.overflow = 'hidden';
      await nextTick();
      // Precarga Google Maps/Places en segundo plano para respuestas inmediatas al tipear
      ensurePlacesLoaded();
    } else {
      document.body.style.overflow = '';
      resetSuggestionsState(true);
      destroyMiniMap();
    }
  },
  { immediate: true }
);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
  document.addEventListener('pointerdown', handleDocumentPointerDown);

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    pointerMediaQuery = window.matchMedia('(pointer: coarse)');
    syncPointerMode();
    if (typeof pointerMediaQuery.addEventListener === 'function') {
      pointerMediaQuery.addEventListener('change', syncPointerMode);
    } else if (typeof pointerMediaQuery.addListener === 'function') {
      pointerMediaQuery.addListener(syncPointerMode);
    }
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
  document.removeEventListener('pointerdown', handleDocumentPointerDown);

  if (pointerMediaQuery) {
    if (typeof pointerMediaQuery.removeEventListener === 'function') {
      pointerMediaQuery.removeEventListener('change', syncPointerMode);
    } else if (typeof pointerMediaQuery.removeListener === 'function') {
      pointerMediaQuery.removeListener(syncPointerMode);
    }
    pointerMediaQuery = null;
  }

  document.body.style.overflow = '';
  resetSuggestionsState(true);
  destroyMiniMap();
});
</script>

<style scoped>
.pionero-form-panel {
  max-width: 680px;
}

.modal-header-icon {
  width: 34px;
  height: 34px;
  border-radius: var(--radius-sm);
  background: var(--surface-soft);
  color: var(--indigo-accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.photo-uploader {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.9rem;
  border-radius: var(--radius-md);
  background: var(--surface-soft);
  border: 1px solid var(--border);
  margin-bottom: 0.9rem;
}

.photo-preview-frame {
  position: relative;
  width: 78px;
  height: 78px;
  border-width: 2.5px;
  border-color: var(--gold-main);
  background: var(--surface);
  font-size: 1.3rem;
}

.photo-initials {
  color: var(--indigo-deep);
}

.photo-placeholder-icon {
  color: var(--indigo-light);
  font-size: 1.45rem;
}

.photo-loading-overlay {
  position: absolute;
  inset: 0;
  background: rgba(46, 8, 84, 0.55);
  color: var(--gold-bright);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.15rem;
}

.photo-uploader-body {
  flex: 1;
  min-width: 0;
}

.photo-actions-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
}

.photo-action-btn {
  min-height: 40px;
}

.photo-hint {
  margin-top: 0.4rem;
  font-size: var(--text-sm);
  color: var(--text-muted);
  line-height: 1.4;
}

.photo-hint-ready {
  color: var(--success);
  font-weight: 600;
}

.photo-hint-error {
  color: var(--danger);
  font-weight: 600;
}

.form-alert-error {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  padding: 0.8rem 0.95rem;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  border: 1px solid rgba(180, 35, 24, 0.25);
  color: var(--danger);
  font-size: var(--text-sm);
  font-weight: 500;
  margin-bottom: 0.75rem;
}

.age-inline {
  color: var(--indigo-accent);
  font-weight: 700;
}

.location-section {
  padding-top: 0.9rem;
  border-top: 1px solid var(--border);
}

.coords-status {
  font-size: var(--text-sm);
  color: var(--text-muted);
  font-weight: 500;
}

.coords-status.is-set {
  color: var(--success);
  font-weight: 600;
}

.address-input-wrap {
  position: relative;
}

.address-input {
  padding-right: 2.75rem;
}

.address-input-adornments {
  position: absolute;
  right: 0.5rem;
  top: 50%;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}

.address-spinner {
  color: var(--indigo-accent);
  font-size: 0.875rem;
  padding: 0 0.2rem;
}

.places-indicator {
  color: var(--indigo-light);
  padding: 0 0.3rem;
  pointer-events: none;
}

.address-clear-btn {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.address-clear-btn:active {
  transform: scale(0.95);
}

@media (hover: hover) {
  .address-clear-btn:hover {
    background: var(--surface-soft);
    color: var(--indigo-deep);
  }
}

.address-clear-btn:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 1px;
}

/* Panel de sugerencias Google Places (New) en flujo normal: nunca se recorta en el modal */
.address-suggestions-panel {
  position: relative;
  z-index: 20;
  margin-top: 0.45rem;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  overflow: hidden;
}

.address-suggestions-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.45rem 0.75rem;
  background: var(--surface-soft);
  border-bottom: 1px solid var(--border);
}

.address-suggestions-title {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-family: var(--font-display);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--indigo-deep);
}

.address-suggestions-title i {
  color: var(--gold-dark);
}

.address-suggestions-close {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-muted);
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.2rem 0.55rem;
  border-radius: var(--radius-pill);
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.address-suggestions-close:active {
  transform: scale(0.98);
}

@media (hover: hover) {
  .address-suggestions-close:hover {
    background: var(--surface-soft);
    border-color: var(--border-strong);
    color: var(--indigo-deep);
  }
}

.address-suggestions-list {
  list-style: none;
  margin: 0;
  padding: 0.25rem;
  max-height: 230px;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.address-suggestion-item {
  width: 100%;
  min-height: 46px;
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.55rem 0.65rem;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.address-suggestion-item.is-highlighted {
  background: var(--surface-soft);
  border-color: var(--border);
}

.address-suggestion-item:active:not(:disabled) {
  transform: scale(0.98);
}

@media (hover: hover) {
  .address-suggestion-item:hover:not(:disabled) {
    background: var(--surface-soft);
    border-color: var(--border);
  }
}

.address-suggestion-item:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: -2px;
}

.address-suggestion-icon {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  color: var(--indigo-accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 0.8rem;
}

.address-suggestion-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.08rem;
}

.address-suggestion-main {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-main);
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.address-suggestion-sub {
  font-size: 0.78rem;
  color: var(--text-muted);
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.address-suggestion-go {
  color: var(--indigo-light);
  font-size: 0.75rem;
  flex-shrink: 0;
  opacity: 0.75;
}

.address-suggestions-state {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.8rem 0.9rem;
  font-size: var(--text-sm);
  color: var(--text-muted);
}

.address-suggestions-state.is-error {
  color: var(--danger);
  background: var(--danger-soft);
}

.location-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.location-notice {
  margin-top: 0.45rem;
  font-size: var(--text-sm);
  color: var(--text-muted);
}

.location-notice.is-error {
  color: var(--danger);
}

.pin-map-box {
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--surface);
  box-shadow: var(--shadow-xs);
}

.pin-map-help {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.55rem 0.75rem;
  background: var(--surface-soft);
  border-bottom: 1px solid var(--border);
  font-size: var(--text-sm);
  color: var(--text-main);
}

.pin-inline-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border: 1px solid transparent;
  background: transparent;
  color: var(--indigo-accent);
  font-size: var(--text-sm);
  font-weight: 600;
  padding: 0.25rem 0.5rem;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.pin-inline-btn:active:not(:disabled) {
  transform: scale(0.98);
}

.pin-inline-btn.is-danger {
  color: var(--danger);
}

@media (hover: hover) {
  .pin-inline-btn:hover:not(:disabled) {
    background: rgba(63, 16, 104, 0.08);
  }
}

.pin-map-stage {
  position: relative;
  width: 100%;
  height: 260px;
  background: var(--bg-app);
}

.pin-map-canvas {
  width: 100%;
  height: 100%;
}

.pin-map-overlay {
  position: absolute;
  inset: 0;
  background: rgba(247, 246, 250, 0.92);
  color: var(--indigo-deep);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 1rem;
  text-align: center;
  font-size: var(--text-sm);
  font-weight: 600;
}

.pin-map-overlay.is-error {
  color: var(--danger);
  background: rgba(254, 240, 238, 0.95);
}

@media (min-width: 768px) {
  .pin-map-stage {
    height: 280px;
  }
}

@media (max-width: 575.98px) {
  .photo-uploader {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>

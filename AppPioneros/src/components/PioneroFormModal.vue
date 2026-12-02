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
          <!-- Sección de foto 100% Web (iPhone / Android / PC) -->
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
              <div class="d-flex flex-wrap align-items-center gap-2">
                <button
                  type="button"
                  class="btn-app btn-app-soft btn-app-sm"
                  :disabled="isCompressingPhoto || isUploadingPhoto || isSubmitting"
                  @click="triggerFilePicker"
                >
                  <i class="fa-solid fa-camera" aria-hidden="true"></i>
                  <span>{{ effectivePhotoUrl ? 'Cambiar foto' : 'Subir o tomar foto' }}</span>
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

              <input
                ref="fileInputRef"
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
                Compatible con cámara o galería en iPhone, Android y PC. Se optimiza automáticamente.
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

            <div class="col-12 col-md-6">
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

            <div class="col-12 col-md-6">
              <label for="pf-etapa" class="label-app">Etapa</label>
              <select id="pf-etapa" v-model="form.etapa" class="select-app">
                <option
                  v-for="stage in STAGE_OPTIONS"
                  :key="stage.value"
                  :value="stage.value"
                >
                  {{ stage.label }}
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

          <!-- Sección Dirección + Ubicación exacta (Google Places + Pin interactivo) -->
          <div class="location-section mt-3">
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
                class="input-app"
                placeholder="Escribe calle, número y comuna en Chile"
                autocomplete="off"
                @keydown.enter="handleAddressEnter"
              />
              <span
                v-if="placesReady"
                class="places-indicator"
                title="Autocompletado de Google Places activo"
              >
                <i class="fa-solid fa-magnifying-glass-location" aria-hidden="true"></i>
              </span>
            </div>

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

            <!-- Mini-mapa Leaflet interactivo para ajustar la casa exacta -->
            <Transition name="dropdown-pop">
              <div v-if="showPinMap" class="pin-map-box mt-2">
                <div class="pin-map-help">
                  <span>
                    <i class="fa-solid fa-hand-pointer me-1" aria-hidden="true"></i>
                    Toca el mapa o arrastra el pin sobre la casa exacta.
                  </span>
                  <div class="d-flex align-items-center gap-2">
                    <button
                      v-if="form.comuna.trim()"
                      type="button"
                      class="pin-inline-btn"
                      :disabled="isGeocodingAddress"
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

                <div ref="miniMapEl" class="pin-map-canvas"></div>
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
import L from 'leaflet';
import { useAppStore } from '../stores/useAppStore';
import {
  calcularEdad,
  formatRut,
  openGoogleMaps,
  normalizarComunidad,
  claveComunidad,
} from '../utils/helpers';
import { getDriveThumbUrl, compressImageToBase64 } from '../utils/image';

const DEFAULT_CENTER = [-33.4569, -70.6482]; // Santiago, Chile

const OFFICIAL_COMMUNITIES = ['Kuyenquitral', 'Antumawida', 'Kayisaya', 'Quriqala'];

const STAGE_OPTIONS = [
  { value: 'SENDERO', label: 'Sendero' },
  { value: 'CUMBRE', label: 'Cumbre' },
  { value: 'ENTREGA CRUZ DEL SUR', label: 'Entrega Cruz del Sur' },
  { value: 'CRUZ DEL SUR', label: 'Cruz del Sur' },
];

// Promesa singleton para cargar Google Maps Places solo una vez sin romper si falla
let googlePlacesLoadPromise = null;

function loadGooglePlacesScript(apiKey) {
  if (!apiKey) return Promise.resolve(false);
  if (window.google?.maps?.places?.Autocomplete) return Promise.resolve(true);
  if (googlePlacesLoadPromise) return googlePlacesLoadPromise;

  googlePlacesLoadPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[data-google-places="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.google?.maps?.places?.Autocomplete)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }

    const prevAuthFailure = window.gm_authFailure;
    window.gm_authFailure = () => {
      if (typeof prevAuthFailure === 'function') prevAuthFailure();
      resolve(false);
    };

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&libraries=places&language=es&region=CL&loading=async`;
    script.async = true;
    script.defer = true;
    script.dataset.googlePlaces = 'true';
    script.onload = async () => {
      try {
        if (typeof window.google?.maps?.importLibrary === 'function') {
          await window.google.maps.importLibrary('places');
        }
      } catch {
        // Fallback silencioso si Places no está habilitado para esta API key
      }
      resolve(Boolean(window.google?.maps?.places?.Autocomplete));
    };
    script.onerror = () => {
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return googlePlacesLoadPromise;
}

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

function normalizeStageValue(rawEtapa) {
  const upper = String(rawEtapa || 'SENDERO').trim().toUpperCase();
  const valid = STAGE_OPTIONS.map((s) => s.value);
  return valid.includes(upper) ? upper : 'SENDERO';
}

function createPinIcon() {
  return L.divIcon({
    className: 'aj-pin-wrapper',
    html: `<svg width="34" height="44" viewBox="0 0 34 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M17 1.5C8.44 1.5 1.5 8.44 1.5 17C1.5 28.15 15.2 41.3 16.28 42.32C16.68 42.7 17.32 42.7 17.72 42.32C18.8 41.3 32.5 28.15 32.5 17C32.5 8.44 25.56 1.5 17 1.5Z" fill="#3F1068" stroke="#FFD700" stroke-width="2.5"/>
      <circle cx="17" cy="16.5" r="5.5" fill="#FFD700"/>
    </svg>`,
    iconSize: [34, 44],
    iconAnchor: [17, 43],
  });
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

const fileInputRef = ref(null);
const addressInputRef = ref(null);
const miniMapEl = ref(null);

const isCompressingPhoto = ref(false);
const isUploadingPhoto = ref(false);
const isSubmitting = ref(false);
const previewFailed = ref(false);
const pendingPhotoBase64 = ref('');
const photoError = ref('');
const formError = ref('');
const allowSaveWithoutPhoto = ref(false);

const placesReady = ref(false);
const showPinMap = ref(false);
const isLocatingGps = ref(false);
const isGeocodingAddress = ref(false);
const locationNotice = ref('');
const locationNoticeError = ref(false);

let autocompleteInstance = null;
let miniMap = null;
let pinMarker = null;
let invalidateTimer = null;

const form = reactive({
  id: '',
  name: '',
  rut: '',
  comunidad: '',
  etapa: 'SENDERO',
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
  // Aproximación de tamaño binario en KB desde base64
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
    !Number.isNaN(Number(form.coords[0])) &&
    !Number.isNaN(Number(form.coords[1]))
);

const formattedCoords = computed(() => {
  if (!hasCoords.value) return '';
  return `${Number(form.coords[0]).toFixed(5)}, ${Number(form.coords[1]).toFixed(5)}`;
});

const submitLabel = computed(() => {
  if (isUploadingPhoto.value) return 'Subiendo foto...';
  if (isSubmitting.value) return 'Guardando...';
  return isEditing.value ? 'Guardar cambios' : 'Guardar pioner@';
});

function populateForm() {
  const p = props.pionero;
  form.id = p?.id || '';
  form.name = p?.name || '';
  form.rut = p?.rut ? formatRut(p.rut) : '';
  form.comunidad = p?.comunidad ? normalizarComunidad(p.comunidad) : '';
  form.etapa = normalizeStageValue(p?.etapa);
  form.fechaNacimiento = toInputDate(p?.fechaNacimiento);
  form.telefono = p?.telefono || '';
  form.email = p?.email || '';
  form.comuna = p?.comuna || '';
  form.photoUrl = p?.photoUrl || null;
  form.coords =
    Array.isArray(p?.coords) && p.coords.length >= 2
      ? [Number(p.coords[0]), Number(p.coords[1])]
      : null;

  pendingPhotoBase64.value = '';
  previewFailed.value = false;
  photoError.value = '';
  formError.value = '';
  allowSaveWithoutPhoto.value = false;
  locationNotice.value = '';
  locationNoticeError.value = false;
  showPinMap.value = false;
}

function handleRutInput(event) {
  form.rut = formatRut(event.target.value);
}

function triggerFilePicker() {
  fileInputRef.value?.click();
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

function setPinCoords(lat, lng, shouldFly = true) {
  const cleanLat = Number(Number(lat).toFixed(6));
  const cleanLng = Number(Number(lng).toFixed(6));
  if (Number.isNaN(cleanLat) || Number.isNaN(cleanLng)) return;

  form.coords = [cleanLat, cleanLng];

  if (miniMap) {
    if (!pinMarker) {
      pinMarker = L.marker([cleanLat, cleanLng], {
        draggable: true,
        icon: createPinIcon(),
      }).addTo(miniMap);
      pinMarker.on('dragend', () => {
        const pos = pinMarker.getLatLng();
        form.coords = [Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6))];
      });
    } else {
      pinMarker.setLatLng([cleanLat, cleanLng]);
    }
    if (shouldFly) {
      miniMap.setView([cleanLat, cleanLng], Math.max(miniMap.getZoom(), 16), { animate: true });
    }
  }
}

function clearCoords() {
  form.coords = null;
  if (pinMarker && miniMap) {
    miniMap.removeLayer(pinMarker);
    pinMarker = null;
  }
  locationNotice.value = 'Coordenadas eliminadas.';
  locationNoticeError.value = false;
}

function destroyMiniMap() {
  if (invalidateTimer) {
    clearTimeout(invalidateTimer);
    invalidateTimer = null;
  }
  if (pinMarker && miniMap) {
    miniMap.removeLayer(pinMarker);
  }
  pinMarker = null;
  if (miniMap) {
    miniMap.remove();
    miniMap = null;
  }
}

async function initMiniMap() {
  await nextTick();
  if (!miniMapEl.value) return;
  destroyMiniMap();

  const initialCenter = hasCoords.value ? form.coords : DEFAULT_CENTER;
  const initialZoom = hasCoords.value ? 16 : 12;

  miniMap = L.map(miniMapEl.value, {
    center: initialCenter,
    zoom: initialZoom,
    zoomControl: true,
  });

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(miniMap);

  if (hasCoords.value) {
    setPinCoords(form.coords[0], form.coords[1], false);
  }

  miniMap.on('click', (e) => {
    setPinCoords(e.latlng.lat, e.latlng.lng, false);
    locationNotice.value = 'Pin actualizado en el punto seleccionado.';
    locationNoticeError.value = false;
  });

  invalidateTimer = setTimeout(() => {
    miniMap?.invalidateSize();
  }, 150);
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
        setPinCoords(latitude, longitude, true);
      }
    },
    (err) => {
      isLocatingGps.value = false;
      locationNoticeError.value = true;
      if (err.code === 1) {
        locationNotice.value = 'Permiso de ubicación denegado. Puedes fijar el pin manualmente en el mapa.';
      } else {
        locationNotice.value = 'No se pudo obtener la señal GPS. Intenta fijar el pin manualmente.';
      }
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
  );
}

async function geocodeAddressToPin() {
  const query = form.comuna.trim();
  if (!query) return;

  isGeocodingAddress.value = true;
  locationNotice.value = 'Buscando dirección en el mapa...';
  locationNoticeError.value = false;

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=cl&q=${encodeURIComponent(
      query
    )}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('Error de búsqueda');
    const results = await res.json();
    if (Array.isArray(results) && results.length > 0) {
      const lat = parseFloat(results[0].lat);
      const lng = parseFloat(results[0].lon);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        setPinCoords(lat, lng, true);
        locationNotice.value = 'Pin centrado en la dirección. Arrástralo para afinar la casa exacta.';
        locationNoticeError.value = false;
        return;
      }
    }
    locationNotice.value = 'No se encontró esa dirección exacta. Toca el mapa para fijar el pin manualmente.';
    locationNoticeError.value = true;
  } catch {
    locationNotice.value = 'No se pudo buscar la dirección ahora. Fija el pin tocando el mapa.';
    locationNoticeError.value = true;
  } finally {
    isGeocodingAddress.value = false;
  }
}

function teardownGooglePlaces() {
  if (autocompleteInstance && window.google?.maps?.event) {
    window.google.maps.event.clearInstanceListeners(autocompleteInstance);
  }
  autocompleteInstance = null;
}

async function initGooglePlaces() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_KEY;
  if (!apiKey) {
    placesReady.value = false;
    return;
  }

  const loaded = await loadGooglePlacesScript(apiKey);
  if (!loaded || !props.show || !addressInputRef.value) {
    placesReady.value = false;
    return;
  }

  teardownGooglePlaces();
  try {
    autocompleteInstance = new window.google.maps.places.Autocomplete(addressInputRef.value, {
      componentRestrictions: { country: 'cl' },
      fields: ['formatted_address', 'geometry', 'name'],
    });
    placesReady.value = true;

    autocompleteInstance.addListener('place_changed', () => {
      const place = autocompleteInstance?.getPlace?.();
      if (!place) return;
      const addr = place.formatted_address || place.name || '';
      if (addr) form.comuna = addr;

      const loc = place.geometry?.location;
      if (loc && typeof loc.lat === 'function' && typeof loc.lng === 'function') {
        setPinCoords(loc.lat(), loc.lng(), true);
        locationNotice.value = 'Dirección y coordenadas exactas capturadas desde Google Maps.';
        locationNoticeError.value = false;
      }
    });
  } catch {
    placesReady.value = false;
  }
}

function handleAddressEnter(event) {
  // Evita enviar el formulario si el usuario está eligiendo una sugerencia de Google Places
  const pacOpen = document.querySelector('.pac-container');
  if (pacOpen && window.getComputedStyle(pacOpen).display !== 'none') {
    event.preventDefault();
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
    etapa: normalizeStageValue(form.etapa),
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
      formError.value = store.error || 'No se pudo guardar la ficha. Revisa tu conexión e inténtalo nuevamente.';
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
  emit('close');
}

function handleKeydown(event) {
  if (event.key === 'Escape' && props.show && !isSubmitting.value) {
    emit('close');
  }
}

watch(
  () => [props.show, props.pionero],
  async ([isOpen]) => {
    if (isOpen) {
      populateForm();
      document.body.style.overflow = 'hidden';
      await nextTick();
      initGooglePlaces();
    } else {
      document.body.style.overflow = '';
      teardownGooglePlaces();
      destroyMiniMap();
    }
  },
  { immediate: true }
);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
  document.body.style.overflow = '';
  teardownGooglePlaces();
  destroyMiniMap();
});
</script>

<style>
/* Asegura que el desplegable de Google Places quede siempre sobre el modal */
.pac-container {
  z-index: 1200 !important;
  border-radius: 12px;
  border: 1px solid #E2D9EE;
  box-shadow: 0 8px 24px rgba(46, 8, 84, 0.14);
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  margin-top: 4px;
}

.pac-item {
  padding: 0.5rem 0.75rem;
  font-size: 0.875rem;
  cursor: pointer;
}

.pac-item:hover {
  background-color: #F1ECF8;
}

.aj-pin-wrapper {
  background: transparent;
  border: 0;
}
</style>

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

.places-indicator {
  position: absolute;
  right: 0.8rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--indigo-light);
  pointer-events: none;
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
  border: 0;
  background: transparent;
  color: var(--indigo-accent);
  font-size: var(--text-sm);
  font-weight: 600;
  padding: 0.2rem 0.4rem;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out);
}

.pin-inline-btn.is-danger {
  color: var(--danger);
}

@media (hover: hover) {
  .pin-inline-btn:hover:not(:disabled) {
    background: rgba(63, 16, 104, 0.08);
  }
}

.pin-map-canvas {
  width: 100%;
  height: 250px;
  z-index: 1;
}

@media (max-width: 575.98px) {
  .photo-uploader {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>

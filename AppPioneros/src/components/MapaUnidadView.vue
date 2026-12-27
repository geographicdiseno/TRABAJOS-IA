<template>
  <section class="mapa-unidad-view">
    <!-- Barra superior de controles limpia -->
    <header class="map-toolbar app-card">
      <div class="map-toolbar-top">
        <div class="map-title-group">
          <h1>Mapa de Unidad</h1>
          <span class="map-counter tabular-nums">
            {{ filteredMapped.length }} en mapa · {{ totalUnitCount }} total
          </span>
        </div>

        <div class="map-toolbar-actions">
          <button
            type="button"
            class="btn-app btn-app-soft btn-app-sm"
            :disabled="isLocatingGps || Boolean(mapError)"
            @click="locateUserGps"
          >
            <i
              class="fa-solid"
              :class="isLocatingGps ? 'fa-spinner fa-spin' : 'fa-location-crosshairs'"
              aria-hidden="true"
            ></i>
            <span>Mi ubicación GPS</span>
          </button>

          <button
            v-if="filteredMapped.length > 0 && mapReady"
            type="button"
            class="btn-app btn-app-ghost btn-app-sm"
            title="Encuadrar todos los pines visibles"
            @click="fitMapToMarkers"
          >
            <i class="fa-solid fa-expand" aria-hidden="true"></i>
            <span class="d-none d-sm-inline">Ver todos</span>
          </button>
        </div>
      </div>

      <div class="row g-2 align-items-center">
        <div class="col-12 col-sm-5 col-lg-4">
          <select
            v-model="selectedComunidad"
            class="select-app map-select"
            aria-label="Filtrar mapa por comunidad"
          >
            <option value="">Todas las comunidades</option>
            <option
              v-for="com in comunidadOptions"
              :key="com"
              :value="com"
            >
              {{ com }}
            </option>
          </select>
        </div>

        <div class="col-12 col-sm-7 col-lg-8">
          <!-- Selector desplegable rápido de pioneros mapeados -->
          <div ref="quickDropdownRef" class="quick-jump-wrap">
            <button
              type="button"
              class="quick-jump-trigger"
              :aria-expanded="quickListOpen"
              aria-haspopup="listbox"
              :disabled="filteredMapped.length === 0"
              @click="toggleQuickList"
            >
              <span class="d-flex align-items-center gap-2 min-w-0">
                <i class="fa-solid fa-map-pin text-indigo" aria-hidden="true"></i>
                <span class="text-truncate">
                  {{
                    activePionero
                      ? activePionero.name
                      : filteredMapped.length > 0
                        ? `Ir a un pioner@ mapeado (${filteredMapped.length})...`
                        : 'Sin pioner@s con pin en este filtro'
                  }}
                </span>
              </span>
              <i
                class="fa-solid fa-chevron-down quick-jump-caret"
                :class="{ 'is-open': quickListOpen }"
                aria-hidden="true"
              ></i>
            </button>

            <Transition name="dropdown-pop">
              <div v-if="quickListOpen" class="quick-jump-menu" role="listbox">
                <div class="quick-jump-search">
                  <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                  <input
                    v-model.trim="quickSearch"
                    type="search"
                    class="quick-jump-input"
                    placeholder="Filtrar nombre o dirección..."
                    aria-label="Filtrar lista rápida de pioneros"
                  />
                </div>

                <div class="quick-jump-list">
                  <button
                    v-for="p in quickFilteredMapped"
                    :key="pioneroKey(p)"
                    type="button"
                    role="option"
                    class="quick-jump-item"
                    :class="{ 'is-active': activePioneroKey === pioneroKey(p) }"
                    :aria-selected="activePioneroKey === pioneroKey(p)"
                    @click="selectFromQuickList(p)"
                  >
                    <div class="quick-jump-item-main">
                      <span class="quick-jump-item-name">{{ p.name }}</span>
                      <span class="quick-jump-item-sub">
                        {{ normalizarComunidad(p.comunidad) }}
                        <template v-if="p.comuna"> · {{ p.comuna }}</template>
                      </span>
                    </div>
                    <i class="fa-solid fa-location-arrow quick-jump-go" aria-hidden="true"></i>
                  </button>

                  <p v-if="quickFilteredMapped.length === 0" class="quick-jump-empty">
                    Sin coincidencias en el mapa.
                  </p>
                </div>
              </div>
            </Transition>
          </div>
        </div>
      </div>

      <p v-if="gpsError" class="map-inline-alert" role="alert">
        <i class="fa-solid fa-circle-exclamation me-1" aria-hidden="true"></i>
        {{ gpsError }}
      </p>
    </header>

    <!-- Lienzo de Google Maps a pantalla completa del área principal -->
    <div class="map-stage">
      <div ref="mapContainerEl" class="gmap-canvas" aria-label="Mapa interactivo de la unidad"></div>

      <!-- Estado de carga inicial de Google Maps -->
      <div v-if="isLoadingMap && !mapError" class="map-status-overlay" role="status" aria-live="polite">
        <div class="map-status-card app-card">
          <div class="map-empty-icon" aria-hidden="true">
            <i class="fa-solid fa-spinner fa-spin"></i>
          </div>
          <h2>Cargando Google Maps</h2>
          <p class="text-muted-app text-sm-app">
            Preparando vista calle, satélite y pines del sector...
          </p>
        </div>
      </div>

      <!-- Estado de error o clave faltante -->
      <div v-else-if="mapError" class="map-status-overlay" role="alert">
        <div class="map-status-card app-card">
          <div class="map-empty-icon is-warning" aria-hidden="true">
            <i
              class="fa-solid"
              :class="mapErrorCode === 'missing_key' ? 'fa-key' : 'fa-triangle-exclamation'"
            ></i>
          </div>
          <h2>
            {{
              mapErrorCode === 'missing_key'
                ? 'Google Maps no configurado'
                : 'No se pudo cargar el mapa'
            }}
          </h2>
          <p class="text-muted-app text-sm-app">
            {{ mapError }}
          </p>
          <div class="d-flex flex-wrap justify-content-center gap-2 mt-2">
            <button
              v-if="mapErrorCode !== 'missing_key'"
              type="button"
              class="btn-app btn-app-soft btn-app-sm"
              @click="retryLoadMap"
            >
              <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>
              <span>Reintentar</span>
            </button>
            <button
              type="button"
              class="btn-app btn-app-primary btn-app-sm"
              @click="store.setActiveTab('pioneros')"
            >
              <i class="fa-solid fa-users" aria-hidden="true"></i>
              <span>Ir a Pioner@s</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Aviso si no hay pines visibles en el filtro actual -->
      <div v-else-if="mapReady && filteredMapped.length === 0" class="map-empty-overlay">
        <div class="map-empty-card app-card">
          <div class="map-empty-icon" aria-hidden="true">
            <i class="fa-solid fa-map-location-dot"></i>
          </div>
          <h2>Sin pines en esta vista</h2>
          <p class="text-muted-app text-sm-app">
            <template v-if="selectedComunidad">
              Ningún integrante de {{ selectedComunidad }} tiene coordenadas fijadas todavía.
            </template>
            <template v-else>
              {{
                store.isStaff
                  ? 'Edita la ficha de cada pioner@ para fijar su pin exacto y verlo aquí en el mapa del sector.'
                  : 'Aún no hay ubicaciones cargadas en el mapa de la unidad.'
              }}
            </template>
          </p>
          <div class="d-flex flex-wrap justify-content-center gap-2 mt-2">
            <button
              v-if="selectedComunidad"
              type="button"
              class="btn-app btn-app-soft btn-app-sm"
              @click="selectedComunidad = ''"
            >
              Ver todas las comunidades
            </button>
            <button
              type="button"
              class="btn-app btn-app-primary btn-app-sm"
              @click="store.setActiveTab('pioneros')"
            >
              <i class="fa-solid fa-users" aria-hidden="true"></i>
              <span>Ir a Pioner@s</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Indicador discreto de pioneros sin pin (despejado sobre el logo de Google) -->
      <div
        v-if="mapReady && unmappedCount > 0 && !activePionero"
        class="map-unmapped-pill tabular-nums"
      >
        <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
        <span>{{ unmappedCount }} sin pin exacto</span>
      </div>

      <!-- Panel de detalle del pionero al pulsar un pin (sheet móvil / panel lateral PC) -->
      <Transition name="pin-panel">
        <aside
          v-if="activePionero"
          class="pin-detail-panel app-card"
          aria-live="polite"
        >
          <button
            type="button"
            class="pin-detail-close"
            aria-label="Cerrar detalle de pionero"
            @click="clearActivePionero"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>

          <div class="pin-detail-head">
            <div class="pin-detail-avatar app-avatar">
              <img
                v-if="activePhotoUrl && !activeImgFailed"
                :src="activePhotoUrl"
                :alt="`Foto de ${activePionero.name}`"
                referrerpolicy="no-referrer"
                @error="activeImgFailed = true"
              />
              <span v-else-if="activeInitials" class="pin-detail-initials" aria-hidden="true">
                {{ activeInitials }}
              </span>
              <i v-else class="fa-solid fa-user" aria-hidden="true"></i>
            </div>

            <div class="pin-detail-identity">
              <h2 class="pin-detail-name">{{ activePionero.name }}</h2>
              <div class="pin-detail-meta">
                <span class="pin-detail-stage" :class="activeStageMeta.className">
                  <i class="fa-solid" :class="activeStageMeta.icon" aria-hidden="true"></i>
                  <span>{{ activeStageMeta.label }}</span>
                </span>
                <span v-if="activePionero.comunidad" class="pin-detail-community">
                  {{ normalizarComunidad(activePionero.comunidad) }}
                </span>
              </div>
            </div>
          </div>

          <div class="pin-detail-address">
            <i class="fa-solid fa-location-dot pin-detail-addr-icon" aria-hidden="true"></i>
            <div class="min-w-0">
              <p class="pin-detail-addr-text">
                {{ activePionero.comuna || 'Ubicación exacta fijada en el mapa' }}
              </p>
              <p class="pin-detail-coords tabular-nums">
                {{ Number(activePionero.coords[0]).toFixed(5) }},
                {{ Number(activePionero.coords[1]).toFixed(5) }}
              </p>
            </div>
          </div>

          <div class="pin-detail-actions">
            <a
              :href="activeGoogleMapsUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-app btn-app-gold pin-detail-gmaps-btn"
            >
              <i class="fa-solid fa-diamond-turn-right" aria-hidden="true"></i>
              <span>Cómo llegar en Google Maps</span>
            </a>

            <div class="pin-detail-contact-row">
              <button
                type="button"
                class="btn-app btn-app-sm pin-contact-wa"
                :disabled="!activeHasPhone"
                @click="openWhatsApp(activePionero.telefono)"
              >
                <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                class="btn-app btn-app-soft btn-app-sm"
                :disabled="!activeHasPhone"
                @click="openCall(activePionero.telefono)"
              >
                <i class="fa-solid fa-phone" aria-hidden="true"></i>
                <span>Llamar</span>
              </button>
            </div>
          </div>
        </aside>
      </Transition>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { useAppStore } from '../stores/useAppStore';
import { hasGoogleMapsKey, loadGoogleMaps } from '../services/googleMaps';
import {
  cleanRut,
  openCall,
  openWhatsApp,
  normalizarComunidad,
  claveComunidad,
} from '../utils/helpers';
import { getDriveThumbUrl } from '../utils/image';
import { useBackLayer } from '../utils/backNavigation';

const DEFAULT_CENTER = { lat: -33.4569, lng: -70.6482 }; // Santiago, Chile
const OFFICIAL_COMMUNITIES = ['Kuyenquitral', 'Antumawida', 'Kayisaya', 'Quriqala'];

const store = useAppStore();

const mapContainerEl = ref(null);
const quickDropdownRef = ref(null);

const selectedComunidad = ref('');
const quickListOpen = ref(false);
const quickSearch = ref('');

const activePioneroKey = ref('');
const activeImgFailed = ref(false);

useBackLayer(() => Boolean(activePioneroKey.value), clearActivePionero);
useBackLayer(quickListOpen, () => {
  quickListOpen.value = false;
});

const userCoords = ref(null);
const isLocatingGps = ref(false);
const gpsError = ref('');

const isLoadingMap = ref(true);
const mapReady = ref(false);
const mapError = ref('');
const mapErrorCode = ref('');

let isUnmounted = false;
let googleMapsApi = null;
let mapInstance = null;
let overlayClasses = null;
let userGpsOverlay = null;
let fitBoundsIdleListener = null;
let resizeObserver = null;
let lastPinClickAt = 0;
const mapListeners = [];
const markerMap = new Map();

function pioneroKey(p) {
  return cleanRut(p?.rut) || String(p?.publicId || p?.id || p?.name || '');
}

function getInitials(name) {
  const clean = String(name || '').trim();
  if (!clean) return '';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPinSvg(pionero, isActive = false) {
  const initials = escapeHtml(getInitials(pionero?.name) || 'P');
  const sizeW = isActive ? 42 : 34;
  const sizeH = isActive ? 54 : 44;
  const fill = isActive ? '#2E0854' : '#3F1068';
  const stroke = isActive ? '#FFD700' : '#E6B800';
  const ring = isActive
    ? '<circle cx="17" cy="17" r="15.2" fill="rgba(255, 215, 0, 0.28)"/>'
    : '';

  return `<svg width="${sizeW}" height="${sizeH}" viewBox="0 0 34 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    ${ring}
    <path d="M17 1.5C8.44 1.5 1.5 8.44 1.5 17C1.5 28.15 15.2 41.3 16.28 42.32C16.68 42.7 17.32 42.7 17.72 42.32C18.8 41.3 32.5 28.15 32.5 17C32.5 8.44 25.56 1.5 17 1.5Z" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>
    <circle cx="17" cy="16.5" r="9.2" fill="#FFFFFF"/>
    <text x="17" y="19.8" text-anchor="middle" fill="#2E0854" font-family="Bricolage Grotesque, sans-serif" font-size="9.5" font-weight="800">${initials}</text>
  </svg>`;
}

/**
 * Crea clases ligeras basadas en google.maps.OverlayView para pines Indigo & Gold
 * y punto GPS sin requerir Cloud mapId ni usar Marker deprecado.
 */
function createOverlayClasses(googleMaps) {
  class PioneroPinOverlay extends googleMaps.OverlayView {
    constructor({ pionero, position, isActive, onSelect }) {
      super();
      this.pionero = pionero;
      this.position = position;
      this.isActive = Boolean(isActive);
      this.onSelect = onSelect;
      this.container = null;
      this.button = null;
      this.iconWrap = null;
      this.handleClick = null;
    }

    onAdd() {
      const container = document.createElement('div');
      container.className = this.isActive ? 'aj-gmap-pin is-active' : 'aj-gmap-pin';
      container.style.position = 'absolute';
      container.style.zIndex = this.isActive ? '500' : '10';

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'aj-gmap-pin-btn';
      button.setAttribute('aria-label', `Ver detalle de ${this.pionero?.name || 'pioner@'}`);
      button.setAttribute('aria-pressed', this.isActive ? 'true' : 'false');

      const label = document.createElement('span');
      label.className = 'aj-gmap-pin-label';
      label.textContent = this.pionero?.name || 'Pioner@';

      const iconWrap = document.createElement('span');
      iconWrap.className = 'aj-gmap-pin-svg';
      iconWrap.innerHTML = buildPinSvg(this.pionero, this.isActive);

      button.appendChild(label);
      button.appendChild(iconWrap);
      container.appendChild(button);

      if (typeof googleMaps.OverlayView.preventMapHitsFrom === 'function') {
        googleMaps.OverlayView.preventMapHitsFrom(container);
      }

      this.handleClick = (event) => {
        event.stopPropagation();
        lastPinClickAt = Date.now();
        if (typeof this.onSelect === 'function') {
          this.onSelect(this.pionero);
        }
      };
      button.addEventListener('click', this.handleClick);

      this.container = container;
      this.button = button;
      this.iconWrap = iconWrap;

      const panes = this.getPanes();
      panes?.overlayMouseTarget?.appendChild(container);
    }

    draw() {
      if (!this.container) return;
      const projection = this.getProjection();
      if (!projection) return;
      const latLng = new googleMaps.LatLng(this.position.lat, this.position.lng);
      const point = projection.fromLatLngToDivPixel(latLng);
      if (!point) return;

      this.container.style.left = `${Math.round(point.x)}px`;
      this.container.style.top = `${Math.round(point.y)}px`;
    }

    setActive(active) {
      const next = Boolean(active);
      if (this.isActive === next) return;
      this.isActive = next;
      if (this.container) {
        this.container.classList.toggle('is-active', next);
        this.container.style.zIndex = next ? '500' : '10';
      }
      if (this.button) {
        this.button.setAttribute('aria-pressed', next ? 'true' : 'false');
      }
      if (this.iconWrap) {
        this.iconWrap.innerHTML = buildPinSvg(this.pionero, next);
      }
    }

    onRemove() {
      if (this.button && this.handleClick) {
        this.button.removeEventListener('click', this.handleClick);
      }
      if (this.container) {
        this.container.remove();
      }
      this.container = null;
      this.button = null;
      this.iconWrap = null;
      this.handleClick = null;
      this.onSelect = null;
    }
  }

  class UserGpsOverlay extends googleMaps.OverlayView {
    constructor(position) {
      super();
      this.position = position;
      this.container = null;
    }

    onAdd() {
      const container = document.createElement('div');
      container.className = 'aj-gps-dot-wrap';
      container.style.position = 'absolute';
      container.style.zIndex = '420';
      container.style.pointerEvents = 'none';
      container.setAttribute('aria-hidden', 'true');
      container.innerHTML = '<span class="aj-gps-pulse"></span><span class="aj-gps-core"></span>';

      this.container = container;
      const panes = this.getPanes();
      panes?.overlayMouseTarget?.appendChild(container);
    }

    draw() {
      if (!this.container || !this.position) return;
      const projection = this.getProjection();
      if (!projection) return;
      const latLng = new googleMaps.LatLng(this.position.lat, this.position.lng);
      const point = projection.fromLatLngToDivPixel(latLng);
      if (!point) return;

      this.container.style.left = `${Math.round(point.x)}px`;
      this.container.style.top = `${Math.round(point.y)}px`;
    }

    setPosition(position) {
      this.position = position;
      this.draw();
    }

    onRemove() {
      if (this.container) {
        this.container.remove();
      }
      this.container = null;
    }
  }

  return { PioneroPinOverlay, UserGpsOverlay };
}

const comunidadOptions = computed(() => {
  const map = new Map();
  const add = (raw) => {
    const clean = normalizarComunidad(raw);
    if (!clean || clean === 'Sin comunidad') return;
    const key = claveComunidad(clean);
    if (!map.has(key)) map.set(key, clean);
  };
  OFFICIAL_COMMUNITIES.forEach(add);
  (store.comunidades || []).forEach(add);
  return Array.from(map.values());
});

const totalUnitCount = computed(() => (store.pioneros || []).length);

const filteredMapped = computed(() => {
  const targetKey = selectedComunidad.value ? claveComunidad(selectedComunidad.value) : '';
  return (store.pionerosConMapa || [])
    .filter((p) => {
      if (!targetKey) return true;
      return claveComunidad(p.comunidad) === targetKey;
    })
    .slice()
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'es'));
});

const unmappedCount = computed(() => {
  const targetKey = selectedComunidad.value ? claveComunidad(selectedComunidad.value) : '';
  const allInFilter = (store.pioneros || []).filter((p) => {
    if (!targetKey) return true;
    return claveComunidad(p.comunidad) === targetKey;
  });
  return Math.max(0, allInFilter.length - filteredMapped.value.length);
});

const quickFilteredMapped = computed(() => {
  const q = quickSearch.value.toLowerCase();
  if (!q) return filteredMapped.value;
  return filteredMapped.value.filter(
    (p) =>
      String(p.name || '').toLowerCase().includes(q) ||
      String(p.comuna || '').toLowerCase().includes(q) ||
      String(p.comunidad || '').toLowerCase().includes(q)
  );
});

const activePionero = computed(() => {
  if (!activePioneroKey.value) return null;
  return (
    filteredMapped.value.find((p) => pioneroKey(p) === activePioneroKey.value) || null
  );
});

const activePhotoUrl = computed(() => {
  if (!activePionero.value?.photoUrl) return '';
  return getDriveThumbUrl(activePionero.value.photoUrl, 240);
});

const activeInitials = computed(() => getInitials(activePionero.value?.name));

const activeHasPhone = computed(() =>
  Boolean(String(activePionero.value?.telefono || '').replace(/\D/g, ''))
);

const activeStageMeta = computed(() => {
  const raw = String(activePionero.value?.etapa || 'SENDERO').trim().toUpperCase();
  if (raw === 'CRUZ DEL SUR') {
    return { label: 'Cruz del Sur', className: 'stage-cruz', icon: 'fa-award' };
  }
  if (raw === 'ENTREGA CRUZ DEL SUR') {
    return { label: 'Entrega Cruz del Sur', className: 'stage-entrega', icon: 'fa-star' };
  }
  if (raw === 'CUMBRE') {
    return { label: 'Cumbre', className: 'stage-cumbre', icon: 'fa-mountain' };
  }
  return { label: 'Sendero', className: 'stage-sendero', icon: 'fa-compass' };
});

const activeGoogleMapsUrl = computed(() => {
  const p = activePionero.value;
  if (!p || !Array.isArray(p.coords) || p.coords.length < 2) return '#';
  const dest = `${p.coords[0]},${p.coords[1]}`;
  const originParam =
    Array.isArray(userCoords.value) && userCoords.value.length >= 2
      ? `&origin=${encodeURIComponent(`${userCoords.value[0]},${userCoords.value[1]}`)}`
      : '';
  return `https://www.google.com/maps/dir/?api=1${originParam}&destination=${encodeURIComponent(
    dest
  )}&travelmode=driving`;
});

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function clearPendingFitIdle() {
  if (fitBoundsIdleListener && googleMapsApi?.event) {
    googleMapsApi.event.removeListener(fitBoundsIdleListener);
  }
  fitBoundsIdleListener = null;
}

function moveCamera(position, targetZoom) {
  if (!mapInstance) return;
  clearPendingFitIdle();

  if (prefersReducedMotion()) {
    mapInstance.setCenter(position);
    if (typeof targetZoom === 'number') {
      mapInstance.setZoom(targetZoom);
    }
    return;
  }

  if (typeof targetZoom === 'number' && mapInstance.getZoom() !== targetZoom) {
    mapInstance.setZoom(targetZoom);
  }
  mapInstance.panTo(position);
}

function clearMarkers() {
  markerMap.forEach((entry) => {
    entry.overlay?.setMap(null);
  });
  markerMap.clear();
}

function renderMarkers(shouldFitBounds = false) {
  if (!mapInstance || !overlayClasses) return;

  clearMarkers();

  const { PioneroPinOverlay } = overlayClasses;

  filteredMapped.value.forEach((p) => {
    const key = pioneroKey(p);
    const lat = Number(p.coords[0]);
    const lng = Number(p.coords[1]);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;

    const isActive = key === activePioneroKey.value;
    const overlay = new PioneroPinOverlay({
      pionero: p,
      position: { lat, lng },
      isActive,
      onSelect: (selected) => focusPionero(selected, false),
    });

    overlay.setMap(mapInstance);
    markerMap.set(key, { overlay, pionero: p });
  });

  if (shouldFitBounds) {
    fitMapToMarkers();
  }
}

function updateActiveMarkerIcons(prevKey, nextKey) {
  if (prevKey && markerMap.has(prevKey)) {
    markerMap.get(prevKey).overlay.setActive(false);
  }
  if (nextKey && markerMap.has(nextKey)) {
    markerMap.get(nextKey).overlay.setActive(true);
  }
}

function focusPionero(pionero, forceZoom16 = true) {
  if (!pionero || !Array.isArray(pionero.coords) || pionero.coords.length < 2) return;
  const prevKey = activePioneroKey.value;
  const nextKey = pioneroKey(pionero);
  activePioneroKey.value = nextKey;
  activeImgFailed.value = false;
  updateActiveMarkerIcons(prevKey, nextKey);

  if (mapInstance) {
    const currentZoom = mapInstance.getZoom() ?? 12;
    const targetZoom = forceZoom16 ? 16 : Math.max(currentZoom, 15);
    const pos = { lat: Number(pionero.coords[0]), lng: Number(pionero.coords[1]) };
    moveCamera(pos, targetZoom);
  }
}

function clearActivePionero() {
  const prevKey = activePioneroKey.value;
  activePioneroKey.value = '';
  updateActiveMarkerIcons(prevKey, '');
}

function fitMapToMarkers() {
  if (!mapInstance || !googleMapsApi) return;
  clearPendingFitIdle();

  const list = filteredMapped.value;
  if (list.length === 0) {
    if (userCoords.value) {
      moveCamera({ lat: userCoords.value[0], lng: userCoords.value[1] }, 15);
    } else {
      moveCamera(DEFAULT_CENTER, 12);
    }
    return;
  }

  if (list.length === 1 && !userCoords.value) {
    const lat = Number(list[0].coords[0]);
    const lng = Number(list[0].coords[1]);
    moveCamera({ lat, lng }, 16);
    return;
  }

  const bounds = new googleMapsApi.LatLngBounds();
  list.forEach((p) => {
    const lat = Number(p.coords[0]);
    const lng = Number(p.coords[1]);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      bounds.extend({ lat, lng });
    }
  });

  if (userCoords.value) {
    bounds.extend({ lat: userCoords.value[0], lng: userCoords.value[1] });
  }

  if (bounds.isEmpty()) {
    moveCamera(DEFAULT_CENTER, 12);
    return;
  }

  mapInstance.fitBounds(bounds, {
    top: 64,
    right: 52,
    bottom: 72,
    left: 52,
  });

  fitBoundsIdleListener = googleMapsApi.event.addListenerOnce(mapInstance, 'idle', () => {
    fitBoundsIdleListener = null;
    if (mapInstance && (mapInstance.getZoom() ?? 0) > 16) {
      mapInstance.setZoom(16);
    }
  });
}

function renderUserGpsMarker(coords) {
  if (!mapInstance || !overlayClasses || !Array.isArray(coords) || coords.length < 2) return;
  const position = { lat: Number(coords[0]), lng: Number(coords[1]) };
  if (Number.isNaN(position.lat) || Number.isNaN(position.lng)) return;

  if (userGpsOverlay) {
    userGpsOverlay.setPosition(position);
  } else {
    const { UserGpsOverlay } = overlayClasses;
    userGpsOverlay = new UserGpsOverlay(position);
    userGpsOverlay.setMap(mapInstance);
  }
}

function locateUserGps() {
  if (!navigator.geolocation) {
    gpsError.value = 'Tu navegador no soporta ubicación GPS.';
    return;
  }

  isLocatingGps.value = true;
  gpsError.value = '';

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      if (isUnmounted) return;
      isLocatingGps.value = false;
      const coords = [
        Number(pos.coords.latitude.toFixed(6)),
        Number(pos.coords.longitude.toFixed(6)),
      ];
      userCoords.value = coords;
      renderUserGpsMarker(coords);

      if (mapInstance) {
        moveCamera({ lat: coords[0], lng: coords[1] }, 15);
      }
      store.showToast('Ubicación GPS activa en el mapa.', 'success', 2400);
    },
    (err) => {
      if (isUnmounted) return;
      isLocatingGps.value = false;
      if (err.code === 1) {
        gpsError.value =
          'Permiso de ubicación denegado. Actívalo en los ajustes del navegador para usar tu GPS.';
      } else {
        gpsError.value = 'No se pudo obtener tu señal GPS en este momento.';
      }
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
  );
}

function toggleQuickList() {
  quickListOpen.value = !quickListOpen.value;
  if (quickListOpen.value) {
    quickSearch.value = '';
  }
}

function selectFromQuickList(pionero) {
  quickListOpen.value = false;
  quickSearch.value = '';
  focusPionero(pionero, true);
}

function handleDocumentClick(event) {
  if (!quickListOpen.value) return;
  if (quickDropdownRef.value && !quickDropdownRef.value.contains(event.target)) {
    quickListOpen.value = false;
  }
}

function handleKeydown(event) {
  if (event.key !== 'Escape') return;
  if (quickListOpen.value) {
    quickListOpen.value = false;
  } else if (activePioneroKey.value) {
    clearActivePionero();
  }
}

function handleMapResize() {
  if (mapInstance && googleMapsApi?.event) {
    googleMapsApi.event.trigger(mapInstance, 'resize');
  }
}

function destroyMapResources() {
  clearPendingFitIdle();

  while (mapListeners.length > 0) {
    const listener = mapListeners.pop();
    if (listener && googleMapsApi?.event) {
      googleMapsApi.event.removeListener(listener);
    }
  }

  clearMarkers();

  if (userGpsOverlay) {
    userGpsOverlay.setMap(null);
    userGpsOverlay = null;
  }

  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }

  mapInstance = null;
  mapReady.value = false;
}

async function initGoogleMap() {
  isLoadingMap.value = true;
  mapError.value = '';
  mapErrorCode.value = '';

  if (!hasGoogleMapsKey()) {
    isLoadingMap.value = false;
    mapErrorCode.value = 'missing_key';
    mapError.value =
      'Falta configurar VITE_GOOGLE_MAPS_KEY en el entorno para mostrar el mapa de Google.';
    return;
  }

  try {
    const { googleMaps, mapsLib } = await loadGoogleMaps();
    if (isUnmounted || !mapContainerEl.value) return;

    googleMapsApi = googleMaps;
    overlayClasses = createOverlayClasses(googleMaps);

    destroyMapResources();

    mapInstance = new mapsLib.Map(mapContainerEl.value, {
      center: DEFAULT_CENTER,
      zoom: 12,
      minZoom: 4,
      maxZoom: 20,
      mapTypeId: 'roadmap',
      mapTypeControl: true,
      mapTypeControlOptions: {
        style: googleMaps.MapTypeControlStyle?.HORIZONTAL_BAR ?? 1,
        position: googleMaps.ControlPosition?.TOP_LEFT ?? 1,
        mapTypeIds: ['roadmap', 'satellite'],
      },
      streetViewControl: false,
      fullscreenControl: true,
      fullscreenControlOptions: {
        position: googleMaps.ControlPosition?.TOP_RIGHT ?? 3,
      },
      zoomControl: true,
      zoomControlOptions: {
        position: googleMaps.ControlPosition?.RIGHT_CENTER ?? 8,
      },
      rotateControl: false,
      scaleControl: false,
      clickableIcons: false,
      gestureHandling: 'greedy',
    });

    const clickListener = mapInstance.addListener('click', () => {
      if (Date.now() - lastPinClickAt < 250) return;
      quickListOpen.value = false;
      clearActivePionero();
    });
    mapListeners.push(clickListener);

    mapReady.value = true;
    isLoadingMap.value = false;

    if (userCoords.value) {
      renderUserGpsMarker(userCoords.value);
    }

    renderMarkers(true);

    if (typeof ResizeObserver !== 'undefined' && mapContainerEl.value) {
      resizeObserver = new ResizeObserver(() => {
        handleMapResize();
      });
      resizeObserver.observe(mapContainerEl.value);
    }
  } catch (err) {
    if (isUnmounted) return;
    console.error('[MapaUnidadView] Error cargando Google Maps:', err);
    isLoadingMap.value = false;
    mapReady.value = false;
    mapErrorCode.value = 'load_error';
    mapError.value =
      'No pudimos conectar con Google Maps. Revisa tu conexión a internet o los permisos de la clave.';
  }
}

function retryLoadMap() {
  initGoogleMap();
}

watch(
  () => filteredMapped.value,
  () => {
    if (
      activePioneroKey.value &&
      !filteredMapped.value.some((p) => pioneroKey(p) === activePioneroKey.value)
    ) {
      activePioneroKey.value = '';
    }
    if (mapReady.value) {
      renderMarkers(true);
    }
  }
);

onMounted(async () => {
  isUnmounted = false;
  document.addEventListener('click', handleDocumentClick);
  window.addEventListener('keydown', handleKeydown);
  window.addEventListener('resize', handleMapResize);
  window.addEventListener('orientationchange', handleMapResize);

  await nextTick();
  await initGoogleMap();
});

onBeforeUnmount(() => {
  isUnmounted = true;
  document.removeEventListener('click', handleDocumentClick);
  window.removeEventListener('keydown', handleKeydown);
  window.removeEventListener('resize', handleMapResize);
  window.removeEventListener('orientationchange', handleMapResize);
  destroyMapResources();
});
</script>

<style>
/* Estilos globales para overlays personalizados en Google Maps */
.aj-gmap-pin {
  transform: translate(-50%, -100%);
  will-change: transform;
  pointer-events: auto;
}

.aj-gmap-pin-btn {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  border: 0;
  padding: 0;
  margin: 0;
  background: transparent;
  cursor: pointer;
  transform-origin: 50% 100%;
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
              filter 180ms cubic-bezier(0.22, 1, 0.36, 1);
  filter: drop-shadow(0 3px 6px rgba(46, 8, 84, 0.32));
  -webkit-tap-highlight-color: transparent;
}

.aj-gmap-pin-btn:focus-visible {
  outline: 2px solid #FFD700;
  outline-offset: 3px;
  border-radius: 10px;
}

.aj-gmap-pin-btn:active {
  transform: scale(0.98);
}

.aj-gmap-pin-svg {
  display: block;
  line-height: 0;
}

.aj-gmap-pin-label {
  position: absolute;
  bottom: calc(100% + 5px);
  left: 50%;
  transform: translateX(-50%) translateY(4px);
  max-width: 190px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  background: #2E0854;
  color: #FFFFFF;
  border: 1px solid rgba(255, 215, 0, 0.52);
  border-radius: 8px;
  padding: 0.22rem 0.55rem;
  font-family: var(--font-body);
  font-size: 0.78rem;
  font-weight: 600;
  line-height: 1.25;
  box-shadow: 0 4px 12px rgba(46, 8, 84, 0.24);
  opacity: 0;
  pointer-events: none;
  transition: opacity 160ms cubic-bezier(0.22, 1, 0.36, 1),
              transform 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.aj-gmap-pin.is-active .aj-gmap-pin-btn {
  filter: drop-shadow(0 5px 14px rgba(46, 8, 84, 0.45));
}

.aj-gmap-pin.is-active .aj-gmap-pin-label,
.aj-gmap-pin-btn:focus-visible .aj-gmap-pin-label {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}

@media (hover: hover) {
  .aj-gmap-pin-btn:hover {
    transform: translateY(-2px);
  }

  .aj-gmap-pin-btn:hover .aj-gmap-pin-label {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

.aj-gps-dot-wrap {
  width: 22px;
  height: 22px;
  transform: translate(-50%, -50%);
  background: transparent;
  border: 0;
}

.aj-gps-core {
  position: absolute;
  top: 4px;
  left: 4px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #2563EB;
  border: 2.5px solid #FFFFFF;
  box-shadow: 0 2px 6px rgba(37, 99, 235, 0.45);
}

.aj-gps-pulse {
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  background: rgba(37, 99, 235, 0.28);
  animation: aj-gps-ring 2s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}

@keyframes aj-gps-ring {
  0% {
    transform: scale(0.65);
    opacity: 0.9;
  }
  100% {
    transform: scale(1.95);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .aj-gps-pulse {
    animation: none;
    opacity: 0.45;
  }

  .aj-gmap-pin-btn,
  .aj-gmap-pin-label {
    transition: none;
  }
}
</style>

<style scoped>
.mapa-unidad-view {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  height: calc(100dvh - var(--mobile-header-h) - var(--mobile-nav-h) - var(--safe-top) - var(--safe-bottom) - 1.5rem);
  min-height: 520px;
}

@media (min-width: 992px) {
  .mapa-unidad-view {
    height: calc(100dvh - 3.75rem);
    min-height: 600px;
  }
}

.map-toolbar {
  padding: 0.8rem 0.95rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  flex-shrink: 0;
  position: relative;
  z-index: 600;
}

.map-toolbar-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 0.75rem;
}

.map-title-group {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem 0.75rem;
}

.map-title-group h1 {
  font-size: var(--text-heading);
}

.map-counter {
  font-size: var(--text-sm);
  color: var(--text-muted);
  font-weight: 600;
}

.map-toolbar-actions {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

.map-select {
  min-height: 42px;
  padding-top: 0.45rem;
  padding-bottom: 0.45rem;
}

.quick-jump-wrap {
  position: relative;
}

.quick-jump-trigger {
  width: 100%;
  min-height: 42px;
  padding: 0.48rem 0.85rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-main);
  font-size: var(--text-body);
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease-out),
              background-color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.quick-jump-trigger:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.quick-jump-trigger:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
}

.quick-jump-trigger:active:not(:disabled) {
  transform: scale(0.98);
}

@media (hover: hover) {
  .quick-jump-trigger:hover:not(:disabled) {
    border-color: var(--border-strong);
    background: var(--surface-soft);
  }
}

.quick-jump-caret {
  font-size: 0.8125rem;
  color: var(--text-muted);
  flex-shrink: 0;
  transition: transform var(--dur-fast) var(--ease-out);
}

.quick-jump-caret.is-open {
  transform: rotate(180deg);
}

.quick-jump-menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: 650;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  overflow: hidden;
}

.quick-jump-search {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.55rem 0.75rem;
  border-bottom: 1px solid var(--border);
  background: var(--surface-soft);
  color: var(--text-muted);
}

.quick-jump-input {
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--text-main);
  font-size: 1rem;
  outline: none;
}

.quick-jump-list {
  max-height: 240px;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.quick-jump-item {
  width: 100%;
  border: 0;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  padding: 0.6rem 0.85rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  text-align: left;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.quick-jump-item:last-child {
  border-bottom: 0;
}

.quick-jump-item.is-active {
  background: var(--surface-soft);
}

.quick-jump-item:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: -2px;
}

.quick-jump-item:active {
  transform: scale(0.98);
}

@media (hover: hover) {
  .quick-jump-item:hover {
    background: var(--surface-soft);
  }
}

.quick-jump-item-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.quick-jump-item-name {
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.quick-jump-item-sub {
  font-size: var(--text-sm);
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.quick-jump-go {
  color: var(--indigo-light);
  flex-shrink: 0;
}

.quick-jump-empty {
  padding: 0.9rem;
  text-align: center;
  font-size: var(--text-sm);
  color: var(--text-muted);
}

.map-inline-alert {
  font-size: var(--text-sm);
  color: var(--danger);
  font-weight: 600;
}

/* Contenedor principal de Google Maps */
.map-stage {
  position: relative;
  flex: 1;
  min-height: 360px;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--border);
  box-shadow: var(--shadow-sm);
  background: #ECE9F2;
}

.gmap-canvas {
  width: 100%;
  height: 100%;
  z-index: 1;
}

.map-status-overlay,
.map-empty-overlay {
  position: absolute;
  inset: 0;
  z-index: 450;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(247, 246, 250, 0.8);
  backdrop-filter: blur(4px);
}

.map-status-card,
.map-empty-card {
  max-width: 390px;
  width: 100%;
  padding: 1.5rem 1.25rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.45rem;
}

.map-empty-icon {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: var(--surface-soft);
  color: var(--indigo-accent);
  border: 1px solid var(--border);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.35rem;
}

.map-empty-icon.is-warning {
  background: var(--warning-soft);
  color: var(--warning);
  border-color: rgba(154, 103, 0, 0.22);
}

.map-unmapped-pill {
  position: absolute;
  left: 0.75rem;
  bottom: 2.15rem;
  z-index: 420;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.35rem 0.75rem;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-xs);
  color: var(--text-muted);
  font-size: var(--text-sm);
  font-weight: 600;
}

/* Panel flotante de detalle del pin (sheet inferior en móvil / lateral en PC) */
.pin-detail-panel {
  position: absolute;
  left: 0.75rem;
  right: 0.75rem;
  bottom: 0.75rem;
  z-index: 500;
  padding: 1rem;
  box-shadow: var(--shadow-md);
  border-color: var(--border-strong);
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

@media (min-width: 768px) {
  .pin-detail-panel {
    left: auto;
    right: 1rem;
    bottom: 1rem;
    width: 360px;
  }
}

.pin-detail-close {
  position: absolute;
  top: 0.65rem;
  right: 0.65rem;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface-soft);
  color: var(--text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.pin-detail-close:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
}

.pin-detail-close:active {
  transform: scale(0.98);
}

@media (hover: hover) {
  .pin-detail-close:hover {
    background: #E7DDF5;
    color: var(--indigo-deep);
  }
}

.pin-detail-head {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  padding-right: 2.1rem;
}

.pin-detail-avatar {
  width: 58px;
  height: 58px;
  border-color: var(--gold-main);
  font-size: 1.05rem;
}

.pin-detail-initials {
  color: var(--indigo-deep);
}

.pin-detail-identity {
  flex: 1;
  min-width: 0;
}

.pin-detail-name {
  font-size: var(--text-body);
  font-weight: 700;
  color: var(--text-main);
  line-height: 1.25;
  word-break: break-word;
}

.pin-detail-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.3rem;
}

.pin-detail-stage {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.16rem 0.5rem;
  border-radius: var(--radius-pill);
  font-size: var(--text-sm);
  font-weight: 600;
}

.pin-detail-stage.stage-sendero {
  background: var(--surface-soft);
  color: var(--indigo-accent);
}

.pin-detail-stage.stage-cumbre {
  background: #EAE0F7;
  color: var(--indigo-deep);
}

.pin-detail-stage.stage-entrega {
  background: var(--gold-soft);
  color: #7A5700;
}

.pin-detail-stage.stage-cruz {
  background: var(--indigo-deep);
  color: var(--gold-bright);
}

.pin-detail-community {
  font-size: var(--text-sm);
  color: var(--text-muted);
  font-weight: 600;
}

.pin-detail-address {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
  padding: 0.6rem 0.75rem;
  border-radius: var(--radius-sm);
  background: var(--surface-soft);
  border: 1px solid var(--border);
}

.pin-detail-addr-icon {
  color: var(--gold-dark);
  margin-top: 0.2rem;
  flex-shrink: 0;
}

.pin-detail-addr-text {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-main);
  line-height: 1.4;
}

.pin-detail-coords {
  font-size: var(--text-sm);
  color: var(--text-muted);
  margin-top: 0.1rem;
}

.pin-detail-actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.pin-detail-gmaps-btn {
  width: 100%;
  font-weight: 700;
}

.pin-detail-contact-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.5rem;
}

.pin-contact-wa {
  background: #EDF8F2;
  border: 1px solid rgba(22, 121, 79, 0.28);
  color: #136843;
}

@media (hover: hover) {
  .pin-contact-wa:hover:not(:disabled) {
    background: #DCF2E6;
    border-color: rgba(22, 121, 79, 0.45);
  }
}

/* Transición Vue del panel de detalle */
.pin-panel-enter-active {
  transition: opacity 260ms var(--ease-out),
              transform 300ms var(--ease-drawer);
}

.pin-panel-leave-active {
  transition: opacity 190ms var(--ease-out),
              transform 200ms var(--ease-out);
}

.pin-panel-enter-from,
.pin-panel-leave-to {
  opacity: 0;
  transform: translateY(22px);
}
</style>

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
            :disabled="isLocatingGps"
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
            v-if="filteredMapped.length > 0"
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

    <!-- Lienzo del mapa a pantalla completa del área principal -->
    <div class="map-stage">
      <div ref="mapContainerEl" class="leaflet-canvas"></div>

      <!-- Aviso si no hay pines visibles en el filtro actual -->
      <div v-if="filteredMapped.length === 0" class="map-empty-overlay">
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
              Edita la ficha de cada pioner@ para fijar su pin exacto y verlo aquí en el mapa del sector.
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

      <!-- Indicador discreto de pioneros sin pin -->
      <div
        v-if="unmappedCount > 0 && !activePionero"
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
import L from 'leaflet';
import { useAppStore } from '../stores/useAppStore';
import {
  cleanRut,
  openCall,
  openWhatsApp,
  normalizarComunidad,
  claveComunidad,
} from '../utils/helpers';
import { getDriveThumbUrl } from '../utils/image';

const DEFAULT_CENTER = [-33.4569, -70.6482]; // Santiago, Chile
const OFFICIAL_COMMUNITIES = ['Kuyenquitral', 'Antumawida', 'Kayisaya', 'Quriqala'];

const store = useAppStore();

const mapContainerEl = ref(null);
const quickDropdownRef = ref(null);

const selectedComunidad = ref('');
const quickListOpen = ref(false);
const quickSearch = ref('');

const activePioneroKey = ref('');
const activeImgFailed = ref(false);

const userCoords = ref(null);
const isLocatingGps = ref(false);
const gpsError = ref('');

let mapInstance = null;
let markerLayerGroup = null;
let userGpsMarker = null;
let resizeObserver = null;
let invalidateTimer = null;
const markerMap = new Map();

function pioneroKey(p) {
  return cleanRut(p?.rut) || String(p?.id || p?.name || '');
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

function createSectorPinIcon(pionero, isActive = false) {
  const initials = escapeHtml(getInitials(pionero?.name) || 'P');
  const sizeW = isActive ? 42 : 34;
  const sizeH = isActive ? 54 : 44;
  const fill = isActive ? '#2E0854' : '#3F1068';
  const stroke = isActive ? '#FFD700' : '#E6B800';
  const ring = isActive
    ? '<circle cx="17" cy="17" r="15" fill="rgba(255, 215, 0, 0.25)"/>'
    : '';

  return L.divIcon({
    className: isActive ? 'aj-map-pin is-active' : 'aj-map-pin',
    html: `<svg width="${sizeW}" height="${sizeH}" viewBox="0 0 34 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      ${ring}
      <path d="M17 1.5C8.44 1.5 1.5 8.44 1.5 17C1.5 28.15 15.2 41.3 16.28 42.32C16.68 42.7 17.32 42.7 17.72 42.32C18.8 41.3 32.5 28.15 32.5 17C32.5 8.44 25.56 1.5 17 1.5Z" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>
      <circle cx="17" cy="16.5" r="9.2" fill="#FFFFFF"/>
      <text x="17" y="19.8" text-anchor="middle" fill="#2E0854" font-family="Outfit, sans-serif" font-size="9.5" font-weight="800">${initials}</text>
    </svg>`,
    iconSize: [sizeW, sizeH],
    iconAnchor: [sizeW / 2, sizeH - 1],
    tooltipAnchor: [0, -sizeH + 6],
  });
}

function createUserGpsIcon() {
  return L.divIcon({
    className: 'aj-gps-dot-wrap',
    html: '<span class="aj-gps-pulse"></span><span class="aj-gps-core"></span>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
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

function renderMarkers(shouldFitBounds = false) {
  if (!mapInstance || !markerLayerGroup) return;

  markerLayerGroup.clearLayers();
  markerMap.clear();

  filteredMapped.value.forEach((p) => {
    const key = pioneroKey(p);
    const lat = Number(p.coords[0]);
    const lng = Number(p.coords[1]);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;

    const isActive = key === activePioneroKey.value;
    const marker = L.marker([lat, lng], {
      icon: createSectorPinIcon(p, isActive),
      zIndexOffset: isActive ? 500 : 0,
      title: p.name,
    });

    marker.bindTooltip(escapeHtml(p.name), {
      direction: 'top',
      opacity: 0.96,
      className: 'aj-map-tooltip',
    });

    marker.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      focusPionero(p, false);
    });

    marker.addTo(markerLayerGroup);
    markerMap.set(key, { marker, pionero: p });
  });

  if (shouldFitBounds) {
    fitMapToMarkers();
  }
}

function updateActiveMarkerIcons(prevKey, nextKey) {
  if (prevKey && markerMap.has(prevKey)) {
    const entry = markerMap.get(prevKey);
    entry.marker.setIcon(createSectorPinIcon(entry.pionero, false));
    entry.marker.setZIndexOffset(0);
  }
  if (nextKey && markerMap.has(nextKey)) {
    const entry = markerMap.get(nextKey);
    entry.marker.setIcon(createSectorPinIcon(entry.pionero, true));
    entry.marker.setZIndexOffset(500);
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
    const targetZoom = forceZoom16 ? 16 : Math.max(mapInstance.getZoom(), 15);
    const coords = [Number(pionero.coords[0]), Number(pionero.coords[1])];
    if (prefersReducedMotion()) {
      mapInstance.setView(coords, targetZoom, { animate: false });
    } else {
      mapInstance.flyTo(coords, targetZoom, { duration: 0.65 });
    }
  }
}

function clearActivePionero() {
  const prevKey = activePioneroKey.value;
  activePioneroKey.value = '';
  updateActiveMarkerIcons(prevKey, '');
}

function fitMapToMarkers() {
  if (!mapInstance) return;
  const list = filteredMapped.value;
  if (list.length === 0) {
    mapInstance.setView(DEFAULT_CENTER, 12, { animate: !prefersReducedMotion() });
    return;
  }
  if (list.length === 1) {
    const [lat, lng] = list[0].coords;
    mapInstance.setView([Number(lat), Number(lng)], 15, {
      animate: !prefersReducedMotion(),
    });
    return;
  }

  const bounds = L.latLngBounds(list.map((p) => [Number(p.coords[0]), Number(p.coords[1])]));
  if (userCoords.value) {
    bounds.extend(userCoords.value);
  }
  mapInstance.fitBounds(bounds, {
    padding: [48, 48],
    maxZoom: 15,
    animate: !prefersReducedMotion(),
  });
}

function renderUserGpsMarker(coords) {
  if (!mapInstance) return;
  if (userGpsMarker) {
    userGpsMarker.setLatLng(coords);
  } else {
    userGpsMarker = L.marker(coords, {
      icon: createUserGpsIcon(),
      zIndexOffset: 700,
      interactive: false,
    }).addTo(mapInstance);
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
      isLocatingGps.value = false;
      const coords = [
        Number(pos.coords.latitude.toFixed(6)),
        Number(pos.coords.longitude.toFixed(6)),
      ];
      userCoords.value = coords;
      renderUserGpsMarker(coords);

      if (mapInstance) {
        if (prefersReducedMotion()) {
          mapInstance.setView(coords, 15, { animate: false });
        } else {
          mapInstance.flyTo(coords, 15, { duration: 0.7 });
        }
      }
      store.showToast('Ubicación GPS activa en el mapa.', 'success', 2400);
    },
    (err) => {
      isLocatingGps.value = false;
      if (err.code === 1) {
        gpsError.value = 'Permiso de ubicación denegado. Actívalo en los ajustes del navegador para usar tu GPS.';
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

function handleWindowResize() {
  mapInstance?.invalidateSize();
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
    renderMarkers(true);
  }
);

onMounted(async () => {
  document.addEventListener('click', handleDocumentClick);
  window.addEventListener('resize', handleWindowResize);
  window.addEventListener('orientationchange', handleWindowResize);

  await nextTick();
  if (!mapContainerEl.value) return;

  mapInstance = L.map(mapContainerEl.value, {
    center: DEFAULT_CENTER,
    zoom: 12,
    zoomControl: true,
  });

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(mapInstance);

  markerLayerGroup = L.layerGroup().addTo(mapInstance);

  mapInstance.on('click', () => {
    quickListOpen.value = false;
    clearActivePionero();
  });

  renderMarkers(true);

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      mapInstance?.invalidateSize();
    });
    resizeObserver.observe(mapContainerEl.value);
  }

  invalidateTimer = setTimeout(() => {
    mapInstance?.invalidateSize();
  }, 280);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick);
  window.removeEventListener('resize', handleWindowResize);
  window.removeEventListener('orientationchange', handleWindowResize);

  if (invalidateTimer) {
    clearTimeout(invalidateTimer);
    invalidateTimer = null;
  }
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  if (markerLayerGroup) {
    markerLayerGroup.clearLayers();
    markerLayerGroup = null;
  }
  markerMap.clear();
  userGpsMarker = null;

  if (mapInstance) {
    mapInstance.remove();
    mapInstance = null;
  }
});
</script>

<style>
/* Estilos globales para elementos inyectados por Leaflet */
.aj-map-pin {
  background: transparent;
  border: 0;
  filter: drop-shadow(0 3px 6px rgba(46, 8, 84, 0.32));
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.aj-map-pin.is-active {
  filter: drop-shadow(0 5px 12px rgba(46, 8, 84, 0.45));
}

.aj-map-tooltip {
  background: #2E0854;
  color: #FFFFFF;
  border: 1px solid rgba(255, 215, 0, 0.45);
  border-radius: 8px;
  padding: 0.25rem 0.55rem;
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  font-size: 0.8125rem;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(46, 8, 84, 0.22);
}

.aj-map-tooltip.leaflet-tooltip-top::before {
  border-top-color: #2E0854;
}

.aj-gps-dot-wrap {
  background: transparent;
  border: 0;
  position: relative;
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
              background-color var(--dur-fast) var(--ease-out);
}

.quick-jump-trigger:disabled {
  opacity: 0.6;
  cursor: not-allowed;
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
  transition: background-color var(--dur-fast) var(--ease-out);
}

.quick-jump-item:last-child {
  border-bottom: 0;
}

.quick-jump-item.is-active {
  background: var(--surface-soft);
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

/* Contenedor principal del mapa */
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

.leaflet-canvas {
  width: 100%;
  height: 100%;
  z-index: 1;
}

.map-empty-overlay {
  position: absolute;
  inset: 0;
  z-index: 450;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(247, 246, 250, 0.72);
  backdrop-filter: blur(3px);
}

.map-empty-card {
  max-width: 380px;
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
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.35rem;
}

.map-unmapped-pill {
  position: absolute;
  left: 0.75rem;
  bottom: 0.75rem;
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
              color var(--dur-fast) var(--ease-out);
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
  border-color: rgba(22, 121, 79, 0.28);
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
  transition: opacity 200ms var(--ease-out),
              transform 240ms var(--ease-drawer);
}

.pin-panel-leave-active {
  transition: opacity 150ms var(--ease-out),
              transform 160ms var(--ease-out);
}

.pin-panel-enter-from,
.pin-panel-leave-to {
  opacity: 0;
  transform: translateY(18px);
}
</style>

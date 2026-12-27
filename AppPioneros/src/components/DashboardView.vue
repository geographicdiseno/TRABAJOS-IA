<template>
  <section class="dashboard-view" aria-labelledby="dashboard-title">
    <header class="view-header stagger-item d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3" style="--stagger-i: 0">
      <div>
        <h1 id="dashboard-title">Panel de Unidad</h1>
        <p class="text-muted-app mt-1">
          Resumen en vivo de pioner@s, promesas, competencias y ciclo de programa.
        </p>
      </div>
      <div v-if="store.isLoading" class="status-semantic status-semantic-neutral">
        <i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i>
        <span>Sincronizando</span>
      </div>
    </header>

    <!-- Tarjeta personal de bienvenida para beneficiarios -->
    <article
      v-if="store.isBeneficiario"
      class="beneficiario-welcome-card stagger-item mb-3"
      style="--stagger-i: 0"
    >
      <div class="beneficiario-welcome-copy">
        <p class="beneficiario-kicker">
          <i class="fa-solid fa-compass" aria-hidden="true"></i>
          <span>Tu espacio en la Avanzada</span>
        </p>
        <h2 class="beneficiario-greeting">Hola, {{ myFirstName }}</h2>
        <p class="beneficiario-subtitle">
          Revisa tu avance, escribe tus apuntes personales y participa en el Ciclo de Programa.
        </p>
        <div class="beneficiario-chips">
          <span v-if="myComunidad && myComunidad !== 'Sin comunidad'" class="beneficiario-chip">
            <i class="fa-solid fa-campground" aria-hidden="true"></i>
            <span>{{ myComunidad }}</span>
          </span>
          <span v-if="myEtapa" class="beneficiario-chip">
            <i class="fa-solid fa-route" aria-hidden="true"></i>
            <span>{{ myEtapa }}</span>
          </span>
          <span v-if="myProfile" class="beneficiario-chip is-gold">
            <i class="fa-solid fa-award" aria-hidden="true"></i>
            <span>{{ myPromesaLabel }}</span>
          </span>
        </div>
      </div>

      <div class="beneficiario-welcome-actions">
        <button
          type="button"
          class="btn-app btn-app-gold"
          @click="store.openMyBitacoraShortcut()"
        >
          <i class="fa-solid fa-book-open" aria-hidden="true"></i>
          <span>Abrir mi Bitácora Personal</span>
        </button>

        <button
          type="button"
          class="btn-app beneficiario-pin-btn"
          @click="openChangePinModal()"
        >
          <i class="fa-solid fa-key" aria-hidden="true"></i>
          <span>Cambiar mi PIN</span>
        </button>
      </div>
    </article>

    <!-- Fila superior: 3 bloques KPI equilibrados en 12 columnas -->
    <div class="row g-3 mb-3">
      <!-- a) Tarjeta principal degradado índigo: Total Pioneras y Pioneros -->
      <div class="col-12 col-lg-4 stagger-item" style="--stagger-i: 1">
        <article class="kpi-hero-card h-100 d-flex flex-column justify-content-between">
          <div class="d-flex align-items-start justify-content-between gap-3">
            <div>
              <h2 class="kpi-hero-title">Total Pioneras y Pioneros</h2>
              <p class="kpi-hero-subtitle mt-1">
                Avanzada Alegre Juventud
              </p>
            </div>
            <div class="kpi-hero-icon" aria-hidden="true">
              <i class="fa-solid fa-campground"></i>
            </div>
          </div>

          <div class="kpi-hero-metric mt-4">
            <span class="kpi-hero-number tabular-nums">{{ totalPioneros }}</span>
            <span class="kpi-hero-unit">integrantes activos</span>
          </div>

          <div class="kpi-hero-footer d-flex align-items-center justify-content-between gap-2 mt-3 pt-3">
            <span class="kpi-hero-meta tabular-nums">
              <i class="fa-solid fa-users me-2" aria-hidden="true"></i>
              {{ comunidadesCount }} {{ comunidadesCount === 1 ? 'comunidad' : 'comunidades' }}
            </span>
            <button
              type="button"
              class="kpi-hero-link"
              @click="goToTab('pioneros')"
            >
              Ver nómina
              <i class="fa-solid fa-arrow-right ms-1" aria-hidden="true"></i>
            </button>
          </div>
        </article>
      </div>

      <!-- b) Tarjeta Promesas (SVG circular dorado #E6B800) -->
      <div class="col-12 col-md-6 col-lg-4 stagger-item" style="--stagger-i: 2">
        <article class="app-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
          <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
            <h2 class="card-section-title">Promesas</h2>
            <i class="fa-solid fa-award card-title-icon text-gold-dark" aria-hidden="true"></i>
          </div>

          <div class="d-flex align-items-center gap-3 my-auto">
            <div class="donut-wrap" aria-hidden="true">
              <svg class="donut-svg" viewBox="0 0 96 96" width="96" height="96">
                <circle
                  class="donut-track"
                  cx="48"
                  cy="48"
                  :r="RING_RADIUS"
                  fill="none"
                  stroke-width="9"
                />
                <circle
                  class="donut-progress donut-progress-gold"
                  cx="48"
                  cy="48"
                  :r="RING_RADIUS"
                  fill="none"
                  stroke-width="9"
                  stroke-linecap="round"
                  :stroke-dasharray="RING_CIRCUMFERENCE"
                  :stroke-dashoffset="promesaDashOffset"
                  transform="rotate(-90 48 48)"
                />
              </svg>
              <span class="donut-center-value tabular-nums">{{ porcentajePromesas }}%</span>
            </div>

            <div class="min-w-0 flex-grow-1">
              <div class="kpi-stat-line">
                <span class="kpi-stat-big tabular-nums">{{ promesadosCount }}</span>
                <span class="kpi-stat-pct tabular-nums">({{ porcentajePromesas }}%)</span>
              </div>
              <p class="text-sm-app text-muted-app mt-1 tabular-nums">
                de {{ totalPioneros }} {{ totalPioneros === 1 ? 'pioner@' : 'pioner@s' }} con promesa
              </p>

              <div v-if="enProcesoCount > 0" class="mt-2">
                <span class="status-semantic status-semantic-gold tabular-nums">
                  <i class="fa-solid fa-hand-sparkles" aria-hidden="true"></i>
                  {{ enProcesoCount }} {{ enProcesoCount === 1 ? 'solicita promesa' : 'solicitan promesa' }}
                </span>
              </div>
            </div>
          </div>
        </article>
      </div>

      <!-- c) Tarjeta Competencias (SVG circular púrpura #7B41B3) -->
      <div class="col-12 col-md-6 col-lg-4 stagger-item" style="--stagger-i: 3">
        <article class="app-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
          <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
            <h2 class="card-section-title">Competencias</h2>
            <i class="fa-solid fa-compass card-title-icon text-indigo" aria-hidden="true"></i>
          </div>

          <div class="d-flex align-items-center gap-3 my-auto">
            <div class="donut-wrap" aria-hidden="true">
              <svg class="donut-svg" viewBox="0 0 96 96" width="96" height="96">
                <circle
                  class="donut-track"
                  cx="48"
                  cy="48"
                  :r="RING_RADIUS"
                  fill="none"
                  stroke-width="9"
                />
                <circle
                  class="donut-progress donut-progress-purple"
                  cx="48"
                  cy="48"
                  :r="RING_RADIUS"
                  fill="none"
                  stroke-width="9"
                  stroke-linecap="round"
                  :stroke-dasharray="RING_CIRCUMFERENCE"
                  :stroke-dashoffset="competenciaDashOffset"
                  transform="rotate(-90 48 48)"
                />
              </svg>
              <span class="donut-center-value tabular-nums">{{ porcentajeCompetencias }}%</span>
            </div>

            <div class="min-w-0 flex-grow-1">
              <div class="kpi-stat-line">
                <span class="kpi-stat-big tabular-nums">{{ totalCompetencias }}</span>
                <span class="kpi-stat-pct tabular-nums">({{ porcentajeCompetencias }}%)</span>
              </div>
              <p class="text-sm-app text-muted-app mt-1 tabular-nums">
                registradas de {{ maxPotenciales }} potenciales
              </p>
              <p class="text-sm-app text-muted-app mt-1 tabular-nums">
                Base: 7 competencias por pioner@
              </p>
            </div>
          </div>
        </article>
      </div>
    </div>

    <!-- Fila inferior: Distribución por Etapa (8 cols) + Resumen Ciclo actual (4 cols) -->
    <div class="row g-3">
      <!-- d) Distribución por Etapa -->
      <div class="col-12 col-lg-8 stagger-item" style="--stagger-i: 4">
        <article class="app-card p-3 p-md-4 h-100">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
              <h2 class="card-section-title">Distribución por Etapa</h2>
              <p class="text-sm-app text-muted-app mt-1">
                Toca una etapa para desplegar sus integrantes.
              </p>
            </div>
            <span class="text-sm-app text-muted-app tabular-nums">
              {{ totalPioneros }} en total
            </span>
          </div>

          <div class="etapa-list">
            <div
              v-for="etapa in etapasResumen"
              :key="etapa.key"
              class="etapa-item"
              :class="{ 'is-open': expandedEtapa === etapa.key }"
            >
              <button
                type="button"
                class="etapa-trigger"
                :aria-expanded="expandedEtapa === etapa.key"
                @click="toggleEtapa(etapa.key)"
              >
                <div class="d-flex align-items-center justify-content-between gap-2 w-100">
                  <span class="etapa-name">{{ etapa.label }}</span>
                  <div class="d-flex align-items-center gap-2 flex-shrink-0">
                    <span class="etapa-count tabular-nums">
                      {{ etapa.members.length }}
                      <span class="text-muted-app">({{ etapa.percent }}%)</span>
                    </span>
                    <i
                      class="fa-solid fa-chevron-down etapa-chevron"
                      :class="{ 'is-rotated': expandedEtapa === etapa.key }"
                      aria-hidden="true"
                    ></i>
                  </div>
                </div>

                <div class="etapa-bar-track mt-2" aria-hidden="true">
                  <div
                    class="etapa-bar-fill"
                    :class="etapa.barClass"
                    :style="{ width: mounted ? `${etapa.percent}%` : '0%' }"
                  ></div>
                </div>
              </button>

              <div
                class="accordion-collapse"
                :class="{ 'is-open': expandedEtapa === etapa.key }"
                :aria-hidden="expandedEtapa !== etapa.key"
              >
                <div class="accordion-collapse-inner">
                  <div class="etapa-members">
                    <p v-if="etapa.members.length === 0" class="text-sm-app text-muted-app py-2">
                      No hay pioner@s registrados en esta etapa.
                    </p>

                    <ul v-else class="member-list">
                      <li v-for="member in etapa.members" :key="member.id" class="member-list-item">
                        <button
                          type="button"
                          class="member-row-btn"
                          :tabindex="expandedEtapa === etapa.key ? 0 : -1"
                          @click="openPioneroSummary(member)"
                        >
                          <span class="member-name">{{ member.name || 'Sin nombre' }}</span>
                          <span class="member-meta">
                            <span v-if="member.comunidad" class="text-muted-app">{{ member.comunidad }}</span>
                            <i class="fa-solid fa-chevron-right member-arrow" aria-hidden="true"></i>
                          </span>
                        </button>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>

      <!-- Resumen compacto del Ciclo actual -->
      <div class="col-12 col-lg-4 stagger-item" style="--stagger-i: 5">
        <article class="app-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
          <div>
            <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
              <h2 class="card-section-title">Ciclo actual</h2>
              <span class="text-sm-app text-indigo fw-semibold tabular-nums">
                Fase {{ faseActualNum }} de 6
              </span>
            </div>

            <div class="ciclo-summary-panel p-3 mb-3">
              <div class="d-flex align-items-baseline justify-content-between gap-2">
                <h3 class="ciclo-phase-name">{{ faseActualNombre }}</h3>
                <span class="ciclo-pct-value tabular-nums">{{ store.ciclo.porcentajeTotal }}%</span>
              </div>

              <div class="app-progress-track mt-2" role="progressbar" :aria-valuenow="store.ciclo.porcentajeTotal" aria-valuemin="0" aria-valuemax="100">
                <div
                  class="app-progress-fill"
                  :style="{ width: `${store.ciclo.porcentajeTotal}%` }"
                ></div>
              </div>

              <div class="ciclo-mini-steps mt-3" aria-hidden="true">
                <span
                  v-for="n in 6"
                  :key="n"
                  class="ciclo-mini-step"
                  :class="{
                    'is-done': n < faseActualNum,
                    'is-current': n === faseActualNum,
                  }"
                ></span>
              </div>
            </div>

            <div class="ciclo-enfasis-line mb-3">
              <p class="text-sm-app text-muted-app mb-1">Énfasis del ciclo</p>
              <p class="fw-semibold text-main">{{ store.ciclo.enfasis || 'Sin énfasis' }}</p>
            </div>

            <p class="text-sm-app text-muted-app tabular-nums">
              {{ totalCicloItems }} {{ totalCicloItems === 1 ? 'ítem planificado' : 'ítems planificados' }} en actividades, proyectos y servicios.
            </p>
          </div>

          <div class="mt-4">
            <button
              type="button"
              class="btn-app btn-app-primary w-100"
              @click="goToTab('ciclo')"
            >
              <i class="fa-solid fa-arrows-spin" aria-hidden="true"></i>
              <span>Ir al Ciclo de Programa</span>
            </button>
          </div>
        </article>
      </div>
    </div>

    <!-- Modal de resumen rápido de pionero al tocar un nombre en la etapa -->
    <Teleport to="body">
      <Transition name="modal-sheet">
        <div
          v-if="selectedPionero"
          class="app-modal-backdrop"
          role="dialog"
          aria-modal="true"
          :aria-label="`Resumen de ${selectedPionero.name}`"
          @click.self="closePioneroSummary"
        >
        <div class="app-modal-panel">
          <div class="app-modal-header">
            <h2 class="text-heading-app">Resumen de pioner@</h2>
            <button
              type="button"
              class="btn-app btn-app-ghost btn-app-icon"
              aria-label="Cerrar resumen"
              @click="closePioneroSummary"
            >
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>

          <div class="app-modal-body">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="app-avatar summary-avatar">
                <img
                  v-if="selectedPioneroThumb && !failedThumbs[selectedPionero.id]"
                  :src="selectedPioneroThumb"
                  :alt="selectedPionero.name"
                  loading="lazy"
                  @error="markThumbFailed(selectedPionero.id)"
                />
                <span v-else>{{ getInitials(selectedPionero.name) }}</span>
              </div>

              <div class="min-w-0">
                <h3 class="summary-name">{{ selectedPionero.name || 'Sin nombre' }}</h3>
                <p class="text-sm-app text-muted-app mt-1">
                  {{ selectedPionero.comunidad || 'Sin comunidad' }} · {{ normalizeEtapa(selectedPionero.etapa) }}
                </p>
              </div>
            </div>

            <div class="summary-details">
              <div class="summary-detail-row">
                <span class="text-sm-app text-muted-app">Promesa</span>
                <span class="status-semantic" :class="getPromesaBadgeClass(selectedPionero.promesa)">
                  {{ getPromesaLabel(selectedPionero.promesa) }}
                </span>
              </div>

              <div v-if="selectedPionero.lugarPromesa" class="summary-detail-row">
                <span class="text-sm-app text-muted-app">Lugar de promesa</span>
                <span class="text-sm-app fw-semibold text-main text-end">{{ selectedPionero.lugarPromesa }}</span>
              </div>

              <div class="summary-detail-row">
                <span class="text-sm-app text-muted-app">Competencias</span>
                <span class="text-sm-app fw-semibold text-main tabular-nums">
                  {{ parseCompetencias(selectedPionero.competencia).length }} de 7
                </span>
              </div>
            </div>
          </div>

          <div class="app-modal-footer">
            <button
              type="button"
              class="btn-app btn-app-soft"
              @click="jumpFromSummary('progresion')"
            >
              Ver progresión
            </button>
            <button
              type="button"
              class="btn-app btn-app-primary"
              @click="jumpFromSummary('pioneros')"
            >
              <i class="fa-solid fa-users" aria-hidden="true"></i>
              <span>Ir a Pioner@s</span>
            </button>
          </div>
        </div>
        </div>
      </Transition>
    </Teleport>
  </section>
</template>

<script setup>
import { ref, computed, inject, onMounted, onBeforeUnmount } from 'vue';
import { useAppStore } from '../stores/useAppStore';
import { getDriveThumbUrl } from '../utils/image';
import { normalizarComunidad } from '../utils/helpers';
import { useBackLayer } from '../utils/backNavigation';

const store = useAppStore();
const openChangePinModal = inject('openChangePinModal', () => {});

const RING_RADIUS = 38;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const FASES_CICLO = [
  'Diagnóstico',
  'Énfasis',
  'Elección',
  'Planificación',
  'Ejecución',
  'Evaluación',
];

const ETAPAS_OFICIALES = [
  { key: 'CUMBRE', label: 'CUMBRE', barClass: 'bar-cumbre' },
  { key: 'SENDERO', label: 'SENDERO', barClass: 'bar-sendero' },
  { key: 'CRUZ DEL SUR', label: 'CRUZ DEL SUR', barClass: 'bar-cruz' },
  { key: 'ENTREGA CRUZ DEL SUR', label: 'ENTREGA CRUZ DEL SUR', barClass: 'bar-entrega' },
];

const mounted = ref(false);
const expandedEtapa = ref(null);
const selectedPionero = ref(null);
const failedThumbs = ref({});

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

function normalizeEtapa(rawEtapa) {
  const clean = normalizeText(rawEtapa);
  if (clean.includes('ENTREGA')) return 'ENTREGA CRUZ DEL SUR';
  if (clean.includes('CRUZ DEL SUR')) return 'CRUZ DEL SUR';
  if (clean.includes('CUMBRE')) return 'CUMBRE';
  return 'SENDERO';
}

function parseCompetencias(csv) {
  if (!csv) return [];
  return String(csv)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function isSolicitaPromesa(rawPromesa) {
  const val = normalizeText(rawPromesa);
  return val.includes('SOLICITA') || val.includes('PROCESO');
}

function isPromesado(rawPromesa) {
  const val = normalizeText(rawPromesa);
  if (!val || val === 'NO PROMESADO' || val === 'SIN PROMESA' || val === 'NO') return false;
  if (isSolicitaPromesa(val)) return false;
  return true;
}

function getPromesaLabel(rawPromesa) {
  if (isSolicitaPromesa(rawPromesa)) return 'Solicita promesa';
  if (isPromesado(rawPromesa)) return 'Promesado';
  return 'No promesado';
}

function getPromesaBadgeClass(rawPromesa) {
  if (isSolicitaPromesa(rawPromesa)) return 'status-semantic-gold';
  if (isPromesado(rawPromesa)) return 'status-semantic-success';
  return 'status-semantic-neutral';
}

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function markThumbFailed(id) {
  failedThumbs.value = { ...failedThumbs.value, [id]: true };
}

const totalPioneros = computed(() => store.pioneros.length);
const comunidadesCount = computed(() => store.comunidades.length);

const myProfile = computed(() => store.myPionero || null);

const myFirstName = computed(() => {
  const raw = String(myProfile.value?.name || store.beneficiarioName || 'Pioner@').trim();
  return raw.split(/\s+/)[0] || 'Pioner@';
});

const myComunidad = computed(() =>
  normalizarComunidad(myProfile.value?.comunidad || store.beneficiarioComunidad || '')
);

const myEtapa = computed(() => {
  if (!myProfile.value?.etapa) return '';
  return normalizeEtapa(myProfile.value.etapa);
});

const myPromesaLabel = computed(() => getPromesaLabel(myProfile.value?.promesa));

const promesadosCount = computed(
  () => store.pioneros.filter((p) => isPromesado(p.promesa)).length
);

const enProcesoCount = computed(
  () => store.pioneros.filter((p) => isSolicitaPromesa(p.promesa)).length
);

const porcentajePromesas = computed(() => {
  if (totalPioneros.value === 0) return 0;
  return Math.round((promesadosCount.value / totalPioneros.value) * 100);
});

const totalCompetencias = computed(() =>
  store.pioneros.reduce((acc, p) => acc + parseCompetencias(p.competencia).length, 0)
);

const maxPotenciales = computed(() => totalPioneros.value * 7);

const porcentajeCompetencias = computed(() => {
  if (maxPotenciales.value === 0) return 0;
  return Math.min(100, Math.round((totalCompetencias.value / maxPotenciales.value) * 100));
});

const promesaDashOffset = computed(() => {
  if (!mounted.value) return RING_CIRCUMFERENCE;
  return RING_CIRCUMFERENCE * (1 - porcentajePromesas.value / 100);
});

const competenciaDashOffset = computed(() => {
  if (!mounted.value) return RING_CIRCUMFERENCE;
  return RING_CIRCUMFERENCE * (1 - porcentajeCompetencias.value / 100);
});

const etapasResumen = computed(() => {
  const buckets = {
    CUMBRE: [],
    SENDERO: [],
    'CRUZ DEL SUR': [],
    'ENTREGA CRUZ DEL SUR': [],
  };

  store.pioneros.forEach((p) => {
    const key = normalizeEtapa(p.etapa);
    if (buckets[key]) {
      buckets[key].push(p);
    }
  });

  return ETAPAS_OFICIALES.map((etapa) => {
    const members = [...buckets[etapa.key]].sort((a, b) =>
      String(a.name || '').localeCompare(String(b.name || ''), 'es')
    );
    const percent =
      totalPioneros.value > 0 ? Math.round((members.length / totalPioneros.value) * 100) : 0;
    return {
      ...etapa,
      members,
      percent,
    };
  });
});

const faseActualNum = computed(() => {
  const raw = Number(store.ciclo?.faseActual) || 1;
  return Math.min(6, Math.max(1, raw));
});

const faseActualNombre = computed(() => FASES_CICLO[faseActualNum.value - 1] || FASES_CICLO[0]);

const totalCicloItems = computed(() => {
  const c = store.ciclo || {};
  return (
    (c.actividades?.length || 0) +
    (c.proyectos?.length || 0) +
    (c.servicios?.length || 0)
  );
});

const selectedPioneroThumb = computed(() => {
  if (!selectedPionero.value?.photoUrl) return '';
  return getDriveThumbUrl(selectedPionero.value.photoUrl, 300) || selectedPionero.value.photoUrl;
});

function toggleEtapa(key) {
  expandedEtapa.value = expandedEtapa.value === key ? null : key;
}

function goToTab(tab) {
  store.activeTab = tab;
}

function openPioneroSummary(pionero) {
  selectedPionero.value = pionero;
}

function closePioneroSummary() {
  selectedPionero.value = null;
}

function jumpFromSummary(tab) {
  selectedPionero.value = null;
  store.activeTab = tab;
}

function handleKeydown(event) {
  if (event.key === 'Escape' && selectedPionero.value) {
    closePioneroSummary();
  }
}

useBackLayer(() => Boolean(selectedPionero.value), closePioneroSummary);

onMounted(() => {
  requestAnimationFrame(() => {
    mounted.value = true;
  });
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<style scoped>
.min-w-0 {
  min-width: 0;
}

.beneficiario-welcome-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1.1rem;
  padding: 1.25rem 1.35rem;
  border-radius: var(--radius-lg);
  background: linear-gradient(135deg, var(--indigo-deep) 0%, #3F1068 62%, #551B82 100%);
  color: #FFFFFF;
  border: 1px solid rgba(255, 215, 0, 0.28);
  box-shadow: var(--shadow-md);
}

.beneficiario-welcome-copy {
  flex: 1 1 280px;
  min-width: 0;
}

.beneficiario-kicker {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--gold-bright);
  margin-bottom: 0.35rem;
}

.beneficiario-greeting {
  font-family: var(--font-display);
  font-size: clamp(1.35rem, 1.15rem + 0.8vw, 1.75rem);
  font-weight: 800;
  letter-spacing: -0.025em;
  color: #FFFFFF;
  margin: 0;
}

.beneficiario-subtitle {
  margin-top: 0.35rem;
  font-size: var(--text-sm);
  color: rgba(255, 248, 220, 0.88);
  max-width: 52ch;
}

.beneficiario-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin-top: 0.8rem;
}

.beneficiario-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.22rem 0.65rem;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: #FFFFFF;
  font-size: 0.78rem;
  font-weight: 600;
}

.beneficiario-chip.is-gold {
  background: rgba(255, 215, 0, 0.18);
  border-color: rgba(255, 215, 0, 0.42);
  color: var(--gold-bright);
}

.beneficiario-welcome-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem;
}

.beneficiario-pin-btn {
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.28);
  color: #FFFFFF;
}

.beneficiario-pin-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  color: #FFFFFF;
}

.beneficiario-pin-btn:focus-visible {
  outline: 2px solid var(--gold-bright);
  outline-offset: 2px;
}

.kpi-hero-card {
  background: linear-gradient(140deg, #4B0082 0%, #2E0854 100%);
  color: #FFFFFF;
  border: 1px solid rgba(255, 215, 0, 0.24);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  padding: 1.25rem;
}

@media (min-width: 768px) {
  .kpi-hero-card {
    padding: 1.5rem;
  }
}

.kpi-hero-title {
  color: #FFFFFF;
  font-size: var(--text-heading);
  font-weight: 700;
}

.kpi-hero-subtitle {
  color: rgba(255, 248, 220, 0.82);
  font-size: var(--text-sm);
}

.kpi-hero-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: rgba(255, 215, 0, 0.16);
  border: 1px solid rgba(255, 215, 0, 0.34);
  color: var(--gold-bright);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.15rem;
  flex-shrink: 0;
}

.kpi-hero-metric {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.kpi-hero-number {
  font-family: var(--font-display);
  font-size: clamp(2.4rem, 2rem + 1.4vw, 3.1rem);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.03em;
  color: var(--gold-bright);
}

.kpi-hero-unit {
  font-size: var(--text-sm);
  color: rgba(255, 255, 255, 0.84);
  font-weight: 500;
}

.kpi-hero-footer {
  border-top: 1px solid rgba(255, 255, 255, 0.14);
}

.kpi-hero-meta {
  font-size: var(--text-sm);
  color: rgba(255, 255, 255, 0.88);
  font-weight: 500;
}

.kpi-hero-link {
  border: 0;
  background: transparent;
  color: var(--gold-bright);
  font-size: var(--text-sm);
  font-weight: 600;
  padding: 0.25rem 0.4rem;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.kpi-hero-link:hover {
  background: rgba(255, 255, 255, 0.1);
}

.kpi-hero-link:active {
  transform: scale(0.98);
}

.kpi-hero-link:focus-visible {
  outline: 2px solid var(--gold-bright);
  outline-offset: 2px;
}

.card-section-title {
  font-size: var(--text-heading);
  font-weight: 700;
  color: var(--text-main);
}

.card-title-icon {
  font-size: 1.1rem;
}

.donut-wrap {
  position: relative;
  width: 96px;
  height: 96px;
  flex-shrink: 0;
}

.donut-svg {
  display: block;
  width: 96px;
  height: 96px;
}

.donut-track {
  stroke: var(--surface-soft);
}

.donut-progress {
  transition: stroke-dashoffset 600ms var(--ease-out);
}

.donut-progress-gold {
  stroke: #E6B800;
}

.donut-progress-purple {
  stroke: #7B41B3;
}

.donut-center-value {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display);
  font-size: var(--text-body);
  font-weight: 800;
  color: var(--text-main);
}

.kpi-stat-line {
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
  flex-wrap: wrap;
}

.kpi-stat-big {
  font-family: var(--font-display);
  font-size: clamp(1.65rem, 1.45rem + 0.7vw, 2.05rem);
  font-weight: 800;
  line-height: 1.05;
  letter-spacing: -0.03em;
  color: var(--text-main);
}

.kpi-stat-pct {
  font-size: var(--text-body);
  font-weight: 700;
  color: var(--text-muted);
}

/* Distribución por Etapa */
.etapa-list {
  display: flex;
  flex-direction: column;
}

.etapa-item {
  border-top: 1px solid var(--border);
}

.etapa-item:first-child {
  border-top: 0;
}

.etapa-trigger {
  width: 100%;
  border: 0;
  background: transparent;
  padding: 0.85rem 0.35rem;
  text-align: left;
  cursor: pointer;
  border-radius: var(--radius-sm);
  transition: background-color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) {
  .etapa-trigger:hover {
    background: var(--bg-app);
  }
}

.etapa-trigger:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
}

.etapa-name {
  font-family: var(--font-display);
  font-size: var(--text-body);
  font-weight: 700;
  color: var(--text-main);
}

.etapa-count {
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--text-main);
}

.etapa-chevron {
  font-size: 0.8125rem;
  color: var(--text-muted);
  transition: transform var(--dur-base) var(--ease-out);
}

.etapa-chevron.is-rotated {
  transform: rotate(180deg);
}

.etapa-bar-track {
  width: 100%;
  height: 10px;
  border-radius: var(--radius-pill);
  background: var(--surface-soft);
  overflow: hidden;
}

.etapa-bar-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  transition: width 480ms var(--ease-out);
}

.bar-cumbre {
  background: #4B0082;
}

.bar-sendero {
  background: #7B41B3;
}

.bar-cruz {
  background: #E6B800;
}

.bar-entrega {
  background: linear-gradient(90deg, #4B0082 0%, #E6B800 100%);
}

.etapa-members {
  padding: 0 0.35rem 0.85rem;
}

.member-list {
  list-style: none;
  margin: 0;
  padding: 0.35rem 0 0;
  border-top: 1px dashed var(--border);
}

.member-list-item + .member-list-item {
  border-top: 1px solid var(--surface-soft);
}

.member-row-btn {
  width: 100%;
  min-height: 40px;
  border: 0;
  background: transparent;
  padding: 0.45rem 0.5rem;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  text-align: left;
  cursor: pointer;
  color: var(--text-main);
  transition: background-color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

@media (hover: hover) {
  .member-row-btn:hover {
    background: var(--surface-soft);
  }
}

.member-row-btn:active {
  transform: scale(0.99);
}

.member-row-btn:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 1px;
}

.member-name {
  font-size: var(--text-body);
  font-weight: 600;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.member-meta {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: var(--text-sm);
  flex-shrink: 0;
}

.member-arrow {
  font-size: 0.75rem;
  color: var(--text-muted);
}

/* Resumen compacto del Ciclo */
.ciclo-summary-panel {
  background: var(--surface-soft);
  border-radius: var(--radius-sm);
}

.ciclo-phase-name {
  font-size: var(--text-body);
  font-weight: 700;
  color: var(--indigo-deep);
}

.ciclo-pct-value {
  font-family: var(--font-display);
  font-size: var(--text-heading);
  font-weight: 800;
  color: var(--indigo-main);
}

.ciclo-mini-steps {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.35rem;
}

.ciclo-mini-step {
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--border);
  transition: background-color var(--dur-base) var(--ease-out);
}

.ciclo-mini-step.is-done {
  background: var(--indigo-light);
}

.ciclo-mini-step.is-current {
  background: var(--gold-main);
}

.ciclo-enfasis-line {
  padding-left: 0.75rem;
  border-left: 3px solid var(--gold-main);
}

/* Modal resumen */
.summary-avatar {
  width: 56px;
  height: 56px;
  font-size: var(--text-heading);
}

.summary-name {
  font-size: var(--text-heading);
  font-weight: 700;
}

.summary-details {
  border-top: 1px solid var(--border);
}

.summary-detail-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--border);
}
</style>

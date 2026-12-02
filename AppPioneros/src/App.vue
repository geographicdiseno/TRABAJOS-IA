<script setup>
import { computed, onMounted } from 'vue';
import { useAppStore } from './stores/useAppStore';
import LoginPin from './components/LoginPin.vue';
import DashboardView from './components/DashboardView.vue';
import PionerosView from './components/PionerosView.vue';
import CicloView from './components/CicloView.vue';
import ProgresionView from './components/ProgresionView.vue';
import MapaUnidadView from './components/MapaUnidadView.vue';

const store = useAppStore();
const logoUrl = `${import.meta.env.BASE_URL}logo.png`;

const navItems = [
  { id: 'dashboard', label: 'Inicio', icon: 'fa-solid fa-house' },
  { id: 'pioneros', label: 'Pioner@s', icon: 'fa-solid fa-users' },
  { id: 'ciclo', label: 'Ciclo', icon: 'fa-solid fa-compass' },
  { id: 'progresion', label: 'Progresión', icon: 'fa-solid fa-award' },
  { id: 'mapa', label: 'Mapa', icon: 'fa-solid fa-map-location-dot' },
];

const mobileBottomItems = navItems.slice(0, 4);

const viewMap = {
  dashboard: DashboardView,
  pioneros: PionerosView,
  ciclo: CicloView,
  progresion: ProgresionView,
  mapa: MapaUnidadView,
};

const currentView = computed(() => viewMap[store.activeTab] || DashboardView);

onMounted(() => {
  if (store.isAuthenticated) {
    store.syncAll(true);
  }
});
</script>

<template>
  <LoginPin v-if="!store.isAuthenticated" />

  <div v-else class="app-shell">
    <!-- Sidebar fija en Desktop (>= 992px) -->
    <aside class="app-sidebar" aria-label="Navegación principal">
      <div class="app-sidebar-brand">
        <img :src="logoUrl" alt="Logo Alegre Juventud" width="46" height="46" />
        <div>
          <div class="app-sidebar-title">Alegre Juventud</div>
          <div class="app-sidebar-sub">Avanzada de Pioneros</div>
        </div>
      </div>

      <nav class="app-sidebar-nav">
        <button
          v-for="item in navItems"
          :key="item.id"
          type="button"
          class="app-sidebar-link"
          :class="{ 'is-active': store.activeTab === item.id }"
          :aria-current="store.activeTab === item.id ? 'page' : undefined"
          @click="store.setActiveTab(item.id)"
        >
          <i :class="item.icon" aria-hidden="true"></i>
          <span>{{ item.label }}</span>
        </button>
      </nav>

      <div class="app-sidebar-footer">
        <button
          type="button"
          class="app-sidebar-action app-sidebar-action-gold"
          :disabled="store.isLoading"
          @click="store.syncAll(false)"
        >
          <i
            class="fa-solid fa-arrows-rotate"
            :class="{ 'fa-spin': store.isLoading }"
            aria-hidden="true"
          ></i>
          <span>{{ store.isLoading ? 'Sincronizando...' : 'Sincronizar' }}</span>
        </button>

        <button type="button" class="app-sidebar-action" @click="store.logout()">
          <i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i>
          <span>Cerrar sesión</span>
        </button>
      </div>
    </aside>

    <!-- Cabecera compacta en móvil (< 992px) -->
    <header class="app-mobile-header">
      <div class="app-mobile-brand">
        <img :src="logoUrl" alt="Logo Alegre Juventud" width="36" height="36" />
        <span class="app-mobile-title">Alegre Juventud</span>
      </div>

      <div class="app-mobile-actions">
        <button
          type="button"
          class="app-header-btn"
          :class="{ 'is-active': store.activeTab === 'mapa' }"
          aria-label="Abrir mapa de unidad"
          title="Mapa de unidad"
          @click="store.setActiveTab('mapa')"
        >
          <i class="fa-solid fa-map-location-dot" aria-hidden="true"></i>
        </button>

        <button
          type="button"
          class="app-header-btn"
          aria-label="Sincronizar con Google Sheets"
          title="Sincronizar"
          :disabled="store.isLoading"
          @click="store.syncAll(false)"
        >
          <i
            class="fa-solid fa-arrows-rotate"
            :class="{ 'fa-spin': store.isLoading }"
            aria-hidden="true"
          ></i>
        </button>

        <button
          type="button"
          class="app-header-btn"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          @click="store.logout()"
        >
          <i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i>
        </button>
      </div>
    </header>

    <!-- Contenido principal -->
    <main class="app-main">
      <div class="app-main-inner">
        <div v-if="store.legacyPinNotice" class="legacy-banner app-card-soft mb-3" role="status">
          <div class="legacy-banner-text text-sm-app">
            <i class="fa-solid fa-circle-info text-indigo me-2" aria-hidden="true"></i>
            <span>{{ store.legacyPinNotice }}</span>
          </div>
          <button
            type="button"
            class="btn-app btn-app-ghost btn-app-sm"
            aria-label="Cerrar aviso"
            @click="store.dismissLegacyNotice()"
          >
            Entendido
          </button>
        </div>

        <component :is="currentView" />
      </div>
    </main>

    <!-- Barra inferior fija en móvil (< 992px) con safe-area iOS -->
    <nav class="app-mobile-nav" aria-label="Navegación móvil">
      <button
        v-for="item in mobileBottomItems"
        :key="item.id"
        type="button"
        class="app-mobile-tab"
        :class="{ 'is-active': store.activeTab === item.id }"
        :aria-current="store.activeTab === item.id ? 'page' : undefined"
        @click="store.setActiveTab(item.id)"
      >
        <i :class="item.icon" aria-hidden="true"></i>
        <span>{{ item.label }}</span>
      </button>
    </nav>

    <!-- Toast de notificaciones -->
    <Transition name="toast-fade">
      <div
        v-if="store.toastMessage"
        class="app-toast"
        :class="{
          'is-error': store.toastType === 'error',
          'is-success': store.toastType === 'success',
        }"
        role="status"
        aria-live="polite"
      >
        <i
          :class="
            store.toastType === 'error'
              ? 'fa-solid fa-triangle-exclamation'
              : 'fa-solid fa-circle-check'
          "
          aria-hidden="true"
        ></i>
        <span>{{ store.toastMessage }}</span>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.legacy-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border-color: var(--border-strong);
}

.legacy-banner-text {
  display: flex;
  align-items: center;
  color: var(--text-main);
  flex: 1;
  min-width: 220px;
}
</style>

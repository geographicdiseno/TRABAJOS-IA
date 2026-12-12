<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { GROUP_INFO, getLogoUrl } from '../../domain/constants';
import type { AppStep } from '../../domain/types';

export interface AppHeaderProps {
  step: AppStep;
  authReady?: boolean;
  medicalReady?: boolean;
}

const props = withDefaults(defineProps<AppHeaderProps>(), {
  authReady: false,
  medicalReady: false,
});

const emit = defineEmits<{
  navigate: [step: AppStep];
  primaryAction: [];
}>();

const isScrolled = ref(false);
const logoSrc = computed(() => getLogoUrl());

const stepItems = computed<
  Array<{
    id: AppStep;
    fullLabel: string;
    compactLabel: string;
    completed: boolean;
  }>
>(() => [
  {
    id: 'authorization',
    fullLabel: '1. Autorización',
    compactLabel: '1. Autoriz.',
    completed: props.authReady,
  },
  {
    id: 'medical',
    fullLabel: '2. Ficha médica',
    compactLabel: '2. Ficha',
    completed: props.medicalReady,
  },
  {
    id: 'preview',
    fullLabel: '3. Vista previa',
    compactLabel: '3. Previa',
    completed: false,
  },
]);

const ctaConfig = computed(() => {
  if (props.step === 'preview') {
    return null;
  }
  if (props.step === 'medical') {
    return {
      full: 'Vista previa',
      compact: 'Previa',
      icon: 'fa-solid fa-book-open fa-fw',
      iconPosition: 'start' as const,
    };
  }
  return {
    full: 'Guardar y seguir',
    compact: 'Seguir',
    icon: 'fa-solid fa-arrow-right fa-fw',
    iconPosition: 'end' as const,
  };
});

function handleScroll(): void {
  if (typeof window === 'undefined') return;
  isScrolled.value = window.scrollY > 4;
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
  }
});

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('scroll', handleScroll);
  }
});
</script>

<template>
  <header
    class="app-header no-print sticky-top"
    :class="{ 'app-header--scrolled': isScrolled }"
  >
    <div class="container-xl app-header__inner">
      <!-- Zona 1: Insignia y wordmark institucional -->
      <button
        type="button"
        class="app-header__brand"
        @click="emit('navigate', 'authorization')"
      >
        <img
          :src="logoSrc"
          alt="Insignia Grupo Guías y Scouts Santa Isabel de Hungría"
          class="app-header__logo"
        />
        <span class="app-header__wordmark">
          <span class="d-inline d-sm-none">{{ GROUP_INFO.compactName }}</span>
          <span class="d-none d-sm-inline">{{ GROUP_INFO.shortName }}</span>
        </span>
      </button>

      <!-- Zona 2: Pasos en una sola línea (solo desde lg >= 992px) -->
      <nav
        aria-label="Pasos del documento"
        class="app-header__nav d-none d-lg-flex align-items-center"
      >
        <button
          v-for="item in stepItems"
          :key="item.id"
          type="button"
          class="app-header__step"
          :class="{ 'is-active': step === item.id }"
          :aria-current="step === item.id ? 'step' : undefined"
          @click="emit('navigate', item.id)"
        >
          <span>{{ item.fullLabel }}</span>
          <i
            v-if="item.completed && step !== item.id"
            class="fa-solid fa-check fa-fw app-header__step-check"
            aria-hidden="true"
          />
        </button>
      </nav>

      <!-- Zona 3: CTA contextual de avance (solo en formularios) -->
      <div v-if="ctaConfig" class="app-header__action">
        <button
          type="button"
          class="btn btn-primary btn-sm app-header__cta"
          @click="emit('primaryAction')"
        >
          <i
            v-if="ctaConfig.iconPosition === 'start'"
            :class="ctaConfig.icon"
            aria-hidden="true"
          />
          <span class="d-inline d-sm-none">{{ ctaConfig.compact }}</span>
          <span class="d-none d-sm-inline">{{ ctaConfig.full }}</span>
          <i
            v-if="ctaConfig.iconPosition === 'end'"
            :class="ctaConfig.icon"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  </header>

  <!-- Stepper táctil móvil/tablet (< 992px, no sticky para mantener cabecera en 64px) -->
  <nav
    aria-label="Pasos del documento"
    class="app-mobile-stepper d-lg-none no-print"
  >
    <div class="container-xl py-2">
      <div class="row g-1">
        <div
          v-for="item in stepItems"
          :key="item.id"
          class="col-4"
        >
          <button
            type="button"
            class="app-mobile-stepper__btn w-100"
            :class="{ 'is-active': step === item.id }"
            :aria-current="step === item.id ? 'step' : undefined"
            @click="emit('navigate', item.id)"
          >
            <span class="app-mobile-stepper__label-compact">{{ item.compactLabel }}</span>
            <span class="app-mobile-stepper__label-full">{{ item.fullLabel }}</span>
            <i
              v-if="item.completed && step !== item.id"
              class="fa-solid fa-check fa-fw app-header__step-check"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.app-header {
  background-color: var(--bg-surface);
  border-bottom: 1px solid var(--border-subtle);
  z-index: 1020;
  transition:
    box-shadow var(--duration-ui) var(--ease-ui),
    border-color var(--duration-ui) var(--ease-ui);
}

.app-header--scrolled {
  box-shadow: var(--shadow-surface);
}

.app-header__inner {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.app-header__brand {
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.25rem 0;
  border: 0;
  background: transparent;
  color: var(--text-primary);
  text-align: left;
  white-space: nowrap;
  flex-shrink: 0;
  border-radius: var(--radius-sm);
  cursor: pointer;
}

.app-header__logo {
  width: 32px;
  height: 32px;
  object-fit: contain;
  flex-shrink: 0;
}

@media (min-width: 576px) {
  .app-header__logo {
    width: 38px;
    height: 38px;
  }
}

.app-header__wordmark {
  font-family: var(--font-display);
  font-size: var(--text-wordmark);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
  color: var(--text-primary);
}

.app-header__nav {
  gap: 1.75rem;
}

.app-header__step {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  height: 64px;
  padding: 0 0.125rem;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  font-family: var(--font-body);
  font-size: var(--text-body);
  font-weight: 500;
  color: var(--text-secondary);
  white-space: nowrap;
  cursor: pointer;
  transition:
    color var(--duration-fast) var(--ease-ui),
    border-color var(--duration-fast) var(--ease-ui);
}

.app-header__step:hover {
  color: var(--text-primary);
}

.app-header__step.is-active {
  color: var(--brand-primary);
  border-bottom-color: var(--brand-primary);
  font-weight: 600;
}

.app-header__step-check {
  color: var(--state-success);
  font-size: 0.8125rem;
}

.app-header__action {
  flex-shrink: 0;
}

.app-header__cta {
  min-height: 38px;
  padding: 0.4375rem 0.875rem;
  font-size: var(--text-sm);
  white-space: nowrap;
}

@media (min-width: 576px) {
  .app-header__cta {
    font-size: var(--text-body);
    padding: 0.4375rem 1rem;
  }
}

.app-mobile-stepper {
  background-color: var(--bg-subtle);
  border-bottom: 1px solid var(--border-subtle);
}

.app-mobile-stepper__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  min-height: 44px;
  padding: 0.5rem 0.375rem;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background-color: transparent;
  color: var(--text-secondary);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  font-weight: 500;
  line-height: 1.25;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-ui),
    color var(--duration-fast) var(--ease-ui),
    border-color var(--duration-fast) var(--ease-ui);
}

.app-mobile-stepper__btn:hover {
  color: var(--text-primary);
}

.app-mobile-stepper__btn.is-active {
  background-color: var(--bg-surface);
  border-color: var(--border-subtle);
  color: var(--brand-primary);
  font-weight: 600;
}

.app-mobile-stepper__label-compact {
  display: inline;
}

.app-mobile-stepper__label-full {
  display: none;
}

@media (min-width: 460px) {
  .app-mobile-stepper__label-compact {
    display: none;
  }

  .app-mobile-stepper__label-full {
    display: inline;
  }
}
</style>

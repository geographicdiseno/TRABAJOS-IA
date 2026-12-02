<template>
  <article
    class="pionero-card app-card app-card-interactive"
    :class="{
      'is-selectable': selectable,
      'is-selected': selectable && selected,
    }"
    role="button"
    tabindex="0"
    :aria-label="cardAriaLabel"
    :aria-pressed="selectable ? selected : undefined"
    @click="handleCardClick"
    @keydown.enter.prevent="handleCardClick"
    @keydown.space.prevent="handleCardClick"
  >
    <div class="pionero-card-top">
      <div class="pionero-avatar-wrap">
        <div class="pionero-avatar app-avatar">
          <img
            v-if="thumbUrl && !imgFailed"
            :src="thumbUrl"
            :alt="`Foto de ${displayName}`"
            loading="lazy"
            decoding="async"
            referrerpolicy="no-referrer"
            @error="imgFailed = true"
          />
          <span v-else-if="initials" class="pionero-initials" aria-hidden="true">
            {{ initials }}
          </span>
          <i v-else class="fa-solid fa-user" aria-hidden="true"></i>
        </div>
        <span
          v-if="edad > 0"
          class="pionero-age tabular-nums"
          :title="`${edad} años`"
        >
          {{ edad }} a.
        </span>
      </div>

      <div class="pionero-identity">
        <div class="pionero-name-row">
          <h3 class="pionero-name">{{ displayName }}</h3>
          <button
            v-if="selectable"
            type="button"
            class="pionero-check-btn"
            :class="{ 'is-checked': selected }"
            :aria-label="selected ? `Quitar selección de ${displayName}` : `Seleccionar a ${displayName}`"
            @click.stop="$emit('toggle-select', pionero)"
          >
            <i
              class="fa-solid"
              :class="selected ? 'fa-check' : ''"
              aria-hidden="true"
            ></i>
          </button>
        </div>

        <p v-if="formattedRut" class="pionero-rut tabular-nums">
          {{ formattedRut }}
        </p>

        <div class="pionero-meta-line">
          <span class="pionero-stage" :class="stageMeta.className">
            <i class="fa-solid" :class="stageMeta.icon" aria-hidden="true"></i>
            <span>{{ stageMeta.label }}</span>
          </span>
        </div>
      </div>
    </div>

    <div class="pionero-details">
      <div class="pionero-detail-row">
        <i class="fa-solid fa-campground pionero-detail-icon" aria-hidden="true"></i>
        <span class="pionero-detail-text">{{ displayComunidad }}</span>
      </div>

      <div class="pionero-detail-row">
        <i
          class="fa-solid fa-location-dot pionero-detail-icon"
          :class="{ 'has-pin': hasCoords }"
          aria-hidden="true"
        ></i>
        <span
          class="pionero-detail-text"
          :class="{ 'is-placeholder': !pionero.comuna && !hasCoords }"
        >
          {{ displayAddress }}
        </span>
      </div>
    </div>

    <div class="pionero-actions" @click.stop>
      <button
        type="button"
        class="pionero-action-btn"
        :disabled="!hasPhone"
        :title="hasPhone ? `Llamar a ${displayName}` : 'Sin teléfono registrado'"
        :aria-label="hasPhone ? `Llamar a ${displayName}` : 'Sin teléfono registrado'"
        @click="openCall(pionero.telefono)"
      >
        <i class="fa-solid fa-phone" aria-hidden="true"></i>
        <span>Llamar</span>
      </button>

      <button
        type="button"
        class="pionero-action-btn pionero-action-wa"
        :disabled="!hasPhone"
        :title="hasPhone ? `WhatsApp a ${displayName}` : 'Sin teléfono registrado'"
        :aria-label="hasPhone ? `Abrir WhatsApp con ${displayName}` : 'Sin teléfono registrado'"
        @click="openWhatsApp(pionero.telefono)"
      >
        <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
        <span>WhatsApp</span>
      </button>

      <button
        type="button"
        class="pionero-action-btn pionero-action-map"
        :disabled="!hasLocation"
        :title="hasLocation ? 'Cómo llegar en Google Maps' : 'Sin dirección ni pin'"
        :aria-label="hasLocation ? `Cómo llegar a la casa de ${displayName} en Google Maps` : 'Sin dirección ni coordenadas'"
        @click="openGoogleMaps(locationTarget)"
      >
        <i class="fa-solid fa-diamond-turn-right" aria-hidden="true"></i>
        <span>Llegar</span>
      </button>
    </div>
  </article>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import {
  calcularEdad,
  formatRut,
  openCall,
  openWhatsApp,
  openGoogleMaps,
  normalizarComunidad,
} from '../utils/helpers';
import { getDriveThumbUrl } from '../utils/image';

const props = defineProps({
  pionero: {
    type: Object,
    required: true,
  },
  selectable: {
    type: Boolean,
    default: false,
  },
  selected: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['select', 'toggle-select']);

const imgFailed = ref(false);

watch(
  () => props.pionero?.photoUrl,
  () => {
    imgFailed.value = false;
  }
);

const displayName = computed(() => {
  const raw = String(props.pionero?.name || '').trim();
  return raw || 'Sin nombre';
});

const thumbUrl = computed(() => {
  if (!props.pionero?.photoUrl) return '';
  return getDriveThumbUrl(props.pionero.photoUrl, 320);
});

const initials = computed(() => {
  const name = String(props.pionero?.name || '').trim();
  if (!name) return '';
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
});

const edad = computed(() => calcularEdad(props.pionero?.fechaNacimiento));

const formattedRut = computed(() => {
  if (!props.pionero?.rut) return '';
  return formatRut(props.pionero.rut);
});

const displayComunidad = computed(() => {
  if (!props.pionero?.comunidad) return 'Sin comunidad';
  return normalizarComunidad(props.pionero.comunidad);
});

const hasCoords = computed(
  () =>
    Array.isArray(props.pionero?.coords) &&
    props.pionero.coords.length >= 2 &&
    !Number.isNaN(Number(props.pionero.coords[0])) &&
    !Number.isNaN(Number(props.pionero.coords[1]))
);

const hasLocation = computed(() =>
  Boolean(hasCoords.value || String(props.pionero?.comuna || '').trim())
);

const locationTarget = computed(() => {
  if (hasCoords.value) return props.pionero.coords;
  return String(props.pionero?.comuna || '').trim();
});

const displayAddress = computed(() => {
  const addr = String(props.pionero?.comuna || '').trim();
  if (addr) return addr;
  if (hasCoords.value) return 'Pin exacto en mapa';
  return 'Dirección pendiente';
});

const hasPhone = computed(() => Boolean(String(props.pionero?.telefono || '').replace(/\D/g, '')));

const stageMeta = computed(() => {
  const raw = String(props.pionero?.etapa || 'SENDERO').trim().toUpperCase();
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

const cardAriaLabel = computed(() => {
  const base = `${displayName.value}, ${displayComunidad.value}, etapa ${stageMeta.value.label}`;
  if (props.selectable) {
    return props.selected ? `${base}, seleccionado` : `${base}, tocar para seleccionar`;
  }
  return `${base}, ver ficha`;
});

function handleCardClick() {
  if (props.selectable) {
    emit('toggle-select', props.pionero);
    return;
  }
  emit('select', props.pionero);
}
</script>

<style scoped>
.pionero-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 1rem;
  gap: 0.85rem;
  cursor: pointer;
  position: relative;
}

.pionero-card:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
}

.pionero-card.is-selected {
  border-color: var(--indigo-accent);
  box-shadow: 0 0 0 2px rgba(63, 16, 104, 0.16), var(--shadow-sm);
  background: linear-gradient(180deg, #FFFFFF 0%, #FAF7FE 100%);
}

.pionero-card-top {
  display: flex;
  align-items: flex-start;
  gap: 0.85rem;
}

.pionero-avatar-wrap {
  position: relative;
  flex-shrink: 0;
}

.pionero-avatar {
  width: 60px;
  height: 60px;
  font-size: 1.05rem;
  border-color: var(--border-strong);
  background: linear-gradient(145deg, var(--surface-soft) 0%, #E7DDF4 100%);
}

.pionero-initials {
  letter-spacing: -0.02em;
  color: var(--indigo-deep);
}

.pionero-age {
  position: absolute;
  right: -4px;
  bottom: -4px;
  min-width: 34px;
  padding: 0.1rem 0.35rem;
  border-radius: var(--radius-pill);
  background: var(--indigo-deep);
  color: var(--gold-bright);
  border: 2px solid var(--surface);
  font-size: var(--text-sm);
  font-weight: 700;
  line-height: 1.15;
  text-align: center;
}

.pionero-identity {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.pionero-name-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
}

.pionero-name {
  font-family: var(--font-display);
  font-size: var(--text-body);
  font-weight: 700;
  line-height: 1.25;
  color: var(--text-main);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}

.pionero-check-btn {
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  border-radius: 50%;
  border: 2px solid var(--border-strong);
  background: var(--surface);
  color: var(--indigo-deep);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8125rem;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.pionero-check-btn.is-checked {
  background: var(--gold-bright);
  border-color: var(--gold-main);
  color: var(--indigo-deep);
}

.pionero-check-btn:active {
  transform: scale(0.94);
}

.pionero-rut {
  font-size: var(--text-sm);
  color: var(--text-muted);
  font-weight: 500;
  line-height: 1.3;
}

.pionero-meta-line {
  margin-top: 0.2rem;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.pionero-stage {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.18rem 0.55rem;
  border-radius: var(--radius-pill);
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: 1.25;
  border: 1px solid transparent;
}

.pionero-stage.stage-sendero {
  background: var(--surface-soft);
  color: var(--indigo-accent);
  border-color: var(--border);
}

.pionero-stage.stage-cumbre {
  background: #EAE0F7;
  color: var(--indigo-deep);
  border-color: var(--border-strong);
}

.pionero-stage.stage-entrega {
  background: var(--gold-soft);
  color: #7A5700;
  border-color: rgba(230, 184, 0, 0.55);
}

.pionero-stage.stage-cruz {
  background: var(--indigo-deep);
  color: var(--gold-bright);
  border-color: rgba(255, 215, 0, 0.4);
}

.pionero-details {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding-top: 0.7rem;
  border-top: 1px solid var(--border);
  margin-top: auto;
}

.pionero-detail-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  font-size: var(--text-sm);
  color: var(--text-main);
}

.pionero-detail-icon {
  width: 16px;
  text-align: center;
  flex-shrink: 0;
  color: var(--indigo-light);
}

.pionero-detail-icon.has-pin {
  color: var(--gold-dark);
}

.pionero-detail-text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pionero-detail-text.is-placeholder {
  color: var(--text-muted);
}

.pionero-actions {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.45rem;
  padding-top: 0.65rem;
  border-top: 1px solid var(--border);
}

.pionero-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  min-height: 38px;
  padding: 0.35rem 0.45rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface-soft);
  color: var(--indigo-deep);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}

.pionero-action-btn:focus-visible {
  outline: 2px solid var(--gold-main);
  outline-offset: 2px;
}

.pionero-action-btn:active:not(:disabled) {
  transform: scale(0.97);
}

.pionero-action-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.pionero-action-wa {
  background: #EDF8F2;
  border-color: rgba(22, 121, 79, 0.24);
  color: #136843;
}

.pionero-action-map {
  background: var(--gold-soft);
  border-color: rgba(230, 184, 0, 0.45);
  color: #6B4D00;
}

@media (hover: hover) {
  .pionero-action-btn:hover:not(:disabled) {
    background: #E6DCF4;
    border-color: var(--border-strong);
  }

  .pionero-action-wa:hover:not(:disabled) {
    background: #DCF2E6;
    border-color: rgba(22, 121, 79, 0.42);
  }

  .pionero-action-map:hover:not(:disabled) {
    background: #FFF1B8;
    border-color: var(--gold-main);
  }
}
</style>

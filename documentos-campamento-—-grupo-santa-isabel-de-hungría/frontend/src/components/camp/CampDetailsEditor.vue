<script setup lang="ts">
import { computed, useId } from 'vue';
import {
  createDefaultCampDetails,
  getCurrentYearString,
} from '../../domain/constants';
import { isEndDateOnOrAfterStartDate } from '../../domain/dateCalendar';
import {
  buildAuthorizationTitleFromPlace,
  updateCampDetailsWithSync,
} from '../../domain/sync';
import type { CampDetails } from '../../domain/types';
import CalendarDatePicker from '../controls/CalendarDatePicker.vue';

export interface CampDetailsEditorProps {
  camp: CampDetails;
  startDateError?: string;
  endDateError?: string;
  showClose?: boolean;
}

const props = withDefaults(defineProps<CampDetailsEditorProps>(), {
  startDateError: '',
  endDateError: '',
  showClose: true,
});

const emit = defineEmits<{
  'update:camp': [nextCamp: CampDetails];
  close: [];
}>();

const uid = useId();
const currentYearPlaceholder = getCurrentYearString();

const placeTitle = computed(() =>
  buildAuthorizationTitleFromPlace(props.camp.lugarCampamento),
);

const titleMatchesPlace = computed(
  () => props.camp.tituloAutorizacion.trim() === placeTitle.value,
);

const computedEndDateError = computed(() => {
  if (props.endDateError) return props.endDateError;
  if (
    props.camp.fechaInicio.trim() &&
    props.camp.fechaTermino.trim() &&
    !isEndDateOnOrAfterStartDate(props.camp.fechaInicio, props.camp.fechaTermino)
  ) {
    return 'La fecha de término debe ser igual o posterior a la fecha de inicio.';
  }
  return '';
});

function updateField<K extends keyof CampDetails>(key: K, value: CampDetails[K]): void {
  const next = updateCampDetailsWithSync(props.camp, key, value);
  emit('update:camp', next);
}

function resetDefaults(): void {
  emit('update:camp', createDefaultCampDetails());
}
</script>

<template>
  <section
    aria-label="Configuración de datos referenciales del campamento"
    class="camp-editor ui-subtle-block"
  >
    <div class="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 ui-hairline-bottom pb-3 mb-3">
      <div>
        <h3 class="mb-0">Datos del campamento</h3>
        <p class="camp-editor__desc mb-0 mt-1">
          Modifique estos campos ahora o déjelos como referencia para confirmarlos antes de enviar el PDF.
        </p>
      </div>

      <div class="d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm"
          @click="resetDefaults"
        >
          <i class="fa-solid fa-rotate-left fa-fw" aria-hidden="true" />
          <span>Restaurar referencia</span>
        </button>
        <button
          v-if="showClose"
          type="button"
          class="btn btn-primary btn-sm"
          @click="emit('close')"
        >
          Listo
        </button>
      </div>
    </div>

    <div class="row g-3">
      <!-- Textos principales: col-12 col-md-6 -->
      <div class="col-12 col-md-6">
        <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
          <label :for="`camp-title-${uid}`" class="form-label mb-0">
            Título de la autorización
          </label>
          <button
            v-if="!titleMatchesPlace && camp.lugarCampamento.trim()"
            type="button"
            class="camp-editor__inline-btn"
            @click="updateField('tituloAutorizacion', placeTitle)"
          >
            Usar lugar actual
          </button>
        </div>
        <input
          :id="`camp-title-${uid}`"
          type="text"
          class="form-control"
          :value="camp.tituloAutorizacion"
          @input="updateField('tituloAutorizacion', ($event.target as HTMLInputElement).value)"
        />
        <div class="form-text">
          Se actualiza automáticamente al cambiar el lugar de campamento.
        </div>
      </div>

      <div class="col-12 col-md-6">
        <label :for="`camp-name-${uid}`" class="form-label">
          Nombre del campamento en texto
        </label>
        <input
          :id="`camp-name-${uid}`"
          type="text"
          class="form-control"
          :value="camp.nombreCampamento"
          @input="updateField('nombreCampamento', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="col-12 col-md-6">
        <label :for="`camp-meeting-${uid}`" class="form-label">
          Lugar de encuentro
        </label>
        <input
          :id="`camp-meeting-${uid}`"
          type="text"
          class="form-control"
          placeholder="Por confirmar"
          :value="camp.lugarEncuentro"
          @input="updateField('lugarEncuentro', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="col-12 col-md-6">
        <label :for="`camp-place-${uid}`" class="form-label">
          Lugar de campamento
        </label>
        <input
          :id="`camp-place-${uid}`"
          type="text"
          class="form-control"
          placeholder="Por confirmar"
          :value="camp.lugarCampamento"
          @input="updateField('lugarCampamento', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <!-- Fechas: col-12 col-sm-6 col-lg-3 -->
      <div class="col-12 col-sm-6 col-lg-3">
        <CalendarDatePicker
          :id="`camp-start-${uid}`"
          label="Fecha de inicio"
          aria-label="Fecha de inicio del campamento"
          placeholder="Seleccionar inicio"
          display-format="camp"
          field-name="fechaInicio"
          :model-value="camp.fechaInicio"
          :error-message="startDateError"
          @update:model-value="updateField('fechaInicio', $event)"
        />
      </div>

      <div class="col-12 col-sm-6 col-lg-3">
        <CalendarDatePicker
          :id="`camp-end-${uid}`"
          label="Fecha de término"
          aria-label="Fecha de término del campamento"
          placeholder="Seleccionar término"
          display-format="camp"
          field-name="fechaTermino"
          :model-value="camp.fechaTermino"
          :error-message="computedEndDateError"
          @update:model-value="updateField('fechaTermino', $event)"
        />
      </div>

      <!-- Horas y año: col-12 col-sm-4 col-lg-2 -->
      <div class="col-12 col-sm-4 col-lg-2">
        <label :for="`camp-citacion-${uid}`" class="form-label">Citación</label>
        <input
          :id="`camp-citacion-${uid}`"
          type="text"
          class="form-control tabular-nums"
          placeholder="19:00 hrs"
          :value="camp.horaCitacion"
          @input="updateField('horaCitacion', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="col-12 col-sm-4 col-lg-2">
        <label :for="`camp-regreso-${uid}`" class="form-label">Regreso</label>
        <input
          :id="`camp-regreso-${uid}`"
          type="text"
          class="form-control tabular-nums"
          placeholder="19:00 hrs"
          :value="camp.horaRegreso"
          @input="updateField('horaRegreso', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="col-12 col-sm-4 col-lg-2">
        <label :for="`camp-anio-${uid}`" class="form-label">Año</label>
        <input
          :id="`camp-anio-${uid}`"
          type="text"
          inputmode="numeric"
          maxlength="4"
          class="form-control tabular-nums"
          :placeholder="currentYearPlaceholder"
          :value="camp.anio"
          @input="updateField('anio', ($event.target as HTMLInputElement).value)"
        />
      </div>
    </div>

    <div class="ui-hairline-top pt-3 mt-3 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2">
      <div class="form-check mb-0">
        <input
          :id="`camp-confirm-${uid}`"
          type="checkbox"
          class="form-check-input"
          :checked="camp.confirmado"
          @change="updateField('confirmado', ($event.target as HTMLInputElement).checked)"
        />
        <label :for="`camp-confirm-${uid}`" class="form-check-label fw-medium">
          Confirmar estos datos del campamento como definitivos
        </label>
      </div>

      <span class="camp-editor__status">
        <template v-if="camp.confirmado">
          <i class="fa-solid fa-check fa-fw camp-editor__ok" aria-hidden="true" />
          <span class="camp-editor__ok">Datos confirmados</span>
        </template>
        <span v-else>Referencial · pendiente de confirmación</span>
      </span>
    </div>
  </section>
</template>

<style scoped>
.camp-editor {
  padding: 1.25rem;
}

.camp-editor__desc {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.camp-editor__inline-btn {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--brand-primary);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.camp-editor__inline-btn:hover {
  color: var(--brand-primary-hover);
  text-decoration: underline;
}

.camp-editor__status {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.camp-editor__ok {
  color: var(--state-success);
  font-weight: 600;
}
</style>

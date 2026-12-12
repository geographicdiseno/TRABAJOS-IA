<script setup lang="ts">
import { computed } from 'vue';
import { DISEASE_ROWS, DOCUMENT_COPY, formatShortDate } from '../../domain';
import type { BeneficiarySummary, DocumentBundleV2 } from '../../domain';
import DocumentLetterhead from '../shared/DocumentLetterhead.vue';

const props = defineProps<{
  bundle: DocumentBundleV2;
}>();

const m = computed(() => props.bundle.medical);
const camp = computed(() => props.bundle.camp);

const beneficiary = computed<BeneficiarySummary>(() => ({
  nombre: m.value.nombreCompleto.trim() || props.bundle.authorization.nombreBeneficiario.trim(),
  rut: m.value.rut.trim() || props.bundle.authorization.rutBeneficiario.trim(),
  unidad: m.value.unidad.trim() || undefined,
}));
</script>

<template>
  <article
    aria-label="Página 3: Ficha Médica Hoja 2"
    class="letter-sheet"
  >
    <DocumentLetterhead
      variant="sheet"
      heading-tag="h2"
      :title="DOCUMENT_COPY.letterhead.medicalTitle"
      :subtitle="camp.nombreCampamento.trim()"
      :page-code="DOCUMENT_COPY.letterhead.medicalCode(2)"
      page-detail="Página 3 de 5"
      :beneficiary-summary="beneficiary"
    />

    <div class="letter-sheet__body sheet-body-medical">
      <!-- 1. HISTORIAL DE HOSPITALIZACIONES -->
      <table class="doc-table sheet-table">
        <colgroup>
          <col style="width: 24%" />
          <col style="width: 34%" />
          <col style="width: 10.5%" />
          <col style="width: 10.5%" />
          <col style="width: 10.5%" />
          <col style="width: 10.5%" />
        </colgroup>
        <tbody>
          <tr>
            <th colspan="6" class="doc-table__section">
              {{ DOCUMENT_COPY.medical.sections.hospitalizations }}
            </th>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.haEstadoHospitalizado }}
            </td>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">{{ m.haEstadoHospitalizado === 'Si' ? 'X' : '' }}</td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">{{ m.haEstadoHospitalizado === 'No' ? 'X' : '' }}</td>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.ventilacionMecanica }}
            </td>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">{{ m.ventilacionMecanica === 'Si' ? 'X' : '' }}</td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">{{ m.ventilacionMecanica === 'No' ? 'X' : '' }}</td>
          </tr>
          <tr>
            <td class="doc-table__label">Fecha aproximada de hospitalizaciones</td>
            <td class="doc-table__value tabular-nums">
              {{ formatShortDate(m.hospitalizacionFecha) }}
            </td>
            <td class="doc-table__label text-center">Causa o motivo</td>
            <td colspan="3" class="doc-table__value cell-multiline cell-multiline--xs">
              {{ m.hospitalizacionCausa }}
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 2. TRASTORNOS ADAPTATIVOS O DE LA CONDUCTA -->
      <table class="doc-table sheet-table">
        <colgroup>
          <col style="width: 34%" />
          <col style="width: 66%" />
        </colgroup>
        <tbody>
          <tr>
            <th colspan="2" class="doc-table__section">
              {{ DOCUMENT_COPY.medical.sections.adaptiveDisorders }}
            </th>
          </tr>
          <tr>
            <td class="doc-table__label">Especifique</td>
            <td class="doc-table__value cell-multiline cell-multiline--xs">
              {{ m.trastornosAdaptativosEspecifique }}
            </td>
          </tr>
          <tr>
            <td class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.tratamientosLabel }}
            </td>
            <td class="doc-table__value cell-multiline cell-multiline--sm">
              {{ m.trastornosAdaptativosTratamientos }}
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 3. ANTECEDENTES DE ENFERMEDADES (18 enfermedades sin truncate) -->
      <table class="doc-table sheet-table">
        <colgroup>
          <col style="width: 27.33%" />
          <col style="width: 6%" />
          <col style="width: 27.33%" />
          <col style="width: 6%" />
          <col style="width: 27.34%" />
          <col style="width: 6%" />
        </colgroup>
        <tbody>
          <tr>
            <th colspan="6" class="doc-table__section">
              {{ DOCUMENT_COPY.medical.sections.diseases }}
            </th>
          </tr>
          <tr v-for="(row, rIdx) in DISEASE_ROWS" :key="rIdx">
            <template v-for="disease in row" :key="disease.key">
              <td class="doc-table__label disease-label-cell">{{ disease.label }}</td>
              <td class="doc-table__yn-mark">{{ m.enfermedades[disease.key] ? 'X' : '' }}</td>
            </template>
          </tr>
          <tr>
            <td colspan="6" class="doc-table__value disease-legend">
              {{ DOCUMENT_COPY.medical.questions.enfermedadesLegend }}
            </td>
          </tr>
        </tbody>
      </table>

      <table class="doc-table sheet-table">
        <colgroup>
          <col style="width: 26%" />
          <col style="width: 74%" />
        </colgroup>
        <tbody>
          <tr>
            <td class="doc-table__label">Especifique†</td>
            <td class="doc-table__value">{{ m.enfermedadesEspecifique }}</td>
          </tr>
          <tr>
            <td class="doc-table__label">Otra (mencionar)</td>
            <td class="doc-table__value">{{ m.enfermedadesOtra }}</td>
          </tr>
          <tr>
            <td class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.tratamientosLabel }}
            </td>
            <td class="doc-table__value cell-multiline cell-multiline--lg">
              {{ m.enfermedadesTratamientos }}
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 4. ÚLTIMAS DOS SEMANAS (patrón uniforme de 4 celdas Sí / No) -->
      <table class="doc-table sheet-table">
        <colgroup>
          <col style="width: 6.5%" />
          <col style="width: 6.5%" />
          <col style="width: 6.5%" />
          <col style="width: 6.5%" />
          <col style="width: 24%" />
          <col style="width: 26%" />
          <col style="width: 24%" />
        </colgroup>
        <tbody>
          <tr>
            <th colspan="7" class="doc-table__section">
              {{ DOCUMENT_COPY.medical.sections.lastTwoWeeks }}
            </th>
          </tr>
          <tr>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">
              {{ m.enfermedadUltimasDosSemanas === 'Si' ? 'X' : '' }}
            </td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">
              {{ m.enfermedadUltimasDosSemanas === 'No' ? 'X' : '' }}
            </td>
            <td colspan="3" class="doc-table__value cell-multiline cell-multiline--sm">
              <span class="cell-prefix">Especifique:</span> {{ m.ultimasDosSemanasEspecifique }}
            </td>
          </tr>
          <tr>
            <td colspan="4" class="doc-table__label text-center">
              ¿Cuándo inició con los síntomas?
            </td>
            <td class="doc-table__value tabular-nums text-center">
              {{ formatShortDate(m.ultimasDosSemanasInicioSintomas) }}
            </td>
            <td class="doc-table__label text-center">Fecha de inicio del tratamiento</td>
            <td class="doc-table__value tabular-nums text-center">
              {{ formatShortDate(m.ultimasDosSemanasInicioTratamiento) }}
            </td>
          </tr>
          <tr>
            <td colspan="5" class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.tratamientosLabel }}
            </td>
            <td colspan="2" class="doc-table__value cell-multiline cell-multiline--md">
              {{ m.ultimasDosSemanasTratamientos }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <footer class="doc-footer">
      <span class="doc-footer__org">{{ DOCUMENT_COPY.app.footerOrg }}</span>
      <span class="doc-footer__page">{{ DOCUMENT_COPY.letterhead.medicalPageFooter(2) }}</span>
    </footer>
  </article>
</template>

<style scoped>
.sheet-body-medical {
  padding: 14px 26px 10px;
}

.sheet-table {
  font-size: 9.7px;
  line-height: 1.3;
}

.sheet-table + .sheet-table {
  margin-top: -1px;
}

.sheet-table th,
.sheet-table td {
  padding: 4px 6px;
}

.sheet-table .doc-table__yn-label,
.sheet-table .doc-table__yn-mark {
  padding: 4px 2px;
}

.disease-label-cell {
  white-space: normal;
  overflow: visible;
  text-overflow: clip;
}

.disease-legend {
  font-size: 8.8px;
  color: var(--doc-muted);
  background-color: #F5F7F9;
  padding: 3.5px 6px;
}

.cell-prefix {
  color: var(--doc-muted);
  font-weight: 600;
}

.cell-multiline {
  vertical-align: top;
  white-space: pre-wrap;
}

.cell-multiline--xs {
  height: 32px;
}

.cell-multiline--sm {
  height: 44px;
}

.cell-multiline--md {
  height: 50px;
}

.cell-multiline--lg {
  height: 66px;
}
</style>

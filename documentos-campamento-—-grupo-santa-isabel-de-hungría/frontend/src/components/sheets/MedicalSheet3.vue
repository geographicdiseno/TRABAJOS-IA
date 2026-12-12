<script setup lang="ts">
import { computed } from 'vue';
import { DOCUMENT_COPY, combineTextAndDate, formatShortDate } from '../../domain';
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

const travelAbroadDetail = computed(() =>
  combineTextAndDate(m.value.viajoExtranjeroPaisFecha, m.value.viajoExtranjeroFecha),
);

const upcomingTravelDetail = computed(() =>
  combineTextAndDate(m.value.viajaraAntesEspecifique, m.value.viajaraAntesFecha),
);
</script>

<template>
  <article
    aria-label="Página 4: Ficha Médica Hoja 3"
    class="letter-sheet"
  >
    <DocumentLetterhead
      variant="sheet"
      heading-tag="h2"
      :title="DOCUMENT_COPY.letterhead.medicalTitle"
      :subtitle="camp.nombreCampamento.trim()"
      :page-code="DOCUMENT_COPY.letterhead.medicalCode(3)"
      page-detail="Página 4 de 5"
      :beneficiary-summary="beneficiary"
    />

    <div class="letter-sheet__body sheet-body-medical">
      <!-- 1. CONTACTO INFECTOCONTAGIOSO Y VIAJES -->
      <table class="doc-table sheet-table">
        <colgroup>
          <col style="width: 18%" />
          <col style="width: 40%" />
          <col style="width: 10.5%" />
          <col style="width: 10.5%" />
          <col style="width: 10.5%" />
          <col style="width: 10.5%" />
        </colgroup>
        <tbody>
          <tr>
            <th colspan="6" class="doc-table__section">
              {{ DOCUMENT_COPY.medical.sections.infectiousAndTravel }}
            </th>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">Respuesta (Marque con una X)</td>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">
              {{ m.contactoInfectocontagioso === 'Si' ? 'X' : '' }}
            </td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">
              {{ m.contactoInfectocontagioso === 'No' ? 'X' : '' }}
            </td>
          </tr>
          <tr>
            <td class="doc-table__label">¿Cuál?</td>
            <td class="doc-table__value">{{ m.contactoInfectocontagiosoCual }}</td>
            <td class="doc-table__label text-center">¿Dónde?</td>
            <td colspan="3" class="doc-table__value">{{ m.contactoInfectocontagiosoDonde }}</td>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.viajoExtranjero }}
            </td>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">{{ m.viajoExtranjero === 'Si' ? 'X' : '' }}</td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">{{ m.viajoExtranjero === 'No' ? 'X' : '' }}</td>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">País que visitó y fecha</td>
            <td colspan="4" class="doc-table__value">{{ travelAbroadDetail }}</td>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">Vacuna administrada para el viaje</td>
            <td colspan="4" class="doc-table__value">{{ m.viajoExtranjeroVacuna }}</td>
          </tr>
          <tr>
            <td colspan="2" rowspan="2" class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.contactoViajeroExtranjero }}
            </td>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">
              {{ m.contactoViajeroExtranjero === 'Si' ? 'X' : '' }}
            </td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">
              {{ m.contactoViajeroExtranjero === 'No' ? 'X' : '' }}
            </td>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">País del que llegó</td>
            <td colspan="2" class="doc-table__value">{{ m.contactoViajeroPais }}</td>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.viajaraAntesCampamento }}
            </td>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">
              {{ m.viajaraAntesCampamento === 'Si' ? 'X' : '' }}
            </td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">
              {{ m.viajaraAntesCampamento === 'No' ? 'X' : '' }}
            </td>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.viajaraAntesEspecifique }}
            </td>
            <td colspan="4" class="doc-table__value cell-multiline cell-multiline--sm">
              {{ upcomingTravelDetail }}
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 2. ANTECEDENTES DENTALES -->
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
              {{ DOCUMENT_COPY.medical.sections.dental }}
            </th>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">Fecha del último control dental</td>
            <td colspan="4" class="doc-table__value tabular-nums">
              {{ formatShortDate(m.ultimoControlDental) }}
            </td>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.tratamientoDentalActual }}
            </td>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">
              {{ m.tratamientoDentalActual === 'Si' ? 'X' : '' }}
            </td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">
              {{ m.tratamientoDentalActual === 'No' ? 'X' : '' }}
            </td>
          </tr>
          <tr>
            <td class="doc-table__label">Especifique</td>
            <td colspan="5" class="doc-table__value cell-multiline cell-multiline--sm">
              {{ m.tratamientoDentalEspecifique }}
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 3. ANTECEDENTES DE VACUNAS -->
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
              {{ DOCUMENT_COPY.medical.sections.vaccines }}
            </th>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.vacunasAlDia }}
            </td>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">{{ m.vacunasAlDia === 'Si' ? 'X' : '' }}</td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">{{ m.vacunasAlDia === 'No' ? 'X' : '' }}</td>
          </tr>
          <tr>
            <td colspan="6" class="doc-table__label text-center cell-hint">
              {{ DOCUMENT_COPY.medical.questions.otraVacunaHint }}
            </td>
          </tr>
          <tr>
            <td class="doc-table__label">Especifique</td>
            <td colspan="5" class="doc-table__value cell-multiline cell-multiline--sm">
              {{ m.otraVacunaEspecifique }}
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 4. NECESIDADES Y TRATAMIENTOS ESPECÍFICOS -->
      <table class="doc-table sheet-table">
        <tbody>
          <tr>
            <th class="doc-table__section">
              {{ DOCUMENT_COPY.medical.sections.specificNeeds }}
            </th>
          </tr>
          <tr>
            <td class="doc-table__value cell-multiline cell-multiline--xl">
              {{ m.necesidadesEspecificas }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <footer class="doc-footer">
      <span class="doc-footer__org">{{ DOCUMENT_COPY.app.footerOrg }}</span>
      <span class="doc-footer__page">{{ DOCUMENT_COPY.letterhead.medicalPageFooter(3) }}</span>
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
  padding: 4.5px 6px;
}

.sheet-table .doc-table__yn-label,
.sheet-table .doc-table__yn-mark {
  padding: 4.5px 2px;
}

.cell-hint {
  font-size: 9.2px;
}

.cell-multiline {
  vertical-align: top;
  white-space: pre-wrap;
}

.cell-multiline--sm {
  height: 46px;
}

.cell-multiline--xl {
  height: 112px;
}
</style>

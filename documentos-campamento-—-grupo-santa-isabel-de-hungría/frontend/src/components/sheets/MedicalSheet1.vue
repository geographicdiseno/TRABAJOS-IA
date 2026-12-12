<script setup lang="ts">
import { computed } from 'vue';
import { DOCUMENT_COPY, formatShortDate } from '../../domain';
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
    aria-label="Página 2: Ficha Médica Hoja 1"
    class="letter-sheet"
  >
    <DocumentLetterhead
      variant="sheet"
      heading-tag="h2"
      :title="DOCUMENT_COPY.letterhead.medicalTitle"
      :subtitle="camp.nombreCampamento.trim()"
      :page-code="DOCUMENT_COPY.letterhead.medicalCode(1)"
      page-detail="Página 2 de 5"
      :beneficiary-summary="beneficiary"
    />

    <div class="letter-sheet__body sheet-body-medical">
      <!-- 1. DATOS PERSONALES -->
      <table class="doc-table sheet-table">
        <colgroup>
          <col style="width: 19%" />
          <col style="width: 22%" />
          <col style="width: 9%" />
          <col style="width: 21%" />
          <col style="width: 13.5%" />
          <col style="width: 15.5%" />
        </colgroup>
        <tbody>
          <tr>
            <th colspan="6" class="doc-table__section">
              {{ DOCUMENT_COPY.medical.sections.personal }}
            </th>
          </tr>
          <tr>
            <td class="doc-table__label">Nombre completo</td>
            <td colspan="3" class="doc-table__value fw-semibold">{{ m.nombreCompleto }}</td>
            <td class="doc-table__label">Nacionalidad</td>
            <td class="doc-table__value">{{ m.nacionalidad }}</td>
          </tr>
          <tr>
            <td class="doc-table__label">Nombre social</td>
            <td colspan="3" class="doc-table__value">{{ m.nombreSocial }}</td>
            <td class="doc-table__label">Género</td>
            <td class="doc-table__value">{{ m.genero }}</td>
          </tr>
          <tr>
            <td class="doc-table__label">Fecha de nacimiento</td>
            <td class="doc-table__value tabular-nums">{{ formatShortDate(m.fechaNacimiento) }}</td>
            <td class="doc-table__label text-center">RUT</td>
            <td class="doc-table__value tabular-nums">{{ m.rut }}</td>
            <td class="doc-table__label">Edad</td>
            <td class="doc-table__value tabular-nums">{{ m.edad }}</td>
          </tr>
          <tr>
            <td class="doc-table__label">Estatura (m)</td>
            <td colspan="2" class="doc-table__value tabular-nums">{{ m.estatura }}</td>
            <td class="doc-table__label">Peso (kg)</td>
            <td colspan="2" class="doc-table__value tabular-nums">{{ m.peso }}</td>
          </tr>
        </tbody>
      </table>

      <!-- 2. DATOS DE GRUPO -->
      <table class="doc-table sheet-table">
        <colgroup>
          <col style="width: 19%" />
          <col style="width: 52%" />
          <col style="width: 13.5%" />
          <col style="width: 15.5%" />
        </colgroup>
        <tbody>
          <tr>
            <th colspan="4" class="doc-table__section">
              {{ DOCUMENT_COPY.medical.sections.group }}
            </th>
          </tr>
          <tr>
            <td class="doc-table__label">Nombre de Grupo</td>
            <td class="doc-table__value fw-semibold">{{ m.nombreGrupo }}</td>
            <td class="doc-table__label">Unidad</td>
            <td class="doc-table__value">{{ m.unidad }}</td>
          </tr>
          <tr>
            <td class="doc-table__label">Zona</td>
            <td class="doc-table__value">{{ m.zona }}</td>
            <td class="doc-table__label">Distrito</td>
            <td class="doc-table__value">{{ m.distrito }}</td>
          </tr>
        </tbody>
      </table>

      <!-- 3. DATOS PREVISIONALES -->
      <table class="doc-table sheet-table">
        <colgroup>
          <col style="width: 24%" />
          <col style="width: 11%" />
          <col style="width: 6%" />
          <col style="width: 10%" />
          <col style="width: 6%" />
          <col style="width: 13%" />
          <col style="width: 30%" />
        </colgroup>
        <tbody>
          <tr>
            <th colspan="7" class="doc-table__section">
              {{ DOCUMENT_COPY.medical.sections.prevision }}
            </th>
          </tr>
          <tr>
            <td rowspan="2" class="doc-table__label">Previsión (Marque con una X)</td>
            <td class="doc-table__label text-center">Fonasa</td>
            <td class="doc-table__yn-mark">{{ m.prevision === 'Fonasa' ? 'X' : '' }}</td>
            <td class="doc-table__label text-center">Otro</td>
            <td class="doc-table__yn-mark">{{ m.prevision === 'Otro' ? 'X' : '' }}</td>
            <td class="doc-table__label">Especifique</td>
            <td class="doc-table__value">{{ m.previsionOtroEspecifique }}</td>
          </tr>
          <tr>
            <td class="doc-table__label text-center">Isapre</td>
            <td class="doc-table__yn-mark">{{ m.prevision === 'Isapre' ? 'X' : '' }}</td>
            <td class="doc-table__label text-center">Nombre</td>
            <td colspan="3" class="doc-table__value">{{ m.previsionNombre }}</td>
          </tr>
        </tbody>
      </table>

      <table class="doc-table sheet-table">
        <colgroup>
          <col style="width: 58%" />
          <col style="width: 10.5%" />
          <col style="width: 10.5%" />
          <col style="width: 10.5%" />
          <col style="width: 10.5%" />
        </colgroup>
        <tbody>
          <tr>
            <td rowspan="2" class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.seguroComplementario }}
            </td>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">
              {{ m.tieneSeguroComplementario === 'Si' ? 'X' : '' }}
            </td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">
              {{ m.tieneSeguroComplementario === 'No' ? 'X' : '' }}
            </td>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">Institución con convenio</td>
            <td colspan="2" class="doc-table__value">{{ m.institucionConvenio }}</td>
          </tr>
        </tbody>
      </table>

      <!-- 4. ANTECEDENTES MÉDICOS -->
      <table class="doc-table sheet-table">
        <colgroup>
          <col style="width: 19%" />
          <col style="width: 39%" />
          <col style="width: 10.5%" />
          <col style="width: 10.5%" />
          <col style="width: 10.5%" />
          <col style="width: 10.5%" />
        </colgroup>
        <tbody>
          <tr>
            <th colspan="6" class="doc-table__section">
              {{ DOCUMENT_COPY.medical.sections.medicalHistory }}
            </th>
          </tr>
          <tr>
            <td class="doc-table__label">Grupo sanguíneo</td>
            <td class="doc-table__value">{{ m.grupoSanguineo }}</td>
            <td colspan="2" class="doc-table__label">Factor Rh</td>
            <td colspan="2" class="doc-table__value">{{ m.factorRh }}</td>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.alergias }}
            </td>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">{{ m.alergias === 'Si' ? 'X' : '' }}</td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">{{ m.alergias === 'No' ? 'X' : '' }}</td>
          </tr>
          <tr>
            <td colspan="6" class="doc-table__label text-center cell-hint">
              {{ DOCUMENT_COPY.medical.questions.alergiasHint }}
            </td>
          </tr>
          <tr>
            <td colspan="6" class="doc-table__value cell-multiline cell-multiline--md">
              {{ m.alergiasEspecifique }}
            </td>
          </tr>
          <tr>
            <td colspan="2" class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.intoleranciaAlimentaria }}
            </td>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">{{ m.intoleranciaAlimentaria === 'Si' ? 'X' : '' }}</td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">{{ m.intoleranciaAlimentaria === 'No' ? 'X' : '' }}</td>
          </tr>
          <tr>
            <td class="doc-table__label">Especifique</td>
            <td colspan="5" class="doc-table__value cell-multiline cell-multiline--sm">
              {{ m.intoleranciaEspecifique }}
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 5. ANTECEDENTES DE SALUD MENTAL (patrón uniforme de 4 celdas Sí / No) -->
      <table class="doc-table sheet-table">
        <colgroup>
          <col style="width: 32%" />
          <col style="width: 5.5%" />
          <col style="width: 5.5%" />
          <col style="width: 5.5%" />
          <col style="width: 5.5%" />
          <col style="width: 46%" />
        </colgroup>
        <tbody>
          <tr>
            <th colspan="6" class="doc-table__section">
              {{ DOCUMENT_COPY.medical.sections.mentalHealth }}
            </th>
          </tr>
          <tr>
            <td class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.diagnosticoSaludMental }}
            </td>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">{{ m.diagnosticoSaludMental === 'Si' ? 'X' : '' }}</td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">{{ m.diagnosticoSaludMental === 'No' ? 'X' : '' }}</td>
            <td class="doc-table__value">
              <span class="cell-prefix">Especifique:</span> {{ m.diagnosticoSaludMentalEspecifique }}
            </td>
          </tr>
          <tr>
            <td class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.altaSaludMental }}
            </td>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">{{ m.altaSaludMental === 'Si' ? 'X' : '' }}</td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">{{ m.altaSaludMental === 'No' ? 'X' : '' }}</td>
            <td class="doc-table__value tabular-nums">
              <span class="cell-prefix">Año:</span> {{ m.altaSaludMentalAnio }}
            </td>
          </tr>
          <tr>
            <td class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.controlSaludMental }}
            </td>
            <td class="doc-table__yn-label">Sí</td>
            <td class="doc-table__yn-mark">{{ m.controlSaludMental === 'Si' ? 'X' : '' }}</td>
            <td class="doc-table__yn-label">No</td>
            <td class="doc-table__yn-mark">{{ m.controlSaludMental === 'No' ? 'X' : '' }}</td>
            <td class="doc-table__value">
              <span class="cell-prefix">Especifique:</span> {{ m.controlSaludMentalEspecifique }}
            </td>
          </tr>
          <tr>
            <td class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.tratamientosLabel }}
            </td>
            <td colspan="5" class="doc-table__value cell-multiline cell-multiline--sm">
              {{ m.tratamientosSaludMental }}
            </td>
          </tr>
          <tr>
            <td class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.contactoProfesionalSaludMental }}
            </td>
            <td colspan="5" class="doc-table__value tabular-nums">
              {{ m.contactoProfesionalSaludMental }}
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 6. ANTECEDENTES QUIRÚRGICOS -->
      <table class="doc-table sheet-table">
        <colgroup>
          <col style="width: 38%" />
          <col style="width: 62%" />
        </colgroup>
        <tbody>
          <tr>
            <th colspan="2" class="doc-table__section">
              {{ DOCUMENT_COPY.medical.sections.surgical }}
            </th>
          </tr>
          <tr>
            <td class="doc-table__label">
              {{ DOCUMENT_COPY.medical.questions.quirurgicosHint }}
            </td>
            <td class="doc-table__value cell-multiline cell-multiline--md">
              {{ m.antecedentesQuirurgicos }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <footer class="doc-footer">
      <span class="doc-footer__org">{{ DOCUMENT_COPY.app.footerOrg }}</span>
      <span class="doc-footer__page">{{ DOCUMENT_COPY.letterhead.medicalPageFooter(1) }}</span>
    </footer>
  </article>
</template>

<style scoped>
.sheet-body-medical {
  padding: 12px 26px 10px;
}

.sheet-table {
  font-size: 9.6px;
  line-height: 1.28;
}

.sheet-table + .sheet-table {
  margin-top: -1px;
}

.sheet-table th,
.sheet-table td {
  padding: 3.5px 6px;
}

.sheet-table .doc-table__yn-label,
.sheet-table .doc-table__yn-mark {
  padding: 3.5px 2px;
}

.cell-hint {
  font-size: 9.1px;
}

.cell-prefix {
  color: var(--doc-muted);
  font-weight: 600;
}

.cell-multiline {
  vertical-align: top;
  white-space: pre-wrap;
}

.cell-multiline--sm {
  height: 36px;
}

.cell-multiline--md {
  height: 46px;
}
</style>

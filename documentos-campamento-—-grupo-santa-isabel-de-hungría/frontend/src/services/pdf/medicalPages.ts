import type { jsPDF } from 'jspdf';
import {
  DISEASE_ROWS,
  DOCUMENT_COPY,
  combineTextAndDate,
  computeContainedSignatureSize,
  formatShortDate,
  getTotalAttachmentPages,
} from '../../domain';
import type {
  BeneficiarySummary,
  DocumentBundleV2,
  EmergencyContact,
  MedicalAttachment,
  MedicalSheetId,
} from '../../domain';
import {
  PDF_COLORS,
  PDF_CONTENT_W,
  PDF_MARGIN_MM,
  drawCell,
  drawEmergencyContactsTable,
  drawSectionBar,
  drawUnifiedFooter,
  drawUnifiedLetterhead,
  drawYesNoBlock,
  sanitizePdfText,
} from './pdfPrimitives';
import type { PdfRenderContext } from './pdfPrimitives';

function resolveBeneficiarySummary(bundle: DocumentBundleV2): BeneficiarySummary {
  const m = bundle.medical;
  const a = bundle.authorization;
  return {
    nombre: m.nombreCompleto.trim() || a.nombreBeneficiario.trim(),
    rut: m.rut.trim() || a.rutBeneficiario.trim(),
    unidad: m.unidad.trim() || undefined,
  };
}

function startMedicalSheet(
  doc: jsPDF,
  bundle: DocumentBundleV2,
  ctx: PdfRenderContext,
  sheetNum: MedicalSheetId,
): number {
  doc.addPage();
  const bottomY = drawUnifiedLetterhead(doc, {
    logoDataUrl: ctx.logoDataUrl,
    title: DOCUMENT_COPY.letterhead.medicalTitle,
    subtitle: bundle.camp.nombreCampamento.trim(),
    pageCode: DOCUMENT_COPY.letterhead.medicalCode(sheetNum),
    pageDetail: `Página ${sheetNum + 1} de 5`,
    beneficiary: resolveBeneficiarySummary(bundle),
  });
  return bottomY + 3;
}

function parseLegacyContact(label: string, phone: string): EmergencyContact {
  const trimmed = label.trim();
  const match = trimmed.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (match) {
    return { nombre: match[1].trim(), parentesco: match[2].trim(), telefono: phone.trim() };
  }
  return { nombre: trimmed, parentesco: '', telefono: phone.trim() };
}

function resolveSheet4Contacts(bundle: DocumentBundleV2): [EmergencyContact, EmergencyContact] {
  const [a1, a2] = bundle.authorization.contactosUrgencia;
  const m = bundle.medical;
  const c1HasAuth = Boolean(a1.nombre.trim() || a1.parentesco.trim() || a1.telefono.trim());
  const c2HasAuth = Boolean(a2.nombre.trim() || a2.parentesco.trim() || a2.telefono.trim());
  return [
    c1HasAuth
      ? a1
      : parseLegacyContact(m.emergencia1NombreParentesco, m.emergencia1Telefono),
    c2HasAuth
      ? a2
      : parseLegacyContact(m.emergencia2NombreParentesco, m.emergencia2Telefono),
  ];
}

/**
 * Página 2 del expediente PDF: Ficha Médica Hoja 1.
 */
export function renderMedicalPage1(
  doc: jsPDF,
  bundle: DocumentBundleV2,
  ctx: PdfRenderContext,
): void {
  const m = bundle.medical;
  const mx = PDF_MARGIN_MM;
  const mw = PDF_CONTENT_W;
  let y = startMedicalSheet(doc, bundle, ctx, 1);

  // 1. DATOS PERSONALES
  drawSectionBar(doc, mx, y, mw, 5.5, DOCUMENT_COPY.medical.sections.personal);
  y += 5.5;

  drawCell(doc, mx, y, 36, 6, 'Nombre completo', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 36, y, 97, 6, m.nombreCompleto, {
    bold: true,
    fieldLabel: 'Nombre completo (Hoja 1)',
    overflowWarnings: ctx.overflowWarnings,
  });
  drawCell(doc, mx + 133, y, 25, 6, 'Nacionalidad', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 158, y, mw - 158, 6, m.nacionalidad);
  y += 6;

  drawCell(doc, mx, y, 36, 6, 'Nombre social', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 36, y, 97, 6, m.nombreSocial);
  drawCell(doc, mx + 133, y, 25, 6, 'Género', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 158, y, mw - 158, 6, m.genero);
  y += 6;

  drawCell(doc, mx, y, 36, 6, 'Fecha de nacimiento', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 36, y, 40, 6, formatShortDate(m.fechaNacimiento));
  drawCell(doc, mx + 76, y, 16, 6, 'RUT', {
    fill: PDF_COLORS.labelFill,
    bold: true,
    align: 'center',
  });
  drawCell(doc, mx + 92, y, 41, 6, m.rut);
  drawCell(doc, mx + 133, y, 25, 6, 'Edad', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 158, y, mw - 158, 6, m.edad);
  y += 6;

  drawCell(doc, mx, y, 36, 6, 'Estatura (m)', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 36, y, 56, 6, m.estatura);
  drawCell(doc, mx + 92, y, 26, 6, 'Peso (kg)', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 118, y, mw - 118, 6, m.peso);
  y += 6;

  // 2. DATOS DE GRUPO
  drawSectionBar(doc, mx, y, mw, 5.5, DOCUMENT_COPY.medical.sections.group);
  y += 5.5;

  drawCell(doc, mx, y, 36, 6, 'Nombre de Grupo', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 36, y, 97, 6, m.nombreGrupo, { bold: true });
  drawCell(doc, mx + 133, y, 25, 6, 'Unidad', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 158, y, mw - 158, 6, m.unidad);
  y += 6;

  drawCell(doc, mx, y, 36, 6, 'Zona', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 36, y, 97, 6, m.zona);
  drawCell(doc, mx + 133, y, 25, 6, 'Distrito', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 158, y, mw - 158, 6, m.distrito);
  y += 6;

  // 3. DATOS PREVISIONALES
  drawSectionBar(doc, mx, y, mw, 5.5, DOCUMENT_COPY.medical.sections.prevision);
  y += 5.5;

  drawCell(doc, mx, y, 45, 12, 'Previsión (Marque con una X)', {
    fill: PDF_COLORS.labelFill,
    bold: true,
  });
  drawCell(doc, mx + 45, y, 21, 6, 'Fonasa', {
    fill: PDF_COLORS.labelFill,
    bold: true,
    align: 'center',
  });
  drawCell(doc, mx + 66, y, 12, 6, m.prevision === 'Fonasa' ? 'X' : '', {
    align: 'center',
    bold: true,
    fontSize: 8.6,
  });
  drawCell(doc, mx + 78, y, 18, 6, 'Otro', {
    fill: PDF_COLORS.labelFill,
    bold: true,
    align: 'center',
  });
  drawCell(doc, mx + 96, y, 12, 6, m.prevision === 'Otro' ? 'X' : '', {
    align: 'center',
    bold: true,
    fontSize: 8.6,
  });
  drawCell(doc, mx + 108, y, 25, 6, 'Especifique', {
    fill: PDF_COLORS.labelFill,
    bold: true,
  });
  drawCell(doc, mx + 133, y, mw - 133, 6, m.previsionOtroEspecifique, {
    fieldLabel: 'Previsión Otro (Hoja 1)',
    overflowWarnings: ctx.overflowWarnings,
  });

  drawCell(doc, mx + 45, y + 6, 21, 6, 'Isapre', {
    fill: PDF_COLORS.labelFill,
    bold: true,
    align: 'center',
  });
  drawCell(doc, mx + 66, y + 6, 12, 6, m.prevision === 'Isapre' ? 'X' : '', {
    align: 'center',
    bold: true,
    fontSize: 8.6,
  });
  drawCell(doc, mx + 78, y + 6, 22, 6, 'Nombre', {
    fill: PDF_COLORS.labelFill,
    bold: true,
    align: 'center',
  });
  drawCell(doc, mx + 100, y + 6, mw - 100, 6, m.previsionNombre);
  y += 12;

  const qColW = mw * 0.58;
  const ynBlockW = mw - qColW;
  drawCell(doc, mx, y, qColW, 12, DOCUMENT_COPY.medical.questions.seguroComplementario, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.4,
  });
  drawYesNoBlock(doc, mx + qColW, y, ynBlockW, 6, m.tieneSeguroComplementario);
  drawCell(doc, mx + qColW, y + 6, ynBlockW * 0.5, 6, 'Institución con convenio', {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.3,
  });
  drawCell(doc, mx + qColW + ynBlockW * 0.5, y + 6, ynBlockW * 0.5, 6, m.institucionConvenio, {
    fieldLabel: 'Institución con convenio (Hoja 1)',
    overflowWarnings: ctx.overflowWarnings,
  });
  y += 12;

  // 4. ANTECEDENTES MÉDICOS
  drawSectionBar(doc, mx, y, mw, 5.5, DOCUMENT_COPY.medical.sections.medicalHistory);
  y += 5.5;

  drawCell(doc, mx, y, 36, 6, 'Grupo sanguíneo', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 36, y, qColW - 36, 6, m.grupoSanguineo);
  drawCell(doc, mx + qColW, y, ynBlockW * 0.5, 6, 'Factor Rh', {
    fill: PDF_COLORS.labelFill,
    bold: true,
  });
  drawCell(doc, mx + qColW + ynBlockW * 0.5, y, ynBlockW * 0.5, 6, m.factorRh);
  y += 6;

  drawCell(doc, mx, y, qColW, 6, DOCUMENT_COPY.medical.questions.alergias, {
    fill: PDF_COLORS.labelFill,
    bold: true,
  });
  drawYesNoBlock(doc, mx + qColW, y, ynBlockW, 6, m.alergias);
  y += 6;

  drawCell(doc, mx, y, mw, 5.5, DOCUMENT_COPY.medical.questions.alergiasHint, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    align: 'center',
    fontSize: 7.2,
  });
  y += 5.5;

  drawCell(doc, mx, y, mw, 15, m.alergiasEspecifique, {
    vAlign: 'top',
    fieldLabel: 'Alergias (Hoja 1)',
    overflowWarnings: ctx.overflowWarnings,
  });
  y += 15;

  drawCell(doc, mx, y, qColW, 6, DOCUMENT_COPY.medical.questions.intoleranciaAlimentaria, {
    fill: PDF_COLORS.labelFill,
    bold: true,
  });
  drawYesNoBlock(doc, mx + qColW, y, ynBlockW, 6, m.intoleranciaAlimentaria);
  y += 6;

  drawCell(doc, mx, y, 32, 11, 'Especifique', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 32, y, mw - 32, 11, m.intoleranciaEspecifique, {
    vAlign: 'top',
    fieldLabel: 'Intolerancia alimentaria (Hoja 1)',
    overflowWarnings: ctx.overflowWarnings,
  });
  y += 11;

  // 5. ANTECEDENTES DE SALUD MENTAL (patrón uniforme 4 celdas Sí / No)
  drawSectionBar(doc, mx, y, mw, 5.5, DOCUMENT_COPY.medical.sections.mentalHealth);
  y += 5.5;

  const smQ = 60;
  const smYN = 42;
  const smVal = mw - smQ - smYN;

  drawCell(doc, mx, y, smQ, 8.5, DOCUMENT_COPY.medical.questions.diagnosticoSaludMental, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.4,
  });
  drawYesNoBlock(doc, mx + smQ, y, smYN, 8.5, m.diagnosticoSaludMental);
  drawCell(
    doc,
    mx + smQ + smYN,
    y,
    smVal,
    8.5,
    `Especifique: ${m.diagnosticoSaludMentalEspecifique}`,
    {
      vAlign: 'top',
      fieldLabel: 'Diagnóstico de salud mental (Hoja 1)',
      overflowWarnings: ctx.overflowWarnings,
    },
  );
  y += 8.5;

  drawCell(doc, mx, y, smQ, 6.5, DOCUMENT_COPY.medical.questions.altaSaludMental, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.4,
  });
  drawYesNoBlock(doc, mx + smQ, y, smYN, 6.5, m.altaSaludMental);
  drawCell(doc, mx + smQ + smYN, y, smVal, 6.5, `Año: ${m.altaSaludMentalAnio}`);
  y += 6.5;

  drawCell(doc, mx, y, smQ, 8.5, DOCUMENT_COPY.medical.questions.controlSaludMental, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.4,
  });
  drawYesNoBlock(doc, mx + smQ, y, smYN, 8.5, m.controlSaludMental);
  drawCell(
    doc,
    mx + smQ + smYN,
    y,
    smVal,
    8.5,
    `Especifique: ${m.controlSaludMentalEspecifique}`,
    {
      vAlign: 'top',
      fieldLabel: 'Control de salud mental (Hoja 1)',
      overflowWarnings: ctx.overflowWarnings,
    },
  );
  y += 8.5;

  drawCell(doc, mx, y, smQ, 14, DOCUMENT_COPY.medical.questions.tratamientosLabel, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.4,
  });
  drawCell(doc, mx + smQ, y, mw - smQ, 14, m.tratamientosSaludMental, {
    vAlign: 'top',
    fieldLabel: 'Tratamientos de salud mental (Hoja 1)',
    overflowWarnings: ctx.overflowWarnings,
  });
  y += 14;

  drawCell(doc, mx, y, smQ, 7, DOCUMENT_COPY.medical.questions.contactoProfesionalSaludMental, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.4,
  });
  drawCell(doc, mx + smQ, y, mw - smQ, 7, m.contactoProfesionalSaludMental);
  y += 7;

  // 6. ANTECEDENTES QUIRÚRGICOS
  drawSectionBar(doc, mx, y, mw, 5.5, DOCUMENT_COPY.medical.sections.surgical);
  y += 5.5;

  drawCell(doc, mx, y, 72, 16, DOCUMENT_COPY.medical.questions.quirurgicosHint, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.4,
  });
  drawCell(doc, mx + 72, y, mw - 72, 16, m.antecedentesQuirurgicos, {
    vAlign: 'top',
    fieldLabel: 'Antecedentes quirúrgicos (Hoja 1)',
    overflowWarnings: ctx.overflowWarnings,
  });

  drawUnifiedFooter(doc, DOCUMENT_COPY.letterhead.medicalPageFooter(1));
}

/**
 * Página 3 del expediente PDF: Ficha Médica Hoja 2.
 */
export function renderMedicalPage2(
  doc: jsPDF,
  bundle: DocumentBundleV2,
  ctx: PdfRenderContext,
): void {
  const m = bundle.medical;
  const mx = PDF_MARGIN_MM;
  const mw = PDF_CONTENT_W;
  let y = startMedicalSheet(doc, bundle, ctx, 2);

  const qColW = mw * 0.58;
  const ynBlockW = mw - qColW;

  // 1. HISTORIAL DE HOSPITALIZACIONES
  drawSectionBar(doc, mx, y, mw, 5.5, DOCUMENT_COPY.medical.sections.hospitalizations);
  y += 5.5;

  drawCell(doc, mx, y, qColW, 6.5, DOCUMENT_COPY.medical.questions.haEstadoHospitalizado, {
    fill: PDF_COLORS.labelFill,
    bold: true,
  });
  drawYesNoBlock(doc, mx + qColW, y, ynBlockW, 6.5, m.haEstadoHospitalizado);
  y += 6.5;

  drawCell(doc, mx, y, qColW, 6.5, DOCUMENT_COPY.medical.questions.ventilacionMecanica, {
    fill: PDF_COLORS.labelFill,
    bold: true,
  });
  drawYesNoBlock(doc, mx + qColW, y, ynBlockW, 6.5, m.ventilacionMecanica);
  y += 6.5;

  drawCell(doc, mx, y, 45, 11.5, 'Fecha aproximada de hospitalizaciones', {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.4,
  });
  drawCell(doc, mx + 45, y, 44, 11.5, formatShortDate(m.hospitalizacionFecha));
  drawCell(doc, mx + 89, y, 26, 11.5, 'Causa o motivo', {
    fill: PDF_COLORS.labelFill,
    bold: true,
    align: 'center',
    fontSize: 7.4,
  });
  drawCell(doc, mx + 115, y, mw - 115, 11.5, m.hospitalizacionCausa, {
    vAlign: 'top',
    fieldLabel: 'Causa de hospitalización (Hoja 2)',
    overflowWarnings: ctx.overflowWarnings,
  });
  y += 11.5;

  // 2. TRASTORNOS ADAPTATIVOS O DE LA CONDUCTA
  drawSectionBar(doc, mx, y, mw, 6, DOCUMENT_COPY.medical.sections.adaptiveDisorders);
  y += 6;

  drawCell(doc, mx, y, 64, 9.5, 'Especifique', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 64, y, mw - 64, 9.5, m.trastornosAdaptativosEspecifique, {
    vAlign: 'top',
    fieldLabel: 'Trastornos adaptativos (Hoja 2)',
    overflowWarnings: ctx.overflowWarnings,
  });
  y += 9.5;

  drawCell(doc, mx, y, 64, 13.5, DOCUMENT_COPY.medical.questions.tratamientosLabel, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.4,
  });
  drawCell(doc, mx + 64, y, mw - 64, 13.5, m.trastornosAdaptativosTratamientos, {
    vAlign: 'top',
    fieldLabel: 'Tratamientos trastornos adaptativos (Hoja 2)',
    overflowWarnings: ctx.overflowWarnings,
  });
  y += 13.5;

  // 3. ANTECEDENTES DE ENFERMEDADES (18 enfermedades sin truncar)
  drawSectionBar(doc, mx, y, mw, 5.5, DOCUMENT_COPY.medical.sections.diseases);
  y += 5.5;

  const colW = mw / 3;
  const checkW = 11.5;
  for (const row of DISEASE_ROWS) {
    row.forEach((disease, cIdx) => {
      const cx = mx + cIdx * colW;
      drawCell(doc, cx, y, colW - checkW, 6.2, disease.label, {
        fill: PDF_COLORS.labelFill,
        bold: true,
        fontSize: 7.4,
        minFontSize: 6.4,
      });
      drawCell(doc, cx + colW - checkW, y, checkW, 6.2, m.enfermedades[disease.key] ? 'X' : '', {
        align: 'center',
        bold: true,
        fontSize: 8.6,
      });
    });
    y += 6.2;
  }

  drawCell(doc, mx, y, mw, 5.2, DOCUMENT_COPY.medical.questions.enfermedadesLegend, {
    fill: PDF_COLORS.subtleSurface,
    textColor: PDF_COLORS.muted,
    fontSize: 6.9,
  });
  y += 5.2;

  drawCell(doc, mx, y, 48, 7, 'Especifique†', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 48, y, mw - 48, 7, m.enfermedadesEspecifique, {
    fieldLabel: 'Enfermedades Especifique (Hoja 2)',
    overflowWarnings: ctx.overflowWarnings,
  });
  y += 7;

  drawCell(doc, mx, y, 48, 7, 'Otra (mencionar)', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 48, y, mw - 48, 7, m.enfermedadesOtra, {
    fieldLabel: 'Otra enfermedad (Hoja 2)',
    overflowWarnings: ctx.overflowWarnings,
  });
  y += 7;

  drawCell(doc, mx, y, 48, 21, DOCUMENT_COPY.medical.questions.tratamientosLabel, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.4,
  });
  drawCell(doc, mx + 48, y, mw - 48, 21, m.enfermedadesTratamientos, {
    vAlign: 'top',
    fieldLabel: 'Tratamientos de enfermedades (Hoja 2)',
    overflowWarnings: ctx.overflowWarnings,
  });
  y += 21;

  // 4. ÚLTIMAS DOS SEMANAS (patrón uniforme 4 celdas Sí / No)
  drawSectionBar(doc, mx, y, mw, 9.5, DOCUMENT_COPY.medical.sections.lastTwoWeeks);
  y += 9.5;

  const ynW2 = 48;
  drawYesNoBlock(doc, mx, y, ynW2, 14, m.enfermedadUltimasDosSemanas);
  drawCell(
    doc,
    mx + ynW2,
    y,
    mw - ynW2,
    14,
    `Especifique: ${m.ultimasDosSemanasEspecifique}`,
    {
      vAlign: 'top',
      fieldLabel: 'Enfermedad últimas 2 semanas (Hoja 2)',
      overflowWarnings: ctx.overflowWarnings,
    },
  );
  y += 14;

  drawCell(doc, mx, y, 48, 10, '¿Cuándo inició con los síntomas?', {
    fill: PDF_COLORS.labelFill,
    bold: true,
    align: 'center',
    fontSize: 7.4,
  });
  drawCell(doc, mx + 48, y, 46, 10, formatShortDate(m.ultimasDosSemanasInicioSintomas), {
    align: 'center',
  });
  drawCell(doc, mx + 94, y, 48, 10, 'Fecha de inicio del tratamiento', {
    fill: PDF_COLORS.labelFill,
    bold: true,
    align: 'center',
    fontSize: 7.4,
  });
  drawCell(
    doc,
    mx + 142,
    y,
    mw - 142,
    10,
    formatShortDate(m.ultimasDosSemanasInicioTratamiento),
    { align: 'center' },
  );
  y += 10;

  drawCell(doc, mx, y, 64, 17, DOCUMENT_COPY.medical.questions.tratamientosLabel, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.4,
  });
  drawCell(doc, mx + 64, y, mw - 64, 17, m.ultimasDosSemanasTratamientos, {
    vAlign: 'top',
    fieldLabel: 'Tratamientos últimas 2 semanas (Hoja 2)',
    overflowWarnings: ctx.overflowWarnings,
  });

  drawUnifiedFooter(doc, DOCUMENT_COPY.letterhead.medicalPageFooter(2));
}

/**
 * Página 4 del expediente PDF: Ficha Médica Hoja 3.
 */
export function renderMedicalPage3(
  doc: jsPDF,
  bundle: DocumentBundleV2,
  ctx: PdfRenderContext,
): void {
  const m = bundle.medical;
  const mx = PDF_MARGIN_MM;
  const mw = PDF_CONTENT_W;
  let y = startMedicalSheet(doc, bundle, ctx, 3);

  const qColW = mw * 0.58;
  const ynBlockW = mw - qColW;

  // 1. CONTACTO INFECTOCONTAGIOSO Y VIAJES
  drawSectionBar(doc, mx, y, mw, 10.5, DOCUMENT_COPY.medical.sections.infectiousAndTravel);
  y += 10.5;

  drawCell(doc, mx, y, qColW, 6.5, 'Respuesta (Marque con una X)', {
    fill: PDF_COLORS.labelFill,
    bold: true,
  });
  drawYesNoBlock(doc, mx + qColW, y, ynBlockW, 6.5, m.contactoInfectocontagioso);
  y += 6.5;

  drawCell(doc, mx, y, 30, 7, '¿Cuál?', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 30, y, qColW - 30, 7, m.contactoInfectocontagiosoCual, {
    fieldLabel: 'Enfermedad infectocontagiosa (Hoja 3)',
    overflowWarnings: ctx.overflowWarnings,
  });
  drawCell(doc, mx + qColW, y, 22, 7, '¿Dónde?', {
    fill: PDF_COLORS.labelFill,
    bold: true,
    align: 'center',
  });
  drawCell(doc, mx + qColW + 22, y, ynBlockW - 22, 7, m.contactoInfectocontagiosoDonde);
  y += 7;

  drawCell(doc, mx, y, qColW, 6.5, DOCUMENT_COPY.medical.questions.viajoExtranjero, {
    fill: PDF_COLORS.labelFill,
    bold: true,
  });
  drawYesNoBlock(doc, mx + qColW, y, ynBlockW, 6.5, m.viajoExtranjero);
  y += 6.5;

  drawCell(doc, mx, y, 52, 7, 'País que visitó y fecha', {
    fill: PDF_COLORS.labelFill,
    bold: true,
  });
  drawCell(
    doc,
    mx + 52,
    y,
    mw - 52,
    7,
    combineTextAndDate(m.viajoExtranjeroPaisFecha, m.viajoExtranjeroFecha),
    {
      fieldLabel: 'País visitado y fecha (Hoja 3)',
      overflowWarnings: ctx.overflowWarnings,
    },
  );
  y += 7;

  drawCell(doc, mx, y, 72, 7, 'Vacuna administrada para el viaje', {
    fill: PDF_COLORS.labelFill,
    bold: true,
  });
  drawCell(doc, mx + 72, y, mw - 72, 7, m.viajoExtranjeroVacuna);
  y += 7;

  drawCell(doc, mx, y, qColW, 13.5, DOCUMENT_COPY.medical.questions.contactoViajeroExtranjero, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.4,
  });
  drawYesNoBlock(doc, mx + qColW, y, ynBlockW, 6.75, m.contactoViajeroExtranjero);
  drawCell(doc, mx + qColW, y + 6.75, 36, 6.75, 'País del que llegó', {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.3,
  });
  drawCell(doc, mx + qColW + 36, y + 6.75, ynBlockW - 36, 6.75, m.contactoViajeroPais);
  y += 13.5;

  drawCell(doc, mx, y, qColW, 6.5, DOCUMENT_COPY.medical.questions.viajaraAntesCampamento, {
    fill: PDF_COLORS.labelFill,
    bold: true,
  });
  drawYesNoBlock(doc, mx + qColW, y, ynBlockW, 6.5, m.viajaraAntesCampamento);
  y += 6.5;

  drawCell(doc, mx, y, 72, 14, DOCUMENT_COPY.medical.questions.viajaraAntesEspecifique, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.4,
  });
  drawCell(
    doc,
    mx + 72,
    y,
    mw - 72,
    14,
    combineTextAndDate(m.viajaraAntesEspecifique, m.viajaraAntesFecha),
    {
      vAlign: 'top',
      fieldLabel: 'Viaje antes del campamento (Hoja 3)',
      overflowWarnings: ctx.overflowWarnings,
    },
  );
  y += 14;

  // 2. ANTECEDENTES DENTALES
  drawSectionBar(doc, mx, y, mw, 5.5, DOCUMENT_COPY.medical.sections.dental);
  y += 5.5;

  drawCell(doc, mx, y, qColW, 6.5, 'Fecha del último control dental', {
    fill: PDF_COLORS.labelFill,
    bold: true,
  });
  drawCell(doc, mx + qColW, y, ynBlockW, 6.5, formatShortDate(m.ultimoControlDental));
  y += 6.5;

  drawCell(doc, mx, y, qColW, 6.5, DOCUMENT_COPY.medical.questions.tratamientoDentalActual, {
    fill: PDF_COLORS.labelFill,
    bold: true,
  });
  drawYesNoBlock(doc, mx + qColW, y, ynBlockW, 6.5, m.tratamientoDentalActual);
  y += 6.5;

  drawCell(doc, mx, y, 42, 14, 'Especifique', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 42, y, mw - 42, 14, m.tratamientoDentalEspecifique, {
    vAlign: 'top',
    fieldLabel: 'Tratamiento dental actual (Hoja 3)',
    overflowWarnings: ctx.overflowWarnings,
  });
  y += 14;

  // 3. ANTECEDENTES DE VACUNAS
  drawSectionBar(doc, mx, y, mw, 5.5, DOCUMENT_COPY.medical.sections.vaccines);
  y += 5.5;

  drawCell(doc, mx, y, qColW, 11, DOCUMENT_COPY.medical.questions.vacunasAlDia, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    fontSize: 7.5,
  });
  drawYesNoBlock(doc, mx + qColW, y, ynBlockW, 11, m.vacunasAlDia);
  y += 11;

  drawCell(doc, mx, y, mw, 6, DOCUMENT_COPY.medical.questions.otraVacunaHint, {
    fill: PDF_COLORS.labelFill,
    bold: true,
    align: 'center',
    fontSize: 7.2,
  });
  y += 6;

  drawCell(doc, mx, y, 42, 14, 'Especifique', { fill: PDF_COLORS.labelFill, bold: true });
  drawCell(doc, mx + 42, y, mw - 42, 14, m.otraVacunaEspecifique, {
    vAlign: 'top',
    fieldLabel: 'Otras vacunas (Hoja 3)',
    overflowWarnings: ctx.overflowWarnings,
  });
  y += 14;

  // 4. NECESIDADES Y TRATAMIENTOS ESPECÍFICOS
  drawSectionBar(doc, mx, y, mw, 10.5, DOCUMENT_COPY.medical.sections.specificNeeds);
  y += 10.5;

  drawCell(doc, mx, y, mw, 33, m.necesidadesEspecificas, {
    vAlign: 'top',
    fieldLabel: 'Necesidades y tratamientos específicos (Hoja 3)',
    overflowWarnings: ctx.overflowWarnings,
  });

  drawUnifiedFooter(doc, DOCUMENT_COPY.letterhead.medicalPageFooter(3));
}

function detectJsPdfImageFormat(dataUrl: string): 'PNG' | 'JPEG' {
  return dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
}

function drawInstructionsWithAttachments(
  doc: jsPDF,
  mx: number,
  y: number,
  mw: number,
  attachments: readonly MedicalAttachment[],
): number {
  const boxH = 34;
  const attachColW = 58;
  const textColW = mw - attachColW;

  doc.setFillColor(PDF_COLORS.surface[0], PDF_COLORS.surface[1], PDF_COLORS.surface[2]);
  doc.setDrawColor(PDF_COLORS.border[0], PDF_COLORS.border[1], PDF_COLORS.border[2]);
  doc.setLineWidth(0.25);
  doc.rect(mx, y, mw, boxH, 'FD');

  // Divisor sutil entre texto y miniaturas
  doc.setDrawColor(
    PDF_COLORS.softBorder[0],
    PDF_COLORS.softBorder[1],
    PDF_COLORS.softBorder[2],
  );
  doc.line(mx + textColW, y + 3, mx + textColW, y + boxH - 3);

  // Texto de instrucciones a la izquierda
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
  const textLines = doc.splitTextToSize(
    sanitizePdfText(DOCUMENT_COPY.medical.notices.deliveryInstructions),
    textColW - 10,
  ) as string[];
  const lineH = 8.4 * 0.3528 * 1.38;
  const totalTextH = textLines.length * lineH;
  const startTextY = y + Math.max(5.5, (boxH - totalTextH) / 2 + 2.6);
  doc.text(textLines, mx + 5, startTextY, { lineHeightFactor: 1.38 });

  // Miniaturas referenciales a la derecha (máx. 3 visibles)
  const visible = attachments.slice(0, 3);
  const extraCount = Math.max(0, attachments.length - visible.length);
  const slotCount = visible.length + (extraCount > 0 ? 1 : 0);
  const thumbW = slotCount <= 2 ? 16 : 12.5;
  const thumbH = 20;
  const gap = 2.4;
  const totalRowW = slotCount * thumbW + Math.max(0, slotCount - 1) * gap;
  let thumbX = mx + textColW + (attachColW - totalRowW) / 2;
  const thumbY = y + 3.8;

  for (const item of visible) {
    doc.setFillColor(244, 246, 249);
    doc.setDrawColor(
      PDF_COLORS.softBorder[0],
      PDF_COLORS.softBorder[1],
      PDF_COLORS.softBorder[2],
    );
    doc.setLineWidth(0.2);
    doc.roundedRect(thumbX, thumbY, thumbW, thumbH, 1, 1, 'FD');

    if (item.thumbnailDataUrl) {
      try {
        doc.addImage(
          item.thumbnailDataUrl,
          detectJsPdfImageFormat(item.thumbnailDataUrl),
          thumbX + 0.6,
          thumbY + 0.6,
          thumbW - 1.2,
          thumbH - 1.2,
          undefined,
          'FAST',
        );
      } catch {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.8);
        doc.setTextColor(PDF_COLORS.brand[0], PDF_COLORS.brand[1], PDF_COLORS.brand[2]);
        doc.text(
          item.mimeType === 'application/pdf' ? 'PDF' : 'IMG',
          thumbX + thumbW / 2,
          thumbY + thumbH / 2 + 1,
          { align: 'center' },
        );
      }
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(PDF_COLORS.brand[0], PDF_COLORS.brand[1], PDF_COLORS.brand[2]);
      doc.text('PDF', thumbX + thumbW / 2, thumbY + thumbH / 2 + 1, { align: 'center' });
    }

    thumbX += thumbW + gap;
  }

  if (extraCount > 0) {
    doc.setFillColor(
      PDF_COLORS.beneficiaryBand[0],
      PDF_COLORS.beneficiaryBand[1],
      PDF_COLORS.beneficiaryBand[2],
    );
    doc.setDrawColor(
      PDF_COLORS.softBorder[0],
      PDF_COLORS.softBorder[1],
      PDF_COLORS.softBorder[2],
    );
    doc.roundedRect(thumbX, thumbY, thumbW, thumbH, 1, 1, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
    doc.text(`+${extraCount}`, thumbX + thumbW / 2, thumbY + thumbH / 2 + 1, {
      align: 'center',
    });
  }

  const totalAnnexPages = getTotalAttachmentPages(attachments);
  const caption =
    totalAnnexPages === 1
      ? 'Anexo adjunto (Pág. 6)'
      : `${attachments.length} ${attachments.length === 1 ? 'anexo' : 'anexos'} (Págs. 6-${5 + totalAnnexPages})`;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(PDF_COLORS.muted[0], PDF_COLORS.muted[1], PDF_COLORS.muted[2]);
  doc.text(sanitizePdfText(caption), mx + textColW + attachColW / 2, y + boxH - 3.6, {
    align: 'center',
  });

  return y + boxH;
}

export interface PdfImageAttachmentPageParams {
  imageDataUrl: string;
  imageWidth: number;
  imageHeight: number;
  label: string;
  sourceLabel: string;
  annexNumber: number;
  totalAnnexPages: number;
  globalPageNumber: number;
  totalPages: number;
  addNewPage?: boolean;
}

/**
 * Renderiza una página Carta para un documento médico adjunto en imagen (JPG/PNG)
 * con el mismo membrete institucional del expediente.
 */
export function renderMedicalImageAttachmentPage(
  doc: jsPDF,
  bundle: DocumentBundleV2,
  ctx: PdfRenderContext,
  params: PdfImageAttachmentPageParams,
): void {
  if (params.addNewPage !== false) {
    doc.addPage();
  }

  const mx = PDF_MARGIN_MM;
  const mw = PDF_CONTENT_W;
  const bottomY = drawUnifiedLetterhead(doc, {
    logoDataUrl: ctx.logoDataUrl,
    title: 'ANEXO MÉDICO · DOCUMENTACIÓN ADJUNTA',
    subtitle: bundle.camp.nombreCampamento.trim(),
    pageCode: `ANEXO ${params.annexNumber}`,
    pageDetail: `Página ${params.globalPageNumber} de ${params.totalPages}`,
    beneficiary: resolveBeneficiarySummary(bundle),
  });

  // Barra informativa del adjunto
  const metaY = bottomY + 3;
  const metaH = 8;
  doc.setFillColor(
    PDF_COLORS.beneficiaryBand[0],
    PDF_COLORS.beneficiaryBand[1],
    PDF_COLORS.beneficiaryBand[2],
  );
  doc.setDrawColor(
    PDF_COLORS.softBorder[0],
    PDF_COLORS.softBorder[1],
    PDF_COLORS.softBorder[2],
  );
  doc.setLineWidth(0.22);
  doc.roundedRect(mx, metaY, mw, metaH, 1.2, 1.2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
  doc.text(sanitizePdfText(params.label), mx + 3.5, metaY + 5.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(PDF_COLORS.muted[0], PDF_COLORS.muted[1], PDF_COLORS.muted[2]);
  doc.text(sanitizePdfText(params.sourceLabel), mx + mw - 3.5, metaY + 5.2, {
    align: 'right',
  });

  // Marco para la imagen del documento adjunto
  const frameY = metaY + metaH + 3.5;
  const frameH = 258 - frameY;
  doc.setFillColor(PDF_COLORS.surface[0], PDF_COLORS.surface[1], PDF_COLORS.surface[2]);
  doc.setDrawColor(
    PDF_COLORS.softBorder[0],
    PDF_COLORS.softBorder[1],
    PDF_COLORS.softBorder[2],
  );
  doc.roundedRect(mx, frameY, mw, frameH, 1.5, 1.5, 'FD');

  if (params.imageDataUrl) {
    const fitted = computeContainedSignatureSize(
      params.imageWidth,
      params.imageHeight,
      mw - 6,
      frameH - 6,
    );
    const imgX = mx + (mw - fitted.width) / 2;
    const imgY = frameY + (frameH - fitted.height) / 2;
    try {
      doc.addImage(
        params.imageDataUrl,
        detectJsPdfImageFormat(params.imageDataUrl),
        imgX,
        imgY,
        fitted.width,
        fitted.height,
        undefined,
        'FAST',
      );
    } catch {
      // Respaldo limpio si el entorno test no soporta el binario de imagen
    }
  }

  drawUnifiedFooter(
    doc,
    `Anexo médico ${params.annexNumber} de ${params.totalAnnexPages} · Página ${params.globalPageNumber} de ${params.totalPages}`,
  );
}

/**
 * Página 5 del expediente PDF: Ficha Médica Hoja 4.
 * - Tabla homologada de 3 columnas (Nombre completo | Parentesco | Teléfono)
 * - Miniaturas referenciales de adjuntos médicos al costado de las instrucciones
 * - Solo validación mediante firma única del apoderado (sin firma de Dirigente/Guiadora)
 */
export function renderMedicalPage4(
  doc: jsPDF,
  bundle: DocumentBundleV2,
  ctx: PdfRenderContext,
): void {
  const m = bundle.medical;
  const mx = PDF_MARGIN_MM;
  const mw = PDF_CONTENT_W;
  let y = startMedicalSheet(doc, bundle, ctx, 4) + 3;

  // 1. Tabla homologada de 3 columnas: Contactos en caso de emergencia
  const contacts = resolveSheet4Contacts(bundle);
  y = drawEmergencyContactsTable(doc, mx, y, mw, contacts, {
    includeSectionTitle: DOCUMENT_COPY.medical.sections.emergencyContacts,
    overflowWarnings: ctx.overflowWarnings,
  });
  y += 12;

  // 2. Aviso IMPORTANTE
  drawCell(doc, mx, y, mw, 20, DOCUMENT_COPY.medical.notices.importantRecipe, {
    fill: PDF_COLORS.sectionHead,
    bold: true,
    align: 'center',
    fontSize: 9,
    minFontSize: 7.5,
    padX: 6,
  });
  y += 26;

  // 3. Instrucciones de entrega y protocolo de urgencia (+ miniaturas si hay adjuntos)
  const attachments = m.adjuntosMedicos ?? [];
  if (attachments.length > 0) {
    y = drawInstructionsWithAttachments(doc, mx, y, mw, attachments) + 8;
  } else {
    drawCell(doc, mx, y, mw, 30, DOCUMENT_COPY.medical.notices.deliveryInstructions, {
      fill: PDF_COLORS.surface,
      bold: true,
      align: 'center',
      fontSize: 8.8,
      minFontSize: 7.4,
      padX: 6,
    });
    y += 40;
  }

  // 4. Declaración de fidelidad
  drawCell(doc, mx, y, 22, 8.5, m.declaracionFidelidad ? 'X' : '', {
    align: 'center',
    bold: true,
    fontSize: 10.5,
  });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
  const declLines = doc.splitTextToSize(
    sanitizePdfText(DOCUMENT_COPY.medical.notices.fidelityDeclaration),
    mw - 26,
  ) as string[];
  doc.text(declLines, mx + 26, y + 5.5, { lineHeightFactor: 1.35 });

  // 5. Bloque de validación mediante firma única del apoderado (sin segunda firma)
  const valBoxY = 198;
  const valBoxH = 38;
  doc.setFillColor(
    PDF_COLORS.beneficiaryBand[0],
    PDF_COLORS.beneficiaryBand[1],
    PDF_COLORS.beneficiaryBand[2],
  );
  doc.setDrawColor(
    PDF_COLORS.softBorder[0],
    PDF_COLORS.softBorder[1],
    PDF_COLORS.softBorder[2],
  );
  doc.setLineWidth(0.25);
  doc.roundedRect(mx, valBoxY, mw, valBoxH, 2, 2, 'FD');

  const sigBoxW = 54;
  const sigBoxH = 22;
  const infoW = mw - sigBoxW - 14;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
  doc.text(
    sanitizePdfText(DOCUMENT_COPY.medical.notices.singleSignatureHeading.toUpperCase()),
    mx + 5,
    valBoxY + 8,
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.4);
  doc.setTextColor(PDF_COLORS.muted[0], PDF_COLORS.muted[1], PDF_COLORS.muted[2]);
  const valNote = doc.splitTextToSize(
    sanitizePdfText(DOCUMENT_COPY.medical.notices.singleSignatureBody),
    infoW,
  ) as string[];
  doc.text(valNote, mx + 5, valBoxY + 13.5, { lineHeightFactor: 1.4 });

  let metaY = valBoxY + 26.5;
  if (m.apoderadoFirmaNombreRut.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
    doc.text(
      sanitizePdfText(`Apoderado/a: ${m.apoderadoFirmaNombreRut.trim()}`),
      mx + 5,
      metaY,
    );
    metaY += 5;
  }

  const signatureDateText =
    m.fechaFirmaDia.trim() && m.fechaFirmaMes.trim() && m.fechaFirmaAnio.trim()
      ? `${m.fechaFirmaDia.trim()}/${m.fechaFirmaMes.trim()}/${m.fechaFirmaAnio.trim()}`
      : m.fechaFirmaAnio.trim() || 'Pendiente';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
  doc.text(sanitizePdfText(`Fecha: ${signatureDateText}`), mx + 5, metaY);

  // Recuadro limpio con la firma única del apoderado
  const sigBoxX = mx + mw - sigBoxW - 5;
  const sigBoxY = valBoxY + (valBoxH - sigBoxH) / 2;
  doc.setFillColor(PDF_COLORS.surface[0], PDF_COLORS.surface[1], PDF_COLORS.surface[2]);
  doc.setDrawColor(
    PDF_COLORS.softBorder[0],
    PDF_COLORS.softBorder[1],
    PDF_COLORS.softBorder[2],
  );
  doc.setLineWidth(0.25);
  doc.roundedRect(sigBoxX, sigBoxY, sigBoxW, sigBoxH, 1.5, 1.5, 'FD');

  if (ctx.pdfSignature) {
    const fitted = computeContainedSignatureSize(
      ctx.pdfSignature.width,
      ctx.pdfSignature.height,
      sigBoxW - 6,
      sigBoxH - 4,
    );
    const imgX = sigBoxX + (sigBoxW - fitted.width) / 2;
    const imgY = sigBoxY + (sigBoxH - fitted.height) / 2;
    try {
      doc.addImage(
        ctx.pdfSignature.pngDataUrl,
        'PNG',
        imgX,
        imgY,
        fitted.width,
        fitted.height,
        'gsih_signature',
        'FAST',
      );
    } catch {
      // Respaldo limpio si el entorno test no soporta el PNG
    }
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(PDF_COLORS.muted[0], PDF_COLORS.muted[1], PDF_COLORS.muted[2]);
    doc.text('Firma pendiente', sigBoxX + sigBoxW / 2, sigBoxY + sigBoxH / 2 + 1.2, {
      align: 'center',
    });
  }

  drawUnifiedFooter(doc, DOCUMENT_COPY.letterhead.medicalPageFooter(4));
}

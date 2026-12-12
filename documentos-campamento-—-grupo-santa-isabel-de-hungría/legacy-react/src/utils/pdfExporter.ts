import { jsPDF } from 'jspdf';
import {
  DISEASE_ROWS,
  LOGO_URL,
  type DocumentBundle,
} from '../types/documents';
import { buildAuthorizationTitleFromPlace, buildPdfFilename } from './documentLogic';
import {
  combineTextAndDate,
  extractYearFromDate,
  formatCampDate,
  formatDayMonthEs,
  formatShortDate,
} from './dateCalendar';
import {
  computeContainedSignatureSize,
  rasterizeSignatureForPdf,
} from './signatureProcessor';

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read image'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function drawMedicalHeader(doc: jsPDF, logoDataUrl: string | null) {
  const pageW = doc.internal.pageSize.getWidth();
  // Red header banner matching original PDF
  doc.setFillColor(168, 17, 17);
  doc.rect(12, 8, pageW - 24, 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bolditalic');
  doc.setFontSize(13);
  doc.text('Por la educación, el Deber y la Sabiduría ....', pageW / 2 - 8, 17.5, {
    align: 'center',
  });
  doc.setFontSize(14);
  doc.text('Grupo Santa Isabel de Hungría', pageW / 2 - 8, 26, {
    align: 'center',
  });

  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', pageW - 35, 9.5, 21, 21);
  }
  doc.setTextColor(20, 20, 20);
}

function drawMedicalFooter(doc: jsPDF, sheetNum: number) {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  doc.setFillColor(142, 31, 26);
  doc.rect(0, pageH - 5, 60, 5, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(110, 105, 100);
  doc.text(`Ficha Médica — Hoja ${sheetNum} de 4`, pageW - 14, pageH - 6, {
    align: 'right',
  });
  doc.setTextColor(20, 20, 20);
}

function drawSectionBar(doc: jsPDF, x: number, y: number, w: number, h: number, title: string) {
  doc.setFillColor(212, 212, 212);
  doc.setDrawColor(45, 45, 45);
  doc.setLineWidth(0.25);
  doc.rect(x, y, w, h, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(20, 20, 20);
  const lines = doc.splitTextToSize(title, w - 4);
  const lineH = 3.5;
  const startY = y + (h - lines.length * lineH) / 2 + 2.8;
  doc.text(lines, x + w / 2, startY, { align: 'center' });
}

interface CellOpts {
  fill?: [number, number, number];
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  fontSize?: number;
  vAlign?: 'middle' | 'top';
}

function drawCell(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  opts: CellOpts = {}
) {
  doc.setDrawColor(45, 45, 45);
  doc.setLineWidth(0.22);
  if (opts.fill) {
    doc.setFillColor(opts.fill[0], opts.fill[1], opts.fill[2]);
    doc.rect(x, y, w, h, 'FD');
  } else {
    doc.rect(x, y, w, h, 'S');
  }

  if (!text) return;
  const fontSize = opts.fontSize ?? 7.8;
  doc.setFont('helvetica', opts.bold ? 'bold' : 'normal');
  doc.setFontSize(fontSize);
  doc.setTextColor(20, 20, 20);

  const padX = 1.8;
  const lines = doc.splitTextToSize(text, Math.max(4, w - padX * 2));
  const lineStep = fontSize * 0.42;
  const maxLines = Math.max(1, Math.floor((h - 1.5) / lineStep));
  const visible = lines.slice(0, maxLines);

  let textY: number;
  if (opts.vAlign === 'top') {
    textY = y + 3.4;
  } else {
    textY = y + (h - visible.length * lineStep) / 2 + lineStep * 0.78;
  }

  const align = opts.align ?? 'left';
  const textX =
    align === 'center' ? x + w / 2 : align === 'right' ? x + w - padX : x + padX;
  doc.text(visible, textX, textY, { align });
}

const GRAY_CELL: [number, number, number] = [225, 225, 225];
const LIGHT_CELL: [number, number, number] = [242, 242, 242];

function drawYesNoBlock(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  value: '' | 'Si' | 'No'
) {
  const q = w / 4;
  drawCell(doc, x, y, q, h, 'Si', { fill: GRAY_CELL, align: 'center', bold: true });
  drawCell(doc, x + q, y, q, h, value === 'Si' ? 'X' : '', { align: 'center', bold: true, fontSize: 9 });
  drawCell(doc, x + q * 2, y, q, h, 'No', { fill: GRAY_CELL, align: 'center', bold: true });
  drawCell(doc, x + q * 3, y, q, h, value === 'No' ? 'X' : '', { align: 'center', bold: true, fontSize: 9 });
}

/**
 * Generates and downloads a single unified 5-page Letter PDF containing
 * Page 1: Autorización de Campamento
 * Pages 2-5: Ficha Médica completa (4 hojas)
 */
export async function exportCombinedPdf(bundle: DocumentBundle): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
  });

  const pageW = doc.internal.pageSize.getWidth(); // 215.9mm
  const logoDataUrl = await loadImageAsDataUrl(LOGO_URL);
  const { camp, authorization: a, medical: m } = bundle;
  const pdfSignature = await rasterizeSignatureForPdf(a.firmaApoderadoDataUrl);

  // =========================================================================
  // PAGE 1: AUTORIZACIÓN DE CAMPAMENTO
  // =========================================================================
  doc.setFillColor(150, 35, 27);
  doc.rect(0, 0, pageW, 33, 'F');
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', 10, 4.5, 24, 24);
  }
  const headerTitle =
    camp.tituloAutorizacion.trim() || buildAuthorizationTitleFromPlace(camp.lugarCampamento);
  const maxTitleW = pageW - 49;
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');

  let titleFontSize = 20;
  doc.setFontSize(titleFontSize);
  if (doc.getTextWidth(headerTitle) > maxTitleW) {
    titleFontSize = 17;
    doc.setFontSize(titleFontSize);
  }
  if (doc.getTextWidth(headerTitle) > maxTitleW) {
    titleFontSize = 14.5;
    doc.setFontSize(titleFontSize);
  }

  const titleLines = doc.splitTextToSize(headerTitle, maxTitleW).slice(0, 2);
  const titleLineH = titleFontSize * 0.44;
  const titleStartY =
    titleLines.length === 1
      ? 19.5
      : (33 - titleLines.length * titleLineH) / 2 + titleLineH * 0.8;
  doc.text(titleLines, 39, titleStartY);

  doc.setTextColor(25, 25, 25);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);

  const marginX = 16;
  const contentW = pageW - marginX * 2;
  let y = 43;

  // Date line
  const fechaVal = formatDayMonthEs(a.fechaTexto).trim() || '.........................................';
  const fechaYear = extractYearFromDate(a.fechaTexto, camp.anio || '2026');
  doc.text(
    `En ${a.ciudad.trim() || 'Santiago'}, a ${fechaVal} del ${fechaYear}.`,
    marginX,
    y
  );
  y += 10;

  // Main authorization paragraph
  const apoderadoStr = a.nombreApoderado.trim() || '........................................................';
  const rutApoderadoStr = a.rutApoderado.trim() || '..............................';
  const benefStr = a.nombreBeneficiario.trim() || '........................................................';
  const rutBenefStr = a.rutBeneficiario.trim() || '..............................';
  const campNameStr = camp.nombreCampamento.trim() || 'Campamento de Invierno Grupal 2026';

  const authParagraph = `Yo ${apoderadoStr}, Rut: ${rutApoderadoStr}, Apoderado del Beneficiario ${benefStr}, Rut: ${rutBenefStr}, del Grupo Guías y Scout Santa Isabel de Hungría, Distrito Pila del Ganso, Zona Santiago Oeste; autorizo para que participe del ${campNameStr}.`;
  const authLines = doc.splitTextToSize(authParagraph, contentW);
  doc.text(authLines, marginX, y, { lineHeightFactor: 1.45 });
  y += authLines.length * 6.0 + 5;

  // Camp Logistics Box (Referential / Confirmed)
  const boxH = camp.confirmado ? 36 : 42;
  doc.setFillColor(250, 248, 244);
  doc.setDrawColor(210, 202, 190);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, y, contentW, boxH, 2, 2, 'FD');

  const col1X = marginX + 6;
  const col2X = marginX + contentW / 2 + 4;
  let by = y + 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Lugar de encuentro:', col1X, by);
  doc.setFont('helvetica', 'normal');
  doc.text(doc.splitTextToSize(camp.lugarEncuentro || 'Por confirmar', contentW / 2 - 10), col1X, by + 4.8);

  doc.setFont('helvetica', 'bold');
  doc.text(`Inicio: `, col2X, by);
  doc.setFont('helvetica', 'normal');
  doc.text(formatCampDate(camp.fechaInicio) || 'Por confirmar', col2X + 13, by);

  doc.setFont('helvetica', 'bold');
  doc.text(`Término: `, col2X, by + 5.2);
  doc.setFont('helvetica', 'normal');
  doc.text(formatCampDate(camp.fechaTermino) || 'Por confirmar', col2X + 17, by + 5.2);

  by += 16;
  doc.setFont('helvetica', 'bold');
  doc.text('Lugar de Campamento:', col1X, by);
  doc.setFont('helvetica', 'normal');
  doc.text(doc.splitTextToSize(camp.lugarCampamento || 'Por confirmar', contentW / 2 - 10), col1X, by + 4.8);

  doc.setFont('helvetica', 'bold');
  doc.text(`Citación: `, col2X, by);
  doc.setFont('helvetica', 'normal');
  doc.text(camp.horaCitacion || 'Por confirmar', col2X + 17, by);

  doc.setFont('helvetica', 'bold');
  doc.text(`Regreso: `, col2X, by + 5.2);
  doc.setFont('helvetica', 'normal');
  doc.text(camp.horaRegreso || 'Por confirmar', col2X + 17, by + 5.2);

  if (!camp.confirmado) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(115, 108, 100);
    doc.text(
      '* Datos del campamento de carácter referencial, sujetos a confirmación definitiva.',
      col1X,
      y + boxH - 3.5
    );
    doc.setTextColor(25, 25, 25);
  }

  y += boxH + 8;

  // Clauses
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.2);
  const clause1 =
    'Autorizo además a quien es el responsable de la actividad para que en caso de urgencia y bajo recomendación de un profesional médico, disponga el tratamiento o intervenciones quirúrgicas que fueran necesarias realizar, tomando como referencia los antecedentes, alergias y tratamientos declarados en la Ficha Médica adjunta, cuya veracidad certifico y valido íntegramente mediante mi firma en la presente autorización.';
  const c1Lines = doc.splitTextToSize(clause1, contentW);
  doc.text(c1Lines, marginX, y, { lineHeightFactor: 1.38 });
  y += c1Lines.length * 5.2 + 5;

  const clause2 =
    'Por otra parte, también se da autorización a mi hijo/a a participar en Ceremonias (tales como; Tradiciones de Grupo; Unidad, entrega de Etapas; Promesas; Fogones, entre otras) que forman parte del Grupo Guías y Scouts Santa Isabel de Hungría, los cuales no atentan de ninguna manera con la integridad y bienestar del menor en cuestión. Determinación tomada en base a la información entregada por el Grupo Guías y Scouts Santa Isabel de Hungría, además de confirmar mi puesta en conocimiento de que el Grupo cuenta con Tradiciones, las cuales consiento y apoyo.';
  const c2Lines = doc.splitTextToSize(clause2, contentW);
  doc.text(c2Lines, marginX, y, { lineHeightFactor: 1.38 });
  y += c2Lines.length * 5.2 + 6;

  // Emergency Contacts Table
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.2);
  doc.text('En caso de urgencia comunicarse con:', marginX, y);
  y += 4.5;

  const w1 = contentW * 0.45;
  const w2 = contentW * 0.25;
  const w3 = contentW * 0.30;
  doc.setFillColor(150, 35, 27);
  doc.setDrawColor(35, 35, 35);
  doc.rect(marginX, y, w1, 8.5, 'FD');
  doc.rect(marginX + w1, y, w2, 8.5, 'FD');
  doc.rect(marginX + w1 + w2, y, w3, 8.5, 'FD');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text('NOMBRE COMPLETO', marginX + w1 / 2, y + 5.5, { align: 'center' });
  doc.text('PARENTESCO', marginX + w1 + w2 / 2, y + 5.5, { align: 'center' });
  doc.text('N° TELEFÓNICO', marginX + w1 + w2 + w3 / 2, y + 5.5, { align: 'center' });
  y += 8.5;

  doc.setTextColor(25, 25, 25);
  for (const contact of a.contactosUrgencia) {
    drawCell(doc, marginX, y, w1, 9.5, contact.nombre, { fontSize: 9.2 });
    drawCell(doc, marginX + w1, y, w2, 9.5, contact.parentesco, { align: 'center', fontSize: 9.2 });
    drawCell(doc, marginX + w1 + w2, y, w3, 9.5, contact.telefono, { align: 'center', fontSize: 9.2 });
    y += 9.5;
  }

  // Single Signature line (validates both Authorization and attached Medical Record)
  const sigY = Math.min(258, Math.max(250, y + 22));
  if (pdfSignature) {
    const maxSigH = Math.max(12, Math.min(20, sigY - y - 4));
    const fitted = computeContainedSignatureSize(
      pdfSignature.width,
      pdfSignature.height,
      64,
      maxSigH
    );
    const imgX = pageW / 2 - fitted.width / 2;
    const imgY = sigY - fitted.height - 1.5;
    doc.addImage(pdfSignature.pngDataUrl, 'PNG', imgX, imgY, fitted.width, fitted.height);
  }
  doc.setDrawColor(30, 30, 30);
  doc.setLineWidth(0.35);
  doc.line(pageW / 2 - 36, sigY, pageW / 2 + 36, sigY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.text('FIRMA APODERADO', pageW / 2, sigY + 5, { align: 'center' });
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(105, 100, 95);
  doc.text(
    'Válida para la Autorización y la Ficha Médica adjunta',
    pageW / 2,
    sigY + 9.2,
    { align: 'center' }
  );
  if (a.nombreApoderado.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.4);
    doc.setTextColor(70, 65, 60);
    doc.text(
      `${a.nombreApoderado.trim()}${a.rutApoderado.trim() ? ` · RUT ${a.rutApoderado.trim()}` : ''}`,
      pageW / 2,
      sigY + 13.8,
      { align: 'center' }
    );
  }
  doc.setTextColor(25, 25, 25);

  // =========================================================================
  // PAGE 2: FICHA MÉDICA — HOJA 1
  // =========================================================================
  doc.addPage();
  drawMedicalHeader(doc, logoDataUrl);
  const mx = 12;
  const mw = pageW - 24; // 191.9mm
  y = 36;

  // DATOS PERSONALES
  drawSectionBar(doc, mx, y, mw, 6, 'DATOS PERSONALES');
  y += 6;
  drawCell(doc, mx, y, 36, 6.5, 'Nombre Completo', { fill: GRAY_CELL });
  drawCell(doc, mx + 36, y, 102, 6.5, m.nombreCompleto, { bold: true });
  drawCell(doc, mx + 138, y, 25, 6.5, 'Nacionalidad', { fill: GRAY_CELL });
  drawCell(doc, mx + 163, y, mw - 163, 6.5, m.nacionalidad);
  y += 6.5;

  drawCell(doc, mx, y, 36, 6.5, 'Nombre Social', { fill: GRAY_CELL });
  drawCell(doc, mx + 36, y, 102, 6.5, m.nombreSocial);
  drawCell(doc, mx + 138, y, 25, 6.5, 'Género', { fill: GRAY_CELL });
  drawCell(doc, mx + 163, y, mw - 163, 6.5, m.genero);
  y += 6.5;

  drawCell(doc, mx, y, 36, 6.5, 'Fecha de Nacimiento', { fill: GRAY_CELL });
  drawCell(doc, mx + 36, y, 42, 6.5, formatShortDate(m.fechaNacimiento));
  drawCell(doc, mx + 78, y, 16, 6.5, 'RUT', { fill: GRAY_CELL, align: 'center' });
  drawCell(doc, mx + 94, y, 44, 6.5, m.rut);
  drawCell(doc, mx + 138, y, 25, 6.5, 'Edad', { fill: GRAY_CELL });
  drawCell(doc, mx + 163, y, mw - 163, 6.5, m.edad);
  y += 6.5;

  drawCell(doc, mx, y, 36, 6.5, 'Estatura (m)', { fill: GRAY_CELL });
  drawCell(doc, mx + 36, y, 60, 6.5, m.estatura);
  drawCell(doc, mx + 96, y, 26, 6.5, 'Peso (kg)', { fill: GRAY_CELL });
  drawCell(doc, mx + 122, y, mw - 122, 6.5, m.peso);
  y += 6.5;

  // DATOS DE GRUPO
  drawSectionBar(doc, mx, y, mw, 6, 'DATOS DE GRUPO');
  y += 6;
  drawCell(doc, mx, y, 36, 6.5, 'Nombre de Grupo', { fill: GRAY_CELL });
  drawCell(doc, mx + 36, y, 86, 6.5, m.nombreGrupo, { bold: true });
  drawCell(doc, mx + 122, y, 22, 6.5, 'Unidad', { fill: GRAY_CELL });
  drawCell(doc, mx + 144, y, mw - 144, 6.5, m.unidad);
  y += 6.5;

  drawCell(doc, mx, y, 36, 6.5, 'Zona', { fill: GRAY_CELL });
  drawCell(doc, mx + 36, y, 86, 6.5, m.zona);
  drawCell(doc, mx + 122, y, 22, 6.5, 'Distrito', { fill: GRAY_CELL });
  drawCell(doc, mx + 144, y, mw - 144, 6.5, m.distrito);
  y += 6.5;

  // DATOS PREVISIONALES
  drawSectionBar(doc, mx, y, mw, 6, 'DATOS PREVISIONALES');
  y += 6;
  drawCell(doc, mx, y, 48, 13, 'Previsión (Marque la opción con una X)', { fill: LIGHT_CELL });
  drawCell(doc, mx + 48, y, 22, 6.5, 'Fonasa', { fill: GRAY_CELL });
  drawCell(doc, mx + 70, y, 16, 6.5, m.prevision === 'Fonasa' ? 'X' : '', { align: 'center', bold: true });
  drawCell(doc, mx + 86, y, 18, 6.5, 'Otro', { fill: GRAY_CELL });
  drawCell(doc, mx + 104, y, 14, 6.5, m.prevision === 'Otro' ? 'X' : '', { align: 'center', bold: true });
  drawCell(doc, mx + 118, y, 24, 6.5, 'Especifique', { fill: GRAY_CELL });
  drawCell(doc, mx + 142, y, mw - 142, 6.5, m.previsionOtroEspecifique);

  drawCell(doc, mx + 48, y + 6.5, 22, 6.5, 'Isapre', { fill: GRAY_CELL });
  drawCell(doc, mx + 70, y + 6.5, 16, 6.5, m.prevision === 'Isapre' ? 'X' : '', { align: 'center', bold: true });
  drawCell(doc, mx + 86, y + 6.5, 22, 6.5, 'Nombre', { fill: GRAY_CELL });
  drawCell(doc, mx + 108, y + 6.5, mw - 108, 6.5, m.previsionNombre);
  y += 13;

  drawCell(
    doc,
    mx,
    y,
    98,
    13,
    '¿Tiene algún seguro complementario de salud o escolar? (ADJUNTAR DOCUMENTACIÓN)'
  );
  drawYesNoBlock(doc, mx + 98, y, mw - 98, 6.5, m.tieneSeguroComplementario);
  drawCell(doc, mx + 98, y + 6.5, 42, 6.5, 'Institución con convenio', { fill: GRAY_CELL });
  drawCell(doc, mx + 140, y + 6.5, mw - 140, 6.5, m.institucionConvenio);
  y += 13;

  // ANTECEDENTES MÉDICOS
  drawSectionBar(doc, mx, y, mw, 6, 'ANTECEDENTES MÉDICOS');
  y += 6;
  drawCell(doc, mx, y, 36, 6.5, 'Grupo sanguíneo', { fill: GRAY_CELL });
  drawCell(doc, mx + 36, y, 62, 6.5, m.grupoSanguineo);
  drawCell(doc, mx + 98, y, 28, 6.5, 'Factor Rh', { fill: GRAY_CELL });
  drawCell(doc, mx + 126, y, mw - 126, 6.5, m.factorRh);
  y += 6.5;

  drawCell(doc, mx, y, 98, 6.5, 'Alergias (Marque la opción con una X):');
  drawYesNoBlock(doc, mx + 98, y, mw - 98, 6.5, m.alergias);
  y += 6.5;

  drawCell(
    doc,
    mx,
    y,
    mw,
    6,
    'Especifique si marcó SÍ (medicamentos, plantas, animales, picaduras, alimentarias, látex, yodo, anestésicos, etc.)',
    { fill: GRAY_CELL, bold: true, align: 'center', fontSize: 7.4 }
  );
  y += 6;
  drawCell(doc, mx, y, mw, 15, m.alergiasEspecifique, { vAlign: 'top' });
  y += 15;

  drawCell(doc, mx, y, 98, 6.5, 'Intolerancia alimentaria (Marque con una X):');
  drawYesNoBlock(doc, mx + 98, y, mw - 98, 6.5, m.intoleranciaAlimentaria);
  y += 6.5;
  drawCell(doc, mx, y, 30, 12, 'Especifique:', { fill: GRAY_CELL, bold: true });
  drawCell(doc, mx + 30, y, mw - 30, 12, m.intoleranciaEspecifique, { vAlign: 'top' });
  y += 12;

  // ANTECEDENTES DE SALUD MENTAL
  drawSectionBar(doc, mx, y, mw, 6, 'ANTECEDENTES DE SALUD MENTAL');
  y += 6;
  drawCell(doc, mx, y, 60, 9, '¿Ha tenido algún diagnóstico de salud mental? (Marque con una X)', {
    fill: GRAY_CELL,
  });
  drawYesNoBlock(doc, mx + 60, y, 42, 9, m.diagnosticoSaludMental);
  drawCell(
    doc,
    mx + 102,
    y,
    mw - 102,
    9,
    `Especifique: ${m.diagnosticoSaludMentalEspecifique}`,
    { vAlign: 'top' }
  );
  y += 9;

  drawCell(doc, mx, y, 60, 7, '¿Fue dado de alta?', { fill: GRAY_CELL });
  drawYesNoBlock(doc, mx + 60, y, 42, 7, m.altaSaludMental);
  drawCell(doc, mx + 102, y, mw - 102, 7, `Año: ${m.altaSaludMentalAnio}`);
  y += 7;

  drawCell(doc, mx, y, 60, 9, 'Actualmente ¿está en control por salud mental?', {
    fill: GRAY_CELL,
  });
  drawYesNoBlock(doc, mx + 60, y, 42, 9, m.controlSaludMental);
  drawCell(
    doc,
    mx + 102,
    y,
    mw - 102,
    9,
    `Especifique: ${m.controlSaludMentalEspecifique}`,
    { vAlign: 'top' }
  );
  y += 9;

  drawCell(doc, mx, y, 60, 15, 'Tratamientos (Medicamentos, Dosis y Horarios)', {
    fill: GRAY_CELL,
  });
  drawCell(doc, mx + 60, y, mw - 60, 15, m.tratamientosSaludMental, { vAlign: 'top' });
  y += 15;

  drawCell(doc, mx, y, 60, 9, 'N° contacto profesional de salud mental', {
    fill: GRAY_CELL,
    bold: true,
  });
  drawCell(doc, mx + 60, y, mw - 60, 9, m.contactoProfesionalSaludMental);
  y += 9;

  // ANTECEDENTES QUIRÚRGICOS
  drawSectionBar(doc, mx, y, mw, 6, 'ANTECEDENTES QUIRÚRGICOS');
  y += 6;
  drawCell(
    doc,
    mx,
    y,
    76,
    16,
    'Causa / Fecha (Ej: Displasia de cadera, fracturas, apendicectomía, entre otras.)',
    { fill: GRAY_CELL }
  );
  drawCell(doc, mx + 76, y, mw - 76, 16, m.antecedentesQuirurgicos, { vAlign: 'top' });

  drawMedicalFooter(doc, 1);

  // =========================================================================
  // PAGE 3: FICHA MÉDICA — HOJA 2
  // =========================================================================
  doc.addPage();
  drawMedicalHeader(doc, logoDataUrl);
  y = 38;

  // HISTORIAL DE HOSPITALIZACIONES
  drawSectionBar(doc, mx, y, mw, 6, 'HISTORIAL DE HOSPITALIZACIONES');
  y += 6;
  drawCell(doc, mx, y, 98, 7, '¿Ha estado hospitalizado? (Marque con una X)');
  drawYesNoBlock(doc, mx + 98, y, mw - 98, 7, m.haEstadoHospitalizado);
  y += 7;

  drawCell(doc, mx, y, 98, 7, '¿Alguna vez ha estado en ventilación mecánica?');
  drawYesNoBlock(doc, mx + 98, y, mw - 98, 7, m.ventilacionMecanica);
  y += 7;

  drawCell(doc, mx, y, 42, 13, 'Fecha aproximada de hospitalizaciones');
  drawCell(doc, mx + 42, y, 56, 13, formatShortDate(m.hospitalizacionFecha), { vAlign: 'top' });
  drawCell(doc, mx + 98, y, 24, 13, 'Causa o motivo', { align: 'center' });
  drawCell(doc, mx + 122, y, mw - 122, 13, m.hospitalizacionCausa, { vAlign: 'top' });
  y += 13;

  // TRASTORNOS ADAPTATIVOS
  drawSectionBar(
    doc,
    mx,
    y,
    mw,
    6.5,
    'TRASTORNOS ADAPTATIVOS O DE LA CONDUCTA (Ej: trastorno del espectro autista, entre otros)'
  );
  y += 6.5;
  drawCell(doc, mx, y, 74, 10, 'Especifique', { fill: GRAY_CELL });
  drawCell(doc, mx + 74, y, mw - 74, 10, m.trastornosAdaptativosEspecifique, { vAlign: 'top' });
  y += 10;
  drawCell(doc, mx, y, 74, 15, 'Tratamientos (Medicamentos, Dosis y Horarios)', {
    fill: GRAY_CELL,
  });
  drawCell(doc, mx + 74, y, mw - 74, 15, m.trastornosAdaptativosTratamientos, { vAlign: 'top' });
  y += 15;

  // ANTECEDENTES DE ENFERMEDADES
  drawSectionBar(
    doc,
    mx,
    y,
    mw,
    6.5,
    'ANTECEDENTES DE ENFERMEDADES (Marque con una X las opciones)'
  );
  y += 6.5;
  const colW = mw / 3;
  const checkW = 14;
  for (const row of DISEASE_ROWS) {
    row.forEach((disease, cIdx) => {
      const cx = mx + cIdx * colW;
      drawCell(doc, cx, y, colW - checkW, 6.5, disease.label, { fill: GRAY_CELL });
      drawCell(doc, cx + colW - checkW, y, checkW, 6.5, m.enfermedades[disease.key] ? 'X' : '', {
        align: 'center',
        bold: true,
        fontSize: 9,
      });
    });
    y += 6.5;
  }

  drawCell(doc, mx, y, 48, 7, 'Especifique*:', { fill: GRAY_CELL });
  drawCell(doc, mx + 48, y, mw - 48, 7, m.enfermedadesEspecifique);
  y += 7;
  drawCell(doc, mx, y, 48, 7, 'Otra (mencionar):', { fill: GRAY_CELL });
  drawCell(doc, mx + 48, y, mw - 48, 7, m.enfermedadesOtra);
  y += 7;
  drawCell(doc, mx, y, 48, 22, 'Tratamientos (Medicamentos, Dosis y Horarios)', {
    fill: GRAY_CELL,
  });
  drawCell(doc, mx + 48, y, mw - 48, 22, m.enfermedadesTratamientos, { vAlign: 'top' });
  y += 22;

  // ÚLTIMAS DOS SEMANAS
  drawSectionBar(
    doc,
    mx,
    y,
    mw,
    11,
    '¿HA CURSADO ALGUNA ENFERMEDAD O CONDICIÓN DE ALTERACIÓN DE LA SALUD EN LAS ÚLTIMAS DOS SEMANAS? (cefaleas, dolor abdominal, diarrea, etc.) Marque la opción con una X'
  );
  y += 11;
  drawYesNoBlock(doc, mx, y, 48, 15, m.enfermedadUltimasDosSemanas);
  drawCell(doc, mx + 48, y, mw - 48, 15, `Especifique: ${m.ultimasDosSemanasEspecifique}`, {
    vAlign: 'top',
  });
  y += 15;

  drawCell(doc, mx, y, 48, 13, '¿Cuándo inició con los síntomas?', {
    fill: GRAY_CELL,
    align: 'center',
  });
  drawCell(doc, mx + 48, y, 48, 13, formatShortDate(m.ultimasDosSemanasInicioSintomas));
  drawCell(doc, mx + 96, y, 42, 13, 'Fecha de inicio del tratamiento', {
    fill: GRAY_CELL,
    align: 'center',
  });
  drawCell(doc, mx + 138, y, mw - 138, 13, formatShortDate(m.ultimasDosSemanasInicioTratamiento));
  y += 13;

  drawCell(doc, mx, y, 68, 16, 'Tratamientos (Medicamentos, Dosis y Horarios)', {
    fill: GRAY_CELL,
  });
  drawCell(doc, mx + 68, y, mw - 68, 16, m.ultimasDosSemanasTratamientos, { vAlign: 'top' });

  drawMedicalFooter(doc, 2);

  // =========================================================================
  // PAGE 4: FICHA MÉDICA — HOJA 3
  // =========================================================================
  doc.addPage();
  drawMedicalHeader(doc, logoDataUrl);
  y = 38;

  drawSectionBar(
    doc,
    mx,
    y,
    mw,
    13,
    'TUVO ALGÚN CONTACTO (pariente, amistades o personas del colegio) CON ALGUNA ENFERMEDAD INFECTOCONTAGIOSA (Covid-19, tuberculosis, varicela, dengue, zika, chagas, etc.)'
  );
  y += 13;

  const half = mw / 2;
  drawCell(doc, mx, y, 40, 7, 'Si', { fill: GRAY_CELL });
  drawCell(doc, mx + 40, y, half - 40, 7, m.contactoInfectocontagioso === 'Si' ? 'X' : '', {
    align: 'center',
    bold: true,
    fontSize: 9,
  });
  drawCell(doc, mx + half, y, 28, 7, 'No', { fill: GRAY_CELL, align: 'center' });
  drawCell(
    doc,
    mx + half + 28,
    y,
    half - 28,
    7,
    m.contactoInfectocontagioso === 'No' ? 'X' : '',
    { align: 'center', bold: true, fontSize: 9 }
  );
  y += 7;

  drawCell(doc, mx, y, 40, 7, '¿Cuál?', { fill: GRAY_CELL });
  drawCell(doc, mx + 40, y, half - 40, 7, m.contactoInfectocontagiosoCual);
  drawCell(doc, mx + half, y, 28, 7, '¿Dónde?', { fill: GRAY_CELL, align: 'center' });
  drawCell(doc, mx + half + 28, y, half - 28, 7, m.contactoInfectocontagiosoDonde);
  y += 7;

  drawCell(doc, mx, y, half, 7, '¿Ha viajado al extranjero el último año?', { fill: GRAY_CELL });
  drawYesNoBlock(doc, mx + half, y, half, 7, m.viajoExtranjero);
  y += 7;

  drawCell(doc, mx, y, 48, 7, 'País que visitó y fecha:', { fill: GRAY_CELL });
  drawCell(
    doc,
    mx + 48,
    y,
    mw - 48,
    7,
    combineTextAndDate(m.viajoExtranjeroPaisFecha, m.viajoExtranjeroFecha)
  );
  y += 7;

  drawCell(doc, mx, y, half, 7, 'Vacuna que se administró para el viaje:', { fill: GRAY_CELL });
  drawCell(doc, mx + half, y, half, 7, m.viajoExtranjeroVacuna);
  y += 7;

  drawCell(
    doc,
    mx,
    y,
    half,
    14,
    '¿Ha estado en contacto con alguien que haya viajado al extranjero el último año?',
    { fill: GRAY_CELL }
  );
  drawYesNoBlock(doc, mx + half, y, half, 7, m.contactoViajeroExtranjero);
  drawCell(doc, mx + half, y + 7, 44, 7, 'País del que llegó:', { fill: GRAY_CELL });
  drawCell(doc, mx + half + 44, y + 7, half - 44, 7, m.contactoViajeroPais);
  y += 14;

  drawCell(doc, mx, y, half, 7, '¿Vas a viajar antes del campamento?', { fill: GRAY_CELL });
  drawYesNoBlock(doc, mx + half, y, half, 7, m.viajaraAntesCampamento);
  y += 7;

  drawCell(doc, mx, y, half, 16, 'Especifica: (dónde, fecha y con quiénes)', { fill: GRAY_CELL });
  drawCell(
    doc,
    mx + half,
    y,
    half,
    16,
    combineTextAndDate(m.viajaraAntesEspecifique, m.viajaraAntesFecha),
    { vAlign: 'top' }
  );
  y += 16;

  // ANTECEDENTES DENTALES
  drawSectionBar(doc, mx, y, mw, 6, 'ANTECEDENTES DENTALES');
  y += 6;
  drawCell(doc, mx, y, 68, 7, 'Fecha del último control dental', { align: 'center' });
  drawCell(doc, mx + 68, y, mw - 68, 7, formatShortDate(m.ultimoControlDental));
  y += 7;

  drawCell(doc, mx, y, half, 7, '¿Cursa actualmente algún tratamiento?', { align: 'center' });
  drawYesNoBlock(doc, mx + half, y, half, 7, m.tratamientoDentalActual);
  y += 7;

  drawCell(doc, mx, y, 42, 16, 'Especifique', { align: 'center' });
  drawCell(doc, mx + 42, y, mw - 42, 16, m.tratamientoDentalEspecifique, { vAlign: 'top' });
  y += 16;

  // ANTECEDENTES DE VACUNAS
  drawSectionBar(doc, mx, y, mw, 6, 'ANTECEDENTES DE VACUNAS');
  y += 6;
  drawCell(
    doc,
    mx,
    y,
    half,
    14,
    '¿Tiene al día las vacunas del Plan Nacional de Inmunización? (Marque la opción con una X)',
    { align: 'center' }
  );
  drawYesNoBlock(doc, mx + half, y, half, 14, m.vacunasAlDia);
  y += 14;

  drawCell(
    doc,
    mx,
    y,
    mw,
    6.5,
    '¿Ha recibido otra vacuna? Ej: Fiebre amarilla, refuerzo antitetánica, antirábica, etc.',
    { fill: LIGHT_CELL, align: 'center' }
  );
  y += 6.5;

  drawCell(doc, mx, y, 42, 16, 'Especifique', { align: 'center' });
  drawCell(doc, mx + 42, y, mw - 42, 16, m.otraVacunaEspecifique, { vAlign: 'top' });
  y += 16;

  // NECESIDADES ESPECÍFICAS
  drawSectionBar(
    doc,
    mx,
    y,
    mw,
    13,
    'NECESIDADES Y TRATAMIENTOS ESPECÍFICOS: Indique todas las necesidades o restricciones especiales, sean estas por razones médicas, religiosas o alimentarias. Incluyendo ayudas técnicas. Ej: aerocámara para inhaladores.'
  );
  y += 13;
  drawCell(doc, mx, y, mw, 26, m.necesidadesEspecificas, { vAlign: 'top' });

  drawMedicalFooter(doc, 3);

  // =========================================================================
  // PAGE 5: FICHA MÉDICA — HOJA 4
  // =========================================================================
  doc.addPage();
  drawMedicalHeader(doc, logoDataUrl);
  y = 42;

  drawSectionBar(doc, mx, y, mw, 6.5, 'CONTACTOS EN CASO DE EMERGENCIA');
  y += 6.5;
  drawCell(doc, mx, y, 42, 7.5, 'Nombre/Parentesco', { align: 'center' });
  drawCell(doc, mx + 42, y, 76, 7.5, m.emergencia1NombreParentesco);
  drawCell(doc, mx + 118, y, 24, 7.5, 'Teléfono', { align: 'center' });
  drawCell(doc, mx + 142, y, mw - 142, 7.5, m.emergencia1Telefono);
  y += 7.5;

  drawCell(doc, mx, y, 42, 7.5, 'Nombre/Parentesco', { align: 'center' });
  drawCell(doc, mx + 42, y, 76, 7.5, m.emergencia2NombreParentesco);
  drawCell(doc, mx + 118, y, 24, 7.5, 'Teléfono', { align: 'center' });
  drawCell(doc, mx + 142, y, mw - 142, 7.5, m.emergencia2Telefono);
  y += 28;

  // IMPORTANTE box
  drawCell(
    doc,
    mx,
    y,
    mw,
    20,
    'IMPORTANTE: Debe adjuntar receta médica por tratamientos indicados en ficha. Llevar medicamentos, inhaladores, aerocámara, entre otros.',
    { fill: [212, 212, 212], bold: true, align: 'center', fontSize: 9.2 }
  );
  y += 26;

  // Instruction box
  drawCell(
    doc,
    mx,
    y,
    mw,
    30,
    'Entregue esta ficha a la persona Responsable de la Unidad y hágale saber cualquier precaución o necesidad específica. Recuerde que la ficha es importante desde el momento de iniciar el viaje hasta su regreso. En caso de enfermedad o accidente grave nos pondremos en contacto de inmediato con Usted. Si la situación lo requiere la persona afectada será trasladada al servicio de urgencia más cercano.',
    { bold: true, align: 'center', fontSize: 9 }
  );
  y += 38;

  // Fidelity checkbox
  drawCell(doc, mx, y, 26, 7.5, m.declaracionFidelidad ? 'X' : '', {
    align: 'center',
    bold: true,
    fontSize: 11,
  });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text(
    'Doy fe que la información contenida corresponde a la realidad de la persona que se individualiza.',
    mx + 30,
    y + 5.2
  );

  // Single-signature validation reference box (no duplicate signature lines)
  const valBoxY = 198;
  const valBoxH = 34;
  doc.setFillColor(250, 248, 244);
  doc.setDrawColor(45, 45, 45);
  doc.setLineWidth(0.25);
  doc.rect(mx, valBoxY, mw, valBoxH, 'FD');

  const dateColW = 54;
  const infoW = mw - dateColW - 10;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.6);
  doc.setTextColor(25, 25, 25);
  doc.text('VALIDACIÓN MEDIANTE FIRMA ÚNICA', mx + 5, valBoxY + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(65, 60, 56);
  const valNote = doc.splitTextToSize(
    'Esta Ficha Médica es parte integrante de la Autorización de Campamento y se encuentra validada por la firma del apoderado registrada en la Página 1.',
    infoW
  );
  doc.text(valNote, mx + 5, valBoxY + 14.5, { lineHeightFactor: 1.4 });

  if (m.apoderadoFirmaNombreRut.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(25, 25, 25);
    doc.text(`Apoderado/a: ${m.apoderadoFirmaNombreRut.trim()}`, mx + 5, valBoxY + 28.5);
  }

  // Date box inside right column
  const dateBoxX = mx + mw - dateColW - 4;
  const dateBoxY = valBoxY + 9;
  drawCell(
    doc,
    dateBoxX,
    dateBoxY,
    dateColW,
    8,
    `${m.fechaFirmaDia || '  '}   /   ${m.fechaFirmaMes || '  '}   /   ${m.fechaFirmaAnio || '    '}`,
    { fill: [255, 255, 255], align: 'center', fontSize: 8.8 }
  );
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(25, 25, 25);
  doc.text('FECHA', dateBoxX + dateColW / 2, dateBoxY + 13, { align: 'center' });

  drawMedicalFooter(doc, 4);

  const filename = buildPdfFilename(
    a.nombreBeneficiario || m.nombreCompleto,
    camp
  );
  doc.save(filename);
  return filename;
}

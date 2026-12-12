import type { jsPDF } from 'jspdf';
import {
  DOCUMENT_COPY,
  buildAuthorizationTitleFromPlace,
  computeContainedSignatureSize,
  extractYearFromDate,
  formatCampDate,
  formatDayMonthEs,
  getCurrentYearString,
} from '../../domain';
import type { DocumentBundleV2 } from '../../domain';
import {
  PDF_COLORS,
  PDF_CONTENT_W,
  PDF_MARGIN_MM,
  PDF_PAGE_W,
  drawEmergencyContactsTable,
  drawUnifiedFooter,
  drawUnifiedLetterhead,
  sanitizePdfText,
} from './pdfPrimitives';
import type { PdfRenderContext } from './pdfPrimitives';

/**
 * Renderiza la Página 1 del expediente PDF: Autorización de Campamento.
 */
export function renderAuthorizationPage(
  doc: jsPDF,
  bundle: DocumentBundleV2,
  ctx: PdfRenderContext,
): void {
  const { camp, authorization: a } = bundle;

  const headerTitle =
    camp.tituloAutorizacion.trim() || buildAuthorizationTitleFromPlace(camp.lugarCampamento);
  const rawSubtitle = camp.nombreCampamento.trim();
  const headerSubtitle =
    rawSubtitle && rawSubtitle.toLowerCase() !== headerTitle.toLowerCase() ? rawSubtitle : '';

  const headerBottomY = drawUnifiedLetterhead(doc, {
    logoDataUrl: ctx.logoDataUrl,
    title: headerTitle,
    subtitle: headerSubtitle,
    pageCode: DOCUMENT_COPY.letterhead.authorizationCode,
    pageDetail: 'Página 1 de 5',
    beneficiary: null,
  });

  const mx = PDF_MARGIN_MM;
  const cw = PDF_CONTENT_W;
  let y = headerBottomY + 8.5;

  // Fecha de emisión
  const fechaVal =
    formatDayMonthEs(a.fechaTexto).trim() || '.....................................';
  const fechaYear = extractYearFromDate(a.fechaTexto, camp.anio.trim() || getCurrentYearString());
  doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.4);
  doc.text(
    sanitizePdfText(`En ${a.ciudad.trim() || 'Santiago'}, a ${fechaVal} del ${fechaYear}.`),
    mx,
    y,
  );
  y += 9;

  // Párrafo principal de autorización
  const apoderadoStr =
    a.nombreApoderado.trim() || '..................................................';
  const rutApoderadoStr = a.rutApoderado.trim() || '............................';
  const correoApoderadoStr =
    a.correoApoderado.trim() || '........................................';
  const benefStr =
    a.nombreBeneficiario.trim() || '..................................................';
  const rutBenefStr = a.rutBeneficiario.trim() || '............................';
  const unidadStr =
    a.unidadBeneficiario.trim() || bundle.medical.unidad.trim() || '....................';
  const campNameStr =
    camp.nombreCampamento.trim() || `Campamento de Invierno Grupal ${fechaYear}`;

  const authParagraph = sanitizePdfText(
    `Yo ${apoderadoStr}, RUT: ${rutApoderadoStr}, correo electrónico: ${correoApoderadoStr}, Apoderado del Beneficiario ${benefStr}, RUT: ${rutBenefStr}, de la unidad ${unidadStr} del ${DOCUMENT_COPY.authorization.groupMembershipPhrase}; autorizo para que participe del ${campNameStr}.`,
  );
  const authLines = doc.splitTextToSize(authParagraph, cw) as string[];
  doc.text(authLines, mx, y, { lineHeightFactor: 1.42 });
  y += authLines.length * 5.6 + 5;

  // Bloque logístico 2x2 del campamento
  const boxH = camp.confirmado ? 33 : 39;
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
  doc.setLineWidth(0.3);
  doc.roundedRect(mx, y, cw, boxH, 1.8, 1.8, 'FD');

  const col1X = mx + 5;
  const col2X = mx + cw / 2 + 4;
  const col1MaxW = cw / 2 - 10;
  let by = y + 7.2;

  doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text('Lugar de encuentro:', col1X, by);
  doc.setFont('helvetica', 'normal');
  const encuentroLines = doc.splitTextToSize(
    sanitizePdfText(camp.lugarEncuentro.trim() || DOCUMENT_COPY.camp.pendingLabel),
    col1MaxW,
  ) as string[];
  doc.text(encuentroLines.slice(0, 2), col1X, by + 4.4);

  doc.setFont('helvetica', 'bold');
  doc.text('Inicio:', col2X, by);
  doc.setFont('helvetica', 'normal');
  doc.text(
    sanitizePdfText(formatCampDate(camp.fechaInicio) || DOCUMENT_COPY.camp.pendingLabel),
    col2X + 14,
    by,
  );

  doc.setFont('helvetica', 'bold');
  doc.text('Término:', col2X, by + 5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    sanitizePdfText(formatCampDate(camp.fechaTermino) || DOCUMENT_COPY.camp.pendingLabel),
    col2X + 18,
    by + 5,
  );

  by += 14.5;
  doc.setFont('helvetica', 'bold');
  doc.text('Lugar de campamento:', col1X, by);
  doc.setFont('helvetica', 'normal');
  const lugarCampLines = doc.splitTextToSize(
    sanitizePdfText(camp.lugarCampamento.trim() || DOCUMENT_COPY.camp.pendingLabel),
    col1MaxW,
  ) as string[];
  doc.text(lugarCampLines.slice(0, 2), col1X, by + 4.4);

  doc.setFont('helvetica', 'bold');
  doc.text('Citación:', col2X, by);
  doc.setFont('helvetica', 'normal');
  doc.text(
    sanitizePdfText(camp.horaCitacion.trim() || DOCUMENT_COPY.camp.pendingLabel),
    col2X + 18,
    by,
  );

  doc.setFont('helvetica', 'bold');
  doc.text('Regreso:', col2X, by + 5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    sanitizePdfText(camp.horaRegreso.trim() || DOCUMENT_COPY.camp.pendingLabel),
    col2X + 18,
    by + 5,
  );

  if (!camp.confirmado) {
    doc.setDrawColor(
      PDF_COLORS.softBorder[0],
      PDF_COLORS.softBorder[1],
      PDF_COLORS.softBorder[2],
    );
    doc.setLineWidth(0.2);
    doc.line(mx + 4, y + boxH - 6.8, mx + cw - 4, y + boxH - 6.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(PDF_COLORS.muted[0], PDF_COLORS.muted[1], PDF_COLORS.muted[2]);
    doc.text(sanitizePdfText(DOCUMENT_COPY.camp.referentialNotice), col1X, y + boxH - 2.6);
    doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
  }

  y += boxH + 7;

  // Cláusula de urgencia médica y validación de Ficha Médica
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.8);
  const clause1 = sanitizePdfText(
    `${DOCUMENT_COPY.authorization.emergencyClausePrefix} ${DOCUMENT_COPY.authorization.emergencyClauseBold}`,
  );
  const c1Lines = doc.splitTextToSize(clause1, cw) as string[];
  doc.text(c1Lines, mx, y, { lineHeightFactor: 1.38 });
  y += c1Lines.length * 4.9 + 5;

  // Cláusula de ceremonias y tradiciones
  const clause2 = sanitizePdfText(
    `${DOCUMENT_COPY.authorization.ceremoniesClausePrefix} ${DOCUMENT_COPY.authorization.ceremoniesClauseBold} ${DOCUMENT_COPY.authorization.ceremoniesClauseSuffix}`,
  );
  const c2Lines = doc.splitTextToSize(clause2, cw) as string[];
  doc.text(c2Lines, mx, y, { lineHeightFactor: 1.38 });
  y += c2Lines.length * 4.9 + 6;

  // Tabla homologada de 3 columnas: Contactos de Urgencia
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.text(sanitizePdfText(DOCUMENT_COPY.authorization.emergencyContactsLead), mx, y);
  y += 3.8;

  y = drawEmergencyContactsTable(doc, mx, y, cw, a.contactosUrgencia, {
    overflowWarnings: ctx.overflowWarnings,
  });

  // Firma única del apoderado (posicionado con holgura sobre el pie de página)
  const sigY = Math.min(242, Math.max(232, y + 24));
  if (ctx.pdfSignature) {
    const maxSigH = Math.max(12, Math.min(20, sigY - y - 4));
    const fitted = computeContainedSignatureSize(
      ctx.pdfSignature.width,
      ctx.pdfSignature.height,
      64,
      maxSigH,
    );
    const imgX = PDF_PAGE_W / 2 - fitted.width / 2;
    const imgY = sigY - fitted.height - 1.5;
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
  }

  doc.setDrawColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
  doc.setLineWidth(0.32);
  doc.line(PDF_PAGE_W / 2 - 36, sigY, PDF_PAGE_W / 2 + 36, sigY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.4);
  doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
  doc.text(sanitizePdfText(DOCUMENT_COPY.authorization.signatureLabel), PDF_PAGE_W / 2, sigY + 4.8, {
    align: 'center',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(PDF_COLORS.muted[0], PDF_COLORS.muted[1], PDF_COLORS.muted[2]);
  doc.text(
    sanitizePdfText(DOCUMENT_COPY.authorization.signatureScopeNote),
    PDF_PAGE_W / 2,
    sigY + 8.9,
    { align: 'center' },
  );

  if (a.nombreApoderado.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(PDF_COLORS.ink[0], PDF_COLORS.ink[1], PDF_COLORS.ink[2]);
    const identityLine = a.rutApoderado.trim()
      ? `${a.nombreApoderado.trim()} · RUT ${a.rutApoderado.trim()}`
      : a.nombreApoderado.trim();
    doc.text(sanitizePdfText(identityLine), PDF_PAGE_W / 2, sigY + 13.2, {
      align: 'center',
    });
  }

  drawUnifiedFooter(doc, DOCUMENT_COPY.letterhead.authorizationPageFooter);
}

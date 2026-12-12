import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { createSampleBundle } from '../domain/sampleBundle';
import type { DocumentBundleV2 } from '../domain/types';
import { buildBundlePdfDocument } from '../services/pdf';

const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('buildBundlePdfDocument (jsPDF 5 páginas Carta)', () => {
  it('genera 5 páginas tamaño Carta vertical, filename ASCII y 0 overflowWarnings con el expediente de ejemplo', async () => {
    const sample = createSampleBundle(2026);
    const built = await buildBundlePdfDocument(sample, {
      skipLogoFetch: true,
      pdfSignature: null,
    });

    expect(built.pageCount).toBe(5);
    expect(built.doc.getNumberOfPages()).toBe(5);
    expect(built.overflowWarnings).toEqual([]);

    // Dimensiones Carta vertical (215.9mm × 279.4mm)
    const widthMm = built.doc.internal.pageSize.getWidth();
    const heightMm = built.doc.internal.pageSize.getHeight();
    expect(widthMm).toBeCloseTo(215.9, 0);
    expect(heightMm).toBeCloseTo(279.4, 0);

    // Filename ASCII limpio sin tildes, ñ ni caracteres especiales (estándar GSIH)
    expect(built.filename).toBe('GSIH_Matias_Ignacio_Rojas_Fuentes.pdf');
    expect(/^[\x20-\x7E]+\.pdf$/.test(built.filename)).toBe(true);

    // Salida PDF binaria válida
    const rawOutput = built.doc.output('datauristring');
    expect(rawOutput.startsWith('data:application/pdf')).toBe(true);
    expect(rawOutput.length).toBeGreaterThan(2000);
  });

  it('normaliza acentos y eñes a filename ASCII y admite firma rasterizada inyectada sin advertencias', async () => {
    const sample = createSampleBundle(2026);
    const customBundle: DocumentBundleV2 = {
      ...sample,
      authorization: {
        ...sample.authorization,
        nombreBeneficiario: 'Sofía Antonia Peña Muñoz',
      },
      medical: {
        ...sample.medical,
        nombreCompleto: 'Sofía Antonia Peña Muñoz',
      },
    };

    const built = await buildBundlePdfDocument(customBundle, {
      skipLogoFetch: true,
      pdfSignature: {
        pngDataUrl: TINY_PNG_DATA_URL,
        width: 120,
        height: 40,
      },
    });

    expect(built.pageCount).toBe(5);
    expect(built.overflowWarnings).toEqual([]);
    expect(built.filename).toBe('GSIH_Sofia_Antonia_Pena_Munoz.pdf');
    expect(/^[\x20-\x7E]+\.pdf$/.test(built.filename)).toBe(true);
  });

  it('detecta overflowWarnings cuando un texto médico excede el espacio incluso tras auto-reducción', async () => {
    const sample = createSampleBundle(2026);
    const extremeText = Array.from(
      { length: 28 },
      (_, idx) =>
        `Detalle clínico extenso #${idx + 1}: requiere control riguroso de horarios, dosis fraccionadas, seguimiento con especialista y protocolo específico de emergencia en terreno.`,
    ).join(' ');

    const stressedBundle: DocumentBundleV2 = {
      ...sample,
      medical: {
        ...sample.medical,
        alergias: 'Si',
        alergiasEspecifique: extremeText,
        tratamientosSaludMental: extremeText,
        enfermedadesEspecifique: extremeText,
        necesidadesEspecificas: extremeText,
      },
    };

    const built = await buildBundlePdfDocument(stressedBundle, {
      skipLogoFetch: true,
      pdfSignature: null,
    });

    expect(built.pageCount).toBe(5);
    expect(built.doc.getNumberOfPages()).toBe(5);
    expect(built.overflowWarnings.length).toBeGreaterThan(0);
    expect(
      built.overflowWarnings.some((msg) => msg.includes('superó el espacio')),
    ).toBe(true);
  });

  it('anexa imágenes en páginas Carta y fusiona PDFs adjuntos automáticamente al final del expediente', async () => {
    const sample = createSampleBundle(2026);

    // Creamos un PDF válido de 2 páginas en memoria con pdf-lib
    const extraPdf = await PDFDocument.create();
    extraPdf.addPage([612, 792]);
    extraPdf.addPage([612, 792]);
    const extraPdfBase64 = await extraPdf.saveAsBase64({ dataUri: true });

    const bundleWithAttachments: DocumentBundleV2 = {
      ...sample,
      medical: {
        ...sample.medical,
        adjuntosMedicos: [
          {
            id: 'att-img-1',
            name: 'Receta_Salbutamol.png',
            mimeType: 'image/png',
            source: 'scan',
            createdAt: '2026-08-02T12:00:00.000Z',
            pageCount: 1,
            thumbnailDataUrl: TINY_PNG_DATA_URL,
            pageDataUrls: [TINY_PNG_DATA_URL],
          },
          {
            id: 'att-pdf-1',
            name: 'Indicaciones_Pediatra.pdf',
            mimeType: 'application/pdf',
            source: 'upload',
            createdAt: '2026-08-02T12:01:00.000Z',
            pageCount: 2,
            thumbnailDataUrl: TINY_PNG_DATA_URL,
            pageDataUrls: [TINY_PNG_DATA_URL, TINY_PNG_DATA_URL],
            pdfDataUrl: extraPdfBase64,
          },
        ],
      },
    };

    const built = await buildBundlePdfDocument(bundleWithAttachments, {
      skipLogoFetch: true,
      pdfSignature: null,
    });

    // 5 páginas base + 1 imagen escaneada + 2 páginas del PDF adjunto = 8 páginas
    expect(built.pageCount).toBe(8);
    expect(built.overflowWarnings).toEqual([]);

    const reloaded = await PDFDocument.load(built.pdfBytes);
    expect(reloaded.getPageCount()).toBe(8);
  });
});

import { describe, expect, it, vi } from 'vitest';
import { createSampleBundle } from '../domain/sampleBundle';
import { ApiClient, ApiError } from '../services/apiClient';
import { DuplicateSubmissionError } from '../services/contracts';
import {
  HttpSubmissionService,
  buildSubmissionMetadata,
  uint8ArrayToBase64,
} from '../services/submissionService';

describe('submissionService (privacidad en planilla, envío único, chunking y 409)', () => {
  it('envía solo Alerta médica booleana en metadatos sin exponer diagnósticos clínicos detallados', () => {
    const sample = createSampleBundle(2027);
    sample.medical.alergias = 'Si';
    sample.medical.alergiasEspecifique = 'Alergia grave a penicilina y picadura de abeja';

    const meta = buildSubmissionMetadata(sample, 'sub-privacy-1');

    expect(meta.submissionId).toBe('sub-privacy-1');
    expect(meta.unidad).toBe('TROPA');
    expect(meta.correoApoderado).toBe('carolina.fuentes@ejemplo.cl');
    expect(meta.alertaMedica).toBe(true);

    const serialized = JSON.stringify(meta);
    expect(serialized).not.toContain('penicilina');
    expect(serialized).not.toContain('Salbutamol');
  });

  it('envía en un solo POST cuando el PDF es liviano y normaliza el mensaje de confirmación', async () => {
    const sample = createSampleBundle(2027);
    const client = new ApiClient('https://example.netlify.app/.netlify/functions');
    const postSpy = vi.spyOn(client, 'post').mockResolvedValue({
      ok: true,
      submissionId: 'sub-1',
      code: 'GSIH-0001',
      filename: 'GSIH-0001_Matias_Ignacio_Rojas_Fuentes.pdf',
      confirmationMessage: 'ignorado',
      actionApplied: 'created',
      version: 1,
      submittedAt: '2026-12-10T22:00:00.000Z',
    });

    const service = new HttpSubmissionService(client);
    const receipt = await service.submitPdfBundle(sample, {
      pdfBytes: new Uint8Array([37, 80, 68, 70]),
      filename: 'GSIH_Matias_Ignacio_Rojas_Fuentes.pdf',
      pageCount: 5,
    });

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(postSpy).toHaveBeenCalledWith(
      '/submit',
      expect.objectContaining({
        action: 'submit',
        duplicateAction: 'ask',
      }),
      expect.objectContaining({ timeoutMs: 60000 }),
    );
    expect(receipt.confirmationMessage).toBe(
      'Recibidos los documentos GSIH-Matías Ignacio Rojas Fuentes',
    );
  });

  it('divide en fragmentos + finalize cuando supera el umbral seguro de Netlify (~3.15 MB)', async () => {
    const sample = createSampleBundle(2027);
    const largeBytes = new Uint8Array(3_400_000);
    largeBytes[0] = 37;
    largeBytes[1] = 80;

    const client = new ApiClient('https://example.netlify.app/.netlify/functions');
    const postSpy = vi
      .spyOn(client, 'post')
      .mockImplementation(async (_path, body) => {
        const payload = body as { action: string };
        if (payload.action === 'upload_chunk') {
          return { ok: true };
        }
        return {
          ok: true,
          submissionId: 'sub-chunk',
          code: 'GSIH-0005',
          filename: 'GSIH-0005_Matias_Ignacio_Rojas_Fuentes.pdf',
          confirmationMessage: '',
          actionApplied: 'created',
          version: 1,
          submittedAt: '2026-12-10T22:10:00.000Z',
        };
      });

    const service = new HttpSubmissionService(client);
    const receipt = await service.submitPdfBundle(sample, {
      pdfBytes: largeBytes,
      filename: 'GSIH_Matias_Ignacio_Rojas_Fuentes.pdf',
      pageCount: 12,
    });

    const expectedB64Len = uint8ArrayToBase64(largeBytes).length;
    expect(expectedB64Len).toBeGreaterThan(4_200_000);
    expect(postSpy.mock.calls.length).toBeGreaterThanOrEqual(3); // 2+ chunks + 1 finalize
    expect((postSpy.mock.calls[0]?.[1] as { action: string }).action).toBe('upload_chunk');
    expect((postSpy.mock.calls.at(-1)?.[1] as { action: string }).action).toBe('finalize');
    expect(receipt.filename).toBe('GSIH-0005_Matias_Ignacio_Rojas_Fuentes.pdf');
  });

  it('traduce respuesta HTTP 409 en DuplicateSubmissionError con contexto previo', async () => {
    const sample = createSampleBundle(2027);
    const client = new ApiClient('https://example.netlify.app/.netlify/functions');
    vi.spyOn(client, 'post').mockRejectedValue(
      new ApiError('Duplicado', 409, undefined, {
        message: 'Ya existe un expediente para este RUT.',
        duplicate: {
          beneficiaryName: 'Matías Ignacio Rojas Fuentes',
          beneficiaryRut: '24.618.305-8',
          previousSubmittedAt: '2026-12-09',
          previousFilename: 'GSIH-0001_Matias_Ignacio_Rojas_Fuentes.pdf',
          previousVersion: 1,
        },
      }),
    );

    const service = new HttpSubmissionService(client);
    await expect(
      service.submitPdfBundle(sample, {
        pdfBytes: new Uint8Array([37, 80, 68, 70]),
        filename: 'GSIH_Matias_Ignacio_Rojas_Fuentes.pdf',
        pageCount: 5,
      }),
    ).rejects.toBeInstanceOf(DuplicateSubmissionError);
  });
});

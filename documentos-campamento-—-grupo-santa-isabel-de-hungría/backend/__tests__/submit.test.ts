import { describe, expect, it, vi } from 'vitest';
import { createSubmitHandler } from '../netlify/functions/submitHandler';
import { escapeHtml, normalizeUnitCode, sanitizeSheetCell } from '../shared/sanitize';
import {
  cleanRut,
  isValidChilePhone,
  isValidEmail,
  isValidPdfBase64,
  validateRut,
  validateSubmissionPayload,
} from '../shared/validation';

const VALID_PDF_BASE64 = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n').toString('base64');

function buildValidMetadata(overrides: Record<string, unknown> = {}) {
  return {
    submissionId: 'sub_test_12345',
    campName: 'CAMVER 2027',
    campYear: '2027',
    ciudad: 'Santiago',
    fechaTexto: '2027-01-10',
    nombreApoderado: 'Carolina Fuentes Soto',
    rutApoderado: '15.432.891-2',
    correoApoderado: 'carolina@correo.cl',
    nombreBeneficiario: 'Matías Ignacio Rojas',
    rutBeneficiario: '24.618.305-8',
    unidad: 'AVANZADA',
    contacto1Nombre: 'Carolina Fuentes',
    contacto1Parentesco: 'Madre',
    contacto1Telefono: '+56 9 8412 3390',
    contacto2Nombre: '',
    contacto2Parentesco: '',
    contacto2Telefono: '',
    alertaMedica: true,
    attachmentsCount: 1,
    submittedAtClient: '2027-01-10T12:00:00.000Z',
    ...overrides,
  };
}

describe('backend sanitize & validation', () => {
  it('previene formula injection en celdas de Google Sheets y conserva teléfonos +56 como texto', () => {
    expect(sanitizeSheetCell('=cmd|"/c calc"!A0')).toBe("'=cmd|\"/c calc\"!A0");
    expect(sanitizeSheetCell('+56 9 8412 3390')).toBe("'+56 9 8412 3390");
    expect(sanitizeSheetCell('-1+1')).toBe("'-1+1");
    expect(sanitizeSheetCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(sanitizeSheetCell('Matías Rojas')).toBe('Matías Rojas');
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;',
    );
  });

  it('valida RUT Módulo 11, correo, teléfono chileno, unidades oficiales y magic bytes %PDF-', () => {
    expect(cleanRut('15.432.891-2')).toBe('154328912');
    expect(validateRut('15.432.891-2')).toBe(true);
    expect(validateRut('15.432.891-9')).toBe(false);
    expect(isValidEmail('familia@correo.cl')).toBe(true);
    expect(isValidEmail('sin-arroba')).toBe(false);
    expect(isValidChilePhone('+56 9 8412 3390')).toBe(true);
    expect(isValidChilePhone('+56 9 12')).toBe(false);
    expect(normalizeUnitCode('Bandada')).toBe('GOLONDRINAS');
    expect(normalizeUnitCode('compañia')).toBe('COMPAÑÍA');
    expect(normalizeUnitCode('Inventada')).toBeNull();

    expect(isValidPdfBase64(VALID_PDF_BASE64)).toBe(true);
    expect(isValidPdfBase64(Buffer.from('PNG_FAKE_BYTES').toString('base64'))).toBe(false);
  });

  it('rechaza payloads sin firma PDF válida o con RUT/unidad inválida y acepta envíos válidos', () => {
    const badPdf = validateSubmissionPayload({
      action: 'submit',
      duplicateAction: 'ask',
      metadata: buildValidMetadata(),
      pdf: {
        filename: 'GSIH_Matias_Rojas.pdf',
        mimeType: 'application/pdf',
        pageCount: 5,
        sizeBytes: 2048,
        base64: Buffer.from('NO_ES_PDF_REAL').toString('base64'),
      },
    });
    expect(badPdf.ok).toBe(false);

    const badUnit = validateSubmissionPayload({
      action: 'submit',
      duplicateAction: 'ask',
      metadata: buildValidMetadata({ unidad: 'NoExiste' }),
      pdf: {
        filename: 'GSIH_Matias_Rojas.pdf',
        mimeType: 'application/pdf',
        pageCount: 5,
        sizeBytes: 2048,
        base64: VALID_PDF_BASE64,
      },
    });
    expect(badUnit.ok).toBe(false);

    const valid = validateSubmissionPayload({
      action: 'submit',
      duplicateAction: 'ask',
      metadata: buildValidMetadata({ unidad: 'Compañía' }),
      pdf: {
        filename: 'GSIH_Matias_Rojas.pdf',
        mimeType: 'application/pdf',
        pageCount: 5,
        sizeBytes: 2048,
        base64: VALID_PDF_BASE64,
      },
    });
    expect(valid.ok).toBe(true);
    if (valid.ok && valid.value.action === 'submit') {
      expect(valid.value.metadata.unidad).toBe('COMPAÑÍA');
      expect(valid.value.metadata.alertaMedica).toBe(true);
    }
  });
});

describe('Netlify Function handler (submit.mts)', () => {
  const testEnv = (key: string) => {
    if (key === 'CAMVER_APPS_SCRIPT_URL') return 'https://script.google.com/macros/s/demo/exec';
    if (key === 'CAMVER_SHARED_SECRET') return 'secret-token-123';
    return undefined;
  };

  it('rechaza métodos distintos de POST con 405 y falta de configuración con 503', async () => {
    const handler = createSubmitHandler({ getEnv: testEnv });
    const getRes = await handler(new Request('https://gsih.netlify.app/.netlify/functions/submit'));
    expect(getRes.status).toBe(405);

    const unconfigured = createSubmitHandler({ getEnv: () => undefined });
    const noEnvRes = await unconfigured(
      new Request('https://gsih.netlify.app/.netlify/functions/submit', {
        method: 'POST',
        body: '{}',
      }),
    );
    expect(noEnvRes.status).toBe(503);
  });

  it('reenvía con clave secreta a Apps Script y traduce 409 de duplicado correctamente', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          statusCode: 409,
          ok: false,
          message: 'Ya existe un expediente activo.',
          duplicate: {
            beneficiaryName: 'Matías Ignacio Rojas',
            beneficiaryRut: '24.618.305-8',
            previousSubmittedAt: '2027-01-09 18:00:00',
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const handler = createSubmitHandler({ getEnv: testEnv, fetchImpl: fetchMock });
    const res = await handler(
      new Request('https://gsih.netlify.app/.netlify/functions/submit', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'https://gsih.netlify.app',
        },
        body: JSON.stringify({
          action: 'submit',
          duplicateAction: 'ask',
          metadata: buildValidMetadata(),
          pdf: {
            filename: 'GSIH_Matias_Rojas.pdf',
            mimeType: 'application/pdf',
            pageCount: 5,
            sizeBytes: 2048,
            base64: VALID_PDF_BASE64,
          },
        }),
      }),
    );

    expect(res.status).toBe(409);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const sentBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(sentBody.secret).toBe('secret-token-123');
    expect(sentBody.logoUrl).toBe('https://gsih.netlify.app/assets/logo-santa-isabel.png');

    const bodyJson = (await res.json()) as { duplicate?: { beneficiaryRut: string } };
    expect(bodyJson.duplicate?.beneficiaryRut).toBe('24.618.305-8');
  });

  it('devuelve 502 descriptivo si Apps Script responde página HTML de acceso en lugar de JSON', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('<html><title>accounts.google.com ServiceLogin</title></html>', {
        status: 200,
      }),
    );

    const handler = createSubmitHandler({ getEnv: testEnv, fetchImpl: fetchMock });
    const res = await handler(
      new Request('https://gsih.netlify.app/.netlify/functions/submit', {
        method: 'POST',
        body: JSON.stringify({
          action: 'submit',
          duplicateAction: 'ask',
          metadata: buildValidMetadata(),
          pdf: {
            filename: 'GSIH_Matias_Rojas.pdf',
            mimeType: 'application/pdf',
            pageCount: 5,
            sizeBytes: 2048,
            base64: VALID_PDF_BASE64,
          },
        }),
      }),
    );

    expect(res.status).toBe(502);
    const json = (await res.json()) as { code: string; message: string };
    expect(json.code).toBe('UPSTREAM_INVALID_RESPONSE');
    expect(json.message).toContain('Cualquier usuario');
  });
});

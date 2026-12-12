import { validateSubmissionPayload } from '../../shared/validation';

export interface SubmitHandlerDeps {
  getEnv?: (key: string) => string | undefined;
  fetchImpl?: typeof fetch;
}

function defaultGetEnv(key: string): string | undefined {
  const netlifyGlobal = (
    globalThis as unknown as {
      Netlify?: { env?: { get?: (name: string) => string | undefined } };
    }
  ).Netlify;

  const fromNetlify = netlifyGlobal?.env?.get?.(key);
  if (typeof fromNetlify === 'string' && fromNetlify.trim()) {
    return fromNetlify.trim();
  }

  if (typeof process !== 'undefined' && typeof process.env?.[key] === 'string') {
    const val = process.env[key]?.trim();
    return val || undefined;
  }

  return undefined;
}

function jsonResponse(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function resolveSiteOrigin(req: Request): string {
  try {
    const originHeader = req.headers.get('origin');
    if (originHeader && /^https?:\/\//i.test(originHeader)) {
      return originHeader.replace(/\/+$/, '');
    }
    const parsed = new URL(req.url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch {
    // Ignorar URL relativa sin origen
  }
  return '';
}

function isValidAppsScriptUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === 'script.google.com';
  } catch {
    return false;
  }
}

export function createSubmitHandler(deps: SubmitHandlerDeps = {}) {
  const getEnv = deps.getEnv ?? defaultGetEnv;
  const fetchFn = deps.fetchImpl ?? fetch;

  return async (req: Request): Promise<Response> => {
    if (req.method !== 'POST') {
      return jsonResponse({ ok: false, message: 'Método no permitido. Utilice POST.' }, 405);
    }

    const appsScriptUrl = getEnv('CAMVER_APPS_SCRIPT_URL');
    const sharedSecret = getEnv('CAMVER_SHARED_SECRET');

    if (!appsScriptUrl || !sharedSecret) {
      return jsonResponse(
        {
          ok: false,
          code: 'SERVER_NOT_CONFIGURED',
          message:
            'Faltan variables de configuración en Netlify (CAMVER_APPS_SCRIPT_URL o CAMVER_SHARED_SECRET).',
        },
        503,
      );
    }

    if (!isValidAppsScriptUrl(appsScriptUrl)) {
      return jsonResponse(
        {
          ok: false,
          code: 'INVALID_BACKEND_URL',
          message: 'La URL de Google Apps Script configurada en Netlify no es válida.',
        },
        500,
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return jsonResponse(
        { ok: false, message: 'El cuerpo enviado no es un JSON válido.' },
        400,
      );
    }

    const validation = validateSubmissionPayload(rawBody);
    if (!validation.ok) {
      return jsonResponse({ ok: false, message: validation.message }, validation.status);
    }

    const logoOverride = getEnv('CAMVER_LOGO_URL');
    const siteOrigin = resolveSiteOrigin(req);
    const forwardPayload = {
      ...validation.value,
      secret: sharedSecret,
      logoUrl: logoOverride || (siteOrigin ? `${siteOrigin}/assets/logo-santa-isabel.png` : ''),
    };

    try {
      const upstream = await fetchFn(appsScriptUrl, {
        method: 'POST',
        headers: {
          'content-type': 'text/plain;charset=utf-8',
          accept: 'application/json',
        },
        redirect: 'follow',
        body: JSON.stringify(forwardPayload),
        signal: AbortSignal.timeout(50_000),
      });

      const rawText = await upstream.text();
      let parsed: Record<string, unknown>;

      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        const looksLikeGoogleLogin =
          rawText.includes('ServiceLogin') || rawText.includes('accounts.google.com');
        return jsonResponse(
          {
            ok: false,
            code: 'UPSTREAM_INVALID_RESPONSE',
            message: looksLikeGoogleLogin
              ? 'Google Apps Script devolvió una pantalla de acceso. Verifica que el Web App esté implementado como "Cualquier usuario".'
              : 'El servicio de Google Apps Script devolvió una respuesta inesperada.',
          },
          502,
        );
      }

      const logicalStatus =
        typeof parsed.statusCode === 'number' &&
        parsed.statusCode >= 200 &&
        parsed.statusCode < 600
          ? parsed.statusCode
          : upstream.ok
            ? 200
            : 502;

      const { statusCode: _omitStatus, ...clientBody } = parsed;
      return jsonResponse(clientBody, logicalStatus);
    } catch (error) {
      const isTimeout = error instanceof Error && error.name === 'TimeoutError';
      return jsonResponse(
        {
          ok: false,
          code: isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_ERROR',
          message: isTimeout
            ? 'El servidor de Google tardó demasiado en responder. Intente nuevamente.'
            : 'No fue posible comunicarse con Google Drive/Sheets en este momento. Intente nuevamente.',
        },
        502,
      );
    }
  };
}

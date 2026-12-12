export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly payload?: unknown;

  constructor(message: string, status: number, code?: string, payload?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

export interface ApiRequestOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export function resolveApiBaseUrl(explicitBaseUrl?: string): string {
  const raw =
    explicitBaseUrl !== undefined
      ? explicitBaseUrl
      : typeof import.meta !== 'undefined' && typeof import.meta.env?.VITE_API_BASE_URL === 'string'
        ? import.meta.env.VITE_API_BASE_URL
        : '';

  return raw.trim().replace(/\/+$/, '');
}

export function isApiConfigured(explicitBaseUrl?: string): boolean {
  return resolveApiBaseUrl(explicitBaseUrl).length > 0;
}

/**
 * Cliente HTTP tipado listo para conectarse con un futuro backend/ vía VITE_API_BASE_URL.
 * Permanece inactivo en modo local-only cuando VITE_API_BASE_URL está vacío.
 */
export class ApiClient {
  readonly baseUrl: string;
  private readonly defaultTimeoutMs: number;

  constructor(baseUrl?: string, defaultTimeoutMs = 15000) {
    this.baseUrl = resolveApiBaseUrl(baseUrl);
    this.defaultTimeoutMs = defaultTimeoutMs;
  }

  get enabled(): boolean {
    return this.baseUrl.length > 0;
  }

  async request<TResponse, TBody = unknown>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    body?: TBody,
    options: ApiRequestOptions = {},
  ): Promise<TResponse> {
    if (!this.enabled) {
      throw new ApiError(
        'Cliente API inactivo: configure VITE_API_BASE_URL para habilitar llamadas al backend.',
        0,
        'API_NOT_CONFIGURED',
      );
    }

    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = `${this.baseUrl}${normalizedPath}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      options.timeoutMs ?? this.defaultTimeoutMs,
    );

    const onExternalAbort = () => controller.abort();
    options.signal?.addEventListener('abort', onExternalAbort, { once: true });

    try {
      const response = await fetch(url, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...options.headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') ?? '';
      const parsedPayload = contentType.includes('application/json')
        ? ((await response.json()) as unknown)
        : await response.text();

      if (!response.ok) {
        const message =
          typeof parsedPayload === 'object' &&
          parsedPayload !== null &&
          'message' in parsedPayload &&
          typeof (parsedPayload as { message?: unknown }).message === 'string'
            ? (parsedPayload as { message: string }).message
            : `Error HTTP ${response.status} al consultar ${normalizedPath}`;
        throw new ApiError(message, response.status, undefined, parsedPayload);
      }

      return parsedPayload as TResponse;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      const isTimeoutAbort =
        controller.signal.aborted && !(options.signal?.aborted ?? false);
      if (isTimeoutAbort || (error instanceof Error && error.name === 'AbortError')) {
        throw new ApiError(
          'El envío tardó demasiado en responder. Revise su conexión e intente nuevamente.',
          408,
          'REQUEST_TIMEOUT',
          error,
        );
      }
      throw new ApiError(
        error instanceof Error ? error.message : 'Error de red al comunicarse con el servidor.',
        0,
        'NETWORK_ERROR',
        error,
      );
    } finally {
      clearTimeout(timeoutId);
      options.signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  get<TResponse>(path: string, options?: ApiRequestOptions): Promise<TResponse> {
    return this.request<TResponse>('GET', path, undefined, options);
  }

  post<TResponse, TBody = unknown>(
    path: string,
    body: TBody,
    options?: ApiRequestOptions,
  ): Promise<TResponse> {
    return this.request<TResponse, TBody>('POST', path, body, options);
  }

  put<TResponse, TBody = unknown>(
    path: string,
    body: TBody,
    options?: ApiRequestOptions,
  ): Promise<TResponse> {
    return this.request<TResponse, TBody>('PUT', path, body, options);
  }

  delete<TResponse>(path: string, options?: ApiRequestOptions): Promise<TResponse> {
    return this.request<TResponse>('DELETE', path, undefined, options);
  }
}

export function createApiClient(baseUrl?: string): ApiClient {
  return new ApiClient(baseUrl);
}

export const apiClient = createApiClient();

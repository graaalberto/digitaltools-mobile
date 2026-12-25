import { clearAccessToken, getAccessToken } from '@/services/storage';
import type { ApiErrorCode, EffectiveAccessState } from '@/types';

const DEFAULT_TIMEOUT_MS = 15000;

export function getApiBaseUrl(): string {
  const raw = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');
  if (!raw || /SUBSTITUIR|<|>|seu-subdominio/i.test(raw)) return '';
  try {
    const url = new URL(raw);
    if ((url.protocol !== 'http:' && url.protocol !== 'https:') || !url.host) return '';
    return raw;
  } catch {
    return '';
  }
}

export function isApiConfigured(): boolean {
  return getApiBaseUrl().length > 0;
}

function isPrivateNetworkHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '10.0.2.2' ||
    /^10\./.test(hostname) ||
    /^192\.168\./.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
  );
}

export class ApiError extends Error {
  status: number;
  code?: ApiErrorCode;
  accessState?: EffectiveAccessState;
  expiresAt?: string | null;
  isNetworkError: boolean;
  isTimeout: boolean;

  constructor(
    message: string,
    options: {
      status?: number;
      code?: ApiErrorCode;
      accessState?: EffectiveAccessState;
      expiresAt?: string | null;
      isNetworkError?: boolean;
      isTimeout?: boolean;
    } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status ?? 0;
    this.code = options.code;
    this.accessState = options.accessState;
    this.expiresAt = options.expiresAt;
    this.isNetworkError = Boolean(options.isNetworkError);
    this.isTimeout = Boolean(options.isTimeout);
  }
}

type SessionExpiredListener = (reason: 'expired' | 'blocked', message: string) => void;
const sessionExpiredListeners = new Set<SessionExpiredListener>();

export function onSessionInvalidated(listener: SessionExpiredListener): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

function notifySessionInvalidated(reason: 'expired' | 'blocked', message: string): void {
  for (const listener of sessionExpiredListeners) {
    listener(reason, message);
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
  skipAuth?: boolean;
  /** Permite receber respostas 403/404 estruturadas sem acionar invalidação global de sessão. */
  suppressSessionInvalidation?: boolean;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError(
      'URL da API não configurada. Defina EXPO_PUBLIC_API_URL no ficheiro .env da app mobile.',
      { status: 0, isNetworkError: true },
    );
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options.headers,
  };

  if (options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (!options.skipAuth) {
    const token = await getAccessToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const configuredUrl = new URL(baseUrl);
  const localNetworkMessage = isPrivateNetworkHost(configuredUrl.hostname)
    ? `Não foi possível contactar a API local em ${configuredUrl.host}. Confirme que o telefone está na mesma rede Wi-Fi, que o servidor está ligado e que o IP configurado é o atual. Endereços locais não funcionam através de 4G/5G.`
    : 'Não foi possível contactar o servidor DIGITAL TOOLS. Verifique a ligação à internet e o endereço da API.';

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    const isAbort = err instanceof Error && err.name === 'AbortError';
    throw new ApiError(
      isAbort
        ? 'O servidor demorou demasiado a responder. Verifique a sua ligação e tente novamente.'
        : localNetworkMessage,
      { status: 0, isNetworkError: true, isTimeout: isAbort },
    );
  } finally {
    clearTimeout(timeoutId);
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? ((await response.json().catch(() => null)) as Record<string, unknown> | null)
    : null;

  if (!response.ok) {
    const message =
      (payload && typeof payload.error === 'string' && payload.error) ||
      `Erro na comunicação com o servidor (${response.status}).`;
    const code = payload && typeof payload.code === 'string' ? (payload.code as ApiErrorCode) : undefined;
    const accessState =
      payload && typeof payload.accessState === 'string'
        ? (payload.accessState as EffectiveAccessState)
        : undefined;
    const expiresAt =
      payload && (typeof payload.expiresAt === 'string' || payload.expiresAt === null)
        ? (payload.expiresAt as string | null)
        : undefined;

    if (!options.skipAuth && !options.suppressSessionInvalidation) {
      if (response.status === 401 && code !== 'INVALID_CREDENTIALS') {
        await clearAccessToken();
        notifySessionInvalidated('expired', message);
      } else if (response.status === 403 && code === 'ACCOUNT_BLOCKED') {
        await clearAccessToken();
        notifySessionInvalidated('blocked', message);
      }
    }

    throw new ApiError(message, {
      status: response.status,
      code,
      accessState,
      expiresAt,
    });
  }

  return (payload ?? ({} as unknown)) as T;
}

import { type HighScoreRecord } from './recordsStorage';

export interface SubmitRecordInput {
  fecha: string;
  jugador: string;
  rivales: string;
  puntos: number;
}

export interface SubmitRecordResponse {
  ok: boolean;
  updated?: boolean;
  record?: HighScoreRecord;
  error?: string;
}

function getApiConfig(): { url: string; token: string } {
  const url = (import.meta.env.VITE_RECORD_API_URL ?? '').trim();
  const token = (import.meta.env.VITE_RECORD_API_TOKEN ?? '').trim();
  return { url, token };
}

export function isRecordApiConfigured(): boolean {
  const { url } = getApiConfig();
  return url.length > 0;
}

function normalizeRecord(raw: unknown): HighScoreRecord | null {
  if (!raw || typeof raw !== 'object') return null;

  const obj = raw as Record<string, unknown>;
  const candidate =
    (obj.record && typeof obj.record === 'object'
      ? (obj.record as Record<string, unknown>)
      : null) ??
    (obj.data && typeof obj.data === 'object'
      ? (obj.data as Record<string, unknown>)
      : null) ??
    obj;

  const puntos = Number(candidate.puntos);
  const jugador =
    typeof candidate.jugador === 'string' ? candidate.jugador.trim() : '';
  const fecha = typeof candidate.fecha === 'string' ? candidate.fecha.trim() : '';
  const rivalesRaw = candidate.rivales;
  const rivales = Array.isArray(rivalesRaw)
    ? rivalesRaw.map(String).join(', ')
    : typeof rivalesRaw === 'string'
      ? rivalesRaw.trim()
      : '';

  if (!jugador || !Number.isFinite(puntos) || puntos <= 0) {
    return null;
  }

  return {
    fecha,
    jugador,
    rivales,
    puntos,
    syncedAt: new Date().toISOString(),
  };
}

/**
 * Consulta el récord vigente en Google Apps Script con timeout corto.
 */
export async function fetchHighScore(
  timeoutMs = 5000,
): Promise<HighScoreRecord | null> {
  const { url } = getApiConfig();
  if (!url) {
    throw new Error('VITE_RECORD_API_URL no está configurada.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} al consultar récord.`);
    }

    const json: unknown = await response.json();
    return normalizeRecord(json);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Envía un posible nuevo récord al Web App de Google Apps Script.
 * Usa `Content-Type: text/plain;charset=utf-8` para evitar preflight CORS.
 */
export async function submitIfNewRecord(
  input: SubmitRecordInput,
  timeoutMs = 6000,
): Promise<SubmitRecordResponse> {
  const { url, token } = getApiConfig();
  if (!url) {
    return { ok: false, error: 'VITE_RECORD_API_URL no está configurada.' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        token,
        fecha: input.fecha,
        jugador: input.jugador,
        rivales: input.rivales,
        puntos: input.puntos,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return { ok: false, error: `Error HTTP ${response.status}` };
    }

    const data = (await response.json()) as {
      ok?: boolean;
      updated?: boolean;
      record?: unknown;
      error?: string;
    };

    if (data && data.ok === false) {
      return { ok: false, error: data.error ?? 'Rechazado por el servidor.' };
    }

    const normalized = normalizeRecord(data?.record ?? data);
    return {
      ok: true,
      updated: data?.updated,
      record: normalized ?? undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error de red al enviar récord.',
    };
  } finally {
    clearTimeout(timer);
  }
}

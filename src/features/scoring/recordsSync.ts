import {
  fetchHighScore,
  isRecordApiConfigured,
  submitIfNewRecord,
} from './recordsApi';
import {
  clearPendingRecords,
  enqueuePendingRecord,
  type HighScoreRecord,
  peekPendingRecords,
  type PendingRecord,
  readRecordCache,
  replacePendingRecords,
  writeRecordCache,
} from './recordsStorage';

export type RecordSyncStatus =
  | 'synced'
  | 'offline_cache'
  | 'pending_sync'
  | 'empty';

export interface LoadRecordResult {
  record: HighScoreRecord | null;
  status: RecordSyncStatus;
  pendingCount: number;
}

export interface EvaluateRecordResult {
  isNewRecord: boolean;
  syncStatus: 'synced' | 'pending_sync' | 'not_applicable';
  record: HighScoreRecord | null;
}

function isOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

function getEffectiveStatus(
  record: HighScoreRecord | null,
  pendingCount: number,
  online: boolean,
): RecordSyncStatus {
  if (pendingCount > 0) return 'pending_sync';
  if (!record) return 'empty';
  return online ? 'synced' : 'offline_cache';
}

function getMaxKnownPoints(
  cache: HighScoreRecord | null,
  pending: PendingRecord[],
): number {
  const pendingMax = pending.reduce(
    (max, item) => (item.puntos > max ? item.puntos : max),
    0,
  );
  return Math.max(cache?.puntos ?? 0, pendingMax);
}

/**
 * Devuelve inmediatamente el récord desde caché local y, si hay conexión,
 * revalida en segundo plano contra Google Apps Script.
 */
export function loadRecordWithCache(
  onRevalidated?: (result: LoadRecordResult) => void,
): LoadRecordResult {
  const cache = readRecordCache();
  const pending = peekPendingRecords();
  const online = isOnline();

  const initial: LoadRecordResult = {
    record: cache,
    status: getEffectiveStatus(cache, pending.length, online),
    pendingCount: pending.length,
  };

  if (online && isRecordApiConfigured()) {
    void fetchHighScore()
      .then((remote) => {
        const latestPending = peekPendingRecords();
        const currentCache = readRecordCache();

        if (remote && (!currentCache || remote.puntos >= currentCache.puntos)) {
          writeRecordCache(remote);
          onRevalidated?.({
            record: remote,
            status: getEffectiveStatus(remote, latestPending.length, true),
            pendingCount: latestPending.length,
          });
        } else {
          onRevalidated?.({
            record: currentCache,
            status: getEffectiveStatus(currentCache, latestPending.length, true),
            pendingCount: latestPending.length,
          });
        }
      })
      .catch(() => {
        const latestPending = peekPendingRecords();
        const currentCache = readRecordCache();
        onRevalidated?.({
          record: currentCache,
          status:
            latestPending.length > 0
              ? 'pending_sync'
              : currentCache
                ? 'offline_cache'
                : 'empty',
          pendingCount: latestPending.length,
        });
      });
  }

  return initial;
}

/**
 * Drena la cola FIFO de récords pendientes cuando hay conexión.
 */
export async function flushPendingQueue(): Promise<{
  flushed: number;
  remaining: number;
  ok: boolean;
}> {
  const pending = peekPendingRecords();
  if (pending.length === 0) {
    return { flushed: 0, remaining: 0, ok: true };
  }

  if (!isOnline() || !isRecordApiConfigured()) {
    return { flushed: 0, remaining: pending.length, ok: false };
  }

  let flushed = 0;

  for (let i = 0; i < pending.length; i++) {
    const item = pending[i];
    const res = await submitIfNewRecord({
      fecha: item.fecha,
      jugador: item.jugador,
      rivales: item.rivales,
      puntos: item.puntos,
    });

    if (!res.ok) {
      replacePendingRecords(pending.slice(i));
      return {
        flushed,
        remaining: pending.length - i,
        ok: false,
      };
    }

    flushed++;
    if (res.record) {
      writeRecordCache(res.record);
    } else {
      const currentCache = readRecordCache();
      if (!currentCache || item.puntos >= currentCache.puntos) {
        writeRecordCache({
          fecha: item.fecha,
          jugador: item.jugador,
          rivales: item.rivales,
          puntos: item.puntos,
          syncedAt: new Date().toISOString(),
        });
      }
    }
  }

  clearPendingRecords();
  return { flushed, remaining: 0, ok: true };
}

/**
 * Evalúa al ganador al finalizar la Mano 4 contra el máximo conocido.
 * Solo intenta POST (o encola si está offline / falla) cuando supera el récord.
 */
export async function evaluateAndPublishRecord(
  winner: string,
  rivals: string[],
  totalPoints: number,
): Promise<EvaluateRecordResult> {
  const cache = readRecordCache();
  const pending = peekPendingRecords();
  const maxKnown = getMaxKnownPoints(cache, pending);

  if (totalPoints <= maxKnown) {
    return {
      isNewRecord: false,
      syncStatus: 'not_applicable',
      record: cache,
    };
  }

  const fecha = new Date().toISOString().slice(0, 10);
  const rivales = rivals.join(', ');
  const newRecord: HighScoreRecord = {
    fecha,
    jugador: winner,
    rivales,
    puntos: totalPoints,
  };

  // Actualizar caché local inmediatamente para reflejar el nuevo récord en UI
  writeRecordCache(newRecord);

  if (!isOnline() || !isRecordApiConfigured()) {
    enqueuePendingRecord(newRecord);
    return {
      isNewRecord: true,
      syncStatus: 'pending_sync',
      record: newRecord,
    };
  }

  const response = await submitIfNewRecord(newRecord);
  if (response.ok) {
    const syncedRecord: HighScoreRecord = response.record ?? {
      ...newRecord,
      syncedAt: new Date().toISOString(),
    };
    writeRecordCache(syncedRecord);
    return {
      isNewRecord: true,
      syncStatus: 'synced',
      record: syncedRecord,
    };
  }

  enqueuePendingRecord(newRecord);
  return {
    isNewRecord: true,
    syncStatus: 'pending_sync',
    record: newRecord,
  };
}

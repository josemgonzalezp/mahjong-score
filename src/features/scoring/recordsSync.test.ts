import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearPendingRecords,
  clearRecordCache,
  peekPendingRecords,
  writeRecordCache,
} from './recordsStorage';
import {
  evaluateAndPublishRecord,
  flushPendingQueue,
  loadRecordWithCache,
} from './recordsSync';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('recordsSync (offline-first & queue)', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('VITE_RECORD_API_URL', 'https://script.google.com/macros/s/test/exec');
    vi.stubEnv('VITE_RECORD_API_TOKEN', 'secret-token');
    clearRecordCache();
    clearPendingRecords();
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('carga desde caché sin errores cuando no hay red', () => {
    vi.stubGlobal('navigator', { onLine: false });
    writeRecordCache({
      fecha: '2026-12-30',
      jugador: 'Ana',
      rivales: 'Luis, Marta, Carlos',
      puntos: 1500,
    });

    const res = loadRecordWithCache();
    expect(res.record?.jugador).toBe('Ana');
    expect(res.record?.puntos).toBe(1500);
    expect(res.status).toBe('offline_cache');
    expect(res.pendingCount).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('encola el nuevo récord cuando está offline y marca pending_sync', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    writeRecordCache({
      fecha: '2026-12-30',
      jugador: 'Ana',
      rivales: 'Luis, Marta, Carlos',
      puntos: 1500,
    });

    const result = await evaluateAndPublishRecord(
      'Luis',
      ['Ana', 'Marta', 'Carlos'],
      2100,
    );

    expect(result.isNewRecord).toBe(true);
    expect(result.syncStatus).toBe('pending_sync');
    const pending = peekPendingRecords();
    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({
      jugador: 'Luis',
      rivales: 'Ana, Marta, Carlos',
      puntos: 2100,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('drena la cola FIFO cuando vuelve la red y limpia record_pending_queue_v1', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    await evaluateAndPublishRecord('Luis', ['Ana', 'Marta', 'Carlos'], 2100);
    expect(peekPendingRecords()).toHaveLength(1);

    vi.stubGlobal('navigator', { onLine: true });
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        updated: true,
        record: {
          fecha: '2026-12-31',
          jugador: 'Luis',
          rivales: 'Ana, Marta, Carlos',
          puntos: 2100,
        },
      }),
    });

    const flushResult = await flushPendingQueue();
    expect(flushResult).toEqual({ flushed: 1, remaining: 0, ok: true });
    expect(peekPendingRecords()).toHaveLength(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'Content-Type': 'text/plain;charset=utf-8' });
    expect(JSON.parse(String(init.body))).toMatchObject({
      token: 'secret-token',
      jugador: 'Luis',
      puntos: 2100,
    });
  });

  it('no dispara POST ni encola si el puntaje es menor o igual al récord vigente', async () => {
    vi.stubGlobal('navigator', { onLine: true });
    writeRecordCache({
      fecha: '2026-12-30',
      jugador: 'Ana',
      rivales: 'Luis, Marta, Carlos',
      puntos: 1500,
    });

    const equalRes = await evaluateAndPublishRecord(
      'Marta',
      ['Ana', 'Luis', 'Carlos'],
      1500,
    );
    const lowerRes = await evaluateAndPublishRecord(
      'Marta',
      ['Ana', 'Luis', 'Carlos'],
      1200,
    );

    expect(equalRes.isNewRecord).toBe(false);
    expect(lowerRes.isNewRecord).toBe(false);
    expect(peekPendingRecords()).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

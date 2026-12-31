export const RECORD_CACHE_KEY = 'record_cache_v1';
export const RECORD_PENDING_QUEUE_KEY = 'record_pending_queue_v1';

export interface HighScoreRecord {
  fecha: string;
  jugador: string;
  rivales: string;
  puntos: number;
  syncedAt?: string;
}

export interface PendingRecord {
  fecha: string;
  jugador: string;
  rivales: string;
  puntos: number;
  queuedAt: string;
}

function isValidRecordShape(value: unknown): value is HighScoreRecord {
  if (!value || typeof value !== 'object') return false;
  const rec = value as Partial<HighScoreRecord>;
  return (
    typeof rec.jugador === 'string' &&
    typeof rec.rivales === 'string' &&
    typeof rec.fecha === 'string' &&
    typeof rec.puntos === 'number' &&
    Number.isFinite(rec.puntos)
  );
}

export function readRecordCache(): HighScoreRecord | null {
  try {
    const raw = localStorage.getItem(RECORD_CACHE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidRecordShape(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeRecordCache(record: HighScoreRecord): void {
  try {
    localStorage.setItem(RECORD_CACHE_KEY, JSON.stringify(record));
  } catch {
    // Ignorar errores de almacenamiento privado o cuota
  }
}

export function clearRecordCache(): void {
  try {
    localStorage.removeItem(RECORD_CACHE_KEY);
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function peekPendingRecords(): PendingRecord[] {
  try {
    const raw = localStorage.getItem(RECORD_PENDING_QUEUE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PendingRecord =>
        isValidRecordShape(item) && typeof (item as PendingRecord).queuedAt === 'string',
    );
  } catch {
    return [];
  }
}

export function enqueuePendingRecord(
  record: Omit<PendingRecord, 'queuedAt'>,
): PendingRecord[] {
  const queue = peekPendingRecords();
  const next: PendingRecord[] = [
    ...queue,
    {
      ...record,
      queuedAt: new Date().toISOString(),
    },
  ];
  try {
    localStorage.setItem(RECORD_PENDING_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Ignorar errores de almacenamiento
  }
  return next;
}

export function replacePendingRecords(records: PendingRecord[]): void {
  try {
    if (records.length === 0) {
      localStorage.removeItem(RECORD_PENDING_QUEUE_KEY);
    } else {
      localStorage.setItem(RECORD_PENDING_QUEUE_KEY, JSON.stringify(records));
    }
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function clearPendingRecords(): void {
  try {
    localStorage.removeItem(RECORD_PENDING_QUEUE_KEY);
  } catch {
    // Ignorar errores de almacenamiento
  }
}

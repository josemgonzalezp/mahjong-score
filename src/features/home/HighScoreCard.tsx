import { useEffect, useState } from 'react';
import {
  flushPendingQueue,
  loadRecordWithCache,
  type LoadRecordResult,
} from '../scoring/recordsSync';
import { formatRecordDate } from './formatRecordDate';

export function HighScoreCard() {
  const [state, setState] = useState<LoadRecordResult>(() => loadRecordWithCache());
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    const refresh = () => {
      const immediate = loadRecordWithCache((revalidated) => {
        setState(revalidated);
      });
      setState(immediate);
    };

    refresh();

    const handleOnline = () => {
      void flushPendingQueue().then(() => {
        refresh();
      });
    };

    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const handleRetrySync = async () => {
    setIsRetrying(true);
    try {
      await flushPendingQueue();
      const updated = loadRecordWithCache((revalidated) => {
        setState(revalidated);
      });
      setState(updated);
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <section className="card record-card" aria-label="Récord Histórico">
      <h2 className="section-title">Récord Vigente</h2>

      {state.record ? (
        <div className="stack" style={{ gap: '8px' }}>
          <div className="score-record">{state.record.puntos} pts</div>
          <div>
            <strong>Jugador:</strong> {state.record.jugador}
          </div>
          {state.record.rivales && (
            <div className="text-muted">
              <strong>Rivales:</strong> {state.record.rivales}
            </div>
          )}
          <div className="text-muted">
            <strong>Fecha:</strong> {formatRecordDate(state.record.fecha)}
          </div>
        </div>
      ) : (
        <p className="text-muted">Aún no hay récords registrados</p>
      )}

      {state.pendingCount > 0 && (
        <button
          type="button"
          className="btn btn-outline"
          disabled={isRetrying}
          onClick={() => void handleRetrySync()}
        >
          {isRetrying ? 'Sincronizando...' : 'Reintentar sync'}
        </button>
      )}
    </section>
  );
}

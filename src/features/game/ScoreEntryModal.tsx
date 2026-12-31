import { useState } from 'react';
import {
  BASE_STEP,
  calculateAssistedScore,
  DOUBLES_OPTIONS,
  MAX_BASE,
  MIN_BASE,
} from '../scoring/scoringUtils';

interface ScoreEntryModalProps {
  playerName: string;
  handNumber: number;
  initialScore: number | null;
  onSave: (score: number) => void;
  onClose: () => void;
}

type EntryMode = 'assisted' | 'manual';

export function ScoreEntryModal({
  playerName,
  handNumber,
  initialScore,
  onSave,
  onClose,
}: ScoreEntryModalProps) {
  const [mode, setMode] = useState<EntryMode>('assisted');
  const [manualValue, setManualValue] = useState<string>(
    initialScore !== null ? String(initialScore) : '',
  );
  const [manualError, setManualError] = useState<string>('');

  const [selectedDoubles, setSelectedDoubles] = useState<number>(0);
  const [selectedBase, setSelectedBase] = useState<number>(22);

  const assistedScore = calculateAssistedScore(selectedBase, selectedDoubles);

  const handleSaveManual = () => {
    const trimmed = manualValue.trim();
    if (trimmed === '') {
      setManualError('Ingresá un puntaje (puede ser 0).');
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed < 0) {
      setManualError('Ingresá un número entero válido (0 o mayor).');
      return;
    }
    onSave(parsed);
  };

  const handleSaveAssisted = () => {
    onSave(assistedScore);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="score-modal-title"
    >
      <div className="modal-panel">
        <div className="row-between">
          <div>
            <h2 id="score-modal-title" className="page-title" style={{ fontSize: '24px' }}>
              {playerName}
            </h2>
            <p className="text-muted">Mano {handNumber} de 4</p>
          </div>
          <button
            type="button"
            className="btn btn-outline"
            style={{ width: 'auto', minWidth: '100px' }}
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>

        <div className="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'assisted'}
            className={`tab-btn ${mode === 'assisted' ? 'active' : ''}`}
            onClick={() => setMode('assisted')}
          >
            Tabla
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'manual'}
            className={`tab-btn ${mode === 'manual' ? 'active' : ''}`}
            onClick={() => setMode('manual')}
          >
            Manual
          </button>
        </div>

        {mode === 'assisted' ? (
          <div className="stack-lg">
            <div className="stack">
              <span className="field-label">1. Elegí los Dobles</span>
              <div className="grid-3">
                {DOUBLES_OPTIONS.map((doubles) => {
                  const isSelected = selectedDoubles === doubles;
                  const label =
                    doubles === 0
                      ? 'Sin Dobles'
                      : doubles === 1
                        ? '1 doble'
                        : `${doubles} dobles`;
                  return (
                    <button
                      key={doubles}
                      type="button"
                      className={`choice-btn ${isSelected ? 'selected' : ''}`}
                      style={doubles === 0 ? { gridColumn: 'span 3' } : undefined}
                      onClick={() => setSelectedDoubles(doubles)}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="stack">
              <div className="row-between">
                <label className="field-label" htmlFor="base-slider">
                  2. Elegí la Base ({MIN_BASE} a {MAX_BASE})
                </label>
                <span className="score-medium">{selectedBase}</span>
              </div>
              <div className="slider-row">
                <button
                  type="button"
                  className="btn btn-outline slider-step-btn"
                  aria-label="Restar 2 a la base"
                  disabled={selectedBase <= MIN_BASE}
                  onClick={() =>
                    setSelectedBase((prev) => Math.max(MIN_BASE, prev - BASE_STEP))
                  }
                >
                  -{BASE_STEP}
                </button>
                <input
                  id="base-slider"
                  type="range"
                  className="range-slider"
                  min={MIN_BASE}
                  max={MAX_BASE}
                  step={BASE_STEP}
                  value={selectedBase}
                  onChange={(e) => setSelectedBase(Number(e.target.value))}
                />
                <button
                  type="button"
                  className="btn btn-outline slider-step-btn"
                  aria-label="Sumar 2 a la base"
                  disabled={selectedBase >= MAX_BASE}
                  onClick={() =>
                    setSelectedBase((prev) => Math.min(MAX_BASE, prev + BASE_STEP))
                  }
                >
                  +{BASE_STEP}
                </button>
              </div>
              <div className="row-between text-muted" style={{ fontSize: '16px' }}>
                <span>{MIN_BASE}</span>
                <span>{MAX_BASE}</span>
              </div>
            </div>

            <div className="card card-leader">
              <div className="row-between">
                <span className="field-label">Puntaje calculado:</span>
                <span className="score-large">{assistedScore} pts</span>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={handleSaveAssisted}
            >
              Guardar Puntaje ({assistedScore} pts)
            </button>
          </div>
        ) : (
          <div className="stack-lg">
            <div className="field">
              <label className="field-label" htmlFor="manual-score-input">
                Puntaje de la mano
              </label>
              <input
                id="manual-score-input"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min={0}
                className={`input ${manualError ? 'input-error' : ''}`}
                placeholder="Ej: 144"
                value={manualValue}
                onChange={(e) => {
                  setManualValue(e.target.value);
                  if (manualError) setManualError('');
                }}
              />
              {manualError && <span className="error-text">{manualError}</span>}
            </div>

            <button
              type="button"
              className="btn btn-outline"
              onClick={() => onSave(0)}
            >
              No sumó en esta mano (0 pts)
            </button>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={handleSaveManual}
            >
              Guardar Puntaje
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

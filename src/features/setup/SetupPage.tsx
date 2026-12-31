import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createNewGame, saveGame } from '../game/storage';
import { TOTAL_PLAYERS } from '../scoring/scoringUtils';

export function SetupPage() {
  const navigate = useNavigate();
  const [names, setNames] = useState<string[]>(Array(TOTAL_PLAYERS).fill(''));
  const [errors, setErrors] = useState<boolean[]>(Array(TOTAL_PLAYERS).fill(false));
  const [formError, setFormError] = useState('');

  const handleNameChange = (index: number, value: string) => {
    setNames((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
    if (errors[index] && value.trim().length > 0) {
      setErrors((prev) => {
        const next = [...prev];
        next[index] = false;
        return next;
      });
    }
    if (formError) setFormError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const emptyFlags = names.map((n) => n.trim().length === 0);
    if (emptyFlags.some(Boolean)) {
      setErrors(emptyFlags);
      setFormError('Por favor, completá el nombre de los 4 jugadores.');
      return;
    }

    const game = createNewGame(names);
    saveGame(game);
    navigate('/juego');
  };

  return (
    <main className="app-shell">
      <header className="stack">
        <h1 className="page-title">Configurar Jugadores</h1>
        <p className="text-muted">
          Ingresá los nombres de los 4 jugadores para esta partida de 4 manos.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="stack-lg" noValidate>
        <div className="card">
          {names.map((name, index) => (
            <div className="field" key={index}>
              <label className="field-label" htmlFor={`player-${index}`}>
                Jugador {index + 1}
              </label>
              <input
                id={`player-${index}`}
                type="text"
                className={`input ${errors[index] ? 'input-error' : ''}`}
                placeholder={`Nombre del jugador ${index + 1}`}
                value={name}
                onChange={(e) => handleNameChange(index, e.target.value)}
                maxLength={30}
                autoComplete="off"
              />
              {errors[index] && (
                <span className="error-text">Ingresá un nombre para el Jugador {index + 1}.</span>
              )}
            </div>
          ))}
        </div>

        {formError && (
          <p className="error-text" role="alert">
            {formError}
          </p>
        )}

        <div className="stack">
          <button type="submit" className="btn btn-primary btn-lg">
            Comenzar Juego
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => navigate('/')}
          >
            Volver al Inicio
          </button>
        </div>
      </form>
    </main>
  );
}

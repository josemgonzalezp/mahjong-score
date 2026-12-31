import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearGame, loadGame } from '../game/storage';
import { HighScoreCard } from './HighScoreCard';

export function HomePage() {
  const navigate = useNavigate();
  const [savedGame] = useState(() => loadGame());
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const handleNewGameClick = () => {
    if (savedGame) {
      setShowConfirmModal(true);
    } else {
      navigate('/nueva-partida');
    }
  };

  const handleConfirmNewGame = () => {
    clearGame();
    setShowConfirmModal(false);
    navigate('/nueva-partida');
  };

  const savedStatusText = savedGame
    ? savedGame.isFinished
      ? 'Partida finalizada'
      : `En curso: Mano ${savedGame.currentHand} de 4`
    : '';

  return (
    <main className="app-shell">
      <header className="stack" style={{ paddingTop: '8px' }}>
        <h1 className="page-title">Anotador de Mahjong</h1>
        <p className="text-muted">
          Llevá el puntaje de 4 jugadores en 4 manos, sin conexión y con cálculo asistido.
        </p>
      </header>

      <section className="stack-lg" style={{ marginTop: '8px' }}>
        {savedGame && (
          <div className="card card-leader">
            <div className="row-between">
              <span className="section-title">Partida guardada</span>
              <span className="badge badge-round">{savedStatusText}</span>
            </div>
            <p className="text-muted">
              Jugadores: {savedGame.players.map((p) => p.name).join(', ')}
            </p>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => navigate('/juego')}
            >
              Continuar Partida
            </button>
          </div>
        )}

        <button
          type="button"
          className={`btn btn-lg ${savedGame ? 'btn-outline' : 'btn-primary'}`}
          onClick={handleNewGameClick}
        >
          Nueva Partida
        </button>
      </section>

      <HighScoreCard />

      {showConfirmModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-new-title"
        >
          <div className="modal-panel">
            <h2 id="confirm-new-title" className="page-title" style={{ fontSize: '24px' }}>
              ¿Empezar una partida nueva?
            </h2>
            <p>
              Ya tenés una partida guardada ({savedStatusText}). Si empezás una nueva, se
              borrarán los puntajes anteriores.
            </p>
            <div className="stack">
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmNewGame}
              >
                Sí, borrar y empezar nueva
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowConfirmModal(false)}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

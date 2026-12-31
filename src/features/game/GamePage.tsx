import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  evaluateAndPublishRecord,
  type EvaluateRecordResult,
} from '../scoring/recordsSync';
import {
  formatAlternative,
  getBestTwoAlternatives,
  getLeaderAndDifferences,
  TOTAL_HANDS,
} from '../scoring/scoringUtils';
import { ScoreEntryModal } from './ScoreEntryModal';
import { clearGame, loadGame, saveGame, type GameState } from './storage';

export function GamePage() {
  const navigate = useNavigate();
  const [game, setGame] = useState<GameState | null>(() => loadGame());
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [recordResult, setRecordResult] = useState<EvaluateRecordResult | null>(null);

  useEffect(() => {
    if (!game) {
      navigate('/', { replace: true });
    }
  }, [game, navigate]);

  if (!game) {
    return null;
  }

  const handIndex = game.currentHand - 1;
  const { standings } = getLeaderAndDifferences(game.players);
  const standingsById = new Map(standings.map((s) => [s.id, s]));

  // Mostrar diferencias y sugerencias a partir del cierre de la 1ra mano
  const showLeaderComparison = game.currentHand > 1 || game.isFinished;

  const allCurrentHandEntered = game.players.every(
    (p) => p.handScores[handIndex] !== null,
  );
  const enteredCount = game.players.filter(
    (p) => p.handScores[handIndex] !== null,
  ).length;

  const updateGame = (next: GameState) => {
    setGame(next);
    saveGame(next);
  };

  const handleSavePlayerScore = (playerId: string, score: number) => {
    const nextPlayers = game.players.map((p) => {
      if (p.id !== playerId) return p;
      const nextScores = [...p.handScores];
      nextScores[handIndex] = score;
      return { ...p, handScores: nextScores };
    });

    updateGame({
      ...game,
      players: nextPlayers,
    });
    setEditingPlayerId(null);
  };

  const handleAdvanceHand = () => {
    if (!allCurrentHandEntered) return;

    if (game.currentHand < TOTAL_HANDS) {
      updateGame({
        ...game,
        currentHand: game.currentHand + 1,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      updateGame({
        ...game,
        isFinished: true,
      });

      const ranked = [...standings].sort((a, b) => a.rank - b.rank);
      const winner = ranked[0];
      if (winner) {
        const rivals = game.players
          .filter((p) => p.id !== winner.id)
          .map((p) => p.name);
        void evaluateAndPublishRecord(winner.name, rivals, winner.totalScore).then(
          (res) => {
            setRecordResult(res);
          },
        );
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStartNewGame = () => {
    clearGame();
    navigate('/nueva-partida');
  };

  const editingPlayer = game.players.find((p) => p.id === editingPlayerId) ?? null;

  // Pantalla de Resultados Finales / Podio al completar la Mano 4
  if (game.isFinished) {
    const rankedStandings = [...standings].sort((a, b) => a.rank - b.rank);
    const playersById = new Map(game.players.map((p) => [p.id, p]));

    return (
      <main className="app-shell">
        <header className="stack">
          <span className="badge badge-done" style={{ alignSelf: 'flex-start' }}>
            Partida Completada (4 de 4 manos)
          </span>
          <h1 className="page-title">Resultados Finales</h1>
        </header>

        {recordResult?.isNewRecord && (
          <div className="new-record-banner" role="status">
            <div className="section-title" style={{ fontSize: '22px' }}>
              ¡Nuevo Récord Histórico!
            </div>
            <div>
              {recordResult.record?.jugador} alcanzó{' '}
              <strong>{recordResult.record?.puntos} pts</strong>.
            </div>
            <div style={{ fontSize: '16px', fontWeight: 700 }}>
              {recordResult.syncStatus === 'synced'
                ? 'Récord sincronizado en la nube.'
                : 'Guardado sin conexión — pendiente de sincronizar.'}
            </div>
          </div>
        )}

        <section className="stack-lg">
          {rankedStandings.map((standing) => {
            const player = playersById.get(standing.id)!;
            return (
              <article
                key={standing.id}
                className={`card ${standing.isLeader ? 'card-leader' : ''}`}
              >
                <div className="row-between">
                  <div className="row-between" style={{ gap: '10px' }}>
                    <span className="badge badge-round">#{standing.rank}</span>
                    <h2 className="section-title" style={{ fontSize: '22px' }}>
                      {player.name}
                    </h2>
                  </div>
                  {standing.isLeader && (
                    <span className="badge badge-leader">Ganador</span>
                  )}
                </div>

                <div className="row-between">
                  <span className="text-muted">Puntaje total:</span>
                  <span className="score-large">{standing.totalScore} pts</span>
                </div>

                {!standing.isLeader && (
                  <p className="text-muted">
                    A {standing.diffToLeader} pts del puntero
                  </p>
                )}

                <div className="grid-2">
                  {player.handScores.map((s, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: 'var(--bg-muted)',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        fontSize: '16px',
                        fontWeight: 700,
                      }}
                    >
                      Mano {idx + 1}: {s ?? 0} pts
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </section>

        <section className="stack" style={{ marginTop: '8px', paddingBottom: '16px' }}>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={handleStartNewGame}
          >
            Nueva Partida
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => navigate('/')}
          >
            Volver al Inicio
          </button>
        </section>
      </main>
    );
  }

  // Tablero principal de mano en curso
  return (
    <main className="app-shell">
      <header className="row-between">
        <div className="stack" style={{ gap: '4px' }}>
          <span className="badge badge-round" style={{ alignSelf: 'flex-start' }}>
            Mano {game.currentHand} de {TOTAL_HANDS}
          </span>
          <h1 className="page-title" style={{ fontSize: '24px' }}>
            Tablero de Puntajes
          </h1>
        </div>
        <button
          type="button"
          className="btn btn-outline"
          style={{ width: 'auto', minWidth: '100px' }}
          onClick={() => navigate('/')}
        >
          Inicio
        </button>
      </header>

      <section className="stack-lg">
        {game.players.map((player) => {
          const standing = standingsById.get(player.id)!;
          const currentScore = player.handScores[handIndex];
          const hasCurrentScore = currentScore !== null;
          const alternatives =
            showLeaderComparison && !standing.isLeader
              ? getBestTwoAlternatives(standing.diffToLeader)
              : [];

          return (
            <article
              key={player.id}
              className={`card ${
                showLeaderComparison && standing.isLeader ? 'card-leader' : ''
              }`}
            >
              <div className="row-between">
                <h2 className="section-title" style={{ fontSize: '22px' }}>
                  {player.name}
                </h2>
                {showLeaderComparison && standing.isLeader && (
                  <span className="badge badge-leader">Puntero</span>
                )}
              </div>

              <div className="row-between">
                <span className="text-muted">Acumulado:</span>
                <span className="score-large">{standing.totalScore} pts</span>
              </div>

              {showLeaderComparison && !standing.isLeader && (
                <div className="suggestions-box">
                  <div className="score-medium" style={{ color: 'var(--brand-amber)' }}>
                    A {standing.diffToLeader} pts del puntero
                  </div>
                  {alternatives.length > 0 ? (
                    <div className="stack" style={{ gap: '6px' }}>
                      <span style={{ fontSize: '16px', fontWeight: 700 }}>
                        Opciones para alcanzarlo:
                      </span>
                      {alternatives.map((alt, idx) => (
                        <div key={idx} className="suggestion-pill">
                          {formatAlternative(alt)}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span style={{ fontSize: '16px', fontWeight: 700 }}>
                      Supera el puntaje máximo de una mano (19.200 pts).
                    </span>
                  )}
                </div>
              )}

              <div
                className="stack"
                style={{
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: '12px',
                }}
              >
                <div className="row-between">
                  <span className="text-muted" style={{ fontSize: '16px' }}>
                    Mano {game.currentHand}:
                  </span>
                  <span className="score-medium">
                    {hasCurrentScore ? `${currentScore} pts` : 'Pendiente'}
                  </span>
                </div>
                {hasCurrentScore ? (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setEditingPlayerId(player.id)}
                  >
                    Editar puntaje
                  </button>
                ) : (
                  <div className="grid-2">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setEditingPlayerId(player.id)}
                    >
                      Cargar puntaje
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => handleSavePlayerScore(player.id, 0)}
                    >
                      Sin Puntos
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </section>

      <section className="stack" style={{ marginTop: '4px', paddingBottom: '20px' }}>
        {allCurrentHandEntered ? (
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={handleAdvanceHand}
          >
            {game.currentHand < TOTAL_HANDS
              ? `Cerrar Mano ${game.currentHand} y pasar a Mano ${game.currentHand + 1}`
              : 'Cerrar Mano 4 y ver Resultados'}
          </button>
        ) : (
          <div className="card" style={{ textAlign: 'center', background: 'var(--bg-muted)' }}>
            <p style={{ fontWeight: 700 }}>
              Cargá el puntaje de los 4 jugadores para cerrar la Mano {game.currentHand} (
              {enteredCount} de 4 cargados).
            </p>
          </div>
        )}
      </section>

      {editingPlayer && (
        <ScoreEntryModal
          playerName={editingPlayer.name}
          handNumber={game.currentHand}
          initialScore={editingPlayer.handScores[handIndex]}
          onSave={(score) => handleSavePlayerScore(editingPlayer.id, score)}
          onClose={() => setEditingPlayerId(null)}
        />
      )}
    </main>
  );
}

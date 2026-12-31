import { type PlayerState, TOTAL_HANDS, TOTAL_PLAYERS } from '../scoring/scoringUtils';

export const STORAGE_KEY = 'mahjong_score_active_game_v1';

export interface GameState {
  id: string;
  createdAt: string;
  /** Mano actual en curso (1..4). */
  currentHand: number;
  /** Indica si las 4 manos ya fueron completadas. */
  isFinished: boolean;
  players: PlayerState[];
}

export function createNewGame(playerNames: string[]): GameState {
  if (playerNames.length !== TOTAL_PLAYERS) {
    throw new Error(`Se requieren exactamente ${TOTAL_PLAYERS} jugadores.`);
  }

  const players: PlayerState[] = playerNames.map((name, index) => ({
    id: `p-${index + 1}`,
    name: name.trim(),
    handScores: Array.from({ length: TOTAL_HANDS }, () => null),
  }));

  return {
    id: `game-${Date.now()}`,
    createdAt: new Date().toISOString(),
    currentHand: 1,
    isFinished: false,
    players,
  };
}

export function saveGame(game: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
  } catch {
    // Ignorar errores de cuota/almacenamiento privado sin romper la UI
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (
      !parsed ||
      !Array.isArray(parsed.players) ||
      parsed.players.length !== TOTAL_PLAYERS ||
      typeof parsed.currentHand !== 'number'
    ) {
      return null;
    }

    return parsed as GameState;
  } catch {
    return null;
  }
}

export function clearGame(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function hasSavedGame(): boolean {
  return loadGame() !== null;
}

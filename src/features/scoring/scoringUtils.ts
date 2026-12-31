export const TOTAL_PLAYERS = 4;
export const TOTAL_HANDS = 4;
export const MIN_BASE = 22;
export const MAX_BASE = 100;
export const BASE_STEP = 2;
export const MIN_DOUBLES = 0;
export const MAX_DOUBLES = 6;

export const BASE_OPTIONS: readonly number[] = Array.from(
  { length: (MAX_BASE - MIN_BASE) / BASE_STEP + 1 },
  (_, index) => MIN_BASE + index * BASE_STEP,
);

export const DOUBLES_OPTIONS: readonly number[] = [0, 1, 2, 3, 4, 5, 6];

export interface PlayerState {
  id: string;
  name: string;
  /** Puntajes por mano (índices 0..3). `null` significa mano aún no cargada. */
  handScores: (number | null)[];
}

export interface PlayerStanding {
  id: string;
  name: string;
  totalScore: number;
  diffToLeader: number;
  isLeader: boolean;
  rank: number;
}

export interface ScoreAlternative {
  base: number;
  doubles: number;
  score: number;
}

/**
 * Calcula el puntaje asistido según la fórmula: Base * 3 * (2 ^ Dobles).
 */
export function calculateAssistedScore(base: number, doubles: number): number {
  if (
    !Number.isInteger(base) ||
    base < MIN_BASE ||
    base > MAX_BASE ||
    base % BASE_STEP !== 0
  ) {
    throw new RangeError(
      `Base inválida (${base}). Debe ser un entero par entre ${MIN_BASE} y ${MAX_BASE}.`,
    );
  }
  if (!Number.isInteger(doubles) || doubles < MIN_DOUBLES || doubles > MAX_DOUBLES) {
    throw new RangeError(
      `Dobles inválidos (${doubles}). Debe ser un entero entre ${MIN_DOUBLES} y ${MAX_DOUBLES}.`,
    );
  }

  return base * 3 * Math.pow(2, doubles);
}

/**
 * Suma los puntajes cargados de un jugador.
 */
export function getPlayerTotal(handScores: readonly (number | null)[]): number {
  return handScores.reduce<number>((sum, val) => sum + (val ?? 0), 0);
}

/**
 * Calcula el total acumulado de cada jugador, identifica al líder (o líderes si hay empate)
 * y devuelve la diferencia exacta contra el puntero (`Puntero - Jugador`).
 */
export function getLeaderAndDifferences(
  players: readonly PlayerState[],
): {
  leaderScore: number;
  standings: PlayerStanding[];
} {
  const totals = players.map((player) => ({
    id: player.id,
    name: player.name,
    totalScore: getPlayerTotal(player.handScores),
  }));

  const leaderScore = totals.reduce(
    (max, item) => (item.totalScore > max ? item.totalScore : max),
    totals[0]?.totalScore ?? 0,
  );

  // Calcular ranking estándar (1, 1, 3, 4 en caso de empate)
  const sortedScores = [...totals].map((t) => t.totalScore).sort((a, b) => b - a);

  const standings: PlayerStanding[] = totals.map((item) => {
    const rank = sortedScores.indexOf(item.totalScore) + 1;
    return {
      id: item.id,
      name: item.name,
      totalScore: item.totalScore,
      diffToLeader: leaderScore - item.totalScore,
      isLeader: item.totalScore === leaderScore,
      rank,
    };
  });

  return { leaderScore, standings };
}

export const LEADER_REACH_DELTA = 30;

const COMFORTABLE_MAX_BASE = 52;

function getDifficultyCost(base: number, doubles: number): number {
  const baseExcess = base - MIN_BASE;
  const highBasePenalty =
    base > COMFORTABLE_MAX_BASE ? (base - COMFORTABLE_MAX_BASE) * 3 : 0;
  return doubles * 28 + baseExcess * 1.5 + highBasePenalty;
}

/**
 * Busca hasta 2 combinaciones distintas (Base, Dobles, Puntaje) más favorables
 * cuyo puntaje sea mayor o igual a `diffToLeader + delta` (por defecto +30 pts).
 *
 * Criterio:
 * Hacer bases altas es muy difícil, mientras que hacer dobles es más accesible.
 * Se toma la menor base válida para cada nivel de dobles y se priorizan las
 * combinaciones con menor dificultad (penalizando bases altas > 52 y dobles innecesarios).
 */
export function getBestTwoAlternatives(
  diffToLeader: number,
  delta: number = LEADER_REACH_DELTA,
): ScoreAlternative[] {
  if (diffToLeader <= 0) {
    return [];
  }

  const targetScore = diffToLeader + delta;
  const bestPerDoubles: ScoreAlternative[] = [];
  const allCandidates: ScoreAlternative[] = [];

  for (const doubles of DOUBLES_OPTIONS) {
    let foundForDoubles = false;
    for (const base of BASE_OPTIONS) {
      const score = calculateAssistedScore(base, doubles);
      if (score >= targetScore) {
        const candidate = { base, doubles, score };
        allCandidates.push(candidate);
        if (!foundForDoubles) {
          bestPerDoubles.push(candidate);
          foundForDoubles = true;
        }
      }
    }
  }

  if (bestPerDoubles.length === 0) {
    return [];
  }

  bestPerDoubles.sort((a, b) => {
    const costDiff = getDifficultyCost(a.base, a.doubles) - getDifficultyCost(b.base, b.doubles);
    if (costDiff !== 0) return costDiff;
    return a.doubles - b.doubles;
  });

  if (bestPerDoubles.length >= 2) {
    return [bestPerDoubles[0], bestPerDoubles[1]].sort((a, b) => a.doubles - b.doubles);
  }

  // Si solo un nivel de dobles alcanza el objetivo, devolver las 2 mejores bases en ese nivel
  const first = bestPerDoubles[0];
  const second = allCandidates.find(
    (c) => c.base !== first.base || c.doubles !== first.doubles,
  );

  return second ? [first, second] : [first];
}

/**
 * Formatea una alternativa para mostrarla de forma clara en pantalla.
 */
export function formatAlternative(alt: ScoreAlternative): string {
  const doublesLabel =
    alt.doubles === 0
      ? 'sin dobles'
      : alt.doubles === 1
        ? '1 doble'
        : `${alt.doubles} dobles`;

  return `${alt.base} + ${doublesLabel} (${alt.score})`;
}

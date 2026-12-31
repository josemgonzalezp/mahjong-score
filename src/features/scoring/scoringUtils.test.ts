import { describe, expect, it } from 'vitest';
import {
  calculateAssistedScore,
  formatAlternative,
  getBestTwoAlternatives,
  getLeaderAndDifferences,
  type PlayerState,
} from './scoringUtils';

describe('calculateAssistedScore', () => {
  it('calcula correctamente los ejemplos de la planilla base', () => {
    expect(calculateAssistedScore(22, 0)).toBe(66);
    expect(calculateAssistedScore(22, 1)).toBe(132);
    expect(calculateAssistedScore(22, 2)).toBe(264);
    expect(calculateAssistedScore(22, 5)).toBe(2112);

    expect(calculateAssistedScore(24, 0)).toBe(72);
    expect(calculateAssistedScore(24, 1)).toBe(144);
    expect(calculateAssistedScore(24, 2)).toBe(288);

    expect(calculateAssistedScore(26, 0)).toBe(78);
    expect(calculateAssistedScore(26, 1)).toBe(156);
    expect(calculateAssistedScore(26, 2)).toBe(312);
  });

  it('calcula el máximo posible (Base 100, 6 dobles)', () => {
    expect(calculateAssistedScore(100, 6)).toBe(19200);
  });

  it('rechaza bases o dobles inválidos', () => {
    expect(() => calculateAssistedScore(23, 0)).toThrow();
    expect(() => calculateAssistedScore(20, 0)).toThrow();
    expect(() => calculateAssistedScore(102, 0)).toThrow();
    expect(() => calculateAssistedScore(22, -1)).toThrow();
    expect(() => calculateAssistedScore(22, 7)).toThrow();
  });
});

describe('getLeaderAndDifferences', () => {
  it('identifica al puntero y calcula diferencias exactas', () => {
    const players: PlayerState[] = [
      { id: '1', name: 'Ana', handScores: [144, null, null, null] },
      { id: '2', name: 'Luis', handScores: [0, null, null, null] },
      { id: '3', name: 'Marta', handScores: [66, null, null, null] },
      { id: '4', name: 'Carlos', handScores: [144, null, null, null] },
    ];

    const { leaderScore, standings } = getLeaderAndDifferences(players);
    expect(leaderScore).toBe(144);
    expect(standings[0]).toMatchObject({ name: 'Ana', diffToLeader: 0, isLeader: true, rank: 1 });
    expect(standings[1]).toMatchObject({ name: 'Luis', diffToLeader: 144, isLeader: false, rank: 4 });
    expect(standings[2]).toMatchObject({ name: 'Marta', diffToLeader: 78, isLeader: false, rank: 3 });
    expect(standings[3]).toMatchObject({ name: 'Carlos', diffToLeader: 0, isLeader: true, rank: 1 });
  });
});

describe('getBestTwoAlternatives', () => {
  it('devuelve vacío si diffToLeader <= 0', () => {
    expect(getBestTwoAlternatives(0)).toEqual([]);
    expect(getBestTwoAlternatives(-10)).toEqual([]);
  });

  it('devuelve 2 alternativas distintas evitando bases altas para diff 144 (+30 = 174)', () => {
    const alts = getBestTwoAlternatives(144);
    expect(alts).toHaveLength(2);
    expect(alts[0]).toEqual({ base: 30, doubles: 1, score: 180 });
    expect(alts[1]).toEqual({ base: 22, doubles: 2, score: 264 });
    expect(formatAlternative(alts[0])).toBe('30 + 1 doble (180)');
    expect(formatAlternative(alts[1])).toBe('22 + 2 dobles (264)');
  });

  it('prioriza 2 y 3 dobles antes que base muy alta (ej: 98 + 1 doble) o 4 dobles', () => {
    // diff 558 + 30 = 588: 98+1 doble (588), 50+2 dobles (600), 26+3 dobles (624), 22+4 dobles (1056)
    const alts = getBestTwoAlternatives(558);
    expect(alts).toHaveLength(2);
    expect(alts[0]).toEqual({ base: 50, doubles: 2, score: 600 });
    expect(alts[1]).toEqual({ base: 26, doubles: 3, score: 624 });
  });

  it('devuelve vacío si supera el máximo de una mano (19200)', () => {
    expect(getBestTwoAlternatives(20000)).toEqual([]);
  });
});

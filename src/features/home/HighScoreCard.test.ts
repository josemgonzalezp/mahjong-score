import { describe, expect, it } from 'vitest';
import { formatRecordDate } from './formatRecordDate';

describe('formatRecordDate', () => {
  it('formats ISO date strings to dd/MM/yyyy', () => {
    expect(formatRecordDate('2026-12-30')).toBe('30/12/2026');
    expect(formatRecordDate('2026-1-5')).toBe('05/01/2026');
    expect(formatRecordDate('2026/04/09')).toBe('09/04/2026');
    expect(formatRecordDate('2026-12-30T03:00:00.000Z')).toBe('30/12/2026');
  });

  it('normalizes dd/MM/yyyy and dd-MM-yyyy strings with zero-padding', () => {
    expect(formatRecordDate('5/1/2026')).toBe('05/01/2026');
    expect(formatRecordDate('30-12-2026')).toBe('30/12/2026');
    expect(formatRecordDate('31/12/2026')).toBe('31/12/2026');
  });

  it('formats full Date strings to dd/MM/yyyy', () => {
    expect(
      formatRecordDate('Wed Dec 30 2026 00:00:00 GMT-0300 (Argentina Standard Time)'),
    ).toBe('30/12/2026');
  });

  it('handles empty and unparseable values safely', () => {
    expect(formatRecordDate('')).toBe('Sin fecha');
    expect(formatRecordDate('   ')).toBe('Sin fecha');
    expect(formatRecordDate('fecha desconocida')).toBe('fecha desconocida');
  });
});

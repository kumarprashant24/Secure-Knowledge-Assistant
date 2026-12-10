import { describe, expect, it } from 'vitest';
import { formatDocumentDate } from '../src/ingestion/documentParser.js';

describe('formatDocumentDate', () => {
  it('formats Date objects as YYYY-MM-DD', () => {
    const value = formatDocumentDate(new Date('2026-01-15T00:00:00.000Z'));
    expect(value).toBe('2026-01-15');
  });

  it('extracts date from plain strings', () => {
    expect(formatDocumentDate('2026-01-15')).toBe('2026-01-15');
  });

  it('does not pass locale Date#toString strings to Postgres', () => {
    const localeString = 'Wed Jan 15 2026 00:00:00 GMT+0530 (India Standard Time)';
    expect(formatDocumentDate(localeString)).toBeUndefined();
  });
});
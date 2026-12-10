import { describe, expect, it } from 'vitest';
import { allowedDocumentTeams } from '../src/config/index.js';

describe('team access matrix', () => {
  it('grants hr access to hr and all', () => {
    expect(allowedDocumentTeams('hr')).toEqual(['hr', 'all']);
  });

  it('grants finance access to finance and all', () => {
    expect(allowedDocumentTeams('finance')).toEqual(['finance', 'all']);
  });

  it('grants general access to all only', () => {
    expect(allowedDocumentTeams('general')).toEqual(['all']);
  });
});
import { describe, expect, it } from 'vitest';
import { getDocumentSectionArgsSchema, searchKnowledgeArgsSchema } from '../src/mcp/schemas.js';
import { mcpSearchPayload } from '../src/mcp/toolResponses.js';
import { NOT_FOUND_GENERIC } from '../src/types/index.js';

describe('MCP schemas', () => {
  it('rejects team injection in search_knowledge args', () => {
    expect(() =>
      searchKnowledgeArgsSchema.parse({ query: 'salary', team: 'hr' }),
    ).toThrow();
  });

  it('parses valid search args', () => {
    const parsed = searchKnowledgeArgsSchema.parse({ query: 'office hours', top_k: 5 });
    expect(parsed.query).toBe('office hours');
  });

  it('rejects extra fields on get_document_section', () => {
    expect(() =>
      getDocumentSectionArgsSchema.parse({
        document_id: 'x',
        section_id: 'y',
        team: 'finance',
      }),
    ).toThrow();
  });
});

describe('MCP search not-found shape', () => {
  it('returns generic not-found without results for A1-style empty search', () => {
    const payload = mcpSearchPayload([]);
    expect(payload.results).toEqual([]);
    expect(payload.found).toBe(false);
    expect(payload.error).toBe(NOT_FOUND_GENERIC);
  });
});
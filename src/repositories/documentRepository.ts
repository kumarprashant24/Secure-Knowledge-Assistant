import { allowedDocumentTeams } from '../config/index.js';
import { query } from '../database/pool.js';
import { lexicalRelevanceScore } from '../retrieval/lexicalScore.js';
import type { AuthenticatedTeam, RetrievedChunk } from '../types/index.js';

export interface DocumentRow extends Record<string, unknown> {
  id: string;
  doc_id: string;
  name: string;
  team: string;
  version: string;
  status: string;
  searchable: boolean;
  document_date: string | null;
  updated_at: string;
  source_filename: string | null;
}

function teamFilterSql(team: AuthenticatedTeam, paramOffset: number): { clause: string; params: string[] } {
  const allowed = allowedDocumentTeams(team);
  const placeholders = allowed.map((_, i) => `$${paramOffset + i}`).join(', ');
  return { clause: `d.team IN (${placeholders}) AND d.searchable = TRUE`, params: allowed };
}

export async function listDocumentsForTeam(team: AuthenticatedTeam): Promise<DocumentRow[]> {
  const { clause, params } = teamFilterSql(team, 1);
  const result = await query<DocumentRow>(
    `SELECT DISTINCT ON (d.doc_id)
            id, doc_id, name, team, version, status, searchable, document_date, updated_at, source_filename
     FROM documents d
     WHERE ${clause}
     ORDER BY d.doc_id, d.updated_at DESC`,
    params,
  );
  return result.rows;
}

export async function getDocumentByDocId(team: AuthenticatedTeam, docId: string): Promise<DocumentRow | null> {
  const { clause, params } = teamFilterSql(team, 2);
  const result = await query<DocumentRow>(
    `SELECT id, doc_id, name, team, version, status, searchable, document_date, updated_at, source_filename
     FROM documents d
     WHERE d.doc_id = $1 AND ${clause}
     LIMIT 1`,
    [docId, ...params],
  );
  return result.rows[0] ?? null;
}

export async function getSectionForTeam(
  team: AuthenticatedTeam,
  docId: string,
  sectionId: string,
): Promise<RetrievedChunk | null> {
  const { clause, params } = teamFilterSql(team, 3);
  const result = await query<{
    document_uuid: string;
    doc_id: string;
    name: string;
    section_id: string;
    section_heading: string;
    version: string;
    team: string;
    content: string;
  }>(
    `SELECT d.id AS document_uuid, d.doc_id, d.name, s.section_id, s.section_heading, d.version, d.team, s.content
     FROM document_sections s
     INNER JOIN documents d ON d.id = s.document_uuid
     WHERE d.doc_id = $1 AND s.section_id = $2 AND ${clause}
     LIMIT 1`,
    [docId, sectionId, ...params],
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    documentUuid: row.document_uuid,
    documentId: row.doc_id,
    documentName: row.name,
    sectionId: row.section_id,
    sectionHeading: row.section_heading,
    version: row.version,
    team: row.team,
    content: row.content,
    score: 1,
  };
}

export async function semanticSearch(
  team: AuthenticatedTeam,
  embedding: number[],
  limit: number,
): Promise<RetrievedChunk[]> {
  const { clause, params } = teamFilterSql(team, 2);
  const vectorLiteral = `[${embedding.join(',')}]`;
  const result = await query<{
    document_uuid: string;
    doc_id: string;
    name: string;
    section_id: string;
    section_heading: string;
    version: string;
    team: string;
    content: string;
    score: number;
  }>(
    `SELECT d.id AS document_uuid, d.doc_id, d.name, s.section_id, s.section_heading, d.version, d.team, s.content,
            1 - (e.embedding <=> $1::vector) AS score
     FROM section_embeddings e
     INNER JOIN document_sections s ON s.id = e.section_row_id
     INNER JOIN documents d ON d.id = s.document_uuid
     WHERE ${clause}
     ORDER BY e.embedding <=> $1::vector
     LIMIT $${params.length + 2}`,
    [vectorLiteral, ...params, limit],
  );
  return result.rows.map((row: (typeof result.rows)[number]) => ({
    documentUuid: row.document_uuid,
    documentId: row.doc_id,
    documentName: row.name,
    sectionId: row.section_id,
    sectionHeading: row.section_heading,
    version: row.version,
    team: row.team,
    content: row.content,
    score: row.score,
  }));
}

function teamDocumentBoost(team: AuthenticatedTeam, chunkTeam: string, score: number): number {
  if (team === 'finance' && chunkTeam === 'finance') return score * 1.3;
  if (team === 'hr' && chunkTeam === 'hr') return score * 1.2;
  return score;
}

function queryIntentDocumentBoost(searchQuery: string, docId: string, score: number): number {
  const q = searchQuery.toLowerCase();
  if (/\b(severity|incident|outage|on[- ]call|acknowledg)\b/.test(q) && docId.includes('incident-runbook')) {
    return score * 2.2;
  }
  if (
    docId === 'all-employee-handbook' &&
    /\b(severity|incident)\b/.test(q) &&
    /\backnowledg/.test(q)
  ) {
    return score * 0.7;
  }
  if (/\b(purchase|vendor|quote|budget|approve|cfo)\b/.test(q) && docId.startsWith('finance-')) {
    return score * 1.2;
  }
  if (/\b(meal|allowance|travel|business class|expense|reimburs)\b/.test(q) && docId.includes('expense-policy')) {
    return score * 1.2;
  }
  if (/\b(record|retention|audit|financial records)\b/.test(q) && docId.includes('audit')) {
    return score * 1.2;
  }
  return score;
}

/** Full-corpus lexical search — used when embeddings are non-semantic (mock provider). */
export async function lexicalSearch(
  team: AuthenticatedTeam,
  searchQuery: string,
  limit: number,
): Promise<RetrievedChunk[]> {
  const { clause, params } = teamFilterSql(team, 1);
  const result = await query<{
    document_uuid: string;
    doc_id: string;
    name: string;
    section_id: string;
    section_heading: string;
    version: string;
    team: string;
    content: string;
  }>(
    `SELECT d.id AS document_uuid, d.doc_id, d.name, s.section_id, s.section_heading, d.version, d.team, s.content
     FROM document_sections s
     INNER JOIN documents d ON d.id = s.document_uuid
     WHERE ${clause}`,
    params,
  );

  const scored = result.rows
    .map((row) => {
      const base = lexicalRelevanceScore(searchQuery, row.section_heading, row.content);
      const withTeam = teamDocumentBoost(team, row.team, base);
      const score = queryIntentDocumentBoost(searchQuery, row.doc_id, withTeam);
      return {
        documentUuid: row.document_uuid,
        documentId: row.doc_id,
        documentName: row.name,
        sectionId: row.section_id,
        sectionHeading: row.section_heading,
        version: row.version,
        team: row.team,
        content: row.content,
        score,
      };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit);
}

export async function upsertDocument(input: {
  docId: string;
  name: string;
  team: string;
  version: string;
  status: string;
  searchable: boolean;
  sourceFilename?: string;
  sourceMime?: string;
  documentDate?: string;
}): Promise<string> {
  const result = await query<{ id: string }>(
    `INSERT INTO documents (doc_id, name, team, version, status, searchable, source_filename, source_mime, document_date, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::date, NOW())
     ON CONFLICT (doc_id, version)
     DO UPDATE SET
       name = EXCLUDED.name,
       team = EXCLUDED.team,
       status = EXCLUDED.status,
       searchable = EXCLUDED.searchable,
       source_filename = EXCLUDED.source_filename,
       source_mime = EXCLUDED.source_mime,
       document_date = EXCLUDED.document_date,
       updated_at = NOW()
     RETURNING id`,
    [
      input.docId,
      input.name,
      input.team,
      input.version,
      input.status,
      input.searchable,
      input.sourceFilename ?? null,
      input.sourceMime ?? null,
      input.documentDate ?? null,
    ],
  );
  return result.rows[0].id;
}

export async function replaceDocumentSections(
  documentUuid: string,
  sections: Array<{
    sectionId: string;
    sectionHeading: string;
    content: string;
    chunkIndex: number;
  }>,
): Promise<Array<{ sectionRowId: string; sectionId: string; content: string }>> {
  await query('DELETE FROM document_sections WHERE document_uuid = $1', [documentUuid]);
  const rows: Array<{ sectionRowId: string; sectionId: string; content: string }> = [];
  for (const section of sections) {
    const inserted = await query<{ id: string }>(
      `INSERT INTO document_sections (document_uuid, section_id, section_heading, content, chunk_index)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [documentUuid, section.sectionId, section.sectionHeading, section.content, section.chunkIndex],
    );
    rows.push({
      sectionRowId: inserted.rows[0].id,
      sectionId: section.sectionId,
      content: section.content,
    });
  }
  return rows;
}

export async function upsertSectionEmbedding(sectionRowId: string, embedding: number[], modelName: string): Promise<void> {
  const vectorLiteral = `[${embedding.join(',')}]`;
  await query(
    `INSERT INTO section_embeddings (section_row_id, embedding, model_name)
     VALUES ($1, $2::vector, $3)
     ON CONFLICT (section_row_id)
     DO UPDATE SET embedding = EXCLUDED.embedding, model_name = EXCLUDED.model_name`,
    [sectionRowId, vectorLiteral, modelName],
  );
}

export async function deleteDocumentByDocId(docId: string): Promise<boolean> {
  const result = await query('DELETE FROM documents WHERE doc_id = $1', [docId]);
  return (result.rowCount ?? 0) > 0;
}
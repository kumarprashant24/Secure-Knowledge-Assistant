import { retrieveForTeam } from '../retrieval/retrievalService.js';
import { getSectionForTeam, listDocumentsForTeam } from '../repositories/documentRepository.js';
import type { AuthenticatedTeam, RetrievedChunk } from '../types/index.js';

export async function searchKnowledge(
  team: AuthenticatedTeam,
  query: string,
  topK = 5,
): Promise<RetrievedChunk[]> {
  return retrieveForTeam(team, query, topK);
}

export async function getDocumentSection(team: AuthenticatedTeam, documentId: string, sectionId: string) {
  return getSectionForTeam(team, documentId, sectionId);
}

export async function listSources(team: AuthenticatedTeam) {
  const docs = await listDocumentsForTeam(team);
  return docs.map((d) => ({
    document_id: d.doc_id,
    name: d.name,
    version: d.version,
    updated_at: d.updated_at,
    team: d.team,
    document_date: d.document_date,
  }));
}
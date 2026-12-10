import { allowedDocumentTeams } from '../config/index.js';
import { getEmbeddingProvider } from '../embeddings/index.js';
import type { AuthenticatedTeam } from '../types/index.js';
import {
  replaceDocumentSections,
  upsertDocument,
  upsertSectionEmbedding,
} from '../repositories/documentRepository.js';
import { parseFile } from './documentParser.js';
import { splitIntoSections } from './sectionParser.js';

function isSearchable(status: string): boolean {
  const normalized = status.toLowerCase();
  return !normalized.includes('superseded');
}

function enforceIngestTeam(authTeam: AuthenticatedTeam, documentTeam: string): string {
  const allowed = allowedDocumentTeams(authTeam);
  if (!allowed.includes(documentTeam)) {
    throw new Error('Forbidden document team for authenticated API key');
  }
  return documentTeam;
}

export async function ingestFile(
  filePath: string,
  mimeHint?: string,
  authTeam: AuthenticatedTeam = 'admin',
): Promise<{ docId: string; sectionCount: number }> {
  const parsed = await parseFile(filePath, mimeHint);
  const team = enforceIngestTeam(authTeam, parsed.team);
  const searchable = isSearchable(parsed.status);
  const documentUuid = await upsertDocument({
    docId: parsed.docId,
    name: parsed.title,
    team,
    version: parsed.version,
    status: parsed.status,
    searchable,
    sourceFilename: parsed.sourceFilename,
    sourceMime: parsed.sourceMime,
    documentDate: parsed.documentDate,
  });

  const sections = splitIntoSections(parsed.body);
  const inserted = await replaceDocumentSections(
    documentUuid,
    sections.map((s) => ({
      sectionId: s.sectionId,
      sectionHeading: s.sectionHeading,
      content: s.content,
      chunkIndex: s.chunkIndex,
    })),
  );

  const embedder = getEmbeddingProvider();
  const vectors = await embedder.embed(inserted.map((s) => s.content));
  await Promise.all(
    inserted.map((section, idx) =>
      upsertSectionEmbedding(section.sectionRowId, vectors[idx], embedder.modelName),
    ),
  );

  return { docId: parsed.docId, sectionCount: inserted.length };
}
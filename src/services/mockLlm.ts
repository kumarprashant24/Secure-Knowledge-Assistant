import type { RetrievedChunk } from '../types/index.js';

/** Local extractive answers for dev/demo without paid LLM API calls. */
export function mockRewriteQuery(question: string): string {
  return question.trim().replace(/\?+$/, '');
}

export function mockGenerateAnswer(question: string, chunks: RetrievedChunk[]): string {
  const lines = chunks.flatMap((chunk) =>
    chunk.content
      .split(/\n+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 20),
  );
  const best = lines[0] ?? chunks[0]?.content.slice(0, 400) ?? '';
  const sources = chunks
    .map(
      (c) =>
        `- Document: ${c.documentName}; document_id=${c.documentId}; Section: ${c.sectionHeading}; section_id=${c.sectionId}; Version: ${c.version}`,
    )
    .join('\n');
  return `Based on the available documents regarding "${question}": ${best}\n\nSources:\n${sources}`;
}
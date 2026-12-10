import { config } from '../config/index.js';
import { getEmbeddingProvider } from '../embeddings/index.js';
import { getReranker } from '../reranking/index.js';
import { lexicalSearch, semanticSearch } from '../repositories/documentRepository.js';
import type { AuthenticatedTeam, RetrievedChunk } from '../types/index.js';

const MIN_SCORE = 0.15;
const MIN_LEXICAL_SCORE = 0.12;
const CANDIDATE_POOL = 40;

export async function retrieveForTeam(
  team: AuthenticatedTeam,
  query: string,
  topK = 5,
): Promise<RetrievedChunk[]> {
  const reranker = getReranker();

  if (config.EMBEDDING_PROVIDER === 'mock') {
    const candidates = await lexicalSearch(team, query, CANDIDATE_POOL);
    const ranked = await reranker.rerank(query, candidates, topK);
    return ranked.filter((chunk) => chunk.score >= MIN_LEXICAL_SCORE);
  }

  const embedder = getEmbeddingProvider();
  const [vector] = await embedder.embed([query]);
  const candidates = await semanticSearch(team, vector, CANDIDATE_POOL);
  const ranked = await reranker.rerank(query, candidates, topK);
  return ranked.filter((chunk) => chunk.score >= MIN_SCORE);
}

export function hasSufficientEvidence(chunks: RetrievedChunk[]): boolean {
  if (chunks.length === 0) return false;
  const top = chunks[0]?.score ?? 0;
  return top >= MIN_SCORE;
}
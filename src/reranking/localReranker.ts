import { config } from '../config/index.js';
import { lexicalRelevanceScore } from '../retrieval/lexicalScore.js';
import type { RetrievedChunk } from '../types/index.js';
import type { Reranker } from './types.js';

/** Lightweight lexical cross-check reranker; swap via Reranker interface for a transformer cross-encoder. */
export class LocalReranker implements Reranker {
  async rerank(query: string, chunks: RetrievedChunk[], topK: number): Promise<RetrievedChunk[]> {
    const mockMode = config.EMBEDDING_PROVIDER === 'mock';
    const scored = chunks
      .map((chunk) => {
        const lexical = lexicalRelevanceScore(query, chunk.sectionHeading, chunk.content);
        const combined = mockMode
          ? lexical * 0.85 + chunk.score * 0.15
          : chunk.score * 0.6 + lexical * 0.4;
        return { ...chunk, score: combined };
      })
      .sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  }
}
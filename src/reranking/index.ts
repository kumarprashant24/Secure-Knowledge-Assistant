import { config } from '../config/index.js';
import { LocalReranker } from './localReranker.js';
import type { Reranker } from './types.js';
import type { RetrievedChunk } from '../types/index.js';

class PassthroughReranker implements Reranker {
  async rerank(_query: string, chunks: RetrievedChunk[], topK: number): Promise<RetrievedChunk[]> {
    return chunks.slice(0, topK);
  }
}

let reranker: Reranker | null = null;

export function getReranker(): Reranker {
  if (reranker) return reranker;
  reranker = config.RERANKER_PROVIDER === 'none' ? new PassthroughReranker() : new LocalReranker();
  return reranker;
}
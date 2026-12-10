import type { RetrievedChunk } from '../types/index.js';

export interface Reranker {
  rerank(query: string, chunks: RetrievedChunk[], topK: number): Promise<RetrievedChunk[]>;
}
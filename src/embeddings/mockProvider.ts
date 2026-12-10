import { createHash } from 'node:crypto';
import type { EmbeddingProvider } from './types.js';

function pseudoVector(text: string, dimension: number): number[] {
  const hash = createHash('sha256').update(text).digest();
  const vector: number[] = [];
  for (let i = 0; i < dimension; i += 1) {
    const byte = hash[i % hash.length];
    vector.push((byte / 255) * 2 - 1);
  }
  const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vector.map((v) => v / norm);
}

export class MockEmbeddingProvider implements EmbeddingProvider {
  readonly modelName = 'mock-embed-v1';
  constructor(readonly dimension: number) {}

  async embed(texts: string[]): Promise<number[][]> {
    return texts.map((t) => pseudoVector(t, this.dimension));
  }
}
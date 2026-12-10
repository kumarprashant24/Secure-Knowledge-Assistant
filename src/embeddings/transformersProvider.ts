import type { EmbeddingProvider } from './types.js';
import { config } from '../config/index.js';

type Pipeline = (
  text: string,
  options: { pooling: 'mean'; normalize: boolean },
) => Promise<{ data: Float32Array }>;

let pipelinePromise: Promise<Pipeline> | null = null;

async function loadPipeline(): Promise<Pipeline> {
  if (!pipelinePromise) {
    pipelinePromise = (async () => {
      const { pipeline } = await import('@xenova/transformers');
      return (await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2')) as Pipeline;
    })();
  }
  return pipelinePromise;
}

export class TransformersEmbeddingProvider implements EmbeddingProvider {
  readonly modelName = 'Xenova/all-MiniLM-L6-v2';
  readonly dimension = config.EMBEDDING_DIMENSION;

  async embed(texts: string[]): Promise<number[][]> {
    const extractor = await loadPipeline();
    const vectors: number[][] = [];
    for (const text of texts) {
      const output = await extractor(text, { pooling: 'mean', normalize: true });
      vectors.push(Array.from(output.data));
    }
    return vectors;
  }
}
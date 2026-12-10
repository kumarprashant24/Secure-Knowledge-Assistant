import { config } from '../config/index.js';
import { MockEmbeddingProvider } from './mockProvider.js';
import { OpenAiEmbeddingProvider } from './openaiProvider.js';
import { TransformersEmbeddingProvider } from './transformersProvider.js';
import type { EmbeddingProvider } from './types.js';

let provider: EmbeddingProvider | null = null;

export function getEmbeddingProvider(): EmbeddingProvider {
  if (provider) return provider;
  switch (config.EMBEDDING_PROVIDER) {
    case 'openai':
      provider = new OpenAiEmbeddingProvider();
      break;
    case 'mock':
      provider = new MockEmbeddingProvider(config.EMBEDDING_DIMENSION);
      break;
    case 'transformers':
    default:
      provider = new TransformersEmbeddingProvider();
  }
  return provider;
}
import OpenAI from 'openai';
import { config } from '../config/index.js';
import type { EmbeddingProvider } from './types.js';

export class OpenAiEmbeddingProvider implements EmbeddingProvider {
  readonly modelName = config.OPENAI_EMBEDDING_MODEL;
  readonly dimension = config.EMBEDDING_DIMENSION;
  private readonly client: OpenAI;

  constructor() {
    if (!config.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is required for OpenAI embeddings');
    }
    this.client = new OpenAI({ apiKey: config.OPENAI_API_KEY });
  }

  async embed(texts: string[]): Promise<number[][]> {
    const response = await this.client.embeddings.create({
      model: this.modelName,
      input: texts,
    });
    return response.data.map((row) => row.embedding);
  }
}
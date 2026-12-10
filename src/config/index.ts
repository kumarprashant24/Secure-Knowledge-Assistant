import { config as loadEnv } from 'dotenv';
import { z } from 'zod';
import type { AuthenticatedTeam } from '../types/index.js';

loadEnv();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  MCP_PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string().min(1),
  LLM_PROVIDER: z.enum(['anthropic', 'openai', 'mock']).default('anthropic'),
  ANTHROPIC_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().default('claude-sonnet-4-20250514'),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
  EMBEDDING_PROVIDER: z.enum(['transformers', 'openai', 'mock']).default('transformers'),
  OPENAI_EMBEDDING_MODEL: z.string().default('text-embedding-3-small'),
  EMBEDDING_DIMENSION: z.coerce.number().default(384),
  RERANKER_PROVIDER: z.enum(['local', 'none']).default('local'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  UPLOAD_DIR: z.string().default('./uploads'),
});

export type AppConfig = z.infer<typeof envSchema>;

export const config: AppConfig = envSchema.parse(process.env);

export function allowedDocumentTeams(team: AuthenticatedTeam): string[] {
  switch (team) {
    case 'hr':
      return ['hr', 'all'];
    case 'finance':
      return ['finance', 'all'];
    case 'admin':
      return ['hr', 'finance', 'all', 'general'];
    default:
      return ['all'];
  }
}
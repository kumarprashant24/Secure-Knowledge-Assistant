import pgImport from 'pg';
import { config } from '../config/index.js';

type QueryResult<T> = { rows: T[]; rowCount: number | null };

const { Pool } = pgImport;

export const pool = new Pool({
  connectionString: config.DATABASE_URL,
  max: 20,
  options: '-c timezone=UTC',
});

export async function query<T extends Record<string, unknown> = Record<string, unknown>>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params);
}
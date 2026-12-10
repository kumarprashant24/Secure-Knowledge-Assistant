import { query } from '../database/pool.js';
import type { AuthenticatedTeam } from '../types/index.js';

export interface ApiKeyRecord {
  id: string;
  team: AuthenticatedTeam;
  label: string;
}

export async function findActiveApiKeyByHash(keyHash: string): Promise<ApiKeyRecord | null> {
  const result = await query<{
    id: string;
    team: AuthenticatedTeam;
    label: string;
  }>(
    `SELECT id, team, label
     FROM api_keys
     WHERE key_hash = $1 AND active = TRUE AND revoked_at IS NULL`,
    [keyHash],
  );
  return result.rows[0] ?? null;
}
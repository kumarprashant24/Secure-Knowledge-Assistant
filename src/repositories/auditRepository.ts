import { query } from '../database/pool.js';
import type { AuthenticatedTeam } from '../types/index.js';

export async function insertAuditLog(input: {
  team: AuthenticatedTeam | null;
  channel: 'rest' | 'mcp';
  endpointOrTool: string;
  queryText?: string;
  outcome: string;
  status: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await query(
    `INSERT INTO audit_logs (team, channel, endpoint_or_tool, query_text, outcome, status, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
    [
      input.team,
      input.channel,
      input.endpointOrTool,
      input.queryText ?? null,
      input.outcome,
      input.status,
      JSON.stringify(input.metadata ?? {}),
    ],
  );
}
import { insertAuditLog } from '../repositories/auditRepository.js';
import type { AuthenticatedTeam } from '../types/index.js';

export async function auditRestCall(input: {
  team: AuthenticatedTeam | null;
  endpoint: string;
  queryText?: string;
  outcome: string;
  status: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await insertAuditLog({
    team: input.team,
    channel: 'rest',
    endpointOrTool: input.endpoint,
    queryText: input.queryText,
    outcome: input.outcome,
    status: input.status,
    metadata: input.metadata,
  });
}

export async function auditMcpTool(input: {
  team: AuthenticatedTeam | null;
  tool: string;
  queryText?: string;
  outcome: string;
  status: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await insertAuditLog({
    team: input.team,
    channel: 'mcp',
    endpointOrTool: input.tool,
    queryText: input.queryText,
    outcome: input.outcome,
    status: input.status,
    metadata: input.metadata,
  });
}
import type { NextFunction, Request, Response } from 'express';
import { hashApiKey } from '../utils/crypto.js';
import { findActiveApiKeyByHash } from '../repositories/apiKeyRepository.js';
import type { AuthContext } from '../types/index.js';

const HEADER = 'x-api-key';

export interface AuthenticatedRequest extends Request {
  auth?: AuthContext;
}

export async function authenticateApiKey(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const rawKey = req.header(HEADER);
  if (!rawKey) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return;
  }
  const record = await findActiveApiKeyByHash(hashApiKey(rawKey));
  if (!record) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return;
  }
  req.auth = { apiKeyId: record.id, team: record.team };
  next();
}

export function getApiKeyFromHeader(headers: Record<string, string | string[] | undefined>): string | null {
  const value = headers[HEADER] ?? headers[HEADER.toUpperCase()];
  if (!value) return null;
  return Array.isArray(value) ? value[0] : value;
}

/** Header first; `api_key` query param for clients (e.g. ChatGPT) that cannot send custom headers. */
export function getApiKeyFromRequest(
  headers: Record<string, string | string[] | undefined>,
  query: Record<string, unknown>,
): string | null {
  const fromHeader = getApiKeyFromHeader(headers);
  if (fromHeader) return fromHeader;
  const fromQuery = query.api_key;
  if (typeof fromQuery === 'string' && fromQuery.trim()) return fromQuery.trim();
  if (Array.isArray(fromQuery) && typeof fromQuery[0] === 'string') return fromQuery[0].trim();
  return null;
}

export async function resolveAuthFromApiKey(rawKey: string | null): Promise<AuthContext | null> {
  if (!rawKey) return null;
  const record = await findActiveApiKeyByHash(hashApiKey(rawKey));
  if (!record) return null;
  return { apiKeyId: record.id, team: record.team };
}
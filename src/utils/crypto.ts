import { createHash, randomBytes } from 'node:crypto';

export function hashApiKey(rawKey: string): string {
  return createHash('sha256').update(rawKey, 'utf8').digest('hex');
}

export function generateApiKey(prefix: string): string {
  return `${prefix}_${randomBytes(24).toString('base64url')}`;
}

export function apiKeyPrefix(rawKey: string): string {
  return rawKey.slice(0, 8);
}
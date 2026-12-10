import { NOT_FOUND_GENERIC } from '../types/index.js';

export function mcpNotFoundPayload() {
  return { error: NOT_FOUND_GENERIC, found: false };
}

export function mcpSearchPayload(results: unknown[]) {
  if (results.length === 0) {
    return { results: [], ...mcpNotFoundPayload() };
  }
  return { results, found: true };
}
import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { logger } from '../utils/logger.js';

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { status?: number; code?: string; error?: { code?: string } };
  return (
    record.status === 429 ||
    record.code === 'credit_balance_exhausted' ||
    record.error?.code === 'credit_balance_exhausted'
  );
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({ success: false, error: 'Validation failed', details: err.flatten() });
    return;
  }
  if (isQuotaError(err)) {
    logger.error(err);
    res.status(503).json({
      success: false,
      error:
        'LLM API quota exhausted. Add billing/credits, or set LLM_PROVIDER=mock and EMBEDDING_PROVIDER=mock in .env for free local testing.',
    });
    return;
  }
  logger.error(err);
  res.status(500).json({ success: false, error: 'Internal server error' });
}
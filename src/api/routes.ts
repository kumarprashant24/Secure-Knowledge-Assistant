import { Router } from 'express';
import multer from 'multer';
import fs from 'node:fs/promises';
import path from 'node:path';
import { runKnowledgeAgent } from '../agent/graph.js';
import { auditRestCall } from '../audit/auditService.js';
import { authenticateApiKey, type AuthenticatedRequest } from '../auth/apiKeyAuth.js';
import { config } from '../config/index.js';
import { ingestFile } from '../ingestion/ingestionService.js';
import { validateBody } from '../middleware/validate.js';
import {
  deleteDocumentByDocId,
  getDocumentByDocId,
  listDocumentsForTeam,
} from '../repositories/documentRepository.js';
import { NOT_FOUND_GENERIC } from '../types/index.js';
import { askSchema } from './schemas.js';

const upload = multer({ dest: config.UPLOAD_DIR });

export function buildApiRouter(): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({ success: true, status: 'ok' });
  });

  router.post('/ask', authenticateApiKey, validateBody(askSchema), async (req: AuthenticatedRequest, res, next) => {
    try {
      const { question } = req.body as { question: string };
      const team = req.auth!.team;
      const response = await runKnowledgeAgent(team, question);
      await auditRestCall({
        team,
        endpoint: 'POST /ask',
        queryText: question,
        outcome: response.status,
        status: 'success',
        metadata: { citationCount: response.citations.length },
      });
      res.json(response);
    } catch (error) {
      await auditRestCall({
        team: req.auth?.team ?? null,
        endpoint: 'POST /ask',
        queryText: (req.body as { question?: string }).question,
        outcome: 'error',
        status: 'failed',
      });
      next(error);
    }
  });

  router.get('/documents', authenticateApiKey, async (req: AuthenticatedRequest, res, next) => {
    try {
      const docs = await listDocumentsForTeam(req.auth!.team);
      await auditRestCall({
        team: req.auth!.team,
        endpoint: 'GET /documents',
        outcome: 'listed',
        status: 'success',
        metadata: { count: docs.length },
      });
      res.json({
        success: true,
        documents: docs.map((d) => ({
          document_id: d.doc_id,
          name: d.name,
          team: d.team,
          version: d.version,
          updated_at: d.updated_at,
          document_date: d.document_date,
        })),
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/documents/:documentId', authenticateApiKey, async (req: AuthenticatedRequest, res, next) => {
    try {
      const documentId = String(req.params.documentId);
      const doc = await getDocumentByDocId(req.auth!.team, documentId);
      if (!doc) {
        res.status(404).json({ success: false, error: NOT_FOUND_GENERIC });
        return;
      }
      res.json({
        success: true,
        document: {
          document_id: doc.doc_id,
          name: doc.name,
          team: doc.team,
          version: doc.version,
          updated_at: doc.updated_at,
          document_date: doc.document_date,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/documents/:documentId', authenticateApiKey, async (req: AuthenticatedRequest, res, next) => {
    try {
      const documentId = String(req.params.documentId);
      const existing = await getDocumentByDocId(req.auth!.team, documentId);
      if (!existing) {
        res.status(404).json({ success: false, error: NOT_FOUND_GENERIC });
        return;
      }
      await deleteDocumentByDocId(documentId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  router.post('/documents/upload', authenticateApiKey, upload.single('file'), async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!req.file) {
        res.status(400).json({ success: false, error: 'file is required' });
        return;
      }
      const result = await ingestFile(req.file.path, req.file.mimetype, req.auth!.team);
      await fs.unlink(req.file.path).catch(() => undefined);
      res.status(201).json({ success: true, ...result });
    } catch (error) {
      if (req.file?.path) await fs.unlink(req.file.path).catch(() => undefined);
      if (error instanceof Error && error.message.includes('Forbidden document team')) {
        res.status(403).json({ success: false, error: 'Forbidden' });
        return;
      }
      next(error);
    }
  });

  return router;
}
import request from 'supertest';
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../src/agent/graph.js', () => ({
  runKnowledgeAgent: vi.fn(async () => ({
    success: true,
    answer: 'mock answer',
    citations: [],
    status: 'answered',
  })),
}));

describe('REST API auth', () => {
  let app: import('express').Application;

  beforeAll(async () => {
    process.env.DATABASE_URL = process.env.DATABASE_URL ?? 'postgresql://ska:ska_password@localhost:5432/secure_knowledge';
    process.env.EMBEDDING_PROVIDER = 'mock';
    const { createApp } = await import('../src/app.js');
    app = createApp();
  });

  it('returns 401 for /ask without API key', async () => {
    const res = await request(app).post('/ask').send({ question: 'What are office hours?' });
    expect(res.status).toBe(401);
  });

  it('returns health without auth', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
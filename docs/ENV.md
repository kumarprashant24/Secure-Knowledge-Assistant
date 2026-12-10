# Environment variables

Copy [`.env.example`](../.env.example) to `.env` in the project root:

```bash
cp .env.example .env
```

All supported variables:

```
NODE_ENV=development
PORT=3000
MCP_PORT=3001

DATABASE_URL=postgresql://ska:ska_password@localhost:5432/secure_knowledge

# LLM: anthropic | openai | mock (mock = free local testing, no API calls)
LLM_PROVIDER=mock
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
ANTHROPIC_MODEL=claude-sonnet-4-20250514
OPENAI_MODEL=gpt-4o-mini

EMBEDDING_PROVIDER=mock
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
EMBEDDING_DIMENSION=384

RERANKER_PROVIDER=local

LOG_LEVEL=info
UPLOAD_DIR=./uploads
```

## Notes

- **`EMBEDDING_PROVIDER=mock`**: ingestion stores hash-based vectors; **queries use lexical search** over authorized sections so MCP/REST retrieval works without an embedding API. Re-run `npm run ingest` after switching to `openai` or `transformers`.
- **`LLM_PROVIDER=mock`**: `/ask` returns deterministic cited answers from retrieved chunks (no external LLM). Use `anthropic` or `openai` for natural-language answers in production demos.
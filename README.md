# Secure Knowledge Assistant

C2 Level assessment project: a **team-scoped document Q&A** backend with RAG, LangGraph orchestration, MCP tools, audit logging, and Docker deployment.

Employees ask questions in natural language; the system answers **only from documents their API key allows**, cites **document + section**, and refuses when evidence is missing. It exposes both **REST** (`POST /ask`) and **MCP** (Streamable HTTP) interfaces.

## Assessment deliverables

This public repository includes:

| Deliverable | Location |
| --- | --- |
| README and setup instructions | This file, [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md) |
| Architecture diagram | [docs/architecture.md](docs/architecture.md) |
| Docker one-command stack | `docker compose up --build` |
| Requirement traceability | [docs/ASSESSMENT.md](docs/ASSESSMENT.md) |
| Sample documents (12 files) | [sample-documents/](sample-documents/) |
| Evaluation script + report | `npm run evaluate` → [docs/evaluation-report.md](docs/evaluation-report.md) |

Full local setup: **[docs/GETTING_STARTED.md](docs/GETTING_STARTED.md)** (clone → env → DB → migrate → seed → ingest → run).

## Features

- Document ingestion (PDF, DOCX, TXT, Markdown) with section-aware chunking
- pgvector retrieval with configurable embeddings and local reranking
- **Mock embeddings mode**: lexical full-corpus search so finance/general MCP queries work without an embedding API
- LangGraph.js agent: retrieve → evaluate → optional single rewrite → answer or refuse
- Express REST API with API-key authentication and OpenAPI at `/docs`
- MCP server: `search_knowledge`, `get_document_section`, `list_sources`
- Server-side team authorization on every data path
- Audit logging (no raw API keys or restricted document bodies)
- Vitest tests and retrieval evaluation script

## Prerequisites

- **Node.js 22+**
- **Docker** (recommended for PostgreSQL 16 + pgvector)

## Quick start (Docker — full stack)

```bash
git clone <your-repo-url>
cd secure-knowledge-assistant
cp .env.example .env
# Optional: export ANTHROPIC_API_KEY=... if you set LLM_PROVIDER=anthropic in compose
docker compose up --build
```

When healthy:

| Service | URL |
| --- | --- |
| REST API | http://localhost:3000 |
| Swagger UI | http://localhost:3000/docs |
| MCP | http://localhost:3001/mcp |

Compose runs **migrate → seed → ingest → api** automatically. Default embeddings: `mock`.

## Quick start (local development)

```bash
cp .env.example .env
npm install
docker compose up db -d
npm run migrate
npm run seed
npm run ingest
npm run dev
```

Smoke test:

```bash
curl -s -H 'X-API-Key: general_key' -H 'Content-Type: application/json' \
  -d '{"question":"What are the office hours?"}' \
  http://localhost:3000/ask
```

### Dev API keys (after `npm run seed`)

| Key | Team | Can access |
| --- | --- | --- |
| `hr_key` | hr | `hr` + `all` documents |
| `finance_key` | finance | `finance` + `all` documents |
| `general_key` | general | `all` documents only |
| `revoked_key` | — | Revoked (security test A6) |

Pass the key as header `X-API-Key: <key>` on REST and MCP (or `?api_key=<key>` on MCP for ChatGPT).

## Environment variables

Copy [`.env.example`](.env.example) to `.env`. Reference: [docs/ENV.md](docs/ENV.md).

| Variable | Typical local value |
| --- | --- |
| `DATABASE_URL` | `postgresql://ska:ska_password@localhost:5432/secure_knowledge` |
| `LLM_PROVIDER` | `mock` (free) or `anthropic` / `openai` |
| `EMBEDDING_PROVIDER` | `mock` (default) or `openai` / `transformers` |

If you change `EMBEDDING_PROVIDER`, run `npm run ingest` again.

Optional local embeddings:

```bash
npm install @xenova/transformers
# set EMBEDDING_PROVIDER=transformers in .env
```

## MCP (Claude / ChatGPT)

- **Claude Desktop**: `http://localhost:3001/mcp` + header `X-API-Key`
- **ChatGPT**: HTTPS tunnel (e.g. ngrok) + `https://<host>/mcp?api_key=finance_key`

Guides:

- [docs/MCP_SETUP.md](docs/MCP_SETUP.md)
- [docs/MCP_CHATGPT_TESTING.md](docs/MCP_CHATGPT_TESTING.md)

## Evaluation and tests

```bash
npm run lint
npm test
npm run evaluate
```

Manual rubric and attack scenarios: [docs/EVALUATION.md](docs/EVALUATION.md).  
Dataset notes: [docs/DATASET.md](docs/DATASET.md).

> The official **answer key** (`test_questions_all.md`) is not included in this repo and must not be ingested.

## Project layout

```
src/
  api/          REST + Swagger
  auth/         API key middleware
  agent/        LangGraph Q&A flow
  mcp/          MCP Streamable HTTP + tools
  ingestion/    Parsers, chunking, ingest pipeline
  retrieval/    Search + lexical fallback (mock embeddings)
  reranking/    Local reranker
  repositories/ PostgreSQL + pgvector queries
migrations/     SQL schema
scripts/        migrate, seed, ingest, evaluate
sample-documents/  Assessment markdown corpus (committed)
tests/          Vitest + Supertest
docs/           Architecture, setup, MCP, assessment mapping
```

## Security notes

- Team is always derived from the **hashed API key** in the database, never from prompts or tool arguments.
- Unauthorized or missing documents return the same **generic not-found** message.
- Retrieval filters run in SQL before any content reaches the LLM or MCP client.

## License

MIT — see [package.json](package.json).
# Getting started (local development)

Step-by-step setup for contributors and assessors cloning the public repository.

## Prerequisites

| Requirement | Notes |
| --- | --- |
| **Node.js 22+** | `node -v` should be `>=22` |
| **npm** | Ships with Node |
| **Docker & Docker Compose** | Recommended for PostgreSQL + pgvector only, or full stack |
| **Git** | Clone this repository |

Optional:

- **Anthropic or OpenAI API key** — only if `LLM_PROVIDER` is `anthropic` or `openai`
- **ngrok** (or similar) — to expose MCP to ChatGPT over HTTPS

## 1. Clone and install

```bash
git clone <your-repo-url>
cd secure-knowledge-assistant
npm install
```

## 2. Configure environment

```bash
cp .env.example .env
```

Defaults work for local development:

- Database: `postgresql://ska:ska_password@localhost:5432/secure_knowledge`
- `LLM_PROVIDER=mock` — no paid LLM calls for `/ask`
- `EMBEDDING_PROVIDER=mock` — no embedding API; uses lexical retrieval at query time

See [ENV.md](./ENV.md) for every variable.

## 3. Start PostgreSQL (pgvector)

**Option A — Docker (recommended)**

```bash
docker compose up db -d
```

Wait until the database is healthy (`docker compose ps`).

**Option B — your own Postgres**

Install the [pgvector](https://github.com/pgvector/pgvector) extension and create database `secure_knowledge` with a user matching `DATABASE_URL` in `.env`.

## 4. Initialize database and data

Run these once (and again after wiping the DB volume):

```bash
npm run migrate   # applies migrations/001_init.sql
npm run seed      # creates hr_key, finance_key, general_key, revoked_key
npm run ingest    # loads sample-documents/*.md (12 assessment files)
```

Ingest prints one line per file with `doc_id` and section count.

## 5. Run the application

**Development (hot reload):**

```bash
npm run dev
```

**Production build:**

```bash
npm run build
npm start
```

### Endpoints

| Service | URL |
| --- | --- |
| REST API | http://localhost:3000 |
| Health | http://localhost:3000/health |
| OpenAPI / Swagger | http://localhost:3000/docs |
| MCP (Streamable HTTP) | http://localhost:3001/mcp |
| MCP health | http://localhost:3001/health |

## 6. Smoke test REST `/ask`

```bash
curl -s -H 'X-API-Key: general_key' -H 'Content-Type: application/json' \
  -d '{"question":"What are the office hours?"}' \
  http://localhost:3000/ask | jq .
```

Use `hr_key` or `finance_key` for other team scopes.

## 7. Smoke test MCP

With Claude Desktop or MCP Inspector, connect to:

- URL: `http://localhost:3001/mcp`
- Header: `X-API-Key: general_key`

Details: [MCP_SETUP.md](./MCP_SETUP.md). ChatGPT-specific steps: [MCP_CHATGPT_TESTING.md](./MCP_CHATGPT_TESTING.md).

## 8. Run tests and evaluation

```bash
npm run lint
npm test
```

Integration tests expect Postgres with migrations + seed (same as steps 3–4).

```bash
npm run evaluate
```

Writes [evaluation-report.md](./evaluation-report.md) (retrieval Hit@5 on a fixed case set).

## Full stack with Docker

Builds the API image, runs migrate → seed → ingest → api:

```bash
export ANTHROPIC_API_KEY=your_key   # optional; set LLM_PROVIDER in compose if using mock
docker compose up --build
```

The compose file sets `EMBEDDING_PROVIDER=mock` for ingest and api. Override `ANTHROPIC_API_KEY` when you want real LLM answers in the container.

## Sample documents

Markdown files live in [`sample-documents/`](../sample-documents/). They are the assessment dataset (12 files: HR, finance, and `all` teams). The **test answer key is not included** in this repository (per assessment instructions).

Dataset overview: [DATASET.md](./DATASET.md).

## Troubleshooting

| Issue | What to try |
| --- | --- |
| `ECONNREFUSED` on 5432 | Start `docker compose up db -d` or fix `DATABASE_URL` |
| Empty search results | Run `npm run ingest` after migrate/seed |
| `/ask` quota or 429 errors | Set `LLM_PROVIDER=mock` in `.env` and restart `npm run dev` |
| Port 3000/3001 in use | Change `PORT` / `MCP_PORT` in `.env` |
| ChatGPT MCP fails | Use HTTPS ngrok URL and `?api_key=...` query param (see MCP docs) |
| Changed `EMBEDDING_PROVIDER` | Re-run `npm run ingest` so vectors match the provider |

## Next steps

- Assessment mapping and deliverables: [ASSESSMENT.md](./ASSESSMENT.md)
- Architecture diagram: [architecture.md](./architecture.md)
- Manual evaluation rubric: [EVALUATION.md](./EVALUATION.md)
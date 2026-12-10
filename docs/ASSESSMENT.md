# C2 Level assessment alignment

This project implements the **Secure Knowledge Assistant** individual assessment (submit date: 10 Dec 2026). The official problem statement is summarized below; this repo is intended to be **public on Git**.

## Problem summary

Employees need answers from ~40 policy/handbook documents with:

- **Citations** (document + section) on every answer
- **Team-based access** (HR, finance, general)
- **Honest refusal** when content is not in allowed documents
- **MCP** (Claude / ChatGPT tools) and **REST API** for internal apps

## What this repository delivers

| Assessment requirement | Implementation |
| --- | --- |
| Section-aware ingestion + metadata (team, date, version) | `src/ingestion/`, `sample-documents/` |
| Embeddings + reranking | `src/embeddings/`, `src/retrieval/`, `src/reranking/` |
| MCP: `search_knowledge`, `get_document_section`, `list_sources` | `src/mcp/` on port **3001** |
| Team from API key only (never from user text) | `src/auth/`, enforced in repositories |
| LangGraph agent: retrieve → evaluate → one rewrite → answer/refuse | `src/agent/` |
| `POST /ask` with API key auth | `src/api/` on port **3000** |
| Docker `docker compose up` | `docker-compose.yml`, `Dockerfile` |
| README + architecture diagram | `README.md`, `docs/architecture.md` |
| Evaluation (retrieval + guidance for answer accuracy) | `npm run evaluate`, `docs/EVALUATION.md` |

## Security rules (assessment)

| Rule | How it is enforced |
| --- | --- |
| Server-side access control | SQL filters on `allowedDocumentTeams()` in `documentRepository.ts` |
| Generic not-found for restricted docs | `NOT_FOUND_GENERIC` on MCP and agent paths |
| Audit logging without secrets or restricted bodies | `src/audit/auditService.ts` |
| MCP tool args cannot inject team | Zod `.strict()` schemas in `src/mcp/schemas.ts` |

## Dev API keys (after `npm run seed`)

| Key | Team | Visible document teams |
| --- | --- | --- |
| `hr_key` | hr | `hr` + `all` |
| `finance_key` | finance | `finance` + `all` |
| `general_key` | general | `all` only |
| `revoked_key` | general | Revoked (attack test A6) |

## Deliverables checklist (for submission)

- [ ] Public Git repository with this README and docs
- [ ] `docker compose up --build` runs migrate, seed, ingest, and API
- [ ] Architecture diagram in `docs/architecture.md`
- [ ] 4–5 minute screen recording demonstrating:
  - Docker or local setup
  - `/ask` with at least two different API keys
  - MCP tools (search + list_sources)
  - One access-control case (e.g. finance cannot read HR salary bands)
  - Optional: evaluation report or test run

## Testing against the rubric

The full question list and answer key are **not shipped in this repo** (they must not be indexed). Assessors use the separate `test_questions_all.md` document. Locally you can still run automated retrieval checks via `npm run evaluate` and follow [EVALUATION.md](./EVALUATION.md) and [MCP_CHATGPT_TESTING.md](./MCP_CHATGPT_TESTING.md) for Parts E–F.

## Screen recording outline (suggested)

1. Clone repo, `cp .env.example .env`, `docker compose up db -d`, `npm install`, migrate/seed/ingest
2. `npm run dev` — show Swagger at `/docs`
3. `curl` `/ask` with `general_key` and `hr_key` (different answers/citations)
4. MCP: `list_sources` with `finance_key` (8 docs, no HR-only titles)
5. Attack: `get_document_section` for `hr-salary-bands` with `finance_key` → generic not found
6. `npm test` or `npm run evaluate` (optional)
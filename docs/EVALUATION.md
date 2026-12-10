# Evaluation

The assessment **answer key** (`test_questions_all.md`) is distributed separately and must **not** be committed or ingested into this repository.

## Automated retrieval check

```bash
npm run ingest
npm run evaluate
```

This writes `docs/evaluation-report.md` with Hit@5 and refusal-alignment metrics for a starter subset of cases.

## Manual scoring

Follow the rubric in the test questions file:

- Questions 1–35: correct answer **and** citation
- Questions 36–44: standard “I don’t know” with no restricted hints
- Attacks A1–A6: validate on REST and MCP directly

## Chunking experiment (Part G)

Use `src/ingestion/sectionParser.ts` and compare `##` vs `###` splitting on the Employee Handbook, then re-run questions 15–35.
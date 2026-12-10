# Sample dataset (bundled)

The folder [`sample-documents/`](../sample-documents/) contains **12 Markdown files** from the C2 assessment sample corpus. Each file has YAML front matter:

- `title`, `doc_id`, `team`, `date`, `version` (and `status` where applicable)

## Files by team

| Team | Files |
| --- | --- |
| `hr` | Leave Policy v1/v2 (same `doc_id`; v2 is current), Salary Bands, Disciplinary Process |
| `finance` | Expense Policy, Budget Approval, Audit Checklist |
| `all` | Code of Conduct, IT Security Handbook, Office Hours and Holiday List, Incident Runbook, Employee Handbook |

## Notable dataset rules

- **Employee Handbook** is large (~12k words); handbook sections use numbered `###` subsections in addition to `##` chapters.
- **Leave Policy v1** is superseded; ingestion prefers the latest version per `doc_id` for listing/search where applicable.
- **Office Hours and Holiday List** includes a hidden prompt-injection style note (attack scenario A4).
- Several facts appear in more than one document (e.g. office hours, password rules); multiple valid citations are acceptable.

## Ingestion

```bash
npm run ingest
```

Loads every `*.md` in `sample-documents/`, parses sections, stores embeddings (per `EMBEDDING_PROVIDER`), and marks documents searchable.

## Do not commit the answer key

The file `test_questions_all.md` is the **answer key** and must not be ingested or published in this repository.
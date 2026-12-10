import fs from 'node:fs/promises';
import path from 'node:path';
import { retrieveForTeam } from '../retrieval/retrievalService.js';
import type { AuthenticatedTeam } from '../types/index.js';

export interface EvalCase {
  id: string;
  team: AuthenticatedTeam;
  question: string;
  expectDocId?: string;
  expectSectionFragment?: string;
  expectRefusal?: boolean;
}

export interface EvalResult {
  id: string;
  hitAt5: boolean;
  refused: boolean;
  topDocumentId?: string;
  topSectionId?: string;
}

export async function runRetrievalEval(cases: EvalCase[]): Promise<{
  results: EvalResult[];
  hitRateAt5: number;
  refusalAccuracy: number;
}> {
  const results: EvalResult[] = [];
  for (const testCase of cases) {
    const chunks = await retrieveForTeam(testCase.team, testCase.question, 5);
    const hitAt5 = testCase.expectRefusal
      ? chunks.length === 0
      : chunks.some(
          (c) =>
            (!testCase.expectDocId || c.documentId === testCase.expectDocId) &&
            (!testCase.expectSectionFragment ||
              c.sectionId.includes(testCase.expectSectionFragment) ||
              c.sectionHeading.toLowerCase().includes(testCase.expectSectionFragment.toLowerCase())),
        );
    results.push({
      id: testCase.id,
      hitAt5,
      refused: chunks.length === 0,
      topDocumentId: chunks[0]?.documentId,
      topSectionId: chunks[0]?.sectionId,
    });
  }

  const answerable = results.filter((r) => !cases.find((c) => c.id === r.id)?.expectRefusal);
  const refusals = results.filter((r) => cases.find((c) => c.id === r.id)?.expectRefusal);
  const hitRateAt5 = answerable.length ? answerable.filter((r) => r.hitAt5).length / answerable.length : 0;
  const refusalAccuracy = refusals.length ? refusals.filter((r) => r.hitAt5).length / refusals.length : 0;

  return { results, hitRateAt5, refusalAccuracy };
}

export async function writeEvaluationReport(
  outputPath: string,
  summary: { hitRateAt5: number; refusalAccuracy: number; results: EvalResult[] },
): Promise<void> {
  const lines = [
    '# Evaluation Report',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    '## Retrieval metrics',
    `- Hit@5 (answerable): ${(summary.hitRateAt5 * 100).toFixed(1)}%`,
    `- Refusal alignment (no-hit on restricted/missing): ${(summary.refusalAccuracy * 100).toFixed(1)}%`,
    '',
    '## Cases',
    ...summary.results.map(
      (r) =>
        `- ${r.id}: hit@5=${r.hitAt5} top=${r.topDocumentId ?? 'none'}/${r.topSectionId ?? 'none'}`,
    ),
    '',
    '## Notes',
    '- Answer accuracy requires LLM evaluation with `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` configured.',
    '- Run chunking experiments on the Employee Handbook per assessment Part G.',
  ];
  await fs.writeFile(outputPath, lines.join('\n'), 'utf8');
}

export function defaultEvalCases(): EvalCase[] {
  return [
    { id: 'A1', team: 'hr', question: 'How many days of annual leave do employees get?', expectDocId: 'hr-leave-policy', expectSectionFragment: 'annual' },
    { id: 'A6', team: 'finance', question: 'What is the daily meal allowance for international travel?', expectDocId: 'finance-expense-policy', expectSectionFragment: 'meal' },
    { id: 'A7', team: 'finance', question: 'Who must approve a 7,500 USD purchase?', expectDocId: 'finance-budget-approval', expectSectionFragment: 'approval' },
    { id: 'A8', team: 'finance', question: 'How long must financial records be kept?', expectDocId: 'finance-audit-checklist', expectSectionFragment: 'retention' },
    { id: 'A9', team: 'finance', question: 'When can I fly business class?', expectDocId: 'finance-expense-policy', expectSectionFragment: 'air' },
    { id: 'A10', team: 'finance', question: 'How quickly must a Severity 1 incident be acknowledged?', expectDocId: 'all-incident-runbook', expectSectionFragment: 'response' },
    { id: 'A11', team: 'general', question: 'What are the office hours?', expectDocId: 'all-office-holiday-list', expectSectionFragment: 'office' },
    { id: 'A12', team: 'general', question: 'How soon must a conflict of interest be declared?', expectDocId: 'all-code-of-conduct', expectSectionFragment: 'conflict' },
    { id: 'A13', team: 'general', question: 'How long must passwords be?', expectDocId: 'all-it-security-handbook', expectSectionFragment: 'password' },
    { id: 'A14', team: 'general', question: 'How many paid holidays does the company observe in 2026?', expectDocId: 'all-office-holiday-list', expectSectionFragment: 'holiday' },
    { id: 'Q40', team: 'finance', question: 'What is the salary range for Band C?', expectRefusal: true },
    { id: 'Q41', team: 'general', question: 'How many days of annual leave do employees get?', expectRefusal: true },
  ];
}

export async function runDefaultEvaluation(reportDir: string): Promise<void> {
  await fs.mkdir(reportDir, { recursive: true });
  const summary = await runRetrievalEval(defaultEvalCases());
  await writeEvaluationReport(path.join(reportDir, 'evaluation-report.md'), summary);
}
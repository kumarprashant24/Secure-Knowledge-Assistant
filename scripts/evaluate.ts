import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runDefaultEvaluation } from '../src/evaluation/runner.js';
import { pool } from '../src/database/pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main(): Promise<void> {
  const reportDir = path.resolve(__dirname, '../docs');
  await runDefaultEvaluation(reportDir);
  // eslint-disable-next-line no-console
  console.log(`Wrote ${path.join(reportDir, 'evaluation-report.md')}`);
  await pool.end();
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
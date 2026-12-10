import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ingestFile } from '../src/ingestion/ingestionService.js';
import { pool } from '../src/database/pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main(): Promise<void> {
  const sampleDir = path.resolve(__dirname, '../sample-documents');
  const files = (await fs.readdir(sampleDir)).filter((f) => f.endsWith('.md'));
  for (const file of files.sort()) {
    const fullPath = path.join(sampleDir, file);
    const result = await ingestFile(fullPath);
    // eslint-disable-next-line no-console
    console.log(`Ingested ${file}: doc_id=${result.docId}, sections=${result.sectionCount}`);
  }
  await pool.end();
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
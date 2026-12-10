import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/database/pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main(): Promise<void> {
  const migrationPath = path.join(__dirname, '../migrations/001_init.sql');
  const sql = await fs.readFile(migrationPath, 'utf8');
  await pool.query(sql);
  // eslint-disable-next-line no-console
  console.log('Migrations applied');
  await pool.end();
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
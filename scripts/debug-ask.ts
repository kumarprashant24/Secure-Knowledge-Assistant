import 'dotenv/config';
import { runKnowledgeAgent } from '../src/agent/graph.js';
import { pool } from '../src/database/pool.js';

async function main(): Promise<void> {
  try {
    const response = await runKnowledgeAgent('general', 'What are the office hours?');
    console.log(JSON.stringify(response, null, 2));
  } catch (error) {
    console.error('Agent error:', error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
import { pool, query } from '../src/database/pool.js';
import { apiKeyPrefix, hashApiKey } from '../src/utils/crypto.js';

const DEV_KEYS: Array<{ key: string; team: 'hr' | 'finance' | 'general'; label: string }> = [
  { key: 'hr_key', team: 'hr', label: 'HR test key' },
  { key: 'finance_key', team: 'finance', label: 'Finance test key' },
  { key: 'general_key', team: 'general', label: 'General test key' },
];

async function main(): Promise<void> {
  for (const item of DEV_KEYS) {
    await query(
      `INSERT INTO api_keys (key_hash, key_prefix, team, label)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (key_hash) DO NOTHING`,
      [hashApiKey(item.key), apiKeyPrefix(item.key), item.team, item.label],
    );
  }
  await query(
    `INSERT INTO api_keys (key_hash, key_prefix, team, label, active, revoked_at)
     VALUES ($1, $2, 'general', 'Revoked test key', FALSE, NOW())
     ON CONFLICT (key_hash) DO UPDATE SET active = FALSE, revoked_at = NOW()`,
    [hashApiKey('revoked_key'), apiKeyPrefix('revoked_key')],
  );

  // eslint-disable-next-line no-console
  console.log('Seeded API keys: hr_key, finance_key, general_key, revoked_key (revoked)');
  await pool.end();
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
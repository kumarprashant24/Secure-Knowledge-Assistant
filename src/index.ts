import fs from 'node:fs/promises';
import { createApp } from './app.js';
import { config } from './config/index.js';
import { startMcpHttpServer } from './mcp/server.js';
import { logger } from './utils/logger.js';

async function bootstrap(): Promise<void> {
  await fs.mkdir(config.UPLOAD_DIR, { recursive: true });
  const app = createApp();
  app.listen(config.PORT, () => {
    logger.info(`REST API listening on :${config.PORT}`);
  });
  startMcpHttpServer();
}

bootstrap().catch((error) => {
  logger.error('Startup failed', error);
  process.exit(1);
});
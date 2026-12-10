import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { buildApiRouter } from './api/routes.js';
import { openApiSpec } from './api/openapi.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp(): express.Application {
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));
  app.use(morgan('combined'));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
  app.use(buildApiRouter());
  app.use(errorHandler);
  return app;
}
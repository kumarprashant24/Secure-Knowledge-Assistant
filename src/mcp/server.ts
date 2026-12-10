import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  isInitializeRequest,
} from '@modelcontextprotocol/sdk/types.js';
import express from 'express';
import { randomUUID } from 'node:crypto';
import { auditMcpTool } from '../audit/auditService.js';
import { getApiKeyFromRequest, resolveAuthFromApiKey } from '../auth/apiKeyAuth.js';
import { config } from '../config/index.js';
import type { AuthContext } from '../types/index.js';
import { logger } from '../utils/logger.js';
import { handleMcpTool } from './toolHandlers.js';

interface McpSession {
  transport: StreamableHTTPServerTransport;
  server: Server;
  auth: AuthContext;
}

const sessions = new Map<string, McpSession>();

function createMcpServer(auth: AuthContext): Server {
  const server = new Server(
    { name: 'secure-knowledge-assistant', version: '1.0.0' },
    { capabilities: { tools: {} } },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
      {
        name: 'search_knowledge',
        description:
          'Search company knowledge-base sections authorized for the API key team. Team access is never taken from tool arguments.',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string' },
            top_k: { type: 'number' },
          },
          required: ['query'],
          additionalProperties: false,
        },
      },
      {
        name: 'get_document_section',
        description:
          'Retrieve a document section by IDs if authorized. Returns the same not-found response for missing and restricted content.',
        inputSchema: {
          type: 'object',
          properties: {
            document_id: { type: 'string' },
            section_id: { type: 'string' },
          },
          required: ['document_id', 'section_id'],
          additionalProperties: false,
        },
      },
      {
        name: 'list_sources',
        description: 'List knowledge-base documents visible to the API key team only.',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      },
    ],
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { payload, isError } = await handleMcpTool(auth, request.params.name, request.params.arguments);
    return {
      content: [{ type: 'text', text: JSON.stringify(payload) }],
      isError,
    };
  });

  return server;
}

function destroySession(sessionId: string): void {
  sessions.delete(sessionId);
}

async function authenticateMcpRequest(
  headers: Record<string, string | string[] | undefined>,
  query: Record<string, unknown>,
): Promise<AuthContext | null> {
  const apiKey = getApiKeyFromRequest(headers, query);
  return resolveAuthFromApiKey(apiKey);
}

export function startMcpHttpServer(): void {
  const app = express();
  app.use(express.json());

  app.post('/mcp', async (req, res) => {
    const sessionId = req.header('mcp-session-id');
    try {
      const auth = await authenticateMcpRequest(
        req.headers as Record<string, string | string[] | undefined>,
        req.query as Record<string, unknown>,
      );
      if (!auth) {
        await auditMcpTool({
          team: null,
          tool: 'POST /mcp',
          queryText: undefined,
          outcome: 'unauthorized',
          status: 'failed',
        });
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const existing = sessionId ? sessions.get(sessionId) : undefined;
      if (!existing && isInitializeRequest(req.body)) {
        const server = createMcpServer(auth);
        let transport: StreamableHTTPServerTransport | undefined;
        transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => randomUUID(),
          onsessioninitialized: (id) => {
            if (transport) {
              sessions.set(id, { transport, server, auth });
            }
          },
        });
        transport.onclose = () => {
          if (transport?.sessionId) destroySession(transport.sessionId);
        };
        await server.connect(transport);
        await transport.handleRequest(req, res, req.body);
        return;
      }
      if (!existing) {
        res.status(400).json({ error: 'Invalid or missing MCP session' });
        return;
      }
      await existing.transport.handleRequest(req, res, req.body);
    } catch (error) {
      logger.error('MCP HTTP error', error);
      if (!res.headersSent) res.status(500).json({ error: 'MCP processing failed' });
    }
  });

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  app.listen(config.MCP_PORT, () => {
    logger.info(`MCP HTTP server listening on :${config.MCP_PORT}`);
  });
}
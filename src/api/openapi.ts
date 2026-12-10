export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Secure Knowledge Assistant API',
    version: '1.0.0',
    description: 'Team-authorized RAG API with citations and audit logging.',
  },
  components: {
    securitySchemes: {
      ApiKeyAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'X-API-Key',
      },
    },
  },
  security: [{ ApiKeyAuth: [] }],
  paths: {
    '/health': {
      get: {
        summary: 'Health check',
        security: [],
        responses: { '200': { description: 'OK' } },
      },
    },
    '/ask': {
      post: {
        summary: 'Ask a question',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['question'],
                properties: { question: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Answer payload' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/documents': {
      get: { summary: 'List authorized documents', responses: { '200': { description: 'Document list' } } },
    },
    '/documents/upload': {
      post: { summary: 'Upload and ingest a document', responses: { '201': { description: 'Created' } } },
    },
    '/documents/{documentId}': {
      get: { summary: 'Get document metadata', responses: { '200': { description: 'Document' }, '404': { description: 'Not found' } } },
      delete: { summary: 'Delete document', responses: { '204': { description: 'Deleted' }, '404': { description: 'Not found' } } },
    },
  },
};
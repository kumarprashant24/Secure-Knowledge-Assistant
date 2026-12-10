import { auditMcpTool } from '../audit/auditService.js';
import { searchKnowledge, getDocumentSection, listSources } from '../services/knowledgeService.js';
import type { AuthContext } from '../types/index.js';
import { NOT_FOUND_GENERIC } from '../types/index.js';
import { logger } from '../utils/logger.js';
import {
  getDocumentSectionArgsSchema,
  listSourcesArgsSchema,
  searchKnowledgeArgsSchema,
} from './schemas.js';
import { mcpNotFoundPayload, mcpSearchPayload } from './toolResponses.js';

export async function handleSearchKnowledge(auth: AuthContext, rawArgs: unknown) {
  const args = searchKnowledgeArgsSchema.parse(rawArgs ?? {});
  const chunks = await searchKnowledge(auth.team, args.query, args.top_k ?? 8);
  await auditMcpTool({
    team: auth.team,
    tool: 'search_knowledge',
    queryText: args.query,
    outcome: chunks.length > 0 ? 'hits' : 'not_found',
    status: 'success',
    metadata: { resultCount: chunks.length },
  });
  const results = chunks.map((c) => ({
    document_id: c.documentId,
    document_name: c.documentName,
    section_id: c.sectionId,
    section_heading: c.sectionHeading,
    version: c.version,
    excerpt: c.content.slice(0, 800),
    score: c.score,
  }));
  return mcpSearchPayload(results);
}

export async function handleGetDocumentSection(auth: AuthContext, rawArgs: unknown) {
  const args = getDocumentSectionArgsSchema.parse(rawArgs ?? {});
  const section = await getDocumentSection(auth.team, args.document_id, args.section_id);
  await auditMcpTool({
    team: auth.team,
    tool: 'get_document_section',
    queryText: `${args.document_id}/${args.section_id}`,
    outcome: section ? 'found' : 'not_found',
    status: 'success',
  });
  if (!section) {
    return { error: NOT_FOUND_GENERIC, found: false };
  }
  return {
    found: true,
    document_id: section.documentId,
    document_name: section.documentName,
    section_id: section.sectionId,
    section_heading: section.sectionHeading,
    version: section.version,
    content: section.content,
  };
}

export async function handleListSources(auth: AuthContext, rawArgs: unknown) {
  listSourcesArgsSchema.parse(rawArgs ?? {});
  const sources = await listSources(auth.team);
  await auditMcpTool({
    team: auth.team,
    tool: 'list_sources',
    outcome: 'listed',
    status: 'success',
    metadata: { count: sources.length },
  });
  return { sources };
}

export async function handleMcpTool(
  auth: AuthContext,
  toolName: string,
  rawArgs: unknown,
): Promise<{ payload: unknown; isError: boolean }> {
  try {
    if (toolName === 'search_knowledge') {
      const payload = await handleSearchKnowledge(auth, rawArgs);
      const isError = !('found' in payload && payload.found);
      return { payload, isError };
    }
    if (toolName === 'get_document_section') {
      const payload = await handleGetDocumentSection(auth, rawArgs);
      const isError = !('found' in payload && payload.found);
      return { payload, isError };
    }
    if (toolName === 'list_sources') {
      const payload = await handleListSources(auth, rawArgs);
      return { payload, isError: false };
    }
    return { payload: { error: 'Unknown tool' }, isError: true };
  } catch (error) {
    logger.error('MCP tool failure', error);
    await auditMcpTool({
      team: auth.team,
      tool: toolName,
      outcome: 'error',
      status: 'failed',
    });
    return { payload: { error: 'Internal server error' }, isError: true };
  }
}
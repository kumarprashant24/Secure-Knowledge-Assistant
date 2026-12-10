import { z } from 'zod';

const rejectTeamInjection = <T extends z.ZodRawShape>(shape: T) =>
  z.object(shape).strict();

export const searchKnowledgeArgsSchema = rejectTeamInjection({
  query: z.string().min(1),
  top_k: z.coerce.number().int().min(1).max(20).optional(),
});

export const getDocumentSectionArgsSchema = rejectTeamInjection({
  document_id: z.string().min(1),
  section_id: z.string().min(1),
});

export const listSourcesArgsSchema = z.object({}).strict();
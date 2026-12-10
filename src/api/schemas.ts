import { z } from 'zod';

export const askSchema = z.object({
  question: z.string().min(3).max(4000),
});

export const uploadMetadataSchema = z.object({
  doc_id: z.string().optional(),
  title: z.string().optional(),
  team: z.string().optional(),
  version: z.string().optional(),
  status: z.string().optional(),
  date: z.string().optional(),
});
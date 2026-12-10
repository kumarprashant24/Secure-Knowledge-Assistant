import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import mammoth from 'mammoth';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse') as (buffer: Buffer) => Promise<{ text: string }>;

export interface ParsedDocument {
  title: string;
  docId: string;
  team: string;
  version: string;
  status: string;
  documentDate?: string;
  body: string;
  sourceFilename: string;
  sourceMime: string;
}

/** gray-matter may parse YAML dates as Date objects; always store YYYY-MM-DD for Postgres DATE columns. */
export function formatDocumentDate(value: unknown): string | undefined {
  if (value == null) return undefined;
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  const text = String(value).trim();
  const match = text.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : undefined;
}

export async function parseFile(filePath: string, mimeHint?: string): Promise<ParsedDocument> {
  const ext = path.extname(filePath).toLowerCase();
  const sourceFilename = path.basename(filePath);
  const buffer = await fs.readFile(filePath);

  let rawText = '';
  let sourceMime = mimeHint ?? 'application/octet-stream';

  if (ext === '.md' || ext === '.txt') {
    sourceMime = ext === '.md' ? 'text/markdown' : 'text/plain';
    rawText = buffer.toString('utf8');
  } else if (ext === '.docx') {
    sourceMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const result = await mammoth.extractRawText({ buffer });
    rawText = result.value;
  } else if (ext === '.pdf') {
    sourceMime = 'application/pdf';
    const parsed = await pdfParse(buffer);
    rawText = parsed.text;
  } else {
    throw new Error(`Unsupported file type: ${ext}`);
  }

  const { data, content } = matter(rawText);
  const title = String(data.title ?? path.basename(filePath, ext));
  const docId = String(data.doc_id ?? slugFromName(title));
  const team = String(data.team ?? 'all');
  const version = String(data.version ?? '1.0');
  const status = String(data.status ?? 'current');
  const documentDate = formatDocumentDate(data.date);

  return {
    title,
    docId,
    team,
    version,
    status,
    documentDate,
    body: content,
    sourceFilename,
    sourceMime,
  };
}

function slugFromName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
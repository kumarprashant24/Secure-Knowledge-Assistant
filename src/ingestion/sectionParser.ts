export interface ParsedSection {
  sectionId: string;
  sectionHeading: string;
  content: string;
  chunkIndex: number;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

/** Split markdown/text by `##` chapters and `###` subsections (handbook-friendly). */
export function splitIntoSections(markdown: string): ParsedSection[] {
  const lines = markdown.split(/\r?\n/);
  const sections: ParsedSection[] = [];
  let currentHeading = 'Overview';
  let currentParent = '';
  let buffer: string[] = [];

  const flush = () => {
    const content = buffer.join('\n').trim();
    if (!content) return;
    const headingKey = currentParent ? `${currentParent} ${currentHeading}` : currentHeading;
    const sectionId = slugify(headingKey);
    sections.push({
      sectionId,
      sectionHeading: currentHeading,
      content,
      chunkIndex: 0,
    });
    buffer = [];
  };

  for (const line of lines) {
    if (line.startsWith('## ')) {
      flush();
      currentParent = line.replace(/^##\s+/, '').trim();
      currentHeading = currentParent;
      continue;
    }
    if (line.startsWith('### ')) {
      flush();
      currentHeading = line.replace(/^###\s+/, '').trim();
      continue;
    }
    if (line.startsWith('# ')) {
      continue;
    }
    buffer.push(line);
  }
  flush();

  if (sections.length === 0) {
    const trimmed = markdown.trim();
    if (trimmed) {
      sections.push({
        sectionId: 'full-document',
        sectionHeading: 'Document',
        content: trimmed,
        chunkIndex: 0,
      });
    }
  }
  return sections;
}
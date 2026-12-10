import { describe, expect, it } from 'vitest';
import { splitIntoSections } from '../src/ingestion/sectionParser.js';

describe('splitIntoSections', () => {
  it('splits markdown by ## and ### headings', () => {
    const md = `# Title\n\n## Chapter\nIntro\n\n### Detail\nBody text\n`;
    const sections = splitIntoSections(md);
    expect(sections.length).toBe(2);
    expect(sections[1].sectionHeading).toBe('Detail');
    expect(sections[1].content).toContain('Body text');
  });
});
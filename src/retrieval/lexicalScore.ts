const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'being',
  'what',
  'how',
  'many',
  'when',
  'can',
  'could',
  'should',
  'would',
  'do',
  'does',
  'did',
  'must',
  'i',
  'me',
  'my',
  'we',
  'our',
  'you',
  'your',
  'it',
  'its',
  'this',
  'that',
  'there',
  'who',
  'which',
  'where',
  'to',
  'for',
  'of',
  'in',
  'on',
  'at',
  'by',
  'with',
  'from',
  'as',
  'and',
  'or',
  'if',
  'also',
  'have',
  'has',
  'had',
  'will',
  'am',
  'within',
  'need',
  'needed',
  'get',
  'give',
  'tell',
]);

export function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 0 && !STOP_WORDS.has(t)),
  );
}

function tokenMatchesQuery(queryToken: string, candidateToken: string): boolean {
  if (queryToken === candidateToken) return true;
  const minStem = 4;
  if (queryToken.length >= minStem && candidateToken.startsWith(queryToken)) return true;
  if (candidateToken.length >= minStem && queryToken.startsWith(candidateToken)) return true;
  return false;
}

function countTokenHits(queryTokens: Set<string>, targetTokens: Set<string>, weight: number): number {
  let hits = 0;
  for (const queryToken of queryTokens) {
    for (const targetToken of targetTokens) {
      if (tokenMatchesQuery(queryToken, targetToken)) {
        hits += weight;
        break;
      }
    }
  }
  return hits;
}

const PHRASE_BOOSTS = [
  'severity 1',
  'severity 2',
  'severity 3',
  'department head',
  'meal allowance',
  'business class',
  'office hours',
  'record retention',
  'post-incident review',
];

/** Lexical relevance for mock-embedding retrieval (full-corpus scan). */
export function lexicalRelevanceScore(query: string, sectionHeading: string, content: string): number {
  const q = tokenize(query);
  if (q.size === 0) return 0;

  const heading = tokenize(sectionHeading);
  const body = tokenize(content);

  let hits = countTokenHits(q, heading, 2) + countTokenHits(q, body, 1);

  const normalizedQuery = query.toLowerCase();
  const haystack = `${sectionHeading}\n${content}`.toLowerCase();
  if (haystack.includes(normalizedQuery)) {
    hits += q.size * 2;
  }

  for (const phrase of PHRASE_BOOSTS) {
    if (normalizedQuery.includes(phrase) && haystack.includes(phrase)) {
      hits += 6;
    }
  }

  if (/\b(acknowledged|acknowledge)\b/i.test(query) && /\backnowledg/i.test(haystack)) {
    hits += 5;
  }
  if (/\bresponse times?\b/i.test(sectionHeading) && /\backnowledg/i.test(query)) {
    hits += 6;
  }
  if (/\bpurchase\b/i.test(query) && /\bpurchas/i.test(haystack)) {
    hits += 3;
  }

  const numbers = query.match(/\d[\d,]*\.?\d*/g) ?? [];
  for (const raw of numbers) {
    const compact = raw.replace(/,/g, '');
    if (haystack.includes(raw.toLowerCase()) || haystack.includes(compact)) {
      hits += 4;
    }
  }

  const maxWeight = q.size * 2;
  return hits / Math.max(maxWeight, 1);
}
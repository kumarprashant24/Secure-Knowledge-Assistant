import { describe, expect, it } from 'vitest';
import { lexicalRelevanceScore } from '../src/retrieval/lexicalScore.js';

describe('lexicalRelevanceScore', () => {
  it('ranks a matching policy section above unrelated handbook text', () => {
    const query = 'What is the daily meal allowance for international travel?';
    const meal = lexicalRelevanceScore(
      query,
      'Meal Allowance',
      'International travel daily meal allowance is 60 USD per day.',
    );
    const noise = lexicalRelevanceScore(
      query,
      'Remote Working',
      'You may work from another country for up to 20 days per year with approval.',
    );
    expect(meal).toBeGreaterThan(noise);
  });

  it('boosts numeric overlap for budget approval questions', () => {
    const query = 'Who must approve a 7,500 USD purchase?';
    const budget = lexicalRelevanceScore(
      query,
      'Approval Limits',
      'Purchases above 5,000 USD require department head approval and three written quotes.',
    );
    expect(budget).toBeGreaterThan(0.08);
  });
});
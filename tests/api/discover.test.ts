import { describe, it, expect } from 'vitest';
import { buildDiscoverQuery } from '../../apps/api/src/services/discover.service.js';
import { buildMatchReasons } from '../../apps/api/src/services/match-reasons.service.js';

describe('buildDiscoverQuery', () => {
  it('builds a query with no constraints', () => {
    const { sql, values } = buildDiscoverQuery({ limit: 10, offset: 0 });
    expect(sql).toContain('FROM agents a');
    expect(sql).toContain('status_verified = TRUE');
    expect(values).toHaveLength(2); // just limit + offset
  });

  it('applies minTrustScore filter', () => {
    const { sql, values } = buildDiscoverQuery({ minTrustScore: 70, limit: 10, offset: 0 });
    expect(sql).toContain('r.trust_score >= $1');
    expect(values[0]).toBe(70);
  });

  it('applies capabilities filter (JSONB contains)', () => {
    const { sql, values } = buildDiscoverQuery({
      capabilities: ['answer_support_tickets'],
      limit: 10,
      offset: 0,
    });
    expect(sql).toContain('capabilities @>');
    expect(values[0]).toContain('answer_support_tickets');
  });

  it('applies excludedTools filter', () => {
    const { sql, values } = buildDiscoverQuery({
      excludedTools: ['browser'],
      limit: 10,
      offset: 0,
    });
    expect(sql).toContain('NOT (a.allowed_tools');
    expect(values[0]).toEqual(['browser']);
  });

  it('applies language filter', () => {
    const { sql, values } = buildDiscoverQuery({
      requiredLanguages: ['fr'],
      limit: 10,
      offset: 0,
    });
    expect(sql).toContain('supported_languages @>');
    expect(values[0]).toContain('fr');
  });

  it('applies maxAutonomyLevel filter', () => {
    const { sql, values } = buildDiscoverQuery({
      maxAutonomyLevel: 2,
      limit: 10,
      offset: 0,
    });
    expect(sql).toContain('autonomy_level <= $1');
    expect(values[0]).toBe(2);
  });
});

describe('buildMatchReasons', () => {
  const mockRow = {
    trust_score: '84.5',
    security_score: '95',
    capabilities: ['answer_support_tickets'],
    supported_languages: ['fr', 'en'],
    autonomy_level: 2,
  };

  it('always includes trust dimension', () => {
    const reasons = buildMatchReasons(mockRow, { limit: 10, offset: 0 });
    expect(reasons.find((r) => r.dimension === 'trust')).toBeDefined();
  });

  it('marks trust as passed when above threshold', () => {
    const reasons = buildMatchReasons(mockRow, { minTrustScore: 70, limit: 10, offset: 0 });
    const trustReason = reasons.find((r) => r.dimension === 'trust');
    expect(trustReason?.passed).toBe(true);
  });

  it('marks trust as failed when below threshold', () => {
    const reasons = buildMatchReasons(mockRow, { minTrustScore: 90, limit: 10, offset: 0 });
    const trustReason = reasons.find((r) => r.dimension === 'trust');
    expect(trustReason?.passed).toBe(false);
  });

  it('includes capability reason when capabilities requested', () => {
    const reasons = buildMatchReasons(mockRow, {
      capabilities: ['answer_support_tickets'],
      limit: 10,
      offset: 0,
    });
    expect(reasons.find((r) => r.dimension === 'capability')).toBeDefined();
  });
});

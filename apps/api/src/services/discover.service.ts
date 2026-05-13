import type { DiscoverRequest } from '../routes/discover.js';

/**
 * Builds the SQL query for POST /discover.
 *
 * Logic:
 * 1. Hard filters  — applied with WHERE clauses (AND logic)
 *    All constraints are strict: agents that don't match are excluded.
 * 2. Soft ranking  — computed as match_score in the SELECT
 *    Combines: trust_score, text relevance, recent activity.
 */
export function buildDiscoverQuery(params: DiscoverRequest) {
  const conditions: string[] = ['a.status_verified = TRUE'];
  const values: any[] = [];
  let idx = 1;

  // --- Hard filters ---

  if (params.minTrustScore !== undefined) {
    conditions.push(`r.trust_score >= $${idx++}`);
    values.push(params.minTrustScore);
  }

  if (params.minReliabilityScore !== undefined) {
    conditions.push(`r.reliability_score >= $${idx++}`);
    values.push(params.minReliabilityScore);
  }

  if (params.minSecurityScore !== undefined) {
    conditions.push(`r.security_score >= $${idx++}`);
    values.push(params.minSecurityScore);
  }

  if (params.categories && params.categories.length > 0) {
    conditions.push(`a.category = ANY($${idx++}::text[])`);
    values.push(params.categories);
  }

  if (params.capabilities && params.capabilities.length > 0) {
    // Agent must have ALL required capabilities
    conditions.push(`a.capabilities @> $${idx++}::jsonb`);
    values.push(JSON.stringify(params.capabilities));
  }

  if (params.requiredLanguages && params.requiredLanguages.length > 0) {
    conditions.push(`a.supported_languages @> $${idx++}::jsonb`);
    values.push(JSON.stringify(params.requiredLanguages));
  }

  if (params.maxAutonomyLevel !== undefined) {
    conditions.push(`a.autonomy_level <= $${idx++}`);
    values.push(params.maxAutonomyLevel);
  }

  if (params.excludedTools && params.excludedTools.length > 0) {
    // Agent must have NONE of the excluded tools
    conditions.push(`NOT (a.allowed_tools ?| $${idx++}::text[])`);
    values.push(params.excludedTools);
  }

  if (params.requiredTools && params.requiredTools.length > 0) {
    conditions.push(`a.allowed_tools @> $${idx++}::jsonb`);
    values.push(JSON.stringify(params.requiredTools));
  }

  if (params.excludeAgentIds && params.excludeAgentIds.length > 0) {
    conditions.push(`a.id != ALL($${idx++}::uuid[])`);
    values.push(params.excludeAgentIds);
  }

  // --- Soft ranking: match_score ---
  // Weighted combination of trust_score + text relevance + recent activity
  let textRelevance = '0';
  if (params.query) {
    textRelevance = `ts_rank(
      to_tsvector('english', a.name || ' ' || a.description),
      plainto_tsquery('english', $${idx++})
    ) * 30`;
    values.push(params.query);

    // Add text filter: agents must loosely match the query
    conditions.push(`(
      a.name ILIKE $${idx} OR
      a.description ILIKE $${idx} OR
      a.capabilities::text ILIKE $${idx++}
    )`);
    values.push(`%${params.query}%`);
  }

  const matchScore = `(
    COALESCE(r.trust_score, 0) * 0.6
    + ${textRelevance}
    + LEAST(COALESCE(r.last_30d_executions, 0)::float / 100, 10)
  ) AS match_score`;

  // --- Full query ---
  const where = `WHERE ${conditions.join(' AND ')}`;

  const sql = `
    SELECT
      a.*,
      r.trust_score, r.reliability_score, r.quality_score,
      r.security_score, r.efficiency_score,
      r.total_executions, r.last_30d_executions,
      r.last_updated AS rep_last_updated,
      ${matchScore}
    FROM agents a
    LEFT JOIN reputation r ON r.agent_id = a.id
    ${where}
    ORDER BY match_score DESC
    LIMIT $${idx++} OFFSET $${idx++}
  `;
  values.push(params.limit);
  values.push(params.offset);

  // Count query (same filters, no pagination)
  const countSql = `
    SELECT COUNT(*) AS count
    FROM agents a
    LEFT JOIN reputation r ON r.agent_id = a.id
    ${where}
  `;

  return {
    sql,
    values,
    countSql,
    countValues: values.slice(0, values.length - 2), // strip limit/offset
  };
}

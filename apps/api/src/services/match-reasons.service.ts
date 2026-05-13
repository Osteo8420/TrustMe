import type { DiscoverRequest } from '../routes/discover.js';

/**
 * Build the matchReasons array for a given agent row and request.
 * Each reason explains WHY the agent was included and ranked at its position.
 */
export function buildMatchReasons(row: any, params: DiscoverRequest) {
  const reasons = [];

  // Trust score
  reasons.push({
    dimension: 'trust',
    label: params.minTrustScore
      ? `Trust score: ${row.trust_score}/100 (above threshold of ${params.minTrustScore})`
      : `Trust score: ${row.trust_score}/100`,
    score: parseFloat(row.trust_score ?? '0'),
    passed: params.minTrustScore ? row.trust_score >= params.minTrustScore : true,
  });

  // Security
  if (params.minSecurityScore !== undefined) {
    reasons.push({
      dimension: 'security',
      label: `Security score: ${row.security_score}/100 (threshold: ${params.minSecurityScore})`,
      score: parseFloat(row.security_score ?? '0'),
      passed: row.security_score >= params.minSecurityScore,
    });
  }

  // Capabilities
  if (params.capabilities && params.capabilities.length > 0) {
    const agentCaps: string[] = row.capabilities ?? [];
    const matched = params.capabilities.filter((c) => agentCaps.includes(c));
    reasons.push({
      dimension: 'capability',
      label: `Capabilities matched: ${matched.join(', ')}`,
      passed: matched.length === params.capabilities.length,
    });
  }

  // Cost
  if (params.maxEstimatedCostPerCall !== undefined && row.avg_cost !== undefined) {
    reasons.push({
      dimension: 'cost',
      label: `Avg cost per call: $${parseFloat(row.avg_cost).toFixed(4)} (limit: $${params.maxEstimatedCostPerCall})`,
      score: parseFloat(row.avg_cost ?? '0'),
      passed: parseFloat(row.avg_cost) <= params.maxEstimatedCostPerCall,
    });
  }

  // Latency
  if (params.maxLatencyMs !== undefined && row.avg_latency !== undefined) {
    reasons.push({
      dimension: 'latency',
      label: `Avg latency: ${Math.round(row.avg_latency)}ms (limit: ${params.maxLatencyMs}ms)`,
      score: parseFloat(row.avg_latency ?? '0'),
      passed: parseFloat(row.avg_latency) <= params.maxLatencyMs,
    });
  }

  // Language
  if (params.requiredLanguages && params.requiredLanguages.length > 0) {
    const agentLangs: string[] = row.supported_languages ?? [];
    const matched = params.requiredLanguages.filter((l) => agentLangs.includes(l));
    reasons.push({
      dimension: 'language',
      label: `Supports: ${matched.join(', ')}`,
      passed: matched.length === params.requiredLanguages.length,
    });
  }

  // Autonomy
  if (params.maxAutonomyLevel !== undefined) {
    reasons.push({
      dimension: 'autonomy',
      label: `Autonomy level: ${row.autonomy_level} (max allowed: ${params.maxAutonomyLevel})`,
      score: row.autonomy_level,
      passed: row.autonomy_level <= params.maxAutonomyLevel,
    });
  }

  return reasons;
}

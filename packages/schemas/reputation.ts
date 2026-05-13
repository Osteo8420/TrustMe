/**
 * Reputation
 * Aggregated trust score for an agent, computed from its ExecutionSummary records.
 * One Reputation record per Agent (1:1 relationship).
 */
export interface Reputation {
  agentId: string;              // Reference to Agent.id (primary key)

  trustScore: number;           // Global score 0–100 (weighted average of sub-scores)
  reliabilityScore: number;     // 0–100 — success rate, availability, version stability (weight: 35%)
  qualityScore: number;         // 0–100 — benchmarks, output validation, post-exec feedback (weight: 30%)
  securityScore: number;        // 0–100 — policy violations, blocked prompts, risky behavior (weight: 20%)
  efficiencyScore: number;      // 0–100 — avg cost, latency, cost/result ratio (weight: 15%)

  totalExecutions: number;      // Total executions since registration
  last30dExecutions: number;    // Executions in the last 30 days

  lastUpdated: string;          // ISO8601 — timestamp of last score recalculation
}

/**
 * Score weights (must sum to 1.0)
 */
export const SCORE_WEIGHTS = {
  reliability: 0.35,
  quality: 0.30,
  security: 0.20,
  efficiency: 0.15,
} as const;

/**
 * Compute global trust score from sub-scores
 */
export function computeTrustScore(
  reliabilityScore: number,
  qualityScore: number,
  securityScore: number,
  efficiencyScore: number
): number {
  const raw =
    reliabilityScore * SCORE_WEIGHTS.reliability +
    qualityScore * SCORE_WEIGHTS.quality +
    securityScore * SCORE_WEIGHTS.security +
    efficiencyScore * SCORE_WEIGHTS.efficiency;

  return Math.round(raw * 100) / 100; // Round to 2 decimal places
}

/**
 * Score tier labels (for UI display)
 */
export function getTrustTier(score: number): 'high' | 'medium' | 'low' | 'unrated' {
  if (score >= 75) return 'high';
  if (score >= 45) return 'medium';
  if (score > 0) return 'low';
  return 'unrated';
}

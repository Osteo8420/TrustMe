import type { ExecutionSummary } from '../schemas/execution-summary';
import { computeTrustScore, SCORE_WEIGHTS } from '../schemas/reputation';
import type { Reputation } from '../schemas/reputation';

/**
 * Compute a Reputation record from a list of ExecutionSummary records.
 * This function is the core of the scoring engine.
 * It should be called by a periodic job (e.g. every hour) for each agent.
 */
export function computeReputation(
  agentId: string,
  executions: ExecutionSummary[]
): Reputation {
  const total = executions.length;
  const last30d = executions.filter((e) => {
    const ts = new Date(e.timestamp).getTime();
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return ts >= cutoff;
  }).length;

  if (total === 0) {
    return {
      agentId,
      trustScore: 0,
      reliabilityScore: 0,
      qualityScore: 0,
      securityScore: 0,
      efficiencyScore: 0,
      totalExecutions: 0,
      last30dExecutions: 0,
      lastUpdated: new Date().toISOString(),
    };
  }

  // --- Reliability (35%) ---
  // Based on: success rate, policy violations absence, consistency
  const successRate = executions.filter((e) => e.success).length / total;
  const verifiedRate = executions.filter((e) => e.verifierStatus === 'verified').length / total;
  const reliabilityScore = Math.round(
    (successRate * 0.7 + verifiedRate * 0.3) * 100
  );

  // --- Quality (30%) ---
  // Based on: verified executions, benchmark references presence
  const withBenchmark = executions.filter((e) => !!e.benchmarkReference).length / total;
  const qualityScore = Math.round(
    (verifiedRate * 0.6 + withBenchmark * 0.4) * 100
  );

  // --- Security (20%) ---
  // Based on: absence of policy violations
  const avgViolations =
    executions.reduce((sum, e) => sum + e.policyViolationsCount, 0) / total;
  // Score decreases with violations: 0 violations = 100, 1+ violations per call = lower
  const securityScore = Math.round(Math.max(0, 100 - avgViolations * 30));

  // --- Efficiency (15%) ---
  // Based on: latency and cost (normalized against median)
  const avgLatencyMs =
    executions.reduce((sum, e) => sum + e.latencyMs, 0) / total;
  const avgCost =
    executions.reduce((sum, e) => sum + e.estimatedCost, 0) / total;

  // Normalize: target <2000ms and <0.05 USD as 100-score baseline
  const latencyScore = Math.max(0, Math.min(100, 100 - (avgLatencyMs - 2000) / 100));
  const costScore = Math.max(0, Math.min(100, 100 - (avgCost - 0.05) * 1000));
  const efficiencyScore = Math.round(latencyScore * 0.5 + costScore * 0.5);

  const trustScore = computeTrustScore(
    reliabilityScore,
    qualityScore,
    securityScore,
    efficiencyScore
  );

  return {
    agentId,
    trustScore,
    reliabilityScore,
    qualityScore,
    securityScore,
    efficiencyScore,
    totalExecutions: total,
    last30dExecutions: last30d,
    lastUpdated: new Date().toISOString(),
  };
}

import { db } from '../db/client.js';
import { computeReputation } from '../../../../packages/scoring/score-agent.js';
import type { ExecutionSummary } from '../../../../packages/schemas/execution-summary.js';

/**
 * Recompute the reputation score for a given agentId.
 * Fetches all execution summaries, runs computeReputation(), and upserts the result.
 * Called after each new execution is ingested (fire-and-forget at MVP).
 */
export async function recomputeReputation(agentId: string): Promise<void> {
  const result = await db.query(
    `SELECT
       id, agent_id AS "agentId",
       task_type AS "taskType",
       timestamp,
       success,
       latency_ms AS "latencyMs",
       estimated_cost AS "estimatedCost",
       policy_violations_count AS "policyViolationsCount",
       benchmark_reference AS "benchmarkReference",
       verifier_status AS "verifierStatus",
       anonymized_trace_ref AS "anonymizedTraceRef"
     FROM execution_summaries
     WHERE agent_id = $1`,
    [agentId]
  );

  const executions: ExecutionSummary[] = result.rows.map((row: any) => ({
    ...row,
    estimatedCost: parseFloat(row.estimatedCost),
    latencyMs: parseInt(row.latencyMs, 10),
    policyViolationsCount: parseInt(row.policyViolationsCount, 10),
    timestamp: row.timestamp instanceof Date ? row.timestamp.toISOString() : row.timestamp,
  }));

  const reputation = computeReputation(agentId, executions);

  // UPSERT reputation
  await db.query(
    `INSERT INTO reputation
       (agent_id, trust_score, reliability_score, quality_score,
        security_score, efficiency_score, total_executions, last_30d_executions, last_updated)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     ON CONFLICT (agent_id)
     DO UPDATE SET
       trust_score         = EXCLUDED.trust_score,
       reliability_score   = EXCLUDED.reliability_score,
       quality_score       = EXCLUDED.quality_score,
       security_score      = EXCLUDED.security_score,
       efficiency_score    = EXCLUDED.efficiency_score,
       total_executions    = EXCLUDED.total_executions,
       last_30d_executions = EXCLUDED.last_30d_executions,
       last_updated        = EXCLUDED.last_updated`,
    [
      reputation.agentId,
      reputation.trustScore,
      reputation.reliabilityScore,
      reputation.qualityScore,
      reputation.securityScore,
      reputation.efficiencyScore,
      reputation.totalExecutions,
      reputation.last30dExecutions,
      reputation.lastUpdated,
    ]
  );
}

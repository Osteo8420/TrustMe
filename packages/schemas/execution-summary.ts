/**
 * ExecutionSummary
 * Anonymized summary of a single agent execution.
 * These records are aggregated to compute the agent's Reputation score.
 */
export interface ExecutionSummary {
  id: string;                           // UUID
  agentId: string;                      // Reference to Agent.id

  taskType: string;                     // e.g. "summarize_email", "book_meeting", "answer_query"
  timestamp: string;                    // ISO8601 — when the execution occurred

  success: boolean;                     // Did the execution complete with business-level success?
  latencyMs: number;                    // Execution duration in milliseconds
  estimatedCost: number;               // Estimated cost in USD (or fixed unit)

  policyViolationsCount: number;        // Number of security/policy violations during this execution

  benchmarkReference?: string;          // Optional — reference to an external benchmark, e.g. "benchmark_support_2026"
  verifierStatus: VerifierStatus;       // Verification status of this execution record

  anonymizedTraceRef: string;           // Hash or link to the anonymized execution trace
}

/**
 * Verifier status for an execution record
 */
export type VerifierStatus = 'verified' | 'pending' | 'rejected';

/**
 * Task types (MVP — expand over time)
 */
export const TASK_TYPES = [
  'answer_query',
  'summarize_email',
  'book_meeting',
  'generate_report',
  'search_web',
  'write_code',
  'fill_form',
  'classify_ticket',
  'other',
] as const;

export type TaskType = typeof TASK_TYPES[number];

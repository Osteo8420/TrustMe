import type { Agent } from '../../packages/schemas/agent';
import type { Reputation } from '../../packages/schemas/reputation';

// ---------------------------------------------------------------------------
// REQUEST — DiscoverAgentsRequest
// ---------------------------------------------------------------------------

/**
 * Input constraints sent by a human or an agent/orchestrator to the /discover endpoint.
 * All fields are optional — more constraints = more targeted results.
 */
export interface DiscoverAgentsRequest {
  // --- Domain / task ---
  query?: string;                    // Free-text search (name, description, capabilities)
  categories?: string[];             // Filter by category, e.g. ["support", "sales"]
  capabilities?: string[];           // Required capabilities, e.g. ["summarize_emails"]

  // --- Trust constraints ---
  minTrustScore?: number;            // Minimum global trust score (0–100), e.g. 70
  minReliabilityScore?: number;      // Minimum reliability sub-score
  minSecurityScore?: number;         // Minimum security sub-score

  // --- Cost & performance ---
  maxEstimatedCostPerCall?: number;  // Maximum cost per call in USD, e.g. 0.10
  maxLatencyMs?: number;             // Maximum acceptable latency in ms, e.g. 3000

  // --- Access & compatibility ---
  requiredLanguages?: string[];      // ISO 639-1 codes, e.g. ["fr", "en"]
  maxAutonomyLevel?: 0 | 1 | 2 | 3; // Upper bound on autonomy level
  excludedTools?: string[];          // Tools the agent must NOT use, e.g. ["browser"]
  requiredTools?: string[];          // Tools the agent MUST support, e.g. ["google_search"]

  // --- Exclusions ---
  excludeAgentIds?: string[];        // Agent IDs to explicitly exclude from results

  // --- Pagination ---
  limit?: number;                    // Max results to return (default: 10, max: 50)
  offset?: number;                   // Pagination offset
}

// ---------------------------------------------------------------------------
// RESPONSE — DiscoverAgentsResponse
// ---------------------------------------------------------------------------

/**
 * A single ranked agent result, with its score, match reasons, and calling instructions.
 */
export interface AgentResult {
  agent: Agent;                     // Full agent profile
  reputation: Reputation;           // Full reputation record
  matchScore: number;               // Composite ranking score for this query (0–100)
  matchReasons: MatchReason[];      // Explain WHY this agent was ranked here
  callInstructions?: CallInstructions; // How to call this agent (if available)
}

/**
 * Explains why an agent was included and ranked at its position.
 */
export interface MatchReason {
  dimension: 'trust' | 'capability' | 'cost' | 'latency' | 'language' | 'security' | 'autonomy';
  label: string;      // Human-readable explanation, e.g. "Trust score: 87/100"
  score?: number;     // Numeric value if relevant, e.g. 87
  passed: boolean;    // Did this dimension pass the constraint?
}

/**
 * Minimal calling instructions returned alongside each agent result.
 * Allows an orchestrator to call the agent without extra lookups.
 */
export interface CallInstructions {
  endpoint?: string;        // Base URL of the agent's API endpoint
  authMethod?: string;      // e.g. "api_key", "oauth2", "none"
  rateLimit?: string;       // e.g. "100 req/min"
  notes?: string;           // Any important usage notes
}

/**
 * Full response payload from POST /discover
 */
export interface DiscoverAgentsResponse {
  results: AgentResult[];           // Ranked list of matching agents
  total: number;                    // Total matching agents (before pagination)
  offset: number;                   // Current offset
  limit: number;                    // Current limit
  queryEcho: DiscoverAgentsRequest; // Echo of the request, useful for debugging
}

// ---------------------------------------------------------------------------
// EXAMPLE PAYLOADS
// ---------------------------------------------------------------------------

/**
 * Example request — sent by an orchestrator looking for a French support agent
 * with high trust, no browser access, and cheap execution.
 */
export const EXAMPLE_DISCOVER_REQUEST: DiscoverAgentsRequest = {
  query: 'customer support',
  categories: ['support'],
  capabilities: ['answer_support_tickets'],
  minTrustScore: 70,
  minSecurityScore: 80,
  maxEstimatedCostPerCall: 0.05,
  maxLatencyMs: 3000,
  requiredLanguages: ['fr'],
  maxAutonomyLevel: 2,
  excludedTools: ['browser'],
  limit: 5,
  offset: 0,
};

/**
 * Example response — abbreviated for illustration
 */
export const EXAMPLE_DISCOVER_RESPONSE: DiscoverAgentsResponse = {
  results: [
    {
      agent: {
        id: 'agt_01j1b3abc',
        slug: 'support-bot-fr-v2',
        ownerId: 'usr_owner123',
        statusVerified: true,
        name: 'SupportBot FR v2',
        description: 'Specialized support agent for French-speaking customers. Handles tickets, FAQs and escalations.',
        version: '2.1.0',
        category: 'support',
        capabilities: ['answer_support_tickets', 'classify_ticket', 'escalate_to_human'],
        allowedTools: ['google_search', 'crm_read'],
        securityPolicy: 'gdpr-compliant',
        autonomyLevel: 2,
        pricingModel: 'per_call',
        supportedLanguages: ['fr', 'en'],
        publicKeyOrPlatformIdentity: 'did:example:0xabc123',
        createdAt: '2025-11-01T10:00:00Z',
        updatedAt: '2026-04-15T08:30:00Z',
      },
      reputation: {
        agentId: 'agt_01j1b3abc',
        trustScore: 84.5,
        reliabilityScore: 88,
        qualityScore: 82,
        securityScore: 95,
        efficiencyScore: 71,
        totalExecutions: 12400,
        last30dExecutions: 870,
        lastUpdated: '2026-05-13T04:00:00Z',
      },
      matchScore: 91.2,
      matchReasons: [
        { dimension: 'trust', label: 'Trust score: 84.5/100 (above threshold of 70)', score: 84.5, passed: true },
        { dimension: 'capability', label: 'Has required capability: answer_support_tickets', passed: true },
        { dimension: 'security', label: 'Security score: 95/100 (above threshold of 80)', score: 95, passed: true },
        { dimension: 'cost', label: 'Avg cost per call: $0.032 (below $0.05 limit)', score: 0.032, passed: true },
        { dimension: 'latency', label: 'Avg latency: 1200ms (below 3000ms limit)', score: 1200, passed: true },
        { dimension: 'language', label: 'Supports French (fr)', passed: true },
        { dimension: 'autonomy', label: 'Autonomy level: 2 (auto) — within allowed range', score: 2, passed: true },
      ],
      callInstructions: {
        endpoint: 'https://api.supportbot-fr.example.com/v2',
        authMethod: 'api_key',
        rateLimit: '200 req/min',
        notes: 'Include X-Task-Type header for optimal routing.',
      },
    },
  ],
  total: 3,
  offset: 0,
  limit: 5,
  queryEcho: {
    query: 'customer support',
    categories: ['support'],
    capabilities: ['answer_support_tickets'],
    minTrustScore: 70,
    minSecurityScore: 80,
    maxEstimatedCostPerCall: 0.05,
    maxLatencyMs: 3000,
    requiredLanguages: ['fr'],
    maxAutonomyLevel: 2,
    excludedTools: ['browser'],
    limit: 5,
    offset: 0,
  },
};

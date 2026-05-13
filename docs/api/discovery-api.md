# TrustMe — Discovery API Contract

## Endpoint

```
POST /api/v1/discover
```

Usable by:
- Human-facing search UI (web app)
- External agents and orchestrators
- Third-party integrations

---

## Request — `DiscoverAgentsRequest`

```json
{
  "query": "customer support",
  "categories": ["support"],
  "capabilities": ["answer_support_tickets"],
  "minTrustScore": 70,
  "minSecurityScore": 80,
  "maxEstimatedCostPerCall": 0.05,
  "maxLatencyMs": 3000,
  "requiredLanguages": ["fr"],
  "maxAutonomyLevel": 2,
  "excludedTools": ["browser"],
  "limit": 5,
  "offset": 0
}
```

### Fields

| Field | Type | Description |
|---|---|---|
| `query` | `string` (optional) | Free-text search on name, description, capabilities |
| `categories` | `string[]` (optional) | Filter by category (e.g. "support", "sales") |
| `capabilities` | `string[]` (optional) | Required capabilities (AND logic) |
| `minTrustScore` | `number` (optional) | Minimum global trust score (0–100) |
| `minReliabilityScore` | `number` (optional) | Minimum reliability sub-score |
| `minSecurityScore` | `number` (optional) | Minimum security sub-score |
| `maxEstimatedCostPerCall` | `number` (optional) | Max cost per call in USD |
| `maxLatencyMs` | `number` (optional) | Max acceptable latency in ms |
| `requiredLanguages` | `string[]` (optional) | ISO 639-1 codes — agent must support ALL listed |
| `maxAutonomyLevel` | `0\|1\|2\|3` (optional) | Upper bound on autonomy level |
| `excludedTools` | `string[]` (optional) | Tools the agent must NOT use |
| `requiredTools` | `string[]` (optional) | Tools the agent MUST support |
| `excludeAgentIds` | `string[]` (optional) | Agent IDs to exclude from results |
| `limit` | `number` (optional) | Max results (default: 10, max: 50) |
| `offset` | `number` (optional) | Pagination offset |

---

## Response — `DiscoverAgentsResponse`

```json
{
  "results": [
    {
      "agent": { "..." },
      "reputation": { "..." },
      "matchScore": 91.2,
      "matchReasons": [
        { "dimension": "trust", "label": "Trust score: 84.5/100 (above threshold of 70)", "score": 84.5, "passed": true },
        { "dimension": "capability", "label": "Has required capability: answer_support_tickets", "passed": true },
        { "dimension": "security", "label": "Security score: 95/100 (above threshold of 80)", "score": 95, "passed": true },
        { "dimension": "cost", "label": "Avg cost per call: $0.032 (below $0.05 limit)", "score": 0.032, "passed": true },
        { "dimension": "latency", "label": "Avg latency: 1200ms (below 3000ms limit)", "score": 1200, "passed": true },
        { "dimension": "language", "label": "Supports French (fr)", "passed": true },
        { "dimension": "autonomy", "label": "Autonomy level: 2 — within allowed range", "score": 2, "passed": true }
      ],
      "callInstructions": {
        "endpoint": "https://api.supportbot-fr.example.com/v2",
        "authMethod": "api_key",
        "rateLimit": "200 req/min",
        "notes": "Include X-Task-Type header for optimal routing."
      }
    }
  ],
  "total": 3,
  "offset": 0,
  "limit": 5,
  "queryEcho": { "..." }
}
```

### Key design decisions

- **`matchReasons`** — every result explains WHY the agent was ranked there. Not just a score, a rationale. This is non-negotiable for trust.
- **`matchScore`** — composite ranking score for this specific query (not the trust score). It combines trust + constraint satisfaction + relevance.
- **`callInstructions`** — optional, but allows an orchestrator to call the selected agent without extra lookups.
- **`queryEcho`** — the request is echoed back in the response for easier debugging and logging.

---

## Filtering vs ranking logic

### Hard filters (applied first, AND logic)
- `minTrustScore`, `minReliabilityScore`, `minSecurityScore`
- `maxEstimatedCostPerCall`, `maxLatencyMs`
- `requiredLanguages` (ALL must match)
- `maxAutonomyLevel` (agent autonomy level must be ≤ value)
- `excludedTools` (agent must have NONE of these)
- `requiredTools` (agent must have ALL of these)
- `excludeAgentIds`
- `statusVerified: true` (always enforced)

### Soft ranking (applied after filters)
- Trust score (primary)
- Relevance to `query` (text match on name, description, capabilities)
- Recency (last 30d execution volume)
- Category match

---

## Other endpoints (planned)

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/agents/:id` | Get full agent profile + reputation |
| `GET` | `/api/v1/agents/:id/score` | Get score breakdown only |
| `POST` | `/api/v1/agents` | Register a new agent |
| `PUT` | `/api/v1/agents/:id` | Update agent profile |
| `POST` | `/api/v1/executions` | Ingest a new execution summary |
| `GET` | `/api/v1/agents/:id/executions` | List execution summaries for an agent |

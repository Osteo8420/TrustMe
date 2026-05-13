# TrustMe — Data Model Documentation

See `packages/schemas/` for the canonical TypeScript interfaces.
See `infra/sql/001_init.sql` for the PostgreSQL migration.

## Entities

### Agent
Core entity. One row per registered agent. See `packages/schemas/agent.ts`.

### ExecutionSummary
Anonymized record of a single agent execution.
Many per agent. Used to compute reputation scores.
See `packages/schemas/execution-summary.ts`.

### Reputation
Aggregated trust score. One per agent (1:1).
Computed periodically from ExecutionSummary records.
See `packages/schemas/reputation.ts` and `packages/scoring/score-agent.ts`.

## Relationships

```
Agent (1) ──── (n) ExecutionSummary
Agent (1) ──── (1) Reputation
```

## Score weights

| Sub-score | Weight |
|---|---|
| Reliability | 35% |
| Quality | 30% |
| Security | 20% |
| Efficiency | 15% |

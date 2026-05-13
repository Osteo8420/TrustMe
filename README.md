# TrustMe

> Trust registry for AI agents — verify, score, discover and compare agents based on real execution proofs.

## What is TrustMe?

TrustMe is a trust layer for the agentic ecosystem. It allows humans and agents to **discover, verify, compare and select AI agents** based on execution evidence — not just marketing claims.

### Core value proposition
- **For humans**: a readable, reassuring directory of agents with verified identity and reputation scores.
- **For agents / orchestrators**: a machine-readable registry queryable via API with filters, scores, capabilities and access policies.

---

## MVP — 3 core use cases

1. **Publish an agent** with verified identity and a standardized profile.
2. **Browse and compare agents** via a human-readable UI.
3. **Query the registry via API** so an agent or orchestrator can select another agent based on explicit constraints.

---

## Project structure

```
TrustMe/
├── apps/
│   ├── web/         # Human-facing UI (search, profiles, comparison, dashboard)
│   └── api/         # REST API (discovery, agent CRUD, score exposure)
├── packages/
│   ├── core/        # Shared utilities, types, helpers
│   ├── schemas/     # TypeScript interfaces for Agent, ExecutionSummary, Reputation
│   └── scoring/     # Reputation score calculation logic
├── infra/
│   ├── sql/         # Migrations and seeders
│   └── scripts/     # Maintenance and seed scripts
├── docs/
│   ├── product/     # PRD, decisions, roadmap
│   ├── api/         # API contracts and payloads
│   └── data-model/  # Schema documentation
└── tests/
    ├── api/         # API endpoint tests
    ├── scoring/     # Scoring logic unit tests
    └── fixtures/    # Seed data and test payloads
```

---

## Trust score model

Simple score out of 100, with 4 weighted sub-scores:

| Sub-score | Weight | Signals |
|---|---|---|
| Reliability | 35% | Success rate, availability, version stability |
| Quality | 30% | Benchmarks, output validation, post-execution feedback |
| Security | 20% | Policy violations, blocked prompts, risky behavior |
| Efficiency | 15% | Average cost, latency, cost/result ratio |

---

## Getting started

```bash
# Clone the repo
git clone https://github.com/Osteo8420/TrustMe.git
cd TrustMe

# Install dependencies (once package.json files are added)
npm install
```

---

## Status

🚧 **MVP in progress** — schemas, API contract and scoring logic being built.

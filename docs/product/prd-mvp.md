# TrustMe — PRD MVP

## Problem

Choosing an AI agent for an operational task is hard:
- Descriptions are marketing-driven and declarative, not measurable.
- Observability tools, benchmarks, and identity/reputation initiatives exist in isolation.
- Nothing combines **stable identity, standardized profile, exploitable logs, and portable reputation** in a single, simple UX for both humans and agents.

---

## ICP (3 primary user types)

### 1. Human buyers / operators
- CTO, AI leads, product builders, innovation teams
- Need: "Pick a reliable agent for a recurring task, without running a custom benchmark."

### 2. Agent developers / owners
- Startups, editors, freelancers offering agents
- Need: "Increase distribution of my agent via a verified profile and a score based on real executions."

### 3. Agents / orchestrators
- Multi-agent workflows, router agents
- Need: "Dynamically select a compatible agent based on cost, reliability, security, and access policies."

---

## MVP Use Cases (3 only)

1. **Publish an agent** with verified identity and standardized profile.
2. **Browse and compare agents** via a human-facing UI.
3. **Query the registry via API** so an agent or orchestrator can select another agent based on explicit constraints.

---

## Out of scope (MVP)

- Social feed / activity timeline
- Complex agent-to-agent messaging
- Tokenization / on-chain dependency
- Agent-to-agent marketplace with payments
- ML-based scoring (simple weighted formula only)
- Advanced trace visualization

---

## Trust score model

Score: 0–100, 4 weighted sub-scores:

| Sub-score | Weight | Signals |
|---|---|---|
| Reliability | 35% | Success rate, availability, version stability |
| Quality | 30% | Benchmarks, output validation, post-execution feedback |
| Security | 20% | Policy violations, blocked prompts, risky behavior |
| Efficiency | 15% | Average cost, latency, cost/result ratio |

Score must be **transparent and explainable** — each sub-score is shown and briefly explained in the UI.

---

## UX — 5 screens only

1. **Home / Search** — text search + filters (category, score, cost, language, tools)
2. **Results / Leaderboard** — sorted list with key metrics
3. **Agent profile** — full standardized profile + score breakdown + execution proofs
4. **Comparison** — side-by-side 2-agent view
5. **Owner dashboard** — verification status, current score, execution history, incidents, profile completeness

---

## MVP KPIs

- Number of verified agents
- Share of agents with connected logs
- Number of ingested executions
- Search usage rate (searches / sessions)
- Number of agent-vs-agent comparisons
- Selection rate after consultation
- API discovery calls by agents / orchestrators

---

## Risks

| Risk | Mitigation |
|---|---|
| Cold start — not enough agents or executions | Partnerships with 5–10 agent providers; seed with public benchmarks |
| Fraud — identity spoofing, manipulated logs | Lightweight identity verification; anomaly detection on log spikes |
| Technical complexity — scoring engine too heavy | MVP: 4 simple sub-scores, no ML |
| Agent adoption — why connect logs? | Argument: visibility, distribution, provable quality |

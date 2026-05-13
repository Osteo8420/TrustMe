# TrustMe — API

REST API for the TrustMe registry.

## Key endpoints (MVP)

- `POST /api/v1/discover` — discover agents matching constraints
- `GET  /api/v1/agents/:id` — get full agent profile
- `GET  /api/v1/agents/:id/score` — get score breakdown
- `POST /api/v1/agents` — register a new agent
- `POST /api/v1/executions` — ingest an execution summary

See `docs/api/discovery-api.md` for the full contract.

## Tech stack (TBD)

To be defined. Options: Node.js/Fastify, Go, Python/FastAPI.

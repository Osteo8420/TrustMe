-- =============================================================================
-- TrustMe — Initial schema migration
-- PostgreSQL 15+
-- =============================================================================

-- ---------------------------------------------------------------------------
-- AGENTS
-- ---------------------------------------------------------------------------
CREATE TABLE agents (
  id                              UUID PRIMARY KEY,
  slug                            VARCHAR(255) UNIQUE NOT NULL,
  owner_id                        VARCHAR(255) NOT NULL,
  status_verified                 BOOLEAN NOT NULL DEFAULT FALSE,

  name                            VARCHAR(255) NOT NULL,
  description                     TEXT NOT NULL,
  version                         VARCHAR(50) NOT NULL,

  category                        VARCHAR(100) NOT NULL,
  capabilities                    JSONB NOT NULL DEFAULT '[]',
  allowed_tools                   JSONB NOT NULL DEFAULT '[]',

  security_policy                 VARCHAR(255) NOT NULL,
  autonomy_level                  SMALLINT NOT NULL CHECK (autonomy_level BETWEEN 0 AND 3),

  pricing_model                   VARCHAR(100) NOT NULL,
  supported_languages             JSONB NOT NULL DEFAULT '[]',

  public_key_or_platform_identity TEXT NOT NULL,

  created_at                      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for discovery / filtering
CREATE INDEX idx_agents_category          ON agents(category);
CREATE INDEX idx_agents_status_verified   ON agents(status_verified);
CREATE INDEX idx_agents_autonomy_level    ON agents(autonomy_level);
CREATE INDEX idx_agents_pricing_model     ON agents(pricing_model);
CREATE INDEX idx_agents_capabilities_gin  ON agents USING GIN(capabilities);
CREATE INDEX idx_agents_tools_gin         ON agents USING GIN(allowed_tools);
CREATE INDEX idx_agents_languages_gin     ON agents USING GIN(supported_languages);

-- ---------------------------------------------------------------------------
-- EXECUTION SUMMARIES
-- ---------------------------------------------------------------------------
CREATE TABLE execution_summaries (
  id                        UUID PRIMARY KEY,
  agent_id                  UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,

  task_type                 VARCHAR(100) NOT NULL,
  timestamp                 TIMESTAMPTZ NOT NULL,

  success                   BOOLEAN NOT NULL,
  latency_ms                INT NOT NULL CHECK (latency_ms >= 0),
  estimated_cost            NUMERIC(10, 6) NOT NULL CHECK (estimated_cost >= 0),

  policy_violations_count   INT NOT NULL DEFAULT 0 CHECK (policy_violations_count >= 0),

  benchmark_reference       VARCHAR(255),
  verifier_status           VARCHAR(20) NOT NULL DEFAULT 'pending'
                              CHECK (verifier_status IN ('verified', 'pending', 'rejected')),

  anonymized_trace_ref      TEXT NOT NULL
);

-- Indexes for score aggregation
CREATE INDEX idx_exec_agent_id   ON execution_summaries(agent_id);
CREATE INDEX idx_exec_timestamp  ON execution_summaries(timestamp);
CREATE INDEX idx_exec_task_type  ON execution_summaries(task_type);
CREATE INDEX idx_exec_success    ON execution_summaries(success);
CREATE INDEX idx_exec_verifier   ON execution_summaries(verifier_status);

-- ---------------------------------------------------------------------------
-- REPUTATION
-- ---------------------------------------------------------------------------
CREATE TABLE reputation (
  agent_id              UUID PRIMARY KEY REFERENCES agents(id) ON DELETE CASCADE,

  trust_score           NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (trust_score BETWEEN 0 AND 100),
  reliability_score     NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (reliability_score BETWEEN 0 AND 100),
  quality_score         NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (quality_score BETWEEN 0 AND 100),
  security_score        NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (security_score BETWEEN 0 AND 100),
  efficiency_score      NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (efficiency_score BETWEEN 0 AND 100),

  total_executions      INT NOT NULL DEFAULT 0,
  last_30d_executions   INT NOT NULL DEFAULT 0,

  last_updated          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for ranking / leaderboard queries
CREATE INDEX idx_reputation_trust_score        ON reputation(trust_score DESC);
CREATE INDEX idx_reputation_reliability        ON reputation(reliability_score DESC);
CREATE INDEX idx_reputation_security           ON reputation(security_score DESC);
CREATE INDEX idx_reputation_efficiency         ON reputation(efficiency_score DESC);

-- ---------------------------------------------------------------------------
-- HELPER: auto-update agents.updated_at
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_agents_updated_at
  BEFORE UPDATE ON agents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

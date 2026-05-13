import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '../db/client.js';

// ---------------------------------------------------------------------------
// GET /agents/:id  — Full agent profile + reputation
// ---------------------------------------------------------------------------
export async function agentRoute(server: FastifyInstance) {
  server.get(
    '/agents/:id',
    {
      schema: {
        description: 'Get full agent profile with reputation score.',
        tags: ['Agents'],
        params: {
          type: 'object',
          properties: { id: { type: 'string' } },
          required: ['id'],
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };

      const result = await db.query(
        `SELECT
           a.*,
           r.trust_score, r.reliability_score, r.quality_score,
           r.security_score, r.efficiency_score,
           r.total_executions, r.last_30d_executions, r.last_updated AS rep_last_updated
         FROM agents a
         LEFT JOIN reputation r ON r.agent_id = a.id
         WHERE a.id = $1 AND a.status_verified = TRUE`,
        [id]
      );

      if (result.rows.length === 0) {
        return reply.status(404).send({ error: 'Agent not found' });
      }

      const row = result.rows[0];
      return reply.send({
        agent: {
          id: row.id,
          slug: row.slug,
          ownerId: row.owner_id,
          statusVerified: row.status_verified,
          name: row.name,
          description: row.description,
          version: row.version,
          category: row.category,
          capabilities: row.capabilities,
          allowedTools: row.allowed_tools,
          securityPolicy: row.security_policy,
          autonomyLevel: row.autonomy_level,
          pricingModel: row.pricing_model,
          supportedLanguages: row.supported_languages,
          publicKeyOrPlatformIdentity: row.public_key_or_platform_identity,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        },
        reputation: {
          agentId: row.id,
          trustScore: parseFloat(row.trust_score ?? '0'),
          reliabilityScore: parseFloat(row.reliability_score ?? '0'),
          qualityScore: parseFloat(row.quality_score ?? '0'),
          securityScore: parseFloat(row.security_score ?? '0'),
          efficiencyScore: parseFloat(row.efficiency_score ?? '0'),
          totalExecutions: row.total_executions ?? 0,
          last30dExecutions: row.last_30d_executions ?? 0,
          lastUpdated: row.rep_last_updated,
        },
      });
    }
  );

  // GET /agents/:id/score  —  Score breakdown only
  server.get(
    '/agents/:id/score',
    {},
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const result = await db.query(
        `SELECT * FROM reputation WHERE agent_id = $1`,
        [id]
      );
      if (result.rows.length === 0) {
        return reply.status(404).send({ error: 'Score not found' });
      }
      const r = result.rows[0];
      return reply.send({
        agentId: r.agent_id,
        trustScore: parseFloat(r.trust_score),
        reliabilityScore: parseFloat(r.reliability_score),
        qualityScore: parseFloat(r.quality_score),
        securityScore: parseFloat(r.security_score),
        efficiencyScore: parseFloat(r.efficiency_score),
        totalExecutions: r.total_executions,
        last30dExecutions: r.last_30d_executions,
        lastUpdated: r.last_updated,
        weights: { reliability: 0.35, quality: 0.30, security: 0.20, efficiency: 0.15 },
      });
    }
  );
}

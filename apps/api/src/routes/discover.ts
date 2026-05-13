import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '../db/client.js';
import { buildDiscoverQuery } from '../services/discover.service.js';
import { buildMatchReasons } from '../services/match-reasons.service.js';

// ---------------------------------------------------------------------------
// Zod validation schema for the request body
// ---------------------------------------------------------------------------
export const DiscoverRequestSchema = z.object({
  query: z.string().optional(),
  categories: z.array(z.string()).optional(),
  capabilities: z.array(z.string()).optional(),

  minTrustScore: z.number().min(0).max(100).optional(),
  minReliabilityScore: z.number().min(0).max(100).optional(),
  minSecurityScore: z.number().min(0).max(100).optional(),

  maxEstimatedCostPerCall: z.number().min(0).optional(),
  maxLatencyMs: z.number().min(0).optional(),

  requiredLanguages: z.array(z.string()).optional(),
  maxAutonomyLevel: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).optional(),
  excludedTools: z.array(z.string()).optional(),
  requiredTools: z.array(z.string()).optional(),
  excludeAgentIds: z.array(z.string()).optional(),

  limit: z.number().min(1).max(50).default(10),
  offset: z.number().min(0).default(0),
});

export type DiscoverRequest = z.infer<typeof DiscoverRequestSchema>;

// ---------------------------------------------------------------------------
// Route
// ---------------------------------------------------------------------------
export async function discoverRoute(server: FastifyInstance) {
  server.post(
    '/discover',
    {
      schema: {
        description: 'Discover agents matching explicit constraints. Usable by humans or orchestrators.',
        tags: ['Discovery'],
        body: {
          type: 'object',
          properties: {
            query: { type: 'string' },
            categories: { type: 'array', items: { type: 'string' } },
            capabilities: { type: 'array', items: { type: 'string' } },
            minTrustScore: { type: 'number' },
            minReliabilityScore: { type: 'number' },
            minSecurityScore: { type: 'number' },
            maxEstimatedCostPerCall: { type: 'number' },
            maxLatencyMs: { type: 'number' },
            requiredLanguages: { type: 'array', items: { type: 'string' } },
            maxAutonomyLevel: { type: 'number', enum: [0, 1, 2, 3] },
            excludedTools: { type: 'array', items: { type: 'string' } },
            requiredTools: { type: 'array', items: { type: 'string' } },
            excludeAgentIds: { type: 'array', items: { type: 'string' } },
            limit: { type: 'number', default: 10 },
            offset: { type: 'number', default: 0 },
          },
        },
      },
    },
    async (request, reply) => {
      // --- Validate input ---
      const parseResult = DiscoverRequestSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: 'Invalid request',
          details: parseResult.error.flatten(),
        });
      }
      const params = parseResult.data;

      // --- Build and execute query ---
      const { sql, values, countSql, countValues } = buildDiscoverQuery(params);

      const [rowsResult, countResult] = await Promise.all([
        db.query(sql, values),
        db.query(countSql, countValues),
      ]);

      const total = parseInt(countResult.rows[0]?.count ?? '0', 10);
      const rows = rowsResult.rows;

      // --- Shape results ---
      const results = rows.map((row: any) => ({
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
        matchScore: parseFloat(row.match_score ?? '0'),
        matchReasons: buildMatchReasons(row, params),
        callInstructions: row.call_endpoint
          ? {
              endpoint: row.call_endpoint,
              authMethod: row.call_auth_method,
              rateLimit: row.call_rate_limit,
              notes: row.call_notes,
            }
          : undefined,
      }));

      return reply.send({
        results,
        total,
        offset: params.offset,
        limit: params.limit,
        queryEcho: params,
      });
    }
  );
}

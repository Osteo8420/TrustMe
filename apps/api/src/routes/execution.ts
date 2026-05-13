import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/client.js';
import { recomputeReputation } from '../services/scoring.service.js';

const IngestExecutionSchema = z.object({
  agentId: z.string().uuid(),
  taskType: z.string().min(1),
  timestamp: z.string().datetime(),
  success: z.boolean(),
  latencyMs: z.number().min(0),
  estimatedCost: z.number().min(0),
  policyViolationsCount: z.number().min(0).default(0),
  benchmarkReference: z.string().optional(),
  verifierStatus: z.enum(['verified', 'pending', 'rejected']).default('pending'),
  anonymizedTraceRef: z.string().min(1),
});

export async function executionRoute(server: FastifyInstance) {
  // POST /executions  —  Ingest a new execution summary
  server.post(
    '/executions',
    {
      schema: {
        description: 'Ingest a new anonymized execution summary for an agent.',
        tags: ['Executions'],
      },
    },
    async (request, reply) => {
      const parseResult = IngestExecutionSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: 'Invalid request',
          details: parseResult.error.flatten(),
        });
      }

      const e = parseResult.data;
      const id = uuidv4();

      await db.query(
        `INSERT INTO execution_summaries
          (id, agent_id, task_type, timestamp, success, latency_ms,
           estimated_cost, policy_violations_count, benchmark_reference,
           verifier_status, anonymized_trace_ref)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          id, e.agentId, e.taskType, e.timestamp, e.success,
          e.latencyMs, e.estimatedCost, e.policyViolationsCount,
          e.benchmarkReference ?? null, e.verifierStatus, e.anonymizedTraceRef,
        ]
      );

      // Trigger async reputation recompute (fire and forget at MVP)
      recomputeReputation(e.agentId).catch((err) =>
        server.log.error({ err, agentId: e.agentId }, 'Failed to recompute reputation')
      );

      return reply.status(201).send({ id, agentId: e.agentId, status: 'ingested' });
    }
  );

  // GET /agents/:id/executions  —  List execution summaries for an agent
  server.get(
    '/agents/:id/executions',
    {},
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const { limit = 20, offset = 0 } = request.query as { limit?: number; offset?: number };

      const result = await db.query(
        `SELECT * FROM execution_summaries
         WHERE agent_id = $1
         ORDER BY timestamp DESC
         LIMIT $2 OFFSET $3`,
        [id, limit, offset]
      );

      return reply.send({
        executions: result.rows,
        total: result.rowCount,
        limit,
        offset,
      });
    }
  );
}

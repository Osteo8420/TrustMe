import Fastify from 'fastify';
import cors from '@fastify/cors';
import { discoverRoute } from './routes/discover.js';
import { agentRoute } from './routes/agent.js';
import { executionRoute } from './routes/execution.js';

const server = Fastify({
  logger: {
    level: process.env.LOG_LEVEL ?? 'info',
    transport: { target: 'pino-pretty' },
  },
});

// ---------------------------------------------------------------------------
// Plugins
// ---------------------------------------------------------------------------
await server.register(cors, {
  origin: process.env.CORS_ORIGIN ?? '*',
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
await server.register(discoverRoute, { prefix: '/api/v1' });
await server.register(agentRoute, { prefix: '/api/v1' });
await server.register(executionRoute, { prefix: '/api/v1' });

// Health check
server.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
try {
  await server.listen({
    port: Number(process.env.PORT ?? 3001),
    host: process.env.HOST ?? '0.0.0.0',
  });
} catch (err) {
  server.log.error(err);
  process.exit(1);
}

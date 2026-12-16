import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import { Pool } from 'pg';
import { DocumentsService } from './services/documentsService.js';
import { createDocumentsRouter } from './routes/documentsRoutes.js';
import { authMiddleware } from './middleware/auth.js';

dotenv.config();

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is required');
}

function parseCorsOrigins(): string[] | boolean {
  const raw = process.env.CORS_ORIGIN?.trim();
  if (!raw) {
    return [
      'http://localhost:5173',
      'http://localhost:4173',
      'http://localhost:8080',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:8080',
    ];
  }
  if (raw === '*') {
    return true;
  }
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const app = express();
const port = Number(process.env.PORT) || 4000;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const documentsService = new DocumentsService(pool);

app.use(helmet());
app.use(
  cors({
    origin: parseCorsOrigins(),
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  }),
);
app.use(express.json({ limit: '64kb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'connected' });
  } catch {
    res.status(500).json({ ok: false, error: 'Database connection failed' });
  }
});

app.use('/api/documents', authMiddleware, createDocumentsRouter(documentsService));

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

const server = app.listen(port, () => {
  const authEnabled = Boolean(
    process.env.API_KEY?.trim() ||
      (process.env.BASIC_AUTH_USER?.trim() && process.env.BASIC_AUTH_PASSWORD?.trim()),
  );
  console.log(
    `Backend running on http://localhost:${port} (auth: ${authEnabled ? 'enabled' : 'disabled / local demo mode'})`,
  );
});

function shutdown(signal: string): void {
  console.log(`${signal} received — shutting down gracefully`);
  server.close(() => {
    void pool.end().finally(() => process.exit(0));
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
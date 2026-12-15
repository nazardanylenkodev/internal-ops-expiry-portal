import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Pool } from 'pg';
import { DocumentsService } from './services/documentsService.js';
import { createDocumentsRouter } from './routes/documentsRoutes.js';
import { authMiddleware } from './middleware/auth.js';

dotenv.config();

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is required');
}

const app = express();
const port = Number(process.env.PORT) || 4000;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const documentsService = new DocumentsService(pool);

app.use(cors());
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'connected' });
  } catch (err) {
    res.status(500).json({ ok: false, error: 'Database connection failed' });
  }
});

app.use('/api/documents', authMiddleware, createDocumentsRouter(documentsService));

app.listen(port, () => {
  const authEnabled = Boolean(
    process.env.API_KEY?.trim() ||
      (process.env.BASIC_AUTH_USER?.trim() && process.env.BASIC_AUTH_PASSWORD?.trim()),
  );
  console.log(`Backend running on http://localhost:${port} (auth: ${authEnabled ? 'enabled' : 'disabled / local demo mode'})`);
});

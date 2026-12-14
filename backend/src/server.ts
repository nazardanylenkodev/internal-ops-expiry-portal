import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Pool } from 'pg';
import { DocumentsService } from './services/documentsService.js';
import { createDocumentsRouter } from './routes/documentsRoutes.js';
dotenv.config();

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

app.use('/api/documents', createDocumentsRouter(documentsService));

app.listen(port, () => {
  console.log(`Backend running on http://localhost:${port}`);
});
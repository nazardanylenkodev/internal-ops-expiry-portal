import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import cron from 'node-cron';
import { Pool } from 'pg';
import { REMIND_COOLDOWN_MS } from '../shared/constants.js';
import {
  calculateDaysRemaining,
  computeDocumentStatus,
} from '../shared/documentStatus.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, '../.env');
const backendEnvPath = path.resolve(__dirname, '../backend/.env');

if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
} else if (fs.existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath });
} else {
  dotenv.config();
}

if (!process.env.DATABASE_URL) {
  console.error('Missing DATABASE_URL environment variable');
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function runExpiryCheck() {
  const { rows } = await pool.query('SELECT * FROM documents ORDER BY id ASC');
  let alertsTriggered = 0;

  for (const doc of rows) {
    const daysRemaining = calculateDaysRemaining(doc.expires_at);
    const nextStatus = computeDocumentStatus(doc.expires_at, doc.reminder_days_before);

    if (doc.status !== nextStatus) {
      await pool.query('UPDATE documents SET status = $1 WHERE id = $2', [nextStatus, doc.id]);
    }

    const shouldNotify = daysRemaining <= doc.reminder_days_before;
    const notifiedRecently =
      doc.last_notified_at &&
      Date.now() - new Date(doc.last_notified_at).getTime() < REMIND_COOLDOWN_MS;

    if (shouldNotify && !notifiedRecently) {
      await pool.query(
        `
        INSERT INTO expiry_alerts (document_id, trigger_mode, days_remaining, recipient_email, channel)
        VALUES ($1, 'auto', $2, $3, 'log')
        `,
        [doc.id, daysRemaining, doc.owner_email],
      );

      await pool.query('UPDATE documents SET last_notified_at = NOW() WHERE id = $1', [doc.id]);
      alertsTriggered += 1;
      console.log(
        `[AUTO-ALERT] Document #${doc.id} "${doc.title}" (${nextStatus}, ${daysRemaining}d) -> ${doc.owner_email}`,
      );
    }
  }

  console.log(`Expiry check finished. Checked ${rows.length} docs, triggered ${alertsTriggered} alerts.`);
}

const runOnce = process.argv.includes('--once');

if (runOnce) {
  runExpiryCheck()
    .catch((err) => {
      console.error('Worker error:', err);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
} else {
  console.log('Starting expiry worker (runs daily at 08:00 UTC)...');
  runExpiryCheck().catch((err) => console.error('Initial check failed:', err));
  cron.schedule('0 8 * * *', () => {
    runExpiryCheck().catch((err) => console.error('Scheduled check failed:', err));
  });
}
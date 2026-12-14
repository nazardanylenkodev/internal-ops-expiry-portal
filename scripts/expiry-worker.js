import dotenv from 'dotenv';
import cron from 'node-cron';
import { Pool } from 'pg';

dotenv.config({ path: '../backend/.env' });

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const MS_PER_DAY = 1000 * 60 * 60 * 24;

function getDaysRemaining(expiresAt) {
  const expiry = new Date(expiresAt);
  const now = new Date();
  const expiryUtc = Date.UTC(expiry.getUTCFullYear(), expiry.getUTCMonth(), expiry.getUTCDate());
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.floor((expiryUtc - todayUtc) / MS_PER_DAY);
}

function resolveStatus(daysRemaining, reminderDaysBefore) {
  if (daysRemaining < 0) return 'expired';
  if (daysRemaining <= reminderDaysBefore) return 'expiring_soon';
  return 'active';
}

export async function runExpiryCheck() {
  const { rows } = await pool.query('SELECT * FROM documents ORDER BY id ASC');
  let alertsTriggered = 0;

  for (const doc of rows) {
    const daysRemaining = getDaysRemaining(doc.expires_at);
    const nextStatus = resolveStatus(daysRemaining, doc.reminder_days_before);

    if (doc.status !== nextStatus) {
      await pool.query('UPDATE documents SET status = $1 WHERE id = $2', [nextStatus, doc.id]);
    }

    const shouldNotify = daysRemaining <= doc.reminder_days_before;
    const notifiedRecently =
      doc.last_notified_at &&
      Date.now() - new Date(doc.last_notified_at).getTime() < MS_PER_DAY;

    if (shouldNotify && !notifiedRecently) {
      await pool.query(
        `
        INSERT INTO expiry_alerts (document_id, trigger_mode, days_remaining, recipient_email, channel)
        VALUES ($1, 'auto', $2, $3, 'log')
        `,
        [doc.id, daysRemaining, doc.owner_email]
      );

      await pool.query('UPDATE documents SET last_notified_at = NOW() WHERE id = $1', [doc.id]);
      alertsTriggered += 1;
      console.log(
        `[AUTO-ALERT] Document #${doc.id} "${doc.title}" (${nextStatus}, ${daysRemaining}d) -> ${doc.owner_email}`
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
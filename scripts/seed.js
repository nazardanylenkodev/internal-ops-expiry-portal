import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { Pool } from 'pg';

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

function isoDatePlusDays(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const sampleDocuments = [
  {
    title: 'Company Trade Register Extract',
    doc_type: 'Registration',
    registration_number: 'REG-2024-001',
    issued_at: isoDatePlusDays(-300),
    expires_at: isoDatePlusDays(120),
    owner_name: 'Olena Kovalenko',
    owner_email: 'olena.ops@company.local',
    reminder_days_before: 30,
    status: 'active',
  },
  {
    title: 'Data Processing & Security Compliance Certificate',
    doc_type: 'Compliance',
    registration_number: 'ISO-SEC-882',
    issued_at: isoDatePlusDays(-355),
    expires_at: isoDatePlusDays(10),
    owner_name: 'Maksym Bondar',
    owner_email: 'maksym.sec@company.local',
    reminder_days_before: 14,
    status: 'expiring_soon',
  },
  {
    title: 'Warehouse Fire Safety Permit',
    doc_type: 'Permit',
    registration_number: 'PRM-409',
    issued_at: isoDatePlusDays(-360),
    expires_at: isoDatePlusDays(5),
    owner_name: 'Iryna Melnyk',
    owner_email: 'iryna.facilities@company.local',
    reminder_days_before: 14,
    status: 'expiring_soon',
  },
  {
    title: 'Commercial Liability Insurance Policy',
    doc_type: 'Insurance',
    registration_number: 'INS-7741',
    issued_at: isoDatePlusDays(-400),
    expires_at: isoDatePlusDays(-3),
    owner_name: 'Olena Kovalenko',
    owner_email: 'olena.ops@company.local',
    reminder_days_before: 21,
    status: 'expired',
  },
];

async function runSeed() {
  const forceReset = process.argv.includes('--force');

  try {
    if (forceReset) {
      await pool.query('TRUNCATE expiry_alerts, documents RESTART IDENTITY CASCADE');
      console.log('Cleared existing documents and alerts (--force).');
    } else {
      const existing = await pool.query('SELECT COUNT(*)::int AS count FROM documents');
      const count = existing.rows[0]?.count ?? 0;
      if (count > 0) {
        console.log(
          `Skipping seed: ${count} document(s) already exist. Re-run with --force to reset and seed again.`,
        );
        return;
      }
    }

    for (const doc of sampleDocuments) {
      await pool.query(
        `
        INSERT INTO documents (
          title,
          doc_type,
          registration_number,
          issued_at,
          expires_at,
          owner_name,
          owner_email,
          reminder_days_before,
          status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `,
        [
          doc.title,
          doc.doc_type,
          doc.registration_number,
          doc.issued_at,
          doc.expires_at,
          doc.owner_name,
          doc.owner_email,
          doc.reminder_days_before,
          doc.status,
        ],
      );
    }
    console.log(`Seeded ${sampleDocuments.length} sample documents.`);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

runSeed();
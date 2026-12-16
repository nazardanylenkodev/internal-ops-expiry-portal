import type { Pool } from 'pg';
import { REMIND_COOLDOWN_MS } from '../constants.js';
import { ReminderThrottleError } from '../errors.js';
import {
  calculateDaysRemaining,
  computeDocumentStatus,
  type DocumentStatus,
} from '../utils/documentStatus.js';

export interface DocumentRow {
  id: number;
  title: string;
  doc_type: string;
  registration_number: string | null;
  issued_at: string;
  expires_at: string;
  owner_name: string;
  owner_email: string;
  reminder_days_before: number;
  status: DocumentStatus;
  last_notified_at: string | null;
  created_at: string;
}

export interface CreateDocumentInput {
  title: string;
  doc_type: string;
  registration_number?: string | null;
  issued_at: string;
  expires_at: string;
  owner_name: string;
  owner_email: string;
  reminder_days_before?: number;
}

export type UpdateDocumentInput = Partial<CreateDocumentInput>;

export interface ExpiryAlertRow {
  id: number;
  document_id: number;
  document_title: string;
  trigger_mode: 'auto' | 'manual';
  days_remaining: number;
  recipient_email: string;
  channel: string;
  sent_at: string;
}

export class DocumentsService {
  constructor(private readonly pool: Pool) {}

  private withComputedStatus(row: DocumentRow): DocumentRow {
    const computedStatus = computeDocumentStatus(row.expires_at, row.reminder_days_before);
    return {
      ...row,
      status: computedStatus,
    };
  }

  async listDocuments(filters: { status?: string; search?: string }): Promise<DocumentRow[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    const computedStatusSql = `
      CASE
        WHEN ((expires_at::timestamptz AT TIME ZONE 'UTC')::date - (NOW() AT TIME ZONE 'UTC')::date) < 0 THEN 'expired'
        WHEN ((expires_at::timestamptz AT TIME ZONE 'UTC')::date - (NOW() AT TIME ZONE 'UTC')::date) <= reminder_days_before THEN 'expiring_soon'
        ELSE 'active'
      END
    `;

    if (filters.search && filters.search.trim()) {
      values.push(`%${filters.search.trim()}%`);
      const idx = values.length;
      conditions.push(
        `(title ILIKE $${idx} OR doc_type ILIKE $${idx} OR COALESCE(registration_number, '') ILIKE $${idx} OR owner_name ILIKE $${idx})`,
      );
    }

    if (filters.status && filters.status !== 'all') {
      values.push(filters.status);
      const statusIdx = values.length;
      conditions.push(`(${computedStatusSql}) = $${statusIdx}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `
      SELECT *
      FROM documents
      ${whereClause}
      ORDER BY expires_at ASC, id ASC
    `;

    const result = await this.pool.query<DocumentRow>(query, values);
    return result.rows.map((row) => this.withComputedStatus(row));
  }

  async getDocumentById(id: number): Promise<DocumentRow | null> {
    const result = await this.pool.query<DocumentRow>('SELECT * FROM documents WHERE id = $1', [id]);
    const row = result.rows[0];
    if (!row) {
      return null;
    }
    return this.withComputedStatus(row);
  }

  async createDocument(input: CreateDocumentInput): Promise<DocumentRow> {
    const reminderDays = input.reminder_days_before ?? 14;
    const status = computeDocumentStatus(input.expires_at, reminderDays);

    const query = `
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
      RETURNING *
    `;

    const values = [
      input.title.trim(),
      input.doc_type.trim(),
      input.registration_number?.trim() || null,
      input.issued_at,
      input.expires_at,
      input.owner_name.trim(),
      input.owner_email.trim(),
      reminderDays,
      status,
    ];

    const result = await this.pool.query<DocumentRow>(query, values);
    const createdRow = result.rows[0];
    if (!createdRow) {
      throw new Error('Failed to insert document');
    }
    return this.withComputedStatus(createdRow);
  }

  async updateDocument(id: number, input: UpdateDocumentInput): Promise<DocumentRow | null> {
    const existing = await this.getDocumentById(id);
    if (!existing) {
      return null;
    }

    const nextTitle = input.title !== undefined ? input.title.trim() : existing.title;
    const nextDocType = input.doc_type !== undefined ? input.doc_type.trim() : existing.doc_type;
    const nextRegNumber =
      input.registration_number !== undefined
        ? input.registration_number?.trim() || null
        : existing.registration_number;
    const nextIssuedAt = input.issued_at ?? existing.issued_at;
    const nextExpiresAt = input.expires_at ?? existing.expires_at;
    const nextOwnerName =
      input.owner_name !== undefined ? input.owner_name.trim() : existing.owner_name;
    const nextOwnerEmail =
      input.owner_email !== undefined ? input.owner_email.trim() : existing.owner_email;
    const nextReminderDays = input.reminder_days_before ?? existing.reminder_days_before;
    const nextStatus = computeDocumentStatus(nextExpiresAt, nextReminderDays);

    const query = `
      UPDATE documents
      SET
        title = $1,
        doc_type = $2,
        registration_number = $3,
        issued_at = $4,
        expires_at = $5,
        owner_name = $6,
        owner_email = $7,
        reminder_days_before = $8,
        status = $9
      WHERE id = $10
      RETURNING *
    `;

    const result = await this.pool.query<DocumentRow>(query, [
      nextTitle,
      nextDocType,
      nextRegNumber,
      nextIssuedAt,
      nextExpiresAt,
      nextOwnerName,
      nextOwnerEmail,
      nextReminderDays,
      nextStatus,
      id,
    ]);

    const updatedRow = result.rows[0];
    if (!updatedRow) {
      return null;
    }
    return this.withComputedStatus(updatedRow);
  }

  async deleteDocument(id: number): Promise<boolean> {
    const result = await this.pool.query('DELETE FROM documents WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }

  async triggerReminder(
    id: number,
    triggerMode: 'auto' | 'manual' = 'manual',
  ): Promise<{ document: DocumentRow; daysRemaining: number } | null> {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      const docResult = await client.query<DocumentRow>(
        'SELECT * FROM documents WHERE id = $1 FOR UPDATE',
        [id],
      );
      const rawDoc = docResult.rows[0];
      if (!rawDoc) {
        await client.query('ROLLBACK');
        return null;
      }

      if (triggerMode === 'manual' && rawDoc.last_notified_at) {
        const elapsedMs = Date.now() - new Date(rawDoc.last_notified_at).getTime();
        if (elapsedMs < REMIND_COOLDOWN_MS) {
          await client.query('ROLLBACK');
          const retryAfterSeconds = Math.ceil((REMIND_COOLDOWN_MS - elapsedMs) / 1000);
          throw new ReminderThrottleError(
            'A reminder was already sent for this document within the last 24 hours.',
            retryAfterSeconds,
          );
        }
      }

      const doc = this.withComputedStatus(rawDoc);
      const daysRemaining = calculateDaysRemaining(doc.expires_at);

      await client.query(
        `
        INSERT INTO expiry_alerts (document_id, trigger_mode, days_remaining, recipient_email, channel)
        VALUES ($1, $2, $3, $4, 'log')
        `,
        [doc.id, triggerMode, daysRemaining, doc.owner_email],
      );

      const updated = await client.query<DocumentRow>(
        `
        UPDATE documents
        SET last_notified_at = NOW(), status = $1
        WHERE id = $2
        RETURNING *
        `,
        [doc.status, doc.id],
      );

      const updatedRow = updated.rows[0];
      if (!updatedRow) {
        throw new Error('Failed to update document notification timestamp');
      }

      await client.query('COMMIT');

      console.log(
        `[REMINDER:${triggerMode.toUpperCase()}] Doc #${doc.id} "${doc.title}" -> ${doc.owner_email} (${daysRemaining} days remaining)`,
      );

      return {
        document: this.withComputedStatus(updatedRow),
        daysRemaining,
      };
    } catch (err) {
      await client.query('ROLLBACK').catch((rollbackErr) => {
        console.error('Failed to rollback triggerReminder transaction:', rollbackErr);
      });
      throw err;
    } finally {
      client.release();
    }
  }

  async listAlerts(limit = 30): Promise<ExpiryAlertRow[]> {
    const safeLimit = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 100) : 30;
    const query = `
      SELECT
        a.id,
        a.document_id,
        COALESCE(d.title, 'Deleted document') AS document_title,
        a.trigger_mode,
        a.days_remaining,
        a.recipient_email,
        a.channel,
        a.sent_at
      FROM expiry_alerts a
      LEFT JOIN documents d ON d.id = a.document_id
      ORDER BY a.sent_at DESC, a.id DESC
      LIMIT $1
    `;
    const result = await this.pool.query<ExpiryAlertRow>(query, [safeLimit]);
    return result.rows;
  }
}
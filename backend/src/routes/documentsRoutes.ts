import { Router, type Request, type Response } from 'express';
import { ReminderThrottleError } from '../errors.js';
import { remindRateLimiter, writeRateLimiter } from '../middleware/rateLimit.js';
import { DocumentsService, type CreateDocumentInput } from '../services/documentsService.js';
import {
  assertDateRange,
  parseAlertsLimit,
  parseDocumentStatusFilter,
  parsePositiveIntId,
  validateEmail,
  validateIsoDate,
  validateOptionalString,
  validateReminderDays,
  validateRequiredString,
  ValidationError,
} from '../utils/documentValidation.js';

function handleRouteError(res: Response, logPrefix: string, fallbackMessage: string, err: unknown): void {
  if (err instanceof ValidationError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  if (err instanceof ReminderThrottleError) {
    res.setHeader('Retry-After', String(err.retryAfterSeconds));
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  console.error(`${logPrefix}:`, err);
  res.status(500).json({ error: fallbackMessage });
}

export function createDocumentsRouter(service: DocumentsService): Router {
  const router = Router();

  router.get('/', async (req: Request, res: Response) => {
    try {
      const filters: { status?: string; search?: string } = {};
      const status = parseDocumentStatusFilter(req.query.status);
      if (status && status !== 'all') {
        filters.status = status;
      }
      if (typeof req.query.search === 'string' && req.query.search.trim()) {
        const searchValue = validateOptionalString(req.query.search, 'search', 200);
        if (searchValue !== null) {
          filters.search = searchValue;
        }
      }

      const docs = await service.listDocuments(filters);
      res.json(docs);
    } catch (err) {
      handleRouteError(res, 'GET /api/documents error', 'Failed to fetch documents', err);
    }
  });

  router.get('/alerts', async (req: Request, res: Response) => {
    try {
      const limitParam = parseAlertsLimit(req.query.limit, 30);
      const alerts = await service.listAlerts(limitParam);
      res.json(alerts);
    } catch (err) {
      handleRouteError(res, 'GET /api/documents/alerts error', 'Failed to fetch expiry alerts', err);
    }
  });

  router.get('/:id', async (req: Request, res: Response) => {
    try {
      const id = parsePositiveIntId(String(req.params.id), 'id');
      const doc = await service.getDocumentById(id);
      if (!doc) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }
      res.json(doc);
    } catch (err) {
      handleRouteError(res, 'GET /api/documents/:id error', 'Failed to fetch document', err);
    }
  });

  router.post('/', writeRateLimiter, async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const title = validateRequiredString(body.title, 'title', 255);
      const docType = validateRequiredString(body.doc_type, 'doc_type', 100);
      const issuedAt = validateIsoDate(body.issued_at, 'issued_at');
      const expiresAt = validateIsoDate(body.expires_at, 'expires_at');
      assertDateRange(issuedAt, expiresAt);
      const ownerName = validateRequiredString(body.owner_name, 'owner_name', 150);
      const ownerEmail = validateEmail(body.owner_email, 'owner_email');

      const payload: CreateDocumentInput = {
        title,
        doc_type: docType,
        issued_at: issuedAt,
        expires_at: expiresAt,
        owner_name: ownerName,
        owner_email: ownerEmail,
      };

      if (body.registration_number !== undefined) {
        payload.registration_number = validateOptionalString(
          body.registration_number,
          'registration_number',
          100,
        );
      }
      if (body.reminder_days_before !== undefined) {
        payload.reminder_days_before = validateReminderDays(body.reminder_days_before);
      }

      const created = await service.createDocument(payload);
      res.status(201).json(created);
    } catch (err) {
      handleRouteError(res, 'POST /api/documents error', 'Failed to create document', err);
    }
  });

  router.patch('/:id', writeRateLimiter, async (req: Request, res: Response) => {
    try {
      const id = parsePositiveIntId(String(req.params.id), 'id');
      const body = req.body ?? {};

      const updates: Record<string, unknown> = {};
      if (body.title !== undefined) {
        updates.title = validateRequiredString(body.title, 'title', 255);
      }
      if (body.doc_type !== undefined) {
        updates.doc_type = validateRequiredString(body.doc_type, 'doc_type', 100);
      }
      if (body.registration_number !== undefined) {
        updates.registration_number = validateOptionalString(
          body.registration_number,
          'registration_number',
          100,
        );
      }
      if (body.owner_name !== undefined) {
        updates.owner_name = validateRequiredString(body.owner_name, 'owner_name', 150);
      }
      if (body.owner_email !== undefined) {
        updates.owner_email = validateEmail(body.owner_email, 'owner_email');
      }
      if (body.reminder_days_before !== undefined) {
        updates.reminder_days_before = validateReminderDays(body.reminder_days_before);
      }

      const hasIssued = body.issued_at !== undefined;
      const hasExpires = body.expires_at !== undefined;

      if (hasIssued) {
        updates.issued_at = validateIsoDate(body.issued_at, 'issued_at');
      }
      if (hasExpires) {
        updates.expires_at = validateIsoDate(body.expires_at, 'expires_at');
      }

      if (hasIssued && hasExpires) {
        assertDateRange(updates.issued_at as string, updates.expires_at as string);
      } else if (hasIssued || hasExpires) {
        const existing = await service.getDocumentById(id);
        if (!existing) {
          res.status(404).json({ error: 'Document not found' });
          return;
        }
        const effectiveIssued = hasIssued
          ? (updates.issued_at as string)
          : String(existing.issued_at).slice(0, 10);
        const effectiveExpires = hasExpires
          ? (updates.expires_at as string)
          : String(existing.expires_at).slice(0, 10);
        assertDateRange(effectiveIssued, effectiveExpires);
      }

      const updated = await service.updateDocument(id, updates);
      if (!updated) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }
      res.json(updated);
    } catch (err) {
      handleRouteError(res, 'PATCH /api/documents/:id error', 'Failed to update document', err);
    }
  });

  router.delete('/:id', writeRateLimiter, async (req: Request, res: Response) => {
    try {
      const id = parsePositiveIntId(String(req.params.id), 'id');
      const deleted = await service.deleteDocument(id);
      if (!deleted) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }
      res.status(204).send();
    } catch (err) {
      handleRouteError(res, 'DELETE /api/documents/:id error', 'Failed to delete document', err);
    }
  });

  router.post('/:id/remind', remindRateLimiter, async (req: Request, res: Response) => {
    try {
      const id = parsePositiveIntId(String(req.params.id), 'id');
      const result = await service.triggerReminder(id, 'manual');
      if (!result) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }
      res.json(result);
    } catch (err) {
      handleRouteError(res, 'POST /api/documents/:id/remind error', 'Failed to trigger reminder', err);
    }
  });

  return router;
}
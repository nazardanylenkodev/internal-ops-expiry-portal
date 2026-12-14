import { Router, type Request, type Response } from 'express';
import { DocumentsService, type CreateDocumentInput } from '../services/documentsService.js';

export function createDocumentsRouter(service: DocumentsService): Router {
  const router = Router();

  router.get('/', async (req: Request, res: Response) => {
    try {
      const filters: { status?: string; search?: string } = {};
      if (typeof req.query.status === 'string') {
        filters.status = req.query.status;
      }
      if (typeof req.query.search === 'string') {
        filters.search = req.query.search;
      }

      const docs = await service.listDocuments(filters);
      res.json(docs);
    } catch (err) {
      console.error('GET /api/documents error:', err);
      res.status(500).json({ error: 'Failed to fetch documents' });
    }
  });

  router.get('/alerts', async (req: Request, res: Response) => {
    try {
      const limitParam = req.query.limit ? Number(req.query.limit) : 30;
      const alerts = await service.listAlerts(limitParam);
      res.json(alerts);
    } catch (err) {
      console.error('GET /api/documents/alerts error:', err);
      res.status(500).json({ error: 'Failed to fetch expiry alerts' });
    }
  });

  router.get('/:id', async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid document id' });
      return;
    }

    try {
      const doc = await service.getDocumentById(id);
      if (!doc) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }
      res.json(doc);
    } catch (err) {
      console.error('GET /api/documents/:id error:', err);
      res.status(500).json({ error: 'Failed to fetch document' });
    }
  });

  router.post('/', async (req: Request, res: Response) => {
    const {
      title,
      doc_type,
      registration_number,
      issued_at,
      expires_at,
      owner_name,
      owner_email,
      reminder_days_before,
    } = req.body ?? {};

    if (!title || !doc_type || !issued_at || !expires_at || !owner_name || !owner_email) {
      res.status(400).json({
        error:
          'Missing required fields: title, doc_type, issued_at, expires_at, owner_name, owner_email',
      });
      return;
    }

    try {
      const payload: CreateDocumentInput = {
        title,
        doc_type,
        issued_at,
        expires_at,
        owner_name,
        owner_email,
      };

      if (registration_number !== undefined) {
        payload.registration_number = registration_number;
      }
      if (reminder_days_before !== undefined) {
        payload.reminder_days_before = Number(reminder_days_before);
      }

      const created = await service.createDocument(payload);
      res.status(201).json(created);
    } catch (err) {
      console.error('POST /api/documents error:', err);
      res.status(500).json({ error: 'Failed to create document' });
    }
  });

  router.patch('/:id', async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid document id' });
      return;
    }

    try {
      const updated = await service.updateDocument(id, req.body ?? {});
      if (!updated) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }
      res.json(updated);
    } catch (err) {
      console.error('PATCH /api/documents/:id error:', err);
      res.status(500).json({ error: 'Failed to update document' });
    }
  });

  router.delete('/:id', async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid document id' });
      return;
    }

    try {
      const deleted = await service.deleteDocument(id);
      if (!deleted) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }
      res.status(204).send();
    } catch (err) {
      console.error('DELETE /api/documents/:id error:', err);
      res.status(500).json({ error: 'Failed to delete document' });
    }
  });

  router.post('/:id/remind', async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid document id' });
      return;
    }

    try {
      const result = await service.triggerReminder(id, 'manual');
      if (!result) {
        res.status(404).json({ error: 'Document not found' });
        return;
      }
      res.json(result);
    } catch (err) {
      console.error('POST /api/documents/:id/remind error:', err);
      res.status(500).json({ error: 'Failed to trigger reminder' });
    }
  });

  return router;
}
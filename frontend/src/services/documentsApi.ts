import type {
  CreateDocumentPayload,
  DocumentStatus,
  ExpiryAlert,
  OpsDocument,
  UpdateDocumentPayload,
} from '../types/document';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || 'http://localhost:4000';
const API_KEY = (import.meta.env.VITE_API_KEY as string | undefined)?.trim() || '';

function buildHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra ?? {}) };
  if (API_KEY) {
    headers['x-api-key'] = API_KEY;
  }
  return headers;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore non-JSON body
    }
    throw new Error(message);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export async function fetchDocuments(params?: {
  status?: DocumentStatus | 'all';
  search?: string;
}): Promise<OpsDocument[]> {
  const url = new URL(`${API_BASE}/api/documents`);
  if (params?.status && params.status !== 'all') {
    url.searchParams.set('status', params.status);
  }
  if (params?.search?.trim()) {
    url.searchParams.set('search', params.search.trim());
  }

  const res = await fetch(url.toString(), { headers: buildHeaders() });
  return handleResponse<OpsDocument[]>(res);
}

export async function createDocument(payload: CreateDocumentPayload): Promise<OpsDocument> {
  const res = await fetch(`${API_BASE}/api/documents`, {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  return handleResponse<OpsDocument>(res);
}

export async function updateDocument(
  id: number,
  payload: UpdateDocumentPayload,
): Promise<OpsDocument> {
  const res = await fetch(`${API_BASE}/api/documents/${id}`, {
    method: 'PATCH',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  return handleResponse<OpsDocument>(res);
}

export async function deleteDocument(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/api/documents/${id}`, {
    method: 'DELETE',
    headers: buildHeaders(),
  });
  return handleResponse<void>(res);
}

export async function triggerDocumentReminder(id: number) {
  const res = await fetch(`${API_BASE}/api/documents/${id}/remind`, {
    method: 'POST',
    headers: buildHeaders(),
  });
  return handleResponse<{ document: OpsDocument; alert: ExpiryAlert }>(res);
}

export async function fetchExpiryAlerts(limit = 30): Promise<ExpiryAlert[]> {
  const url = new URL(`${API_BASE}/api/documents/alerts`);
  url.searchParams.set('limit', String(limit));
  const res = await fetch(url.toString(), { headers: buildHeaders() });
  return handleResponse<ExpiryAlert[]>(res);
}

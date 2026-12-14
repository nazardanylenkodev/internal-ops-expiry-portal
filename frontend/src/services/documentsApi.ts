import type {
  CreateDocumentPayload,
  DocumentStatus,
  ExpiryAlert,
  OpsDocument,
  UpdateDocumentPayload,
} from '../types/document';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

export interface DocumentFilters {
  status?: DocumentStatus | 'all';
  search?: string;
}

export async function fetchDocuments(filters: DocumentFilters = {}): Promise<OpsDocument[]> {
  const params = new URLSearchParams();

  if (filters.status && filters.status !== 'all') {
    params.set('status', filters.status);
  }
  if (filters.search && filters.search.trim()) {
    params.set('search', filters.search.trim());
  }

  const queryString = params.toString();
  const url = `${API_BASE_URL}/api/documents${queryString ? `?${queryString}` : ''}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch documents (${response.status})`);
  }

  return response.json();
}

export async function createDocument(payload: CreateDocumentPayload): Promise<OpsDocument> {
  const response = await fetch(`${API_BASE_URL}/api/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Failed to create document (${response.status})`);
  }

  return response.json();
}

export async function updateDocument(
  documentId: number,
  payload: UpdateDocumentPayload
): Promise<OpsDocument> {
  const response = await fetch(`${API_BASE_URL}/api/documents/${documentId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Failed to update document (${response.status})`);
  }

  return response.json();
}

export async function deleteDocument(documentId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/documents/${documentId}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error(`Failed to delete document (${response.status})`);
  }
}

export async function triggerDocumentReminder(documentId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/documents/${documentId}/remind`, {
    method: 'POST',
  });

  if (!response.ok) {
    throw new Error(`Failed to trigger reminder (${response.status})`);
  }
}

export async function fetchExpiryAlerts(limit = 25): Promise<ExpiryAlert[]> {
  const response = await fetch(`${API_BASE_URL}/api/documents/alerts?limit=${limit}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch expiry alerts (${response.status})`);
  }

  return response.json();
}
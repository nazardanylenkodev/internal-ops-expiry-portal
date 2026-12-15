import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  CreateDocumentPayload,
  DocumentStatus,
  ExpiryAlert,
  OpsDocument,
} from './types/document';
import {
  createDocument,
  deleteDocument,
  fetchDocuments,
  fetchExpiryAlerts,
  triggerDocumentReminder,
  updateDocument,
} from './services/documentsApi';
import { StatusCounters } from './components/StatusCounters';
import { DocumentForm } from './components/DocumentForm';
import { AlertsLog } from './components/AlertsLog';

const STATUS_LABELS: Record<DocumentStatus, string> = {
  active: 'Active',
  expiring_soon: 'Expiring Soon',
  expired: 'Expired',
};

function formatDate(value: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value.slice(0, 10);
  return parsed.toLocaleDateString('en-US');
}

function formatDateTime(value: string | null): string {
  if (!value) return 'Not sent yet';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString('en-US');
}

export function App() {
  const [allDocuments, setAllDocuments] = useState<OpsDocument[]>([]);
  const [alerts, setAlerts] = useState<ExpiryAlert[]>([]);
  const [statusFilter, setStatusFilter] = useState<DocumentStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [editingDoc, setEditingDoc] = useState<OpsDocument | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [remindingId, setRemindingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reloadDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [docsData, alertsData] = await Promise.all([
        fetchDocuments({ status: 'all' }),
        fetchExpiryAlerts(25),
      ]);
      setAllDocuments(docsData);
      setAlerts(alertsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initialLoad() {
      setLoading(true);
      setError(null);
      try {
        const [docsData, alertsData] = await Promise.all([
          fetchDocuments({ status: 'all' }),
          fetchExpiryAlerts(25),
        ]);
        if (!cancelled) {
          setAllDocuments(docsData);
          setAlerts(alertsData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load data');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void initialLoad();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredDocuments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allDocuments.filter((doc) => {
      const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;

      return (
        doc.title.toLowerCase().includes(q) ||
        doc.doc_type.toLowerCase().includes(q) ||
        (doc.registration_number ?? '').toLowerCase().includes(q) ||
        doc.owner_name.toLowerCase().includes(q) ||
        doc.owner_email.toLowerCase().includes(q)
      );
    });
  }, [allDocuments, statusFilter, search]);

  async function handleFormSubmit(payload: CreateDocumentPayload, editingId?: number) {
    setNotice(null);
    setError(null);

    if (editingId !== undefined) {
      await updateDocument(editingId, payload);
      setNotice(`Document #${editingId} updated.`);
      setEditingDoc(null);
    } else {
      await createDocument(payload);
      setNotice(`Document "${payload.title}" added to the portal.`);
    }

    await reloadDocuments();
  }

  async function handleRemind(doc: OpsDocument) {
    setNotice(null);
    setError(null);
    setRemindingId(doc.id);
    try {
      await triggerDocumentReminder(doc.id);
      setNotice(`Reminder for "${doc.title}" sent to ${doc.owner_email}.`);
      await reloadDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reminder');
    } finally {
      setRemindingId(null);
    }
  }

  async function handleDelete(doc: OpsDocument) {
    const confirmed = window.confirm(`Delete document "${doc.title}" (#${doc.id})?`);
    if (!confirmed) return;

    setNotice(null);
    setError(null);
    setDeletingId(doc.id);
    try {
      await deleteDocument(doc.id);
      if (editingDoc?.id === doc.id) {
        setEditingDoc(null);
      }
      setNotice(`Document "${doc.title}" deleted.`);
      await reloadDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="portal-container">
      <header className="portal-header">
        <div>
          <h1 className="portal-title">Internal Ops Document &amp; Expiry Portal</h1>
          <p className="portal-subtitle">
            Track document expiration dates, statuses, and owner reminders across operations
          </p>
        </div>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={reloadDocuments}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh List'}
        </button>
      </header>

      <StatusCounters
        documents={allDocuments}
        activeFilter={statusFilter}
        onSelectFilter={setStatusFilter}
      />

      <DocumentForm
        key={editingDoc?.id ?? 'new'}
        editingDocument={editingDoc}
        onCancelEdit={() => setEditingDoc(null)}
        onSubmitDocument={handleFormSubmit}
      />

      <div className="toolbar">
        <select
          className="select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as DocumentStatus | 'all')}
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="expiring_soon">Expiring Soon</option>
          <option value="expired">Expired</option>
        </select>

        <input
          className="input"
          type="text"
          placeholder="Search by title, type, registration number, or owner..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {notice && <div className="alert alert--success">{notice}</div>}
      {error && <div className="alert alert--error">{error}</div>}

      <section className="card table-wrap">
        {loading && allDocuments.length === 0 ? (
          <div className="empty-state">Loading documents...</div>
        ) : filteredDocuments.length === 0 ? (
          <div className="empty-state">No documents match the selected filters.</div>
        ) : (
          <table className="docs-table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Type / Reg. #</th>
                <th>Expires At</th>
                <th>Status</th>
                <th>Owner</th>
                <th>Reminders</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDocuments.map((doc) => (
                <tr key={doc.id}>
                  <td>
                    <div className="doc-title">{doc.title}</div>
                    <div className="doc-meta">ID #{doc.id}</div>
                  </td>
                  <td>
                    <div>{doc.doc_type}</div>
                    <div className="doc-meta">{doc.registration_number || 'No number'}</div>
                  </td>
                  <td>{formatDate(doc.expires_at)}</td>
                  <td>
                    <span className={`badge badge--${doc.status}`}>
                      {STATUS_LABELS[doc.status]}
                    </span>
                  </td>
                  <td>
                    <div>{doc.owner_name}</div>
                    <div className="doc-meta">{doc.owner_email}</div>
                  </td>
                  <td>
                    <div>{formatDateTime(doc.last_notified_at)}</div>
                    <div className="doc-meta">{doc.reminder_days_before}d before expiry</div>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => setEditingDoc(doc)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => handleRemind(doc)}
                        disabled={remindingId === doc.id}
                      >
                        {remindingId === doc.id ? 'Sending...' : 'Remind'}
                      </button>
                      <button
                        type="button"
                        className="btn btn--danger-soft btn--sm"
                        onClick={() => handleDelete(doc)}
                        disabled={deletingId === doc.id}
                      >
                        {deletingId === doc.id ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <AlertsLog alerts={alerts} loading={loading} />
    </main>
  );
}

export default App;
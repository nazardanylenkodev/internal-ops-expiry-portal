import { useEffect, useState, type FormEvent } from 'react';
import type { CreateDocumentPayload, OpsDocument } from '../types/document';

interface DocumentFormProps {
  editingDocument: OpsDocument | null;
  onCancelEdit: () => void;
  onSubmitDocument: (payload: CreateDocumentPayload, editingId?: number) => Promise<void>;
}

function toDateInputValue(isoOrDate: string): string {
  if (!isoOrDate) return '';
  return isoOrDate.slice(0, 10);
}

const initialFormState = {
  title: '',
  doc_type: 'Compliance',
  registration_number: '',
  issued_at: '',
  expires_at: '',
  owner_name: '',
  owner_email: '',
  reminder_days_before: 14,
};

export function DocumentForm({
  editingDocument,
  onCancelEdit,
  onSubmitDocument,
}: DocumentFormProps) {
  const [form, setForm] = useState(initialFormState);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (editingDocument) {
      setForm({
        title: editingDocument.title,
        doc_type: editingDocument.doc_type,
        registration_number: editingDocument.registration_number ?? '',
        issued_at: toDateInputValue(editingDocument.issued_at),
        expires_at: toDateInputValue(editingDocument.expires_at),
        owner_name: editingDocument.owner_name,
        owner_email: editingDocument.owner_email,
        reminder_days_before: editingDocument.reminder_days_before,
      });
      setFormError(null);
    } else {
      setForm(initialFormState);
      setFormError(null);
    }
  }, [editingDocument]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (
      !form.title.trim() ||
      !form.doc_type.trim() ||
      !form.issued_at ||
      !form.expires_at ||
      !form.owner_name.trim() ||
      !form.owner_email.trim()
    ) {
      setFormError('Please fill in all required document fields.');
      return;
    }

    const payload: CreateDocumentPayload = {
      title: form.title.trim(),
      doc_type: form.doc_type.trim(),
      issued_at: form.issued_at,
      expires_at: form.expires_at,
      owner_name: form.owner_name.trim(),
      owner_email: form.owner_email.trim(),
      reminder_days_before: Number(form.reminder_days_before) || 14,
    };

    const trimmedReg = form.registration_number.trim();
    if (trimmedReg) {
      payload.registration_number = trimmedReg;
    }

    setSubmitting(true);
    try {
      await onSubmitDocument(payload, editingDocument?.id);
      if (!editingDocument) {
        setForm(initialFormState);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save document');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card form-section">
      <div className="form-header">
        <h2 className="form-title">
          {editingDocument ? `Edit Document #${editingDocument.id}` : 'New Document'}
        </h2>
        {editingDocument && (
          <button type="button" className="btn btn--secondary btn--sm" onClick={onCancelEdit}>
            Cancel Edit
          </button>
        )}
      </div>

      {formError && <div className="alert alert--error">{formError}</div>}

      <form onSubmit={handleSubmit} className="form-grid">
        <label className="field">
          <span className="field-label">Document Title *</span>
          <input
            className="input"
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Fire Safety Permit"
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Document Type *</span>
          <input
            className="input"
            type="text"
            value={form.doc_type}
            onChange={(e) => setForm({ ...form, doc_type: e.target.value })}
            placeholder="Permit / Compliance / Insurance"
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Registration Number</span>
          <input
            className="input"
            type="text"
            value={form.registration_number}
            onChange={(e) => setForm({ ...form, registration_number: e.target.value })}
            placeholder="REG-2026-042"
          />
        </label>

        <label className="field">
          <span className="field-label">Issued At *</span>
          <input
            className="input"
            type="date"
            value={form.issued_at}
            onChange={(e) => setForm({ ...form, issued_at: e.target.value })}
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Expires At *</span>
          <input
            className="input"
            type="date"
            value={form.expires_at}
            onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Remind Before (Days) *</span>
          <input
            className="input"
            type="number"
            min={1}
            max={365}
            value={form.reminder_days_before}
            onChange={(e) => setForm({ ...form, reminder_days_before: Number(e.target.value) })}
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Owner Name *</span>
          <input
            className="input"
            type="text"
            value={form.owner_name}
            onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
            placeholder="Olena Kovalenko"
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Owner Email *</span>
          <input
            className="input"
            type="email"
            value={form.owner_email}
            onChange={(e) => setForm({ ...form, owner_email: e.target.value })}
            placeholder="olena.ops@company.local"
            required
          />
        </label>

        <div className="form-actions">
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting
              ? 'Saving...'
              : editingDocument
                ? 'Save Changes'
                : 'Add Document'}
          </button>
        </div>
      </form>
    </section>
  );
}import { useEffect, useState, type FormEvent } from 'react';
import type { CreateDocumentPayload, OpsDocument } from '../types/document';

interface DocumentFormProps {
  editingDocument: OpsDocument | null;
  onCancelEdit: () => void;
  onSubmitDocument: (payload: CreateDocumentPayload, editingId?: number) => Promise<void>;
}

function toDateInputValue(isoOrDate: string): string {
  if (!isoOrDate) return '';
  return isoOrDate.slice(0, 10);
}

const initialFormState = {
  title: '',
  doc_type: 'Compliance',
  registration_number: '',
  issued_at: '',
  expires_at: '',
  owner_name: '',
  owner_email: '',
  reminder_days_before: 14,
};

export function DocumentForm({
  editingDocument,
  onCancelEdit,
  onSubmitDocument,
}: DocumentFormProps) {
  const [form, setForm] = useState(initialFormState);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (editingDocument) {
      setForm({
        title: editingDocument.title,
        doc_type: editingDocument.doc_type,
        registration_number: editingDocument.registration_number ?? '',
        issued_at: toDateInputValue(editingDocument.issued_at),
        expires_at: toDateInputValue(editingDocument.expires_at),
        owner_name: editingDocument.owner_name,
        owner_email: editingDocument.owner_email,
        reminder_days_before: editingDocument.reminder_days_before,
      });
    } else {
      setForm(initialFormState);
    }
    setFormError(null);
  }, [editingDocument]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (
      !form.title.trim() ||
      !form.doc_type.trim() ||
      !form.issued_at ||
      !form.expires_at ||
      !form.owner_name.trim() ||
      !form.owner_email.trim()
    ) {
      setFormError('Заповніть усі обов’язкові поля документа.');
      return;
    }

    const payload: CreateDocumentPayload = {
      title: form.title.trim(),
      doc_type: form.doc_type.trim(),
      issued_at: form.issued_at,
      expires_at: form.expires_at,
      owner_name: form.owner_name.trim(),
      owner_email: form.owner_email.trim(),
      reminder_days_before: Number(form.reminder_days_before) || 14,
    };

    const trimmedReg = form.registration_number.trim();
    if (trimmedReg) {
      payload.registration_number = trimmedReg;
    }

    setSubmitting(true);
    try {
      await onSubmitDocument(payload, editingDocument?.id);
      if (!editingDocument) {
        setForm(initialFormState);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Помилка збереження документа');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card form-card">
      <div className="form-header">
        <h2 className="form-title">
          {editingDocument ? `Редагувати документ #${editingDocument.id}` : 'Новий документ'}
        </h2>
        {editingDocument && (
          <button type="button" className="btn btn--secondary btn--sm" onClick={onCancelEdit}>
            Скасувати
          </button>
        )}
      </div>

      {formError && <div className="alert alert--error">{formError}</div>}

      <form onSubmit={handleSubmit} className="form-grid">
        <label className="field field--span-2">
          <span className="field-label">Назва документа *</span>
          <input
            className="input"
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Наприклад: Warehouse Fire Safety Permit"
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Тип документа *</span>
          <input
            className="input"
            type="text"
            value={form.doc_type}
            onChange={(e) => setForm({ ...form, doc_type: e.target.value })}
            placeholder="Permit / Compliance / Insurance"
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Реєстраційний номер</span>
          <input
            className="input"
            type="text"
            value={form.registration_number}
            onChange={(e) => setForm({ ...form, registration_number: e.target.value })}
            placeholder="REG-2026-042"
          />
        </label>

        <label className="field">
          <span className="field-label">Дата видачі *</span>
          <input
            className="input"
            type="date"
            value={form.issued_at}
            onChange={(e) => setForm({ ...form, issued_at: e.target.value })}
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Дійсний до *</span>
          <input
            className="input"
            type="date"
            value={form.expires_at}
            onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Нагадати за (днів) *</span>
          <input
            className="input"
            type="number"
            min={1}
            max={365}
            value={form.reminder_days_before}
            onChange={(e) => setForm({ ...form, reminder_days_before: Number(e.target.value) })}
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Відповідальна особа *</span>
          <input
            className="input"
            type="text"
            value={form.owner_name}
            onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
            placeholder="Olena Kovalenko"
            required
          />
        </label>

        <label className="field field--span-2">
          <span className="field-label">Email відповідального *</span>
          <input
            className="input"
            type="email"
            value={form.owner_email}
            onChange={(e) => setForm({ ...form, owner_email: e.target.value })}
            placeholder="olena.ops@company.local"
            required
          />
        </label>

        <div className="form-actions">
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting
              ? 'Збереження...'
              : editingDocument
                ? 'Зберегти зміни'
                : 'Додати документ'}
          </button>
        </div>
      </form>
    </section>
  );
}
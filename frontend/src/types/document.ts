export type DocumentStatus = 'active' | 'expiring_soon' | 'expired';

export interface OpsDocument {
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

export interface CreateDocumentPayload {
  title: string;
  doc_type: string;
  registration_number?: string;
  issued_at: string;
  expires_at: string;
  owner_name: string;
  owner_email: string;
  reminder_days_before: number;
}

export type UpdateDocumentPayload = Partial<CreateDocumentPayload>;

export interface ExpiryAlert {
  id: number;
  document_id: number;
  document_title: string;
  trigger_mode: 'auto' | 'manual';
  days_remaining: number;
  recipient_email: string;
  channel: string;
  sent_at: string;
}
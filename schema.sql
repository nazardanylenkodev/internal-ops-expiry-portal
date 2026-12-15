CREATE TABLE IF NOT EXISTS documents (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  doc_type VARCHAR(100) NOT NULL,
  registration_number VARCHAR(100),
  issued_at DATE NOT NULL,
  expires_at DATE NOT NULL,
  owner_name VARCHAR(150) NOT NULL,
  owner_email VARCHAR(255) NOT NULL,
  reminder_days_before INTEGER NOT NULL DEFAULT 14 CHECK (reminder_days_before BETWEEN 1 AND 365),
  status VARCHAR(30) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expiring_soon', 'expired')),
  last_notified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT chk_documents_dates CHECK (expires_at >= issued_at)
);

CREATE TABLE IF NOT EXISTS expiry_alerts (
  id SERIAL PRIMARY KEY,
  document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  trigger_mode VARCHAR(20) NOT NULL CHECK (trigger_mode IN ('auto', 'manual')),
  days_remaining INTEGER NOT NULL,
  recipient_email VARCHAR(255) NOT NULL,
  channel VARCHAR(30) NOT NULL DEFAULT 'log',
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_expires_at ON documents(expires_at);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
CREATE INDEX IF NOT EXISTS idx_expiry_alerts_document_id ON expiry_alerts(document_id);

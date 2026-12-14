import type { ExpiryAlert } from '../types/document';

interface AlertsLogProps {
  alerts: ExpiryAlert[];
  loading: boolean;
}

function formatAlertDateTime(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString('en-US');
}

export function AlertsLog({ alerts, loading }: AlertsLogProps) {
  return (
    <section className="card" style={{ marginTop: '1.5rem' }}>
      <div className="form-header" style={{ padding: '1rem 1.25rem', marginBottom: 0 }}>
        <h2 className="form-title">Sent Expiry Alerts Log (expiry_alerts)</h2>
        <span className="doc-meta">Latest {alerts.length} events</span>
      </div>

      {loading && alerts.length === 0 ? (
        <div className="empty-state">Loading alerts log...</div>
      ) : alerts.length === 0 ? (
        <div className="empty-state">
          No alerts recorded yet. Click &ldquo;Remind&rdquo; or run the worker.
        </div>
      ) : (
        <div className="table-wrap">
          <table className="docs-table">
            <thead>
              <tr>
                <th>Sent At</th>
                <th>Document</th>
                <th>Mode</th>
                <th>Days Left</th>
                <th>Recipient</th>
                <th>Channel</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((alert) => (
                <tr key={alert.id}>
                  <td>{formatAlertDateTime(alert.sent_at)}</td>
                  <td>
                    <div className="doc-title">{alert.document_title}</div>
                    <div className="doc-meta">Doc #{alert.document_id}</div>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        alert.trigger_mode === 'auto' ? 'badge--expiring_soon' : 'badge--active'
                      }`}
                    >
                      {alert.trigger_mode === 'auto' ? 'Auto (Worker)' : 'Manual'}
                    </span>
                  </td>
                  <td>{alert.days_remaining} d</td>
                  <td>{alert.recipient_email}</td>
                  <td>{alert.channel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
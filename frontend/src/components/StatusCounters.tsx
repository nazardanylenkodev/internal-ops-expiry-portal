import type { DocumentStatus, OpsDocument } from '../types/document';

interface StatusCountersProps {
  documents: OpsDocument[];
  activeFilter: DocumentStatus | 'all';
  onSelectFilter: (filter: DocumentStatus | 'all') => void;
}

export function StatusCounters({
  documents,
  activeFilter,
  onSelectFilter,
}: StatusCountersProps) {
  const cards: Array<{
    key: DocumentStatus | 'all';
    label: string;
    count: number;
    valueClass: string;
  }> = [
    { key: 'all', label: 'All Documents', count: documents.length, valueClass: '' },
    {
      key: 'active',
      label: 'Active',
      count: documents.filter((d) => d.status === 'active').length,
      valueClass: 'stat-value--active',
    },
    {
      key: 'expiring_soon',
      label: 'Expiring Soon',
      count: documents.filter((d) => d.status === 'expiring_soon').length,
      valueClass: 'stat-value--soon',
    },
    {
      key: 'expired',
      label: 'Expired',
      count: documents.filter((d) => d.status === 'expired').length,
      valueClass: 'stat-value--expired',
    },
  ];

  return (
    <section className="stats-grid" aria-label="Document status counters">
      {cards.map((card) => (
        <button
          key={card.key}
          type="button"
          onClick={() => onSelectFilter(card.key)}
          className={`stat-card ${activeFilter === card.key ? 'is-active' : ''}`}
        >
          <div className="stat-label">{card.label}</div>
          <div className={`stat-value ${card.valueClass}`}>{card.count}</div>
        </button>
      ))}
    </section>
  );
}
export type DocumentStatus = 'active' | 'expiring_soon' | 'expired';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function calculateDaysRemaining(expiresAt: string | Date): number {
  const expiryDate = new Date(expiresAt);
  const now = new Date();

  const expiryUtcMidnight = Date.UTC(
    expiryDate.getUTCFullYear(),
    expiryDate.getUTCMonth(),
    expiryDate.getUTCDate()
  );
  const todayUtcMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );

  return Math.floor((expiryUtcMidnight - todayUtcMidnight) / MS_PER_DAY);
}

export function computeDocumentStatus(
  expiresAt: string | Date,
  reminderDaysBefore: number
): DocumentStatus {
  const daysRemaining = calculateDaysRemaining(expiresAt);

  if (daysRemaining < 0) {
    return 'expired';
  }
  if (daysRemaining <= reminderDaysBefore) {
    return 'expiring_soon';
  }
  return 'active';
}
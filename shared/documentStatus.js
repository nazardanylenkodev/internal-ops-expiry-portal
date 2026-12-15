const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function calculateDaysRemaining(expiresAt, referenceDate = new Date()) {
  const expiryDate = new Date(expiresAt);

  const expiryUtcMidnight = Date.UTC(
    expiryDate.getUTCFullYear(),
    expiryDate.getUTCMonth(),
    expiryDate.getUTCDate(),
  );
  const todayUtcMidnight = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
  );

  return Math.floor((expiryUtcMidnight - todayUtcMidnight) / MS_PER_DAY);
}

export function computeDocumentStatus(
  expiresAt,
  reminderDaysBefore,
  referenceDate = new Date(),
) {
  const daysRemaining = calculateDaysRemaining(expiresAt, referenceDate);

  if (daysRemaining < 0) {
    return 'expired';
  }
  if (daysRemaining <= reminderDaysBefore) {
    return 'expiring_soon';
  }
  return 'active';
}

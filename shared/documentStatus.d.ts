export type DocumentStatus = 'active' | 'expiring_soon' | 'expired';

export function calculateDaysRemaining(
  expiresAt: string | Date,
  referenceDate?: Date,
): number;

export function computeDocumentStatus(
  expiresAt: string | Date,
  reminderDaysBefore: number,
  referenceDate?: Date,
): DocumentStatus;

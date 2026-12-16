const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class ValidationError extends Error {
  readonly statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export function parsePositiveIntId(rawId: string, fieldName = 'id'): number {
  const trimmed = rawId.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new ValidationError(`Invalid ${fieldName}: must be a positive integer`);
  }
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new ValidationError(`Invalid ${fieldName}: must be a positive integer`);
  }
  return value;
}

export function parseAlertsLimit(rawLimit: unknown, fallback = 30): number {
  if (rawLimit === undefined || rawLimit === null || String(rawLimit).trim() === '') {
    return fallback;
  }
  const str = String(rawLimit).trim();
  if (!/^\d+$/.test(str)) {
    throw new ValidationError('Invalid limit: must be an integer between 1 and 100');
  }
  const value = Number(str);
  if (!Number.isSafeInteger(value) || value < 1 || value > 100) {
    throw new ValidationError('Invalid limit: must be between 1 and 100');
  }
  return value;
}

export function validateRequiredString(
  value: unknown,
  fieldName: string,
  maxLength: number,
): string {
  if (typeof value !== 'string') {
    throw new ValidationError(`Invalid ${fieldName}: must be a string`);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new ValidationError(`${fieldName} is required`);
  }
  if (trimmed.length > maxLength) {
    throw new ValidationError(`${fieldName} must not exceed ${maxLength} characters`);
  }
  return trimmed;
}

export function validateOptionalString(
  value: unknown,
  fieldName: string,
  maxLength: number,
): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== 'string') {
    throw new ValidationError(`Invalid ${fieldName}: must be a string`);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.length > maxLength) {
    throw new ValidationError(`${fieldName} must not exceed ${maxLength} characters`);
  }
  return trimmed;
}

export function validateEmail(value: unknown, fieldName = 'owner_email'): string {
  const email = validateRequiredString(value, fieldName, 255).toLowerCase();
  if (!EMAIL_RE.test(email)) {
    throw new ValidationError(`Invalid ${fieldName}: must be a valid email address`);
  }
  return email;
}

export function validateIsoDate(value: unknown, fieldName: string): string {
  if (typeof value !== 'string') {
    throw new ValidationError(`Invalid ${fieldName}: must be a date string (YYYY-MM-DD)`);
  }
  const normalized = value.trim().slice(0, 10);
  if (!ISO_DATE_RE.test(normalized)) {
    throw new ValidationError(`Invalid ${fieldName}: expected format YYYY-MM-DD`);
  }

  const [yearStr, monthStr, dayStr] = normalized.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const checkDate = new Date(Date.UTC(year, month - 1, day));
  if (
    checkDate.getUTCFullYear() !== year ||
    checkDate.getUTCMonth() !== month - 1 ||
    checkDate.getUTCDate() !== day
  ) {
    throw new ValidationError(`Invalid ${fieldName}: calendar date does not exist`);
  }

  return normalized;
}

export function validateReminderDays(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (typeof num !== 'number' || !Number.isInteger(num) || num < 1 || num > 365) {
    throw new ValidationError('Invalid reminder_days_before: must be an integer between 1 and 365');
  }
  return num;
}

export function assertDateRange(issuedAt: string, expiresAt: string): void {
  const start = Date.parse(`${issuedAt}T00:00:00Z`);
  const end = Date.parse(`${expiresAt}T00:00:00Z`);
  if (end < start) {
    throw new ValidationError('expires_at must be on or after issued_at');
  }
}

const DOCUMENT_STATUSES = ['active', 'expiring_soon', 'expired'] as const;
export type DocumentStatusFilter = (typeof DOCUMENT_STATUSES)[number] | 'all';

export function parseDocumentStatusFilter(raw: unknown): DocumentStatusFilter | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }
  if (typeof raw !== 'string') {
    throw new ValidationError('Invalid status: must be a string');
  }
  const value = raw.trim();
  if (!value || value === 'all') {
    return 'all';
  }
  if ((DOCUMENT_STATUSES as readonly string[]).includes(value)) {
    return value as DocumentStatusFilter;
  }
  throw new ValidationError('Invalid status: must be all, active, expiring_soon, or expired');
}
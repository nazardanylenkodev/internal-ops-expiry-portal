import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateDaysRemaining, computeDocumentStatus } from './documentStatus.js';

describe('documentStatus', () => {
  it('marks document as expired when expiry date is before reference day (UTC)', () => {
    const ref = new Date('2026-01-10T15:30:00Z');
    assert.equal(calculateDaysRemaining('2026-01-09', ref), -1);
    assert.equal(computeDocumentStatus('2026-01-09', 14, ref), 'expired');
  });

  it('marks document as expiring soon inside reminder window', () => {
    const ref = new Date('2026-01-01T00:00:00Z');
    assert.equal(calculateDaysRemaining('2026-01-10', ref), 9);
    assert.equal(computeDocumentStatus('2026-01-10', 14, ref), 'expiring_soon');
  });

  it('marks document as active outside reminder window', () => {
    const ref = new Date('2026-01-01T00:00:00Z');
    assert.equal(calculateDaysRemaining('2026-02-01', ref), 31);
    assert.equal(computeDocumentStatus('2026-02-01', 14, ref), 'active');
  });

  it('treats expiry on reference day as expiring soon when reminder window includes zero', () => {
    const ref = new Date('2026-03-01T12:00:00Z');
    assert.equal(calculateDaysRemaining('2026-03-01', ref), 0);
    assert.equal(computeDocumentStatus('2026-03-01', 14, ref), 'expiring_soon');
  });
});
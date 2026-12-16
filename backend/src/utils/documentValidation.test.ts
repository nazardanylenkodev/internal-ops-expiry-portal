import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  assertDateRange,
  parseDocumentStatusFilter,
  validateIsoDate,
  ValidationError,
} from './documentValidation.js';

describe('documentValidation', () => {
  it('parses allowed status filters', () => {
    assert.equal(parseDocumentStatusFilter('all'), 'all');
    assert.equal(parseDocumentStatusFilter('active'), 'active');
    assert.equal(parseDocumentStatusFilter(undefined), undefined);
  });

  it('rejects invalid status filters', () => {
    assert.throws(() => parseDocumentStatusFilter('bogus'), ValidationError);
  });

  it('validates ISO dates', () => {
    assert.equal(validateIsoDate('2024-02-29', 'expires_at'), '2024-02-29');
    assert.throws(() => validateIsoDate('2023-02-29', 'expires_at'), ValidationError);
  });

  it('enforces issued_at before expires_at', () => {
    assert.throws(() => assertDateRange('2026-05-01', '2026-04-01'), ValidationError);
    assert.doesNotThrow(() => assertDateRange('2026-04-01', '2026-05-01'));
  });
});

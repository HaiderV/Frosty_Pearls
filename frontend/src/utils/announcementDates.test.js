import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getDateInputValue,
  getDateOneYearAhead,
  getInclusiveEndDateInputValue,
  toBusinessMidnightIso,
  toInclusiveEndBoundaryIso,
} from './announcementDates.js';

test('formats dates in the Frosty Pearls business timezone', () => {
  assert.equal(getDateInputValue(new Date('2026-12-01T18:30:00.000Z')), '2026-12-02');
});

test('starts an announcement at midnight on its selected business date', () => {
  assert.equal(toBusinessMidnightIso('2026-12-02'), '2026-12-01T18:30:00.000Z');
});

test('keeps the selected end date inclusive through that day', () => {
  const expiresAt = toInclusiveEndBoundaryIso('2026-12-03');

  assert.equal(expiresAt, '2026-12-03T18:30:00.000Z');
  assert.equal(getInclusiveEndDateInputValue(expiresAt), '2026-12-03');
});

test('preserves the displayed date of older UTC-midnight expiry values', () => {
  assert.equal(
    getInclusiveEndDateInputValue('2026-12-03T00:00:00.000Z'),
    '2026-12-03',
  );
});

test('limits selectable dates to one calendar year ahead', () => {
  assert.equal(getDateOneYearAhead('2026-12-02'), '2027-12-02');
  assert.equal(getDateOneYearAhead('2024-02-29'), '2025-02-28');
});

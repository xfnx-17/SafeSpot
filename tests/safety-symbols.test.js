import test from 'node:test';
import assert from 'node:assert/strict';
import { computeIconBasedSafety, getIso7010Signs } from '../src/config/safetySymbols.js';
import { normalizeLocation } from '../src/services/locationModel.js';

const codes = (n) => ['I01', 'I02', 'I03', 'I04', 'I05', 'I06', 'I07', 'I08', 'I09', 'I10'].slice(0, n);

test('icon counts map to the four legend bands', () => {
  const band = (n) => computeIconBasedSafety({ fulfilledIndicators: codes(n) }).key;
  assert.deepEqual([0, 2, 3, 4, 5, 7, 8, 10].map(band), ['low', 'low', 'limited', 'limited', 'safe', 'safe', 'high', 'high']);
  const five = computeIconBasedSafety({ fulfilledIndicators: codes(5) });
  assert.equal(five.ratioLabel, '5/10 ikon');
  assert.equal(five.meetsMinimum, true);
});

test('unknown codes are ignored and duplicates count once', () => {
  const result = computeIconBasedSafety({ fulfilledIndicators: ['I01', 'I01', 'X99', 'I10'] });
  assert.equal(result.count, 2);
});

test('records without an icon list keep their old score, never zero', () => {
  const legacy = computeIconBasedSafety({ safetyScore: 4.2 });
  assert.equal(legacy.source, 'legacy_score');
  assert.equal(legacy.legacyScore, 4.2);
  assert.equal(legacy.count, null);
  assert.equal(computeIconBasedSafety({ safetyScore: null }).source, 'none');
});

test('ISO 7010 signs appear on fuel stations only', () => {
  assert.equal(getIso7010Signs({ category: 'Stesen Minyak' }).length, 5);
  assert.equal(getIso7010Signs({ category: 'Taman Rekreasi' }).length, 0);
  assert.equal(getIso7010Signs({ category: 'Stesen Minyak', iso7010Signs: [] }).length, 0);
  const normalized = normalizeLocation({ id: 'L90', name: 'Dataran', category: 'Taman Rekreasi', iso7010Signs: ['P002'], fulfilledIndicators: null });
  assert.deepEqual(normalized.iso7010Signs, ['P002']);
  assert.equal(normalized.fulfilledIndicators, null);
  assert.equal(normalized.indicatorSource, 'legacy_score');
});

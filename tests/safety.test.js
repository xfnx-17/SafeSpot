import test from 'node:test';
import assert from 'node:assert/strict';
import { INDICATORS_META, calculateSafetyScore, getSafetyTier } from '../src/utils/safety.js';

test('score is unavailable until all ten indicators have explicit valid values', () => {
  const empty = Object.fromEntries(INDICATORS_META.map(({ key }) => [key, null]));
  assert.equal(calculateSafetyScore(empty), null);
  const complete = Object.fromEntries(INDICATORS_META.map(({ key }) => [key, 3]));
  assert.equal(calculateSafetyScore(complete), 3);
  complete.lighting = 6;
  assert.equal(calculateSafetyScore(complete), null);
});

test('unknown aggregate scores do not receive a positive tier', () => {
  assert.equal(getSafetyTier(null).key, 'unknown');
});

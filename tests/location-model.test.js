import test from 'node:test';
import assert from 'node:assert/strict';
import { fromStoredDoc, generateNextLocationId, normalizeLocation } from '../src/services/locationModel.js';
import { SEED_LOCATIONS } from '../src/data/seedLocations.js';

test('the document ID wins over a stored id field', () => {
  assert.equal(fromStoredDoc('L40', { id: 'L05', name: 'Spam' }).id, 'L40');
});

test('a new record that reuses a seed ID keeps its own data', () => {
  const record = normalizeLocation({ id: 'L15', name: 'Stesen Baru', status: 'pending' });
  assert.equal(record.name, 'Stesen Baru');
  assert.equal(record.status, 'pending');
});

test('admin edits to a seed record are shown, not replaced by code data', () => {
  const seed = SEED_LOCATIONS[0];
  const edited = normalizeLocation({ ...seed, assessmentRevision: seed.assessmentRevision - 1, name: 'Disunting admin' });
  assert.equal(edited.name, 'Disunting admin');
});

test('a complete set of ten scores shows on user-provided records', () => {
  const scores = Object.fromEntries(Object.keys(SEED_LOCATIONS[0].indicatorScores).map((key) => [key, 4]));
  const scored = normalizeLocation({ ...SEED_LOCATIONS[0], indicatorScores: scores });
  assert.equal(scored.assessmentStatus, 'user-provided');
  assert.equal(scored.safetyScore, 4);
});

test('fields the public could write with the wrong type are coerced', () => {
  const record = normalizeLocation({ id: 'L50', name: { x: 1 }, category: 5, facilities: 'Parkir', photographs: [{ url: 7 }] });
  assert.equal(record.name, '');
  assert.equal(record.category, '');
  assert.deepEqual(record.facilities, []);
  assert.deepEqual(record.photographs, []);
});

test('new IDs never reuse a seed ID', () => {
  assert.equal(generateNextLocationId([]), 'L09');
  assert.equal(generateNextLocationId([{ id: 'L30' }]), 'L31');
});

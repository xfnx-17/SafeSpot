import test from 'node:test';
import assert from 'node:assert/strict';
import { clearLiteracyProgress, readLiteracyProgress, saveLiteracyProgress } from '../src/services/literacyProgress.js';

async function withStorage(run) {
  const values = new Map();
  const previous = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key)
  };
  try { return await run(values); }
  finally {
    if (previous === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous;
  }
}

test('literacy progress persists in this browser profile and is removed by reset', async () => {
  await withStorage(async (values) => {
    const saved = await saveLiteracyProgress({ preTestScore: 80, moduleReviewed: true });
    assert.equal(readLiteracyProgress().preTestScore, 80);
    assert.ok(saved.updatedAt);
    const empty = clearLiteracyProgress();
    assert.equal(values.size, 0);
    assert.equal(empty.preTestScore, null);
    assert.equal(readLiteracyProgress().moduleReviewed, false);
  });
});

test('literacy storage failures are surfaced to the user flow', async () => {
  const previous = globalThis.localStorage;
  globalThis.localStorage = { setItem() { throw new Error('quota'); }, removeItem() { throw new Error('denied'); }, getItem() { throw new Error('denied'); } };
  try {
    await assert.rejects(saveLiteracyProgress({ preTestScore: 50 }), /tidak dapat disimpan/);
    assert.throws(clearLiteracyProgress, /tidak dapat dipadam/);
    assert.equal(readLiteracyProgress().preTestScore, null);
  } finally {
    if (previous === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous;
  }
});

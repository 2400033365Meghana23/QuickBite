import test from 'node:test';
import assert from 'node:assert/strict';
import ensureRequestBody from '../middleware/ensureRequestBody.js';

test('missing request bodies are normalized to an empty object', () => {
  const request = {};
  let nextCalled = false;

  ensureRequestBody(request, {}, () => {
    nextCalled = true;
  });

  assert.deepEqual(request.body, {});
  assert.equal(nextCalled, true);
});

test('existing request bodies are left unchanged', () => {
  const body = { email: 'customer@example.test' };
  const request = { body };

  ensureRequestBody(request, {}, () => {});

  assert.equal(request.body, body);
});

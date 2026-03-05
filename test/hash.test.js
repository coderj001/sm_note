import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sha256hex } from '../src/hash.js';

test('known SHA-256 vector for "abc"', async () => {
  const result = await sha256hex('abc');
  assert.equal(result, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('output is 64-char lowercase hex', async () => {
  const result = await sha256hex('Hello, World!');
  assert.match(result, /^[0-9a-f]{64}$/);
});

test('deterministic: same input produces same output', async () => {
  const a = await sha256hex('Diary 11');
  const b = await sha256hex('Diary 11');
  assert.equal(a, b);
});

test('different inputs produce different hashes', async () => {
  const a = await sha256hex('Diary 11');
  const b = await sha256hex('Diary 12');
  assert.notEqual(a, b);
});

test('empty string has known SHA-256', async () => {
  const result = await sha256hex('');
  assert.equal(result, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
});

test('unicode input returns 64-char hex', async () => {
  const result = await sha256hex('こんにちは🎉');
  assert.match(result, /^[0-9a-f]{64}$/);
});

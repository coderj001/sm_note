import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toBase64url, fromBase64url } from '../src/encoding.js';

test('ASCII round-trip', () => {
  const s = 'Diary 11';
  assert.equal(fromBase64url(toBase64url(s)), s);
});

test('unicode round-trip', () => {
  const s = 'こんにちは';
  assert.equal(fromBase64url(toBase64url(s)), s);
});

test('emoji round-trip', () => {
  const s = '🎉🚀✨';
  assert.equal(fromBase64url(toBase64url(s)), s);
});

test('non-Latin script round-trip', () => {
  const s = 'مرحبا بالعالم';
  assert.equal(fromBase64url(toBase64url(s)), s);
});

test('output matches URL-safe charset (no +, /, =)', () => {
  const result = toBase64url('Hello, World! This is a test string with some length.');
  assert.match(result, /^[A-Za-z0-9_-]+$/);
});

test('toBase64url known value: "Diary 11"', () => {
  // base64("Diary 11") = "RGlhcnkgMTE=" → Base64url = "RGlhcnkgMTE"
  assert.equal(toBase64url('Diary 11'), 'RGlhcnkgMTE');
});

test('fromBase64url decodes "RGlhcnkgMTE" to "Diary 11"', () => {
  assert.equal(fromBase64url('RGlhcnkgMTE'), 'Diary 11');
});

test('empty string round-trip', () => {
  assert.equal(fromBase64url(toBase64url('')), '');
});

test('toBase64url throws TypeError for non-string', () => {
  assert.throws(() => toBase64url(123), TypeError);
});

test('fromBase64url throws for invalid base64', () => {
  assert.throws(() => fromBase64url('!!!invalid!!!'));
});

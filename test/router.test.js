import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toBase64url } from '../src/encoding.js';
import { parseFragment } from '../src/router.js';

// router.js uses window.location.origin for buildFragmentUrl — stub it for tests
globalThis.window = { location: { origin: 'http://localhost:3000' } };

// Re-import buildFragmentUrl after window stub is set
const { buildFragmentUrl } = await import('../src/router.js');

test('parseFragment("") returns null', () => {
  assert.equal(parseFragment(''), null);
});

test('parseFragment(null) returns null', () => {
  assert.equal(parseFragment(null), null);
});

test('parseFragment(undefined) returns null', () => {
  assert.equal(parseFragment(undefined), null);
});

test('parseFragment decodes "RGlhcnkgMTE" to "Diary 11"', () => {
  assert.equal(parseFragment('RGlhcnkgMTE'), 'Diary 11');
});

test('parseFragment returns null for malformed fragment (no throw)', () => {
  assert.equal(parseFragment('!!!invalid!!!'), null);
});

test('parseFragment round-trips unicode content', () => {
  const content = 'こんにちは🎉';
  assert.equal(parseFragment(toBase64url(content)), content);
});

test('buildFragmentUrl round-trip: parseFragment decodes back to original', () => {
  const content = 'Hello, World!';
  const url = buildFragmentUrl(content);
  const fragment = url.split('/#')[1];
  assert.equal(parseFragment(fragment), content);
});

test('buildFragmentUrl starts with origin and /#', () => {
  const url = buildFragmentUrl('test content');
  assert.ok(url.startsWith('http://localhost:3000/#'));
});

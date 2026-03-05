import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLocalStorageStub } from './helpers/localStorage.stub.js';
import { getNoteList, addNote, deleteNote } from '../src/storage.js';

function makeEntry(hash, preview = 'preview') {
  return { hash, preview, url: `/#${hash}`, created_at: Date.now() };
}

test('getNoteList returns [] when key is absent', () => {
  const store = createLocalStorageStub();
  assert.deepEqual(getNoteList(store), []);
});

test('getNoteList returns [] for corrupted JSON', () => {
  const store = createLocalStorageStub();
  store.setItem('sm_note_list', 'not-json{{{');
  assert.deepEqual(getNoteList(store), []);
});

test('addNote prepends entry (newest-first)', () => {
  const store = createLocalStorageStub();
  addNote(store, makeEntry('aaa'));
  addNote(store, makeEntry('bbb'));
  const list = getNoteList(store);
  assert.equal(list[0].hash, 'bbb');
  assert.equal(list[1].hash, 'aaa');
});

test('addNote deduplicates by hash (no-op on duplicate)', () => {
  const store = createLocalStorageStub();
  addNote(store, makeEntry('aaa'));
  addNote(store, makeEntry('aaa'));
  assert.equal(getNoteList(store).length, 1);
});

test('deleteNote removes correct entry', () => {
  const store = createLocalStorageStub();
  addNote(store, makeEntry('aaa'));
  addNote(store, makeEntry('bbb'));
  deleteNote(store, 'aaa');
  const list = getNoteList(store);
  assert.equal(list.length, 1);
  assert.equal(list[0].hash, 'bbb');
});

test('deleteNote is no-op for unknown hash', () => {
  const store = createLocalStorageStub();
  addNote(store, makeEntry('aaa'));
  deleteNote(store, 'zzz');
  assert.equal(getNoteList(store).length, 1);
});

test('list never exceeds 200 entries (oldest pruned)', () => {
  const store = createLocalStorageStub();
  for (let i = 0; i < 205; i++) {
    addNote(store, makeEntry(String(i).padStart(4, '0')));
  }
  const list = getNoteList(store);
  assert.equal(list.length, 200);
  // Newest (204) is first
  assert.equal(list[0].hash, '0204');
  // Entry 0 (oldest) was pruned
  assert.ok(!list.some(e => e.hash === '0000'));
});

test('getNoteList always returns an array (never null)', () => {
  const store = createLocalStorageStub();
  const result = getNoteList(store);
  assert.ok(Array.isArray(result));
});

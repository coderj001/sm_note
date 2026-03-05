const KEY = 'sm_note_list';
const MAX_ENTRIES = 200;

/**
 * Return all saved notes, newest-first.
 * Treats absent or corrupt JSON as an empty list.
 * @param {Storage} store - localStorage-compatible storage object
 * @returns {NoteListEntry[]}
 */
export function getNoteList(store) {
  try {
    const raw = store.getItem(KEY);
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Prepend a new note entry. Deduplicates by hash (no-op if hash exists).
 * Prunes the oldest entry when the list exceeds MAX_ENTRIES.
 * @param {Storage} store
 * @param {NoteListEntry} entry
 */
export function addNote(store, entry) {
  const list = getNoteList(store);
  if (list.some(e => e.hash === entry.hash)) return;
  list.unshift(entry);
  if (list.length > MAX_ENTRIES) list.pop();
  store.setItem(KEY, JSON.stringify(list));
}

/**
 * Remove the entry with the given hash from the list.
 * No-op if hash is not found.
 * @param {Storage} store
 * @param {string} hash
 */
export function deleteNote(store, hash) {
  const list = getNoteList(store);
  const filtered = list.filter(e => e.hash !== hash);
  if (filtered.length === list.length) return;
  store.setItem(KEY, JSON.stringify(filtered));
}

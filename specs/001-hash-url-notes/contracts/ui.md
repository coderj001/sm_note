# UI Contract: Hash-URL Note Taking

**Feature**: `001-hash-url-notes`
**Date**: 2026-03-05
**Architecture**: Pure SPA — no REST API. Contracts describe client-side module
interfaces and localStorage schema.

---

## Module Contracts

### `src/encoding.js`

URL-safe Base64 encoding of note content.

```js
/**
 * Encode a UTF-8 string to Base64url (RFC 4648 §5, no padding).
 * @param {string} str - Raw content string
 * @returns {string} Base64url-encoded string (URL-safe, no +/=//)
 * @throws {TypeError} if str is not a string
 */
export function toBase64url(str) { ... }

/**
 * Decode a Base64url string back to a UTF-8 string.
 * @param {string} b64url - Base64url-encoded string
 * @returns {string} Decoded UTF-8 string
 * @throws {Error} if b64url is not valid Base64url
 */
export function fromBase64url(b64url) { ... }
```

**Invariants**:
- `fromBase64url(toBase64url(s)) === s` for any valid UTF-8 string `s`
- Output of `toBase64url` MUST match `/^[A-Za-z0-9_-]+$/` (no `+`, `/`, `=`)
- Unicode and emoji round-trip without data loss

---

### `src/hash.js`

SHA-256 hashing via the Web Crypto API.

```js
/**
 * Compute the SHA-256 hex digest of a UTF-8 string.
 * @param {string} content - Raw note content
 * @returns {Promise<string>} 64-char lowercase hex string
 */
export async function sha256hex(content) { ... }
```

**Invariants**:
- Output MUST match `/^[0-9a-f]{64}$/`
- Deterministic: same input → same output across calls and page reloads
- Known vector: `sha256hex('abc')` MUST equal
  `'ba7816bf8f01cfea414140de5dae2ec73b00361bbef0469f492c347a7035c77'`

---

### `src/storage.js`

CRUD operations on the `sm_note_list` localStorage key.

```js
/**
 * @typedef {Object} NoteListEntry
 * @property {string} hash
 * @property {string} preview
 * @property {string} url
 * @property {number} created_at
 */

/**
 * Return all saved notes, newest-first.
 * @returns {NoteListEntry[]}
 */
export function getNoteList() { ... }

/**
 * Prepend a new note entry. Deduplicates by hash (no-op if hash already exists).
 * Prunes oldest entry if list exceeds 200 items.
 * @param {NoteListEntry} entry
 */
export function addNote(entry) { ... }

/**
 * Remove the entry with the given hash from the list.
 * No-op if hash is not found.
 * @param {string} hash
 */
export function deleteNote(hash) { ... }
```

**Invariants**:
- `getNoteList()` always returns an array (never null or undefined)
- `addNote` with an existing hash MUST NOT create duplicates
- After `deleteNote(hash)`, `getNoteList()` MUST NOT contain any entry with that hash
- List length MUST NOT exceed 200

---

### `src/router.js`

URL fragment parsing and URL construction.

```js
/**
 * Parse the current URL fragment into note content.
 * @param {string} fragment - value of window.location.hash.slice(1)
 * @returns {string|null} Decoded content, or null if fragment is absent/invalid
 */
export function parseFragment(fragment) { ... }

/**
 * Build the full shareable URL for given note content.
 * @param {string} content - Raw note content
 * @returns {string} Full URL: origin + '/#' + base64url(content)
 */
export function buildFragmentUrl(content) { ... }
```

**Invariants**:
- `parseFragment('')` MUST return `null`
- `parseFragment` on a malformed fragment MUST return `null` (never throw to the caller)
- `buildFragmentUrl` MUST produce a URL whose fragment `parseFragment` decodes back
  to the original content

---

## localStorage Contract

**Key**: `sm_note_list`
**Type**: JSON-serialized `NoteListEntry[]`

```json
[
  {
    "hash": "<64-char hex>",
    "preview": "<first ~100 chars of content>",
    "url": "<origin>/#<base64url(content)>",
    "created_at": 1741180800000
  }
]
```

**Rules**:
- Absent key → treated as `[]` (app initializes empty list)
- Corrupted/unparseable JSON → treated as `[]` (reset gracefully, no crash)
- Max 200 entries; newest entry is always index 0
- Deletion from list does NOT invalidate the URL (content is in the fragment)

---

## URL Format Contract

```
[origin]/#[base64url(utf8(content))]

Examples:
  http://localhost:5500/#RGlhcnkgMTE
  https://example.com/#SGVsbG8gV29ybGQ

Constraints:
- Fragment MUST match /^[A-Za-z0-9_-]+$/
- Decoding MUST produce the original UTF-8 content verbatim
- Same content → same URL (deterministic encoding)
- Different content → different URL (collision-free for any realistic content)
```

---

## Editor Mode Contract

The note editor exposes three view modes switchable via UI toggle buttons (FR-012).

| Mode | Default | Description |
|------|---------|-------------|
| `edit` | Yes | Textarea only; no rendered preview visible |
| `split` | No | Textarea (left) + rendered Markdown preview (right), side by side |
| `preview` | No | Full rendered Markdown; textarea hidden |

**Behaviour**:
- Default mode on page load: `edit`
- Mode change MUST be immediate (no page reload)
- Content in the textarea persists across mode switches (same textarea element)
- Rendered preview updates live as the user types (when in `split` or `preview` mode)
- Markdown rendering pipeline: `DOMPurify.sanitize(marked.parse(content))` → `element.innerHTML`

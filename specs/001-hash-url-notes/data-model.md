# Data Model: Hash-URL Note Taking

**Feature**: `001-hash-url-notes`
**Date**: 2026-03-05
**Architecture**: Pure SPA — no server, no database. All state is in the URL fragment
and browser localStorage.

---

## Entities

### Note (in-URL)

A note does not exist in any database. It exists as encoded content in the URL fragment.
The URL itself is the durable storage.

| Field | Type | Source | Description |
|-------|------|--------|-------------|
| `content` | `string` | User input | Raw Markdown text, max 10,000 characters |
| `url` | `string` | Derived | Full URL: `[origin]/#[base64url(utf8(content))]` |
| `hash` | `string` | Derived | SHA-256 hex (64 chars) of content — used as local list key only |
| `created_at` | `number` | Client clock | Unix timestamp (ms) recorded at note creation |

**Rules**:
- A note "exists" as long as someone has its URL. There is no server to delete it from.
- Content is immutable within a URL. Edited content = new URL (new Base64url encoding).
- The `hash` field is computed client-side via `crypto.subtle.digest('SHA-256', ...)` and
  is used exclusively as the deduplication key in `NoteListEntry`. It never appears in the URL.

---

### NoteListEntry (localStorage)

A lightweight browser-local record of notes the user created in this browser session.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `hash` | `string` | 64-char hex, unique key | SHA-256 of content — deduplication key |
| `preview` | `string` | First ~100 chars | Content preview for the list UI |
| `url` | `string` | Full URL with fragment | `[origin]/#[base64url(content)]` — direct link |
| `created_at` | `number` | Unix ms | Client-side timestamp of note creation |

**Storage**:
- Key: `sm_note_list` in `window.localStorage`
- Value: JSON-serialized `NoteListEntry[]`, ordered newest-first
- Maximum: 200 entries (oldest pruned when exceeded)

**Rules**:
- Deleting a `NoteListEntry` removes the note from the visible list only.
  The URL remains valid — it encodes the content directly. There is no server to delete from.
- If the same content is submitted twice (same Base64url → same URL),
  the existing `NoteListEntry` is returned without creating a duplicate
  (deduplication via `hash` key match before inserting).

---

## JavaScript Types

```js
/**
 * @typedef {Object} NoteListEntry
 * @property {string} hash        - SHA-256 hex (64 chars) of content
 * @property {string} preview     - First ~100 characters of content
 * @property {string} url         - Full URL: origin + '/#' + base64url(content)
 * @property {number} created_at  - Unix timestamp ms
 */

/**
 * @typedef {Object} Note
 * @property {string} content     - Raw Markdown text
 * @property {string} url         - Full URL with fragment
 * @property {string} hash        - SHA-256 hex of content
 * @property {number} created_at  - Unix timestamp ms
 */
```

---

## Encoding Pipeline

```text
User types content (raw Markdown)
         │
         ▼
  [Validation]
  ├── Empty? → Reject (FR-008)
  └── > 10,000 chars? → Reject with error
         │
         ▼
  [Encoding]
  ├── toBase64url(content)  → fragment string
  └── sha256hex(content)    → 64-char hash (async, Web Crypto)
         │
         ▼
  [URL construction]
  url = window.location.origin + '/#' + fragment
         │
         ▼
  [Navigation]
  window.location.hash = fragment
  (browser navigates to the note view page)
         │
         ▼
  [localStorage write]
  NoteListEntry { hash, preview, url, created_at }
  Prepended to sm_note_list array (max 200 entries)
```

## Decoding Pipeline (view page)

```text
Browser loads [domain]/#[fragment]
         │
         ▼
  fragment = window.location.hash.slice(1)
         │
         ├── Empty or missing? → Show "Invalid or empty note" (FR-006)
         │
         ▼
  content = fromBase64url(fragment)
         │
         ├── Throws / invalid? → Show "Invalid or empty note" (FR-006)
         │
         ▼
  rendered = DOMPurify.sanitize(marked.parse(content))
         │
         ▼
  previewEl.innerHTML = rendered   ← XSS-safe (FR-005, FR-013)
```

---

## localStorage Schema

```json
// window.localStorage.getItem('sm_note_list')
[
  {
    "hash": "a3f9c2d1e8b740f6a2c1d9e3f5b8a7c4d2e6f1b9a4c7d8e3f5b2a9c1d4e7f8a3",
    "preview": "Diary 11",
    "url": "http://localhost:5500/#RGlhcnkgMTE",
    "created_at": 1741180800000
  }
]
```

- Max 200 elements. If a new entry would exceed the limit, the oldest (last element) is removed before prepending the new one.
- If `sm_note_list` is absent, absent keys return `null` from `getItem`; the app initializes with `[]`.

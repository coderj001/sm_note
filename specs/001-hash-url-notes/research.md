# Research: Hash-URL Note Taking

**Feature**: `001-hash-url-notes`
**Date**: 2026-03-05
**Architecture**: Pure SPA — static HTML + vanilla JS, no backend, no database

---

## Decision 1: Architecture

**Decision**: Pure SPA — static HTML + vanilla JS, no backend server, no database.
Note content is encoded in the URL fragment: `[domain]/#[base64url(utf8(content))]`.

**Rationale**: The user explicitly confirmed SPA-only during clarification. The URL
fragment carries the full note content, so no server lookup is ever needed. Deployable
to any static host (GitHub Pages, Netlify, local `file://`). Zero infrastructure cost.

**Alternatives considered**:

| Option | Why Rejected |
|--------|-------------|
| Node.js + Express + SQLite | User confirmed SPA-only; server adds deployment friction and contradicts spec |
| Next.js/SvelteKit | Framework overhead for a 3-screen static app; bundler required |
| HTMX + backend | Still requires a server; contradicts SPA requirement |

---

## Decision 2: URL Encoding Scheme

**Decision**: Base64url-encode the full note content into the URL fragment:
`[domain]/#[base64url(utf8(content))]`.

**Rationale**: No server means no hash-to-content lookup table. The URL must carry
the content itself. Base64url (RFC 4648 §5) uses URL-safe characters (`A-Z a-z 0-9 - _`)
with no padding `=`, making it safe in URL fragments without percent-encoding.
A 10,000-char note produces a ~13,300-char URL — within all modern browser limits
(Chrome: 2MB, Firefox: no hard limit). Content-addressing property preserved:
identical content → identical Base64url → identical URL.

**Implementation** (vanilla JS, no library):
```js
// UTF-8 → Base64url
function toBase64url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach(b => binary += String.fromCharCode(b));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

// Base64url → UTF-8
function fromBase64url(b64url) {
  const base64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + (4 - base64.length % 4) % 4, '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
```

**Alternatives considered**:

| Option | Why Rejected |
|--------|-------------|
| SHA-256 hash in URL path (server lookup) | Requires server to map hash → content; incompatible with SPA |
| encodeURIComponent | Produces `%XX` sequences; inflates size more than Base64url; ugly |
| Standard Base64 (`+`, `/`) | `+` and `/` require encoding in URL context; Base64url is cleaner |
| LZ-based compression + Base64url | More complex; marginal size benefit under 10k-char limit |

---

## Decision 3: SHA-256 Role

**Decision**: SHA-256 hash is computed **client-side** via the Web Crypto API
(`crypto.subtle.digest`) and used exclusively for localStorage deduplication
(as the `NoteListEntry.hash` key). The hash does NOT appear in the URL.

**Rationale**: The constitution requires content-addressed identity with SHA-256.
In a serverless SPA, the hash cannot be the URL path segment (no server to resolve it).
Instead it serves as a stable, collision-resistant key for local list management.
`crypto.subtle` is available in all modern browsers and Node.js 18+ (for tests).

**Implementation**:
```js
async function sha256hex(content) {
  const buf = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(content)
  );
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}
```

**Alternatives considered**:

| Option | Why Rejected |
|--------|-------------|
| `node:crypto` | Server-side only; this is a browser SPA |
| External SHA-256 library | Unnecessary — `crypto.subtle` is built into all target browsers |
| Truncated hash as localStorage key | Full 64-char hex prevents collision in localStorage; cost is negligible |

---

## Decision 4: Markdown Rendering

**Decision**: `marked` (v17+) for Markdown parsing + `DOMPurify` (v3+) for XSS
sanitization, loaded from CDN via `<script>` tags (UMD builds).

**Rationale**:
- `marked` is the smallest, most actively maintained Markdown parser (~14-16KB gzip),
  with a simple two-call API (`marked.parse()` → `DOMPurify.sanitize()`).
- `DOMPurify` is maintained by a security firm (cure53) and handles XSS vectors
  that Markdown parsers cannot: SVG injection, DOM clobbering, `javascript:` protocol
  in links. FR-013 requires sanitization; DOMPurify is the standard.
- Both have native ESM CDN builds, enabling clean `<script type="module">` usage.
- `showdown` eliminated (abandoned since 2021). `markdown-it` is 2× larger and
  lacks native ESM CDN builds.

**CDN pattern** (pin to specific version):
- `marked`: `https://cdn.jsdelivr.net/npm/marked@{version}/lib/marked.esm.js`
- `DOMPurify`: `https://cdn.jsdelivr.net/npm/dompurify@{version}/dist/purify.es.mjs`

**Alternatives considered**:

| Option | Why Rejected |
|--------|-------------|
| markdown-it | 2× larger; no native ESM CDN build (requires shim) |
| showdown | Abandoned (no releases since 2021, 233 open issues) |
| marked without DOMPurify | Removed its sanitizer in v5; DOMPurify required for XSS safety |
| Custom Markdown parser | Not YAGNI; battle-tested library preferred |

---

## Decision 5: Testing Framework

**Decision**: Node.js built-in `node:test` runner (zero dependencies).

**Rationale**: The project has no build step and no bundler. All test areas
(SHA-256 via `crypto.subtle`, Base64url via `atob`/`btoa`, localStorage stub,
URL fragment parsing via `new URL()`) work natively in Node 20+:
- `crypto.subtle` — available globally since Node 15
- `atob`/`btoa` — available globally since Node 16
- `TextEncoder`/`TextDecoder` — available globally
- `localStorage` — not present in Node; replaced by a 10-line plain-object stub

`node:test` requires zero install, produces TAP/spec output, supports `--watch`
and `--experimental-test-coverage`. Vitest adds ~80MB of Vite/rollup/jsdom
dependencies for no benefit over these four test domains.

**Alternatives considered**:

| Option | Why Rejected |
|--------|-------------|
| Vitest + jsdom | ~80MB deps; jsdom not needed (no real DOM tests); overkill |
| Jest | Babel transforms required for `"type":"module"`; ESM support still fragile |
| Browser-based test runner | Harder to run in CI; Node sufficient for logic-layer tests |

---

## Key Implementation Notes

- URL format: `[domain]/#[base64url(utf8(content))]` — the `#` is the hash fragment
- Empty-content guard: client-only validation (FR-008); note size limit: 10,000 chars
- localStorage key: `sm_note_list`, JSON array of `NoteListEntry`, max 200 entries, newest-first
- "Deletion" means: remove from `sm_note_list`. The URL stays technically valid forever
  (content is encoded in the fragment — no server to delete from).
- XSS: rendered via `DOMPurify.sanitize(marked.parse(content))` → `element.innerHTML`;
  raw content never assigned to `innerHTML` directly.
- `#` fragment is never sent to any server; fully client-side processing.

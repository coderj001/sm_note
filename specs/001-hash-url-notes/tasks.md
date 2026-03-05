# Tasks: Hash-URL Note Taking

**Input**: Design documents from `/specs/001-hash-url-notes/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ui.md ✅, quickstart.md ✅

**Tests**: Included — constitution Principle V and spec.md explicitly require unit tests for all logic
modules. "No hash or encoding logic ships without passing tests."

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Include exact file paths in all descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and directory structure

- [x] T001 Create project directory structure: `src/`, `test/`, `test/helpers/` at repository root
- [x] T002 Create `package.json` with `"type": "module"` and `"scripts": { "test": "node --test test/*.test.js" }` — no app dependencies (marked and DOMPurify loaded via CDN in index.html)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Pure logic modules and their unit tests — MUST be complete before any UI/app work

**⚠️ CRITICAL**: No user story work can begin until this phase is complete. All four modules
(`encoding.js`, `hash.js`, `storage.js`, `router.js`) and their tests must pass `npm test`.

- [x] T003 [P] Implement `src/encoding.js` — export `toBase64url(str)` (UTF-8 → Base64url via `TextEncoder` + `btoa`, replace `+→-`, `/→_`, strip `=`) and `fromBase64url(b64url)` (reverse: re-pad, `atob`, `TextDecoder`); see contracts/ui.md invariants: output matches `/^[A-Za-z0-9_-]+$/`, round-trip `fromBase64url(toBase64url(s)) === s` for any UTF-8 string
- [x] T004 [P] Implement `src/hash.js` — export async `sha256hex(content)` using `crypto.subtle.digest('SHA-256', new TextEncoder().encode(content))`, return 64-char lowercase hex string; see contracts/ui.md invariant: output matches `/^[0-9a-f]{64}$/`
- [x] T005 [P] Create `test/helpers/localStorage.stub.js` — export `createLocalStorageStub()` returning a plain-object mock with `getItem(key)`, `setItem(key, value)`, `removeItem(key)` methods (no persistence; reset between tests by creating a new stub)
- [x] T006 [P] Implement `src/storage.js` — export `getNoteList(store)` (reads `sm_note_list` from given storage, returns `NoteListEntry[]`, treats absent/corrupt JSON as `[]`), `addNote(store, entry)` (deduplicates by `hash`, prepends, prunes oldest when list exceeds 200), `deleteNote(store, hash)` (filters by hash, no-op if missing); accepts storage as parameter for testability; see data-model.md and contracts/ui.md
- [x] T007 [P] Write `test/encoding.test.js` using `node:test` — ASCII round-trip, unicode round-trip (`こんにちは`), emoji round-trip (`🎉`), output matches `/^[A-Za-z0-9_-]+$/` (no `+`, `/`, `=`), `fromBase64url(toBase64url(s)) === s` invariant
- [x] T008 [P] Write `test/hash.test.js` using `node:test` — known vector `sha256hex('abc')` === `'ba7816bf8f01cfea414140de5dae2ec73b00361bbef0469f492c347a7035c77'`, determinism (two calls same input = same output), empty string input, unicode input
- [x] T009 Write `test/storage.test.js` using `node:test` with `createLocalStorageStub()` — `getNoteList` returns `[]` on absent key, `addNote` prepends newest-first, `addNote` deduplicates by hash (no-op on duplicate hash), `deleteNote` removes correct entry, list never exceeds 200 (oldest pruned on add)
- [x] T010 Implement `src/router.js` — export `parseFragment(fragment)` (empty/falsy → `null`, calls `fromBase64url`, wraps in try/catch returning `null` on any error, returns decoded string on success) and `buildFragmentUrl(content)` (returns `window.location.origin + '/#' + toBase64url(content)`); imports `toBase64url`, `fromBase64url` from `src/encoding.js`
- [x] T011 Write `test/router.test.js` using `node:test` — `parseFragment('')` returns `null`, `parseFragment(null)` returns `null`, `parseFragment('RGlhcnkgMTE')` returns `'Diary 11'`, malformed fragment (e.g., `'!!!invalid!!!'`) returns `null` without throwing, `buildFragmentUrl` round-trip with `parseFragment` returns original content

**Checkpoint**: Run `npm test` — all 4 test files must pass before proceeding to user story phases

---

## Phase 3: User Story 1 — Create Note and Get Shareable URL (Priority: P1) 🎯 MVP

**Goal**: User types content, clicks Save, browser navigates to `/#[base64url(content)]`, view page
decodes and renders it as Markdown. Invalid fragments show a clear error. Editor supports three
switchable modes (Edit / Split / Preview).

**Independent Test**: Type `Diary 11`, click Save Note, verify URL becomes `/#RGlhcnkgMTE` (or
similar), open URL in a new tab and verify `Diary 11` is displayed. Navigate to `/#!!!invalid!!!`
and verify "Invalid or empty note" message appears without crashing.

### Implementation for User Story 1

- [x] T012 [US1] Create `index.html` — single-file SPA entry point: `<script type="module">` CDN imports for `marked` (jsdelivr ESM, pinned version) and `DOMPurify` (jsdelivr ESM, pinned version); inline `<script type="module" src="src/app.js">`; editor `<section>` with `<textarea>`, Edit / Split / Preview `<button>` toggle group, Save Note `<button>`, inline error `<span>`; view `<section>` with rendered-content `<div>` (hidden by default); semantic `<main>` and `<header>`
- [x] T013 [US1] Create `src/app.js` — import all four modules (`hash.js`, `encoding.js`, `storage.js`, `router.js`), grab DOM references (textarea, mode buttons, save button, error span, editor section, view section), implement `init()` called on `DOMContentLoaded`, wire `window.addEventListener('hashchange', routeByFragment)`, call `routeByFragment()` on init to handle direct URL load
- [x] T014 [US1] Implement note creation handler in `src/app.js` — Save Note click: trim content, show error and abort if empty (FR-008); show error and abort if `content.length > 10000`; call `toBase64url(content)`, `await sha256hex(content)`, `buildFragmentUrl(content)`, `addNote(localStorage, { hash, preview: content.slice(0, 100), url, created_at: Date.now() })`; set `window.location.hash = toBase64url(content)` to trigger `hashchange`
- [x] T015 [US1] Implement note view rendering in `src/app.js` — `routeByFragment()`: if `window.location.hash` is empty, show editor section, hide view section; otherwise call `parseFragment(window.location.hash.slice(1))`: if `null` display "Invalid or empty note" in view section via `textContent`, else set view section `innerHTML = DOMPurify.sanitize(marked.parse(content))` (FR-005, FR-013); always hide editor section when showing view
- [x] T016 [US1] Implement editor mode toggle in `src/app.js` — click handlers for Edit, Split, Preview buttons: track active mode, update active button class, show/hide textarea and preview pane per mode (Edit: textarea only; Split: textarea + preview side by side; Preview: preview only); in Split and Preview modes add `input` event listener on textarea to update `previewPane.innerHTML = DOMPurify.sanitize(marked.parse(textarea.value))` live (FR-012)

**Checkpoint**: Open `index.html`, create a note, confirm `/#[base64url]` in address bar, open URL in
new tab and verify content displayed. All three editor modes must switch without page reload. Invalid
fragment must show error message without crashing.

---

## Phase 4: User Story 2 — View and Copy URL (Priority: P2)

**Goal**: User on the note view page copies the full hash URL to clipboard with one click and sees
a brief "Copied!" confirmation.

**Independent Test**: Create a note, press "Copy URL" button, paste into any text field, verify the
full URL including `#` fragment is present and correct. Verify "Copied!" appears then resets to
"Copy URL" after ~2 seconds.

### Implementation for User Story 2

- [x] T017 [US2] Add Copy URL button to view section in `index.html` and implement handler in `src/app.js` — button calls `navigator.clipboard.writeText(window.location.href)`, on success sets button `textContent` to `'Copied!'`, reverts to `'Copy URL'` after 2 seconds via `setTimeout`; button is shown whenever view section is visible (FR-009)

**Checkpoint**: Create a note, click Copy URL, paste result, confirm full URL with `#` fragment is
copied. Verify "Copied!" feedback appears and resets.

---

## Phase 5: User Story 3 — Browse and Manage Saved Notes (Priority: P3)

**Goal**: User sees a list of locally saved notes with content previews, can click to navigate to
a note via its hash URL, and can delete entries from the local list.

**Independent Test**: Create three distinct notes, open My Notes list, verify all three appear with
preview text and clickable links. Click one → navigates to its hash URL. Delete one → disappears
from list. Navigate to the deleted note's URL → content still displays (URL remains valid; only
local list entry is removed).

### Implementation for User Story 3

- [x] T018 [US3] Add notes list section to `index.html` — "My Notes" `<button>` in `<header>`, notes list `<section>` with a `<ul>` container (hidden by default), empty-state `<p>` message when list has zero entries
- [x] T019 [US3] Implement `renderNoteList()` in `src/app.js` — call `getNoteList(localStorage)`, for each `NoteListEntry` create a `<li>` with: preview `<span>`, `<a href="{entry.url}">View</a>`, Delete `<button data-hash="{entry.hash}">Delete</button>`; replace `<ul>` `innerHTML` on each render; show empty-state message when list length is 0
- [x] T020 [US3] Implement delete handler in `src/app.js` — event delegation on notes list `<ul>`: on Delete button click read `dataset.hash`, call `deleteNote(localStorage, hash)`, call `renderNoteList()` to re-render in place without page reload (FR-011)
- [x] T021 [US3] Extend routing in `src/app.js` for three-section display — "My Notes" button click: call `renderNoteList()`, show list section, hide editor and view sections; `routeByFragment()` always hides list section when navigating to a note or back to editor root

**Checkpoint**: Create 3 notes, click "My Notes", all 3 appear. Click a note → navigates to it.
Delete a note → disappears from list. Navigate to deleted note's URL → content still shows.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Visual styling, final validation, end-to-end confirmation

- [x] T022 Add CSS `<style>` block to `index.html` — editor section: full-width `<textarea>` with comfortable min-height; split mode: flexbox row with textarea left + preview right (50/50, equal height); preview mode: full-width rendered view, textarea hidden; note view: readable max-width, centered; notes list: clean `<ul>` with hover states; mode toggle buttons: active state indicator; error message styling (red text); responsive layout for narrow viewports (stack split mode columns below ~600px)
- [x] T023 Run `npm test` and confirm all 4 test suites pass with 0 failures — `test/hash.test.js`, `test/encoding.test.js`, `test/storage.test.js`, `test/router.test.js`
- [x] T024 [P] Complete `quickstart.md` validation checklist end-to-end — steps 1–12: app opens, note creation produces `/#base64url` URL, URL is permanent across new tabs, deduplication works, Copy URL works, notes list shows entries, delete removes from list but URL still valid, all three editor modes work, empty submission rejected, >10k char rejected, invalid fragment shows error, `npm test` all green

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 — BLOCKS all user story phases
- **US1 (Phase 3)**: Depends on Phase 2 completion — this is the MVP gate
- **US2 (Phase 4)**: Depends on Phase 3 (view section and app.js skeleton must exist)
- **US3 (Phase 5)**: Depends on Phase 3 (routing scaffolding and storage calls must exist)
- **Polish (Phase 6)**: Depends on all desired user story phases being complete

### User Story Dependencies

- **US1 (P1)**: Unblocked after Phase 2 — no dependency on US2 or US3
- **US2 (P2)**: Requires US1 complete (view section from T012 and app.js from T013 must exist)
- **US3 (P3)**: Requires US1 complete (routing and addNote call from T014 must exist); independent of US2

### Within Phase 2 (Parallel Opportunities)

- **Round 1** — all independent, start together: T003, T004, T005, T006
- **Round 2** — after respective deps: T007 (after T003), T008 (after T004), T009 (after T005+T006), T010 (after T003)
- **Round 3**: T011 (after T010)

### Within Phase 3

- T012 first (defines HTML structure all JS hooks into)
- T013 next (app.js skeleton with DOM references)
- T014 → T015 → T016 sequential (all append logic to app.js)

---

## Parallel Example: Phase 2 (Foundational)

```bash
# Round 1 — all independent, start together:
Task T003: Implement src/encoding.js
Task T004: Implement src/hash.js
Task T005: Create test/helpers/localStorage.stub.js
Task T006: Implement src/storage.js

# Round 2 — after respective dependencies:
Task T007: Write test/encoding.test.js    (after T003)
Task T008: Write test/hash.test.js        (after T004)
Task T009: Write test/storage.test.js     (after T005 + T006)
Task T010: Implement src/router.js        (after T003)

# Round 3:
Task T011: Write test/router.test.js      (after T010)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001–T002)
2. Complete Phase 2: Foundational (T003–T011) — run `npm test`, confirm green
3. Complete Phase 3: User Story 1 (T012–T016)
4. **STOP and VALIDATE**: Run quickstart.md steps 1–4 and 8–11
5. Ship MVP — core hash-URL mechanic is fully functional, no server required

### Incremental Delivery

1. Setup + Foundational → logic layer ready, all unit tests green
2. US1 → create note, get hash URL, view note, editor modes → **MVP deployable**
3. US2 → Copy URL button → frictionless sharing added
4. US3 → My Notes list + delete → returning-user experience added
5. Polish → CSS, full quickstart validation

---

## Notes

- `[P]` tasks operate on different files with no cross-dependencies at that point
- `[Story]` label maps each task to a user story for traceability (US1/US2/US3)
- `app.js` is the only file touched across multiple phases — tasks within each phase are sequential for this file
- Markdown rendering pipeline is always: `DOMPurify.sanitize(marked.parse(content))` → `element.innerHTML`; raw content is NEVER assigned to `innerHTML` directly (FR-013)
- "Deletion" removes entry from `sm_note_list` localStorage only; the hash URL remains permanently valid because content is encoded in the fragment — there is no server to delete from (FR-011)
- Corrupted or absent `sm_note_list` JSON → treat as `[]` (graceful reset, no crash)
- `storage.js` accepts storage as a parameter (not `window.localStorage` hardcoded) to enable unit testing with the localStorage stub
- Commit after each task or checkpoint; branch: `001-hash-url-notes`

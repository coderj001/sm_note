# Feature Specification: Hash-URL Note Taking

**Feature Branch**: `001-hash-url-notes`
**Created**: 2026-03-05
**Status**: Draft
**Input**: User description: "I like to build a SAP note taking app, it will can content i put in the notes it will convert into a hash and put in the url explain note-> Diary 11 url -> example.com/[note hash]"

## Clarifications

### Session 2026-03-05

- Q: SPA vs backend architecture — how should note sharing work without a server? → A: SPA only; note content is Base64url-encoded into the URL fragment (`domain/#[encoded-content]`); no backend, no database, no server process. The URL itself carries the note content.
- Q: Should the SHA-256 hash be displayed to the user on the note view page? → A: No — the URL is the identity; hash is computed internally only for deduplication in localStorage. Not shown in UI.
- Q: After note creation, where does the user land? → A: Redirect to the note view page at `/#[encoded-content]`; user sees content displayed and Copy URL button immediately.
- Q: Should notes support Markdown with a live preview editor? → A: Yes — the editor supports three modes switchable by the user: Edit (textarea only), Vertical/Split (editor left + rendered preview right), and Full Preview (rendered markdown only). Raw Markdown is stored in the URL; rendering is client-side.
- Q: Which editor mode is the default on load? → A: Edit mode (textarea only). User switches to Split or Preview via mode toggle buttons.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create Note and Get Shareable URL (Priority: P1)

A user types or pastes content into the note editor and submits it. The system
hashes the content and immediately displays a unique URL the user can bookmark
or share. Opening that URL later shows the exact note that was saved.

**Why this priority**: This is the entire value proposition. Without note creation
and hash-URL generation, nothing else matters. It is the MVP in one story.

**Independent Test**: Create a note with the text "Diary 11", observe the
generated URL (e.g., `example.com/#[base64url-encoded-content]`), navigate to
that URL in a new tab, and verify the full content of "Diary 11" is displayed.

**Acceptance Scenarios**:

1. **Given** the note editor is open, **When** the user types "Diary 11" and
   submits, **Then** the browser navigates to `/#[base64url(content)]` and
   the note view page displays the content with a Copy URL button.
2. **Given** a valid note URL, **When** the user opens it in a browser,
   **Then** the original note content is displayed verbatim.
3. **Given** two notes with identical content, **When** each is submitted,
   **Then** both produce the same URL (content-addressed deduplication).
4. **Given** a note URL, **When** the content was never saved or has been
   deleted, **Then** the system displays a clear "Note not found" message.

---

### User Story 2 - View and Copy URL (Priority: P2)

After creating a note, a user wants to easily copy the hash URL to share it
via messaging, email, or bookmarks without manually selecting the address bar.

**Why this priority**: The URL is the primary sharing mechanism. A frictionless
copy experience is essential for the app's social utility, but the app remains
functional without it.

**Independent Test**: Create a note, press the "Copy URL" button, paste into
a text field, and verify the full URL is present and correct.

**Acceptance Scenarios**:

1. **Given** a note was just created, **When** the user clicks "Copy URL",
   **Then** the hash URL is copied to the clipboard and a brief confirmation
   is shown.
2. **Given** a note URL is displayed, **When** the user views a note via its
   URL, **Then** the same "Copy URL" action is available on the view page.

---

### User Story 3 - Browse and Manage Saved Notes (Priority: P3)

A user who creates multiple notes wants to see a list of their past notes,
revisit them by clicking, and optionally delete notes they no longer need.

**Why this priority**: Valuable for returning users but not required for the
core hash-URL mechanic. The app delivers value without a note list.

**Independent Test**: Create three notes, open the notes list, verify all three
appear with titles/previews, click one to open it via its hash URL, then delete
one and confirm it disappears from the list.

**Acceptance Scenarios**:

1. **Given** the user has created notes, **When** they open the notes list,
   **Then** each note is shown with a content preview and its hash URL.
2. **Given** the notes list is open, **When** the user clicks a note,
   **Then** they are taken to that note's hash URL page.
3. **Given** the notes list is open, **When** the user deletes a note,
   **Then** it is removed from the list. Note: the URL remains technically
   valid (content is encoded in the fragment); "deletion" is local-list removal only.

---

### Edge Cases

- What happens when the user submits an empty note? The system MUST reject it
  and prompt the user to enter content before saving.
- What happens when two different users submit identical content? They receive
  the same URL (by design — same content = same Base64url encoding = same URL).
- What happens with very large notes? The system MUST enforce a size limit and
  display a clear error; URL length is the practical constraint (see Assumptions).
- What happens if a user navigates to a URL with a malformed or undecodable
  fragment? The system MUST display a clear "Invalid or empty note" message, not crash.
- What happens with special characters, emoji, or non-Latin scripts in content?
  The system MUST encode and decode them correctly without data loss (UTF-8 → Base64url).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST accept Markdown-formatted text as note input. Raw Markdown is stored and encoded into the URL as-is.
- **FR-002**: System MUST generate a deterministic SHA-256 hash from note
  content for local deduplication purposes only. The hash is NOT displayed in the UI.
- **FR-003**: System MUST expose each note at a URL in the format
  `[domain]/#[base64url(content)]` immediately after creation. The URL
  fragment encodes the full note content; no server lookup is required.
- **FR-004**: Note content is encoded in the URL itself — the URL IS the
  durable storage. No server-side database is used.
- **FR-005**: System MUST decode and display the note content as rendered Markdown
  when a user opens a valid note URL (decode URL fragment client-side, render via a
  Markdown library; raw Markdown is never shown on the view page).
- **FR-006**: System MUST display a clear "Invalid or empty note" message
  when the URL fragment is absent, malformed, or undecodable. No server required.
- **FR-007**: Identical content always produces the same Base64url encoding
  and therefore the same URL (natural deduplication; no storage layer needed).
- **FR-008**: System MUST reject empty submissions with a user-visible
  validation message.
- **FR-009**: Users MUST be able to copy the hash URL to their clipboard
  with a single action.
- **FR-010**: System MUST display a list of the user's previously created
  notes, each linking to its hash URL.
- **FR-011**: Users MUST be able to remove a note from their local list
  (localStorage). The note URL remains technically valid since content is
  encoded in the fragment — "deletion" means removal from the local list only.
- **FR-012**: The note editor MUST support three user-switchable view modes via
  toggle buttons. Default on load is **Edit** mode:
  - **Edit** *(default)*: textarea only (raw Markdown input)
  - **Split/Vertical**: editor on the left, rendered Markdown preview on the right
  - **Preview**: full rendered Markdown, no editor visible
- **FR-013**: Markdown rendering MUST sanitize output to prevent XSS (no raw
  HTML execution from note content).

### Assumptions

- **Architecture**: Pure SPA — static HTML + vanilla JS, no backend server,
  no database. Deployable to any static host (GitHub Pages, Netlify, local file).
- **Storage mechanism**: Note content is encoded in the URL fragment
  (`#[base64url(utf8(content)))]`). No server-side storage exists.
  localStorage stores only the note list (hash + preview + url reference).
- Notes are written in Markdown. The editor renders Markdown live (client-side).
  Raw Markdown is stored in the URL fragment; rendered HTML is never stored.
- No account/login required. The note list (FR-010) is local to the browser.
- No note title field — content is the note. Preview = first ~100 characters.
- Note size limit: 10,000 characters. Base64url encoding inflates size by ~33%;
  a 10k-char note produces a ~13k-char URL, safe for all modern browsers and
  static hosts. Notes exceeding 10,000 chars MUST be rejected with a clear error.
- `better-sqlite3` is NOT used (requires Node.js). No SQLite dependency.

### Key Entities

- **Note (in-URL)**: The note exists as encoded content in the URL fragment.
  Attributes: content (text), hash (SHA-256 hex, computed client-side for display),
  url (the full fragment URL), created_at (timestamp recorded locally).
- **NoteListEntry (localStorage)**: Browser-local reference. Attributes: hash,
  preview (first ~100 chars), url (full fragment URL), created_at.
- **NoteList**: Ordered collection of NoteListEntries in localStorage key
  `sm_note_list`, newest-first, max 200 entries.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can create a note and have a shareable hash URL in hand
  within 5 seconds of submitting.
- **SC-002**: A hash URL, when opened, displays the correct note content 100%
  of the time (zero incorrect content served).
- **SC-003**: Identical note content submitted twice always produces the same
  URL (deterministic hashing verified across 100 test cases).
- **SC-004**: 90% of first-time users successfully create a note and copy its
  URL without needing instructions.
- **SC-005**: The "Invalid or empty note" page is shown for all malformed or
  undecodable URL fragments — no unhandled errors visible to users.
- **SC-006**: Notes containing unicode, emoji, and non-Latin scripts are stored
  and retrieved without content corruption.

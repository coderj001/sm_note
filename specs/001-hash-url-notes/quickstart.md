# Quickstart: Hash-URL Note Taking

**Feature**: `001-hash-url-notes`
**Date**: 2026-03-05
**Architecture**: Pure SPA — open `index.html` in a browser or serve from any static host.

This guide validates that the implementation works end-to-end. Run each step
in order after completing all tasks in `tasks.md`.

---

## Prerequisites

- A modern browser (Chrome 90+, Firefox 90+, Safari 15+)
- Optional: a static file server for local dev (e.g., VS Code Live Server,
  `npx serve`, or Python `http.server`)
- For tests: Node.js 20+ installed

---

## Step 1: Open the app

**Option A — Static file server (recommended)**:
```bash
npx serve .
# Opens at http://localhost:3000 (or similar)
```

**Option B — VS Code Live Server**: Right-click `index.html` → "Open with Live Server"

**Option C — Direct file** (limited: clipboard API requires HTTPS or localhost):
```
Open index.html directly in browser via file:// URL
```

**Expected**: The note editor opens with a textarea and mode toggle buttons
(Edit / Split / Preview). Default mode is **Edit**.

---

## Step 2: Create a note

1. Type `Diary 11` in the textarea.
2. Click **Save Note**.
3. **Expected**: Browser navigates to `/#RGlhcnkgMTE` (or similar Base64url).
4. The note view page shows `Diary 11` rendered as Markdown and a **Copy URL** button.

---

## Step 3: Verify the URL is permanent

1. Copy the full URL from the address bar (e.g., `http://localhost:3000/#RGlhcnkgMTE`).
2. Open a new browser tab and paste the URL.
3. **Expected**: The same content `Diary 11` is displayed — no server request needed.

---

## Step 4: Verify deduplication

1. Navigate back to `http://localhost:3000/` (or `index.html`).
2. Type `Diary 11` again and click **Save Note**.
3. **Expected**: You are redirected to the **same URL** (same content → same Base64url
   → same fragment). The existing `NoteListEntry` in localStorage is reused; no duplicate.

---

## Step 5: Copy the URL

1. On the note view page, click **Copy URL**.
2. **Expected**: A brief confirmation (e.g., "Copied!") appears next to the button.
3. Paste into a text field and verify the full URL with `#` fragment is present.

---

## Step 6: Browse the note list

1. Click **My Notes** (or navigate to the notes list section).
2. **Expected**: The `Diary 11` note appears with a preview and a link to its URL.

---

## Step 7: Delete a note from the list

1. On the notes list, click **Delete** next to `Diary 11`.
2. **Expected**: The entry disappears from the list.
3. Navigate to the original hash URL.
4. **Expected**: The note **still displays** — because the content is encoded in
   the URL fragment, not stored on any server. Deletion only removes the local list entry.

---

## Step 8: Try the editor modes

1. Open the editor (create or navigate to `index.html`).
2. Type some Markdown: `# Hello\n**Bold text**`
3. Click **Split** mode toggle.
4. **Expected**: Left side shows the raw Markdown textarea; right side shows rendered HTML.
5. Click **Preview** mode toggle.
6. **Expected**: Only the rendered Markdown is visible; textarea is hidden.
7. Click **Edit** mode toggle.
8. **Expected**: Returns to textarea-only; original content preserved.

---

## Step 9: Edge case — empty submission

1. Clear the textarea and click **Save Note**.
2. **Expected**: An inline error message appears ("Content cannot be empty").
   No navigation occurs.

---

## Step 10: Edge case — note size limit

1. Paste 10,001+ characters into the textarea and click **Save Note**.
2. **Expected**: An inline error message appears about the size limit.
   No navigation occurs.

---

## Step 11: Edge case — invalid fragment

1. Navigate to `/#!!!notvalidbase64!!!` in the browser.
2. **Expected**: The app shows a clear "Invalid or empty note" message — no crash,
   no blank page.

---

## Step 12: Run automated tests

```bash
npm test
# Expected: All tests pass
#   test/hash.test.js      — SHA-256 generation (known vectors, determinism, edge cases)
#   test/encoding.test.js  — Base64url round-trips (ASCII, unicode, emoji)
#   test/storage.test.js   — localStorage CRUD (add, deduplicate, delete, max 200)
#   test/router.test.js    — Fragment parsing (valid, empty, malformed)
```

---

## Validation Checklist

- [ ] App opens from `index.html` without a server
- [ ] Note creation produces a `/#[base64url]` URL in the address bar
- [ ] Hash URL displays correct note content without any server request
- [ ] Identical content produces the identical URL (deterministic encoding)
- [ ] Copy URL button copies the full URL with fragment
- [ ] Notes list shows created notes with previews
- [ ] Deleted note is removed from list; URL still displays content
- [ ] All three editor modes (Edit / Split / Preview) work correctly
- [ ] Empty submission is rejected with a user-visible message
- [ ] Content > 10,000 chars is rejected with a user-visible message
- [ ] Invalid fragment URL shows "Invalid or empty note"
- [ ] Unicode, emoji, and non-Latin scripts encode and decode without corruption
- [ ] All automated tests pass

# sm-note

A minimal, privacy-first note-taking SPA. Write a note, get a shareable URL — no account, no server, no database.

## How it works

Note content is Base64url-encoded directly into the URL fragment:

```
https://your-domain.com/#[base64url(utf8(content))]
```

The URL **is** the note. Anyone with the link can read it. No backend required.

- Same content → same URL (content-addressed, deterministic)
- The `#` fragment is never sent to any server
- Notes persist locally in `localStorage` for your browsing history

## Features

- **Markdown editor** with three switchable modes: Edit / Split / Preview
- **One-click copy** of the shareable note URL
- **Local note list** — browse and revisit previously created notes
- **XSS-safe rendering** via `marked` + `DOMPurify` (CDN, no install)
- **10,000-character limit** with live counter
- **Dark mode** support (system preference + manual toggle)

## Tech stack

| Layer | Technology |
|---|---|
| Language | Vanilla JavaScript (ES2020+, ESM) |
| Markdown | [`marked`](https://marked.js.org/) v15+ (CDN) |
| Sanitization | [`DOMPurify`](https://github.com/cure53/DOMPurify) v3+ (CDN) |
| Storage | `localStorage` (note list) + URL fragment (note content) |
| Hashing | Web Crypto API — SHA-256 (deduplication key) |
| Tests | Node.js built-in `node:test` (Node 20+) |
| Linting | ESLint 9 |
| Deployment | Render (static site) |

No build step. No bundler. No framework. Source is the deployed artifact.

## Project structure

```
index.html          # Single-page app entry point
src/
├── app.js          # Main init: routing, editor, mode toggle, note save
├── hash.js         # sha256hex(content) → Promise<string>
├── encoding.js     # toBase64url / fromBase64url
├── storage.js      # getNoteList / addNote / deleteNote (localStorage)
└── router.js       # parseFragment / buildFragmentUrl
test/
├── helpers/
│   └── localStorage.stub.js
├── hash.test.js
├── encoding.test.js
├── storage.test.js
└── router.test.js
```

## Getting started

No installation needed to run the app — open `index.html` in a browser.

For development (linting and tests):

```bash
npm install        # installs ESLint only
npm test           # runs all unit tests via node:test
npm run lint       # lint src/
```

## Deployment

The app is deployed as a static site on [Render](https://render.com) via `render.yaml`. Any static host works (GitHub Pages, Netlify, Cloudflare Pages, or even `file://`).

```bash
# No build step required — publish directory is the repo root
```

## Privacy

- Note content lives in the URL fragment. The `#` part is **never** sent to any server by the browser.
- The local note list (`localStorage`) stays in your browser only.
- No analytics, no tracking, no accounts.

## License

MIT

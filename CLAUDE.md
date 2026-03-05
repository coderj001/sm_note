1. Make sure commit in small chunk or break in features
2. Make sure not give co-author
3. Use `git` or `gh` cli - for git and github operation

## Active Technologies
- TypeScript 5.x, Node.js 20 LTS + Express 4.x, better-sqlite3 9.x, tsx (dev) (001-hash-url-notes)
- SQLite (single file via better-sqlite3, server-side) + localStorage (client-side note list) (001-hash-url-notes)
- Vanilla JavaScript (ES2020+), no TypeScript, no transpiler + `marked` v17+ (CDN), `DOMPurify` v3+ (CDN) — no npm installs for app code (001-hash-url-notes)
- `localStorage` (client-side note list); URL fragment (note content) — no server storage (001-hash-url-notes)
- Node.js 20 LTS, Vanilla JavaScript (ES2020, ESM) + Express 4.x (server), better-sqlite3 9.x (available but notes are client-side), `marked` + `DOMPurify` (CDN, client) (001-deploy-cicd)
- Client-side (localStorage + URL fragment); server filesystem is ephemeral-safe for current architecture (001-deploy-cicd)

## Recent Changes
- 001-hash-url-notes: Added TypeScript 5.x, Node.js 20 LTS + Express 4.x, better-sqlite3 9.x, tsx (dev)

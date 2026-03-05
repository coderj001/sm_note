# Tasks: Free Deployment & CI/CD Setup

**Input**: Design documents from `/specs/001-deploy-cicd/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, quickstart.md ✅

**Tests**: Not explicitly requested in spec. Test tasks omitted.

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish linting baseline that the CI gate (US2) will depend on.

- [x] T001 Add ESLint config file `eslint.config.js` at repo root (flat config, ES2022 + Node + browser globals)
- [x] T002 Add `"lint": "eslint src/"` script to `package.json` (also added `eslint@^9` + `globals@^15` devDependencies)
- [x] T003 ~~Add `"start": "node src/app.js"` script~~ N/A — static site; Render Static Sites need no start command

**Checkpoint**: `npm run lint` and `npm start` both work locally before proceeding.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Hosting configuration that US1, US2, and US3 all build on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T004 Create `render.yaml` at repo root using Render Blueprint format — `type: static`, `name: sm-note`, `staticPublishPath: .`, empty `buildCommand` (app is a static site, no Node.js server)
- [x] T005 [P] Create `.github/workflows/` directory at repo root

**Checkpoint**: `render.yaml` is valid YAML and `.github/workflows/` directory exists.

---

## Phase 3: User Story 1 — Zero-Cost Public Deployment (Priority: P1) 🎯 MVP

**Goal**: App is reachable at a public Render URL at $0/month by following a documented guide.

**Independent Test**: Create a Render Web Service from the repo using only `render.yaml` and the guide in `docs/deployment.md`. Visit the live URL, create a note, retrieve it via hash URL — no credit card, no charge.

### Implementation for User Story 1

- [x] T006 [US1] Create `docs/deployment.md` — Render Static Site account setup, connecting GitHub repo, first deploy steps
- [x] T007 [US1] Add environment variable reference table to `docs/deployment.md` — static app has none; table notes future server-side vars go in Render dashboard
- [x] T008 [US1] Add rollback section to `docs/deployment.md` — Render dashboard Events tab → Rollback button + API command
- [x] T009 [US1] Add free-tier limits table to `docs/deployment.md` — Render Static Sites: $0, 100 GB bandwidth, 500 build min/month, no cold starts

**Checkpoint**: A developer new to the project can deploy from scratch using only `docs/deployment.md` and `render.yaml`. App is live at `https://sm-note.onrender.com`.

---

## Phase 4: User Story 2 — Automated CI/CD on Code Push (Priority: P2)

**Goal**: Every push to main triggers tests + lint, then auto-deploys to Render only if all checks pass.

**Independent Test**: Push a commit with a deliberate syntax error to main — CI fails, GitHub Actions shows red, no Render deploy is triggered. Push a clean commit — CI passes, Render deploys, app is updated within 5 minutes.

### Implementation for User Story 2

- [x] T010 [US2] Create `.github/workflows/deploy.yml` — `ci` job: triggers on all branches/PRs, runs `npm ci`, `npm test`, `npm run lint`
- [x] T011 [US2] Add `deploy` job to `.github/workflows/deploy.yml` — `needs: ci`, main-branch only, uses `johnmyqin/render-deploy-action@v1` with `wait-for-deployment: true`
- [x] T012 [US2] GitHub secrets setup documented in `docs/deployment.md` Step 2 — API key path, Service ID path, secrets table

**Checkpoint**: Push to main with passing tests → GitHub Actions deploy job triggers → Render shows new deploy → app reflects the change. Push with failing test → deploy job is skipped, red CI status shown.

---

## Phase 5: User Story 3 — Deployment Health Visibility (Priority: P3)

**Goal**: Developer can confirm deploy success/failure and identify the cause in under 2 minutes from the GitHub Actions tab — no Render dashboard login required.

**Independent Test**: After a push to main, check the GitHub Actions run. A successful deploy shows a green `deploy` job with the Render service URL in the logs. A failed deploy shows a red `deploy` job with the HTTP error code from the Render API response.

### Implementation for User Story 3

- [x] T013 [US3] `deploy` job echoes live URL (`https://sm-note.onrender.com`) as final step after `render-deploy-action` completes
- [x] T014 [US3] "Checking Deployment Status" section in `docs/deployment.md` — green/red job meanings, common Render error states table (401, 404, blank page)

**Checkpoint**: GitHub Actions tab clearly shows green/red per run, with the live URL logged on success and a descriptive error logged on failure.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final validation and documentation completeness.

- [x] T015 [P] Verified `docs/deployment.md` matches `render.yaml` (static type, root publish dir) and `deploy.yml` (secrets names, action version)
- [x] T016 [P] Badge skipped — no `README.md` exists in the repository
- [x] T017 `npm run lint` ✅ (0 errors) and `npm test` ✅ (32 pass, 0 fail)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup (T001–T003) — blocks all user stories
- **US1 (Phase 3)**: Depends on Foundational (T004–T005) — can start after Phase 2
- **US2 (Phase 4)**: Depends on Foundational + US1 (T004, T005, T006) — workflow references secrets doc
- **US3 (Phase 5)**: Depends on US2 (T010, T011) — adds steps to existing workflow
- **Polish (Phase 6)**: Depends on US1–US3 completion

### User Story Dependencies

- **US1 (P1)**: Depends only on Foundational phase — independently deployable
- **US2 (P2)**: Depends on US1 (references `docs/deployment.md` for secrets section); workflow itself is independent
- **US3 (P3)**: Depends on US2 workflow file existing (T010, T011)

### Within Each User Story

- T006 → T007 → T008 → T009 (doc sections build on each other)
- T010 → T011 (deploy job depends on ci job existing)
- T010 → T011 → T012 (secrets doc references the workflow)
- T013 depends on T010 + T011 (modifies existing workflow)

### Parallel Opportunities

- T001, T002, T003 (Phase 1) — all different files, run in parallel
- T004, T005 (Phase 2) — different files, run in parallel
- T006, T007, T008, T009 (US1 docs) — sequential (same file)
- T015, T016 (Polish) — different files, run in parallel

---

## Parallel Example: User Story 1

```bash
# Phase 1 — run all in parallel (different files):
Task T001: "Add ESLint config file eslint.config.js at repo root"
Task T002: "Add lint script to package.json"
Task T003: "Add start script to package.json"

# Phase 2 — run in parallel:
Task T004: "Create render.yaml at repo root"
Task T005: "Create .github/workflows/ directory"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001–T003)
2. Complete Phase 2: Foundational (T004–T005)
3. Complete Phase 3: US1 (T006–T009)
4. **STOP and VALIDATE**: Follow `docs/deployment.md` to deploy manually — confirm app is live at Render URL at $0 cost
5. Ship US1 as MVP

### Incremental Delivery

1. **Setup + Foundational** → Repo ready for hosting and CI
2. **US1** → Deployment guide + Render config → Manual deploy works → **MVP!**
3. **US2** → GitHub Actions CI/CD → Auto-deploy on push → **No manual deploys needed**
4. **US3** → Health visibility → Deploy status in Actions tab → **Full observability**
5. **Polish** → Docs validated, badge added

### Single Developer Sequence

P1 → P2 → P3 in order (each story builds on previous docs/config).

---

## Notes

- No test tasks generated (not requested in spec)
- `render.yaml` enables Render Blueprint deploys (IaC) — avoids manual dashboard clicks for future environments
- ESLint setup (T001–T002) is the only new dev dependency introduced; all other tasks are config files
- `docs/deployment.md` is the primary deliverable for US1; `specs/001-deploy-cicd/quickstart.md` is the source material
- The `render-deploy-action` (`johnmyqin/render-deploy-action@v1`) handles deploy trigger, status polling, and failure detection — no raw curl needed
- `render.yaml` (Render Blueprint) allows the service to be recreated from code without clicking through the dashboard
- Commit strategy: one commit per phase checkpoint (per CLAUDE.md guideline)

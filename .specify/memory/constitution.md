<!--
  SYNC IMPACT REPORT
  ==================
  Version change: [TEMPLATE] → 1.0.0
  Modified principles: All placeholders → concrete definitions (first ratification)
  Added sections:
    - Core Principles (I–V)
    - Security & Privacy Requirements
    - Development Workflow
    - Governance
  Removed sections: None (template comments stripped)
  Templates requiring updates:
    - .specify/templates/plan-template.md ✅ Constitution Check gates now defined
    - .specify/templates/spec-template.md ✅ Aligned with content-addressed URL requirement
    - .specify/templates/tasks-template.md ✅ Task categories reflect hashing + privacy principles
    - .specify/templates/constitution-template.md ✅ Source template unchanged (read-only reference)
  Deferred TODOs: None
-->

# SM Note Constitution

## Core Principles

### I. Content-Addressed URLs

Every note MUST be identified exclusively by a deterministic hash of its content.
The public URL format MUST follow `[domain]/[hash]` — no sequential IDs, slugs, or
user-visible database keys. The hashing algorithm MUST be collision-resistant
(SHA-256 or stronger) and applied consistently across all environments.

**Rationale**: Decouples identity from storage order; makes URLs self-verifying
and shareable without exposing enumerable sequences.

### II. Simplicity First

The UI MUST prioritize distraction-free writing. New features MUST NOT be added
unless they directly serve the core note-creation or note-retrieval flow. YAGNI
(You Aren't Gonna Need It) applies: every added abstraction or screen MUST be
justified by a concrete user need present in the current spec.

**Rationale**: Note-taking apps fail when they become too complex. Keeping the
surface minimal ensures the hash-URL mechanic remains the distinguishing feature,
not a footnote.

### III. Privacy by Design

URLs MUST NOT expose user identity, sequential counters, or metadata that allows
enumeration of notes. The content hash IS the only public identifier. No PII
(name, email, timestamp) MUST appear in generated URLs. Server-side storage of
notes MUST treat the hash as the primary key, not an auto-increment ID.

**Rationale**: Content-addressed storage is naturally private — only someone
with the hash can locate a note. The implementation MUST preserve this property
and not introduce back-doors via guessable identifiers.

### IV. Data Integrity

The system MUST guarantee that the hash embedded in a URL always matches the
canonical content stored at that hash. If content changes after initial
publication, a new hash MUST be generated and a new URL issued; the old URL
MUST remain valid and point to the original content (immutable addressing).
Stale or missing content MUST return a clear 404 — never silently serve
wrong content.

**Rationale**: The entire trust model rests on hash–content fidelity. A mismatch
would undermine the core value proposition.

### V. Test-Driven Quality

Hash generation logic MUST have unit tests covering: known input → expected
output, edge cases (empty content, unicode, max-length), and algorithm
consistency across restarts. URL routing MUST be integration-tested end-to-end.
No hash or routing logic ships without passing tests.

**Rationale**: Because the URL is derived from content, any regression in hashing
silently breaks all existing shared links. Tests are the safety net.

## Security & Privacy Requirements

- The hash algorithm MUST be SHA-256 (full 64-char hex) or a well-reviewed
  truncation scheme (minimum 32 chars) documented in the implementation plan.
- All user-supplied note content MUST be sanitized before rendering to prevent
  XSS. Hashing happens on raw content; rendering uses escaped output.
- Hash collisions MUST be handled: if two distinct contents produce the same
  hash (astronomically unlikely with SHA-256 but architecturally planned),
  the system MUST log a collision alert and reject the second write.
- HTTPS MUST be enforced in production. Plain HTTP redirects to HTTPS.
- No analytics or tracking identifiers MUST be embedded in note URLs.

## Development Workflow

- Features are built incrementally, prioritized by the user stories in each
  `spec.md`. P1 stories MUST reach a shippable state before P2 work begins.
- The MVP is: create a note → get a hash-based URL → open URL → read note.
  Everything else is enhancement.
- PRs MUST include: updated tests, passing CI, and a Constitution Check
  confirming no principle is violated.
- Complexity violations (e.g., adding a database ORM before a simple key-value
  store is proven insufficient) MUST be justified in the plan's Complexity
  Tracking table before implementation.
- Direct commits to `main` are prohibited; all changes go through reviewed PRs.

## Governance

This constitution supersedes all conflicting practices, README guidelines, or
ad-hoc decisions. Amendments require:

1. A written proposal referencing the affected principle(s).
2. Rationale explaining why the current wording is insufficient.
3. A migration plan if existing features are impacted.
4. Version bump per semantic versioning policy:
   - **MAJOR**: Principle removed, renamed, or governance rules fundamentally changed.
   - **MINOR**: New principle or section added; material expansion of existing guidance.
   - **PATCH**: Clarifications, wording fixes, non-semantic refinements.

All PRs and spec reviews MUST include a Constitution Check confirming compliance
with Principles I–V before merge. The `.specify/templates/plan-template.md`
Constitution Check gate enforces this at the planning stage.

**Version**: 1.0.0 | **Ratified**: 2026-03-05 | **Last Amended**: 2026-03-05

# ASVF 2.0 — Full Hardening & Product Expansion

**Branch:** `asvf-2.0/full-hardening`  
**Base:** `main`  
**Scope:** Full (P0 reliability, P1 quality engineering, P2 business intelligence)  
**Regression tests:** Required  
**Release policy:** No direct commits to `main`; changes land through reviewable pull requests.

## Objectives
1. Make export eligibility deterministic and fail-closed.
2. Make project persistence durable, observable, and recoverable.
3. Ensure SVG sanitization and validation are safe and standards-aware.
4. Make backup/restore and package export verifiable.
5. Establish CI and regression coverage for critical workflows.
6. Add metadata intelligence and stock-business analytics after reliability gates pass.

## Workstreams

### Sprint 1 — Critical reliability (P0)
- [x] Create isolated feature branch from `main`.
- [x] Add a pure export-gate policy with fail-closed behavior and regression tests.
- [x] Integrate the central export gate into SVG and ZIP download actions and UI state.
- [x] Make similarity scan errors explicit; never translate an unavailable scan into a clean result.
- [x] Correct starter project provenance and human-approval defaults.
- [x] Require actual SHA-256 implementation; remove non-cryptographic fallback.
- [x] Await IndexedDB project transaction completion and surface dual-store write failures.
- [ ] Expand regression coverage for storage transaction failures and similarity-scan failure states.

### Sprint 2 — Quality engineering (P1)
- [ ] Add SVG adversarial fixtures (CSS, namespaces, nested references, malformed XML, encoding).
- [ ] Recompute SVG statistics after destructive edits instead of patching counters.
- [ ] Add full backup/restore round-trip tests for projects, templates, rejections, and metrics.
- [x] Validate backup envelope, project shape, duplicate IDs, rejection history, metrics, file size, and per-slot SVG size before restore.
- [x] Guard restore after SVG sanitization so an empty valid-project set cannot replace the active workspace.
- [ ] Validate exported SVG, QC report, metadata, CSV, and ZIP as one package.
- [x] Add CI workflow for install, lint, tests, and production build.
- [ ] Confirm CI after resolving Vite 8 / esbuild peer dependency mismatch (first run failed at dependency installation).

### Sprint 3 — Production intelligence (P2)
- [ ] Metadata quality and keyword relevance scoring.
- [ ] Duplicate/cannibalization diagnostics with explainable signals.
- [ ] Niche-level production and moderation analytics.
- [ ] Acceptance/rejection tracking and action-plan feedback loop.
- [ ] Dashboard for throughput, quality, and revenue metrics.

## Definition of done
- All regression tests pass.
- TypeScript lint and production build pass.
- No export path bypasses the central gate.
- A failed/unavailable validation blocks export with a clear reason.
- Storage writes resolve only after transaction completion.
- Restore rejects malformed or unsafe packages without partial mutation.
- No change is merged to `main` without review and explicit approval.

## Known architectural constraints
- Preserve the existing React + TypeScript + Vite architecture.
- Keep IndexedDB as the primary local store during this hardening cycle.
- Avoid introducing a backend or cloud sync until local data integrity is proven.
- Treat Adobe Stock acceptance as an external moderation outcome, never as something local QC can guarantee.

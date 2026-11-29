# Asynchronous Media Evidence Implementation

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_13c`
- **Task Type:** `implementation`
- **Priority:** P2
- **Target Branch/Range:** main
- **Depends on:** `08d` mandatory rows PROCEED, `11`
- **Parallel track:** D
- **Finding coverage:** `EIR-ARCH-08`
- **Owner Intent / Done-when:** media descriptors and only spike-approved extraction stages append idempotent evidence without blocking webhook or duplicating alerts
- **Allowed production change:** intelligence media modules/persistence/lifecycle/config, narrow payload adapter, focused tests

## 2) Objective and Business Context

Preserve image/video/GIF provenance and asynchronously extract useful text/entities while keeping modality conflicts explicit.

## 3) Investigation Findings Matrix

| Finding | Required behavior |
| --- | --- |
| Working set drops media | Evidence references persist outside hot row |
| OCR addresses can be wrong | Deterministic chain/pair verification required |
| Heavy stages threaten latency | Async bounded scheduler, no webhook wait |

## 4) Codebase Anchors

- `playground/out/media_evidence_spike/verdict.json` — hypothesis verdicts (live-sourced)
- `playground/out/media_evidence_spike/live_enrichment_results.json` — 3/3 live fixture results (accuracy=1.0)
- `Resources/prompts/event_intelligence_replacement/08d_spike_artifact_reference.md` — locked architecture, model catalog, regression corpus
- `src/degenscope_v2/trading/models.py`, `social/twitterfetcher_adapter.py`
- `src/degenscope_v2/intelligence/` evidence/coordinator modules
- `src/degenscope_v2/intelligence/interpretation/entity_extractor.py` — prompt `09` already validates text CAs via `TokenIdentity.from_address`; OCR CAs in `13c` must reuse the same authority (08d), not a parallel validator
- `src/degenscope_v2/core/lifecycle.py`, `web/main.py`

## 5) Scope Contract

**In:** descriptor identity/status; approved OCR/ASR/visual stages; separate anchor/quote/reply/OCR/ASR/frame evidence; versioned idempotency `(tweet_id, media_id, extractor_version)`; bounded queue/retry; conflict state; coordinator revision hook; deterministic `media_fingerprint` (URL-normalized hash and/or bytes hash when fetched) written into the prompt-`13b` coordination consumer (`coordination_media_similarity_*` snapshots / independence update).

**Out:** non-PROCEED stages, binary blob archive, face/vocal emotion, scalar sentiment, hot-path blocking, private media, or unverified OCR token alerts.

## 6) Behavior Contract

1. Inbound observation persists descriptor before scheduling.
2. Each stage records pending/success/unavailable/failed and timestamps/version.
3. OCR/ASR-derived identities require deterministic validation and market association.
4. Conflicting modalities produce `modality_conflict` and arm/abstain requirements, never averaged sentiment.
5. Restart/replay cannot duplicate extraction facts or alert decisions.
6. Queue saturation degrades media only; token hot path and webhook remain healthy.
7. On successful media fetch/descriptor persistence, compute `media_fingerprint` and call the coordination service media-update API so text+media near-duplicates reduce independence only (attention preserved).

## 7) Spike Contract

Implement only prompt `08d` PROCEED stages and exact limits. HOLD stages remain explicit unavailable capabilities, not TODO calls. Never import spike code.

**Rule:** Consume `08d_spike_artifact_reference.md` before writing any media module. Do not re-derive:
- Model selection (vision: `meta-llama/llama-4-scout-17b-16e-instruct`)
- Vision prompt schema (`ocr_tickers`, `ocr_addresses`, `product_collision`, `brand_consistent`, `matched_cashtag` are all mandatory fields)
- Entity fusion order (text-layer first, vision second, merged before registry lookup)
- Media URL extraction order (photos → `mediaDetails[0].media_url_https`; videos → video thumbnail JPEG `mediaDetails[0].media_url_https`; fallback to `quoted_tweet.mediaDetails`)
- Regression corpus tweet IDs (`2076025979492028858`, `2075951140672286755`, `2075949469200187884`, `1993707894051946837`)

**ASR / Audio Transcript Analysis stage:** EXCLUDED (decommissioned to protect latency and eliminate video downloads). Video is processed using thumbnail vision OCR only. All other stages are PROCEED.

## 8) Implementation Rules

- One lifecycle-owned scheduler/client per external extractor; bounded transport limits/timeouts; preserve cancellation.
- Secrets in typed config; no raw URLs/auth payloads in logs.
- SQLite authority; optional Redis queue/dedupe must be replayable.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_media.py tests/test_intelligence_dual_lane.py tests/test_event_coordinator.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Cover stage states, CA validation, conflicts, retry exhaustion, cancellation, restart idempotency, queue saturation, and no webhook wait/duplicate alert.

## 10) Acceptance Evidence Contract

Report adopted spike rows, resource owners, limits, failure semantics, tests/gates, redaction, and unsupported stages.

## 11) Deliverables

- Media evidence scheduler/adapters/store and focused tests.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Descriptor provenance / idempotency | `EvidenceRef` with SHA-256 `media_identity`; `MediaExtractionStatus.PENDING → AVAILABLE` | Live: 4 real CDN payloads, no duplicates | None |
| Vision OCR: product collision | `product_collision` guard in vision prompt; `suppression_kind=content_exclusion` | Live: Jupiter DCA thumbnail → ABSTAIN ✓ | None |
| Vision OCR: brand confirmation | `brand_consistent` + `matched_cashtag` + `ocr_tickers` fields; full tweet context passed | Live: NUTHOUSE meme → `brand_consistent=True`, `ALERT_NOW` ✓ | None |
| Vision OCR: tracker/alert images | `ocr_tickers` normalises mixed-case ticker from whale-alert screenshot | Live: ANSEM `ocr_tickers=["ANSEM"]` from `"ANSem"` OCR text ✓ | None |
| Entity fusion (text-layer primary) | Two-layer: text → candidate cashtags; vision → `ocr_tickers` + `brand_consistent` + `ocr_addresses`; merged | Live: all 4 cases; text-layer cashtag sufficient alone | None |
| ASR transcript value | `whisper-large-v3-turbo` | **EXCLUDED (decommissioned):** bypassed entirely to protect latency and eliminate MP4 CDN downloads | None |
| Async isolation | Observation persists before any media fetch; media stages run in background | Architecture enforced; scheduling benchmark in `media_scheduling_profile.json` | Live concurrency soak at `19` |
| CA validation before alert | OCR-derived CAs are candidates; validated via TokenIdentity; supports EVM (lowercase), Solana (case-sensitive), TON (EQ/UQ, base64url) | Live: EVM format check on CHOG sign CA (invalid format caught length=41, fail-closed) | None |
| No GPU / no easyocr | `pillow 12.3.0` + Groq vision; `easyocr` excluded | Confirmed: `easyocr` add killed — 4 GB CUDA pull-in | None |

## 13) Mandatory Claim Verification Gate

Re-open media spike verdict, live payload fields, lifecycle owners, and installed dependencies. Confirm each promoted stage is PROCEED and URLs are safe to retain. Record drift in `03_discrepancy_log.md`; do not expand stage scope.

## 14) Prompt 13b Coordination Handoff (consume)

Prompt `13b` landed the coordination consumer API — **do not recompute text fingerprints or independence in the media lane.**

| Landed surface | Path / contract |
| --- | --- |
| Media update API | `CoordinationEvidenceService.apply_media_fingerprint(observation_id=..., media_fingerprint=..., decision_id=...)` in `src/degenscope_v2/intelligence/coordination/service.py` |
| Lifecycle owner | Construct `CoordinationEvidenceService` beside media scheduler in `web/main.py` (same pattern as narrative/coordination bridge block when `coordination_enabled`) |
| Persistence | Table `intelligence_coordination_observations`; join key `coordination_observation_id` + `observation_id` |
| Ledger snapshot | `coordination_media_similarity` via `build_feature_snapshots` — upgrades from `UNAVAILABLE` when fingerprint is written |
| Package import | Import service from `degenscope_v2.intelligence.coordination.service` (package `__init__` is leaf-only to avoid repository import cycles) |
| Suppression | `coordination_suppression_enabled` remains `false`; media similarity adjusts independence metadata only until prompt `20` |

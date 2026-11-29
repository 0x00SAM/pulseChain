# Typed Event Contracts and Persistence Foundation

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_06`
- **Task Type:** `implementation`
- **Priority:** P0
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_01`, `event_intelligence_replacement_04` with required verdict rows PROCEED
- **Parallel track:** none
- **Finding coverage:** `EIR-ARCH-03`, plan todo `event-contracts`
- **Owner Intent / Done-when:** provider-neutral typed observations/events/decisions persist through SQLite and replay safely
- **Allowed production change:** `src/degenscope_v2/intelligence/`, persistence schema/migrations/store, narrow adapters, focused tests

## 2) Objective and Business Context

Create the additive domain and durability seam before orchestration. Provider payloads remain boundary inputs; SQLite owns durable facts and Redis may only accelerate claims/active-event lookup.

## 3) Investigation Findings Matrix

| Finding | Current state | Required state |
| --- | --- | --- |
| `EIR-ARCH-03` | No intelligence package or four-outcome decision type | Strict typed contracts |
| `EIR-ARCH-02` | Working-set projection drops context | Raw/evidence boundary preserves complete inbound payload once |
| `EIR-GATE-08` | Redis claim is fail-open | Durable observation survives Redis outage |

## 4) Codebase Anchors

- `src/degenscope_v2/contracts/identity.py` — `TokenIdentity`
- `src/degenscope_v2/persistence/models.py` — evidence/value patterns
- `src/degenscope_v2/persistence/store.py` — lifecycle, retry, `transactional()`
- `src/degenscope_v2/persistence/schema.sql`, `persistence/migrations/`
- `src/degenscope_v2/social/twitterfetcher_adapter.py` — current normalization
- `src/degenscope_v2/web/routes/twitterfetcher.py`
- Artifacts: `playground/out/event_intelligence_replay/corpus_manifest.json`, `baseline_decisions.json`, `01_spike_artifact_reference.md`, `playground/out/twitter_dual_lane_spike/verdict.json`, `capability_matrix.json`, `04_spike_artifact_reference.md`

## 5) Scope Contract

**In:** `SocialObservation`, `MarketObservation`, `EntityMention`, `TokenCandidate`, `EvidenceRef`, role assessment shells, `MarketAssessment`, `DecisionScores`, `LatencyAttribution`, `IntelligenceEvent`, `AlertDecision`; additive observation/evidence/event/revision/association/decision tables and repository methods.

**Out:** semantic scoring, Role S/N calls, live alert cutover, deleting working-set tables, external/vector DBs, or widening hot rows with unbounded blobs.

## 6) Behavior Contract

1. Contracts use strict Pydantic/dataclass typing, UTC timestamps, closed enums, stable versions, and explicit unknown/unavailable/failed states.
2. Observations preserve source/occurred/received/available timestamps and provider payload reference/hash.
3. Event revisions are append-safe/idempotent; decision records include four outcomes, score vector, reasons, policy suppressions, top counterfactual, and latency buckets.
4. Multi-statement writes use `PersistenceStore.transactional()`; no network await occurs while transaction ownership is held.
5. Redis failure cannot lose or fabricate durable facts.

## 7) Spike Contract

- Consume only PROCEED rows from prompt `04`; direct-fast-alert HOLD does not block schema work.
- If schema/transaction assumptions differ from live code, stop and run a bounded SQLite spike before changing pragmas or ownership.
- Never import `playground.tests` from production.

## 8) Implementation Rules

- Absolute `degenscope_v2.*` imports, complete typing, structured logs, migrations compatible with fresh and upgraded DBs.
- Reuse existing `RawProviderEvent`, `NormalizedEvent`, `EvidenceRecord`, and identity patterns where semantically compatible; do not duplicate them under new names without an explicit adapter rationale.
- Register no new client/session in this slice.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_contracts.py tests/test_intelligence_persistence.py tests/test_scopesocial_twitterfetcher_adapter.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Required tests: model validation, idempotent revision append, rollback, restart/replay, migration upgrade/fresh DB, Redis outage, and unknown-state preservation.

## 10) Acceptance Evidence Contract

Follow `AGENTS.md` and prompt template §8 fallback recorded in `03_discrepancy_log.md`. Report files, migration ids, test/gate outputs, skipped checks, and schema ownership. No secret/raw sensitive payload in logs or fixtures.

## 11) Deliverables

- Typed package foundation and SQLite repositories/migrations.
- Focused tests and concise public-contract docstrings.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Typed provider-neutral contracts | `degenscope_v2.intelligence` | model tests + mypy | scoring owned by `09` |
| SQLite authority | schema/store methods | restart/rollback/Redis tests | ledger expansion `07` |
| Dual-lane revision support | observation revision contract | order/idempotency tests | route wiring `10` |

## 13) Mandatory Claim Verification Gate

Before editing, re-open all anchors and spike artifacts; verify existing model/table names, latest migration id, store signatures, and whether equivalent contracts landed. If reality differs, stop, update `03_discrepancy_log.md`, and adjust only within this prompt’s scope. Ignore unrelated dirty changes unless they overlap an edited file.

## 14) Prompt 01 Spike Consumer Contract

Map `SocialObservation` / `AlertDecision` enums to corpus `expected_outcome` values in `corpus_manifest.json` (`abstain`, `alert_now`, `arm_for_market`, etc.). Use `baseline_decisions.json` as sample persisted decision rows when designing schema. Do not re-fetch gate fixtures. Handoff: `01_spike_artifact_reference.md`.

## 15) Prompt 04 Spike Consumer Contract

**Do not re-open TwitterFetcher docs/source for field lists or re-measure dual-lane lag.** Consume `04_spike_artifact_reference.md` and:

- `playground/out/twitter_dual_lane_spike/capability_matrix.json` — provisional vs complete field presence; `payload_cases` for revision shapes
- `playground/out/twitter_dual_lane_spike/verdict.json` → `downstream_rows["06"]` — required PROCEED rows; `direct_fast_alert_safe` remains HOLD
- `playground/out/twitter_dual_lane_spike/merge_replay.json` — material hash fields (`text`, `text_complete`, `tweet_kind`, `quoted_tweet_id`, `name_stems`, `cas`, `cashtags`) and earliest-receive preservation

Contract implications for this slice: observation revisions must represent partial `tweet_detected` and complete `new_tweet` without assuming kind on the fast lane; persist earliest receive + material fingerprint; do **not** encode fast-lane `alert_now` as a default outcome. Route wiring of loser re-eval is owned by prompt `10`.

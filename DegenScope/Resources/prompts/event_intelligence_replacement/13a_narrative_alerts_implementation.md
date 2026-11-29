# Narrative Events and Role N Implementation

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_13a`
- **Task Type:** `implementation`
- **Priority:** P1
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_08c` PROCEED rows, `event_intelligence_replacement_11`, `event_intelligence_replacement_12`
- **Parallel track:** D
- **Finding coverage:** `EIR-ARCH-07`, plan todo `narrative-alerts`
- **Owner Intent / Done-when:** replayable narrative events and independent Role N feed watch state or approved narrative alerts off the token hot path
- **Allowed production change:** intelligence narrative modules/persistence/config, bounded catalyst/meta-cluster adapters, focused tests

## 2) Objective and Business Context

Form narratives from semantic themes, time decay, novelty, independent authors, and low-cap token associations. Lexical similarity only proposes membership.

## 3) Investigation Findings Matrix

| Finding | Production implication |
| --- | --- |
| Role N off hot path | Async compact cluster digest only |
| Tokenless narrative | Watch state unless spike explicitly approves alert |
| Existing market clusters | Evidence producers; do not duplicate eligibility |
| Restart/replay | Stable event identity, inheritance, forgetting |

## 4) Codebase Anchors

- `playground/out/narrative_intelligence_spike/`
- `src/degenscope_v2/catalyst/`, existing `meta_mcap_cluster` paths
- `src/degenscope_v2/intelligence/` event/evidence contracts
- `src/degenscope_v2/intelligence/interpretation/` — prompt `09` token hot path; Role N must stay **off** this path (async digest only)
- `src/degenscope_v2/contracts/entity_graph.py` — stable-id pattern only

## 5) Scope Contract

**In:** selected streaming algorithm; narrative event lifecycle; lexical/semantic score separation; novelty/velocity/distinct-source features; Role N; token associations; catalyst/meta-mcap evidence adapters; watch/decision integration.

**Out:** alert formatter/product enum (prompt `14`), unbounded history, hot-path Role N, dormant graph writer revival, or token identity from cluster similarity.

## 6) Behavior Contract

1. Stable narrative ids and revisions replay identically after restart.
2. Near duplicates contribute attention but reduced independent support.
3. Token association requires explicit identity/lineage/market evidence.
4. Role N uses frozen prompt/schema/version and bounded digest from spike.
5. Only spike-approved narrative alert conditions produce an alert decision; others remain watch state.
6. Narrative scheduling cannot affect token-alert SLO.

## 7) Spike Contract

Adopt only `08c` PROCEED algorithm, Role N, and alert rows. HOLD alert row means implement narrative/watch persistence fully but do not enable `NARRATIVE_EMERGENCE`.

## 8) Implementation Rules

- Use canonical `meta_mcap_cluster`; legacy config names may remain documented mappings.
- Keep heavy refinement async, lifecycle-owned, cancel-safe.
- Persist model/cluster versions and missingness; no external vector/graph authority.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_narratives.py tests/test_event_coordinator.py tests/test_catalyst_corroboration_regression.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Cover stable ids/restart, merge/split/forget, lexical homonym rejection, duplicates, Role N failure, tokenless state, associated token, and hot-path isolation.

## 10) Acceptance Evidence Contract

Report adopted verdict rows, cluster version/parameters, alert-vs-watch posture, commands, and known fragmentation/merge risks.

## 11) Deliverables

- Narrative event service, Role N adapter, persistence, and tests.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Narrative lifecycle | service/store | replay/restart tests | product alert `14` |
| Role N independent | async adapter | failure/token tests | calibration later |
| Existing market evidence | adapters | catalyst regression | none |

## 13) Mandatory Claim Verification Gate

Re-open spike artifacts and current catalyst/meta-cluster consumers before editing. Confirm no equivalent live narrative owner and no stale dormant writer is active. Record drift in `03_discrepancy_log.md`; never promote a HOLD alert row.

## 14) Prompt 12 Market-First Handoff (consume)

Prompt `12` landed market-first re-eval (`EventCoordinator.evaluate_market_observation` + `MarketBridgeService`). Narrative work must:

- Treat market-confirmed membership as **evidence** from active events / market observations — do not invent a second market→tweet ranker; reuse `CandidatePolicy` / ledger outcomes.
- Keep Role N **off** the token hot path; market-bridge Role B top-K remains token-event only.
- Do not enqueue narrative Telegram from evaluation mode; product delivery remains prompt `14` / cutover `20`.
- Parallel substrate F3/reverse still exists until `21` — narrative must not depend on deleting those callbacks.

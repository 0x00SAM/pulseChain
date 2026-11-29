# Social Coordination and Evidence-Independence Implementation

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_13b`
- **Task Type:** `implementation`
- **Priority:** P1
- **Target Branch/Range:** main
- **Depends on:** `02`, `07`, `11`
- **Parallel track:** D
- **Finding coverage:** plan coordination evidence contract
- **Owner Intent / Done-when:** point-in-time coordination primitives adjust evidence independence without asserting bot/paid/malicious intent
- **Allowed production change:** intelligence coordination modules/persistence/config, bounded candidate/narrative integration, focused tests

## 2) Objective and Business Context

Separate attention/velocity from independent corroboration. Copied propagation may be important market attention but must not count as multiple independent confirmations.

## 3) Investigation Findings Matrix

| Finding | Required behavior |
| --- | --- |
| External research lacks calibrated thresholds | Metadata-first, no suppression gate |
| Major assets/chain tokens are normal context | Never coordination/author penalties by themselves |
| On-chain wallet clusters differ from social coordination | Separate evidence planes |

## 4) Codebase Anchors

- `Resources/prompts/external/grok_ct_coordination_research.md`
- `playground/out/event_intelligence_reference_review/pattern_matrix.json`
- `src/degenscope_v2/social/working_set_ingest.py`, `models.py`
- `src/degenscope_v2/intelligence/` ledger/coordinator/narrative modules
- Existing market `meta_mcap_cluster` and risk metrics — evidence only

## 5) Scope Contract

**In:** normalized text fingerprint; duplicate ratio; CA/cashtag burst windows; distinct authors; original/quote/reply composition; earliest-source rank; quote-star concentration; observable classes `organic|raid|scraper|high_reach_sync|unknown`; async richer topology placeholders with explicit unavailable state.

**Out:** suppression threshold, paid/bot/rug verdict, author blacklist, on-chain cluster relabel, media similarity before `13c`, or graph DB.

## 6) Behavior Contract

1. Features are computed from data available at cutoff and versioned.
2. Duplicate evidence reduces only independence contribution; preserves attention/velocity and earliest-source attribution.
3. BTC/ETH/SOL/BNB/TON/GRAM mentions do not lower coordination/author scores.
4. Observable class includes confidence/reasons; unsupported intent remains unknown.
5. No Telegram eligibility changes until a later labeled organic-control calibration proves lift.

## 7) Spike Contract

No numeric suppression threshold is permitted. Reference code may inform algorithms only after prompt `02` license/SHA verification. A future gating spike is required before changing metadata-only posture.

## 8) Implementation Rules

- SQLite stores coordination observations; Redis may accelerate bounded windows with SQLite-reconstructable truth.
- Use low-cardinality metrics; no author/address labels.
- Keep cheap primitives bounded; richer joins async.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_coordination.py tests/test_intelligence_narratives.py tests/test_event_coordinator.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Cover duplicate/independent sources, earliest attribution, major-asset context, cutoff leakage, Redis outage/restart, unknown class, and no eligibility suppression.

## 10) Acceptance Evidence Contract

Report feature formulas/versions, persistence/outage semantics, reference patterns adapted, commands, and explicit metadata-only guarantee.

## 11) Deliverables

- Coordination evidence service/store and integration tests.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Independence features | `coordination/*` + migration 039 + repo CRUD | `tests/test_intelligence_coordination.py` | calibrated gating → `18`/`19`/`20` |
| No intent invention | closed classes + `classify_observable` | unknown/major-asset tests | none |
| No major-asset penalty | `filter_non_major_subjects` + classify guard | regression tests | none |
| Shared 13a fingerprint | `coordination/fingerprints.py` imported by narrative | narrative independence tests | none |
| Metadata-only suppression | `coordination_suppression_enabled: false`; coordinator ignores flag | config + coordinator contract | enable → `20` after `19` GO |
| Media similarity | schema + `apply_media_fingerprint` API | media API test | compute → `13c` |
| Outcomes / cohorts / gate | consumer APIs + placeholders | snapshot + list-by-subject tests | join → `15`; cohorts → `16*`; gate → `18` |

## 13) Mandatory Claim Verification Gate

Re-open live working-set fields, reference matrix, ledger schema, and any current copy/coordination logic. Confirm terminology and consumers. Record mismatches in `03_discrepancy_log.md`; do not copy external thresholds.

## 14) Prompt 13a Narrative Handoff (reuse)

Prompt `13a` already ships a **process-local near-duplicate fingerprint** (`text` normalize → hash) that reduces `independence_weight` on narrative clusters and rebuilds counts on hydrate.

| Reuse | Do not duplicate |
| --- | --- |
| Stable normalized-text fingerprint concept and “attention preserved / independence reduced” semantics | A second narrative-only independence counter that diverges from coordination features |
| Restart-safe rebuild from persisted cluster memberships (`text_fingerprint` in member extras) | Replacing Role N / narrative watch gating with coordination suppression |
| `tests/test_intelligence_narratives.py` independence + hydrate rebuild cases | Calibrated Telegram/eligibility gates (still out of scope) |

Integrate coordination fingerprints so narrative + token-event consumers share one versioned feature surface where practical; keep metadata-only posture until a later organic-control spike.

# TASK TITLE: Tiered Attention Viewer Gate and Organic Fast-Path

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_13d`
- **Task Type:** `implementation`
- **Priority:** `P1`
- **Depends on:** `13a` (config keys); `13c` (exit rule — ship together per F8); `11d` (viewer gate first-class — non-regression)
- **Parallel track:** `C`
- **Finding coverage:** `F4`, `F8`, `SOAK-JUL5-002`, `SOAK-JUL5-003`, `SOAK-JUL5-007`
- **Owner Intent / Done-when:** `should_enqueue_pump_attention_light` applies config-driven tiers (organic qualify → qualify → quality_watch floor → default floor); organic fast-path promotes `organic_qualify + viewers ≥ threshold` and is only active alongside the `13c` exit rule.
- **Allowed production change:** `src/degenscope_v2/pumpfun/alert_payload.py`, `src/degenscope_v2/pumpfun/worker.py`, focused tests. Other files only when required.

## 2) Objective and Business Context

The blunt viewer floor is a weak predictor: floor 6→50 moves +30m win only 32.1%→43.2% while dropping ~44% of mints; flow/organic discriminate better (F4). So the viewer gate is a **modest precision lever** (default 21, quality_watch 10) with organic qualify as the real discriminator. Recall without a fast exit backfires because top misses are fast pump-and-rug (F8) — therefore the organic fast-path must ship with `13c`. Candidate implementation exists in the working tree — verify against this contract.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Viewer floor weak | `deep_winrate/`, `gate_pareto_simulation.json` | repo-verified |
| Organic/flow better | plan F4 | repo-verified |
| Fast-path needs fast-exit | plan F8 | repo-verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `src/degenscope_v2/pumpfun/alert_payload.py` — `should_enqueue_pump_attention_light` (~L118), `has_organic_qualify` (~L89), `has_quality_watch` (~L95)
- `src/degenscope_v2/pumpfun/worker.py` — `_attention_enqueue_thresholds()` helper; gate call in `process_observations` (~L1174); organic fast-path promotion (~L1179–1204); `attention_organic_fastpath` log; both attention enqueue call sites
- **Config keys:** `min_viewers_default`, `min_viewers_quality_watch`, `organic_qualify_min_viewers`, `organic_fastpath_enabled`, `organic_fastpath_min_viewers`
- **Log events:** `attention_viewer_gate_pass|fail`, `attention_organic_fastpath` (low-cardinality)
- `tests/test_pumpfun_bounded_delivery_triggers.py`

## 5) Scope Contract

### In Scope

- Tiered decision order in `should_enqueue_pump_attention_light`: organic qualify (optional min viewers) → explicit `qualify` → `quality_watch` at `min_viewers_quality_watch` → default `min_viewers_default`; return a distinct low-cardinality reason on each fail
- Thread config thresholds via `_attention_enqueue_thresholds()` at **both** worker attention call sites
- Organic fast-path: promote `organic_fastpath_enabled and organic_qualify and viewers >= organic_fastpath_min_viewers` (with `no_op`/`material_update` promotion semantics as in the branch); log `attention_organic_fastpath`
- Preserve `11d` first-class gate (not behind Argus `no_op`) and existing budgets/mcap floors

### Out of Scope

- Exit guidance copy (`13c`) — but fast-path must not ship without it
- Direct-lane gate (`13b`); caps (`13e`)

### Non-Goals

- Do not invent a second viewer threshold; reuse `13a` keys
- Do not fire attention without live viewer evidence
- Do not promote organic fast-path when `13c` exit rule is disabled in the same rollout

## 6) Behavior Contract

### Change 1: Tiered gate

- **Current:** tiered function present in working tree
- **Required:** deterministic tier order and reasons exactly as scope; defaults preserve pre-soak floor (6/6) so schema default is a no-op until `config.yaml` sets 21/10

### Change 2: Organic fast-path

- **Current:** promotion branch present
- **Required:** gated by `organic_fastpath_enabled`; promotes only with organic qualify + viewer threshold; observable via `attention_organic_fastpath`; disabled by default

## 7) Implementation Rules

- Follow `AGENTS.md`; keep threshold plumbing in the `_attention_enqueue_thresholds()` helper (single source)
- Low-cardinality log fields; truncate mint

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'pumpfun_bounded or attention or viewer or organic' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "should_enqueue_pump_attention_light|organic_fastpath|_attention_enqueue_thresholds" src/degenscope_v2/pumpfun/
```

**Task-specific assertions:**

- quality_watch decision + viewers 10..20 → enqueue; <10 → `viewer_below_quality_watch_floor`
- no tier + viewers 21 → enqueue; 6..20 → `viewer_count_below_enqueue_threshold`
- organic qualify + viewers ≥ `organic_fastpath_min_viewers` + enabled → promoted + `attention_organic_fastpath`
- fast-path disabled → no promotion; `11d` first-class gate intact

## 9) Acceptance Evidence Contract

Follow `05_general_verification_and_evidence_contract.md` and `AGENTS.md` gate.

1. Tiered gate config-driven with distinct reasons
2. Organic fast-path gated + observable, off by default
3. `11d` non-regression; budgets/mcap floors preserved
4. Mandatory Python gates pass

## 10) Deliverables

- alert_payload/worker changes; focused tests
- Chat: tier decision matrix; fast-path promotion sample

## 11) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Tiered gate | `alert_payload.py` | pytest + rg | — |
| Organic fast-path | `worker.py` | pytest | ships with `13c` |
| Both call sites wired | `worker.py` | rg + pytest | — |

## 12) Mandatory Claim Verification Gate

Re-open `should_enqueue_pump_attention_light`, `_attention_enqueue_thresholds`, and the fast-path branch before editing. Confirm both attention call sites use the config thresholds and that the fast-path is disabled by default. If the fast-path can promote without the `13c` exit rule enabled, flag the rollout coupling in `03_discrepancy_log.md`.

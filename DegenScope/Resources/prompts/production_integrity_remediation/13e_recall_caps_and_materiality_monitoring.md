# TASK TITLE: Recall-Driven Caps, quality_confirmed Verify, and Materiality Suppress Monitoring

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_13e`
- **Task Type:** `implementation`
- **Priority:** `P1` (T5) / `P2` (T6) / `P3` (T7)
- **Depends on:** `13a` (config keys)
- **Parallel track:** `D`
- **Finding coverage:** `F6` (caps), `SOAK-JUL5-006` (quality_confirmed), `F5` (materiality monitor-only)
- **Owner Intent / Done-when:** `PUMP_ATTENTION` cap is set from the recall target (3/900s, not tighter); `quality_confirmed:suppress` provably does not block delivery for viewers≥21 (regression test); materiality stays monitor-only — 60s cooldown kept, per-mint suppress-count logging added, no PnL bypass.
- **Allowed production change:** `config/config.yaml` (`pumpfun.intelligence.argus_delivery.budgets`), `src/degenscope_v2/pumpfun/{worker.py,repository.py,signals.py}`, focused tests. Other files only when required.

## 2) Objective and Business Context

At ~8 alerts/hr the delivery cap is the binding recall constraint; the pre-existing 2/900s was tighter than the soak's 4/900s and contradicts the ≥50% recall goal (F6) — set it from recall (3/900s), do not tighten. The materiality cap added $0.00 and its flagship mint was flat at every horizon (F5) — keep it monitor-only. `quality_confirmed:suppress` must not veto strong viewer cohorts (SOAK-JUL5-006). Candidate implementation exists in the working tree — verify.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Cap binds recall | plan F6; `config.yaml` budgets | repo-verified |
| Materiality no PnL | plan F5; `mat_bypass` $0.00 | repo-verified |
| quality_confirmed cohort | `suppression_outcome_matrix.json` (46 mints @ 30.4%) | repo-verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `config/config.yaml` — `pumpfun.intelligence.argus_delivery.budgets`; `PUMP_ATTENTION` row `cap_per_window: 3`, `window_seconds: 900` (~L916–920); `PUMP_ATTENTION_ANALYZER` 1/900 (~L924)
- `src/degenscope_v2/pumpfun/repository.py` — `count_materiality_suppressions` (~L659; reads `pump_alert_materiality_decisions`)
- `src/degenscope_v2/pumpfun/worker.py` — materiality suppress logging vs `materiality_suppress_log_threshold`; 60s `material_update_cooldown_seconds`
- `src/degenscope_v2/pumpfun/signals.py` — `quality_confirmed` policy (must not hard-suppress viewers≥21 delivery)
- **Config keys:** `materiality_suppress_log_threshold`, `material_update_cooldown_seconds`
- `tests/test_pumpfun_bounded_delivery_triggers.py`, `tests/test_pumpfun_candidate_lifecycle.py`

## 5) Scope Contract

### In Scope

- **T5:** confirm `PUMP_ATTENTION` cap = 3/900s (recall-driven); document rationale in a config comment; do not lower
- **T6:** regression test proving `quality_confirmed:suppress` does not block a viewers≥21 attention enqueue; bounded read of the enqueue + Argus plan path
- **T7:** keep 60s cooldown; emit a per-mint suppress-count log (via `count_materiality_suppressions`) when suppressions for a mint exceed `materiality_suppress_log_threshold`; monitoring only

### Out of Scope

- Tiered gate / fast-path (`13d`); direct lane (`13b`); exit copy (`13c`)
- Any materiality bypass that changes delivery eligibility

### Non-Goals

- Do not tighten `PUMP_ATTENTION` below 3/900s
- Do not convert monitoring into a delivery bypass
- Do not remove the 60s cooldown (8% win cohort is correct filtering, F5)

## 6) Behavior Contract

### Change 1: Recall-driven cap (T5)

- **Current:** `PUMP_ATTENTION` 3/900s in working tree
- **Required:** value = 3/900s with a comment tying it to the recall target; loader parses; no separate hardcoded cap path

### Change 2: quality_confirmed non-block (T6)

- **Current:** gate is first-class (`11d`)
- **Required:** test asserts a `quality_confirmed:suppress` decision + viewers≥21 still enqueues attention; no new suppression path introduced

### Change 3: Materiality monitoring (T7)

- **Current:** `count_materiality_suppressions` present; threshold key present
- **Required:** structured log (low-cardinality: truncated mint, reason_code, count) when count exceeds threshold; no effect on delivery decision

## 7) Implementation Rules

- Follow `AGENTS.md`; `PersistenceStore` for the count query; no ad hoc `aiosqlite`
- Low-cardinality metric/log fields; no address-level labels

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'pumpfun_bounded or pumpfun_candidate or materiality or quality_confirmed' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "PUMP_ATTENTION|materiality_suppress_log_threshold|count_materiality_suppressions" config/config.yaml src/degenscope_v2/pumpfun/
```

**Task-specific assertions:**

- `PUMP_ATTENTION` budget resolves to cap 3, window 900s
- `quality_confirmed:suppress` + viewers≥21 → attention still enqueues
- suppress count over threshold → monitoring log; delivery decision unchanged

## 9) Acceptance Evidence Contract

Follow `05_general_verification_and_evidence_contract.md` and `AGENTS.md` gate.

1. Cap recall-driven (3/900s), documented, not tightened
2. quality_confirmed non-block proven by regression test
3. Materiality monitor-only; cooldown intact
4. Mandatory Python gates pass

## 10) Deliverables

- config.yaml comment + worker/repository/signals verification; focused tests
- Chat: cap rationale; suppress-log sample; quality_confirmed test result

## 11) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Recall-driven cap | `config.yaml` | budget resolve test | recall retune → future soak |
| quality_confirmed non-block | `signals.py`/`worker.py` | regression test | — |
| Materiality monitoring | `worker.py`/`repository.py` | pytest + rg | — |

## 12) Mandatory Claim Verification Gate

Re-open the `PUMP_ATTENTION` budget row, `count_materiality_suppressions`, and the `quality_confirmed` policy before editing. Confirm no materiality path alters delivery eligibility and the cap is not below 3/900s. If any suppress path can block viewers≥21, treat as a defect; record in `03_discrepancy_log.md`.

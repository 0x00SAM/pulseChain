# TASK TITLE: Post-Alert Horizon Telemetry and Bags Mcap Replay Join

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_10i`
- **Task Type:** `implementation`
- **Priority:** `P2`
- **Depends on:** `09a_redis_sqlite_hot_path_and_coordinator_fanout_pressure.md`; **`10f` accepted (verifier 40, 2026-07-04, D73)** — exit pairing and pending dedupe are stable; do not reopen formatter/dedupe; **`10g` accepted (verifier 40, 2026-07-04, D71)** — operator-body hygiene / AlertViewModel seam live; do not reopen internal-ref stripping; `10c` accepted; **`10e` direct-lane flow wiring accepted (verifier 40, 2026-07-03)** — live soak proof remains this prompt's Change 4
- **Parallel track:** `none`
- **Finding coverage:** `§P.7` open unknowns, `REM-INT-02`
- **Owner Intent / Done-when:** exit polling writes horizon results that can be replay-scored, Bags SOCIAL_LEAD replay has a nonzero mcap join or a documented blocker, and the Pump bounded-delivery soak proves live `PUMP_*` sends plus velocity/flow population after `10c`/`10e` land
- **Allowed production change:** `src/degenscope_v2/scopedex/copycat_meta_worker.py`, `src/degenscope_v2/persistence/store.py`, `playground/tests/alert_performance_analysis.py`, `playground/tests/pumpfun_bounded_delivery_soak_analysis.py`, tests, sanitized artifacts

## 2) Objective and Business Context

The audit says the exit lane is stable enough to measure, but the current telemetry still stops short of replayable horizon results and Bags mcap joins. This prompt fills the measurement gap so later performance claims are evidence-backed instead of inferred from a short soak window.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Horizon results missing | §O.4 and §P.7 say `horizon_results_json` is still unpopulated | verified |
| Bags replay join gap | §O.3 and §P.7 say Bags SOCIAL_LEAD has 0/12 snapshot join | verified |
| Polling pressure | §P.6 says exit polling touches `list_tracking_outcomes` and snapshot reads repeatedly | verified |
| Exit lane stable prerequisite | §P.8 says `10f` should be stable before this prompt starts; **`10f` accepted (verifier 40, 2026-07-04, D73)** | verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `pyproject.toml`
- `.cursor/rules/project-rules-and-memories.md`
- `src/degenscope_v2/scopedex/copycat_meta_worker.py` - exit polling and horizon writes (live path)
- `src/degenscope_v2/persistence/store.py` - snapshot / outcome reads
- `playground/tests/alert_performance_analysis.py`
- `playground/out/alert_performance_analysis/alert_performance_analysis.json`
- `playground/out/scope_signal_remediation/missed_winners_price_mcap_analysis.md`
- `config/config.yaml` - `copycat_meta.exit_*` polling cadence / legacy keys

## 5) Scope Contract

### In Scope

- Populate horizon results during exit polling
- Preserve the exit-vs-peak replay path for delivered Telegram exits
- Add Bags mcap baseline joins for SOCIAL_LEAD replay analysis
- Keep the work bounded so P0 prompt chains are not blocked
- **Inherited from `10c`/`10e` (must land here):** re-run `playground/tests/pumpfun_bounded_delivery_soak_analysis.py` against a post-deploy soak DB and prove (or record an exact blocker for) live `alerts_sent.trigger` values in `PUMP_*`, non-zero `viewer_velocity` complete rows, and non-empty `pump_flow_windows` after `10e` wiring

### Out of Scope

- Reopening `10f` formatter or dedupe work
- Re-implementing the flow-parser cursor wiring (owned by `10e`)
- Changing trader policy or exit thresholds
- Redis authority changes
- Long-horizon +4h/+24h performance claims

### Non-Goals

- Do not make the analysis script claim a join that the schema cannot support
- Do not block P0 work on this telemetry gap
- Do not invent missing market history

## 6) Behavior Contract

### Change 1: Exit horizon write

- **Current:** exit polling records scheduled horizons but not the realized horizon result set
- **Required:** the polling path writes replayable horizon results for delivered exit rows
- **Pattern reference:** `copycat_meta_worker.py` exit polling seam and §O.4
- **Integration:** persistence store, outcome analytics, `alert_performance_analysis.py`

### Change 2: Bags mcap replay join

- **Current:** Bags SOCIAL_LEAD replay has 0/12 snapshot join in the analysis window
- **Required:** add the join path needed for a nonzero replay result or record the exact blocker if the schema still cannot support it
- **Pattern reference:** §O.3 and `playground/tests/alert_performance_analysis.py`
- **Integration:** `market_snapshots`, Bags SOCIAL_LEAD rows, performance analysis output

### Change 3: Measured, not inferred

- **Current:** some claims remain unknown-needs-spike because the horizon data is missing
- **Required:** analysis artifacts explicitly separate measured replay from unknown / blocked cases
- **Pattern reference:** §P.7 unknowns and §P.5 performance guidance

### Change 4: Pump bounded-delivery live soak proof (inherited from `10c`/`10e`)

- **Current:** historical soak DB predates `10c`/`10e`; unit tests prove velocity history and `PUMP_*` enqueue, but live `alerts_sent` and `pump_flow_windows` may still be empty
- **Required:** refresh `playground/out/pumpfun_bounded_delivery_activation/post_fix_replay.json` (and analysis report) from a post-deploy soak; assert `viewer_velocity` complete rate > 0, at least one `alerts_sent` row with a `PUMP_*` trigger (or exact config/runtime blocker), and `pump_flow_windows` > 0 after `10e` wiring (or exact blocker naming the missing cursor/parser path)
- **Pattern reference:** `playground/tests/pumpfun_bounded_delivery_soak_analysis.py`, `10c` enablement checklist, `10e` Change 4
- **Integration:** operator readiness for redeploy; final remediation `06` closure

## 7) Spike Contract

- **No new spike required:** use the existing performance analysis script and replay artifacts
- **HOLD:** if a join path still cannot be expressed without inventing schema behavior, record the blocker and keep the telemetry gap open

## 8) Implementation Rules

- Keep the P2 telemetry work isolated from P0 remediation
- Preserve SQLite authority and the existing store boundary
- Use low-cardinality logging and artifact outputs
- Do not widen the analysis script into a new product surface
- Use `degenscope_v2` absolute imports only

## 9) Verification Plan

```bash
poetry run python playground/tests/alert_performance_analysis.py
poetry run pytest tests/ -k 'copycat_meta or performance or replay' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Post-task verifier: `Resources/prompts/modern_degenscope_prompt_pack/41_post_task_verification_10h_10i_docs_telemetry_gate.md`.

**Task-specific assertions:**

- exit-vs-peak slippage is computable for delivered Telegram exits
- Bags SOCIAL_LEAD analysis joins at least one snapshot row or logs an explicit blocker
- the performance artifact remains under `playground/out/alert_performance_analysis/`
- post-deploy Pump soak shows `PUMP_*` sends, velocity complete rows, and flow windows (or exact blockers)

## 10) Acceptance Evidence Contract

1. Horizon results are written during exit polling
2. Exit-vs-peak replay becomes computable from the artifact set
3. Bags SOCIAL_LEAD replay join is nonzero or an explicit blocker is recorded
4. The performance artifact remains sanitized and reproducible
5. Pump bounded-delivery live soak proof is refreshed under `playground/out/pumpfun_bounded_delivery_activation/`
6. Mandatory Python gates pass if `src/` changed

## 11) Deliverables

- Exit telemetry write path
- Bags replay join improvement or explicit blocker note
- Updated Pump bounded-delivery soak / post-fix replay artifacts
- Focused tests and updated performance artifact under `playground/out/alert_performance_analysis/`

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Horizon results written | `copycat_meta_worker.py` / store | performance script | none |
| Bags replay join improved | `alert_performance_analysis.py` | replay result / blocker | if still 0/12, record the schema blocker |
| Pump live soak proof (`10c`/`10e` handoff) | soak analysis + `post_fix_replay.json` | `PUMP_*` / velocity / flow counters | if blocked, name exact runtime/config owner |
| P2 remains bounded | analysis-only scope | diff review | none |

## 13) Mandatory Claim Verification Gate

Before editing, re-open `scopedex/copycat_meta_worker.py`, `persistence/store.py`, `playground/tests/alert_performance_analysis.py`, and the current performance artifact. Confirm the live exit loop still leaves `horizon_results_json` unpopulated and that Bags replay still misses the join. If either gap is already fixed, update the evidence and stop rather than inventing a new telemetry schema. **Do not reopen accepted `10f` contracts** (pending dedupe, `confirm_delivery_ref` / exit Telegram gate, pipe mcap / member sort). Horizon writes attach to the existing exit-polling path only.

**Accepted / blocked (2026-07-04):**

| Change | Status | Evidence |
| --- | --- | --- |
| Exit horizon write | **accepted** | `_build_horizon_results` on tracking/exit polls; `store.get_market_snapshot_near_observed_at`; `exit_vs_peak` row in `horizon_results_json` |
| Exit-vs-peak replay | **measured** | `alert_performance_analysis.json` → `copycat_meta.exit_vs_peak.measured_count=30` (peak/exit columns for historical rows) |
| Bags SOCIAL_LEAD join | **blocked** | `bags_social_lead_join.blocker.reason=bags_social_lead_no_market_cap_snapshots` |
| Pump live soak (Change 4) | **blocked** | `post_fix_replay.json` — three blockers (PUMP_* / velocity complete / flow windows = 0 on historical soak DB) |

Tests: `tests/test_copycat_meta_horizon_results.py`, `tests/test_alert_performance_horizon_and_bags.py`.

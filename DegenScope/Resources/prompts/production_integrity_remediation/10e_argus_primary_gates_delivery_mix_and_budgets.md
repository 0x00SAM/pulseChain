# TASK TITLE: Argus Primary Gates, Delivery Mix, and Budgets

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_10e`
- **Task Type:** `implementation`
- **Priority:** `P1`
- **Depends on:** `07c_alert_delivery_priority_lanes_for_execution_and_position_events.md`, `07d_alert_worker_failure_forensics_and_backlog_health_contract.md`, `08b_argus_ravn_scope_alert_delivery_and_cross_chain_enqueue_contract.md`, `10c_pump_dedicated_trigger_formatter_bounded_delivery.md` (accepted), `10d_launchpad_lineage_gating_registry_and_enrichment_line.md` (accepted; launchpad-member discovery + status line); consume `playground/out/pumpfun_flow_parser_completion/spike_report.json`
- **Parallel track:** `E`
- **Finding coverage:** `REM-004`, `REM-007`, `REM-024`, `REM-INT-01`, `REM-INT-02`
- **Owner Intent / Done-when:** `primary_alert` is gated by PRD movement/age checks, Argus delivery mix returns to a bounded operator-visible spread, budgets are rebased without cutting the analyzer lane in isolation, and the Pump direct-lane path is wired so `PUMP_DIRECT_LAUNCH` can deliver from complete flow windows (not permanently suppressed)
- **Allowed production change:** `src/degenscope_v2/scopedex/worker.py`, `src/degenscope_v2/social/argus_ravn_response.py`, `src/degenscope_v2/alerting/argus_delivery.py`, `src/degenscope_v2/alerting/worker.py`, `src/degenscope_v2/pumpfun/worker.py`, `src/degenscope_v2/pumpfun/parser.py`, `src/degenscope_v2/pumpfun/flow.py`, `src/degenscope_v2/pumpfun/repository.py`, `config/config.yaml`, tests, sanitized artifacts

## 2) Objective and Business Context

The audit showed that per-token `SCOPE_ANALYZER` traffic and `primary_alert` enqueues were not aligned with the PRD’s movement and age requirements. The result was a flood of low-signal delivery and a collapsed alert mix. This prompt rebases the Argus path so that “delivery” means bounded, operator-relevant alerts, not a firehose.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| `primary_alert` overfires | §D.3 and §J show no price-age gate on the current primary path | verified |
| Delivery collapse | §D.3 / §O.2 show 0 non-social delivery under soak load | verified |
| Suppression flood | §D.2 and §P.2 show ~12,051 Argus suppressions | verified |
| Alert mix imbalance | §O.2 / §O.7 show analyzer-heavy output and near-zero useful mix | verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `pyproject.toml`
- `.cursor/rules/project-rules-and-memories.md`
- `src/degenscope_v2/scopedex/worker.py` - enqueue and materiality path
- `src/degenscope_v2/social/argus_ravn_response.py` - primary plan/rank builder
- `src/degenscope_v2/alerting/argus_delivery.py` - budget rules and suppression
- `src/degenscope_v2/alerting/worker.py` - backlog interaction and cursor behavior
- `config/config.yaml` - `scopedex.argus_delivery`, `pumpfun.intelligence.argus_delivery`
- `config/scopedex/presets.yaml` - read-only upstream: enabled `*_launchpad_gainers_m5` with `lineage_gate: launchpad_member` (owned by `10d`; do not retarget here)
- `playground/out/alert_performance_analysis/alert_performance_analysis.json`
- `playground/out/scope_signal_remediation/missed_winners_price_mcap_analysis.md`
- `playground/out/scopedex_launchpad_gainers_filter_probe/spike_report.json` - discovery filter contract evidence from `10d`

## 5) Scope Contract

### In Scope

- Gate `primary_alert` on PRD movement and pair-age evidence
- Keep `SCOPE_ANALYZER` delivery bounded but available where the product requires it
- Rebalance per-lane budgets using the existing 15-minute rule contract
- Export low-cardinality counters for queued, skipped, retried, dead-lettered, and sent families
- **Inherited from `10c` (must land here):** wire `PumpIntelligenceWorker.consume_direct_event_cursor` to build complete `PumpFlowWindow` rows and call `process_flow_window`, using the accepted flow-parser completion fixtures — unlocks qualify policies and `PUMP_DIRECT_LAUNCH` / `PUMP_DIRECT_LAUNCH_ANALYZER` delivery that `10c` deliberately gated incomplete

### Out of Scope

- Disabling ScopeDex discovery
- Retargeting `*_launchpad_gainers_m5` presets, `lineage_gate`, or `passes_launchpad_member_gate` (owned by accepted `10d`)
- Turning Argus alerts into execution
- Cutting analyzer budget alone while Pump/Solana repair is still incomplete
- Rewriting the `08b` enqueue contract from scratch
- Inventing mint/participant/SOL amount fields when the flow-parser completion spike does not prove them

### Non-Goals

- Do not trade off Pump delivery or Solana ingest for analyzer suppression
- Do not remove budget observability
- Do not use raw provider payloads in counters
- Do not leave `PUMP_DIRECT_LAUNCH` permanently suppressed by an unowned cursor no-op
- Do not re-open launchpad discovery filters (liquidity/volume/sells floors, per-pad presets) — funnel membership is already `10d`

## 6) Behavior Contract

### Change 1: Primary gate

- **Current:** `primary_alert` can enqueue without movement/age evidence
- **Upstream (accepted `10d`, do not re-implement):** ScopeDex discovery already admits launchpad tokens only via per-chain `*_launchpad_gainers_m5` (m5-ranked, `minLaunchpadProgress=1`, `txns.h24.min=300`, no liquidity/volume/sells floors) and post-enrich `launchpad_member` lineage gate
- **Required:** the gate checks `priceChange.m5` and `pairCreatedAt` (or verified equivalent) **thresholds** on already-enriched snapshots before enqueue — this is materiality, not discovery membership
- **Pattern reference:** `src/degenscope_v2/scopedex/worker.py:465-472`
- **Integration:** primary alert enqueue, alert-router mapping, logs

### Change 2: Delivery mix rebalance

- **Current:** analyzer traffic crowds out useful operator delivery
- **Required:** budgets are applied per lane so at least one non-social family can deliver without starving the rest of the system
- **Pattern reference:** `src/degenscope_v2/alerting/argus_delivery.py` budget rule resolution
- **Integration:** `SCOPE_ALERT`, `SCOPE_ANALYZER`, and cross-chain lanes

### Change 3: Observability

- **Current:** operators infer the bottleneck from missing messages only
- **Required:** counters and logs show queue, skip, retry, dead-letter, and send counts by trigger/lane
- **Pattern reference:** `07d` backlog-health contract and `08b` alert-family counters
- **Integration:** `AlertWorker`, soak artifacts, budget tuning

### Change 4: Pump direct-lane flow wiring (inherited from `10c`)

- **Current:** `consume_direct_event_cursor` advances the durable cursor but deliberately records no flow; `pump_flow_windows` stays empty; `should_enqueue_pump_direct_lane` always suppresses; qualify policies stay unknown
- **Required:** for each supported `pumpfun_buy` / `pumpfun_sell` provider event, apply the fixture-proven parser path, aggregate per-mint windows, persist via `process_flow_window`, and allow `PUMP_DIRECT_LAUNCH` enqueue only when `data_quality_state == "complete"` and `incomplete_fields` is empty (preserve the `10c` gate)
- **Pattern reference:** `playground/out/pumpfun_flow_parser_completion/spike_report.json`, `pumpfun/parser.py`, `pumpfun/flow.py`, `pumpfun/worker.py` (`process_flow_window`, `should_enqueue_pump_direct_lane`)
- **Integration:** `pump_flow_windows`, flow-dependent policies in `signals.py`, `PUMP_DIRECT_LAUNCH` / `PUMP_DIRECT_LAUNCH_ANALYZER` budgets in `config/config.yaml`, delivery-mix counters

## 7) Spike Contract

- **PROCEED:** `playground/out/alert_performance_analysis/alert_performance_analysis.json` and the §O.3 performance table show the baseline is measurable
- **PROCEED:** `playground/out/scope_signal_remediation/missed_winners_price_mcap_analysis.md` supports the primary gate thresholds
- **PROCEED:** `playground/out/pumpfun_flow_parser_completion/spike_report.json` proves deterministic BuyV2/SellV2 mint, participant, SOL amount, event time, signature, slot, and parser version — consume it; do not re-spike discovery
- **HOLD:** if a new lane cap cannot be justified by the existing evidence, stop and keep the old cap until a bounded soak proves the change
- **Hard reject:** inventing incomplete mint/amount fields when the completion spike marks them blocked

## 8) Implementation Rules

- Keep Analyzer delivery bounded, not eliminated
- Preserve Bags fast-lane and Pump/Solana repair priorities
- Use low-cardinality metric labels only
- Maintain SQLite authority and optional Redis semantics
- Keep the diff focused to the owned enqueue/budget seams

## 9) Verification Plan

```bash
poetry run pytest tests/ -k 'argus and (budget or delivery or primary)' -q
poetry run pytest playground/tests/ -k 'argus or delivery or budget' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Post-task verifier: `Resources/prompts/modern_degenscope_prompt_pack/40_post_task_verification_10e_10g_argus_meta_formatter_gate.md`.

**Task-specific assertions:**

- among launchpad-gainer candidates already admitted by `10d`, flat/stale snapshots (below `priceChange.m5` / pair-age thresholds) do not enqueue `ARGUS_RAVN_PRIMARY_ALERT`
- per-lane budget suppressions remain visible and low-cardinality
- the alert mix is no longer analyzer-only under a bounded soak or replay
- fixture-backed buy/sell events produce `pump_flow_windows` rows and can enqueue `PUMP_DIRECT_LAUNCH` when complete (incomplete windows remain suppressed)

## 10) Acceptance Evidence Contract

1. `primary_alert` is gated by movement/age evidence
2. Analyzer traffic is bounded by lane, not cut in isolation
3. At least one non-social Argus family delivers or an explicit enablement blocker is documented
4. Suppression and backlog counters are visible in the artifact set
5. `consume_direct_event_cursor` wires into `process_flow_window` using the flow-parser completion contract; incomplete windows do not invent fields
6. Mandatory Python gates pass if `src/` changed

## 11) Deliverables

- Primary gate and budget rebalance implementation
- Pump direct-lane flow wiring (inherited from `10c`)
- Alert-family counters / soak artifact updates
- Focused tests and sanitized evidence under `playground/out/argus_delivery_mix_rebalance/` if machine-readable output is needed

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| `primary_alert` gate added | `scopedex/worker.py` | focused tests + soak comparison | none |
| Budget rebalance is per-lane | `argus_delivery.py` | counters and replay | none |
| Delivery mix is operator-visible | `alerting/worker.py` / counters | artifact review | if still analyzer-only, do not cut that lane alone |
| Direct-lane flow wiring (`10c` handoff) | `pumpfun/worker.py` cursor → `process_flow_window` | fixture replay + `PUMP_DIRECT_LAUNCH` enqueue test | live soak proof owned by `10i` |

## 13) Mandatory Claim Verification Gate

Before editing, re-open `scopedex/worker.py`, `argus_ravn_response.py`, `alerting/argus_delivery.py`, `alerting/worker.py`, the current config budgets, and the `alert_performance_analysis.json` artifact. Confirm the live branch still lacks the PRD gate or still collapses into analyzer-heavy delivery. If the budget contract already changed, update the evidence and stop before broadening the fix beyond the owned enqueue/budget seam.

## 14) Downstream alignment (verifier 39, 2026-07-03)

- **`10a`–`10d` accepted** (verifier 39 §11): Argus light alerts use `resolve_scopedex_alert_mint` in `social/argus_ravn_response.py`; structured WS extraction landed; Pump paths enqueue `PUMP_*` triggers — do not restore `mint or candidate_key`, regex harvest, or analyzer-only Pump delivery when rebalancing mix.
- **`10c` handoff owned here:** wire `consume_direct_event_cursor` → `process_flow_window` so `PUMP_DIRECT_LAUNCH` is not permanently suppressed; consume `playground/out/pumpfun_flow_parser_completion/spike_report.json` (D45/D48). Live soak proof that `pump_flow_windows` and `alerts_sent.trigger=PUMP_*` populate is owned by **`10i`**.
- **`10d` accepted (do not re-open):** funnel membership is launchpad-member discovery (`*_launchpad_gainers_m5`, `passes_launchpad_member_gate`, skip `non_launchpad_lineage`) plus universal `format_lineage_status_line`. This prompt owns **materiality thresholds** on `priceChange.m5` + pair age for `primary_alert`, not discovery retargeting. Evidence: `playground/out/scopedex_launchpad_gainers_filter_probe/`, `playground/out/launchpad_lineage_gating/`.
- **`10b` prerequisite is satisfied** on this branch (replay artifacts under `playground/out/scopedex_ws_candidate_extraction_audit/`).

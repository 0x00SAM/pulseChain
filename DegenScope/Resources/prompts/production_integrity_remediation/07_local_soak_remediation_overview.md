# Local Soak Remediation Series Overview

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_07`
- **Prompt type:** soak-evidence remediation series control plane
- **Priority:** P0 (governance; blocks unsafe live trading until child P0 prompts complete)
- **Depends on:** prompts `00` through `06` (audit remediation foundation); may run in parallel with unfinished `03a`/`04a` implementation only where dependencies are explicit
- **Primary output:** governed execution order, consolidated soak findings matrix, and owner map for prompts `07a` through `09b`
- **Allowed production change:** none in this prompt; prompt authoring and bounded overview sync only

## Objective and Business Context

A Jul 2, 2026 local soak (~13:39–16:04+ UTC) exercised DegenScope with live Bags discovery, Scalping auto-trade, Pump.fun listener, ScopeDex ingest, Argus/RAVN enqueue, Redis queueing, and Telegram delivery. The soak proved core pipelines can run concurrently but exposed production-blocking gaps: automated exits failing after insider dumps, execution Telegram alerts starved by alert-worker backlog, Bags API auth forcing Jupiter fallback, and alert diversity collapsing to `SOCIAL_LEAD_SIGNAL` only.

This overview turns those soak findings into a strict, evidence-first implementation sequence. It does not replace the canonical prompt pack or prompts `00`–`06`. It extends them with soak-specific owners so later agents do not rediscover closed investigation context or implement patches without architectural alignment.

## Investigation Findings Matrix (Consolidated)

Evidence labels: `repo-verified` = directly observed in logs, SQLite, or live code during soak review; `inferred-needs-spike` = plausible from architecture but requires confirmation before implementation.

| Finding id | Evidence summary | Severity | Evidence status | Owner prompt |
|---|---|---|---|---|
| SOAK-F01 | 1,048 `semantic_uq` / `idx_runner_definitions_semantic_uq` failures in `logs/components/trading.log`; `coordinator_panic_sell_triggered` followed by `coordinator_loop_error` and `safety_poll_event_failed` for mint `BbqcCTGs636JroA92xMdFJuWrGat4DWv5NuccmKcBAGS` | P0 | repo-verified | `07a` |
| SOAK-F02 | 1 buy, 0 sells in `trades_taken` for `BbqcCT…`; position `open_active`, `lifecycle_reason=insider_dump_detected: cabal exit detected`, `insider_dump_detected=1` | P0 | repo-verified | `07a` |
| SOAK-F03 | 751 `bags_api_authentication_failed` (401 Invalid Token); `policy_bags_quote_failed_falling_back`; Jupiter `FALLBACK_JUPITER` buy succeeded for `BbqcCT…` | P0 | repo-verified | `07b` |
| SOAK-F04 | `TRADE_DECISION` BUY queued at `2026-07-02T15:19:30.256Z`; `alerts_sent` count 0 for mint; `alert_worker:alert_queued` cursor at `2026-07-02T14:53:02.979Z` | P0 | repo-verified | `07c` |
| SOAK-F05 | 20,207 `alert_queued` events since soak start; 22 `alert_sent` / `SOCIAL_LEAD_SIGNAL` only (13:53–14:54 UTC) | P0/P1 | repo-verified | `07c`, `08b` |
| SOAK-F06 | 222 `alert_processing_dead_letter`; 444 `alert_processing_failed_will_retry`; worker swallows exception context on generic `except Exception` | P0 | repo-verified | `07d` |
| SOAK-F07 | 4,936 `scopedex_enrich_loop_failed` in `logs/errors.log` (invalid TON/Solana keys, `chain_id='*'`) | P1 | repo-verified | `08a` |
| SOAK-F08 | 10,089 `SCOPE_ALERT` + 10,088 `SCOPE_ANALYZER` queued; 0 delivered to Telegram; 11,031 `alert_queued_skipped_token_not_discovered` | P1 | repo-verified | `08b` |
| SOAK-F09 | Pump listener active (~6,557 `pumpfun_event_detected`); intelligence `shadow_mode` queues Argus events without bounded Telegram delivery; `social.log` nearly idle | P1 | repo-verified | `08c` |
| SOAK-F10 | 6 `fee_claimed` token events; `alert_worker:fee_claimed` cursor advanced; fee alerts not observed in Telegram during soak window | P1 | repo-verified | `08c` |
| SOAK-F11 | 1,171 `redis_pop_from_list_error` (timeout reading localhost:6379); high coordinator duplicate suppression counts | P2 | repo-verified | `09a` |
| SOAK-F12 | 45K+ `event_processing_ledger_mint_unlinked` warnings; ScopeDex/Pump Argus fanout pressuring hot path | P2 | repo-verified | `09a` |
| SOAK-F13 | Manual buy Telegram message `blocked by policy: blocked` without `reserve_exhausted` or tradeability reason codes | P2 | repo-verified | `09b` |
| SOAK-F14 | No operator Telegram alert when panic-sell intent fails while position remains open | P2 | repo-verified | `09b` |
| SOAK-F15 | `monitor_creation_failed` (1 error) near auto-buy window; Twitter/social lane under-exercised | P1 | repo-verified | `08c` |
| SOAK-F16 | Reference mint timeline: discovery `15:18:58`, score `15:19:22`, buy `15:19:30`, insider dumps `15:19:34`/`15:19:42`, peak MC ~$47.5K, later MC ~$25.4K | context | repo-verified | all P0 prompts |

## Codebase Anchors

- `logs/errors.log`, `logs/degenscope.log`, `logs/components/*.log` — soak runtime evidence
- `data/degenscope.db` — `trades_taken`, `positions`, `token_events`, `alerts_sent`, `event_consumer_offsets`
- `src/degenscope_v2/trading/coordinator.py` — buy/sell execution, insider dump, panic sell
- `src/degenscope_v2/telegram/trade_executor.py` — manual trade runner idempotency pattern
- `src/degenscope_v2/alerting/worker.py`, `src/degenscope_v2/alerting/alert_router.py` — alert consumption and routing
- `src/degenscope_v2/scopedex/worker.py` — enrich loop failures
- `src/degenscope_v2/pumpfun/runtime.py`, `src/degenscope_v2/pumpfun/worker.py` — shadow intelligence enqueue
- `Tracked_Resources/modern_degenscope_prd.md`, `Tracked_Resources/modern_degenscope_technical_design.md`
- `Resources/prompts/production_integrity_remediation/03a_argus_ravn_social_market_response_and_alert_latency.md`
- `Resources/prompts/production_integrity_remediation/04a_redis_sqlite_hot_path_optimization_from_soak.md`
- `AGENTS.md`, `pyproject.toml`, `.cursor/rules/project-rules-and-memories.md`

## Scope Contract

### In Scope

- Govern soak-derived remediation prompts `07a`–`09b`
- Provide single findings matrix and strict execution order
- Map each soak finding to exactly one primary owner prompt
- Define stop conditions that block further live trading until P0 complete

### Out of Scope

- Runtime implementation in this overview prompt
- Remote production deploy or branch push
- Reopening closed audit false positives (`F-04` Gecko auxiliary)
- Rewriting accepted Bags baseline behavior without explicit Bags policy change

### Non-Goals

- Do not treat invalid `BAGS_BEARER_TOKEN` as a code defect until config contract is verified (`07b`)
- Do not assume SCOPE_ALERT formatter bug without `07d` forensics
- Do not enable unbounded trading or disable safety gates to “fix” soak symptoms

## Authority Order

1. Live repository code, tests, configuration, and saved soak artifacts
2. Soak logs and SQLite evidence from Jul 2, 2026 local deploy
3. `Tracked_Resources/modern_degenscope_prd.md` and technical design (including amendments)
4. Production-integrity remediation prompts `00`–`06` and product-DNA gaps `PD-ARGUS-RAVN`, `PD-HOTPATH`
5. This soak extension (`07`–`09`) for soak-specific owners only

When sources conflict, record the discrepancy in implementation evidence; do not silently prefer prompt text over live code.

## Strict Execution Order

Run child prompts in this order. Do not resume live auto-trading until all P0 prompts (`07a`–`07d`) meet stop conditions or record a hard environment blocker with cause.

| Order | Prompt | Priority | Depends on | Required stop condition |
|---|---|---|---|---|
| 07 | This overview | governance | `00`–`06` context | Every soak finding maps to one owner; P0 order acknowledged |
| 07a | `07a_coordinator_runner_definition_idempotency_and_automated_exit_closure.md` | P0 | 07 | Insider-dump exit no longer blocked by `semantic_uq`; regression proof saved |
| 07b | `07b_bags_bearer_restoration_and_primary_route_quote_integrity.md` | P0 | 07 | Bags quote path verified or hard config blocker documented |
| 07c | `07c_alert_delivery_priority_lanes_for_execution_and_position_events.md` | P0 | 07, 07a recommended | `TRADE_DECISION` delivers under ScopeDex backlog; lag metric exposed |
| 07d | `07d_alert_worker_failure_forensics_and_backlog_health_contract.md` | P0 | 07 | Dead-letter root cause diagnosable; backlog health contract defined |
| 08a | `08a_scopedex_candidate_validation_and_pre_enrich_gating.md` | P1 | 07 | ScopeDex enrich error storm reduced; invalid candidates gated early |
| 08b | `08b_argus_ravn_scope_alert_delivery_and_cross_chain_enqueue_contract.md` | P1 | 07c, 07d, 08a | Non-`SOCIAL_LEAD_SIGNAL` Argus delivery or documented bounded gate |
| 08c | `08c_pump_bounded_delivery_social_lane_and_auxiliary_alert_activation.md` | P1 | 07d | Pump/fee/social alert matrix verified or config-blocked with reason |
| 09a | `09a_redis_sqlite_hot_path_and_coordinator_fanout_pressure.md` | P2 | 08b recommended | Measured hot-path improvement or bounded deferral with evidence |
| 09b | `09b_soak_operator_visibility_manual_trade_messaging_and_exit_block_alerts.md` | P2 | 07a, 07c | Operator visibility and soak artifact contract extended |

## Product-DNA and Audit Crosswalk

| Gap / theme | Upstream owner | Soak extension owner |
|---|---|---|
| `PD-ARGUS-RAVN` (prompt `03a`) | Argus/RAVN loop design | `08b` (delivery + enqueue contract under soak load) |
| `PD-HOTPATH` (prompt `04a`) | Redis/SQLite optimization | `09a` (measured pressure from soak fanout) |
| Runner truth ledger (`10b` pack) | Bags execution audit | `07a` (coordinator parity with manual idempotency) |
| Local soak ops (`04`) | Deploy/lifecycle | `09b` (artifact contract extension) |

## Required Evidence Format (Child Prompts)

Every implementation child prompt must close with:

- changed files
- behavior delta tied to soak finding ids (SOAK-F01…)
- command results with exact command strings
- skipped checks with cause
- sanitized artifacts under `playground/out/<prompt_slug>/`
- sibling scan across related modules
- residual risks with owner and stop condition
- mandatory claim-verification statement

Never include secret values in artifacts.

## Blocking Conditions

Block the soak remediation series when:

- P0 prompts are skipped while live auto-trading remains enabled
- an agent implements patches without re-reading cited modules
- soak evidence is unavailable and findings cannot be revalidated
- a proposed fix would alter accepted Bags baseline without explicit policy approval
- Cielo/PulseChads or external reference repos would become runtime dependencies

## Mandatory Claim Verification Gate

Before marking this overview complete or starting any child prompt, re-open the soak log excerpts, SQLite rows for mint `BbqcCTGs636JroA92xMdFJuWrGat4DWv5NuccmKcBAGS`, and every module named in the child prompt’s Codebase Anchors. Confirm module paths, consumer names, event types, and cursor keys match live code. If any investigation claim in this overview disagrees with live files, record the discrepancy in the child prompt evidence before implementing. Do not write production code based solely on this overview without that verification step.

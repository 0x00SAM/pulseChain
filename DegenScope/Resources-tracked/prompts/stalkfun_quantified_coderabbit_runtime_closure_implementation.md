# TASK — StalkFun Quantified CodeRabbit Peer-Review Runtime Closure Implementation

## 1. Task Metadata

- **Repository:** `0x00SAM/DegenScope-V2-Production`
- **Target branch:** `main`
- **Audited implementation baseline:** `7b3aace676c5a896dfc2a7fdbd72e86e32fa8e0a`
- **Prompt id:** `stalkfun_quantified_coderabbit_runtime_closure`
- **Task Type:** `implementation` / production runtime closure / corrective bugfix
- **Priority:** P0
- **Primary product authority:** `Resources-tracked/STALKFUN_QUANTIFIED_TECHNICAL_DESIGN.md`
- **Research authority:** `Resources-tracked/STALKFUN_QUANTIFIED_INVESTIGATION_AND_STRATEGY_TRANSCRIPTION.md`
- **Repository policy:** `AGENTS.md`
- **Prompt authoring convention:** `Resources-tracked/prompts/prompt_structure.md`
- **Implementation under review:** the StalkFun runtime-hardening work landed through `7b3aace676c5a896dfc2a7fdbd72e86e32fa8e0a`
- **Tests:** repository-local tests are intentionally outside this task. Do not create, modify, force-add, or spend time authoring tests. Runtime closure and static/source-quality verification are the required completion evidence here.
- **Done-when:** all eleven peer-review findings marked ACCEPT below are fixed in the current runtime without regressing the already-correct StalkFun remediation work; the one rejected finding remains unchanged unless current source has materially changed; source/config/lifecycle contracts remain single-owner and production-safe; and the required Poetry static gates pass with any unrelated pre-existing failures separated explicitly.

---

## 2. Objective and Business Context

This is a **closed, evidence-backed implementation contract**, not a fresh CodeRabbit review and not a request to redesign StalkFun Quantified.

A strict source and architectural audit was already completed against `main` at `7b3aace676c5a896dfc2a7fdbd72e86e32fa8e0a`. That audit inspected the concrete target functions, their callers/callees, the CALLGRAPH outcome schema, StalkFun persistence and recovery, Pump WSS processing, shared trading policy, exit policy, and `web/main.py` lifecycle composition. Git history for the runtime-hardening commit was also inspected to distinguish intended architecture from integration regressions.

The prior remediation agent crashed near the end of a runtime-closure pass after working on strict rank/coverage handling, recovery visibility, recent-flow arithmetic, holder cost-basis evidence, retained-state pruning, and callback/alert ownership. The subsequent peer review established that several of those areas are now materially correct and must be preserved, while eleven concrete local defects remain.

Do **not** spend this task recomputing the entire investigation. Re-open each referenced symbol only to perform the mandatory freshness/claim check against the current checkout. If the code is still materially equivalent to the audited baseline, implement the required behavior directly. If a referenced seam has changed since `7b3aace`, report the discrepancy before editing that seam and adapt the implementation only to the verified current architecture.

This task does not authorize changes to StalkFun strategy economics, tier thresholds, exact 0.02 SOL entry sizing, wallet ownership, RPC/WSS safety, Telegram product semantics, CALLGRAPH capital policy, or exit precedence except where the verified defects below require a narrowly scoped correctness fix.

---

## 3. Investigation Findings Matrix — Closed Verdicts

Treat this matrix as the accepted peer-review result. The coding task is to implement the ACCEPT rows, preserve the REJECT row, and avoid reopening settled design questions unless current source disproves the audited premise.

| ID | Severity | Target seam | Verified source reality at `7b3aace` | Verdict | Required implementation consequence |
| --- | --- | --- | --- | --- | --- |
| `SF-CR-01` | P1 | `alerting/alert_router.py` StalkFun de-duplication | `STALKFUN_QUANTIFIED_NO_TRADE` receives a StalkFun seconds-based duplicate check, but the same alert later traverses the shared minutes-based duplicate gate; other StalkFun triggers also use the generic minutes gate. | **ACCEPT** | Make the existing shared duplicate gate the single time-window authority and use `stalkfun_quantified.alerts.dedupe_window_seconds` for all StalkFun product triggers while preserving the existing generic minutes behavior for non-StalkFun triggers. |
| `SF-CR-02` | P0 | `call_graph/outcomes.py` StalkFun outcome updates | `seed_stalkfun_outcomes()` creates a deterministic `call_outcome_id` that includes `decision_key`, but its subsequent provenance read and two UPDATE statements target rows by the broader `call_id + outcome_definition_version + horizon_seconds` tuple. | **ACCEPT** | Scope the StalkFun read/update operations to the exact deterministic `call_outcome_id` so no sibling CALLGRAPH ledger row can be read or mutated. |
| `SF-CR-03` | P2 | `persistence/store.py` retention table-presence guards | StalkFun retention subqueries reference related tables not individually included in each local presence condition, but production startup applies ordered/checksummed migrations and verifies schema before workers and centralized maintenance can run. Partial StalkFun schema is not a supported live state. | **REJECT** | Do not add defensive table-presence churn merely for this scanner finding. Preserve fail-fast migration/schema ownership unless current startup architecture has materially changed. |
| `SF-CR-04` | P0 | `pumpfun/listener.py` transaction hydration | `_should_fetch_transaction()` correctly gates normal program-wide buy/sell hydration through `direct_flow_ingest_enabled()`, but the notification flow also ORs in a broad priority flag that is set for generic buys, allowing priority to bypass the intended hydration authorization. | **ACCEPT** | Decouple queue priority from transaction-fetch authorization. Only direct-flow enablement, retained-mint ownership, or the explicit wallet-acceleration notification identity may authorize the relevant fetch. |
| `SF-CR-05` | P1 | `stalkfun/coordinator.py` realized proceeds | Confirmed StalkFun sell `amount_sol` values are summed through SQLite `CAST(... AS REAL)`, reintroducing binary-float conversion into principal-recovery accounting even though monetary values are persisted as decimal-compatible text. | **ACCEPT** | Read the raw persisted amounts and aggregate them with the coordinator’s Decimal conversion path; malformed non-null monetary data must not silently become zero. |
| `SF-CR-06` | P1 | `stalkfun/coordinator.py` `CalloutRankPort` | The Protocol used for the CALLGRAPH dependency does not declare `get_callout_projection`, while the live coordinator directly requires that method and the concrete `CallGraphRepository` implements it. | **ACCEPT** | Make the typed port truthful by declaring the required projection method with the concrete contract; do not weaken the live dependency into untyped optional access. |
| `SF-CR-07` | P0 | `stalkfun/coordinator.py` post-decision outcome seeding | `_decide()` persists the StalkFun decision and then awaits outcome seeding. The outcome seeding path may raise when the projector/canonical CALLGRAPH identity is unavailable, allowing auxiliary research-ledger failure to propagate through the live canonical-callout path. A bare catch would avoid propagation but could permanently lose the forward denominator. | **ACCEPT, with strengthened fix** | Make live outcome seeding fail-soft for capital/arm progression **and** make the missing linkage durably recoverable/idempotently re-seeded from persisted decisions during startup recovery. Do not convert a research-ledger failure into a product execution-failed alert. |
| `SF-CR-08` | P0 | `stalkfun/exit_supervisor.py` principal sell percentage | `_principal_sell_percentage()` currently clamps non-positive values to zero and can return a SELL decision carrying `Decimal("0")`; downstream default/truthiness behavior can then turn an invalid zero percentage into a full sell. | **ACCEPT** | Treat non-positive principal percentages as unavailable, preserve the one-time fallback/HOLD policy, and validate the StalkFun sell percentage again at the shared execution boundary so zero or negative values can never become a liquidation request. |
| `SF-CR-09` | P0 | `stalkfun/policy.py` narrative assessment | The clause-preserving narrative refactor renamed the normalized source variable, but later primary-selection logic still references `normalized`; the default expression of the `next()` call evaluates that undefined name. | **ACCEPT** | Restore one internally consistent normalized-text variable contract across classification state and primary selection without changing the already-remediated narrative taxonomy/rules. |
| `SF-CR-10` | P1 | `trading/coordinator.py` principal-recovery quote solver | `quote_stalkfun_principal_recovery()` uses a fixed 12-iteration binary-search ceiling as its effective approximation boundary and then performs another quote for `high` even when an already-obtained quote proves the target at that endpoint. | **ACCEPT, with strengthened fix** | Terminate from bracket convergence rather than a fixed iteration count alone; preserve a known target-satisfying upper bracket; reuse its quote when possible; keep a hard defensive iteration ceiling only as a safety bound, not the semantic stopping condition. |
| `SF-CR-11` | P0 | `trading/coordinator.py` shared buy policy | `evaluate_buy_policy()` reads `decision.metadata["exact_amount_no_downsize"]` even though `decision` is not a parameter. `_execute_buy()` already owns the actual `StrategyDecision`, including the StalkFun exact-no-downsize metadata. | **ACCEPT** | Thread the existing `StrategyDecision` through the shared buy-policy seam and preserve ordinary-strategy behavior when the metadata flag is absent. |
| `SF-CR-12` | P0 | `web/main.py` CALLGRAPH lifecycle | In both trading and intelligence/discovery branches, `callgraph_runtime.start()` is nested under `pumpfun_listener is not None`, even though CALLGRAPH is an independently configured runtime and StalkFun merely depends on both systems. | **ACCEPT** | Start CALLGRAPH whenever its runtime exists, independently of Pump listener existence, while preserving StalkFun’s separate Pump-subscription readiness barrier and existing lifecycle cleanup ownership. |

### 3.1 Prior crashed-remediation work that is already materially closed — preserve it

The peer review re-opened these seams and found them materially improved at the audited baseline. They are **preserve-not-redesign** constraints for this task:

| Area | Verified current behavior to preserve |
| --- | --- |
| Rank completeness | `StalkFunCoordinator._rank()` treats noncanonical route, incomplete coverage, missing provider time, and page-cap uncertainty as unavailable rather than manufacturing a complete rank; the final interval is based on a proven ASC prefix. |
| Per-tier unknown handling | `stalkfun.policy.missing_for_tier()` evaluates only the evidence required by each exact tier rather than requiring every possible StalkFun field globally. |
| Missing-decision recovery | `_recover_missing_decisions()` requires persisted provider-created time and a configured StalkFun caller identity; it does not fabricate provider `t0` from local arrival time. |
| Holder cost basis | `_enrich_frozen_holder_cost_basis()` uses persisted canonical pre-`t0` BUY evidence with complete flow, token quantity, native amount, wallet identity, and transaction evidence; it does not use holder `enteredAt` as cost basis. |
| Watched-supply / holder-overhang signals | `_exit_signal_inputs()` now derives watched-supply sell percentage only under complete flow coverage and derives holder overhang only when admissible frozen cost-basis evidence exists. |
| Distinct Top10 sellers | `StalkFunExitSupervisor._recent_seller_wallets()` preserves wallet identity and counts distinct recent seller wallets rather than flattening to timestamps. |
| Operator-vs-capital readiness | `_entry_prerequisites_ready()` no longer makes AlertWorker/Telegram availability a capital prerequisite; `snapshot_status()` exposes operator-surface readiness separately. |
| Maintenance ownership | StalkFun retention is registered with the existing `PersistenceMaintenanceCoordinator`; there is no new StalkFun maintenance loop. |

Do not regress these closures while fixing the remaining defects.

---

## 4. Codebase Anchors — Required First Pass

Open these paths/symbols before editing. Use current source as final implementation reality, but do not broaden into a repo-wide rediscovery exercise unless a referenced contract has actually drifted.

### Repository and authority

- `AGENTS.md` — runtime-closure-before-tests, main-checkout workflow, persistence/ownership, discrepancy and verification rules.
- `pyproject.toml` — current Poetry, mypy, Black and Ruff configuration.
- `.cursor/rules/project-rules-and-memories.md` — repository execution conventions when present.
- `Resources-tracked/STALKFUN_QUANTIFIED_TECHNICAL_DESIGN.md` — authoritative StalkFun behavior, especially startup/recovery, CALLGRAPH trigger, RPC/WSS, exact 0.02/no-downsize, exit, Telegram and DoD gates.
- `Resources-tracked/STALKFUN_QUANTIFIED_INVESTIGATION_AND_STRATEGY_TRANSCRIPTION.md` — research context only where needed to confirm that a fix does not alter product semantics; do not restart the original research.

### Alerting and configuration

- `src/degenscope_v2/alerting/alert_router.py` — `check_duplicate_alert`, `process_alert_queued_event`, shared message-hash idempotency and final alert-result persistence.
- `src/degenscope_v2/alerting/worker.py` — propagation of `StalkFunAlertsConfig` into the shared router.
- `src/degenscope_v2/core/config.py` — `StalkFunAlertsConfig` and StalkFun configuration ownership.
- `config/config.yaml` — effective StalkFun alert dedupe and source/wallet-acceleration configuration.

### CALLGRAPH outcome and projection contracts

- `src/degenscope_v2/call_graph/outcomes.py` — `OutcomeProjector`, `_stable`, `seed_due_outcomes`, `seed_stalkfun_outcomes`.
- `src/degenscope_v2/call_graph/repository.py` — concrete `CallGraphRepository.get_callout_projection` contract and PersistenceStore ownership.
- `src/degenscope_v2/persistence/migrations/004_callgraph_v1.sql` plus later CALLGRAPH integrity migrations — effective `callgraph_call_outcomes` identity/uniqueness contract; verify the current final schema before changing SQL.

### StalkFun persistence, decision and exit runtime

- `src/degenscope_v2/stalkfun/coordinator.py` — `CalloutRankPort`, `_seed_forward_outcomes`, `_decide`, `_recover_missing_decisions`, `_run_startup_recovery`, `_recover_execution_claims`, `_enrich_frozen_holder_cost_basis`, `_exit_signal_inputs`, `_supervise_open_positions`, `_entry_prerequisites_ready`, `snapshot_status`.
- `src/degenscope_v2/stalkfun/repository.py` — `insert_decision`, existing idempotent durable reads/writes and any bounded decision-query seam needed for recovery.
- `src/degenscope_v2/stalkfun/exit_supervisor.py` — `StalkFunExitSupervisor.evaluate`, `_principal_sell_percentage`, `_recent_seller_wallets`.
- `src/degenscope_v2/stalkfun/policy.py` — `classify_narrative_assessment`, normalization helpers, `missing_for_tier`, exact tier evaluation.
- `src/degenscope_v2/stalkfun/models.py` — `NarrativeAssessment`, `StalkFunDecision`, runtime status and exit-related typed contracts.

### Pump WSS and shared trading runtime

- `src/degenscope_v2/pumpfun/listener.py` — `_should_fetch_transaction`, notification classification/dispatch, direct-flow ingest gate, wallet-acceleration subscription identity, retained-mint subscription ownership, single-reader behavior.
- `src/degenscope_v2/trading/coordinator.py` — `quote_stalkfun_principal_recovery`, `execute_stalkfun_entry`, `execute_stalkfun_exit`, `evaluate_buy_policy`, `_execute_buy`, wallet-capital locks, shared tradeability/capital-allocation flow.
- `src/degenscope_v2/web/main.py` — construction, sink binding, startup order, `callgraph_runtime.start()`, Pump listener startup/readiness, StalkFun coordinator startup and cleanup registration.
- `src/degenscope_v2/web/routes/observability.py` — current StalkFun readiness/status projection if outcome-recovery visibility requires an existing field to be extended.

### Persistence lifecycle — explicit non-change reference

- `src/degenscope_v2/persistence/sqlite.py` — `apply_schema`, `apply_migrations`, schema verification and fail-fast startup contract.
- `src/degenscope_v2/persistence/store.py` — `prune_stalkfun_quantified` and shared SQLite access/retry/transaction patterns.
- `src/degenscope_v2/persistence/maintenance_coordinator.py` — `register_external_family` and centralized maintenance ownership.

---

## 5. Scope Contract

### 5.1 In scope

Implement the eleven ACCEPT findings `SF-CR-01`, `02`, `04`, `05`, `06`, `07`, `08`, `09`, `10`, `11`, and `12` across their existing owning modules.

Where a verified fix requires a small adjacent change to preserve typing, recovery, observability, or an existing producer/consumer contract, make that change in the existing owner rather than adding a parallel subsystem. The most likely adjacent files are `stalkfun/repository.py`, `stalkfun/models.py`, `web/routes/observability.py`, and existing configuration/worker plumbing, but only touch them if the current seam actually requires it.

### 5.2 Explicitly out of scope

- Do not change StalkFun tier thresholds or eligibility formulas.
- Do not change exact automatic buy size from 0.02 SOL and do not re-enable downsizing.
- Do not create a StalkFun private key, wallet, signer, or alternate capital path.
- Do not change the shared automatic-wallet binding model.
- Do not add a second Pump websocket lifecycle or concurrent socket reader.
- Do not replace CALLGRAPH, TokenAudit, AlertWorker, TradingCoordinator, PersistenceStore, or centralized maintenance with StalkFun-specific duplicates.
- Do not redesign the narrative taxonomy, corpus rules, or T1-B product/X eligibility as part of the `normalized` regression fix.
- Do not edit applied StalkFun migrations merely to satisfy `SF-CR-03`.
- Do not add a new migration unless current schema inspection proves one is genuinely required by an accepted fix; none of the audited defects inherently requires a schema change.
- Do not add new third-party dependencies.
- Do not create or modify tests in this task.
- Do not perform unrelated formatting churn or broad refactors.

### 5.3 Preserve business semantics

All accepted fixes must retain the surrounding successful behavior: canonical StalkFun callout remains the only StalkFun-specific capital trigger; Pump wallet activity remains pre-arm only; all enabled tiers still execute through the same exact-size shared trading path; manual Telegram actions remain per-operator; Telegram failure remains isolated from capital; exit precedence remains unchanged; and CALLGRAPH capital enablement remains independent of StalkFun execution enablement.

---

## 6. Behavior Contract

1. **Single ownership:** extend existing helpers, ports, repositories and lifecycle owners; do not introduce a parallel duplicate implementation for dedupe, outcomes, persistence, Pump hydration, capital policy, exit policy, or CALLGRAPH startup.
2. **SQLite authority:** all durable reads/writes continue through the process-owned `PersistenceStore` and existing repository wrappers. No feature-local `aiosqlite` connection is allowed.
3. **Redis semantics:** do not move any new StalkFun correctness fact into Redis. Redis remains optional acceleration only.
4. **Unknown/error semantics:** malformed, missing, incomplete or unavailable evidence must remain unavailable/errored; it must not become zero, safe, confirmed, eligible, or a full-sell default.
5. **Capital isolation:** auxiliary CALLGRAPH outcome persistence may not abort or reclassify an otherwise valid StalkFun capital decision after the decision row is durable, but missing outcome linkage must be recoverable so the forward denominator is not silently lost.
6. **Precision:** principal accounting and StalkFun monetary aggregation must remain Decimal-safe from durable text through policy calculation.
7. **Idempotency:** outcome re-seeding and decision recovery must be safe to repeat after restart and must use deterministic existing identities rather than inventing a second ledger key.
8. **Lifecycle independence:** CALLGRAPH and Pump listener remain separately owned producers. StalkFun readiness depends on both where the TDD requires it; CALLGRAPH itself must not depend on Pump listener object existence.
9. **Pump fetch authority:** queue priority is scheduling metadata, not permission to bypass direct-flow ingest policy.
10. **Exit safety:** no non-positive sell percentage may reach the shared StalkFun sell executor; fallback and HOLD semantics remain explicit.
11. **No hidden hot-path I/O expansion:** fixes must not add Telegram, AI, nonessential provider, or unrelated database work to the armed post-call capital path.
12. **Cancellation:** preserve `asyncio.CancelledError` propagation in recovery/fail-soft wrappers consistent with existing coordinator patterns.
13. **Logging/observability:** record bounded reason/error codes and low-cardinality context; do not log secrets, signed transaction bytes, private keys, provider credentials, or unbounded payloads.
14. **Config ownership:** use existing StalkFun and shared config fields. Do not introduce duplicate aliases for an already-owned setting.

---

## 7. Required Changes and Pattern References

### 7.1 `SF-CR-01` — make StalkFun alert de-duplication single-gate and seconds-accurate

- Keep `check_duplicate_alert` as the shared duplicate-query implementation.
- Keep message-hash idempotency as a separate exact-message safeguard; do not merge it conceptually with time-window de-duplication.
- Keep the `STALKFUN_QUANTIFIED_NO_TRADE` hourly budget as an independent rate/budget guard.
- Remove the duplicate StalkFun-specific early time-window check once the common gate owns the configured StalkFun seconds window.
- At the common time-based duplicate gate, select `StalkFunAlertsConfig.dedupe_window_seconds` for every trigger in the existing StalkFun trigger family when StalkFun alert config is available.
- Preserve `duplicate_window_minutes` and action-aware composite-key behavior for all non-StalkFun triggers.
- Preserve existing fail behavior of the shared duplicate helper unless current source proves a separate defect; this task only fixes the effective window selection/duplication.
- Ensure the persisted effective trigger/action convention remains unchanged so historical `alerts_sent` rows continue to participate in duplicate detection correctly.
- **Pattern reference:** `src/degenscope_v2/alerting/alert_router.py` — `check_duplicate_alert`, `process_alert_queued_event`, action-aware PONS/TRADE_DECISION de-duplication, message-hash idempotency and `_persist_alert_result`.
- **Pattern reference:** `src/degenscope_v2/alerting/worker.py` + `src/degenscope_v2/core/config.py` — existing `StalkFunAlertsConfig` propagation; reuse it rather than reading config again inside the router.

### 7.2 `SF-CR-02` — make StalkFun CALLGRAPH outcome mutation exact-row only

- Preserve the existing deterministic StalkFun `call_outcome_id` construction that includes `call_id`, `decision_key`, outcome definition version and horizon.
- After the `INSERT OR IGNORE`, perform the existing provenance read by that exact `call_outcome_id`, not by the broader call/version/horizon tuple.
- Apply both StalkFun-specific UPDATE operations by exact `call_outcome_id` only.
- Preserve any pre-existing sibling outcome row for the same call/horizon, including generic CALLGRAPH or another decision-specific row.
- Do not alter the generic `seed_due_outcomes()` identity or generic measurement worker semantics.
- Do not modify schema uniqueness merely to compensate for a query-scoping bug.
- Preserve the existing transactional boundary so seed/read/update for the horizon remain atomic under the shared store.
- **Pattern reference:** `src/degenscope_v2/call_graph/outcomes.py` — `_stable`, `OutcomeProjector.seed_due_outcomes`, `OutcomeProjector.seed_stalkfun_outcomes` and the existing `repository.store.transactional()` boundary.
- **Pattern reference:** effective `callgraph_call_outcomes` schema — `call_outcome_id` is the primary row identity; the broader uniqueness contract includes signal-event identity and therefore must not be treated as an exact StalkFun decision identity.

### 7.3 `SF-CR-04` — separate Pump notification priority from transaction-fetch authorization

- Preserve the current single-reader WSS architecture, bounded notification dispatch, canonical signature de-duplication and retained-mint subscription model.
- Preserve broad BUY priority if it is still intentionally used only for queue scheduling.
- Remove priority itself as a reason to hydrate a transaction.
- Program-wide buy/sell notifications may fetch transactions only through the existing `direct_flow_ingest_enabled()` authorization implemented by `_should_fetch_transaction`.
- A retained open-position mint remains authorized through the existing retained-mint path.
- The StalkFun wallet acceleration lane may authorize its intended transaction fetch only when the notification is actually identified as originating from that explicit wallet-acceleration subscription; do not infer that identity from generic BUY classification.
- Do not introduce another WSS connection, another reader, or another program subscription.
- Preserve the existing behavior when `direct_flow_ingest_enabled()` is true.
- **Pattern reference:** `src/degenscope_v2/pumpfun/listener.py` — `_should_fetch_transaction`, current notification subscription-kind/identity routing, retained-mint ownership and the single-reader dispatcher.
- **Pattern reference:** `config/config.yaml` / Pump configuration — existing direct-flow ingest and StalkFun wallet-acceleration gates; reuse them as authority instead of adding a new flag.

### 7.4 `SF-CR-05` — keep cumulative StalkFun realized proceeds Decimal-safe

- Replace SQL-side REAL aggregation of confirmed StalkFun sell `amount_sol` with retrieval of the raw persisted amounts.
- Convert each valid raw amount through the coordinator’s existing Decimal conversion helper and aggregate with Decimal arithmetic.
- Preserve the current confirmed-real-StalkFun-sell filters: mint, `mode_id = StalkFunQuantified`, sell side, confirmed state, and non-simulated rows.
- Treat an empty result as zero proceeds.
- Treat malformed non-null monetary persistence as an accounting/reconciliation defect to surface, not as an implicit zero that could change principal-recovery state.
- Preserve the existing `remaining_principal` and `principal_recovered` business semantics after replacing the arithmetic substrate.
- Do not change how `amount_sol` is durably serialized elsewhere solely for this fix.
- **Pattern reference:** `src/degenscope_v2/stalkfun/coordinator.py` — `_decimal_value`, existing Decimal principal calculations and `_supervise_open_positions`.
- **Pattern reference:** `src/degenscope_v2/stalkfun/repository.py` — `_json` Decimal preservation demonstrates the subsystem’s existing exact-decimal persistence convention.

### 7.5 `SF-CR-06` — close the typed CALLGRAPH projection port

- Add `get_callout_projection` to `CalloutRankPort` with the same asynchronous input/output contract provided by the concrete `CallGraphRepository` method used by StalkFun.
- Keep the live `_decide()` projection access as a required typed dependency; do not weaken it into a generic `getattr`/`Any` fallback merely to silence typing.
- Preserve any intentionally defensive callable check in degraded/recovery-only code if current recovery compatibility requires it, but the production Protocol must describe the real required dependency.
- Re-run mypy after the signature is corrected and update only genuine callers/implementations required by the Protocol change.
- **Pattern reference:** `src/degenscope_v2/stalkfun/coordinator.py` — existing Protocol-style ports such as the trading/trade-watch dependencies and the direct `_decide()` use of `get_callout_projection`.
- **Pattern reference:** `src/degenscope_v2/call_graph/repository.py` — concrete `CallGraphRepository.get_callout_projection`; its current signature is the contract to mirror rather than inventing a new one.

### 7.6 `SF-CR-07` — make post-decision outcome seeding fail-soft without losing denominator recovery

- Keep the durable StalkFun decision insert as the authoritative point after which an auxiliary CALLGRAPH outcome persistence failure must not unwind the canonical decision or turn into a capital execution failure.
- Wrap the live `_seed_forward_outcomes` call at the post-decision seam with cancellation-safe, bounded failure handling.
- On an outcome-seed failure, record a stable StalkFun/CALLGRAPH outcome-link error state and structured bounded log context; do not emit `STALKFUN_QUANTIFIED_EXECUTION_FAILED`, because no capital execution failed.
- Continue the existing arm/decision/capital progression when the decision itself is durable and all independent capital gates pass.
- Close the denominator guarantee by adding a bounded startup-recovery pass that re-ensures forward outcome rows for persisted StalkFun decisions using the canonical CALLGRAPH projection and the same `OutcomeProjector.seed_stalkfun_outcomes` method.
- Reuse deterministic outcome identity and `INSERT OR IGNORE` semantics so re-ensuring an already-linked decision is idempotent.
- Prefer an existing bounded repository decision iterator/query if one exists. If it does not, add the smallest repository-owned bounded/pageable decision query needed by recovery; do not query SQLite ad hoc from `web/main.py` and do not create a second outcome queue/table unless current code proves it necessary.
- Recovery must preserve provider-created-time semantics: never substitute local arrival time for missing provider `t0`.
- Recovery must preserve configured StalkFun caller identity checks and canonical CALLGRAPH projection requirements.
- Make unresolved outcome-link recovery visible through the existing StalkFun runtime error/status surface. Do not expose high-cardinality IDs or secrets through `/system/status`.
- Startup must not report fully recovered StalkFun entry readiness while its required local recovery phase is still running. A transient live outcome seed after readiness may fail-soft as above and converge through the durable recovery path on restart.
- Preserve the existing rule that `asyncio.CancelledError` propagates.
- **Pattern reference:** `src/degenscope_v2/stalkfun/coordinator.py` — `_recover_missing_decisions`, `_recover_execution_claims`, `_run_startup_recovery`, `_entry_prerequisites_ready`, `_last_error_code` and the current recovery barrier.
- **Pattern reference:** `src/degenscope_v2/stalkfun/repository.py` — `insert_decision` and existing idempotent PersistenceStore-backed repository methods.
- **Pattern reference:** `src/degenscope_v2/call_graph/outcomes.py` — `OutcomeProjector.seed_stalkfun_outcomes` deterministic idempotent row creation.

### 7.7 `SF-CR-08` — prevent zero/non-positive principal SELL from reaching execution

- In `_principal_sell_percentage`, return unavailable for a missing, zero, or negative solved percentage.
- Retain the existing positive upper bound at 100 percent.
- Preserve existing policy behavior when exact principal recovery is unavailable: use the configured one-time fallback only when the route is healthy and fallback has not been consumed; otherwise HOLD with the existing unavailable reason semantics.
- Add a second invariant check in the shared `execute_stalkfun_exit` boundary so a StalkFun partial sell is accepted only for a strictly positive percentage within the valid upper bound.
- Remove/avoid any StalkFun-specific truthiness/default behavior that can reinterpret zero as the default full-sell percentage.
- Preserve `SELL_ALL` behavior for genuine full-exit reason codes and preserve all exit precedence.
- Do not change the configured principal fallback percentage or principal trigger multiple.
- **Pattern reference:** `src/degenscope_v2/stalkfun/exit_supervisor.py` — `StalkFunExitSupervisor.evaluate`, `_principal_sell_percentage` and the existing principal fallback/HOLD policy.
- **Pattern reference:** `src/degenscope_v2/trading/coordinator.py` — `execute_stalkfun_exit` as the shared public boundary that owns final StalkFun sell validation and quantity execution.

### 7.8 `SF-CR-09` — repair narrative normalized-text state without redesigning classification

- Make `classify_narrative_assessment` use one consistently defined normalized full-text value wherever later state/primary selection requires normalized text.
- Preserve the current clause-preserving normalization/matching flow introduced by the prior remediation; do not collapse it back to a naive whole-string matcher.
- Preserve the current classifier version, labels, rule IDs/evidence, provenance/origin signals and T1-B eligibility semantics unless current code contains a separate compile/runtime inconsistency directly caused by the same rename.
- Blank text must classify through the existing UNKNOWN/unavailable semantics; nonblank unmatched text must follow the existing OTHER/unknown-evidence semantics. Do not invent a new label.
- Keep classification deterministic, versioned, LLM-free and I/O-free.
- **Pattern reference:** `src/degenscope_v2/stalkfun/policy.py` — `classify_narrative_assessment`, the current normalization helper(s), `_assessment_state`, rule tables and primary-label ordering.
- **Pattern reference:** `src/degenscope_v2/stalkfun/models.py` — `NarrativeAssessment` as the typed output contract to preserve.

### 7.9 `SF-CR-10` — make principal quote solving convergence-driven and avoid redundant quotes

- Preserve the initial full-position quote as the proof that the target is achievable and as the initial known target-satisfying upper bracket.
- Maintain the invariant that the lower side is not known to satisfy the target and the upper side is known to satisfy the target whenever the search continues.
- Replace the fixed 12-iteration count as the sole approximation boundary with convergence of the maintained integer quantity bracket.
- If the existing codebase already owns a shared relative quote/quantity tolerance, reuse that as an additional early-stop condition. Do not invent a new operator-facing configuration field solely for this local fix.
- Keep a hard bounded iteration ceiling as defensive protection against a logic regression or pathological route behavior, but reaching that ceiling must not silently pretend an unconverged bracket is exact.
- Cache/reuse the quote associated with the current known-satisfying upper endpoint. Do not issue an extra final sequential quote when the cached endpoint quote is already the one being returned.
- If the final upper quantity has not itself been quoted because the search moved the lower bound, obtain only the one quote needed to validate the returned result.
- Preserve current explicit states for route unavailable, solver unavailable, full quote below target and solved result; do not convert quote failure into a successful zero percentage.
- The returned quantity must remain the minimum proven/practical target-satisfying quantity under the chosen convergence rule, and the returned sell percentage must continue to derive from raw token quantity rather than SOL amount.
- **Pattern reference:** `src/degenscope_v2/trading/coordinator.py` — `quote_stalkfun_principal_recovery`, existing route-quote error taxonomy and raw-quantity-to-percentage calculation.
- **Pattern reference:** the same module’s bounded trading/retry conventions — use named internal constants or an existing shared tolerance if present; do not scatter new magic values or add an unrelated config surface.

### 7.10 `SF-CR-11` — thread `StrategyDecision` into shared buy policy

- Add the existing `StrategyDecision` object to the `evaluate_buy_policy` input contract.
- Update every real caller of `evaluate_buy_policy` to supply the actual decision already in scope; do not reconstruct a second decision object inside the policy helper.
- Keep the existing metadata-driven `exact_amount_no_downsize` behavior: when absent, ordinary strategies retain the current downsize policy; when true, StalkFun remains exact-size/no-downsize.
- Preserve all existing tradeability, quote freshness, wallet balance, reserve, position-cap and capital-allocation checks.
- Do not special-case the strategy name inside generic capital policy when the existing decision metadata already expresses the required behavior.
- Preserve the wallet-capital lock around the StalkFun entry path and the final fresh-balance guard.
- **Pattern reference:** `src/degenscope_v2/trading/coordinator.py` — `_execute_buy` already owns the real `StrategyDecision`; `evaluate_buy_policy` owns shared tradeability/capital allocation; `execute_stalkfun_entry` already creates the StalkFun decision metadata used by the shared path.

### 7.11 `SF-CR-12` — make CALLGRAPH startup independent from Pump listener existence

- In both the trading-enabled branch and the intelligence/discovery branch of `web/main.py`, start `callgraph_runtime` whenever the runtime is configured/non-null, regardless of whether `pumpfun_listener` exists.
- Keep CALLGRAPH start after its dependencies and StalkFun canonical sink/binding have been constructed so startup cannot race a missing consumer seam.
- Keep Pump listener start and Pump subscription ACK waiting inside the Pump listener branch.
- Keep StalkFun coordinator startup dependent on the required Pump readiness barrier when StalkFun is enabled.
- If CALLGRAPH exists but Pump listener does not, CALLGRAPH must still run; StalkFun must remain degraded/not entry-ready because its Pump source readiness is independently unresolved.
- Ensure `callgraph_runtime.stop` cleanup registration is tied to CALLGRAPH runtime ownership, not to Pump listener existence.
- Do not start CALLGRAPH twice if a pre-existing lifecycle path already starts it elsewhere; claim-verify all current start sites before editing.
- Preserve current trading/intelligence worker activation policy and do not enable unrelated workers.
- **Pattern reference:** `src/degenscope_v2/web/main.py` — existing construction/binding of `callgraph_runtime`, `lifecycle.register_cleanup(...)`, Pump listener readiness, StalkFun coordinator startup and other independently lifecycle-owned providers/workers.
- **Pattern reference:** `src/degenscope_v2/call_graph/runtime.py` — `CallGraphRuntime.start/stop` as the runtime’s own lifecycle contract.

### 7.12 `SF-CR-03` — explicit non-change: do not add partial-schema retention behavior

- Re-open `PersistenceStore.prune_stalkfun_quantified`, `persistence/sqlite.py` startup migration/schema verification and central maintenance registration only to confirm the audited startup contract is still current.
- If startup still applies/verifies all migrations before maintenance begins, make **no code change** for `SF-CR-03`.
- Do not convert a fail-fast schema-integrity model into permissive partial-schema operation to satisfy an automated scanner.
- If current source has materially changed so maintenance can legitimately run against a partially installed StalkFun schema, stop and report that discrepancy before changing this verdict; that would be a new architecture fact, not an assumed extension of this prompt.
- **Pattern reference:** `src/degenscope_v2/persistence/sqlite.py` — ordered checksummed migrations, schema application and integrity verification before workers.
- **Pattern reference:** `src/degenscope_v2/persistence/maintenance_coordinator.py` and `web/main.py` — lifecycle-owned central maintenance and StalkFun external-family registration.

---

## 8. Implementation Rules

1. Work directly on `main` in accordance with `AGENTS.md`; do not create a worktree or parallel branch unless the user explicitly changes that instruction.
2. Runtime closure comes first. Before static verification, re-inspect the actual producer → consumer → persistence → recovery → lifecycle path touched by each fix.
3. Prefer minimal corrective edits in existing owners. Do not create “v2”, “fixed”, “safe”, or alternate implementations beside the current path.
4. Preserve current public/typed contracts unless the accepted finding explicitly requires correcting one, as with `CalloutRankPort` and `evaluate_buy_policy`.
5. Keep database writes under existing repository/PersistenceStore transaction and retry patterns. Do not duplicate retry loops or create feature-local sessions.
6. Do not modify effective configuration unless source inspection proves one accepted fix cannot use the already-existing setting. `SF-CR-01`, `04`, `08`, `10`, and `11` must reuse existing StalkFun/shared configuration and metadata contracts.
7. Do not add a migration for a pure SQL predicate, Decimal aggregation, Protocol, lifecycle, solver, or function-parameter fix.
8. Preserve stable reason codes where they already exist. Introduce a new low-cardinality reason/error code only when the outcome-recovery closure needs a state that current status cannot represent truthfully.
9. Any new recovery query must be bounded/pageable and repository-owned. Do not scan an unbounded decisions table on every live decision or hot-path event.
10. Auxiliary outcome recovery must not add synchronous nonessential work to the armed callout-to-buy latency path.
11. Do not expose transaction bytes, signatures beyond existing bounded public identifiers, wallet secrets, environment values or provider credentials in new logs/status output.
12. Remove dead local branches or duplicate checks made obsolete by these fixes only when their ownership is unambiguous, especially the redundant early StalkFun time-window duplicate check. Do not perform speculative cleanup outside the touched runtime seams.
13. Preserve the already-remediated rank, holder-cost, flow, distinct-seller and operator-readiness behavior listed in §3.1.
14. If an accepted fix reveals an inseparable adjacent local defect in the same owned producer/consumer path, fix it in this task and record it in the final report. Do not defer a code-verifiable current-slice defect to a fictional follow-up owner.

---

## 9. Verification Plan

### 9.1 Runtime/source closure inspection — mandatory before static gates

After implementation and before running verification commands, re-open the final changed source and confirm all of the following from the actual code:

- StalkFun time-window de-duplication reaches one shared duplicate query using seconds while non-StalkFun behavior still uses the generic minutes contract.
- `seed_stalkfun_outcomes` can read/update only the deterministic row it seeded for that decision/horizon.
- Pump queue priority cannot authorize generic transaction hydration when direct-flow ingest is disabled.
- cumulative confirmed StalkFun proceeds contain no REAL/float aggregation before principal math.
- `CalloutRankPort` and the concrete projection repository agree.
- a post-decision outcome seed failure cannot propagate as a capital execution failure, and persisted decisions have a bounded idempotent recovery route for missing outcome linkage.
- no zero/non-positive principal partial-sell percentage can reach `execute_stalkfun_exit` as a valid sell.
- `classify_narrative_assessment` contains no undefined normalized-text reference and retains current deterministic rules.
- principal quote solving no longer depends semantically on exactly 12 iterations and avoids an unnecessary final quote when the target-satisfying endpoint quote is already available.
- `evaluate_buy_policy` receives and uses the real decision object from its caller.
- CALLGRAPH start/stop lifecycle is independent of Pump listener object existence in both startup branches, while StalkFun still waits for required Pump readiness.
- `SF-CR-03` remains a no-change when the verified fail-fast schema/maintenance contract is unchanged.

### 9.2 Static/source-quality gates

Run the repository’s current Poetry commands from the repository root, with **mypy highest priority**:

1. `poetry run mypy src/`
2. `poetry run black src/ --check`
3. `poetry run ruff check src/`
4. `poetry run python -m compileall src/degenscope_v2`
5. `git diff --check`
6. inspect `git status --short` and the final diff to confirm no unintended files, secrets, tests, generated artifacts or broad formatting churn were introduced.

Resolve every new type/import/lint/format failure introduced by this task. If a command exposes an unrelated pre-existing failure, prove it is unrelated by path/error provenance and report it separately rather than changing unrelated source.

### 9.3 Tests

Do **not** create or modify tests for this task and do not change `.gitignore` to force-add local tests. The user explicitly prioritized completion of the crashed runtime remediation and static verification. Do not run the full test suite. If the checkout already contains a tiny tracked non-test validation command that is part of normal source verification, it may be run, but it is not required to close this prompt.

---

## 10. Acceptance Evidence Contract

The final completion report must be evidence-first and must contain:

1. **Implemented changes:** each changed file and the exact accepted finding(s) it closes.
2. **Finding disposition:** a table for `SF-CR-01` through `SF-CR-12` showing `FIXED` for the eleven accepted findings and `REJECTED / NO CHANGE` for `SF-CR-03`, unless a source-drift discrepancy was proven before implementation.
3. **Behavior delta:** concise before/after statements for dedupe, outcome identity, Pump hydration authority, Decimal accounting, typed projection, outcome recovery, principal sell safety, narrative classification, quote solver, buy-policy threading and CALLGRAPH lifecycle.
4. **Preservation proof:** state that the §3.1 rank/coverage, holder-cost, watched-supply/overhang, distinct-seller, operator-readiness and centralized-maintenance closures were re-inspected and not regressed.
5. **Static evidence:** exact commands and pass/fail results for mypy, Black, Ruff, compileall and `git diff --check`.
6. **Tests:** explicitly state that no tests were created/modified and the full suite was intentionally not run under this task contract.
7. **Source claims re-verified:** list any referenced symbol/signature that differed from the audited `7b3aace` baseline and how the implementation was adapted.
8. **Discrepancies:** any accepted finding that could not be implemented exactly because current source disproved the baseline premise, with the concrete current source evidence and safe resolution.
9. **Risks/follow-ups:** only genuine residual external/product risks. A local current-slice implementation defect is not a follow-up item; fix it before completion.
10. **Git state:** final commit SHA on `main` and confirmation that no unrelated changes were included.

Do not claim deployment readiness if any P0 accepted finding remains open, mypy has a newly introduced error, startup ownership is ambiguous, outcome recovery can permanently lose denominator rows, or a non-positive StalkFun sell percentage can still reach execution.

---

## 11. Deliverables

- Corrective production source changes for all eleven ACCEPT findings.
- Any minimal adjacent typed/repository/observability change required to close those exact runtime contracts.
- No change for `SF-CR-03` when current fail-fast schema architecture matches the audited baseline.
- No new dependency, parallel runtime, duplicate config, unnecessary migration, or test file.
- One final commit on `main` containing only this remediation and any inseparable adjacent closure.
- Final verification summary satisfying §10.

---

## 12. Requirement Traceability

| Requirement | Owning seam(s) | Completion condition |
| --- | --- | --- |
| `SF-CR-01` | `alert_router.py`, existing StalkFun config/worker plumbing | One shared seconds-accurate StalkFun time-window gate; generic alert behavior preserved. |
| `SF-CR-02` | `call_graph/outcomes.py` | StalkFun provenance read and both updates use exact deterministic row identity only. |
| `SF-CR-03` | `sqlite.py`, `store.py`, maintenance owner | Audited fail-fast schema contract confirmed; no defensive partial-schema churn. |
| `SF-CR-04` | `pumpfun/listener.py` | Priority no longer bypasses transaction-fetch authorization; wallet acceleration remains explicit. |
| `SF-CR-05` | `stalkfun/coordinator.py` | Realized proceeds aggregated from raw persisted values with Decimal arithmetic only. |
| `SF-CR-06` | `stalkfun/coordinator.py`, `call_graph/repository.py` | Protocol and concrete projection method agree under mypy. |
| `SF-CR-07` | `stalkfun/coordinator.py`, `stalkfun/repository.py` if needed, `call_graph/outcomes.py`, status surface if needed | Live outcome seed is fail-soft after durable decision, missing linkage is bounded/idempotently recoverable, and no product execution failure is fabricated. |
| `SF-CR-08` | `stalkfun/exit_supervisor.py`, `trading/coordinator.py` | Non-positive partial sell cannot produce/execute a StalkFun sell; existing fallback/HOLD/full-exit semantics preserved. |
| `SF-CR-09` | `stalkfun/policy.py`, typed model output | Narrative assessment no longer raises from undefined normalized text and current classifier semantics remain unchanged. |
| `SF-CR-10` | `trading/coordinator.py` | Principal solver is bracket-convergence driven, bounded, and reuses a valid endpoint quote. |
| `SF-CR-11` | `trading/coordinator.py` | Real `StrategyDecision` reaches shared buy policy; exact-no-downsize metadata works without strategy-name special casing. |
| `SF-CR-12` | `web/main.py`, `call_graph/runtime.py` | CALLGRAPH starts/stops independently of Pump listener existence; StalkFun Pump readiness remains independently enforced. |
| Preserve prior remediation | `stalkfun/coordinator.py`, `stalkfun/policy.py`, `stalkfun/exit_supervisor.py`, persistence maintenance | §3.1 behaviors remain intact after the diff. |

---

## 13. Mandatory Claim Verification Gate — Execute Before Writing Any Code

Before the first source edit, perform a **freshness check of every material claim in this prompt against the current `main` checkout**. This is not permission to repeat the entire prior investigation; it is a guard against implementing a stale diagnosis.

You must:

1. Confirm current `HEAD` and compare it with the audited baseline `7b3aace676c5a896dfc2a7fdbd72e86e32fa8e0a`.
2. Open the pertinent current modules and verify that every referenced file, class, function, Protocol, config field, table identity and lifecycle relationship actually exists under the names used here.
3. Confirm the current signatures of `check_duplicate_alert`, `OutcomeProjector.seed_stalkfun_outcomes`, `CallGraphRepository.get_callout_projection`, `CalloutRankPort`, `_seed_forward_outcomes`, `StalkFunExitSupervisor._principal_sell_percentage`, `classify_narrative_assessment`, `quote_stalkfun_principal_recovery`, `evaluate_buy_policy`, `_execute_buy`, `execute_stalkfun_exit`, and `CallGraphRuntime.start/stop` before editing callers.
4. Confirm the effective `callgraph_call_outcomes` schema after all current migrations rather than relying on the original migration alone.
5. Confirm that `StalkFunAlertsConfig.dedupe_window_seconds`, the Pump direct-flow ingest gate, the wallet-acceleration subscription gate, and the existing StalkFun exact-no-downsize decision metadata still have the relationships described above.
6. Confirm that the §3.1 preserve-not-redesign seams are still present and materially equivalent before touching adjacent code.
7. Confirm that production startup still applies/verifies migrations before centralized maintenance; if so, retain the `SF-CR-03` REJECT verdict.
8. Follow each edited producer to its immediate consumer and lifecycle/recovery owner so a signature fix does not leave a downstream contract broken.
9. Search for all callers before changing a function/Protocol signature; do not assume the named caller is the only one.
10. Flag any discrepancy or uncertainty **before implementing the affected item**. State the exact current path/symbol and why it changes the instruction. Continue unaffected accepted fixes rather than discarding the whole task.

If the current code matches the audited premises, proceed directly with implementation. Do not downgrade these verified local defects back into hypotheses, do not defer them to another agent, and do not stop at a plan. The task is complete only when the owned runtime fixes are landed and the final static/source-quality evidence is reported.
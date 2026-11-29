# Prompt 39 — Repository Maintenance, Configuration Consolidation, and Runtime Debt Remediation

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_39`
- **Task Type:** `prompt_pack_child`
- **Priority:** P0
- **Depends on:** completed Prompt 27 on current `main`; current `AGENTS.md`, configuration,
  schema, runtime and test state. Prompt 38 is not a dependency for this task.
- **Owned findings:** `DEBT-01` through `DEBT-09` in the findings matrix below.
- **Allowed production change:** canonical configuration models and startup wiring, Telegram
  Bot lifecycle ownership, proven dead/duplicate helper cleanup, classified exception handling,
  CALLGRAPH stage-work health/retention/scheduling, focused tests, and directly affected docs.
- **No migration expected:** use the existing schema unless a raw schema inspection proves an
  additive migration is required for a field that cannot be represented safely; never edit a
  historical migration in place.
- **Done-when:** one typed configuration authority, one lifecycle-owned Telegram Bot, no
  unsafe internal orphan/duplicate paths, explicit boundary failure behavior, bounded and
  diagnosable stage-work backlog, and all current Prompt 27 behavior preserved end to end.

## 2) Authority, Objective, and Business Context

Read `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/project-rules-and-memories.md`,
`.agents/skills/degenscope-policy/SKILL.md`,
`.agents/skills/degenscope-agent-efficiency/SKILL.md`,
`pyproject.toml`, and `Resources-tracked/prompts/prompt_structure.md` before editing.

The objective is to remediate the repository maintenance and runtime-integrity debt exposed
by the Prompt 27 post-task review. The work is not permission for a broad rewrite. It must
remove duplicated authorities and proven internal dead paths, make lifecycle and failure
contracts explicit, and make the observed CALLGRAPH backlog measurable and safely maintainable.

Authority order for every decision is:

1. Live source, effective configuration, schema/migrations, tests, logs, and persisted state.
2. The verified findings in this prompt and the Prompt 27 completion evidence.
3. The repository prompt structure and knowledge-base contracts.
4. Existing DegenScope patterns named under each change.
5. External projects only as reference patterns; never as implementation authority.

Preserve SQLite as durable authority, Redis as optional cache/coordination, disabled or
zero-budget AI defaults, independent kill switches, no-capital/no-broadcast boundaries, and
the existing eight-family CALLGRAPH Telegram product contract.

## 3) Evidence and Findings Matrix

| Finding | Verified observation | Severity | Required response | Status |
| --- | --- | --- | --- | --- |
| `DEBT-01` | The checkout contains 440 Python files and approximately 217,817 source lines. Size increases review blast radius but is not itself proof of dead code. Ruff found no unused imports or locals. | medium | Keep cleanup evidence-based; do not perform a size-driven rewrite. | repo-verified |
| `DEBT-02` | Vulture at high confidence reported only magic-method or exception-context parameters. Forty-four module-level definitions have no second textual reference in `src` plus `tests`; public routes, exports, dynamic callers, and compatibility APIs are mixed into that set. | low/medium | Classify candidates against all reachability surfaces before deleting anything. | repo-verified |
| `DEBT-03` | `core/config.py` defines seven configuration type names also defined in runtime modules: `TradingRpcConfig`, `CoordinatorConfig`, `BagsTraderConfig`, `PriorityFeeConfig`, `MeteoraTraderConfig`, `SlippageConfig`, and `RefreshConfig`. Their fields and defaults differ. | high | Make the Pydantic `EffectiveConfig` tree the sole authority and remove dictionary-based reconstruction. | repo-verified |
| `DEBT-04` | `web/main.py` converts `config.model_dump()` through `create_*_config_from_dict()` factories before constructing trading and refresh components. | high | Pass canonical typed models or explicitly typed cross-section dependencies directly. | repo-verified |
| `DEBT-05` | `telegram/bot.py::get_bot()` maintains a singleton while `AlertWorker.start()` calls `initialize_telegram_bot()` again. `AlertWorker.stop()` stops its task but does not close that Bot. | high | Share one Bot instance and register one idempotent lifecycle shutdown. | repo-verified |
| `DEBT-06` | Token, associated-token, system-program, and compute-budget conversion helpers are repeated in trading modules while program constants already exist in `shared/constants.py`. | medium | Consolidate only equivalent helpers while preserving required-vs-default validation semantics. | repo-verified |
| `DEBT-07` | The source contains 24 `except Exception: pass` handlers and 75 bare-pass handlers. Many are cancellation or parser fallbacks; some boundary handlers can hide operational failure. | medium/high | Classify every handler and repair only those whose current contract is unsafe or silent. | repo-verified |
| `DEBT-08` | The live `callgraph_stage_work` snapshot contains 268,839 pending, 3,297 dead, 5 retry, and 4 processing rows. This is operational backlog, not permission to delete durable facts. | high operational risk | Add bounded backlog health, fair scheduling, and terminal-dead retention through existing maintenance. | repo-verified snapshot |
| `DEBT-09` | `legacy` markers, disabled chains, compatibility aliases, and optional lanes are present by design in several subsystems. | low deletion risk but high regression risk | Preserve intentional compatibility and disabled definitions unless reachability and ownership prove safe retirement. | repo-verified |

Prompt 27 remains the regression baseline. Its shared `AlertWorker`/router path, immutable
candidate rendering, freshness suppression, retry/dead-letter synchronization, callback
contracts, and eight-family mapping must remain behaviorally unchanged.

## 4) Current Codebase Anchors and Pattern References

- `src/degenscope_v2/core/config.py` — `EffectiveConfig`, `TradingConfig`, nested Pydantic
  models, validators, `load_config`, environment interpolation, and redaction.
- `src/degenscope_v2/web/main.py` — lifecycle-owned startup object graph and cleanup registration.
- `src/degenscope_v2/core/trading_rpc.py` — `TradingClient`, blockhash lifecycle, and
  `get_compute_budget_program`.
- `src/degenscope_v2/trading/sender.py` — `SenderClient` endpoint, TPS and tip-account contract.
- `src/degenscope_v2/trading/priority_fee_manager.py` — fee manager runtime contract.
- `src/degenscope_v2/trading/bags_dbc_trader.py` — Bags runtime and transaction optimizer seam.
- `src/degenscope_v2/trading/meteora_damm_v2_trader.py` — Meteora program and retry contract.
- `src/degenscope_v2/trading/slippage_engine.py` — adaptive slippage consumer.
- `src/degenscope_v2/trading/coordinator.py` — coordinator configuration and alert-policy use.
- `src/degenscope_v2/trading/background_refresh.py` — refresh configuration and worker lifecycle.
- `src/degenscope_v2/shared/constants.py` — canonical program constants.
- `src/degenscope_v2/alerting/telegram_client.py` — Bot construction and send/retry helper.
- `src/degenscope_v2/telegram/bot.py` — current singleton and test reset seam.
- `src/degenscope_v2/alerting/worker.py` — shared alert worker startup, processing, and stop.
- `src/degenscope_v2/core/lifecycle.py` — reverse-order cleanup and cancellation behavior.
- `src/degenscope_v2/call_graph/pipeline.py` — `DurableStageCoordinator`, leases, retries,
  consumer rotation, and `callgraph_stage_work` ownership.
- `src/degenscope_v2/call_graph/runtime_operations.py` — runtime health and stage-work summaries.
- `src/degenscope_v2/persistence/store.py` — long-lived SQLite owner, transactions, retries,
  and bounded query execution.
- `src/degenscope_v2/persistence/maintenance_coordinator.py` — lifecycle-owned retention loop.
- `src/degenscope_v2/persistence/sqlite.py` and migration `018_callgraph_stage_work.sql` —
  schema and allowed durable stage-work states.
- `config/config.yaml` — current typed configuration source and disabled/safety defaults.
- `tests/` — local ignored contract tests; inspect existing selectors before adding assertions.

## 5) Ownership and Dependency Closure

| Requirement | Change | Producer | Consumer | Lifecycle owner | Residual owner |
| --- | --- | --- | --- | --- | --- |
| Canonical configuration | Changes 1–3 | `load_config` / `EffectiveConfig` | startup constructors and runtime components | `web/main.py` lifecycle | none |
| Telegram Bot ownership | Change 4 | shared Bot factory | webhook, callbacks, workers, `AlertWorker` | `LifecycleManager` | none |
| Dead/duplicate cleanup | Change 5 | module definitions and exports | in-repo callers, tests, decorators, CLI | module/import lifecycle | external API only if proven |
| Failure contracts | Change 6 | provider, persistence, monitoring boundaries | callers and status/metrics | owning worker/service | none |
| Stage backlog health | Changes 7–9 | `DurableStageCoordinator` and store | runtime status, maintenance, operators | CALLGRAPH runtime and maintenance coordinator | none |
| Prompt 27 compatibility | Change 10 | existing candidate/alert producers | shared router/worker/Telegram | existing lifecycle | none |

No responsibility may be transferred to a future prompt merely because it is adjacent. If a
claim or owner differs from live source, record the discrepancy before continuing.

## 6) Scope and Behavior Contract

### In scope

- Consolidating the seven duplicated configuration type families around `EffectiveConfig`.
- Removing raw dictionary-to-runtime configuration reconstruction from startup.
- Sharing one lifecycle-owned Telegram Bot instance.
- Removing only proven internal dead definitions, stale exports, and equivalent duplicate helpers.
- Repairing silent boundary failures while preserving intentional fallback and cleanup behavior.
- Adding bounded stage-work health, fair scheduling, and terminal-dead retention.
- Focused tests, source-quality gates, local safe restart evidence, and discrepancy updates.

### Out of scope and non-goals

- No new provider, API client, polling worker, queue transport, Redis authority, or Telegram Bot.
- No new trading behavior, capital enablement, signer, broadcaster, or policy promotion.
- No re-enabling of disabled chains, AI, optional providers, or follow mutations.
- No deletion of pending, retry, processing, or stage-event rows as a backlog shortcut.
- No edits to historical migrations in place.
- No removal of disabled-lane definitions, migration compatibility, or externally reachable APIs
  without a complete reachability and rollback proof.
- No broad formatting-only rewrite or unrelated subsystem redesign.

### Required states

Disabled, unavailable, stale, contradictory, malformed, unauthorized, retryable, terminal,
and unknown outcomes remain distinct. They must never become successful, empty-success, zero,
false, complete, eligible, or silently ignored results.

## 7) Interfaces, Data, and Lifecycle Contract

### Configuration interface

- `EffectiveConfig` remains the typed root returned by `load_config`.
- `TradingRpcConfig` owns RPC URL, blockhash refresh, and confirmation metadata timing.
- `TradingSenderConfig` owns Sender URL, TPS limit, and tip accounts.
- `PriorityFeeConfig` owns fee/tip limits and multipliers; the RPC endpoint is supplied from
  `TradingRpcConfig` at construction and is not copied into another config model.
- `BagsTraderConfig` owns Bags API, auth, slippage mode, and retry/dedupe settings; program IDs
  come from one typed `TradingProgramsConfig` instead of repeated nested values.
- `MeteoraTraderConfig` owns Meteora API, slippage, retry count, backoff, and balance retry
  settings; program IDs come from the same typed program configuration.
- `SlippageConfig` remains canonical with the existing YAML names `default_bps`, `min_bps`,
  `max_bps`, `aggressive_bps`, and `conservative_bps`.
- `CoordinatorConfig` owns coordinator controls. Alert notification policy and Telegram launch
  limits remain sourced from their existing top-level typed sections and are passed explicitly,
  not duplicated into a second config object.
- `RefreshConfig` owns refresh interval, enabled state, and concurrency limit.
- Existing YAML paths, defaults, validation, environment interpolation, redaction, and secret
  handling remain compatible unless a verified discrepancy requires a documented correction.

### Runtime constructor interface

- `TradingClient` consumes canonical `core.config.TradingRpcConfig`.
- `SenderClient` consumes canonical `core.config.TradingSenderConfig`.
- `PriorityFeeManager` consumes canonical fee settings plus the canonical RPC endpoint.
- Bags and Meteora traders consume canonical settings plus the typed program configuration.
- `SlippageEngine` consumes canonical `core.config.SlippageConfig` without field-name adapters
  that recreate defaults.
- `TradingCoordinator` consumes canonical coordinator settings plus explicit typed alert policy
  and launch-limit dependencies where those values currently live outside `trading.coordinator`.
- `BackgroundRefreshManager` consumes canonical refresh settings.
- `web/main.py` constructs this object graph directly from the already validated `EffectiveConfig`.

### Telegram lifecycle interface

- `get_bot(config)` remains the shared singleton acquisition seam.
- `initialize_telegram_bot` remains the only Bot-construction helper.
- Add or retain one awaitable shared shutdown seam for lifecycle cleanup; shutdown is idempotent.
- `AlertWorker` receives or reuses the shared Bot and never creates a second Bot.
- Worker stop cancels and joins the worker loop but does not independently invalidate the shared
  Bot; lifecycle shutdown closes it once after dependent consumers stop.
- Webhook parsing, callback ACK, manual-trading UX, send retry, limiter, media, and destination
  contracts remain unchanged.

### Stage-work interface

- `callgraph_stage_work` remains durable authority with its existing states and lease columns.
- Pending, retry, and processing work is never automatically purged.
- Terminal `dead` rows may be retained/pruned only through the existing maintenance owner,
  using the existing SQLite transaction and the existing callgraph telemetry retention window.
- Stage events remain durable when dead work is pruned; no orphaned or fabricated facts are created.
- Backlog status is bounded by fixed consumer/state dimensions and reports counts, oldest age,
  retry age, dead age, last progress, and disabled-consumer state without raw identities.
- Scheduling keeps alert and signal work responsive while enforcing bounded consumer fairness;
  one urgent claim per consumer rotation is the default invariant, followed by normal rotation.
- Lease recovery, idempotency, retry delay, cancellation, restart, and replay remain durable and
  deterministic.

## 8) Required Changes and Pattern References

### Change 1 — Make the validated configuration tree authoritative

- **Current seam:** `core/config.py` contains canonical Pydantic models while several runtime
  modules define same-named dataclasses with different fields and defaults.
- **Required delta:** extend canonical models only where runtime-required fields are missing and
  remove duplicated runtime configuration classes after all callers are migrated.
- **Interface/data:** preserve YAML names and add typed `TradingProgramsConfig` for configured
  compute-budget, token, associated-token, system, and Meteora program IDs.
- **Ownership:** `load_config` validates; `EffectiveConfig` owns values; runtime constructors
  consume typed nested models.
- **Failure/safety:** invalid fields fail during config validation; no constructor invents a
  replacement default or converts unavailable secrets into usable values.
- **Persistence/replay:** configuration changes must not rewrite durable stage, alert, trade,
  or candidate facts; config hashes and redaction remain stable where values are unchanged.
- **Boundedness/backpressure:** retain all existing field constraints and queue/provider limits;
  do not increase budgets to make startup or backlog checks pass.
- **Verification:** add model-field parity, validation, default, environment, and redaction
  tests using the current YAML and representative overlays.
- **Rollback:** preserve a typed compatibility boundary until all in-repo callers are migrated;
  rollback restores the prior constructor adapter without restoring a second authority.
- **Pattern reference:** `core/config.py::EffectiveConfig`, `load_config`, nested validators,
  and `JupiterConfig` normalization establish the Pydantic and secret-handling guarantees.

### Change 2 — Replace dictionary-based startup reconstruction

- **Current seam:** `web/main.py` repeatedly calls `config.model_dump()` and imports
  `create_*_config_from_dict()` factories for trading, coordinator, and refresh services.
- **Required delta:** pass canonical typed sections and explicitly typed cross-section values
  directly into constructors; remove dictionary parsing from the startup object graph.
- **Interface/data:** update constructor signatures and imports for RPC, Sender, fee, Bags,
  Meteora, slippage, coordinator, refresh, and program settings as defined above.
- **Ownership:** `web/main.py` wires dependencies; components never reread global dictionaries.
- **Failure/safety:** startup fails clearly on invalid required settings; disabled lanes remain
  disabled and no fallback factory silently activates them.
- **Persistence/replay:** startup/restart creates the same durable consumer and lease behavior;
  no config adapter may mutate SQLite or Redis state.
- **Boundedness/backpressure:** preserve current session limits, retry settings, and worker counts.
- **Verification:** assert constructor types, field values, endpoint redaction, and startup
  cleanup registration; scan for removed `model_dump()` runtime factory calls.
- **Rollback:** retain only thin compatibility functions that delegate to typed values when an
  exported external contract proves they are needed; they must not parse or default dictionaries.
- **Pattern reference:** `web/main.py` lifecycle construction, `EffectiveConfig` injection,
  and existing typed `JupiterQuotePool`/service wiring are the integration pattern.

### Change 3 — Preserve runtime semantics while unifying config fields

- **Current seam:** runtime names differ from canonical names, including fee tip names,
  slippage names, coordinator alert fields, and program-ID placement.
- **Required delta:** migrate component reads to canonical names or explicit typed dependencies;
  do not retain shadow properties that duplicate values or validation.
- **Interface/data:** keep `min_tip_lamports`/`max_tip_lamports`, `default_bps` family names,
  existing top-level alert policy, Telegram launch-limit source, and configured program paths.
- **Ownership:** each value has one source path and one validation owner in `core/config.py`.
- **Failure/safety:** missing program IDs fail where current required semantics require failure;
  helpers that historically supplied a default retain that behavior only when documented.
- **Persistence/replay:** no trade, alert, or stage payload shape changes solely because a
  constructor type changed.
- **Boundedness/backpressure:** retain fee caps, slippage bounds, retry counts, and refresh limits.
- **Verification:** compare old factory output to canonical model values before removing factories;
  run trading, alert, and refresh focused tests for field-sensitive behavior.
- **Rollback:** a failed parity check blocks deletion and records the exact field discrepancy;
  do not resolve drift by changing business defaults.
- **Pattern reference:** canonical model validators in `core/config.py`, runtime consumers in
  `priority_fee_manager.py`, `slippage_engine.py`, and coordinator policy reads are authoritative.

### Change 4 — Establish one Telegram Bot owner

- **Current seam:** `telegram/bot.py::get_bot` creates a singleton while `AlertWorker.start`
  creates another Bot through `initialize_telegram_bot`; worker stop does not close its Bot.
- **Required delta:** acquire one shared Bot during lifecycle startup and inject or reuse it in
  `AlertWorker`; register one idempotent shutdown callback with `LifecycleManager`.
- **Interface/data:** preserve `Bot`, `HTTPXRequest`, pool, timeout, callback, webhook, and send
  method contracts; add only the smallest typed awaitable close seam required by lifecycle.
- **Ownership:** lifecycle owns creation and close; webhook/callback and workers borrow the Bot.
- **Failure/safety:** partial startup closes the Bot exactly once; cancellation is not converted
  into success; a failed close is logged while other cleanup callbacks still run.
- **Persistence/replay:** Bot reuse must not alter alert event claims, candidate transitions,
  callback context references, or retry/dead-letter synchronization.
- **Boundedness/backpressure:** retain the existing HTTP connection pool and Telegram limiter;
  do not create a per-request or per-event client.
- **Verification:** test object identity across webhook/worker consumers, idempotent close,
  startup failure cleanup, restart, callback ACK, and outbound retry behavior.
- **Rollback:** disabling alert delivery still prevents worker startup where currently expected;
  shared Bot cleanup remains safe when only webhook/manual consumers use it.
- **Pattern reference:** `telegram/bot.py::get_bot`/`reset_bot`,
  `alerting/telegram_client.py::initialize_telegram_bot`, and `LifecycleManager` cleanup order.

### Change 5 — Classify and remove proven internal dead paths

- **Current seam:** 44 definitions lack a second textual reference in `src` plus `tests`, but
  that inventory includes public routes, exports, test hooks, compatibility wrappers, and APIs.
- **Required delta:** build a bounded reachability classification and remove only internal-only
  definitions, imports, exports, and stale tests that have no supported caller.
- **Interface/data:** inspect `__all__`, package re-exports, FastAPI decorators, CLI entry points,
  dynamic imports, documentation references, and external-facing compatibility names.
- **Ownership:** each deletion must name its former producer and confirm all consumers are absent;
  retained compatibility names become thin forwarders with no independent defaults.
- **Failure/safety:** never delete a public route, callback, parser API, migration seam, or test
  reset hook based on grep count alone.
- **Persistence/replay:** do not remove durable readers, replay helpers, migrations, or retention
  methods without proving their schema and maintenance consumers are absent.
- **Boundedness/backpressure:** cleanup must not alter queue capacities, retry limits, provider
  budgets, or alert caps.
- **Verification:** import every affected package, run focused tests, and perform an exact diff
  and export/reference scan after deletion.
- **Rollback:** retain a revertable commit boundary and document each removed symbol and reason;
  unresolved external reachability remains a retained compatibility shim, not a deletion.
- **Pattern reference:** package `__init__.py` exports, FastAPI route decorators, and existing
  compatibility aliases in `alerting/venue_links.py` demonstrate safe reachability handling.

### Change 6 — Consolidate equivalent program-ID helpers

- **Current seam:** Bags, Meteora, and transaction optimizer modules repeat program-ID parsing,
  with different default-versus-required behavior.
- **Required delta:** use `shared/constants.py` for canonical known IDs and one typed conversion
  boundary; remove only helpers whose semantics are exactly preserved by the shared boundary.
- **Interface/data:** configured IDs remain strings at validated config boundaries and become
  `Pubkey` values only at the execution boundary.
- **Ownership:** configuration validates source values; the shared helper converts; traders use
  injected typed program settings rather than reading YAML or hardcoded literals.
- **Failure/safety:** required Bags/Meteora IDs still reject blank values; transaction optimizer
  default behavior remains unchanged only where its current contract explicitly permits it.
- **Persistence/replay:** no transaction payload, durable trade fact, or provider request changes
  beyond equivalent program identity resolution.
- **Boundedness/backpressure:** no new network lookup or retry is introduced for conversion.
- **Verification:** test every known-program default, configured override, blank input, and invalid
  address path across Bags, Meteora, and optimizer consumers.
- **Rollback:** preserve a small adapter if a consumer requires its current exception type or
  default semantics; record any non-equivalent helper as intentionally separate.
- **Pattern reference:** `shared/constants.py`, `core/trading_rpc.py::get_compute_budget_program`,
  and the existing transaction optimizer conversion boundary.

### Change 7 — Repair unsafe silent exception handling

- **Current seam:** 24 broad exception handlers and 75 bare-pass handlers span monitoring,
  trading, persistence, scoring, Telegram cleanup, and CALLGRAPH workers.
- **Required delta:** classify each handler as cancellation, parser fallback, best-effort cleanup,
  optional acceleration, retryable boundary, or unexpected failure; change only unsafe handlers.
- **Interface/data:** use existing structured event names, typed degraded/unknown states, and
  existing retry/error types; do not expose secrets or raw provider payloads.
- **Ownership:** the boundary that understands recovery logs and returns the documented result;
  callers must not infer success from swallowed exceptions.
- **Failure/safety:** always propagate cancellation; persistence and trade safety failures must
  not report successful writes or safe decisions after unobserved errors.
- **Persistence/replay:** transactional failures roll back; Redis outage semantics remain
  operation-specific; replay and restart retain idempotent durable truth.
- **Boundedness/backpressure:** retries remain bounded and classified; no infinite retry loop or
  broad exception-to-empty fallback is permitted.
- **Verification:** add focused tests for propagation, rollback, retry exhaustion, cancellation,
  provider unavailable, Redis unavailable, parser fallback, and cleanup failure.
- **Rollback:** preserve documented best-effort cleanup and parser fallback where tests prove
  them; revert only the unsafe handling with a discrepancy entry if behavior differs.
- **Pattern reference:** `PersistenceStore` retry/transaction methods, `RedisCache`, provider
  state contracts, and `LifecycleManager` cleanup error logging.

### Change 8 — Add bounded stage-work backlog health

- **Current seam:** `runtime_operations.py` exposes stage health, but the live database snapshot
  has hundreds of thousands of pending rows and thousands of dead rows requiring composition.
- **Required delta:** expose per-consumer and per-state counts, oldest age, retry age, dead age,
  last progress, and disabled-consumer state through existing authenticated status/metrics.
- **Interface/data:** use fixed consumer/state enums and bounded aggregate fields; no raw work IDs,
  subject IDs, token addresses, signatures, or payloads appear in logs or status.
- **Ownership:** `PersistenceStore` performs bounded reads; CALLGRAPH operations assemble health;
  web status serializes the result.
- **Failure/safety:** unavailable status reads return explicit degraded/unknown state and never
  claim a healthy empty backlog.
- **Persistence/replay:** status reads are read-only and do not claim, complete, retry, or delete
  work; restart/recovery counts remain consistent with durable rows.
- **Boundedness/backpressure:** queries use finite limits and indexed columns; dimensions remain
  low-cardinality and cannot grow from provider or subject data.
- **Verification:** test counts, age calculation, redaction, empty/unavailable DB, disabled
  consumer reporting, and compatibility of existing status fixtures.
- **Rollback:** status fields are defaulted for old fixtures and can be disabled independently
  without stopping stage processing.
- **Pattern reference:** `runtime_operations.py` stage summaries, `shared/runtime_metrics.py`,
  and authenticated `web/routes/observability.py` status serialization.

### Change 9 — Make stage scheduling fair and retain terminal work safely

- **Current seam:** `DurableStageCoordinator._claim` applies global urgent SQL ordering ahead of
  consumer rotation; `callgraph_stage_work` permits only pending, processing, retry, completed,
  and dead states.
- **Required delta:** bound urgent claims to one per consumer rotation, then preserve normal
  deterministic rotation so no consumer can be permanently starved.
- **Interface/data:** retain existing leases, attempt counts, next-attempt times, and error fields;
  use the existing `CallGraphRetentionConfig.telemetry_days` window for terminal-dead retention.
- **Ownership:** coordinator claims and transitions work; `PersistenceMaintenanceCoordinator`
  prunes only old terminal-dead work through `PersistenceStore`.
- **Failure/safety:** disabled consumers create no new claims; existing pending/retry/processing
  rows remain visible and are not marked successful merely because a consumer is disabled.
- **Persistence/replay:** dead-row pruning is FK-safe, bounded, transactional, and leaves stage
  events intact; lease recovery and replay remain idempotent across restart.
- **Boundedness/backpressure:** claim queries remain indexed and finite; fairness must not add
  an unbounded in-memory queue or increase provider/network concurrency.
- **Verification:** test urgent/normal interleaving, starvation prevention, lease recovery,
  dead retention cutoff, FK integrity, restart/replay, disabled consumer behavior, and progress.
- **Rollback:** preserve the prior rotation query as a reversible fallback; do not purge backlog
  to make a drain measurement appear successful.
- **Pattern reference:** `DurableStageCoordinator` lease/retry lifecycle, `callgraph_stage_work`
  migration, `PersistenceStore.transactional`, and maintenance family registration.

### Change 10 — Preserve Prompt 27 and existing product contracts

- **Current seam:** Prompt 27’s CALLGRAPH Telegram delivery path is shared with the alert worker
  and currently has durable candidate rendering, freshness suppression, and retry synchronization.
- **Required delta:** make no product-copy, family-mapping, callback, destination, cap, or
  candidate-state change except where a direct regression from this task is proven.
- **Interface/data:** preserve `callgraph_telegram_alerts`, ordinary `alert_queued` events,
  render hashes, keyboard payloads, delivery states, and shared Telegram send results.
- **Ownership:** Prompt 27 remains the producer/consumer contract owner; this task only repairs
  shared configuration, lifecycle, error, or health seams required to keep it reachable.
- **Failure/safety:** capital remains false; stale historical work remains suppressed from live
  delivery; Telegram/API failures follow existing retry/dead-letter behavior.
- **Persistence/replay:** candidate and event durability, immutable rendering, restart recovery,
  and callback context references remain byte- and state-compatible.
- **Boundedness/backpressure:** preserve family caps, dedupe, message limits, retry budgets,
  transport pools, and low-cardinality metrics.
- **Verification:** rerun Prompt 27 focused tests, inspect candidate/event rows, perform safe
  restart/health checks, and compare current family delivery behavior before and after changes.
- **Rollback:** configuration and Bot changes have independent disable paths; reverting this
  task must not require replaying or deleting Prompt 27 durable facts.
- **Pattern reference:** `call_graph/alerts.py`, `alert_pipeline.py`, `alerting/alert_router.py`,
  `alerting/worker.py`, and `alerting/telegram_client.py` as completed by Prompt 27.

## 9) Failure, Security, Retention, and Rollback

- SQLite remains owned by one `PersistenceStore`; use its retry and transactional methods.
- Redis remains optional coordination/cache; never make it the sole authority for configuration,
  stage work, alert delivery, or safety decisions.
- Network/provider work stays outside short SQLite write transactions.
- Secrets remain in typed `SecretStr` fields and existing redacted logs/status; never copy URLs
  with credentials, Bot tokens, cookies, or authorization material into artifacts.
- Every disabled consumer or lane is inert for new work while historical durable evidence remains
  inspectable and explicitly classified.
- Dead stage-work retention is the only permitted automatic deletion in this task, and only for
  terminal rows older than the existing telemetry retention window; stage events and source facts
  remain durable.
- Cleanup callbacks are idempotent, reverse-ordered, cancellation-safe, and best-effort only
  where the existing lifecycle contract says cleanup should not mask another cleanup.
- Configuration rollback restores the previous typed object graph without restoring parallel
  dictionary parsing or duplicate runtime authorities.
- If a compatibility or external-reachability claim cannot be proven locally, retain the symbol,
  mark it as an explicit compatibility seam, and record the uncertainty rather than deleting it.

## 10) Verification Plan

Runtime closure comes before test activity. First inspect the changed producer, consumer,
lifecycle, persistence, restart/recovery, disablement, health, safety, and typed downstream
seams. Only after that inspection may tests be created or run.

Focused tests must cover:

- Canonical configuration field parity, validation, defaults, environment interpolation,
  program-ID typing, secret redaction, and startup constructor wiring.
- Absence of `config.model_dump()` runtime factory reconstruction and safe compatibility shims.
- Shared Telegram Bot identity, one-time shutdown, startup failure cleanup, restart, callback
  parsing/ACK, outbound retry, and worker stop behavior.
- Reachability classification and removal of internal-only orphan definitions and exports.
- Program-ID defaults, required overrides, invalid input, and consumer behavior.
- Every changed exception boundary, including cancellation, rollback, retry exhaustion, unknown,
  unavailable, and optional fail-open semantics.
- Stage-work count/age status, bounded redaction, disabled consumer reporting, fair urgent/normal
  scheduling, lease recovery, dead retention, FK integrity, restart, and replay.
- Prompt 27 candidate durability, render immutability, freshness suppression, family caps,
  callback contracts, retry/dead-letter synchronization, and shared Telegram delivery.

After runtime closure, run the smallest relevant focused selectors first. Then run:

- `poetry run mypy src/`
- `poetry run ruff check src/`
- `poetry run black src/ --check`
- `git diff --check`

Perform a local safe restart using the repository’s existing development deployment command,
with capital execution disabled and no new providers or credentials. Confirm health, lifecycle
cleanup, shared Bot ownership, stage-work status, SQLite integrity, Redis degradation semantics,
and Prompt 27 delivery behavior. The full test suite is not required; any attempted broad-suite
collection failure must be separated into pre-existing versus newly introduced failures.

## 11) Acceptance Evidence Contract

Completion requires a concise evidence table containing:

| Acceptance requirement | Required evidence |
| --- | --- |
| One config authority | Source/reference scan, parity tests, startup wiring inspection, and successful mypy. |
| No unsafe duplicate Bot | Bot identity and shutdown tests, lifecycle registration inspection, restart evidence. |
| Safe dead-code cleanup | Candidate classification, exact changed-path diff, import/export scan, focused tests. |
| Correct helper consolidation | Program-ID behavior tests and no hardcoded duplicate production literals. |
| Explicit failure semantics | Focused exception, rollback, cancellation, retry, and degraded-state tests. |
| Manageable stage backlog | Bounded status sample, fairness/drain evidence, retention/FK test, no pending purge. |
| Prompt 27 preserved | Candidate/event inspection, focused regression tests, safe restart/health evidence. |
| Source quality | Exact mypy, Ruff, Black, and diff-check output. |

The completion report must list changed files, behavior deltas, removed symbols, retained
compatibility seams, configuration field mappings, stage-work counts before/after any safe
maintenance, commands and results, skipped checks, pre-existing failures, rollback state, and
remaining risks. It must not claim the entire repository is dead-code-free; it must identify
any unresolved external reachability as a bounded compatibility risk.

## 12) Deliverables and Downstream Handoff

- Production changes implementing the ten changes above, limited to the named seams and their
  direct callers/consumers.
- Focused local tests for every changed contract; tests remain local-only under repository policy.
- Any required additive migration, with schema inspection, transaction reasoning, rollback, and
  integrity evidence; do not edit historical migrations.
- Updated discrepancy/decision entry when observed reality differs from this prompt or when a
  compatibility symbol is intentionally retained.
- Updated prompt-pack crosswalk/ownership references only where current ownership or behavior
  actually changes.
- Completion report with requirement-to-code-to-evidence traceability and explicit residuals.

## 13) Mandatory Claim Verification Gate

Before writing or changing code, re-open every path, symbol, class, function signature,
configuration key, schema column, migration, event, status field, lifecycle callback, test
selector, and architectural relationship named in this prompt against the current `main`
checkout. Confirm that the seven duplicate configuration families, the two Bot construction
paths, the 44 orphan candidates, the helper duplication, the exception counts, and the
stage-work snapshot still match live reality. Re-run native/raw searches where completeness,
absence, ordering, persistence, configuration, security, or restart behavior matters.

If any statement differs, stop before the first line of implementation and record:

- **Prompt claim**
- **Observed code reality**
- **Proposed adjustment or blocking question**

Confirm module names, function signatures, imports, decorators, package exports, startup order,
producer/consumer relationships, transaction/session ownership, and current test applicability.
Do not infer dead code from a low reference count, do not invent a replacement helper or config
default, and do not silently broaden scope. Flag every discrepancy or uncertainty before
proceeding. The coding agent must double-check every claim and assumption in this prompt before
writing a single line of code.

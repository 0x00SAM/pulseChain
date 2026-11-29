# TASK TITLE: Telegram Callback, Limit-Order, and ScopeDex Capacity Integrity

## 1) Task Metadata

- **Repository:** `DegenScope-V2-Production`
- **Prompt id:** `production_integrity_remediation_36`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Target Branch/Range:** current `main`, after Prompt 35 remediation
- **Depends on:** `production_integrity_remediation_35`; do not duplicate work already present
- **Owner Intent / Done-when:** accepted manual actions have reliable visible outcomes, limit orders use one price-unit authority, and active Solana ScopeDex capacity is used deliberately without disabling intended discovery
- **Allowed production change:** existing Telegram callback/manual-trade, ScopeDex queue/worker/config, typed configuration, persistence, focused tests, discrepancy log, and narrowly aligned agent guidance

## 2) Objective and Business Context

The local runtime is intentionally trading live on Solana. `Auto: live | Manual: live` is an expected configured state, not an incident. The remaining defects are unreliable Telegram callback acknowledgement, a limit BUY that used inconsistent decimal/platform authority, and a ScopeDex hot queue that is full while capacity is consumed by broad/redundant work. Correct these without changing venue routing, signer isolation, execution authority, simulation durability, or no-broadcast boundaries.

Prompt 35’s alert-policy and real-position remediation is the baseline. This prompt is a closed follow-up based on the investigation below; do not repeat the investigation or build a parallel persistence, queue, Redis, or Telegram architecture.

## 3) Investigation Findings Matrix

| ID | Established finding and evidence | Required consequence | Pattern reference |
| --- | --- | --- | --- |
| CB-01 | `CallbackAckState` owns ACK state, but `web/routes/telegram.py` fallback timing can race the handler; recent logs show failed ACK stages, occasional later success, and no reliable spinner acknowledgement. | Preserve one ACK owner and exactly one successful ACK under normal, fallback, duplicate, and cancellation paths. | `telegram/callback_ack.py`, `web/routes/telegram.py`, existing callback-state tests. |
| CB-02 | Accepted manual actions acknowledge early; later `_answer_callback` calls are suppressed, so provider, persistence, reconciliation, rejection, and pending outcomes can disappear from the callback channel. | Send every post-ACK outcome through existing Telegram message/edit helpers; reserve callback answers for pre-ACK validation/rejection. | `callback_handlers.py` `_answer_callback` and `_reply`/edit ownership. |
| CB-03 | Callback logs do not provide one complete low-cardinality trace from receipt through claim, ACK, provider, persistence, reconciliation, and final Telegram result. | Add UTC wall timestamps and monotonic stage durations with redaction and bounded status/error categories. | Existing `structlog` conventions and callback stage fields. |
| LO-01 | Draft TTL is 600 seconds and armed BUY TTL is 300 seconds; the observed 9m58 and 4m52 messages represent separate stages, not one clock expiring incorrectly. | Preserve both timers, make their labels unambiguous, and test each expiry contract. | `callback_handlers.py` limit BUY handlers, `message_formatter.py` `format_limit_expires_in`, limit-order YAML. |
| LO-02 | The investigated order `01m11yqtahs7g7ptypvw6yh97y` for mint `FBpGzj2VN7Us4retrDPd5C2yJexruhqvB5TYtQCEpump` used inconsistent decimal/platform authority: Pump.fun spot logic supports six decimals for an unmigrated route and nine otherwise, while the token row lacks migration metadata and later routing resolved PumpSwap as migrated. The stored reference and poll evaluation therefore differed by 1,000x; market snapshots moved about 10%, not the required 15%. | Select one canonical route/decimal/unit authority at arm, poll, trigger, and fill; persist the unit context; prevent a mixed-decimal trigger; retain six-vs-nine behavior where the existing route contract requires it. | `trading/buy_spot_price.py`, `telegram/limit_order_worker.py`, `trading/manual_position_math.py`, route resolution and existing limit-order tests. |
| LO-03 | `execute_manual_buy` receives `execution_key`, but `_record_manual_success_lifecycle` does not propagate it into the durable trade fact; the investigated filled order consequently has a blank `fill_trade_id` and displays `Trade ID: pending`. | Carry the idempotency key through the existing atomic lifecycle boundary and backfill the fill-trade link without duplicate facts. | `telegram/trade_executor.py`, `persistence/store.py` transactional lifecycle methods, `limit_order_worker.py` fill lookup. |
| SD-01 | Current ScopeDex runtime has a full `hot:solana` queue; latest evidence showed `scopedex_queue_full`, with especially large cumulative drops for `solana_gainers_h24` and `solana_gainers_h6`, alongside duplicate and priority-upgrade activity. | Disable only those two broad presets, preserve other Solana discovery lanes, and coalesce duplicate/priority-upgrade work without losing the highest-priority generation. | `config/scopedex/presets.yaml`, `scopedex/queue.py`, `scopedex/models.py`, `scopedex/worker.py` enqueue path. |
| SD-02 | HTTP admission uses existing `ScopeDexScheduler`/Redis claim-once coordination; `shared_budget_lock_busy` queues work, while active HTTP route caps are currently 240 token, 240 pair, and 120 search requests per minute. | Reallocate freed inactive-chain capacity to active Solana routes: raise active token/pair/search budget caps to at least 720/720/360 from the current values, retain bounded 429/backoff safety, and avoid raw Redis or a second budget authority. | `config/config.yaml` ScopeDex provider/route budget blocks, `scopedex/scheduler.py`, `contracts/provider.py`, `persistence/redis_cache.py`. |
| SD-03 | Current live preset configuration is Solana-only; older guidance still describes BSC/TON as active. | Verify startup registration and all ingestion/scheduling paths honor disabled chains and presets; align guidance with architecture versus current runtime state. | `config/scopedex/presets.yaml`, ScopeDex startup/scheduler, `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/project-rules-and-memories.md`. |
| EXT-01 | The user’s later direct DEX sale cannot appear as a bot-originated SQLite sell trade. The bot position remaining open is therefore expected for an external sale. | Explicitly exclude external DEX activity and external-position reconciliation from this task. | SQLite trade/position authority and existing manual-trade ownership. |
| BASE-01 | Focused baseline has two stale local manual-limit test expectations (`draft_id` callback coverage and literal `TTL` text); the broader collection baseline has unrelated errors. | Reconcile tests to the live source contract before feature changes; report unrelated baseline failures separately. | `tests/test_manual_limit_orders.py`, repository verification contract. |

## 4) Codebase Anchors and Prior Evidence

- Telegram: `src/degenscope_v2/web/routes/telegram.py`, `telegram/callback_ack.py`, `telegram/callback_handlers.py`, `telegram/trade_executor.py`, `telegram/manual_trade_reconciler.py`, `alerting/message_formatter.py`.
- Limit orders: `telegram/limit_order_worker.py`, `trading/buy_spot_price.py`, `trading/manual_position_math.py`, `persistence/store.py`, `config/config.yaml`, and the existing manual-limit discrepancy entry.
- ScopeDex: `config/scopedex/presets.yaml`, `config/config.yaml` ScopeDex scheduling/provider budgets, `scopedex/queue.py`, `scopedex/models.py`, the complete `scopedex/worker.py` enqueue/enrich paths, and `scopedex/scheduler.py`.
- Authority and rules: `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/project-rules-and-memories.md`, `pyproject.toml`, `Resources-tracked/prompts/prompt_structure.md`, and Prompt 35.
- Evidence to preserve: `logs/degenscope.log` callback and queue events, read-only SQLite order/trade/position rows, and `PRAGMA integrity_check` results. Never copy secrets, signed payloads, or raw provider bodies into artifacts.

## 5) Scope Contract

### In scope

1. Callback ACK ownership/timing, visible post-ACK outcomes, stage observability, and focused tests.
2. Limit-order timer wording, canonical price units/decimals, execution-key propagation, atomic lifecycle linkage, replay, and recovery.
3. Exact disablement of `solana_gainers_h24` and `solana_gainers_h6`; active-Solana ScopeDex budget/capacity reallocation; deterministic backlog reduction and queue coalescing.
4. Discrepancy-log rollback records and minimal guidance alignment in the three named agent/rules files.

### Out of scope

- Treating live trading as a defect, changing trading enablement, signer/platform isolation, venues, or broadcasting behavior.
- Reflecting a direct external DEX sale in local SQLite, importing external wallet activity, or closing the bot position from outside evidence.
- Removing discovery alerts, disabling remaining Solana lanes, inventing new arbitrary materiality thresholds, or weakening provider rate limits/safety gates.
- New provider capabilities, ad hoc SQLite connections, raw Redis access, a second queue/budget/persistence architecture, or production deployment/state mutation.

## 6) Behavior Contract and Required Changes

### 6.1 Callback ACK and observability

Keep early ACK for accepted work, but make handler and fallback coordination claim-once and cancellation-safe. Do not hold a state lock across avoidable network work. Duplicate delivery must not duplicate provider work or successful ACKs. After ACK, deliver accepted, rejected, pending, provider, persistence, reconciliation, and final success/failure through existing message/edit ownership. Pre-ACK validation failures may use callback answers. Instrument all named stages with UTC wall time plus monotonic duration and bounded reason/status/error categories.

**Pattern reference:** `CallbackAckState`, webhook dispatch/fallback, existing response helpers, shared `structlog` redaction.

### 6.2 Limit BUY correctness and lifecycle

Use route resolution and the existing six-/nine-decimal contract as the sole authority at arm, poll, trigger, quote, and fill. Persist enough normalized unit/route context to make replay deterministic; do not infer migration from an absent token column or mix display market-cap values with token prices. Keep draft and armed TTLs distinct and visibly labeled. Pass the existing execution key through the success lifecycle so the filled order links to the one durable trade. Accepted provider facts must survive delayed metadata, retries, restart, and reconciliation; no network await may occur under the SQLite transaction lock.

**Pattern reference:** existing `PersistenceStore.transactional()` lifecycle methods and `ManualTradeReconciliationManager`, not a new limit-order persistence path.

### 6.3 ScopeDex backlog and budget

Set only `solana_gainers_h24` and `solana_gainers_h6` disabled in the preset authority, verify disabled workers/metrics/ingestion do not start, and preserve all other intended Solana discovery lanes. Coalesce duplicate and priority-upgrade queue entries using the existing dedupe/generation contract so superseded wrappers cannot fill the queue. Move only already-proven deterministic skips earlier when their required fields are present; do not add speculative filters that impair discovery.

Increase active Solana `scopedex_http_token`, `scopedex_http_pair`, and `scopedex_http_search` budget caps to at least three times their current live values, keeping provider route policy, worker scaling, Redis claim-once, retry, 429, and circuit behavior coherent. Add a concise configuration comment stating that these are capacity/rate tuning controls allocated according to enabled chains/presets and provider headroom, not arbitrary materiality gates; document the rollback. Do not raise disabled-chain budgets. Validate backlog composition before and after with low-cardinality preset/kind/reason metrics and bounded sampled diagnostics.

**Pattern reference:** `ScopeDexScheduler` scaling and provider registry, `RedisCache.claim_once`, current queue dedupe/generation handling, and existing deterministic gate reason taxonomy.

## 7) Evidence and Spike Contract

The settled findings above are sufficient for implementation; no new provider or live-trading spike is required. Reuse the existing Prompt 35 remediation, the ScopeDex chain-fair scheduling evidence in `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`, the manual-limit evidence in that same discrepancy log, focused local tests, read-only SQLite rows, and `logs/degenscope.log`. A new spike is permitted only if the claim-verification gate finds a changed provider/schema/concurrency contract that affects safety; keep it local, sanitized, and machine-readable under the repository’s existing `playground/` policy, and stop the affected slice until resolved.

## 8) Implementation Rules

- Reconcile the two stale focused tests before source changes; do not add compatibility parameters or preserve obsolete wording solely for tests.
- Reuse `PersistenceStore`, `open_sqlite`, `transactional`, and typed Redis wrappers. SQLite remains authoritative; Redis remains coordination/cache support.
- Use typed Pydantic/YAML configuration, centralized constants/helpers, absolute package imports, strict typing, structured redacted logs, and existing lifecycle owners.
- Record behavioral config changes and rollback in `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`.
- If a live signature, schema, route contract, or provider assumption differs, stop that slice and report `unknown-needs-spike`; do not guess.

## 9) Verification Plan

Run focused tests for callback state/Telegram UX, manual limits/executor/reconciler/recovery, ScopeDex queue/scheduler/provider budgets, and affected alert/config contracts. Add focused tests for concurrency, fallback, duplicate/cancellation, post-ACK visibility, all timing stages/redaction, decimal-trigger regression, TTL distinction, execution-key linkage, rollback/idempotent replay/restart, disabled presets, queue coalescing, and 3x active-budget allocation. Run `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`, and `git diff --check`. Full-suite execution is optional; any collection failures must be separated from new failures.

## 10) Acceptance Evidence Contract

Completion evidence must show: exactly one successful ACK and visible outcomes; no mixed price units or false dip trigger; one linked durable limit-fill trade surviving replay; no external-sale reconciliation; only the two named presets disabled; remaining Solana discovery preserved; no off-chain ingestion; active budget caps increased at least 3x without bypassing rate safety; queue backlog composition and improvement measured; SQLite/Redis ownership unchanged; and no secrets or signed payloads logged. Include local-only readiness and residual runtime/provider risks separately from code/test evidence.

## 11) Deliverables and Traceability

Deliver production/config changes, focused tests, discrepancy-log entry, and a completion report mapping each finding to changed paths, test names, observed evidence, and residual gaps. The report must include R1 callback ACK, R2 post-ACK outcomes/timing, R3 limit units/TTL, R4 atomic execution-key lifecycle, R5 ScopeDex preset/capacity/backlog, R6 chain-ingestion verification, R7 SQLite/Redis/safety boundaries, and R8 baseline versus new failures. State explicitly that live trading is intentional and external DEX sales are excluded.

## 12) Mandatory Claim-Verification Gate Before Editing

Before writing a single line of code, re-open every pertinent module, symbol, configuration key, schema field, log event, and test named here and confirm its current signature and caller/callee relationship. Confirm Prompt 35 changes already present, active preset/chain state, both ScopeDex budget authorities and their scaling path, route-specific decimal behavior, callback ACK ownership, and transaction/session ownership. Flag any discrepancy or uncertainty with the affected requirement and smallest safe adjustment before implementation. Do not recompute settled findings, silently broaden scope, invent compatibility shims, or proceed on a stale name or assumption.

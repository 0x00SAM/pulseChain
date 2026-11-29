# Telegram Manual Trade Settlement Recovery and Read-Only RPC Contract

## Task Metadata

- **Priority:** P0 production-integrity remediation follow-up.
- **Repository:** `DegenScope-V2-Production`.
- **Working tree:** current checkout, including the existing 27a implementation changes.
- **Depends on:** `Resources/prompts/production_integrity_remediation/27a_telegram_manual_trade_latency_jupiter_reliability.md` and the current implementation of that plan.
- **Primary failure:** an accepted Telegram BUY can remain permanently settlement-degraded, causing every SELL callback to be rejected as `buy_settlement_pending` even when the Solana transaction is finalized and the token balance exists.
- **No live execution authorization:** do not place a trade, sign a transaction, broadcast a transaction, mutate production credentials, or redeploy a service as part of this task unless a separate, explicit runtime authorization is provided.
- **Required evidence labels:** distinguish local test evidence, local read-only runtime evidence, and any separately authorized deployed-runtime evidence.

## Objective and Business Context

Make the manual Telegram trade lifecycle reliable from callback acceptance through later settlement reconciliation. A successful Jupiter `/execute` response containing a valid signature is provider acceptance. It must be persisted immediately as an accepted provisional trade and must not wait for confirmation, metadata, balance, or other slow read-only work before the user receives the result. Later read-only reconciliation must correctly distinguish confirmed success, explicit on-chain failure, pending status, unavailable status, and delayed metadata.

The immediate incident involved the MELLOW BUY on 2026-08-27. Jupiter accepted the execution and returned signature `5MRmUv4va8KdYZzYHQqjMPJh3TMsLqSveczx8EAGPJCfZnghBYqCF1zWwLNihpMygv39W5NX2C8AnkTYdZEFb5zy`; the transaction was later observed through the configured RPC as finalized with no error, and the manual wallet held the token. The Telegram BUY was nevertheless followed by four SELL callback rejections with `buy_settlement_pending`. No SELL Jupiter execution event was present. A later Furb BUY showed the same pattern, so this is a systemic read-only settlement defect rather than a token-specific trading failure.

The implementation must resolve that defect without weakening the existing settlement safety gate, retry-safety boundary, route selection, key-role isolation, callback idempotency, persistence ownership, or venue fallback behavior.

## Investigation Findings Matrix

| Finding | Current evidence | Impact | Required treatment |
| --- | --- | --- | --- |
| `MT-RPC-01` | `src/degenscope_v2/trading/read_only_rpc.py` treats the `getSignatureStatuses` result as a list. The actual JSON-RPC result is the canonical object containing `context` and `value`, whose first value was `{err: null, confirmationStatus: finalized, slot: ...}` for MELLOW. | A valid finalized status is parsed as unavailable. | Parse the canonical envelope at the narrow read-only boundary and add contract tests for confirmed, finalized, absent, malformed, pending, and explicit-error results. |
| `MT-RPC-02` | The current `is_confirmed` implementation returns `False` for a present status that has no error but is only processed, conflating pending status with explicit failure. | A transiently pending transaction can be marked degraded or failed instead of being retried as pending. | Return a distinct pending/unavailable outcome, or preserve the existing typed result contract while ensuring only an explicit on-chain error is failure and only confirmed/finalized with no error is success. |
| `MT-REC-01` | `ManualTradeReconciliationManager._reconcile` marks `status_unavailable` and exits after bounded status attempts. The manager is scheduled for newly accepted deferred trades, but there is no durable startup resume for already-persisted attempted or degraded manual trades. | Accepted BUYs can remain stranded after a temporary RPC/read failure or process restart. | Add bounded, lifecycle-owned retry and startup resume using persisted accepted facts, with visible terminal degradation after the configured budget and no unbounded task loop. |
| `MT-REC-02` | MELLOW and Furb trades remain `attempted`; their positions are `settlement_degraded`; the accepted token amounts and signatures are present. | A later SELL sees a persisted position but is prevented by the settlement gate. | Reconcile existing accepted trades to active/confirmed state when read-only evidence supports it. Never erase accepted facts because metadata or status reads are delayed. |
| `MT-BAL-01` | The read-only token-balance path can return an empty or unavailable result, while reconciliation currently has to decide whether a numeric amount is authoritative. | Missing data can overwrite a valid provisional amount or incorrectly imply a zero settlement. | Make unavailable, malformed, authoritative zero, and positive balance distinct. Update provisional amounts only from authoritative evidence. |
| `MT-SELL-01` | `callback_handlers._handle_manual_sell` rejects `open_reconciling` and `settlement_degraded` positions with `buy_settlement_pending`; no SELL provider call occurred during the incident. | The safety gate is functioning, but the false degraded state makes the user unable to sell. | Preserve the gate and current genuine no-position rejection. Make valid read-only reconciliation able to release the gate; do not bypass settlement truth by executing a SELL against an unresolved BUY. |
| `MT-TEST-01` | `tests/test_jupiter_pool_and_read_only_rpc.py` supplies a top-level list fixture for signature status, which does not match the production JSON-RPC envelope. | The regression test passes while the production parser fails. | Replace the fixture with the canonical envelope and add malformed/pending/error cases. |
| `MT-ACK-01` | The MELLOW callback timing event recorded roughly 5 seconds for ACK and 16 seconds for the complete webhook path. Other callback ACKs were approximately 2–4 seconds. | Callback responsiveness remains outside the original objective even though the status parser is a separate root cause. | Audit the current shared ACK state and handler/fallback ordering, preserve exactly-once answering, acknowledge accepted BUY/SELL actions before provider work, and retain stage timing evidence. Do not attribute persistence or RPC delay to Telegram without stage measurements. |
| `MT-STORE-01` | The MELLOW Jupiter success preceded manual persistence by roughly 2.1 seconds, not the previously claimed 40 ms. | The persistence gap is not independently explainable without write-stage evidence. | Preserve the atomic lifecycle seam, add or complete write-stage instrumentation, keep provider/read-only work outside the SQLite write lock, and diagnose measured contention or work before changing behavior. |
| `MT-SCOPE-01` | The incident window also contains Pump API 404/degraded samples, author-alpha degradation, indexing timeouts, and ACL-denied events that are not causally connected to the MELLOW SELL callbacks. | Broad unrelated changes could introduce regressions. | Classify unrelated warnings separately and change them only if a direct call-chain or test proves they affect manual trade settlement. |
| `MT-CONFIG-01` | The operator configuration and `.env` comments state that Jupiter keys are associated with independent-organization rate limits. | Reframing the configuration as unverified or removing role separation would weaken the intended design. | Preserve the operator-provided independent-organization premise and deterministic role isolation. Portal ownership is an external acceptance check, not a reason to remove or dilute the configured roles. |

## Codebase Anchors and Pattern References

Use the following live modules and existing behavior as the starting points. Confirm all symbols and signatures before editing because line numbers and local changes may have moved.

- `src/degenscope_v2/trading/read_only_rpc.py`: the current narrow read-only adapter and its signature-status, transaction, and token-balance methods.
- `src/degenscope_v2/core/trading_rpc.py`: the existing canonical `get_signature_statuses` handling, including extraction of the `value` entry and transaction error truth.
- `src/degenscope_v2/trading/settle.py`: the existing separation between confirmed transaction status and delayed metadata.
- `src/degenscope_v2/monitoring/rpc_client.py`: existing Helius endpoint rotation, invalid-endpoint removal, fallback, and bounded retry behavior.
- `src/degenscope_v2/telegram/manual_trade_reconciler.py`: the lifecycle-owned reconciliation manager, task ownership, cancellation, retry, and settlement update seam.
- `src/degenscope_v2/persistence/store.py`: `transactional()`, `record_position_lifecycle_change()`, `reconcile_manual_trade()`, lifecycle snapshots, callback status updates, and durable trade/position relationships.
- `src/degenscope_v2/telegram/callback_handlers.py`: manual BUY/SELL callback claims, settlement-pending feedback, no-position rejection, and callback answering.
- `src/degenscope_v2/telegram/callback_ack.py` and `src/degenscope_v2/web/routes/telegram.py`: request-scoped ACK state and webhook fallback ownership.
- `src/degenscope_v2/telegram/trade_executor.py`: provider execution ordering, immediate accepted-trade persistence, manual BUY/SELL lifecycle integration, and reconciler scheduling.
- `src/degenscope_v2/trading/jupiter_client.py`, `src/degenscope_v2/trading/jupiter_pool.py`, and `src/degenscope_v2/trading/router.py`: Jupiter outcome classification, trade/background key isolation, no-execution-retry behavior, and existing routing preferences.
- `src/degenscope_v2/web/main.py`: lifecycle construction, startup recovery, shutdown cancellation, and resource ownership.
- Historical reference commit `082b540` and its `src/degenscope_v2/core/trading_rpc.py` and `src/degenscope_v2/trading/settle.py` changes: use these to preserve the already-established status/error/metadata semantics.

Every implementation change below must include a `**Pattern reference**` in the agent’s work notes or final report naming the existing module, function, or historical behavior reused.

## Scope Contract

### In scope

- Correct the read-only Solana signature-status response contract.
- Preserve distinct status, explicit transaction error, metadata, balance, and provider-acceptance facts.
- Make manual reconciliation bounded, restart-safe, lifecycle-owned, and able to resolve already accepted trades.
- Preserve accepted amounts and signatures through read-only failure or delayed metadata.
- Complete the 27a callback ACK, atomic persistence, Jupiter classification/key-role, diagnostic suppression, instrumentation, and regression-test requirements where the current implementation is incomplete or the incident evidence disproves the intended behavior.
- Add focused tests for the incident and the changed contracts.

### Out of scope

- Do not add a new trading venue, router, signer, broadcaster, Sender path, transaction builder, blockhash path, or broadcast retry path.
- Do not bypass the manual SELL settlement gate, change operator authorization, or reinterpret a genuine missing position as sellable.
- Do not remove Pump.fun fallback, Bags fallback, aggregator-primary routing, manual router preference, or coordinator router preference.
- Do not use read-only RPC for blockhash acquisition, transaction submission, signing, or broadcast.
- Do not treat background Jupiter keys as trade-capable, and do not use key counts as an unverified quota-multiplication claim in source behavior or logs.
- Do not mutate `.env`, rotate credentials, expose secret values, or make a live trade.
- Do not repair unrelated Pump, social, indexing, or ACL warnings without a proven manual-trade dependency.
- Do not add schema columns unless live schema and the atomic lifecycle requirements prove that current fields are insufficient.

## Required Behavior and Implementation Changes

### A. Correct the read-only signature-status contract

Change only the narrow read-only adapter needed to consume the canonical JSON-RPC result returned by the existing client boundary. The adapter must handle the `context`/`value` envelope and safely distinguish an absent value, malformed response, pending status, confirmed/finalized successful status, and explicit transaction error.

The successful status contract must preserve the signature, slot where available, confirmation level where available, and `err` truth. A status with `err` absent or null but not yet confirmed is pending, not an explicit failure. An explicit non-null transaction error is failure. An absent or malformed provider response is unavailable/unknown. The adapter must not convert any of those distinct outcomes into a fabricated success or a fabricated zero balance.

**Pattern reference:** `src/degenscope_v2/core/trading_rpc.py` status extraction and `src/degenscope_v2/trading/settle.py` separation of confirmation from metadata.

### B. Make reconciliation retryable and restart-safe

Extend `ManualTradeReconciliationManager` so that status-unavailable, pending, and delayed metadata are handled by a bounded retry policy rather than a single terminal task exit. Use existing configuration conventions or a narrowly justified shared setting for attempt and delay limits; do not introduce unexplained magic numbers. Keep cancellation observable and preserve `asyncio.CancelledError`.

At lifecycle startup, resume persisted accepted manual trades that still require reconciliation. Use the existing store queries and relationships after verifying their exact schema and semantics. Do not create duplicate positions or duplicate lifecycle transitions when a trade is scheduled both by immediate execution handling and startup recovery. A restart must be able to rediscover the existing accepted transition and continue it idempotently.

After the bounded retry budget, leave a visible degraded/pending state with the accepted signature, provider result, and provisional amounts intact. The state must remain eligible for a later controlled recovery or operator diagnosis without exposing a retry action that would call Jupiter `/execute` again.

Keep all provider and read-only network work outside SQLite transactions. Reuse the lifecycle owner and its clients; do not create per-reconciliation database connections or HTTP clients.

**Pattern reference:** `ManualTradeReconciliationManager` lifecycle ownership in `src/degenscope_v2/telegram/manual_trade_reconciler.py`, `PersistenceStore.transactional()` and `record_position_lifecycle_change()`, and the existing lifecycle startup/shutdown wiring in `src/degenscope_v2/web/main.py`.

### C. Preserve accepted facts and settle amounts safely

Use the existing durable manual-trade seam to update callback status, trade state, position state, lifecycle snapshot, and transition idempotency atomically. A provider-accepted BUY must be persisted immediately as attempted/open-reconciling when local settlement is pending. A confirmed signature may advance the position without waiting for metadata. Metadata and balance reads are enrichment and settlement evidence, not prerequisites for recording provider acceptance.

Do not replace a valid accepted token amount with null, an unavailable read, a malformed response, or an empty account result. Treat an authoritative zero balance separately from missing data and use it only when the existing settlement semantics prove that a full sell/closure occurred. For a confirmed transaction whose metadata is unavailable, preserve the accepted trade and position facts and mark only the appropriate visible degraded or metadata-pending state.

For SELL reductions and closures, keep the existing atomic lifecycle transition and idempotency behavior. Replay must first resolve the existing transition/trade before creating another position or applying a second reduction.

**Pattern reference:** `PersistenceStore.record_position_lifecycle_change()`, `PersistenceStore.reconcile_manual_trade()`, `src/degenscope_v2/trading/settle.py`, and the existing EVM atomic persistence pattern already used by the repository.

### D. Release the SELL gate only from valid settlement truth

Preserve the current owner/mint in-flight BUY wait and `buy_settlement_pending` feedback. A pending or degraded BUY must not be treated as a genuine missing position, and a genuine missing position must retain the current rejection. Once read-only reconciliation proves the existing BUY transaction is confirmed and the position is eligible under current lifecycle rules, the existing manual SELL path must be able to proceed through its established router/provider flow.

Do not invoke Jupiter `/execute` from the callback handler merely because a user clicked SELL repeatedly. Do not make callback retries a second execution mechanism. Ensure concurrent callbacks cannot claim or execute the same transition twice.

**Pattern reference:** `callback_handlers._handle_manual_sell()` settlement guard, `trade_executor.py` manual execution methods, and `PersistenceStore` transition idempotency.

### E. Complete callback ACK and lifecycle timing behavior

Audit the request-scoped `CallbackAckState` across webhook fallback and callback handlers. Callback answering must be exactly once per successful delivery attempt, accepted BUY/SELL actions must be acknowledged before provider work, and duplicate callback claims must not create duplicate broadcasts or durable transitions. Preserve deliberate safe acknowledgement semantics for invalid or duplicate callbacks without erasing their durable status.

Record UTC timestamps and monotonic durations for callback receipt, callback claim, ACK start/completion, provider start/completion, persistence start/stages/completion, reconciliation start/outcome, and webhook completion. Add write-stage instrumentation sufficient to distinguish transaction wait, row mutation, lifecycle snapshot, and commit duration. Do not retain or log Telegram tokens, Jupiter keys, private keys, authorization headers, or full provider payloads.

Investigate the measured multi-second ACK and persistence timings in the current logs. Change ordering or lock scope only when the code path and instrumentation identify the cause. Do not reintroduce provider/network work under a SQLite write lock.

**Pattern reference:** `callback_ack.py`, `web/routes/telegram.py`, `callback_handlers.py`, `PersistenceStore.transactional()`, and the repository’s structured logging/redaction conventions.

### F. Preserve Jupiter execution and key-role safety

Retain the typed `JupiterExecuteResult` outcome classification: successful provider acceptance, explicit provider/build/transaction failure, and ambiguous outcome. A successful `/execute` response with a valid signature is accepted provider truth. Never retry `/execute` after success, timeout, transport failure, or ambiguity. Do not issue a redundant diagnostic quote after a classified `/order` or build failure.

Keep key 1 trade-only. Keep keys 2 and 3 in the background quote/read lane according to the operator configuration, with invalid-key removal, header-aware cooldown, one documented alternate on 429, counters, and the keyless degraded background limiter where the existing implementation requires them. Background or keyless clients must never execute a trade. Preserve the operator-provided independent-organization rate-limit premise; do not weaken role isolation or rewrite it as a source-level quota claim.

**Pattern reference:** `jupiter_client.py`, `jupiter_pool.py`, `router.py`, existing Helius rotation/removal behavior, and the 27a implementation plan.

### G. Keep read-only RPC isolated from transaction execution

Use the narrow read-only adapter only for signature status, confirmation, transaction metadata, and balance reads. Reuse the existing Helius rotation, invalid-endpoint removal, and fallback behavior for those reads. Keep blockhash, transaction building, signing, Sender, transaction submission, and broadcast paths unchanged and pinned to their existing owners.

Separate signature/status truth from metadata availability in both result types and persistence state. A delayed metadata read must not cause a valid signature to be re-executed or an accepted amount to be discarded.

**Pattern reference:** `monitoring.rpc_client.SolanaRPCClient`, `core/trading_rpc.py`, `trading/settle.py`, and the existing execution adapters.

### H. Preserve venue and coordinator semantics

Retain current Pump.fun fallback behavior, Bags fallback behavior, aggregator-primary routing, manual router preference, and coordinator router preference. Add or update regression coverage for those paths. Do not duplicate provider or route selection logic when an existing helper already owns it.

**Pattern reference:** current `router.py`, coordinator execution flow, Pump.fun fallback, Bags fallback, and the existing venue-focused tests.

## Implementation Rules

- Before editing, inspect the complete current versions of every module named above, the current schema and lifecycle fields, the current dirty diff, and the relevant tests.
- Use `PersistenceStore` and its centralized SQLite retry/session/transaction approach. Do not open ad hoc SQLite or Redis sessions from the new code.
- SQLite is durable authority. Redis remains optional coordination/cache support and must not become the authoritative trade or settlement state.
- Do not await provider or read-only network work while holding a SQLite transaction or lock.
- Reuse lifecycle-owned clients and workers, with explicit startup, partial-startup cleanup, cancellation, and shutdown ownership.
- Use typed domain results and narrow boundary conversions. Keep secrets in `SecretStr` configuration and out of logs, tests, fixtures, and reports.
- Use centralized configuration, constants, enums, or existing helpers for retry limits, status labels, and timing policy. Do not add unexplained hardcoded values.
- Do not delete or bypass important existing code blocks. Remove only dead or duplicate code proven to be superseded by the final path, and verify all callers after cleanup.
- Keep production code independent of `tests/` and `playground/`; use local focused tests and sanitized fixtures only.

## Verification Plan

Add or update focused tests before sign-off for:

- Canonical `getSignatureStatuses` envelopes, confirmed/finalized success, explicit error, pending status, absent value, malformed response, and RPC rotation/fallback.
- Canonical transaction and token-balance envelopes, unavailable versus authoritative zero, positive balance updates, and preservation of accepted provisional amounts.
- Reconciliation retry/backoff bounds, startup resume, restart/replay idempotency, duplicate scheduling prevention, cancellation, metadata lag, status unavailability, and terminal degraded state.
- MELLOW/Furb-style accepted BUY to confirmed position transition and subsequent SELL eligibility without a duplicate BUY or SELL execution.
- Pending/degraded SELL feedback, genuine missing-position rejection, owner/mint in-flight waiting, callback claim races, exactly-once ACK behavior, ordering, and no duplicate broadcast.
- Atomic rollback, concurrent lifecycle transitions, callback/trade/position/snapshot consistency, and persistence write-stage instrumentation.
- Jupiter success/failure/ambiguous classification, no `/execute` retry after any ambiguous boundary, no redundant diagnostic quote, key-role isolation, header-aware rotation, invalid-key removal, and keyless background limiting.
- Existing Pump.fun and Bags fallbacks, aggregator-primary selection, manual router preference, and coordinator router preference.

Run the focused suites through Poetry. Include the exact test paths selected in the final report. Then run `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`, and `git diff --check`. The full test suite is not required. Resolve all new type, import, formatting, and lint issues introduced by this task. Separate any unrelated pre-existing failures with command output and cause.

## Acceptance Evidence Contract

The implementation is ready for review only when the evidence shows all of the following:

- The canonical status response for a finalized, error-free signature reaches the reconciler as confirmed rather than unavailable.
- A pending signature remains pending/retryable, and an explicit transaction error is the only status-driven failure classification.
- Persisted accepted BUY facts survive read-only outage, delayed metadata, restart, and bounded retry exhaustion.
- Existing accepted manual trades can be resumed without duplicate positions, lifecycle transitions, broadcasts, or Jupiter `/execute` calls.
- A confirmed existing BUY can release the established SELL gate; pending/degraded and genuinely missing positions retain distinct safe feedback.
- Callback ACK timing and persistence ordering are observable by stage, and no provider work occurs under the SQLite write lock.
- Jupiter role counts, 429/fallback counters, and reconciliation outcomes are visible without secret values; no execution retry follows success, timeout, transport failure, or ambiguity.
- Existing venue fallbacks and routing preferences remain covered and unchanged in behavior.
- Static gates and focused tests pass, with unrelated failures explicitly separated.
- Any local read-only runtime verification is clearly separated from authorized deployed-runtime evidence. No live trade, signing, broadcast, credential mutation, or production deployment is implied by local test success.

## Deliverables

Deliver the production source changes, focused regression tests, and a concise final evidence report. The report must include:

- The verified root cause and the exact response/state contract corrected.
- A findings matrix mapping each requirement to implementation, verification evidence, and remaining gap.
- A per-change `**Pattern reference**` naming the existing codebase pattern used.
- Focused test and static-check commands with results.
- Any unrelated pre-existing failure or external acceptance dependency.
- Any remaining risks involving provider availability, Portal ownership, deployed process wiring, or existing database rows.
- Confirmation that no secret values or sensitive provider payloads were written to source, fixtures, logs, or the report.

## Requirement Traceability Checklist

Complete this table in the final report rather than asserting completion generally:

| Requirement | Implemented | Verified | Remaining gap or follow-up |
| --- | --- | --- | --- |
| Canonical read-only signature-status parsing | Identify source/tests | Identify focused evidence | Identify only if provider/runtime evidence remains unavailable |
| Pending versus explicit failure versus confirmed success | Identify source/tests | Identify status-case evidence | Identify unresolved provider states |
| Durable reconciliation retry and startup resume | Identify manager/lifecycle/store changes | Identify restart/replay evidence | Identify bounded terminal recovery limits |
| Accepted facts and provisional amounts preserved | Identify persistence/reconciliation changes | Identify rollback, metadata-lag, and balance tests | Identify any schema or operator repair need |
| Safe SELL release and genuine no-position rejection | Identify callback/executor changes | Identify callback/provider-call tests | Identify runtime-only dependencies |
| Exactly-once callback ACK, claim, ordering, and timing | Identify callback/webhook changes | Identify race and timing evidence | Identify transport latency outside application control |
| Atomic persistence and write-stage instrumentation | Identify store/log changes | Identify rollback/concurrency/write-stage evidence | Identify measured contention still requiring soak |
| Jupiter outcome classification and no execution retry | Identify client/router changes | Identify failure/ambiguity tests and counters | Identify external provider acceptance |
| Jupiter trade/background role isolation and key configuration | Identify config/pool changes | Identify redacted role/isolation tests | Identify Portal ownership verification |
| Read-only Helius rotation without touching execution RPC | Identify adapter/client changes | Identify rotation/fallback tests | Identify deployed endpoint health |
| Pump.fun, Bags, aggregator, manual, and coordinator routing preservation | Identify regression coverage | Identify venue test evidence | Identify any unrelated pre-existing venue failure |
| Type, format, lint, and focused-test gates | List commands/results | Attach actual output summary | List only pre-existing failures |

## Mandatory Claim Verification Gate

Before writing a single line of implementation code, re-read the original 27a prompt, this prompt, the current dirty diff, the complete live modules, the relevant tests, the SQLite schema/relationships, and the historical references named above. Confirm that every module name, function name, function signature, lifecycle relationship, JSON-RPC response shape, status value, configuration key, and persistence field referenced here is accurate in the current checkout.

In particular, verify the actual return contract of the existing RPC client boundary rather than assuming that a provider response is already unwrapped; verify the current manual trade transition and position relationships before writing startup queries; verify the current reconciler owner and shutdown path; and verify that the current Jupiter pool cannot reach any signer or execution method from a background role.

Preserve the operator-provided premise that Jupiter keys 1, 2, and 3 are assigned across independent-organization rate-limit roles. Do not weaken that premise, remove role isolation, or convert an external Portal ownership check into a code-level rejection. Treat Portal ownership and deployed runtime behavior as external acceptance checks only.

If any claim in this prompt disagrees with the live codebase, current configuration, tests, logs, or historical behavior, stop before implementation, record the discrepancy, explain its impact, and propose the smallest evidence-backed adjustment. Do not fill an uncertainty with a new parallel path, a guessed signature, a hardcoded value, or a speculative business-rule change.

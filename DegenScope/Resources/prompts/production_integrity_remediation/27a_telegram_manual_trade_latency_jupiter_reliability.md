# TASK TITLE: Telegram Manual-Trade Latency, Persistence, Jupiter Reliability, and Key Isolation

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_27a`
- **Task Type:** `implementation`
- **Priority:** P0
- **Target Branch/Range:** current `main`; re-verify the live checkout before editing
- **Depends on:** none. This is the sole implementation contract for this remediation. Also consume the 2026-08-27 Telegram/manual-trade investigation and `docs/superpowers/plans/2026-08-27-jupiter-key-pool-and-trade-isolation.md`.
- **Parallel track:** none; the callback, persistence, provider, and observability changes form one trade lifecycle
- **Finding coverage:** `JUP-FB-01` through `JUP-FB-14` from the referenced prompt, plus `TG-001` through `TG-011` below
- **Owner Intent / Done-when:** an accepted Telegram BUY/SELL is acknowledged promptly, its durable trade/position state becomes actionable immediately after trusted provider success, Jupiter failures are safely retryable and operator-friendly, execution traffic is isolated from background quotes, and every latency stage is evidenced without duplicate broadcast risk
- **Allowed production change:** `src/degenscope_v2/telegram/`, `src/degenscope_v2/trading/`, `src/degenscope_v2/persistence/`, `src/degenscope_v2/core/config.py`, `config/config.yaml`, focused tests under `tests/`, and narrowly required runtime wiring in `src/degenscope_v2/web/`
- **Out of scope:** starting or supervising ngrok, changing wallet/private-key policy, changing venue-selection semantics, re-enabling disabled chains, or broad refactoring unrelated to this lifecycle

## 2) Objective and Business Context

Manual Solana trading is time-sensitive. In the investigated case, Telegram callback receipt was logged at `2026-08-27T08:10:08.877224Z` (11:10:08.877 EAT), Jupiter reported execution success at `08:10:18.231412Z`, local confirmation then logged `transaction_confirmed_but_no_meta` at `08:10:27.422091Z`, and only afterward were `trades_taken` and `positions` written at approximately `08:10:30.488Z` and `08:10:30.528Z`. The trade-to-position write gap is about 40 ms; the damaging delay is provider/RPC confirmation and metadata reconciliation before persistence.

Every current Solana route must retain its venue-specific primary behavior, but a primary failure must reach the existing Jupiter route when `trading.routing.enable_jupiter_fallback` is enabled. This includes Pump.fun/PumpSwap paths, manual Bags/curve paths that bypass the router, and coordinator paths that call Meteora directly. The existing Bags fallback and aggregator-primary path are the implementation anchors.

The BUY therefore succeeded on-chain before the application made the position visible to a same-token SELL callback. The SELL path can consequently report `No open position`, even though the buy is already accepted or filled. A separate SELL failure also received a Jupiter `/order` HTTP 429 and was later presented through the generic `jupiter_quote_failed` path.

The observed ngrok tunnel was running and delivered the callback during this incident. Treat tunnel/process supervision as an operational concern, not the root cause. Add enough ingress/handler timing evidence to distinguish “no webhook arrived” from “the handler arrived and waited.”

## 3) Investigation Findings Matrix

| ID | Finding | Evidence | Status | Required consequence |
| --- | --- | --- | --- | --- |
| TG-001 | The webhook has a 0.85-second fallback ACK, but its `acked` flag is set only when the full callback handler returns; handler ACKs do not update that route-local state. | `web/routes/telegram.py` `telegram_webhook`, `_dispatch_with_ack`, `_fallback_ack`; `telegram/callback_handlers.py` `_answer_callback` | repo-verified | Use one request-scoped, idempotent ACK state so the first successful ACK wins and fallback/handler cannot double-answer. |
| TG-002 | Manual BUY acknowledges after token/cooldown/idempotency work and callback recording; execution remains in the same handler. | `telegram/callback_handlers.py` `run_operator_manual_buy`; `dispatch_callback` | repo-verified | ACK an accepted action before provider calls and expensive trade work; preserve immediate validation/rejection feedback. |
| TG-003 | Jupiter success is followed by local confirmation, repeated metadata reads, balance parsing, and only then manual persistence. | `trading/router.py` Jupiter route; `core/trading_rpc.py` `TradingClient.confirm_transaction`; `telegram/trade_executor.py` `execute_manual_buy` | repo-verified and log-verified | Separate trusted execution acceptance from slow reconciliation and make the accepted position durable first. |
| TG-004 | Manual BUY inserts `trades_taken` and later `positions` separately; the existing EVM Uniswap path already has an atomic trade/position store pattern. | `telegram/trade_executor.py` `insert_trade_taken` / `insert_position`; `persistence/store.py` `record_evm_uniswap_trade_and_position` | repo-verified | Add a manual Solana atomic persistence seam with idempotent replay and short SQLite transactions. |
| TG-005 | Manual SELL checks `positions` before execution and returns `no_open_position` immediately when the BUY has not yet reached SQLite. | `telegram/callback_handlers.py` `_handle_manual_sell`; `positions` query | repo-verified | The early position write is authoritative; add only a bounded in-flight-buy guard so this race cannot regress into a false rejection. |
| TG-006 | Jupiter `/order` HTTP 429 leaves the order error code empty and can be converted to generic `jupiter_quote_failed`; the incident’s diagnostic quote did not create a signed order. | `trading/jupiter_client.py` `build_order`; `trading/router.py` Jupiter failure mapping; log around the SELL failure | repo-verified and log-verified | Preserve an internal rate-limit category and provide a clean pre-broadcast retry action without retrying signed execution. |
| TG-007 | One `JupiterClient` is shared by router, refresh, valuation, milestone, limit-order, and Telegram quote callers; it reads only singular `JUPITER_API_KEY`. | `trading/coordinator.py` construction; `web/main.py` shared wiring; `core/config.py` `JupiterConfig`; `.env` numbered keys | repo-verified | Load numbered keys, reserve key 1 for execution, pool keys 2/3 for background quotes, and keep role boundaries explicit. |
| TG-008 | Helius monitoring has multi-account 429 rotation, invalid-key removal, fallback, and redacted logging, but trading confirmation is pinned to the first Helius endpoint. | `monitoring/rpc_client.py` `SolanaRPCClient`; `web/main.py` trading RPC construction; `core/trading_rpc.py` `TradingRpcConfig` | repo-verified | Reuse/adapt the existing rotation behavior for read-only trading confirmation/metadata only; never rotate a broadcast after submission. |
| TG-009 | The incident window contained 53 Jupiter 429 quote responses and 193 successful quotes in five minutes, approximately 49 requests/minute before other traffic. | `logs/degenscope.log` Jupiter quote/order events and the investigation query | log-verified | Two independent background keys are the initial pool; do not provision more keys until post-routing per-role evidence proves insufficiency. |
| TG-010 | Jupiter `/execute` success includes provider execution truth, while local metadata can lag; current `JupiterExecuteResult` does not expose all useful provider fields as typed values. | Jupiter Swap API v2 contract; `trading/jupiter_client.py` `JupiterExecuteResult`; local `transaction_confirmed_but_no_meta` event | docs-verified / repo-verified | Preserve provider success/signature and add only verified output/slot fields needed for provisional persistence and reconciliation. |
| TG-011 | After a failed `/order` build, the router can issue a second diagnostic quote; during a 429 this adds provider traffic but cannot create a signable order. | `trading/router.py` Jupiter BUY/SELL build-failure branches; incident SELL log window | repo-verified and log-verified | Preserve the classified build failure and do not make a redundant quote request after a known provider response. |

### Required all-Solana venue-fallback coverage

| Coverage | Current verified seam | Required outcome |
| --- | --- | --- |
| Pump.fun BUY/SELL primary failure | `TradingRouter.execute_buy` / `execute_sell` pumpfun arms return primary failure without Jupiter | When fallback is enabled, call the existing `_execute_jupiter_buy_route` / `_execute_jupiter_sell_route`; preserve primary error and route metadata. |
| Manual Bags BUY and Bags/curve SELL | `telegram/trade_executor.py` has direct Bags calls that bypass the router | Use the router when present so the existing Bags-to-Jupiter fallback applies; preserve direct behavior only when router infrastructure is absent. |
| Coordinator Meteora/non-Bags Solana routes | coordinator dispatch has direct Meteora arms | Route through the existing Jupiter-capable router when present, without changing primary venue success behavior. |
| Existing Bags fallback and aggregator-primary route | `TradingRouter` already owns these paths | Preserve them and do not create another Jupiter client or PumpSwap instruction builder. |

## 4) Codebase Anchors

**Required first pass:** `AGENTS.md`, `pyproject.toml`, `.cursor/rules/project-rules-and-memories.md`, and `Resources-tracked/prompts/prompt_structure.md`.

- `src/degenscope_v2/web/routes/telegram.py` — `telegram_webhook`, `_handle_callback_query`, rate/ACL ordering, fallback ACK timer, webhook response behavior
- `src/degenscope_v2/telegram/callback_handlers.py` — `_answer_callback`, `dispatch_callback`, `_handle_manual_buy`, `run_operator_manual_buy`, and `_handle_manual_sell`
- `src/degenscope_v2/telegram/trade_executor.py` — `execute_manual_buy`, `execute_manual_sell`, `ManualTradeResult`, manual trade locks, route result handling, trade/position writes
- `src/degenscope_v2/trading/router.py` — Jupiter buy/sell paths, `build_order`, `execute_signed_order`, confirmation and settlement ordering, same-venue retry rules
- `src/degenscope_v2/pumpfun/trader.py` and `src/degenscope_v2/pumpfun/lifecycle.py` — Pump.fun lifecycle/route-family behavior; verify the `pumpfun_pumpswap` primary mapping before changing only router fallback wiring
- `src/degenscope_v2/trading/bags_dbc_trader.py` and `src/degenscope_v2/trading/meteora_damm_v2_trader.py` — existing primary venue and balance/pool failure contracts
- `src/degenscope_v2/trading/jupiter_client.py` — `JupiterConfig` use, `_auth_headers`, `get_quote`, `build_order`, `execute_signed_order`, `JupiterExecuteResult`, last-error reason mapping
- `src/degenscope_v2/core/trading_rpc.py` — `TradingClient.confirm_transaction`, status/error reads, metadata retry behavior, `TradingRpcConfig`
- `src/degenscope_v2/trading/settle.py` — `settle_after_confirm` and existing settlement honesty contract
- `src/degenscope_v2/persistence/store.py` — `PersistenceStore.transactional`, `insert_trade_taken`, `insert_position`, callback idempotency/status methods, and `record_evm_uniswap_trade_and_position`
- `src/degenscope_v2/persistence/models.py` — `TradeTaken` and `Position` fields, status values, ownership and timestamps
- `src/degenscope_v2/trading/coordinator.py` and `src/degenscope_v2/web/main.py` — router construction, Jupiter lifecycle, app-state handles, worker wiring, cleanup registration
- `src/degenscope_v2/monitoring/rpc_client.py` — `HeliusAccountState`, `_get_next_helius_account`, `_post_rpc_unbounded`, 429/invalid-key/fallback behavior
- `src/degenscope_v2/social/groq_key_pool.py` — distinct-organization pool, duplicate suppression, per-key circuit state, bounded alternate, status and lifecycle pattern
- `config/config.yaml` — `solana` endpoint pools, `trading.rpc`, and `trading.jupiter`; `.env` numbered Jupiter keys are secrets and must not be copied into tracked files
- `tests/test_manual_trade_telegram_ux.py`, `tests/test_limit_buy_ux_and_jupiter_v2.py`, `tests/test_trading_robustness_prompt31.py`, and all live tests found for callback/persistence/RPC rotation
- `logs/degenscope.log` — `telegram_webhook_received`, `callback_fallback_ack_sent`, Jupiter order/execute events, `transaction_confirmed_but_no_meta`, and manual trade persistence events
- Official contracts to re-check: [Jupiter rate limits](https://developers.jup.ag/docs/portal/rate-limits), [Jupiter order and execute](https://developers.jup.ag/docs/swap/order-and-execute), and [Helius rate limits](https://www.helius.dev/docs/billing/rate-limits)

## 5) Scope Contract

### In scope

1. Correct callback ACK ownership, timing, deduplication, and stage instrumentation.
2. Fast, durable, idempotent manual BUY/SELL lifecycle after trusted Jupiter success, with delayed reconciliation for metadata/balances.
3. Honest internal Jupiter failure taxonomy and clean Telegram retry keyboards/messages.
4. Numbered Jupiter key loading, role-based isolation, background rotation, keyless degraded fallback, lifecycle ownership, and observability.
5. Read-only Helius confirmation/metadata rotation or equivalent bounded adaptation where live claim verification proves it is safe and useful.
6. All-Solana venue fallback coverage: Pump.fun primary failures, manual Bags/curve bypasses, coordinator Meteora bypasses, existing Bags fallback preservation, and aggregator-primary preservation.
7. Focused regression tests, mandatory source gates, and a requirement traceability report.

### Out of scope

- Ngrok installation, process supervision, webhook URL mutation, or tunnel retries in application code. Verify ingress separately using existing operational tooling.
- Automatic retries of signed Jupiter `/execute`, `eth_sendRawTransaction`, Solana `sendTransaction`, or any other possibly submitted transaction.
- Borrowing background Jupiter keys for a trade, using keyless Jupiter for a trade, or silently changing trade wallet/signers.
- Replacing SQLite authority with Redis, adding ad hoc SQLite connections, or holding a transaction open across network calls.
- Building a native PumpSwap instruction client, changing Pump.fun graduation thresholds, replacing Bags/Meteora traders, changing strategy policy, Telegram ACL, callback cooldown policy, or unrelated Pons/EVM behavior.

## 6) Behavior Contract and Implementation Rules

### Change A — callback acknowledgement and timestamps

- Make callback acknowledgement request-scoped and idempotent. The handler and fallback timer must share the same state; exactly one successful `answer_callback_query` may be recorded for a callback.
- Keep ACL, rate-limit, parse, callback idempotency, and manual-trading gates fail-closed. Accepted BUY/SELL actions must acknowledge before provider calls, trade locks that can wait, long persistence work, or Telegram follow-up sends. Invalid/rejected actions must receive their reason promptly.
- Preserve the current fallback deadline as a safety net unless live measurement justifies a typed configuration change. A fallback ACK must not be followed by a second callback answer; later results belong in a Telegram message/edit.
- Emit UTC wall-clock timestamps and monotonic durations for webhook received, callback dispatch start, ACK attempted/sent, trade execution start/end, Jupiter order request/response, Jupiter execute response, confirmation start/end, durable trade write, durable position write, reconciliation completion, and final Telegram result. Use low-cardinality event names and redacted mint/user context.
- **Pattern reference:** existing `_CALLBACK_ACK_TIMEOUT` fallback in `web/routes/telegram.py`, centralized `_answer_callback` in `telegram/callback_handlers.py`, and existing structured `telegram_webhook_received`/Jupiter events. Adapt ownership; do not create a second Telegram transport.

### Change B — durable fast trade lifecycle

- Treat Jupiter `/execute` `Success` with a valid signature as provider execution acceptance, while retaining local status/error checks and settlement honesty. Do not wait for repeated transaction metadata lookups before making an accepted manual position actionable.
- Add a `PersistenceStore` operation that atomically records the manual `TradeTaken` and corresponding `Position` or atomic sell-position transition using `transactional()`. It must be idempotent for the existing callback/trade identity, rollback both facts together, and keep the SQLite write short.
- For manual Jupiter BUY, persist immediately after trusted execution acceptance using verified provider output fields when available and a clearly represented provisional quote amount when metadata is still delayed. For manual Jupiter SELL, persist the sell trade and open-position reduction/close immediately after trusted success using the same contract. Do not mark a pre-broadcast failure as filled.
- Move transaction metadata, balance, actual token/proceeds correction, and settlement enrichment into a bounded post-persistence reconciliation path. Its failure must remain visible as pending/degraded and must not erase a known accepted trade or position. Register background tasks with the existing lifecycle owner and preserve cancellation.
- Preserve current non-Jupiter route semantics unless the same atomic store helper can be applied without changing their confirmation contract. Do not weaken confirmation or turn unknown execution state into failed/successful.
- Add a bounded sell-side in-flight BUY lookup/wait keyed by owner and mint only as a secondary race guard. If the buy is pending/accepted but not yet reconciled, report settlement pending/action unavailable rather than falsely reporting no position; if no durable or pending buy exists, retain the real no-position rejection.
- **Pattern reference:** `PersistenceStore.transactional()` and `record_evm_uniswap_trade_and_position`; existing `TradeTaken`/`Position` models; `settle_after_confirm`’s status/meta error distinction. Adapt the proven atomic persistence and honesty boundaries to manual Solana records.

### Change C — Jupiter error taxonomy and operator UX

- Preserve HTTP status, provider code, and bounded diagnostic details internally without exposing raw payloads or credentials. Set a stable order rate-limit reason when `/order` returns 429; never allow the empty-order-error path to manufacture `jupiter_quote_failed`.
- When `/order` already returned a classified HTTP/provider failure, do not issue a second diagnostic quote merely to discover the same reason. Only use a diagnostic quote when the build path genuinely produced no usable response/error classification, and keep that fallback bounded.
- Distinguish pre-broadcast order/quote rejection, signed execution failure, and ambiguous execution outcome. The ambiguous outcome must block duplicate retry and remain recoverable through reconciliation/status lookup.
- Present concise operator-facing messages for temporary Jupiter unavailability, invalid/non-tradable token, execution failure, and pending/unknown execution. Do not show raw provider stack text as the primary Telegram message.
- Add or reuse inline retry keyboards for pre-broadcast BUY/SELL failures. A retry must create a fresh quote/order request, obey existing callback idempotency/cooldown rules, and never retry an ambiguous `/execute`.
- **Pattern reference:** current `JupiterClient` last-error fields and `jupiter_reason_code_from_last_error`, existing `format_manual_*`/limit-order formatters, callback keyboard builders, and EVM manual callback outcome handling. Extend the existing taxonomy/keyboard seams rather than adding parallel Telegram formatting.

### Change D — Jupiter key roles and background pool

- Extend typed Jupiter configuration to resolve `JUPITER_API_KEY_1`, `_2`, and `_3` as `SecretStr` values in deterministic order, retain singular-key compatibility, deduplicate equal values, and never write secrets to tracked config or logs.
- Default role assignment: key 1 is the trade client; keys 2 and 3 form the background quote pool. Validate role indices after empty/duplicate values are removed and make missing-role/degraded configuration observable without making intentional no-key environments crash.
- Construct lifecycle-owned clients/pool instances. Route manual and automated execution, order building, execution-adjacent quotes, Telegram callbacks, and limit-order preparation through the trade lane. Route valuation, background refresh, and milestone/monitoring-only quotes through the background pool. Preserve `app.state.jupiter_client` as the trade-facing compatibility handle and expose background state separately.
- Rotate only within a role. On background 429, honor safe Jupiter rate headers when present, otherwise use bounded cooldown/backoff, then try at most one eligible alternate. Disable 401/403/invalid credentials, suppress duplicate values, and expose per-role counters. Do not borrow key 2/3 or keyless for a trade when key 1 is unavailable.
- Retain keyless access only as a background last resort, locally limited to the documented 0.5 requests/sec with no burst retry loop. It must be visible as degraded fallback and must not be used for order building or `/execute`.
- Do not retry `/execute` after success, timeout, transport failure, or ambiguous response. The signed transaction boundary is non-retryable.
- **Pattern reference:** `HeliusAccountState` and `SolanaRPCClient._post_rpc_unbounded` for rotation/removal/fallback; `GroqKeyPool` for distinct-organization semantics, duplicate suppression, per-key circuit state, bounded alternate, and lifecycle/status reporting. Adapt these patterns; do not copy provider-specific limits blindly.

### Change E — read-only confirmation latency and provider boundaries

- Confirm whether the existing `SolanaRPCClient` can safely serve the required read-only trading methods. If not, add the narrowest trading-side read pool using the existing Helius endpoint configuration and rotation behavior.
- Rotation may apply to status, confirmation, metadata, and balance reads only. Never rotate or replay a transaction submission after it may have been accepted.
- Keep confirmation truth separate from metadata availability: a successful signature/status must not be converted to failure merely because metadata is delayed, while an explicit execution error must remain failure. Reconciliation must retain provenance and update provisional amounts safely.
- **Pattern reference:** `SolanaRPCClient` Helius rotation and `TradingClient.confirm_transaction`/`settle_after_confirm`; preserve the existing sender and signer boundaries.

### Change F — all-Solana Jupiter fallback coverage

- Preserve each existing primary venue and its success path. When `trading.routing.enable_jupiter_fallback` is enabled, a Pump.fun primary BUY/SELL failure result or exception must enter the existing Jupiter route, carrying the primary failure as bounded diagnostic context. When disabled, preserve the current structured primary failure.
- Make manual Bags BUY and manual Bags or `pumpfun_curve` SELL use `coordinator.router` when it exists, so they inherit the existing fallback. Preserve the direct trader path only for the already-supported no-router degradation case.
- Make coordinator Meteora/non-Bags Solana BUY/SELL paths use the existing router when available, without changing primary venue selection or primary-success behavior. Preserve route-family/platform metadata and existing sell balance resolution.
- Keep the existing Bags-primary-to-Jupiter fallback and aggregator-primary Jupiter path intact. Do not add a second aggregator client, native PumpSwap builder, special-case mint, or new venue authority.
- **Pattern reference:** existing `TradingRouter` Bags fallback and aggregator-primary branches; adapt their route and failure contracts for Pump.fun, manual Bags/curve, and coordinator Meteora paths without creating a parallel Jupiter implementation.

## 7) Verification Plan

1. Add focused tests for shared ACK state, fallback/handler race, ACK-before-execution ordering, UTC/monotonic timing fields, webhook response timing, and exactly-once callback answering.
2. Add manual lifecycle tests for atomic BUY/SELL trade-position writes, rollback, callback replay, restart/replay idempotency, immediate SELL visibility after provider success, in-flight pending BUY handling, provisional amount reconciliation, and no duplicate broadcast.
3. Add Jupiter tests for 429 classification, no redundant diagnostic quote after a classified build failure, clean retry keyboard, invalid/non-tradable errors, ambiguous `/execute`, no execute retry, numbered-key resolution, role isolation, duplicate suppression, background rotation/cooldown, invalid-key removal, keyless limiter, and lifecycle cleanup.
4. Add venue-fallback tests for Pump.fun BUY/SELL failure and exception with fallback enabled/disabled, manual Bags/curve router preference, coordinator Meteora router preference, preserved Bags fallback, preserved aggregator-primary behavior, route metadata, and no native PumpSwap implementation.
5. Add read-only RPC tests for metadata lag, explicit status error, bounded endpoint rotation, fallback exhaustion, and proof that send paths are untouched.
6. Run focused tests with `poetry run pytest`; then run `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/`. Record every pre-existing failure separately.
7. After separate authorization for restart, verify redacted startup role counts, callback stage timestamps, per-role Jupiter counts/429s/fallbacks, persistence ordering, venue-fallback events, and bounded reconciliation. Verify webhook receipt separately from ngrok/process health.

## 8) Acceptance Evidence Contract

Completion chat must include: changed file + intent; before/after behavior and negative guarantees; exact test/gate commands and results; representative redacted timing evidence; per-role Jupiter key-pool evidence; venue-fallback evidence; persistence/reconciliation evidence; confirmation that no signed request was retried and no redundant diagnostic quote was issued after a classified build failure; source claims re-verified against the live branch; discrepancies and residual risks; and a requirement traceability table mapping `JUP-FB-01`–`JUP-FB-14` and `TG-001`–`TG-011` to implementation and verification.

Do not claim production readiness from unit tests alone. Separate local implementation evidence, authorized runtime/restart evidence, and any live trading evidence. No live trade or credential/deployment mutation is authorized by this prompt.

## 9) Deliverables

- Production changes for all-Solana Jupiter fallback coverage, callback ACK ownership/timing, manual trade persistence/reconciliation, Jupiter error/UX behavior, numbered-key role isolation, and safe read-only confirmation rotation where verified.
- Focused regression tests and any required sanitized machine-readable spike output under `playground/out/`; forensic narrative belongs in completion chat.
- No secret values in tracked files, test output, logs, or artifacts.
- Completion report with the acceptance evidence contract and requirement traceability table.

## 10) Mandatory Claim Verification Gate — perform before any code change

Before writing a single line of code, re-open every path, symbol, configuration key, table column, log event, and provider field named in this prompt. Confirm current function signatures, callback flow, lifecycle ownership, route result contracts, SQLite schemas, Jupiter response fields, Helius endpoint behavior, and test locations against the live checkout; line numbers and prior incident notes are not authority.

Specifically verify that the reported timestamps, 429 counts, 40-ms trade-to-position gap, ACK ordering, singular Jupiter configuration, Helius first-endpoint pinning, and existing atomic EVM persistence pattern still match current code and evidence. Confirm whether any requested behavior is already implemented. Treat the user-provided independent-organization relationship as an input to verify in Jupiter Portal, not as something inferable from key strings.

If any claim, module name, function signature, architectural relationship, provider field, or assumption disagrees with the live branch, stop before editing and report: the prompt claim, observed reality, impact, and proposed adjustment or blocking question. Do not guess, silently substitute a similarly named module, add a speculative spike, or proceed until the discrepancy is resolved. Re-read this prompt’s scope and acceptance contract after the diff, then run the required verification gates before declaring completion.

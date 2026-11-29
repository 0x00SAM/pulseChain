# StalkFun Quantified — Production Technical Design Document

> **Status:** AUTHORITATIVE — handoff-ready after repository-grounded runtime, RPC/WSS, wallet, operator, Telegram, recovery, and execution closure audit  
> **Revision:** 4.0 — RPC/WSS and capital-network closure pass  
> **System:** DegenScope V2  
> **Target:** Solana / Pump.fun StalkFun Quantified automated intelligence, alerting, execution, de-risking, and operator interaction  
> **Implementation model:** one implementation pass, no prompt pack  
> **Primary research basis:** `Resources-tracked/STALKFUN_QUANTIFIED_INVESTIGATION_AND_STRATEGY_TRANSCRIPTION.md`  
> **Repository index:** `PYTHON_TREE.md`  
> **Repository policy:** `AGENTS.md`  
> **Repository baseline audited for this revision:** `main` at `279c8592107c714c415d4abc185255cab914e611` on 2026-09-06. The implementing agent MUST re-read the then-current checkout before editing because current executable code/config/schema wins over this authoring snapshot when the repository has legitimately evolved.

---

# 0. One-line implementation directive

The complete implementation prompt is:

```text
Read and execute Resources-tracked/STALKFUN_QUANTIFIED_TECHNICAL_DESIGN.md
```

That means **implement the complete production runtime in the current `main` checkout**. It does not mean scaffolding, a prototype, shadow-only behavior, tests without runtime wiring, a follow-up plan, or a prompt pack.

There is no later prompt owner. Every code-verifiable requirement in this document remains owned by the same implementation task until the producer, consumer, lifecycle, persistence, RPC/WSS, recovery, wallet, capital, position, exit, Telegram, operator, and observability paths are closed.

`AGENTS.md` is mandatory. In particular, runtime closure precedes test activity.

---

# 1. Contract language, authority, and handoff standard

## 1.1 Normative words

- **MUST / MUST NOT**: mandatory production requirement.
- **SHOULD / SHOULD NOT**: required unless current repository evidence proves an equivalent or safer implementation; any deviation must be recorded in the completion report.
- **MAY**: optional; the core live path must not depend on it.

## 1.2 Authority order

If sources conflict, use this order:

1. current executable code, effective config, schema/migrations, and verified provider/RPC contracts in the implementation checkout;
2. explicit product behavior locked by this TDD;
3. accepted raw/provider/on-chain evidence and durable point-in-time observations;
4. `STALKFUN_QUANTIFIED_INVESTIGATION_AND_STRATEGY_TRANSCRIPTION.md`;
5. historical prose/comments/playground artifacts.

The research transcription is evidence, not a profitability guarantee. It records useful empirical findings but also earlier lookahead mistakes and small/stratified samples.

## 1.3 Meaning of “handoff-ready”

This document is intended to leave no known material architectural decision for the implementation agent to invent. It does **not** claim that software can be guaranteed defect-free before implementation/live verification. Completion still requires the implementation agent to re-read current source, close every actual runtime seam, then verify it.

## 1.4 Meaning of “100% production runtime functionality”

Completion means **100% of the DegenScope-owned behavior specified here is reachable, lifecycle-owned, durable, restart-safe, observable, and fail-safe**. External RPCs, providers, Solana, Telegram, or markets may fail; such failure must become a truthful degraded/unavailable state with deterministic safe behavior.

---

# 2. Objective

Build **StalkFun Quantified** as a first-class live DegenScope Solana strategy that converts StalkFun’s Pump.fun callout activity into a low-latency, point-in-time quantitative execution system while preserving DegenScope’s existing automatic wallet authority and per-operator manual-trading experience.

The system MUST:

1. Detect StalkFun’s Pump.fun wallet buy through the existing Pump direct-chain lane and use it only as a **pre-arm hint**.
2. Use pre-arm time to prepare safe evidence, RPC state, route state, and deterministic account context.
3. Treat a **durably canonicalized StalkFun callout** as the only StalkFun-specific capital trigger.
4. Reject stale/backlogged calls from automatic execution.
5. Build one immutable, zero-lookahead feature snapshot per call/formula version.
6. Evaluate T1/T2/T3 deterministically and select the strongest tier exactly once.
7. Auto-buy exactly **0.02 SOL** when the tier and all final gates pass; never silently downsize.
8. Reuse the **existing production Solana auto-trading wallet authority**; create no StalkFun private key.
9. Use explicit, resilient RPC/WSS ownership for subscription, reads, signing inputs, broadcast, confirmation, and recovery.
10. Persist a crash-reconcilable execution identity and expected signature before any broadcast.
11. Reconcile actual token quantity and actual cost before an active position exists.
12. Supervise the position through StalkFun-specific exit policy while preserving central emergency/operator exits.
13. Preserve manual BUY/SELL/limit actions for every configured Telegram operator using that operator’s existing manual wallet.
14. Deliver the full standard Solana action surface on StalkFun product alerts, with StalkFun-specific strategy controls.
15. Make `📖 StalkFun Lore` a fast DB-backed latest-provider-lore drill-down.
16. Recover safely after process death, WSS disconnect, RPC endpoint failure, provider gap, signing/broadcast ambiguity, or Telegram failure.
17. Persist inputs, decisions, RPC provenance/capability, attempts, wallet identity, positions, exit evidence, operator actions, latency, and outcomes.
18. Expose readiness that proves the lane can genuinely detect, qualify, execute, supervise, and support operators.

The engineering objective is minimum work after canonical call persistence **without sacrificing point-in-time correctness, RPC honesty, or shared capital safety**.

---

# 3. Explicit non-goals and prohibited architecture

The implementation MUST NOT:

- create a second independent Pump websocket lifecycle solely for StalkFun;
- create another Pump API, GMGN, Atlas, TradingCoordinator, router, signer, or swapper authority;
- create a parallel positions table or manual-trade executor;
- introduce `${STALKFUN_QUANTIFIED_PRIVATE_KEY}` or any new StalkFun wallet secret;
- copy an existing private key into a second StalkFun config field;
- use CALLGRAPH shadow capital paths for live execution;
- enable CALLGRAPH `capital_execution` merely to make StalkFun trade;
- use an LLM in the entry formula or capital critical path;
- use future/post-call caller consensus as an entry feature;
- treat mutable post-`t0` holder state as historical state;
- infer missing bundler/dev/CEX/token-quantity/flow evidence as zero;
- use public Solana RPC as an automatic-capital broadcast endpoint;
- generate a new signed transaction while a prior signed attempt may have landed;
- treat a transport timeout as proof that a transaction failed;
- use `blockSubscribe` as a mandatory StalkFun dependency;
- subscribe multiple mint pubkeys in one `logsSubscribe.mentions` request;
- let catch-up/backfill RPC work starve capital-critical RPC;
- let manual positions block automated positions merely because the mint matches;
- let StalkFun SELL affect manual/Scalping/Fortress/other positions;
- let StalkFun HOLD disable emergency or hard-risk exits;
- reuse Scalping/Fortress strategy controls on StalkFun alerts;
- route StalkFun product alerts through the keyboardless generic CALLGRAPH presentation;
- let Telegram delivery gate capital.

---

# 4. Verified current-repository baseline

These facts were verified against the audited baseline and must be rechecked at implementation time.

## 4.1 Solana monitoring HTTP RPC

`src/degenscope_v2/monitoring/rpc_client.py` owns `SolanaRPCClient`, which currently supports:

- multiple Helius HTTP RPC endpoints with round-robin rotation;
- bounded shared request concurrency;
- `getTransaction` with processed/confirmed fallback;
- `getSignaturesForAddress`;
- 429/error/invalid-key handling;
- fallback HTTP endpoints;
- startup endpoint probing through `getLatestBlockhash`.

Current construction does **not** place every configured private HTTP endpoint into one ordered pool when Helius endpoints are present. Revision 4 explicitly closes this.

## 4.2 Solana WSS

Current production config contains:

```text
solana.helius_wss_endpoints[1..5]
solana.rpc_ws
solana.rpc_ws_fallback
```

`web/main.py` currently builds the common `wss_pool` as Helius WSS endpoints **or** one `rpc_ws`. Therefore `rpc_ws`/`rpc_ws_fallback` are not both retained after a healthy Helius list exists. Revision 4 closes this.

`validate_wss_endpoints()` currently probes WSS endpoints through `getSlot` at `processed` commitment.

## 4.3 Existing Pump WSS path

`PumpfunListener` currently owns one WSS connection lifecycle, endpoint rotation, ping/reconnect, coverage telemetry, signature dedupe, and the production Pump program:

```text
logsSubscribe({mentions: [pump_program_id]}, {commitment: processed})
```

For relevant log signatures it calls `SolanaRPCClient.get_transaction_with_commitment_fallback()` and parses/persists the result before invoking its sink.

The current path has an unconditional 200 ms delay before first transaction fetch. StalkFun requires immediate-first fetch.

## 4.4 Proven dynamic WSS subscription pattern

`InsiderActivityListener` already implements the repo’s mature dynamic PubSub pattern:

- one `logsSubscribe` per watched address;
- unique request IDs;
- subscription-ID mapping;
- a **single reader** that dispatches JSON-RPC responses to per-request futures and `logsNotification` to a queue;
- dynamic subscribe/unsubscribe;
- reconnect/resubscribe;
- bounded subscription count;
- `getSignaturesForAddress` + `getTransaction` catch-up after subscription;
- live/catch-up signature dedupe.

StalkFun MUST reuse/generalize this proven pattern rather than introduce concurrent `ws.recv()` calls or an unrelated subscription manager.

## 4.5 Solana capital/trading RPC

`src/degenscope_v2/core/trading_rpc.py` owns `TradingClient` and currently supports:

- background `getLatestBlockhash` cache at processed commitment;
- explicit fresh blockhash refresh;
- `simulateTransaction`;
- `sendTransaction` with `skipPreflight=true`, `maxRetries=0` by default;
- confirmation;
- `getSignatureStatuses(searchTransactionHistory=true)` execution-error truth;
- `getTransaction(jsonParsed)` metadata;
- `getBalance`;
- `getTokenAccountBalance`;
- `getAccountInfo`;
- `getMultipleAccounts` for LUTs.

At the audited baseline it wraps **one** `AsyncClient` URL. `web/main.py` effectively selects the first healthy Helius monitor endpoint for it. This single-endpoint capital dependency is insufficient for the StalkFun availability/recovery contract; Revision 4 requires private-endpoint failover.

## 4.6 Native Pump route RPCs

`NativeCurveTrader` currently:

- reads the bonding-curve account with `getAccountInfo`;
- resolves mint token-program identity by account owner;
- obtains a priority-fee recommendation;
- explicitly refreshes `getLatestBlockhash` before native Pump send because the repo has observed `BlockhashNotFound` with cached values;
- signs locally;
- sends through `TradingClient.send_transaction`;
- confirms/status-checks;
- obtains transaction metadata and balance deltas;
- falls back to live token-account balances when needed;
- re-reads live token balance before sell.

These are StalkFun capital RPC dependencies, not optional implementation details.

## 4.7 Priority fee RPC

`PriorityFeeManager` uses Helius-specific `getPriorityFeeEstimate`. A generic Solana node is not assumed to implement this custom method. Existing behavior can fall back to cached/default fee when Helius fee estimation fails.

## 4.8 Sender and Jupiter

`Helius Sender` is currently a special low-latency path used for eligible Bags transactions; native Pump curve sends are standard RPC sends.

Jupiter Swap API v2 builds an order, signs locally, then uses Jupiter `/execute` for managed landing. On-chain truth afterward still comes from `TradingClient` status/meta/balance reads.

StalkFun MUST respect the actual selected route; “RPC send” is not universally the submission mechanism.

## 4.9 Settlement truth

`settle_after_confirm()` re-reads signature execution error and transaction metadata. It does not treat an SDK confirmation call alone as complete truth.

## 4.10 Pump normalized event gap

`PumpfunParsedEvent` currently has mint, participant, SOL amount, event time, and flow completeness but not authoritative participant token amount/decimals. The parser already receives pre/post token balances. Revision 4 requires exact token-delta projection when provable.

## 4.11 Shared provider intelligence

`TokenAuditCoordinator` owns lifecycle integration for Pump API, GMGN REST/WSS, Atlas REST/Socket.IO, holder graph/funding normalization, provider budgets, and durable obligations. StalkFun consumes it; it does not instantiate clients.

## 4.12 CALLGRAPH callouts

CALLGRAPH owns canonical call persistence. `/callout/top/{mint}` is a real token-scoped history route. Normal polling is 60 seconds; token/user history normally enters historical cadence. `on_callout` fires after canonical persistence only for changed records, so callback-loss recovery is necessary.

## 4.13 StalkFun identity

Tracked evidence identifies the StalkFun caller/Pump wallet as:

```text
StaLkCan99sSzKunhu5SoWYSMHFaprjDTJnbY351hi3
```

Never identify it from lore text.

## 4.14 Trading/wallet baseline

Current Scalping/Fortress strategies resolve existing automatic wallet keys through strategy configuration. `TradingCoordinator` owns shared routing, positions, capital policy, and recovery surfaces.

The automated in-memory position cache is mint-keyed while durable uniqueness is strategy-scoped. Current normal buy persistence can occur after network submission. Current capital policy can recommend downsize. Those gaps are explicitly owned here.

## 4.15 Telegram/manual baseline

Telegram ingress authenticates the webhook, checks durable ACL, rate-limits, resolves the pressing user, and passes configured per-user manual wallets into callbacks.

Manual BUY/SELL/limits already use the pressing operator’s `telegram.manual_trading.user_keys` wallet and `manual` position ownership.

`PersistenceStore.get_token_context_data(mint)` deliberately picks a non-manual open position for automated context. Broad `has_open_position_for_mint()` includes manual rows and MUST NOT be reused unqualified for automated exclusivity.

## 4.16 Standard Solana keyboard

The standard Scope/Argus Solana action surface currently contains Analyzer, Scalping/Fortress SELL/HOLD, Personal Manual Trades, configured BUY/SELL/limit buttons, X/Dexscreener/venue, and GMGN. Amounts and limit presets come from live config.

---

# 5. Locked product behavior

## 5.1 Live defaults

```text
stalkfun_quantified.enabled = true
T1.enabled = true
T2.enabled = true
T3.enabled = true
T1.auto_trade_enabled = true
T2.auto_trade_enabled = true
T3.auto_trade_enabled = true
execution.enabled = true
execution.dry_run = false
execution.buy_amount_sol = 0.02
execution.allow_downsize = false
```

## 5.2 Existing Solana auto wallet — no StalkFun secret

There is no `stalkfun_quantified.execution.private_key` field and no `STALKFUN_QUANTIFIED_PRIVATE_KEY` environment variable.

Use a non-secret binding such as:

```yaml
execution:
  wallet_binding:
    mode: existing_solana_auto
    source_strategy: null
```

Resolution rules:

1. Resolve public keys of enabled existing automatic Solana wallet authorities.
2. If exactly one distinct key exists, bind to it.
3. If more than one exists and current production config already designates a primary Solana auto wallet, use that authority.
4. Otherwise require a **non-secret selector** naming one existing authority; inspect current production config/environment per `AGENTS.md`, never invent/copy a key.
5. Inject a process-local resolved keypair authority into StalkFun/shared coordinator seams; do not duplicate secret text.

Persist the resolved public key with execution/lifecycle audit state.

## 5.3 Wallet-binding stability

Every claim/open StalkFun position records `execution_wallet_pubkey`.

If restart config resolves to a different pubkey than an open StalkFun position:

```text
WALLET_BINDING_MISMATCH
```

Block new StalkFun entries and automatic mutation of the unresolved old position; preserve it and surface readiness failure. Never fabricate custody migration.

## 5.4 Shared-wallet capital serialization

All real automated buys sharing a wallet must pass through a wallet-public-key lock/reservation spanning final spendable-balance check through durable signed-attempt/submission handoff.

This prevents two strategies on different mints from both reading the same free SOL and overspending it.

## 5.5 Exact amount

Requested signed input is exactly 0.02 SOL. If shared policy says a smaller size is safe, do not sign:

```text
CAPITAL_POLICY_DOWNSIZE_REQUIRED
```

## 5.6 One strategy, three tiers

One registered strategy:

```text
StalkFunQuantified
```

Tier arbitration:

```text
T1 > T2 > T3 > NO_TRADE
```

A call creates one immutable policy decision and at most one auto position.

## 5.7 Wallet buy is pre-arm only

A Pump buy by the StalkFun wallet means only `PRE-ARM`. It cannot reach signing/broadcast.

## 5.8 Canonical callout is the StalkFun-specific capital trigger

Capital is eligible only after matching StalkFun callout data exists in canonical CALLGRAPH persistence and reaches/re-enters the StalkFun decision runtime. CALLGRAPH’s capital switch remains independent.

## 5.9 Manual trading on StalkFun alerts

Every configured operator retains the normal personal manual BUY/SELL/limit capability on StalkFun product alerts.

Manual actions:

- use current ACL/rate limit/manual dry-run/live mode;
- resolve the pressing operator’s existing manual wallet;
- reuse existing manual execution/reconciliation/position ownership;
- affect only that operator’s manual position;
- never consume the StalkFun auto claim;
- do not use the auto wallet unless independently configured as that user’s manual wallet.

If live manual trading is expected, operator-surface readiness detects configured operators lacking usable manual-wallet binding.

## 5.10 Exact StalkFun keyboard

Create a dedicated composer that reuses shared manual/limit/link rows and replaces only product-specific top controls.

Required order:

```text
📖 StalkFun Lore
🔴 STALKFUN SELL | ✋ STALKFUN HOLD
--- Personal Manual Trades ---
<current configured BUY row>
<current configured SELL row>
<current configured L-BUY row when enabled>
<other standard limit/action rows when applicable>
X | Dexscreener | resolved Pump/PumpSwap venue
GMGN
```

No Analyzer. No Scalping/Fortress strategy buttons. Do not hardcode current screenshot amounts or URLs.

## 5.11 StalkFun Lore

`stalkfun_lore:<mint>` is a DB-only, read-only callback:

1. normal ACL/rate-limit/fast ACK;
2. validate Solana mint;
3. query canonical CALLGRAPH calls for that mint and configured StalkFun caller;
4. choose latest provider callout and its latest persisted revision by revision/availability order;
5. render persisted provider `thesis`, provider call time, and revision/update indication;
6. label it StalkFun provider lore;
7. no row => `No StalkFun lore persisted for this token yet.`;
8. no Pump API/LLM call on button press.

## 5.12 STALKFUN SELL

`stalkfun_sell:<mint>` targets only the real open `StalkFunQuantified` automated position.

It uses shared callback idempotency/ACL, a typed public coordinator strategy-exit method, shared route/locks/crash-safe attempt persistence/reconciliation, and reason `STALKFUN_OPERATOR_SELL`.

No StalkFun position => clear no-position response. Existing/pending/ambiguous exit => no duplicate sell.

## 5.13 STALKFUN HOLD

`stalkfun_hold:<mint>` means:

> Continue managing this StalkFun position under the current StalkFun exit policy and return a fresh managed-state status.

Persist `STALKFUN_OPERATOR_HOLD` actor/time and trigger an immediate supervisor re-evaluation/status response.

It is **not** a safety override. It cannot suppress emergency liquidation, dev/holder dump exits, hard stop, fee/liquidity protection, operator SELL, submitting exit, reconciliation, or shutdown safety.

## 5.14 Source-aware manual follow-ups

StalkFun-origin manual/limit callbacks/drafts/orders must preserve a bounded `stalkfun_quantified` presentation context so success/failure/order follow-ups rebuild the StalkFun keyboard rather than reverting to Analyzer/Scalping/Fortress.

Execution still delegates to existing manual functions. Callback data must remain <=64 UTF-8 bytes.

## 5.15 Manual and automated positions may coexist

Automated exclusivity means:

```text
status=open
AND is_simulated=false
AND owner_user_id IS NULL
AND strategy is automatic (not manual/operator-owned)
```

A manual owner row must not block an otherwise eligible StalkFun automated entry.

---

# 6. Point-in-time epistemic contract

For a StalkFun call:

```text
t0 = provider CalloutRecord.created_at
tr = canonical CALLGRAPH receipt/available time
te = local decision evaluation time
```

All are aware UTC and persisted independently.

A feature is entry-admissible only if:

1. it was genuinely available to DegenScope at/before `t0`; or
2. a verified provider/on-chain contract reconstructs the historical fact for `t0`, with provenance.

Current holder data fetched after `t0` is not historical holder state just because a row has `enteredAt <= t0`.

Callout event history may be reconstructed from immutable provider IDs/times if prefix coverage is proven.

Null is never zero. Contradictory unresolved evidence cannot be selected simply because it makes the tier eligible.

---

# 7. Runtime topology

```mermaid
flowchart TD
    WSS[Shared validated Solana WSS pool] --> PUMP[Existing PumpfunListener]
    PUMP --> PLOG[Pump program logsSubscribe processed]
    PLOG --> MONRPC[Shared monitoring HTTP RPC pool]
    MONRPC --> TX[getTransaction processed->confirmed]
    TX --> PE[Canonical Pump evidence]
    PE --> CG[CALLGRAPH Pump sink]
    CG -->|bounded nowait wallet-buy hint| ARM[StalkFun pre-arm]

    ARM --> AUDIT[TokenAuditCoordinator]
    ARM --> TOP[CALLGRAPH critical ASC top(mint)]
    ARM --> PREP[Native curve deterministic preparation]
    ARM --> PREFLIGHT[Wallet/RPC readiness preflight]

    TOP --> CDB[(Canonical CALLGRAPH calls)]
    CDB --> CQ[StalkFun canonical-call queue]
    CDB --> REC[Missing-decision recovery]
    REC --> CQ

    CQ --> SNAP[Immutable t0 snapshot]
    SNAP --> TIER[T1/T2/T3 arbitration]
    TIER --> GATES[Fresh mark + safety + wallet capital guard]
    GATES --> CLAIM[Durable decision/execution claim]
    CLAIM --> TRADE[Shared TradingCoordinator]
    TRADE --> TRPC[Private trading RPC pool / selected route]
    TRPC --> SIGN[Fresh account state + blockhash + local signing]
    SIGN --> ATTEMPT[Persist expected signature/attempt before send]
    ATTEMPT --> SUBMIT[Native RPC send or Jupiter execute]
    SUBMIT --> STATUS[getSignatureStatuses + getTransaction + balances]
    STATUS --> POS[(Generic PositionLifecycleSnapshot)]

    POS --> MINTSUB[Per-open-mint logsSubscribe processed]
    MINTSUB --> MONRPC
    MINTSUB --> EXIT[StalkFun ExitSupervisor]
    MONRPC --> CATCHUP[getSignaturesForAddress + getTransaction catch-up]
    CATCHUP --> EXIT
    AUDIT --> EXIT
    EXIT --> TRADE

    CDB --> LORE[DB StalkFun Lore]
    TIER --> ALERT[Shared AlertWorker]
    POS --> ALERT
    ALERT --> KB[StalkFun keyboard]
    KB --> MANUAL[Existing per-operator manual executor]
    KB --> OPS[StalkFun SELL/HOLD]
```

---

# 8. StalkFun package

Create focused modules only:

```text
src/degenscope_v2/stalkfun/
    __init__.py
    models.py
    policy.py
    repository.py
    coordinator.py
    exit_supervisor.py
```

Typed contracts include at least arm state, rank interval/coverage, feature snapshot, narrative class, tier match/decision, auto-wallet binding public identity, execution claim, latency trace, exit tracking/signal, RPC capability/coverage references, operator action references, and runtime status.

`policy.py` is deterministic/I/O-free. `repository.py` uses the process-owned `PersistenceStore`; no separate SQLite connection. `coordinator.py` owns bounded StalkFun queues/preparation/decision/recovery but not provider/RPC/signing lifecycle. `exit_supervisor.py` owns normal StalkFun exit policy only.

---

# 9. Configuration contract

Add typed `StalkFunQuantifiedConfig` under `EffectiveConfig`.

Canonical shape:

```yaml
stalkfun_quantified:
  enabled: true
  formula_version: "stalkfun_quantified_v1"
  narrative_classifier_version: "stalkfun_narrative_v2"
  exit_policy_version: "stalkfun_exit_policy_v1"

  source:
    pump_wallet: "StaLkCan99sSzKunhu5SoWYSMHFaprjDTJnbY351hi3"
    callout_user_ids:
      - "StaLkCan99sSzKunhu5SoWYSMHFaprjDTJnbY351hi3"

  prearm:
    enabled: true
    arm_ttl_seconds: 180
    queue_capacity: 256
    max_active_arms: 16
    max_concurrent_preparations: 4
    holder_feature_max_age_at_t0_seconds: 15.0

  critical_callout_lane:
    enabled: true
    queue_capacity: 32
    max_concurrent_requests: 4
    max_requests_per_arm: 10
    poll_offsets_seconds: [0.0, 0.5, 1.0, 2.0, 5.0, 10.0, 20.0, 30.0, 60.0, 120.0]
    per_source_hourly_requests: 600
    global_hourly_requests: 1200
    rank_page_limit: 100
    user_mint_fallback_enabled: true

  rpc:
    # Endpoints are inherited from the existing solana/trading config; no URLs or
    # credentials are duplicated here.
    monitoring_max_concurrent: 10
    catchup_max_concurrent_mints: 3
    catchup_page_limit: 100
    catchup_max_pages_per_gap: 5
    catchup_transaction_fetch_concurrency: 6
    retained_mint_watch_enabled: true
    retained_mint_watch_max_positions: 3
    retained_mint_subscription_timeout_seconds: 10.0
    require_private_trading_rpc: true
    allow_public_monitoring_last_resort: true
    allow_public_capital_rpc: false
    processed_event_commitment: "processed"
    catchup_commitment: "confirmed"
    confirmation_commitment: "confirmed"

  entry:
    max_provider_callout_age_seconds: 30.0
    max_trigger_queue_age_seconds: 2.0
    evidence_grace_ms: 250
    fresh_market_mark_max_age_ms: 1000
    min_current_to_callout_mc_ratio: 0.85
    max_current_to_callout_mc_ratio: 1.15

  execution:
    enabled: true
    dry_run: false
    wallet_binding:
      mode: "existing_solana_auto"
      source_strategy: null
    buy_amount_sol: 0.02
    allow_downsize: false
    max_concurrent_positions: 3

  tiers:
    tier1: {enabled: true, auto_trade_enabled: true}
    tier2: {enabled: true, auto_trade_enabled: true}
    tier3: {enabled: true, auto_trade_enabled: true}

  exit:
    enabled: true
    poll_interval_seconds: 1.0
    hard_stop_loss_pct: 35.0
    principal_trigger_multiple: 2.0
    principal_fallback_sell_pct: 50.0
    trailing_start_multiple: 2.0
    trailing_2x_to_3_5x_pct: 25.0
    trailing_above_3_5x_pct: 30.0
    holder_pnl_tighten_multiple: 4.5
    tightened_trailing_pct: 12.0
    top5_single_wallet_sell_fraction: 0.50
    top10_multi_wallet_count: 2
    top10_multi_wallet_window_seconds: 60
    watched_supply_dump_pct: 2.5
    flow_window_seconds: 30
    flow_stagnation_seconds: 180
    gmgn_trade_recovery_enabled: true

  alerts:
    delivery_enabled: true
    entry_enabled: true
    no_trade_enabled: true
    exit_enabled: true
    execution_failure_enabled: true
    destination_key: "global_default"
    no_trade_max_per_hour: 60
    dedupe_window_seconds: 900
    full_operator_keyboard: true
    lore_button_enabled: true

  retention:
    terminal_arms_days: 30
    feature_snapshots_days: 180
    decisions_days: 180
    execution_claims_days: 180
```

StalkFun RPC config references policies/concurrency only. Endpoint URLs, Helius keys, Chainstack/private RPCs, and public fallback remain owned by the existing `solana` / `trading.rpc` configuration.

## 9.1 Startup cross-validation

Live StalkFun execution fails closed when any mandatory condition is false:

- global trading is enabled/live;
- Pump direct-flow and CALLGRAPH ingestion/on-chain correlation are enabled;
- shared Pump API is constructable;
- existing auto-wallet binding resolves deterministically;
- exact amount is 0.02 and downsize false;
- at least one auto tier is enabled;
- schema/migrations exist;
- no duplicate real automated open positions remain unresolved;
- wallet-level capital guard is initialized;
- at least one **private** trading RPC endpoint is healthy;
- at least one WSS endpoint is healthy and the Pump program `logsSubscribe` can be confirmed;
- a fresh blockhash can be obtained;
- selected auto route is crash-safe;
- required startup recovery is complete.

Public mainnet RPC can be a non-capital monitoring last resort only; its availability cannot make capital readiness green.

---

# 10. Authoritative Solana RPC/WSS ownership contract

This section is mandatory and supersedes vague “use RPC” language elsewhere.

## 10.1 Three network roles

StalkFun uses three distinct Solana network roles:

### A. Monitoring HTTP read pool — `SolanaRPCClient`

Purpose: transaction enrichment, WSS gap recovery, non-signing/history reads.

Build one ordered, deduplicated endpoint set equivalent to:

```text
healthy solana.helius_rpc_endpoints
-> solana.rpc_http
-> solana.rpc_http_fallback
-> solana.public_rpc_endpoint (read-only last resort only)
```

Do not discard configured private fallbacks just because the Helius list exists.

Every endpoint is startup-probed. Helius-specific invalid-key/rate-limit state remains endpoint-local. Existing bounded monitoring concurrency is retained.

StalkFun uses typed public methods; it MUST NOT reach into `SolanaRPCClient._post_rpc` from StalkFun code.

### B. WSS PubSub pool

Build one ordered, deduplicated set equivalent to:

```text
healthy solana.helius_wss_endpoints
-> solana.rpc_ws
-> solana.rpc_ws_fallback
```

No public WSS dependency is invented unless current config explicitly provides one.

Startup `getSlot(processed)` proves transport only. StalkFun/Pump event readiness additionally requires successful subscription acknowledgement.

The existing Pump listener remains the WSS lifecycle owner for Pump program + retained StalkFun mint watches. If code quality demands extracting a reusable internal subscription manager, it remains owned by the same socket lifecycle rather than creating a second independent StalkFun socket.

### C. Private capital/trading HTTP pool — `TradingClient`

Extend the current one-URL `TradingClient` into an ordered private endpoint pool or an equivalent shared failover adapter.

Eligible endpoints are healthy configured **private** Solana RPCs, equivalent to:

```text
healthy solana.helius_rpc_endpoints
-> solana.rpc_http
-> solana.rpc_http_fallback
```

Deduplicate by normalized endpoint identity. `solana.public_rpc_endpoint` is excluded from:

- final capital authorization;
- fresh blockhash for signing;
- `sendTransaction`;
- capital-critical confirmation/reconciliation when a private endpoint is required for trustworthy readiness.

A public endpoint may still be queried by monitoring/research recovery but never makes `stalkfun_quantified.entry_ready` green.

## 10.2 RPC operation matrix

| Stage | Operation | Owner | Commitment / semantics | Failure posture |
|---|---|---|---|---|
| WSS startup | `getSlot` | WSS validator | processed | remove unhealthy endpoint |
| Pump source | `logsSubscribe` Pump program | existing Pump WSS owner | processed | rotate/reconnect; readiness degraded |
| Open-position source | one `logsSubscribe` per mint | same WSS owner | processed | coverage gap + catch-up; no invented zero flow |
| Unsubscribe | `logsUnsubscribe` subscription id | same WSS owner | n/a | bounded retry; durable retain reason survives restart |
| Log enrichment | `getTransaction` | monitoring HTTP pool | immediate processed, then confirmed fallback | bounded retry/budget; unknown on exhaustion |
| Gap recovery | `getSignaturesForAddress` | monitoring HTTP pool | confirmed | bounded pagination; mark incomplete coverage if cursor not reached |
| Gap tx hydration | `getTransaction` | monitoring HTTP pool | confirmed preferred | preserve missing/parse-failure state |
| Final wallet funds | `getBalance` | private trading RPC / typed balance service | fresh read immediately under wallet-capital lock | no cached-only authorization |
| Mint program | `getAccountInfo` | private trading RPC | current route read | fail safe if unknown |
| Bonding curve | `getAccountInfo` | private trading RPC | current route read | no native curve entry if missing/complete/mismatched |
| Token balance | `getTokenAccountBalance` | private trading RPC | current | unknown quantity => reconciliation, not zero |
| Build | `getLatestBlockhash` | private trading RPC | processed | failover private endpoints; do not sign stale blockhash |
| Fee | `getPriorityFeeEstimate` | verified Helius RPC capability | Helius custom | cached/configured fallback with telemetry; generic RPC not assumed capable |
| Optional route sim | `simulateTransaction` | private trading RPC | route-specific | do not add mandatory hot-path simulation unless current route requires it |
| Native submit | `sendTransaction` | private trading RPC pool | skipPreflight/current route semantics | exact-signed-tx failover rules in §20 |
| Jupiter submit | Jupiter `/execute` | shared Jupiter client | managed landing | expected signature persisted first; RPC reconciles ambiguity |
| Status | `getSignatureStatuses` | private trading RPC pool | search history | authoritative execution-error/recovery input |
| Meta | `getTransaction` | private trading RPC pool | confirmed/jsonParsed | retry bounded metadata lag |
| Reconcile | wallet/token balance reads | private trading RPC | fresh | preserve ambiguity if evidence insufficient |
| Exit | account/token/blockhash/send/status/meta | same private trading pool/selected route | same rules as entry | no weaker exit RPC contract |

## 10.3 No private-method coupling

Where current services lack public typed wrappers (`get_balance` in monitoring, endpoint pool methods, etc.), add/generalize the shared RPC API. StalkFun modules must not construct JSON-RPC payloads against private helper methods when the shared RPC layer can own them.

## 10.4 Endpoint priority and circuit behavior

Endpoint failover must be bounded and observable:

- 429/credit exhaustion does not spin indefinitely;
- invalid Helius key is quarantined/removed under existing semantics;
- timeout/transport errors advance to another healthy private endpoint;
- successful responses keep round-robin/fairness behavior appropriate to existing client;
- background/catch-up work cannot consume all capacity needed for capital RPC;
- endpoint URLs/API keys are redacted in logs/status.

Capital-critical operations have priority or separately reserved concurrency over StalkFun catch-up/history work.

## 10.5 Trading blockhash cache under failover

The background blockhash cache must remain coherent with multi-endpoint trading RPC.

- Cache the blockhash with fetched-at time and endpoint class/provenance.
- Native Pump currently intentionally refreshes blockhash immediately before send; preserve that behavior.
- If the active endpoint fails, another private endpoint may provide a fresh blockhash.
- Do not reuse a cached blockhash beyond the current shared route’s safe freshness policy.
- `blockhash_age_ms` and last refresh error become observable.

## 10.6 Helius custom RPC capability

`getPriorityFeeEstimate` must use a verified Helius-capable endpoint. Do not send it blindly to Chainstack/public/generic RPC and interpret unsupported-method failure as network failure.

If every Helius fee-estimate endpoint is unavailable, use the existing bounded cached/configured fee fallback and record `PRIORITY_FEE_ESTIMATE_DEGRADED`; whether this blocks execution follows the shared route’s existing safety policy.

---

# 11. Pump PubSub, dynamic mint subscriptions, and gap recovery

## 11.1 Main Pump program subscription

Keep the existing producer:

```json
{"method":"logsSubscribe","params":[{"mentions":["<PUMP_PROGRAM_ID>"]},{"commitment":"processed"}]}
```

Use the current configured Pump program ID. The subscription acknowledgement ID is part of runtime health.

## 11.2 One subscription per retained mint

For each real open StalkFun position, retain one separate subscription:

```json
{"method":"logsSubscribe","params":[{"mentions":["<MINT>"]},{"commitment":"processed"}]}
```

Solana `mentions` supports one pubkey per call. Never create a multi-mint `mentions` array.

Required API:

```python
await retain_trade_watch_mint(mint, reason="stalkfun_open_position")
await release_trade_watch_mint(mint, reason="stalkfun_open_position")
```

The owner stores:

```text
mint -> subscription_id
retain reasons/refcount
last healthy subscription-at
last observed slot/signature
coverage state
```

Bound retained StalkFun mint subscriptions by the real position cap/config.

## 11.3 Single-reader rule

Adopt/generalize the `InsiderActivityListener` pattern:

- one monotonic JSON-RPC request-ID allocator per socket;
- one socket reader only;
- response IDs fulfill pending futures;
- notifications enter bounded queue/dispatcher;
- no subscribe/unsubscribe coroutine performs its own concurrent `recv()` after the reader starts.

## 11.4 Unsubscribe

When no retain reason remains:

```json
{"method":"logsUnsubscribe","params":[<subscription_id>]}
```

Bound retries/timeouts. Shutdown unsubscribe may be best-effort because durable open-position ownership reconstructs retained subscriptions on restart.

## 11.5 Reconnect

On WSS disconnect:

1. mark the coverage window `gap` with last known slot/signature;
2. rotate through the complete WSS pool;
3. re-establish the main Pump program subscription;
4. re-establish every retained open-position mint subscription;
5. launch bounded catch-up from durable/last-known cursors;
6. only mark coverage healthy after subscription acknowledgements and required catch-up state are consistent.

## 11.6 Catch-up semantics

`logsSubscribe` only observes activity after subscription. Every initial retained-mint subscription and reconnect/gap therefore owns a catch-up.

Use:

```text
getSignaturesForAddress(mint, commitment=confirmed, limit=<page>, before=<cursor?>, until=<last_known_signature?>)
```

or an equivalent current client contract with the same coverage semantics.

The RPC returns newest-to-oldest signatures. Page backward until one of:

- durable prior cursor/signature is reached;
- start-of-position time/slot boundary is safely crossed;
- configured page/request cap is reached;
- provider ends history.

For each successful relevant signature:

- skip transactions with execution error;
- fetch `getTransaction`;
- parse route/program/participant/side/mint/token amount/quote amount/event time/slot when provable;
- persist canonical evidence before supervisor aggregation;
- dedupe by signature across WSS, catch-up, NATS, GMGN.

If page/request cap is exhausted before the previous cursor/boundary is reached:

```text
coverage_state = gap_or_truncated
```

Quantity/holder/flow triggers that require complete coverage become unavailable until recovery closes the gap. Missing activity is never counted as zero.

## 11.7 Durable coverage cursor

Persist bounded per-open-position observation coverage in the generic lifecycle snapshot and/or canonical coverage tables:

```text
last_observed_signature
last_observed_slot
last_observed_event_time
last_catchup_completed_at
catchup_cursor/boundary
coverage_state
coverage_reason
```

Do not rely only on in-memory subscription IDs/cursors.

## 11.8 `blockSubscribe` is not core

Do not use unstable/provider-flag-dependent `blockSubscribe` as the mandatory StalkFun source. `logsSubscribe` + typed HTTP hydration/catch-up is the core first-party design.

---

# 12. Pump direct-flow and quantity hardening

## 12.1 Immediate first transaction fetch

Remove the unconditional 200 ms delay for relevant direct-flow ingestion. Attempt `getTransaction` immediately, then use existing bounded retry/backoff if RPC indexing lags.

Record low-cardinality metrics for immediate hit, first miss, retry success, final failure, endpoint class, and budget exhaustion.

## 12.2 Pre-arm match

After durable Pump persistence, offer a StalkFun pre-arm hint only when:

```text
event_family == buy
participant == configured StalkFun pump wallet
valid Solana mint
non-empty source signature
```

Offer with bounded O(1) nowait semantics before slower CALLGRAPH correlation. Queue full cannot break CALLGRAPH.

## 12.3 Exact token quantity contract

Extend `PumpfunParsedEvent`/evidence with nullable exact participant token-delta fields:

```text
token_amount_raw: int | null
token_decimals: int | null
token_amount_ui: Decimal | null
token_delta_direction: buy_increase | sell_decrease | null
token_delta_source: rpc_token_balance_delta_v1 | pump_event_v1 | pumpswap_event_v1 | null
```

Derive from verified target mint + participant-owned account + pre/post balances or a verified event layout. Sum only accounts whose ownership/mint relation is proven. Persist raw amount + decimals as authority.

Ambiguous ownership/decimals => null. Never derive token quantity from SOL amount.

## 12.4 PumpSwap/post-migration observation

The original Pump program subscription is not assumed to cover PumpSwap swaps.

The retained mint subscription sees any transaction mentioning that mint; hydrate each relevant signature and classify verified Pump curve/PumpSwap/Jupiter/other route evidence. For PumpSwap use verified official program/IDL semantics and/or provable token/quote balance deltas. Unknown remains unknown.

Shared GMGN trades may recover/corroborate gaps; NATS may accelerate. Neither creates a second StalkFun client.

---

# 13. CALLGRAPH critical callout lane

Extend the existing `CalloutIngestionWorker`, not a parallel client/worker.

## 13.1 Primary hot request

Use one ASC top request as both call detection and rank-prefix source:

```text
route = callout.top
identifier = mint
sort_by = TIMESTAMP
sort_order = ASC
profile = stalkfun_rank_prefix_asc
```

All eligible ranks are <=10; a sufficiently complete ASC prefix can simultaneously persist the StalkFun call and establish rank.

## 13.2 `user_mint` fallback

`callout.user_mint` is fallback/recovery only when top response is malformed/incomplete or a narrow canonical recovery materially requires it. Do not fire both routes at every offset by default.

## 13.3 Critical scheduling and budgets

Critical work does not enter normal 60-second recurrence. The arm owns bounded poll offsets/request caps.

Respect provider `Retry-After`, shared Pump client limit, per-arm/global budgets. History cannot starve StalkFun critical work and StalkFun cannot starve global live callouts indefinitely.

If ASC prefix already proves any future StalkFun call rank would exceed 12, expensive preparation can be released as `RANK_DISQUALIFIED_PRECALL`; the eventual actual call is still recorded if it arrives.

---

# 14. Caller-rank semantics

Rank is position of the target StalkFun provider call among unique provider callout IDs for the mint ordered by provider `created_at`, using calls `created_at <= t0`.

Collapse revisions. Discard invalid identity/timestamp rows.

Timestamp ties use conservative interval:

```text
earlier = count(created_at < t0)
tied_other = count(other calls created_at == t0)
rank_min = earlier + 1
rank_max = earlier + tied_other + 1
```

Tier `rank <= K` passes only if `rank_max <= K`. Certain `rank > 12` requires `rank_min > 12`.

Rank is usable only with proven ASC prefix completeness. A locally sorted partial DESC page is not sufficient.

---

# 15. Pre-arm lifecycle

Arm key is source signature + mint and is idempotent.

States:

```text
DETECTED
PREPARING
ARMED
RANK_DISQUALIFIED_PRECALL
CALLOUT_CONFIRMED
DECIDED
EXECUTION_CLAIMED
SUBMITTED
POSITION_OPEN
EXPIRED
FAILED
AMBIGUOUS
```

After durable arm creation, concurrently:

1. schedule ASC critical callout/rank acquisition;
2. request TokenAuditCoordinator preparation;
3. prepare deterministic native Pump account context;
4. resolve existing auto-wallet public authority and non-capital readiness;
5. warm safe market/lifecycle state;
6. optionally retain NATS acceleration only if actually available.

Entry holder evidence must be available at/before `t0` and satisfy configured age unless genuinely historically reconstructable.

Arm expiry releases pre-arm-only work and never causes capital action.

---

# 16. Immutable feature snapshot and formula

Every canonical StalkFun call gets one immutable snapshot for `stalkfun_quantified_v1`, containing at least:

```text
formula_version
narrative_classifier_version
provider_callout_id
callout_payload_hash
mint
t0
callout_received_at
feature_assembled_at
provider_callout_age_seconds
trigger_queue_age_seconds
callout_market_cap_usd
callout_price_usd
rank_min / rank_max / rank_coverage_state
pre_call_bundler_count
pre_call_bundler_supply_pct
pre_call_dev_supply_pct
pre_call_cex_funded_holder_count
pre_call_sniper_count
independent_holder_count
holder_snapshot_observed_at
holder_snapshot_available_at
holder_snapshot_age_at_t0_seconds
narrative_class
narrative_rule_ids
thesis_hash
source_snapshot_ids
source_evidence_ids
capability_states
unknown_required_fields
contradictions
```

## 16.1 Independent holder universe

Exclude StalkFun wallet, creator/dev where self-inclusion contaminates the metric, and known pool/program/router/burn/bridge/exchange-infrastructure accounts under existing holder-graph rules.

## 16.2 Metrics

```text
B  = sum(supply_pct of independent holders explicitly classified bundler)
BC = count(independent bundler holders)
D  = dev balance / observed supply * 100 (or authoritative normalized equivalent)
C  = count(independent holders with admissible funding normalized to Binance/OKX/OKEx/Coinbase/MEXC)
```

Incomplete denominator/coverage => null.

## 16.3 Narrative classifier

`stalkfun_narrative_v2` is deterministic: Unicode NFKC, casefold, whitespace and punctuation normalization, bounded token/proximity rules, persisted rule IDs, independent multi-label evaluation, and explicit unknown/ambiguous/unavailable states. No LLM.

`PRODUCT_PLATFORM_AI` recognizes bounded platform/app/application/software/tool/service/protocol/AI concepts.

`OFFICIAL_X_ORIGIN` requires both a social-origin term (`x post`, `twitter post`, `tweet`, `x account`, `twitter account`, `origin post`) and provenance (`official`, `verified`, `original`, `posted by`, `from the`).

Only `PRODUCT_PLATFORM_AI` or `OFFICIAL_X_ORIGIN` satisfy T1-B narrative gate.

## 16.4 Exact tiers

Let:

```text
R = rank_max
MC = callout market cap USD
B = bundler supply %
BC = bundler count
D = dev supply %
C = CEX-funded independent-holder count
N = narrative class
```

All referenced fields must be non-null.

### T1-A

```text
R <= 5
AND 16,000 <= MC <= 26,000
AND B <= 2.0
AND D <= 0.0
AND C >= 1
```

### T1-B

```text
R <= 5
AND 16,000 <= MC <= 25,000
AND BC == 0
AND C >= 1
AND N IN {PRODUCT_PLATFORM_AI, OFFICIAL_X_ORIGIN}
```

### T1-C

```text
R <= 6
AND 16,000 <= MC <= 26,000
AND BC == 0
AND D <= 0.0
AND C >= 2
```

### T2

```text
R <= 8
AND 15,000 <= MC <= 28,000
AND B <= 3.0
AND C >= 1
```

### T3

```text
R <= 10
AND 0 < MC <= 32,000
AND B <= 5.0
```

Certain `rank_min > 12` => `NO_TRADE_RANK_TOO_LATE`.

Admissible `B > 5` => `NO_TRADE_BUNDLED_SUPPLY`.

Arbitration: T1 if any T1 subtype matches; else T2; else T3; else no trade. Persist all matched T1 subtype IDs but one decision.

---

# 17. Canonical trigger, stale gates, callback-loss recovery

A StalkFun call requires configured caller identity, valid Solana token identity, provider callout ID, and valid provider timestamp. Lore text never determines identity.

Ensure a minimal core token tracking row for cold mints before standard trade/alert FKs; this is tracking identity, not discovery proof.

Decision key:

```text
stalkfun_quantified:<formula_version>:<provider_callout_id>:<mint>
```

Hard provider-age gate:

```text
te - t0 <= entry.max_provider_callout_age_seconds
```

Local queue-age gate:

```text
decision_start - canonical_available_at <= entry.max_trigger_queue_age_seconds
```

Otherwise durable no-trade.

The live admission decision is typed and evaluated before rank, TokenAudit,
market refresh, or capital work. It prefers the canonical persisted
`available_at` timestamp and falls back to the provider receipt only at the
boundary. Missing timestamps are unavailable, provider age over 30 seconds is
`NO_TRADE_STALE_CALLOUT`, and queue age over 2 seconds is
`NO_TRADE_LOCAL_BACKLOG`. These dispositions are durable research decisions
and forward-outcome rows, but do not create normal Telegram product events.

The decision key is idempotent across CALLGRAPH revisions. A later revision may
remain queryable through the existing canonical Lore/revision queries, but it
cannot re-evaluate, execute, or emit a second StalkFun decision. Recovery uses
the same admission gate, so recovered historical rows cannot amplify into live
TokenAudit or capital work.

`callgraph_token_metadata_snapshots.launch_at` is the display-only token-age
source. Age is persisted and rendered only when complete launch evidence is
non-conflicting, immutable, and no later than `t0`; token age is not an entry
threshold.

Because CALLGRAPH duplicate persistence may not refire `on_callout`, StalkFun performs bounded startup + periodic missing-decision reconciliation. Recovered stale calls are recorded but never auto-bought.

---

# 18. Final entry gates

Passing a tier is necessary, not sufficient.

## 18.1 Fresh market guard

Use freshest already-required route-native mark when comparable, then shared MarketcapService, then verified realtime mark. Otherwise `FRESH_MARK_UNAVAILABLE`.

```text
ratio = current_mcap / callout_mcap
0.85 <= ratio <= 1.15
```

Below => `NO_TRADE_POST_CALLOUT_DUMP`; above => `NO_TRADE_CHASE_LIMIT`.

## 18.2 Shared safety

Immediately before capital claim enforce:

- global/StalkFun live enablement;
- resolved wallet binding;
- mandatory private trading RPC readiness;
- valid Pump lifecycle/route;
- hard blacklist/risk gates;
- fresh SOL balance while wallet-capital lock is held;
- reserve + fee buffer;
- StalkFun max position cap;
- one real automated position per mint;
- active entry lock;
- route/tradeability safety;
- no unresolved StalkFun claim;
- no shutdown/emergency stop-new-entry state;
- fresh route state/blockhash capability.

A stale cached balance cannot independently authorize a 0.02 SOL buy.

---

# 19. Strategy and shared coordinator integration

Create `trading/strategies/stalkfun_quantified.py`, strategy name exactly `StalkFunQuantified`.

Generic discovery `should_enter()` is inert (`SKIP/event_driven_stalkfun_only`). Registry membership exists for wallet/ownership/recovery/operator compatibility.

Normal exit is managed by ExitSupervisor; generic `should_exit()` preserves central hard emergency/insider behavior and otherwise returns managed HOLD.

Do not store copied private-key text in StalkFun strategy config. Refactor shared wallet resolution to allow a typed existing-wallet authority.

Add public typed coordinator seams conceptually equivalent to:

```python
submit_prequalified_buy(request)
submit_position_exit(request)
submit_operator_strategy_sell(request)
submit_operator_strategy_hold(request)
```

StalkFun code/callbacks do not call private coordinator execution methods.

---

# 20. Crash-safe signing, broadcast, RPC failover, and retry

This section is mandatory.

## 20.1 Execution states

```text
CLAIMED
SIGNING
SUBMITTING
SUBMITTED
CONFIRMED
FAILED_PRE_BROADCAST
FAILED_CHAIN
AMBIGUOUS
RECONCILING
```

## 20.2 Durable claim before signing

Atomically claim decision, mint-wide auto ownership, wallet-capital reservation, and final safety before signing.

## 20.3 Expected signature before any network submission

Every StalkFun-eligible route must expose a pre-broadcast/pre-execute hook after deterministic local signing and before first network submission:

```python
before_broadcast(expected_signature, signed_tx_identity, route_context)
```

It durably:

1. creates/updates canonical `TradeTaken(status="attempted")` with expected signature, exact amount, strategy, route, execution key, and evidence links;
2. transitions StalkFun claim to `SUBMITTING` with trade/signature;
3. records execution-wallet public key and route/network provenance.

Only then may submission occur.

## 20.4 Same signed transaction vs new attempt

A signed Solana transaction has one deterministic signature.

If private RPC endpoint A times out/disconnects after submission, the system MAY submit the **exact same serialized signed transaction bytes** to private endpoint B. This is still the same attempt and same expected signature.

It MUST NOT:

- fetch a new blockhash;
- rebuild the transaction;
- create another signature;
- invoke a route fallback that creates a different signed transaction;

while the first signature may have landed.

## 20.5 Ambiguous submission recovery

After timeout/transport ambiguity:

1. persist `AMBIGUOUS/RECONCILING`;
2. query `getSignatureStatuses(searchTransactionHistory=true)` across healthy private trading RPC endpoints;
3. query `getTransaction`/wallet balances where needed;
4. if landed/successful, confirm/reconcile exactly once;
5. if proven on-chain failed, mark failed;
6. if not found but blockhash may still be live, remain ambiguous and same-signature rebroadcast may be allowed by bounded policy;
7. only after evidence proves non-landing/failure **and** a new transaction is safe may a new signed attempt be created.

Process restart is never proof of failure.

## 20.6 New signature = new canonical attempt

If a new blockhash/transaction is legitimately required after proven failure/expiry, create a new `TradeTaken(status="attempted")` row/signature linked to the same StalkFun execution claim. Never overwrite prior attempt evidence.

## 20.7 Deterministic Sender reject

Existing Sender size-envelope recovery may rebuild a tip-less RPC transaction only because the primary Sender request is deterministically rejected before a valid broadcast. Preserve that distinction. Non-deterministic/ambiguous Sender/Jupiter/RPC outcomes cannot trigger a new signed fallback.

## 20.8 Jupiter

Jupiter `/execute` is a managed-landing call, not `TradingClient.sendTransaction`. The locally signed expected signature is still persisted before `/execute`. HTTP timeout/ambiguous Jupiter response enters the same signature-status reconciliation barrier before any replacement attempt.

## 20.9 Route eligibility

Any route unable to expose expected signature before first submission is `ROUTE_NOT_CRASH_SAFE` for StalkFun auto execution until extended.

---

# 21. One automated position per mint and locking

Use both:

- mint-wide automated entry lock across strategies;
- wallet-public-key capital lock/reservation across mints.

Durably enforce at most one real open automated position per mint while excluding manual/operator-owned rows.

Detect pre-existing duplicates before applying constraint; do not delete/silently choose. Fail readiness pending reconciliation.

Preserve current automated context isolation from manual rows.

---

# 22. Fill reconciliation and lifecycle

Use `TradeResult.tokens_received` whenever positive regardless of platform. Reconcile from transaction metadata/wallet balances when needed.

After proven entry:

```text
Q0 = actual tokens received
C0 = actual reconciled SOL entry cost basis
P0 = C0 / Q0
```

Define C0 once; retain component fees separately but do not add them twice in principal recovery.

Unknown quantity/cost => `OPEN_RECONCILING`, reserve automated mint ownership, block another entry, and do not run quantity-dependent exits.

Persist `execution_wallet_pubkey`.

Extend generic strategy lifecycle serialization to restore bounded StalkFun state including formula/exit version, tier/subtypes, decision/claim/callout IDs, wallet pubkey, Q0/C0, proceeds, principal flag, peak/trail, watched-holder cohort, sell accumulators, flow state, WSS/catch-up coverage cursors, and operator HOLD audit state.

---

# 23. Native Pump prepared-buy acceleration

`NativeCurveTrader` may cache bounded deterministic account derivations keyed by `(wallet_pubkey,mint)`.

Never cache a private key, execution blockhash, frozen reserves, slippage output, or pre-signed transaction.

Immediately before signing re-read mutable bonding-curve state/reserves, complete/migration state, fee recommendation, live wallet balance under lock, and a fresh blockhash. Discard prepared context on mismatch.

---

# 24. Exit supervisor — source coverage and exact math

Exit policy version: `stalkfun_exit_policy_v1`.

## 24.1 Source hierarchy

### On-curve

Primary:

- existing Pump program + retained mint WSS observations hydrated through monitoring RPC;
- fresh route-native/current executable price.

Acceleration/corroboration:

- NATS when actually available;
- TokenAudit holder snapshots;
- shared GMGN trades.

### Migrated/PumpSwap

Primary:

- retained mint `logsSubscribe` on the same WSS lifecycle;
- hydrated/classified PumpSwap/route transactions;
- executable route/market price.

Recovery/corroboration:

- bounded `getSignaturesForAddress` catch-up;
- shared GMGN trades;
- NATS if wired.

If a coverage gap cannot be closed, holder-quantity/flow triggers become unavailable rather than pretending coverage continues. Hard-stop/trailing market supervision remains mandatory.

## 24.2 Commitment honesty

Live WSS observations use processed commitment. Do not call them confirmed/finalized. Persist actual commitment/source/parser/signature/slot.

Catch-up uses confirmed history by default. Reconciliation may strengthen evidence later.

## 24.3 Cross-source dedupe

Deduplicate Pump program, retained mint, catch-up, NATS, GMGN observations by canonical signature/provider transaction ID. One chain trade counts once.

## 24.4 Entry multiple

```text
entry_unit_cost_sol = C0 / Q0
P(t) = fresh executable SOL value per token
M(t) = P(t) / entry_unit_cost_sol
```

Partial sells do not reset entry unit cost or historical peak.

## 24.5 Hard stop

```text
M(t) <= 0.65
```

=> full exit `HARD_STOP_35PCT`.

## 24.6 Principal recovery

At first `M(t) >= 2.0`:

```text
remaining_principal = max(0, C0 - cumulative_net_realized_proceeds_sol)
```

Use a fresh executable quote to solve minimum quantity q whose net SOL out covers remaining principal. If monotonic quote unavailable but route healthy, one-time 50% fallback is allowed and recorded. It is never repeated as cascading halves.

Set `principal_recovered=true` only after reconciled net proceeds cover C0.

## 24.7 Trailing

Peak H(t):

- 2.0 <= H < 3.5 => 25% trailing drawdown;
- H >= 3.5 => 30%;
- holder-overhang tightening may reduce current trail to 12%.

Exit remaining tokens if fresh `M(t) <= H(t)*(1-d)`.

## 24.8 Watched cohort

Freeze Top-5/Top-10 private-holder cohort from the admissible t0 entry snapshot. Preserve initial quantity/rank/supply/funding/cost evidence. Do not dynamically replace wallets later.

## 24.9 Quantity-based holder exits

Use exact normalized token quantity from verified transaction evidence.

```text
S_i(t) = cumulative deduped tokens sold since StalkFun entry
fraction_i(t) = S_i / Q_i0
```

- any Top-5 watched wallet fraction >=0.50 => `TOP5_WALLET_DUMP_50PCT`;
- >=2 distinct Top-10 watched sellers inside rolling 60s event-time window => `TOP10_MULTI_WALLET_SELL`;
- watched-holder sells >2.5% known supply => `WATCHED_SUPPLY_DUMP_2_5PCT`.

Unknown quantity/denominator/coverage => trigger unavailable.

## 24.10 Dev sell

Any complete post-entry sell from identified creator/dev => full `DEV_SELL`. Exact token quantity is not required when participant/side/signature are complete; preserve commitment truth.

## 24.11 Holder PnL overhang

For defensible holder cost bases:

```text
unit_cost_i = total_cost_basis_i_sol / entry_tokens_i
Cw = sum(entry_tokens_i * unit_cost_i) / sum(entry_tokens_i)
holder_overhang_multiple = P(t) / Cw
```

At >=4.5x, tighten trail to 12%. Missing coverage => unavailable.

## 24.12 Net SOL/quote flow stagnation

For healthy, deduped flow coverage and window W:

```text
F(t) = sum(buy quote flow) - sum(sell quote flow)
```

Start nonpositive timer when healthy F<=0; reset on healthy F>0; pause/clear on coverage gap. Continuous nonpositive for 180s => `NET_SOL_FLOW_STAGNANT_180S`.

## 24.13 Exit precedence

1. central emergency/operator SELL;
2. dev sell;
3. Top-5 dump;
4. Top-10 multi-wallet sell;
5. watched supply dump;
6. hard stop;
7. trailing stop;
8. flow stagnation;
9. principal recovery partial;
10. holder-overhang tightening only.

One position trade lock. Re-read live wallet token balance immediately before signing. StalkFun HOLD does not veto this order.

---

# 25. Persistence and migration

Use next migration number at implementation time and update `schema.sql`.

## 25.1 `stalkfun_arms`

Mutable CAS arm state with mint/signature/source event/state/times/expiry/callout/preparation/error/bounded RPC readiness metadata.

## 25.2 `stalkfun_feature_snapshots`

Immutable unique `(formula_version, provider_callout_id, mint)` feature/coverage/evidence snapshot.

## 25.3 `stalkfun_decisions`

Immutable unique decision key with tier/subtypes/outcome/reason/execution eligibility.

## 25.4 `stalkfun_execution_claims`

Mutable one-to-one decision claim with state, exact requested amount, `execution_wallet_pubkey`, active attempt/signature, bounded attempt refs, position/error/timestamps.

## 25.5 Shared position constraint

Add durable one-real-automated-position-per-mint protection excluding manual owner rows.

## 25.6 RPC/WSS coverage

Do not create an unbounded RPC log table merely for StalkFun. Reuse canonical provider/evidence/feed-coverage records and generic lifecycle bounded cursor state. Persist enough to reconstruct:

```text
source endpoint class (not secret URL)
commitment
subscription/catch-up coverage state
last observed slot/signature
last completed catch-up boundary
execution attempt RPC/submission class
```

## 25.7 Operator action context

Reuse existing callback/idempotency/manual-trade ledgers. Add only bounded StalkFun presentation/action context required for source-aware follow-ups.

## 25.8 Lore

CALLGRAPH `callgraph_calls.thesis` remains authoritative; no duplicate Lore table.

SQLite remains durable authority. Redis is optional acceleration only.

---

# 26. Startup, recovery, readiness, and shutdown

Refactor `web/main.py` into construct -> validate/bind -> recover -> start.

## 26.1 Construction

1. start persistence/schema;
2. build complete monitoring HTTP pool;
3. build complete WSS pool;
4. build private trading RPC pool + blockhash client;
5. build shared fee/market/provider clients;
6. build traders/routes;
7. build Scalping/Fortress/StalkFun strategy registry;
8. construct Pump listener without producer run;
9. construct CALLGRAPH without starting producers;
10. construct TradingCoordinator;
11. construct StalkFun repository/coordinator/supervisor;
12. bind Pump/CALLGRAPH/StalkFun sinks and public coordinator seams;
13. expose app state/status components.

## 26.2 RPC validation barrier

Before entry readiness:

- validate every configured monitor/private trading HTTP endpoint;
- validate every WSS endpoint;
- prove at least one private trading RPC can obtain a fresh blockhash;
- start/connect Pump WSS and prove Pump program subscription acknowledgement;
- initialize Helius priority-fee capability state without assuming generic RPC support.

## 26.3 Recovery barrier

Before accepting new StalkFun capital:

1. run shared automated-position reconciliation;
2. detect duplicate automated positions;
3. resolve StalkFun wallet binding and compare open positions’ persisted pubkeys;
4. reconstruct wallet-capital reservations for nonterminal attempts;
5. reconcile every nonterminal StalkFun attempt by expected signature;
6. restore supervisor/lifecycle state;
7. retain open-position mint subscriptions;
8. execute bounded confirmed catch-up to close startup gap;
9. reconstruct unexpired arms;
10. reconcile canonical StalkFun calls missing decisions;
11. validate operator/manual-wallet action surface;
12. only then report `entry_ready=true`.

Open positions with unresolved WSS/catch-up quantity coverage may still be supervised by hard-stop/trailing but readiness truthfully reports degraded holder/flow capability.

## 26.4 Producer start

Start consumers/recovery owners before Pump/CALLGRAPH live producers. AlertWorker starts whenever StalkFun alert delivery is enabled, independently of generic CALLGRAPH Telegram delivery.

## 26.5 Shutdown

Stop new entries, stop source offers, drain/cancel bounded StalkFun tasks, checkpoint supervisor/coverage state, best-effort unsubscribe transient subscriptions, preserve open positions and nonterminal attempts, then stop producers/providers/RPC/persistence in reverse dependency order.

Do not liquidate merely because the process is stopping.

---

# 27. Telegram product integration

## 27.1 Triggers

```text
STALKFUN_QUANTIFIED_ENTRY
STALKFUN_QUANTIFIED_NO_TRADE
STALKFUN_QUANTIFIED_EXIT
STALKFUN_QUANTIFIED_EXECUTION_FAILED
```

Wire into `AlertWorker.ALL_KNOWN_TRIGGERS` and `alert_router.py` with typed view model. Entry/exit/failure use execution-critical alert lane; no-trade may use normal bounded lane.

Do not present StalkFun through generic `CALLGRAPH_ALERT`.

## 27.2 Full action surface on every StalkFun product alert

ENTRY, NO_TRADE, EXIT, and EXECUTION_FAILED with a valid Solana mint all render the StalkFun keyboard.

Automatic no-trade does not prevent an authorized operator from choosing a personal manual trade.

## 27.3 Keyboard construction

Build Lore + StalkFun strategy row, then append shared `create_trade_action_keyboard(... include_hold=False ...)` rows or current equivalent, passing live configured buy/sell/limit presets and resolved venue.

Do not duplicate manual/link code.

## 27.4 Source-aware callbacks

Use compact StalkFun source context or durable context token for manual/limit callbacks so later follow-ups retain StalkFun presentation while delegating actual execution to existing handlers. Enforce Telegram 64-byte callback limit.

## 27.5 Content/timing

ENTRY, live NO_TRADE, EXECUTION_FAILED, and EXIT use compact trigger-specific
cards through `StalkFunAlertView` and the production formatter. Cards use
explicit Call MC, Fill MC, Current MC, token-age, execution result, and
decision-time thesis fields; unknown values are omitted. Ranks render as an
exact `#n` when the interval is exact and as a range only when both bounds are
real. Machine reason and narrative codes are humanized centrally. Decision
keys, provider IDs, UUIDs, rule IDs, coverage/provenance internals, and raw
debug fields are not rendered.

The typed view also separates the machine reason code, decision-time thesis, call/fill/current
market-cap values, token age, and `execution_attempted` from execution result/state. Execution
details are rendered only when an execution was attempted; known CEX and sniper evidence remains
bounded to the persisted independent-holder cohort.

Historical/replayed and duplicate-revision decisions remain research data and
the outcome denominator but do not create normal Telegram events. The
AlertRouter also suppresses those explicit states and legacy StalkFun events
whose provider age exceeds 30 seconds. Fresh NO_TRADE still delivers; capital
execution and Telegram delivery remain independent.

Lore remains on demand through the existing DB-backed callback and uses the
latest canonical revision, while the card's thesis is the decision-time text.

ENTRY/EXIT only after reconciled state. Telegram failure never changes capital.

---

# 28. Observability and readiness

## 28.1 `/system/status`

Add `stalkfun_quantified` status including:

```text
enabled/running/entry_ready/operator_surface_ready
resolved_auto_wallet_pubkey (public only)
wallet_binding_state
wallet_capital_guard_state
active arms/queue depths
critical callout queue/budget
missing decision backlog
open StalkFun positions
unresolved execution claims
monitoring_rpc_healthy_private_count
monitoring_rpc_public_last_resort_state
trading_rpc_healthy_private_count
trading_rpc_active_endpoint_class
wss_healthy_endpoint_count
pump_program_subscription_state
retained_mint_subscription_count
retained_mint_coverage_healthy_count
retained_mint_coverage_gap_count
catchup_backlog
blockhash_age_ms
priority_fee_capability_state
NATS capability state
rank/token-audit/fresh-market state
Telegram/action surface state
last prearm/call/decision/execution/exit/operator action
last error code
```

Never expose secret endpoint URLs/API keys/private keys or high-cardinality wallet sets.

## 28.2 `/system/trading-readiness`

StalkFun live readiness fails for:

- unresolved/mismatched wallet binding;
- no healthy private trading RPC;
- no fresh blockhash capability;
- no healthy Pump program WSS subscription;
- recovery barrier incomplete;
- duplicate automated positions;
- ambiguous execution that may duplicate capital;
- unavailable crash-safe selected route;
- missing schema;
- global trading disabled/dry-run when live expected.

Optional NATS/community degradation is not a false hard failure. Operator surface reports independently but standard production overall status is not fully green while intended operator actions are broken.

## 28.3 Metrics

Record low-cardinality metrics for RPC endpoint class availability, 429/timeouts/failover, WSS reconnect/subscription acknowledgements, retained subscriptions, catch-up pages/truncation, immediate tx fetch hit/miss, blockhash freshness, priority-fee fallback, same-signature rebroadcast, ambiguous reconciliation, decisions/exits/operator callbacks/Telegram delivery.

Do not use mint/signature/wallet as metric labels.

---

# 29. Latency contract

Persist timestamps for wallet-buy chain/receipt, Pump persistence, arm creation, rank/holder readiness, provider t0, call HTTP receipt/canonical persistence, decision, capital claim, fresh RPC state, signed-at, attempted-persisted-at, first submit, endpoint failover/rebroadcast, signature accepted, confirmed/reconciled, Telegram enqueue/delivery, exit signal/submit/confirm.

Primary armed/native target:

```text
callout_canonical_persisted_at -> broadcast_invoked_at
p95 <= 150 ms
p99 <= 300 ms
```

Cohort only pre-armed/evidence-ready/native-curve/healthy-private-RPC/no fallback/no recovery cases.

Post-call armed path must not synchronously wait for Telegram, Lore, Groq, social enrichment, nonessential provider expansion, or catch-up. Mandatory fresh route state, balance, safety, blockhash, signing, and durable attempt persistence remain.

RPC endpoint failover, provider cooldown, cold calls, Jupiter/migrated routes, evidence grace, and recovery are measured separately.

The coordinator records canonical-persistence-to-decision latency with a
low-cardinality live/research disposition. The existing shared canonical sink
remains the only callback path; moving it ahead of nonessential CALLGRAPH
stage work requires fresh subject-specific evidence that the queue budget is
missed, and does not justify a second runtime or websocket.

---

# 30. Failure and degradation reason codes

At minimum:

```text
NO_TRADE_STALE_CALLOUT
NO_TRADE_LOCAL_BACKLOG
NO_TRADE_RANK_TOO_LATE
NO_TRADE_BUNDLED_SUPPLY
NO_TRADE_EVIDENCE_INCOMPLETE
NO_TRADE_NO_TIER_MATCH
FRESH_MARK_UNAVAILABLE
NO_TRADE_POST_CALLOUT_DUMP
NO_TRADE_CHASE_LIMIT
EXISTING_AUTOMATED_POSITION
CAPITAL_POLICY_DOWNSIZE_REQUIRED
CALLOUT_CRITICAL_BUDGET_EXHAUSTED
CALLOUT_PROVIDER_RATE_LIMITED
RANK_PREFIX_INCOMPLETE
TOKEN_AUDIT_UNAVAILABLE
AUTO_WALLET_BINDING_UNRESOLVED
WALLET_BINDING_MISMATCH
WALLET_CAPITAL_BUSY
MONITORING_RPC_UNAVAILABLE
TRADING_RPC_UNAVAILABLE
WSS_UNAVAILABLE
PUMP_SUBSCRIPTION_UNAVAILABLE
BLOCKHASH_UNAVAILABLE
PRIORITY_FEE_ESTIMATE_DEGRADED
RPC_RATE_LIMITED
RPC_TRANSPORT_AMBIGUOUS
WSS_COVERAGE_GAP
WSS_CATCHUP_TRUNCATED
ROUTE_NOT_CRASH_SAFE
SIGNER_UNAVAILABLE
CAPITAL_NOT_READY
EXECUTION_AMBIGUOUS
POSITION_RECONCILING
EXIT_MARK_UNAVAILABLE
EXIT_QUANTITY_COVERAGE_UNAVAILABLE
EXIT_FLOW_COVERAGE_GAP
STALKFUN_POSITION_NOT_FOUND
STALKFUN_EXIT_ALREADY_PENDING
OPERATOR_MANUAL_WALLET_UNAVAILABLE
STALKFUN_LORE_NOT_FOUND
STALKFUN_OPERATOR_SURFACE_DEGRADED
```

Unknown never becomes eligible.

---

# 31. Forward outcomes and research integrity

Every canonical StalkFun call, including no-trades, enters the forward denominator. Reuse current outcome infrastructure where possible for 5m/15m/30m/1h/2h/4h/6h/24h.

Track selected tier/reason, callout MC, measurable maximum multiple/time milestones/drawdown/migration, DegenScope entry/fill/route, exit reason/proceeds/PnL, and coverage/unmeasurable reason.

Manual operator trades are separately owned/reported and MUST NOT be mislabeled as automatic StalkFun strategy PnL.

No automatic threshold retuning in v1; changes require a new policy version/promotion decision.

---

# 32. Retention and maintenance

Use existing maintenance coordinator. Never prune active/unexpired arms, nonterminal execution claims, open-position lifecycle/coverage state, or evidence required for recovery.

Terminal arms default 30d; feature/decision/claim projections 180d. Canonical provider evidence follows existing policy subject to open-position/research references.

Lore remains canonical CALLGRAPH data; extend canonical retention if necessary for the intended product drill-down window rather than duplicating lore truth.

---

# 33. Tier operator overlays

Create:

```text
bots/stalkfun-quantified-tier1.yaml
bots/stalkfun-quantified-tier2.yaml
bots/stalkfun-quantified-tier3.yaml
```

They deep-merge one `stalkfun_quantified` root and do not create three processes/strategies/wallets.

No overlay contains a StalkFun private key. All tiers remain enabled in standard global production config; overlays are operator convenience entrypoints.

---

# 34. Expected integration surfaces

Re-find current symbols and modify the surfaces whose contracts actually change. Expected paths include:

```text
config/config.yaml
bots/stalkfun-quantified-tier1.yaml
bots/stalkfun-quantified-tier2.yaml
bots/stalkfun-quantified-tier3.yaml

src/degenscope_v2/core/config.py
src/degenscope_v2/core/trading_rpc.py
src/degenscope_v2/monitoring/rpc_client.py
src/degenscope_v2/monitoring/insider_activity_listener.py   # reuse/extract proven dynamic subscription pattern
src/degenscope_v2/pumpfun/models.py
src/degenscope_v2/pumpfun/parser.py
src/degenscope_v2/pumpfun/listener.py
src/degenscope_v2/pumpfun/lifecycle.py
src/degenscope_v2/pumpfun/curve_native.py
src/degenscope_v2/pumpfun/trader.py
src/degenscope_v2/call_graph/acquisition.py
src/degenscope_v2/call_graph/ingestion.py
src/degenscope_v2/call_graph/runtime.py
src/degenscope_v2/call_graph/repository.py
src/degenscope_v2/call_graph/realtime.py
src/degenscope_v2/trading/priority_fee_manager.py
src/degenscope_v2/trading/sender.py                # only if shared pre-submit hook affects eligible routes
src/degenscope_v2/trading/send_recovery.py         # preserve deterministic-vs-ambiguous distinction
src/degenscope_v2/trading/settle.py
src/degenscope_v2/trading/jupiter_client.py
src/degenscope_v2/trading/router.py
src/degenscope_v2/trading/wallet_balance_service.py
src/degenscope_v2/trading/strategies/base.py
src/degenscope_v2/trading/strategies/stalkfun_quantified.py
src/degenscope_v2/trading/coordinator.py
src/degenscope_v2/persistence/models.py
src/degenscope_v2/persistence/store.py
src/degenscope_v2/persistence/schema.sql
src/degenscope_v2/persistence/migrations/042_stalkfun_fidelity.sql
src/degenscope_v2/persistence/maintenance_coordinator.py
src/degenscope_v2/alerting/worker.py
src/degenscope_v2/alerting/alert_router.py
src/degenscope_v2/alerting/message_formatter.py
src/degenscope_v2/telegram/callback_handlers.py
src/degenscope_v2/telegram/trade_executor.py
src/degenscope_v2/telegram/limit_order_drafts.py        # if source context persists through drafts
src/degenscope_v2/telegram/limit_order_worker.py        # if source context persists through orders
src/degenscope_v2/web/main.py
src/degenscope_v2/web/routes/telegram.py
src/degenscope_v2/web/routes/observability.py

src/degenscope_v2/stalkfun/__init__.py
src/degenscope_v2/stalkfun/models.py
src/degenscope_v2/stalkfun/policy.py
src/degenscope_v2/stalkfun/repository.py
src/degenscope_v2/stalkfun/coordinator.py
src/degenscope_v2/stalkfun/exit_supervisor.py
```

This list is not a ceiling. Do not modify unrelated areas merely to enlarge the diff.

---

# 35. Implementation order — runtime closure before tests

1. Re-read `AGENTS.md`, this TDD, current config/schema/PYTHON_TREE, and every named live seam.
2. Reconcile repository drift.
3. Normalize complete monitoring HTTP, WSS, and private trading RPC endpoint pools with startup validation.
4. Refactor TradingClient for private endpoint failover + coherent blockhash/status/balance APIs.
5. Add typed StalkFun config, existing-auto-wallet binding, and cross-validation.
6. Add migration/repository contracts and shared automated-position invariant.
7. Add wallet-public-key capital serialization + wallet identity persistence.
8. Add generic lifecycle serialization hook.
9. Add StalkFun strategy with event-only entry.
10. Refactor/reuse dynamic single-reader PubSub pattern in existing Pump WSS lifecycle.
11. Remove first-fetch 200ms delay and add exact token-delta parsing.
12. Add retained per-open-mint subscription, reconnect, durable cursor, bounded `getSignaturesForAddress` catch-up, PumpSwap classification, and coverage telemetry.
13. Add CALLGRAPH critical ASC-top primary lane and user_mint fallback.
14. Add StalkFun arm/coordinator, t0 snapshot, deterministic formula, stale/recovery logic.
15. Add optional NATS reason ownership only if actually wired; do not make it core.
16. Add native prepared context.
17. Add typed prequalified buy/position-exit/operator coordinator seams.
18. Propagate expected-signature persistence before every StalkFun-eligible submission.
19. Implement same-signed-tx private RPC failover and ambiguous-send reconciliation barrier.
20. Fix Pump fill reconciliation and actual cost/wallet identity.
21. Add ExitSupervisor and exact source/dedupe/math semantics.
22. Add typed alerts, exact keyboard, Lore, and source-aware manual/limit follow-ups.
23. Refactor construct -> validate/bind -> recover/catch-up -> start lifecycle.
24. Add complete status/readiness/maintenance/outcomes.
25. Independently re-open every producer/consumer/RPC/WSS/persistence/recovery/capital/operator seam and close any gap.
26. **Only then** create/modify/run tests and quality gates.

---

# 36. Verification requirements after runtime closure

## 36.1 RPC endpoint/pool behavior

Verify:

- monitor HTTP ordering includes Helius list, `rpc_http`, `rpc_http_fallback`, then public read-only last resort;
- WSS ordering includes Helius list, `rpc_ws`, `rpc_ws_fallback`;
- trading RPC uses healthy private endpoints only;
- duplicate endpoint URLs are deduped;
- startup `getLatestBlockhash`/`getSlot` probes correctly classify endpoints;
- public RPC can never be selected for capital send;
- Helius invalid key/429 moves work to another endpoint without infinite loops;
- catch-up cannot starve trading-RPC capacity;
- secret URLs/API keys are redacted.

## 36.2 PubSub/reconnect/catch-up

Verify:

- main Pump program subscription uses processed commitment;
- exactly one `mentions` pubkey per retained mint subscription;
- subscription IDs map correctly;
- single-reader dispatcher prevents competing `recv()` calls;
- dynamic subscribe/unsubscribe works;
- reconnect rotates into configured private WSS fallback;
- every retained mint is resubscribed after reconnect;
- catch-up uses confirmed `getSignaturesForAddress` + tx hydration;
- durable cursor prevents permanent reconnect blind spots;
- signature dedupe prevents live/catch-up/NATS/GMGN double counting;
- page-cap truncation marks coverage gap and disables completeness-dependent exit triggers.

## 36.3 Capital RPC

Verify:

- final SOL balance is freshly read while wallet lock is held;
- native route refreshes curve account/token-program state;
- fresh blockhash is obtained before signing;
- Helius fee estimate is capability-aware;
- expected signature is durable before send/Jupiter execute;
- endpoint-A timeout can rebroadcast only exact same signed bytes/signature on endpoint B;
- timeout cannot generate a new blockhash/signature;
- `getSignatureStatuses` + `getTransaction`/balances reconcile ambiguity;
- a new signature is created only after prior attempt is proven safe to replace;
- metadata lag does not fabricate failure/success;
- exit uses no weaker RPC contract than entry.

## 36.4 Epistemics/formula

Verify null handling, t0 holder admissibility/freshness, self/infrastructure exclusion, deterministic narrative, tier boundaries, tie interval, ASC completeness, no future consensus.

Also verify provider age, local queue age, missing timestamps, stale recovery,
duplicate revisions, nested `callout.detail` identity, canonical launch-age
admissibility, and reason/narrative humanization without unknown/debug card
fields.

## 36.5 Wallet/position ownership

Verify no StalkFun secret, resolved pubkey equals existing production auto wallet, binding mismatch blocks unsafe restart action, wallet lock prevents cross-strategy overspend, exact 0.02/no downsize, manual position can coexist, manual does not block auto predicate, automated context remains non-manual.

## 36.6 Crash execution

Verify durable attempted row before submission, ambiguous process death cannot double-buy, exact same signature may reconcile/rebroadcast, proven failed/expired attempt can create separately persisted next signature, unknown fill stays reconciling.

## 36.7 Exit

Verify hard stop, principal basis/no fee double count, one-time fallback, peak/trailing restart, Top5/Top10/supply/dev triggers from exact quantity, holder PnL math, flow healthy-coverage semantics, PumpSwap/migration coverage, emergency/operator precedence, one exit lock, external closure stops supervisor.

## 36.8 Telegram/operator surface

For every StalkFun trigger verify:

- `📖 StalkFun Lore` first row;
- `🔴 STALKFUN SELL | ✋ STALKFUN HOLD` second row;
- Personal Manual Trades separator;
- live configured BUY/SELL/limit presets;
- X/Dexscreener/resolved venue/GMGN shared resolver behavior;
- no Analyzer;
- no Scalping/Fortress controls;
- callback data <=64 bytes;
- every intended operator resolves their own manual wallet;
- operator A cannot act on B’s manual position;
- StalkFun SELL only sells StalkFun auto position;
- HOLD cannot veto safety exits;
- Lore reads latest canonical DB thesis with no HTTP/AI;
- manual/limit follow-ups retain StalkFun presentation context.

## 36.9 Health/latency

Readiness must not be green with missing private trading RPC, failed Pump subscription, stale blockhash, unresolved wallet/recovery/schema/route/operator surface. Measure armed/native p50/p95/p99 separately and do not claim target if soak misses it.

Then run the repository-required focused/broader tests and source-quality gates, reporting actual commands only.

---

# 37. Definition of Done — mandatory production gate

The task is complete only when all applicable statements are true:

1. `StalkFunQuantified` is a real registered event-only-entry strategy.
2. Standard production enables all three tiers/live execution.
3. Exact auto size is 0.02 SOL and cannot silently downsize.
4. No StalkFun private-key/env secret exists.
5. StalkFun reuses the existing production Solana auto wallet.
6. Execution wallet pubkey is persisted with claim/lifecycle.
7. Wallet-binding changes on open position fail safe.
8. Wallet-level capital serialization prevents shared-wallet overspend.
9. One real automated position per mint is enforced in-process and durably.
10. Manual positions are excluded from that invariant.
11. Manual + StalkFun auto positions can coexist without ownership corruption.
12. Monitoring HTTP pool includes all configured private fallbacks before public read-only fallback.
13. WSS pool includes Helius endpoints plus configured `rpc_ws` and `rpc_ws_fallback`.
14. TradingClient has healthy private endpoint failover and never uses public RPC for capital send.
15. RPC/WSS startup probes are bounded and truthful.
16. Pump program subscription acknowledgement is required for source readiness.
17. No second independent Pump WSS lifecycle is created for StalkFun.
18. Pump first tx fetch has no unconditional 200 ms StalkFun penalty.
19. Wallet buy is pre-arm only.
20. Direct-flow contract carries exact token quantity when provable and null when not.
21. Each real open StalkFun mint has its own retained `logsSubscribe` ID.
22. One `mentions` pubkey is used per subscription.
23. Dynamic subscriptions use a single-reader dispatcher and cannot race `recv()`.
24. `logsUnsubscribe`/ref-count semantics release no still-owned subscription.
25. WSS reconnect resubscribes main Pump + every retained mint.
26. Confirmed `getSignaturesForAddress` catch-up closes initial/reconnect gaps.
27. Catch-up cursors/coverage state survive restart.
28. Catch-up truncation becomes explicit coverage gap rather than zero flow.
29. Pump/PumpSwap/NATS/GMGN observations dedupe by canonical transaction identity.
30. Post-migration PumpSwap observation does not assume the Pump curve program subscription continues.
31. NATS/community are optional acceleration, not hidden mandatory dependencies.
32. CALLGRAPH has bounded critical lane.
33. ASC `/callout/top/{mint}` is primary hot call + rank path.
34. `user_mint` is fallback/recovery rather than unconditional parallel work.
35. Critical callout work does not use normal 60-second recurrence.
36. Rank uses proven ASC prefix and conservative timestamp ties.
37. Canonical callback remains post-persistence.
38. Missing-decision recovery closes callback-loss gap.
39. Provider-age/local-backlog gates prevent stale buys.
40. Mutable post-t0 holder state cannot fake historical entry features.
41. Required holder evidence is admissible/fresh/reconstructed.
42. StalkFun/dev/infrastructure self-contamination cannot qualify CEX/bundler gates.
43. Narrative classifier is deterministic/versioned/LLM-free.
44. T1-A/B/C/T2/T3 exactly match section 16.
45. One strongest tier creates one decision/claim.
46. CALLGRAPH capital switch remains independent.
47. Fresh market ratio/shared safety are enforced.
48. Final wallet balance is freshly read under wallet-capital lock.
49. Native route re-reads curve/mint state and gets fresh blockhash before signing.
50. Helius custom priority-fee RPC is capability-aware.
51. Expected signature/canonical attempted trade is durable before every StalkFun submission.
52. Same signed bytes/signature may safely fail over between private RPC endpoints.
53. An ambiguous attempt cannot generate a new blockhash/signature/fallback.
54. `getSignatureStatuses`/transaction meta/balances reconcile ambiguous submission.
55. Every legitimate later signature is a separately persisted attempt.
56. Route lacking pre-submit signature persistence is not StalkFun-auto eligible.
57. Pump fill quantity and actual C0 reconcile before `OPEN_ACTIVE`.
58. Principal basis is defined once; fees cannot be double-counted.
59. Generic lifecycle restores bounded StalkFun strategy + RPC coverage state.
60. Startup recovery/catch-up completes before entry readiness.
61. Open positions survive graceful shutdown.
62. ExitSupervisor is lifecycle-owned.
63. Hard stop/principal/trailing use reconciled entry/fresh executable marks.
64. Quantity holder exits never infer tokens from SOL amount.
65. Commitment/provenance are truthful.
66. Flow stagnation uses healthy-coverage rolling-window semantics.
67. Migrated coverage degrades honestly and recovers through bounded sources.
68. Central emergency/operator/fee safety can close StalkFun positions.
69. StalkFun product triggers use shared AlertWorker.
70. Every StalkFun product alert has the full specialized standard Solana keyboard.
71. Lore replaces Analyzer and reads latest canonical DB lore only.
72. Scalping/Fortress strategy buttons never appear on StalkFun alerts.
73. STALKFUN SELL targets only StalkFun automated position.
74. STALKFUN HOLD has managed-status semantics and cannot override hard exits.
75. Personal manual BUY/SELL/limit actions use current live config and existing per-user wallets.
76. Standard X/Dexscreener/venue/GMGN resolvers remain shared.
77. Manual operator A cannot act on operator B’s position.
78. StalkFun-origin manual/limit follow-ups retain StalkFun UI context.
79. Callback data stays within Telegram’s 64-byte limit.
80. Telegram failure never affects capital execution.
81. Cold StalkFun mint has core tracking identity before generic FK writes.
82. SQLite is durable authority; Redis is optional acceleration.
83. Active/nonterminal recovery/coverage state is never pruned.
84. Every canonical StalkFun call enters the forward denominator.
85. Manual trades are not mislabeled automatic StalkFun PnL.
86. `/system/status` exposes real RPC/WSS/wallet/operator/coverage state without secrets.
87. `/system/trading-readiness` cannot report false live readiness.
88. Armed/native latency is measured separately from RPC failover/degraded paths.
89. No synchronous Telegram/Lore/Groq/nonessential enrichment/catch-up blocks armed post-call critical path.
90. `PYTHON_TREE.md`/operational documentation refresh normally.
91. Runtime closure is independently re-inspected before tests.
92. Focused/broader quality gates pass after closure with actual commands reported.
93. No implementation requirement is deferred to a nonexistent later prompt.

A passing unit test, successful subscription, or rendered Telegram card does not satisfy these gates if the live RPC/capital/recovery/operator path is incomplete.

---

# 38. Prohibited implementation shortcuts

Reject:

- adding/copying a StalkFun private key;
- choosing an arbitrary existing strategy key without resolving the production auto-wallet authority;
- strategy-scoped balance checks on a shared wallet without wallet-level concurrency protection;
- using stale cached SOL balance as final capital authority;
- pinning StalkFun capital to one RPC when configured private fallbacks exist;
- treating public RPC availability as capital readiness;
- omitting `rpc_http`/`rpc_http_fallback` or `rpc_ws`/`rpc_ws_fallback` because Helius lists are populated;
- creating another StalkFun websocket instead of reusing/extracting the existing shared lifecycle;
- concurrent `ws.recv()` readers;
- multi-pubkey `logsSubscribe.mentions`;
- making `blockSubscribe` mandatory;
- resubscribing after WSS reconnect without catch-up;
- considering page-capped catch-up complete when prior cursor was not reached;
- interpreting a WSS/RPC gap as zero holder sells/zero flow;
- rebuilding a transaction after a send timeout before checking its existing signature;
- changing blockhash/signature during an ambiguous attempt;
- using generic RPC for Helius-only `getPriorityFeeEstimate` without capability check;
- allowing catch-up/history traffic to starve capital RPC;
- blocking auto entry because a manual owner row exists;
- making StalkFun manual buttons use the auto wallet;
- duplicating manual execution;
- leaving Analyzer/Scalping/Fortress controls on StalkFun alerts;
- implementing Lore with remote HTTP/Groq;
- making HOLD an unbounded safety override;
- losing StalkFun UI context after manual/limit actions;
- polling top + user_mint in parallel by default;
- locally sorting a partial DESC rank page and calling it rank-complete;
- relying on callback replay after duplicate persistence;
- treating current `enteredAt` holder rows as complete historical snapshots;
- using SOL amount as token quantity;
- calling processed evidence confirmed;
- persisting only a StalkFun claim without expected signature before send;
- double-counting entry fees in principal recovery;
- allowing capital policy to shrink 0.02;
- direct Telegram send instead of AlertWorker;
- testing first and filling runtime seams later.

---

# 39. Revision 4.0 corrections

Revision 4.0 supersedes earlier wording where conflicting. It retains Revision 2/3 hardenings and adds/clarifies:

1. explicit separation of monitoring HTTP, WSS PubSub, and private capital/trading RPC roles;
2. complete endpoint-pool composition using Helius plus configured private fallbacks;
3. explicit prohibition on public RPC for capital broadcast/readiness;
4. private TradingClient endpoint failover rather than one pinned URL;
5. complete RPC operation matrix by lifecycle stage;
6. fresh wallet-balance authority under wallet-level capital lock;
7. blockhash provenance/freshness under endpoint failover;
8. Helius-only priority-fee capability semantics;
9. exact `logsSubscribe`/`logsUnsubscribe` contracts;
10. one retained subscription per open StalkFun mint;
11. single-reader PubSub dispatcher reuse from the proven insider-listener pattern;
12. reconnect resubscription plus durable confirmed catch-up;
13. bounded `getSignaturesForAddress` pagination/cursor/truncation semantics;
14. capital RPC prioritization over catch-up;
15. exact distinction between same-signed-transaction endpoint failover and a new signed attempt;
16. signature-status/meta/balance reconciliation before any replacement attempt;
17. Jupiter managed-landing ambiguity bound to the same expected-signature recovery contract;
18. expanded readiness, telemetry, verification, and Definition of Done for RPC/WSS failure modes.

Revision 3.0’s wallet/operator/Telegram corrections remain fully in force: existing auto-wallet reuse, per-user manual wallets, same-mint manual/auto coexistence, full StalkFun keyboard, DB Lore, STALKFUN SELL/HOLD semantics, source-aware manual follow-ups, exact token quantity, PumpSwap retained-mint observation, and fee-basis correction.

---

# 40. Revision-4 implementation closure addendum

The current `main` implementation closes the revision-4 owned runtime seams as follows:

1. `stalkfun_narrative_v2` is the versioned, immutable rule registry. It emits the six empirical families plus `OTHER`, explicit evidence states, rule hits, provenance, and a fail-closed T1-B admission that accepts only PRODUCT or OFFICIAL X evidence at the decision cutoff.
2. Migration `042_stalkfun_fidelity.sql` and `schema.sql` add snapshot provenance, narrative evidence, typed execution attempts, retained-watch cursors with commitment/coverage/catch-up timestamps, frozen exit cohorts, exit source commitment/coverage, exit flow timers, and operator actions. `PersistenceStore` remains the only durable SQLite authority.
3. The StalkFun coordinator invokes shared Pump-first TokenAudit with the callout cutoff, accepts only complete `/callout/top/{mint}` ASC rank coverage, persists claims/attempt evidence before capital, restores unresolved work by expected signature, and exposes typed operator SELL/HOLD seams.
4. The existing Pump listener remains the single WSS reader and program subscription owner. Retained mint subscriptions are acknowledged through that reader; reconnect catch-up is bounded and confirmed, and cursor coverage records healthy, gap, commitment, and catch-up completion state.
5. Lifecycle readiness now includes the recovery barrier, wallet binding, private RPC/fresh blockhash result, TokenAudit worker, CALLGRAPH schema/runtime, shared alert worker, Pump subscription acknowledgement, and exit-supervision task. Disabled lanes remain out of the producer path.

These corrections do not change the locked formulas, thresholds, exact `0.02 SOL` amount, wallet policy, RPC recovery policy, or Telegram product controls. The synchronized tracked source index is `PYTHON_TREE.md`; the focused implementation verification and remaining external/live proof boundaries are recorded in the append-only decision ledger.

# 41. Final implementation instruction

Treat this document as one complete production contract.

Do not ask the operator to choose between approaches already settled here. Re-read the current source/config first. Reuse existing authorities. Implement the smallest architecture that satisfies every invariant, including RPC/WSS failover and ambiguous-send recovery. Close the complete live producer/consumer/capital/operator path, independently re-inspect it, then test.

The task is complete only when section 37 is satisfied by the actual current `main` runtime.

# 42. Prompt-21 measurement and freshness operator addendum

The Prompt-21 implementation extends the existing authorities with the following
operator-visible rules:

1. Pump outcomes are point-in-time analytical evidence. The projector uses durable
   curve snapshots at or before the signal and horizon, applies its bounded tolerance,
   records explicit missing/stale/unfillable/retry-exhausted states, and never writes
   `actual_execution_pnl`.
2. The `viewer_velocity_002_shadow_v1` profile uses `0.02` viewers/second as a
   versioned Sep 9 shadow-calibration candidate. It requires completed outcome and
   route-health evidence before any promotion claim. The rollback profile remains
   `pump_attention_balanced_shadow_v1` at `0.5` viewers/second.
3. Pump status separates sampler heartbeat, processing, queue/gap/error state, outcome
   backlog and calibration blockers from the direct listener's live/recovery backlog,
   watermark, parser-terminal and reserved-capacity state.
4. StalkFun pre-arm authority requires a persisted live parsed BUY from the configured
   participant with usable source event time, freshness within the configured source
   age/arm TTL, future skew within five seconds, and valid identity. Recovery and
   historical evidence remains researchable but cannot create a fresh arm.
5. Canonical stale/historical callouts are suppressed before `alert_queued`; fresh
   alerts continue through the shared `AlertWorker` and `AlertRouter`. Source quietness
   is healthy when coverage and dependencies are healthy; actual coverage,
   persistence, queue, or TokenAudit gaps remain fail-closed.

These are operational interpretations of the current typed configuration, durable
status, and shared lifecycle. They do not alter wallet ownership, manual controls,
exact StalkFun trade amount, execution safeguards, or the no-capital/no-broadcast
boundary. The implementation compatibility audit and local-vs-live verification
boundary are recorded in Prompt-Pack decisions `CG-DEC-080` and `CG-DEC-081`, with
crosswalk findings `CG-F066` through `CG-F074`.

## 43. Prompt-21 local verification state (2026-09-09)

The implementation closure bundle passed 133 focused PumpFun/StalkFun, TokenAudit,
CALLGRAPH, alert, migration, and readiness tests. Fresh/repeat startup and an
upgrade-shaped pre-045 database preserved the existing analytical outcome while adding
the new claim columns; SQLite integrity and foreign-key checks passed. Compileall,
focused Ruff, and `git diff --check` passed. Full repository collection and quality
gates retain unrelated baseline/worktree findings, so this local evidence does not
unlock a live soak. Verdict: `FAIL — next soak remains locked`.

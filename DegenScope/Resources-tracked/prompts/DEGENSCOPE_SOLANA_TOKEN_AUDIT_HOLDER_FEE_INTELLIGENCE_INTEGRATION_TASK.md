# DegenScope Solana Token Audit, Holder Intelligence, Fee-Activity Integrity & Cluster-Risk Integration

## 1. Task Metadata

- **Repository:** `0x00SAM/DegenScope-V2-Production`
- **Target branch:** `main`
- **Prompt review baseline:** `a7830de51eddca6b026297b3259f2da17638d7b0`. Record the actual current HEAD before implementation; do not assume this SHA is still current.
- **Task id:** `solana_token_audit_holder_fee_intelligence_integration_20260904`
- **Priority:** P0
- **Primary endpoint/evidence authority:** `Resources-tracked/Pump_GMGN_probe.md` plus the closed InsightX Atlas findings in this task.
- **Structural navigation authority:** `PYTHON_TREE.md` first, then current source/config/schema.
- **CALLGRAPH design authority:** `call_graph/CALLGRAPH_TECHNICAL_DESIGN.md` plus the current CALLGRAPH research/prompt-pack continuity artifacts.
- **Current CALLGRAPH version boundary observed during review:** `callgraph_strategy_v3` and `callgraph_features_v4`. These names are observations about current `main`; claim-verify actual live wiring before changing anything. This task must not silently alter current Strategy-V3 hard eligibility or bypass the single effective-episode action authority.
- **Baseline authority:** current ScopeDex/DexScreener/Argus/catalyst runtime, persistence, Event Intelligence outcome ledger and any separately claim-verified live paper-trade owner.
- **Capital safety:** no new capital execution, signer, broadcaster, buy/sell reachability or strategy-entry gate may be enabled by this task.
- **InsightX policy:** the 2026-09-04 Atlas capture showed direct frontend HTTP protobuf routes and a Socket.IO stream working without captured Authorization, Cookie, X-API-Key or WebSocket subprotocol credentials. That establishes the captured frontend contract only; it is not a guarantee of permanent unauthenticated entitlement. Integrate Atlas under capability detection and fail-open degradation. Do not use paid API credentials, copied HAR sessions, partner/embed impersonation, browser automation, CAPTCHA solving or anti-bot bypass.
- **Done-when:** Pump provides low-latency CALLGRAPH audit/holder intelligence; GMGN provides post-cheap-gate baseline audit intelligence with batching/cache/live updates; Atlas is a first-class shared holder-relationship/cluster intelligence source; existing holder normalization defects are closed; fee semantics are truthful and comparable only where proven; all data is persisted point-in-time and consumed by policies/research/outcomes; existing alert families can use the new evidence without destroying latency; longitudinal holder/cluster/fee state is collected; no duplicate provider/runtime/graph/outcome owners remain; and deterministic runtime verification proves the production lifecycle works across restart/degradation.

---

# 2. Execution Directive

This is a **closed production implementation contract**, not an endpoint-discovery or threshold-search task.

Do not repeat the HAR investigation. Consume `Resources-tracked/Pump_GMGN_probe.md` and the closed Atlas contracts below. Re-probe only when current production implementation cannot be completed because a provider contract has demonstrably changed.

The implementation spans two mature lanes:

1. **CALLGRAPH:** Pump-first for latency; Atlas asynchronously for broad structural research; no GMGN hot-path dependency unless a future evidence-backed task explicitly adds one.
2. **Baseline/pre-CALLGRAPH DegenScope:** existing ScopeDex/DexScreener cheap gates remain first; GMGN aggregate audit enters after cheap admission and runs concurrently with other medium-cost enrichments; Atlas Core also starts after cheap admission for the qualified research cohort; Atlas Expansion/live graph tracking is separately budgeted.

Required lifecycle:

`provider acquisition → typed normalization → durable point-in-time evidence → derived audit/graph/fee features → versioned observe/shadow/live policy evaluation → existing outcome/simulation linkage → longitudinal tracking → compact operator presentation → health/metrics/replay`

Fetching values and adding them to Telegram is not completion.

### 2.1 Evidence-first promotion discipline

New holder/cluster/fee dimensions are initially `observe` or `shadow_gate` unless an existing approved live rule already consumes the **same semantic metric**. Do not invent new universal hard cutoffs for Top-10, dev, sniper, bundler, cluster count, clustered supply or fee anomaly in this task.

Persist counterfactual `would_pass`/`would_reject` decisions and continue outcome measurement for both sides. This is required so a later empirical task can determine whether a gate improves ROI/win rate rather than merely reducing sample size.

---

# 3. Mandatory First Pass — Ground in the Current Checkout

Before production edits:

1. record `git status`, actual HEAD, migration head and relevant enabled config;
2. read `PYTHON_TREE.md` before broad search;
3. read repository rules, `README.md`, `config/config.yaml`, `src/degenscope_v2/web/main.py`, migration runner and schema verification;
4. read `Resources-tracked/Pump_GMGN_probe.md`, `call_graph/CALLGRAPH_TECHNICAL_DESIGN.md`, current CALLGRAPH research spec and Prompt-20/21 continuity files;
5. enumerate the live producer/consumer chain for each target alert family and each outcome owner before introducing new workers or tables.

## 3.1 CALLGRAPH seams to claim-verify

At minimum inspect current equivalents of:

- `call_graph/provider_models.py`
- `call_graph/acquisition.py`
- `call_graph/holder_context.py`
- `call_graph/features.py`
- `call_graph/effective_episodes.py`
- `call_graph/runtime.py`
- `call_graph/repository.py`
- `call_graph/relationships.py`
- `call_graph/research_runtime.py`
- `call_graph/statistics.py`
- `call_graph/outcomes.py`
- `call_graph/runtime_operations.py`
- `pumpfun/api_client.py`
- `pumpfun/runtime.py`
- `pumpfun/worker.py`
- Pump repository/models/config

Verify current live strategy/feature versions and that audit enrichment cannot create a second action path around the effective episode.

## 3.2 Baseline seams to claim-verify

At minimum inspect current equivalents of:

- `scopedex/worker.py`
- `scopedex/client.py`
- `scopedex/holders.py`
- `scopedex/candidate_lifecycle.py`
- `scopedex/requalification.py`
- `scopedex/scheduling.py`
- `scopedex/queue.py`
- `scopedex/cold_queue.py`
- `scopedex/dexscreener_events_listener.py`
- `scopedex/profile_enrich.py`
- `analysis/risk_metrics.py`
- `analysis/risk_metrics_service.py`
- `analysis/enrichment_worker.py`
- `analysis/entity_graph.py`
- `contracts/entity_graph.py`
- `intelligence/coordination/*`
- `intelligence/signal_outcomes.py`
- `trading/strategies/scalping.py`
- `trading/strategies/fortress.py`
- `pumpfun/outcomes.py`
- `alerting/alert_router.py`
- `alerting/message_formatter.py`
- `alerting/argus_delivery.py`
- `social/argus_ravn_response.py`
- current catalyst/narrative/copycat cluster code
- ScopeDex persistence/store/schema

Claim-verify exact producers for:

- `💰 Argus Primary · Young Launchpad 💰`
- `Move confirmed`
- `💰 Mid Reheat · Mid Reheat 💰`
- `🎓 New Graduated Moving Alert 🎓`
- `Early social catalyst`
- `💰 Argus Ravn Og Pump · Scope Gainer 💰`

Do not infer implementation from labels.

## 3.3 Outcome/simulation ownership — no fourth engine

Current `main` already has distinct analytical outcome owners:

- baseline Event Intelligence: `intelligence/signal_outcomes.py`;
- CALLGRAPH: `call_graph/outcomes.py`;
- standalone Pump intelligence: `pumpfun/outcomes.py`.

`scopedex/candidate_lifecycle.py` owns replayable Scope lifecycle/review state; it is not itself a trading simulator. Live strategy files under `trading/strategies/` are execution policy and must not be repurposed as this research simulator.

Claim-verify whether any older paper-trade/backtest owner remains intentionally live for a specific baseline family. Extend the appropriate existing lane-specific outcome authority. **Do not create a fourth generic outcome/simulation engine.**

## 3.4 Semantic collision guardrails

The repository already uses `cluster`, `coordination` and `concentration` for unrelated concepts:

- `analysis/risk_metrics.py::max_coordinated_cluster_size` = largest number of unique early buyers in the same Solana slot; this is an early-buyer/bundle heuristic, **not a holder-relationship cluster**.
- Scalping/Fortress `cabal_cluster_threshold` consumes that slot-based metric; do not remap it to Atlas clusters or GMGN bundler percentage.
- `scopedex/holders.py` owns DexScreener/GoPlus raw and wallet-adjusted Top-10 semantics, including LP/contract exclusion; keep these separately named from Pump, GMGN, Atlas and cluster-adjusted concentration.
- `analysis/entity_graph.py` + `contracts/entity_graph.py` model a **launch entity graph**, useful infrastructure but not currently a holder-cluster materializer.
- `intelligence/coordination/*` models social coordination.
- catalyst/narrative/copycat clusters remain unrelated semantic families.

Use explicit holder-graph names such as `holder_private_cluster_count`, `holder_private_cluster_supply_pct_observed`, `holder_cluster_snapshot_id` and `holder_cluster_algorithm_version`.

---

# 4. Closed Provider Findings — Implement, Do Not Recompute

## 4.1 Pump.fun

### P0 aggregate audit

Observed route:

`GET https://advanced-indexer.pump.fun/in-memory-coin/{mint}`

Captured aggregate fields included:

- `numHolders`
- `top10HoldersPercent`
- `devHoldingsPercent`
- `snipersOwnedPercent`
- `bundlerOwnedPercentageV2`
- `sniperCount`
- `txCount`
- `buyCount`
- `sellCount`
- `volumeSol`
- `volumeUsd`
- `priorityFeeSol` / USD
- `builderTipSolV2` / USD
- `tradingAppFeeSolV2` / USD
- `txFeeSolV2` / USD
- `totalFees` / USD

The captured request did not require Authorization/Cookie. Integrate this through the **existing shared Pump client lifecycle**.

### Detailed top holders

Existing route already used by DegenScope:

`GET https://advanced-api-v2.pump.fun/coins/top-holders/{mint}`

Captured response shape:

- ordered `topHolders`
- `address`
- `amount`
- `isDev`
- `isSniper`
- `isBundler`
- `enteredAt`
- `fundingSource`
- top-level `totalHolders`

Current CALLGRAPH holder normalization was built around fields such as `rank`, `wallet`, `tokenAmount`, `percentage`, etc. The current adapter recognizes the holder list/address shape but historically dropped Pump `amount`, list-derived rank and Pump-specific flags/funding evidence. This is a **P0 producer/parser repair**, not an invitation to add another holder fetcher.

`fundingSource` may contain funder address/name/type, amount, signature and timestamp. Persist it as provider-qualified funding evidence.

### Pump provider Top-10 is not reconstructed Top-10

Do not compute the first ten raw balances/supply and call that Pump's `top10HoldersPercent`. Pump's provider aggregate uses provider-specific exclusions/semantics. Persist it as `pump_provider_top10_pct` (or an equivalent explicit name). Any local visible-holder concentration is a different metric.

### Supporting Pump routes

The saved probe also established:

- market activity windows with 5m/1h/6h/24h tx/volume/users/buyers/sellers;
- holder-PnL batch with provider PnL/cost-basis/held amount/transfer and fee detail.

Market activity is useful for same-window activity research. Holder-PnL is bounded P2 deep enrichment for selected top/tagged/research wallets only; never fan it across every holder.

## 4.2 GMGN

### P0 aggregate batch

Observed route:

`POST https://gmgn.ai/mrwapi/v1/multi_token_full_info`

Body shape:

```json
{"chain":"sol","addresses":["<mint>"]}
```

Captured aggregate data included:

- holder count;
- Top-10 rate;
- dev-team/creator/private-vault/sniper/bundler/bot-degen/fresh-wallet rates;
- role/category counts;
- priority fee;
- tip fee;
- trade/app/protocol-style fee fields;
- provider total fee;
- token/trade statistics.

Use this as baseline's P0 GMGN aggregate **after cheap admission**, microbatched across mints.

### Specialized GMGN routes

The saved probe also established token-stat, holder-stat, detailed-holder, top-buyer, token-trade and multi-window routes. These are P1/P2 enrichments for shortlisted/active/research cohorts, not ingress firehose dependencies.

Detailed holders/trades may expose balances/percentage/PnL/trade-transfer history/tags and per-trade priority/tip/gas-style costs.

### GMGN WSS

Observed endpoint:

`wss://ws.gmgn.ai/v2/ws`

Useful captured public token channels included token page/stat/activity/trade/holding/tag/transfer and holder-count families. Token-oriented subscriptions in the capture did not require the personal authenticated channels.

One shared multiplexed WSS must own active token subscriptions. Do not connect to following/order/private-account channels. Preserve raw compact-key adapter version because GMGN can change field abbreviations.

## 4.3 InsightX Atlas — first-class structural source

The fresh Atlas HAR showed the app frontend using the following routes without captured Authorization, Cookie or X-API-Key:

### Holder snapshot — Atlas Core

`POST https://atlas.insightx.network/tokens/holders`

Captured request shape:

```json
{
  "network":"sol",
  "address":"<mint>",
  "count":250,
  "timestamp":1788472800
}
```

Response MIME: `application/x-protobuf`.

Decoded semantics included token/network, returned count, cutoff/indexing state and repeated holders with address, amount, percentage, optional label, tags and optional known entity. Captured tags included categories such as contract, DEX, high-activity and exchange.

### Direct holder links — Atlas Core

`POST https://atlas.insightx.network/tokens/links`

```json
{
  "network":"sol",
  "address":"<mint>",
  "holderAddresses":["<holder>"],
  "timestamp":1788472800
}
```

Decoded edges included source, destination, transferred asset/token, network and amount. The graph was multi-asset; non-target-token/USDC-style transfer paths must be preserved because they can be important funding/capital-path evidence.

### Intermediary expansion — Atlas Expansion

`POST https://atlas.insightx.network/proxies/intermediaries`

```json
{
  "network":"sol",
  "tokenAddress":"<mint>",
  "holderAddresses":["<holder>"],
  "timestamp":1788472800
}
```

The captured fixture expanded to hundreds of intermediary/entity nodes and thousands of edges. Observed intermediary categories included exchange, contract, DEX, bridge, intermediary and high-activity; known infrastructure included exchanges, routers, launchpad/DEX infrastructure and other common services. This is high-value but cardinality-heavy; budget it separately.

### Behavioral labels — Atlas Expansion

`POST https://atlas.insightx.network/proxies/behavioral`

```json
{
  "network":"sol",
  "tokenAddress":"<mint>",
  "addresses":["<address>"],
  "timestamp":1788472800
}
```

Preserve provider-qualified labels and explicit unlabelled coverage. Missing label does not mean safe.

### Supporting Atlas routes

The HAR also showed token search/batch, prices and chart endpoints. DegenScope already has stronger market/metadata owners; do not add redundant Atlas market fetches to the hot path.

### Atlas Socket.IO

Observed endpoint:

`wss://ws-eu.insightx.network/socket.io/?EIO=4&transport=websocket`

This is **Engine.IO v4 / Socket.IO**, not a plain raw-WebSocket JSON protocol.

Captured subscription:

`subscribe:atlas`

```json
{"network":"sol","token_address":"<mint>","count":275}
```

Server ACKed `{ok:true}`.

Captured binary events included:

- `holder:updated` — holder address, balance, percentage, raw provider type/enum, network, optional label/tags/entity;
- `transfer:new` — source, destination, token/asset address, amount, network.

One shared Atlas Socket.IO lifecycle owns both CALLGRAPH and baseline subscription reasons.

### No internal `/clusters` endpoint was observed

The captured UI workflow loaded holders, links, intermediaries and behavioral evidence; it did **not** make a separate unauthenticated `/clusters` HTTP call. Therefore implement DegenScope's cluster materialization from those primitives rather than waiting for an unobserved endpoint.

InsightX's public paid cluster documentation may be used as a **semantic target** for trader-facing outputs such as total clustered percentage, per-cluster percentage/tags and member wallets. Do not call the paid cluster API or claim exact proprietary algorithm parity.

---

# 5. Canonical Point-in-Time Data Contract

Every audit/holder/fee/graph/cluster record must distinguish the state time from the time DegenScope could use it.

Persist, where applicable:

- `event_cutoff_at` / requested historical cutoff;
- provider-observed/event time;
- `received_at`;
- `available_at` after successful decode/normalization;
- consuming `decision_at`;
- provider route/version/schema hash;
- raw evidence hash/reference;
- coverage/truncation/capability state.

Rules:

1. live decisions consume only evidence with `available_at <= decision_at` and an appropriate provider cutoff;
2. a later Atlas historical request may enrich research for an earlier cutoff **only when decoded provider cutoff/indexing semantics support that interpretation**; otherwise persist `historical_cutoff_unverified`/equivalent;
3. later historical evidence never rewrites the original production decision;
4. provider `latest` endpoints cannot be backdated;
5. derived policies/outcomes freeze exact source IDs rather than resolving latest later;
6. missing, partial, stale, unavailable and numeric zero remain distinct.

This bitemporal rule is mandatory across CALLGRAPH and baseline.

---

# 6. Canonical Audit / Holder / Fee Semantics

## 6.1 Aggregate token-audit snapshot

Introduce/reuse a durable provider-versioned model containing:

- mint/token identity;
- provider/route/adapter/semantic version;
- point-in-time fields from Section 5;
- holder count;
- provider Top-10;
- dev/creator/sniper/bundler/insider/bot/fresh-wallet/private-vault fields when supplied;
- activity counts/volume when supplied;
- fee components and their semantic/window metadata;
- coverage and reason codes.

Never default missing provider fields to zero.

## 6.2 Detailed holder observation

Support:

- provider rank/order;
- wallet;
- token amount;
- provider percentage;
- USD/native value where supplied;
- provider role/tag booleans;
- entered-at;
- funding-source evidence;
- PnL/cost/transfer/lock/stream evidence where supplied;
- exact snapshot/cutoff provenance.

Provider tags are observations, not ownership proofs.

## 6.3 Concentration fields must remain semantically separate

Keep explicit distinct names for:

- Pump provider Top-10;
- GMGN provider Top-10;
- Atlas holder-snapshot Top-10 reconstructed from Atlas returned percentages;
- ScopeDex DexScreener/GoPlus raw Top-10;
- ScopeDex wallet-adjusted Top-10;
- reconstructed visible-holder concentration;
- DegenScope private-cluster supply/concentration;
- shared-funder visible-supply metrics.

Do not overwrite/alias them merely because they are all percentages.

## 6.4 Fee model — three cross-app trader-cost classes

The user's research priority is the three classes expected to be economically comparable across trading apps:

1. **priority fee**;
2. **builder/Jito/MEV tip**;
3. **base network transaction/signature fee**, but only when it can be isolated from priority.

For every raw provider fee field persist:

- original field name;
- provider/route/adapter version;
- native/USD amount;
- accumulation/window semantics;
- overlap classification: `exclusive_component`, `inclusive_total`, `unknown_overlap` or equivalent.

Do **not** assume Pump `txFee*`, GMGN `gas*` or any similarly named field is base-only. Map it into the portable base-network class only after adapter-level proof it excludes priority.

Protocol/trade/app/UI fees and provider `total_fee` remain useful **auxiliary provider-specific accounting evidence**, but they do not enter the portable cross-app consistency calculation by default.

A `portable_execution_fee = priority + tip + base_network` is valid only when all components share a compatible interval and non-overlap is proven. Otherwise leave the aggregate unavailable and analyze components separately.

Pump and GMGN provider totals must never be averaged/reconciled into one cross-provider total.

---

# 7. Pump Integration — CALLGRAPH Primary Fast Audit

## 7.1 Reuse the existing shared Pump client

`web/main.py` currently owns a shared `PumpApiClient` lifecycle when CALLGRAPH/Pump/ScopeDex need it. Extend/inject that lifecycle. No second Pump client, no per-domain client and no per-mint client.

Add typed methods/config for:

- `/in-memory-coin/{mint}` aggregate audit;
- existing top-holders route with corrected parser;
- market-activity windows;
- optional holder-PnL batch.

## 7.2 Non-blocking acquisition

For every canonical fresh Pump/PumpSwap CALLGRAPH mint:

- enqueue aggregate audit immediately once identity is known;
- coalesce repeated same-mint requests;
- fetch concurrently with optional enrichment;
- persist result as soon as available;
- never block canonical call persistence, first episode or first `new_callout`;
- later audit evidence may create research/context updates only under the existing episode/version contract.

## 7.3 Fix Pump detailed-holder normalization

The final parser must preserve:

- `address` → wallet;
- `amount` → token amount;
- ordered array position → rank when provider order is authoritative;
- `isDev`, `isSniper`, `isBundler`;
- `enteredAt` with verified epoch-unit/timezone handling;
- typed `fundingSource`;
- top-level `totalHolders`;
- unknown keys/schema hash/raw evidence;
- per-field nullability.

Malformed optional fields must not discard an otherwise valid page.

Missing percentage remains null. Do not invent percentage from amount/supply and call it Pump's provider metric.

## 7.4 Longitudinal Pump checkpoints

Use the existing CALLGRAPH/outcome scheduling ownership, not a new timer engine, to capture bounded follow-up aggregate observations for the clean fresh-live research cohort.

Default research checkpoint targets should align with the already used CALLGRAPH outcome horizons where possible, initially including 5m, 15m, 30m, 60m, 120m and 240m; 24h only when current retention/outcome policy already supports it.

Collect holder-count, Top-10, role rates, tx/buy/sell/volume and fee-counter changes. Detailed-holder/PnL refreshes use a smaller lower-priority configured subset.

Pump aggregate is a latest/current endpoint in the captured contract; a missed checkpoint is `unavailable_missed_checkpoint`, not something to backfill with a later latest snapshot.

---

# 8. CALLGRAPH Research Integration Without Strategy-V3 Contamination

Claim-verify current feature version first. If V4 remains the frozen Strategy-V3 feature contract, do not mutate its meaning. Introduce the next unused audit-enriched **research** feature generation (expected to be V5 only if still unused at implementation time).

New audit/cluster/fee fields are OPTIONAL/OBSERVATIONAL for current Strategy V3.

At minimum make these point-in-time dimensions queryable:

### Distribution
- holder count;
- provider-specific Top-10;
- dev/creator/sniper/bundler counts/rates;
- holder/rank coverage;
- longitudinal deltas.

### Funding/holder structure
- shared private funder count/group size;
- CEX-vs-private funding classification;
- recurring funder/wallet evidence across prior tokens, cutoff-safe.

### Fees/activity
- tx/trader/volume;
- priority/tip/separable base-network components;
- same-window component deltas;
- fee/trade, fee/trader and fee/volume only under compatible semantics;
- `fee_activity_consistency_v1` state.

### Atlas structure
- Atlas holder coverage;
- direct-component topology;
- private relationship clusters;
- private clustered supply;
- largest/top3 cluster supply;
- cluster-adjusted concentration;
- creator/dev/sniper/bundler/caller cluster intersections;
- longitudinal merges/splits/accumulation/distribution;
- cross-token recurring component/funder/intermediary context.

Audit feature materialization must **not** create a second action fan-out. It is research/shadow policy evidence until an explicit future strategy version promotes it.

Persist a versioned CALLGRAPH audit/cluster evaluation containing source IDs, cutoff, coverage, `would_pass`/`would_reject`, reason codes and current Strategy-V3 eligibility for comparison.

---

# 9. Baseline GMGN Integration — Cheap Gates First, Then Parallel Audit

## 9.1 One pooled GMGN HTTP owner

Create one typed lifecycle-owned GMGN token-audit client. Use bounded connections/timeouts, transient retry only for appropriate network/429/5xx failures, explicit schema/auth capability states, stable schema fingerprints and no response-body/session logging.

Never use HAR cookies/access tokens/device identity.

## 9.2 Microbatch aggregate requests

Use `multi_token_full_info` through:

- a post-cheap-gate audit queue;
- per-mint singleflight;
- short TTL cache;
- bounded max batch size;
- short configurable flush interval;
- partial-response handling;
- result fan-out to multiple waiting alert-family consumers.

A repeated mint appearing in multiple products must not trigger duplicate equivalent requests.

## 9.3 Preserve ScopeDex cheap-first ordering

Current `ScopeDexWorker` has `_passes_cheap_materiality_prefilter()` specifically to avoid expensive Pump work for candidates that cannot enqueue. GMGN admission must be no earlier than that current cheap-admission boundary or an equivalent claim-verified replacement.

A cheap-rejected candidate produces **zero GMGN REST and zero GMGN WSS work**.

Qualified flow:

`raw observation → identity/chain/venue/suffix → existing cheap materiality → GMGN/other medium-cost enrichments concurrently → bounded decision deadline → existing lifecycle/alert-family evaluation`

Do not serialize `Pump → GMGN → social → alert`.

## 9.4 Fail-open transport, truthful missingness

If GMGN is late/unavailable:

- record `audit_unavailable_at_decision`/equivalent;
- continue existing production behavior unless an already-approved exact-semantic live gate explicitly requires the field;
- persist later result for subsequent requalification/research;
- never convert timeout into zero or safe;
- do not emit noisy Telegram corrections solely because optional audit later arrived.

---

# 10. GMGN WSS — One Multiplexed Active-Token Stream

Create exactly one lifecycle-owned connection.

Subscribe only mints with an active reason such as meaningful enrichment, emitted alert/requalification/move/reheat/gainer tracking, or outcome/research tracking. Do not subscribe the full DexScreener firehose.

Implement:

- reason/refcount or equivalent subscription ownership;
- idempotent subscribe/unsubscribe;
- TTL;
- reconnect/resubscribe;
- heartbeat/stale detection;
- bounded backoff;
- max active subscription capacity and deterministic prioritization/eviction;
- compact-key adapter versioning;
- semantic change coalescing.

Use public token channels only. No following/order/private-account channels.

---

# 11. InsightX Atlas Architecture — First-Class Holder/Cluster Intelligence

Atlas is not merely a BubbleMap visualization or a “suspicious token only” lookup. It provides structural evidence Pump/GMGN do not expose in equivalent depth.

## 11.1 Two collection tiers

### Atlas Core — broad qualified cohort

Run asynchronously for:

- every canonical CALLGRAPH `fresh_live` episode/token;
- every baseline Solana candidate that passes existing cheap structural/materiality admission and enters the meaningful research/enrichment cohort;
- comparable control/outcome cohorts required for unbiased analysis.

Core:

1. `/tokens/holders`;
2. `/tokens/links` over a bounded holder seed;
3. durable raw/normalized graph evidence;
4. DegenScope cluster materialization;
5. historical catch-up obligation when the live cutoff was missed.

Do not require a prior GMGN red flag. Otherwise cluster research becomes selection-biased.

### Atlas Expansion — bounded deeper graph

Use `/proxies/intermediaries` + `/proxies/behavioral` and longer live tracking when budget admits it.

Prioritize active/high-information tokens **plus a deterministic control sample of ordinary qualified tokens**. Do not collect Expansion only for tokens already considered bad.

## 11.2 Historical cutoff semantics

Atlas requests accept a `timestamp`; the capture also returned cutoff/indexing state. Treat this as a historical-query capability that still requires validation of returned state.

Persist:

- requested cutoff;
- provider-returned cutoff/indexing state;
- request/receive/available timestamps;
- exact source IDs.

Classify historical result as exact/usable, partial or `historical_cutoff_unverified` based on decoded provider response. Do not assume the request parameter alone guarantees historical truth.

Late historical evidence enriches research/simulation but cannot rewrite the original live decision.

## 11.3 Longitudinal Atlas checkpoints

For configured research/active cohorts, align holder/graph checkpoints with existing outcome scheduling. Initial target family: decision/call, +5m, +15m, +30m, +60m, +120m, +240m, optional +24h where the existing lane already tracks that long.

Checkpoint state must say live-observed, historical-catch-up, partial/truncated or unavailable.

Do not create a separate timer engine.

## 11.4 Protobuf decoding

Implement versioned typed decoders for holders, links, intermediaries, behavioral and live binary events. Prefer legitimately available frontend-delivered schema/generated definitions when available. Preserve unknown protobuf fields/raw enum values/schema fingerprint rather than guessing.

Deterministic unchanged schema mismatch enters explicit degraded/circuit state; it does not retry forever.

## 11.5 One shared Atlas HTTP + one shared Socket.IO lifecycle

CALLGRAPH and baseline share one Atlas HTTP/protobuf owner and one Socket.IO owner. Start/stop them through the application's existing lifecycle manager, register cleanup, expose health and recover durable active subscription reasons after restart.

No orphan background tasks and no per-token sockets.

---

# 12. First-Class Holder Cluster Model

The implementation must materialize trader-usable cluster objects; raw graph JSON is insufficient.

## 12.1 Important limitation

The captured frontend did not expose InsightX's proprietary private cluster algorithm. Therefore DegenScope must implement an explicitly local, versioned algorithm and must not call it exact InsightX parity.

Use two separate topology products:

1. **`atlas_direct_component_v1`** — connected components of the covered, non-hidden holder-to-holder direct-link graph. Descriptive topology only; not automatically an adverse/private cluster.
2. **`atlas_private_relationship_cluster_v1`** — conservative DegenScope private relationship clusters used for risk/research/filter operands.

Future algorithm changes get new versions and do not rewrite historical snapshots.

## 12.2 Hidden/system/infrastructure bucket

The supplied InsightX UI screenshots explicitly distinguish `Clusters`, `Hidden` and `Other`. Model that product shape without claiming the screenshots are a numeric parity fixture.

Classify known system/infrastructure such as:

- bonding curve / launchpad system holders;
- LP/DEX pools/contracts;
- routers/aggregators;
- bridges;
- known exchange/service hot wallets;
- burn/vesting/system contracts where evidence supports it.

Hidden/system supply is not private clustered supply.

Known infrastructure may be retained in a separate mediated graph, but cannot bridge unrelated wallets into one private cluster merely because both interacted with Coinbase/Jupiter/a DEX/router/etc.

## 12.3 Qualifying private relationships

For `atlas_private_relationship_cluster_v1`, union eligible non-hidden covered holders only through deterministic strong evidence such as:

1. same observed **private** funding source/funder;
2. path through an unknown/private intermediary;
3. reciprocal holder-to-holder transfers;
4. repeated/multi-asset private direct relationship meeting the configured evidence rule;
5. a direct holder relation corroborated by shared-funder or private-intermediary evidence.

A **single weak uncorroborated direct Atlas link** remains visible in `atlas_direct_component_v1` but does not alone force two holders into a private cluster.

Behavioral tag alone never unions wallets.

Known CEX/DEX/router/bridge/launchpad infrastructure never unions private clusters by itself.

Never output “same owner”, “same cabal”, “collusion” or equivalent claims from connectivity alone.

## 12.4 Cluster snapshot contract

Persist a durable `HolderClusterSnapshot`/equivalent with:

- snapshot ID;
- mint/network;
- event cutoff/available-at;
- holder snapshot and graph evidence IDs;
- cluster algorithm version;
- hidden/system classification policy version;
- provider family=`atlas_derived` unless actual provider clusters are ever separately available;
- holder seed count and returned holder count;
- covered supply percentage;
- direct-link/intermediary coverage/truncation;
- private cluster count (minimum two eligible holders; singletons are unclustered);
- unique private-clustered wallet count;
- total observed private-clustered supply percentage;
- private clustered share of covered supply;
- largest cluster supply and wallet count;
- top3/top5 cluster supply;
- distribution of cluster sizes;
- hidden/system wallet count/supply;
- other/unclustered wallet count/supply;
- known-infrastructure-mediated counts/supply;
- source evidence IDs and reason codes.

Every percentage states its denominator. Because Atlas holder seed is bounded, `*_observed` cluster supply is a **lower-bound observation** when coverage is partial; do not present it as exhaustive total-token cluster supply.

## 12.5 Cluster members and edges

Persist inspectable cluster members:

- cluster ID/rank;
- wallet;
- holder provider rank;
- balance/percentage;
- provider tags/entities;
- creator/dev/sniper/bundler/caller intersections;
- qualifying relationship evidence IDs.

Persist graph edges separately with source/destination/asset/amount/direct-vs-intermediary classification and provider cutoff.

A wallet contributes its percentage at most once to one private cluster in one algorithm snapshot.

## 12.6 Reconciliation invariant

Within the covered holder rows with valid percentages, partition each holder exactly once as:

- private-cluster member;
- hidden/system;
- other/unclustered.

Verify covered-supply reconciliation within numeric tolerance. `Other` remains a first-class bucket rather than disappearing.

## 12.7 Cluster decision operands

Make centrally queryable/filterable in observe/shadow/live policy mode:

- private cluster count;
- cluster count above configurable supply threshold;
- clustered wallet count;
- total observed private-clustered supply;
- largest/top3/top5 cluster supply;
- maximum/median wallets per cluster;
- creator/dev-linked cluster supply;
- sniper/bundler/bot-linked cluster supply;
- caller-wallet cluster membership for CALLGRAPH;
- hidden/system supply;
- other/unclustered supply;
- direct component count/size separately;
- private vs infrastructure-mediated connectivity.

**Cluster count is not a monotonic risk score by itself.** One 18% private cluster is qualitatively different from several 0.05% clusters. Keep count, supply and composition separate.

## 12.8 Cluster-adjusted concentration / independence compression

Define DegenScope-derived metrics explicitly and version them:

- covered eligible holder wallet count;
- independent private relationship groups after system-hub suppression;
- wallet-to-component compression ratio;
- number of independent private groups represented among Top-10 wallets;
- cluster-adjusted Top-10 where each private cluster is treated as one related economic group for descriptive concentration analysis;
- concentration uplift from ordinary wallet view to relationship-aware grouping.

Do not alias these to provider Top-10.

## 12.9 Cluster lineage

Across checkpoints derive deterministic lineage using member overlap, not unstable rank labels:

- unchanged;
- new;
- disappeared;
- merged;
- split;
- expanded/contracted membership;
- supply increased/decreased.

Snapshot-local cluster IDs may change when membership materially changes. Store lineage separately.

---

# 13. Cross-Provider Graph Fusion

## 13.1 Pump funding graph

Persist holder → funder with amount/signature/time/entity metadata. Derive shared-funder groups only from actual funding evidence. Common CEX funding is context, not ownership.

## 13.2 GMGN roles

Intersect GMGN provider labels with Atlas members without overwriting either provider's semantics.

## 13.3 Creator/dev/caller intersections

When identity evidence exists, make cutoff-safe joins for:

- creator/dev wallet in holder cluster;
- creator/dev-linked cluster observed supply;
- sniper/bundler/bot members of a cluster;
- canonical CALLGRAPH caller wallet as holder/member;
- caller ↔ creator path class;
- caller ↔ other caller holder-graph context.

These are observational. Do not infer ownership/collusion.

## 13.4 Cross-token recurrence

Make cutoff-safe reusable research dimensions for recurring:

- holder wallet;
- private funder;
- unknown/private intermediary;
- small wallet component/cluster fingerprint;
- creator/dev-linked component;
- caller-wallet component.

Future token appearances must never leak into earlier feature snapshots.

---

# 14. Longitudinal Holder/Cluster Intelligence

Use Pump aggregate, GMGN WSS/REST and Atlas checkpoints/live events to measure evolution, not only one bootstrap state.

Derived point-in-time deltas include:

- holder-count growth/decline;
- Top-10 change;
- dev/sniper/bundler change;
- direct/private connected-holder change;
- private clustered supply change;
- largest cluster change;
- cluster formation/merge/split;
- new private links/intermediaries;
- inflow/outflow from major clusters where source evidence supports it;
- creator/dev cluster accumulation/distribution;
- new sniper/bundler/caller intersections;
- graph transfer intensity;
- hidden/system-vs-private composition changes.

Every trajectory names the two source checkpoints and elapsed interval. Do not compare arbitrary latest snapshots without interval provenance.

---

# 15. Fee-Activity Integrity — P0 Research Capability

## 15.1 Portable component registry

For each provider adapter map raw fields into:

- `priority_fee_native`;
- `builder_tip_fee_native`;
- `base_network_fee_native` only when separable;
- auxiliary provider-specific fee fields.

Record overlap/window semantics. An ambiguous `txFee`/`gas` field remains raw until proven.

## 15.2 Same-window metrics only

Where compatible:

- priority fee per trade;
- tip per trade;
- base network fee per trade;
- valid portable execution fee per trade/trader/volume;
- trades per trader;
- volume per trader;
- fee-component shares.

Never divide lifetime/unspecified provider total fees by unrelated 5m/24h activity.

## 15.3 Cumulative delta model

For compatible cumulative snapshots derive component deltas plus tx/volume/trader deltas. Detect and persist:

- counter reset;
- provider correction;
- semantic-version break;
- venue/phase break;
- invalid time ordering.

Do not absolute-value or clamp negative invalid deltas into plausible numbers.

## 15.4 Trade-window reconstruction

For selected research candidates, use detailed GMGN trade rows or another claim-verified canonical transaction source to reconstruct a fixed interval's trades, makers, volume, priority fee, tip and separable base network cost.

This is bounded deep enrichment, not every-token firehose work.

## 15.5 `fee_activity_consistency_v1`

Persist a versioned OBSERVATIONAL/shadow evaluation.

Expose deterministic ratios and coverage first. If current research infrastructure supports rolling baselines, build a prior-only robust residual stratified by venue/phase, token age, MCap, volume and trade/trader bands with a configurable minimum sample.

If baseline is insufficient: `insufficient_baseline`.
If fee components cannot be made semantically compatible: `incompatible_fee_semantics`.

Do not implement `total_fee < Y => rug`.

---

# 16. Baseline Policy Integration — Internal Logic First

Create one canonical versioned audit/cluster evaluation per candidate decision point containing:

- candidate/lifecycle ID;
- alert family;
- audit/cluster snapshot IDs;
- policy version;
- event cutoff and decision time;
- freshness/coverage;
- distribution state;
- graph/cluster state;
- fee/activity state;
- policy mode;
- `would_pass` / `would_reject`;
- reason codes;
- actual production disposition;
- evidence-available-before-decision flag.

Central modes:

- `observe`;
- `shadow_gate`;
- `live_gate` only for explicitly approved semantics.

Do not duplicate threshold logic inside each alert formatter/evaluator.

### Existing concentration gates

Before wiring any existing live gate to Pump/GMGN/Atlas, prove semantic equivalence including scale, denominator and exclusions. If semantics differ, preserve the old gate and add the new provider metric as a separate shadow operand.

---

# 17. Alert-Family Integration Requirements

Claim-verify exact current seams and integrate evidence into evaluation/lifecycle, not just formatting.

## 17.1 Argus Primary / Young Launchpad

After cheap admission, start GMGN aggregate + Atlas Core in parallel with existing medium-cost enrichment. Capture the earliest unbiased distribution state. Use audit/cluster context when available inside current decision budget; otherwise persist it for shadow/outcome research without delaying the alert.

## 17.2 Move confirmed

Prefer cached/WSS/checkpoint state. Evaluate broadening vs worsening structure using holder growth, Top-10 trend, role-rate trend, private clustered supply/largest cluster change and compatible fee/activity interval.

## 17.3 Mid Reheat

Compare current audit/cluster state to earlier snapshots/peak lifecycle: holder recovery, concentration, role changes, cluster accumulation/distribution and reheat-interval fee/activity.

## 17.4 New Graduated Moving

Track distribution and fee semantics across launch/graduation venue transition. Record venue/phase breaks; do not compare fee ratios across incompatible phases as one continuous metric.

## 17.5 Early social catalyst

Audit/cluster evidence acts as non-blocking risk/context counterweight to social strength. Social event persistence cannot serially wait for GMGN/Atlas.

## 17.6 Scope Gainer / Argus Ravn Og Pump

Use active cached/WSS/checkpoint evidence to distinguish broad participation from concentrated/related-wallet expansion. Include cluster trajectory and fee/activity consistency as shadow dimensions.

Only a compact high-value subset reaches Telegram.

---

# 18. Outcome / Simulation / Research Linkage — Mandatory

For each lane, extend the existing point-in-time outcome authority rather than creating a new engine.

Freeze at decision/entry:

- audit snapshot/evaluation ID;
- cluster snapshot/evaluation ID;
- provider/algorithm versions;
- availability/coverage state;
- alert family;
- MCap/age/venue;
- existing on-chain risk state;
- production decision;
- shadow audit/cluster decision.

Later outcome analysis must not join to latest audit/graph state.

### Counterfactual cohort

A candidate that a shadow audit/cluster policy **would reject** remains outcome-tracked. This is required to estimate missed-winner cost and avoid selection bias.

### Required analysis dimensions

Make ROI/win-rate/peak/drawdown/retention queryable by:

- alert family;
- provider-specific Top-10 bands;
- holder-count bands;
- dev/creator/sniper/bundler/insider/bot/fresh-wallet bands;
- private cluster count;
- private clustered supply;
- largest/top3 private cluster;
- wallets per cluster / independence compression;
- creator/dev/sniper/bundler/caller cluster intersections;
- cluster formation/merge/split trajectory;
- shared-funder/private-intermediary context;
- priority/tip/separable-base fee bands;
- valid fee/trade, fee/trader, fee/volume bands;
- `fee_activity_consistency_v1`;
- Atlas Core/Expansion coverage and live-vs-historical availability;
- provider capability state;
- MCap/age/venue/phase.

Do not report only sent alerts.

---

# 19. Persistence / Schema

Claim-verify migration head; never edit an already-applied checksummed migration.

Add/reuse durable storage for:

1. aggregate token-audit snapshots;
2. detailed holder observations;
3. Pump funding-source evidence;
4. Atlas holder/node/edge/intermediary/behavioral evidence;
5. content-deduped graph snapshot membership so repeated unchanged edges are not copied into every checkpoint;
6. holder cluster snapshots;
7. cluster members and lineage;
8. audit/cluster policy evaluations;
9. fee component/window semantics and compatible deltas;
10. references from existing outcomes/simulation to frozen audit/cluster evidence;
11. provider capability/coverage state and durable catch-up obligations.

Natural uniqueness/indexing must support:

- latest audit by mint/provider;
- provider time series;
- exact Atlas mint/cutoff/version lookup;
- edge/node evidence identity;
- cluster snapshot by mint/cutoff/algorithm version;
- cluster membership uniqueness;
- policy evaluation identity;
- outcome joins;
- cross-token recurrence queries.

Do not duplicate giant raw provider bodies if existing raw evidence storage can hold hashes/references.

Material counter/graph changes remain durable; exact semantic duplicates no-op/coalesce.

Historical evidence is preserved.

---

# 20. Runtime Ownership / Lifecycle

## 20.1 Pump

Reuse the current shared Pump client started/stopped in `web/main.py`/LifecycleManager.

## 20.2 GMGN

Exactly one REST client lifecycle + one multiplexed WSS lifecycle.

## 20.3 Atlas

Exactly one HTTP/protobuf client lifecycle + one shared Socket.IO lifecycle.

## 20.4 Workers

Use bounded lifecycle-owned workers for:

- aggregate audit;
- Atlas Core;
- historical catch-up;
- Atlas Expansion;
- graph/cluster materialization;
- longitudinal checkpoints.

No orphan `asyncio.create_task()` workers.

Shutdown leaves durable unfinished work retryable. Restart recovers durable work and active subscription reasons without duplicate writes.

---

# 21. Admission, Priority and Backpressure

Priority hierarchy must preserve latency:

1. existing live discovery / required CALLGRAPH work;
2. baseline cheap admission;
3. Pump/GMGN aggregate audit;
4. Atlas Core holders/links;
5. active longitudinal state;
6. Atlas Expansion / detailed holders / detailed trades / holder PnL;
7. historical research catch-up.

Atlas Expansion cannot consume all persistence/HTTP capacity. Aggregate audit and discovery have separately reserved capacity or a structurally equivalent guarantee.

Queue-full required work must either persist a retry obligation or be provably regenerable from durable canonical evidence. Optional sampled work may be explicitly skipped with a coverage reason.

---

# 22. Capability / Retry / Schema Drift

Provider capability states must distinguish at least:

- available;
- rate-limited;
- unauthorized/forbidden;
- schema-changed;
- malformed;
- transient-unavailable;
- circuit-open;
- stale.

Use stable route + adapter + shape/schema fingerprints, not raw exception strings.

Unchanged deterministic decode/shape failure cannot retry forever.

If Atlas begins requiring prohibited/paid authentication, record `auth_required_or_contract_changed`/equivalent, degrade Atlas coverage, keep Pump/GMGN/local operation healthy and do not bypass the restriction.

---

# 23. Observability

Expose low-cardinality metrics/health for:

### Pump
- route requests/success/failure/latency;
- cache/singleflight;
- audit coverage;
- holder amount/rank/tag/funder parse coverage;
- checkpoint completion;
- PnL batch usage.

### GMGN REST
- cheap-qualified admissions;
- batch size/queue wait/request latency;
- cache/singleflight;
- partial results;
- rate-limit/circuit state.

### GMGN WSS
- connection/reconnect;
- active subscriptions;
- last event age;
- per-channel event counts;
- malformed/schema events.

### Atlas
- qualified cohort denominator;
- Core attempts/decision-time availability/historical catch-up;
- holder returned count/supply coverage;
- link edge counts;
- Expansion admissions and control-sample count;
- intermediary nodes/edges/truncation;
- behavioral labelled/unlabelled coverage;
- protobuf/schema errors;
- HTTP/WSS latency;
- Socket.IO reconnect/active subscriptions/last event age;
- direct-component/private-cluster counts;
- private clustered/largest cluster observed supply;
- hidden/system and other supply;
- checkpoint completion;
- cluster merge/split/material updates;
- cross-token recurrence counts;
- capability degradation.

### Policy/outcomes
- audit/cluster available-before-decision;
- observe/shadow/live pass/reject reason counts;
- counterfactual would-reject outcomes;
- fee semantic incompatibility and insufficient-baseline counts.

Health must explicitly say Atlas degraded/incomplete when Atlas is unavailable; do not silently report complete holder intelligence.

---

# 24. Security / Session Hygiene

Hard requirements:

- no HAR cookies/tokens/device IDs committed;
- no GMGN personal access token or private channels;
- no InsightX paid-key circumvention;
- no copied InsightX browser session or partner/embed credential;
- no CAPTCHA/anti-bot bypass;
- no secret-bearing response-body logs;
- no second Pump/Telegram/SQLite lifecycle owner;
- capital safety unchanged.

Wallet/provider entity labels may be persisted as research evidence, but avoid unbounded high-cardinality logs.

---

# 25. Minimal Operator Presentation

This task is not a Telegram redesign.

Existing alerts may show a compact fresh subset such as holder count, Top-10, dev/sniper/bundler and a concise cluster/fee-integrity state when trustworthy. Do not dump fee components, graph edges, all wallet roles or full cluster membership into Telegram.

Unavailable/partial stays unavailable/partial; never render missing as `0`.

Full evidence belongs in DB/research/operator context surfaces.

---

# 26. Complete Refactor / No Dead or Duplicate Code

Remove/migrate superseded live paths, including as applicable:

- broken Pump holder normalization branches;
- duplicate equivalent Pump fetchers;
- provider Top-10 calculations mislabeled as another provider's metric;
- per-alert GMGN fetch logic;
- duplicate GMGN WSS clients;
- per-token Atlas sockets;
- duplicate Atlas HTTP clients;
- threshold copies embedded separately in alert-family code;
- unused audit/graph tables/models;
- a legacy live concentration source only when exact semantic replacement is proven.

Keep historical readers only when explicitly read-only. Do not leave retired writers “for compatibility.”

---

# 27. Deterministic Verification — Required Before Completion

Use redacted/synthetic fixtures derived from the closed HAR semantics; do not commit session-bearing HAR material.

## Pump parser

Prove:

- aggregate audit fields parse independently;
- detailed holder `amount` survives;
- ordered rank survives;
- dev/sniper/bundler survive;
- `enteredAt` survives with correct epoch/timezone handling;
- fundingSource survives;
- total holders survives;
- missing percentage remains null;
- Pump provider Top-10 stays separate from reconstruction.

## GMGN

Prove:

- cheap-rejected candidate creates zero GMGN work;
- multiple qualified mints microbatch;
- same mint singleflights across families;
- slow/unavailable GMGN fails open without false zero;
- WSS reconnect/resubscribe/TTL works through one socket;
- compact-key adapters retain versioning.

## Fee semantics

Prove:

- Pump and GMGN provider totals persist separately;
- app/protocol/trade/UI fees never enter portable consistency merely because present;
- ambiguous tx/gas field cannot be silently classified as base-only;
- portable sum is unavailable until non-overlap is proven;
- same-window deltas work;
- counter reset/semantic break/venue break are explicit.

## Atlas HTTP/protobuf

Prove:

- holders decode address/amount/percentage/order/tags/entity/cutoff;
- links decode directed multi-asset edges;
- intermediaries decode entities/tags/edges under configured caps;
- behavioral retains labels and unlabelled coverage;
- unknown protobuf fields/enums are diagnosed, not guessed;
- deterministic schema failure becomes bounded degraded state.

## Atlas Socket.IO

Simulate Engine.IO v4 handshake, ping/pong, `subscribe:atlas` ACK, binary `holder:updated`, binary `transfer:new`, reconnect/resubscribe and TTL unsubscribe. Prove one shared socket.

## Atlas cohort / catch-up

Prove an ordinary and suspicious cheap-qualified candidate both receive Atlas Core. Prove late historical catch-up keeps late `available_at`, verifies returned historical state and does not rewrite the live decision.

## Infrastructure suppression

Construct:

- multiple holders linked through a known CEX/router/DEX service;
- multiple holders linked through an unknown/private intermediary;
- a weak one-off direct edge;
- a corroborated private direct/funder path.

Known infrastructure must not union private clusters; weak direct edge remains in direct topology but not private cluster; strong private evidence may union.

## Cluster accounting

Prove:

- singletons are unclustered;
- cluster count/size/supply calculations are deterministic;
- each covered wallet counted once;
- private/hidden/other buckets reconcile covered supply;
- partial holder coverage marks observed cluster supply as lower-bound;
- direct components and private clusters remain separate;
- cluster-adjusted metrics are not provider Top-10 aliases.

## Cluster lineage

Across multiple checkpoints prove deterministic new/merge/split/disappear/supply-change state using exact source snapshots.

## Cross-provider fusion

Pump/GMGN roles can join Atlas cluster members without overwriting provider facts. Missing role remains unknown.

## CALLGRAPH isolation

Audit/Atlas arrival cannot duplicate the effective episode or create signal→alert/shadow/outcome/intent fan-out; current Strategy-V3 hard eligibility stays unchanged by new observational features.

## Outcomes

Freeze exact audit/cluster evidence at decision. Later updates cannot overwrite it. Counterfactual would-reject candidates remain outcome-measured.

## Restart mini-soak

Run the actual application-level lifecycle with stubbed providers:

- start shared Pump/GMGN/Atlas owners;
- admit CALLGRAPH + baseline candidates;
- process aggregate + Core + WSS updates;
- materialize clusters/evaluations;
- persist outcome joins;
- restart process;
- recover durable work/subscriptions;
- prove no duplicate natural identities;
- degrade one provider without killing others;
- clean shutdown.

## Latency benchmark

Compare audit enabled/disabled under local stubs. Prove:

- low-signal candidates pay zero GMGN/Atlas network cost;
- CALLGRAPH first episode/new-callout does not wait for Pump audit/Atlas;
- baseline medium-cost enrichment remains parallel and within existing decision budget.

---

# 28. Static Source Verification

Search final source for and explain any remaining occurrence of:

- direct `gmgn.ai` calls outside one adapter;
- duplicate GMGN WSS constructors;
- private GMGN channel/session identifiers;
- direct new Pump `httpx` client ownership outside shared Pump lifecycle;
- broken Pump amount/rank normalization;
- `or 0` on nullable holder economics;
- unqualified cross-provider `total_fee`;
- incompatible-window fee ratios;
- app/protocol fee used as portable fee primitive;
- `atlas.insightx.network` calls outside one Atlas adapter;
- duplicate Atlas Socket.IO constructors;
- copied Atlas cookie/token/device/embed values;
- holder cluster fields reusing `max_coordinated_cluster_size`;
- Atlas cluster metrics feeding existing Scalping/Fortress capital gates;
- audit/cluster feature → CALLGRAPH action fan-out;
- duplicated audit thresholds across alert-family code.

---

# 29. Migration / Integrity / Quality Gates

Verify:

- next actual migration number after claim-verifying current head;
- fresh DB migration;
- representative existing DB migration;
- no checksum mutation of applied migration;
- `PRAGMA integrity_check` = ok;
- `PRAGMA foreign_key_check` clean;
- natural uniqueness for audit/graph/cluster/evaluation identities;
- historical data preserved;
- indexes support latest/provider/cutoff/outcome/recurrence queries.

Then run repository-appropriate gates across the complete affected surface, e.g.:

```bash
git status --short --untracked-files=all
git diff --stat
git diff --check
poetry run python -m compileall src
poetry run mypy src/
poetry run ruff check src/
poetry run black src/ --check
```

Use the repository's actual test policy; do not claim a gate ran if it did not.

---

# 30. Required Completion Report

The implementing agent must report:

### A. Worktree / commit
starting HEAD, final commit, changed production paths, unrelated work preserved.

### B. Endpoint matrix
for every Pump/GMGN/Atlas route: lifecycle owner, route, adapter/model, persistence target, admission/refresh rule, consumers, capability state.

### C. Normalization repair
exact Pump amount/rank/dev/sniper/bundler/enteredAt/fundingSource handling and null semantics.

### D. CALLGRAPH
Pump scheduling, longitudinal checkpoints, audit/Atlas research feature version, V3 isolation and no action-fanout proof.

### E. Baseline
cheap-gate boundary, GMGN microbatch/cache/singleflight, WSS lifecycle, Atlas Core admission, target alert-family integration and policy modes.

### F. Atlas holder/cluster implementation
Core/Expansion coverage; protobuf version; raw/direct graph; hidden/system policy; private relationship algorithm version; cluster metrics/membership; lineage; WSS; cross-provider intersections; cross-token recurrence; exact vs partial/unverified historical cutoff handling.

### G. Fees
raw→priority/tip/base mapping per provider; overlap semantics; provider totals kept auxiliary; valid interval deltas; fee consistency baseline state.

### H. Outcomes
actual existing outcome owners reused, frozen audit/cluster links, counterfactual would-reject tracking and no fourth generic engine.

### I. Latency
low-signal network-call count, batch/Core latency, decision-time availability and first-path regression evidence.

### J. Safety
no HAR/session credentials, no private channels, no duplicate Pump/Telegram/SQLite owner, capital unchanged.

### K. Verification
exact commands, harness results, migration/integrity results and static-search evidence.

### L. Residuals
only genuine external/provider limitations. Missing production integration is not “future work.”

---

# 31. Final Acceptance Matrix

The task may be declared complete only when every applicable core requirement below is true.

1. Current HEAD/migration/config were claim-verified.
2. `PYTHON_TREE.md` and current code, not stale README assumptions, drove ownership decisions.
3. CALLGRAPH TDD/research/version/action boundaries were read and preserved.
4. Exact producers for all six named baseline alert families were located.
5. Existing lane-specific outcome owners were reused; no fourth generic engine exists.
6. Existing slot-based `max_coordinated_cluster_size` remains semantically unchanged.
7. Existing Scalping/Fortress cabal/concentration capital gates remain unchanged by new research metrics.
8. ScopeDex raw/wallet-adjusted concentration remains distinct from provider/cluster metrics.
9. One shared Pump client owns all new Pump routes.
10. Pump aggregate audit is integrated for fresh CALLGRAPH Pump/PumpSwap tokens.
11. Pump aggregate audit does not block first CALLGRAPH episode/new-callout.
12. Pump holder `amount` survives normalization.
13. Pump provider ordering becomes rank where contract supports it.
14. Pump dev/sniper/bundler flags survive.
15. Pump enteredAt survives with correct time semantics.
16. Pump fundingSource survives with provenance.
17. Missing holder economics remain null, not zero.
18. Pump provider Top-10 remains separate from local reconstruction.
19. Pump market activity is available with explicit windows.
20. Pump longitudinal aggregate checkpoints reuse existing scheduler ownership.
21. Missed Pump latest checkpoints are unavailable, not backdated.
22. New CALLGRAPH audit/cluster features use a new research semantic version if V4 is frozen.
23. New CALLGRAPH fields are optional/observational for current Strategy V3.
24. Audit/Atlas cannot create a second CALLGRAPH action fan-out.
25. One GMGN REST lifecycle exists.
26. GMGN aggregate requests start only after existing cheap baseline admission.
27. Cheap-rejected candidate produces zero GMGN work.
28. GMGN aggregate requests microbatch.
29. Same-mint requests singleflight/cache across products.
30. Slow/unavailable GMGN becomes truthful unavailable, not zero/safe.
31. One multiplexed GMGN WSS exists.
32. Only public token channels are used.
33. GMGN reconnect/resubscribe/TTL lifecycle works.
34. No captured GMGN session/device/access credential is required.
35. Detailed GMGN routes are admission-bounded.
36. Pump and GMGN provider total fees remain distinct auxiliary facts.
37. Priority fee is normalized only under explicit provider semantics.
38. Builder/tip fee is normalized only under explicit provider semantics.
39. Base network fee is normalized only when separable from priority.
40. App/protocol/trade/UI fee is not silently treated as portable trader-cost primitive.
41. Portable fee sum exists only under proven non-overlap and compatible window.
42. No incompatible-window fee/activity ratio exists.
43. Same-window fee deltas are queryable.
44. Counter reset/correction/semantic/venue breaks are explicit.
45. `fee_activity_consistency_v1` can report insufficient baseline/incompatible semantics rather than invent a threshold.
46. Existing on-chain early risk metrics remain active as separate evidence.
47. Central audit policy supports observe/shadow/live modes.
48. Unvalidated new thresholds default observe/shadow.
49. Existing live concentration gate is reused only when semantics exactly match.
50. Candidate audit/cluster evaluation freezes point-in-time evidence.
51. Counterfactual shadow-rejected candidates continue outcome tracking.
52. Later audit/graph updates do not rewrite entry/decision evidence.
53. Young Launchpad consumes available audit/cluster context without serial blocking.
54. Move Confirmed consumes longitudinal audit/cluster context.
55. Mid Reheat consumes historical/current structure.
56. Graduated Moving respects venue/fee semantic breaks.
57. Early Social Catalyst consumes audit risk context asynchronously.
58. Scope Gainer consumes active/cached audit/cluster context.
59. One shared Atlas HTTP/protobuf lifecycle exists.
60. One shared Atlas Socket.IO lifecycle exists.
61. Atlas Core runs for the broad cheap-qualified research cohort, not suspicious tokens only.
62. CALLGRAPH schedules Atlas Core for every canonical fresh-live research episode without blocking first path.
63. Baseline Atlas Core starts only after cheap admission.
64. GMGN red flag is not required before Atlas Core admission.
65. Atlas `/tokens/holders` preserves address/amount/percentage/order/tags/entity/cutoff.
66. Atlas `/tokens/links` preserves directed multi-asset edges.
67. Atlas `/proxies/intermediaries` preserves entities/tags/edges under caps.
68. Atlas `/proxies/behavioral` preserves labelled and unlabelled coverage.
69. Unknown protobuf fields/enums are retained/diagnosed rather than guessed.
70. Deterministic Atlas schema failure is bounded/degraded, not infinite retry.
71. Atlas historical requests persist requested cutoff plus provider-returned cutoff/indexing state.
72. A historical request parameter alone is not assumed to prove exact historical reconstruction.
73. Late historical Atlas evidence cannot modify original live decision.
74. Atlas historical catch-up is durable and separately lower priority.
75. Atlas longitudinal checkpoints reuse existing scheduling/outcome lifecycle.
76. Checkpoints distinguish live, historical, partial/truncated and unavailable.
77. Atlas Socket.IO is implemented as Engine.IO v4/Socket.IO, not raw JSON WS.
78. `subscribe:atlas` is idempotent and reason/TTL owned.
79. `holder:updated` and `transfer:new` are typed/versioned/idempotent.
80. WSS reconnect/resubscribe/stale detection works.
81. Full graph is not rewritten for every WSS event.
82. Direct holder graph and intermediary-expanded graph remain separately inspectable.
83. Known exchange/DEX/router/bridge/launchpad/system infrastructure is typed separately.
84. Common infrastructure cannot bridge private clusters by itself.
85. The DegenScope cluster algorithm is explicitly versioned and not described as proprietary InsightX parity.
86. `atlas_direct_component_v1` exists as descriptive topology.
87. `atlas_private_relationship_cluster_v1` or equivalent conservative private-cluster product exists.
88. A weak uncorroborated direct link alone does not create a private cluster.
89. Shared private funder/private intermediary/corroborated strong paths can create a cluster under explicit rules.
90. Behavioral tag alone never unions wallets.
91. Private cluster contains at least two eligible non-hidden covered holders; singleton is unclustered.
92. Hidden/system supply is separate from private clustered supply.
93. Other/unclustered supply is preserved.
94. Each covered holder contributes to exactly one private/hidden/other bucket.
95. Covered-supply reconciliation is tested.
96. Partial top-N coverage makes clustered supply an observed lower bound, not exhaustive claim.
97. Cluster snapshot stores algorithm/hidden-policy/coverage/source versions.
98. Cluster member wallet/rank/percentage/tags/evidence is queryable.
99. Private cluster count is queryable.
100. Cluster count above a supply threshold is queryable.
101. Total observed private clustered supply is queryable.
102. Largest/top3/top5 private cluster supply is queryable.
103. Wallets-per-cluster and cluster-size distribution are queryable.
104. Hidden/system and known-infrastructure-mediated supply are queryable.
105. Cluster-adjusted concentration/independence-compression metrics are separately versioned from provider Top-10.
106. Cluster count alone is not hardcoded as monotonic adverse score.
107. Creator/dev cluster intersections are queryable when identity exists.
108. Sniper/bundler/bot cluster intersections are queryable when provider evidence exists.
109. CALLGRAPH caller-wallet cluster context is queryable when wallet identity exists.
110. Pump funding evidence can contribute shared-funder relationships without asserting same owner.
111. CEX funding is contextual, not proof of common ownership.
112. Cross-token recurring wallet/funder/intermediary/component features are cutoff-safe.
113. Future token appearances cannot leak into earlier recurrence features.
114. Cluster lineage handles new/merge/split/disappear/membership/supply changes.
115. Atlas Expansion includes deterministic ordinary controls when full-cohort Expansion is not affordable.
116. Atlas Expansion cannot starve Core/aggregate/discovery work.
117. Deep GMGN/Pump holder-PnL work cannot starve aggregate audit.
118. Provider queues have bounded capacity/retry semantics.
119. Required durable work is retried or provably regenerable; optional skips are explicit.
120. Atlas capability can degrade without killing Pump/GMGN/bot runtime.
121. Atlas degraded health is visible and never reported as complete holder intelligence.
122. No paid InsightX API key/session/embed impersonation/anti-bot bypass is used.
123. Existing launch entity graph/social coordination/catalyst cluster models are not overloaded with holder-cluster semantics.
124. If canonical graph infrastructure is extended, holder graph contracts remain explicitly isolated/versioned.
125. Audit/cluster data has real consumers beyond Telegram.
126. Telegram receives only compact high-value fresh context.
127. Missing/partial audit never renders as zero.
128. Audit/cluster policy evaluation is persisted at the decision cutoff.
129. Outcome rows link exact frozen audit/cluster evidence rather than latest.
130. ROI/win-rate analysis can segment by provider Top-10 and holder breadth.
131. ROI/win-rate analysis can segment by role rates.
132. ROI/win-rate analysis can segment by private cluster count/supply/largest cluster.
133. ROI/win-rate analysis can segment by cluster composition/intersections.
134. ROI/win-rate analysis can segment by cluster trajectory.
135. ROI/win-rate analysis can segment by fee component/consistency state.
136. Outcome analysis distinguishes Atlas unavailable/not-admitted/partial/live/historical states.
137. Provider capability state is queryable as a covariate.
138. No per-alert GMGN client/fetch duplication remains.
139. No per-token GMGN socket remains.
140. No duplicate Atlas HTTP owner remains.
141. No duplicate Atlas Socket.IO owner remains.
142. No second Pump client remains.
143. No fourth generic simulation/outcome engine remains.
144. No duplicate live concentration authority remains unless deliberately semantically distinct.
145. No unqualified cross-provider total-fee authority exists.
146. No false-zero holder economics exists.
147. No provider `latest` result is backdated into historical evidence.
148. No captured HAR/session credential is committed/logged.
149. Application LifecycleManager starts/stops all new shared owners.
150. Shutdown leaves unfinished durable work retryable.
151. Restart restores durable work/subscription reasons without duplicate natural identities.
152. Provider degradation is isolated.
153. Aggregate/Core/live work has priority over deep historical research.
154. CALLGRAPH first episode/new-callout latency does not wait on optional audit/Atlas.
155. Baseline cheap-rejected candidate pays zero GMGN/Atlas network cost.
156. Baseline GMGN/Atlas medium-cost work runs concurrently within existing decision budget.
157. Audit-induced latency metrics exist.
158. Migration uses the next actual version and does not rewrite checksummed applied files.
159. Fresh DB migration passes.
160. Representative existing DB migration passes.
161. SQLite integrity check passes.
162. Foreign-key check passes.
163. Graph/cluster/evaluation uniqueness/cardinality assertions pass.
164. Static search proves no prohibited credential/private-channel artifacts.
165. Static search proves no audit/cluster→CALLGRAPH parallel action fan-out.
166. Static search proves Atlas holder clusters are not wired into existing slot-cabal capital fields.
167. Deterministic parser/batching/WSS/Socket.IO tests pass.
168. Infrastructure suppression and cluster accounting tests pass.
169. Historical catch-up leakage tests pass.
170. Counterfactual outcome linkage tests pass.
171. Application-level restart mini-soak passes.
172. Repository quality gates pass or unrelated pre-existing failures are precisely documented.
173. Final completion report maps every acceptance item to final source seam and verification evidence; any failed core item means the task is incomplete.

---

# 32. Final Design Principle

This task is **not** “add Holders / Top10 / Dev / Snipers / Bundlers / Fees to Telegram.”

It creates a first-class, point-in-time, latency-aware holder/audit/fee/relationship intelligence layer.

The target lifecycle is:

```text
cheap discovery stays cheap
        ↓
qualified token gets fast scalar audit + broad Atlas Core
        ↓
provider semantics remain distinct and truthful
        ↓
holder relationships become inspectable versioned clusters
        ↓
observe/shadow policies evaluate without arbitrary promotion
        ↓
accepted AND would-reject candidates keep outcomes
        ↓
longitudinal holder/cluster/fee changes join ROI/win-rate
        ↓
future thresholds are promoted from measured evidence
        ↓
only a few operator-useful facts reach Telegram
```

For CALLGRAPH, Pump provides the lowest-latency scalar audit and Atlas provides broad structural evidence without changing current Strategy-V3/V4 hard eligibility in place.

For baseline DegenScope, GMGN supplies efficient post-cheap-gate scalar audit/live state while Atlas provides the harder relationship questions: how many apparently separate holders collapse into strong private relationship groups; what supply those groups control; which links are merely exchanges/DEXes/routers/system infrastructure; which groups include creator/dev/sniper/bundler/caller wallets; and how those groups form, merge, split, accumulate and distribute over time.

Fee research prioritizes priority fee, builder/tip and separable base network transaction cost, with explicit overlap/window semantics. App/protocol-specific charges remain auxiliary evidence.

Implement the full lifecycle now. Do not leave another agent to discover that data was fetched successfully but never actually influenced evaluation, research, longitudinal tracking or outcome analysis.
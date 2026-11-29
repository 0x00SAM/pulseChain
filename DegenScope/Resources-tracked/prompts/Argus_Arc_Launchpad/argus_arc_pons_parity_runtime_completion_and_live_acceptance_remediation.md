# ARGUS_ARC — COMPLETE DONOR-FIRST PONS 1:1 RECONSTRUCTION, RUNTIME CLOSURE, AND PRE-DEPLOYMENT ACCEPTANCE

## 1. Task Metadata

- **Repository:** `DegenScope-V2-Production`
- **Starting HEAD audited for this task:** `0721a95609793c2f9775f836c9875af701dd53d9`
- **Production implementation under remediation:** the Argus_Arc implementation landed in and after `f46b63d9cb7f608a89722c1f238943533e58e435`
- **Authoritative parent contract:** `Resources-tracked/prompts/Argus_Arc_Launchpad/argus_arc_pons_1to1_production_port_and_prelaunch_discovery_tdd.md`
- **Repository implementation rules:** `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/project-rules-and-memories.md`, `Resources-tracked/prompts/prompt_structure.md`
- **Task type:** cross-cutting P0 production implementation closure; use the prompt-pack depth/no-flesh-loss rules even though this is delivered as one implementation contract
- **Behavioral/runtime donor:** the complete current reachable and intentionally gated Pons product in this repository
- **Protocol authority:** the parent TDD plus the accepted Arc/Argus S1-S10 evidence and checked-in Argus ABI/registry corpus
- **Done when:** every parent §14-§62 responsibility is closed against its donor analogue, every current Argus divergence is either removed or evidence-justified, all runtime/recovery/regression gates pass, and the authorized bounded live canaries prove the real buy→position→restart/recovery→exit and manual-trading paths so the owner can proceed to production deployment.

This task supersedes the short remediation summary previously stored at this path. The short prompt was not sufficient as a closed implementation contract.

## 1.1 Current owner correction — live-only launch intake (2026-09-23)

The current owner has explicitly corrected the historical-replay scope. This decision supersedes conflicting instructions below that require deployment-block Portal #7 reconstruction, Portal #1–#6 catalogs, historical catalog/indexer workers, a cold-start Portal-log fallback, or global creator-history readiness before fresh Portal #7 entry. Match Pons' live listener lifecycle: capture the current safe head at process startup, begin at the next block, advance the durable cursor beyond downtime, and do not replay downtime launches as fresh alerts or entries. WSS wakes live intake; canonical HTTP log reads confirm/catch up only blocks since this process boundary.

Creator graph bootstrap and prior-launch counts use only the local SQLite ledger. Remove provider-backed startup re-evaluation of old launches and all Arc-only historical Portal scans/readiness gates. Keep live-launch quality/provenance/route/fee/custody/buy-safety checks. Arm global creator-sale observation from each durably persisted live launch, not from catalog rows. Restore owned-position watchers and perform position-scoped catch-up as required for existing positions. Preserve historical manual routing only as an explicit on-demand operation through exact token identity, originating Portal, ABI/route, and S10 support.

### 1.2 Current owner correction — clean-slate Argus schema (2026-09-23)

The owner has deleted local database files and explicitly rejects compatibility with the discarded Arc historical-catalog schema. Remove the obsolete Arc creator-history bootstrap, history expected-token, and Portal catalog DDL from both canonical `schema.sql` and fresh-install migrations. The Argus-only migration definitions may be rewritten/renamed for this clean local development schema; do not claim upgrade compatibility with a pre-refactor Argus database. Recreate only the local development database before runtime verification. Keep shared Pons and non-Argus historical migration files unchanged, retain the common ordered/checksummed migration mechanism, and do not delete shared product tables or data. This clean-slate directive supersedes generic instructions below to keep those specific obsolete Arc definitions immutable or rehearse an upgrade from the discarded Arc schema.

## 2. Authority and Non-Negotiable Donor-First Rule

The parent TDD is not background reading. It is the governing product contract. Re-read §§2.1, 7.8-7.9, 7A, 13, 14-62, 63-67, 71-76 before editing production code.

The implementation method is binding:

1. Start from the current Pons producer/consumer/lifecycle for each product responsibility.
2. Reuse shared DegenScope infrastructure unchanged when it is truly chain/product neutral.
3. Copy/adapt Pons product-owned behavior into `Argus_Arc` ownership when direct Pons runtime dependency would couple product state/config.
4. Replace only the protocol seam: Arc chain identity, Portal/TaxHook/QuoteRegistry/PoolManager/Quoter/UniversalRouter/Permit2 mechanics, quote/native-USDC domains, historical Portal generation and proven Arc provider behavior.
5. Preserve donor control flow, lifecycle boundaries, failure classification, retries, cancellation, idempotency, persistence sequencing, operator command split, alert delivery integration, recovery, telemetry, shutdown and rollback unless the parent TDD defines a stronger Argus hardening.
6. A bespoke Argus implementation is **not** accepted merely because it exists, compiles, has tests, or appears reasonable. If it does not map cleanly to the donor responsibility, refactor/replace it.
7. Every material divergence from Pons must be recorded in `playground/out/argus_arc_pons_port/parity_ledger.json` with donor path/symbol, Argus disposition, reason, evidence class and verification selector.
8. `NOT_APPLICABLE_PROTOCOL_SPECIFIC` applies only to the donor mechanism. The product responsibility still needs an Argus implementation unless the parent explicitly makes the entire responsibility N/A.
9. Do not invent a “cleaner” architecture in place of battle-tested donor behavior. New abstractions are permitted only where the current donor/shared seam cannot safely represent Arc semantics.
10. Do not preserve AI-generated structure from `f46...` merely to minimize diff size. Minimize **new architecture**, not remediation coverage.

### Required responsibility decomposition

The parent §13 ownership model is binding. Current `discovery.py`, `quality.py`, `finance.py` and `argus_arc_exit_worker.py` may remain orchestration/facade seams, but they must not continue to hide multiple battle-tested Pons responsibilities behind one bespoke implementation.

Where the responsibility is currently collapsed, restore explicit Argus-owned counterparts/adapters for the donor concepts, including as required:

- launch-filter/admission orchestration;
- creator supply/dev-buy gate;
- creator graph/risk state;
- buy safety/circuit breaker;
- market/bond/route-state resolver;
- allowance/quote/execution adapter boundary;
- post-fill orchestration;
- owned-position dump/creator watch;
- exit supervision/strategy coordination;
- manual trader;
- ledger/position lifecycle adapters;
- alert models/build/formatter.

These are product responsibility seams, not permission to create duplicate stores, queues, RPC stacks, senders or nonce authorities.

## 3. Current Verified Diagnosis

| ID | Evidence | Verified current state at `0721a956...` | Binding remediation consequence |
| --- | --- | --- | --- |
| D01 | CODE + OWNER | Parent §2.1 says Pons is the product/runtime donor and default implementation is reuse/copy-adapt/extend; current Argus implementation instead concentrates substantial behavior in bespoke `discovery.py`, `quality.py`, `finance.py` and `argus_arc_exit_worker.py`. | Re-crosswalk every responsibility to the donor and restore donor-shaped control/lifecycle boundaries. |
| D02 | CODE | `argus_arc_chain/runtime.py` starts discovery, history catalog, one polling exit worker, global creator watcher, first-buyer watcher, entry worker, operator worker, balance reconciler and alert worker; it has no Pons-equivalent buy-safety/EOA watchdog or explicit post-fill/dump-watch/exit-supervisor lifecycle. | Rebuild runtime composition around the missing donor responsibilities. |
| D03 | CODE | `quality.py` reimplements a subset of `pons/launch_filter.py` behavior. It reuses ticker/social helpers and a Pons provenance resolver, but lacks the donor recent-launch cold-start fallback and approval-syndicate path and substitutes other policy. | Make the Argus launch filter a donor-first adapter, not a parallel policy engine. |
| D04 | CODE | `ArgusArcRepository.prior_creator_launch_count()` hardcodes a 30-day lookback; current Pons policy uses configurable `max_prior_launch_recency_s` default 86400s plus a bounded on-chain fallback when stored creator history is absent. | Restore semantically equivalent recency policy and cold-start behavior using Arc evidence. |
| D05 | CODE | Argus has quote spend limits, native-USDC18 reserve checks and max concurrent positions but no Pons-equivalent reserve-failure breaker, pause/recovery logic or periodic EOA low-balance watchdog. | Port `pons/buy_safety.py` + runtime watchdog semantics to Arc units. |
| D06 | CODE | `ArgusArcCreatorWatch` is the global all-launch creator-risk watcher and correctly observes Transfer/Approval plus exact market-sell evidence; `ArgusArcExitWorker._observe_creator_sell()` is a separate, narrower polling check for owned positions. | Preserve the global watcher, but add the missing donor-equivalent low-latency owned-position dump/approval watcher with catch-up and first-wins exit integration. |
| D07 | CODE | `ArgusArcHistoricalPortalResolver` knows Portal #1-#7 and v3/v4, but `finance.py` and `operator.py` do not use it for historical/manual trade route authority; current refresh paths are Portal #7-specific. | Wire exact historical lineage/route resolution into manual/historical operations while keeping automated current entry Portal #7 only. |
| D08 | CODE | Current quote state is spread across `route_readiness=verified/read_only/unverified` and `quote_route_mode=direct_payout/registry_conversion/unresolved`. | Implement the parent §32 four-state support contract so unsupported route is not conflated with unavailable/conflicting state. |
| D09 | CODE + ARTIFACT | First-buyer collection is substantial, but `argus_arc_positions.bundle_classification` is inserted as `unknown` and no writer was found; S9 remained incomplete for the legacy tip/gas heuristic. | Keep first buyers mandatory; do not fabricate bundle scores; close S9 explicitly and only enable Arc-validated syndicate evidence. |
| D10 | CODE | Portal `DevBuy` rows are persisted but `quality.py` deliberately treats them as non-authorizing observations. | Close parent §30 explicitly: use exact DevBuy evidence and S4 valuation where proven; unknown remains unknown. |
| D11 | CODE | Current finance journal, chain-qualified nonce ownership, `broadcast_forbidden` isolation, owner-scoped positions, receipt settlement and recovery are materially stronger than many other Argus areas. | Preserve these hardenings, but integrate them behind donor-shaped entry/manual/post-fill/exit control flow rather than rewriting the journal. |
| D12 | CODE | Argus migrations provide launch/first-buyer/provenance/creator-graph/risk/position/finance/command/hold/exit/delivery/reconciliation state; historical Portal catalog DDL was Arc-only and is removed under the clean-slate owner correction. | Reuse only semantically valid tables. Fresh local schema/reopen/checksum proof; no upgrade claim for a pre-refactor Argus database. |
| D13 | CODE + ARTIFACT | Historical catalog RPC fallback is sequential after indexer failure and the retained transcript ends before the intended bounded-concurrent fallback was landed. | Complete bounded concurrent range fetch with ordered contiguous checkpoint commit. |
| D14 | CODE + ARTIFACT | Argus WSS is a wake-up for one HTTP-authoritative scanner; earlier live work exposed stale cursor/duplicate scanner defects before later fixes. | Keep one fact owner, prove hot current discovery is not blocked by history, and only add a bounded WSS block/log hint if final latency proof still fails. |
| D15 | CODE | Current active triggers include an extra `ARGUS_ARC_FIRST_BUYERS` family although parent §50 defines an exact six-family Pons crosswalk. | Remove the seventh active family; first buyers enrich launch output. |
| D16 | CODE | Argus alert presentation is inline in `alert_router.py` rather than Pons-shaped models/build/formatter modules; current UX differs materially from the donor. | Replace presentation layer with Argus counterparts to Pons alert modules while preserving Arc delivery persistence. |
| D17 | CODE | Non-TP exits fall into `ARGUS_ARC_EXIT_SL` and the current formatter labels that as fixed “Stop Loss” despite actual reasons such as trailing/max-hold/creator/Force Sell. | Keep compatibility family only; render the authoritative operation/exit reason and do not invent a fixed SL strategy. |
| D18 | CODE | Argus can coerce unresolved creator prior-launch state to displayed zero. | Preserve unknown as unknown across history/provenance/first-buyer/quality presentation and admission. |
| D19 | CODE | Current Argus HOLD is applied later by the worker, suppresses entry as well as exits, defaults 900s and lacks expired-row pruning; Pons installs immediate exit suppression, defaults 3600s and prunes. | Restore donor HOLD semantics and lifecycle. |
| D20 | CODE | Pons has 30s Force Sell cooldown, 5s per-token/per-user manual cooldown and 50/75/100 Sell presets; Argus does not consume equivalent cooldowns and exposes 50/100. | Restore protocol-independent operator parity while preserving Arc $5/$10/$20 USDC buy presets. |
| D21 | CODE | Pons gives exit/creator/execution alerts a priority lane; current Argus has one FIFO cursor and `PersistenceStore.claim_event()` recognizes only one Argus consumer. | Add exact normal/critical Argus consumer ownership using shared worker/transport and transactional trigger filtering. |
| D22 | CODE | Current finance/operator paths can emit mismatched or duplicate TRADE/EXIT/EXECUTION results for one command/business transition. | Centralize result-family ownership and ensure one primary terminal event producer per business transition. |
| D23 | CODE | Live manual config can admit incomplete key mappings and does not reject all same-chain owner collisions at config/preflight. | Enforce every configured user key, Pons-owner public-EOA attestation, distinct users, and separation from automated EOA. |
| D24 | CODE + ARTIFACT | The final live run reached alerts but made zero financial attempts/positions; no real DegenScope buy→position→restart/recovery→sell acceptance completed. | Source/tests cannot close this task; bounded Gate G canaries are mandatory once technical gates pass. |
| D25 | REPO RULE | `AGENTS.md` and `prompt_structure.md` explicitly prohibit compacting away task-specific production responsibilities. | This task must be executed as a full closure contract, not summarized back into a short plan. |

## 4. Mandatory Pons→Argus Responsibility Crosswalk

The implementing agent must update `parity_ledger.json` before production edits and again after implementation. Every row below must resolve to `SHARED_UNCHANGED`, `ARGUS_ADAPTER`, `ARGUS_REPLACEMENT`, `NOT_APPLICABLE_PROTOCOL_SPECIFIC` or `DEAD_WITH_EVIDENCE`. No row may remain “already implemented” without exact source and regression proof.

| Parent | Responsibility | Battle-tested donor/pattern | Current/target Argus owner | Required disposition |
| ---: | --- | --- | --- | --- |
| 14 | canonical Arc token identity | `contracts/identity.py` | same shared identity seam | verify/preserve; repair any raw-address authority |
| 15 | cross-process config merge | `core/config.py::load_config` Pons overlay loading | `core/config.py` + `config/argus_arc/*` | verify/preserve and include all new parity config |
| 16 | typed product config | current Pons config classes/overlays | `ArgusArcConfig` tree | extend missing donor responsibilities; safe defaults |
| 17 | protocol ABI corpus | `pons/v2_protocol.py` + data assets | `argus_arc_chain/protocol.py` + checked-in ABIs | verify exact provenance/checksums; no runtime donor repo dependency |
| 18 | value domains | Pons raw integer amount boundaries | `argus_arc_chain/units.py` + finance/quote | preserve exact Arc USDC18/USDC6/arbitrary quote domains |
| 19 | RPC/provider ownership | `pons/rpc_client.py` | `argus_arc_chain/rpc.py` | preserve strong Arc capability routing; close fallback/backpressure gaps |
| 20 | startup preflight | `pons/v2_identity.py` + Pons runtime gates | discovery/runtime preflight | expand to complete effective-config/protocol/custody readiness |
| 21 | pending discovery | Pons staged early discovery | Argus pending seam | remain disabled while S2 unaccepted |
| 22 | confirmed discovery | `pons_listener.py` / `pons_v2_listener.py` | `discovery.py` + `argus_arc_confirmed_listener.py` | restore donor liveness/catch-up/order semantics with Arc fact authority |
| 23 | prediction reconciliation | Pons V2 receipt/factory identity verification | Argus prediction/reconciliation seam | keep gated with S2; do not let missing pending affect confirmed path |
| 24 | schema parity | Pons canonical schema/repositories | current Arc migrations + canonical schema | semantic field crosswalk; remove obsolete Portal history/catalog DDL and prove clean creation/reopen/checksum |
| 25 | shared token identity persistence | Pons token-row helpers + `PersistenceStore` | `ArgusArcRepository.persist_launch()` | prove chain-safe token/identity integration |
| 26 | launch-quality orchestration | `pons/launch_filter.py::PonsLaunchFilterEngine` | Argus launch-filter/quality seam | **rebuild donor-first**; current `quality.py` is not sufficient authority |
| 27 | social/fingerprint/ticker | `pons/social_links.py`, `launch_fingerprint.py`, `ticker_gate.py` | Argus launch filter | reuse/copy-adapt exact policy, TTL and comparison semantics |
| 28 | provenance | `pons/blockscout_pool.py` + `pons/deployer_provenance.py` | `ArgusArcBlockscoutClient` | preserve existing donor resolver reuse; close any config/evidence gaps |
| 29 | creator graph/global exit intelligence | `pons/creator_graph.py` + `pons_creator_exit_watcher.py` | Argus creator graph tables + `ArgusArcCreatorWatch` | restore graph lifecycle/transition parity and keep global watch distinct |
| 30 | creator supply/dev buy | `pons/creator_supply_gate.py` | Argus supply/dev-buy adapter | rebuild from exact Arc supply + Portal DevBuy/S4 valuation |
| 31 | market/bond state | `pons/phase.py` fail-closed state resolution | new/extracted Argus market-state resolver over Portal/TaxHook/PoolKey | separate protocol-state authority from generic discovery |
| 32 | quote support policy | parent TDD §32 + Pons fail-closed routing | typed Argus quote-support state | implement exact four-state contract |
| 33 | quote/allowance/router | `pons/allowance.py` + `pons_v2_quote.py` + V2 executor | `argus_arc_quote.py` + `argus_arc_executor.py` | preserve proven Arc route bytes; adapt donor allowance lifecycle |
| 34 | financial lifecycle | donor nonce/broadcast/recovery principles + parent hardening | `argus_arc_chain/finance.py` | preserve journal hardening and integrate all callers through it |
| 35 | nonce ownership | `V2NonceOwner` + manual trader | Argus finance journal/nonce state | preserve chain+EOA ownership and unresolved-attempt exclusion |
| 36 | fee/simulation safety | Pons pre-sign refresh/force-sell safety | Argus RPC/finance/executor | preserve consensus, no-sign dry-run, signed-no-broadcast isolation |
| 37 | automated entry | `pons_v2_executor.py` + Pons launch admission flow | `ArgusArcEntryWorker` + executor | rebuild orchestration around donor filter/buy-safety/post-fill |
| 38 | buy safety/EOA watchdog | `pons/buy_safety.py` + `pons/runtime.py::_eoa_balance_watchdog` | new Argus buy-safety owner + runtime watchdog | **missing: implement** |
| 39 | receipt settlement | Pons V2 receipt settlement | `ArgusArcFinanceService._settle_confirmed_receipt` | preserve only after full donor/Arc receipt accounting proof |
| 40 | post-fill ordering | `pons_v2_post_fill.py::PonsV2PostFillOrchestrator` | new `trading/argus_arc_post_fill.py` or equivalent explicit owner | **missing explicit owner: implement** |
| 41 | first buyers/bundle | Pons bundle profilers + ledger | `ArgusArcFirstBuyerWatcher` | preserve deterministic buyer indexing; close S9; no fake bundles |
| 42 | owned-position dump watch | `pons_dump_watch.py` + `pons_v2_watch.py` | new `trading/argus_arc_dump_watch.py`/adapter | **current polling creator check insufficient: implement** |
| 43 | exit strategy/supervision | `pons_strategy.py::PonsExitEngine` + `PonsV2ExitSupervisor` + exit price feed | Argus exit supervisor/strategy over current exit tracking | refactor current monolithic polling exit worker to donor-shaped supervision |
| 44 | HOLD | Pons operator hold persistence + strategy checks | Argus command/hold tables | repair immediate suppression, exit-only meaning, expiry/prune/Force Sell |
| 45 | Force Sell | Pons callback→command→supervisor path | Argus callback/operator/finance/exit coordinator | repair family/cooldown/HOLD/first-wins behavior |
| 46 | manual trader | `pons_v2_manual.py::PonsV2ManualTrader` | new/extracted Argus manual trader using finance journal | restore per-user locks/cooldown/route/nonce/recovery semantics |
| 47 | keyboard | `build_pons_alert_keyboard()` | Argus formatter | rebuild donor-shaped Arc keyboard |
| 48 | callback routing | Pons callback handlers | shared `telegram/callback_handlers.py` | preserve API-producer/runtime-consumer split and Arc callback identity |
| 49 | durable command bus | `pons/operator_commands.py` | `argus_arc_chain/operator.py` | preserve durable claim/reclaim; repair HOLD/cooldown/result ownership |
| 50 | six trigger families | `pons_enqueue.py::PONS_ALERT_TRIGGERS` | Argus constants/config | exactly six; remove standalone first-buyer family |
| 51 | shared delivery integration | Pons paths in `alerting/worker.py` / `alert_router.py` | Argus normal+critical consumer | shared transport, exact positive trigger ownership |
| 52 | alert views/messages | Pons alert models/build/formatter | new Argus alert modules | rebuild presentation from donor, Arc-native fields |
| 53 | first-fill pinning | Pons router branch interpreted with F19/F69 | Argus delivery state | confirmed automated first fill only; durable/idempotent |
| 54 | alert enrichment | `pons_alert_build.py` + router hydration | Argus alert builder/repository | durable launch snapshot + bounded enrichment |
| 55 | ledger | `pons/repository.py` + `ledger_bridge.py` | Argus repository/tables | verify complete creator/first-buyer/trade/exit/outcome parity |
| 56 | position restore/reconcile | `PonsExitRepository` + `position_lifecycle.py` + V2 supervisor restoration | Argus positions + balance reconciler + exit supervisor | preserve/rebuild startup and periodic reconciliation |
| 57 | historical routing | parent historical registry + Pons manual route discipline | `historical.py` + manual trader/route resolver | **wire into manual/historical execution** |
| 58 | metrics | `pons_metrics.py` + shared metrics | Argus runtime metrics | complete operational dimensions, low-cardinality only |
| 59 | isolated runtime | `run_pons_runtime` / `_run_pons_v2_runtime` | `run_argus_arc_runtime` | rebuild lifecycle graph with all donor responsibilities |
| 60 | deploy/monitor/recovery tooling | Pons tracked scripts/runbook | Argus scripts/systemd/ops | complete parity incl journal/position/creator repair/force-sell |
| 61 | operator runbook | Pons operator runbook | `Resources-tracked/deploy/Argus_Arc_Runbook.md` | rewrite to final runtime/evidence/recovery contract |
| 62 | stale donor assumption cleanup | parent exhaustive list | all Argus paths/config/docs | final zero-tolerance search |

## 5. Implementation Architecture: What to Keep, What to Replace

### 5.1 Preserve proven Arc protocol/finance hardening

Do not throw away correct Arc-specific work merely because `f46...` was structurally poor. Preserve and regression-lock where verified:

- canonical `arc`/5042 identity;
- checked-in Portal/TaxHook/QuoteRegistry/PoolManager/StateView/Quoter/Router/Permit2 ABI identity;
- Arc provider capability probing, per-workload routing, pending nonce consensus and fee quote consensus;
- exact USDC6 / native-USDC18 / arbitrary quote raw-unit separation;
- corrected v4 swapper-perspective sign semantics;
- exact Arc Universal Router v4 action order established by S5;
- Argus financial journal, `broadcast_forbidden`, expected transaction hash/signed-envelope persistence, same-envelope recovery and chain+EOA nonce uniqueness;
- owner-scoped positions and durable `open -> closing` first-wins reservation;
- receipt-backed trade settlement, integer basis allocation, business reconciliation and balance reconciliation;
- exact historical Portal registry/ABI identities already pinned in `historical.py`;
- Argus-specific delivery persistence keyed by chain-safe identity/destination/message/action.

These components are infrastructure/hardening underneath the donor product flow. They do not excuse missing donor lifecycle owners above them.

### 5.2 Refactor bespoke Arc monoliths into donor-shaped responsibility owners

Do not keep policy and lifecycle logic in one module merely to avoid moving code.

- `quality.py` may remain a facade but launch admission must be structured like `PonsLaunchFilterEngine` and its helpers.
- `finance.py` remains the journal/settlement authority, not the launch filter, manual trader, post-fill orchestrator, exit supervisor or Telegram result-policy owner.
- `discovery.py` remains protocol reconstruction/current-state authority, not the long-term home for market policy, manual historical routing or all launch quality.
- `argus_arc_exit_worker.py` must not remain the sole owner of pricing, strategy ladder, creator/dump detection, HOLD and first-wins exit coordination. Split/organize those responsibilities along the Pons exit supervisor/strategy/dump-watch patterns.
- `operator.py` owns durable command consumption, not manual trading protocol mechanics or duplicated finance result policy.
- `alert_router.py` owns routing/delivery orchestration, not Argus product message construction.

After extraction, remove dead duplicate branches. Do not leave old and new implementations both reachable.

### 5.3 Required Change 0 — Close Foundational Parent §§14–25 Before Higher-Layer Refactors

The following parent responsibilities are prerequisites, not matrix-only bookkeeping. Reverify and repair them before treating any downstream Pons port as executable.

#### 0.1 Canonical Arc identity — parent §14

- Preserve canonical chain alias `arc` ↔ numeric chain `5042`, validated EVM addresses, `TokenIdentity.from_address("arc", ...)`, and `identity_key` as chain-safe durable identity/dedupe/FK authority.
- Keep `normalized_address` as the real `0x...` address for RPC, calldata, PoolKeys, explorer links and any legacy address-shaped field.
- Audit every Argus-touched token row, FK, lookup, callback, HOLD, Force Sell, position, alert and financial join. Identical raw EVM addresses on Robinhood 4663 and Arc 5042 must never alias or overwrite each other.
- Compact `aa:*` callbacks reconstruct `TokenIdentity` before any business lookup; never fall through to a raw-address/Solana lookup.
- Do not globally denylist every quote asset merely because it is an Argus quote; apply shared denylist semantics only where that consumer actually requires them.

**Pattern reference:** `src/degenscope_v2/contracts/identity.py` and the current Pons/Robinhood EVM identity callers.

#### 0.2 Cross-process configuration — parent §§15–16

- Preserve automatic loading of `config/argus_arc/argus_arc.yaml` and `config/argus_arc/operator.yaml` through the same `load_config()` precedence model that makes Pons operator/manual settings visible to both API/callback and isolated bot processes.
- The API/callback process must not need the bot overlay merely to decode/authorize Argus callbacks.
- Keep one typed `argus_arc` Pydantic domain with product-specific `ArgusArc...` classes; never reuse Scope/RAVN `ArgusDeliveryBudget*` as launchpad product ownership.
- Config must cover chain, providers, protocol identity, confirmed/pending discovery, launch quality, live provenance, local creator-ledger policy, buy safety, trading, manual trading, operator controls, exits, first-buyer/bundle policy, ledger/reconciliation and alerts. Do not configure or start a Portal historical catalog/indexer lane.
- Automated signing continues to source `${TRADING_PRIVATE_KEY:}` per owner F100. Manual owner signing uses product-owned `ARGUS_ARC_MANUAL_KEY` per F101; do not point tracked Argus config directly at `PONS_MANUAL_KEY_*`.
- Preserve non-capital-moving tracked defaults. Pons ETH/WETH amounts are not Arc numeric defaults. Protocol-independent percentages/timers may match the current donor only when the parent/owner contract says so.
- Update typed defaults, validators, static YAML, effective-config attestation and runbook together; no competing aliases.

**Pattern reference:** `src/degenscope_v2/core/config.py::load_config`, current Pons config classes, `config/pons/pons.yaml`, and `config/pons/operator.yaml`.

#### 0.3 ABI/protocol artifact authority — parent §17

- DegenScope must remain self-contained: vendor/checksum only the exact current ABI artifacts needed by Portal #7, historical supported Portals/routes, TaxHook, Quote Route Registry, PoolManager/StateView, Quoter, UniversalRouter, Permit2, ERC-20 and any S4-proven conversion/valuation contract actually used.
- Current on-chain mutable registry state is runtime authority; a checked-in ABI or static pair catalog is not route-state authority.
- Pin immutable runtime code hashes only where S8/current evidence supports it. Never pin mutable pointers as immutable identity.
- No production runtime import/path dependency on `x-launch-bots/Argusbot-main`.

**Pattern reference:** `src/degenscope_v2/pons/v2_protocol.py`, Pons checked-in ABI/data ownership, and current `src/degenscope_v2/argus_arc_chain/protocol.py`.

#### 0.4 Explicit Arc monetary/value domains — parent §18

- Maintain distinct authoritative domains for native USDC18, ERC-20 USDC6, arbitrary quote raw units, launch-token raw units, basis points, native gas cost and normalized USD/USDC valuation.
- Use integer/`Decimal`/fixed-point authority. No float-based amount, minimum-output, PNL, tax, balance or config/user decimal conversion.
- Preserve explicit USDC6↔native-USDC18 `10^12` scaling with defined truncation/rounding.
- A normalized valuation exists only when a proven conversion source/as-of block/time is retained.

**Pattern reference:** Pons raw integer amount boundaries and current `src/degenscope_v2/argus_arc_chain/units.py`.

#### 0.5 Arc RPC/provider lifecycle — parent §19

- Preserve the strong current `ArgusArcRpcClient` capabilities only after comparing them responsibility-by-responsibility with `PonsRpcClient`: provider/account rotation, read fallback, independent broadcast set, WSS lanes, health/cooldown, bounded hot/background concurrency, chunked logs, call/code/balance/gas/fee/nonce/receipt access and raw-send classification.
- Preserve distinct outcomes for rate-limit, unsupported method, authentication, malformed/chain mismatch, transient transport, definite transaction rejection, already-known/nonce condition and ambiguous possible broadcast.
- Provider exhaustion is not protocol absence. An ambiguous send never authorizes a fresh nonce/business attempt.
- Capability/span evidence controls log range size; no provider is assumed to support a larger range because another provider does.

**Pattern reference:** `src/degenscope_v2/pons/rpc_client.py` and current `src/degenscope_v2/argus_arc_chain/rpc.py`.

#### 0.6 Startup/effective-runtime preflight — parent §20

Before any live-capital-capable worker becomes eligible, verify and persist/redact evidence for:

- effective global + lane + operator + bot-overlay config;
- CLI/runtime discriminator and systemd/deploy ownership;
- chain ID 5042;
- Portal #7 and required contract identities/code;
- immutable hashes where supported;
- current mutable Quote Registry/route/`expectConvert` compatibility;
- at least one confirmed discovery route;
- live provenance route required by capital admission; creator-launch counts and graph bootstrap use only local SQLite rows;
- automated and manual signer mappings/balances;
- current fee/admission authority;
- unresolved finance/business state.

Protocol identity, custody, route or fee mismatch blocks new capital. It must not destroy the ability to recover/exit an already-owned position through independently verified exit authority.

**Pattern reference:** `src/degenscope_v2/pons/v2_identity.py`, Pons runtime startup gates, and current Argus discovery/finance preflight.

#### 0.7 Pending discovery/prediction — parent §§21 and 23

- Keep pending/pre-inclusion acceleration disabled while S2 remains unaccepted.
- If future accepted S2 evidence enables it, pending candidate ownership follows the parent contract: Portal target/calldata/sender/nonce/tx-hash/value, sender+nonce replacement family, bounded hash-resolution, safe non-capital enrichment and deterministic confirmed reconciliation.
- Pending work never signs, reserves nonce, approves, buys, creates a live position or publishes a confirmed launch.
- Missing pending observation never blocks confirmed discovery.
- Any material pending-vs-confirmed identity mismatch persists as `IDENTITY_MISMATCH` and blocks capital.

**Pattern reference:** Pons staged early-discovery/listener behavior plus Pons V2 receipt/factory identity verification.

#### 0.8 Confirmed Portal #7 discovery — parent §22

- Preserve the correctness lane independently of pending support: WSS subscription/liveness, one socket keepalive owner, reconnect, dedupe, catch-up, overlap safety and deterministic `(block_number, transaction_index, log_index)` ordering.
- For each candidate, prove successful receipt and reconstruct exact Portal event, transaction/calldata, `launches(token)`, hook, quote, PoolKey and poolId before persistence/admission.
- A valid confirmed launch is sufficient by itself.
- Live-start boundary and catch-up checkpoints must prevent both loss and stale historical replay as a fresh launch.

**Pattern reference:** `src/degenscope_v2/monitoring/pons_listener.py`, `src/degenscope_v2/monitoring/pons_v2_listener.py`, and current Argus confirmed scanner/listener.

#### 0.9 Persistence/schema semantic parity — parent §24

- Treat migration 046’s broad Argus tables as reusable only after a field-by-field semantic mapping: meaning, units, chain scope, owner, lifecycle, restart executability and producer/consumer.
- Keep canonical token identity, business position/trade state and financial-attempt/recovery journal separate.
- Preserve the shared ordered/checksummed migration authority. For this owner-authorized clean local slate only, rewrite the Arc-owned migration definitions to omit removed catalog/history objects; keep Pons and non-Argus migration files unchanged. Rehearse fresh schema creation, reopen, and checksum verification; do not claim compatibility with a pre-refactor Argus database.
- Retention may not prune unresolved signed finance, open/closing positions, active/recoverable operator commands/HOLD, unresolved live provenance/first-buyer state or undelivered critical alerts. Dormant Portal catalog/history tables are not readiness authority.
- Do not force Arc amounts into SOL/ETH/WETH-named authoritative fields merely because their SQL type fits.

**Pattern reference:** Pons canonical tables/repositories, `src/degenscope_v2/persistence/sqlite.py::apply_migrations`, `src/degenscope_v2/persistence/schema.sql`, and the clean-slate Argus migrations.

#### 0.10 Shared token-row/canonical identity integration — parent §25

- A confirmed Argus token must populate the shared product surfaces with chain `arc`, one documented Argus launchpad platform/protocol/source identity, creator and known metadata without mutating a same-address Robinhood representation.
- Alert FKs/dedupe, positions, HOLD, Force Sell, commands and finance must resolve from canonical chain-aware identity, not a chainless address.
- If a shared token table cannot safely represent same-address multi-chain rows under its current key constraints, use the smallest proven compatibility/adaptation seam rather than weakening chain identity.

**Pattern reference:** current Pons token-row helpers, `TokenIdentity`, `PersistenceStore`, and `ArgusArcRepository.persist_launch()`.

#### 0.11 Foundational closure condition

No downstream launch-quality/trading/Telegram change may be marked complete until §§14–25 are either:
- verified equivalent and regression-locked,
- repaired by the exact changes above,
- or, only for the pending mechanism, explicitly gated by the parent evidence verdict.

Record producer, consumer, persistence owner, restart behavior and donor disposition for each of these rows in `parity_ledger.json`.

## 6. Required Change A — Rebuild Launch Admission from the Pons Filter

**Current seam:** `argus_arc_chain/quality.py::ArgusArcQualityService.evaluate()` is a bespoke parallel filter. It has useful Arc-specific evidence and directly reuses some donor helpers, but it is not a complete structural port of `pons/launch_filter.py::PonsLaunchFilterEngine`.

**Required behavior:**

1. Implement an Argus launch-filter/admission owner whose control flow mirrors the donor: cheap gates before expensive gates, one monotonic deadline, remaining-budget propagation, explicit cancellation/draining, background-task ownership, alert eligibility separate from buy eligibility, and typed non-authorizing unknown/error states.
2. Preserve/copy-adapt current Pons ticker, social normalization, fingerprint, creator-risk, provenance and supply responsibilities. Shared helper reuse is allowed only if the helper has no Pons-owned durable/config state.
3. Restore configurable recent-prior-launch semantics equivalent to `PonsLaunchQualityConfig.max_prior_launch_recency_s` using the durable local SQLite creator-launch ledger only. Use the current Pons 24h default unless current accepted owner config proves another value.
4. Do not add a cold-start Portal-log fallback. An empty local ledger is a valid local starting point; provider failure or missing historical catalog state must not trigger Portal history RPCs.
5. Do not gate fresh live entry on global Portal-history completeness. Use live-launch quality/provenance and per-creator risk evidence; restore creator graph state from the local ledger on restart.
6. Restore any donor approval/router/factory syndicate gates that are semantically applicable using Arc Permit2/UniversalRouter/Portal evidence. If a donor mechanism is protocol-specific, record N/A and preserve the product responsibility through S9-validated Arc evidence.
7. Keep `alert_eligible` independent from `buy_eligible`. Alert publication may proceed with explicit unresolved context when capital must remain blocked.
8. Persist the complete quality decision and reason taxonomy before any automated-entry candidate becomes eligible.
9. Background enrichment may enrich alerts/history but cannot retroactively make an already-authorized capital decision safe; if a mandatory fact was unavailable on the hot path, capital stays blocked until a new authoritative evaluation.

**Persistence/restart:** use `argus_arc_launch_quality`, local creator graph/risk rows and fingerprint tables. Do not create an in-memory “ready” authority or historical Portal catalog. Restart rebuilds local graph snapshots and seeds a dynamic live cursor beyond downtime.

**Failure behavior:** timeout/provider conflict/truncation/malformed evidence stays typed unresolved and non-authorizing. Cancellation releases provider/coalesced-work ownership exactly once.

**Pattern reference:** `src/degenscope_v2/pons/launch_filter.py::PonsLaunchFilterEngine`, `pons/social_links.py`, `pons/launch_fingerprint.py`, `pons/ticker_gate.py`, `pons/creator_supply_gate.py`; Arc evidence adapters remain in `argus_arc_chain/*`.

## 7. Required Change B — Restore Provenance, Creator Graph, Supply, DevBuy, and Creator-History Semantics

### B1. Provenance

Preserve `ArgusArcBlockscoutClient`'s useful direct reuse of `PonsDeployerProvenanceClient`. Do not replace it with another HTTP client. Verify that Arc configuration exposes/uses the donor account/key pool, bounded coalescing, per-provider health/cooldown, pagination/completeness, lineage, router-parent attribution and conflict semantics that are actually supported.

Do not set a donor option to a weaker mode merely for convenience. If `compare_history_providers=False` or another Arc override remains, the parity ledger must state why that divergence is safe with current Arc evidence.

**Pattern reference:** `pons/blockscout_pool.py`, `pons/deployer_provenance.py::PonsDeployerProvenanceClient`.

### B2. Creator graph and global creator-exit intelligence

Create/adapt an Argus creator-graph owner equivalent to `PonsCreatorGraphStore` using `argus_arc_creator_graph_edges` / `argus_arc_creator_risk_snapshots`. Preserve:

- bootstrapping/hydration from durable launch/provenance evidence;
- ancestor propagation bounded by configured hops;
- mature shared-infrastructure exemptions;
- stronger-risk-state precedence;
- no accidental unsafe→safe downgrade from weaker background refresh;
- durable readiness;
- restart repair;
- global creator-exit observation for launches DegenScope never bought.

Keep `ArgusArcCreatorWatch` as the global watcher only if it satisfies the donor responsibilities after refactor. It must remain distinct from owned-position emergency-exit monitoring.

**Pattern reference:** `pons/creator_graph.py::PonsCreatorGraphStore`, `trading/pons_creator_exit_watcher.py::PonsCreatorExitWatcher`.

### B3. Creator supply and DevBuy

Move creator supply/dev-buy admission into an explicit Argus gate analogous to `creator_supply_gate.py`.

- Use exact token supply/balance authority appropriate to Argus; do not import Pons curve fields.
- Preserve the configured creator supply fraction gate.
- Parse Portal `DevBuy` from canonical receipt/transaction evidence.
- Preserve buyer, raw quote asset, raw quote amount and ordering.
- Value DevBuy only through an S4-proven quote route/decimals; otherwise persist/display unknown and do not invent USD.
- Distinguish Portal DevBuy from independent first buyers and DegenScope's own later buy.
- If current evidence does not support a DevBuy-based capital threshold, do not invent one; still complete the evidence model and parity disposition.

**Pattern reference:** `pons/creator_supply_gate.py` and Pons V2 supply integration.

## 8. Required Change C — Restore Market/Bond and Quote-Support State Ownership

Extract one Argus market-state resolver from the protocol logic currently embedded in discovery/quote code. It owns the authoritative current snapshot used by confirmed reconstruction, entry pre-sign refresh, exit refresh and manual/historical routing.

It must bind:

- originating Portal and generation;
- token/creator/quote/hook;
- PoolKey and poolId;
- PoolManager and StateView;
- token/quote ordering;
- pool fee/tick spacing;
- bond start/target/current state;
- hook `bonded` state;
- current buy/sell/snipe tax;
- quote registry route/payout/keep/expectConvert state;
- evidence block/age.

Define the parent §32 quote-support semantics explicitly, not as loosely combined strings:

- `SUPPORTED_EXECUTABLE` — route and mutable state are proven current and allowed for execution;
- `SUPPORTED_READ_ONLY` — facts/quote can be observed but execution is intentionally not authorized;
- `UNSUPPORTED_ROUTE` — provider/state is healthy but the route/quote combination is not implemented/approved;
- `STATE_UNAVAILABLE` — current authority cannot be established because provider/contract/registry evidence is unavailable, conflicting, malformed or stale.

`UNSUPPORTED_ROUTE` and `STATE_UNAVAILABLE` must never collapse into the same capital decision or operator message.

Current `route_readiness` / `quote_route_mode` fields may be migrated into/derived from this typed state if their persisted compatibility remains safe; update every constructor, JSON persistence, alert view and recovery reader together.

**Pattern reference:** `pons/phase.py::resolve_v2_phase` for fail-closed state classification; `pons_v2_quote.py` for executable quote boundaries; current `ArgusArcDiscoveryService.refresh_entry_authority()` / `refresh_exit_authority()` provide Arc facts but are not the final policy architecture.

## 9. Required Change D — Finish History/Discovery Without Letting History Block the Hot Path

### D1. Live-only intake boundary

Do not run a historical Portal catalog or indexer in the runtime. At each process start, capture the current safe head, set the first live block to `safe_head + 1`, and advance the durable Portal #7 cursor to the captured head. This is a dynamic process boundary, not a deployment-block cutoff. It intentionally skips launches during downtime; WSS wakes live intake and canonical HTTP confirmation is limited to the current process range. Portal #1–#6 enumeration, Portal #7 `tokenCount()`/`getTokens()` bootstrap, history RPC fan-out, and catalog-readiness gating are removed from runtime ownership.

Keep only local SQLite creator graph/launch restoration and the on-demand historical Portal resolver used for an explicit manual order. No background task or startup/quality fallback may scan prior Portal blocks.

### D2. Current confirmed discovery

Retain one canonical HTTP/receipt reconstruction owner. Reverify that a valid Portal #7 WSS frame wakes the current live cursor, which starts after the captured startup safe head and has no historical catalog dependency.

If the final proof still shows hot-path delay, pass only the observed block/log position as a bounded hint into the same scanner. Do not create a second fact owner or accept raw WSS payload as capital authority.

Preserve donor-equivalent WSS lifecycle: subscription acknowledgement, one keepalive owner, recent valid frame liveness, reconnect, dedupe, overlap-safe catch-up and deterministic chain ordering.

### D3. Pending path

S2 remains disabled unless the accepted evidence is upgraded to `PROCEED_PENDING`. No pending requirement may delay confirmed discovery, history recovery, finance recovery or deployment readiness.

**Pattern reference:** `pons_listener.py` / `pons_v2_listener.py` lifecycle and catch-up behavior; current Argus repository checkpoints remain the durable Arc authority.

## 10. Required Change E — Preserve the Financial Journal but Restore Donor Entry/Buy-Safety/Post-Fill Flow

### E1. Automated entry orchestration

Refactor `ArgusArcEntryWorker` so the execution sequence mirrors the donor product:

1. consume only a fresh confirmed Portal #7 launch whose durable quality decision authorizes capital;
2. run Pons-equivalent buy-safety admission;
3. re-read mutable Argus market/route/tax authority;
4. obtain a fresh executable quote within configured age/slippage;
5. reserve one durable financial intent;
6. satisfy ERC20/Permit2 allowances through the single allowance owner;
7. reserve the chain-qualified pending nonce only after unresolved-attempt reconciliation and pre-sign gates;
8. sign/broadcast through the existing Arc executor/journal;
9. prove receipt settlement;
10. pass the proven fill to explicit post-fill orchestration;
11. never let alert/publication failure unwind confirmed finance.

Do not use entry polling as a substitute for launch-event ownership. Candidate polling can be the durable recovery/safety net, but fresh launches should flow through the same admission contract without arbitrary backlog delay.

**Pattern reference:** Pons V2 runtime launch flow + `PonsV2EntryExecutor`.

### E2. Buy safety and EOA watchdog — implement the missing responsibility

Create an Argus buy-safety component structurally equivalent to `pons/buy_safety.py`.

Use existing `argus_arc.trading.max_concurrent_positions` as the position-cap authority and existing `native_usdc18_gas_reserve` as the Arc gas-reserve floor; do not duplicate those numeric authorities.

Port the donor circuit-breaker behavior:

- consecutive reserve failures;
- trip after the donor threshold unless owner config already defines an accepted equivalent;
- timed pause;
- immediate trip when current native-USDC18 balance is below the configured gas reserve;
- reset after a proven successful live buy;
- optional early clear only after current balance satisfies the recovery threshold.

Add the Pons-equivalent periodic EOA watchdog to `run_argus_arc_runtime`. It reads Arc native-USDC18 and automated quote balances, emits low-balance/breaker telemetry and never signs or sends.

Circuit-breaker state may remain process-local like Pons; restart safety still comes from the pre-sign reserve/funding checks and unresolved finance journal. Do not persist a second safety state machine unless a current parent requirement proves it necessary.

**Pattern reference:** `pons/buy_safety.py::PonsBuyCircuitBreaker` / `evaluate_buy_admission()` and `pons/runtime.py::_eoa_balance_watchdog()`.

### E3. Allowance / Permit2

Keep current Arc ERC20→Permit2→UniversalRouter mechanics and S5 route bytes. Re-audit their lifecycle against `pons/allowance.py`:

- authoritative allowance reads;
- approval planning;
- receipt-backed approval settlement;
- expiry/amount checks;
- one nonce owner;
- recovery of approval attempts;
- no live approval in ordinary dry-run;
- no silent approval on unsupported quote routes.

Do not create a second allowance cache/journal.

### E4. Post-fill orchestration — restore an explicit owner

Create `trading/argus_arc_post_fill.py` or an equivalently explicit Argus post-fill owner copied/adapted from `PonsV2PostFillOrchestrator`.

For a confirmed automated buy, enforce this order:

1. re-read authoritative token balance;
2. finish the financial attempt/receipt evidence;
3. persist/repair the business position;
4. persist trade/outcome/creator/first-fill context;
5. establish exit-tracking state;
6. arm the owned-position dump watcher;
7. arm price/strategy supervision;
8. only then enqueue trade/publication.

If steps 3-7 fail after a confirmed chain buy, the financial attempt stays confirmed. Create/retain durable business reconciliation/manual-review work and recover the existing on-chain position. Never broadcast another buy to “repair” state.

**Pattern reference:** `trading/pons_v2_post_fill.py::PonsV2PostFillOrchestrator`.

## 11. Required Change F — First Buyers, Bundle Evidence, and Owned-Position Dump Protection

### F1. First buyers

Preserve `ArgusArcFirstBuyerWatcher` only after verifying:

- canonical chain order `(block, transaction_index, log_index)`;
- exact v4 swap sign;
- verified recipient resolution;
- creator/Portal DevBuy distinction;
- DegenScope automated/manual EOA distinction;
- unresolved swap persistence/replay;
- checkpoint restart;
- no duplicate USDC Transfer counting;
- no standalone Telegram family.

First-buyer completion enriches `ARGUS_ARC_LAUNCH`. Existing first-buyer checkpoints remain live resumable state; do not call them immutable.

### F2. Bundle/syndicate

Re-read `s09_first_buyer_bundle_validity.json` and current accepted evidence. If the Pons tip+gas heuristic is not discriminating on Arc, classify **that heuristic only** `NOT_APPLICABLE_PROTOCOL_SPECIFIC` and keep `legacy_tip_gas_bundle_heuristic_enabled=false`.

Do not leave a misleading position field that implies classification occurred. `bundle_classification='unknown'` is acceptable while evidence is unresolved; only write a positive/negative classification from a validated Arc signal. Preserve router/proxy/factory/same-transaction syndicate evidence already supported by provenance/first-buyer facts.

### F3. Owned-position dump/creator watch — implement donor parity

Create an Argus owned-position watcher analogous to `PonsDumpWatch` / `PonsV2ConfirmedWatch`. It is separate from `ArgusArcCreatorWatch`.

For every open automated position:

- arm from the entry/launch boundary before post-fill completion is considered fully supervised;
- watch creator plus any validated affiliate/effective creator identities;
- subscribe/poll confirmed `Approval` and `Transfer` signals without treating either alone as a proven market sale;
- catch up from the launch/entry block after restart or watcher delay;
- inspect exact PoolManager swap evidence bound to the position PoolKey/poolId;
- when donor semantics require emergency liquidation on a risk signal, route the request through the same first-wins exit coordinator; when exact market sale is required, do not fire on transfer-only evidence;
- persist enough cursor/evidence to avoid signal loss across restart;
- never broadcast directly from the watcher.

If Arc WSS cannot safely provide a donor-equivalent watch lane, use the proven confirmed HTTP/log path with bounded cadence and explicitly record the protocol/provider divergence; do not silently downgrade the responsibility.

**Pattern reference:** `trading/pons_dump_watch.py::PonsDumpWatch`, `trading/pons_v2_watch.py::PonsV2ConfirmedWatch`.

## 12. Required Change G — Rebuild Exit Supervision Around the Donor

The existing `ArgusArcExitWorker` has useful ladder/trailing/max-hold and receipt checks, but it is not sufficient architecture as the sole polling owner.

Create/refactor into an Argus exit-supervision graph analogous to Pons:

- one shared exit coordinator / first-wins position lock;
- restart restoration of every open automated position;
- quote/price feed ownership separated from strategy decision;
- durable peak/rung/max-hold state;
- owned-position dump/creator signal input;
- HOLD checks;
- Force Sell input;
- exact exit authority refresh before signing;
- one finance journal/nonce owner;
- partial/full settlement and durable basis accounting;
- terminal close/disarm sequence;
- losing exit racers reconcile rather than broadcast.

Applicable strategies are exactly those established by parent F71/current Pons behavior:

- take-profit ladder;
- ATH/trailing exit;
- max hold;
- creator/dump emergency path;
- bundle policy only if S9 validates classification;
- partial/full close;
- slippage/min-output safety.

Do **not** invent a fixed stop-loss strategy merely because the compatibility alert family is named `EXIT_SL`.

Use the current durable `argus_arc_positions.status=open/closing` transition as final cross-restart first-wins authority. An in-process lock/coordinator may mirror Pons to suppress duplicate work, but it cannot replace the durable reservation.

Partial exits must preserve exact integer original/remaining token quantity, original/remaining quote basis, realized proceeds, realized PNL and gas domain. Never subtract arbitrary quote raw units and native-USDC18 gas directly.

**Pattern reference:** `pons_strategy.py::PonsExitEngine`, `PonsV2ExitSupervisor`, Pons exit price feed, `pons/exit_lock.py`, `pons/position_lifecycle.py`.

## 13. Required Change H — HOLD, Force Sell, Manual Trading, and Command Bus

### H1. HOLD

Restore current Pons product semantics:

- HOLD suppresses automatic strategy/emergency liquidation only;
- it does not suppress automated **entry**;
- it does not erase/close position or stop balance reconciliation;
- explicit authorized Force Sell bypasses/clears it.

At callback enqueue time, insert the durable pending command and its automated-position hold in the same SQLite transaction before acknowledging queued success. Duplicate callback/business keys do not extend expiry.

Use 3600 seconds as current donor default unless a later explicit owner artifact overrides it. The worker revalidates runtime authority. If it rejects the command, remove only a hold still owned by that command. Prune expired rows in the existing operator lifecycle with bounded set-based cleanup.

### H2. Force Sell

Restore Pons parity:

- ACL and callback idempotency;
- 30s donor cooldown;
- automated-position ownership only;
- clear/bypass HOLD after runtime authority revalidation;
- authoritative current token balance;
- same exit coordinator;
- same nonce/journal/allowance/quote/receipt/recovery path;
- one `ARGUS_ARC_EXECUTION` terminal result;
- never also publish a fake `EXIT_SL` result.

### H3. Manual trader

Create/extract an Argus manual-trader owner analogous to `PonsV2ManualTrader`. Do not leave manual protocol mechanics inside the generic operator consumer.

Preserve:

- per-token/per-user serialization;
- per-EOA nonce serialization through the Argus journal;
- 5s separate Buy and Sell cooldowns;
- explicit owner→secret mapping;
- `ARGUS_ARC_MANUAL_KEY` for the current owner, attested to the same public EOA as the corresponding Pons owner wallet;
- distinct Telegram users → distinct manual EOAs;
- manual EOAs distinct from the automated `TRADING_PRIVATE_KEY` EOA on Arc;
- manual positions owned by that user only;
- Buy presets $5/$10/$20 USDC;
- Sell presets 50/75/100%;
- dry-run/signed-no-broadcast/live isolation identical to automated finance;
- receipt/business recovery identical to automated finance.

Manual Sell selects only the requesting user's open manual position. Force Sell selects only the automated position. Automatic exits never select manual positions.

### H4. Historical manual routing

Before manual Buy/Sell of a token not proven to be current Portal #7:

1. resolve canonical Arc identity;
2. use `ArgusArcHistoricalPortalResolver` to identify exact originating Portal;
3. bind protocol family v3/v4 from the pinned registry, never tuple width;
4. load the exact generation ABI/route;
5. require S10 support status for that generation/route;
6. quote/simulate through the generation-specific executable path;
7. fail closed if lineage/route/state is ambiguous or read-only.

Automated fresh entry remains Portal #7 only. No historical v3 code may leak into that hot path.

**Pattern reference:** `pons/operator_commands.py`, `pons_v2_manual.py::PonsV2ManualTrader`, `historical.py::ArgusArcHistoricalPortalResolver`.

## 14. Required Change I — Six-Family Alert Pipeline and Pons Product Presentation

### I1. Trigger ownership

The active family set is exactly:

- `ARGUS_ARC_LAUNCH`
- `ARGUS_ARC_TRADE`
- `ARGUS_ARC_EXIT_TP`
- `ARGUS_ARC_EXIT_SL`
- `ARGUS_ARC_CREATOR_EXIT`
- `ARGUS_ARC_EXECUTION`

Stop producing/configuring `ARGUS_ARC_FIRST_BUYERS`. Preserve existing historical event rows and nullable completion references; do not fake replacements.

Business-family ownership:

- automated Buy → TRADE;
- manual Buy → TRADE;
- manual Sell → TRADE;
- HOLD → TRADE;
- automated TP → EXIT_TP;
- other automatic strategy closes → EXIT_SL compatibility family but message uses the true reason;
- global proven creator market-sale observation → CREATOR_EXIT;
- Force Sell → EXECUTION;
- signed-no-broadcast/recovery/manual-review diagnostic outcomes may use EXECUTION when they are not normal business fills.

One business transition has one primary terminal event producer. Command reconciliation and finance settlement must not both publish terminal duplicates.

### I2. Priority delivery

Inside the shared alert worker architecture:

- normal Argus triggers = LAUNCH, TRADE;
- critical Argus triggers = EXIT_TP, EXIT_SL, CREATOR_EXIT, EXECUTION;
- critical work is processed ahead of normal backlog;
- keep one Telegram Bot, rate limiter, delivery table and retry/dead-letter transport;
- add an exact critical consumer/cursor;
- seed first split safely from the existing Argus cursor/delivery boundary;
- update `PersistenceStore.claim_event()` so each Argus consumer can claim only its own exact subset;
- general/API/Pons/Scope consumers remain unable to claim any `ARGUS_ARC_*` event.

### I3. Product presentation

Create:

- `src/degenscope_v2/alerting/argus_arc_alert_models.py`
- `src/degenscope_v2/alerting/argus_arc_alert_build.py`
- `src/degenscope_v2/alerting/argus_arc_message_formatter.py`

Copy/adapt the Pons presentation architecture and move product formatting/keyboards out of the inline Argus router branch.

Launch output must preserve the Pons hierarchy with Arc-native evidence: token/name/symbol/CA, creator, socials, DevBuy with actual quote when known, quote, current market/bond/tax context, launch tx, prior launches, first-buyer readiness/evidence, creator risk/provenance and verified research links.

Trade/exit/execution output must preserve actual action/reason, confirmed/simulated/failed/recovery state, amount in/out, quote/token units, PNL/ROI/basis where available, transaction and stable failure reason.

Unknown evidence is explicitly unresolved. Do not display unknown prior launches as zero or incomplete provenance as clean.

The label `Stop Loss` must never be inferred from `ARGUS_ARC_EXIT_SL`. Render `trailing_stop`, `max_hold`, `creator_exit` or other true reason.

### I4. Keyboard/callbacks

Build the Argus keyboard from the Pons layout:

- Force Sell + Hold;
- $5/$10/$20 USDC manual buys;
- 50/75/100% manual sells;
- verified research links only.

Only operator-approved destinations receive action buttons. Research-only destinations may still receive safe links. Callback payloads stay within Telegram's 64-byte limit and restore Arc identity before command enqueue.

The API callback process never executes swaps.

### I5. First-fill pinning

Pin only the first successfully delivered **confirmed automated live entry fill** for the bot-owned position. Never pin HOLD, manual action, simulation, failure or repeated recovery notification. Eligibility/idempotency must survive retry/restart.

**Pattern reference:** `pons_alert_models.py`, `pons_alert_build.py::build_pons_message_and_keyboard`, `pons_message_formatter.py`, `pons_enqueue.py`, Pons branches in `alerting/worker.py` / `alert_router.py`, Pons callback handlers.

## 15. Required Change J — Ledger, Position Lifecycle, Reconciliation, and Recovery

Re-audit every Argus durable object against the donor meaning, not SQL type.

### J1. Ledger parity

Ensure durable Argus equivalents exist and are used for:

- launch metadata;
- creator launch history;
- creator graph/risk;
- first buyers;
- trade outcomes;
- creator exits;
- realized outcomes;
- financial attempts/approvals;
- operator commands;
- HOLD;
- alert deliveries;
- historical/catalog readiness.

Redis is optional acceleration only. SQLite is authority.

### J2. Position restore/reconcile

On startup before capital workers:

- recover unresolved financial attempts;
- reconcile confirmed-finance/business projection gaps;
- reconcile token balances for open/closing positions;
- restore exit tracking/watchers for open automated positions;
- restore manual positions for operator actions without arming auto-exit;
- close/reconcile zero-balance positions according to explicit policy without fabricating an external trade;
- preserve manual-review state when chain evidence is ambiguous.

Periodic balance reconciliation remains a safety net and must not create duplicate trades.

### J3. Failure/restart invariants

- ordinary dry-run signs/sends/reserves no live nonce and creates no live approval;
- signed-no-broadcast is permanently non-broadcastable across restart/config changes;
- live ambiguous broadcast recovers only the persisted signed envelope after current gate/hash validation;
- confirmed chain buy with failed business projection is repaired from receipt/balance, never bought again;
- confirmed sell with failed business projection is repaired from receipt/balance, never sold again;
- unresolved same-EVM-address Robinhood finance never owns Arc nonce state and vice versa;
- command reclaim cannot create a second economic attempt.

**Pattern reference:** `pons/repository.py`, `pons/ledger_bridge.py`, `pons/position_lifecycle.py`, Pons V2 supervisor restoration, current Argus financial journal/reconciliation code.

## 16. Required Change K — Rebuild Runtime Composition from the Pons Lifecycle Graph

`run_argus_arc_runtime` remains the isolated lifecycle owner, but its component graph must be made analogous to Pons V2 after Arc substitution.

Required startup order:

1. effective config/schema verification;
2. PersistenceStore;
3. Arc RPC/provider capability start;
4. protocol/contract preflight;
5. live provenance client and local-SQLite creator-graph owner (no Portal catalog/history owner);
6. finance service + executor + allowance/quote/market resolver;
7. initial unresolved finance/business/balance recovery;
8. confirmed discovery/current listener;
9. no historical Portal catalog/indexer worker;
10. launch filter/background enrichment;
11. exit supervisor restoration;
12. owned-position dump watch;
13. global creator-exit watcher;
14. first-buyer watcher;
15. manual trader;
16. alert worker;
17. automated entry worker;
18. durable operator consumer;
19. EOA buy-safety watchdog;
20. periodic balance/position reconciliation;
21. status/health supervision.

Capital-capable entry/manual workers must not begin live operations before initial finance recovery and preflight. Existing open positions must still be recoverable/exitable when new-entry admission is blocked, subject to current exit authority.

Every background task has one lifecycle owner, cancellation/drain behavior and health reporting. Unexpected death of a critical task must fail the isolated runtime rather than silently leave a half-alive capital process.

Do not start Pons resources or normal API serving in the Argus service.

**Pattern reference:** `pons/runtime.py::run_pons_runtime` / `_run_pons_v2_runtime` and current `ArgusArcRuntime` isolation.

## 17. Required Change L — Configuration, Schema, Metrics, Operations, and Cleanup

### L1. Configuration

Update typed config and `config/argus_arc/argus_arc.yaml` / `operator.yaml` together.

Add only configuration required by donor parity. Reuse existing authorities where possible:

- max positions from current trading config;
- native-USDC18 gas reserve from current trading config;
- manual buy amounts/spend limits from current config;
- history/provider concurrency from current config.

New donor-parity config may include circuit-breaker threshold/pause and explicit operator cooldown if not already representable. Copy donor dimensionless/time behavior only where protocol independent; never copy Pons ETH/WETH amounts.

Tracked defaults stay non-capital-moving.

### L2. Schema/migrations

Do not edit shared Pons/non-Argus migrations. Arc-owned migration definitions 046 and 048 were deliberately reduced/renamed under the clean-slate owner correction in §1.2; all affected local databases must be recreated, not upgraded.

Before deciding no migration is needed, complete the semantic persistence crosswalk required by parent §24. If every required responsibility maps safely to current tables, record a no-migration decision.

If a required durable fact cannot be represented without overloading a semantically different field, use the **next available** migration number and update canonical `schema.sql`. Verify clean creation/reopen/checksums. No rollback or compatibility claim is made for the discarded local Argus schema; shared Pons data remains untouched.

### L3. Metrics/health

Bring Argus telemetry to Pons-equivalent operational depth using shared metrics:

- provider/read/broadcast/WSS state;
- discovery/catch-up/replay;
- dynamic live-start boundary and confirmed-discovery cursor/failure (no historical Portal catalog cursor);
- quality outcome/reason;
- provenance completeness/conflict;
- creator graph/global watcher;
- buy-safety breaker/balance;
- quote support state;
- bond/tax/market authority;
- entry/approval/nonce/broadcast/receipt;
- post-fill/business reconciliation;
- first buyers/S9 disposition;
- dump watcher;
- exit reason and racer outcome;
- manual/operator command status;
- normal/critical alert pending age, retry/dead-letter;
- balance/position reconciliation;
- recovery/manual-review count.

No secrets or high-cardinality token/tx labels in metrics.

### L4. Deployment and operator tooling

Audit/complete the Argus equivalents of Pons operational responsibilities:

- isolated systemd unit;
- deployment/monitor script;
- startup/preflight status;
- effective-config attestation;
- local creator graph/ledger repair (never Portal-history backfill);
- read-only financial journal inspection;
- unresolved-attempt reconciliation;
- open-position/balance reconciliation;
- emergency Force Sell preflight/workflow;
- safe rollback.

Production deploy scripts must not silently auto-enable live capital. The owner will perform normal production cutover after this task reaches PASS.

### L5. Runbook

Rewrite `Resources-tracked/deploy/Argus_Arc_Runbook.md` to the final architecture: startup graph, config/secrets, provider degradation, dynamic live-start boundary and local-ledger graph repair (no Portal historical scan/readiness), buy breaker, manual custody, recovery, critical alerts, force-sell, canary, rollback and schema constraints.

### L6. Stale donor/post-f46 drift cleanup

Run exhaustive final searches across modified Argus code/config/docs for:

- Robinhood chain 4663;
- Robinhood URLs;
- Pons callback prefixes;
- PONS selectors/addresses;
- WETH/ETH display or amount names used as Arc authority;
- `stake_weth`;
- SOL-named monetary fields;
- generic Scope/RAVN Argus config/trigger ownership;
- fake `Stop Loss` semantics;
- `ARGUS_ARC_FIRST_BUYERS` active producer/config;
- duplicate bespoke implementations left reachable after donor-shaped extraction.

Historical/parity documentation may intentionally mention Pons/Robinhood; runtime authority may not.

**Pattern reference:** parent §60-§62, Pons scripts/runbook, shared CLI/config/systemd conventions.

## 18. Mandatory Current-Code Closure for Parent §§14-62

Do not declare any parent section complete merely because an Argus file exists. For each of the 49 rows:

- identify the live Argus producer;
- identify the live consumer;
- identify lifecycle owner;
- identify config authority;
- identify persistence authority;
- identify failure/unknown behavior;
- identify retry/restart behavior;
- identify exact Pons/shared donor analogue;
- identify whether current implementation is reused, refactored or replaced;
- identify focused regression proof;
- update `parity_ledger.json`.

A row is PASS only when its **runtime responsibility** is reachable and verified. A test file, type, table or helper alone is not closure.

The final `completion_evidence.json` must report all 49 parent changes with status `PASS`, `BLOCKED` or parent-approved `NOT_APPLICABLE_PROTOCOL_SPECIFIC`. There may be no unclassified row.

## 19. Final End-to-End Runtime Contract

This section is the integrated behavior after all required changes. It is binding when individual component clauses interact.

### 19.1 Startup and recovery

1. Load and validate effective Argus config without exposing secrets.
2. Open SQLite through the repository authority and verify schema/migration checksums.
3. Start Arc RPC/provider resources and prove chain/provider capabilities.
4. Verify protocol/contract/route/fee/custody preflight.
5. Instantiate the live provenance client and local-SQLite creator-graph owner; no Portal catalog/history owner exists in runtime.
6. Instantiate the single Argus finance journal/executor/allowance/quote authority.
7. Reconcile all unresolved finance rows before any new nonce-bearing action.
8. Reconcile confirmed-finance/business projection gaps and authoritative position balances.
9. Restore open automated positions, exit tracking, HOLD state and dump/strategy supervision.
10. Restore manual positions for operator actions without arming automatic strategy exits.
11. Start current Portal #7 discovery at the captured safe-head + 1 boundary; WSS wakes live intake and HTTP confirms only the current-process range.
12. Continue only donor-owned live provenance enrichment and creator intelligence. Do not start historical Portal catalog repair, deployment-block enumeration or historical RPC fan-out.
13. Start alert normal/critical consumers, first-buyer observation, manual trader, automated entry and durable operator consumer only after their prerequisites are established.
14. Start EOA buy-safety and periodic position/balance watchdogs.
15. Enter status supervision; unexpected death of a critical capital/recovery/listener/command task is not silently ignored.

New entry remains fail-closed while current-launch quality/provenance, protocol, route, fee, custody, buy-safety or finance-recovery prerequisites are unresolved. No global historical Portal catalog/readiness prerequisite exists. An existing position remains recoverable/exitable whenever an independently verified exit route exists; a new-entry block is not permission to strand owned assets.

### 19.2 Fresh confirmed launch

A Portal #7 launch is accepted from the confirmed discovery authority, reconstructed from canonical receipt/transaction/state and persisted once under chain-safe identity. It then passes the donor-shaped launch filter.

- Alert eligibility and buy eligibility are separate.
- Unknown mandatory capital evidence blocks buying but may permit an explicitly unresolved informational launch alert.
- Pending evidence, when disabled/unavailable, is irrelevant to correctness.
- Historical bootstrap never emits the launch as fresh work.

If buy-eligible, the automated lane checks the buy breaker/position cap, refreshes mutable market/route/tax state, acquires a fresh exact quote, verifies the same-underlying USDC trade+gas reserve where applicable, and only then enters the durable financial lifecycle.

### 19.3 Live automated buy

A live buy has exactly one business idempotency identity and one chain+EOA nonce owner. Approval/Permit2 prerequisites are separate journaled operations when on-chain transactions are needed.

The swap is signed only after intent/route/quote/gas/nonce/balance authority is current. Signed bytes and expected hash are durable before broadcast. Ambiguous broadcast reconciles the same envelope; it never creates a replacement buy.

Only a successful, identity-consistent receipt and authoritative balance evidence can create/repair the position. The post-fill owner then persists business state and arms dump/exit supervision before publication. Publication failure cannot roll back confirmed finance.

### 19.4 Owned automated position

An open automated position has exactly one durable first-wins closing authority and may receive competing exit requests from strategy, owned-position dump watch or Force Sell. Only one can own the economic close.

HOLD suppresses automatic strategy/emergency exit requests according to donor semantics but does not suppress monitoring, reconciliation or explicit Force Sell. Strategy supervision preserves TP ladder, trailing/ATH, max-hold and any S9-validated bundle policy. No fixed stop loss exists unless later current donor evidence explicitly proves one.

Every exit refreshes current executable route/quote authority and uses the same finance/nonce/recovery path. Partial exits allocate basis exactly. Full closure disarms watchers and leaves durable realized outcome. A zero externally changed balance reconciles state without fabricating an unobserved DegenScope trade.

### 19.5 Global creator intelligence

The global creator watcher runs for recorded launches regardless of position ownership. It observes canonical creator Transfer/Approval/market-sale evidence, persists creator exits/risk and updates graph state with stronger-risk precedence. It does not directly liquidate a position or substitute for the owned-position watcher.

### 19.6 First-buyer intelligence

First-buyer collection continues after launch using canonical chain order and durable unresolved-swap replay. Portal DevBuy, DegenScope wallets and independent buyers remain distinct categories. Completion enriches launch/history state only; it does not create a seventh alert family.

### 19.7 Manual/operator actions

The API/Telegram process validates compact Arc identity, ACL, preset and obvious ownership state, durably enqueues one command and returns queued acknowledgement. It never signs/swaps.

The isolated Argus runtime revalidates authority and executes:
- HOLD through immediate durable exit suppression;
- Force Sell against automated ownership;
- manual Buy through the owner’s manual EOA;
- manual Sell against that same user’s manual position.

Manual and automated custody never alias accidentally. Every capital-moving action uses the same journal, nonce, route, receipt and recovery guarantees. Historical manual tokens use exact generation/protocol routing and fail closed when S10/runtime support is not executable.

### 19.8 Alert publication

Business state produces exactly one of the six Argus families according to the mapping in Change I. Critical exit/creator/execution events are not blocked behind launch/trade backlog.

The builder hydrates durable launch/trade/position evidence into Pons-structured Arc-native presentation. Delivery claims per destination, retries/dead-letters and pins idempotently. Telegram failure is publication failure only; it never changes confirmed finance or position state.

### 19.9 Provider failure and recovery

Provider failure never becomes protocol absence, zero, clean, safe or success.

- Read-provider degradation rotates/falls back within measured capability.
- History gaps stop durable cursor advancement at the gap.
- Provenance incompleteness blocks capital when mandatory.
- Quote/route state unavailable is distinct from unsupported route.
- Ambiguous broadcast enters the journal recovery contract.
- WSS loss degrades to confirmed HTTP catch-up without losing canonical ordering.
- Provenance-provider failure remains typed unresolved and non-authorizing when that evidence is mandatory; it does not trigger Portal historical scans.
- Restart resumes from durable finance, command, first-buyer, live creator-watch, position and delivery state, and seeds the live Portal cursor beyond the startup safe head.

### 19.10 Shutdown

Lifecycle cancellation stops new work, drains/cancels owned background tasks according to their donor pattern, closes HTTP/WSS resources once, and leaves durable work recoverable. Shutdown must not clear unresolved finance, advance history beyond unpersisted work, acknowledge unexecuted commands, or mark undelivered critical events complete.

## 20. Finding and Parent-Requirement Traceability

The implementation/completion report must maintain this minimum mapping; expand it to all 49 rows in `completion_evidence.json`.

| Finding / parent responsibility | Required implementation owner | Required proof |
| --- | --- | --- |
| D01-D04 / §§26-27 | Argus launch filter + repository/config | donor-control-flow tests, recency/fallback evidence, parity ledger |
| D05 / §38 | Argus buy safety + runtime watchdog | breaker/reserve/recovery/watchdog tests and live pre-canary balance evidence |
| D06 / §§29,42 | global creator watch + owned dump watch | global intelligence replay + owned Approval/Transfer/sell/catch-up tests |
| D07 / §57 | historical resolver + manual trader | generation-specific v3/v4 route tests + S10 executable evidence |
| D08 / §§31-33 | market-state/quote policy | four-state quote-support matrix and pre-sign refresh tests |
| D09-D10 / §§30,41 | DevBuy/first-buyer/bundle owners | S9 disposition, first-buyer replay, DevBuy known/unknown valuation tests |
| D11 / §§34-40 | finance/executor/post-fill | lifecycle transition, nonce, receipt, business-recovery, post-fill-order tests |
| D12 / §§24-25 | schema/repository | semantic field crosswalk, clean schema creation/reopen/checksum proof; no pre-refactor Argus upgrade |
| D13-D14 / §§19,22,29 | history/discovery/RPC | concurrent range-prefix tests, live WSS/catch-up/replay proof |
| D15-D18 / §§50-54 | alert producers/builders/delivery | six-family tests, true-reason/unknown rendering, first-fill pin |
| D19-D20 / §§44-49 | operator/manual trader | HOLD/cooldown/preset/custody/restart tests |
| D21-D22 / §§50-51 | alert worker/store claim owner | normal/critical cursor/claim/priority/idempotency tests |
| D23 / §§16,46 | config/preflight/manual trader | complete key mapping/EOA collision tests and redacted attestation |
| D24 / §§63-69 rollout | complete runtime | automated + manual Gate G canaries |
| Parent §§14-25 | identity/config/protocol/RPC/schema/token persistence | exact row-by-row parity-ledger proof |
| Parent §§55-62 | ledger/reconcile/metrics/runtime/ops/runbook/cleanup | startup/recovery/ops/static/grep/roll-back proof |

A finding is not closed by a unit test alone. Evidence must prove the producer→consumer→persistence/lifecycle path that the finding names.

## 21. Rollback and Safe-Degradation Contract

This task must leave a tested non-destructive rollback posture.

- Tracked defaults and bot overlay can return new entry/manual buying to disabled/dry-run without deleting durable state.
- Disabling new entry must not disable finance recovery, position reconciliation, Force Sell or independently safe exits for already-owned positions.
- Pending discovery remains separately disableable and is already disabled while S2 is unaccepted.
- Live provenance enrichment may be stopped without converting incomplete evidence to ready. There is no historical Portal enrichment cursor to resume.
- Alert publication can be disabled without changing finance/position truth; undelivered event/delivery state remains inspectable.
- Do not roll an older Argus binary onto this clean-slate schema. Local rollback is a source/config rollback with a newly created local database; preserve any finance-bearing database for separate review rather than deleting it as a rollback shortcut. Shared Pons schema/data is unchanged.
- If the new donor-shaped responsibility owner replaces a reachable bespoke `f46...` path, do not leave both active “for fallback.” Rollback is a code/config deployment rollback, not two competing runtime owners.
- Canary cleanup must leave no newly created unresolved attempt, open/closing position, pending command, active accidental HOLD or critical-delivery backlog.
- Any technical gate that cannot be made safe is `BLOCKED`; do not weaken it to obtain a green rollout.

**Pattern reference:** current Pons staged enable/dry-run operation, shared migration checksum authority, Argus finance recovery journal and `Resources-tracked/deploy/Argus_Arc_Runbook.md`.

## 22. Testing and Verification — Implementation First, Then Tests

Follow `AGENTS.md`: complete and re-read runtime changes before writing/running tests.

### 22.1 Focused behavioral suites

Inspect the gitignored local test tree and extend the nearest tests for every changed seam. Required coverage includes:

- identity/config overlay and redaction;
- protocol/ABI/preflight;
- provider fallback/capability/backpressure;
- current WSS/catch-up/replay boundary;
- historical concurrent fallback ordered-prefix commit/restart;
- launch filter deadline/cancellation/alert-vs-buy separation;
- 24h recent-launch policy and cold-start fallback;
- social/fingerprint/ticker;
- provenance complete/incomplete/conflict/timeout and shared-work cancellation;
- creator graph bootstrap/precedence/global exit;
- creator supply and DevBuy unknown/known valuation;
- four quote-support states;
- buy safety breaker trip/pause/reset/watchdog;
- dry-run/no-sign/no-approval;
- signed-no-broadcast permanent isolation;
- live allowance/Permit2/nonce/recovery;
- receipt settlement and quote/native gas domains;
- confirmed-buy business-projection failure and restart repair;
- post-fill arm-before-publication;
- first-buyer canonical order/unresolved replay;
- no standalone first-buyer family;
- S9 bundle unknown/N/A/validated cases;
- owned-position Approval/Transfer/catch-up/exact-sell signals;
- exit racer first-wins, TP ladder, trailing, max-hold, creator/dump and partial basis;
- HOLD immediate suppression but no entry suppression, expiry/prune/Force Sell;
- Force Sell cooldown and single EXECUTION result;
- manual locks/cooldowns/custody/owner isolation;
- historical v3/v4 manual routing and unsupported/unavailable failures;
- exact six alert families;
- normal/critical claim ownership and cursor seeding;
- Pons-shaped launch/trade/exit/execution golden formatting;
- unknown-not-zero and true exit reason;
- Telegram caption/message fallback and callback byte bounds;
- first automated live-fill pin idempotency;
- startup recovery/task death/shutdown;
- periodic balance/position reconciliation;
- migration rehearsal only if schema changed.

### 22.2 Donor regressions

Run unchanged Pons selectors covering every donor component touched or copied/adapted. The goal is not to make Argus share Pons state; it is to prove donor behavior was understood and no shared seam regressed.

Any “pre-existing” failure must be reproduced on the untouched baseline or classified with exact current evidence. Do not dismiss failures because they are inconvenient.

### 22.3 Static/config/schema gates

Run at minimum:

- `poetry run mypy src/`
- `poetry run black src/ --check`
- `poetry run ruff check src/`
- effective config loading for API + Argus bot overlay;
- clean schema creation/reopen and migration checksum inspection (no pre-refactor Argus upgrade);
- CLI import/startup validation;
- `git diff --check`;
- final native `git diff` / `git status` review.

## 23. Runtime and Live Acceptance

Use the normal isolated path: `scripts/deploy_development.sh --argus-arc` and the existing Argus service/runbook. Do not use ad-hoc scripts as production proof.

Before live capital:

1. all 49 closure rows are PASS/N/A except gates requiring live proof;
2. schema/config/preflight PASS;
3. dynamic live-intake boundary plus local creator-graph bootstrap PASS; no historical Portal readiness gate;
4. provider/fee/route readiness PASS;
5. signer custody attestation PASS;
6. no unresolved live financial attempt;
7. ordinary dry-run proof PASS;
8. signed-no-broadcast + restart proof PASS;
9. normal/critical Telegram delivery and callbacks PASS;
10. buy-safety/position/exit supervision health PASS.

### Authorized automated canary

Parent F100 already authorizes the bounded implementation/canary live spike once technical gates pass. Do not request another owner approval for Gate G.

Re-read fresh automated signer balances and effective spend/reserve config. Create **at most one** new automated live position using the runbook's bounded configured sizing.

Prove:

- fresh Portal #7 discovery;
- quality/admission;
- buy-safety pass;
- current route/tax/quote refresh;
- durable intent/allowance/nonce;
- real broadcast/receipt;
- exact settled position/basis;
- post-fill supervision armed;
- first-buyer/ledger state;
- TRADE Telegram and first-fill pin;
- process restart;
- finance/business/position/watcher restoration without duplicate action;
- real close through an organically reached automatic exit or authorized Force Sell if no safe automatic exit occurs;
- receipt/P&L/position closure;
- exit/execution Telegram;
- no unresolved journal/closing position left behind.

Do not change strategy thresholds to manufacture an automatic exit.

### Authorized manual canary

Using the owner-mapped `ARGUS_ARC_MANUAL_KEY` wallet and configured presets:

- queue one manual Buy through Telegram;
- prove per-user ownership, journal/nonce/allowance/receipt;
- prove TRADE alert;
- restart/reconcile if needed;
- queue a manual Sell through Telegram;
- prove it can select only that user's position and settles cleanly.

If the selected token is historical, this canary must exercise the supported historical route only after S10 proves it executable.

### Gate H

Do not enable unrestricted normal production as part of this task unless the owner separately instructs it. The task ends **deployment-ready** with a PASS/blocked report so the owner can proceed to production cutover.

## 24. Acceptance Criteria

The task is PASS only when all of the following are true:

1. Every parent §14-§62 responsibility is classified and runtime-closed.
2. Every semantically applicable capability has an exact Pons/shared pattern reference and donor behavior is preserved unless an Arc-specific divergence is evidenced.
3. No current bespoke Argus implementation remains authoritative merely because it was landed in `f46...`.
4. Launch quality, provenance, creator graph/supply/dev-buy, market state and quote policy are donor-parity complete.
5. Buy safety/circuit breaker/EOA watchdog are implemented.
6. Post-fill has an explicit durable orchestrator.
7. Owned-position creator/dump watch has donor-equivalent low-latency/catch-up coverage.
8. Exit strategy/supervision is first-wins, restart-safe and complete.
9. HOLD/Force Sell/manual trading match donor semantics with Arc units/custody.
10. Historical manual routing is exact-generation v3/v4 and fail-closed.
11. Active alert families are exactly six; delivery priority/claim ownership is correct; Telegram presentation is Pons-structured and Arc-native.
12. Finance journal/nonce/recovery hardenings survive the refactor.
13. Runtime contains every required lifecycle owner and critical task death is visible/fatal as appropriate.
14. Pons/shared regressions are clean.
15. Automated and manual bounded live canaries pass.
16. No unresolved finance, closing positions, stale command, unsafe HOLD, or critical delivery backlog remains after canary cleanup.
17. `completion_evidence.json` and `parity_ledger.json` reflect the final source, not the pre-remediation state.
18. The completion report states the exact commit SHA and confirms the system is ready for owner production deployment.

## 25. Non-Acceptance / Regression Traps

Reject the implementation if it:

- keeps the current Arc monoliths and merely adds tests/comments around them without restoring missing donor responsibilities;
- treats the parent TDD as optional context or the old short remediation as the whole task;
- rewrites the financial journal/RPC stack without a proven defect;
- creates duplicate RPC, Redis, SQLite, Telegram sender, queue, nonce or finance authorities;
- weakens creator-history/provenance readiness to make buys happen;
- preserves the hardcoded 30-day prior-launch policy without owner evidence;
- omits the buy circuit breaker/EOA watchdog;
- treats global creator watch as a substitute for owned-position dump watch;
- treats Transfer/Approval alone as a proven market sell when exact sell evidence is required;
- leaves manual/historical execution Portal #7-only;
- conflates unsupported route with unavailable state;
- invents bundle scores or fixed stop loss;
- lets HOLD suppress entry or waits for worker processing before the hold becomes effective;
- lets Force Sell/manual/auto ownership cross;
- leaves duplicate terminal alerts;
- keeps `ARGUS_ARC_FIRST_BUYERS` active;
- lets critical exit/execution alerts sit behind launch backlog;
- reports unknown history/provenance as zero/clean;
- copies Pons ETH/WETH/Robinhood numeric values or URLs into Arc;
- changes are not confined to the authorized clean-slate Arc migration/schema set;
- claims PASS from source/tests without the authorized live canaries.

## 26. Deliverables and Evidence

Update production source/config/docs plus the existing gitignored evidence root:

`playground/out/argus_arc_pons_port/`

At minimum refresh:

- `parity_ledger.json`
- `precode_drift_register.json`
- affected S1-S10 evidence
- `live_intake_boundary.json`
- `local_creator_graph_bootstrap.json`
- `mutable_protocol_authority_refresh.json`
- `pending_backpressure_isolation.json`
- `financial_lifecycle_recovery.json`
- `operator_finance_recovery.json`
- `argus_first_fill_pinning.json`
- `multi_quote_accounting.json`
- `execution_mode_isolation.json`
- `argus_arc_namespace_isolation.json`
- `pons_history_pitfalls_crosswalk.json`
- `effective_config_cutover.json`
- `completion_evidence.json`

Do not store secrets, provider credential URLs, signed raw transactions, cookies or auth headers in evidence.

Final completion chat must contain:

- exact final SHA and changed files;
- parent §14-§62 closure matrix;
- Pons→Argus donor disposition matrix;
- schema/migration decision;
- config/effective-mode proof;
- live intake boundary and local creator-graph bootstrap;
- live current-discovery latency/replay proof;
- quality/provenance/buy-safety proof;
- finance/recovery proof;
- exit/watch/HOLD/manual proof;
- Telegram six-family/priority/pinning proof;
- Pons/shared regression results;
- automated/manual canary transaction references;
- every `BLOCKED`/`NOT_APPLICABLE_PROTOCOL_SPECIFIC` item;
- rollback state and explicit “deployment-ready” or “not deployment-ready” verdict.

## 27. Mandatory Pre-Code Claim Verification Gate

Before editing `src/`, re-open current HEAD and verify every material claim in this task:

- every Pons donor path/symbol;
- every Argus target path/symbol;
- effective config keys/defaults/overlays;
- migration head and canonical schema;
- current event triggers/consumer claim guards;
- current financial/operator/position states;
- local gitignored tests;
- accepted S1-S10 artifacts;
- historical Pons pitfall crosswalk;
- parent §§14-§62.

This is a drift check, not permission to restart architecture design. If current HEAD materially contradicts a claim, append the exact discrepancy to `precode_drift_register.json` and stop only the affected slice before editing it. Do not silently reinterpret the task.

If no material contradiction exists, proceed directly with implementation. Do not return a shortened implementation plan that replaces this contract. The plan may organize execution order, but it must preserve every responsibility and donor pattern above.

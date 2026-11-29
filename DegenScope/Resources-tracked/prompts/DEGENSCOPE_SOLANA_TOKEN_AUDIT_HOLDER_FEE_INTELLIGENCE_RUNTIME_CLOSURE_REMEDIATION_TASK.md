# TASK — Solana Token Audit / Holder Graph / Fee Intelligence Production Runtime Closure Remediation

## 1. Task Metadata

- **Repository:** `0x00SAM/DegenScope-V2-Production`
- **Target branch:** `main`
- **Failed implementation under review:** `df38aff196413105729200b4628395e9dac20d79`
- **Original implementation contract:** `Resources-tracked/prompts/DEGENSCOPE_SOLANA_TOKEN_AUDIT_HOLDER_FEE_INTELLIGENCE_INTEGRATION_TASK.md`
- **Provider evidence authority:** `Resources-tracked/Pump_GMGN_probe.md` and the closed Atlas findings in the original task
- **Structural navigation authority:** `PYTHON_TREE.md`, then current source/config/schema
- **Task type:** production runtime closure / corrective refactor
- **Priority:** P0
- **Capital safety:** do not enable signer, broadcaster, live buy/sell, or capital execution
- **Tests:** repository-local tests may remain intentionally gitignored; do not change `.gitignore` or force-add them merely for this task
- **Remediation authority:** **this file is the single post-implementation remediation, verification, soak, replay, restart, and final-integrity authority for this phase. DegenScope is past the historical CALLGRAPH prompt-pack phase. Do not create or update `call_graph/prompts/callgraph_prompt_pack/*` addenda for this work. Any defect, verification obligation, or final-integrity requirement discovered from this implementation belongs here.**
- **Done-when:** the originally requested Pump + GMGN + Atlas intelligence lifecycle actually runs end-to-end with providers enabled; schema/repository contracts agree; missing evidence remains unknown rather than zero/safe; holder clusters obey the conservative relationship contract; CALLGRAPH and baseline both acquire/use/freeze the new evidence; outcome and counterfactual linkage is real; restart/stream/degradation behavior works; all runtime/soak/final-integrity obligations in this file pass; and the original 173-point acceptance contract is truthfully satisfied or explicitly blocked by a genuine external provider limitation.

---

# 2. Execution Directive

This is a **closed remediation contract** produced from post-implementation source verification. Do not repeat the HAR research or redesign the feature from scratch.

The prior implementation introduced useful contracts, modules and schema concepts, but it is **not production-complete**. Several runtime paths are internally inconsistent or unreachable. Fix the existing implementation in place, preserving correct work and deleting/replacing only the defective or duplicate paths.

Do not make the verification pass succeed by leaving GMGN/Atlas disabled. The final deterministic runtime harness must enable the new providers with controlled fixtures/stubs and exercise the real lifecycle composition. Provider configuration may remain conservatively disabled in production `config.yaml` until operator rollout, but **enabled runtime must be valid**.

Do not silently weaken the original task. The following remain mandatory:

- Pump-first CALLGRAPH audit acquisition;
- GMGN-first baseline audit after existing cheap gates;
- Atlas Core as broad structural intelligence for the qualified research cohort;
- bounded Atlas Expansion with unbiased control sampling;
- one GMGN HTTP lifecycle + one GMGN WSS lifecycle;
- one Atlas HTTP lifecycle + one shared Atlas Socket.IO lifecycle;
- no second Pump client;
- truthful point-in-time availability;
- longitudinal checkpoints;
- observe/shadow by default for unvalidated new filters;
- outcome measurement for both would-pass and would-reject cohorts;
- Strategy-V3/Feature-V4 hard-eligibility isolation;
- no action fan-out from research-only V5 audit evidence;
- no false zero / false safe semantics;
- no cross-provider fee semantic collapse.

Do not defer any known remediation or verification item to CALLGRAPH Prompt 18, Prompt 19, or a newly authored downstream prompt. If a local defect blocks the required evidence, fix it in this task and rerun the relevant verification here.

---

# 3. Closed Verification Findings Matrix

Treat these findings as already established from current source at `df38aff...`. Claim-verify the exact current seam before editing, but do not spend the task rediscovering them.

| ID | Severity | Verified defect | Required consequence |
| --- | --- | --- | --- |
| `TA-R001` | P0 | Migration 039 and `TokenAuditRepository` use incompatible column contracts for holder observations, funding edges, graph snapshots/membership, cluster summaries/members/classifications/lineage and policy evaluations. | Reconcile schema + repository under one canonical contract. Existing migrated DBs require a new migration; do not edit an applied 039. |
| `TA-R002` | P0 | `TokenAuditRepository.record_holder_observations()` writes names such as `wallet_address`, `holder_rank`, `supply_pct_observed`, etc., while 039 created `wallet`, `rank`, `percentage`, etc. Similar mismatches exist across multiple methods. | Real migrated-SQLite integration tests must execute every repository write/read method; no mocks-only proof. |
| `TA-R003` | P0 | 039 adds only `audit_snapshot_id` and `cluster_snapshot_id` to `callgraph_call_outcomes`; the implementation/walkthrough refers to frozen audit/cluster/fee/evaluation linkage that the migration does not actually provide. | Define one authoritative normalized outcome-link contract for CALLGRAPH, Event Intelligence and Pump outcomes; migrate non-destructively. |
| `TA-R004` | P0 | `call_graph/outcomes.py` and `pumpfun/outcomes.py` query nonexistent token-audit columns (`audit_snapshot_id`, `cluster_snapshot_id`, `chain_id`, `observed_at`, etc.) and swallow failures in broad `except Exception`. | Use the actual repository/API contract; remove silent failure. Outcome linkage must be test-proven. |
| `TA-R005` | P0 | Baseline `intelligence/signal_outcomes.py` was not integrated, so the audit shadow-rejected cohort is not actually part of the existing Event Intelligence denominator. | Extend the existing policy/outcome ledger; do not create a parallel denominator. |
| `TA-R006` | P0 | Nullable holder/audit fields were repeatedly converted to `0`/`False` in canonical contracts, GMGN models/parsers, graph fusion and repository hydration. | Restore three-state/nullable epistemics: absent ≠ 0, unknown authority ≠ disabled/renounced/safe. |
| `TA-R007` | P0 | `HolderSnapshotRow.is_dev/is_sniper/is_bundler` default to `False`; provider absence therefore becomes a negative observation. | Make them `bool | None`; persist coverage/presence. |
| `TA-R008` | P0 | GMGN models default holder concentration, role rates, fees, activity counters and safety flags to zero/safe. Parser uses `or 0.0`. | Make provider fields nullable independently and preserve missingness/coverage. |
| `TA-R009` | P0 | Holder-cluster engine currently unions any direct edge between private wallets into BFS connected components. This violates the required strong-evidence private-cluster rule. | Implement pair-level relationship classification and only union strong/corroborated private relationships. Keep raw direct components separately. |
| `TA-R010` | P0 | Pump shared-funder evidence and Atlas intermediary/behavioral evidence are not actually incorporated into the private-cluster union criteria. | Fuse typed Pump funding, Atlas links/intermediaries/behavioral, and GMGN roles before cluster materialization. |
| `TA-R011` | P0 | `graph_fusion.py` looks for generic funding keys but the accepted Pump response uses `fundingSource.funder`, `funderName`, `funderType`, `amount`, `signature`, `timestamp`. | Normalize the captured exact Pump funding contract. |
| `TA-R012` | P0 | Hidden/system and infrastructure semantics remain error-prone. Current classifier can classify generic DEX/contract-tagged wallets as hidden and contains an address-suffix heuristic inappropriate for arbitrary holder wallets. | Separate hidden balance owners from infrastructure mediators; use evidence-based classifications only. |
| `TA-R013` | P0 | `KNOWN_INFRASTRUCTURE_ADDRESSES` contains placeholder/unverified address literals. | Remove guessed/placeholder addresses. Known entities must come from provider-qualified evidence or a tracked verified registry. |
| `TA-R014` | P0 | Cluster-level economics fields exist conceptually but are not materialized: cluster PnL, cost basis, buy/sell activity, net flow, fee footprint, synchronized entry/exit context. | Implement bounded cluster economics from Pump PnL/GMGN detailed holder/trade evidence where coverage permits. |
| `TA-R015` | P0 | GMGN specialized route implementations do not match the accepted HAR routes. Examples: detailed holders/trades/multi-window paths differ from `Pump_GMGN_probe.md`; required holder-stat/top-buyer coverage is incomplete. | Implement the exact saved contracts; no invented substitutes. |
| `TA-R016` | P0 | GMGN aggregate parser does not map the canonical captured names (`top_10_holder_rate`, `dev_team_hold_rate`, `top70_sniper_hold_rate`, `top_bundler_trader_percentage`, etc.) reliably. | Add fixture-proven mapping for captured response shape and explicit adapter version. |
| `TA-R017` | P0 | GMGN WSS compact mapping is wrong (`trf` was captured as trade fee, not tx/base fee; fresh-wallet key was `r_fw`) and subscription shape does not match captured `data:[...]` contracts. | Correct compact keys and per-channel subscription payloads from `Pump_GMGN_probe.md`. |
| `TA-R018` | P0 | GMGN WSS subscribes only a narrow `token_stat` shape and omits required live token-page/general-stat/tag/trade/holding/transfer coverage. | Implement the selected exact public token channels needed by consumers, with dynamic refcounted subscription reasons. |
| `TA-R019` | P0 | `web/main.py` registers `.stop` cleanup on GMGN and Atlas stream clients, while the implemented clients expose `.close`. | Align lifecycle interface and prove enabled startup/shutdown. |
| `TA-R020` | P0 | Atlas Socket.IO discards every binary WebSocket frame, while the captured Atlas live events include binary protobuf attachments. | Implement complete Socket.IO binary-event attachment assembly or use a proven async Socket.IO client. |
| `TA-R021` | P0 | Atlas client only handles a subset of Engine.IO/Socket.IO lifecycle; unsubscribe is local only; subscription count is hardcoded; namespace/ACK/binary state is incomplete. | Implement full negotiated lifecycle, server unsubscribe if contract exists, reconnect/resubscribe and config-owned holder count. |
| `TA-R022` | P0 | Atlas configured socket host differs from the captured `ws-eu.insightx.network` endpoint; HTTP Origin also differs from captured `https://embed.insightx.network`. | Use the accepted captured contract as default adapter configuration; capability-detect changes. |
| `TA-R023` | P0 | Atlas protobuf decoder assigns semantic meaning using heuristic field guesses and returns numeric zero on undecodable values. | Use schema/message-aware decoding from captured/frontend descriptors where available; otherwise bounded message-specific decoder with fixture parity and unknown state. |
| `TA-R024` | P0 | `scopedex/worker.py` calls Atlas methods named `get_token_holders/get_token_links`, but implemented client exposes `get_top_holders/get_holder_links`. | Replace with one typed interface and remove broad exception masking. |
| `TA-R025` | P0 | ScopeDex audit persistence catches broad exceptions, so schema/client failures silently degrade into “optional missing” and hide broken integration. | Catch typed provider degradations only; programming/schema-contract defects must fail tests and surface health. |
| `TA-R026` | P0 | ScopeDex generic audit path also launches Pump aggregate audit for baseline candidates, contrary to the design that GMGN is baseline P0 and Pump remains its pre-existing origin/launchpad owner. | Remove unconditional new Pump aggregate spend from baseline generic audit path; retain existing Pump-origin behavior where already required. |
| `TA-R027` | P0 | Pump `holder_pnl_batch()` implementation uses an invented GET-style advanced-api route; accepted capture was `POST https://profile-api.pump.fun/pnl/coin/{mint}/holders`. | Implement exact captured method/host/body through the shared Pump client. |
| `TA-R028` | P0 | Pump market-activity implementation does not match the accepted `/v1/coins/{mint}/market-activity` contract. | Correct route from saved probe and fixture-test windows. |
| `TA-R029` | P0 | No CALLGRAPH runtime file was wired to schedule Pump audit/Atlas Core for each fresh episode; V5 feature keys are definitions but no real V5 materialization/consumer path exists. | Add the actual CALLGRAPH research acquisition/materialization path while keeping Strategy V3 explicitly on V4. |
| `TA-R030` | P0 | No longitudinal Pump/Atlas 5m/15m/30m/60m/120m/240m checkpoint lifecycle was completed. | Reuse durable CALLGRAPH/outcome scheduling ownership; missed current-only Pump checkpoints remain missed rather than backfilled with later state. |
| `TA-R031` | P0 | Atlas Core broad qualified cohort and Atlas Expansion unbiased control sampling are not fully persisted as denominator states. | Persist eligible/not-sampled/sampled/partial/unavailable/completed with sampling version/probability. |
| `TA-R032` | P0 | Fee engine treats provider `tx_fee` as base or synthesizes 5000-lamport-per-trade base even when separability/signature count is unproven. | Base network fee exists only with explicit separable evidence. Raw tx/gas fee remains raw provider evidence otherwise. |
| `TA-R033` | P0 | Fee engine compares provider total (which may contain protocol/app/trade fees) to only priority+tip+base and can classify expected semantic differences as inconsistency. | Provider totals remain auxiliary; portable 3-component consistency must not assume equality to provider aggregate total. |
| `TA-R034` | P1 | Average priority “micro-lamports” is derived from total priority fee / tx count, but micro-lamports-per-CU cannot be inferred without compute-unit limits. | Remove/rename the metric unless CU-limit evidence exists. |
| `TA-R035` | P0 | Cluster reconciliation helper has a one-sided `< 0.001` predicate instead of absolute tolerance. | Use `abs(residual) <= tolerance` consistently. |
| `TA-R036` | P1 | Cluster lineage implementation is simplified best-match logic and does not fully represent merge parents/split children and exact predecessor/successor overlap. | Complete the lineage contract and persist it using the canonical schema. |
| `TA-R037` | P0 | Token-audit policy evaluation IDs are random UUID-derived rather than stable/idempotent for the same candidate/snapshot/policy/cutoff. | Use stable semantic evaluation identity and DB uniqueness. |
| `TA-R038` | P0 | Audit policy currently evaluates numeric defaults that may represent missing provider data. | Evaluate thresholds only for available compatible metrics; missingness is a separate state/reason. |
| `TA-R039` | P0 | Outcome lookup helpers and Pump alert context code contain broad `except Exception: pass`, masking programming/schema errors and producing no linkage. | Replace with typed degradation plus visible metrics/logging; never silently swallow contract bugs. |
| `TA-R040` | P0 | Enabled-provider end-to-end runtime was not exercised by the reported focused tests; providers are disabled in normal config, allowing lifecycle defects to remain hidden. | Add a deterministic enabled-provider application mini-soak with real migrated SQLite and provider fixtures/stubs. |
| `TA-R041` | P0 | Reported SQLite `integrity_check`/`foreign_key_check` proves DB structural integrity only; it does not prove repository SQL matches table columns. | Run every repository CRUD path against a migrated DB. |
| `TA-R042` | P0 | Reported lint/mypy/compileall do not prove dynamic SQL, WSS protocol or runtime method-name compatibility. | Keep static gates but add runtime seam tests. |
| `TA-R043` | P0 | `TokenAuditRepository.record_holder_observations()` can invent a snapshot ID even when no matching parent snapshot exists, conflicting with FK semantics. | Require a real canonical parent snapshot or create it transactionally; never invent an orphan reference. |
| `TA-R044` | P0 | Alert formatter exists, but the task requires internal decision/research integration across all six baseline product families, not only presentation. | Trace and test each exact evaluator/producer → audit policy → outcome link. |
| `TA-R045` | P0 | Provider/audit/cluster health and denominator coverage are not sufficiently integrated into runtime health. | Add capability, queue, latency, coverage, schema-drift, stream and sampling metrics. |
| `TA-R046` | P0 | Durable catch-up/restart obligations were created conceptually but live subscription reasons/checkpoint obligations are not fully reconstructed after restart. | Implement leased durable work and restart reconstruction from canonical active states. |

---

# 4. Preserve What Is Correct

Do not throw away correct work merely because runtime closure failed. Preserve/refine where source verification confirms it:

- the provider-neutral intent of `contracts/holder_graph.py`;
- dedicated `TokenAuditRepository` ownership rather than bloating `PersistenceStore`;
- separate Pump/GMGN/Atlas provider modules;
- existing shared Pump client lifecycle;
- existing ScopeDex cheap-gate ordering;
- V4 Strategy-V3 isolation principle;
- central observe/shadow/live audit-policy concept;
- dedicated holder graph and fee-analysis modules;
- normalized graph snapshot membership tables rather than giant JSON membership blobs;
- hidden/system vs infrastructure-mediator conceptual split;
- compact Telegram presentation intent;
- capital safety and pre-existing Scalping/Fortress semantics.

Refactor defective implementations behind these boundaries instead of adding parallel “fixed” modules.

---

# 5. Migration / Persistence Closure

## 5.1 Do not edit applied Migration 039

Assume 039 may already exist in operator databases. Create the next actual migration number after claim-verifying current `main` (expected 040 if no intervening migration).

The corrective migration must be non-destructive and safe for:

1. fresh DB created from authoritative `schema.sql`;
2. DB at 038 then applying 039 + corrective migration;
3. DB where 039 is already applied and may contain rows.

Do not delete 039-era evidence. If table rebuild is required, copy data with explicit compatible field mapping and preserve unmappable raw/provenance evidence.

## 5.2 Choose one canonical schema and make every layer agree

Reconcile:

- migration DDL;
- `schema.sql`;
- `sqlite.py` required table/column/index verification;
- `contracts/holder_graph.py`;
- `TokenAuditRepository` SQL;
- CALLGRAPH/Pump/Event Intelligence link consumers.

Use names that distinguish provider vs reconstructed metrics and event cutoff vs availability.

## 5.3 Canonical bitemporal snapshot fields

Every applicable audit/fee/graph/cluster snapshot must retain:

- chain/token identity/mint;
- provider and route;
- adapter version;
- semantic-definition version;
- provider schema/payload hash;
- `event_cutoff_at` / provider observation time as applicable;
- `received_at`;
- `available_at`;
- capability state;
- coverage/partial state;
- window/accumulation semantics;
- venue/phase where relevant;
- source evidence IDs/provenance.

Historical Atlas evidence fetched later must not masquerade as evidence available to the live decision.

## 5.4 Outcome-link authority

Implement one normalized, durable linkage contract usable by:

- CALLGRAPH call/episode outcomes;
- Event Intelligence signal outcomes;
- Pump outcomes.

Prefer a dedicated linkage table if that avoids dangerous rebuilds of established outcome tables. It must support at least:

- lane / outcome identity;
- candidate/episode identity;
- decision cutoff;
- audit snapshot ID;
- cluster snapshot ID;
- fee snapshot ID;
- audit-policy evaluation ID;
- linkage type (`available_at_decision`, `historical_cutoff_research`, etc.);
- created/available times;
- foreign-key-valid snapshot/evaluation references.

If 039 direct CALLGRAPH columns remain, designate one authority and avoid two live writers with inconsistent semantics.

---

# 6. Restore Truthful Missingness

Across contracts, adapters, fusion, persistence hydration and formatter:

- nullable provider percentages/counts/fees remain `None` when absent;
- nullable provider booleans remain `None` when absent;
- unknown mint/freeze authority is not `disabled=True`;
- absent honeypot/blacklist evidence is not `False` unless provider explicitly reports false;
- absent holder role is not `False` when the field was not present;
- missing fees/counters are not zero;
- optional presentation may render `unknown`, but internal policy must retain reason/coverage.

Replace `x or 0.0` and similar patterns on evidence fields with explicit parsing.

Threshold evaluation occurs only when the corresponding semantic metric is available and compatible. Missing required-for-a-particular-shadow-rule evidence produces an explicit `unavailable_for_rule` reason, not a pass or reject fabricated from zero.

---

# 7. Pump Contract Closure

Use the exact accepted contracts in `Resources-tracked/Pump_GMGN_probe.md`:

- aggregate audit: `GET https://advanced-indexer.pump.fun/in-memory-coin/{mint}`;
- detailed holders: `GET https://advanced-api-v2.pump.fun/coins/top-holders/{mint}`;
- market activity: captured `/v1/coins/{mint}/market-activity` contract;
- holder PnL batch: captured `POST https://profile-api.pump.fun/pnl/coin/{mint}/holders` contract.

Extend the existing shared `PumpApiClient`; no second client.

Repair detailed-holder normalization fully:

- `address` → wallet;
- `amount` → token amount;
- ordered array position → rank when provider rank is ordering;
- `isDev/isSniper/isBundler` nullable observed flags;
- `enteredAt` correct seconds-vs-milliseconds semantics from captured data;
- `fundingSource.funder/funderName/funderType/amount/signature/timestamp` typed and persisted;
- `totalHolders` preserved;
- no invented percentage.

Provider Top-10 remains separate from reconstructed visible concentration.

---

# 8. GMGN Contract Closure

Implement exact saved REST contracts, including the routes established in `Pump_GMGN_probe.md`:

- `POST /mrwapi/v1/multi_token_full_info`;
- `GET /api/v1/token_stat/sol/{mint}`;
- `GET /vas/api/v1/token_holder_stat/sol/{mint}`;
- `GET /vas/api/v1/token_holders/sol/{mint}`;
- `GET /api/v1/tokens/top_buyers/sol/{mint}`;
- `GET /vas/api/mul-region/token_trades_v2/sol/{mint}`;
- `POST /api/v1/mutil_window_token_info`.

Normalize captured aggregate keys exactly, including holder count, Top-10, dev team, creator, sniper, bundler, bot/degen, fresh-wallet, private-vault and fee fields.

Correct WSS mappings:

- `pf` = priority fee;
- `tf` = tip fee;
- `trf` = trade fee (not base/tx fee);
- `tof` = provider total fee;
- `r_fw` = fresh-wallet rate;
- preserve all other compact keys with adapter-versioned mapping from the saved probe.

Implement exact channel subscription payloads. At minimum support the consumer-required captured token channels such as `token_general_stat_num`, `token_page`, `token_stat`, `token_activity_info_all`, `token_trade_stat`, `token_holding`, `token_tag_holding`, `token_transfer`.

One socket only. Dynamic reasons/refcounts. Reconnect/resubscribe. Typed unsubscribe behavior. Never use personal following/order channels.

Microbatching must respect configured **maximum batch size** even under a burst; do not flush an arbitrarily large pending set. Protect throttle state against concurrent races.

---

# 9. Atlas HTTP / Protobuf / Socket.IO Closure

Use captured default contract:

- HTTP: `https://atlas.insightx.network`;
- captured request Origin: `https://embed.insightx.network`;
- Socket.IO: `wss://ws-eu.insightx.network/socket.io/?EIO=4&transport=websocket`.

Do not hardcode captured session/embed identifiers.

## HTTP

Implement holders, links, intermediaries and behavioral responses with message-specific decoding and exact field semantics. Preserve unknown fields/enums.

If frontend-delivered protobuf descriptors can be legitimately recovered, prefer generated/dynamic message definitions. If not, the custom decoder must be message-schema-aware and fixture-proven; a generic wire-type parser plus field-number guesses is not production evidence.

Never return numeric zero merely because a wire value could not be decoded.

## Socket.IO

Implement a complete Engine.IO v4 / Socket.IO lifecycle or use a proven compatible library:

- Engine.IO open;
- namespace connect and confirmation;
- server ping/pong using negotiated interval/timeout;
- event packets;
- ACK IDs where used;
- binary event packet (`45`) attachment count/placeholders;
- subsequent binary-frame assembly;
- malformed/incomplete attachment reset;
- disconnect/error packets;
- reconnect/resubscribe;
- dynamic subscribe/unsubscribe;
- config-owned holder count (not hardcoded 275).

Binary `holder:updated` / `transfer:new` evidence must reach canonical persistence/fusion. Do not discard bytes.

---

# 10. Holder Graph / Cluster Algorithm Closure

Keep two topology products distinct:

1. `atlas_direct_component_v1` — descriptive connected components of raw eligible direct graph;
2. `atlas_private_relationship_cluster_v1` — conservative adverse/private relationship clusters.

A private pair may union only when supported by one of the closed strong-evidence rules, after infrastructure suppression:

1. same observed private/non-infrastructure funder;
2. same private/non-infrastructure intermediary;
3. reciprocal direct transfer A→B and B→A;
4. same holder pair linked through at least two distinct transferred asset identities;
5. direct holder link independently corroborated by shared-funder/private-intermediary evidence.

A single uncorroborated direct transfer **does not** create a private cluster.

A behavioral tag alone does not union wallets.

Persist pair-level classification/reason/evidence so clustering is auditable.

## Hidden vs infrastructure

- Hidden/system balance owners: verified bonding-curve/system escrow, AMM/LP vault/pool inventory, burn/dead, lock/vesting/system contract when evidence supports it.
- Infrastructure mediators: CEX, router, bridge, DEX service, launchpad service, high-activity known service. They are suppressed as relationship bridges but their balance is not automatically “hidden”.

Remove all placeholder/guessed address literals. Provider-qualified labels or a tracked verified registry are required.

## Coverage reconciliation

For bounded holder coverage:

`private_cluster_supply_pct_observed + hidden_system_supply_pct_observed + other_unclustered_supply_pct_observed ≈ holder_covered_supply_pct`

Use absolute tolerance. Do not claim 100% unless actual coverage is 100%.

Persist every covered holder's classification bucket/reason/evidence.

## Cluster economics

For bounded research cohorts, materialize when evidence exists:

- member/cluster realized and unrealized PnL;
- cost basis;
- entry-time dispersion;
- synchronized buys/sells;
- buy/sell volume and net flow;
- share of observed trading activity;
- priority/tip/separable-base fee footprint;
- fee/tip behavioral similarity.

Missing data remains missing.

## Lineage

Persist predecessor/successor, overlap count/Jaccard, added/removed members, supply delta, merge parents and split children. Cluster snapshot IDs are content-addressed; lineage is separate.

---

# 11. Fee Integrity Closure

The portable model is:

1. priority fee;
2. builder/private-orderflow/Jito-style tip;
3. separable Solana base network transaction fee.

Protocol, DEX, creator, app/UI and provider aggregate fees remain auxiliary accounting evidence.

`base_network_fee` may be populated only when it is independently known or can be reconstructed from actual signature/base-fee evidence. Do not call a provider `tx_fee`/`gas` field “base” unless its semantics prove priority is excluded. Do not synthesize one base-fee charge per trade unless transaction/signature semantics justify it.

Do not require provider aggregate `total_fee` to equal the portable three-component sum.

Remove/rename priority-fee “micro-lamports per CU” style statistics unless compute-unit limit evidence exists.

Same-window ratios and cumulative deltas must validate:

- same provider semantic version;
- same accumulation basis/window;
- same venue/phase where required;
- monotonicity or explicit reset/correction;
- no double counting.

`fee_activity_consistency_v1` remains observe/shadow and returns `insufficient_baseline` when an empirical baseline is unavailable.

---

# 12. CALLGRAPH Runtime Closure

The current V5 definitions are not completion. Build the actual producer path.

For each exact fresh-live canonical CALLGRAPH episode/token:

- schedule Pump aggregate audit asynchronously as soon as mint is known;
- schedule Atlas Core holders + links asynchronously;
- persist point-in-time results;
- materialize audit-enriched V5 research snapshot when evidence becomes available;
- explicitly keep Strategy V3 selecting Feature V4 for hard eligibility;
- no audit update may create a second alert/shadow/outcome/intent authority;
- V5 must have explicit research consumers; it cannot be dead registry entries.

Longitudinal checkpoints required:

- initial/call cutoff;
- 5m;
- 15m;
- 30m;
- 60m;
- 120m;
- 240m;
- optional 24h where existing outcome lifecycle supports it.

Reuse durable scheduling/obligation ownership. Do not create another timer engine.

Pump aggregate is current-state only: if 15m was missed and first fetch occurs at 25m, record `unavailable_missed_checkpoint`; never label the 25m state as 15m.

Atlas historical catch-up may populate a missed event cutoff only when returned cutoff/indexing state supports it. Its later `available_at` must remain later, preventing live-decision leakage.

V5 research readers/statistics must explicitly request V5. Strategy-V3 readers must explicitly request V4 rather than “latest”.

---

# 13. Baseline ScopeDex Runtime Closure

Preserve existing cheap admission first. A cheap-rejected candidate generates zero GMGN/Atlas work.

After cheap admission:

- GMGN aggregate is baseline P0 audit source;
- Atlas Core runs concurrently for the qualified research cohort;
- existing Pump origin/provenance work remains where pre-existing logic requires it;
- do **not** add an unconditional Pump aggregate audit to the generic baseline path.

Build one typed audit enrichment result with timeout/late state. Provider timeout is not zero/safe.

Integrate actual audit evaluation into the real producer/evaluator paths for all six requested products, not just formatting:

- Argus Primary / Young Launchpad;
- Move confirmed;
- Mid Reheat;
- New Graduated Moving;
- Early social catalyst;
- Argus Ravn Og Pump / Scope Gainer.

For each, document and test:

`producer/evaluator → cheap admission → GMGN/Atlas work → decision budget → audit policy → production decision mode → persisted evaluation → outcome denominator → longitudinal tracking → compact presentation`

New unvalidated thresholds remain observe/shadow. Only `live_gate` may suppress, and it must remain explicitly disabled unless separately approved.

Do not change existing `max_coordinated_cluster_size`, cabal threshold or ScopeDex raw/wallet-adjusted Top-10 semantics.

---

# 14. Policy / Outcome / Counterfactual Closure

Use stable audit evaluation identity derived from candidate + alert family + policy version + frozen snapshot IDs + decision cutoff (or equivalent deterministic semantic identity).

Integrate baseline audit evaluations into the existing Event Intelligence policy ledger/selection denominator so shadow would-reject candidates continue horizon measurement.

Freeze the exact evidence available at decision. Late historical research evidence is linked separately, not substituted into live-decision evidence.

CALLGRAPH and Pump outcome authorities must use canonical repository/linkage APIs, not ad-hoc SQL against token-audit tables.

Remove broad `except Exception: pass` around linkage. Typed optional-provider failure may degrade; programming/schema error must be visible and fail deterministic tests.

---

# 15. Atlas Expansion Sampling / Research Denominator

If Expansion cannot cover all qualified candidates, implement deterministic persisted sampling.

For each eligible token persist one of:

- not eligible;
- eligible_not_sampled;
- sampled_pending;
- sampled_completed;
- provider_unavailable;
- partial/truncated;
- terminal_failed.

Persist sampling algorithm/version, probability/stratum and selection key. Ordinary control tokens must be represented; do not enrich only already-suspicious tokens.

---

# 16. Durable Work / Restart / Live Stream State

`provider_catchup_obligations` and longitudinal checkpoint work must have a real leased state machine:

- stable obligation ID;
- work kind;
- mint/subject;
- target cutoff;
- state;
- due/next-attempt;
- attempts;
- claim owner + lease expiry;
- terminal state/reason;
- typed last error;
- created/updated times.

On application restart reconstruct GMGN/Atlas subscription reasons from durable active candidate/episode/outcome/checkpoint state. Do not rely solely on in-memory sets/refcounts.

Unique live transfer events are deduped/persisted. Holder updates coalesce current state but material checkpoints remain durable. Do not rewrite the entire 250-holder graph for every stream frame.

---

# 17. Observability / Capability Closure

Integrate GMGN and Atlas into provider/runtime health with at least:

- REST request/success/error/latency by route;
- microbatch size, wait, cache and singleflight;
- 401/403/429/5xx/schema-drift/circuit state;
- stream connected/stale/reconnect;
- active subscriptions and reason counts;
- last message time/event count by channel;
- Atlas Core eligible/attempt/completed/late coverage;
- Atlas Expansion sampled/control/partial coverage;
- graph node/edge/cluster counts and truncation;
- cluster reconciliation errors;
- Pump audit checkpoint hit/miss/latency;
- fee compatible/incompatible/reset counts;
- audit-policy observed/shadow/live outcomes by alert family;
- outcome-linked audit denominator counts;
- queue/backpressure depth/age.

Atlas/GMGN degradation does not make the whole application falsely healthy or falsely dead: report capability degraded while core discovery can continue according to fail-open policy.

---

# 18. Cleanup / No Parallel Paths

After closure, delete/refactor:

- schema-incompatible repository SQL;
- obsolete duplicate field names/models;
- wrong GMGN route methods;
- wrong compact-key mappings;
- dead V5 definitions with no producer/consumer;
- generic Pump audit call from baseline if newly introduced only by failed implementation;
- placeholder infrastructure addresses;
- silent `except Exception: pass` around audit/linkage;
- dead/unused config fields;
- duplicate provider lifecycle owners;
- per-token socket logic if any;
- abandoned helper methods from the failed implementation.

Do not leave a “v2 fixed” module alongside a still-reachable broken implementation.

---

# 19. Mandatory Runtime-First Verification

Do not rely on unit tests alone. All verification/final-integrity work for this remediation is performed here; do not defer it to historical CALLGRAPH prompt-pack tasks.

## 19.1 Real migrated SQLite contract harness

On a fresh isolated DB and an upgrade DB:

1. apply migrations through the actual migration runner;
2. run all TokenAuditRepository writes and as-of reads for audit, holders, funding, graph nodes/edges/snapshot membership, classifications, clusters/members/lineage, fees, policy evaluations, obligations and outcome links;
3. assert exact row counts/natural uniqueness;
4. restart and repeat idempotent writes;
5. run `PRAGMA integrity_check` and `PRAGMA foreign_key_check`.

No SQL method may be untested against actual migrated schema.

## 19.2 Enabled-provider application mini-soak

Boot the real application lifecycle with deterministic provider fixtures/stubs and **GMGN + Atlas enabled**.

Exercise:

- ScopeDex cheap reject → zero GMGN/Atlas calls;
- qualified baseline candidate → GMGN batch + Atlas Core concurrently;
- fresh CALLGRAPH episode → Pump audit + Atlas Core without first-action latency blocking;
- GMGN WSS subscriptions and compact updates;
- Atlas Socket.IO JSON/control + binary event attachment path;
- cluster materialization;
- audit policy shadow evaluation;
- Event Intelligence/CALLGRAPH/Pump outcome frozen linkage;
- longitudinal obligation creation;
- restart → obligations/subscriptions recovered without duplicate rows;
- clean shutdown using actual lifecycle cleanup methods.

## 19.3 Provider contract fixtures

Use redacted captured fixtures to prove exact Pump/GMGN/Atlas parsing. Do not use synthetic fields that merely match current code.

## 19.4 Cluster strong-evidence tests

Required cases:

- single direct edge → direct component only, not private cluster;
- reciprocal private transfer → private cluster;
- two distinct asset links → private cluster;
- common private funder → private cluster;
- common CEX/router → no private union;
- hidden pool/bonding-curve balance → Hidden bucket, not mediator union;
- partial holder coverage → reconciliation to covered supply, not 100%;
- future intermediary evidence does not alter earlier cutoff cluster;
- merge/split lineage preserves parents/children.

## 19.5 Epistemic tests

For every major provider field distinguish:

- explicit zero/false;
- explicit positive/true;
- missing/null;
- malformed;
- unavailable provider.

Policy and formatter must not collapse these states.

## 19.6 Fee tests

- `trf` maps to GMGN trade fee, never portable base;
- provider tx/gas fee remains raw when overlap unknown;
- base network fee only with separable evidence;
- provider total may differ from portable 3-component total without “inconsistent” verdict;
- reset/venue/semantic break handled;
- no micro-lamports-per-CU inference without CU evidence.

## 19.7 CALLGRAPH isolation

Prove:

- Strategy V3 hard eligibility unchanged;
- V4 explicitly selected by V3;
- V5 generated and queryable by research consumers;
- optional audit absence does not become required-data abstain;
- audit updates create zero extra alert/shadow/outcome/trade-intent fan-out;
- one episode remains one prospective opportunity.

## 19.8 Counterfactual denominator

Create a baseline candidate that would fail a shadow cluster rule. Prove production behavior is unchanged in shadow mode **and** outcome obligations still complete for it.

## 19.9 Mandatory soak evidence and machine-readable status

The mini-soak and any bounded live verification available in the execution environment must produce a sanitized machine-readable status artifact and completion evidence containing, at minimum:

- fresh CALLGRAPH episode count;
- Pump aggregate-audit attempted/succeeded/late/unavailable counts;
- detailed-holder attempted/succeeded counts;
- holder amount/rank/dev/sniper/bundler/funding-source coverage;
- Atlas Core eligible/attempted/completed/late/unavailable counts;
- Atlas holder/link coverage and covered-supply distribution;
- Atlas Expansion eligible, sampling probability, sampled/completed/partial/unavailable counts;
- private-cluster materialization count;
- Hidden/System/Other classification coverage;
- cluster reconciliation failures;
- private-cluster count, clustered observed supply, largest-cluster and top-3-cluster distributions;
- fee portable-component availability by provider/semantic version;
- compatible-window fee samples, incompatible skips, reset/correction counts;
- V5 research feature snapshot count and missingness by feature;
- Strategy-V3/V4 feature snapshot count;
- longitudinal checkpoint due/completed/missed/late counts by horizon;
- audit/cluster/fee outcome-link coverage;
- audit-policy observe/shadow/live pass/reject/unavailable counts by baseline alert family;
- provider queue depth/age and stream-health state;
- first-action latency before vs after audit subsystem enablement.

The artifact must retain provider/adapter/semantic versions and denominator states. Never collapse `not sampled`, `provider unavailable`, `partial`, `late`, `missing`, and explicit zero into one category. Do not include raw credentials or sensitive provider payloads.

## 19.10 Required end-to-end traces

Prove sanitized representative traces for each of these chains:

1. **Fast Pump CALLGRAPH path:** `fresh provider call → canonical call → effective episode → Pump audit obligation → Pump aggregate snapshot → V5 research feature → research evaluation → existing outcome linkage`. First CALLGRAPH action must not await optional audit evidence.
2. **Detailed Pump holder/funding path:** `Pump top-holder response → typed amount/rank/role/funding-source normalization → durable holder/funding evidence → holder graph fusion → cluster/context feature`. Missing percentages/roles remain unknown.
3. **Atlas Core path:** `fresh episode → Atlas holders → direct links → graph snapshot → private-relationship classifier → cluster materialization → V5 research features → outcome linkage`. One weak direct transfer alone must not form a private cluster.
4. **Atlas Expansion/control path:** `eligible ordinary token → deterministic sample decision → intermediary/behavioral evidence → private-cluster revision or no-op → persisted sampling state`. Ordinary controls are mandatory.
5. **Fee path:** `provider fee evidence → semantic mapping → compatible interval/delta → portable component/ratio snapshot → research feature → outcome linkage`. Ambiguous tx/gas fee may not become base fee.
6. **Baseline product path:** for each of the six target alert families, prove `producer/evaluator → cheap admission → GMGN/Atlas work → audit policy → unchanged production mode unless live_gate → persisted evaluation → existing outcome denominator → compact presentation`.

## 19.11 Longitudinal, replay, restart, and future-leakage proof

For deterministic fixtures and live-like examples, verify `initial, 5m, 15m, 30m, 60m, 120m, 240m` checkpoints with target cutoff, actual provider cutoff/observation time, `received_at`, `available_at`, capability/coverage state, source snapshot IDs, audit/cluster/fee material state, and obligation lease/attempt metadata.

Required cases:

- on-time Pump checkpoint;
- deliberately missed Pump checkpoint → explicit missed/unavailable state with no time shifting;
- late Atlas historical catch-up → correct historical cutoff plus later availability;
- restart with pending checkpoint → semantic-idempotent completion exactly once;
- stream update between scheduled checkpoints → current state may update, checkpoint identity remains stable;
- replay performs no Pump/GMGN/Atlas network I/O unless explicit offline fixtures are supplied;
- a future Atlas intermediary/funding observation cannot mutate an earlier live decision or overwrite the original historical snapshot;
- late catch-up can enter retrospective research only with provenance and later availability;
- replay creates no duplicate cluster snapshots, memberships, evaluations, outcome links, or obligations;
- Strategy V3 explicitly reads V4 rather than “latest”; V5 research consumers explicitly request V5.

## 19.12 Final semantic/business-logic integrity proof

Before PASS, source-search and runtime-test the final checkout to prove:

- `max_coordinated_cluster_size` / same-slot early-buyer clustering remains the legacy on-chain heuristic, not Atlas holder clustering;
- Scalping/Fortress cabal logic still consumes its existing metric;
- ScopeDex raw/wallet-adjusted Top-10 remains distinct from Pump/GMGN provider Top-10, visible-holder concentration, and cluster-adjusted concentration;
- CEX/router/bridge/DEX/launchpad service mediation cannot merge unrelated holders into one private cluster;
- verified bonding-curve/LP/system/burn balances may enter Hidden/System without becoming private cabal supply;
- partial holder coverage reconciles to covered supply rather than 100% supply;
- low-signal cheap-rejected candidates create zero GMGN/Atlas work;
- the six target alert families consume audit intelligence internally without forcing unvalidated live suppression;
- `live_gate` remains explicitly operator-controlled and unpromoted in this remediation;
- exactly one shared Pump client, one GMGN HTTP client, one GMGN WSS, one Atlas HTTP client and one Atlas Socket.IO lifecycle exist;
- no wrong legacy GMGN route strings or compact-key mappings remain reachable;
- no personal GMGN channels/session credentials are present;
- no per-token provider sockets exist;
- no Atlas binary frame is discarded;
- no `.stop`/`.close` lifecycle mismatch remains;
- no guessed infrastructure addresses remain;
- no nullable audit evidence is coerced through `or 0` or default false;
- no broad generic audit/linkage exception masks programming/schema errors;
- no ad-hoc outcome SQL bypasses the canonical linkage owner;
- no V5 definition remains without a producer and explicit research consumer;
- no audit/V5 update creates a parallel alert/shadow/outcome/intent owner;
- no duplicate holder-cluster materializer or duplicate policy-threshold copy remains.

---

# 20. Static / Quality / Migration Gates

After runtime closure run, as applicable:

```bash
git status --short --untracked-files=all
git diff --stat
git diff --check
poetry run python -m compileall src
poetry run mypy src/
poetry run ruff check src/
poetry run black src/ --check
```

Plus static searches proving:

- no copied HAR cookies/tokens/device IDs;
- no personal GMGN channels;
- no duplicate GMGN clients/sockets;
- no second Pump client;
- no Atlas bytes silently discarded;
- no `.stop`/`.close` lifecycle mismatch;
- no `or 0` on nullable holder/audit/fee evidence;
- no guessed placeholder infrastructure address;
- no wrong legacy GMGN route strings;
- no cross-provider unqualified fee merge;
- no audit update → CALLGRAPH action fan-out;
- no ad-hoc outcome SQL bypassing canonical audit linkage repository;
- no `except Exception: pass` masking audit/linkage contract failures.

Tests remain intentionally gitignored if that is repository policy; do not alter `.gitignore` just to commit them.

---

# 21. Final Acceptance Gate

The original task remains the parent acceptance contract. In addition, remediation may be declared PASS only when all of these are true:

1. Migration 039 remains checksum-safe and a corrective migration upgrades it non-destructively.
2. Fresh schema and upgraded schema are semantically identical.
3. Every TokenAuditRepository CRUD path runs successfully against real migrated SQLite.
4. No audit/holder/fee missing field is coerced to zero/safe.
5. Pump detailed holder normalization preserves amount/rank/flags/enteredAt/fundingSource.
6. Pump market activity and holder PnL use the exact captured contracts.
7. Baseline generic audit no longer adds unnecessary unconditional Pump aggregate work.
8. GMGN REST routes match saved probe.
9. GMGN aggregate field mappings match saved probe.
10. GMGN WSS subscription shape/channels/compact mappings match saved probe.
11. GMGN batch size is bounded under burst.
12. GMGN stream reconnect/refcount/unsubscribe works.
13. Atlas HTTP uses the accepted frontend contract and typed capability degradation.
14. Atlas protobuf decoding is fixture-parity/message-schema aware.
15. Atlas binary Socket.IO events are decoded and persisted.
16. Atlas namespace/heartbeat/reconnect/subscription lifecycle is valid.
17. Application enabled-provider startup/shutdown completes without lifecycle method errors.
18. Single weak direct links cannot create private clusters.
19. Shared private funder/private intermediary/reciprocal/multi-asset corroboration works.
20. Infrastructure mediator never joins unrelated holders.
21. Hidden/system classification is balance-specific and evidence-backed.
22. No placeholder infrastructure addresses remain.
23. Cluster reconciliation uses covered supply and absolute tolerance.
24. Cluster economics are materialized where evidence exists, with truthful coverage.
25. Cluster lineage preserves merge/split ancestry.
26. Fee portable base is never inferred from ambiguous tx/gas fee.
27. Provider total fee is not required to equal portable three-component fee.
28. CALLGRAPH actually acquires Pump+Atlas data for fresh episodes.
29. CALLGRAPH V5 is produced and consumed for research.
30. Strategy V3 remains explicitly V4 for hard eligibility.
31. Longitudinal checkpoints are durable/restart-safe.
32. Missed Pump checkpoints remain missed rather than time-shifted.
33. Atlas historical catch-up preserves later availability.
34. Baseline all six target families have an internal audit-policy/outcome seam.
35. Shadow-rejected candidates remain in outcome measurement.
36. CALLGRAPH, Event Intelligence and Pump outcomes freeze valid audit/cluster/fee/evaluation links through one canonical linkage contract.
37. No broad exception silently erases linkage failures.
38. Atlas Expansion denominator includes deterministic ordinary-token controls when sampled.
39. Restart reconstructs active subscription/work reasons from durable state.
40. Provider/audit/cluster health is observable.
41. Cheap-rejected baseline candidate performs zero GMGN/Atlas work.
42. Optional audit does not regress first CALLGRAPH action latency.
43. Existing ScopeDex Top-10, early-slot cluster/cabal and trading safety semantics are unchanged.
44. Capital reachability remains unchanged/disabled.
45. Original parent prompt acceptance matrix is rechecked against final code.
46. The mandatory soak/status artifact in §19.9 is produced and distinguishes missing, late, unavailable, partial, unsampled and explicit-zero states.
47. All six end-to-end traces in §19.10 are demonstrated with sanitized durable IDs/provenance.
48. Longitudinal/replay/future-leakage cases in §19.11 pass.
49. Final semantic/business-logic integrity checks in §19.12 pass with no reachable parallel/dead remediation path.
50. No remediation requirement is deferred to a new or historical CALLGRAPH prompt-pack task.

Allowed final verdicts:

- `PASS — token audit/holder graph/fee intelligence runtime closed`
- `CONDITIONAL_PASS — only a specifically proven external provider limitation remains, with safe degradation and all local implementation complete`
- `FAIL — runtime closure incomplete`

A provider being disabled in production config is **not** proof of completion. The enabled deterministic runtime must work.

---

# 22. Required Completion Report

Report:

- starting and final SHAs;
- corrective migration number and preservation proof;
- final schema/repository mapping;
- exact Pump/GMGN/Atlas routes implemented;
- provider field-mapping fixture results;
- enabled-provider lifecycle result;
- cluster strong-evidence test matrix;
- fee semantic test matrix;
- CALLGRAPH V4/V5 isolation proof;
- baseline six-family integration matrix;
- outcome/counterfactual linkage proof;
- longitudinal/restart/future-leakage proof;
- mandatory soak/status metrics from §19.9;
- the six sanitized end-to-end traces from §19.10;
- latency comparison;
- provider health/coverage metrics;
- static/quality/migration command results;
- deleted/retired broken paths;
- evidence that no CALLGRAPH prompt-pack remediation addendum was created/required;
- every original acceptance item plus every remediation acceptance item mapped to source/test/runtime evidence.

Do not claim completion from lint/unit tests while an enabled production seam remains unexercised.

# ARGUS_ARC LAUNCHPAD: CLOSED, AUDITED 1:1 PONS PRODUCTION PORT, PRE-LAUNCH DISCOVERY, TELEGRAM TRADING, RECOVERY, AND OPERATIONS TASK

**Repository:** `0x00SAM/DegenScope-V2-Production`  
**Authoritative task file:** `Resources-tracked/prompts/Argus_Arc_Launchpad/argus_arc_pons_1to1_production_port_and_prelaunch_discovery_tdd.md`  
**Target branch:** current `main` checkout unless explicitly superseded by the owner  
**Task type:** closed production implementation contract with mandatory evidence spikes, runtime closure, and post-runtime verification  
**Canonical DegenScope product/lane name:** `Argus_Arc`
**Target product:** DegenScope `Argus_Arc` launchpad integration for the external Argus World protocol on Arc Mainnet  
**Behavioral/product donor:** the complete reachable and gated Pons launchpad product in the current DegenScope checkout  
**Protocol authority:** current Arc documentation + current Argus documentation/deployed contracts + current checked-in Argus ABI/specification corpus in `0x00SAM/x-launch-bots/Argusbot-main`  
**Required Python package namespace:** `degenscope_v2.argus_arc_chain`  
**Required package path:** `src/degenscope_v2/argus_arc_chain/`

---

# 1. NON-NEGOTIABLE OBJECTIVE

Build a production-complete **`Argus_Arc` counterpart to DegenScope's Pons-on-Robinhood launchpad product**.

This is not merely:

- an Argus launch listener;
- an automated-buy script;
- an Arc protocol adapter;
- a Telegram alert integration;
- or a subset of Pons V2.

The `Argus_Arc` implementation must reproduce **every currently reachable or intentionally gated Pons launchpad product responsibility**, customized where the underlying external Argus World/Arc protocol differs.

That includes the full path from earliest discovery through Telegram operator trading and final position recovery.

The target end-to-end product is:

**pre-inclusion discovery when a provider genuinely exposes the transaction → deterministic Portal #7 prediction → confirmed launch reconstruction → launch-quality/provenance admission → automated trading → receipt-backed position creation → creator/bundle/risk supervision → automatic exits → Telegram alerts → Telegram Force Sell / Hold / manual Buy / manual Sell → durable operator command execution → restart/recovery → operational monitoring and forensics**

Anything implemented for Pons that is relevant to the Pons launchpad product must have one of the following:

1. an `Argus_Arc` implementation;
2. an unchanged shared implementation explicitly wired to `Argus_Arc`;
3. an `Argus_Arc`-specific replacement that provides the same product capability;
4. or a documented `NOT_APPLICABLE_PROTOCOL_SPECIFIC` classification backed by current code/protocol evidence.

### Current owner correction — live-only launch intake (2026-09-23)

This owner decision supersedes any conflicting historical Portal catalog, deployment-block replay, or global creator-history-readiness requirement elsewhere in this document. Argus_Arc must match Pons' live listener lifecycle; it must not enumerate or replay Portal #7 from deployment, scan Portal #1–#6 catalogs at startup, or gate a fresh live Portal #7 launch on completion of those scans. Each process captures the current safe head and begins at the next block; the durable launch cursor is advanced past downtime, so downtime launches are intentionally not replayed as fresh alerts or entries. WSS is the live wake-up; canonical HTTP log reads may confirm/catch up only blocks observed since this process boundary.

Creator launch counts and graph bootstrap may use the local SQLite ledger only. Remove Arc-only cold-start Portal log fan-out, historical catalog/indexer workers, launch re-evaluation on startup, and global creator-history readiness gates. Keep per-live-launch quality, provenance, route, custody, fee, and buy-safety gates. Arm global creator-sale observation from each persisted live launch, as Pons does from `on_launch`; never arm it from historical catalog rows. Owned positions may still restore their own watchers and perform position-scoped catch-up. Historical manual execution remains an explicit, on-demand user action using exact Portal lineage/ABI/S10 routing; it is not a background history scan.

### Current owner correction — clean-slate Argus schema (2026-09-23)

The owner has deleted local database files and explicitly rejects compatibility with the discarded Arc historical-catalog schema. Remove the obsolete Arc creator-history bootstrap, history expected-token, and Portal catalog DDL from both canonical `schema.sql` and fresh-install migrations. The Argus-only migration definitions may be rewritten/renamed for this clean local development schema; do not claim upgrade compatibility with a pre-refactor Argus database. Recreate only the local development database before runtime verification. Keep shared Pons and non-Argus historical migration files unchanged, retain the common ordered/checksummed migration mechanism, and do not delete shared product tables or data. This clean-slate directive supersedes the generic Argus 046–049 immutability/upgrade-rehearsal clauses below for these specific obsolete Argus objects.

**Disabled, gated, dry-run, recovery-only, operator-only, local-only, or staged Pons functionality is not dead functionality.**

Do not declare `Argus_Arc` complete because the most common automated trading happy path works.

---

## 1.1 HARD PRODUCT / NAMESPACE ISOLATION — `Argus_Arc` IS NOT SCOPE/RAVN ARGUS

This distinction is **non-negotiable**.

DegenScope already contains an unrelated subsystem that uses the name **Argus** for
Scope/RAVN alert-delivery/budget/social-analysis functionality. That existing subsystem
has **no product, protocol, runtime, trading, launchpad, persistence, Telegram-command,
or ownership relationship** to the Argus World launchpad integration being built here.

For this task, the new DegenScope launchpad product must be named **`Argus_Arc`**
whenever DegenScope owns the symbol, path, config key, table, metric, service, bot,
trigger, callback, runtime, repository, command family, or operator surface.

Canonical naming:

- product/lane: `Argus_Arc`;
- Python package/domain prefix: `argus_arc` / `argus_arc_chain`;
- config domain: `argus_arc`;
- Python config/model/runtime class prefix: `ArgusArc...`, **not** generic `Argus...`;
- monitoring/trading/alert module prefix: `argus_arc_...`;
- database table/index/checkpoint prefix where lane-owned: `argus_arc_...`;
- metrics/log/event namespace where lane-owned: `argus_arc_...`;
- bot overlay: `bots/argus-arc-sniper.yaml`;
- service: `degenscope-argus-arc.service`;
- Telegram/event/callback trigger family: `ARGUS_ARC_*`.

Bare `Argus` remains valid only when the text is explicitly referring to:

1. the **external Argus World protocol/product/contracts/docs** themselves, such as
   `ArgusV4Portal7`, `ArgusV4TaxHook`, `ArgusQuoteRouteRegistry`,
   `Argusbot-main`, or Argus World documentation; or
2. the **already-existing unrelated DegenScope Scope/RAVN Argus subsystem**, when that
   subsystem is being named specifically as something to avoid/cross-regress.

The new lane must **not** reuse, extend, import as product authority, or place its state
under the existing unrelated Scope/RAVN ownership surfaces merely because they contain
the word `Argus`. In particular, do not use these as the `Argus_Arc` product namespace:

- `src/degenscope_v2/alerting/argus_delivery.py`;
- `scopedex.argus_delivery`;
- `ArgusDeliveryBudgetConfig`;
- `ArgusDeliveryBudgetRule`;
- existing Scope/RAVN `ARGUS_DELIVERY_TRIGGERS`;
- any existing Scope/RAVN Argus budget/health/counter authority.

Shared **generic** transport, persistence primitives, logging primitives, Telegram HTTP
delivery, retry/dead-letter machinery, and other product-neutral infrastructure may be
reused where safe, but ownership/config/trigger selection must remain `Argus_Arc`-specific.

A generic new symbol such as `ArgusConfig`, `ArgusRuntime`, `argus_commands`,
`argus_positions`, or `ARGUS_TRADE` is a naming defect for this task because it can
collide conceptually or operationally with the unrelated existing subsystem. Use
`ArgusArcConfig`, `ArgusArcRuntime`, `argus_arc_...`, and `ARGUS_ARC_*`.

# 2. WHAT “1:1” MEANS

“1:1 Pons parity” means parity of:

- discovery coverage;
- launch reconstruction;
- latency strategy;
- launch-quality intelligence;
- creator/deployer provenance;
- creator-history intelligence;
- creator graph;
- first-buyer evidence;
- bundle/syndicate analysis where valid on Arc;
- automated admission;
- automated execution;
- buy safety;
- nonce ownership;
- allowance handling;
- transaction reconciliation;
- receipt settlement;
- persistent positions;
- post-fill orchestration;
- creator/dump monitoring;
- pricing;
- take-profit/ladder/trailing/max-hold exit behavior where applicable;
- HOLD suppression semantics;
- Force Sell;
- manual Telegram buys;
- manual Telegram sells;
- per-user wallet custody;
- Telegram keyboards;
- callback ACL;
- callback idempotency;
- durable cross-process operator commands;
- execution-result alerts;
- launch/trade/exit/creator-exit/execution alert families;
- alert enrichment;
- first-fill message pinning;
- alert deduplication;
- alert priority/retry/dead-letter behavior;
- ledger/history;
- Redis-derived acceleration where applicable;
- SQLite authority;
- restart recovery;
- periodic reconciliation;
- metrics;
- structured logging;
- deployment isolation;
- operator monitoring;
- emergency operations;
- graph repair;
- transaction/gas forensics;
- configuration validation;
- security/secrets;
- documentation;
- and regression protection.

It does **not** mean mechanically copying:

- Pons factory calls;
- Pons curve mechanics;
- Pons V1 vault mechanics;
- WETH/ETH naming;
- Robinhood unlock/L1 tick mechanics;
- Robinhood-specific gas heuristics;
- Pons-specific contract addresses;
- or Robinhood-specific Blockscout endpoints.

The product behavior is the donor. Arc/Argus is the protocol authority.

---

## 2.1 DONOR-FIRST IMPLEMENTATION RULE

Pons is the product/runtime donor. Existing DegenScope shared infrastructure is the
integration donor. `0x00SAM/x-launch-bots/Argusbot-main` is the Arc/Argus protocol
authority.

The default implementation method is to **reuse, copy/adapt, or extend the current
proven Pons/DegenScope architecture**, preserving its control flow, lifecycle
boundaries, repositories, durable command bus, callback producer/consumer split,
alerting integration, configuration pattern, service topology, recovery behavior,
metrics/logging patterns, operator tooling, and safety sequencing.

Do not greenfield-rewrite a working Pons capability merely because the target package
is `Argus_Arc`.

Divergence from the donor is permitted only when:

1. current Arc/Argus protocol semantics require it;
2. a current shared DegenScope seam is demonstrably unsafe for Arc or cross-chain
   identity;
3. this task explicitly defines a derived `Argus_Arc` hardening requirement;
4. or the Pons mechanism is proven protocol-specific and the product responsibility
   requires an Argus replacement.

Every material divergence must identify in the parity ledger or drift register:

- the Pons/shared donor path and symbol;
- why direct reuse/adaptation is unsafe or inapplicable;
- the `Argus_Arc` replacement;
- the evidence classification;
- and the verification selector or evidence artifact.

Do not replace mature donor behavior with a new abstraction unless the existing
abstraction cannot satisfy the verified `Argus_Arc` requirement. This rule does not permit
Pons protocol assumptions such as ETH/WETH, Robinhood routes, curve semantics, or V1
vault behavior to leak into Argus.

---

# 3. MANDATORY AUTHORITY ORDER

Before modifying production source, read and apply the following precedence:

1. current owner instructions;
2. repository `AGENTS.md` and `CLAUDE.md` if present;
3. `.cursor/rules/project-rules-and-memories.md` and `pyproject.toml`;
4. this task, which adds bounded requirements but cannot override items 1–3;
5. `.agents/skills/degenscope-policy/SKILL.md`;
6. `.agents/skills/degenscope-agent-efficiency/SKILL.md`;
7. `Resources-tracked/prompts/prompt_structure.md`;
8. current DegenScope production code/config/schema for existing repository behavior;
9. current deployed Arc/Argus contract state and exact ABI/specification for protocol behavior;
10. current official Arc dedicated reference pages and current official Argus documentation;
11. sanitized live evidence produced by the mandatory spikes below;
12. local gitignored DegenScope tests after production runtime closure;
13. historical documentation and implementation notes.

Live production code/config wins over stale descriptive documentation for existing DegenScope behavior.

Current deployed protocol state and exact ABI win over prose for transaction encoding.

Repository instructions govern workflow, safety, and evidence. They do not replace
current deployed contract/ABI evidence for Arc or Argus protocol semantics.

A current dedicated Arc reference page wins over a stale summary/index entry.

---

# 4. MANDATORY EXTERNAL SOURCES

The implementation agent must use the checked-in protocol corpus plus current official
sources. This prompt was audited on **2026-09-20** against DegenScope commit
`95b8394c38626c473b453edb54c2b2e8137348ee` and x-launch-bots commit
`36d112ea94cce7d174818a0fffea550f076b8a4c`. Those SHAs are audit baselines, not a
license to ignore later drift; §75 still requires reverification against current HEAD
before production edits.

### Argus product / protocol sources

- `https://argus.world/docs`
- `https://argus.world/docs/integrate`
- `https://argus.world/docs/integrate-markets`
- `https://argus.world/docs/fees-and-rewards`
- `https://argus.world/docs/create-token`
- checked-in `Argusbot-main/docs/ARGUS-LAUNCHPAD-SPEC.md`;
- checked-in `Argusbot-main/docs/PORTAL-REGISTRY-AND-HISTORY.md`;
- checked-in current and historical Argus ABI artifacts.

If an Argus public documentation route is temporarily challenge-gated, rate-limited,
or unavailable, record that as source availability evidence. Do not turn an HTTP
challenge/failure into a protocol conclusion. Continue with the checked-in Argus ABI/spec
corpus and read-only live-chain verification according to the authority order in §3.

### Current canonical Arc sources

Use the current dedicated topic pages rather than stale aliases or tracking URLs:

- `https://docs.arc.io/llms.txt` — documentation index/orientation only;
- `https://docs.arc.io/arc/references/connect-to-arc`;
- `https://docs.arc.io/integrate/evm-differences`;
- `https://docs.arc.io/arc/references/gas-and-fees`;
- `https://docs.arc.io/arc/concepts/stablecoin-native-model`;
- `https://docs.arc.io/arc/references/usdc-system-events`;
- `https://docs.arc.io/arc/references/contract-addresses`;
- `https://docs.arc.io/arc/concepts/deterministic-finality`;
- `https://docs.arc.io/arc/tools/node-providers`;
- `https://docs.arc.io/integrate/infrastructure/indexing-events`;
- `https://docs.arc.io/arc/tutorials/deploy-on-arc`;
- `https://docs.arc.io/ai/skills` where useful.

Also use:

- `https://docs.blockscout.com/`;
- `https://explorer.arc.io/`;
- official Uniswap v4 deployment authority:
  `https://developers.uniswap.org/docs/protocols/v4/deployments`.

Documentation URLs may move. A redirect/404 on an old alias is source drift, not protocol
evidence. Resolve the replacement through the current documentation tree and record the
change in the drift register when it affects a cited implementation-driving statement.

## Documentation contradiction rule

`docs.arc.io/llms.txt` is an index/orientation source, not final runtime authority.

It currently contains stale or oversimplified statements relative to current dedicated Arc Mainnet references.

For example, the implementation must **not** treat an index statement that Arc is “Testnet only” as current truth when the current Connect-to-Arc page documents Mainnet.

Likewise, do not treat shorthand wording about a blocklist revert as proof that a mined revert has no receipt. The canonical EVM differences page governs:

- an included reverted transaction consumes gas and has chain evidence;
- a transaction below Arc's mempool fee floor may instead be silently dropped and never included.

When official Arc sources conflict:

1. record the contradiction;
2. prefer the most specific current dedicated topic reference only when it is internally
   applicable to the requested network;
3. confirm material runtime behavior against Arc Mainnet where read-only verification is possible;
4. do not invent a third interpretation.

**Current fee-documentation conflict:** the current EVM-differences page states a 20 Gwei
minimum and silent mempool drop below it, while the current dedicated Gas-and-fees page
labels the 20 Gwei minimum as **testnet** configuration, uses a testnet RPC in its
examples, and says those parameters may change before Mainnet. The current Connect-to-Arc
page separately documents Arc Mainnet. Therefore this task does **not** treat 20 Gwei as
an independently verified immutable/current Mainnet floor. S1 must resolve the current
Mainnet fee-admission policy before live capital is enabled. Do not broadcast a deliberately
underpriced transaction merely to test the floor.

---

# 5. DegenScope TDD / IMPLEMENTATION ORDER

This task is a combined TDD and production implementation contract, but DegenScope explicitly does **not** use generic red-first testing for production work.

Follow repository governance exactly:

### Phase 1: drift and capability verification

Perform current-code drift verification and the mandatory evidence spikes whose result affects protocol/provider design.

S1-S10 are bounded read-only evidence spikes and occur before affected production
implementation when the task marks them as required. They are not ordinary
unit/regression test-first work. Ordinary Argus tests and regression suites follow
production runtime closure under repository policy.

### Phase 2: production implementation

Implement the full owned producer → consumer → lifecycle → persistence → recovery → operator surface.

### Phase 3: runtime closure review

Before adding ordinary tests, independently re-read the implemented production path and verify that:

- producers exist;
- consumers exist;
- resources start;
- resources stop;
- durable facts are persisted;
- failure paths are reachable;
- retries are bounded;
- recovery is reachable;
- callbacks reach execution;
- finance and publication are separated;
- safety gates are real;
- telemetry exists.

### Phase 4: local contract/regression tests

Only after runtime closure, inspect and extend the local gitignored `tests/` tree.

### Phase 5: static/live verification and rollout gates

Run focused tests, broader regression, type/static checks, bounded live read-only proof, signed-no-broadcast proof, then explicit canary/live rollout.

Spike code belongs under:

`playground/tests/`

Sanitized evidence belongs under:

`playground/out/`

Ordinary test code belongs under the local gitignored:

`tests/`

Do not infer test absence from GitHub because these paths are intentionally local-only.

---

## 5.1 ONE-SHOT EXECUTION CONTRACT

This task is intended to be executed as one cohesive production implementation, not as
a new architecture/design exercise. Complete the bounded drift/parity/evidence work
required here, then carry production implementation through runtime closure, tests,
static verification, dry-run/live-read-only evidence, and every non-authorized gate
that can safely be completed in the same work.

Do not stop after scaffolding, discovery, listeners, automated Buy, or Telegram
formatting. Do not substitute another implementation plan for implementation.

Use the complete current Pons product as the behavioral donor and existing DegenScope
shared infrastructure wherever safe. Use `Argusbot-main` as Arc/Argus protocol
authority. Adapt instead of reinventing.

If an external prerequisite blocks one capability, isolate and record that exact
capability as `BLOCKED` and continue every independent implementation and verification
slice. In particular, inability to prove provider pre-inclusion visibility must not
block the complete confirmed-launch product.

Completion means the entire reachable Argus product boundary described by this contract
is implemented, integrated, restart-safe, tested, operationally deployable, and either
`PASS` or explicitly externally `BLOCKED` only at gates that require unavailable
credentials/provider capability or explicit production, Telegram, or live-capital
authorization.

---

# 6. VERIFIED FINDINGS MATRIX

| ID | Evidence | Verified current fact | Binding consequence |
|---|---|---|---|
| F01 | CODE | DegenScope has a complete isolated Pons launchpad lane, not just Pons protocol helpers. | Argus must port the complete product boundary. |
| F02 | CODE | No current `src/degenscope_v2/argus_arc_chain/` launchpad package exists. | This is a new chain/protocol lane. |
| F03 | CODE | Existing DegenScope `alerting/argus_delivery.py`, `scopedex.argus_delivery`, `ArgusDeliveryBudget*`, `ARGUS_DELIVERY_TRIGGERS`, and Scope/RAVN Argus social/analysis surfaces belong to a separate, unrelated product subsystem. They are not an earlier version, shared runtime, or product ancestor of the Argus World launchpad lane. | Name the new lane `Argus_Arc` and do not repurpose, inherit product ownership from, or place launchpad state/config/triggers under those existing Argus/Scope/RAVN surfaces. Only product-neutral shared infrastructure may be reused. |
| F04 | CODE | `run_pons_runtime()` selects Pons V1 or V2 runtime according to config and owns isolated service lifecycle. | Argus needs an independently deployable runtime, not a normal API worker. |
| F05 | CODE | Pons Telegram trading originates outside the isolated Pons runtime in `telegram/callback_handlers.py`. | Argus Telegram support must modify the shared API/Telegram process too. |
| F06 | CODE | Pons Telegram callbacks enqueue durable SQLite operator commands; the isolated Pons runtime consumes them. | Preserve this cross-process producer/consumer design for Argus. |
| F07 | CODE | Pons keyboard exposes Force Sell, Hold, optional manual Buy presets and manual Sell percentages. | Argus alerts require equivalent actionable controls. |
| F08 | CODE | Pons manual Sell callback checks for an open `pons_manual` position belonging to that Telegram user before enqueue. | Argus manual sells require equivalent owner-scoped position validation. |
| F09 | CODE | Pons operator enqueue checks Telegram ACL plus optional operator chat ACL, callback duplication and cooldown. | Argus commands require the same authorization/idempotency boundary. |
| F10 | CODE | `pons_operator_commands` is the durable command authority; Redis notification is optional acceleration. | Argus must remain correct with Redis unavailable. |
| F11 | CODE | Pons reclaims stale `processing` commands after consumer crashes. | Argus operator commands must be restart safe. |
| F12 | CODE | Pons HOLD is durable and suppresses automatic exit paths; explicit Force Sell is an operator override. | Preserve HOLD/Force Sell precedence. |
| F13 | CODE | Pons V2 manual trading uses per-user private keys, token/user locks and per-EOA nonce ownership; if an EOA is shared with automated trading it shares the same nonce owner. | Argus manual and automatic finance must not race nonces. |
| F14 | CODE | Pons manual positions use the shared `positions` table with user ownership rather than a private manual-position database. | Treat this as donor behavior, not proof that the generic seam is Arc-safe. Reuse it only after the F64/§24 suitability/adaptation checks pass. |
| F15 | CODE | Pons alert triggers include launch, trade, TP exit, SL exit, creator exit and execution. | Argus needs equivalent trigger families. |
| F16 | CODE | Pons exit/execution alerts use transaction-scoped dedupe; trade alerts distinguish actions. | Preserve equivalent alert idempotency. |
| F17 | CODE | Pons alert enqueue failure is isolated from the trading hot path. | Argus publication must never unwind a fill. |
| F18 | CODE | Pons alerts go through shared `AlertWorker`/`alert_router` machinery with retry/dead-letter behavior. | Do not build a private bypass Telegram sender for Argus. |
| F19 | CODE | `PonsAlertsConfig.pin_first_fill` exists, but the current router's pin branch keys only on a successful delivered `PONS_TRADE`; the branch itself does not prove one-time, BUY-only, filled-only eligibility. `PONS_TRADE` also carries HOLD, MANUAL_BUY and MANUAL_SELL actions. | Preserve the product responsibility (first-fill pinning) without blindly copying this broad trigger predicate. Resolve intended reachability in the parity ledger and make Argus pin eligibility explicit/idempotent. |
| F20 | CODE | Pons launch alerts enrich prior launches and first buyers and support logo/photo rendering. | Argus launch alerts require equivalent enrichment. |
| F21 | CODE | Pons has both owned-position dump watching and a broader creator-exit watcher that updates creator risk/blacklisting. | Argus must port both responsibilities separately. |
| F22 | CODE | Pons has launch fingerprints, creator funding graph, risk snapshots, first buyers, creator launches, trade outcomes, exit tracking and operator tables in SQLite. | Candidate/launch/financial tables alone are insufficient parity. |
| F23 | CODE + LOCAL_TEST | Tracked source proves that `src/degenscope_v2/persistence/schema.sql` is canonical converged DDL and `src/degenscope_v2/persistence/sqlite.py::apply_schema()` applies the ordered, checksummed migration chain before canonical schema execution/validation; tracked migration `003_pons_v2_additive_state.sql` creates Pons V2 durable tables and tracked migration `045_pumpfun_outcome_freshness_and_live_recovery.sql` exists at the audited HEAD. | Keep the shared migration/schema convergence path and Pons migration history intact. The current owner’s clean-slate Arc override permits rewriting only the obsolete Arc history/catalog DDL; verify fresh local creation/reopen, not compatibility with a discarded Arc schema. |
| F24 | CODE | `core/config.load_config()` explicitly merges `config/pons/pons.yaml` and `config/pons/operator.yaml` for all processes before the bot overlay. | Add equivalent Argus cross-process config loading, not only an Argus bot overlay. |
| F25 | CODE | The Pons bot overlay disables persistence maintenance because the API process owns maintenance. | Argus isolated service must not become another maintenance owner. |
| F26 | CODE | Current canonical token identity recognizes Robinhood but not Arc. | Add `arc`/5042 to chain-aware identity and relevant liquidity-token handling. |
| F27 | CODE | Current Pons quality filtering includes ticker, social, fingerprint, creator supply, prior launch, provenance, funding lineage, creator graph, syndicate/EIP-7702 and unresolved-evidence policies. | Argus must preserve all semantically applicable quality gates. |
| F28 | CODE | Pons quality distinguishes `buy_allowed` from `alert_allowed`. | An unsafe-for-buy launch may still be valid alert intelligence. |
| F29 | CODE | Current Pons V2 financial attempts do not by themselves prove the stronger durable signed-envelope lifecycle required below. | Do not falsely claim this stronger lifecycle already exists in DegenScope; implement it for Argus as a hardened derived design. |
| F30 | OFFICIAL ARC | Arc Mainnet chain ID is 5042; native gas asset is USDC18. | No ETH/WETH native model. |
| F31 | OFFICIAL ARC | ERC-20 USDC at `0x3600000000000000000000000000000000000000` is a 6-decimal interface over the same underlying native USDC balance. | Keep USDC18/USDC6 domains explicit. |
| F32 | OFFICIAL ARC | ERC-20 `balanceOf` truncates the bottom 12 native-decimal places. | Zero ERC-20 balance is not proof of zero native balance. |
| F33 | OFFICIAL ARC | ERC-20 USDC movements generate both native-system and ERC-20 Transfer logs. | Never double count them. |
| F34 | OFFICIAL ARC | Gas fees emit no Transfer log. | Compute gas cost from receipt `gasUsed × effectiveGasPrice`. |
| F35 | OFFICIAL_DOC_CONFLICT / UNVERIFIED_MAINNET_RUNTIME | Current Arc official docs conflict on fee-floor scope: `EVM differences` states a 20 Gwei minimum and silent mempool drop below it, while `Gas and fees` labels 20 Gwei as the current **testnet** minimum, uses testnet RPC examples, and warns those parameters may change before Mainnet; `Connect to Arc` now documents Mainnet. | Do not encode 20 Gwei as verified Mainnet protocol truth from prose alone. S1 must resolve the current Mainnet fee-admission policy using current Mainnet headers/RPC and any unambiguous current protocol/provider evidence; live capital remains blocked if a safe admission rule cannot be established. |
| F36 | OFFICIAL ARC | Arc finality is deterministic on inclusion. | One included confirmation is chain-final; preserve pre-inclusion network ambiguity separately. |
| F37 | OFFICIAL ARC | Arc block timestamps are non-decreasing, not strictly increasing. | Chain ordering uses block/transaction/log indices. |
| F38 | OFFICIAL ARC | Type-3/blob transactions are unsupported. | Do not generate type-3 transactions. |
| F39 | OFFICIAL ARC | Arc native transfers have additional zero-address/blocklist/precompile/self-destruct restrictions. | Simulation/error classification must account for Arc rules. |
| F40 | OFFICIAL ARC | Ordinary Anvil cannot reproduce Arc-specific behavior. | Use Arc Foundry/`arc-anvil --network arc` when local Arc-specific EVM semantics matter. |
| F41 | ARGUS ARTIFACT | The checked-in `Argusbot-main/docs/ARGUS-LAUNCHPAD-SPEC.md` identifies Portal #7 `0xB021Be536808f551b31789422Fd28a6c9c6e97Da`, deploy block 20,395,275, as the only current new-launch write target. | Hot current-launch discovery is Portal #7-only, but code identity/address/deploy boundary must still be reverified through S8/live chain before use. |
| F42 | ARGUS ABI | Portal #7 `launch` is nonpayable and includes launch params, metadata, salt and hookSalt. | Decode exact ABI. |
| F43 | ARGUS ABI | Portal #7 exposes deterministic prediction and launch-record functions. | Pending calldata can yield exact prediction if truly observable before inclusion. |
| F44 | ARGUS ABI | Portal #7 emits TokenCreated, PartsDeployed, CurveOpened, DevBuy and FeeConfigured. | Reconstruct confirmed launch from receipt plus state. |
| F45 | ARGUS ABI | Portal #7 markets are hooked Uniswap v4 from launch; bonding is hook state, not a Pons curve→v4 venue transition. | Do not clone Pons phase semantics. |
| F46 | ARGUS ABI | Per-launch hook exposes `bonded`, `bondTick`, `bondBound`, `currentSnipeTaxBps`, pool and quote identity. | Hook is live market-state authority. |
| F47 | ARGUS ABI | Hook address is part of the exact V4 PoolKey. | Wrong/omitted hook means wrong pool. |
| F48 | LIVE_PRODUCT + ARGUS ARTIFACT | At the 2026-09-20 audit, live Argus token pages showed USDC trade inputs, an `ARGUS pair` trade input, and an `ARCASH estimate` trade input on different tokens. Separately, the checked-in launchpad spec states that its product catalog snapshot contains USDC and EURC. These UI/catalog observations are not equivalent to current on-chain Portal/registry route authority. | Do not hardcode every market as USDC, do not assume every UI label is an executable quote asset, and let S4/current on-chain authority determine supported quotes, routes, decimals and valuation. |
| F49 | ARGUS ARTIFACT + LIVE_PRODUCT | `PORTAL-REGISTRY-AND-HISTORY.md` classifies Portals #1-#2 as legacy v3 and #3-#7 as hooked v4; #6 and #7 both have 11-word launch records. At the 2026-09-20 audit, live `$ARGUS` and `$ARCASH` product pages explicitly rendered `Uniswap v3 launch`. | Historical/manual resolution must be Portal-provenance-aware; tuple width is not a generation discriminator, and the current Portal #7 hot path remains v4. |
| F50 | UNVERIFIED MATERIAL | Current official Arc provider docs do not establish pending-transaction visibility semantics required for pre-launch prediction. | Run mandatory provider spike. |
| F51 | OWNER DECISION | Allnodes, Alchemy and Chainstack Arc access/API credentials can be supplied; Blockscout key can also be supplied. | Verify these provider routes empirically rather than assuming support. |
| F52 | OFFICIAL ARC | Current Arc docs explicitly list Alchemy, Blockdaemon, dRPC and QuickNode, not Allnodes/Chainstack, in the canonical provider references. | Classify Allnodes/Chainstack as owner-provided capability candidates, not Arc-documented guarantees. |
| F53 | CODE | `TokenIdentity.identity_key` carries chain context, while legacy `tokens.mint` and several shared alert/position/trade paths still carry the normalized on-chain address; `upsert_alert_tracking_token()` writes `identity.normalized_address` to `tokens.mint`. Evidence: `contracts/identity.py::TokenIdentity`, `persistence/schema.sql::tokens`, `persistence/store.py::upsert_alert_tracking_token`. | Keep canonical chain identity and executable/display address separate; inventory each Argus-touched legacy consumer before selecting a migration or new seam. |
| F54 | CODE | The existing EVM Telegram keyboard compacts a 20-byte address and its decoder restores it, while `_persist_alert_result()` treats `mint` as an address and falls back to legacy Solana identity after parse failure. Evidence: `alerting/message_formatter.py::create_uniswap_action_keyboard`, `telegram/callback_handlers.py::_decode_uniswap_token_ref`, `alerting/alert_router.py::_persist_alert_result`. | Never put a chain-qualified identity key into an address field or let an Arc callback fall through to generic raw-address/Solana lookup. |
| F55 | CODE | `EvmTradeRecord` and `EvmPositionRecord` require chain 4663 and `robinhood_uniswap`; `EvmPositionRecord` has no per-user owner; the current open-position lookup filters by token and quote without chain. Evidence: `persistence/models.py`, `persistence/schema.sql::evm_uniswap_trades/evm_uniswap_positions`, `persistence/store.py::get_open_evm_uniswap_position`. | Treat these as bounded EVM persistence precedents only; if generalized, audit all chain/route/ownership assumptions and protect Robinhood behavior. |
| F56 | CODE | Generic `AlertWorker` consumers have global cursor IDs; its normal alert lane calls unfiltered `get_new_events()` and claims events through `claim_event()`. Evidence: `alerting/worker.py::ALERT_QUEUED_CONSUMER`, `alerting/worker.py::_process_alert_event_batch`, `persistence/store.py::get_new_events/claim_event`. | Argus delivery ownership requires positive trigger filtering before claim in the Argus, API/general, and Pons consumers. |
| F57 | CODE | Existing `AlertWorker` health/budget logic reads `scopedex.argus_delivery`, and `alerting/argus_delivery.py` defines Scope/RAVN `ARGUS_DELIVERY_TRIGGERS` plus `ArgusDeliveryBudget*`. This is the unrelated existing DegenScope Scope/RAVN Argus subsystem, not the Argus World launchpad product. | `Argus_Arc` launchpad health, enablement, readiness, trigger ownership, budgets, and telemetry must use independent `argus_arc`/`ArgusArc...` authority and must never reuse `scopedex.argus_delivery` as its product config or health owner. |
| F58 | CODE | Pons creator graph bootstrap reads the local launch/ledger history and does not scan chain history at startup. Evidence: `pons/creator_graph.py::bootstrap_from_ledger` and Pons runtime startup. | Arc graph restoration reads only its local SQLite launch/provenance ledger; no Portal-history readiness gate or historical RPC backfill is part of live entry. |
| F59 | ARGUS ABI | Portal #7 ABI exposes `TokenCreated`, `tokenCount()`, paginated `getTokens(offset, limit)`, and launch-record functions. Evidence: `x-launch-bots/Argusbot-main/contracts/abis/ArgusV4Portal7.json`. | These enumeration functions are protocol capabilities only; do not call them from runtime startup or live intake. Any future diagnostic use requires a separate explicit owner decision. |
| F60 | ARGUS ABI | The checked-in `ArgusV4TaxHook` ABI exposes `poolFee()`, `tickSpacing()`, and `poolId()`. Evidence: `x-launch-bots/Argusbot-main/contracts/abis/ArgusV4TaxHook.json`. | Resolve each launch's pool parameters and cross-check pool identity; reference defaults are not per-launch authority. |
| F61 | CODE | The current CLI has an explicit `_is_pons_bot()` discriminator and Pons-only isolated serve refusal, log selection, and component fanout. Evidence: `cli/main.py::_is_pons_bot` and `run`. | Add and directly verify a distinct Argus runtime branch without generic/Pons fallthrough. |
| F62 | CODE | Pons `build_exit_outcome_extra()` computes partial basis with `int(weth_in * amount_in / entry_token_balance)` and persists no allocated-basis rounding remainder. Evidence: `pons/exit_economics.py::build_exit_outcome_extra`. | Do not attribute integer-only residual-basis conservation to Pons; classify the stronger Argus rule as derived hardening. |
| F63 | CODE | `sqlite.py::apply_schema()` applies ordered, checksummed migrations before executing and validating canonical `schema.sql`; migration history is checksum-validated and checksum mismatch is a startup error. The opening `schema.sql` comment accurately describes that authority. | Reuse the existing migration/schema convergence path. Under the clean-slate owner correction, the rewritten Arc migration chain requires a new local DB; all shared/non-Argus historical migration files remain unchanged. |

| F64 | CODE | The shared generic `Position` model still stores `entry_amount_sol`, restricts `platform` to existing non-Argus literals, and the current store gives owner-scoped open-position behavior only to literal strategies `manual` and `pons_manual`. Evidence: `persistence/models.py::Position` and `persistence/store.py` position insert/lifecycle paths. | The generic position seam is not automatically Arc-safe; Argus may use it only after adapting/proving its monetary, platform, identity, and ownership contracts. |
| F65 | ARTIFACT | `x-launch-bots/Argusbot-main/lib/argus/transaction-lifecycle.ts` defines the current financial transaction states, legal transitions, retained signed-envelope/hash/nonce evidence, and same-envelope recovery rule. | Port this lifecycle contract rather than inventing a weaker Argus transaction state machine. |
| F66 | ARTIFACT | The current Argus corpus includes `contracts/abis/ArgusQuoteRouteRegistry.json`; Portal #7 exposes a mutable `registry()` pointer, and the registry ABI exposes route authority including `routeOf(quote)` and `payoutAssetFor(quote)` plus mutable route configuration/state. | Vendor and use the exact registry ABI whenever S4/runtime execution or valuation consumes this authority; do not rely only on a static pair catalog. |
| F67 | ARGUS ABI / ARTIFACT | Portal #7 `launch` includes `expectConvert`, and the checked-in Argus launch specification requires validating it against current protocol/route configuration rather than accepting it as arbitrary metadata. | Preserve and reconcile `expectConvert`; unresolved or contradictory conversion semantics are non-executable for capital. |

| F68 | OFFICIAL_UNISWAP | The current official Uniswap v4 Arc (chain 5042) deployment page lists PoolManager `0x8366a39CC670B4001A1121B8F6A443A643e40951`, StateView `0xF3334192D15450CdD385c8B70e03f9A6bD9E673b`, PositionManager `0x6049c9a0e26405C0985f9E3685C87d0aE917f82B`, Quoter `0x8Dc178eFB8111BB0973Dd9d722ebeFF267c98F94`, UniversalRouter `0x4fcA4a51Ab4F23A7447b3284fBd7D73289A89Fb1`, and Permit2 `0x000000000022D473030F116dDEE9F6B43aC78BA3`. | §10 has an official deployment source, but S8/live code-hash verification still governs production identity. |
| F69 | CODE | `alerting/alert_router.py` pins on delivered `PONS_TRADE` plus `pin_first_fill`; `PonsTradeAction` includes `BUY`, `HOLD`, `MANUAL_BUY`, and `MANUAL_SELL`. | Do not describe the donor branch itself as proof of exact first-fill semantics; implement/test explicit Argus eligibility and durable idempotency. |
| F70 | CODE | `src/degenscope_v2/persistence/sqlite.py::apply_migrations()` hashes each ordered `persistence/migrations/*.sql` file, records the checksum in `schema_migrations`, and raises on checksum drift for an already-applied version. There is no separate Python migration-loader module at the audited HEAD. | Keep Pons/non-Argus migration checksums immutable. The current owner explicitly permits a clean-slate rewrite of Arc-owned history/catalog migrations only; recreate the local database and prove clean apply/reopen/checksums. |

| F71 | CODE | The current `PonsExitsConfig`/`PonsExitEngine` implements bundle handling, ATH trailing exit, 2x/5x/10x ladder rungs, max-hold timeout and creator/dump emergency paths; the audited effective exit engine/config does not define a stop-loss strategy. The existence of `PONS_EXIT_SL` as an alert family is not proof that an effective stop-loss producer is reachable. | Do not invent a stop-loss strategy as Pons parity. The parity ledger must prove any additional reachable producer before porting it. |
| F72 | CODE | Current Pons V2 manual dry-run passes an unsigned prepared transaction to `submit_once(..., dry_run=True)` and marks the resulting trade/position simulated; live mode signs before submission. | Argus ordinary dry-run must not sign or broadcast. `signed-no-broadcast` is a separate verification mode/gate and must be impossible for restart recovery to broadcast accidentally. |

| F73 | CODE | Pons callback cooldown tracking in `pons/operator_commands.py` uses process-local monotonic dictionaries, while callback-query uniqueness/command persistence live in SQLite. | Treat cooldown as UX/rate-control only. Argus duplicate-finance safety must come from durable callback/command/business/financial idempotency; API restart must not make a repeated callback able to create a second financial operation merely because the volatile cooldown reset. |
| F74 | CODE | `pons/rpc_client.py::get_transaction_count()` requests `eth_getTransactionCount(address, "pending")`; `trading/pons_v2_executor.py::V2NonceOwner` serializes seed/reserve/reconcile per EOA. | Preserve pending-nonce semantics as donor behavior, then harden it with the Argus journal: reconcile unresolved attempts first, compare provider evidence where necessary, and do not seed new finance from `latest` while unresolved nonce-bearing operations exist. |

| F75 | CODE / NAMING_AUTHORITY | The repository already gives bare `Argus` semantic ownership to Scope/RAVN delivery classes/config/triggers, while this task already uses `argus_arc_chain`, `argus_arc`, `argus-arc-sniper`, and `ARGUS_ARC_*` for the launchpad lane. | Make `Argus_Arc`/`argus_arc`/`ArgusArc...` the canonical DegenScope-owned naming boundary for this task. Bare `Argus` in new DegenScope-owned symbols is prohibited except where preserving an external Argus World protocol artifact/name. |

| F76 | HISTORICAL_COMMIT | Pons configuration appeared first in `5bca8b9e80a2` (2026-07-23), while isolated runtime/service/lifecycle wiring arrived in `3d2bbe9d6c9b` (2026-07-24) with partial-start cleanup, shared-client ownership, shutdown draining, CLI isolation, AlertWorker wiring, and systemd ownership. | Config completeness is not runtime completeness. `Argus_Arc` is not done until every configured component has one lifecycle owner, startup rollback, shutdown order, and service/CLI integration. |
| F77 | HISTORICAL_COMMIT | `0cdce0a9eb2d` corrected Pons WETH/token sqrt-price orientation by reversing token0/token1 reciprocal logic. | Never trust a spot-price formula without fixtures for both token orderings. Route direction, quote direction, receipt direction, and display-price direction need independent tests. |
| F78 | HISTORICAL_COMMIT | `6122da026f5b` hardened `PositionExitLock` claim/release and `f7376e73fcb6` later added chain-qualified exit tracking, conditional tracking-to-exited detection, shared close hooks, and empty-balance reconciliation. | Multiple exit producers must share one chain-qualified single-flight/close contract. A sell request, dump watch, automatic exit, Force Sell, reconciliation, and restart cannot independently close the same position. |
| F79 | HISTORICAL_COMMIT | `27da076f9c58` added block number + transaction index to Pons launch notifications and changed WSS keepalive handling so active subscription traffic could prove socket liveness despite a delayed pong. | Chain order must come from block/transaction/log position, not ingestion time; WSS liveness must not tear down a socket actively delivering valid subscription frames merely because a ping acknowledgement is late. |
| F80 | HISTORICAL_COMMIT | Pons provenance evolved from an isolated fallback timeout (`c18aa7f133c6`) to recognizing stacked sequential budgets (`077dfe85ade6`), concurrent gates (`d79e33669877`), hot-vs-background capacity reservation (`7d693dcf5b2e`), propagated monotonic deadlines (`c96dab52bae2`), and nested lineage cancellation/deadline propagation (`00404bfa1068`). | One top-level monotonic admission deadline must propagate through nested external calls/queue waits. Do not stack independent full timeouts, let background enrichment starve hot admission, or leave timed-out child tasks running. |
| F81 | HISTORICAL_COMMIT | `683da40f4e95` fixed a newly added `prior_pons_creator` field that had not been propagated through every `DeployerProvenance` construction path. | Every new typed field needs a constructor/serializer/cache/DB/event/alert propagation audit. Field presence on a model is not proof that every producer preserves it. |
| F82 | HISTORICAL_COMMIT | `534a69957750` added an API-side open-position ownership check before enqueuing Pons manual sells because a Telegram sell button could otherwise enqueue an action with no matching user position. | Manual/operator callbacks must prove the targeted durable position/ownership before enqueue while the runtime revalidates again before finance. UI presence is never position authority. |
| F83 | HISTORICAL_COMMIT | `1674d9b83f01` fixed Pons V2 launch-context lookup that had discarded `chain_id` and queried by token only; the same commit also persisted/recovered richer launch metadata for alert/trading context. | Every runtime-context lookup is chain-qualified, and launch metadata needed by later alerts/trading must be durably snapshotted rather than assumed to remain in an ephemeral event payload. |
| F84 | HISTORICAL_COMMIT | `188fcd5fdb4b` added explicit Pons trade execution status/failure-reason semantics after manual trading existed, and `1674d9b83f01` refined V2 failure context such as `no_armed_v2_position`. | User-facing execution alerts must report confirmed/simulated/failed state and stable reason codes from actual execution/reconciliation, not infer success from callback acceptance or command enqueue. |
| F85 | HISTORICAL_COMMIT | `9799568ceae4` enabled Pons V2 across lane/bot gates, while `8e41bfb07ef5` later disabled Pons V2 and related non-Solana lanes across multiple config/deployment surfaces for a Solana-only operating mode. The latter commit does not establish a Pons V2 protocol failure. | Effective enablement is a cross-file/process/runtime property. Production cutover/rollback must attest the resolved effective config and service/deploy-script behavior, not merely one YAML flag. |
| F86 | HISTORICAL_COMMIT | `2dd4736630e8` introduced a Blockscout credential/account pool with endpoint credit costs, cooldown/unauthorized/exhausted states and reservations after provenance became a material bounded dependency. | Provider concurrency alone is insufficient. External-provider budgets need per-account health/rate/credit ownership and must protect hot-path capacity from background work when the provider exposes such limits. |
| F87 | HISTORICAL_COMMIT | The Pons V2 upgrade commit `5de9d1fb56a1` explicitly reclassified legacy V1 tables/procedures as historical-only for new V2 launches, prohibited storing the V2 curve in legacy `pool_address`, moved position ownership to the EOA, required phase-specific routing/allowances, and staged V2 behind separate enable/dry-run gates. | A protocol-generation upgrade cannot safely reuse a legacy field merely because the type fits. `Argus_Arc` must map each Pons donor field/state by meaning, not name or shape, and keep Pons V1/V2 mechanics out of Argus-owned state. |
| F88 | HISTORICAL_COMMIT | `d048674c7a5d` introduced explicit unknown-lineage categories and initially allowed some unresolved/partial provenance; `7462df3b9fe0` later changed the posture to block unknown partial/unresolved lineage and added typed cross-chain route evidence with bounded timeout. | Missing or incomplete required provenance is not safe evidence. Capital admission stays fail-closed on unresolved mandatory lineage/provenance while alerting may remain separately allowed under the alert-vs-buy contract. |
| F89 | HISTORICAL_COMMIT | `895bf9682f65` hardened upstream blacklisting so shared CEX/bridge infrastructure was filtered from propagation, replaced a tiny hardcoded CEX list with behavior-based maturity detection, and deduplicated propagation addresses before graph writes. | Creator-risk propagation must not poison shared infrastructure or fan out duplicate writes. CEX/bridge/mature-infrastructure boundaries require explicit evidence, and blacklist propagation must be deduplicated and scoped to attributable risk. |
| F90 | HISTORICAL_COMMIT | `077dfe85ade6` replaced Pons `int(min_initial_buy_eth * 1e18)` with `Decimal(str(min_initial_buy_eth)) * Decimal(10**18)` at the launch-admission threshold. | Config/UI decimal amounts must never pass through binary float before conversion to authoritative raw units. `Argus_Arc` parses decimal text/config through `Decimal`/integer helpers with explicit rounding/truncation policy. |
| F91 | HISTORICAL_COMMIT | `9799568ceae4` changed `PersistenceStore.close()` so the SQLite connection remained attached until `measurement_telemetry.stop()` completed instead of clearing `_conn` first. | Shutdown/partial-start rollback must follow dependency order: stop/drain dependents while their store/provider resources are still valid, then close those resources. Do not invalidate a shared dependency before its consumers finish. |
| F92 | HISTORICAL_COMMIT | `80af50054fbb` expanded `ProvenanceHotOutcome` with the evidence needed for a `COMPLETE_SAFE` hot-path result and explicitly documented that admission-safe output must be usable without waiting for optional full enrichment. | Any `Argus_Arc` fast-path/admission result that claims a terminal safe/complete state must be self-contained for every capital decision field. Optional background enrichment may add context, but admission may not rely on data absent from the terminal hot result. |

| F93 | HISTORICAL_COMMIT | `2dd4736630e8` also added explicit concurrent-provider identity validation (`BlockscoutProviderConflictError`) and documented that a provisional provenance candidate may start lineage prefetch but is not sufficient to release hot-resolution ownership because later pages can replace the candidate or reveal unsafe evidence. | Do not implement provenance as first-fast-response-wins. Concurrent valid provider evidence that materially disagrees becomes typed conflict/non-authorizing state, and provisional/partial candidates may accelerate work but cannot authorize capital until the authoritative bounded scan reaches a terminal self-contained result. |
| F94 | HISTORICAL_COMMIT | `10801786bf7e` introduced waiter-counted, shielded shared provenance resolution, and `aea7571f34db` made `ProvenanceResolutionHandle.release()` exactly-once while cancelling an unfinished shared scan only when its final consumer released it. | Coalesced work needs explicit consumer ownership. One caller timeout/cancellation must not cancel shared work still serving another caller; the final consumer must cancel/drain orphaned work and release capacity exactly once. |
| F95 | HISTORICAL_COMMIT | `872fa4190f6f` changed Pons RPC exhaustion from returning `None` to raising typed `PonsRpcExhaustedError` because a successful JSON-RPC response can legitimately contain a `null` result. | Provider exhaustion/error must be distinguishable from a legitimate protocol null/absent result. Infrastructure failure can never be interpreted as authoritative on-chain absence, zero, or clean evidence. |
| F96 | HISTORICAL_COMMIT | `872fa4190f6f` also changed `_sort_token_pair` to reject two identical addresses before ordering them. | Route/PoolKey construction must reject token == quote / currency0 == currency1 before quote/signing. Sorting or normalization must never turn an invalid pair into apparently valid executable state. |
| F97 | HISTORICAL_COMMIT | `6373c755beb2` routed creator-risk snapshot writes through `_preserve_self_blacklist` so refresh/hydration could not overwrite an existing self-blacklisted creator with a weaker state. | Risk-state writes need explicit precedence and legal downgrade rules. Lower-authority refresh/hydration cannot silently erase a durable stronger unsafe/blacklisted state; clearing/downgrading requires an explicit evidence-backed transition. |
| F98 | HISTORICAL_COMMIT | `6373c755beb2` also made `DeployerProvenance.age_resolved` false when provider history was truncated. | Truncated/partial provider history may preserve positive observations but cannot prove absence, oldest activity, clean lineage, or safe age. Preserve typed incomplete/truncated status and fail closed for capital when that evidence is mandatory. |
| F99 | HISTORICAL_COMMIT | `4655ab333f27` added DEX-router-aware funding attribution, and `10801786bf7e` later deduplicated/batched parent-transaction lookups so a router relay could be replaced by the actual transaction initiator when proven. | Shared protocol/router intermediaries are not attributable creator/funder identities. Resolve parent/initiator evidence under the bounded deadline; if required attribution remains unresolved, keep typed incomplete rather than tainting the intermediary or authorizing capital. |
| F100 | CODE + OWNER_DECISION | Current Pons automated trading resolves `pons.trading.trading_private_key` from the existing `${TRADING_PRIVATE_KEY:}` environment secret, while Pons manual users use separate `PONS_MANUAL_KEY_*` secrets. The owner directs `Argus_Arc` automated trading to reuse that same existing EVM private key/EOA on Arc rather than introduce a new Argus automated-signing key. The owner reports that this Arc EOA has already been funded with approximately $2 USDC for gas and bounded live implementation spikes. | `Argus_Arc` automated signing must source the existing `TRADING_PRIVATE_KEY` secret without copying/exposing it. Robinhood 4663 and Arc 5042 share the signer address but remain separate chain/nonce/journal/position domains. Verify the actual Arc native-USDC18 balance immediately before any live use; the approximate reported balance is not a hardcoded reserve/spend value. The owner's funding/statement authorizes bounded implementation/canary live spikes subject to all technical safety gates, but does not itself enable unrestricted normal-production trading. Manual wallet custody remains separate from the automated signer. |
| F101 | CODE + OWNER_DECISION | Current Pons manual trading reads its manual-wallet secret(s) from `PONS_MANUAL_KEY_*`. The owner directs the current `Argus_Arc` manual wallet to use a new `ARGUS_ARC_MANUAL_KEY` environment variable populated with the **same secret value** as the corresponding existing Pons manual key, so the owner-mapped Robinhood and Arc manual wallet derive the same EVM EOA. | Argus manual config must reference `ARGUS_ARC_MANUAL_KEY`, never copy the secret into source/YAML/DB/evidence. Cross-chain key reuse is intentional, but Robinhood and Arc manual nonce/journal/position/recovery state remains chain-qualified. This manual EOA remains distinct from the bot-owned automated `TRADING_PRIVATE_KEY` EOA unless the owner later explicitly changes that custody decision. Additional Telegram users must still receive explicit owner→secret mappings and must not silently share this manual key. |

### Derived Argus requirements (not verified code facts)

The following are binding design requirements derived from the source facts above and the task's safety contract. They must not be reported as capabilities already implemented in DegenScope or Pons.

| ID | Evidence | Derived requirement | Binding consequence |
|---|---|---|---|
| D01 | DERIVED_DESIGN / ARGUS HARDENING | An `ARGUS_ARC_*` callback's compact address has no chain on the wire; its product namespace supplies fixed `arc` context. | Decode the address, reconstruct and validate `TokenIdentity`, then use its canonical key for position, HOLD, Force Sell, dedupe, and financial lookups; use normalized address for RPC, calldata, explorer links, and PoolKeys. Require identity round-trip and every callback variant at no more than 64 UTF-8 bytes. |
| D02 | DERIVED_DESIGN / ARGUS HARDENING | Legacy shared tables have address-shaped fields and consumers that may treat them as executable addresses. | Audit every Argus-touched table, constraint, lookup, callback, and foreign-key consumer; choose the smallest safe chain-aware migration or Argus/EVM seam. Raw address alone is never durable identity authority. |
| D03 | DERIVED_DESIGN / ARGUS HARDENING | EVM business position/trade persistence and transaction-attempt recovery represent separate durable concepts. | `evm_uniswap_*` may inform position/trade representation but never replace Argus's separate signed-envelope journal and lifecycle in §34. If generalized, prove 4663 and 5042 coexist and retain Robinhood route, lookup, ownership, and behavior regression coverage. |
| D04 | DERIVED_DESIGN / ARGUS HARDENING | Product delivery ownership is not established by cursor names alone. | Argus may retrieve and claim only `ARGUS_ARC_*`; API/general and Pons consumers must exclude those triggers before claim; Argus must exclude every other product trigger. Reuse shared Telegram transport/retry/forensics primitives, not an unfiltered generic worker or direct sender. |
| D05 | DERIVED_DESIGN / ARGUS HARDENING | Local creator graph snapshots and live intake position must survive restart without replaying downtime Portal launches. | Rebuild graph snapshots from local SQLite ledger rows and persist the dynamic startup safe-head boundary/cursor; do not create deployment-block bootstrap generations, historical catalogs, or global creator-history readiness. |
| D06 | DERIVED_DESIGN / ARGUS HARDENING | Pool identity and executable state are launch-specific and can drift from defaults or cached values. | Use `poolFee()` and `tickSpacing()` from reconstruction through settlement; mismatch among derived PoolKey/ID, hook `poolId()`, Portal `poolIdFor(...)`, or execution/receipt pool blocks capital. |
| D07 | DERIVED_DESIGN / ARGUS HARDENING | Durable raw-unit accounting needs exact cost-basis conservation. | Store original and remaining raw basis; allocate each partial exit with integer arithmetic against remaining token quantity and remaining basis; final close consumes all remaining basis. No floating point in durable raw-unit accounting. |
| D08 | DERIVED_DESIGN / ARGUS HARDENING | Mutable protocol authority can invalidate new entries while an open position still needs an exit. | Refresh registry, quote approval, and executable route before each new entry. Entry authority drift pauses new entries but does not strand open positions; exits use their durably recorded launch generation/quote/PoolKey/hook and a currently verified executable route. |
| D09 | DERIVED_DESIGN / ARGUS HARDENING | Hash-only pending delivery can amplify one observed item into an RPC lookup before its destination is known. | Prefer full pending objects when supported; otherwise bound hash resolution and HTTP concurrency, discard non-Portal targets as soon as known, record overload/drop metrics, obsolete superseded sender+nonce work, and prioritize confirmed discovery and finance recovery. Do not invent numeric limits. |
| D10 | DERIVED_DESIGN / ARGUS HARDENING | Runtime selection and display-config inspection are separate CLI paths. | Add explicit `Argus_Arc` detection, `--serve` refusal, isolated log/fanout, and redacted `--show-config` validation that starts neither the `Argus_Arc` runtime nor a capital path. New CLI/runtime symbols use `argus_arc`/`ArgusArc...`, not bare `argus`/`Argus...`. |

| D11 | DERIVED_DESIGN / ARGUS HARDENING | Automated and per-user manual positions may coexist for the same Arc token. | The selected position identity/query seam must distinguish chain, token, ownership mode, manual owner where present, execution wallet/strategy where material, and quote context where required. Force Sell may resolve only the bot-owned automated position; a user's Manual Sell may resolve only that user's manual position. |
| D12 | DERIVED_DESIGN / ARGUS HARDENING | Every capital-moving Argus operation needs one recovery contract. | ERC-20 approval, any on-chain Permit2 operation, automated Buy/Exit, creator/emergency Exit, Force Sell, Manual Buy, and Manual Sell all use §34's durable journal/idempotency/signed-envelope/reconciliation guarantees. A confirmed transaction followed by business-state write failure must recover from journal + receipt + authoritative balances without creating a duplicate transaction. |
| D13 | DERIVED_DESIGN / ARGUS HARDENING | Argus is multi-quote while Arc gas is native USDC18. | Persist quote identity/decimals and raw quote-domain basis/proceeds separately from native-USDC18 gas. Authoritative realized PNL is first computed in the actual quote domain; normalized USD/USDC PNL exists only with timestamped/as-of-block S4-proven valuation evidence. |
| D14 | DERIVED_DESIGN / ARGUS HARDENING | A complete Pons product already supplies the battle-tested product architecture. | Reuse/adapt existing Pons/shared implementations by default; greenfield divergence requires explicit protocol, chain-safety, or named hardening evidence in the parity ledger/drift register. |

| D15 | DERIVED_DESIGN / PRODUCT HARDENING | An operator command and the on-chain financial operation it causes must remain durably linked across reclaim/restart. | Persist a stable command→business-idempotency/financial-attempt relationship before signing. Terminal command failure is allowed only when no possibly successful on-chain operation remains unresolved; uncertain/manual-review finance remains recoverable/non-terminal from the command perspective. |
| D16 | DERIVED_DESIGN / MIGRATION SAFETY | Checksummed shared production history makes migration immutability part of correctness. | Keep shared Pons/non-Argus migrations immutable. For this owner-authorized local clean slate, remove obsolete Arc catalog/history DDL from the Arc migration chain and canonical schema; require fresh apply/reopen/checksum proof and make no old-Arc upgrade claim. |
| D17 | DERIVED_DESIGN / PRODUCT HARDENING | The donor's broad `PONS_TRADE` pin predicate does not itself enforce the product label `pin_first_fill`. | Argus pinning needs an explicit, testable eligibility rule and durable/derivable one-time identity; pin failure remains publication-only and never affects finance. |

| D18 | DERIVED_DESIGN / EXECUTION-MODE SAFETY | Dry-run, signed-no-broadcast verification, and live finance have different safety boundaries. | Ordinary dry-run performs no signing/broadcast and no live nonce/allowance side effect; signed-no-broadcast may sign only under an explicit diagnostic gate and must carry durable `broadcast_forbidden`/equivalent semantics so recovery can never send it; live mode alone enters the normal broadcast-capable §34 path. |

| D19 | DERIVED_DESIGN / NAMESPACE SAFETY | Two unrelated DegenScope products cannot safely share a generic `Argus` ownership namespace. | Every new lane-owned path/class/config/table/index/checkpoint/metric/log/event/runtime/operator/Telegram family uses `Argus_Arc`/`argus_arc`/`ArgusArc...`/`ARGUS_ARC_*`; existing Scope/RAVN Argus surfaces remain unchanged except for the minimum shared-consumer exclusions/regressions required to prevent cross-claim. |

| D20 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | A collection of local timeouts does not constitute one bounded admission budget. | Create one monotonic deadline at the `Argus_Arc` admission boundary and propagate remaining budget through queue admission, provenance, graph, fingerprints, provider calls, route checks and nested lineage. Hot admission capacity is reserved from background enrichment; timed-out/cancelled children are drained/cancelled and cannot continue consuming provider slots. |
| D21 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | AMM token ordering can silently invert price while swaps still succeed. | Test quote/price direction for both token0/token1 orderings, `quoteIsToken0`, `zeroForOne`, exact PoolKey currencies, Quoter output, receipt Swap deltas and balance deltas. Display price is derived only after direction is proven. |
| D22 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | WSS ping health and event ordering are separate concerns. | One layer owns keepalive. Recent valid subscription frames count as liveness evidence; a delayed pong alone must not churn an otherwise active lane. Canonical ordering and cursoring use block/transaction/log coordinates, never receive timestamp. |
| D23 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | Typed-model evolution can silently lose evidence through forgotten constructors or serialization seams. | For every new `Argus_Arc` field, maintain a field-propagation crosswalk covering decoders, constructors, copy/replace paths, JSON/cache serialization, DB writes/reads, event payloads, alert enrichment and recovery. Add a round-trip test for material fields. |
| D24 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | Exit correctness is a state transition, not merely successful calldata. | All automatic/manual/operator/emergency/reconciliation exits share chain-qualified single-flight ownership and an idempotent position-close hook. Only one actor may transition an open/tracking position to closed; zero-wallet-balance reconciliation closes without inventing another sell. |
| D25 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | Effective production mode is resolved from multiple config/process/deployment surfaces. | Before canary and after rollback, capture a redacted effective-config/runtime attestation proving lane config, operator config, bot overlay, global fallback, CLI dispatch, service unit and deploy/monitor scripts agree on `Argus_Arc` enablement, dry-run/live mode, manual/automated gates and maintenance ownership. |
| D26 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | Durable launch context is needed after the original event/payload is gone. | Persist the authoritative launch identity/creator/name/symbol/social/logo/protocol-generation/quote/PoolKey metadata required by later trading and alerts at reconstruction time; later consumers may enrich from newer evidence but must not depend on a transient alert payload for core context. |
| D27 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | Legacy donor field names are not semantic authority across protocol generations. | For every persisted `Argus_Arc` field/state reused from Pons/shared code, document semantic equivalence. If meaning differs, create/adapt the correct field/seam rather than overloading a legacy column such as pool/curve/quote/owner state. |
| D28 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | Required provenance that is unresolved, partial, timed out, contradictory, or provider-incomplete cannot authorize capital. | Preserve typed unknown/incomplete reasons and fail closed for capital on mandatory evidence; do not collapse timeout/provider omission/partial lineage to zero or clean. Alert eligibility remains a separate decision. |
| D29 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | Risk propagation can create systemic false positives if shared infrastructure is treated like an attributable private ancestor. | Deduplicate propagation targets and stop/skip propagation at verified CEX/bridge/mature shared-infrastructure boundaries unless independent evidence proves attributable malicious control. |
| D30 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | Binary float can move an exact configured threshold by one or more raw units at conversion boundaries. | Convert user/config decimal quantities from string/Decimal directly to integer raw units with an explicit rounding/truncation contract. No authoritative amount, threshold, min-output, tax, basis or balance conversion may use `float * 10**decimals`. |
| D31 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | Shutdown is a dependency graph, not a bag of `close()` calls. | Startup records acquired resources; partial-start failure and normal shutdown unwind in reverse dependency order. Stop/drain workers, telemetry, repositories and child tasks before closing the store/RPC/session they require. Cleanup is idempotent and safe when only a subset started. |
| D32 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | A terminal hot-path admission result is unsafe if required evidence still lives only in an optional future/background object. | Define the exact evidence payload for every terminal admission status. `SAFE/EXECUTABLE` results are self-contained; missing mandatory evidence yields typed incomplete/unresolved status, never a promise that later enrichment will fill the gap after capital authorization. |

| D33 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | Racing providers and early candidates can reduce latency while still being incomplete or contradictory. | Provider races validate response shape/identity and compare concurrently valid material evidence before authorization. Material disagreement is typed `provider_conflict`/equivalent and blocks capital. Provisional candidates may prefetch lineage/enrichment only; they never downgrade required hot-path capacity or become `SAFE/EXECUTABLE` before the bounded authoritative result is complete. |
| D34 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | Coalescing identical expensive work saves provider capacity only if caller lifetimes are isolated from the shared task lifetime. | Shared provenance/provider work has reference-counted consumers or equivalent ownership. Caller cancellation releases only that consumer; it cannot cancel work still needed elsewhere. The final consumer release cancels/drains unfinished orphan work, clears inflight/cache-future ownership safely, and releases every provider/semaphore lease exactly once. |
| D35 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | A legitimate JSON-RPC null/absence and total provider failure are different facts. | Provider adapters return/raise typed outcomes that preserve `valid-null/absent`, `provider_exhausted`, timeout, malformed response and other error classes. No infrastructure failure may be coerced into zero/None/clean protocol state for admission or settlement. |
| D36 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | Currency sorting cannot make an invalid same-asset pair valid. | Validate launch token and quote/currency identity before PoolKey sorting, quoting or calldata construction; identical normalized currencies are a hard non-executable state. |
| D37 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | Background refresh can race with durable risk decisions and overwrite stronger state unless precedence is explicit. | Define risk-state transition precedence/source authority and perform atomic/conditional writes. A lower-authority refresh cannot downgrade a durable confirmed unsafe/blacklisted state; any allowed clear/downgrade is explicit, evidence-labelled, auditable and tested under concurrent refresh. |
| D38 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | Partial/truncated history cannot support negative or oldest-history conclusions. | Carry completeness/truncation metadata through provenance/graph/cache/DB. Positive unsafe evidence may remain usable, but absence, safe age, clean lineage and complete-history claims require the relevant scan to be complete; otherwise capital sees typed incomplete/unresolved evidence. |
| D39 | DERIVED_DESIGN / HISTORICAL_PONS_HARDENING | A router/relayer can be the immediate transaction sender without being the attributable funding actor. | Provenance distinguishes transport/intermediary addresses from attributable actors, deduplicates bounded parent/initiator lookups, and persists attribution evidence. An unresolved required intermediary hop remains incomplete/non-authorizing and must not blacklist the shared intermediary by default. |
| D40 | DERIVED_DESIGN / OWNER_SIGNER_REUSE | Reusing one EVM private key across Robinhood and Arc gives the same EOA address but does not give the two chains one nonce or transaction-recovery domain. | Key material may be shared only through the existing environment secret. Every automated signer lock, pending-nonce seed, journal lookup, idempotency key, balance/reserve check, transaction hash expectation and recovery path is chain-qualified by at least chain ID + EOA where signer identity matters. Robinhood unresolved finance cannot advance/block/reconcile Arc nonce state, and Arc finance cannot mutate Robinhood state. |
| D41 | DERIVED_DESIGN / OWNER_MANUAL_SIGNER_REUSE | The owner intentionally reuses the same manual EVM secret across Robinhood and Arc under different environment-variable names. Same key/EOA does not imply shared cross-chain business or nonce state. | `ARGUS_ARC_MANUAL_KEY` is the Arc-side secret reference and resolves to the same EOA as the corresponding Pons `PONS_MANUAL_KEY_*`. Manual signer ownership, nonce serialization, financial journals, callbacks, positions, HOLD/exit state and recovery are scoped by chain + owner user + EOA (and position/quote context where applicable). Cross-chain equality of the EOA is expected and must not be treated as a collision. |

---

# 7. MANDATORY COMPLETE PONS PARITY LEDGER

Before production edits, produce a machine-readable or Markdown parity ledger under the task evidence/workspace.

This ledger is mandatory because no hand-authored prompt can safely assume that a directory summary captured every reachable feature.

Inventory at minimum:

## 7.1 Pons protocol/runtime modules

Every current file under:

`src/degenscope_v2/pons/`

including at least:

- `allowance.py`
- `blockscout_pool.py`
- `buy_safety.py`
- `constants.py`
- `creator_graph.py`
- `creator_supply_gate.py`
- `deployer_provenance.py`
- `enums.py`
- `eth_calls.py`
- `exit_economics.py`
- `exit_lock.py`
- `launch_filter.py`
- `launch_fingerprint.py`
- `launch_metadata.py`
- `ledger_bridge.py`
- `manual_protocol.py`
- `models.py`
- `operator_commands.py`
- `phase.py`
- `position_lifecycle.py`
- `protocol.py`
- `repository.py`
- `rpc_client.py`
- `runtime.py`
- `social_links.py`
- `tasks.py`
- `ticker_gate.py`
- `trading_identity.py`
- `v2_identity.py`
- `v2_protocol.py`
- `v2_repository.py`

## 7.2 Monitoring

- `src/degenscope_v2/monitoring/pons_listener.py`
- `src/degenscope_v2/monitoring/pons_v2_listener.py`

## 7.3 Trading

Every current `src/degenscope_v2/trading/pons_*` module, including:

- bundle profiler;
- creator-exit watcher;
- dump watch;
- exit price feed;
- manual trader;
- metrics;
- post-fill;
- strategy;
- V2 executor;
- V2 exit;
- V2 manual;
- V2 post-fill;
- V2 quote;
- V2 supervisor;
- V2 watch;
- vault trader.

## 7.4 Alerting and Telegram

- `src/degenscope_v2/alerting/pons_alert_build.py`
- `src/degenscope_v2/alerting/pons_alert_models.py`
- `src/degenscope_v2/alerting/pons_enqueue.py`
- `src/degenscope_v2/alerting/pons_message_formatter.py`
- Pons-specific branches in `src/degenscope_v2/alerting/alert_router.py`
- Pons-specific branches in `src/degenscope_v2/alerting/worker.py`
- Pons callback routing and handlers in `src/degenscope_v2/telegram/callback_handlers.py`
- shared Telegram ACL/callback-ack infrastructure reached by those handlers.

## 7.5 Persistence

Inventory the Pons-owned schema objects in the current canonical schema, including:

- V2 launches;
- V2 opening buys;
- V2 execution attempts;
- creator launches;
- first buyers;
- trade outcomes;
- operator holds;
- operator commands;
- launch fingerprints;
- creator funding edges;
- creator risk snapshots;
- exit tracking;
- indexes/constraints associated with those tables;
- generic `positions`/trade state used by Pons manual trading.

## 7.6 Configuration

- every current Pons config class in `core/config.py`;
- `config/pons/pons.yaml`;
- `config/pons/operator.yaml`;
- `bots/pons-sniper.yaml`;
- Pons merge logic in `load_config()`;
- Pons CLI/runtime selection.

## 7.7 Operations

Inventory:

- `config/systemd/degenscope-pons.service`;
- `scripts/monitor_pons_deploy.sh`;
- `scripts/pons_graph_repair.py`;
- tracked Pons funding/vault tools;
- local-only emergency force-sell and EOA-forensics workflows documented by `docs/knowledge-base/13-pons-operator-runbook.md`;
- any other reachable current Pons operator script discovered during the audit.

## Existing Pons tests and historical evidence

Inspect the current local-only `tests/test_pons*` inventory and relevant shared tests
before coding. Map each ledger responsibility to the nearest existing test file and
specific test(s) that protect it. Record which unchanged Pons tests will be run after
Argus runtime closure. Do not treat the test filename or a passing test as proof of a
broader behavior than its assertions establish.

Inspect relevant accepted artifacts already under `playground/out/` before proposing a
new spike. Record each artifact's path, chain/protocol, provider where applicable,
observation window, finding, and limits. Reuse settled Pons implementation evidence;
do not rerun Pons probes merely to repeat known results. Robinhood evidence is not Arc
provider or protocol evidence and cannot satisfy S1–S10.

Known Pons references to classify during the ledger pass:

- `playground/out/pons_gates/pons_mempool_pending_spike.json` records a 120-second
  Robinhood (4663) observation: pending subscription was accepted, 37 confirmed
  launches were observed through logs, and no pending transactions were delivered.
- `playground/out/pons_gates/pons_alchemy_mempool_probe.json` and
  `playground/out/pons_gates/pons_chainstack_mempool_probe.json` also distinguish
  confirmed/log delivery from absent pending-launch delivery on Robinhood.
- `tests/test_pons_parity.py` and `playground/out/pons_parity_spike/` cover a narrow
  C8E2 execution timing/metrics parity slice; they do not establish complete Pons
  product parity.
- `config/pons/pons.yaml` and `bots/pons-sniper.yaml` set the Pons vault
  `mempool_lead` default to zero; `tests/test_pons_config.py::test_pons_config_defaults`
  asserts zero. Use this as evidence of the current Pons inactive/default posture, not
  as evidence that Arc has the same provider behavior.
- `tests/test_pons_exit_price_feed.py` and
  `playground/out/pons_exit_price_wss_spike/results_post_prompt14.json` inform the
  current Pons exit-price-feed design; the spike is not Arc performance evidence.

Historical provider artifacts can contain credential-bearing URLs. In particular,
`playground/out/pons_gates/pons_alchemy_mempool_probe.json` must not be printed, copied,
or committed raw. Treat the credential it contains as exposed and require owner rotation
before reuse. Store only sanitized structural results; never retain provider URLs,
tokens, cookies, or authorization material in task evidence.

## 7.8 Ledger row format

Every donor item must receive:

- donor path;
- donor symbol/table/config key;
- reachability: `ACTIVE`, `GATED`, `RECOVERY`, `OPERATOR`, `STAGED`, or proven `DEAD`;
- product responsibility;
- Argus disposition:
  - `SHARED_UNCHANGED`,
  - `ARGUS_ADAPTER`,
  - `ARGUS_REPLACEMENT`,
  - `NOT_APPLICABLE_PROTOCOL_SPECIFIC`,
  - `DEAD_WITH_EVIDENCE`;
- Argus implementation path;
- producer;
- consumer;
- persistence owner;
- restart behavior;
- exact current source evidence (`path:symbol` or schema/config object);
- relevant existing Pons test path and test selector, including the specific invariant
  covered and any assertion limits;
- relevant current schema object and migration history, plus prior spike/artifact path,
  chain/provider/window, finding, and applicability limits;
  use `NONE_FOUND`/`NOT_APPLICABLE_PROTOCOL_SPECIFIC` only after searching the relevant
  local evidence set;
- Argus implementation verification selector or exact evidence artifact path once known.

Each row must cite exact current source, closest relevant Pons tests, applicable
schema/migration history, and any prior spike artifact. Keep chain-specific artifacts
labelled as such. In particular, prior Pons pending-mempool evidence is Robinhood-only
and does not prove Arc pending visibility; `test_pons_parity.py` covers narrow
execution-metrics parity and is not whole-product parity.

For every reachable Pons donor module, recursively trace material shared behavior it
depends on rather than stopping at the nearest `pons_*` file. This includes, where
reached: `PersistenceStore`, schema/model helpers, event ledger/cursor/claim semantics,
canonical token identity, config loading, Telegram ACL/callback acknowledgement,
Telegram transport/destination delivery, retry/dead-letter/dedupe, metrics, structured
logging, CLI/runtime dispatch, persistence-maintenance ownership, shutdown/draining,
and shared lock/nonce infrastructure. Every material shared dependency receives the
same disposition classification. This prevents a superficially complete Pons-file port
from omitting product behavior implemented one layer below the donor.

A row cannot be `NOT_APPLICABLE` merely because Argus uses a different protocol. The **protocol mechanism** can be inapplicable while the **product responsibility** still requires an Argus replacement.

Examples:

- Pons V1 vault funding: protocol-specific and likely N/A.
- emergency position liquidation: product responsibility remains mandatory and needs Argus EOA/v4 replacement.
- Pons V1 unlock timing: protocol-specific N/A.
- early launch discovery: mandatory responsibility, implemented through Portal/provider evidence instead.
- WETH handling: protocol-specific N/A.
- gas-reserve safety: mandatory responsibility adapted to native USDC18.

## 7.9 Required local evidence files

Use this exact gitignored evidence root:

`playground/out/argus_arc_pons_port/`

Write sanitized machine-readable files at these paths:

- `parity_ledger.json` — complete donor, test, schema/migration, configuration,
  operations, and historical-artifact crosswalk;
- `precode_drift_register.json` — append-only source/task discrepancies and decisions;
- `s01_rpc_capabilities.json`;
- `s02_pending_visibility.json`;
- `s03_portal_prediction_replay.json`;
- `s04_quote_registry_pair_authority.json`;
- `s05_current_buy_sell_route.json`;
- `s06_arc_usdc_accounting.json`;
- `s07_blockscout_provenance.json`;
- `s08_contract_identity.json`;
- `s09_first_buyer_bundle_validity.json`;
- `s10_historical_market_compatibility.json`;
- `cross_chain_identity_isolation.json`;
- `evm_persistence_compatibility.json`;
- `argus_alert_consumer_ownership.json`;
- `live_intake_boundary.json` — dynamic startup safe-head, first live block, cursor, and restart skip proof;
- `local_creator_graph_bootstrap.json` — local-ledger-only graph restoration proof;
- `mutable_protocol_authority_refresh.json`;
- `pending_backpressure_isolation.json`;
- `argus_cli_isolation.json`;
- `schema_migration_rehearsal.json` — fresh clean-slate schema apply/reopen/checksum evidence; no pre-refactor Arc upgrade claim;
- `financial_lifecycle_recovery.json` — legal transition/evidence matrix plus crash/restart recovery cases;
- `operator_finance_recovery.json` — command→financial-attempt linkage, stale reclaim and no-duplicate proofs;
- `argus_first_fill_pinning.json` — exact eligibility/idempotency and pin-failure-isolation proof;
- `multi_quote_accounting.json` — raw quote/basis/proceeds/native-gas and valuation-domain cases;
- `execution_mode_isolation.json` — dry-run/no-sign/no-send, signed-no-broadcast isolation and live-mode gating proof;
- `argus_arc_namespace_isolation.json` — product-owned naming/import/config/trigger isolation from the unrelated Scope/RAVN Argus subsystem;
- `pons_history_pitfalls_crosswalk.json` — commit-backed historical Pons gotcha → Argus_Arc prevention mapping;
- `effective_config_cutover.json` — redacted resolved config/service/CLI/deploy ownership before canary and after rollback rehearsal, including proof that Argus automated signing resolves the existing `TRADING_PRIVATE_KEY` source, the derived automated EOA matches Robinhood, Argus manual signing resolves `ARGUS_ARC_MANUAL_KEY` to the same public EOA as the corresponding Pons `PONS_MANUAL_KEY_*`, and all nonce/journal ownership remains chain-qualified (never store secret values);
- `completion_evidence.json` — final gate statuses and links to the files above.

Do not store credentials, raw provider URLs, cookies, authorization headers, private
keys, or signed transaction bytes in these artifacts. The human-readable task narrative
belongs in the final completion report, not under `playground/out/`.

The final task cannot PASS while any parity-ledger row is unclassified.

---

# 7A. MANDATORY HISTORICAL PONS PITFALL CROSSWALK

The parity ledger covers the current donor. Separately inspect historical corrective commits because they document failure classes that only became obvious after the first Pons implementation existed.

Create `playground/out/argus_arc_pons_port/pons_history_pitfalls_crosswalk.json`.

Each row records historical SHA/date, affected Pons path/symbol, original pitfall, correction, whether the same failure class can exist in `Argus_Arc`, exact prevention requirement, implementation path, test/evidence, and `COVERED` / `NOT_APPLICABLE_PROTOCOL_SPECIFIC` / `BLOCKED` status.

Minimum commit set:

- `5bca8b9e80a2` + `3d2bbe9d6c9b`: config-before-runtime/lifecycle ownership;
- `0cdce0a9eb2d`: token0/token1 price-direction correction;
- `6122da026f5b` + `f7376e73fcb6`: exit locking, chain qualification, close hooks/reconciliation;
- `534a69957750`: manual-sell position/ownership preflight;
- `27da076f9c58`: deterministic transaction ordering and active-traffic WSS liveness;
- `c18aa7f133c6`, `077dfe85ade6`, `d79e33669877`, `7d693dcf5b2e`, `c96dab52bae2`, `00404bfa1068`: timeout stacking, concurrency, hot/background capacity, deadline propagation and cancellation;
- `683da40f4e95`: typed-field propagation omission;
- `188fcd5fdb4b`: execution-status/failure-reason alert semantics;
- `5de9d1fb56a1`: V1/V2 protocol/state-storage boundary correction and staged gates;
- `d048674c7a5d` + `7462df3b9fe0`: unresolved/partial lineage classification evolving to fail-closed capital admission;
- `895bf9682f65`: CEX/bridge boundary protection, blacklist deduplication and removal of brittle tiny hardcoded infrastructure lists;
- `9799568ceae4` + `1674d9b83f01`: V2 enablement plus chain-qualified context/durable metadata fixes;
- `2dd4736630e8`: provider-account/credit pool hardening, concurrent-provider identity-conflict detection, and provisional-candidate non-authority;
- `10801786bf7e` + `aea7571f34db`: waiter-counted shared provenance resolution, caller-cancellation isolation, exactly-once consumer release and final-consumer orphan cancellation;
- `872fa4190f6f`: typed RPC exhaustion distinct from a legitimate JSON-RPC null result, plus same-address token-pair rejection;
- `6373c755beb2`: sticky stronger-risk-state preservation during snapshot refresh and truncated-history non-authority for age/completeness;
- `4655ab333f27` + `10801786bf7e`: router-intermediary attribution to proven transaction initiators with deduplicated/bounded parent lookups;
- `8e41bfb07ef5`: cross-surface disablement/operational-mode cutover. Treat this as effective-config breadth evidence, not evidence that Pons V2 protocol failed;
- `077dfe85ade6`: exact Decimal-to-raw-unit threshold conversion instead of binary-float multiplication;
- `9799568ceae4`: shutdown dependency ordering in `PersistenceStore.close()`;
- `80af50054fbb`: self-contained admission-safe hot outcome versus optional background enrichment.

Port the failure-prevention principle, not a Robinhood-specific mechanism that Arc evidence does not support.

---

# 8. ARC MAINNET CONTRACT

## 8.1 Chain identity

Use canonical product chain identifier:

`arc`

and numeric EVM chain ID:

`5042`

Extend `src/degenscope_v2/contracts/identity.py` so:

- `arc` is a supported EVM chain;
- numeric alias `5042` resolves to `arc`;
- Arc addresses use the existing EVM normalization rules;
- canonical `TokenIdentity` works for Arc;
- persistence identities are chain-aware;
- Arc token identities cannot collide with Robinhood identities.

Do not bypass the canonical identity layer by storing arbitrary `"5042"` and `"arc"` variants in different tables.

## 8.2 Native asset

Arc native gas/value asset is USDC.

Keep these concepts separate:

- native USDC raw domain: 18 decimals;
- ERC-20 USDC raw domain: 6 decimals;
- same underlying economic balance;
- ERC-20 interface truncates the bottom 12 native-decimal places;
- ERC-20 USDC address:
  `0x3600000000000000000000000000000000000000`.

Never create:

- WETH;
- WUSDC;
- wrapped-native compatibility;
- ETH-labelled amounts;
- Pons `*_weth_*` field names in the new Argus public domain model.

A raw integer crossing USDC18 ↔ USDC6 must do so through an explicit conversion boundary.

## 8.3 Transfer/event accounting

Native system emitter:

`0xffffFFFfFFffffffffffffffFfFFFfffFFFfFFfE`

Rules:

- every explicit native USDC movement uses the 18-decimal system stream;
- ERC-20 USDC calls additionally produce the 6-decimal ERC-20 stream;
- do not treat the two logs as two economic transfers;
- preserve emitter/domain provenance;
- gas deductions generate neither transfer event;
- derive gas cost from the receipt.

## 8.4 Arc transaction rules

At minimum account for:

- the **current S1-validated Arc Mainnet** base-fee/admission policy rather than a
  hardcoded 20 Gwei assumption;
- the official documentation conflict in F35 and the possibility that an underpriced
  transaction is not admitted to the mempool;
- deterministic finality on inclusion;
- type-3/blob transactions unsupported;
- native zero-address restrictions;
- blocklist-related value-transfer reverts;
- value-to-precompile restrictions;
- possible value-forwarding failures even with sufficient balance;
- EIP-7702 support;
- non-strict block timestamps.

Use type-2/EIP-1559 transaction semantics unless current live/ABI route evidence requires another supported Arc transaction type.

Do not generate type-3 transactions.

Where an Arc-specific EVM behavior must be simulated locally, use Arc Foundry / `arc-anvil --network arc`, not stock Anvil.

## 8.5 Ordering/finality

Use:

`block_number → transaction_index → log_index`

for deterministic event order.

Timestamp is display/economic-time evidence, not the canonical ordering key.

Once a transaction is included, deterministic Arc finality means do not copy Ethereum-style multi-confirmation/reorg rollback machinery without current evidence that Arc requires it.

Still preserve:

- provider disagreement detection;
- WSS reconnect;
- log catch-up;
- duplicate suppression;
- receipt/hash reconciliation before inclusion.

---

# 9. CURRENT ARGUS PROTOCOL CONTRACT

## 9.1 Current new-launch Portal

Current new-launch Portal authority:

`0xB021Be536808f551b31789422Fd28a6c9c6e97Da`

Current known deployment block:

`20395275`

The implementing agent must reverify both before source edits.

Portal #7 is the current **new-launch hot path**.

Do not use an older Portal for current launch writes/discovery because it has a similar record shape.

## 9.2 Portal #7 launch ABI

Use the checked-in exact ABI, not a hand-written signature.

Current launch structure contains:

- name;
- symbol;
- totalSupply;
- startFdvUsdc6;
- bondFdvUsdc6;
- buyTaxBps;
- sellTaxBps;
- creatorBps;
- burnBps;
- dividendBps;
- liquidityBps;
- devBuyQuote;
- quoteAsset;
- expectConvert;
- metadata imageURI;
- website;
- twitter;
- telegram;
- description;
- salt;
- hookSalt.

Current call is nonpayable.

Never infer developer-buy funding from `msg.value`.

## 9.3 Current Portal events

Reconstruct relevant launch facts from exact receipt events including:

- `TokenCreated`;
- `PartsDeployed`;
- `CurveOpened`;
- `DevBuy`;
- `FeeConfigured`.

`TokenCreated` is minimum authoritative launch identity evidence.

Missing supplemental evidence remains missing/unknown until current state reads resolve it.

Do not synthesize zero/default protocol values.

## 9.4 Deterministic prediction

Current Portal exposes, among other current functions:

- `predictHook`;
- `predictSplitter`;
- `predictToken`;
- `poolIdFor`;
- `launches`;
- `getTokens`;
- `tokenCount`.

Pending prediction is permitted only when:

1. the actual Portal transaction is observed before inclusion;
2. its calldata is available;
3. creator/sender semantics are known;
4. exact prediction inputs can be reconstructed;
5. prediction functions validate the result.

## 9.5 Current launch record / hook

Portal launch state and hook must provide enough evidence to reconstruct:

- creator;
- tick start;
- token ordering;
- locker;
- hook;
- splitter;
- buy/sell tax;
- position ID;
- bond tick;
- quote asset;
- pool ID;
- bonded state.

Hook authority includes current functions such as:

- `bonded()`;
- `bondTick()`;
- `bondBound()`;
- `currentSnipeTaxBps()`;
- `launchedAt()`;
- `poolId()`;
- `quoteAsset()`;
- `quoteIsToken0()`;
- `buyTaxBps()`;
- `sellTaxBps()`;
- `poolFee()`;
- `tickSpacing()`.

Preserve the launch tuple's `expectConvert` value through pending and confirmed
reconstruction. Validate its executable meaning against the current S4-proven
Portal/quote-registry/conversion route. It is not cosmetic metadata and must not, by
itself, be treated as proof of conversion support. Contradictory or unresolved
conversion semantics are non-executable for capital while otherwise authoritative
launch alerting may remain available under the buy-vs-alert policy.

## 9.6 Argus state model

Do not reproduce Pons V2's curve→V4 phase machine.

## 9.7 Current Argus documentation alignment

The implementation must also satisfy the current Argus integration documentation
where it is more specific than the preceding protocol contract:

- Maintain a versioned Portal registry for every supported Portal, including Portal
  #7 from the bundle's separate `portal7` section. Deduplicate addresses
  case-insensitively, preserve each launch's originating Portal permanently, and
  never infer a Portal #8.
- Verify Arc Mainnet chain identity and deployed bytecode for configured contracts
  before treating an address as authoritative. Do not substitute an address from
  another chain because its contract name matches.
- Discover launches per Portal from that Portal's deployment boundary and dispatch
  by Portal family **and** event signature. Validate the exact record width and ABI
  before decoding; a matching word count alone does not distinguish legacy v3,
  Portal #6, and Portal #7.
- Treat `TokenCreated.poolId` as event data and bind every token to its originating
  Portal, hook, locker, splitter, PoolManager, and pool ID. Index shared
  PoolManager activity by `(chain_id, pool_manager, pool_id)`, not by manager address
  alone, and preserve canonical block/transaction/log identity for deduplication
  and reorg recovery.
- Accept launch-specific hooks independently, including distinct hooks deployed from
  one implementation family. Read StateView price/liquidity and each hook's fee,
  quote, and bonding state for the bound pool; a locker is not a pool address and
  bonding must not be inferred solely from the current tick.
- Keep v3 and v4 swap-side conventions separate. Preserve quote-asset identity,
  payout-asset identity, native gas units, ERC-20 units, and decimals as distinct
  domains; do not treat manager balances as pool reserves or infer USD value from
  an arbitrary quote.
- If payout/accounting is surfaced, distinguish accrued or credited balances,
  claimable balances, conversion-queued state, conversion completion, and actual
  payout events. A queued conversion is not a paid payout, and `claim(address)`
  must be interpreted using the originating Portal/splitter ABI and return shape.
- A failed, timed-out, or undecodable lookup is unresolved evidence, not proof of
  token absence, non-Argus origin, zero state, or unsupported routing. Preserve the
  unresolved state and apply the existing alert-versus-capital admission policy.

Use the derived Argus state model:

- `PENDING_INTENT`
- `LIVE_PRE_BOND`
- `BONDED`
- `STATE_UNAVAILABLE`
- `IDENTITY_MISMATCH`
- `UNSUPPORTED_ROUTE`

`PENDING_INTENT` is non-executable.

`STATE_UNAVAILABLE`, `IDENTITY_MISMATCH`, and `UNSUPPORTED_ROUTE` are non-executable.

Both valid live states use the actual current market route determined from Argus state.

---

# 10. CURRENT UNISWAP V4 IDENTITY

Current official Uniswap v4 Arc deployment references (F68) must still be reverified through S8/live code before use:

- PoolManager:
  `0x8366a39CC670B4001A1121B8F6A443A643e40951`
- StateView:
  `0xF3334192D15450CdD385c8B70e03f9A6bD9E673b`
- PositionManager:
  `0x6049c9a0e26405C0985f9E3685C87d0aE917f82B`
- Quoter:
  `0x8Dc178eFB8111BB0973Dd9d722ebeFF267c98F94`
- UniversalRouter:
  `0x4fcA4a51Ab4F23A7447b3284fBd7D73289A89Fb1`
- Permit2:
  `0x000000000022D473030F116dDEE9F6B43aC78BA3`

The Portal ABI exposes `POOL_FEE()` and `TICK_SPACING()` getters, but no numeric value in
this task is a universal per-launch authority. Re-read the current Portal/hook/registry
state and use each launch hook's `poolFee()`/`tickSpacing()` plus exact PoolKey checks.
Do not copy a reference/default numeric fee or spacing into production routing.

Exact PoolKey includes:

- sorted currency0;
- sorted currency1;
- fee;
- tick spacing;
- exact per-launch hook.

The per-launch hook is part of pool identity.

---

# 11. QUOTE-ASSET AUTHORITY

Argus must be implemented as a multi-quote-capable product boundary.

At the audit snapshot, live product pages showed USDC, `ARGUS pair`, and `ARCASH estimate`
trade-input labels, while the checked-in product-catalog snapshot named USDC and EURC.
The mismatch is precisely why UI/catalog presentation cannot be runtime route authority.
It proves the implementation must not be architecturally USDC-only, but it is **not**
sufficient evidence to hardcode any quote address or assume that an observed label is
currently executable.

The exact runtime authority is:

1. launch `quoteAsset`;
2. Portal/hook state;
3. current approved quote registry;
4. current verified executable route;
5. exact token decimals.

The static `argus-pair-catalog.json` in the sibling Argusbot repository is a useful checked snapshot, not the only permissible runtime universe.

Unknown quote asset:

`UNSUPPORTED_ROUTE`

for capital.

It may still be a valid launch alert if launch identity is otherwise authoritative.

---

# 12. MANDATORY EVIDENCE SPIKES

These spikes are requirements of this same task.

Do not defer them to another agent.

No spike may intentionally broadcast capital-moving transactions.

Do not expose credentials.

## S1. Arc RPC and chain semantics

Probe current:

- public Arc RPC;
- Allnodes owner-provided Arc endpoint;
- Alchemy;
- Chainstack owner-provided Arc endpoint;
- and optionally current officially documented alternatives if useful.

Verify per provider:

- chain ID;
- head;
- `eth_getCode`;
- `eth_getLogs`;
- receipts;
- transaction lookup;
- transaction count;
- gas estimate;
- gas price;
- fee history where supported;
- current Mainnet block `baseFeePerGas` and, where available, the next-base-fee evidence
  documented by Arc;
- any provider/protocol evidence that unambiguously establishes the current Mainnet
  minimum/admission floor, without broadcasting a deliberately underpriced transaction;
- WSS `newHeads`;
- WSS logs;
- reconnect behavior;
- JSON-RPC array/batch behavior.

Do not make production correctness depend on batch RPC.

Save provider/method capability evidence. Record the F35 documentation conflict and the
resolved Mainnet fee-admission rule/source. If Mainnet evidence cannot establish a safe
rule, mark live-capital fee readiness unresolved/blocked rather than silently inheriting
the testnet-labelled 20 Gwei value.

Allnodes and Chainstack must be labelled owner-provided provider capabilities, not official Arc-documentation guarantees.

## S2. Genuine pre-inclusion Portal visibility

This spike determines whether the requested pre-launch capability is technically available.

For Allnodes, Alchemy and Chainstack where credentials exist, test:

- `newPendingTransactions`;
- full pending payload mode where offered;
- hash then immediate transaction lookup;
- provider-specific pending subscriptions documented by that provider.

For every confirmed Portal #7 launch in the observation window record:

- tx hash;
- provider;
- first pending observation;
- whether blockNumber was null then;
- sender;
- nonce;
- target;
- calldata availability;
- decode result;
- eventual confirmed block/order;
- first confirmed observation;
- lead time.

A transaction first observed when it already has a block is **not** pre-launch evidence.

Report:

`usable pre-inclusion launches / all confirmed Portal #7 launches in the same window`

not anecdotal success.

### S2 outcomes

`PROCEED_PENDING`: at least one transaction is first observed with `blockNumber == null`,
contains sufficient calldata/creator context for the intended Portal #7 path, and is
later matched to its confirmed launch. This proves an observed technical capability and
permits implementation of the optional pending listener. It does **not** prove coverage,
reliability, operational readiness, or permission to enable it.

`PENDING_NOT_DEMONSTRATED`: no matching true pre-inclusion transaction was observed in
the measured window. Do not equate an empty window, unavailable credentials, an
authentication gate, or a subscription acknowledgement with proof that the provider
does not support pending delivery. Classify each route using repository evidence states,
including `observed-unsupported`, `not-yet-exercised`, and `auth/captcha-gated`.

`PENDING_READINESS_UNRESOLVED`: technical capability was observed, but measured coverage,
lead-time distribution, stability/reconnect behavior, or observation sample has not been
accepted by the owner as sufficient for operation. Do not invent a numeric threshold.
Keep pending acceleration independently disabled while this status remains.

`PENDING_READINESS_ACCEPTED`: the owner has reviewed the measured evidence and explicitly
accepted its operational readiness. This status does not itself authorize production
enablement or a live canary; those remain subject to §69–70.

If pending capability is not demonstrated or readiness remains unresolved:

- continue implementing the complete confirmed Pons-equivalent product;
- do not invent or relabel pre-launch support;
- leave pending acceleration independently disabled;
- keep collecting only evidence material to the status; do not repeat settled Pons probes;
- report the exact capability/readiness status and evidence owner in the final matrix;
- do not declare full pre-launch acceptance until capability and readiness are accepted.

Report the measured window, confirmed-launch denominator, pending-match numerator,
coverage ratio, lead-time distribution, reconnect/outage observations, and sample
limitations. No minimum sample size or coverage percentage is preselected here; the owner
must decide whether the actual evidence is sufficient before pending acceleration is
enabled.

Failure of optional pending visibility must not prevent implementing safe confirmed discovery, Telegram trading, exits, persistence and the rest of Argus parity.

## S3. Portal prediction replay

Using real current launch transactions:

- decode input;
- resolve actual creator semantics;
- test direct sender versus any forwarding path;
- predict hook;
- validate hook prediction;
- predict splitter;
- predict token;
- derive pool ID;
- compare all outputs with confirmed receipt + state.

Prediction must be exact for every captured supported fixture used to authorize production pending prediction.

## S4. Quote registry / pair authority

Determine current:

- approved Portal quote assets;
- token addresses;
- decimals;
- route availability;
- PoolKey parameters;
- converter/valuation mechanisms;
- checked-in USDC/EURC catalog entries versus current Portal approval/registry reality;
- current live-product `ARGUS pair` and `ARCASH estimate` labels versus their actual on-chain `quoteAsset`, route and valuation semantics;
- every additional current Portal #7-approved quote encountered.

Distinguish:

- UI display label;
- actual on-chain `quoteAsset`;
- trade route;
- USD valuation route.

Do not infer an address from a UI label.

## S5. Current exact buy/sell route

Replay recent public successful trades.

Prove:

- exact UniversalRouter commands/actions;
- PoolKey;
- zeroForOne/input direction;
- Quoter call shape;
- allowance requirements;
- Permit2 requirements;
- approval spender;
- token/native semantics;
- receipt Swap identity;
- actual input/output derivation;
- sell route;
- gas envelope.

Never copy Pons V2 router bytes merely because both use Uniswap v4.

## S6. Arc USDC accounting

Prove against current Arc data:

- `eth_getBalance`;
- ERC-20 `balanceOf`;
- exact USDC18↔USDC6 relation;
- truncation behavior;
- system Transfer events;
- ERC-20 Transfer events;
- a receipt containing both;
- gas-cost derivation.

Document a single authoritative accounting rule for each consumer.

## S7. Arc Blockscout/explorer provenance

Prove the APIs required by current Pons deployer-provenance behavior:

- address transactions;
- oldest activity;
- account activity/nonce or equivalent;
- inbound/outbound funding;
- ERC-20 transfers where relevant;
- contract classification;
- pagination;
- API-key handling;
- rate-limit response;
- timestamp/block fields;
- provider omissions/errors.

Missing rows are not automatically zero activity.

If one Pons signal is unavailable through Blockscout, prove the smallest Arc RPC/on-chain fallback.

## S8. Protocol deployment identity

For every required current contract, including the Portal-selected quote registry and
any converter/valuation contract consumed by the production route:

- verify code exists;
- determine proxy/direct identity where relevant;
- record runtime code hash when stable and appropriate;
- determine mutable pointers/registry state;
- distinguish immutable identity from mutable protocol policy.

Do not pin mutable values as if they were contract identity.

## S9. Arc first-buyer / bundle heuristic validity

Pons V1 has a Robinhood-oriented soft clustering heuristic involving transaction tip/gas-limit similarity.

Do not assume this remains useful on Arc.

Using recent real Argus launches:

- collect deterministic first-buyer transactions;
- inspect gas/priority fields;
- determine whether the Pons heuristic retains discriminatory information;
- compare with known same-transaction/dev-buy evidence;
- record result.

First-buyer collection itself is mandatory.

If the old tip+gas heuristic is not meaningful on Arc, classify only that heuristic as `NOT_APPLICABLE_PROTOCOL_SPECIFIC` and do not create fake bundle scores.

Preserve any other valid bundle/syndicate evidence.

## S10. Historical market compatibility

Using the checked-in history registry as the baseline and live historical examples for
reverification, prove:

- exact Portal-generation provenance, including the checked-in baseline that #1-#2 are legacy v3 and #3-#7 are hooked v4;
- v3 identification;
- v4 identification, including #6 versus #7 despite their shared 11-word record width;
- route discrimination;
- manual quote/sell feasibility for supported historical tokens;
- which historical generations are safe to support.

The automated current-launch hot path remains Portal #7.

---

# 13. TARGET PACKAGE / FILE OWNERSHIP

Create:

`src/degenscope_v2/argus_arc_chain/`

for `Argus_Arc` chain/protocol/runtime-domain logic.

Do **not** create a generic DegenScope-owned `src/degenscope_v2/argus/` package or reuse
existing Scope/RAVN Argus modules for launchpad product ownership. New class names in
this lane use the `ArgusArc...` prefix where a product-specific class prefix is needed.

Expected responsibility modules include as appropriate:

- constants/runtime authority;
- typed models;
- Arc units;
- Portal #7 ABI/protocol;
- prediction;
- identity/reconciliation;
- RPC;
- pending discovery;
- market/bond state;
- launch filter;
- fingerprints;
- provenance;
- Blockscout pool;
- creator graph;
- supply/dev-buy gates;
- ledger repository/bridge;
- transaction lifecycle;
- financial repository;
- operator command domain;
- runtime/tasks.

Chain-specific monitoring belongs under:

`src/degenscope_v2/monitoring/argus_arc_*`

Trading belongs under:

`src/degenscope_v2/trading/argus_arc_*`

Alert-specific adapters belong under:

`src/degenscope_v2/alerting/argus_arc_*`

But Argus must also be integrated into the existing shared:

- `alerting/worker.py`;
- `alerting/alert_router.py`;
- `telegram/callback_handlers.py`;
- `contracts/identity.py`;
- `core/config.py`;
- canonical schema;
- CLI/runtime dispatch.

Do not isolate Argus so completely that the shared Telegram/API product cannot reach it.

---

# 14. REQUIRED CHANGE 1 — ADD ARC TO CANONICAL TOKEN IDENTITY

**Current behavior:** canonical identity supports known EVM chains including Robinhood, but Arc is not currently an accepted EVM chain identifier.

**Required behavior:**

- add canonical chain `arc`;
- normalize numeric `5042` to `arc`;
- validate Arc EVM addresses;
- permit `TokenIdentity.from_address("arc", ...)`;
- persist and query canonical Arc identity without changing address-shaped legacy
  `mint` fields into identity strings;
- extend the relevant liquidity-token denylist with current approved stable/quote assets only when doing so is semantically correct for the existing consumer.

Keep `TokenIdentity.identity_key` as the chain-safe identity/dedupe/FK key and
`TokenIdentity.normalized_address` as the actual on-chain address for RPC calls,
calldata, explorer links, PoolKeys, and any legacy consumer that treats `mint` as an
address. Do not prescribe `tokens.mint = identity_key`. Before choosing a storage seam,
inventory every Argus-touched table, constraint, lookup, callback, and foreign-key
consumer; choose the smallest safe chain-aware migration or dedicated EVM/Argus seam.
Raw address alone must never be durable identity authority.

For compact Arc Telegram callbacks, the `ARGUS_ARC_*` namespace supplies the fixed `arc`
chain context. Decode the compact 20-byte address, construct and validate
`TokenIdentity.from_address("arc", address)`, then use its canonical key for position,
HOLD, Force Sell, dedupe, and financial lookups. Do this before any lookup or action.
Never fall through to a generic raw-address lookup or Solana identity fallback. Keep
the normalized address for execution and display uses. Identity round-trip and every
callback variant must fit within Telegram's 64-byte UTF-8 callback-data limit.

Do not treat every Argus quote token as globally unalertable unless the current canonical denylist's consumer semantics require it.

**Pattern reference:** `src/degenscope_v2/contracts/identity.py`.

---

# 15. REQUIRED CHANGE 2 — ADD CROSS-PROCESS ARGUS CONFIG LOADING

This is mandatory for Telegram parity.

**Current behavior:** `load_config()` explicitly auto-merges:

- `config/pons/pons.yaml`;
- `config/pons/operator.yaml`;

before resolving the final effective configuration.

This means both the API/Telegram runtime and Pons service can see the same Pons operator/manual settings.

**Required behavior:**

Add equivalent lane loading for:

- `config/argus_arc/argus_arc.yaml`;
- `config/argus_arc/operator.yaml`;

under a dedicated:

`argus_arc`

config domain.

Preserve merge precedence:

1. global `config/config.yaml`;
2. lane config;
3. lane operator config;
4. selected bot overlay;
5. environment interpolation according to current loader semantics.

Do not require the API/Telegram process to load `bots/argus-arc-sniper.yaml` merely to understand Telegram callbacks.

Pons behavior must not change.

**Pattern reference:** `core/config.py::load_config`.

---

# 16. REQUIRED CHANGE 3 — ADD TYPED ARGUS CONFIG

Create a first-class Pydantic config tree under the `argus_arc` domain. Product-specific
Pydantic classes use `ArgusArc...` names, not generic `Argus...` names, so they cannot be
confused with the unrelated existing `ArgusDeliveryBudget*` Scope/RAVN classes.

At minimum cover:

- chain;
- RPC/provider pools;
- protocol identity;
- pending discovery;
- trading;
- manual trading;
- operator;
- buy safety;
- launch quality;
- strategy/tiering;
- exits;
- bundle/first-buyer profiling;
- ledger;
- alerts.

Do not reproduce obsolete Pons V1 config such as:

- vault unlock mode;
- L1 tick lead;
- WETH vault caps;
- WETH pool depth names.

## Automated trading config

Include independently validated:

- enabled;
- dry-run;
- automated enabled/dry-run;
- signing key: reuse the existing environment-backed `${TRADING_PRIVATE_KEY:}` already used by Robinhood/Pons automated trading; do **not** introduce a second Argus automated-trading private-key secret unless the owner later explicitly changes this decision;
- derived signer EOA validation without logging/persisting key material;
- slippage;
- quote freshness;
- snipe-tax ceiling;
- gas safety;
- quote-asset-specific spend policy.

The automated signer decision above applies only to the bot-owned automated `Argus_Arc`
wallet. It does not collapse the per-user manual custody model into that wallet.

## Manual trading config

For the current owner-mapped manual wallet, use `ARGUS_ARC_MANUAL_KEY` as the Arc-side
environment-variable name and provision it with the **same secret value** as the
corresponding existing `PONS_MANUAL_KEY_*`. The resulting Robinhood and Arc manual
EOA equality is intentional. Do not point Argus config directly at a `PONS_MANUAL_KEY_*`
name: keep product-owned env naming while reusing the underlying secret value.

Include:

- enabled;
- dry-run;
- sell percentages;
- cooldown;
- explicit Telegram-user → manual-key mapping, with the current owner mapping resolving `ARGUS_ARC_MANUAL_KEY`;
- **quote-asset-aware buy presets**.

The shared cross-chain manual key remains distinct from `TRADING_PRIVATE_KEY` unless
the owner explicitly changes that custody decision. If additional Telegram users are
configured later, do not silently reuse `ARGUS_ARC_MANUAL_KEY` for them; each user
requires an explicit owner-approved key mapping.

Do not copy Pons ETH buy amounts as Arc numbers.

Use one typed mapping keyed by normalized quote asset or another single validated equivalent.

A Telegram manual buy button is displayed only when:

- manual trading is enabled;
- that quote asset has configured presets;
- the route is supported.

Display the real quote symbol.

Sell percentages are dimensionless and may preserve the current Pons percentages if that is the owner-approved effective config.

## Strategy monetary thresholds

Do not copy Pons ETH dev-buy thresholds numerically.

For multi-quote launch tiering:

- retain raw quote amount;
- retain quote identity/decimals;
- derive canonical USD/USDC risk value only through an S4-proven valuation route;
- carry source and as-of data;
- fail according to unresolved-evidence policy when valuation is unavailable.

Tracked defaults must remain non-capital-moving until explicit Argus capital values are configured.

**Pattern reference:** current Pons config classes and Pons overlay structure.

---

# 17. REQUIRED CHANGE 4 — VENDOR CURRENT REQUIRED ARGUS ABIS

DegenScope production must not depend on `x-launch-bots` being deployed beside it.

Vendor only the exact current ABI artifacts required for this lane, with source provenance documented.

At minimum cover the current surfaces actually consumed for:

- Portal #7;
- TaxHook;
- Argus Quote Route Registry when consumed by S4/runtime;
- PoolManager/StateView;
- Quoter;
- UniversalRouter;
- Permit2;
- ERC-20;
- the converter or other valuation contract when S4 proves it is part of authoritative
  execution/valuation;
- supported historical v3 route where required.

The current Argus corpus includes
`Argusbot-main/contracts/abis/ArgusQuoteRouteRegistry.json`. When consumed, preserve
the registry surfaces required by S4 and runtime preflight, including `routeOf`, `pendingRouteOf`, `payoutAssetFor`, `statusFor`, `keep`,
`keeperOffline`, tier/cap data where actually consumed, and the route tuple's
venue/quote/pool/usdc/fee/tickSpacing/surchargeBps/maxPerWindow fields. Do not infer
semantics for a registry field that S4/current checked-in source has not established. Do not substitute the static pair catalog for
current on-chain registry authority.

Do not vendor unrelated Argusbot application contracts merely for completeness.

Use ABI artifacts as decoding/encoding authority.

**Pattern reference:** Pons protocol constants/data assets and `v2_protocol.py`.

---

# 18. REQUIRED CHANGE 5 — EXPLICIT ARC VALUE TYPES

Create explicit domain boundaries for:

- native USDC18;
- ERC-20 USDC6;
- arbitrary quote raw units;
- token amount raw units;
- basis points;
- gas cost;
- normalized USD/USDC risk valuation.

Financial authority uses integer/Decimal/fixed-point math.

Do not use float for authoritative quote, minimum output, balance, tax, PNL accounting,
or config/user decimal-to-raw-unit conversion. Parse decimal config/user inputs through
`Decimal(str_value)` (or an equally exact decimal parser) and convert with an explicit
rounding/truncation policy. Never use `int(float_value * 10**decimals)` for an
authoritative amount or threshold.

UI floats may be derived after authoritative values exist.

A conversion helper must make the `10^12` scale relationship explicit and handle truncation intentionally.

**Pattern reference:** Pons integer amount boundaries; current Argusbot Arc unit reference.

---

# 19. REQUIRED CHANGE 6 — ARC RPC PROVIDER CLIENT

Build an Arc-specific client with:

- provider/account rotation;
- read-only fallback;
- independent broadcast provider set;
- WSS lanes;
- provider health;
- individual JSON-RPC objects;
- bounded application concurrency;
- chunked logs;
- transaction/receipt reads;
- `eth_call`;
- balance;
- code;
- gas estimate;
- fee reads;
- transaction count;
- raw-send support;
- pending subscription only on S2-proven providers.

Classify errors:

- rate limited;
- unsupported method;
- authentication;
- malformed;
- chain mismatch;
- transient transport;
- definite transaction rejection;
- already known;
- replacement/nonce condition;
- ambiguous possible broadcast.

Never acquire a new nonce merely because a broadcast endpoint timed out.

**Pattern reference:** `pons/rpc_client.py`.

---

# 20. REQUIRED CHANGE 7 — STARTUP PROTOCOL PREFLIGHT

Before starting capital-capable workers, materialize and save a redacted effective-config/runtime attestation across global config, `config/argus_arc/*`, bot overlay, environment interpolation, CLI/runtime discriminator, systemd unit and tracked deploy/monitor scripts. A flag in one YAML is not proof of effective live or disabled mode.

Then verify:

- chain ID 5042;
- Portal #7 code/identity;
- required V4 contracts;
- immutable code identities where S8 supports pinning;
- current mutable registry pointer/code and route state;
- current quote support and `expectConvert`/conversion compatibility;
- at least one confirmed discovery route;
- Blockscout/provenance route if mandatory for buy admission;
- signer identity/balance for live trading;
- current Mainnet fee-admission authority/readiness from S1.

Protocol identity mismatch disables capital.

Do not silently fall back to historical Portals.

Pending-provider failure degrades pre-launch acceleration but not confirmed discovery.

**Pattern reference:** `pons/v2_identity.py` and Pons runtime startup gates.

---

# 21. REQUIRED CHANGE 8 — PENDING PRE-INCLUSION DISCOVERY

Implement the optional pending-listener path only if S2 yields `PROCEED_PENDING`. Keep
it independently disabled until `PENDING_READINESS_ACCEPTED`; that acceptance still
does not authorize production enablement or live capital activity.

For each genuine pending Portal #7 launch:

- verify target;
- decode exact calldata;
- capture tx hash;
- capture sender;
- capture nonce;
- capture transaction value;
- determine actual creator semantics;
- validate nonpayable consistency;
- predict hook;
- predict splitter;
- predict token;
- predict pool;
- persist candidate;
- begin safe non-capital enrichment.

Candidate identity:

- primary observation: tx hash;
- replacement family: sender + nonce.

A replacement must supersede but not erase forensic history.

If a provider supplies hashes only, one transaction-resolution RPC may be triggered per
observed hash before its destination is known. Prefer full pending objects where
genuinely supported; otherwise use a bounded hash-resolution queue and bounded HTTP
lookup concurrency. Once resolved, discard transactions whose `to` is not Portal #7
before further enrichment. Record per-provider overload/drop metrics, cancel or
obsolete superseded sender+nonce work, and ensure optional pending resolution cannot
delay confirmed discovery or financial recovery. Use evidence/config for limits; do
not invent numeric capacities.

Pending state may run:

- ticker;
- metadata/social parsing;
- fingerprint lookup;
- creator history;
- provenance;
- funding lineage;
- creator graph lookup;
- any other input that is valid before confirmation.

Pending state may not:

- reserve a trading nonce;
- sign;
- approve;
- buy;
- create a live position;
- publish a confirmed-launch message.

**Pattern reference:** Pons listener early reconstruction + launch-filter staged work.

---

# 22. REQUIRED CHANGE 9 — CONFIRMED PORTAL #7 DISCOVERY

This is the correctness/completeness lane.

Implement multi-provider WSS discovery with:

- subscription confirmation;
- lane state;
- exactly one keepalive owner per socket/lane;
- active-frame liveness accounting so recent valid subscription traffic prevents a delayed/missed pong from being treated as definitive socket death;
- dedupe;
- reconnect;
- catch-up;
- overlap-safe live/catch-up processing;
- deterministic ordering from `(block_number, transaction_index, log_index)` or the exact chain equivalent, never receive/ingestion timestamp;
- persisted cursor/coverage semantics.

For every launch:

1. prove successful receipt;
2. decode Portal events;
3. fetch transaction;
4. decode launch calldata;
5. reconstruct `launches(token)`;
6. read hook;
7. read quote;
8. reconstruct PoolKey;
9. verify pool ID;
10. capture block/tx/log order;
11. compare pending prediction if present;
12. persist launch facts atomically;
13. enter quality/admission pipeline.

A valid confirmed launch does not require a prior pending observation.

**Pattern reference:** `pons_listener.py`, `pons_v2_listener.py`.

---

# 23. REQUIRED CHANGE 10 — PREDICTION RECONCILIATION

Pending prediction must be compared with confirmed:

- Portal;
- creator semantics;
- token;
- hook;
- splitter;
- locker where predictable/reconstructable;
- pool;
- quote;
- launch calldata;
- tx hash.

Any material mismatch produces:

`IDENTITY_MISMATCH`

and blocks capital.

Persist the discrepancy.

**Pattern reference:** Pons V2 factory/receipt/identity verification.

---

# 24. REQUIRED CHANGE 11 — COMPLETE ARGUS SCHEMA PARITY

Update the canonical:

`src/degenscope_v2/persistence/schema.sql`

and the current schema-integrity/bootstrap checks.

Use the repository's existing ordered, checksummed SQLite migration path and canonical
`schema.sql`; do not create a parallel migration framework or bypass the migration
loader. The current owner clean-slate override above means local Argus development uses
a newly created database, not an upgrade from the discarded Argus history/catalog
schema. Recreate the clean local database with the normal DegenScope schema owner, then
prove migration checksums, canonical schema convergence, and a second reopen/idempotent
startup. Shared Pons and non-Argus migration history remains unchanged.

The final schema must provide Argus counterparts for every relevant Pons durable responsibility, including at minimum:

### New Argus-specific domains

- pending launch candidates;
- confirmed Argus launches;
- launch event/opening/dev-buy evidence;
- financial transaction/attempt journal.

### Pons-equivalent durable product domains

- creator launches;
- first buyers;
- trade outcomes;
- exit tracking;
- operator holds;
- operator commands;
- launch fingerprints;
- creator funding edges;
- creator risk snapshots.

Keep three durable concepts distinct: canonical token identity, business position/trade
state, and the Argus financial-attempt/recovery journal. The financial journal remains
the separate lifecycle required by §34, including pre-sign intent, signed bytes and
expected hash persisted before broadcast, ambiguous-broadcast reconciliation, and
same-envelope recovery. Existing `evm_uniswap_*` records may inform an EVM
position/trade seam but do not replace that journal.

Audit every Argus-touched legacy table, key, constraint, join, lookup, callback, and
foreign-key consumer before selecting the smallest safe chain-aware persistence seam.
Keep canonical identity separate from the executable normalized address. Do not put a
`TokenIdentity.identity_key` into a legacy `mint` column if any caller treats that
column as an on-chain address.

If `evm_uniswap_*` is generalized, audit and correct all Robinhood-only assumptions
together: model validators, `chain_id = 4663` database CHECK constraints,
`robinhood_uniswap` route-family assumptions, chainless open-position lookups, and the
absence of per-user position ownership. Demonstrate 4663 and 5042 coexisting in the
same persistence seam and preserve Robinhood Uniswap behavior with its regression
coverage. Do not simply widen a check from 4663 to 5042.

Before reusing any donor/shared persistence field for `Argus_Arc`, write a semantic mapping for the field: meaning, unit/domain, owner, lifecycle, chain scope, and whether its value remains executable after restart. A matching SQL type or similarly named Pons V1/V2 field is insufficient proof of compatibility. F87/D27 are binding.

### Shared generic domains

Use the existing generic position/trade schema for Argus manual positions only when its
contract is proven suitable or is safely adapted. F64 is binding: the current generic
`Position` model carries SOL-named monetary storage, lacks an Argus platform literal,
and current owner-scoped lookup behavior special-cases literal manual strategy names.
Do not put Arc quote/native-USDC amounts into SOL-named authoritative fields merely to
reuse this seam.

If the generic seam cannot satisfy the requirements below without destabilizing shared
Solana/Pons behavior, use the smallest chain-safe Argus/EVM position seam instead.

Manual positions must include:

- Arc token identity;
- Argus platform/strategy identity;
- `owner_user_id`;
- live/simulated provenance;
- entry evidence;
- balance/size;
- lifecycle status;
- quote asset identity and quote decimals;
- raw original/remaining quote-domain cost basis;
- raw token quantity;
- execution wallet where material.

Use a collision-free Argus strategy value such as the one chosen consistently by the
implementation; do not reuse `pons_manual`.

The selected position identity/query contract must support simultaneous coexistence of:

- the bot-owned automated position for an Arc token;
- Telegram user A's manual position in that token;
- Telegram user B's manual position in that token.

Those records may not alias. Manual Sell resolves only the requesting user's manual
position, Force Sell resolves only the bot-owned automated position, and automatic exits
must not select a user's manual position. Include chain, token identity, ownership mode,
manual owner, execution wallet/strategy where material, and quote context where required
by the chosen schema.

### Schema rules

For every new table specify:

- primary key;
- unique idempotency key;
- ordering index;
- lookup index;
- absent/default semantics;
- transaction owner;
- retention/cleanup;
- restart consumer.

Retention/cleanup must never delete unresolved financial attempts/signed envelopes,
open positions, active/recoverable operator commands, active HOLD state, or local creator
graph/first-buyer checkpoints needed for safe restart. No Portal history/catalog
readiness state is a runtime prerequisite. Any pruning policy needs a terminal state plus
explicit age/ownership criteria.

Prove:

- clean shared-product schema creation with the current migration chain;
- second reopen and idempotent schema application;
- checksummed migration state matches the current files, with no pre-refactor Argus
  database compatibility claim.

**Pattern reference:** current Pons tables in canonical `schema.sql`, `PonsV2Repository`, `PonsExitRepository`, `PonsLedgerRepository`.

---

# 25. REQUIRED CHANGE 12 — TOKEN ROW / CANONICAL IDENTITY PERSISTENCE

A confirmed Argus token must populate the shared token/identity surfaces using:

- chain `arc`;
- platform `argus` or one single documented Argus product identifier;
- launchpad protocol identifier;
- source identifying the Argus Arc lane;
- creator;
- name/symbol where known.

Use `TokenIdentity` rather than a one-off lowercase-address convention.

The canonical chain-aware identity key is the durable dedupe/FK authority; the
normalized address remains an actual Arc address for RPC, calldata, explorer, and
PoolKey uses. Audit every caller before adapting a legacy shared table. Identical raw
addresses on Robinhood 4663 and Arc 5042 must never alias in durable Argus state; do not
solve that collision by overloading an address-shaped `mint` value with an identity key.

Alert foreign keys must be satisfiable without weakening canonical identity.

The same normalized EVM address on Robinhood 4663 and Arc 5042 must not cause either
chain to overwrite or inherit the other's shared token representation. Prove isolation
for chain, platform, launchpad/protocol, creator, symbol/name/metadata where represented,
alerts/dedupe, automated/manual positions, HOLD, Force Sell, operator commands, and the
financial journal. The implementation may use the smallest safe migration or
compatibility seam, but inserting/updating Arc state must never mutate Robinhood token
identity metadata merely because the raw `0x...` address matches.

**Pattern reference:** `ensure_pons_token_row`, current token identity helpers, `PersistenceStore`.

---

# 26. REQUIRED CHANGE 13 — COMPLETE LAUNCH-QUALITY PARITY

Port all semantically applicable Pons quality responsibilities, not merely “some anti-rug filters.”

Preserve:

- cheap-before-expensive ordering;
- one monotonic bounded admission deadline created once and propagated through nested queue/provider/lineage work;
- remaining-budget calculation rather than stacked full-duration child timeouts;
- hot-vs-background provider/concurrency isolation so enrichment cannot starve admission;
- cancellation/draining of timed-out child tasks and release of provider/semaphore leases;
- terminal hot/admission results that are self-contained for every mandatory capital-decision field; optional background enrichment may add context but cannot be required to make an already-`SAFE` result actually safe;
- background work tracking;
- buy-vs-alert decision separation.

At minimum cover:

- ticker shape;
- metadata presence;
- normalized social links;
- excluded/invalid socials;
- current Pons Twitter-vs-other-social policy;
- recycled logo fingerprint;
- recycled social fingerprint;
- Redis availability policy;
- creator supply;
- developer buy/supply relationship;
- creator prior launch count;
- recent prior launch behavior;
- cold-start/on-chain recent launch fallback;
- deployer wallet age;
- inbound funding;
- outbound activity;
- distinct funders;
- transfer bursts;
- lineage hops;
- bridge/CEX maturity;
- provider conflict;
- incomplete evidence;
- EIP-7702/factory/syndicate evidence where meaningful on Arc;
- creator risk/blacklist;
- unresolved-evidence policy.

Unknown required evidence stays unknown. Mandatory unresolved/partial/timed-out/provider-incomplete provenance is non-authorizing for capital; preserve its typed reason instead of converting it to zero, clean, or safe. Alert eligibility remains independently evaluated.

Do not make `alert_allowed` equal to `buy_allowed`.

**Pattern reference:** `pons/launch_filter.py` and all helper modules it consumes.

---

# 27. REQUIRED CHANGE 14 — FINGERPRINT / SOCIAL / TICKER PARITY

Port:

- social extraction;
- URL normalization;
- excluded social host rules;
- social fingerprints;
- logo fingerprints;
- TTL/dedupe behavior;
- creator/token identity comparison;
- Redis acceleration/fallback policy;
- ticker shape gate;
- configured social requirements.

If the current Pons policy requires a Twitter link under certain web/Telegram combinations, preserve that logic unless Arc product metadata makes it impossible and the discrepancy is explicitly resolved.

Do not replace the rules with a generic “has socials” boolean.

**Pattern reference:** `pons/social_links.py`, `launch_fingerprint.py`, `ticker_gate.py`.

---

# 28. REQUIRED CHANGE 15 — BLOCKSCOUT PROVENANCE

Adapt Pons provenance behavior to Arc.

Preserve/adapt where the Arc provider supports it:

- explicit CEX/bridge/mature shared-infrastructure boundary handling so creator-risk propagation cannot blacklist common infrastructure merely because it appears in lineage;
- deduplicated blacklist/graph propagation targets;
- account/key pool;
- per-account health/unauthorized/exhausted state;
- endpoint/request credit or quota reservation when exposed by the provider;
- concurrency;
- rate/cooldown state;
- bounded timeouts;
- concurrent-provider response/identity validation so materially conflicting valid evidence becomes typed non-authorizing conflict instead of first-fast-response-wins;
- provisional early candidates may start lineage/enrichment prefetch only and cannot authorize capital or release reserved hot-path capacity before the authoritative bounded result is terminal;
- coalesced identical resolutions have explicit consumer ownership: a cancelled/timed-out caller releases only itself, while the final consumer cancels/drains unfinished orphan work and clears inflight capacity exactly once;
- provider result typing distinguishes a legitimate JSON-RPC null/absent result from timeout, malformed response and all-provider exhaustion;
- pagination plus explicit completeness/truncation state; negative/oldest-history claims require complete relevant scans;
- protocol/router/relayer intermediary attribution: resolve the actual attributable initiator where evidence supports it, deduplicate/bound parent lookups, and leave unresolved required attribution typed incomplete rather than blacklisting shared transport infrastructure;
- inbound/outbound scan;
- age/activity;
- distinct funders;
- burst windows;
- lineage;
- bridge/CEX maturity;
- incomplete status;
- debug capture bounds;
- caches.

Do not enable WARP merely because Pons has a WARP option.

Use WARP only if a current Arc production need is proven.

**Pattern reference:** `pons/blockscout_pool.py`, `pons/deployer_provenance.py`.

---

# 29. REQUIRED CHANGE 16 — CREATOR GRAPH AND GLOBAL CREATOR-EXIT INTELLIGENCE

Port the durable creator funding/risk graph.

Separately port the **global creator-exit watcher** that observes recorded launches even when DegenScope does not own a position.

That watcher must:

- catch up from appropriate launch evidence;
- detect the Arc-equivalent risk signals;
- distinguish mere transfers/approvals from a proven market sale where the product requires exact sell classification;
- update creator launch history;
- resolve lineage where configured;
- record graph edges;
- blacklist creator/ancestors according to the current Pons policy.

Define an explicit risk-state transition/precedence contract for graph and snapshot writes.
Background hydration, bootstrap repair, cache refresh, or a weaker recomputation must not
silently downgrade a durable stronger unsafe/blacklisted state. Any allowed clear or
downgrade requires an explicit evidence-backed transition, source/authority attribution,
atomic/conditional persistence, audit evidence, and concurrency tests.

Do not collapse this into the position-specific emergency exit watcher.

### Live-only Portal intake and local creator graph restoration

At process startup capture the current safe head, seed the durable Portal #7 cursor at
that head, and accept only launches from the next block onward. This boundary is dynamic
per process, not a hardcoded historical cutoff. Downtime launches are not replayed as
new alerts or entries. WSS is the live wake-up; canonical HTTP log reads confirm and
catch up only the current process's range. Portal #1–#6 and Portal #7 deployment-block
catalog scans, `getTokens()` enumeration, and historical RPC fallbacks are not runtime
work.

Restore creator graph/risk snapshots and prior-launch counts from local SQLite only.
The local ledger is the only source for previous launches; an empty local ledger does
not trigger chain-history scanning or a global readiness gate. Live launches still pass
their current quality, provenance, market, fee, custody, and buy-safety checks. Arm the
global creator-sale watcher from each durably persisted live launch; restore owned
position monitoring separately. Historical manual trading remains on-demand and must
resolve exact originating Portal generation/ABI/route before execution.

**Pattern reference:** `pons/creator_graph.py::bootstrap_from_ledger`,
`pons/runtime.py::on_launch`, and `trading/pons_creator_exit_watcher.py`.

---

# 30. REQUIRED CHANGE 17 — CREATOR SUPPLY / DEV BUY

Port creator-supply risk using current Argus token/state authority.

Do not copy Pons curve-specific supply fields.

For developer buy:

- use exact Portal `DevBuy` and transaction evidence;
- retain raw quote asset/amount;
- exclude protocol/router intermediary addresses correctly;
- value only through S4-proven route;
- preserve unknown when valuation is unavailable.

**Pattern reference:** `pons/creator_supply_gate.py`, Pons V2 supply integration.

---

# 31. REQUIRED CHANGE 18 — ARGUS MARKET / BOND RESOLVER

Implement one fail-closed resolver that combines:

- Portal launch state;
- hook;
- quote;
- PoolKey;
- pool ID;
- StateView slot0/current tick;
- token ordering;
- bond start/target;
- `bonded`;
- tax;
- route support.

Read each launch's `poolFee()` and `tickSpacing()` from its hook and use those values
for confirmed reconstruction, exact PoolKey derivation, quote construction, pre-sign
refresh, and settlement verification. Portal/reference constants are not authority for a particular launch. A mismatch among the
calculated PoolKey/ID, hook `poolId()`, Portal `poolIdFor(...)`, and the pool evidenced
by execution/receipt is capital-blocking.

Before sorting currencies or constructing a PoolKey/quote, reject any launch whose
normalized launch token and quote resolve to the same asset or whose derived
`currency0 == currency1`. This is a hard non-executable state and must be detected
before quote, allowance, signing, or broadcast.

Bond progress must be token-order aware.

Do not use float as financial authority.

**Pattern reference:** Pons phase resolver's fail-closed behavior, current Argus V4 reference.

---

# 32. REQUIRED CHANGE 19 — QUOTE SUPPORT POLICY

Resolve quote asset per launch.

For each quote classify:

- `SUPPORTED_EXECUTABLE`;
- `SUPPORTED_READ_ONLY`;
- `UNSUPPORTED_ROUTE`;
- `STATE_UNAVAILABLE`.

Automated buy requires executable support.

Manual Buy requires executable support plus configured quote presets.

Launch alerting may remain available for a valid read-only launch.

No USDC fallback substitution.

Preserve and validate Portal `expectConvert` against the current quote/registry route.
Required cases include: convert expected with a valid current route, convert expected
with an absent/unavailable route, route state inconsistent with launch intent,
no-convert route, and mutable route change before entry. Any unresolved contradiction
blocks capital without necessarily suppressing a valid informational launch alert.

---

# 33. REQUIRED CHANGE 20 — QUOTE / ALLOWANCE / ROUTER EXECUTION

Immediately before a buy/sell sign operation:

- resolve current PoolKey;
- verify pool ID;
- obtain fresh exact quote;
- validate quote freshness;
- compute minimum output;
- inspect quote-token balance;
- inspect native USDC gas balance;
- inspect ERC-20 allowance;
- inspect Permit2 allowance where required;
- create the exact S5-proven route.

For every new capital entry, refresh the current mutable Portal/registry authority,
quote approval, and executable route immediately before signing. A changed or
unavailable entry authority pauses new entries. It must not automatically strand an
already-open position: exit authorization uses the durably recorded launch generation,
quote asset, PoolKey/hook, and a currently verified executable exit route. If no safe
exit route is independently verifiable, record an explicit blocked/degraded state and
surface it for operator action; never bypass route or pool identity checks.

Approval is its own financial operation.

Approval confirmation does not imply swap confirmation.

**Pattern reference:** `pons/allowance.py`, `pons_v2_quote.py`.

---

# 34. REQUIRED CHANGE 21 — DURABLE FINANCIAL LIFECYCLE

Implement the hardened lifecycle:

- `prepared`;
- `signed`;
- `broadcast`;
- `pending`;
- `confirmed`;
- `reverted`;
- `uncertain`;
- `manual_review`.

Bind the legal transition graph to the checked-in
`x-launch-bots/Argusbot-main/lib/argus/transaction-lifecycle.ts` authority:

- `prepared -> signed | manual_review`;
- `signed -> broadcast | uncertain | manual_review`;
- `broadcast -> pending | confirmed | reverted | uncertain | manual_review`;
- `pending -> pending | confirmed | reverted | uncertain | manual_review`;
- `confirmed` is terminal;
- `reverted` is terminal;
- `uncertain -> broadcast | pending | confirmed | reverted | manual_review`;
- `manual_review -> broadcast | pending | confirmed | reverted | uncertain`.

Any other transition is illegal.

Evidence invariants from the same authority are binding and must be tested by exact
state set:

- exact signed transaction bytes are mandatory in `signed`, `broadcast`, `pending`,
  `uncertain`, and reference `manual_review`;
- expected transaction hash is mandatory in `broadcast`, `pending`, `confirmed`,
  `reverted`, `uncertain`, and reference `manual_review`;
- signer nonce is mandatory in `broadcast`, `pending`, `uncertain`, and reference
  `manual_review`;
- recovery of a possibly broadcast operation can reconcile or safely rebroadcast only
  the same signed envelope, never silently create a fresh business operation.

The checked-in reference's `manual_review` is a **post-sign evidence-bearing state**.
If the Python implementation needs a pre-sign human-intervention state, give it a
distinct local name/state and document its mapping; do not call an evidence-free
pre-sign state `manual_review` or weaken the reference invariants.

This is a required derived design based on the current Argus reference and the safety gap inherent in post-broadcast ambiguity.

Do **not** claim the current Pons database already provides all these guarantees.

This attempt/recovery journal is separate from business position/trade persistence.
`evm_uniswap_*` records are a reuse candidate for raw-unit EVM position/trade
representation only; they do not implement the signed-envelope lifecycle and must not
be treated as Argus's transaction journal.

Every **live capital-moving** Argus path uses this journal and its idempotency/recovery
contract: ERC-20 approval; any S5-proven Permit2 operation that is itself an on-chain
transaction; automated Buy; automated Exit; creator/emergency Exit; Force Sell; Manual
Buy; and Manual Sell. Approval remains a separate financial operation from the swap it
enables.

Ordinary dry-run is non-capital-moving: it must not sign, broadcast, consume a live
nonce, or create an approval transaction. A signed-no-broadcast verification is a
separate explicit diagnostic mode, not ordinary dry-run. If its signed envelope is
stored in the financial journal, the row must carry durable `broadcast_forbidden` (or an
equally explicit state/mode contract) and recovery/rebroadcast code must reject sending
it permanently. Diagnostic signed-no-broadcast rows must not be mistaken for unresolved
live finance.

Required journal columns/evidence, populated as the lifecycle reaches the state that
makes each item authoritative:

- idempotency key;
- operation;
- signer;
- nonce according to the exact state invariant above;
- unsigned intent;
- signed raw transaction after signing according to the exact state invariant above;
- expected transaction hash according to the exact state invariant above;
- quote/minimum;
- timestamps;
- provider response;
- receipt;
- diagnostic state.

Persist signed bytes and expected hash **before broadcast**.

If that persistence fails, do not broadcast.

Signed bytes are sensitive operational data:

- persist only in the intended durable finance table;
- never log;
- never put in alert payload;
- never expose through operator reports.

On uncertain broadcast:

- reconcile exact hash;
- reconcile nonce;
- rebroadcast only the same signed envelope if safe;
- never create a replacement business operation merely because the provider timed out.

**Pattern reference:** Pons nonce/broadcast safety principles plus `x-launch-bots/Argusbot-main/lib/argus/transaction-lifecycle.ts`.

---

# 35. REQUIRED CHANGE 22 — GLOBAL NONCE OWNERSHIP

Nonce ownership is **chain-qualified**. The owner-directed reuse of `TRADING_PRIVATE_KEY`
means the Robinhood and Arc automated signer have the same EOA address, but chain 4663
and chain 5042 have independent nonce spaces, transaction hashes and recovery journals.
Never use an EOA-only global nonce/journal key across chains.

Within one chain, serialize nonce use per EOA across:

- ERC-20 approval;
- Permit2 operation;
- automated entry;
- automated exit;
- Force Sell;
- manual Buy;
- manual Sell.

For a manual user EOA distinct from the automated EOA, maintain independent nonce ownership.

The owner-directed `ARGUS_ARC_MANUAL_KEY` reuse means the corresponding Pons and Argus
manual wallet may have the same EOA across chains. That does **not** create one
cross-chain nonce owner: nonce ownership remains chain + EOA, with business selection
also owner-scoped.

If the same EOA is used for both manual and automated paths **on the same chain**, they
must share the same nonce owner.

Robinhood unresolved finance must not block, seed, consume, or reconcile the Arc nonce,
and Arc unresolved finance must not mutate Robinhood nonce state merely because the
signer address is identical.

On restart, reconcile every unresolved nonce-bearing journal row for the current
chain+EOA before authorizing new finance, then seed the EOA nonce from
`eth_getTransactionCount(address, "pending")` on a
trusted current provider set (the existing Pons donor uses `pending`, F74). Detect
material provider disagreement and fail closed rather than falling back to `latest` or
blindly advancing/reusing a nonce.

**Pattern reference:** `V2NonceOwner`, `PonsV2ManualTrader`.

---

# 36. REQUIRED CHANGE 23 — ARC FEE AND SIMULATION SAFETY

Before signing:

- obtain current Mainnet fee/head evidence;
- enforce the current S1-validated Mainnet fee-admission rule and EIP-1559 relationship;
- preserve EIP-1559 field validity;
- estimate gas on the exact call;
- where safe, `eth_call` simulate the exact intended call;
- apply bounded gas margin/cap derived from S5 evidence.

The resolved Mainnet fee-admission rule must have one protocol/config authority and retain
its evidence/source/as-of metadata where operationally useful. Because F35 records an
official-docs scope conflict, do not hardcode `20 Gwei` as Mainnet truth merely from the
documentation text. Do not expose a config override that can silently reduce fees below
the current validated Mainnet admission requirement. If that requirement cannot be
safely resolved, block live signing/broadcast rather than guessing.

Differentiate:

- simulation revert;
- mined revert;
- definite mempool rejection;
- below-floor likely non-admission;
- ambiguous transport failure.

Never repeatedly broadcast a known simulation-reverting emergency exit.

**Pattern reference:** Pons pre-sign refresh and Pons force-sell runbook safety, adapted to Arc.

---

# 37. REQUIRED CHANGE 24 — AUTOMATED ENTRY

Automated entry begins from a confirmed `buy_allowed` launch only.

Immediately before signing re-read:

- launch identity;
- hook;
- quote;
- pool ID;
- bond state;
- current tick;
- current snipe tax;
- buy/sell tax;
- quote balance;
- native USDC balance;
- allowances;
- quote;
- nonce;
- gas;
- current Arc Mainnet fee-admission rule;
- circuit breaker;
- position count.

Capital admission must enforce:

`currentSnipeTaxBps() <= configured maximum`

A tracked/template maximum of `0` is a conservative **derived fail-closed default**, not
evidence that the owner accepted a live risk policy. Live automated capital remains
disabled until explicit Argus capital/risk values and live authorization are supplied.
If the owner later configures another ceiling, enforce that configured value against the
fresh hook read.

Do not authorize from elapsed local time alone.

**Pattern reference:** `pons_v2_executor.py`.

---

# 38. REQUIRED CHANGE 25 — BUY SAFETY AND EOA WATCHDOG

Port:

- buy circuit breaker;
- reserve-failure counter;
- pause/recovery;
- native-gas reserve;
- maximum concurrent positions;
- low-balance warning;
- recovery when balance is restored.

For ERC-20 USDC quote markets, ERC-20 quote spend and native gas consume the same
underlying economic USDC balance. Admission must therefore reserve both from the native
18-decimal balance using an explicit 10^12 scale conversion for the 6-decimal quote
spend. Do not treat `USDC.balanceOf()` as an independent spendable pot or as proof that
sub-6-decimal native dust does not exist. Allowance/output accounting remains in the
ERC-20 token's 6-decimal domain.

For non-USDC quote markets, independently ensure:

- quote asset availability;
- native USDC gas reserve.

Add periodic runtime watchdog equivalent to the current Pons safety role.

The owner reports the shared signer EOA is already funded on Arc with approximately
$2 USDC for gas and bounded live implementation spikes. Treat that only as deployment
context: immediately before any live spike/canary action, read the authoritative Arc
native-USDC18 balance, preserve the configured gas reserve, and use the smallest
configured/validated live amount needed for the test. Do not hardcode "$2", assume the
balance is still present, or reinterpret the whole wallet balance as trade budget.

**Pattern reference:** `pons/buy_safety.py`, Pons `_eoa_balance_watchdog`.

---

# 39. REQUIRED CHANGE 26 — RECEIPT-BACKED SETTLEMENT

Broadcast acceptance is not a fill.

Entry/exit settlement must:

- require exact expected tx hash;
- require successful receipt;
- verify expected pool;
- verify token/quote ordering, `quoteIsToken0`/PoolKey currency order and swap direction;
- verify Quoter direction is consistent with intended input/output;
- identify actual input/output from receipt plus authoritative balance deltas;
- account for taxes;
- avoid Arc USDC event double counting;
- re-read wallet token/quote balance;
- derive gas cost from receipt;
- compare actual fill to protected minimum;
- persist quote asset identity and exact quote decimals;
- persist raw quote-domain input/output/proceeds;
- persist native-USDC18 gas cost as a separate domain;
- never numerically combine arbitrary quote-token proceeds with native-USDC gas unless
  an S4-proven valuation/conversion with source and timestamp/as-of block is retained.

If evidence is contradictory:

- no fabricated fill;
- no fabricated position;
- financial attempt goes to failure/uncertain/manual review as appropriate.

**Pattern reference:** current Pons V2 receipt settlement.

---

# 40. REQUIRED CHANGE 27 — POST-FILL DURABILITY ORDER

After a proven automated entry:

1. re-read on-chain token balance;
2. persist final financial transaction;
3. persist position/exit tracking;
4. persist relevant trade outcome/ledger state;
5. only then arm watchers;
6. only then enqueue publication.

If publication fails, finance remains intact.

If durable position persistence fails after a chain-confirmed buy, keep the §34
financial attempt terminal `confirmed` with its receipt intact. Put the **business
position/command layer**, not the confirmed finance state, into explicit reconciliation
or operator-review recovery because the on-chain position exists. Reconstruct from the
confirmed journal/receipt and authoritative balance; never attempt an illegal
`confirmed -> manual_review` finance transition.

**Pattern reference:** `pons_v2_post_fill.py`.

---

# 41. REQUIRED CHANGE 28 — FIRST BUYERS AND BUNDLE/SYNDICATE EVIDENCE

Collect deterministic first-buyer evidence for Argus launches.

Distinguish:

- Portal developer buy;
- same-transaction protocol actions;
- DegenScope's own buy;
- independent subsequent buyers.

Persist first-buyer rank/evidence in chain order.

Apply Pons-style bundle/syndicate classification only where S9 validates it on Arc.

Never use duplicate USDC Transfer logs as independent buyers.

**Pattern reference:** both Pons bundle profiler implementations and first-buyer ledger.

---

# 42. REQUIRED CHANGE 29 — OWNED-POSITION CREATOR/DUMP WATCH

Separately from global creator-risk monitoring, arm a low-latency watcher for DegenScope-owned automated positions.

Use exact:

- creator identity;
- relevant affiliate/effective identities;
- token transfers/approvals;
- confirmed Argus v4 swaps;
- catch-up from launch/entry block;
- PoolKey.

A creator token transfer is a risk signal, not automatically a proven sell.

A creator-market sell requires exact market evidence.

Trigger emergency exit according to current strategy policy.

**Pattern reference:** `pons_dump_watch.py`, `pons_v2_watch.py`.

---

# 43. REQUIRED CHANGE 30 — EXIT PRICE / STRATEGY PARITY

Port applicable Pons automatic exit behavior:

- bundled policy where Arc evidence validates bundle classification;
- take-profit ladder;
- ATH/trailing exit;
- maximum hold;
- creator/dump exit;
- partial/full exit semantics;
- slippage protection;
- minimum-output safety;
- first-wins exit locking.

All exits use a chain-qualified position lock and nonce owner. Position closure is an idempotent conditional state transition shared by strategy exits, creator/dump exits, Force Sell, reconciliation and restart. A losing exit racer reconciles the existing result instead of broadcasting another sell. Zero wallet balance reconciles/closes state without inventing a new transaction.

Do not infer a stop-loss strategy from the `PONS_EXIT_SL` alert family alone. F71 is
binding: at the audited HEAD the effective Pons exit engine/config does not expose a
stop-loss strategy. If the parity ledger discovers a different reachable current
producer locally, record that exact source/test evidence before adding the behavior;
otherwise do not invent it as parity.

Do not blindly copy Robinhood-specific constants.

Pricing uses Argus V4/Quoter/StateView. Prove both token/quote orderings and assert the relationship among PoolKey currency order, `quoteIsToken0`, `zeroForOne`, Quoter result, Swap deltas and displayed price. F77/D21 are binding.

**Pattern reference:** Pons exit price feed, strategy, V2 supervisor.

For all partial exits, use exact durable raw-unit cost-basis accounting as a
`DERIVED_DESIGN / ARGUS HARDENING` requirement, not as claimed Pons parity. Persist:

- quote asset identity and quote decimals;
- original raw quote-domain entry basis;
- remaining raw quote-domain basis;
- realized raw quote-domain proceeds;
- original and remaining raw token quantity;
- native-USDC18 gas cost separately;
- valuation source and timestamp/as-of block when normalized USD/USDC valuation exists.

Allocate each partial exit using integer arithmetic against the position's remaining
token quantity and remaining basis. The final close consumes the entire remaining basis
so allocated basis exactly equals original entry basis. Do not use floating-point
arithmetic in durable raw-unit accounting.

Authoritative realized PNL is first computed in the position's actual quote domain.
Do not subtract native-USDC18 gas directly from an arbitrary quote-token raw amount.
Normalized USD/USDC PNL may be emitted only when an S4-proven valuation route exists
and its source plus timestamp/as-of block is retained. When valuation is unavailable,
preserve quote-domain economics and represent normalized USD PNL as unavailable rather
than manufacturing a value.

---

# 44. REQUIRED CHANGE 31 — HOLD SEMANTICS

Create durable Argus operator HOLD state analogous to Pons.

HOLD suppresses automatic exit/strategy liquidation for the held token according to the current Pons semantics.

It does not:

- erase the position;
- cancel monitoring;
- disable balance reconciliation;
- prevent an explicit authorized Force Sell.

Expiration and pruning must be durable/restart safe.

If current Pons `clear_hold` behavior is proven user-reachable during the parity inventory, port its reachable user/operator surface too.

Do not invent a new clear-hold UI solely because the internal command type exists.

**Pattern reference:** Pons operator hold table/repository and exit-engine hold checks.

---

# 45. REQUIRED CHANGE 32 — FORCE SELL

Port Telegram **Force Sell** as a distinct operator action.

It must:

- be ACL checked;
- be callback-idempotent;
- enqueue durably;
- be consumed by isolated Argus runtime;
- share exit lock;
- share nonce owner;
- bypass HOLD as explicit operator intent;
- read authoritative on-chain balance;
- resolve current route;
- quote;
- simulate where appropriate;
- enforce gas reserve;
- broadcast through financial journal;
- settle receipt;
- reconcile position;
- emit `ARGUS_ARC_EXECUTION` result alert.

Do not equate Force Sell with per-user manual Sell.

Force Sell acts on the bot-owned automated position.

**Pattern reference:** Pons Force Sell callback/operator consumer and V2 supervisor/operator path.

---

# 46. REQUIRED CHANGE 33 — MANUAL TELEGRAM TRADER

This is mandatory product functionality.

Implement Argus manual Buy/Sell with the same custody model as Pons.

### Per-user custody

Each configured Telegram user has an explicit owner→key mapping and dedicated custody
relative to other Telegram users and the automated wallet. For the current owner-mapped
wallet, Argus reads `ARGUS_ARC_MANUAL_KEY`, whose secret value is intentionally the
same as the corresponding Robinhood `PONS_MANUAL_KEY_*`; therefore the same owner's
manual EOA is expected to be identical across chains.

Do not interpret "dedicated" as requiring a different private key per chain. It requires
owner isolation and product-owned secret naming. Additional users may not inherit the
current owner's key implicitly.

Never let one user's manual position be sold by another user's callback.

### Manual Buy

Validate:

- Argus manual gate;
- callback ACL;
- configured quote-aware preset;
- user key;
- quote asset;
- route;
- balances;
- gas reserve;
- nonce;
- quote freshness;
- minimum output.

Persist successful manual position through the selected chain-safe Argus/EVM
manual-position seam with:

- Arc identity;
- Argus platform/product identity;
- dedicated Argus manual strategy name;
- `owner_user_id`;
- EOA;
- entry tx;
- raw token amount;
- quote asset and decimals;
- raw original and remaining quote-domain basis;
- simulated/live mode.

Do not unconditionally use the legacy generic `Position` row. If that seam is selected,
first satisfy F64 and §24 so no Arc amount is forced into SOL-named authoritative
storage and owner-scoped behavior is not dependent on stale literal strategy
special-casing.

Manual Buy uses the complete §34 journal. Its approval and swap operations must satisfy
the same pre-sign persistence, signed-envelope-before-broadcast, expected-hash,
ambiguous-broadcast, receipt, and restart-recovery guarantees as automated finance.

### Manual Sell

Before enqueue and before execution, enforce:

- matching open Argus manual position;
- same `owner_user_id`;
- same execution-mode semantics;
- sell percentage preset;
- actual current on-chain balance;
- current route;
- allowance;
- nonce;
- slippage;
- receipt settlement.

Full sell closes the manual position.

Partial sell updates remaining balance and cost basis using the integer-only
conservation rule in §43: allocate against remaining raw token quantity and remaining
raw basis, and consume all residual basis on final close. This is
`DERIVED_DESIGN / ARGUS HARDENING`; current Pons exit accounting uses float division and
does not durably carry a rounding remainder.

### Locks

Use:

- per `(token, user)` action lock;
- per-EOA finance/nonce lock;
- shared exit/financial lock where appropriate.

**Pattern reference:** `pons_manual_trader.py`, `pons_v2_manual.py`.

---

# 47. REQUIRED CHANGE 34 — ARGUS TELEGRAM KEYBOARD

Build an Argus-specific keyboard equivalent to `build_pons_alert_keyboard()`.

Required controls:

- `🔴 Force Sell`
- `✋ Hold`
- manual Buy preset row when executable/configured;
- manual Sell percentage row when manual trading is enabled;
- research/navigation links.

Use Argus-specific callback prefixes. Do not reuse Pons callback prefixes.

Manual Buy labels show the actual configured quote symbol, not `ETH`.

Research links must be verified for Arc.

At minimum include:

- X search;
- official Argus token page;
- Arc explorer.

DexScreener/GeckoTerminal may be added only after current Arc URL/network support is verified.

Do not copy Robinhood GMGN or Robinhood DexScreener URLs.

**Pattern reference:** `pons_message_formatter.py::build_pons_alert_keyboard`.

---

# 48. REQUIRED CHANGE 35 — SHARED TELEGRAM CALLBACK ROUTING

Modify:

`src/degenscope_v2/telegram/callback_handlers.py`

to recognize Argus callback prefixes and route:

- Force Sell;
- Hold;
- manual Buy;
- manual Sell.

Preserve:

- callback acknowledgement staging;
- immediate “queued” UX;
- ACL safety;
- error toast behavior;
- exception containment;
- final Telegram result stage.

Manual Sell callback must preflight ownership/open-position state analogous to Pons.

Compact callback references may carry only the 20-byte token address. Because
`ARGUS_ARC_*` defines the fixed chain context, decode the address and reconstruct plus
validate canonical `TokenIdentity` before position ownership, HOLD, Force Sell, dedupe,
or financial lookup. Never use a generic raw-address lookup as fallback. Keep each
callback variant within 64 UTF-8 bytes after its action prefix and other fields are
included; decoding must restore the Arc context before any action.

Do not execute Arc swaps directly inside the API callback process.

The API callback is a producer of a durable command.

**Pattern reference:** `_handle_pons_sell`, `_handle_pons_hold`, `_handle_pons_manual_buy`, `_handle_pons_manual_sell`.

---

# 49. REQUIRED CHANGE 36 — DURABLE ARGUS OPERATOR COMMAND BUS

Create Argus equivalent of the Pons cross-process command bus.

Required command responsibilities:

- force sell;
- hold;
- any reachable hold-clear behavior proved by parity inventory;
- manual buy;
- manual sell.

Persist:

- command ID;
- command type;
- Arc token;
- callback query ID;
- operator chat/user identity needed by the existing security contract;
- payload;
- status;
- create/process timestamps;
- failure reason.

Callback query ID is idempotent.

Consumer:

- reclaims stale `processing`;
- atomically claims oldest pending command;
- creates/looks up the command's stable business idempotency key and links any
  capital-moving command to its §34 financial attempt before signing;
- executes once logically even across reclaim/restart;
- records terminal completion only after the associated finance and required business
  state are reconciled;
- records terminal failure only when the operation is definitely pre-broadcast failed,
  definitively reverted/closed, or otherwise proven incapable of later success;
- keeps an `uncertain`/`manual_review` linked finance operation recoverable rather than
  turning command failure/reclaim into permission for a fresh transaction;
- does not lose in-flight command on clean restart;
- marks/correctly recovers cancellation state.

Redis may notify/wake the consumer only if current reachability justifies it.

SQLite polling/state remains authoritative.

**Pattern reference:** `pons/operator_commands.py`, `PonsLedgerRepository` operator-command methods.

---

# 50. REQUIRED CHANGE 37 — ALERT TRIGGER FAMILY PARITY

Create Argus equivalents of the current Pons families:

- `ARGUS_ARC_LAUNCH`
- `ARGUS_ARC_TRADE`
- `ARGUS_ARC_EXIT_TP`
- `ARGUS_ARC_EXIT_SL`
- `ARGUS_ARC_CREATOR_EXIT`
- `ARGUS_ARC_EXECUTION`

Keep the `ARGUS_ARC_*` namespace explicit so `Argus_Arc` launchpad callbacks and event
ownership cannot collide with the separate, unrelated Scope/RAVN Argus subsystem. There
must be a one-to-one family crosswalk to Pons. Do not introduce generic `ARGUS_*`
launchpad triggers.

Deduplication:

- launch: launch/token-window semantics;
- trade: distinguish action such as automated buy, hold, manual buy, manual sell;
- exits/execution: transaction/event-scoped identity so legitimate partial exits are not suppressed.

**Pattern reference:** `pons_enqueue.py::PONS_ALERT_TRIGGERS` and duplicate-action resolver.

---

# 51. REQUIRED CHANGE 38 — SHARED ALERTWORKER / ROUTER INTEGRATION

Do not create an independent Telegram sender.

Integrate Argus with the existing shared primitives:

- alert router;
- destination delivery;
- retry;
- dead-letter;
- dedupe;
- Telegram media/text constraints.

Use a dedicated Argus Arc alert-consumer ownership boundary. Argus may retrieve and
claim only `ARGUS_ARC_*` triggers. API/general and Pons consumers must exclude those
triggers before claim or processing; the Argus consumer must exclude every Scope, Pump,
Pons, StalkFun, RAVN, and other non-Argus-Arc trigger. Dedicated cursors alone are not
sufficient: retrieval and claim predicates must both enforce ownership. Do not run the
current unfiltered generic `AlertWorker` loop for Arc events and do not create a direct
Telegram bypass sender. The dedicated boundary may reuse shared `AlertWorker` mechanics
only where retrieval and claim stay positively filtered for `ARGUS_ARC_*`. Reuse shared
Telegram transport, formatting helpers, retry/dead-letter/dedupe, and forensics
primitives where appropriate. Keep Arc health/config independent of the existing
`scopedex.argus_delivery` Scope/RAVN budget and health authority.

Execution-critical Argus families must receive equivalent priority treatment to Pons exit/creator/execution families.

Alert errors do not propagate into confirmed finance.

**Pattern reference:** Pons branches in `alerting/worker.py` and `alerting/alert_router.py`.

---

# 52. REQUIRED CHANGE 39 — ARGUS ALERT VIEW/MESSAGE PARITY

Argus alert models/formatters must preserve all relevant Pons user-facing information, replacing Pons-only concepts with Argus-native evidence.

### Launch

Include where known:

- token name;
- symbol;
- CA;
- creator;
- socials;
- dev buy with actual quote;
- quote asset;
- tax;
- bond state/progress;
- launch tx;
- quality tier;
- prior launches;
- first buyers;
- bundle/syndicate soft flag when validated;
- dry-run banner;
- useful research links.

Do not render a fake Pons “Unlock L1”.

Do not copy hardcoded old Pons ETH tier-footnote values.

Tier descriptions must derive from current Argus config/evidence or avoid embedding stale numbers.

### Trade

Support:

- automated BUY;
- HOLD/no-buy outcome where current Pons product publishes it;
- MANUAL_BUY;
- MANUAL_SELL;
- simulated;
- failed;
- filled;
- quote spent/out;
- tokens;
- tx;
- failure reason;
- route/quote identity where operationally useful.

### Exit

Preserve:

- reason;
- entry/exit values;
- ROI/PNL;
- partial/full semantics;
- tx;
- creator/dump lead where available;
- execution status.

### Creator exit

Preserve creator-risk evidence and relevant launch context.

**Pattern reference:** Pons alert view models/formatters.

---

# 53. REQUIRED CHANGE 40 — FIRST-FILL PINNING

Preserve the **product responsibility** of first-fill pinning, but do not copy the donor
router's broad `trigger == PONS_TRADE` predicate as proof of eligibility. The current
Pons branch can see BUY, HOLD, MANUAL_BUY and MANUAL_SELL through the same family (F19,
F69).

During parity-ledger closure, inspect the local Pons tests/artifacts and reachable
producer behavior and record the intended current product contract. Unless stronger
accepted evidence proves otherwise, Argus `pin_first_fill` means the first successfully
delivered **confirmed automated entry fill** for the bot-owned position, identified by
its durable position/entry transaction. It must not pin HOLD, failed/simulated outcomes,
manual sells, or repeated updates merely because they use `ARGUS_ARC_TRADE`.

Eligibility and the one-time decision must be durable or deterministically derivable on
retry/restart so Telegram delivery retry cannot create repeated pins.

Pin failure:

- logged;
- observable;
- does not invalidate finance;
- does not retry finance.

**Pattern reference:** current Pons branch in `alerting/alert_router.py`, interpreted with
`pons_alert_models.py::PonsTradeAction` rather than copied mechanically.

---

# 54. REQUIRED CHANGE 41 — ALERT ENRICHMENT PARITY

Port launch/trade enrichment including:

- durable launch metadata snapshotted at authoritative reconstruction time, not only carried in a transient alert payload;
- socials;
- prior launches;
- first buyers;
- creator identity;
- logo/photo;
- PNL/ROI context;
- trading EOA/maker link where supported.

Respect the existing enrichment deadline/boundedness.

Slow enrichment must not indefinitely delay the hot alert. Sparse later alerts/recovery must reconstruct core creator/name/symbol/social/logo/protocol/quote context from the durable launch record before optional historical alert-payload fallbacks.

**Pattern reference:** `pons_alert_build.py` and alert-router hydration.

---

# 55. REQUIRED CHANGE 42 — LEDGER PARITY

Persist Argus equivalents for:

- creator launches;
- first buyers;
- trade outcomes;
- creator exits;
- realized outcomes;
- launch metadata.

Optional Redis mirrors remain reconstructable from SQLite.

Chain ID is explicit.

**Pattern reference:** `pons/repository.py`, `ledger_bridge.py`.

---

# 56. REQUIRED CHANGE 43 — POSITION TRACKING / PERIODIC RECONCILIATION

Automated Argus positions are EOA-owned.

Persist enough to restore:

- token;
- signer;
- creator;
- PoolKey/pool ID;
- position ownership mode and owner identity where applicable;
- execution EOA;
- entry balance and original/remaining raw token quantity;
- quote asset + quote decimals;
- original/remaining raw quote-domain basis and realized quote-domain proceeds;
- native-USDC18 gas accounting separately;
- entry price/valuation source + as-of evidence when normalized valuation exists;
- entry tx and linked financial-attempt identity;
- fill time;
- bond state;
- allowance state;
- exit policy state;
- ladder completion;
- bundle classification;
- ATH;
- status.

On startup and periodically:

- compare SQLite to authoritative wallet token balance;
- update position state;
- re-arm watchers;
- reconcile externally changed/zero balance according to explicit policy;
- do not fabricate an unobserved external trade into DegenScope trade history.

**Pattern reference:** `PonsExitRepository`, Pons V2 supervisor restoration, repository rule on external trades.

---

# 57. REQUIRED CHANGE 44 — HISTORICAL ARGUS ROUTING

Hot current discovery:

Portal #7 only.

Manual/historical operations:

- resolve provenance;
- determine Portal generation;
- determine v3/v4;
- select exact ABI/route;
- fail closed if uncertain.

Do not infer historical generation from launch-record tuple width.

Do not allow historical v3 logic into Portal #7 automated entry.

**Pattern reference:** current Argusbot historical registry/ABI corpus.

---

# 58. REQUIRED CHANGE 45 — METRICS

Add Argus metrics through the current DegenScope metrics mechanism.

Required operational dimensions include bounded labels for:

- provider class;
- discovery path;
- pending capability;
- candidate outcome;
- pending→confirmed match;
- WSS state;
- catch-up;
- launch reconstruction;
- quality result;
- quality reason category;
- provenance result;
- quote support;
- bond state;
- snipe-tax gate;
- execution stage;
- financial lifecycle;
- nonce reconciliation;
- broadcast ambiguity;
- receipt result;
- exit reason;
- manual/automated mode;
- operator-command status;
- alert family/status.

Numeric observations:

- pending lead time;
- pending hash-resolution queue depth/in-flight work/drop-or-overload count;
- confirmed-listener/catch-up lag while pending work is saturated;
- unresolved financial-attempt count/age by bounded lifecycle state;
- recoverable operator-command count/age by bounded status;
- confirm→admission;
- confirm→sign;
- confirm→broadcast;
- quote age;
- gas used;
- gas cost;
- actual input/output;
- slippage.

Do not put:

- tx hash;
- token address;
- user ID;
- callback ID;
- wallet;
- arbitrary error string

into metrics labels.

Use structured logs for identity-level diagnosis.

**Pattern reference:** `pons_metrics.py`, shared runtime metrics.

---

# 59. REQUIRED CHANGE 46 — ISOLATED ARGUS RUNTIME

Create:

- `run_argus_arc_runtime`;
- CLI selection;
- `bots/argus-arc-sniper.yaml`;
- `config/systemd/degenscope-argus-arc.service`.

Lifecycle owns:

- PersistenceStore;
- Arc RPC;
- creator graph;
- provenance;
- confirmed listener;
- optional pending listener;
- automated trader;
- manual trader;
- transaction recovery;
- exit supervisor;
- global creator watcher;
- dedicated Argus Arc alert consumer with trigger-filtered retrieval and claim;
- operator command consumer;
- background-task draining;
- watchdogs.

Do not start normal API serving from this bot.

Do not start Pons resources.

Add an explicit Argus CLI/runtime discriminator. Refuse `--serve` for the isolated
Argus bot, prevent fallthrough to the generic API or Pons runtime, and configure a
dedicated Argus Arc log file plus component log fanout. `--show-config` with the Argus
overlay must validate and redact configuration without starting the Argus runtime,
opening a capital path, or starting background workers.

Set isolated bot persistence maintenance off, matching current ownership where API is the sole maintenance owner.

**Pattern reference:** Pons CLI branch, `run_pons_runtime`, `degenscope-pons.service`.

---

# 60. REQUIRED CHANGE 47 — DEPLOYMENT / MONITORING / RECOVERY TOOLING

Port every semantically applicable Pons operational responsibility.

Required tracked Argus operations include at least:

- deploy/service monitor;
- startup/preflight status;
- creator-graph repair/rebuild;
- read-only financial journal inspection;
- unresolved transaction reconciliation;
- open-position reconciliation.

Provide an Argus emergency force-sell workflow that is:

- dry-run/preflight first;
- balance authoritative;
- quote/simulation aware;
- live broadcast only after explicit operator invocation;
- receipt-reconciled.

Provide Arc transaction/gas forensics equivalent to the current Pons operator runbook's EOA investigation capability.

Add a local clean-schema migration preflight/rehearsal workflow. Do not run it against or
claim upgrade compatibility with a pre-refactor Argus database. Production database
backup/snapshot, writer coordination, migration application, and reopen validation
remain explicit owner-authorized operational effects under §69.

Classify the following Pons V1 operations as protocol-specific if current evidence confirms no Argus counterpart is needed:

- sniper-vault funding;
- vault spend-limit setting;
- vault WETH cashflow/unwrapping.

Do not copy obsolete V1 vault management merely for file parity.

**Pattern reference:** current Pons tracked scripts and `docs/knowledge-base/13-pons-operator-runbook.md`.

---

# 61. REQUIRED CHANGE 48 — ARGUS OPERATOR RUNBOOK

Create a tracked runbook covering:

- architecture;
- config;
- credentials categories;
- service start/stop/restart;
- confirmed listener health;
- pending capability health;
- provider degradation;
- Blockscout;
- dry-run;
- automated gate;
- manual gate;
- Telegram callback flow;
- Force Sell;
- Hold;
- manual Buy;
- manual Sell;
- signer funding;
- native USDC reserve;
- quote allowance;
- position inspection;
- unresolved transaction;
- manual review;
- creator graph repair;
- emergency preflight;
- transaction/gas forensics;
- rollback;
- safe disablement;
- database migration preflight/rehearsal and production backup/snapshot procedure;
- the rule that code/config rollback must not attempt an untested destructive schema
  down-migration; additive schema may remain while the Argus lane is disabled.

Explicitly warn:

- on-chain balance is authoritative;
- do not repeatedly broadcast a call that fails simulation;
- stop/reconcile competing finance before ad-hoc operator intervention when necessary;
- a provider timeout is not proof that a transaction was never sent.

---

# 62. REQUIRED CHANGE 49 — STALE PONS ASSUMPTION CLEANUP

Run an exhaustive final search over new/modified Argus code for stale assumptions including:

- `4663`;
- Robinhood URLs;
- PONS addresses/selectors;
- WETH;
- `stake_weth`;
- ETH display labels;
- `amount_eth`;
- `gas_reserve_wei` if semantically presented as ETH rather than explicitly native-USDC18;
- Pons callback prefixes;
- `pons_manual`;
- Robinhood DexScreener paths;
- Pons venue links;
- Pons-specific graduation thresholds;
- L1 tick/unlock concepts;
- Pons curve states;
- Pons V1 vault.

A string may remain only where:

- it belongs to untouched Pons code;
- a parity/history document intentionally references the donor;
- a migration/compatibility test explicitly asserts absence/preservation.

---

# 63. COMPLETE TELEGRAM RUNTIME CONTRACT

This section is binding.

## 63.1 Alert production

Argus launch/trade/exit/risk event is persisted/enqueued.

The isolated Argus runtime is the sole owner of Arc launchpad alert delivery. Its
dedicated consumer retrieves and claims only `ARGUS_ARC_*` events before processing;
API/general and Pons consumers exclude those events before claim. Argus excludes every
non-Arc product trigger. Cursor separation without retrieval and claim filtering is
insufficient. Keep this worker's health/config independent of
`scopedex.argus_delivery`, which belongs to Scope/RAVN.

Argus formatter produces message + keyboard.

The shared Telegram transport, destination, retry, dead-letter, dedupe, and forensics
primitives deliver it. Do not run the generic unfiltered `AlertWorker` loop for Argus
or bypass shared delivery with a direct sender.

## 63.2 Force Sell

Operator taps Argus Force Sell.

API Telegram callback:

- validates callback;
- decodes the compact token address and restores fixed `arc` context from the
  `ARGUS_ARC_*` namespace;
- reconstructs and validates canonical `TokenIdentity` before position, HOLD, Force
  Sell, dedupe, or financial lookups;
- validates ACL;
- acknowledges;
- dedupes durably; any process-local cooldown is only UX/rate-control and is not a
  financial idempotency boundary;
- durably writes `Argus_Arc` operator command;
- returns queued result.

Isolated Argus service:

- atomically claims command;
- resolves automated position;
- checks authoritative balance;
- obtains route/quote;
- shares exit lock/nonce;
- journals;
- broadcasts;
- settles;
- updates position;
- emits execution result;
- marks command completed/failed.

## 63.3 Hold

Operator taps Hold.

API:

- ACL checks;
- durably creates/updates HOLD state;
- durably enqueues command if current Pons semantics require both;
- acknowledges.

Runtime automatic exits consult HOLD and remain suppressed while active.

Monitoring/reconciliation continues.

Explicit Force Sell still works.

## 63.4 Manual Buy

User taps a configured quote-aware Buy preset.

API:

- verifies user ACL;
- validates preset;
- applies any cooldown only as UX/rate-control;
- uses durable callback/command idempotency as the duplicate-safety boundary;
- enqueues durable command.

Runtime:

1. reconstructs and validates the Arc `TokenIdentity` before any position or finance
   lookup;
2. resolves the per-user EOA and owner-scoped position identity;
3. verifies quote/registry/`expectConvert` route authority;
4. locks user/token; live mode also acquires the signer nonce owner;
5. creates the durable business idempotency identity;
6. obtains a fresh quote and simulates where applicable;
7. branches by execution mode:
   - ordinary dry-run: **do not sign, broadcast, consume a live nonce, or create an
     approval transaction**; persist explicitly simulated business/trade state through
     the selected seam;
   - signed-no-broadcast diagnostic: follow §64's isolated diagnostic contract and never
     make the envelope broadcastable by recovery;
   - live: create the §34 financial intent, journal/reconcile any required approval as
     its own operation, sign, persist exact signed envelope + expected hash before
     broadcast, then broadcast/reconcile only through §34;
8. for live mode, proves receipt/fill before creating authoritative live position state;
9. persists through the selected chain-safe Argus/EVM manual-position seam with
   simulated/live provenance;
10. emits the Argus manual Buy alert only after the corresponding durable business state
    exists.

If the on-chain Manual Buy confirms but business-position persistence fails, journal,
receipt, expected hash, owner identity, and authoritative wallet balance must allow
restart reconciliation/reconstruction. Absence of the position row must never authorize
a duplicate Manual Buy.

## 63.5 Manual Sell

API first verifies a chain-qualified matching open `Argus_Arc` manual position for that `owner_user_id` before enqueue, then the isolated runtime independently revalidates ownership, balance and position state immediately before finance. Any
manual-sell cooldown is UX/rate-control only; restart-safe duplicate safety remains the
durable callback/command/finance identity.

It first reconstructs and validates Arc `TokenIdentity` from the callback's compact
address plus fixed `ARGUS_ARC_*` chain context. It must not use generic raw-address
lookup fallback.

Runtime verifies it again before finance.

Then:

- uses the per-user EOA;
- calculates percentage against authoritative balance for live mode and against the
  explicitly simulated position/balance contract for dry-run mode;
- quotes/simulates;
- in ordinary dry-run, does not sign/broadcast or mutate authoritative live on-chain
  position state;
- in live mode, performs any required approval as its own §34 journaled financial
  operation, journals the sell, signs/broadcasts, and settles through §34;
- updates/closes the matching simulated or live manual position according to mode;
- emits Argus manual Sell alert with explicit simulated/live provenance.

If Manual Sell or Force Sell confirms on-chain but the business position update/close
fails, restart recovery must reconcile the already-confirmed transaction and
authoritative balance into business state before another sell can be authorized. Never
treat downstream persistence failure as proof that the chain transaction did not occur.

## 63.6 Crash/restart

Queued commands remain queued.

Stale `processing` commands are reclaimed according to validated configured timeout.

Finance already possibly broadcast is recovered through financial journal, not blindly re-executed because the operator command was reclaimed.

This is critical:

**operator-command retry must consult financial idempotency state before authorizing another on-chain transaction.**

---

# 64. COMPLETE FINANCIAL RUNTIME CONTRACT

## Execution modes

Keep these modes impossible to confuse:

- `dry_run`: no private-key signing, no raw transaction broadcast, no live nonce
  consumption, no live allowance transaction and no authoritative claim of an on-chain
  fill. It may persist simulated decision/trade/position state only with explicit
  simulated provenance.
- `signed_no_broadcast`: explicit diagnostic/verification mode only. It may sign after
  all preflight gates, but must never call raw-send. Any durable signed envelope must be
  permanently marked `broadcast_forbidden` (or equivalent) so normal restart recovery
  cannot rebroadcast it. Do not reuse a live business idempotency key in a way that can
  later authorize the diagnostic envelope.
- `live`: the only mode allowed to create broadcast-capable §34 attempts and change
  on-chain capital.

Mode is durable in every relevant business/financial record and visible in operator
forensics. A mode change never retroactively makes an earlier diagnostic signed envelope
broadcastable.

## Startup

1. load global + Argus lane + operator + bot config;
2. validate config;
3. open shared canonical SQLite;
4. validate schema;
5. initialize Arc identity/provider state;
6. preflight protocol;
7. capture the current safe head and seed the live Portal #7 cursor beyond downtime;
8. restore financial journal;
9. restore positions;
10. restore operator commands/holds;
11. reconcile on-chain balances/nonces;
12. start confirmed WSS wake-up and live-range canonical confirmation;
13. start optional pending accelerator only when its independent S2 gate is accepted;
14. start watchers from live launches and restored owned positions;
15. start operator consumer;
16. start the dedicated Argus Arc alert consumer;
17. expose healthy state only when mandatory current-mode dependencies are ready.

No historical creator-history/catalog readiness result blocks a current live launch.
Pending acceleration remains independently optional and cannot delay confirmed intake or
finance recovery.

## Pending launch

Persist as `PENDING_INTENT`.

No capital.

## Confirmed launch

Reconstruct, reconcile prediction, persist.

## Admission

Run complete quality pipeline.

Produce separate alert/buy decision.

## Entry

Refresh all volatile state.

Journal before sign/broadcast.

## Ambiguous send

Same hash/envelope only.

No new operation.

## Fill

Receipt proof + balance proof.

## Position

Persist before watchers/publication.

## Watch

Price + creator + strategy + HOLD.

## Exit

First-wins lock, fresh quote, journal, receipt, balance.

## Operator actions

Share same finance safety.

## Restart

Recover unresolved finance before authorizing conflicting actions.

## Provider degradation

Pending loss degrades latency.

Confirmed coverage loss degrades completeness/health.

## Shutdown

Stop new admissions/commands first, stop optional pending enrichment without delaying
finance recovery, persist/cancel non-financial background work safely, preserve all
durable state, and close resources in **reverse dependency order**. Workers/telemetry/
repositories must finish while the PersistenceStore, RPC clients, HTTP sessions, and
other dependencies they use are still valid. Partial-start failure uses the same
idempotent reverse-order unwind for only the resources that actually started. Never
clear/invalidate a shared dependency first and then ask a dependent component to stop.
Never mark an unresolved or possibly-broadcast financial attempt failed merely because
shutdown began, and never invent a transaction outcome.

---

# 65. PERSISTENCE TRANSACTION RULES

SQLite remains authority.

Redis is optional acceleration/cache/coordination.

Exception: if launch-quality config intentionally requires Redis for safe fingerprint admission, Redis outage may block/degrade **admission according to that policy**. That does not make Redis the durable database.

Do not hold DB transactions open across network calls.

Typed-field propagation rule: whenever a material `Argus_Arc` field is added or changes meaning, audit every constructor/factory/copy path, persistence encoder/decoder, cache/JSON serializer, event producer/consumer, alert model/formatter and restart/reconciliation path. Add a round-trip test that fails if any producer silently drops the field.

Durable ordering requirements:

- candidate persisted before expensive pending work;
- confirmed launch persisted before financial admission side effects;
- financial intent persisted before sign;
- signed evidence persisted before broadcast;
- confirmed finance persisted before publication;
- position persisted before watchers;
- operator callback persisted before returning successful queue acknowledgement;
- before signing a capital-moving operator/manual command, persist a stable
  command→business-idempotency/financial-attempt link so stale reclaim resolves the same
  operation rather than constructing a new one;
- command terminal status is written only after linked finance/business reconciliation
  reaches a compatible terminal state;
- a confirmed financial operation remains recoverable if the subsequent business
  position/outcome write fails; recovery must not create a second transaction;
- canonical token identity persisted separately from normalized executable address;
- local creator graph/risk state rebuilt from SQLite on restart; no Portal historical
  catalog cursor, enumeration-reconciliation state, or global creator-history readiness
  gate exists in the live runtime.

---

# 66. CONCURRENCY / RACE CONTRACT

Explicitly prove safety for:

- same pending tx from several providers;
- hash-only then full pending body;
- same sender+nonce replacement;
- older pending enrichment completing after replacement;
- confirmation arriving during pending enrichment;
- confirmed launch with no pending candidate;
- duplicate WSS logs;
- live/catch-up overlap;
- two quality jobs;
- operator Force Sell vs automatic exit;
- HOLD vs automatic exit;
- Force Sell vs HOLD;
- creator emergency exit vs timer exit;
- ladder vs trailing exit;
- automated buy vs approval;
- automated buy vs manual trade on same EOA;
- automated position plus manual user A plus manual user B on the same Arc token;
- Force Sell versus owner-scoped manual positions;
- automatic exit versus owner-scoped manual positions;
- two manual callbacks;
- duplicate callback delivery;
- API producer vs Argus consumer restart;
- stale command reclaim vs already-broadcast finance;
- AlertWorker retry after finance success;
- same raw EVM address on Robinhood 4663 and Arc 5042;
- Arc alert retrieval/claim versus API/general and Pons trigger exclusion;
- bootstrap restart at every historical checkpoint and live/catch-up overlap;
- mutable entry authority change while an independently verified exit remains open;
- hash-only pending saturation while confirmed discovery and finance recovery continue.

Single-flight keys must be explicit:

- pending observation: chain + tx hash where persisted/shared across EVM lanes;
- replacement family: chain + sender + nonce;
- launch: chain + Portal + tx/log identity;
- finance: chain-qualified durable idempotency key;
- signer ownership: chain + EOA;
- automated position exit: position/token;
- manual position action: chain + owner user + token + selected position/quote context;
- callback: callback query ID.

Older in-flight work may not overwrite newer evidence.

---

# 67. SECURITY CONTRACT

Never log:

- private keys;
- signed raw transactions;
- RPC API keys;
- Blockscout key;
- Basic Auth;
- bearer credentials;
- `.env` values.

Use current SecretStr/redaction machinery.

For the automated signer, reference the existing `TRADING_PRIVATE_KEY` environment
secret from Argus config; do not duplicate the secret into YAML, source, SQLite,
evidence artifacts, command payloads, or reports. For the current manual signer,
reference `ARGUS_ARC_MANUAL_KEY`; its value is intentionally the same as the
corresponding Pons `PONS_MANUAL_KEY_*`, but that value must likewise never be copied
or exposed. Sanitized evidence may record only environment-variable names, derived
public EOA addresses, owner/user mapping, chain ID and redacted configuration status.
The intentional Robinhood/Arc key reuse is not permission to reuse chain-specific
nonce/journal/position state.

Telegram authorization must use the existing shared allowed-user mechanism and Argus operator ACL.

Manual user wallet ownership is explicit.

No callback data may select an arbitrary private key.

No command payload may contain a private key.

Systemd preserves restrictive security settings and `UMask=0077` pattern unless current deployment rules require a stricter compatible setting.

---

# 68. POST-RUNTIME-CLOSURE TEST MATRIX

After production runtime closure, add focused local tests for every branch below.

## Identity/config

- Arc chain alias;
- 5042 normalization;
- automated Argus config resolves the existing `TRADING_PRIVATE_KEY` secret source and derives the same public EOA as the Robinhood automated signer without exposing the secret;
- no second Argus automated private-key environment variable is required by default;
- the same automated EOA on 4663 and 5042 has independent chain-qualified nonce owners, financial journals, pending recovery and position state;
- an unresolved Robinhood transaction cannot advance/block/reconcile Arc nonce state, and the inverse is also true;
- Argus manual config reads `ARGUS_ARC_MANUAL_KEY` and derives the same public EOA as the corresponding Pons `PONS_MANUAL_KEY_*` without exposing either secret;
- the reused manual EOA remains distinct from the automated `TRADING_PRIVATE_KEY` EOA unless explicitly owner-overridden;
- the same manual EOA on 4663 and 5042 has independent chain-qualified nonce/journal/position/recovery state while preserving the same Telegram owner mapping;
- an unresolved Pons manual transaction cannot advance/block/reconcile Argus manual nonce state, and the inverse is also true;
- an additional Telegram user cannot silently inherit the current owner's `ARGUS_ARC_MANUAL_KEY`;
- EVM address;
- same raw address on chain 4663 and 5042 remains separate across identity, position,
  alert, dedupe, and financial lookups;
- compact Arc callback round-trip restores fixed Arc context and validates
  `TokenIdentity` before any lookup;
- every Argus callback variant is at most 64 UTF-8 bytes;
- config lane merge;
- operator config merge;
- bot overlay precedence;
- API process sees Argus manual/operator settings;
- Pons merge unchanged.

## EVM persistence compatibility

- when the existing `evm_uniswap_*` seam is generalized, 4663 and 5042 coexist in the
  same persistence seam;
- Robinhood Uniswap regressions remain covered and pass;
- chain and per-user ownership are present in open-position lookup when required by
  the selected seam;
- the selected Argus manual-position seam stores no Arc quote/native-USDC value in
  SOL-named authoritative fields;
- automated Argus position + manual user A + manual user B can coexist for the same
  token without lookup collision;
- Force Sell resolves only the automated position;
- user A cannot sell user B's manual position;
- automatic exit cannot resolve a user's manual position;
- identical raw address on Robinhood and Arc cannot overwrite shared token
  chain/platform/protocol/creator/metadata.

## Arc units

- USDC18;
- USDC6;
- 10^12 relation;
- truncation;
- zero ERC20 but nonzero native;
- gas + ERC20 quote shared balance;
- non-USDC quote.

## RPC

- provider rotation;
- fallback;
- unsupported method;
- rate limit;
- WSS reconnect;
- batch independence;
- chain mismatch;
- ambiguous broadcast.

## Pending

- valid pending;
- duplicate;
- replacement;
- stale enrichment;
- dropped/unconfirmed;
- confirmed without pending;
- pending provider disabled/outage.
- hash-only resolution queue saturation remains bounded;
- non-Portal transactions are discarded immediately after target resolution;
- overload/drop metrics and superseded sender+nonce obsolescence are recorded;
- confirmed discovery and finance recovery progress during pending lookup saturation.

## Portal

- exact decode;
- malformed decode;
- prediction;
- prediction mismatch;
- event reconstruction;
- missing supplemental event;
- launch state mismatch.

## Quality

Every current material Pons quality branch, plus:

- two concurrently valid provenance providers with matching material identity/evidence may complete normally;
- materially conflicting provider identities/evidence produce typed conflict and cannot authorize capital;
- a fast provisional candidate can start prefetch but cannot become `SAFE/EXECUTABLE` by itself;
- later authoritative evidence can replace/refute a provisional candidate without stale work authorizing a buy;
- provider conflict/provisional cancellation releases all request/provider capacity.

## Pool/market

- currency sorting;
- hook in PoolKey;
- pool ID;
- quote mismatch;
- token0/token1;
- bond direction;
- bonded latch;
- state unavailable.
- per-launch hook `poolFee()` and `tickSpacing()` are used rather than reference defaults;
- derived PoolKey/ID, hook `poolId()`, Portal `poolIdFor(...)`, and execution/receipt
  pool mismatch blocks capital.

## First buyers/bundle

- dev buy excluded/identified correctly;
- our buy distinguished;
- ordering;
- first-N persistence;
- Arc bundle heuristic only if S9 approved.

## Allowance/quote

- quote fresh/stale;
- route unsupported;
- approval sufficient;
- ERC20 approval;
- Permit2;
- approval revert;
- slippage.

## Transaction lifecycle

Test the complete §34 legal/illegal transition matrix and the **exact per-state**
signed-bytes/hash/nonce evidence sets from the checked-in Argus transaction lifecycle
authority. Reference `manual_review` without its required post-sign evidence is invalid.

Critical cases:

- DB failure before broadcast;
- definite rejection;
- ambiguous timeout;
- same envelope rebroadcast;
- already known;
- receipt;
- revert;
- manual review;
- restart with signed evidence;
- restart reconciles unresolved nonce-bearing attempts before new finance;
- nonce seed uses `pending` semantics and provider disagreement fails closed;
- no duplicate business operation;
- confirmed Manual Buy followed by failed position write and restart recovery;
- confirmed Manual Sell followed by failed position update/close and restart recovery;
- confirmed Force Sell followed by failed position close and restart recovery.

## Arc fee/value

- F35 official-doc conflict is represented explicitly rather than collapsed into a
  hardcoded Mainnet constant;
- current Mainnet fee-admission rule resolved from S1 evidence or live-capital gate
  remains blocked;
- transaction below the resolved admission requirement is rejected before signing;
- valid current fee;
- type-3 prevented;
- simulation revert;
- blocklist-style revert classification;
- receipt gas calculation.

## Execution-mode isolation

- ordinary automated/manual dry-run performs zero signing and zero raw-send calls;
- dry-run cannot create a live allowance transaction or consume/reserve a live nonce;
- simulated position/trade records cannot be selected by live Force Sell/automatic exit;
- signed-no-broadcast may sign but raw-send is structurally blocked;
- restart with a stored signed-no-broadcast envelope never broadcasts it;
- switching config from diagnostic/dry-run to live does not make an earlier diagnostic
  envelope broadcastable;
- live mode uses the full §34 journal.

## Namespace isolation

- no new generic DegenScope-owned `argus` package/config/table/metric/runtime namespace
  is introduced for the launchpad lane;
- `ArgusArc...` product-specific classes coexist with existing `ArgusDeliveryBudget*`
  without import/config ambiguity;
- `ARGUS_ARC_*` launchpad events cannot be selected by Scope/RAVN Argus trigger sets;
- Scope/RAVN events cannot be claimed by the `Argus_Arc` consumer;
- existing Scope/RAVN Argus config/health/budget tests remain unchanged/passing.

## Historical Pons gotcha regressions

- valid config is insufficient if runtime/service/lifecycle ownership is unwired;
- price-direction fixtures cover launch token as currency0 and currency1 and fail on reciprocal inversion;
- all exit producers racing one position produce at most one on-chain sell and one durable close transition;
- exit/tracking lookup is chain-qualified;
- manual Sell with no matching owner position is rejected before enqueue and revalidated at execution;
- active WSS frames plus delayed pong do not cause false disconnect churn;
- event ordering remains block/transaction/log deterministic when receive timestamps are equal or reversed;
- nested provider work cannot outlive the single top-level admission deadline;
- background enrichment cannot consume all hot-path provider/request capacity;
- timeout/cancellation releases semaphores/provider reservations and leaves no orphan external-I/O task;
- material fields survive decode → model → DB/cache → event → alert/recovery round-trip;
- no `Argus_Arc` protocol fact is stored in a legacy field whose Pons V1/V2 meaning differs merely because the type fits;
- unresolved/partial/timed-out mandatory provenance cannot authorize a live buy;
- verified CEX/bridge/shared-infrastructure lineage nodes are not transitively blacklisted without attributable evidence, and propagation targets are deduplicated;
- sparse alert payload reconstructs durable launch metadata;
- execution alerts distinguish simulated/confirmed/failed and preserve stable failure reasons;
- effective-config attestation catches disagreement among lane YAML, bot overlay, global fallback, CLI/service and deploy scripts;
- decimal config/user amounts at raw-unit boundaries convert exactly without binary-float intermediates, including USDC6/USDC18 and representative non-USDC quote decimals;
- partial-start failure and normal shutdown stop dependents before closing their store/RPC/session dependencies and remain idempotent when only some components started;
- every terminal `SAFE`/executable hot-admission result contains all mandatory decision evidence without awaiting optional enrichment; missing evidence yields typed incomplete/unresolved state;
- two callers coalescing the same provenance/provider work are lifetime-isolated: cancelling one does not cancel the other's shared task, while final-consumer release cancels/drains unfinished orphan work and leaks no waiter/semaphore/provider lease;
- a legitimate JSON-RPC null/absent result and total provider exhaustion produce distinct typed outcomes and cannot converge to the same admission evidence;
- identical normalized token/quote currencies are rejected before PoolKey sorting, quote construction or signing;
- concurrent/background risk refresh cannot downgrade a stronger durable unsafe/blacklisted state without an explicit legal transition;
- truncated/partial history cannot prove safe age, clean lineage, no material funding or other negative completeness claims;
- a shared DEX/protocol router is never treated as the attributable creator/funder solely because it is the immediate intermediary; unresolved required initiator attribution remains incomplete/non-authorizing.

## Automated execution

- full admission;
- nonzero snipe tax;
- changed state;
- insufficient reserve;
- position cap;
- receipt mismatch.

## Position/exits

- persist-before-watch;
- restore;
- balance reconciliation;
- partial exit;
- full exit;
- ladder;
- trailing;
- max hold;
- creator exit;
- exit collision;
- HOLD suppresses automatic exit;
- Force Sell overrides HOLD.
- integer-only partial basis allocation conserves exact original basis across repeated
  partial exits;
- final close consumes all remaining raw basis;
- no stop-loss behavior is invented solely from the `PONS_EXIT_SL` alert family unless
  parity-ledger evidence proves a reachable current producer;
- mutable entry-authority drift pauses new entries while a verified safe exit for an
  open position remains available;
- USDC quote basis/proceeds and gas accounting;
- EURC/non-USDC quote basis/proceeds with native-USDC gas kept separate;
- unavailable normalized valuation produces no fabricated USD PNL;
- valuation source and timestamp/as-of block survive persistence;
- repeated partial exits conserve exact raw quote-domain basis.

## Local creator ledger and live intake (supersedes historical catalog readiness)

- creator graph and prior-launch counts restore from local SQLite only;
- each process captures its startup safe head and begins new-launch intake at the next
  block; downtime launches are not replayed as fresh launches;
- WSS wakes live intake and canonical HTTP confirms only the current process range;
- no Portal-log historical bootstrap, Portal #1–#6 enumeration, Portal #7
  `getTokens()`/`tokenCount()` catalog reconciliation, historical RPC fan-out, or global
  historical readiness gate is part of the live runtime;
- current launch quality, provenance, market/route, fee, custody, and buy-safety gates
  remain independently enforced;
- historical manual routing remains explicit/on-demand and uses exact generation/ABI/
  route/S10 support.

## Telegram

- Argus Force Sell callback routing;
- Hold;
- manual Buy;
- manual Sell;
- invalid preset;
- unsupported quote;
- `expectConvert` with valid current conversion route;
- `expectConvert` with absent/unavailable route blocks capital;
- route/launch conversion mismatch blocks capital;
- mutable route change before entry pauses entry;
- unauthorized user;
- duplicate callback;
- API restart/process-local cooldown reset cannot create a second command/financial
  operation for the same durable callback/business identity;
- callback ACK;
- no open manual position;
- wrong position owner;
- cooldown;
- durable command insertion;
- stale command reclaim;
- atomic claim;
- consumer failure;
- command retry after uncertain finance does not duplicate transaction;
- stale command reclaim finds the same linked financial attempt/idempotency key;
- uncertain/manual-review finance does not become terminal command failure that permits
  a fresh transaction;
- confirmed finance + business-write recovery completes the original command without a
  second transaction.

## Alerts

- all Argus trigger families;
- API/general and Pons consumers exclude `ARGUS_ARC_*` before claim;
- Argus consumer claims only `ARGUS_ARC_*` and excludes every other product before
  claim;
- distinct API, Pons, and Argus processes preserve the trigger ownership boundary;
- Arc consumer health/config does not reuse Scope/RAVN `scopedex.argus_delivery`;
- action/tx dedupe;
- formatter;
- keyboard;
- quote-aware Buy labels;
- no ETH/WETH text;
- logo/photo;
- prior launches;
- first buyers;
- execution failure;
- simulated manual trade;
- destination retry;
- dead-letter;
- explicit first-fill pin eligibility is not trigger-only;
- HOLD, failed/simulated trade outcomes, manual sell and repeated trade updates are not
  pinned as first fill under the default contract;
- delivery retry/restart cannot pin the same first fill repeatedly;
- pin failure isolated.

## Persistence

Real temporary SQLite:

- clean schema apply through the current ordered migration chain;
- clean DB reopen;
- Arc migrations produce no obsolete Portal-history/catalog tables;
- shared/non-Argus migration files retain their expected checksums;
- migration checksum mismatch remains a startup error;
- second reopen/schema application is idempotent;
- every new Argus table;
- unique indexes;
- candidate replacement;
- launch upsert/idempotency;
- creator graph;
- first buyers;
- outcomes;
- holds;
- commands;
- financial journal;
- exit tracking;
- selected chain-safe Argus/EVM manual-position seam.

## CLI isolation

- Argus bot/runtime discriminator selects only isolated Argus runtime;
- `--serve` is refused for Argus;
- Argus log file and component fanout are isolated;
- redacted `--show-config` with Argus overlay starts no Argus runtime, worker, or
  capital path.

## Regression

Run relevant Pons tests unchanged **and all current tests protecting every modified
shared surface**. Map each changed shared path to its existing local regression
selector(s), Argus-specific new selector(s), and result.

When modified, this includes coverage for:

- `contracts/identity.py`;
- `core/config.py`;
- schema/migrations/bootstrap;
- persistence store/models;
- Robinhood EVM/Uniswap persistence;
- alert worker/router;
- Scope/RAVN `argus_delivery`;
- generic event cursor/claim behavior;
- Telegram callback/ACL and existing generic EVM Telegram trading;
- CLI/runtime selection;
- logging and service/config parsing.

Pons regression success alone is not proof that shared-infrastructure changes are safe.

---

# 69. VERIFICATION GATES

Run with repository-appropriate Poetry commands.

These gates authorize repository-local implementation, local test databases, bounded
read-only provider probes, dry-run behavior, and signed-no-broadcast evidence as
described here. They do not by themselves authorize production deployment/restart,
production database migration or maintenance, live transaction broadcast/capital
trading, or production Telegram delivery. Each such production effect requires explicit
task-owner authorization at that stage; config flags or an operator live-enable setting
alone are not authorization. Continue all safe gates while an external-effect gate is
awaiting authorization, and record that gate as `BLOCKED` with its owner.

Required:

1. spike evidence S1-S10;
2. production runtime closure inspection;
3. focused Argus tests;
4. Telegram callback tests;
5. alert worker/router tests;
6. persistence tests, including clean-schema apply/reopen/checksum rehearsal; no
   pre-refactor Argus upgrade;
7. Pons regression plus regression suites for every modified shared surface;
8. Ruff;
9. formatting;
10. strict mypy;
11. import/startup checks;
12. config load for API without Argus bot overlay;
13. config load for Argus service with overlay;
14. dry-run Argus service startup;
15. live read-only confirmed discovery;
16. pending discovery if supported;
17. Blockscout;
18. manual callback → SQLite → isolated consumer dry-run end-to-end;
19. Force Sell callback → command → dry-run execution end-to-end;
20. signed-no-broadcast finance with raw-send structurally blocked and restart-recovery
    non-broadcastability proved;
21. secret leakage review;
22. full final diff review;
23. stale Pons assumption search;
24. parity ledger closure;
25. `git diff --check`;
26. final status/worktree inspection;
27. schema migration rehearsal/checksum/reopen evidence on a non-production copy;
28. financial lifecycle + operator-finance recovery evidence;
29. first-fill pinning eligibility/idempotency evidence;
30. historical Pons pitfall crosswalk closure plus `effective_config_cutover.json` validation;
31. final Claim Verification: map each completion claim to exact current source,
    test selector, or sanitized artifact; label `CODE`, `OFFICIAL_DOC`, `OFFICIAL_DOC_CONFLICT`, `UNVERIFIED_MAINNET_RUNTIME`,
    `OFFICIAL_UNISWAP`, `LIVE_CHAIN`, `LIVE_PRODUCT`, `ARTIFACT`, `LOCAL_TEST`,
    `HISTORICAL_ARTIFACT`, `HISTORICAL_COMMIT`,
    `OWNER_DECISION`, or `DERIVED_DESIGN` accurately and do
    not report derived design as an existing verified capability.

Every gate:

- `PASS`
- `FAIL`
- `BLOCKED`
- `NOT_APPLICABLE`

No hidden skipping.

---

# 70. ROLLOUT

## Gate A — protocol/provider evidence

S1-S10 resolved for affected functionality.

## Gate B — complete dry-run runtime

All producer/consumer/lifecycle/persistence/Telegram surfaces implemented.

## Gate C — local tests/static gates

All applicable PASS, including fresh clean-schema creation and migration/reopen
checksum rehearsal. Do not upgrade a pre-refactor Argus database.

## Gate D — live read-only/shadow

Confirmed launch discovery, quality, pending if available, market state, simulated execution.

## Gate E — Telegram end-to-end dry run

Use the normal production callback path. Any real Telegram message must go only to an
owner-designated test destination and requires the explicit authorization above; a
bounded local/equivalent proof may be used while that authorization is absent. Prove:

- keyboard;
- callback;
- ACL;
- command insert;
- isolated consumer;
- simulated execution feedback.

## Gate F — signed no broadcast

Automated + one configured manual user where credentials exist. This is not ordinary
dry-run and is not a live pending transaction. Prove the signed envelope is durably
marked/isolated as broadcast-forbidden and that restart/recovery cannot send it.

## Gate G — owner-authorized production migration + effective-config attestation + one-position bounded canary

Before a production database migration, obtain the explicit §69 authorization, record
the current migration head/checksums, create and verify the repository/operator-approved
backup or snapshot, coordinate writers/maintenance ownership as required, apply the
migration once, and verify canonical schema reopen before starting Argus capital work.
Do not attempt a destructive down-migration as rollback unless an explicit tested reverse
migration exists.

Re-resolve and save `effective_config_cutover.json` immediately before canary, proving every config/CLI/service/deploy surface selects the intended `Argus_Arc` mode and that maintenance ownership is singular.

Only after measured readiness evidence and explicit operator live enablement. Config
enablement alone is insufficient.

F100 is the owner's standing authorization for the bounded live implementation/canary
spikes needed to verify this task using the already funded shared Arc signer; do not ask
for a second owner approval merely to perform those bounded spikes once the technical
gates are satisfied. This standing authorization does **not** enable normal production
trading or waive route, balance, reserve, nonce, simulation, receipt, or risk checks.

Use the smallest configured/validated live risk amount needed for the spike, not a
hardcoded source amount or the wallet's full balance.

Maximum one new automated position until complete lifecycle reviewed.

Also canary manual Telegram path separately before broad operator use.

## Gate H — normal production

Only after evidence and explicit task-owner authorization for production operation.
Any broader Telegram delivery or live capital activity remains separately authorized.

If genuine pending visibility is unsupported, not yet exercised, or operational
readiness remains unresolved, confirmed Argus functionality may operate only if the owner
authorizes it; pending acceleration stays disabled, and this task cannot be reported as
fully satisfying the requested pre-launch capability.

---

# 71. ACCEPTANCE CRITERIA

This task is complete only when:

### Parity

- every Pons parity ledger row is resolved;
- no reachable Pons launchpad capability is silently omitted.

### Discovery

- current Portal #7 launches are complete through confirmed evidence;
- reconnect/catch-up is restart safe;
- pending visibility is truthfully classified;
- pending operational readiness has explicit owner acceptance before enablement;
- pre-launch is never faked.

### Arc

- Arc chain identity is canonical;
- the bot-owned automated Argus signer intentionally reuses the existing Robinhood `TRADING_PRIVATE_KEY` EOA while all nonce/journal/position/recovery state remains chain-qualified;
- the current owner-mapped Argus manual signer uses `ARGUS_ARC_MANUAL_KEY` with the same secret value/public EOA as the corresponding Pons `PONS_MANUAL_KEY_*`, while manual finance/state remains chain- and owner-qualified;
- the live Arc signer balance is re-read before each bounded live spike/canary action rather than trusting the owner's approximate funding report;
- USDC domains are safe;
- transfer logs are not double counted;
- gas comes from receipt;
- current S1-validated Mainnet fee-admission policy enforced, with F35 conflict never
  silently converted into a hardcoded Mainnet constant;
- ordering is deterministic;
- type-3 prevented;
- Arc-specific simulations use the correct environment.

### Argus

- current Portal/ABI authority validated;
- exact hook/PoolKey/quote used;
- launch-specific `poolFee()` and `tickSpacing()` used from reconstruction through
  settlement, with any four-way pool identity mismatch blocking capital;
- bond state correct;
- multi-quote route handling works;
- historical routing follows verified Portal provenance (#1-#2 legacy v3 and #3-#7
  hooked v4 at the audited baseline) rather than tuple width, with current drift
  reverified before use.

### Historical Pons failure-prevention closure

- every minimum §7A pitfall has a crosswalk row and concrete prevention/test;
- one propagated monotonic deadline bounds nested provenance/provider work;
- hot admission cannot be starved by background enrichment;
- token-order price direction is proven for both V4 currency orderings;
- WSS liveness distinguishes active subscription traffic from ping acknowledgement;
- all exit producers share one chain-qualified conditional close contract;
- material fields have propagation/round-trip coverage;
- every reused donor/shared persistence field has semantic equivalence proved or is replaced/adapted;
- mandatory unresolved provenance remains non-authorizing for capital with typed reason preserved;
- creator-risk propagation respects verified CEX/bridge/shared-infrastructure boundaries and deduplicates targets;
- manual sells prove owner position before enqueue and before finance;
- core alert/trading context is durable independently of original event payload;
- canary readiness uses resolved effective config across every startup surface;
- exact decimal-to-raw-unit conversions are float-free at authority boundaries;
- startup rollback/shutdown obey reverse dependency order and work after partial startup;
- terminal safe/executable admission results are self-contained and never depend on future optional enrichment for mandatory evidence;
- shared/coalesced provenance work has reference-counted or equivalent consumer ownership, cancellation isolation and final-consumer orphan cleanup;
- provider exhaustion/error is typed separately from a legitimate null/absent protocol result;
- invalid same-asset route pairs are rejected before PoolKey/quote/signing;
- stronger durable creator-risk state cannot be silently downgraded by lower-authority refresh/hydration;
- truncated/partial provenance cannot authorize negative/clean/oldest-history conclusions;
- router/relayer intermediaries are not treated as attributable actors without initiator evidence.

### Namespace / product isolation

- the DegenScope launchpad lane is consistently named `Argus_Arc` in product-owned
  namespaces;
- Python/config/table/metric/runtime/operator symbols use `argus_arc`/`ArgusArc...`;
- launchpad triggers/callbacks use `ARGUS_ARC_*` only;
- external Argus World contract/ABI names remain unchanged where they are protocol names;
- the unrelated existing Scope/RAVN Argus subsystem remains behaviorally unchanged and
  owns no `Argus_Arc` launchpad state/config/readiness/budget/trigger authority.

### Quality

- all semantically applicable Pons quality/provenance protections exist;
- alert-vs-buy distinction preserved;
- unknown evidence does not become safe zero;
- material disagreement between concurrently valid provenance providers becomes typed non-authorizing conflict;
- provisional/partial provider candidates may accelerate prefetch but never authorize capital before the terminal authoritative result;
- one coalesced consumer timing out cannot cancel shared provider work still owned by another consumer, and final-consumer cancellation cannot leak inflight work/capacity;
- provider exhaustion cannot masquerade as a valid JSON-RPC null/absence;
- truncated provider history cannot become clean/safe/oldest-history evidence;
- durable stronger risk state is protected from weaker refresh races;
- router/relayer transport addresses are not automatically attributable risk actors.

### Automated finance

- ordinary dry-run cannot sign/broadcast/consume a live nonce or create live approval;
- signed-no-broadcast is permanently non-broadcastable by restart recovery;
- live is the only broadcast-capable mode;
- fresh admission;
- durable nonce/sign/broadcast;
- ambiguous broadcast safe;
- receipt-backed fill;
- durable position;
- full strategy/exit lifecycle.

### Telegram trading

- launch/trade alerts expose Argus keyboard;
- compact callback decode restores fixed `arc` context and validates `TokenIdentity`
  before any position, HOLD, Force Sell, dedupe, or financial lookup;
- every callback variant remains at or below 64 UTF-8 bytes;
- normalized address remains the actual RPC/calldata/explorer/PoolKey value;
- Force Sell works through durable cross-process command bus;
- Hold works and suppresses automatic exits;
- manual Buy works per user;
- manual Sell works per user;
- an automated position and multiple users' manual positions may coexist for the same
  token without ownership/query collision;
- Force Sell selects only the bot-owned automated position and automatic exits never
  select user-owned manual positions;
- presets are quote aware;
- callback duplicates do not duplicate finance, including after API restart when a
  process-local cooldown has reset;
- crash/reclaim does not duplicate finance;
- execution-result alerts work.

### Alert product

- all Pons-equivalent Argus alert families exist;
- isolated Argus runtime owns `ARGUS_ARC_*` delivery;
- Argus/API/Pons trigger retrieval and claim filters enforce ownership in both
  directions before claim;
- shared Telegram/router/retry/dead-letter/forensics primitives are used without an
  unfiltered generic worker loop or direct sender;
- Arc delivery health/config is independent from Scope/RAVN `scopedex.argus_delivery`;
- first-fill pinning has explicit eligibility/idempotency and does not mechanically
  pin every `ARGUS_ARC_TRADE` action;
- enrichment/prior-launch/first-buyer behavior exists;
- alert failure cannot roll back finance.

### Persistence/recovery

- all required Argus durable domains exist;
- canonical identity is separate from normalized executable address and same raw EVM
  address on 4663 and 5042 cannot alias;
- if `evm_uniswap_*` is generalized, both chains coexist and Robinhood regressions,
  route-family, chain lookup, and per-user ownership behavior are verified;
- business position/trade state remains separate from the signed-envelope attempt
  journal;
- every capital-moving Argus path uses the §34 journal and same-envelope recovery
  contract;
- a confirmed transaction followed by business-state persistence failure leaves finance
  terminal `confirmed` and recovers only the business/command layer without a duplicate
  on-chain transaction;
- clean local DB reopens and current migration checksums verify;
- canonical `schema.sql` and clean-slate Arc migrations contain no Portal history/catalog
  objects; shared Pons/non-Argus migration files remain unchanged;
- unresolved finance recovers before new nonce-bearing work and EOA nonce seeding uses
  pending-state semantics with provider disagreement handled fail-closed;
- operator commands recover and remain durably linked to the financial attempt they
  initiated, including stale reclaim/uncertain/manual-review cases;
- positions recover;
- holds recover;
- creator graph recovers;
- creator graph state restores from the local SQLite ledger; the dynamic live-start
  boundary prevents downtime replay, with no historical Portal catalog readiness gate;
- Redis loss does not lose authoritative facts.

### Accounting and authority

- partial exits use integer-only remaining-basis allocation and final close consumes
  all remaining basis exactly;
- quote identity/decimals, raw basis/proceeds, and native-USDC18 gas remain separate
  durable domains; normalized USD/USDC PNL is emitted only with timestamped/as-of-block
  S4-proven valuation evidence;
- `expectConvert` is reconciled against current route/registry conversion authority;
- mutable entry authority is refreshed before new capital, while independently
  verified exits remain available for open positions;
- hash-only pending resolution is bounded, measured, and cannot starve confirmed
  discovery or finance recovery.

### Operations

- isolated service;
- explicit Argus CLI selection and `--serve` refusal;
- Argus log/fanout isolation and redacted `--show-config` without runtime/capital
  startup;
- monitor;
- graph repair;
- emergency liquidation workflow;
- transaction/gas forensics;
- runbook;
- rollback/disable procedure.

### Regression

- Pons works unchanged;
- every modified shared surface has mapped existing regression coverage plus the
  required Argus-specific tests;
- Robinhood Uniswap behavior remains covered if the EVM persistence seam is generalized;
- unrelated Argus/RAVN modules work unchanged;
- existing general Telegram trading remains unchanged;
- no Pons/Robinhood assumptions leak into Argus.

---

# 72. NON-ACCEPTANCE / REGRESSION CRITERIA

Reject the implementation if:

- Argus service is “complete” but Telegram callbacks are absent;
- Force Sell or Hold buttons are decorative;
- Telegram directly trades in the API process instead of durable enqueue;
- operator commands are in memory only;
- Redis is required to avoid losing commands;
- duplicate callback can duplicate a swap, including after an API restart resets an
  in-memory cooldown;
- a volatile cooldown is treated as the primary finance-idempotency barrier;
- stale command reclaim can repeat a transaction that was possibly broadcast;
- nonce initialization uses `latest` or permits new nonce-bearing work before unresolved
  journal rows are reconciled;
- provenance uses first-fast-provider/first-candidate-wins semantics for capital despite materially conflicting or incomplete evidence;
- a provisional provenance candidate can become `SAFE/EXECUTABLE` or release hot-path capacity before the authoritative bounded scan is terminal;
- a capital-moving command can sign before its stable financial-attempt link exists, or
  an unresolved `uncertain`/`manual_review` attempt is converted into terminal command
  failure that permits a new transaction;
- an authoritative amount/threshold/min-output/basis conversion uses binary float multiplication by `10**decimals`;
- shutdown clears/closes PersistenceStore/RPC/session state before dependent workers, telemetry, repositories or child tasks have stopped/drained, or partial-start cleanup assumes every component started;
- a terminal safe/executable admission result omits mandatory evidence and relies on optional background enrichment to supply it after authorization;
- cancellation/timeout by one consumer can cancel a coalesced shared provider task still needed by another consumer, or the final consumer can leave unfinished inflight work/leases orphaned;
- provider exhaustion/error is represented by the same None/null/zero outcome as a successful protocol absence;
- an identical token/quote pair reaches PoolKey sorting, quote construction, allowance, signing, or broadcast;
- a weaker background/bootstrap/risk refresh can overwrite a stronger durable unsafe/blacklisted state without an explicit legal transition;
- truncated/partial provider history is treated as complete evidence of safe age, clean lineage, no material funding, or another negative fact;
- a shared router/relayer intermediary is blacklisted or treated as the attributable funding actor without proven initiator/parent evidence, or unresolved required attribution authorizes capital;
- independent nested timeouts can cumulatively exceed the declared launch-admission deadline or timed-out children keep consuming provider capacity;
- background provenance/enrichment can exhaust every request slot needed by hot admission;
- price/PNL logic assumes one token ordering without dual-order tests;
- a delayed WSS pong tears down a lane that is still receiving valid frames, or two keepalive owners race;
- exit producers can independently broadcast for the same position or close without a conditional chain-qualified transition;
- a material field is added without constructor/serialization/persistence/event round-trip coverage;
- a legacy Pons V1/V2 field is overloaded for a different `Argus_Arc` meaning without an explicit semantic-equivalence proof;
- unresolved/partial/timed-out mandatory provenance is coerced to zero/clean/safe and can authorize capital;
- blacklist propagation can taint verified shared CEX/bridge infrastructure solely because it appears in creator lineage, or duplicate targets are written repeatedly;
- manual Sell enqueue trusts button presence/raw address without proving the chain-qualified owner position;
- core launch metadata exists only in transient alert payloads and cannot be reconstructed after restart;
- production enablement is inferred from one config file without resolved effective-config/service/CLI/deploy attestation;
- manual Sell can touch another user's position;
- manual wallets belonging to different Telegram users share keys unintentionally;
- the intentional corresponding-owner Robinhood/Arc manual-key reuse is "fixed" by generating a different Argus manual secret, `ARGUS_ARC_MANUAL_KEY` is not wired, or the Arc config points directly at `PONS_MANUAL_KEY_*` instead of using the product-owned Argus env name;
- the shared cross-chain manual EOA causes chainless nonce/journal/position/recovery state or lets a Pons manual transaction affect Argus manual finance;
- `ARGUS_ARC_MANUAL_KEY` is silently reused for another Telegram user without explicit owner mapping;
- the intentional automated Robinhood/Arc `TRADING_PRIVATE_KEY` reuse is "fixed" by inventing a second Argus automated key without owner instruction, or shared key material causes chainless nonce/journal/recovery state;
- Argus automated or manual config copies private-key values into YAML/source/DB/evidence instead of referencing environment secrets;
- Argus manual positions still use `pons_manual`;
- the implementation unconditionally forces Argus manual positions through the legacy
  generic `Position` seam without first resolving F64;
- an Arc quote/native-USDC amount is persisted in a SOL-named authoritative monetary
  field merely for generic-position reuse;
- automated and manual positions for the same Arc token can alias, or one user's manual
  position can be selected by another user's action;
- Force Sell or automatic exit can select a user-owned manual position;
- manual Buy buttons say ETH;
- Pons ETH preset numbers are reused as USDC amounts;
- Pons tier ETH numbers are copied into Argus formatter/config;
- all Argus quotes are assumed USDC;
- arbitrary quote-token proceeds are directly combined with native-USDC gas as if they
  shared one raw unit domain;
- normalized USD/USDC PNL is fabricated without a retained S4-proven valuation source
  and timestamp/as-of block;
- UI “ARGUS pair” text is treated as on-chain address authority;
- pending launch is allowed to trade;
- confirmed-only observation is called “pre-launch”;
- a prediction mismatch can trade;
- contradictory or unresolved `expectConvert`/registry conversion state can trade;
- Arc USDC18/USDC6 are mixed;
- both USDC Transfer streams are counted;
- gas is inferred from transfer logs;
- block timestamps order launches;
- an S1-unresolved Mainnet fee-admission rule is guessed/hardcoded from the
  testnet-labelled 20 Gwei documentation or a transaction below the resolved current
  admission requirement can be signed;
- type-3 tx can be built;
- ordinary Anvil is presented as Arc semantic proof;
- historical v3 decoder can process current Portal #7 launch by accident;
- tuple width is the sole historical decoder discriminator;
- Blockscout omission equals zero/safe;
- alert error undoes finance;
- a stop-loss strategy is invented as Pons parity solely because the `PONS_EXIT_SL`
  alert family exists without a proven current producer;
- first-fill pinning is missing or implemented as an unconditional
  `ARGUS_ARC_TRADE`-success pin that can pin HOLD/manual/failed/simulated/repeated
  outcomes;
- shared AlertWorker retry/dead-letter is bypassed;
- global creator-risk watcher is omitted because position dump watch exists;
- first-buyer persistence is omitted because bundle heuristic is invalid;
- operator HOLD disappears on restart;
- Force Sell obeys HOLD when the operator explicitly requested liquidation;
- automatic exit ignores HOLD;
- API does not load Argus operator/manual config;
- Arc is still rejected by canonical TokenIdentity;
- isolated Argus service takes persistence-maintenance ownership from API;
- a new unrelated database is created;
- a parallel migration framework is introduced or the existing ordered, checksummed
  migration path is bypassed;
- an already-applied numbered migration is edited, its recorded checksum is invalidated,
  or Argus schema changes exist only in `schema.sql` without the next available upgrade
  migration for existing databases;
- signed transaction bytes are logged;
- any capital-moving Argus operation bypasses §34's durable journal/recovery contract;
- a confirmed Manual Buy/Sell/Force Sell with downstream business-state write failure
  can cause a fresh duplicate transaction after restart;
- ordinary dry-run can sign, broadcast, consume a live nonce, create a live approval,
  or be mistaken for an on-chain fill;
- a signed-no-broadcast diagnostic envelope can be broadcast by normal restart recovery
  or by later switching the service to live mode;
- a terminal `confirmed` finance attempt is moved back to `manual_review` because a
  downstream business-position write failed;
- live capital defaults on;
- Pons is modified unnecessarily to make Argus fit;
- a battle-tested Pons/shared capability is unnecessarily greenfield-reimplemented
  without a recorded protocol, chain-safety, or derived-design reason;
- local gitignored tests are ignored;
- `TokenIdentity.identity_key` is stuffed into an address-shaped `mint` field;
- compact Arc callback handling uses a generic raw-address lookup or Solana fallback;
- an Argus callback exceeds 64 UTF-8 bytes or loses fixed Arc chain context;
- business position/trade records are treated as a substitute for Argus signed-envelope
  attempt recovery;
- an EVM persistence generalization drops the 4663-only assumptions without proving
  4663/5042 coexistence and Robinhood regression behavior;
- Argus, API/general, and Pons consumers rely only on separate cursors and can claim
  each other's trigger families;
- any new DegenScope-owned launchpad package, config key, class, table, checkpoint, metric,
  runtime, command family, callback, or trigger uses generic bare `argus`/`Argus` naming
  where `argus_arc`/`ArgusArc`/`ARGUS_ARC_*` should be used;
- existing Scope/RAVN `alerting/argus_delivery.py`, `scopedex.argus_delivery`,
  `ArgusDeliveryBudget*`, or `ARGUS_DELIVERY_TRIGGERS` becomes the launchpad product's
  config/health/budget/trigger authority;
- the Argus alert consumer reuses Scope/RAVN `scopedex.argus_delivery` health or budget;
- local creator graph/risk snapshots are not rebuilt from SQLite on restart;
- startup or live admission scans historical Portal catalogs or replays downtime launches;
- Portal enumeration is treated as the sole launch-order/evidence authority or the
  live/catch-up boundary can omit launches;
- reference pool fee/spacing defaults replace per-launch `poolFee()`/`tickSpacing()`;
- any mismatch among derived PoolKey/ID, hook `poolId()`, Portal `poolIdFor(...)`, and
  execution/receipt pool can reach capital;
- Pons float-based partial-exit economics are cited as durable integer-basis
  conservation;
- mutable entry-authority drift unintentionally strands a position with a verified
  safe exit;
- pending hash resolution has unbounded queue/concurrency or can starve confirmed work;
- Argus CLI falls through to generic API/Pons runtime, or `--show-config` starts a
  runtime/capital path;
- parity ledger contains unresolved rows.

---

# 73. REQUIRED COMPLETION EVIDENCE

Final report must contain:

1. exact HEAD/commit implemented;
2. Pons parity ledger;
3. S1-S10 spike matrix;
4. sanitized spike artifact paths;
5. provider capability matrix, including the current Mainnet fee-admission evidence and
   F35 conflict resolution/status;
6. pending coverage numerator/denominator;
7. Portal prediction match results;
8. current contract identity verification;
9. current quote registry/route matrix;
10. Arc USDC accounting evidence;
11. Blockscout evidence;
12. historical v3/v4 matrix;
13. schema object crosswalk;
14. current DB reopen result;
15. automated finance lifecycle result;
16. Telegram callback/command end-to-end result;
17. Force Sell result;
18. Hold result;
19. manual Buy result;
20. manual Sell result;
21. AlertWorker/formatter/pin result;
22. position restore result;
23. creator watcher result;
24. Pons regression result plus changed-shared-path → existing regression selector →
    Argus-specific selector → result crosswalk;
25. Ruff/format/mypy results;
26. dry-run service startup;
27. live read-only discovery;
28. signed-no-broadcast proof;
29. secret/redaction audit;
30. stale-Pons-assumption search;
31. changed-file inventory;
32. final diff check;
33. final worktree/status;
34. rollout gate reached;
35. every BLOCKED item and exact external cause.
36. final Claim Verification gate results: every completion claim maps to current code,
    a named test selector, or a sanitized evidence artifact and retains its correct
    evidence classification;
37. selected manual-position seam decision and F64 compatibility proof;
38. automated + multi-user manual same-token coexistence proof;
39. all-capital-path journal/restart-recovery proof;
40. multi-quote accounting/valuation-domain proof;
41. `expectConvert`/quote-registry authority proof;
42. `schema_migration_rehearsal.json` result, including source migration head/checksums,
    clean fresh-apply/reopen result, confirmation obsolete Arc history/catalog objects
    are absent, and confirmation shared/non-Argus migration files are unchanged;
43. `financial_lifecycle_recovery.json` exact state/evidence matrix and recovery result;
44. `operator_finance_recovery.json` command-linkage/stale-reclaim/no-duplicate result;
45. `argus_first_fill_pinning.json` eligibility/idempotency/pin-failure-isolation result;
46. `multi_quote_accounting.json` quote-domain/native-gas/valuation result;
47. `execution_mode_isolation.json` dry-run/no-sign/no-send,
    signed-no-broadcast/restart isolation and live-mode result.;
48. `argus_arc_namespace_isolation.json` proof that new lane-owned symbols/config/triggers
    use `Argus_Arc`/`argus_arc`/`ArgusArc...`/`ARGUS_ARC_*` and existing Scope/RAVN
    Argus ownership surfaces remain unrelated/non-authoritative.;
49. `pons_history_pitfalls_crosswalk.json` with every minimum §7A commit lesson mapped to
    prevention, implementation and test/evidence, including exact-unit conversion,
    shutdown dependency ordering, self-contained hot-admission evidence, provider-identity
    conflict handling, provisional-candidate non-authority, coalesced-consumer cancellation
    ownership, typed null-vs-provider-exhaustion semantics, same-asset pair rejection,
    sticky risk-state precedence, truncated-history non-authority, and intermediary
    attribution;
50. `effective_config_cutover.json` resolved-config/runtime ownership result before
    canary and after rollback rehearsal, including redacted `TRADING_PRIVATE_KEY` source
    selection and automated-EOA equality with Robinhood, redacted
    `ARGUS_ARC_MANUAL_KEY` selection and corresponding Pons-manual EOA equality, plus
    chain-qualified automated/manual signer nonce/journal ownership proof.

The exact local evidence paths required for the newly added identity, EVM persistence,
alert ownership, creator-history, mutable-authority, pending-backpressure, and CLI
claims are listed in §7.9. Record sanitized evidence only; do not paste callback secrets,
provider URLs, signed transaction bytes, or credentials into the report.

The exact sanitized machine-readable artifact paths are listed in §7.9. Include those
paths in the final report; do not paste raw provider URLs or credentials.

Do not call source inspection proof of production deployment. Do not call a local
migration rehearsal proof that production migration occurred, and do not call a signed-no-broadcast transaction proof of a live fill.

---

# 74. MANDATORY ADVERSARIAL CLOSURE REVIEW

Before declaring PASS, answer from actual code:

- Can a legacy Pons V1/V2 column or state name silently carry a different `Argus_Arc` meaning because the type happens to match?
- Can unresolved mandatory provenance be mistaken for clean/zero evidence and authorize capital?
- Can creator-risk propagation blacklist shared CEX/bridge infrastructure or write the same target repeatedly?
- Can a decimal threshold or preset change raw units because it passed through binary float before integer conversion?
- Can partial startup or shutdown invalidate the DB/RPC/session before telemetry/workers/repositories finish using it?
- Can a supposedly terminal safe/executable hot result authorize capital while a mandatory field is still only expected from background enrichment?
- Can the fastest provenance provider/candidate authorize capital before other concurrently valid material evidence is checked?
- Can materially conflicting provider identities/evidence be silently converted into a clean/zero/first-wins result?
- Can a provisional candidate release hot-path capacity or survive replacement in a way that later authorizes stale evidence?
- Can one caller timeout/cancellation tear down coalesced provider work that another caller still owns, or can the final consumer leave an unfinished shared task/lease behind?
- Can all-provider RPC failure become indistinguishable from a successful JSON-RPC null/absence?
- Can a same-asset token/quote pair survive normalization/sorting far enough to produce a PoolKey, quote or transaction attempt?
- Can background hydration/refresh overwrite a stronger durable creator-risk state without an explicit authorized downgrade transition?
- Can a truncated/partial provider history be used to prove safe age, no funding, clean lineage or another negative completeness claim?
- Can a shared router/relayer be treated as the attributable creator/funder, or can unresolved required initiator attribution still authorize capital?
- Can nested bounded calls still add up beyond the one admission deadline?
- Can background enrichment occupy every provider/request slot while a hot launch waits?
- Can timeout leave an orphan lineage/provider task holding a semaphore or provider credit?
- Can token0/token1 inversion produce a plausible reciprocal price/PNL?
- Can a healthy WSS lane churn because a pong is late despite continuing subscription traffic?
- Can two exit producers both broadcast before either observes the other's close?
- Can a newly added field disappear in one constructor/cache/event/alert path?
- Can sparse post-restart alerts lose creator/name/social/logo/quote context because the original event payload is gone?
- Can a manual Sell callback enqueue against the wrong chain or no owner position?
- Can one YAML say disabled while CLI/service/deploy resolution still starts a live lane, or vice versa?


- Can the API process construct the Argus keyboard?
- Can it validate Argus presets without loading the Argus bot overlay?
- Can it enqueue all Argus actions?
- Can the isolated service consume them?
- Can a crash between callback and execution recover?
- Can a crash after broadcast recover?
- Can a confirmed Manual Buy/Sell/Force Sell followed by business-state persistence
  failure recover without authorizing another transaction?
- Can stale command reclaim double broadcast?
- Can a command reach signing without a durable link to the exact financial attempt it
  must recover, or can unresolved finance be mislabeled failed and retried as fresh?
- Can duplicate Telegram delivery duplicate finance, including after a process restart
  clears volatile cooldown dictionaries?
- Can two users cross-sell each other's manual positions?
- Can one automated Argus position plus two different users' manual positions in the
  same token coexist without any query, callback, HOLD, Force Sell, reconciliation, or
  exit selecting the wrong position?
- Can Force Sell or automatic exit resolve a user-owned manual position?
- Can automated and manual finance collide on nonce?
- Can the same `TRADING_PRIVATE_KEY` EOA on Robinhood and Arc accidentally share a chainless nonce owner/journal so activity on one chain blocks, advances, or reconciles the other?
- Can `ARGUS_ARC_MANUAL_KEY` derive anything other than the corresponding Pons manual EOA despite the owner's same-value decision?
- Can the same manual EOA on Robinhood and Arc share a chainless nonce/journal/position/recovery owner or let one chain's unresolved manual finance affect the other?
- Can another Telegram user accidentally inherit the current owner's reused manual key?
- Can the Argus runtime require or generate a second automated signer secret despite the owner's explicit reuse decision?
- Can the owner's approximate Arc funding report be treated as a hardcoded current balance/spend limit instead of re-reading native-USDC18 before live use?
- Can startup seed from `latest`, ignore a provider pending-nonce disagreement, or
  authorize a new nonce before unresolved journal rows are reconciled?
- Can HOLD survive restart?
- Can Force Sell bypass HOLD?
- Can automatic exit bypass HOLD accidentally?
- Can pending-only evidence trade?
- Can mismatched Portal prediction trade?
- Can an unknown quote trade?
- Can unresolved or contradictory `expectConvert`/registry conversion state trade?
- Can static pair catalog override live quote evidence?
- Can USDC be double counted?
- Can a zero ERC20 balance hide native dust/reserve?
- Can gas reserve be accidentally spent as trade capital?
- Can non-USDC quote proceeds be combined with native-USDC gas without an explicit
  S4-proven valuation boundary?
- Can normalized USD PNL be produced without retained valuation source and
  timestamp/as-of block?
- Can equal timestamps reorder launch facts?
- Can a stale/testnet-labelled fee constant be treated as proven Mainnet authority, or
  can live finance proceed while Mainnet fee-admission readiness is unresolved?
- Can a transaction below the resolved admission requirement reach signing?
- Can below-admission transactions disappear without reconciliation?
- Can ordinary dry-run sign or send anything, or can a signed-no-broadcast diagnostic
  envelope become broadcastable after restart/config change?
- Can a terminal confirmed finance row be moved backward because business persistence
  failed?
- Can a failed simulation still be repeatedly broadcast?
- Can alert failure lose a position?
- Can a broad trade-family predicate pin HOLD/manual/failed/simulated/repeated messages
  as the first fill, or can delivery retry pin the same fill repeatedly?
- Can first-fill pin failure affect finance?
- Can Redis loss lose durable commands?
- Can creator-risk intelligence disappear because no bot position exists?
- Can first-buyer evidence disappear because Arc bundle heuristic was rejected?
- Can historical v3 route leak into Portal #7?
- Can any Robinhood address/url/callback/ETH label appear in Argus UX?
- Can Arc fail canonical TokenIdentity validation?
- Can the Argus isolated service become a second SQLite maintenance owner?
- Can inserting or updating an Arc token whose normalized address already exists on
  Robinhood change the Robinhood token row's chain/platform/protocol/creator/metadata,
  or vice versa?
- Can an already-applied migration checksum change, can an existing DB miss Argus DDL
  because only `schema.sql` changed, or can migration rollback destroy shared state?
- Can existing production DB fail to start?
- Can Pons behavior regress?
- Can identical raw addresses on Robinhood 4663 and Arc 5042 resolve to the same durable
  Argus identity or position?
- Does every compact Arc callback reconstruct and validate `TokenIdentity` before any
  lookup, including Force Sell, HOLD, dedupe, and manual trading?
- Can any Argus callback variant exceed 64 UTF-8 bytes?
- Can API/general or Pons retrieve or claim an `ARGUS_ARC_*` event, or can the Argus
  consumer retrieve or claim another product's event before filtering?
- Does Arc delivery health or readiness consult Scope/RAVN
  `scopedex.argus_delivery`?
- Does every restart persist the current safe-head boundary and skip pre-start Portal
  launches without opening a deployment-block/catalog scan?
- Can live Portal #7 WSS wake-up, canonical in-process catch-up, or checkpointing miss a
  launch observed after the current process boundary?
- Can hook `poolFee()`/`tickSpacing()` or any source of pool identity drift without
  blocking capital?
- Can a nonexistent stop-loss strategy be introduced merely from the alert-family name
  rather than a reachable donor producer?
- Can repeated partial exits lose or create raw cost basis, or can final close leave
  residual basis?
- Can mutable entry-authority drift block a separately verified safe exit for an open
  position?
- Can a hash-only pending provider saturate resolution work before transaction target
  is known, or delay confirmed discovery/finance recovery?
- Can any new launchpad-owned symbol be mistaken for the unrelated existing Scope/RAVN
  Argus subsystem because it uses bare `argus`/`Argus` instead of `argus_arc`/`ArgusArc`?
- Can `scopedex.argus_delivery`, `ArgusDeliveryBudget*`, or existing
  `ARGUS_DELIVERY_TRIGGERS` ever become `Argus_Arc` launchpad product authority by
  accidental reuse/import?
- Can Argus `--show-config` start a worker/runtime or open a capital execution path?

Any “yes” that represents an unsafe condition is a failure requiring repair before closure.

---

# 75. MANDATORY PRE-CODE DRIFT GATE

Before editing production code, verify every material statement in this task against current HEAD.

Append each source/task discrepancy and its resolution to
`playground/out/argus_arc_pons_port/precode_drift_register.json`. Each entry must include
a stable decision ID, planned and actual owner, observation and evidence paths, impact,
resolution, changed paths, downstream impact, verification, rollback/disable behavior,
status, and residual owner. Do not overwrite or silently discard earlier entries.

Internally classify each implementation-driving statement:

- `CODE`
- `OFFICIAL_DOC`
- `OFFICIAL_DOC_CONFLICT`
- `UNVERIFIED_MAINNET_RUNTIME`
- `LIVE_CHAIN`
- `LIVE_PRODUCT`
- `ARTIFACT`
- `LOCAL_TEST`
- `HISTORICAL_ARTIFACT`
- `HISTORICAL_COMMIT`
- `OWNER_DECISION`
- `DERIVED_DESIGN`
- `UNVERIFIED`

An `UNVERIFIED` fact must not be encoded as protocol truth.

Keep F53-F58, F61-F64, F69-F75 classified as source-verified `CODE` observations. F76-F99 are `HISTORICAL_COMMIT` observations and must not be reported as current Pons behavior without current-code reverification. F100-F101 are `CODE + OWNER_DECISION`: current Pons env wiring is code evidence, while Argus automated/manual key reuse, funding and bounded live-spike authorization are owner authority. F35 remains `OFFICIAL_DOC_CONFLICT / UNVERIFIED_MAINNET_RUNTIME` until S1;
F59-F60 and F65-F67 as checked-in `ARTIFACT`/Argus-ABI observations according to their
source; F68 as `OFFICIAL_UNISWAP`; and D01-D41 as derived design/hardening requirements.
Where a statement combines tracked source with a gitignored local test or historical
artifact, preserve the mixed classification instead of upgrading the whole statement to
`CODE`.
Trace each one through required changes, post-runtime-closure test selectors,
acceptance and non-acceptance criteria, exact sanitized evidence paths, adversarial
review, and this final Claim Verification gate.
Do not promote a derived requirement into a claim that existing Pons or DegenScope code
already implements it.

The S1-S10 entries are already the designated experimental boundaries; they are not invitations for a new design round.

If current DegenScope code materially contradicts this prompt:

1. identify exact statement;
2. cite exact current path/symbol;
3. explain impact;
4. classify repository drift versus task error;
5. append the decision and its resolution to the drift register;
6. stop only the affected implementation slice until resolved.

Do not silently improvise.

If current Arc/Argus protocol contradicts a pinned fact:

1. stop affected capital functionality;
2. record live evidence;
3. report protocol drift and append it to the drift register;
4. do not substitute a historical contract.

If pending visibility is unavailable, follow S2's explicit fallback/status semantics. Do not fake pre-launch discovery and do not abandon the rest of the confirmed Argus parity implementation.

---

# 76. FINAL END STATE

The final DegenScope checkout must contain two independently operational launchpad products:

### Pons / Robinhood

Existing behavior preserved.

### `Argus_Arc` / Arc

A full Pons-equivalent `Argus_Arc` product adapted to actual Arc/Argus World semantics, including:

**provider-assisted genuine pre-inclusion discovery where available → deterministic Portal prediction → confirmed Portal reconstruction → full quality/provenance/creator intelligence → automated entry → durable Arc transaction recovery → position supervision → automatic exits → global creator-risk tracking → Pons-equivalent Telegram alerts → Force Sell → Hold → per-user Telegram manual Buy/Sell → execution feedback → durable cross-process recovery → operator monitoring/forensics**

The `Argus_Arc` work is not complete while any relevant Pons product capability, shared Telegram integration, durable state owner, recovery path, operator action, or user-facing trading control remains unimplemented or unclassified in the parity ledger.

The end state also requires chain-safe identity/address separation, positive pre-claim
alert ownership, restart-durable local creator graph state and live-intake boundary,
integer-only multi-quote basis conservation, quote/gas valuation-domain separation,
mutable-authority-safe exits, bounded optional pending work, isolated `Argus_Arc` CLI/config
inspection and hard separation from the unrelated Scope/RAVN Argus subsystem, automated/manual multi-owner position isolation, all-capital-path durable
journal recovery, command→finance recovery linkage, immutable checksummed migration
convergence, explicit first-fill pinning semantics, strict dry-run/signed-no-broadcast/live
mode isolation, exact float-free raw-unit conversion, reverse-dependency lifecycle
shutdown/partial-start cleanup, self-contained terminal admission evidence,
provider-consensus-safe provenance with provisional-candidate non-authority,
owner-directed reuse of the existing Robinhood `TRADING_PRIVATE_KEY` automated EOA and
corresponding Pons manual EOA via `ARGUS_ARC_MANUAL_KEY`, with strict chain-qualified
automated/manual nonce/journal/position/recovery isolation and live balance revalidation,
coalesced-provider consumer ownership, typed null-vs-provider-failure semantics,
same-asset route rejection, risk-state precedence, completeness-safe truncated-history
handling, and intermediary-safe attribution, current-Mainnet fee/nonce readiness,
commit-backed historical-Pons pitfall closure, and current registry/`expectConvert` authority. Each is measured
against the evidence, acceptance, and Claim Verification requirements above.

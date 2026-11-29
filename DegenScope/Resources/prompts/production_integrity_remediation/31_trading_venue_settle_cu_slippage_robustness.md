# TASK TITLE: Trading Venue Decoupling, Settle Honesty, CU Simulation, Urgency/Slippage Fix, and Bounded Fill-Retry

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_31`
- **Task Type:** `implementation` (evidence-first; promote existing polished patterns; no new trading architecture)
- **Priority:** P0 (manual ScopeDex `*pump` buy misrouted to Bags; opaque `confirmation_failed`; CU budget exhaustion; Jupiter `6001` without fill-retry)
- **Plan authority:** `.cursor/plans/trading_robustness_upgrade_06cef3e7.plan.md` (owner amendment: unresolved venue → Jupiter aggregator, not fail-closed and not Bags)
- **Incident reference:** Manual BUY mint `6weTzoLKhoYGChmkhotrJhNKwZdB8TWBG7XG3qmGpump`; Trade ID `01kxr3461h9m33j2v4ng96wdk8`; operator Telegram `primary_failed: confirmation_failed; fallback_failed: confirmation_failed`; window ~`2026-07-17T13:09:09Z`–`13:09:15Z` in `logs/telegram.log`, `logs/trading.log`, `logs/core.log`
- **Depends on (already landed — do not re-implement):**
  - Jupiter Solana fallback + PumpSwap Jupiter primary (`production_integrity_remediation_27`; discrepancy `2026-07-15 — PumpSwap Jupiter primary + Solana Jupiter fallback wiring`)
  - Sender size → tip-less RPC recovery (`production_integrity_remediation_28` Tier A; `trading/send_recovery.send_with_sender_size_recovery`)
  - Native pump curve primary (`production_integrity_remediation_28` Tier B; `trading.pumpfun_trader.curve_backend: native`)
  - Bags-aligned settle + Token-2022 sizing (discrepancy `2026-07-15 — Bags-aligned settle + Token-2022 sizing`)
  - Manual ATA cleanup keypair fix (soak session; `TradingCoordinator(extra_keypairs=…)` / `ATA_ALREADY_CLOSED`) — preserve; do not reopen
- **Sibling / downstream:** Optional P2 coordinator sell ledger SOL honesty and manual keyboard venue-link polish if not absorbed in this slice
- **Finding coverage:** `TR-VENUE-01`…`TR-VENUE-08`, `TR-SETTLE-01`…`TR-SETTLE-06`, `TR-CU-01`…`TR-CU-05`, `TR-SLIP-01`…`TR-SLIP-07`, `TR-RETRY-01`…`TR-RETRY-05`, `TR-PRIOR-01`…`TR-PRIOR-06` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  1. Discovery lane labels (`tokens.platform=scopedex`) never select Bags or Pump execution venue by themselves.
  2. Execution venue is resolved from mint-suffix, optional lineage launchpad, migration/lifecycle, then direct-lane labels only; **if still unresolved, primary is Jupiter aggregator** (`route_platform=aggregator` / `route_family=manual_aggregator`).
  3. Operator-visible trade errors carry real on-chain / status_err strings (no bare `confirmation_failed` when status_err is known).
  4. Bags sell never reports quote SOL or `error=None` when confirm/execution failed.
  5. Shared Bags/Jupiter optimizer path uses pre-send simulation to set CU (Meteora pattern), ending the 200k default CU cliff for complex swaps.
  6. `TradeUrgency.CRITICAL` yields **wide** fill slippage under live YAML (fix inverted mapping).
  7. One config-gated same-venue fill-retry after classified slippage (`6001` / `0x1771`); tip step only for inclusion/timeout class — not for slippage. Jupiter venue fallback remains last resort after primary (+ its one fill-retry) exhausts.
- **Allowed production change:**
  - New shared venue resolver module under `src/degenscope_v2/trading/` (preferred) or co-located with `contracts/launchpad_mint_shape.py` only if claim verification proves that home is better
  - `src/degenscope_v2/telegram/trade_executor.py` (manual route resolution + urgency only as specified)
  - `src/degenscope_v2/trading/coordinator.py` (`_determine_platform` / consumers of platform resolution)
  - `src/degenscope_v2/trading/router.py` (error honesty, fill-retry hook points, aggregator primary already present)
  - `src/degenscope_v2/trading/bags_dbc_trader.py` (buy/sell settle honesty)
  - `src/degenscope_v2/trading/transaction_optimizer.py` + `priority_fee_manager.py` (simulate → CU)
  - `src/degenscope_v2/trading/jupiter_client.py` (pass template account keys into optimizer)
  - `src/degenscope_v2/trading/strategies/base.py` + `slippage_engine.py` (urgency mapping + docstring honesty)
  - `src/degenscope_v2/alerting/venue_links.py` / keyboard builders only if wiring launchpad id for market links (P2)
  - `src/degenscope_v2/core/config.py` + `config/config.yaml` for fill-retry / related typed knobs
  - Focused tests under `tests/`
  - Optional machine-readable spike artifacts under `playground/out/trading_robustness_*` only if a remaining claim is still `unknown-needs-spike`
  - Discrepancy-log entry under `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- **Out of scope:** Flipping coordinator `dry_run`; capital/tradeability redesign; native PumpSwap AMM client; Event Intelligence; ScopeDex enrich pipeline; changing meaning of `tokens.platform` for discovery/alerting product labels; inventing tip ladders for slippage; disabling Jupiter fallback; rewriting ATA cleanup; importing External_Projects packages

## 2) Objective and Business Context

### Incident that triggered this prompt

Operator clicked a **buy amount** on a Telegram alert keyboard (not a Bags platform picker). Callback carries mint + amount only. Token row was ScopeDex discovery (`platform=scopedex`, `source=scopedex_fresh_candidates`). Manual buy resolved venue via `_resolve_manual_route_platform` → `_determine_platform`, which treats anything that is not exactly `pumpfun` (and not migrated) as **Bags**.

Observed chain:

1. Router `PRIMARY_BAGS` → Bags DBC buy with shared optimizer CU default **200_000**.
2. On-chain Bags signature failed: `ComputationalBudgetExceeded` at instruction 4; `computeUnitsConsumed=200000` (logs: `transaction_confirmed_but_failed` with that err).
3. Bags trader returned opaque `confirmation_failed` (status_err logged in `TradingClient.confirm_transaction` but not returned).
4. Jupiter fallback ran with the **same** 500 bps slippage; fresh Jupiter quote was taken, but no same-venue fill-retry / widen.
5. Jupiter signature failed: `Custom(6001)` / logs `0x1771` (Jupiter SlippageToleranceExceeded per Jupiter swap common-errors docs).
6. Operator saw compound `confirmation_failed` only.

### What prior investigation already proved (do not re-derive from scratch)

**Venue / product:**

- Buy keyboard is amount-only; market link Bags vs Pump is UI via `resolve_solana_venue_link`, not trade routing.
- `tokens.platform=scopedex` is the discovery lane written by ScopeDex alert upsert; it is **not** launchpad identity.
- Launchpad identity for ScopeDex lives in lineage evidence (`primary_launchpad_id`, status) and alert payload context; mint suffix inference already exists and is used for **new** manual token bootstrap only.
- Soak probe for the incident mint: suffix = `pumpfun`; `tokens.platform=scopedex`; **no** `scopedex_lineage_decision` row found keyed by that mint in local soak DB — **suffix alone** would have prevented Bags misroute. Treat lineage as optional enrichment; claim-verify any mint→evidence lookup before depending on it.
- Owner amendment (this prompt): when venue cannot be proven after suffix/lineage/migration/direct-lane, route to **Jupiter aggregator** (safest Solana safety net), never Bags-default.

**CU / fees:**

- `TransactionOptimizer.optimize_and_sign` calls `PriorityFeeManager.get_recommendation` **without** `simulated_cu` → `DEFAULT_CU_LIMIT=200_000`.
- `get_cu_limit_from_simulation` already exists; Meteora already simulates before send and fail-closes on sim failure.
- Native curve already floors CU at `native_compute_unit_limit` (400_000) — leave unless claim verification shows a defect.

**Settle / errors:**

- Jupiter router arms already re-query `get_signature_execution_err` / meta.err after confirm.
- Bags buy maps confirm false → `"confirmation_failed"`.
- Bags sell can return `success=False` with `error=None` and still set `sol_received` from quote — must fix to match Jupiter/native honesty.
- `compose_primary_fallback_error` already compounds primary+fallback strings when both fail; the defect is opaque primary/fallback payloads feeding it.

**Slippage / retry:**

- Adaptive slippage is one-shot from `TradeUrgency` before send; manual buys use `TradeUrgency.NORMAL`.
- Live YAML: `aggressive_bps: 2000`, `conservative_bps: 200`. Mapping CRITICAL→CONSERVATIVE and HIGH→AGGRESSIVE inverts `TradeUrgency` docs (CRITICAL should be high/wide fill slippage).
- No post-failure requote/widen loop exists on Bags or Jupiter. External Bags SDK / pump bot refs do **not** implement tip-escalation-on-slippage; Jupiter docs prescribe higher slippage / requote for `6001`.
- Sender retries are transport-only for the same tipped tx; tip-less size recovery already shipped in prompt 28 — preserve.

### Product / architectural goal

Decouple **discovery lane** from **execution venue**, promote Meteora CU simulation and Jupiter/native settle honesty onto Bags/shared optimizer paths, fix urgency→slippage semantics, and add a **bounded** same-venue fill-retry for slippage-class failures — without inventing a second router, tip ladder, or Bags-as-universal-pump path. Jupiter remains: (a) primary for unresolved venue and PumpSwap graduates; (b) last-resort fallback after Bags/curve primaries fail.

## 3) Investigation Findings Matrix

Treat rows as **evidenced hypotheses**. Re-open cited modules and artifacts before coding. If live code disagrees, stop, record discrepancy, and replan that slice.

### Prior work already shipped (do not redo)

| ID | Finding | Evidence | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `TR-PRIOR-01` | PumpSwap buy/sell is Jupiter primary | `TradingRouter._is_pumpswap_route` short-circuit | `router.py`; prompt 27 | Preserve |
| `TR-PRIOR-02` | Curve/Bags → Jupiter last resort when `enable_jupiter_fallback` | Router fallback arms | `router.py`; `config.yaml` | Preserve |
| `TR-PRIOR-03` | Sender size → tip-less RPC recovery | `send_with_sender_size_recovery` | `send_recovery.py`; prompt 28 | Preserve |
| `TR-PRIOR-04` | Native curve backend gated by `curve_backend: native` | `PumpfunTrader` / `curve_native` | config + prompt 28 | Preserve |
| `TR-PRIOR-05` | Bags-aligned status_err settle on confirm path | `TradingClient.confirm_transaction` + `get_signature_execution_err` | `trading_rpc.py` | Reuse; surface err to callers |
| `TR-PRIOR-06` | Compound primary+fallback error helper exists | `compose_primary_fallback_error` | `send_recovery.py` | Feed honest strings into it |

### Venue / routing

| ID | Finding | Evidence | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `TR-VENUE-01` | Manual buy keyboard does not encode platform | `CALLBACK_PREFIX_BUY` + mint:amount | `message_formatter.py` | Do not blame operator “Bags choice” |
| `TR-VENUE-02` | ScopeDex tokens store `platform=scopedex` | Worker alert upsert | `scopedex/worker.py`; soak SQLite | Discovery ≠ venue |
| `TR-VENUE-03` | `_determine_platform` Bags-defaults unknown labels | Only special-cases `pumpfun` | `coordinator.py` | Root misroute |
| `TR-VENUE-04` | Manual resolver only handles pumpfun/bags/meteora then falls through | `_resolve_manual_route_platform` | `trade_executor.py` | Wire shared resolver |
| `TR-VENUE-05` | Suffix inference exists and maps `*pump`→`pumpfun` | `infer_launchpad_from_mint_suffix` | `launchpad_mint_shape.py`; used in `_ensure_manual_buy_token` | Reuse at trade time |
| `TR-VENUE-06` | Aggregator primary path already exists | `route_platform=aggregator` → `_execute_jupiter_*` / `PRIMARY_AGGREGATOR_MANUAL` | `trade_executor.py` else branch; `router.py` | **Unresolved → this path** (owner) |
| `TR-VENUE-07` | Incident mint: suffix pumpfun; no mint-keyed lineage decision in soak DB | Venue spike | `playground/out/trading_robustness_venue_spike/venue_resolution_probe.json` | Suffix sufficient for this class; lineage optional |
| `TR-VENUE-08` | Graduated pump must not use native curve | Router pumpswap short-circuit; launchpad registry pumpswap | `router.py`; `config/launchpads/solana.yaml` | Resolver must emit `pumpfun_pumpswap` when migrated/graduated |

### Settle / error honesty

| ID | Finding | Evidence | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `TR-SETTLE-01` | Confirm returns bool; logs status_err then drops it | `confirm_transaction` | `trading_rpc.py` | Callers must re-query or shared settle helper |
| `TR-SETTLE-02` | Bags buy opaque `confirmation_failed` | execute_buy return | `bags_dbc_trader.py` | Match Jupiter settle strings |
| `TR-SETTLE-03` | Jupiter buy/sell settle re-queries status_err | `_execute_jupiter_*` | `router.py` | Pattern reference |
| `TR-SETTLE-04` | Native curve settle helper exists | `_send_and_settle` | `curve_native.py` | Pattern reference |
| `TR-SETTLE-05` | Bags sell can leave `error=None` and quote `sol_received` on fail | execute_sell return | `bags_dbc_trader.py` | Fail-closed honesty |
| `TR-SETTLE-06` | Incident core.log had real errs; Telegram did not | soak logs | `logs/core.log` vs Telegram | Surface status_err |

### CU / optimizer

| ID | Finding | Evidence | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `TR-CU-01` | Optimizer omits `simulated_cu` | `optimize_and_sign` → `get_recommendation` | `transaction_optimizer.py` | Wire simulation |
| `TR-CU-02` | Default CU 200k | `DEFAULT_CU_LIMIT` | `priority_fee_manager.py` | Cliff for complex Bags/Jupiter |
| `TR-CU-03` | Incident Bags tx consumed exactly 200k then CU exceeded | On-chain meta | Bags sig in spike artifact | Proves default cliff |
| `TR-CU-04` | Meteora simulates then fail-closes before send | `_simulate_and_retry` | `meteora_damm_v2_trader.py` | Pattern reference |
| `TR-CU-05` | `TradingClient.simulate_transaction` + `get_cu_limit_from_simulation` already exist | RPC + fee manager | `trading_rpc.py`; `priority_fee_manager.py` | Reuse; do not invent |

### Slippage / urgency / fill-retry

| ID | Finding | Evidence | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `TR-SLIP-01` | CRITICAL→CONSERVATIVE, HIGH→AGGRESSIVE | `calculate_adaptive_slippage` | `strategies/base.py` | Inverted vs TradeUrgency docs under live YAML |
| `TR-SLIP-02` | Live YAML aggressive 2000 / conservative 200 | `trading.slippage` | `config.yaml` | CRITICAL currently gets 200 bps |
| `TR-SLIP-03` | Engine docstrings disagree with numeric mode roles | AGGRESSIVE/CONSERVATIVE docs | `slippage_engine.py` | Fix docs with mapping |
| `TR-SLIP-04` | Manual buy always NORMAL urgency | `execute_manual_buy` | `trade_executor.py` | Keep unless P2 sell urgency |
| `TR-SLIP-05` | Jupiter fallback reuses caller slippage_bps | `_execute_jupiter_buy_route` | `router.py` | Not a widen |
| `TR-SLIP-06` | Incident Jupiter failed Custom 6001 / 0x1771 | On-chain + Jupiter docs | spike artifact; jup-ag common-errors | SlippageToleranceExceeded |
| `TR-SLIP-07` | No tip-escalation-on-slippage in Bags SDK / live code | Survey of External + live trading | External bags-sdk; priority_fee_manager one-shot tip | Do not invent tip ladders for 6001 |

### Fill-retry / tip

| ID | Finding | Evidence | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `TR-RETRY-01` | Tip recomputed per optimize; incident tips hit minimum floor twice | `tip_at_minimum` logs | soak `logs/trading.log` | No escalation occurred |
| `TR-RETRY-02` | Sender retries same tx on transport errors | `SenderClient.send_via_sender` | `sender.py` | Not fill recovery |
| `TR-RETRY-03` | Jupiter already fresh-quotes at fallback time | `_execute_jupiter_buy_route` get_quote | `router.py` | Venue switch ≠ slippage widen |
| `TR-RETRY-04` | Jupiter docs: raise slippage / dynamicSlippage for 6001 | Official common-errors | External Jupiter docs | Same-venue requote+widen |
| `TR-RETRY-05` | Balance/API retries exist elsewhere (Bags balance, Meteora API) | traders | bags/meteora traders | Do not confuse with fill-retry |

## 4) Spike Reference Matrix

| Change area | Spike required? | Module / artifact | Gate |
| --- | --- | --- | --- |
| Venue misroute + unresolved→Jupiter | **No new spike** (settled) | `playground/out/trading_robustness_venue_spike/venue_resolution_probe.json`; live modules above | Proceed |
| CU default cliff | **No new spike** (on-chain settled) | Incident Bags sig CU=200k; Meteora sim pattern | Proceed |
| Slippage 6001 meaning | **No new spike** | Jupiter docs + incident JUP logs | Proceed |
| Lineage mint→evidence lookup | **Claim-verify only**; spike if lookup API/keying still unknown after reading `SubjectRef`, `list_evidence_for_subject`, lineage `to_evidence_record` | Persistence + lineage modules | If cannot load by mint safely, ship suffix+direct-lane+unresolved→Jupiter without blocking on lineage |
| Optimizer simulate rebuild order | **Claim-verify** Meteora + `simulate_transaction` signatures same day; optional bounded dry sim **without send** only if rebuild order remains ambiguous | `meteora_damm_v2_trader.py`; `trading_rpc.py` | Prefer reuse Meteora order; live send not required |
| Fill-retry tip step for timeout | **Claim-verify** tip clamp math; no live tip ladder spike | `priority_fee_manager.py` | Tip step only for inclusion/timeout class |

**Live trading wallet:** Allowed for optional read-only sim or tiny soak **after** P0 venue fix lands, not as a gate to start coding. Do not spend fees re-proving ComputationalBudgetExceeded or 6001.

## 5) Codebase Anchors (claim-verify before edit)

- `src/degenscope_v2/telegram/trade_executor.py` — `_resolve_manual_route_platform`, manual buy/sell dispatch, aggregator else-branch
- `src/degenscope_v2/trading/coordinator.py` — `_determine_platform`, `_determine_route_family`, `_determine_pumpfun_lifecycle_state`, `_build_context`, `_execute_buy` / `_execute_sell`
- `src/degenscope_v2/trading/router.py` — Bags/curve/aggregator/Jupiter arms, settle blocks, fallback
- `src/degenscope_v2/trading/bags_dbc_trader.py` — buy/sell confirm + TradeResult
- `src/degenscope_v2/trading/transaction_optimizer.py` — optimize_and_sign
- `src/degenscope_v2/trading/priority_fee_manager.py` — DEFAULT_CU_LIMIT, get_cu_limit_from_simulation, tip bounds
- `src/degenscope_v2/trading/jupiter_client.py` — optimize_and_sign account keys
- `src/degenscope_v2/trading/meteora_damm_v2_trader.py` — `_simulate_and_retry` pattern
- `src/degenscope_v2/pumpfun/curve_native.py` — `_send_and_settle` pattern
- `src/degenscope_v2/core/trading_rpc.py` — confirm_transaction, get_signature_execution_err, simulate_transaction
- `src/degenscope_v2/contracts/launchpad_mint_shape.py` — `infer_launchpad_from_mint_suffix`
- `src/degenscope_v2/alerting/venue_links.py` — UI venue links (not trade routing)
- `src/degenscope_v2/trading/strategies/base.py` + `slippage_engine.py` + `core/models.py` TradeUrgency
- `src/degenscope_v2/trading/send_recovery.py` — compose_primary_fallback_error; size recovery
- `src/degenscope_v2/persistence/store.py` — `list_evidence_for_subject`; tokens upsert platform semantics
- `src/degenscope_v2/scopedex/lineage.py` — LineageDecision / evidence_type `scopedex_lineage_decision`
- `config/config.yaml` — trading.routing, jupiter, slippage, priority_fees, pumpfun_trader
- `config/launchpads/solana.yaml` — pumpfun→pumpswap / bags→meteora graduation
- `AGENTS.md` / `CLAUDE.md` — style, spikes-first, gates
- Plan: `.cursor/plans/trading_robustness_upgrade_06cef3e7.plan.md`

## 6) External / docs anchors (reference only)

- Jupiter swap common-errors: `6001` SlippageToleranceExceeded / `0x1771` (increase slippage / requote) — do not treat as tip failure
- Helius Sender + Solana tx size — already owned by prompt 28; do not reopen
- `External_Projects_to_Reference/pumpfun-bonkfun-bot-main` — CU/send reference; **no** Jupiter fallback (do not copy that posture)
- `External_Projects_to_Reference/bags-sdk` — quote/slippageMode normalization; bundle confirm retries ≠ fill-retry
- `docs/knowledge-base/10-trading-and-wallet.md` — overview only; live modules win on conflict

## 7) Scope Contract

### In scope

- Shared execution-venue resolver + wiring for manual and coordinator paths
- Unresolved → Jupiter aggregator primary (owner rule)
- Bags buy/sell settle honesty aligned with Jupiter/native
- Optimizer pre-send CU simulation for Bags/Jupiter shared path
- Urgency→slippage mapping fix + docstring alignment
- Config-gated one same-venue fill-retry for slippage-class errors; optional tip step for inclusion/timeout only
- Jupiter optimizer account_keys passthrough
- Focused tests, discrepancy log, mandatory gates
- P2 items only if low-risk in the same effort: keyboard market link from launchpad id; fail-fast CU classification into fallback messaging; coordinator sell SOL from balance deltas

### Out of scope

- Changing ScopeDex alert `tokens.platform` product semantics
- Disabling or delaying Jupiter last-resort fallback
- Tip ladders for slippage failures
- Native PumpSwap instruction client
- Capital policy / dry_run flips
- Broad rewrite of `confirm_transaction` return type across the whole codebase unless claim verification shows it is the smallest safe reuse (prefer shared settle helper using existing `get_signature_execution_err`)

### Non-goals

- Making Jupiter the on-curve Pump **first** choice when pumpfun_curve resolves correctly (native remains primary there)
- Treating Bags Trade API as the universal pump venue again
- Replacing adaptive slippage engine with a second system

## 8) Behavior Contract

Implement in dependency order. Each change must keep **Pattern reference** as the implementation authority.

### Change 1: Claim-verify venue and settle control flow before coding

- **Current:** Manual/coordinator platform resolution Bags-defaults unknowns; Bags settle opaque; optimizer CU default 200k; CRITICAL slippage inverted under YAML.
- **Required:** Same-day full-function reads of every anchor in §5 implicated by Changes 2–8. Confirm aggregator primary arm still exists. Confirm incident findings still match live code. Only then implement.
- **Pattern reference:** Prompt 28 Mandatory Claim Verification Gate; investigation matrix above.
- **Spike / evidence:** `TR-VENUE-*`, `TR-SETTLE-*`, `TR-CU-*`, `TR-SLIP-*`, venue spike artifact.

### Change 2: Shared execution-venue resolver

- **Current:** `_resolve_manual_route_platform` + `_determine_platform` conflate discovery labels with venues; `scopedex` → Bags.
- **Required:** One shared resolver used by manual buy/sell and coordinator platform determination. Resolution order: (1) `infer_launchpad_from_mint_suffix`; (2) latest lineage `primary_launchpad_id` + graduated/migrated status when a verified load path exists; (3) migration / curve_progress / `is_migrated` from existing context/global state helpers; (4) direct-lane `tokens.platform` only for exact `pumpfun` / `bags` / `meteora`; (5) never treat `scopedex` or unknown discovery labels as Bags/Pump; (6) if still unresolved → `route_platform=aggregator`, `route_family=manual_aggregator` (Jupiter primary). Emit lifecycle/route_family consistent with existing `_determine_route_family` / `_is_pumpswap_route` contracts (on-curve vs pumpswap).
- **Pattern reference:** `_ensure_manual_buy_token` suffix inference; router aggregator and pumpswap arms; launchpad registry graduation rules.
- **Spike / evidence:** `TR-VENUE-01`…`08`; venue spike artifact.

### Change 3: Wire resolver into manual + coordinator paths

- **Current:** Manual reads `token_row["platform"]`; coordinator uses `_determine_platform(launchpad_platform=token platform)`.
- **Required:** Both paths call the shared resolver with mint + available token/context/store inputs. Preserve router dispatch contracts (`bags` / `pumpfun` / `aggregator`). Structured log fields must show resolved `route_platform` / `route_family` / launchpad evidence source (suffix|lineage|direct|unresolved_aggregator).
- **Pattern reference:** Existing `trade_executor` / `coordinator` dispatch branches — replace only the resolution input, not the trader stack.
- **Spike / evidence:** `TR-VENUE-03`, `TR-VENUE-04`, `TR-VENUE-06`.

### Change 4: Settlement / error honesty (Bags + callers)

- **Current:** Bags buy returns `confirmation_failed`; Bags sell can return `error=None` with quote SOL on failure; confirm bool hides status_err.
- **Required:** After send/confirm, Bags buy and sell must surface `transaction_confirmed_but_failed: {status_err|meta.err}` (or equivalent stable string already used by Jupiter settle) when execution failed. On failure: `success=False`, non-null error, do **not** populate fill amounts from quote. Prefer a small shared settle helper mirroring Jupiter router settle / native `_send_and_settle` rather than three divergent copies. Do not regress Token-2022 ATA fill / sell clamp-only-when-live>0 rules.
- **Pattern reference:** `router._execute_jupiter_buy_route` / sell settle blocks; `curve_native._send_and_settle`; `get_signature_execution_err`.
- **Spike / evidence:** `TR-SETTLE-01`…`06`.

### Change 5: Urgency → slippage mapping fix

- **Current:** CRITICAL maps to CONSERVATIVE mode (200 bps under YAML); HIGH maps to AGGRESSIVE (2000 bps). Contradicts `TradeUrgency` docs.
- **Required:** CRITICAL must select the wide-fill bps path used for panic exits (under current YAML that is the 2000/`aggressive_bps` numeric). HIGH must not collapse to 200 bps. NORMAL remains adaptive. Fix `slippage_engine` docstrings so mode names match configured numeric roles (prefer mapping+docs over renaming enums/config keys unless claim verification shows rename is safer).
- **Pattern reference:** `TradeUrgency` docstrings in `core/models.py`; Fortress/Scalping CRITICAL/HIGH decision sites (behavior consumers).
- **Spike / evidence:** `TR-SLIP-01`…`04`.

### Change 6: Pre-send CU simulation on shared TransactionOptimizer path

- **Current:** Bags/Jupiter optimize without simulation → 200k default.
- **Required:** On the shared optimizer path used by Bags and Jupiter: simulate (via existing `TradingClient.simulate_transaction`), feed `units_consumed` into `get_cu_limit_from_simulation`, rebuild with buffered CU + fees/tips. On simulation failure, fail closed before send with an explicit simulation error (Meteora behavior). Preserve Sender tip injection rules and prompt-28 size recovery. Native curve CU floor remains its own path unless verification shows a shared need.
- **Pattern reference:** `MeteoraDammV2Trader._simulate_and_retry`; `PriorityFeeManager.get_cu_limit_from_simulation`; existing optimizer rebuild flow.
- **Spike / evidence:** `TR-CU-01`…`05`.

### Change 7: Bounded same-venue fill-retry + Jupiter account keys

- **Current:** One attempt per venue; Jupiter fallback reuses caller bps; Jupiter optimize may omit pool account keys.
- **Required:**
  - Config-gated (`trading.routing` typed flag; default enabled) **one** same-venue retry after classified slippage / `6001` / `0x1771` / min-out style failures: requote → set slippage to `min(max_bps, max(current, aggressive_bps))` (or equivalent claim-verified clamp) → resend.
  - Do **not** slippage-retry ComputationalBudgetExceeded; after Change 6 that should be rare pre-send; post-send CU errors should honest-fail or proceed to venue fallback without pretending tip/slippage will fix CU.
  - Optional **one** tip step toward `max_tip_lamports` only for confirm-timeout / not-landed inclusion class — never as the response to 6001.
  - After primary (+ its one fill-retry) exhausts, preserve existing Jupiter **venue** fallback for Bags/curve.
  - Pass Jupiter swap template account keys into optimizer (Bags already extracts keys) for fee targeting.
- **Pattern reference:** Jupiter get_quote at attempt time; Bags pool_account_keys extraction; Jupiter docs for 6001; tip clamp in `priority_fee_manager` (not a new tip system).
- **Spike / evidence:** `TR-SLIP-05`…`07`, `TR-RETRY-01`…`05`.

### Change 8: Discrepancy log + optional P2

- **Current:** No discrepancy entry for venue decoupling / CU-sim-on-optimizer / urgency fix / fill-retry.
- **Required:** Add discrepancy-log entry with behavior, config keys, rollback (resolver off→previous Bags-default is **not** acceptable rollback; rollback must restore previous code path explicitly or feature-flag unresolved→aggregator + fill-retry independently). Optional P2: keyboard market link uses launchpad id via `resolve_solana_venue_link`; coordinator sell ledger uses balance deltas when available.
- **Pattern reference:** Discrepancy entries for prompts 27/28 in `03_discrepancy_log.md`.
- **Spike / evidence:** Plan § Config / discrepancy log.

### Change 9: Focused tests and gates

- **Required tests (names flexible; behaviors mandatory):**
  - Resolver: `scopedex` + `*pump` → pumpfun_curve (or pumpswap when migrated); `*bags` → bags; unresolved unknown → aggregator; never Bags-default for `scopedex`
  - Urgency CRITICAL yields wide bps under fixture config matching production aggressive/conservative values
  - Bags sell failure sets error and does not quote-fill sol_received
  - Optimizer uses simulated CU when simulation returns units_consumed
  - Fill-retry widens once on 6001-class failure mock; CU-class does not enter slippage retry
  - Existing settle / sender size / pumpfun native tests remain green
- **Gates:** `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`, focused pytest
- **Pattern reference:** Existing trading/settlement test styles under `tests/`
- **Spike / evidence:** Matrix test rows; Changes 2–7

## 9) Input / Output Contracts

- **Inputs:** mint, chain (Solana for this slice), optional token row platform/source, optional store for lineage/global state, optional TokenContext migration/curve fields, keypair, amount_sol / token amount, slippage_bps, urgency, routing flags (`enable_jupiter_fallback`, new fill-retry flag), priority fee / tip config, Sender flags
- **Outputs:** Resolved `(storage_platform, route_platform, route_family, lifecycle_state)`; `TradeResult` with honest error/signature/confirmed/fill fields; structured logs with resolution source and retry attempt metadata
- **External dependencies:** Bags Trade API (Bags venue), Jupiter swap API (aggregator/fallback), Helius/Solana RPC via `TradingClient`, optional Helius Sender (preserve prompt-28 recovery), pump native program path when pumpfun_curve resolves
- **Config:** Typed Pydantic + YAML; repo-relative paths only; no secrets in logs; discrepancy-log rollback paths

## 10) Implementation Rules

- Cite `AGENTS.md` / `CLAUDE.md`: absolute `degenscope_v2.*` imports, Python 3.12 typing, strict mypy, Black/Ruff 88, structlog stable event names
- Prefer promoting Meteora / Jupiter / native / suffix helpers over new abstractions
- One venue resolver; one settle helper; do not fork a second Jupiter client
- Preserve `asyncio.CancelledError`; do not await network inside SQLite `transactional()` locks
- SQLite remains durable trade authority; Redis non-authority for execution truth
- Do not invent tip ladders for slippage; do not Bags-default unknowns

## 11) Soak / regression checklist (post-implement)

1. Manual buy from a ScopeDex alert on a `*pump` mint resolves `route_platform=pumpfun` (native curve or pumpswap Jupiter as lifecycle dictates) — **not Bags**.
2. Synthetic/unresolvable mint (no suffix, no direct lane) resolves aggregator / Jupiter primary.
3. Forced failed Bags/Jupiter confirm surfaces real status_err text to Telegram / TradeResult.
4. Complex Bags/Jupiter templates no longer systematically die at exactly 200k CU when sim shows higher consumption.
5. Slippage-class failure triggers at most one widen+requote on same venue before venue fallback.
6. PumpSwap graduate path and prompt-28 Sender size recovery remain intact.

## 12) Acceptance Evidence Contract

In completion chat (forensic narrative in chat; machine-readable only under `playground/out/` if a new spike was truly required):

1. Requirement traceability table: every finding id + Changes 1–9 → files → tests → residual gaps
2. Explicit confirmation unresolved venue uses aggregator/Jupiter, never Bags-default
3. Explicit confirmation Bags sell honesty and buy status_err surfacing
4. Explicit confirmation CRITICAL wide slippage under live YAML semantics
5. Explicit confirmation optimizer CU simulation reuse of Meteora/`simulate_transaction`/`get_cu_limit_from_simulation`
6. Explicit confirmation fill-retry is one-shot and not a tip ladder for 6001
7. Commands + results for pytest/mypy/black/ruff
8. Discrepancy-log entry with rollback
9. Final verification summary per `AGENTS.md` task completion gate

## 13) Deliverables

- Shared venue resolver + manual/coordinator wiring (unresolved→Jupiter aggregator)
- Bags settle honesty + shared settle reuse
- Urgency/slippage mapping + docstring fix
- Optimizer CU simulation for Bags/Jupiter path
- Bounded fill-retry + Jupiter account_keys passthrough
- Focused tests + discrepancy log + gate results
- Completion-chat findings traceability

## 14) Out-of-Scope Guardrails

- Do not change ScopeDex discovery `tokens.platform` meaning for alerts
- Do not disable Jupiter fallback “to force native/Bags”
- Do not reintroduce Bags as universal pump primary
- Do not treat investigation line numbers as permanent anchors — re-read whole functions
- Do not ritual-spike CU/6001 when on-chain + docs already settle the claim

## 15) Mandatory Claim Verification Gate (read before any `src/` write)

Before writing a single line of production code, the coding agent **must**:

1. Re-open and grep-verify every module, function, config key, route label, log event name, and test name cited in this prompt against the **live tree** (same day). Prefer full-function reads over trusting any line numbers in prior chat, the plan file, or this prompt.
2. Confirm `_determine_platform` / `_resolve_manual_route_platform` still Bags-default unknowns, and that the aggregator else-branch / `PRIMARY_AGGREGATOR_MANUAL` path still exists for unresolved→Jupiter.
3. Confirm `infer_launchpad_from_mint_suffix` still returns `pumpfun` for `*pump` and is still used by `_ensure_manual_buy_token` but **not** by current trade routing.
4. Confirm Bags buy still returns `"confirmation_failed"` and Bags sell failure honesty still matches `TR-SETTLE-05` (or update the finding if live code already changed).
5. Confirm Jupiter settle still re-queries `get_signature_execution_err`, and native `_send_and_settle` remains the sell-honesty reference.
6. Confirm `TransactionOptimizer` still omits `simulated_cu`, and Meteora `_simulate_and_retry` + `simulate_transaction` + `get_cu_limit_from_simulation` remain the CU pattern to promote.
7. Confirm CRITICAL→CONSERVATIVE / HIGH→AGGRESSIVE mapping and live YAML aggressive/conservative bps still invert `TradeUrgency` docs — if already fixed, do not regress.
8. Confirm there is still no same-venue slippage fill-retry loop; do not invent tip escalation for `6001`.
9. Confirm prompt-27/28 postures still hold: PumpSwap Jupiter primary; curve/Bags Jupiter last resort; Sender size tip-less recovery; native curve backend flag.
10. For lineage enrichment: claim-verify how `subject_ref_key` is built and whether `list_evidence_for_subject` can be used for a mint at trade time. If not safely available, ship suffix + direct-lane + unresolved→aggregator without blocking on lineage, and record the gap.
11. Flag any discrepancy, rename, or architectural uncertainty in the completion chat **before** editing. If a claim cannot be verified, stop and ask — do not invent a second router, Bags-default unknowns, tip ladders for slippage, or weaken settle honesty.
12. After the diff, re-read this scope contract and refuse creep into capital policy, dry_run defaults, EI, ScopeDex enrich, or unrelated trader rewrites.

This verification layer exists to catch stale incident notes and “quick Bags default” / “always bump tip” shortcuts before they become trading regressions.

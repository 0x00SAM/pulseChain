# Pons V2 Migration — Task Prompt

## Context and motivation

Pons founder has deprecated V1: no new V1 launches are allowed; only existing V1 tokens remain tradeable. V2 is the production protocol going forward. DegenScope's Pons lane must migrate to target V2 exclusively for new launch discovery and sniping. There are no open V1 positions, so V1 code paths can be fully deprecated — no need to retain V1 exit logic.

**Founder's statement (verbatim excerpt):** *"V1 tokens can still be traded of course — just no new launches allowed. V2 is an enhancement to V1 given the community alignment here and better CTO features and some other protections + rewards system. Technically speaking V2 offers more customizable configs etc. So using V2 over V1 is an upgrade to begin with."*

---

## V1 → V2 Protocol Delta Summary

Understanding the delta is the foundation of this migration. Every module change flows from these differences.

### Trading model

| Aspect | V1 (current DegenScope) | V2 (target) |
|---|---|---|
| **Launch mechanism** | Token + Uniswap V3 pool created atomically in one tx | Token + **bonding curve** created; Uniswap V4 pool created only at **graduation** |
| **Pre-graduation trading** | Direct Uniswap V3 `exactInputSingle` via SwapRouter | Direct calls to **curve contract**: `curve.buy(quoteIn, minTokensOut, recipient)` / `curve.sell(tokensIn, minQuoteOut, recipient)` |
| **Post-graduation trading** | Same V3 pool continues | Uniswap **V4** pool with **meme hook** (`0xE5e702641Ea86F4ae6cC3cDaeD2B886f976Be044`) for fee distribution |
| **Graduation trigger** | 4.2 WETH paired in pool | Curve sellable tokens reach zero (bonding curve bought out); graduation can auto-complete in the buy tx or be pushed via `createGraduatedPool(token)` |
| **Snipe protection** | L1-block `restrictionsEndBlock` — first 2 L1 blocks creator-only, per-wallet caps | **Exponential decay snipe tax**: starts at 99% BPS, decays to ~25% at 1s, ~3% at 2s, 0% at 5s. Applies only to buys. Sells never taxed. Creator + fee recipient + exemption list auto-exempt |
| **Pool type** | Uniswap V3 (full range, 1% fee tier) | Uniswap V4 (full range, zero pool fee — hook charges fee instead) |
| **Quote asset** | Always WETH | ETH (native, zero-address) default; **custom pairs** possible against approved ERC-20s. We only trade ETH pairs |
| **Pricing / quoting** | Standard Uniswap V3 `quoter` or slot0-based | No on-chain quote function — must compute from `getReserves()`, `feeBps()`, `creatorTaxBps()`, `currentSnipeTaxBps(recipient)` using constant-product math with fee deductions |

### Contract addresses

| Contract | V1 address | V2 address |
|---|---|---|
| **Factory** | `0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB` | `0x7eD598BcEf8bd9Edd8C97A195C6d13f40801EC7e` |
| **Meme Hook** | N/A | `0xE5e702641Ea86F4ae6cC3cDaeD2B886f976Be044` |
| **Fee Escrow** | N/A | `0xd3AFEB2a57f70eF218Aa82451c51B2fb0416Ac9e` |
| **Buyback Vault** | N/A | `0x42df2a798f82289E177311362e8f5ccC45c1219c` |
| **Launch Locker** | N/A | `0x267444D099b10fB5Ed7c3Cc7B7c767AdcA574952` |
| **Launch & Buy Router** | N/A | `0xe33E9E479dF8802cb0866d5d05258bEc4cF62948` |
| **Launch Deployer** | N/A | `0x3711ceA4feaDE896C913C68F01Eda97Cb06D1A42` |
| **Graduation Executor** | N/A | `0xC7819B64A1dAECD7eC19856d026cb14EfBd89046` |
| **Graduation Guard** | N/A | `0xf5695117b99B6f6401e67d4195BD653628176C6C` |
| **Sniper Vault** | `0x738A0F600df4A767F9DC92e83EC1b13c409a3648` | **Does not exist yet** — this task is the start of V2 work. A new V2-compatible vault wrapping curve buys should be designed and deployed (see vault section below) |
| **WETH** | `0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73` | Same (chain constant) |

### Event schema change

**V1 `TokenLaunched`** (topic0 `0xdb51ea9a…`):
- indexed: `token`, `deployer`, `dexFactory`
- data: `pairToken`, `pool`, `dexId`, `launchConfigId`, `positionId`, `restrictionsEndBlock`, `initialBuyAmount`

**V2 `TokenLaunched`** (topic0 — **must be derived from V2 ABI**):
- indexed: `token`, `curve`, `deployer`
- data: `pairToken`, `launchConfigId`, `graduationThreshold`
- **Key difference**: V2 emits `curve` (not `pool`) because pool doesn't exist yet. No `restrictionsEndBlock` — replaced by snipe tax decay. No `initialBuyAmount` directly — creator buy happens via the `LaunchAndBuy` router or separately

### Snipe tax impact on our timing strategy

> [!IMPORTANT]
> **This is the most critical strategic change.** V1 required racing to buy within L1 block restrictions (~seconds). V2's snipe tax creates a **deliberate ~5 second window** where buying is unprofitable:
> - 0s: 99% tax (buying costs 99x more than you get)
> - 1s: ~25% tax  
> - 2s: ~3% tax
> - 3-5s: decays to 0%
>
> **Net effect for us**: We gain ~5 additional seconds for quality checks before buying. The current `deployer_provenance_timeout_s: 7.0` and launch filter pipeline can now run more thoroughly because there is zero benefit to buying in the first 2 seconds.

### V2 Sniper Vault — must be designed and deployed

> [!IMPORTANT]  
> **No V2 sniper vault exists — this is the start of V2 work.** V1 uses `PonsSniperVault` contract (`snipe()` / `dump()` calldata). V2 bonding curve trading is direct `curve.buy()` / `curve.sell()`. The recommended approach is to **design and deploy a new V2-compatible sniper vault** that wraps curve buy/sell operations, preserving the existing custody and risk model:
> - Vault holds WETH/ETH and executes curve buys on behalf of the EOA
> - Vault holds acquired tokens and executes curve sells (pre-graduation) or V4 swaps (post-graduation)
> - Vault enforces per-snipe and per-block spend caps (mirroring V1 `setLimits`)
> - Vault owner controls fund withdrawal (same security model as V1)
>
> The spike must determine the exact vault contract interface, considering V2's curve `buy(quoteIn, minTokensOut, recipient)` / `sell(tokensIn, minQuoteOut, recipient)` signatures and the need for token approvals on the sell side. The `LaunchAndBuy` router (`0xe33E9E479dF8802cb0866d5d05258bEc4cF62948`) is also worth evaluating as a component, though it is designed for creators, not snipers.

---

## Resources

All necessary reference material is already local:

| Resource | Path | Purpose |
|---|---|---|
| V2 official docs | [Pons_v2_docs.md](file:///home/sam-g/CODING/2025/DegenScope/Resources/Pons_v2_docs.md) | Complete V2 protocol documentation (bonding curve, graduation, quoting, events, contract addresses, fee model, snipe protection) |
| V2 contract source | [ponsfamily-main/contractsV2/](file:///home/sam-g/CODING/2025/DegenScope/External_Projects_to_Reference/ponsfamily-main/contractsV2) | Solidity source for V2 contracts |
| V1 contract source | [ponsfamily-main/contractsV1/](file:///home/sam-g/CODING/2025/DegenScope/External_Projects_to_Reference/ponsfamily-main/contractsV1) | V1 contracts for comparison |
| V1 factory ABI | [ponsfamily-main/abi.json](file:///home/sam-g/CODING/2025/DegenScope/External_Projects_to_Reference/ponsfamily-main/abi.json) | V1 ABI (includes `TokenLaunched` event) |
| Protocol knowledge (V1) | [PONS_PROTOCOL_KNOWLEDGE.md](file:///home/sam-g/CODING/2025/DegenScope/PONS_PROTOCOL_KNOWLEDGE.md) | Current V1 protocol synthesis |
| Operator runbook | [13-pons-operator-runbook.md](file:///home/sam-g/CODING/2025/DegenScope/docs/knowledge-base/13-pons-operator-runbook.md) | Force sell, gas forensics, manual vs vault trading |

---

## Modules requiring changes

### Core protocol layer (`src/degenscope_v2/pons/`)

| File | Change scope |
|---|---|
| [constants.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/pons/constants.py) | Add V2 factory address, V2 `TokenLaunched` topic0, V2 curve ABI selectors/types, meme hook address. Deprecate (retain) V1 factory constant. Remove V1 sniper vault selectors if vault model changes |
| [protocol.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/pons/protocol.py) | New `decode_v2_token_launched_log()` for V2 event schema. New `LaunchedTokenEventV2` dataclass (adds `curve` field, removes `pool`/`restrictionsEndBlock`/`positionId`). Add curve quote functions (`quote_buy`, `quote_sell`) implementing the constant-product + fee math from V2 docs. Add `encode_curve_buy()` / `encode_curve_sell()` |
| [eth_calls.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/pons/eth_calls.py) | Add curve state reads: `getReserves()`, `sellableTokens()`, `feeBps()`, `creatorTaxBps()`, `currentSnipeTaxBps(address)`, `readyToGraduate()`, `graduated()`. Add factory `getLaunchedToken(address)` for phase check |
| [models.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/pons/models.py) | Add V2-specific launch data model fields (curve address, graduation phase enum, snipe tax state) |
| [launch_filter.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/pons/launch_filter.py) | Adjust timing assumptions — the snipe tax gives us ~5s extra for provenance checks. Consider whether `deployer_provenance_timeout_s` can be increased. Remove/adapt any V1 `restrictionsEndBlock`-dependent logic |
| [creator_supply_gate.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/pons/creator_supply_gate.py) | V2 has no creator initial buy in the `TokenLaunched` event. Must read creator token balance from the curve or event separately. May use `LaunchAndBuy` event data instead |

### Listener (`src/degenscope_v2/monitoring/`)

| File | Change scope |
|---|---|
| [pons_listener.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/monitoring/pons_listener.py) | Change factory subscription from V1 factory to V2 factory (`0x7eD598BcEf8bd9Edd8C97A195C6d13f40801EC7e`). Update topic0 filter to V2 `TokenLaunched`. Update `_handle_log` to use V2 event decoder. Update `PonsLaunchNotification` to carry `curve` instead of `pool` |

### Trading (`src/degenscope_v2/trading/`)

| File | Change scope |
|---|---|
| [pons_vault_trader.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/trading/pons_vault_trader.py) | **Major rewrite.** Replace vault `snipe()` encoding with curve `buy()`. Replace `_wait_vault_unlocked_l1_tick` with snipe-tax-aware delay (wait ~2-3s for tax to drop below configurable threshold). Replace vault `dump()` with curve `sell()` or post-graduation Uniswap V4 swap. Token approval may be needed for sells |
| [pons_dump_watch.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/trading/pons_dump_watch.py) | Adapt creator exit monitoring from V3 pool events to V2 curve events (`CurveSell` by creator address). Post-graduation, watch V4 pool Swap events |
| [pons_exit_price_feed.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/trading/pons_exit_price_feed.py) | Replace V3 slot0 price reading with curve `getReserves()` price computation pre-graduation, or V4 slot0 post-graduation |
| [pons_post_fill.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/trading/pons_post_fill.py) | Adapt fill parsing to V2 `CurveBuy` event instead of Uniswap V3 Swap event |
| [pons_strategy.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/trading/pons_strategy.py) | Adjust tier/stake logic if V2 changes capital requirements. Consider snipe tax in expected return calculation |
| [pons_manual_trader.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/trading/pons_manual_trader.py) | Replace SwapRouter `exactInputSingle` with curve `buy()`/`sell()`. Post-graduation, route to V4 |
| [pons_bundle_profiler.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/trading/pons_bundle_profiler.py) | Adapt to V2 curve buy events for bundle/cluster detection |
| [pons_creator_exit_watcher.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/trading/pons_creator_exit_watcher.py) | Watch `CurveSell` events by creator instead of V3 Transfer/Approval patterns |
| [pons_metrics.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/trading/pons_metrics.py) | Add snipe tax paid, curve phase, graduation progress to metrics |

### Configuration

| File | Change scope |
|---|---|
| [config/pons/pons.yaml](file:///home/sam-g/CODING/2025/DegenScope/config/pons/pons.yaml) | Add V2 factory address. Add `snipe_tax` section (target delay, max acceptable tax BPS). Add `curve` section for buy/sell gas estimates. Update `vault` section or replace with direct-trade config. Add graduation threshold. Mark V1-specific fields as deprecated |
| [bots/pons-sniper.yaml](file:///home/sam-g/CODING/2025/DegenScope/bots/pons-sniper.yaml) | Mirror V2 config changes. Update vault address or remove if direct trading |
| [core/config.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/core/config.py) | Add Pydantic models for V2 config sections. Deprecate V1-only fields with validators |

### Alerting

| File | Change scope |
|---|---|
| [alerting/pons_message_formatter.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/alerting/pons_message_formatter.py) | Update alert format: show curve progress instead of pool WETH progress, show snipe tax status, show graduation threshold |

### Persistence

| File | Change scope |
|---|---|
| [persistence/models.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/persistence/models.py) | Add V2-specific fields to event payloads (curve address, graduation phase) |
| [persistence/pons_exit_repository.py](file:///home/sam-g/CODING/2025/DegenScope/src/degenscope_v2/persistence/pons_exit_repository.py) | Adapt if exit tracking needs curve vs pool distinction |

---

## Phased implementation plan

### Phase 0: Spike — V2 contract investigation (MUST complete before any src/ changes)

> [!CAUTION]
> Do not write production code until these are resolved.

1. **Derive V2 `TokenLaunched` topic0** from the V2 factory ABI/source at `External_Projects_to_Reference/ponsfamily-main/contractsV2/`. Confirm indexed vs non-indexed fields match the V2 docs
2. **Design V2 sniper vault contract**: No V2 vault exists. Design a vault that wraps `curve.buy()` / `curve.sell()` with spend caps, token approval management, and owner-controlled withdrawal. Reference V1 vault interface (`snipe()` / `dump()`) for the operational model but adapt to V2 curve signatures
3. **Confirm snipe tax math**: Read-call against a live V2 curve to verify `currentSnipeTaxBps()` decay matches the documented 99%→0% over 5 seconds. Record actual values at t=0,1,2,3,4,5 seconds
4. **Confirm `TokenLaunched` event schema from V2 factory**: Compare V2 docs event `TokenLaunched(token indexed, curve indexed, deployer indexed, pairToken, launchConfigId, graduationThreshold)` against the deployed V2 factory bytecode/ABI
5. **Determine gas costs**: Estimate gas for `curve.buy()` and `curve.sell()` calls on Robinhood Chain. Compare to current `buy_gas: 350000` for vault snipe

Put spike artifacts under `playground/out/pons_v2_migration/`.

### Phase 1: Protocol constants and types

- Add V2 constants to `pons/constants.py` (new factory, topic0, curve selectors, hook address)
- Add V2 event/data types to `pons/protocol.py` (decoder, data classes)
- Add curve math functions (quote buy/sell with fee, tax, snipe tax deductions)
- Add V2 curve state read helpers to `pons/eth_calls.py`
- Gate: `poetry run mypy src/`, `poetry run ruff check src/`

### Phase 2: Listener migration

- Update `pons_listener.py` to subscribe to V2 factory
- Update event decoding pipeline for V2 `TokenLaunched`
- Keep V1 factory constant available but stop subscribing to it
- Test with live WSS connection to verify V2 event receipt

### Phase 3: Trading engine migration

- Replace vault snipe with curve buy (or new vault wrapper)
- Implement snipe-tax-aware buy timing:
  - After event receipt, **wait configurable delay** (default ~2-3s) for tax to decay below threshold
  - Use the gained time for extended quality checks (provenance, socials, fingerprint)
  - Read `currentSnipeTaxBps(our_recipient)` before buying to verify tax is acceptable
- Replace vault dump with curve sell (pre-graduation) or V4 swap (post-graduation)
- Token approval handling for sells (curve needs `token.approve(curve, amount)`)

### Phase 4: Exit engine and dump-watch

- Adapt dump-watch to monitor V2 curve events (`CurveSell` by creator/insiders)
- Adapt exit price feed to use curve reserves pre-graduation
- Handle graduation transition: detect phase change, switch price feed source

### Phase 5: Configuration, alerting, and deprecation

- Add V2 config sections to `pons.yaml` and Pydantic models
- Update Telegram alert formatting for V2 launch data
- Mark V1-specific code with `# DEPRECATED: V1 only — retained for residual position exits`
- Update `PONS_PROTOCOL_KNOWLEDGE.md` with V2 protocol details

---

## Open questions for the implementer

1. **V2 vault contract design**: The vault must wrap curve `buy(quoteIn, minTokensOut, recipient)` / `sell(tokensIn, minQuoteOut, recipient)`. Key design questions: Should the vault hold WETH and send as `msg.value` for native-quote buys? Should the vault pre-approve each curve for token sells, or approve-on-demand? What spend cap granularity (per-snipe, per-block, per-hour)?

2. **Optimal buy delay**: The snipe tax decay suggests waiting ~2-3 seconds is optimal (tax drops from 99% to ~3%). But what's the actual expected competition? If other bots also wait 2s, the FCFS sequencer ordering means latency at t=2s matters. Spike should time how quickly tax drops and what the empirical best entry time is.

3. **Post-graduation sell path**: After a token graduates to V4, how do we sell? The curve rejects sells once `readyToGraduate()` is true. We need a V4 swap router path. What router contract handles V4 swaps on Robinhood Chain?

4. **V2 curve address per launch**: Each V2 launch gets its own curve contract. The curve address comes from the `TokenLaunched` event. Do we need to approve each curve for sells, or is there a blanket approval pattern?

---

## Verification gates

1. `poetry run mypy src/` — zero errors
2. `poetry run ruff check src/` — zero errors  
3. `poetry run black src/ --check` — passes
4. WSS listener connects to V2 factory and receives/decodes live V2 `TokenLaunched` events
5. Curve quote math matches on-chain `getReserves()` + manual verification
6. Snipe tax decay timing confirmed against live curve
7. Buy tx lands on curve with acceptable tax rate (dry-run first, then live with minimum capital)
8. Sell tx succeeds against curve (pre-graduation) and V4 pool (post-graduation)
9. V1 code paths fully deprecated with no runtime references from V2 hot path

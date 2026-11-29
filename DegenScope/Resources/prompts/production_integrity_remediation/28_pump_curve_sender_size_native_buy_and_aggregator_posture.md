# TASK TITLE: Pump Curve Send Integrity — Sender Size Fallback, Native Curve Buy, Aggregator Posture (Tiers A–C)

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_28`
- **Task Type:** `implementation` (docs/ref-first; Tier A uses repo-verified send seams; Tier B requires a bounded native-curve spike before production promotion)
- **Priority:** P0 (manual Pump on-curve BUY hard-fail; operator-visible Sender size rejection after primary on-chain fail)
- **Incident reference:** Manual BUY mint `H2GNktcKoi3KTMcyGiR643MoKvVX2jEWsyXrLBxvpump`; Trade ID `01kxnm0rewq55b6a8jx0q573wy`; operator Telegram error shape `aggregator_sender_failed: rpc_error_-32602: … base64 encoded too large` (confirm exact operator string against live `trade_executor` / callback escalation); approximately `2026-07-16` local soak window in `logs/trading.log` / `logs/core.log` / `logs/errors.log`
- **Depends on (already landed — do not re-implement):**
  - Bags-aligned settle + Token-2022 sizing (`Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` entry `2026-07-15 — Bags-aligned settle + Token-2022 sizing`; evidence `playground/out/trade_settle_token2022/`; tests `tests/test_trade_settlement_integrity.py`)
  - Jupiter Solana fallback wiring + PumpSwap Jupiter primary (`production_integrity_remediation_27`; discrepancy entry `2026-07-15 — PumpSwap Jupiter primary + Solana Jupiter fallback wiring`)
- **Sibling / downstream:** Optional later retirement of Bags Trade API as the sole `pumpfun_curve` primary after Tier B soak; native PumpSwap instruction backend remains out of this prompt (Jupiter primary for `pumpfun_pumpswap` already owns that lane)
- **Finding coverage:** `TX-SEND-01` … `TX-SEND-10`, `TX-CURVE-01` … `TX-CURVE-08`, `TX-ROUTE-01` … `TX-ROUTE-06`, `TX-PRIOR-01` … `TX-PRIOR-04` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  1. **Tier A:** Oversized tipped Sender transactions never terminal-fail when a tip-less priority-fee RPC send of the same swap intent can still be attempted; size/base64/-32602 class errors are non-retriable on Sender and trigger an explicit no-tip RPC path.
  2. **Tier B:** On-curve Pump buys/sells prefer a compact native pump.fun instruction path aligned with `pump-public-docs` + `pumpfun-bonkfun-bot-main` (not Bags Trade API as the long-term primary), with Token-2022-aware ATA, Bags-aligned confirm settle, and a config rollback to today’s Bags curve backend.
  3. **Tier C:** Jupiter remains the **mandatory last-resort safety net for all Solana buys/sells** (curve, Bags, PumpSwap, residual aggregator) when venue primaries fail and `enable_jupiter_fallback` is true. Improving the curve primary (Tier B) must not remove, gate-off, or discourage that fallback. Sender tip is acceleration on the Jupiter path, not a reason to skip Jupiter. Primary vs fallback errors remain visible when both fail.
- **Allowed production change:**
  - `src/degenscope_v2/trading/sender.py`
  - `src/degenscope_v2/trading/transaction_optimizer.py` (only if a shared size/tip rebuild helper belongs here; prefer reuse over new stack)
  - `src/degenscope_v2/trading/router.py` (`_execute_jupiter_buy_route` / `_execute_jupiter_sell_route` send arms)
  - `src/degenscope_v2/trading/bags_dbc_trader.py` (Sender send arm parity for Bags buys; do not regress Token-2022 sizing / buy-fill)
  - `src/degenscope_v2/trading/jupiter_client.py` (only if optimize/sign tip flag plumbing must change for rebuild)
  - `src/degenscope_v2/pumpfun/trader.py` (curve backend selection after Tier B gate)
  - New bounded native curve execution module under `src/degenscope_v2/pumpfun/` or `src/degenscope_v2/trading/` **only after** claim verification proves the best home (prefer co-location with existing Pump lifecycle types)
  - `src/degenscope_v2/core/config.py` + `config/config.yaml` for typed rollback / CU / sender-size knobs
  - Focused tests under `tests/` (extend `test_trade_settlement_integrity.py`, `tests/monitoring/test_pumpfun_lifecycle_and_trader.py`, and/or new focused sender-size tests)
  - Spike modules under `playground/tests/` and machine-readable artifacts under `playground/out/` for **Tier B only** (and optional Tier A size measurement if claim verification demands it)
  - Discrepancy-log entry under `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- **Out of scope:** Enabling trading / flipping coordinator `dry_run`; capital policy / tradeability redesign; native PumpSwap AMM client; Event Intelligence; ScopeDex; SQLite schema; Helius API key changes; rewriting settle/Token-2022 sizing already shipped; inventing a second Jupiter client

## 2) Objective and Business Context

### Incident that triggered this prompt

Operator manual BUY on an on-curve Pump mint (`route_family=pumpfun_curve`) failed end-to-end:

1. Router chose `PRIMARY_PUMPFUN` for curve → `PumpfunTrader.execute_buy` → **`BagsDbcTrader.execute_buy`** (Bags Trade API template) with Sender tip when configured.
2. Primary send reported success then **confirm failed** with on-chain execution error consistent with `ProgramFailedToComplete` (instruction index observed in soak logs — re-verify against live logs; classic out-of-CU signature).
3. With `trading.routing.enable_jupiter_fallback: true`, router entered Jupiter fallback (`triggering_jupiter_fallback`).
4. Jupiter path used `trading.jupiter.use_sender_for_fallback: true` → `TransactionOptimizer.optimize_and_sign(..., use_sender=True)` inserts tip → `SenderClient.send_via_sender`.
5. Helius Sender returned JSON-RPC failure whose message includes **base64 encoded too large** / `-32602`. Router **returned failure immediately** without attempting `TradingClient.send_transaction` (the tip-less branch already exists when Sender is disabled).
6. Persisted `trades_taken` row for the trade id carried `status=failed` and null signature for the **final** failure; primary failed signature may exist on-chain as Fail (fees/tip possible, no fill) and is easy to miss on Solscan next to unrelated successful swaps.

### What prior investigation already proved (do not re-derive from scratch)

**Settle / Token-2022 (promoted — consume only):**

- `getSignatureStatuses.err` distinguishes Ok vs Custom 6024; meta lag must not fail-closed when status err is null (`playground/out/trade_settle_token2022/signature_status_vs_meta.json`).
- Pump create_v2 inventory is Token-2022 ATA; classic Tokenkeg ATA miss is expected (`mint_token_program_ata.json`).
- Buy fill must prefer tx delta / live ATA over bare quote for `entry_tokens`; sell clamp only when live balance > 0.

**Routing (already in tree after prompt 27):**

- `TradingRouter` short-circuits `pumpfun_pumpswap` buy/sell to Jupiter primary (skip Meteora DAMM alias).
- `pumpfun_curve` still uses `PumpfunTrader` → Bags as primary, then Jupiter fallback when `enable_jupiter_fallback` is true.
- Manual Bags / curve sell prefer router when present.

**Send / size / refs (docs + External_Projects — binding for this prompt):**

- Solana hard limit ~1232 raw bytes / ~1644 base64; Helius Sender does **not** raise that limit and **requires** tip + priority fee in the same transaction.
- `pumpfun-bonkfun-bot-main` production path is **native bonding-curve instructions** + compute budget + priority fee + normal RPC send — **no Jupiter**, no Helius Sender tip-in-tx.
- `pump-public-docs` official buy/sell path is `buy_v2` / `sell_v2` (Token-2022 / create_v2 era); FAQ recommends static CU ~`100_000`; Rust examples also show `400_000`.
- `bags-sdk` mitigates size with server v0 + LUTs and tip/bundle patterns that are **not** identical to Helius Sender tip-in-same-tx.
- DegenScope has **no** production native pump buy/sell instruction builder today; `pumpfun/parser.py` only recognizes `buy_v2` / create_v2 log shapes for monitoring.

### Product / architectural goal

Stop operator-visible terminal failures that are **send-envelope** failures (oversized tipped Sender tx) while preserving Bags-aligned settle truth. Separately, improve the on-curve **primary** (native pump ix after spike) so Bags Trade API is not the long-term curve primary — but **Jupiter stays the owner-mandated last-resort aggregator for every Solana trade**, including on-curve, exactly as prompt 27 established for shared fallback wiring. Bonkfun’s lack of Jupiter is reference-only for how to build a compact native primary; it is **not** permission to drop DegenScope’s Jupiter safety net.

## 3) Investigation Findings Matrix

Treat rows as **evidenced hypotheses**. Re-open cited modules and artifacts before coding. If live code disagrees, stop, record discrepancy, and replan that slice.

### Prior work already shipped (do not redo)

| ID | Finding | Evidence | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `TX-PRIOR-01` | Status-err settle is Bags-aligned; meta missing after null status err is success | `TradingClient.confirm_transaction` + `get_signature_execution_err` | `src/degenscope_v2/core/trading_rpc.py`; `playground/out/trade_settle_token2022/signature_status_vs_meta.json`; discrepancy log 2026-07-15 settle entry | Keep; Tier A/B must call the same confirm path |
| `TX-PRIOR-02` | Token-2022-first mint balance / ATA for Pump create_v2 | `BagsDbcTrader.get_token_balance_for_mint` (+ mint-owner probe) | `bags_dbc_trader.py`; `mint_token_program_ata.json` | Native curve must reuse this ownership model, not classic-only ATA |
| `TX-PRIOR-03` | Sell clamp-to-zero on RPC lag caused false `*_no_tokens` | Soak after settle; clamp only when live > 0 | discrepancy log settle entry; router/trade_executor clamp sites | Do not reintroduce clamp-on-zero |
| `TX-PRIOR-04` | PumpSwap buy/sell is Jupiter primary in router | `TradingRouter.execute_buy` / `execute_sell` `_is_pumpswap_route` short-circuit | `router.py`; discrepancy log prompt-27 entry | Tier C must preserve this; not Meteora-first |

### Tier A — Sender size / tip envelope

| ID | Finding | Evidence | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `TX-SEND-01` | Jupiter fallback hard-fails when Sender rejects the tipped tx | Router buy/sell: if `use_sender_for_fallback` and `sender_client`, `send_via_sender` failure returns `*_sender_failed` without RPC | `router.py` `_execute_jupiter_buy_route` / `_execute_jupiter_sell_route` | Must add tip-less RPC recovery for size class |
| `TX-SEND-02` | Bags buy Sender path likewise fail-closes on Sender error | `BagsDbcTrader.execute_buy` Sender branch returns `sender_failed: …` | `bags_dbc_trader.py` | Same recovery for Bags tipped buys |
| `TX-SEND-03` | Tip-less RPC send path already exists | Jupiter route else: `trading_client.send_transaction(signed_tx)`; Bags else same | `router.py`; `bags_dbc_trader.py` | Reuse; do not invent a third submitter |
| `TX-SEND-04` | Tip is injected only when `use_sender=True` in optimizer | `TransactionOptimizer.optimize_and_sign` adds tip transfer when `use_sender` | `transaction_optimizer.py` | Size recovery must rebuild with `use_sender=False` (priority fee only) |
| `TX-SEND-05` | Helius Sender requires tip + priority fee; Solana size limit unchanged | `SenderClient.send_via_sender` docstring; Helius Sender docs; Solana tx structure docs | `sender.py`; external docs | Cannot “Sender without tip”; oversized tip+swap must leave Sender |
| `TX-SEND-06` | Sender serializes full `bytes(tx)` to base64 before POST | `SenderClient._send_once` | `sender.py` | Preflight size check can use raw byte length before POST |
| `TX-SEND-07` | Size / `-32602` / base64-too-large is not classified non-retriable today | `_is_retriable_error` markers omit size/base64/-32602 | `sender.py` | Retries waste latency; classify deterministic |
| `TX-SEND-08` | Incident operator error was Jupiter Sender rejection after curve primary fail | Trade `01kxnm0rewq55b6a8jx0q573wy`; mint `H2GN…pump` | soak logs; Telegram | Tier A would have given the fallback a second send chance |
| `TX-SEND-09` | Jupiter never appeared on Solscan for the failed fallback | Sender rejected before broadcast | investigation narrative | Null signature on final failure is expected for pure Sender reject |
| `TX-SEND-10` | Meteora local swap builds with `use_sender=False` priority-fee path | `MeteoraDammV2Trader` fee recommendation `use_sender=False` | `meteora_damm_v2_trader.py` | Pattern for tip-less rebuild/send |

### Tier B — On-curve primary architecture

| ID | Finding | Evidence | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `TX-CURVE-01` | Curve buys go through Bags Trade API, not native pump ix | `PumpfunTrader.execute_buy` curve arm → `bags_trader.execute_buy` | `pumpfun/trader.py` | Long-term mismatch vs bonkfun / pump-public-docs |
| `TX-CURVE-02` | Primary fail mode was confirm/execution fail (`ProgramFailedToComplete`), not Sender size | Soak confirm path after Bags send | logs for trade id above | Tier A alone does not fix CU/wrong-weight primary |
| `TX-CURVE-03` | No production native pump buy/sell builder in `degenscope_v2` | Grep: builders only in External_Projects; parser log matchers only | `pumpfun/parser.py` discriminators; absence under `trading/` | Tier B is a new seam — spike before promote |
| `TX-CURVE-04` | bonkfun production uses native curve + CU + priority fee + RPC | `platforms/pumpfun/instruction_builder.py`; `core/client.py` `build_and_send_transaction` | `External_Projects_to_Reference/pumpfun-bonkfun-bot-main` | Reference pattern for build/send/confirm — not package import |
| `TX-CURVE-05` | Official docs require `buy_v2` / `sell_v2` account sets for modern tokens | `pump-public-docs/docs/instructions/BUY.md` / `SELL.md` | `External_Projects_to_Reference/pump-public-docs` | Do not ship legacy-only `buy` if create_v2 / Token-2022 needs v2 |
| `TX-CURVE-06` | Docs CU guidance: static ~100k; examples also 400k | FAQ + BUY.md Rust sample | same docs tree | Spike must pick CU defaults with evidence |
| `TX-CURVE-07` | bonkfun has no Jupiter fallback in production `src/` | Project layout / README posture | External project | Reference for native **primary** only; DegenScope **must** keep Jupiter as last-resort for all Solana (including curve) via `enable_jupiter_fallback` |
| `TX-CURVE-08` | Token-2022 ATA + mint-owner already solved in Bags trader | `get_mint_token_program` / `get_token_balance_for_mint` | `bags_dbc_trader.py` + settle spike | Native path must reuse, not fork a second ATA owner |

### Tier C — Aggregator posture and error honesty

| ID | Finding | Evidence | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `TX-ROUTE-01` | Curve/Bags primary failure → Jupiter is the intentional last-resort path | Router pumpfun/bags failure → `FALLBACK_JUPITER` → `_execute_jupiter_*` when `enable_jupiter_fallback` | `router.py`; `config.yaml`; owner intent | Preserve and harden (Tier A size recovery); never remove curve→Jupiter fallback while improving native primary |
| `TX-ROUTE-02` | Final operator error can omit primary confirm failure | Fallback returns only `*_sender_failed` / bags_error not always chained into user-visible final string | `router.py` decision logging vs returned `TradeResult.error` | Surface primary + fallback errors when both fail |
| `TX-ROUTE-03` | PumpSwap already Jupiter-primary (correct aggregator posture) | `_is_pumpswap_route` short-circuit | `router.py`; prompt 27 | Do not revert to Meteora-first |
| `TX-ROUTE-04` | `enable_jupiter_fallback` gates curve/Bags fallback only | YAML true; pumpswap primary independent of flag | `config.yaml`; discrepancy log | Preserve flag semantics in tests |
| `TX-ROUTE-05` | bags-sdk size mitigation ≠ Helius tip-in-tx | External bags-sdk LUT/tip services | `External_Projects_to_Reference/bags-sdk` | Do not copy TS SDK; apply size lessons via Tier A |
| `TX-ROUTE-06` | Knowledge-base trading page may lag live pumpswap short-circuit | `docs/knowledge-base/10-trading-and-wallet.md` still describes pumpfun→trader without Jupiter-primary note | docs | Live `router.py` wins; optional doc touch only if owner wants |

## 4) Spike / Evidence Reference Matrix

| Change area | Spike / artifact (consume, extend, or require) | Reusable production symbols (do not reinvent) |
| --- | --- | --- |
| Settle status vs meta | **Consume:** `playground/tests/spike_signature_status_vs_meta.py` → `playground/out/trade_settle_token2022/signature_status_vs_meta.json` | `TradingClient.get_signature_execution_err`; `confirm_transaction` |
| Token-2022 ATA | **Consume:** `playground/tests/spike_mint_token_program_ata.py` → `mint_token_program_ata.json`; `buy_fill_vs_quote.json` | `BagsDbcTrader.get_token_balance_for_mint`; mint-owner probe |
| Tier A Sender size | **Docs-first; optional** bounded playground probe only if claim verification cannot confirm raw `len(bytes(tx))` vs Sender reject message shapes. If run: `playground/tests/` → `playground/out/sender_tx_size/` machine-readable only | `SenderClient._send_once` serialization; `TransactionOptimizer.optimize_and_sign`; `TradingClient.send_transaction` |
| Jupiter fallback send | **Consume production path** already covered by prompt 27 tests | `_execute_jupiter_buy_route` / `_execute_jupiter_sell_route`; `JupiterClient.optimize_and_sign` |
| Tip-less priority-fee send | **Consume:** Meteora local swap `use_sender=False` + Jupiter else-branch RPC send | `PriorityFeeManager.get_recommendation(..., use_sender=False)`; `trading_client.send_transaction` |
| Tier B native curve | **Required before promoting native primary:** new spike under `playground/tests/` → `playground/out/pump_native_curve_buy/` proving account set (buy_v2 vs legacy buy), Token-2022 ATA create, static CU choice, simulate or controlled dry build size < 1232, and confirm-err settle on a failed/success fixture. Gate production default behind spike verdict. | Parser discriminator vocabulary in `pumpfun/parser.py` (monitoring authority for names only); bonkfun `instruction_builder` / `address_provider` as **reference pattern**; pump-public-docs BUY/SELL as **account authority** |
| External refs | **Read-only anchors:** `External_Projects_to_Reference/pumpfun-bonkfun-bot-main` (production curve, not `learning-examples` PumpSwap); `External_Projects_to_Reference/pump-public-docs`; `External_Projects_to_Reference/bags-sdk` (LUT/size lessons only) | Do not import External_Projects into `degenscope_v2` |
| Focused regression tests | **Extend:** `tests/test_trade_settlement_integrity.py`; `tests/monitoring/test_pumpfun_lifecycle_and_trader.py` | Existing AsyncMock router/trader/sender patterns |

Spike rules (mandatory):

- Spikes validate unknowns; `tests/` assert the final production contract after implementation.
- Tier A may proceed without a new spike when Solana 1232 + existing tip-less RPC branch are claim-verified same day.
- Tier B must not flip production curve primary to native until the native-curve spike artifact records a `proceed` verdict with CU and account-set decisions.
- Machine-readable JSON only under `playground/out/<spike_name>/`; forensic narrative stays in completion chat.
- Do not import `playground/` from production.

## 5) External Reference Anchors (read before Tier B)

| Reference | What to take | What not to take |
| --- | --- | --- |
| `External_Projects_to_Reference/pumpfun-bonkfun-bot-main` | Native curve instruction build; compute budget + priority fee; RPC send; confirm/`meta.err` discipline; Token-2022-aware ATA selection in address provider | Package layout, `uv` tooling, learning-example PumpSwap as production, blind copy of legacy `buy` if docs require `buy_v2` |
| `External_Projects_to_Reference/pump-public-docs` | `buy_v2` / `sell_v2` accounts; fee recipients; FAQ CU ~100k; create_v2 / Token-2022 | Unrelated fee-claim or creator-fee product work |
| `External_Projects_to_Reference/bags-sdk` | v0 + LUT size awareness; confirm on `err` | Making Bags Trade API the permanent Pump curve primary; TS tip-bundle semantics as Helius Sender |
| Solana + Helius Sender official docs | 1232-byte limit; Sender tip+priority requirements | Assuming Sender accepts larger envelopes |

## 6) Codebase Anchors (verify before edit)

Re-open these before editing. Line numbers go stale; function and module names are the anchors.

**Send / tip / size**

- `src/degenscope_v2/trading/sender.py` — `SenderClient`, `send_via_sender`, `_send_once`, `_is_retriable_error`
- `src/degenscope_v2/trading/transaction_optimizer.py` — `TransactionOptimizer.optimize_and_sign` (CU, priority fee, tip)
- `src/degenscope_v2/trading/priority_fee_manager.py` — `get_recommendation`, `use_sender` tip baseline
- `src/degenscope_v2/core/trading_rpc.py` — `TradingClient.send_transaction`, `confirm_transaction`, `get_signature_execution_err`

**Router / traders**

- `src/degenscope_v2/trading/router.py` — `execute_buy` / `execute_sell`, `_execute_jupiter_buy_route` / `_execute_jupiter_sell_route`, `_is_pumpswap_route`, `triggering_jupiter_fallback`
- `src/degenscope_v2/trading/bags_dbc_trader.py` — `execute_buy` / `execute_sell`, `_optimize_transaction`, Token-2022 balance helpers
- `src/degenscope_v2/trading/jupiter_client.py` — `fetch_swap_transaction_template`, `optimize_and_sign`
- `src/degenscope_v2/trading/meteora_damm_v2_trader.py` — tip-less local swap build (`use_sender=False`) as pattern reference only
- `src/degenscope_v2/pumpfun/trader.py` — lifecycle gates; curve → Bags; pumpswap → Meteora adapter (router short-circuits pumpswap before this for buy/sell)
- `src/degenscope_v2/pumpfun/lifecycle.py` — `PUMPFUN_ROUTE_FAMILY_CURVE`, `PUMPFUN_ROUTE_FAMILY_PUMPSWAP`
- `src/degenscope_v2/pumpfun/parser.py` — create_v2 / buy_v2 log discriminators (monitoring vocabulary; not an execution builder)

**Config / entrypoints**

- `src/degenscope_v2/core/config.py` — `JupiterConfig.use_sender_for_fallback`, Bags `use_sender_for_buys`, `RoutingConfig.enable_jupiter_fallback`, Sender tip accounts via RPC/sender settings
- `config/config.yaml` — `trading.sender`, `trading.priority_fees`, `trading.bags_trader.use_sender_for_buys`, `trading.routing.enable_jupiter_fallback`, `trading.jupiter.use_sender_for_fallback`
- `src/degenscope_v2/telegram/trade_executor.py` — manual buy/sell dispatch into router
- `src/degenscope_v2/web/main.py` — trader/router/sender lifecycle wiring

**Tests / evidence / style**

- `tests/test_trade_settlement_integrity.py`
- `tests/monitoring/test_pumpfun_lifecycle_and_trader.py`
- `playground/out/trade_settle_token2022/`
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- `AGENTS.md` / `CLAUDE.md`

## 7) Scope Contract

### In scope

1. **Tier A:** Detect oversized or Sender-rejected size-class transactions; rebuild without tip; send via existing `TradingClient.send_transaction`; apply on Jupiter fallback buy/sell and Bags tipped buy paths.
2. **Tier A:** Classify size/base64/-32602 (and equivalent verified message shapes) as non-retriable in `SenderClient`.
3. **Tier A/C:** When primary failed and fallback also fails, return/log a structured error that preserves **both** primary and fallback reason codes (no silent overwrite).
4. **Tier B:** Spike native on-curve buy/sell against pump-public-docs + bonkfun; then implement a gated native backend for `pumpfun_curve` with rollback to Bags API.
5. **Tier C:** Preserve PumpSwap Jupiter primary; **preserve Jupiter as last-resort fallback for all Solana routes that use the router** (curve, Bags, and any other arm already wired in prompt 27); document that Sender tip is acceleration on that Jupiter path, not a hard dependency when size forbids it — size failure must not abort the Jupiter attempt.
6. Focused tests, discrepancy log, mypy/black/ruff, requirement traceability.

### Out of scope

- Replacing PumpSwap Jupiter primary with a native PumpSwap AMM client
- Changing capital policy, tradeability, dry-run defaults, or wallet key loading
- Reverting Bags-aligned settle / Token-2022 sizing
- Event Intelligence / ScopeDex / social substrate
- Importing or vendoring `External_Projects_to_Reference` packages into production
- Cross-chain trading

### Non-goals

- Making Jupiter the sole **primary** for on-curve Pump when native/Bags primary succeeds (Jupiter remains **last resort**, not first choice on curve)
- Removing, disabling, or “waiting until native is solid” before allowing curve→Jupiter fallback — owner intent forbids that reading of bonkfun
- Weakening lifecycle/approval/readiness/safety gates on `PumpfunTrader`
- Treating Redis or market-data APIs as execution authorities
- Spikes-as-ritual for Tier A when docs + existing tip-less branch are claim-verified

## 8) Behavior Contract

Implement in dependency order. Each change must keep **Pattern reference** as the implementation authority.

### Change 1 (Tier A): Claim-verify send control flow before coding

- **Current:** Jupiter and Bags tipped paths call Sender; on failure they return without RPC. Tip-less RPC exists only when Sender is not selected.
- **Required:** Same-day verify `use_sender_for_fallback`, Bags `use_sender_for_buys`, optimizer tip injection, and both Jupiter buy/sell send arms. Confirm Solana size limit and Helius tip requirement against cited docs. Only then implement Changes 2–4.
- **Pattern reference:** Prompt 27 Mandatory Claim Verification Gate style; live full-function reads of router Jupiter send arms and Bags buy send arm.
- **Spike / evidence:** `TX-SEND-01`…`TX-SEND-06`; external Solana/Helius docs.

### Change 2 (Tier A): Size-class detection and non-retriable Sender errors

- **Current:** `_is_retriable_error` does not treat base64-too-large / `-32602` size failures as deterministic; `_send_once` may retry.
- **Required:** Classify verified size-envelope failures as non-retriable. Optionally preflight raw serialized byte length against the Solana max before POST when cheap and accurate. Do not broaden non-retriable to unrelated Sender outages.
- **Pattern reference:** Existing `_is_retriable_error` marker list in `SenderClient` — extend the same classifier rather than a second policy module.
- **Spike / evidence:** `TX-SEND-06`, `TX-SEND-07`; optional `playground/out/sender_tx_size/` if message shapes need capture.

### Change 3 (Tier A): Tip-less RPC recovery after Sender size failure (Jupiter routes)

- **Current:** `_execute_jupiter_buy_route` / `_execute_jupiter_sell_route` return `*_sender_failed` immediately when `send_via_sender` fails.
- **Required:** On size-class Sender failure (or preflight oversize before Sender), rebuild the **same swap template intent** via `optimize_and_sign(..., use_sender=False)` and submit with `bags_trader.trading_client.send_transaction` (the existing tip-less branch). Preserve confirm + Bags-aligned settle. Non-size Sender failures keep today’s fail-closed behavior unless claim verification finds an already-proven broader recovery (do not invent optimistic retries).
- **Pattern reference:** Jupiter route else-branch already calling `trading_client.send_transaction` when Sender is disabled; Meteora local path `use_sender=False` for priority-fee-only rebuild.
- **Integration:** Applies to aggregator primary and Jupiter fallback (including curve/Bags fallback) because both share `_execute_jupiter_*`.
- **Spike / evidence:** `TX-SEND-01`, `TX-SEND-03`, `TX-SEND-04`, `TX-SEND-08`, `TX-SEND-10`.

### Change 4 (Tier A): Tip-less RPC recovery on Bags tipped buys

- **Current:** `BagsDbcTrader.execute_buy` returns `sender_failed` without RPC when Sender fails.
- **Required:** Same size-class recovery as Change 3: rebuild without tip, `trading_client.send_transaction`, then existing confirm/fill logic. Do not regress Token-2022 buy fill or sell clamp rules.
- **Pattern reference:** Bags buy else-branch RPC send; Change 3 Jupiter recovery.
- **Spike / evidence:** `TX-SEND-02`; settle prior artifacts `TX-PRIOR-01`…`03`.

### Change 5 (Tier C): Preserve primary error when fallback also fails

- **Current:** Fallback `TradeResult.error` can be only the fallback Sender/RPC failure; primary `ProgramFailedToComplete` / confirm failure may exist only in logs.
- **Required:** When fallback is attempted after a known primary error, the final unsuccessful `TradeResult` (and structured logs) must include both primary and fallback reason strings/codes in a stable, parseable form consistent with existing `bags_error` / `original_error` logging fields. Operator Telegram must not show a size failure that implies “Jupiter never tried a legal envelope” after Change 3.
- **Pattern reference:** Existing `triggering_jupiter_fallback` log field `original_error` / `bags_error` plumbing — extend into the returned failure contract rather than a new telemetry system.
- **Spike / evidence:** `TX-ROUTE-02`, `TX-CURVE-02`, `TX-SEND-08`.

### Change 6 (Tier B): Native curve spike (mandatory gate)

- **Current:** No production native builder; curve uses Bags API.
- **Required:** Author and run a bounded spike that answers: instruction variant (`buy_v2`/`sell_v2` vs legacy), account set vs pump-public-docs, Token-2022 ATA create, CU default, serialized size with priority fee only, and confirm-err behavior. Record `proceed` / `hold` / `no_go` under `playground/out/pump_native_curve_buy/`. **Stop before production primary flip on `hold`/`no_go`.**
- **Pattern reference:** bonkfun `instruction_builder` + `address_provider` + `build_and_send_transaction` flow; DegenScope `MeteoraDammV2Trader` local instruction build + `TradingClient` send/confirm; Token-2022 helpers on `BagsDbcTrader`.
- **Spike / evidence:** `TX-CURVE-03`…`TX-CURVE-08`; external docs in §5.

### Change 7 (Tier B): Gated native `pumpfun_curve` backend

- **Current:** `PumpfunTrader` curve arm always calls `bags_trader.execute_*`.
- **Required:** After spike `proceed`, add a native backend selected by an explicit typed config flag defaulting to **safe rollback** (Bags API remains default until owner soak flips). Native path must: respect existing lifecycle/approval/readiness/safety gates; use Token-2022-aware ATA; priority-fee compute budget without requiring Sender tip; send via `TradingClient.send_transaction` (Sender optional only if size-safe and config says so); settle via existing `confirm_transaction` / status-err rules; return `TradeResult` with `route_platform=pumpfun` and `route_family=pumpfun_curve`. On native (or Bags) primary failure, **router must still attempt Jupiter** when `enable_jupiter_fallback` is true — Tier B improves primary quality only; it does not replace the aggregator safety net.
- **Pattern reference:** `PumpfunTrader` gate + decorate result; Bags/Meteora `TradeResult` shape; router curve → Jupiter fallback already landed in prompt 27 (preserve that arm).
- **Spike / evidence:** Change 6 artifact; `TX-CURVE-01`, `TX-CURVE-04`, `TX-CURVE-05`.

### Change 8 (Tier C): Aggregator posture freeze + docs/discrepancy

- **Current:** PumpSwap Jupiter primary; curve/Bags → Jupiter last resort when `enable_jupiter_fallback`; Sender tip preferred on Jupiter send.
- **Required:** Do not revert PumpSwap Jupiter primary. Do not make Jupiter the on-curve **primary**. Do **not** remove or defer curve/Bags→Jupiter last-resort fallback. Record discrepancy-log entry covering Tier A recovery, Tier B flag default/rollback, owner rule that Jupiter is the Solana-wide aggregator safety net, and that Sender tip is best-effort acceleration subject to size law (size → tip-less RPC still counts as a Jupiter attempt). Update knowledge-base trading page only if the series owner wants docs sync in this same task; live router remains authority.
- **Pattern reference:** Discrepancy log entries for prompt 27 and settle (same file, same entry shape).
- **Spike / evidence:** `TX-ROUTE-01`…`TX-ROUTE-06`; `TX-PRIOR-04`.

### Change 9: Focused tests and gates

- **Current:** Settlement tests force `use_sender_for_fallback=False` for many Jupiter paths; pumpfun lifecycle tests cover fallback enablement.
- **Required:** Add tests for: size-class Sender failure → tip-less RPC attempt (buy and sell Jupiter arms); Bags buy Sender size failure → RPC; non-size Sender failure remains fail-closed; non-retriable classifier; final error preserves primary+fallback; native backend selection flag (Bags vs native) once Change 7 lands. Keep settle/Token-2022 regressions green.
- **Pattern reference:** AsyncMock patterns in `tests/test_trade_settlement_integrity.py` and `tests/monitoring/test_pumpfun_lifecycle_and_trader.py`.
- **Spike / evidence:** Matrix test row; Changes 2–7.

## 9) Input / Output Contracts

- **Inputs:** Keypair, mint, SOL amount (buy) or token amount / sell_all (sell), slippage_bps, `route_platform` / `route_family` / pumpfun lifecycle + gate flags, `trading.jupiter.use_sender_for_fallback`, `trading.bags_trader.use_sender_for_buys`, `trading.routing.enable_jupiter_fallback`, new Tier B backend flag (name verified at implementation time), priority fee / tip config under `trading.priority_fees` / `trading.sender`.
- **Outputs:** `TradeResult` with success/failure, signature when broadcast, confirmed flag from Bags-aligned settle, amounts, route metadata, reason_code/error strings that remain consumable by `trade_executor` / coordinator persistence.
- **External dependencies:** Helius Sender HTTP JSON-RPC (`trading.sender.fast_url`); Helius/Solana RPC via `TradingClient`; Jupiter swap quote/tx API via `JupiterClient`; Bags Trade API only while it remains the curve primary or rollback backend; pump program on-chain for Tier B native ix.
- **Config:** Prefer typed Pydantic fields + YAML with explicit rollback. Do not hardcode secrets. Do not log private keys, tip-account rotation secrets, or full base64 transaction blobs.

## 10) Implementation Rules

- Cite `AGENTS.md` / `CLAUDE.md`: absolute `degenscope_v2.*` imports, Python 3.12 typing, strict mypy, Black/Ruff 88, structlog stable event names.
- Prefer extending `SenderClient` + shared tip-less recovery helper used by router and Bags over duplicating rebuild logic three times.
- Reuse `TransactionOptimizer.optimize_and_sign` for tip on/off; do not hand-roll a second tip injector.
- Preserve `asyncio.CancelledError`; do not await provider work inside SQLite `transactional()` locks.
- SQLite remains durable trade authority; Redis non-authority.
- No hardcoded incident mint special cases.
- Do not weaken Pumpfun lifecycle gates to “make native easier.”
- When spike and docs disagree (legacy `buy` vs `buy_v2`), **docs + live mint owner evidence win**; update the plan from the spike, do not encode contradiction as production truth.

## 11) Verification Plan

```bash
# Tier A / error honesty / settle regressions
poetry run pytest -q tests/test_trade_settlement_integrity.py tests/monitoring/test_pumpfun_lifecycle_and_trader.py

# After Tier B lands, include any new focused native-curve tests added under tests/
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Optional owner soak (not a substitute for unit gates):

1. On-curve manual buy where Jupiter route is large: confirm logs show Sender size class → tip-less RPC attempt (success or explicit RPC/confirm failure — not silent terminal Sender-only).
2. After Tier B flag enable: on-curve buy without Bags Trade API primary; confirm native path + settle; Jupiter fallback still available if native fails and flag allows.
3. PumpSwap graduate buy still Jupiter primary (prompt 27 posture).

## 12) Acceptance Evidence Contract

In completion chat (forensic narrative in chat, not markdown under `playground/out/`):

1. Requirement traceability table mapping every finding id and Changes 1–9 → files → tests/spikes → residual gaps.
2. Explicit confirmation Tier A reused `TradingClient.send_transaction` + `optimize_and_sign(use_sender=False)` rather than a new submit stack.
3. Explicit confirmation settle/Token-2022 behavior was not regressed (cite tests).
4. Tier B spike artifact path + verdict; if production primary not flipped, state flag default and why.
5. Confirmation PumpSwap Jupiter primary was left intact.
6. Commands + results for pytest/mypy/black/ruff.
7. Discrepancy-log entry with rollback path (disable tip-less recovery only via revert; Tier B flag back to Bags; `use_sender_for_fallback` / `enable_jupiter_fallback` semantics unchanged unless intentionally documented).
8. Final verification summary per `AGENTS.md` task completion gate.

## 13) Deliverables

- Sender size-class non-retriable + tip-less RPC recovery (Jupiter buy/sell + Bags buy)
- Primary+fallback error preservation on double failure
- Tier B spike artifact under `playground/out/pump_native_curve_buy/`
- Gated native `pumpfun_curve` backend (Bags rollback default until soak flip)
- Focused tests + discrepancy log + gate results
- Completion-chat findings traceability

## 14) Out-of-Scope Guardrails

- Do not build native PumpSwap AMM instructions in this prompt.
- Do not disable Jupiter fallback globally “to force native,” and do not interpret bonkfun’s no-Jupiter posture as a DegenScope requirement to drop curve→Jupiter last resort.
- Do not treat Sender HTTP 500 / size reject as confirm success, and do not treat Sender size reject as “Jupiter unavailable” when tip-less RPC recovery (Change 3) has not been attempted.
- Do not reintroduce `confirmation_meta_unavailable` fail-closed on meta lag.
- Do not treat investigation line numbers or knowledge-base summaries as permanent anchors — re-read whole functions.

## 15) Mandatory Claim Verification Gate (read before any `src/` write)

Before writing a single line of production code, the coding agent **must**:

1. Re-open and grep-verify every module, function, config key, route label, log event name, and test name cited in this prompt against the **live tree** (same day). Prefer full-function reads over trusting any line numbers in prior chat or this prompt.
2. Confirm Jupiter buy **and** sell Sender arms still fail-closed without RPC today, and that tip-less `send_transaction` branches still exist when Sender is disabled.
3. Confirm Bags `execute_buy` Sender failure still returns without RPC recovery.
4. Confirm `TransactionOptimizer.optimize_and_sign` still injects tip only when `use_sender=True`, and that a rebuild with `use_sender=False` is sufficient for tip-less submission.
5. Confirm `SenderClient._is_retriable_error` / `_send_once` error string shapes for size rejects match what Change 2 will classify — if the live error envelope differs, update the classifier from evidence, do not assume the incident string forever.
6. Confirm `PumpfunTrader` curve arm still delegates to `bags_trader`, and that router still short-circuits `pumpfun_pumpswap` to Jupiter primary (prompt 27 posture).
7. Confirm settle helpers (`get_signature_execution_err`, Token-2022 `get_token_balance_for_mint`, clamp-only-when-live>0) remain as discrepancy-log 2026-07-15 describes — do not “fix” them again under this prompt id.
8. For Tier B: confirm pump-public-docs account sets and bonkfun builder behavior **before** choosing instruction variant; confirm there is still no production native builder; run Change 6 spike before flipping any default. Confirm curve/Bags→Jupiter fallback arms remain present after any native wiring.
9. Flag any discrepancy, rename, or architectural uncertainty in the completion chat **before** editing. If a claim cannot be verified, stop and ask — do not invent a second send stack, weaken lifecycle gates, drop Jupiter last-resort, or expand into PumpSwap native execution under this prompt id.
10. After the diff, re-read this scope contract and refuse creep into capital policy, dry-run defaults, EI, or unrelated trader rewrites. Explicitly refuse any “disable Jupiter until native soak” interpretation.

This verification layer exists to catch stale incident notes and misaligned “quick Sender retries” or “copy bonkfun wholesale” shortcuts before they become trading regressions.

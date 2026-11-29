# 13 — Pons operator runbook (force sell + gas forensics)

Emergency procedures for closing vault positions and investigating trading EOA
gas loss on Robinhood chain. Use these scripts instead of ad hoc block scans or
one-off Python snippets.

## V2 boundary

This runbook's vault balance and `dump()` procedures are V1-history procedures
only. Do not use them for a V2 position: V2 positions are EOA-owned, keep the
curve in V2 curve columns (never `pool_address`), and route exits through the
phase resolver. Curve exits require exact curve allowance; phase-2 exits require
the exact Permit2 → Universal Router V4 allowance layers and a receipt-backed
PoolManager Swap. Unknown, regressed, transition, or rescued state is hold-only.

Old-vault WETH recovery is separately owned and is not part of the V2 cutover.

**Note:** `scripts/pons_force_sell.py` and `scripts/pons_eoa_tx_forensics.py` are
**local-only** (gitignored). Keep copies on operator machines; the runbook is the
tracked reference for workflow and flags.

## When to use

- Live trading must be **stopped** (`pons-sniper`, API webhook path) before force
  sells unless you are certain no exit engine is competing for the same token.
- Vault token balance (on-chain ERC-20 `balanceOf(vault)`) is **authoritative**
  over SQLite `pons_exit_tracking.status`.
- **Never broadcast** a vault `dump()` when `eth_call` simulation reverts — mined
  reverts still burn gas (Jul-2026 soak: 32 consecutive reverted dumps ≈
  0.00085 ETH).

## Scripts

| Script | Purpose |
|--------|---------|
| `scripts/pons_force_sell.py` | Preflight + optional live force sell |
| `scripts/pons_eoa_tx_forensics.py` | Epoch-scoped EOA tx audit via Blockscout |

Both load `config/config.yaml`, `bots/pons-sniper.yaml`, and `.env`
(`TRADING_PRIVATE_KEY`).

## Force sell workflow

### 1. Stop competing processes

```bash
# Confirm nothing is still trading
pgrep -af 'degenscope|pons-sniper|ngrok' || true
```

### 2. Preflight (dry-run — default)

```bash
cd /var/www/degenscope   # or repo root
poetry run python scripts/pons_force_sell.py 0xTOKEN_ADDRESS
```

Preflight prints:

- vault token balance (wei)
- `min_weth_out` (operator sell uses emergency floor from config, default `0`)
- EOA native balance + nonce + estimated dump gas
- **`eth_call_sim`** — must be `OK` before any live broadcast

**Exit codes:** `0` ready/no-op, `2` simulation revert (do not broadcast), `3`
insufficient EOA gas, `4` live broadcast failed.

### 3. Fund EOA if needed

Target: `estimated_dump_gas` from preflight (dumps do **not** require the buy
reserve, only tx cost). Config reference: `pons.depth.eoa_gas_reserve_wei` applies
to **buys**, not operator dumps.

### 4. Live sell

```bash
poetry run python scripts/pons_force_sell.py 0xTOKEN_ADDRESS --live
```

Optional ledger patch after confirmed dump:

```bash
poetry run python scripts/pons_force_sell.py 0xTOKEN_ADDRESS --live --reconcile-ledger
```

### 5. Interpret results

| Preflight verdict | Action |
|-----------------|--------|
| `NO_POSITION` | Vault already empty — reconcile DB if needed |
| `DO_NOT_BROADCAST` | Simulation reverted — **abandon** (typical: dust below pool minimum) |
| `INSUFFICIENT_EOA_GAS` | Fund EOA, re-run preflight |
| `READY` | Safe to add `--live` |

**Dust example (Jul-2026):** `0x0aac37df…` — ~12.3M token wei remained after
ladder exits; `eth_call` / on-chain `dump()` reverts; not worth further gas.

### 6. Reconcile SQLite (when vault is zero)

```bash
poetry run python scripts/pons_force_sell.py 0xTOKEN --live --reconcile-ledger \
  --db data/degenscope.db
```

Updates `pons_trade_outcomes`, `pons_exit_tracking`, and in-process exit lock
state used by the operator path.

## Gas forensics workflow

**Do not** linearly scan `get_block_by_number` across hundreds of blocks — it is
slow, misses pagination boundaries, and caused the Jul-2026 investigation to
stall.

**Do** anchor on the incident epoch and paginate Blockscout address transactions.

### By nonce window (soak session)

```bash
poetry run python scripts/pons_eoa_tx_forensics.py \
  --nonce-min 203 --nonce-max 257 --dumps-only
```

### By ISO time window (UTC)

```bash
poetry run python scripts/pons_eoa_tx_forensics.py \
  --since 2026-07-24T19:59:00Z \
  --until 2026-07-24T20:10:00Z
```

### By anchor transaction (recommended)

Derives ±15 minute timestamp window and ±40 nonce padding from a known tx
(first buy, last dump, or any revert):

```bash
poetry run python scripts/pons_eoa_tx_forensics.py \
  --anchor-tx 0xfc396a487700ecde460533fc08665df87056c1f37ddf605d092873e9e310fc20 \
  --dumps-only
```

Machine-readable output:

```bash
poetry run python scripts/pons_eoa_tx_forensics.py --nonce-min 224 --nonce-max 257 --json
```

### Reading the summary

- **`total_fee_eth`** — sum of Blockscout `fee.value` (actual gas burned)
- **`reverts`** — mined failures (`status != ok`); these are the costly mistakes
- **`dump_calls`** — method `0x5d2d1e88` (vault `dump()`)
- Off-chain log spam (`pons_dump_tx_gas_insufficient`) does **not** appear here
  and did **not** spend gas

Explorer base: `https://robinhoodchain.blockscout.com`

## Related production paths

- Telegram operator sell enqueue: `pons/operator_commands.py` →
  `run_pons_operator_command_consumer()` (same `_min_weth_out_for_exit` +
  `trader.dump()` contract as the script)
- Exit price hot path: `pons/eth_calls.py` `price_weth_per_token_from_sqrt()`
- Buy/dump gas gates: `trading/pons_vault_trader.py` `_ensure_eoa_gas_headroom`,
  `_ensure_dump_tx_gas`

## Pre redeploy checklist (after incident)

1. Deploy exit price fix (`eth_calls.py`) and verify slot0 vs fill within ~10%
2. Add revert backoff on dump loop (no 32× mined reverts)
3. Block buys when EOA cannot afford reserve + at least one dump
4. Startup EOA balance gate before `trading.enabled` soak

## Force Sell vs Manual Sell distinction

| Feature | Force Sell | Manual Buy / Manual Sell |
|---|---|---|
| Target | Vault book (`SNIPER_VAULT`) | Dedicated EOA (`PONS_MANUAL_KEY_*`) |
| Execution contract | Vault contract `dump()` | SwapRouter `exactInputSingle()` |
| Custody | Vault contract | Dedicated operator EOA wallet |
| Position table | `pons_exit_tracking` | `positions` (strategy=`pons_manual`) |
| Lock | `PositionExitLock` | Per-(token, owner) in-process lock |
| Presets | Full dump | Buy: 0.0027/0.0054/0.0108 ETH; Sell: 50%/75%/100% |

### Seeding and funding the manual EOA

1. Generate dedicated EOA keypair for operator `5797181458` (Darwin).
2. Set `PONS_MANUAL_KEY_5797181458=0x...` in production `.env`.
3. Fund EOA with native ETH for trading capital + gas reserve (`pons.manual_trading.gas_reserve_wei`).
4. Enable manual trading in `bots/pons-sniper.yaml`: `pons.manual_trading.enabled: true`, `dry_run: false`.

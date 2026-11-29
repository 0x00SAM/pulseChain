# Pons Vault Cashflow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a dry-run-first `fund`/`withdraw` operator script for Pons vault WETH cashflow with optional native-ETH unwrapping.

**Architecture:** Keep all new cashflow orchestration in `scripts/pons_vault_cashflow.py`. Reuse the repository config loader, ABI helpers, signer, and `PonsRpcClient`; isolate deterministic amount/calldata/guard helpers so they can be tested without network access. Use the official Robinhood Chain RPC as the safe default and allow an explicit endpoint override.

**Tech Stack:** Python 3.12, Poetry, `eth-account`, `eth-abi`, `eth-utils`, `aiohttp` through `PonsRpcClient`, pytest, mypy, Black, Ruff.

## Global Constraints

- No live transaction is executed during implementation or verification.
- `--live` is mandatory for any broadcast; `--yes` is additionally required for non-interactive live operation.
- Never log or print private keys, provider credentials, or raw secret-bearing URLs.
- Withdrawals default to owner EOA WETH; native ETH conversion requires explicit `--unwrap`.
- Use integer wei arithmetic; percentage withdrawals floor the result.
- Preserve the existing `scripts/pons_fund_vault.py` compatibility path.
- Run commands through Poetry and run the repository Python gates before sign-off.

### Task 1: Add deterministic cashflow helpers and contract tests

**Files:**
- Create: `tests/test_pons_vault_cashflow.py`
- Create: `scripts/pons_vault_cashflow.py`

**Interfaces:**
- Tests consume `parse_wei_amount`, `percentage_amount`, `encode_withdraw_weth`, `encode_weth_unwrap`, and `validate_destination` from the new script.
- The CLI consumes those helpers plus the repository's `PonsRpcClient` and config models.

- [ ] **Step 1: Write failing deterministic tests**

Add tests for:

```python
def test_parse_eth_amount_uses_exact_decimal_wei():
    assert parse_wei_amount(amount_eth="0.0011", amount_wei=None) == 1_100_000_000_000_000

def test_percentage_amount_floors_without_exceeding_balance():
    assert percentage_amount(26_206_014_435_875_621, 90) == 23_585_412_992_288_058

def test_withdraw_calldata_encodes_amount_and_destination():
    assert encode_withdraw_weth(7, "0x0000000000000000000000000000000000000007").hex().startswith("eba8ee1a")

def test_external_destination_requires_explicit_opt_in():
    with pytest.raises(ValueError):
        validate_destination(signer="0x0000000000000000000000000000000000000001", destination="0x0000000000000000000000000000000000000002", allow_external=False)
```

- [ ] **Step 2: Run the focused tests and confirm the expected missing-symbol failure**

Run:

```bash
poetry run pytest tests/test_pons_vault_cashflow.py -q
```

Expected: collection fails because `scripts.pons_vault_cashflow` and its helpers do not yet exist.

- [ ] **Step 3: Implement the pure helpers**

Implement exact `Decimal` conversion rejecting negative, zero, excess precision,
and conflicting amount selectors; integer percentage validation for `1..100`; ABI
calldata for `withdrawWETH(uint256,address)` and `withdraw(uint256)`; and checksum-aware
destination validation.

- [ ] **Step 4: Run the focused tests and confirm green**

Run the same pytest command. Expected: all deterministic helper tests pass.

### Task 2: Implement read-only preflight and live transaction orchestration

**Files:**
- Modify: `scripts/pons_vault_cashflow.py`
- Modify: `tests/test_pons_vault_cashflow.py`

**Interfaces:**
- `async def run_fund(args: argparse.Namespace) -> int`
- `async def run_withdraw(args: argparse.Namespace) -> int`
- `async def main_async(args: argparse.Namespace) -> int`
- CLI subcommands `fund`, `withdraw`, and recovery-safe `unwrap` with `--live`, `--yes`, `--rpc-url`, amount selectors, `--unwrap`, and destination safety flags.

- [ ] **Step 1: Add tests for dry-run and live gating**

Test the parser requires a funding amount and a withdrawal selector, and test that
the operation planner reports the transaction without invoking broadcast when
`--live` is absent. Use a fake RPC object only at the narrow orchestration boundary;
assert the signed-broadcast method is never called in dry-run mode.

- [ ] **Step 2: Run focused tests and confirm the new orchestration tests fail**

Run:

```bash
poetry run pytest tests/test_pons_vault_cashflow.py -q
```

Expected: the new tests fail because the CLI/preflight functions are incomplete.

- [ ] **Step 3: Implement config, RPC, and signer setup**

Load `.env`, repository config, and `TRADING_PRIVATE_KEY`; derive the signer; build
a single-endpoint `PonsRpcClient` from `--rpc-url` with the official Robinhood Chain
RPC as the default; and ensure the session is closed in `finally`.

- [ ] **Step 4: Implement shared read-only checks**

Read and verify live chain ID, vault bytecode, vault owner, signer native balance,
pending nonce, latest base fee, vault WETH balance, and EOA WETH balance. For funding,
read `operators(signer)` and accept owner or authorized operator. For withdrawal,
require owner equality. Encode and simulate the exact transaction with `eth_call`,
then call `eth_estimateGas` and calculate the EIP-1559 fee envelope.

- [ ] **Step 5: Implement fund and withdraw transaction builders**

Build `depositWETH()` with native ETH value; build `withdrawWETH()` with the selected
WETH amount and safe destination; and when `--unwrap` is present build the second
`WETH.withdraw(amount)` transaction only after the first receipt and post-transfer
WETH balance check succeed.

- [ ] **Step 6: Implement explicit live confirmation and receipt verification**

Print a redacted preflight summary. In live mode require an interactive confirmation
matching the operation and amount unless `--yes` is supplied. Sign with chain ID,
nonce, gas estimate, max fee, zero priority fee, and exact calldata; broadcast once;
poll the receipt; require status `1`; and print transaction hashes plus post-state.

- [ ] **Step 7: Run focused tests and confirm green**

Run:

```bash
poetry run pytest tests/test_pons_vault_cashflow.py -q
```

Expected: all focused tests pass with no live broadcast.

### Task 3: Verify script UX and repository gates

**Files:**
- Modify: `scripts/pons_vault_cashflow.py` if formatting or typing requires it.
- Modify: `docs/superpowers/specs/2026-08-05-pons-vault-cashflow-design.md` only if verification finds a documented mismatch.

- [ ] **Step 1: Run CLI help and read-only preflight against the live RPC**

Run:

```bash
poetry run python scripts/pons_vault_cashflow.py --help
poetry run python scripts/pons_vault_cashflow.py fund --amount-eth 0.0011
poetry run python scripts/pons_vault_cashflow.py withdraw --percent 90
```

Expected: help exits 0; both operational commands remain read-only, print current
preflight state, and do not broadcast.

- [ ] **Step 2: Run focused and relevant existing Pons tests**

Run:

```bash
poetry run pytest tests/test_pons_vault_cashflow.py tests/test_pons_rpc_client.py tests/test_pons_protocol.py -q
```

- [ ] **Step 3: Run mandatory source gates**

Run:

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
git diff --check
```

The script is outside `src/`, so run Black and Ruff directly on it as an additional
check:

```bash
poetry run black scripts/pons_vault_cashflow.py --check
poetry run ruff check scripts/pons_vault_cashflow.py
```

- [ ] **Step 4: Inspect the actual diff and record the handoff**

Run `git diff HEAD -- scripts/pons_vault_cashflow.py docs/superpowers/specs/2026-08-05-pons-vault-cashflow-design.md docs/superpowers/plans/2026-08-05-pons-vault-cashflow.md` and report the exact files, tests, read-only live preflight results, skipped/pre-existing gate failures, and the fact that no live transaction was broadcast.

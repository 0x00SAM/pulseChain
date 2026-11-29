# Pons Vault Cashflow Workflow Design

## Goal

Provide a reusable, fail-closed operator workflow for moving native ETH into the
Pons sniper vault as WETH and withdrawing vault WETH back to the configured owner
EOA, with optional explicit unwrapping to native ETH.

## Scope

The workflow is implemented in `scripts/pons_vault_cashflow.py` and has two
subcommands:

- `fund`: sends native ETH to the vault's owner/operator-only `depositWETH()`.
- `withdraw`: sends WETH from the owner-only vault `withdrawWETH()` to the owner
  EOA; `--unwrap` optionally sends a second `WETH.withdraw()` transaction from the
  EOA to convert the received WETH into native ETH.
- `unwrap`: recovery-safe standalone conversion of WETH already held by the signer
  EOA into native ETH, without touching the vault.

The existing `scripts/pons_fund_vault.py` remains available for compatibility and
is not changed by this task. No transaction is sent unless `--live` is supplied.

## Safety contract

- Load `.env`, `config/config.yaml`, and `bots/pons-sniper.yaml` through the
  repository's existing configuration loader.
- Derive the signer EOA from `TRADING_PRIVATE_KEY`; never print or log the key.
- Verify live chain ID `4663` before signing.
- Use the canonical Robinhood Chain RPC by default, with `--rpc-url` for an
  operator-approved endpoint override.
- Verify the vault address has deployed bytecode and that the live vault owner
  equals the signer for withdrawals. Funding accepts the signer when it is either
  the owner or an authorized operator.
- Default withdrawal destination is the signer EOA. Any other destination requires
  an explicit `--allow-external-destination` flag.
- Require exactly one funding amount (`--amount-wei` or `--amount-eth`) and exactly
  one withdrawal amount selector (`--amount-wei`, `--amount-eth`, or `--percent`).
- Compute percentage withdrawals with integer floor arithmetic and never exceed the
  observed WETH balance.
- Simulate and estimate gas for every state-changing transaction before live mode.
- Require sufficient signer native ETH for transfer value, estimated gas, and the
  configured EOA reserve plus a fixed broadcast buffer.
- Print calldata, amount, recipient, current balances, and fee envelope in dry-run
  mode. Require interactive confirmation in `--live` mode unless `--yes` is also
  supplied.
- Broadcast through the shared `PonsRpcClient`, poll the receipt, require status 1,
  and re-read balances after every confirmed transaction.
- For `--unwrap`, only start the second transaction after the WETH transfer receipt
  succeeds and the EOA WETH balance reflects the transfer.

## CLI examples

```bash
# Read-only preflight: fund 0.0011 ETH into the vault as WETH.
poetry run python scripts/pons_vault_cashflow.py fund --amount-eth 0.0011

# Live funding; the command asks for confirmation before broadcasting.
poetry run python scripts/pons_vault_cashflow.py fund --amount-eth 0.0011 --live

# Read-only preflight: withdraw 90% of vault WETH to the owner EOA.
poetry run python scripts/pons_vault_cashflow.py withdraw --percent 90

# Live WETH withdrawal.
poetry run python scripts/pons_vault_cashflow.py withdraw --percent 90 --live

# Live withdrawal followed by an explicit WETH -> native ETH unwrap.
poetry run python scripts/pons_vault_cashflow.py withdraw --percent 90 --unwrap --live

# Non-interactive automation requires both --live and --yes.
poetry run python scripts/pons_vault_cashflow.py withdraw \
  --amount-eth 0.01 --live --yes
```

## Failure behavior

The command exits non-zero and does not broadcast when configuration, chain ID,
bytecode, ownership, destination, amount, balance, simulation, gas estimate, or
EOA reserve checks fail. A mined receipt with status other than 1 is reported as a
failed operation. The script does not attempt automatic retries after a broadcast,
because retrying a signed state-changing transaction can create nonce ambiguity.

## Testing

Pure helpers are covered with focused tests under the local `tests/` directory:
decimal-to-wei parsing, percentage floor arithmetic, calldata encoding, destination
guarding, confirmation behavior, and the dry-run no-broadcast contract. Live chain
reads are not part of the unit suite; operators must run the dry-run command before
any `--live` invocation.

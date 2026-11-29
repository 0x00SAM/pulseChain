# Operator runbook

Run from `Uniswap/`. Copy `.env.example` to `.env`, or source the existing
DegenScope environment. `ROBINHOOD_RPC_HTTP` is preferred; the harness also
accepts the existing `ROBINHOOD_ALCHEMY_HTTP_1` fallback. Never put a private
key in a tracked file.

## Read-only investigation

```bash
npm install
npm run build
npm test
set -a; . ../.env; set +a
npm run inspect:network
npm run inspect:case -- --case radar --out research/launches/radar-case.json
npm run inspect:case -- --case leak --out research/launches/leak-case.json
```

## Build and simulate a new official Instant Launch

Use `config/instant-launch.json` for the current production launch configuration.
Use a unique name, symbol, and 32-byte salt before each launch. With fees enabled, the beneficiary must be nonzero,
different from the launcher and vault. With fees disabled, omit it.

```bash
npm run predict -- --name EXAMPLE --symbol EXAMPLE
npm run build:launch -- --config config/instant-launch.json
npm run simulate:launch -- --config config/instant-launch.json
```

The builder produces one unsigned launcher multicall. Launch `msg.value` is
zero; only gas is required. Simulation refuses a token address that already has
bytecode and calls the complete transaction before execution.

## Official atomic creator buy

The optional atomic path appends the official `distributeWithNative` call for
Robinhood's launcher-gated `UniversalRouterStrategy`. It is not a custom helper
contract. Use a unique name, symbol, and salt; set the token recipient to the
creator EOA or another explicitly chosen address.

The pool is uninitialized before this transaction, so the builder does not call
the v4 Quoter before launch. It calculates the expected output with the
official Instant Launch position formula and Uniswap integer swap math, then
applies `slippageBps` to produce `amountOutMinimum`.

```bash
export ROBINHOOD_RPC_HTTP="$ROBINHOOD_ALCHEMY_HTTP_1"
npm run build:atomic-launch -- --config config/instant-atomic-launch.example.json
npm run simulate:atomic-launch -- --config config/instant-atomic-launch.example.json
npm run execute:atomic-launch -- --config config/instant-atomic-launch.example.json --confirm-live
```

The native accounting is exact: transaction value, `distributeWithNative`
`nativeAmount`, and the Universal Router `SETTLE` amount are identical. The
execution script verifies the receipt, predicted token, output recipient, and
that the launcher and official strategy retain no token or native balance.

## Multi-buyer coordinator

The coordinator consumes the verified handoff produced by the launch layer. It
does not independently rediscover or decode launch events. Each configured
buyer has its own signer alias, exact ETH amount, quote, minimum output,
simulation, nonce, transaction, and result.

Set signer keys only in the untracked environment:

```bash
UNISWAP_SIGNER_CREATOR_PRIVATE_KEY=
UNISWAP_SIGNER_BUYERA_PRIVATE_KEY=
UNISWAP_SIGNER_BUYERB_PRIVATE_KEY=
```

Run the complete automatic path in dry-run mode:

```bash
npm run execute:coordinated-launch -- \
  --config config/instant-launch.json
```

For a confirmed launch plus coordinator execution, add `--confirm-live`. The
atomic creator buy is treated as the creator-first gate. For a direct launch,
configure `creatorBuy.mode` as `postLaunch`; the coordinator sends and confirms
that creator buy before dispatching secondary EOAs concurrently.

To replay only the buyer layer from a verified artifact:

```bash
npm run execute:coordinator -- \
  --handoff test/fixtures/ptat-verified-handoff.json \
  --config config/buyer-batch.json
```

Omitting `--confirm-live` performs quote, gas, balance, and `eth_call` checks
without sending transactions. A failed creator buy aborts secondary execution
by default; individual secondary failures are recorded independently.

## Explicit live launch

Only after reviewing the unsigned JSON and successful simulation:

```bash
npm run execute:launch -- --config config/instant-launch.json --confirm-live
```

The command revalidates chain 4663, official bytecode, the predicted address,
gas estimation, and `eth_call` immediately before signing. It records the
receipt under `research/launches/`.

## Creator buy

Quote exact ETH input in wei first:

```bash
npm run quote:buy -- --token 0x... --eth 10000000000000000
npm run buy -- --token 0x... --eth 10000000000000000 --min-out 1 --deadline 1785768837
```

The buy command builds the official Universal Router `execute` call with the
official v4 planner and command `0x10` (`V4_SWAP`). It simulates by default;
add `--confirm-live` only after reviewing the quote and minimum output. The
strategy gives no creator privilege. Do not treat a quote as execution approval
and do not use floating point amounts.

## Fees

Fees-on launches give the beneficiary a BeneficiaryVault ERC721 whose token id
equals the LP position id. Read `amounts(tokenId)` and call `claim(tokenId,
minCurrency0Amount,minCurrency1Amount)` only as the current NFT owner. The LP
NFT itself remains with FeeSplitter; `collectFees([tokenId])` is a separate
permissionless distribution action. On the Robinhood fees-on deployment, the
beneficiary receives 4,000 bps (40%) of accrued native-ETH LP fees and 0 bps of
token-side fees; the remaining 60% native fees and 100% token-side fees go to
the CompoundingClaimRecipient. Fee-off launches have no creator claim and send
100% of both fee sides to the CompoundingClaimRecipient.

# Robinhood Uniswap launch investigation

This is a focused, self-contained TypeScript harness for the official Uniswap
Robinhood Chain launch flows relevant to `pools.trade`. It uses the official
`@uniswap/liquidity-launcher-sdk` for address resolution, metadata encoding,
CREATE2 prediction, launcher calldata, pool identity, and quoting.

The supplied RADAR and LEAK launches are **official Instant Launches**, not
continuous-clearing LBP auctions. They atomically create a fixed-supply UERC20,
distribute it to an official InstantLaunchStrategy, initialize a native-ETH
Uniswap v4 pool, and park the LP position. The creator subsequently buys through
the ordinary Universal Router v4 swap path; there is no privileged creator-buy
entrypoint. The official LBP/CCA path is documented separately because it has a
different bid, claim, and migration lifecycle.

The two additional samples reinforce this choice: Pink Socks is another direct
Instant Launch, while ABE is an Instant Launch executed through a one-shot
constructor helper that also buys `0.7 ETH` of the token for the creator. Across
all four samples, no CCA/Crowd auction was observed.

## Target implementation shape

The production shape for pools.trade is:

1. Direct official Instant Launch remains the default and canonical path.
2. An optional one-shot atomic buy is appended through Uniswap's official
   Robinhood `UniversalRouterStrategy`; no custom helper contract is required.
   The signed EOA remains the creator and the configured recipient receives the
   purchased tokens.

The repository implements and simulates both paths, plus the ordinary
post-launch Universal Router buy/sell and fee-claim tooling. The atomic path
uses the official strategy's nested `abi.encode(commands, inputs, deadline)`
route and deterministic Instant Launch swap math because the new pool is not
initialized until the launch transaction executes.

## Safety boundary

All commands except `execute:launch` are read-only or build unsigned calldata.
Execution requires `--confirm-live`, validates chain 4663, checks configured
contract bytecode, predicts an unused token address, runs `eth_estimateGas` and
`eth_call`, and only then broadcasts. No private key is printed or committed.

```bash
npm install
cp .env.example .env
npm run build
npm test
npm run inspect:network
npm run inspect:case -- --case radar
npm run predict -- --name EXAMPLE --symbol EXAMPLE
npm run build:launch -- --config config/instant-launch.json
npm run simulate:launch -- --config config/instant-launch.json
npm run build:atomic-launch -- --config config/instant-atomic-launch.example.json
npm run simulate:atomic-launch -- --config config/instant-atomic-launch.example.json
```

Do not use the old case-study launcher/strategy pair for a new launch. Use the
current SDK registry for Robinhood (launcher `0xe050...`, fees-on strategy
`0xF0C0...`, fees-off strategy `0x3fe...`) after the live bytecode checks pass.

The live atomic retest is recorded in
`research/launches/ptat-atomic-live-verification.json`.

## Multi-buyer coordinator

Phase 3 adds an off-chain coordinator that consumes the verified launch handoff
from the existing layer. It supports fixed ETH amounts per controlled EOA,
uses `UNISWAP_SIGNER_<ALIAS>_PRIVATE_KEY` environment variables, preserves the
creator-first gate, and dispatches secondary buys concurrently through the
official Universal Router. It performs no duplicate launch event discovery and
never stores private keys in configuration or artifacts.

Automatic mode is enabled by the coordinator section in a launch config:

```bash
npm run execute:coordinated-launch -- \
  --config config/instant-launch.json
```

The command is dry-run by default. Add `--confirm-live` only for an explicitly
authorized funded execution. Manual/recovery mode consumes a verified handoff:

```bash
npm run execute:coordinator -- \
  --handoff test/fixtures/ptat-verified-handoff.json \
  --config config/buyer-batch.json
```

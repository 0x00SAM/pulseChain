# Official Instant Launch Atomic Buy Design

> Historical Uniswap-donor design. The active Pons V2 contract is documented in
> `../../../README.md` and `../../OPERATOR_RUNBOOK.md`.

**Date:** 2026-08-05  
**Status:** Approved design; implementation in progress

## Goal

Extend the tested direct Robinhood Instant Launch flow with an optional, fully
atomic ETH-to-token creator buy using Robinhood's official
`UniversalRouterStrategy`. The direct launch path remains unchanged and is the
default when the optional buy configuration is disabled.

This phase does not deploy a new Solidity helper contract and does not broadcast
a live transaction.

## Evidence and authority

- Robinhood chain: chain ID `4663`.
- Current LiquidityLauncher:
  `0xe050309b2F42cD5f788aB6eE1a07467770C03BF7`.
- Official Robinhood UniversalRouterStrategy:
  `0xB7fF4d94C3fB06ec4D715cFa4DDdf3f18d16e945`.
- Official Robinhood Universal Router:
  `0x8876789976dEcBfCbBbe364623C63652db8C0904`.
- The strategy's live `launcher()` view returns the current Robinhood
  LiquidityLauncher.
- The official SDK documents the strategy as a launcher-gated route executor
  for fitting launch and creator buy into one multicall:
  `External_Projects_to_Reference/uniswap-sdks/sdks/liquidity-launcher-sdk/src/addresses.ts`.
- Official strategy source and tests are in Liquidity Launcher PR #227:
  `https://github.com/Uniswap/liquidity-launcher/pull/227`.
- The strategy implementation accepts
  `abi.encode(UniversalRouterConfig(router, recipient, route))`, where `route`
  is `abi.encode(commands, inputs, deadline)` for
  `UniversalRouter.execute`.
- The ABE case study is historical evidence of an atomic Instant Launch plus
  creator buy, not the implementation source for this phase.

Runtime verification must re-check all configured addresses and the strategy's
launcher immutable before every build, simulation, and live execution.

## Architecture

The client builds one EOA-signed call to the current LiquidityLauncher:

```text
LiquidityLauncher.multicall{value: buyAmount}([
  createToken(... recipient = LiquidityLauncher),
  distributeToken(... official InstantLaunchStrategy ...),
  distributeWithNative(
    UniversalRouterStrategy,
    abi.encode(UniversalRouterConfig),
    salt,
    buyAmount
  )
])
```

The outer caller remains the creator for every launcher delegatecall. Therefore
the UERC20 graffiti and CREATE2 prediction remain associated with the creator
EOA, not with a helper contract or the UniversalRouterStrategy.

The official UniversalRouterStrategy is launcher-gated and stateless. It
receives the native amount from the launcher, invokes only the configured
Universal Router route, and cannot be called directly by the creator. The
creator controls the signed transaction configuration, but there is no
persistent owner, pause, or rescue authority. Adding those properties would
require a custom contract and is outside this official-only phase.

## Configuration

The existing direct launch configuration gains an optional `atomicBuy` object:

```json
{
  "name": "Example Token",
  "symbol": "EXAMPLE",
  "metadata": {
    "description": "",
    "website": "https://example.com",
    "image": "https://example.com/image.png",
    "extraData": "0x"
  },
  "creatorFeesEnabled": true,
  "feeBeneficiary": "0x0000000000000000000000000000000000000001",
  "salt": "0x0000000000000000000000000000000000000000000000000000000000000001",
  "atomicBuy": {
    "enabled": true,
    "ethAmount": "100000000000000",
    "recipient": "0x0000000000000000000000000000000000000002",
    "slippageBps": 100,
    "deadlineSeconds": 600
  }
}
```

Rules:

- `atomicBuy` is optional and defaults to disabled.
- `ethAmount`, `slippageBps`, and deadlines are integer values; no floating
  point arithmetic is permitted.
- `ethAmount` must be positive and equal the outer transaction value and the
  `distributeWithNative.nativeAmount`.
- `recipient` must be a nonzero checksummed address and is the explicit token
  recipient in the Universal Router `TAKE` action.
- `slippageBps` must be below `10_000`; the minimum output is computed from the
  official Instant Launch initialization constants and exact Uniswap swap math.
  A normal v4 Quoter call is not possible before this transaction because the
  pool is intentionally uninitialized until the Instant Launch strategy runs.
- `deadlineSeconds` must be positive and is converted to a wall-clock Unix
  deadline at build time.
- The launch salt remains the launcher salt. It is domain-separated by the
  launcher with the outer caller and must be unique for the creator's launch
  configurations.

## Route construction

The nested route is the official Universal Router v4 plan for a single native
ETH exact-input swap against the newly predicted Instant Launch pool:

```text
commands = 0x10                         // V4_SWAP
inputs[0] = V4Planner.finalize([
  SWAP_EXACT_IN_SINGLE(
    poolKey = (address(0), predictedToken, 2500, 60, address(0)),
    zeroForOne = true,
    amountIn = ethAmount,
    amountOutMinimum = quotedAmount * (10000 - slippageBps) / 10000,
    hookData = 0x
  ),
  SETTLE(address(0), ethAmount, true),
  TAKE(predictedToken, recipient, 0)
])
deadline = currentUnixTime + deadlineSeconds
route = abi.encode(commands, inputs, deadline)
configData = abi.encode(router, recipient, route)
```

The official strategy calls the router with the forwarded native value. The
route must consume exactly the forwarded amount or explicitly sweep any
remainder to a known recipient. This implementation uses an exact `SETTLE`
amount equal to `ethAmount` and an explicit `TAKE` recipient; it will reject
route construction that uses `TAKE_ALL` or an implicit recipient.

## Build and execution behavior

The new builder and scripts will:

1. Validate chain ID `4663` and use only the configured Alchemy or Chainstack
   endpoint.
2. Resolve the current SDK Instant Launch deployment and official
   UniversalRouterStrategy address.
3. Verify runtime bytecode at the launcher, Instant strategy,
   UniversalRouterStrategy, Universal Router, factory, PoolManager, and
   PositionManager addresses.
4. Read and verify `UniversalRouterStrategy.launcher()`.
5. Predict the token address using the direct-launch creator EOA.
6. Derive the predicted native/token pool key and pool ID.
7. Compute the buy output deterministically from the selected strategy's
   `initialTick`, the official launch position formula, and the official v4
   `SwapMath`/`SqrtPriceMath` rounding rules. The implementation cross-checks
   this calculator against the published SDK/live buy evidence; it does not
   pretend that a pre-launch Quoter call can read an uninitialized pool.
8. Encode the nested route and the outer launcher multicall.
9. Assert `tx.value == atomicBuy.ethAmount == nativeAmount`.
10. Decode the generated calldata into a human-readable summary.
11. Run `eth_estimateGas` and a complete `eth_call` simulation.
12. Refuse live broadcast unless the caller supplies the explicit live flag.
13. After execution, verify `TokenCreated`, `TokenDistributed` for both the
    Instant strategy and native UniversalRouterStrategy paths, pool
    initialization, and token transfer to the configured recipient.
14. Persist the unsigned transaction, quote, decoded parameters, receipt, and
    verification results under `research/launches/`.

The disabled path must produce the same calldata and behavior as the existing
direct-launch builder. The atomic-buy path must not mutate the existing
post-launch buy or sell scripts.

## Failure and security behavior

The build must fail closed for:

- Wrong chain ID or missing RPC provider.
- Missing or empty bytecode at any official address.
- UniversalRouterStrategy `launcher()` mismatch.
- Unsupported strategy or router address.
- Predicted token address already deployed.
- Invalid metadata, fee beneficiary, recipient, salt, or amount.
- Uninitialized or unexpected pool state.
- Zero or missing deterministic output.
- Slippage outside the configured basis-point range.
- Deadline already expired or too short for the configured execution mode.
- Mismatch among transaction value, native amount, and buy amount.
- Missing explicit output recipient or use of a `TAKE_ALL` route.
- Failed gas estimation or full transaction simulation.

No secret, private key, RPC URL, or signed transaction payload containing a
secret may be printed or committed.

## Testing

Tests will be added before implementation code and must demonstrate a failing
contract first.

### Unit and encoding tests

- Disabled atomic-buy configuration remains equivalent to direct launch.
- Enabled configuration emits the expected outer three-call multicall.
- The predicted token uses the creator EOA graffiti, not the strategy address.
- Nested `UniversalRouterConfig` and route fields round-trip through ABI
  decode/re-encode.
- The pool key, `zeroForOne`, exact input, minimum output, and explicit `TAKE`
  recipient are correct.
- Exact-sum native accounting rejects overfunded and underfunded batches.
- Zero recipients, zero amounts, expired deadlines, invalid slippage, and
  `TAKE_ALL` are rejected.

### Robinhood fork tests

Using a pinned Robinhood block and the current official deployments:

- Predict and simulate a new token launch plus atomic buy.
- Confirm the token address equals the direct EOA prediction.
- Confirm both official distribution events are emitted.
- Confirm the pool is initialized and the recipient receives tokens.
- Confirm the launcher and UniversalRouterStrategy retain no native balance
  after a successful exact-sum route.
- Confirm a minimum-output failure reverts the entire launch and buy atomically.
- Confirm a wrong strategy launcher immutable, wrong router, or malformed route
  fails before broadcast.

No funded live deployment is part of the implementation test suite.

## Deliverables

- Optional `atomicBuy` schema and example configuration.
- Official UniversalRouterStrategy ABI/config encoder.
- Nested v4 route builder shared with existing buy encoding where possible.
- Atomic launch build, simulation, and explicit execution scripts.
- Unit tests and Robinhood fork tests.
- Updated protocol map, runbook, and security notes.
- Machine-readable launch evidence for dry-run and any explicitly authorized
  later live execution.

## Boundaries

- No custom Solidity helper contract.
- No third-party launch website, backend, API, or private frontend API.
- No CCA/Crowd auction behavior.
- No live transaction in this phase without a separate explicit execution
  request after implementation verification.

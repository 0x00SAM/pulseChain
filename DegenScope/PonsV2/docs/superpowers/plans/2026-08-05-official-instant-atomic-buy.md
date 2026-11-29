# Official Instant Launch Atomic Buy Implementation Plan

> Historical Uniswap-donor plan. The active Pons V2 contract is documented in
> `../../../README.md` and `../../OPERATOR_RUNBOOK.md`.

**Goal:** add an optional official UniversalRouterStrategy one-shot ETH buy to
the existing Robinhood Instant Launch tooling, verify it locally and by fork,
then perform one explicitly requested live Alchemy-backed deployment.

**Design correction:** the pool does not exist before the launch transaction.
The buy minimum therefore comes from the official InstantLaunchStrategy
initial-position formula and Uniswap v3/v4 exact swap math, not a pre-launch
Quoter call. The resulting route remains atomic and exact-sum.

## Tasks

### 1. Extend configuration and dependencies

- Add optional `atomicBuy` schema with positive ETH amount, explicit recipient,
  integer slippage basis points, and deadline seconds.
- Add the direct `@uniswap/v3-sdk` dependency used for the official integer
  TickMath/SwapMath implementation.
- Add a fresh-token atomic-launch example without secrets.

### 2. Implement deterministic Instant Launch buy math

- Add the official constants and formula for `positionLiquidity`.
- Compute the single-range exact-input ETH-to-token output with the SDK's
  integer rounding behavior.
- Add invariant checks for supported initial tick, positive liquidity, and
  nonzero output.

### 3. Implement official atomic calldata construction

- Refactor the existing Universal Router builder so the nested V4 route can be
  reused independently of the top-level `execute` call.
- Encode `UniversalRouterConfig(router, recipient, route)` and
  `distributeWithNative` using the official launcher ABI.
- Append the native distribution to the existing official create/distribute
  calls, enforce exact transaction/native amount equality, and preserve the
  creator EOA in the token prediction graffiti.
- Validate the live UniversalRouterStrategy launcher immutable and all official
  bytecode before returning a build.

### 4. Add scripts and evidence output

- Add build, simulation, and explicit execution scripts for the atomic path.
- Simulation must check predicted-token emptiness, gas estimation, and full
  `eth_call` success before any broadcast.
- Execution must use the configured Alchemy/Chainstack RPC, require the live
  confirmation flag, wait for the receipt, and verify token/pool/buy evidence.

### 5. Test-first verification

- Add failing unit tests for config validation, deterministic output, route
  encoding, exact-sum native accounting, and outer three-call ordering.
- Run the targeted test red before implementation, then implement and run it
  green.
- Run build, full tests, and a fork/read-only simulation where the environment
  supports it. Record unsupported fork limitations explicitly.

### 6. Live retest and documentation

- Use an unused name/symbol/salt and the user's configured EOA with Alchemy,
  never the public RPC fallback.
- Execute only after build, simulation, and receipt checks pass.
- Persist sanitized launch evidence under `research/launches/`.
- Update README, protocol map, runbook, and security notes to describe the
  official route and the deterministic pre-launch quote limitation.

No commit, push, or live transaction other than the explicitly requested test
deployment is part of this plan.

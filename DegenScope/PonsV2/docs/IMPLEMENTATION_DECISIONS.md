# Pons V2 Implementation Decisions

Append decisions that correct ownership or scope assumptions used by the Pons V2
standalone coordinator. Do not record secret values.

## PD-001 — Keep signer configuration isolated from the Uniswap subsystem

- **Decision:** Reuse the same EOA identities, while keeping Pons signer lookup
  under `PONS_V2_SIGNER_<ALIAS>_PRIVATE_KEY` only.
- **Planned contract:** The original task prompt asked to preserve donor
  `UNISWAP_SIGNER_*` environment names.
- **Observation and evidence:** The user clarified that the wallets are the same
  EVM wallets and separately required the two subsystems to remain uncoupled.
  `PonsV2/src/signers.ts` reads only the Pons namespace; the isolation test
  confirms donor variables are not a fallback. No Uniswap package or runtime
  environment loader is used by the Pons package.
- **Resolution:** Preserve wallet identities, not donor variable names or donor
  env-file lookup. Configure the corresponding keys locally in the Pons-only
  environment. No signer migration alias is provided.
- **Changed paths:** This decision log, Pons signer examples/docs/tests, and the
  signer section of the standalone coordinator prompt.
- **Downstream impact:** Operators must provide the five creator/buyer EOA keys
  through Pons-specific environment names before running a dry-run or launch.
- **Verification:** Re-inspected the signer resolver, `.env.example`, runbook,
  runtime import graph, and isolation regression test. No key values were read
  into this record.
- **Rollback or disable:** Remove the Pons signer values from the local Pons
  environment; no Pons signer becomes reachable through Uniswap configuration.
- **Status / residual owner:** Resolved for this implementation; no residual
  owner.

## PD-002 — Read WSS-observed state from the WSS provider

- **Decision:** Read block-tagged state through the same WSS client that supplied
  the observed head.
- **Observation and evidence:** The selected HTTP and WSS endpoints reported
  heads separated by 4 to 10 blocks. Read-only `currentSnipeTaxBps` at the WSS
  head succeeded through the WSS provider. Waiting for HTTP to catch up delayed
  and then blocked the coordinator at the first observed head.
- **Resolution:** Check the WSS chain ID, use the same WSS client for
  block-tagged tax, exemption, launch-identity, curve-snapshot, and final
  simulation reads, and retain the existing 200 ms HTTP fallback when WSS is
  unavailable.
- **Changed paths:** `PonsV2/src/tax-gate.ts`, `PonsV2/src/coordinator.ts`,
  `PonsV2/test/tax-gate.test.ts`, README, and operator runbook.
- **Downstream impact:** First-zero-head reads no longer wait for a separate
  HTTP endpoint to reach the WSS block. Dispatch still uses four independent
  Pons EOA wallet clients.
- **Verification:** WSS and HTTP returned different current heads; WSS
  `currentSnipeTaxBps` reads succeeded on chain 4663. The full no-broadcast
  simulation completed through creator launch simulation and all four
  synchronized buyer gas/`eth_call` simulations at WSS tax-release head
  `72134299`; the four send stubs were never called.
- **Rollback or disable:** Remove the configured WSS endpoint to use the
  existing 200 ms HTTP new-head poll.
- **Status / residual owner:** Resolved; final verification is recorded in the
  task completion report. No residual owner.

## PD-003 — Bypass cached block numbers in the HTTP tax-head poll

- **Decision:** Request an uncached block number for each HTTP head poll used by
  the zero-tax gate.
- **Planned contract:** The HTTP fallback polls every 200 ms and evaluates taxes
  only when a new head is observed.
- **Observation and evidence:** The live Elon launch at block `75008557` had
  zero tax for all four non-exempt buyer recipients at the first sampled
  all-zero head, block `75008584` at launch timestamp plus 3 seconds. The
  coordinator timed out at launch timestamp plus 5 seconds. The installed
  viem `2.55.10` client defaults `cacheTime` to its 4,000 ms polling interval,
  and `getBlockNumber()` uses that cache unless overridden. Sanitized evidence:
  `playground/out/pons_elon_main_simulation/historical-tax-profile.json` and
  `playground/out/pons_elon_main_simulation/launch-live-summary.json`.
- **Resolution:** Set `cacheTime: 0` on the HTTP head poll so each permitted
  200 ms poll reaches the configured RPC and can observe the first zero-tax
  head. Tax reads remain block-tagged and happen only after a changed head.
- **Changed paths:** `PonsV2/src/tax-gate.ts`,
  `PonsV2/test/tax-gate.test.ts`, and this decision log.
- **Downstream impact:** The existing HTTP fallback can observe a short live
  tax window without waiting for viem's unrelated default cache interval. WSS
  transport and buyer dispatch behavior are unchanged.
- **Verification:** Independently re-inspected the HTTP poll and launch-to-batch
  feed ownership. The TypeScript build and all 35 Pons V2 tests passed,
  including the regression asserting `cacheTime: 0`.
- **Rollback or disable:** Revert the `cacheTime: 0` argument to restore viem's
  default cache behavior; no configuration or signer change is required.
- **Status / residual owner:** Resolved for the current Pons V2 task; no
  residual owner.

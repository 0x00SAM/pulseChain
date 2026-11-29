# Multi-Buyer Instant Launch Coordinator Implementation Plan

> Historical Uniswap-donor plan. The active Pons V2 contract is documented in
> `../../../README.md` and `../../OPERATOR_RUNBOOK.md`.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task with verification checkpoints.

**Goal:** Add an automatic and manual off-chain coordinator that consumes a verified Robinhood Instant Launch handoff, preserves creator-first ordering, and executes fixed-ETH buys from multiple controlled EOAs through the official Universal Router.

**Architecture:** The existing launch/atomic-buy code remains the launch truth owner and produces a typed, persisted `VerifiedLaunchHandoff`. A new coordinator consumes that handoff, resolves signer aliases from environment-only private keys, quotes and simulates each exact-input buyer transaction, waits for any required post-launch creator buy, then submits secondary EOAs concurrently. No custom contract, pre-signed transaction pool, or duplicate launch event discovery is added.

**Tech Stack:** TypeScript, strict TypeScript, viem, Zod, official `@uniswap/liquidity-launcher-sdk`, official Universal Router/V4 SDK, Node test runner, Alchemy or Chainstack RPC.

## Global Constraints

- Robinhood Chain ID is `4663`.
- RPC must come from `ROBINHOOD_RPC_HTTP`, `ROBINHOOD_ALCHEMY_HTTP_1`, or `ROBINHOOD_HTTP_URL`; no public RPC fallback.
- Private keys are environment-only under `PONS_V2_SIGNER_<ALIAS>_PRIVATE_KEY`; never place them in JSON, handoffs, logs, or errors.
- All ETH and token amounts remain decimal strings or `bigint`; no floating-point arithmetic.
- The existing launch layer owns token prediction, launch simulation, receipt verification, and pool initialization verification.
- The coordinator consumes a verified handoff and does not rediscover or re-decode launch events.
- Dry-run is the default; live sends require `--confirm-live`.
- Secondary buyers are independent EOAs with independent nonces and wallet clients.
- No live multi-buyer broadcast is part of this implementation unless separately authorized.
- Do not commit or push changes without explicit current-turn authorization.

---

### Task 1: Add configuration and verified handoff contracts

**Files:**
- Modify: `Uniswap/src/network.ts`
- Create: `Uniswap/src/handoff.ts`
- Modify: `Uniswap/src/io.ts`
- Test: `Uniswap/test/coordinator-config.test.ts`

**Interfaces:**
- `CoordinatorConfig` is the inferred Zod type for the optional `coordinator` launch section.
- `VerifiedLaunchHandoff` contains `schemaVersion`, `status`, `chainId`, `token`, `poolId`, `poolKey`, `launchTransaction`, `launchBlock`, `creator`, and `creatorBuy`.
- `readHandoff(path: string): Promise<VerifiedLaunchHandoff>` parses and validates persisted handoffs.
- `writeHandoff(path: string, handoff: VerifiedLaunchHandoff): Promise<void>` uses the existing JSON writer.

- [ ] **Step 1: Write the failing configuration and handoff tests**

```ts
test('accepts fixed ETH amounts and signer aliases for multiple buyers', () => {
  const config = launchConfigSchema.parse({
    name: 'Example', symbol: 'EX', metadata: { description: '', website: '', image: '', extraData: '0x' },
    creatorFeesEnabled: false, salt: `0x${'01'.repeat(32)}`,
    coordinator: {
      enabled: true,
      creatorBuy: { mode: 'inLaunch' },
      buyers: [
        { id: 'buyerA', signer: 'buyerA', amountWei: '100000000000000', slippageBps: 100, recipient: 'self', deadlineSeconds: 120 },
        { id: 'buyerB', signer: 'buyerB', amountWei: '50000000000000', slippageBps: 50, recipient: 'self', deadlineSeconds: 120 },
      ],
      abortSecondaryOnCreatorFailure: true,
    },
  })
  assert.equal(config.coordinator?.buyers[0]?.amountWei, '100000000000000')
})

test('rejects duplicate buyer IDs and signer aliases', () => {
  const invalid = {
    name: 'Example', symbol: 'EX', metadata: { description: '', website: '', image: '', extraData: '0x' },
    creatorFeesEnabled: false, salt: `0x${'01'.repeat(32)}`,
    coordinator: {
      enabled: true, creatorBuy: { mode: 'inLaunch' }, abortSecondaryOnCreatorFailure: true,
      buyers: [
        { id: 'buyerA', signer: 'buyerA', amountWei: '1', slippageBps: 100, recipient: 'self', deadlineSeconds: 120 },
        { id: 'buyerA', signer: 'buyerA', amountWei: '2', slippageBps: 100, recipient: 'self', deadlineSeconds: 120 },
      ],
    },
  }
  assert.throws(() => launchConfigSchema.parse(invalid))
})

test('rejects an unverified or wrong-chain handoff', async () => {
  await assert.rejects(readHandoff('test/fixtures/unverified-handoff.json'))
})
```

- [ ] **Step 2: Run the focused tests and verify the expected missing-contract failure**

Run: `npm test -- test/coordinator-config.test.ts`

Expected: FAIL because the coordinator schema and handoff reader do not yet exist.

- [ ] **Step 3: Implement the Zod coordinator schema and handoff reader**

Add these exact configuration rules:

```ts
coordinator: z.object({
  enabled: z.boolean().default(true),
  handoffOut: z.string().min(1).optional(),
  creatorBuy: z.object({
    mode: z.enum(['inLaunch', 'postLaunch']),
    amountWei: positiveIntegerStringSchema.optional(),
    signer: signerAliasSchema.optional(),
    slippageBps: z.number().int().min(0).max(9_999).default(100),
    recipient: z.union([z.literal('self'), addressSchema]).default('self'),
    deadlineSeconds: deadlineSchema.default(120),
  }),
  buyers: z.array(buyerSchema).default([]),
  abortSecondaryOnCreatorFailure: z.boolean().default(true),
}).superRefine(validateCoordinatorInvariants).optional()
```

Require `amountWei` and `signer` for `postLaunch`; require `amountWei` to be absent for `inLaunch`; reject duplicate IDs, duplicate signer aliases, zero recipients, and duplicate buyer entries.

Define the handoff schema with `status: z.literal('verified')`, `chainId: z.literal(4663)`, checksummed-compatible address validation, bytes32 `poolId`, the complete `V4PoolKey`, and creator-buy status/mode.

- [ ] **Step 4: Run focused tests and verify they pass**

Run: `npm test -- test/coordinator-config.test.ts`

Expected: PASS for valid configuration, duplicate rejection, and handoff rejection.

---

### Task 2: Implement environment-only signer aliases

**Files:**
- Create: `Uniswap/src/signers.ts`
- Modify: `Uniswap/.env.example`
- Test: `Uniswap/test/signers.test.ts`

**Interfaces:**
- `normalizeSignerAlias(alias: string): string` returns a safe uppercase environment suffix and rejects path separators, whitespace, punctuation, and empty aliases.
- `signerAccountForAlias(alias: string): Account` reads `PONS_V2_SIGNER_<NORMALIZED_ALIAS>_PRIVATE_KEY` and never returns the secret.
- `signerAddressForAlias(alias: string): Address` derives the public address without logging the key.

- [ ] **Step 1: Write failing signer tests**

Test valid alias normalization, invalid alias rejection, missing-key failure, and public-address derivation using a test-only private key supplied through the process environment during the test. Assert error strings do not contain the private key.

- [ ] **Step 2: Run `npm test -- test/signers.test.ts` and verify RED**

Expected: FAIL because `src/signers.ts` is missing.

- [ ] **Step 3: Implement signer alias resolution**

Use `privateKeyToAccount` from viem. Read only `process.env[environmentName]` at the signer boundary. Do not support private keys inside config, handoff, CLI arguments, or logs.

- [ ] **Step 4: Add placeholder aliases to `.env.example` and run focused tests**

Add:

```bash
PONS_V2_SIGNER_CREATOR_PRIVATE_KEY=
PONS_V2_SIGNER_BUYERA_PRIVATE_KEY=
PONS_V2_SIGNER_BUYERB_PRIVATE_KEY=
```

Run: `npm test -- test/signers.test.ts`

Expected: PASS.

---

### Task 3: Build buyer planning and transaction execution

**Files:**
- Create: `Uniswap/src/coordinator.ts`
- Modify: `Uniswap/src/instant.ts`
- Modify: `Uniswap/src/router.ts` only if a shared exact-input builder interface is needed
- Test: `Uniswap/test/coordinator.test.ts`

**Interfaces:**
- `type BuyerPlan = { id: string; signer: Address; recipient: Address; amountInWei: bigint; expectedAmountOut: bigint; amountOutMinimum: bigint; deadline: bigint; tx: { to: Address; data: Hex; value: bigint } }`.
- `planBuyer(client: PublicClient, handoff: VerifiedLaunchHandoff, buyer: BuyerConfig, signer: Address): Promise<BuyerPlan>` uses the official SDK Quoter and existing `buildExactEthBuy`.
- `executeBuyer(params: { client: PublicClient; buyer: BuyerPlan; account: LocalAccount; confirmLive: boolean }): Promise<BuyerExecutionResult>` estimates gas, runs `eth_call`, and sends only when confirmed.
- `runSecondaryBatch(params: { client: PublicClient; handoff: VerifiedLaunchHandoff; buyers: readonly BuyerConfig[]; confirmLive: boolean }): Promise<readonly BuyerExecutionResult[]>` plans each buyer and dispatches independent buyers concurrently.

- [ ] **Step 1: Write failing coordinator tests**

Cover:

```ts
test('plans one exact-input buyer with configured ETH and explicit minimum output', async () => {
  const plan = await planBuyer(replayClient, verifiedHandoff, buyerConfig, signerAddress)
  assert.equal(plan.amountInWei, 100000000000000n)
  assert.equal(plan.tx.value, 100000000000000n)
  assert.ok(plan.amountOutMinimum > 0n)
})
test('resolves self recipient to the buyer EOA', async () => {
  const plan = await planBuyer(replayClient, verifiedHandoff, { ...buyerConfig, recipient: 'self' }, signerAddress)
  assert.equal(plan.recipient, signerAddress)
})
test('does not dispatch secondary buyers before creator gate completion', async () => {
  const result = await runCoordinator({ ...coordinatorInput, creatorBuyMode: 'postLaunch', confirmLive: false })
  assert.equal(result.creatorGateCompleted, true)
  assert.equal(result.secondaryDispatchStartedAfterCreatorGate, true)
})
test('continues independent secondary results when one buyer fails', async () => {
  const result = await runSecondaryBatch({ ...batchInput, confirmLive: false })
  assert.equal(result.length, 2)
  assert.equal(result.some((item) => item.status === 'failed'), true)
  assert.equal(result.some((item) => item.status === 'simulated'), true)
})
test('dry-run performs simulation but never sends', async () => {
  const result = await runSecondaryBatch({ ...batchInput, confirmLive: false })
  assert.equal(result.every((item) => item.transaction === undefined), true)
})
```

- [ ] **Step 2: Run the focused coordinator tests and verify RED**

Run: `npm test -- test/coordinator.test.ts`

Expected: FAIL because the coordinator interfaces do not exist.

- [ ] **Step 3: Implement buyer planning**

For each configured buyer:

1. Resolve the signer address and `self` recipient.
2. Read the official v4 quote for the supplied exact ETH amount.
3. Compute `amountOutMinimum = amountOut * (10000 - slippageBps) / 10000` with `bigint`.
4. Set a deadline from current Unix time plus configured seconds.
5. Build the official Universal Router `V4_SWAP` transaction with the handoff pool key.
6. Reject zero output, expired deadline, insufficient balance for input, or nonpositive minimum output.

- [ ] **Step 4: Implement creator-first and concurrent secondary execution**

Use one wallet client per signer alias. For `inLaunch`, return a completed creator gate from the handoff without sending. For `postLaunch`, plan and execute the creator buy, await a successful receipt, and only then call `Promise.allSettled` over secondary execution. Preserve per-buyer errors and never claim a failed receipt succeeded.

- [ ] **Step 5: Run focused tests and verify GREEN**

Run: `npm test -- test/coordinator.test.ts`

Expected: PASS with no private key or RPC URL in test output.

---

### Task 4: Produce and consume verified launch handoffs

**Files:**
- Create: `Uniswap/src/launch-handoff.ts`
- Modify: `Uniswap/scripts/execute-atomic-instant-launch.ts`
- Modify: `Uniswap/scripts/execute-instant-launch.ts`
- Test: `Uniswap/test/handoff.test.ts`

**Interfaces:**
- `buildVerifiedHandoff(params: { token: Address; poolId: Hex; poolKey: V4PoolKey; launchHash: Hex; launchBlock: bigint; creator: Address; creatorBuy: CreatorBuyHandoff }): VerifiedLaunchHandoff`.
- `assertHandoffStructure(handoff: VerifiedLaunchHandoff): void` checks chain, nonzero fields, token/pool consistency, and creator-buy mode.

- [ ] **Step 1: Write failing handoff tests**

Test that a successful atomic-launch result produces `creatorBuy.mode = 'inLaunch'` and `status = 'confirmed'`, while a direct launch result can produce `creatorBuy.mode = 'postLaunch'` only when configured. Test malformed handoffs fail before coordinator calls.

- [ ] **Step 2: Run `npm test -- test/handoff.test.ts` and verify RED**

Expected: FAIL because the reusable handoff producer does not exist.

- [ ] **Step 3: Extract handoff production from existing execution scripts**

Keep existing launch verification in the launch scripts/module. After the existing receipt, bytecode, supply, output, and pool checks pass, construct the handoff and persist it with `handoffOut`. Do not move launch verification into `coordinator.ts`.

- [ ] **Step 4: Run focused handoff tests and existing launch tests**

Run: `npm test -- test/handoff.test.ts test/instant-launch.test.ts test/atomic-instant-launch.test.ts`

Expected: PASS.

---

### Task 5: Add automatic and manual coordinator commands

**Files:**
- Create: `Uniswap/scripts/execute-coordinated-launch.ts`
- Create: `Uniswap/scripts/execute-coordinator.ts`
- Modify: `Uniswap/package.json`
- Create: `Uniswap/config/instant-coordinated-launch.example.json`
- Create: `Uniswap/config/buyer-batch.example.json`

**Interfaces:**
- `npm run execute:coordinated-launch -- --config ... [--confirm-live]` runs existing launch execution, writes the handoff, and invokes the coordinator when enabled.
- `npm run execute:coordinator -- --handoff ... --config ... [--confirm-live]` consumes a persisted verified handoff and runs only the coordinator.

- [ ] **Step 1: Write failing CLI integration tests**

Test argument validation: automatic command requires a launch config; manual command requires both handoff and buyer config; neither command may broadcast without `--confirm-live`.

- [ ] **Step 2: Run the CLI test and verify RED**

Expected: FAIL because the commands and package scripts do not exist.

- [ ] **Step 3: Implement automatic command**

Use the existing direct/atomic build and simulation functions. When the launch completes, pass the in-memory handoff to `runCoordinator`; persist the handoff and combined result artifact. Do not reconstruct launch state from Blockscout or duplicate launch event scanning.

- [ ] **Step 4: Implement manual command**

Read and validate the handoff, parse the buyer-only config, resolve signer aliases, and run dry-run or confirmed execution. Persist `coordinator-<handoff>-<timestamp>.json` without secrets.

- [ ] **Step 5: Add package scripts and examples**

Add:

```json
"execute:coordinated-launch": "tsx scripts/execute-coordinated-launch.ts",
"execute:coordinator": "tsx scripts/execute-coordinator.ts"
```

Examples use placeholder addresses/aliases and fixed string amounts only.

- [ ] **Step 6: Run build and CLI tests**

Run: `npm run build && npm test`

Expected: PASS.

---

### Task 6: Add dry-run replay coverage and documentation

**Files:**
- Create: `Uniswap/test/fixtures/ptat-verified-handoff.json`
- Modify: `Uniswap/docs/OPERATOR_RUNBOOK.md`
- Modify: `Uniswap/docs/SECURITY_NOTES.md`
- Modify: `Uniswap/README.md`
- Test: `Uniswap/test/coordinator-replay.test.ts`

**Interfaces:**
- The replay fixture is the sanitized verified PTAT handoff and contains no secret or RPC URL.
- Replay tests use multiple signer aliases supplied only by the test process and `confirmLive = false`.

- [ ] **Step 1: Write the failing replay test**

Assert that multiple configured buyers produce plans and simulations, no send function is called in dry-run mode, and total configured ETH is reported per buyer.

- [ ] **Step 2: Run the replay test and verify RED**

Expected: FAIL because the fixture and coordinator replay integration do not exist.

- [ ] **Step 3: Add sanitized fixture and documentation**

Document the automatic command, manual recovery command, signer environment naming, creator-first gate, fixed ETH amounts, slippage behavior, failure policy, and the explicit `--confirm-live` boundary.

- [ ] **Step 4: Run replay, build, tests, and whitespace checks**

Run:

```bash
npm run build
npm test
git diff --check
```

Expected: all tests pass, no secrets appear in output or tracked files.

---

### Task 7: Final environment-backed dry-run verification

**Files:**
- No production source changes; use the Pons V2 environment variables.
- Evidence: `Uniswap/research/launches/coordinator-dry-run-*.json`

- [ ] **Step 1: Load only the user-provided signer environment**

Load the Pons V2 signer variables without printing their contents. Set `ROBINHOOD_RPC_HTTP` to the configured endpoint, never a public endpoint.

- [ ] **Step 2: Run manual coordinator dry-run against the verified PTAT handoff**

Run with `--confirm-live` omitted. Verify all configured signer addresses, per-buyer ETH amounts, quotes, minimum outputs, deadlines, gas estimates, and simulations.

- [ ] **Step 3: Inspect evidence for secret leakage**

Search generated artifacts for private-key-like values and RPC credentials. Confirm the output contains only public addresses, transaction calldata, quote data, and simulation statuses.

- [ ] **Step 4: Run final build/test gates**

Run `npm run build`, `npm test`, and `git diff --check`. Report any unavailable RPC or unfunded signer as a dry-run blocker; do not broadcast a live multi-buyer batch.

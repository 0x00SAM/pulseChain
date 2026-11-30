# PulseChain Pre-Investment Security Audit Playbook

A repeatable, evidence-driven methodology for auditing PulseChain (`chainId = 369`) DeFi protocols before committing capital. Built from lessons learned auditing the six-contract Opus Ecosystem.

---

## 1. Two-Phase Threat Model

Split every pre-investment audit into two explicit phases so public exploits and insider/admin risks are never conflated:

### Phase A — Public / Permissionless Attack Surface (Run First)
- **Assumption:** Owners, admins, resolvers, and arbitrators are temporarily given the benefit of the doubt.
- **Who is in scope:** Any unprivileged EOA or smart contract, **plus any role anyone can assume permissionlessly** (e.g., optimistic outcome proposers/disputers posting a bond, permissionless keepers/cleanup callers, public wager creators/challengers).
- **Boundary rule:** If a public attack relies on a privileged role *doing nothing* (e.g., an optimistic proposal going undisputed, or a resolver missing a 90-day timeout), still grade the public entry point in Phase A and explicitly flag the dependency.
- **PoC discipline:** Phase A fork tests **must not** `vm.prank` any owner, admin, resolver, or arbitrator address (verify with `grep -rn "prank" test test_ir`).

### Phase B — Privileged / Adversarial Roles (On User Go-Ahead)
- **Assumption:** Every owner, admin, multisig, resolver, and arbitrator is **adversarial** (or compromised).
- **Who is in scope:** All `onlyOwner`, `onlyAdmin`, `onlyResolver`, `onlyArbitrator` functions, fee/exemption setters, pair list mutations, recipient changes, `rescue*` functions, and upgrade/pause levers.
- **Deliverable:** Exact worst-case damage each privileged EOA can inflict today (e.g., honeypot sells, draining escrow, bricking withdrawals, shifting reflection balances).

---

## 2. Environment Setup & Bytecode Verification

Never trust a repository copy or explorer UI alone—prove the audited source matches deployed on-chain bytecode.

1. **Isolated Audit Workspace:** Create `<Protocol>/audit/` with `src/` (byte-identical copies verified via `sha256sum`), `test/`, `test_ir/`, `scripts/`, `evidence/`, `reports/`, `notes/`. Add `out*/`, `cache*/`, `lib/` to `.gitignore`.
2. **Fetch Exact Compiler Settings:** Query Sourcify v2 API (`https://sourcify.dev/server/v2/contract/369/<addr>?fields=metadata`) for `optimizer` (`enabled`, `runs`), `viaIR`, `evmVersion`, and `bytecodeHash`.
3. **Multi-Profile `foundry.toml`:** Contracts in the same ecosystem often use different optimizer/viaIR settings (e.g., `200 runs, no viaIR` vs. `1 run, viaIR`). Split them into `[profile.default]` and `[profile.ir]` with `skip` lists so each compiles with its exact deployment profile.
4. **Prevent Duplicate-Symbol Collisions:** Multi-file ecosystems frequently copy `Context`, `Ownable`, or `IERC20` into multiple files. Keep Foundry tests decoupled by defining minimal local interfaces (`IRouter`, `IERC20Min`, `IProtocol`) and calling the deployed addresses on the fork.
5. **Runtime Bytecode Check:** Strip the CBOR metadata tail (last 2 bytes = length) and mask `immutableReferences` from `forge inspect`/`out/` artifacts, then compare byte-for-byte against `cast code <addr>`. Require **`match`** or **`match-modulo-immutables`** before proceeding.

---

## 3. PulseChain Mainnet RPC & Fork Engineering

PulseChain public RPCs have distinct quirks that will break naive scripts or parallel `forge test` runs:

| Endpoint | Archive State (`eth_call` / `eth_getStorageAt` at pinned block) | `eth_getLogs` Limits & Quirks | Best Use |
|---|---|---|---|
| `https://rpc.pulsechain.com` | **Yes** (serves historical state cleanly) | Allows wide block ranges for single-topic queries, **but** drops/truncates responses (`{"jsonrpc":"2.0","id":N`) on multi-topic OR-arrays or heavy bursts; times out on large `eth_call` batches (>20 calls). | Pinned `eth_call` / `eth_getBalance` / `eth_getStorageAt` (in small batches of ≤ 10 owners / 20 calls), single-topic `cast logs`, and Anvil upstream. |
| `https://pulsechain-rpc.publicnode.com` | **No** (pruned; returns `missing trie node` on recent historical blocks) | Hard cap of **50,000 blocks** per `eth_getLogs` query; times out on batched `eth_getLogs`, **but** handles 50k-block OR-array queries in ~0.8s with ≤ 4 concurrent workers. | Fast `eth_getLogs` scanning in 49,999-block chunks with `ThreadPoolExecutor(max_workers=4)`. |

### Speeding Up Mainnet-Fork PoCs (`forge` + `anvil`)
- Contracts with dividend-distributor loops (e.g., `process(500000)` iterating hundreds of shareholders) trigger thousands of `eth_getStorageAt` calls per test. Running `forge test` directly against public RPCs causes burst timeouts.
- **Solution:** Launch a throttled local Anvil fork pinned to the snapshot block:
  ```bash
  anvil --fork-url https://rpc.pulsechain.com \
        --fork-block-number <PIN> \
        --compute-units-per-second 300 \
        --retries 10 --timeout 45000 --port 8545
  ```
- Support `FORK_URL` in `ForkBase` (`vm.envOr("FORK_URL", string("pulse"))`) and run `FORK_URL=http://127.0.0.1:8545 forge test -vv -j 1`. Anvil caches fetched storage slots in RAM—subsequent runs execute in **milliseconds**.

---

## 4. Live State Snapshot & Solvency Reconciliation

Pin one block number (`PIN`) at the start of the audit and run all reads and fork PoCs at `PIN`:

1. **Snapshot Script (`scripts/snapshot.sh`):** Read all owners, admins, resolvers, arbitrators, fee rates/caps, swap thresholds, LP pair lists/reserves, distributor counters, and contract balances.
2. **Solvency Check to the Wei:** For every escrow/market/staking contract, verify:
   $$\text{address(this).balance} \ge \sum \text{tracked liabilities}$$
   Never assume a balance surplus over user pools is "free"—decompose it into protocol fees, active bonds, and referral liabilities.
3. **Struct Tuple Verification:** When decoding complex structs via `cast call`, verify field order directly against the Solidity `struct` definition (misaligned tuples silently decode garbage into `uint256` fields).

---

## 5. Approval & Allowance Exposure Workstream

Always answer: *"Can anyone—public or privileged—spend token approvals I have already granted?"*

1. **Source Audit:** Grep all `transferFrom`, `approve`, `_allowances`, `permit`, and `delegatecall` sites.
   - Confirm whether any `transferFrom(from, ...)` accepts an arbitrary `from` (vs. hardcoded `msg.sender`).
   - Check outgoing approvals granted by protocol contracts (e.g., constructor max-approval to PulseX router).
   - Check for `ERC20Permit` signature replay or proxy upgradeability.
2. **On-Chain `Approval` Event Scan (`scripts/approvals_scan.sh`):**
   - Scan topic `0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925` from each token's deployment block to `PIN` across ecosystem tokens + `PLSX` + `WPLS`.
   - Check **both** privileged EOAs (owners, admins, resolver, arbitrators) and protocol contracts/distributors.
   - **Always include a positive control** (e.g., known user approvals to a staking contract) so a `0` result for privileged EOAs proves the scanner works.
   - Compute live exposure per `(owner, spender, token)` at `PIN`: $\text{exposure} = \min(\text{allowance}, \text{balanceOf})$.
   - **Immediate escalation rule:** If any third-party user has a live non-zero allowance to a privileged EOA, surface it immediately even during Phase A.
3. **Negative-Control Fork PoC:** Pick a real holder with a live unlimited allowance from the scan and verify on the fork that an attacker cannot pull their tokens.

---

## 6. Static Analysis & Manual Review Checklists

Run `aderyn` over `src/` (excluding `lib/`, `out*/`, `test*/`) and triage every detector hit into: **Confirmed Finding**, **Phase B Centralization**, **Duplicate**, or **False Positive** (with reason).

### Per-Archetype Public Attack Checklist

- **Fee / Dividend Tokens (OPUS/CODA style):**
  - Swap trigger condition (`msg.sender != pair` vs. `from != pair`) and `amountOutMin = 0` MEV exposure.
  - `DividendDistributor` accounting: does `setShare` / `process` overwrite `totalExcluded` before paying? Do 30k-gas `.call` failures or balance-capped payouts permanently wipe unpaid dividends?
  - Instantaneous multiplier gaming: can a zero-tax token (or flash loan) be passed wallet-to-wallet (`A → B → C`) to lock boosted share weights until `process()` cycles back?
  - Dust-holder array bloat slowing `process()` rotation.
- **Reflection Tokens (SMAUG style):**
  - `swapTokensForPLS` / buyback / LP-add: `amountOutMin = 0`, `try/catch` asymmetry (does a swap failure brick all sells?), and splitting `address(this).balance` instead of swap delta.
  - `_getCurrentSupply` fallback edge cases and `totalSupply()` vs. `0x…369` burn semantics.
- **Staking & Rebate Vaults:**
  - `receive()` behavior when `totalWeightedStake == 0` (does it revert and break downstream fee pushes?).
  - `_initDebts` vs. `_releaseUndistributed` ordering (first-depositor / zero-weight reward capture).
  - Flat tier rebates (`stakingRebateBps`) independent of stake size → minimum stake unlocking max discount on unlimited downstream volume.
- **Optimistic Prediction Markets:**
  - Undisputed false outcome profitability (`requiredBond` vs. `settlementPool` after `resolutionDeadline`).
  - Single-dispute veto forcing resolver dependency (`DISPUTE_TIMEOUT` lockup).
  - `DISPUTE_CAP` Sybil bond-share dilution.
  - AMM rounding direction in constant-product `_quoteBuy` / `_quoteSell` and `netCollateral` reduction on partial sells.
  - Solvency across `claim`, `claimResidualLiquidity`, `claimVoidRefund`, `claimAbandoned`.
- **P2P Wager Escrows:**
  - Push-payment `require(ok)` to counterparties (`_returnVoteDeposit`, `_voidBoth`, `_resolve`): a reverting contract party permanently bricks honest party resolution/refunds.
  - State machine transitions (`Created → Active → Voting → Arbitration → Resolved/Voided/Cancelled`) for double-refunds or stuck funds.
  - Self-referral via second wallet (`referrer != user` only).

---

## 7. Quantitative Reality Check (Preventing False Alarms)

Before grading an economic/MEV issue High or Critical, compute **Stake Required vs. Max Takeaway** on live state:
1. **Tax vs. Impact:** On taxed PulseChain tokens (5%–6.5% per side = 10%–13% round-trip), sandwiching small `swapThreshold` swaps (e.g., 1–10 bps price impact) is **net negative** for attackers.
2. **Accumulator Watermarks:** Dividend accumulators (`totalExcluded`) block attackers from draining *already-accrued* rewards—they only affect *future* distributions.
3. **Fee Rebates vs. Principal:** Fee discounts only reduce the attacker's own fee on winnings; they cannot extract principal or other users' funds.

Grade **Critical** only when an attacker can unconditionally steal or permanently freeze user principal; **High** when principal theft/freeze requires realistic preconditions or wipes accrued rewards; **Medium** for bounded/conditional extraction, MEV, or core-flow griefing.

---

## 8. Report & Repository Deliverables

Structure `AUDIT_REPORT.md` for an investor audience first, engineers second:
1. **One-Page Investor Summary:** Per-contract risk verdict, "What an attacker can do today" table, Top 5 risks in plain language, and Approval Exposure summary.
2. **Scope, Bytecode Verification & Role Boundary Table.**
3. **Findings (Critical → High → Medium → Low → Informational):** Each with `file:line` links, Live/Latent status citing `state_<PIN>.json`, Actor, Preconditions, PLS-denominated Impact, PoC test name + result, and Recommended Fix.
4. **Deferred to Phase B:** Titles only of privileged vectors spotted during review.
5. **Appendices:** Aderyn triage table, live state summary, approval exposure table, and cross-contract Mermaid dependency graph.

Commit all audit files locally (`audit/`, `plan.md`, `PULSECHAIN_AUDIT_PLAYBOOK.md`) with no secrets and no remote push unless explicitly requested.


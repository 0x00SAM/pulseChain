# Opus Ecosystem — contract research baseline

Reviewed: 2026-11-29. Network: PulseChain mainnet, chain ID 369 (0x171), native PLS. Scope: the six contracts listed on the official website. Research only; no wallet connections, approvals, signed transactions, deployments or protocol state changes.

## Evidence and status

- **Verified identity:** all six official addresses resolve to Sourcify records marked Exact Match for creation and runtime bytecode. This is verification provenance, not an independent audit or proof of current configuration.
- **Product description:** economics and user flows below come from official pages. They are not asserted as source-enforced invariants.
- **Blocked:** full Solidity source and ABI retrieval, independent bytecode checks, and live RPC state were not obtained in this research environment. Do not treat this baseline as an implementation specification, exploit assessment, or security clearance.
- Sourcify UI rendered source/ABI loading placeholders; source tab links failed. Legacy repository URLs and v2 API source lookup failed in the available web reader. Direct HTTP attempt could not resolve sourcify.dev in the execution environment. Explorer address/API attempts also failed. No function names, selectors, fees beyond advertised values, active roles, balances or live market counts are invented.

## Contract registry

All six use solc 0.8.20+commit.a1b79de6. Dates below are verification dates, not deployment dates.

| Product | Address | Compilation target | Source viewer details | Verified |
|---|---|---|---|---|
| Opus | [0x9B5a65E37f338ADD1263530DDac8CEc56204bB3a](https://repo.sourcify.dev/369/0x9B5a65E37f338ADD1263530DDac8CEc56204bB3a) | OPUS.sol:OPUS | Optimizer/line count not captured | 2026-05-21 |
| Coda | [0x9F8d74dF6DD3145e858578B0bE1d9B11f41E0A28](https://repo.sourcify.dev/369/0x9F8d74dF6DD3145e858578B0bE1d9B11f41E0A28) | CODA.sol:CODA | 1 file, 639 lines; optimizer 200 runs | 2026-06-01 |
| Smaug | [0xf4754Aa585caBf38537A68660469A17E203D8632](https://repo.sourcify.dev/369/0xf4754Aa585caBf38537A68660469A17E203D8632) | Smaug.sol:SMAUG | 7 files, 769 lines; optimizer 200 runs | 2026-02-12 |
| Smaug Staking | [0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D](https://repo.sourcify.dev/369/0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D) | SmaugStaking.sol:Staking | 1 file, 788 lines; optimizer 1 run | 2026-08-12 |
| Probability Shop | [0xBeE9e50cF2b522D225b2B2115C0c0F2ce2aFE392](https://repo.sourcify.dev/369/0xBeE9e50cF2b522D225b2B2115C0c0F2ce2aFE392) | ProbabilityShop.sol:PredictionMarket | 1 file, 1,235 lines; optimizer 1 run | 2026-08-13 |
| Outcome Exchange | [0x6FaE169714ba3BE839332785291f798d627BCE8c](https://repo.sourcify.dev/369/0x6FaE169714ba3BE839332785291f798d627BCE8c) | WagerMarket.sol:WagerMarket | 1 file, 801 lines; optimizer 1 run | 2026-08-12 |

OPUS viewer also reports deployer 0x6b03b895f0CF0f109e701204Aa89346E295075a3, block 26584534, tx index 21, deployment tx 0x4b4bf1493323c3164b96e1eb8c213c69193e974630e9ce4ad15f0373f3e137c0. This is viewer metadata, not independently confirmed via RPC. Do not infer shared deployer for the other contracts.

## Token layer — advertised economics

[Official token page](https://opuseco.com/tokens) identifies PulseX as the purchase venue. OPUS pays native PLS distributions; CODA pays PLSX. Each advertises 500 bps on buys/sells and zero on ordinary transfers. Automatic payouts are advertised, but trigger conditions, accounting algorithm, exclusions, minimums, gas bounds, funding and reward conversions require source review.

SMAUG advertises an original supply figure of 1 billion and a 650 bps trading fee, with no ordinary transfer fee. Fee allocation in bps of trade value: 350 buyback/burn, 150 holder reflections, 100 vault, 50 permanently burned liquidity. The vault is described as deploying PLS during 10–25% drawdowns. A separate hoard holds yield-producing assets, with proceeds used for buybacks; a further reserve is described as liquidating assets at thresholds for the same purpose. These are stated strategies, not proven automated execution rules or immutable restrictions. A transfer to a burn address does not necessarily reduce ERC-20 totalSupply; verify supply and circulating-supply semantics separately.

SMAUG holdings are advertised to increase OPUS/CODA distribution weights according to the holder's share of circulating SMAUG:

| Minimum share (%) | Multiplier |
|---:|---:|
| below 0.0001 | 1.00 |
| 0.0001 | 1.02 |
| 0.0005 | 1.04 |
| 0.005 | 1.08 |
| 0.015 | 1.10 |
| 0.05 | 1.12 |
| 0.10 | 1.15 |
| 0.25 | 1.17 |
| 0.50 | 1.19 |
| 1.00 | 1.20 |

Verify whether the denominator excludes burns, contract custody, liquidity and staked balances, and whether boost refresh is synchronous or delayed. A multiplier is not a guaranteed yield rate.

## Smaug Staking

[Staking UI](https://opuseco.com/stake) presents duration-weighted rewards and rebates. Published tiers:

| Tier | Days | Weight | Fee rebate |
|---|---:|---:|---:|
| Hatchling | 30–89 | 1x | 5% |
| Drake | 90–179 | 1.5x | 10% |
| Dragon | 180–364 | 2x | 20% |
| Elder Dragon | 365–729 | 3x | 30% |
| Smaug | 730 | 5x | 40% |

The UI lists principal, tier, maturity, pending and claimed amounts. The homepage describes protocol fee revenue and redistributions as rewards. Exact assets, reward checkpoints, custody, early exit, penalties, claim behavior, rebate qualification/aggregation, fee base and actual funding routes remain unresolved. The rebate is not a stated reduction of the full token trade amount.

## Markets — two distinct lifecycle models

[Markets UI](https://opuseco.com/markets) describes both products using native PLS. It distinguishes pooled prediction positions from bilateral escrow.

- Probability Shop (PredictionMarket): binary outcome positions can be bought and sold before market closure. The website describes constant-product pricing and proportional distribution of the pool to winning positions at resolution. UI states include Open, Awaiting and Resolved. Investigate actual reserve math, rounding, initial liquidity, creator authorization, oracle/resolver, settlement, cancellations/refunds, fee and liability accounting, position representation, and whether collateral is sufficient across all transitions.
- Outcome Exchange (WagerMarket): creator proposes terms, odds and offer duration; a counterparty accepts and escrows their side. Both parties submit winner choices after the event; agreement settles, disagreement goes to a stated three-of-five arbitration process. UI states include Active, Open and Completed. Investigate arbiter selection/replacement, timeouts, abstention, quorum, cancellation, refunds, ties, finality, fee recipients, and collateral isolation.

The markets page states that Smaug-based discounts apply across these products via SmaugStaking. Direct dependency addresses and invocation directions must be proven from source and storage; holding vs staking eligibility may differ. No assumption that the market engines use shared escrow or identical fees.

The home page claims non-custodial design and no privileged wallets. Sourcify's storage metadata nevertheless shows an owner-labelled slot for OPUS, CODA, SMAUG, PredictionMarket and WagerMarket; Staking's first visible slot is DURATIONS. OPUS also shows a WPLS-labelled slot. Storage labels alone do not establish owner powers, ownership renunciation, proxy status, or whether staking has privileged roles. Treat this as a verification requirement, not evidence of misconduct or contradiction.

An additional [yield UI](https://opuseco.com/yield) advertises OPUS deposits with configurable reinvestment and reward assets. Its address is not included in the six-contract registry; leave out of scope until independently identified.

## Contract-level evidence still required

| Contract | Source/ABI review targets | Live read-only verification targets |
|---|---|---|
| OPUS | ERC-20 implementation, distribution accounting and helper deployment, swap-back, native payment failure behavior, fee configuration, exclusions, Smaug boost refresh, admin setters | owner/roles if exposed, router/pairs, payout asset and distributor, fee values, excluded addresses, boost config |
| CODA | Compare against OPUS function-by-function; PLSX conversion, reward asset delivery, fee paths and accounting differences | same categories as OPUS plus actual PLSX address |
| SMAUG | reflections, supply changes and burn semantics, buyback conditions, reserve custody, LP handling, fee exemptions and external calls | total supply, burn balances, fee settings, pair/router, vault/hoard/reserve identities and LP recipient |
| Staking | stake records, duration validation, weight calculation, checkpoint/reward accounting, principal withdrawal, penalties, rebates and permissions | token address, reward assets/funders, tier configuration, aggregate weight and locked principal |
| PredictionMarket | lifecycle, market creation, AMM pricing, resolution authority, settlement, cancellation, reentrancy and accounting invariants | market counts/states, resolver/roles, staking address, live fees and recipient configuration |
| WagerMarket | offer/accept, escrow, votes, dispute resolution, quorum, deadlines, refunds and state-machine invariants | arbitrators/roles, staking address, fee settings, wager states and escrow liabilities |

These are research targets, not discovered ABI identifiers.

## Reproducible next-stage procedure

1. Use the [Sourcify v2 API documentation](https://docs.sourcify.dev/docs/api/) and fetch each specific contract's sources, ABI, compilation and deployment information using targeted fields; retain provenance and hash raw artifacts. The documented lookup is GET https://sourcify.dev/server/v2/contract/369/{address}?fields=abi,sources . Validate returned match status and source paths. Do not bulk crawl or rely on the deprecated v1 endpoints.
2. Enumerate public/external functions, modifiers, events, custom errors, constructor args, inheritance, external contracts, proxy/implementation indications, storage and permission-changing paths. Trace each fee and reward flow across files. Preserve license notices; do not republish source without checking licenses.
3. Query an independently available PulseChain RPC (official endpoint in repository knowledge base: https://rpc.pulsechain.com). Confirm eth_chainId, pin block number/hash, get deployed code and use ABI-derived eth_call and eth_getLogs only. Inspect proxy slots where appropriate and verify creation receipts. Record exact block context and raw responses. Never assume a getter exists without ABI confirmation.
4. Reconcile website statements with source and live state, documenting discrepancies, owner powers, any external trust assumptions, and remaining unknowns. Check accounting/rounding/solvency invariants with read-only analysis or isolated local tests if needed; never interact with production contracts for research.
5. Capture an address/dependency graph, function/event catalog and per-contract notes before preparing any implementation. No integration or trading logic is authorized by this research step.

## Primary sources

- https://opuseco.com/ — ecosystem overview and official address list.
- https://opuseco.com/tokens — token economics and holdings multipliers.
- https://opuseco.com/stake — staking tiers and interface.
- https://opuseco.com/markets — market model, pricing and dispute claims.
- https://opuseco.com/yield — additional product, outside registry.
- Six Sourcify records linked in registry.
- https://docs.sourcify.dev/docs/api/ — current API usage.
- [PulseChain knowledge base](../../PULSECHAIN_KNOWLEDGE.md) — existing repository network context.

**Historical handoff status (before the acquisition commit):** six of six identities and verification records inspected; zero of six full source/ABI bodies or live state independently retrieved. Product research complete for the publicly visible descriptions, source-level study outstanding. The authorized next research stage is specified in [HANDOFF.md](HANDOFF.md); do not assume any integration or implementation goal.

# IDE agent task — finish Opus Ecosystem contract research

> Historical task prompt; superseded by the owner's contracts-only instruction. Do not execute its repository-output instructions.

## Assignment and boundaries

Act as a senior Solidity/EVM protocol researcher. Work in `0x00SAM/pulseChain` (https://github.com/0x00SAM/pulseChain). Read this file, [README.md](README.md), [the network knowledge base](../../PULSECHAIN_KNOWLEDGE.md), and applicable repository instructions. Inspect git status and current HEAD first; preserve unrelated work. The prior research commit is 3d91667311bec48fea592a1c82f073b397dbd9d8. The existing baseline contains website descriptions and verification metadata, NOT a completed source review. Your job is to close the outstanding source, ABI and on-chain evidence gaps for all six contracts and commit the resulting research under the exact root directory `Opus Ecosystem/`. Do not build a trading bot, product integration or replacement contracts. Do not modify PumpTires or unrelated files.

Read-only chain interaction exclusively: no private keys, wallet connections, approvals, transaction signing or broadcasts, deployments to public chains, state mutations, exploit execution or financial operations. Local isolated compilation, analysis and tests are allowed, using synthetic state or a read-only fork with no broadcast path. Use public endpoints responsibly, bounded retries and rate limits. This is a public GitHub repository: never commit secrets, private RPC credentials, or third-party source without checking applicable licenses and redistribution rights.

## Canonical scope (chain 369)

| ID | Contract | Address | Primary verified source record |
|---|---|---|---|
| OPUS | OPUS | 0x9B5a65E37f338ADD1263530DDac8CEc56204bB3a | https://repo.sourcify.dev/369/0x9B5a65E37f338ADD1263530DDac8CEc56204bB3a |
| CODA | CODA | 0x9F8d74dF6DD3145e858578B0bE1d9B11f41E0A28 | https://repo.sourcify.dev/369/0x9F8d74dF6DD3145e858578B0bE1d9B11f41E0A28 |
| SMAUG | SMAUG | 0xf4754Aa585caBf38537A68660469A17E203D8632 | https://repo.sourcify.dev/369/0xf4754Aa585caBf38537A68660469A17E203D8632 |
| STAKING | Staking | 0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D | https://repo.sourcify.dev/369/0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D |
| PROBABILITY | PredictionMarket | 0xBeE9e50cF2b522D225b2B2115C0c0F2ce2aFE392 | https://repo.sourcify.dev/369/0xBeE9e50cF2b522D225b2B2115C0c0F2ce2aFE392 |
| OUTCOME | WagerMarket | 0x6FaE169714ba3BE839332785291f798d627BCE8c | https://repo.sourcify.dev/369/0x6FaE169714ba3BE839332785291f798d627BCE8c |

Official product pages: https://opuseco.com/, https://opuseco.com/tokens, https://opuseco.com/stake, https://opuseco.com/markets. The yield page describes an additional product; note it separately but do not expand scope into an unidentified seventh contract. Trace external dependencies needed to explain the six listed contracts.

## WS01 — retrieve and authenticate contract artifacts (6/6)

- Read current Sourcify API documentation at https://docs.sourcify.dev/docs/api/. Use the IDE terminal and curl or Python HTTP clients to retrieve per-contract data from the documented v2 lookup (starting candidate: https://sourcify.dev/server/v2/contract/369/{address}?fields=abi,sources). Verify the current schema and field names; fetch metadata, compiler configuration, sources including all imports, ABI, deployment data, bytecode, match details and storage layout where available. Use targeted requests for missing fields. If unavailable, try official alternative Sourcify endpoints, verified PulseChain explorer sources (including Blockscout API if supported), and project-published verified sources; log exact attempts, HTTP status, errors and timestamps. Do not mistake a viewer placeholder for source.
- Record exact source paths, compilation target, solc version, optimizer, EVM target, constructor arguments, library linking, source/content SHA-256, retrieval provenance and match status. Preserve unmodified artifacts where redistribution is lawful. Otherwise keep references/hashes and local ignored copies with reproducible retrieval.
- Verify deployed runtime via independent RPC, and creation/deployment receipts where obtainable; distinguish immutables, linked libraries and metadata from arbitrary bytecode mismatch. Determine whether each address is a direct deployment, proxy, clone or other delegation pattern using source plus bytecode/storage evidence. Where feasible reproduce compilation using the recorded settings and explain comparison results. Do not silently call verification metadata an independent reproducibility check.

## WS02 — full ABI and source study

Produce a per-contract report. Enumerate every ABI function (including inherited and overloaded functions, getters, receive/fallback), canonical signature, 4-byte selector, mutability, inputs/outputs, units, callers, authorization, relevant modifiers, state reads/writes, external calls, emissions, revert conditions, and source file:line anchors. Enumerate events (topic0, indexed fields), custom errors, storage and constructor configuration; identify significant internal helpers and their callers. Label source-derived facts separately from conjectures. Include dependency addresses, direction and method of calls, and whether dependencies can change. Identify all administrative or privileged entry points, access-control transfers, exemptions, rescue/recovery paths, setters, caps, pause/blacklist/trading controls and upgrade capability if present; document absent mechanisms as such only when supported.

Contract-specific mandatory analysis:

- **OPUS:** ERC-20 supply and transfer mechanics; pair detection; buy/sell/transfer fee calculation; exemptions and setters; swap-back thresholds, paths, liquidity and slippage; distribution asset/native PLS, reward accounting, eligibility, exclusions, failed payouts, gas limits and claim flow; how SMAUG changes weights, update timing, denominator and edge cases.
- **CODA:** same coverage plus PLSX address, conversion and distribution accounting. Compare OPUS/CODA concretely by function/behavior and explain differences rather than assuming identical code.
- **SMAUG:** original/current supply semantics, reflection accounting, burns and circulating supply, fee allocation and rounding, router/LP handling, vault/hoard/reserve custody, buyback conditions and automation vs discretionary actions. Determine exactly which balances affect OPUS/CODA rewards.
- **STAKING:** actual stake asset and reward assets; duration/weight validation, stake records, checkpoints, funding sources, claim/withdraw/maturity/early exits, penalties, principal and reward liabilities; fee rebate tiers, qualification and aggregation, interactions with both markets, permissions and changes.
- **PROBABILITY:** complete market state machine and transitions, market creation/access, collateral custody, AMM/reserve math and odds, liquidity and positions, fees and rebate calculation, close vs resolve, resolver/oracle authority, disputes/invalid markets/cancellation/refunds if present, payout math, rounding and solvency assumptions.
- **OUTCOME:** full offer/accept/expiry/cancel/escrow lifecycle, odds and collateral math, voting and resolution, actual arbitration selection, quorum and deadlines, disagreement/tie/refund/timeout paths, fees/rebates, withdrawal and liability isolation.

For each applicable mechanism derive formulas with integer precision and provide a worked synthetic example plus boundary cases. Mark absent or inapplicable features with source justification. Assess trust assumptions and accounting invariants defensively; separate observed issues from hypothetical concerns. No live exploitation.

## WS03 — independent on-chain snapshot (6/6)

- Start with https://rpc.pulsechain.com and a second reputable public endpoint if needed. Validate eth_chainId = 0x171 before other calls. Pin a block number and hash; record UTC timestamp, endpoint identity (redact secrets), RPC request/response and any limitations. Use the same block for related state reads. Capture eth_getCode, deployment evidence where available, and ABI-derived read-only eth_call; use eth_getStorageAt only with justified slots/layout, eth_getLogs with bounded windows, and standard read methods as needed.
- For each contract query every relevant exposed configuration/role/ownership getter, dependency address, fee setting, reward/custody state, limits and counters. For tokens query name/symbol/decimals/totalSupply and relevant balances/pairs/routers; distinguish raw integers from display units and total vs circulating supply. For staking record tiers, aggregate/principal/reward configuration and sample positions if publicly readable. For both market contracts record fees/recipients, resolver/arbiter configuration, counts/state and representative records if present; reconcile available balances vs liabilities where enumerable. Verify dependency addresses against registry; identify and label any external addresses. Use actual ABI, not guessed getter names. Record revert reason or unavailable read with evidence; do not invent values or equate inaccessible state to zero.
- Capture representative historical deployment/configuration/settlement events when feasible to explain current state. Do not claim full history if only bounded ranges were queried. Confirm block hash and report any inconsistent provider responses.

## WS04 — reconcile website, source and live state

Revisit each relevant public claim in the baseline: tax rates and fee splits, PLS/PLSX rewards, SMAUG thresholds, circulating supply, staking duration/weight/rebate, market collateral, pricing, settlement, three-of-five arbitration and non-custodial/no-privileged-wallet descriptions. Build a claim-by-claim ledger with website citation, file:line/function proof, block-pinned state evidence where applicable, and verdict (confirmed, contradicted, partially supported, not independently verifiable, not applicable). Explicitly resolve owner-labelled storage vs claimed lack of privileged wallets. Distinguish configurable current values from hardcoded rules and possible admin changes. Build a verified dependency graph and separate conceptual product relationships from actual contract invocations.

## Required repository outputs

All paths below are relative to `Opus Ecosystem/`; keep this handoff and preserve earlier findings, correcting them with evidence rather than treating them as authority.

- `README.md`: updated executive overview, registry, evidence status, links, and outstanding issues.
- `HANDOFF.md`: this task contract.
- `contracts/<ID>/REPORT.md` for every ID above: source/ABI/lifecycle/permissions analysis.
- `contracts/<ID>/abi.json`, `contracts/<ID>/manifest.json`, and `contracts/<ID>/sources/` where lawful: artifact provenance, hashes, compiler settings and complete source tree or precise reproduction instructions if redistribution is restricted. Record an explicit reason for any artifact not stored.
- `evidence/`: block snapshot manifest, redacted JSON-RPC evidence, source retrieval manifest/log, source compilation/bytecode comparison evidence, and website claim evidence. No secrets or unbounded log dumps.
- `analysis/DEPENDENCIES.md`, `analysis/FUNCTION_CATALOG.md`, `analysis/CLAIM_RECONCILIATION.md`, `analysis/SECURITY_AND_TRUST.md`: graph and dependency registry, cross-contract callable catalog, reconciled claims, and defensive trust/accounting assessment with test evidence and limitations.
- `scripts/`: minimal reproducible retrieval, verification and read-only inspection scripts plus instructions/dependencies; no transaction-send functionality. Prefer machine-readable JSON alongside Markdown summaries.
- `COMPLETION.md`: coverage matrix with one row per contract and columns for retrieval, verified source, ABI, deployment/runtime check, role/configuration reads, economics/lifecycle, cross-contract dependencies, claim reconciliation and evidence paths; exact blockers, commands attempted, and residual limitations.

## Acceptance and completion

All six must have individually reviewed verified source and full ABI; independent deployed-code evidence and block-pinned state reads; function/event catalogs; lifecycle, fees, permissions and dependency analysis; evidence-linked website reconciliation. Validate JSON, address/chain IDs, hash manifests, internal links, source anchors and coverage; run reproducible scripts/tests locally where practical. Every conclusion must be supported by an exact source reference, RPC artifact or official page, with uncertainty clearly indicated. Do not mark a workstream complete merely because a file exists, an endpoint was attempted, or an ABI is downloaded. If a genuine blocker remains after reasonable alternative attempts, commit the useful evidence and label the result PARTIAL with concrete recovery instructions and the exact unmet acceptance criterion.

Keep all changes within the requested folder. Inspect git diff/status and check for accidental secrets or unrelated changes. Commit the research on the working branch with a descriptive message; push if the repository workflow and permissions permit non-force push, otherwise report local commit and reason. Do not overwrite unrelated changes or force push. Return a concise final report: COMPLETE or PARTIAL verdict, six-contract coverage, key findings/discrepancies, unresolved issues, artifact links, commit SHA and push status. Proceed autonomously within these boundaries; no need to ask the owner for routine research decisions. Do not wait for a future task or start implementation.

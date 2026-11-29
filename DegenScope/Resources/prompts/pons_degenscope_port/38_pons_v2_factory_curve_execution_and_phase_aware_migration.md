# TASK: Implement the Settled Pons V2 Factory, Curve, and Phase-Aware Runtime

## Task metadata

- Prompt ID: `pons_degenscope_port_38`
- Task type: implementation-only production migration
- Priority: P0 protocol migration and execution safety
- Repository: `DegenScope-V2-Production`
- Evidence snapshot: 2026-08-13, Robinhood block 35,625,491
- Production authority: code, local tests, and read-only verification only

## Executor contract

Implement the architecture and behavior specified in this prompt. The protocol,
identity, receipt, timing, quote, submission, approval, V4, persistence, and
failure-policy decisions are already settled. Do not perform design discovery,
choose alternative semantics, introduce a discovery spike, or weaken a contract
because another design appears simpler.

Before editing, perform only the Mandatory Claim Verification Gate in section 19:
confirm that the named checkout symbols still exist and that the pinned deployed
addresses, runtime code hashes, getters, and ABIs have not drifted. That check is a
drift guard, not an invitation to redesign this task. If a material claim differs,
stop before production edits and report the exact discrepancy to the owner.

This prompt supersedes implementation recommendations in
`Resources/prompts/Pons_V2_Migration.md` where they conflict. In particular:

- do not build, commission, deploy, or integrate a V2 sniper vault;
- do not implement conditional RPC submission in this task;
- do not ask the implementing agent to determine creator-role mappings,
  opening-buy semantics, curve mathematics, a V4 route, or approval ownership;
- do not retain an active V1 factory, vault, unlock gate, pool predictor, V3 route,
  or dual-protocol fallback for new launches.

The execution owner is the configured Pons trading EOA. It calls the launch curve
directly during phase 0 and Uniswap Universal Router V2.1.1 during phase 2. Phase 1
is a non-executable transition hold and phase 3 is a non-executable rescued state.

Do not reset, overwrite, stage, commit, push, publish, deploy, restart, fund,
withdraw, approve on mainnet, sign with the production key, broadcast, or execute a
live trade without separate current authorization for that exact action. Preserve
unrelated worktree changes. Never print or persist secrets. Tests must use
deterministic fixtures and unfunded test identities.

## 1. Objective and final architecture

Pons V1 remains historical-data-only. The active Pons new-launch lane must:

1. subscribe to and replay only the pinned V2 factory `TokenLaunched` event;
2. decode the exact outer factory or LaunchAndBuy calldata and same-receipt curve
   events into a typed, durable V2 launch observation;
3. retain the configured minimum developer-buy gate, using qualifying native quote
   actually spent in the receipt rather than planned calldata;
4. run the existing full `PonsLaunchFilterEngine`, V2 creator-supply gate, capital
   admission, and transaction preparation without creating another policy engine;
5. wait for the configured tax boundary using the launch block timestamp and the
   settled monotonic guard below, then obtain a fresh curve quote, reserve one
   nonce, sign once, and submit the same raw transaction through the existing
   provider-race owner;
6. reconcile entry exclusively from the mined receipt and EOA balance;
7. maintain exact, venue-specific allowance readiness for exits;
8. route exits from the authoritative factory phase: curve in phase 0, hold in
   phase 1, Universal Router V4 swap in phase 2, and hold in phase 3;
9. persist launch, position, phase, allowance, entry, and exit state through the
   existing SQLite owner; and
10. enqueue alerts through the existing alert subsystem using the same persisted
    facts and `LaunchFilterDecision` used by execution.

Native-quote launches, identified by zero `pairToken`, are the only executable
scope. A nonzero-pair launch must be decoded and durably observed. If it passes the
ordinary alert quality gates, it may produce an alert whose trade status is
`unsupported_pair_token`; it must never reach nonce reservation, signing, approval,
or broadcast.

Tracked configuration must leave automated and manual V2 trading disabled and in
dry-run. The current live-enabled V1 bot overlay must not carry authority into V2.

### Input and output contracts

The discovery input is one confirmed factory log plus its canonical transaction,
receipt, and block. Its output is one idempotent `PonsV2LaunchObservation` and,
only after the minimum developer-buy gate passes, one typed V2 launch notification.

The authorization input is that notification plus the evidence already consumed by
`PonsLaunchFilterEngine` and the V2 creator-supply result. Its output remains one
`LaunchFilterDecision`. `buy_allowed` and `alert_allowed` retain their existing
separate meanings; no listener or transport component may reinterpret them.

The entry input is a native-pair, single-identity, authorized V2 launch, fresh curve
state, a nonzero protected quote, fee state, capital admission, and one reserved
nonce. Its output is exactly one typed skip, uncertain attempt requiring nonce
reconciliation, terminal failure, or receipt-backed fill.

The position input is a receipt-backed fill and authoritative EOA token balance.
Its output is one durable position with explicit phase, venue, and allowance state.
The exit output is a receipt-backed partial or complete exit, or a durable typed
hold/failure. A transaction hash without a successful receipt is not a fill or exit.

**Pattern reference:** Preserve `run_pons_runtime()` resource ownership,
`PonsListener` replay/live handoff, `PonsLaunchFilterEngine`, the safe concurrency
shape in `PonsVaultTrader._handle_launch_inner()`, `LocalNonce`, `FeeCache`,
`PonsRpcClient.broadcast_raw_parallel()`, `PonsPostFillOrchestrator`, and the
existing alert queue. Extract protocol-neutral behavior; do not keep the V1 vault.

## 2. Settled deployed protocol contract

### 2.1 Pinned contract stack

The following runtime code was read from Robinhood chain ID 4663 at block
35,625,491. Treat address plus runtime code hash as one stack identity.

| Role | Address | Runtime code hash |
| --- | --- | --- |
| Pons V2 factory | `0x7eD598BcEf8bd9Edd8C97A195C6d13f40801EC7e` | `0x89a27da6f703e0a7cdd4f233e7cb57604ff75b164530962d3ff7cf8483a67d84` |
| Meme hook | `0xE5e702641Ea86F4ae6cC3cDaeD2B886f976Be044` | `0xc21b1e6c1b45403e81a581f22ed6d9c747997af1cfdac1b1dc9f4b1d346a10db` |
| LaunchAndBuy | `0xe33E9E479dF8802cb0866d5d05258bEc4cF62948` | `0xed9065184519eaa24a22c2556403d5d8bbb230ff94dbc5c414cf5028e20e52e7` |
| Fee escrow | `0xd3AFEB2a57f70eF218Aa82451c51B2fb0416Ac9e` | `0xf25f75cfbc1637ba068dc34f69098fa4e8a80f8ee8fe7bf7820594e0b3fed2f1` |
| Buyback vault | `0x42df2a798f82289E177311362e8f5ccC45c1219c` | `0x5de8480874faffefa539648f1a7d6c1e69b39da3fa34de22fc95eb7586aece03` |
| Launch locker | `0x267444D099b10fB5Ed7c3Cc7B7c767AdcA574952` | `0x58455f80b3773871d601a025e56ec27c71ab3bbb8e2ca6b17828954450742025` |
| Launch deployer helper | `0x3711ceA4feaDE896C913C68F01Eda97Cb06D1A42` | `0xeade22566c766377f6adfb99534f2772251efad9568642c0704a7051418e624c` |
| Graduation executor | `0xC7819B64A1dAECD7eC19856d026cb14EfBd89046` | `0xf59f43072fdc50674bb88eabef0318906a803e4af2e9ff115239d53e50046e2a` |
| Graduation guard | `0xf5695117b99B6f6401e67d4195BD653628176C6C` | `0x6847e5d5df83bb7a51c5780302a5da9cfbdae60b7f7fa850f83ade5be816ecea` |
| V4 PoolManager | `0x8366a39cc670b4001a1121b8f6a443a643e40951` | `0xbd3881180b547f5fe817545743cfb4343e96b1bc6640dcd70c106b0066e95626` |
| V4 PositionManager | `0x58daec3116aae6d93017baaea7749052e8a04fa7` | `0xc873e135dc9aaec88489cfbad146b4cb49d6a32e0d80326377784b7ba17670b2` |
| Permit2 | `0x000000000022d473030f116ddee9f6b43ac78ba3` | `0x5208783f52488f7d3493e5e38311ab707c1d75457fe472a19b0b4d57d66a7fca` |
| Universal Router V2.1.1 | `0x8876789976decbfcbbbe364623c63652db8c0904` | `0x2ce6aaaf9f4151f5e1cbf774668772f17f532ae11b15e9284fd0a072a8b0fbde` |
| V4 Quoter | `0x8dc178efb8111bb0973dd9d722ebeff267c98f94` | `0xd707b1da8cb165e5ea35a3b4450d971eb562ec171e23492aa117036b78a868f6` |
| V4 StateView | `0xf3334192d15450cdd385c8b70e03f9a6bd9e673b` | `0x7d9c591e0956fd89d98feb4ffcfe8bf1f7a62bd485edd979fa21d104b49878a6` |

The factory getters resolved to the same addresses. Its observed values were
`snipeTaxSeconds=3`, `snipeTaxStartBps=9900`, `launchFee=500000000000000`,
`maxCreatorTaxBps=1000`, and `launchEnabled=true`. The factory source is verified as
`PonsV2LaunchFactory`, compiler 0.8.35.

#### Local `ponsfamily-main` reference boundary

Use `External_Projects_to_Reference/ponsfamily-main/README.md` only as the index to
the local upstream-oriented Solidity checkout. It is a read-only pattern source,
not a runtime dependency, deployment manifest, ABI authority, or configuration
source. Do not modify, import from, package, or deploy anything from that checkout.
The pinned deployed stack, verified deployed AdditionalSources, runtime hashes,
getters, and receipts in this prompt remain authoritative whenever they differ.

The completed source comparison established this exact reuse classification:

| Local reference file | Comparison result | Permitted use |
| --- | --- | --- |
| `External_Projects_to_Reference/ponsfamily-main/contractsV2/src/v2/libraries/PonsV2BondingCurveMath.sol` | Matches the verified deployed source at the evidence snapshot | Reuse the integer-order, rounding, partial-fill, and reserve-math behavior as a readable pattern; verify Python parity against section 2.3. |
| `External_Projects_to_Reference/ponsfamily-main/contractsV2/src/v2/hooks/PonsV2MemeHook.sol` | Matches the verified deployed source at the evidence snapshot | Reuse hook and pool-direction semantics for phase-2 routing and receipt validation. |
| `External_Projects_to_Reference/ponsfamily-main/contractsV2/src/v2/PonsV2GraduationExecutor.sol` | Matches the verified deployed source at the evidence snapshot | Reuse graduation call flow and PoolKey construction semantics for understanding the fixed phase transition; do not add automatic graduation. |
| `External_Projects_to_Reference/ponsfamily-main/contractsV2/src/v2/PonsV2GraduationGuard.sol` | Matches the verified deployed source at the evidence snapshot | Reuse phase-transition guard semantics and failure boundaries. |
| `External_Projects_to_Reference/ponsfamily-main/contractsV2/src/v2/PonsV2LaunchFactory.sol` | Differs from the verified deployed source | Orientation and call-flow only. Its `snipeTaxSeconds=15` default is stale for this deployment; the pinned live value is 3 seconds. Do not take constants, ABI, events, tuple shapes, or tax policy from it. |
| `External_Projects_to_Reference/ponsfamily-main/contractsV2/src/v2/PonsV2BondingCurve.sol` | Differs from the verified deployed source | Orientation only. It omits the deployed anti-snipe state, exemption/read surface, charge event, buy deduction/gross-up, and accrual behavior. Do not derive the executable quote, fee meanings, events, or tax handling from it. |
| `External_Projects_to_Reference/ponsfamily-main/contractsV2/src/v2/interfaces/ILaunchpadV2.sol` | Differs from the verified deployed source | Interface organization only. It omits the deployed snipe-tax interface and is not ABI authority. |
| `External_Projects_to_Reference/ponsfamily-main/contractsV2/src/v2/PonsV2LaunchDeployer.sol`, `PonsV2LauncherToken.sol`, `PonsV2LaunchLocker.sol`, and `interfaces/ILaunchpadV2Graduation.sol` | Supporting local sources; not selected as deployed-contract parity authorities by this comparison | Read-only orientation for deployment, token, locker, and graduation relationships only. Do not infer an address, active capability, execution route, or Python contract from their presence. |

There is no local `LaunchAndBuy` contract in this checkout. Do not infer its outer
calldata or beneficiary semantics from neighboring files; section 2.2 and the
receipt findings in sections 3 and 4 are the settled authority.

### 2.2 Exact V2 launch and state shapes

The factory event is
`TokenLaunched(address indexed token,address indexed curve,address indexed deployer,address pairToken,uint256 launchConfigId,uint256 graduationThreshold)`.
Its topic is
`0x8d4aad4953d0ca700d468f3753aa14432d1b35b43ec6409f051fb6aa43a89607`.

The exact `TokenParams` order is name, symbol, logo, description, `Socials`,
`creatorFeeRecipient`, `creatorTaxBps`, `buybackEnabled`, `expectedEconomics`, and
salt. `Socials` is ordered twitter, telegram, discord, website, farcaster.

Decode these public outer calls:

| Entrypoint | Selector | Inputs after `TokenParams` |
| --- | --- | --- |
| Direct launch without declared exemptions | `0xf35abbcf` | launch configuration ID, pair token |
| Direct launch with declared exemptions | `0xa72101af` | launch configuration ID, pair token, address array |
| LaunchAndBuy | `0xf85f8e41` | launch configuration ID, pair token, quote input, minimum token output, recipient, address array |

Do not decode V2 with the V1 `TokenParams` tuple. The trusted factory
`launchTokenFor` path is internal to LaunchAndBuy and is not an alternative outer
transaction shape.

`getLaunchedToken(token)` returns, in order: token, curve, static launch deployer,
current resolved creator fee recipient, pair token, graduation threshold, pool fee,
tick spacing, creator tax BPS, buyback enabled, phase, swept quote, swept tokens,
swept timestamp, and exists.

The only valid phase mapping is 0 NotGraduated, 1 Swept, 2 PoolCreated, and 3
Rescued. Unknown values, a missing record, or inconsistent token/curve identity are
non-executable.

### 2.3 Curve calls, events, and quote mathematics

The curve buy is `buy(uint256,uint256,address)`, selector `0x59a87bc1`. The native
quote input must equal transaction value. The curve sell is
`sell(uint256,uint256,address)`, selector `0xd04c6983`, and requires token allowance
to the curve.

The receipt authority is:

- `CurveBuy(buyer,recipient,quoteIn,tokensOut,fee,tax)`;
- `CurveBuyRefunded(buyer,refund)`;
- `CurveSell(seller,recipient,tokensIn,quoteOut,fee,tax)`; and
- `SnipeTaxCharged(recipient,amount)`.

On a buy, the emitted `fee` includes base fee plus snipe tax; emitted `tax` is only
creator tax. Persist those meanings without relabeling them.

Use `getReserves()` pricing reserves. For a buy, deduct base fee, creator tax, and
the recipient-keyed snipe tax from quote input using contract integer order, then
apply constant-product exact-input math. Clamp output to `sellableTokens`; for a
clamped fill, reproduce the deployed exact-output gross-up and ceiling rounding.
For a sell, first apply constant-product exact-input math from token reserve to
quote reserve, then deduct base fee and creator tax. Every multiplication,
division, minimum, and rounding direction must match the deployed source.

The configured slippage remains 500 BPS. Compute each nonzero minimum output from a
fresh quote using integer floor after applying that bound. A zero result is a typed
skip. The curve interprets a buy minimum as a price bound for partial fills; retain
the deployed `spent * minimum <= requested * actual` behavior in parity tests.

The tax at recipient is zero for an exempt address, otherwise it is start BPS right
shifted by fourteen times elapsed divided by the window while elapsed is below the
window, and zero at or after the window. With the pinned 3/9900 snapshot, elapsed
seconds 0, 1, 2, and 3 produce 9900, 618, 19, and 0 BPS. The safe initial cutover
policy is `max_entry_snipe_tax_bps=0`; do not choose another threshold.

**Pattern reference:** Add immutable typed V2 contracts beside the V1 contracts in
`pons/protocol.py` and narrow read helpers in `pons/eth_calls.py`. Reuse the current
selector, ABI-length, integer-range, checksum-address, and typed decode validation
patterns. Keep V1 helpers explicitly historical and unreachable from new launches.

## 3. Completed investigation and findings matrix

These findings are inputs to implementation, not work for the implementing agent.

| ID | Status | Settled finding | Required implementation consequence |
| --- | --- | --- | --- |
| `V2-STACK-01` | deployed-source-verified | Section 2.1 is one internally connected deployed stack. | Pin and startup-validate it; never mix the older V2 factory or V1 addresses. |
| `V2-EVENT-01` | deployed-source-verified | The factory event contains no metadata or opening-buy amount. | Decode metadata from the exact outer calldata and opening buys from same-receipt curve events. |
| `V2-METADATA-01` | deployed-source-verified | All three public outer shapes and the full V2 tuple are listed in section 2.2. | Implement selector-specific decoders; no further ABI discovery is required. |
| `V2-IDENTITY-01` | code-and-receipt-verified | V1 creator policy consistently follows the event deployer. V2 deployer and fee recipient can differ. | Apply the fixed mapping in section 4; do not substitute fee recipient for deployer. |
| `V2-OPENING-01` | receipt-verified | LaunchAndBuy emits `CurveBuy` from the exact new curve; the router is buyer and beneficiary is recipient. Direct launch may have no curve buy. | Aggregate only the qualifying receipt facts defined in section 4. |
| `V2-TAX-01` | deployed-source-verified | Live factory is 3 seconds/9900 BPS; curve snapshots these values and uses exact shift decay. | Read the curve snapshot, require zero tax before entry, and hard-stop implementation if the pinned stack drift check fails. |
| `V2-CURVE-01` | deployed-source-verified | Section 2.3 fixes buy/sell selectors, math, partial fills, fee meanings, and refunds. | Implement local parity and receipt-backed settlement; no quote spike is required. |
| `V2-PAIR-01` | owner-approved | Only zero-address native quote is executable. | Nonzero pair is observable/alertable but never executable. |
| `V2-RPC-01` | code-and-chain-verified | Robinhood is sequencer ordered, may produce blocks on demand, and the existing provider race sends one identical raw transaction. | Use the receipt/monotonic boundary in section 8 and ordinary single fire. Do not deadlock waiting for an otherwise unnecessary new head. |
| `V2-AUTH-01` | repo-verified | `LaunchFilterDecision` separately exposes buy and alert authorization. | Preserve one decision object and every fail-closed evidence gate. |
| `V2-SUPPLY-01` | code-and-chain-verified | Current cheap initial gate expects token units, while V2 receipt separately exposes quote and tokens. V2 observed supply is 1e27, but live state is authoritative. | Use opening `tokensOut` for cheap supply logic and validated V2 supply/current deployer balance for the authoritative gate. |
| `V2-LISTENER-01` | repo-verified | Current V1 listener rejects below configured 0.01 ETH before accepted-event persistence; the failing 0.05 tests use a stale fixture. | Preserve the 0.01 policy and distinguish raw V2 observation from accepted launch event. |
| `V2-APPROVAL-01` | deployed-source-verified | Curve sell pulls from the EOA; Universal Router V4 settlement pulls through Permit2. | Implement exact venue-specific allowance state from section 9. |
| `V2-V4-01` | official-and-deployed-verified | Robinhood Universal Router, Quoter, PoolManager, StateView, and Permit2 are pinned in section 2.1. | Implement the fixed single-hop route in section 10; no V4 discovery spike. |
| `V2-PHASE-01` | deployed-source-verified | Factory phase is route authority; curve sell closes at `readyToGraduate` before phase 2. | Recheck phase and readiness immediately before signing; hold through transition. |
| `V2-WATCH-01` | deployed-source-verified | V4 `Swap` identifies pool and router sender, not the originating token holder. | Attribute an insider exit using the holder's token Transfer plus matching pool Swap in the same receipt. |
| `V2-DB-01` | repo-verified | Existing exit, creator, buyer, and outcome tables encode V1 pool/vault meanings. | Use the additive model in section 12 and preserve historical semantics. |
| `V2-CONFIG-01` | repo-verified | Base config is disabled/dry-run while the V1 bot overlay is enabled/live. | Introduce a separate V2 gate that remains disabled/dry-run after effective merge. |
| `V2-TEST-01` | fresh-local-baseline | Focused baseline is 93 pass/3 fail: two tests use 0.05 against the live 0.01 minimum, and one config test expects 0.05. | Correct stale expectations as part of migration; do not claim persisted-first V1 behavior. |
| `V2-LOCAL-REF-01` | local-to-deployed-source-compared | The local `ponsfamily-main` math, hook, executor, and guard files match their verified deployed sources; its factory, curve, and launchpad interface differ as specified in section 2.1. | Reuse only the permitted local patterns. Never allow the stale 15-second factory default or the curve/interface omissions to override the deployed 3-second anti-snipe contract. |
| `V2-FUNDS-01` | read-only-snapshot | Historical V1 vault retained 2,620,601,443,587,563 wei WETH when inspected. | Do not withdraw, adopt, or call it V2 capital; leave recovery to a separate owner task. |

### Resolved evidence probes by change

| Change | Completed evidence supplied here | Code regions to reuse |
| --- | --- | --- |
| Stack and ABI | Runtime hash/getter census; verified factory, curve, router, quoter, PoolManager ABIs; known-different local `PonsV2LaunchFactory.sol`, `PonsV2BondingCurve.sol`, and `interfaces/ILaunchpadV2.sol` classified in section 2.1 | `pons/constants.py`, `pons/protocol.py`, `pons/eth_calls.py`; local reference files for orientation only |
| Listener and metadata | Three exact selectors; recent direct and LaunchAndBuy calldata/receipts; local factory provides non-authoritative call-flow orientation and the checkout contains no LaunchAndBuy source | `PonsListener` replay/live, receipt, dedupe, metadata/social/fingerprint blocks; section 2.2 remains ABI authority |
| Opening buy and identity | Recent 47-launch sample; direct receipt `0xf682…620c`; atomic receipts `0x3740…0b3a` and `0xd6a8…a3cb`; split-identity transaction `0xdc6b…64e1f` | current launch event, creator provenance, creator supply, bundle and dump-watch consumers |
| Curve quote and tax | Verified deployed curve and math sources; live 3/9900 getters; successful direct-call gas sample 99,508–145,354; local `PonsV2BondingCurveMath.sol` matches while local `PonsV2BondingCurve.sol` lacks the deployed anti-snipe surface | V1 typed encoders, `FeeCache`, capital admission, receipt classification; matching local math file for readable parity only |
| Conditional submission | Invalid-payload probe was insufficient to establish safe semantics; the approved resolution is omission | ordinary `broadcast_raw_parallel()` only |
| V4 route | Official Robinhood addresses; live phase-2 token `0xfa94473b453BaF93dF2db8AB8101B9dA518a10c0`; phase record fee 0/tick spacing 200; exact-input quote of 1e18 token returned 19,467,299,580 wei and gas estimate 68,797; successful live phase-2 swaps observed; local hook, graduation executor, and graduation guard match deployed sources | local ABI encoders, signer/nonce owner, `PonsExitPriceFeed`, exit lock; matching `ponsfamily-main` hook/graduation files for protocol semantics |
| Persistence/restart | Current schema and repository call graph inspected; V1 meanings listed in section 12 | `PonsExitRepository`, Pons ledger repositories, `PersistenceStore.transactional()` |

Do not recreate these probes. New local tests are required after implementation;
new exploratory spikes are not.

## 4. Fixed identity, affiliation, and opening-buy policy

Use four distinct identities:

- `launch_deployer`: the indexed factory event deployer and static factory launch
  record deployer;
- `creator_fee_recipient`: the current resolved payout address from the factory
  launch record;
- `transaction_sender`: the outer transaction sender;
- `opening_buy_recipient`: each same-receipt `CurveBuy.recipient`.

`launch_deployer` is the exact successor to V1 `event.creator`. Use it for deployer
provenance, creator graph/history, creator-supply balance, creator ledger rows,
primary dump watch, alert creator links, and exclusion from external first buyers.
Never replace it with `creator_fee_recipient`.

Preserve and display `creator_fee_recipient` as a separate payout identity. If it
differs from `launch_deployer` at launch, persist and alert the launch but force
`buy_allowed=false` with reason `split_creator_identity_unsupported`. This initial
cutover deliberately does not invent multi-principal creator policy.

Classify declared snipe-tax exemptions, the resolved fee recipient, and a distinct
LaunchAndBuy recipient as creator-affiliated wallets. Preserve their source. They
must not rank as external first buyers. After a fill, add them to the confirmed
insider/dump-watch cohort, while retaining `launch_deployer` as primary creator.

For minimum developer-buy policy, inspect only logs from the exact new curve in the
same receipt after its factory event. Sum `CurveBuy.quoteIn` only where recipient is
`launch_deployer`. The buyer field may be the LaunchAndBuy router and is not creator
identity. No qualifying buy means zero. A non-deployer recipient does not count.
The outer LaunchAndBuy `quoteIn` is intent, not settlement authority.

Also sum qualifying `CurveBuy.tokensOut` separately. For a zero-address native
pair, use native quote sum for the configured 0.01 ETH minimum and token-output sum
for the cheap creator-supply precheck. A nonzero pair bypasses this ETH-denominated
minimum solely so the unsupported launch can reach ordinary alert evaluation; its
`buy_allowed` remains false before any execution work. Preserve its quote amount in
the pair asset's units and never label it ETH or wei. Never pass quote amount into a
token-supply fraction function.

Persist each opening buy in receipt order, plus the two aggregates. Associate a
`CurveBuyRefunded` only with the same buyer/receipt and preserve it separately; do
not subtract refunds from emitted `CurveBuy.quoteIn`, which is already actual spent
quote.

Persist every valid decoded launch in `pons_v2_launches` and a raw
`pons_v2_launch_observed` event before accepted-policy gating. When developer quote
on a native-pair launch is below 0.01 ETH, retain the dedupe claim and raw
observation but do not append the accepted `pons_token_launched` event, invoke the
policy/trader callback, or enqueue the qualified launch alert. This preserves
current accepted-event semantics while making unsupported V2 observations
auditable.

**Pattern reference:** Follow the current V1 creator use in
`PonsLaunchFilterEngine`, `evaluate_creator_supply_gate()`, `PonsLedgerRepository`,
`PonsPostFillOrchestrator`, `PonsBundleProfiler`, and `PonsDumpWatch`. Follow
`PonsListener` dedupe ownership and pre-accepted-event minimum gate, adding a
separate raw V2 observation rather than changing V1 ledger meaning.

## 5. Required change 1: V2 protocol types and read services

Add explicit immutable V2 value contracts for launch calldata, metadata, launch
observation, opening-buy rows, factory phase/state, curve snapshot, quote, entry
attempt, fill, allowance, venue, position, and exit result. Use names that contain
V2 where collision with V1 meaning is possible.

Add typed encoders/decoders for all section-2 calls and events, ERC-20 total supply,
balance and allowance, Permit2 allowance/approve, V4 Quoter, Universal Router, and
PoolManager Swap. Reject wrong address, topic, selector, ABI length, integer width,
phase, pool key, recipient, token, curve, or stack identity.

Keep `FillResult` and position contracts protocol-neutral or introduce explicit V2
types in a neutral module. Active post-fill and exit modules must not import
`PonsVaultTrader` merely to obtain a data class.

Do not add a runtime Uniswap SDK. `eth-abi`, `eth-utils`, and `eth-account` already
cover the required encoding and signing boundaries.

**Pattern reference:** Reuse typed/frozen contracts and validation in
`pons/protocol.py`, `pons/models.py`, `pons/eth_calls.py`, and
`pons/manual_protocol.py`. Reuse only code blocks responsible for ABI validation,
address normalization, selector checks, and typed return values. For Solidity-side
math and type organization, consult the exact `ponsfamily-main` files classified in
section 2.1; the deployed contract shapes in section 2 remain the binding contract.

## 6. Required change 2: V2 listener and metadata enrichment

Replace active V1 subscription constants with the pinned V2 factory and topic.
Keep the current multi-provider WSS ownership, replay/live handoff, reconnect,
coverage tracking, and dedupe behavior.

For each log, verify canonical receipt success, matching factory address/topic,
transaction/log identity, and exact token/curve/deployer state. Decode the outer
calldata shape from section 2.2. For direct launch require transaction sender to
match deployer. For LaunchAndBuy require transaction target to be the pinned router
and factory event deployer to match the initiating outer sender.

Build metadata and social/fingerprint inputs from decoded V2 `TokenParams`. Preserve
availability and provenance for every field. A malformed recognized selector is a
decode failure, not missing optional metadata. An unrecognized outer target or
selector is a non-authorizing protocol mismatch.

Read `getLaunchedToken` and validate token, curve, deployer, resolved fee recipient,
pair, launch configuration-derived state, phase, fee, and tick spacing before
handoff. Apply section 4 exactly.

The accepted V2 notification must carry both creator roles, transaction sender,
entrypoint kind, pair capability, exact metadata, declared/effective affiliates,
receipt-derived opening-buy rows/aggregates, factory state, launch block timestamp,
and chain position. Do not reuse a V1 `pool` field for a curve.

**Pattern reference:** Reuse `PonsListener._handle_log()` orchestration, receipt
helpers, `decode_launch_labels_from_tx()`, `decode_token_params_from_tx()`, social
normalization, fingerprint conversion, persistence rollback, and coverage metrics.
Replace only V1 protocol decoding and accepted payload construction. The local
`ponsfamily-main` factory is call-flow orientation only, and its ABI must not replace
the exact selector, tuple, event, and receipt contracts fixed in sections 2–4.

## 7. Required change 3: unified authorization and creator supply

Adapt `PonsLaunchFilterEngine` to consume the typed V2 launch without reducing any
metadata, social, fingerprint, provenance, graph, taint, quality, or deadline gate.
It remains the only producer of `LaunchFilterDecision`.

Apply capability policy inside the same decision flow:

- below-minimum native launches never reach this flow;
- nonzero pair sets `buy_allowed=false` and retains ordinary `alert_allowed` result;
- split creator identity sets `buy_allowed=false` and retains ordinary
  `alert_allowed` result;
- missing/malformed required V2 evidence sets both permissions according to the
  existing fail-closed quality contract, never by optimistic default.

For supply policy, read V2 `totalSupply()` and curve `launchSupply()` and require
them to agree and be positive. Use qualifying opening tokens for the cheap initial
check. Use the current token balance of `launch_deployer` divided by validated V2
supply for the authoritative concurrent gate. A read/decode/mismatch failure is
non-authorizing. Do not use V1 `TOKEN_CTOR_CONFIG0_STATIC` as V2 authority even
though sampled V2 supply matched 1e27.

At execution, require a complete decision with `buy_allowed=true` and an allowed
creator-supply result. Late, incomplete, unavailable, cancelled, or failed work is
a skip. Do not add a smaller fast gate or retry after the boundary.

**Pattern reference:** Reuse `LaunchFilterDecision`, the complete evaluation flow
in `pons/launch_filter.py`, concurrent task handling in
`PonsVaultTrader._handle_launch_inner()`, and fail-closed
`evaluate_creator_supply_gate()`. Replace its fixed-supply input with a V2 validated
supply contract without changing policy thresholds.

## 8. Required change 4: direct EOA curve entry

Create a lifecycle-owned direct curve executor; do not instantiate
`PonsVaultTrader` for V2 new launches.

Run the full filter, supply read, and non-signing transaction preparation
concurrently. The tax target is `launchedAt + snipeTaxSeconds`, with a fixed
one-second safety guard. A newer confirmed header at or beyond that target is
sufficient boundary proof. If Robinhood has produced no newer block, do not wait
forever: wait the full curve window plus the one-second guard from the monotonic
time at which the successful launch receipt was observed. Because the receipt was
observed only after the launch block, this is conservative relative to
`launchedAt`; it also permits the next on-demand block to carry a current timestamp.
If a newer header exists but its timestamp is still below the target, continue to
wait. Do not use local UTC as chain authority, an approximate shorter sleep,
pending transactions, or L1 block estimates.

Treat `currentSnipeTaxBps(EOA)` at latest state as direct boundary confirmation only
when latest state has advanced to the target timestamp. On an idle latest block it
describes the old block and must not deadlock the monotonic fallback. Persist which
boundary proof was used. The entry quote must model the fixed zero-BPS target, and
the successful receipt must record zero `SnipeTaxCharged`; any nonzero actual tax
is a policy violation requiring an operator-critical alert and immediate execution
disable, not permission for another entry.

After authorization and boundary readiness, re-read phase, `readyToGraduate`,
reserves, sellable tokens, fees, tax for the configured EOA recipient, EOA native
balance, and fee state. Phase must still be 0 and the curve buy must be open. Build
a fresh protected quote. Only then reserve one nonce, estimate gas, apply a 20%
integer safety margin within a 350,000 curve-entry cap, sign, and call ordinary
`broadcast_raw_parallel()` once with the same raw transaction and expected hash.

The transaction target is the exact curve, recipient is the configured trading EOA,
value equals configured quote input, and minimum output is nonzero. Preserve current
capital admission, spend reservation, fee cache, balance headroom, signer, expected
hash, provider classification, receipt timeout, and nonce reconciliation.

Do not implement `eth_sendRawTransactionConditional`, a capability flag, a probe,
replacement spam, a wrapper, a relayer, or an early ordinary submission. Conditional
submission is deliberately out of scope because its safe multi-provider semantics
were not established and the existing confirmed-head path is sufficient.

On a successful receipt, require one matching exact-curve `CurveBuy` for the EOA
recipient and reconcile token balance before/after. Persist planned quote, actual
spent quote, tokens out, base-plus-snipe fee, creator tax, explicit snipe tax,
refund, gas, effective gas price, block, transaction index, and balance delta.
Mismatch, revert, timeout, or ambiguous receipt is not a fill.

**Pattern reference:** Extract `FeeCache`, `LocalNonce`, capital admission,
presign/sign validation, `_fire_presigned()` provider-race classification, receipt
confirmation, cancellation cleanup, and expected-hash checks from
`pons_vault_trader.py`. Replace vault calldata/unlock logic with the settled curve
draft, timestamp boundary, fresh quote, and direct EOA transaction.

## 9. Required change 5: allowance readiness

Allowance state is per position, venue, exact owner, exact spender, exact amount,
receipt, and last verification. An unverified approval is never `armed`.

After a phase-0 fill, approve the exact curve for the exact acquired EOA token
balance before arming automated exits. Do not grant an unlimited allowance. Re-read
allowance after the successful approval receipt and again before each sell. A
partial sell may leave an allowance equal to the remaining position; any mismatch
must be reconciled before the next exit.

When a tracked position first reaches phase 2, mark it unarmed, then complete both
required layers for the exact remaining EOA balance before rearming V4 exits:

1. ERC-20 approval from the EOA to canonical Permit2 for the exact sell amount; and
2. Permit2 `approve(token, UniversalRouter, amount, expiration)` for the same exact
   amount and a bounded expiry tied to the planned exit deadline.

Verify Permit2 `allowance(owner,token,UniversalRouter)` after its receipt. Do not use
PositionManager as the swap spender, do not sign a Permit2 typed-data permit in this
task, and do not approve the Pons factory or hook.

Approval transactions share the one EOA nonce owner and capital/fee guard. Estimate
gas with a 20% integer safety margin and a 150,000 approval cap. A phase change,
failure, timeout, restart uncertainty, wrong spender, insufficient allowance, or
expired Permit2 allowance leaves the position unarmed and blocks the sell.

After a complete sell, verify that relevant allowances were consumed or reduce any
unexpected remainder to zero through the same serialized approval service. Do not
let allowance cleanup make a confirmed exit appear failed; persist cleanup failure
as a distinct operator state.

**Pattern reference:** Reuse `encode_erc20_approve()`, ERC-20 read helpers,
`LocalNonce`, receipt confirmation, `PositionExitLock`, post-fill ordering, and
structured failure classification. Centralize approval ownership; do not let each
watcher issue approvals independently.

## 10. Required change 6: authoritative phase routing and exact V4 exit

Create one phase/venue resolver. Re-read factory state immediately before every
quote, approval plan, and signature.

- Phase 0 plus `readyToGraduate=false`: curve venue is executable.
- Phase 0 plus `readyToGraduate=true`: transition hold; do not sign curve sell.
- Phase 1: transition hold and operator alert; do not call permissionless
  graduation automatically in this task.
- Phase 2: validate and use the V4 route below.
- Phase 3: rescued hold; no automatic exit route.
- unavailable, malformed, regressed, or inconsistent state: non-executable hold.

For phase 2, reconstruct `PoolKey` from the factory record: sort zero native
currency and token by address, use record `poolFee`, record `tickSpacing`, and the
pinned meme hook. Validate the computed pool ID against initialized PoolManager or
StateView state. Do not infer a pool from token alone or hardcode fee/tick spacing.

Obtain an exact-input single-hop sell quote from V4 Quoter
`quoteExactInputSingle`, selector `0xaa9d21cb`, with token input, native output,
`zeroForOne=false` for native-pair launches, exact token amount, and empty hook data.
Apply the existing 500-BPS slippage bound to obtain nonzero `amountOutMinimum`.

Encode Universal Router `execute(bytes,bytes[],uint256)`, selector `0x3593564c`,
with outer command `V4_SWAP` value `0x10`. The nested actions are, in order,
`SWAP_EXACT_IN_SINGLE` value `0x06`, `SETTLE_ALL` value `0x0c`, and `TAKE_ALL`
value `0x0f`. The exact-input-single tuple contains the validated pool key,
`zeroForOne=false`, uint128 input, uint128 minimum output, zero
`minHopPriceX36`, and empty hook data. Settle at most the exact token input and take
native output with the same minimum. Use the deadline-based execute overload,
current configured 30-second deadline, zero transaction value, and the configured
EOA as caller/recipient through router `msgSender()` semantics.

Recheck phase, pool identity, quote freshness, both allowance layers, native fee
headroom, and nonce immediately before signing. Estimate gas, apply a 20% integer
safety margin, and enforce a 500,000 V4-exit cap.

For receipt settlement, require a matching PoolManager `Swap` for the exact pool
ID, the expected token transfer from EOA through Permit2 settlement, successful
receipt, and EOA native balance delta adjusted for gas. Persist actual token input,
native output, hook/core fee evidence available from receipt/state, gas, venue, and
pool identity. Quoter output is a plan, not the fill.

**Pattern reference:** Reuse route freshness/error contracts in
`PonsExitPriceFeed`, local ABI encoding in `manual_protocol.py`, nonce/sign/send
logic in the current trader, phase-safe locking in `PositionExitLock`, and typed
read methods in `eth_calls.py`. Use the matching local `PonsV2MemeHook.sol`,
`PonsV2GraduationExecutor.sol`, and `PonsV2GraduationGuard.sol` only to trace the
settled deployed hook, PoolKey, and transition semantics. The exact route above
replaces the prior V4 spike.

## 11. Required change 7: post-fill, exits, watch, price, and analysis

Refactor `PonsPostFillOrchestrator` to consume the V2 fill/position contract, use
EOA balance rather than vault balance, persist the position first, and arm workers
only after phase and allowance readiness are durable.

Migrate automated and manual exits to the shared phase resolver, quote service,
allowance service, nonce owner, and executor. Manual trading must not retain a V1
V3 or vault fallback. Keep it disabled/dry-run with automated V2 trading.

Before graduation, detect creator/affiliate exits from confirmed exact-curve
`CurveSell` logs. After graduation, a PoolManager Swap sender is a router and is not
holder identity. Attribute a creator/affiliate sale only when the same successful
receipt contains both a launch-token Transfer from a watched holder into the swap
settlement path and a matching PoolManager Swap for the validated pool ID/direction.
Use receipt order and block position; never use pending transactions.

Use curve quote math for phase-0 executable pricing and V4 Quoter for phase 2.
Transition, rescued, stale, unsupported, or unavailable quotes remain distinct
typed states. Do not substitute spot display price for an executable quote.

For bundle profiling, rank by receipt order and beneficiary recipient, retaining
caller separately. Exclude launch deployer, our EOA, and all fixed affiliates from
external buyers. Feed actual V2 entry tax, fees, refund, gas, phase, venue, and
executable exit quote into existing strategy/outcome economics. Do not change tier,
stake, take-profit, stop-loss, or capital thresholds.

**Pattern reference:** Reuse lifecycle and exact-once ordering in
`PonsPostFillOrchestrator`, confirmed WSS/replay/dedupe and exit lock in
`PonsDumpWatch`, creator watcher restart behavior, `PonsExitPriceFeed` freshness,
`PonsBundleProfiler` receipt ordering, `PonsStrategyResolver`, `PonsExitEngine`,
capital policy, and `exit_economics.py`. Replace V1 pool/vault facts with typed V2
facts.

## 12. Required change 8: additive persistence and recovery

Keep `token_events` as the append-only event stream and SQLite as durable authority.
Add normalized `pons_v2_launches` and `pons_v2_opening_buys` tables. The launch
table must have scalar columns for stack/version, factory, token, curve, static
deployer, resolved fee recipient, transaction sender, pair, launch configuration,
threshold, pool fee, tick spacing, creator tax, buyback flag, expected economics,
salt, entrypoint kind, transaction/log/block identity, block timestamp, opening
quote/token aggregates, pair capability, and accepted-gate state. Store socials,
declared exemptions, and effective affiliates as validated bounded JSON arrays only
because they are collections; do not hide core state in JSON.

The opening-buy table must use chain, launch transaction, curve, and log index as
idempotent identity and preserve buyer, recipient, quote spent, tokens out, emitted
fee, creator tax, snipe tax when present, refund association, and receipt order.

Make `pons_exit_tracking` protocol-aware without changing V1 values. Add
`protocol_version` defaulting existing rows to `v1`; allow legacy `pool_address` to
remain its historical V1 pool and be null until a V2 phase-2 pool exists. Add scalar
V2 columns for factory, curve, pair, fee recipient, phase observation, venue,
entry receipt economics, EOA balance, approval state, allowance owner/spender/value/
expiry/transaction, and last reconciliation. Never store a V2 curve in
`pool_address`, use zero address as a fake pool, or rewrite historical rows.

Add an append-only V2 execution-attempt table for entry, approval, and exit attempts
with deterministic idempotency key, nonce, expected hash, stage, venue, status,
receipt identity, actual amounts, failure category, and timestamps. Raw signed
transactions and secrets must not be stored.

Update `PonsExitRepository` and ledger repositories so admission counts include
open V1 and V2 positions, active V2 restart uses EOA balance plus durable phase and
allowance state, and historical vault-empty reconciliation remains readable but is
never invoked for V2.

All schema application and writes must be idempotent. Use short
`PersistenceStore.transactional()` mutations and keep RPC outside transactions.
Test interrupted migration, replay, duplicate launch/attempt, uncertain nonce,
approval-before-crash, exit-before-crash, and restart repair without duplicate
facts.

**Pattern reference:** Reuse schema application in `persistence/sqlite.py`, the
typed repository boundary in `PonsExitRepository` and `PonsLedgerRepository`, TEXT
wei parsing, listener event idempotency, and `PersistenceStore.transactional()`.
Extend the authoritative model; do not create JSON-only shadow state.

## 13. Required change 9: configuration, runtime, and lifecycle

Add a validated V2 configuration group containing the pinned stack, expected code
hashes, native-pair-only capability, zero maximum entry tax, 500-BPS slippage,
30-second V4 deadline, phase/quote freshness, approval expiry, per-operation gas
caps, and separate automated/manual V2 gates.

At startup, use one lifecycle-owned RPC client to verify chain ID, every configured
address/code hash used at runtime, factory dependency getters, factory tax values,
Universal Router PoolManager, and exact pinned route dependencies. This is a bounded
startup identity check. Fail startup on mismatch; do not discover or adopt a new
stack automatically.

Cross-field validation must reject active V2 execution with any V1 factory, vault,
unlock mode, pool predictor, or V3 router; mixed stack addresses/hashes; nonzero
supported pair; invalid BPS/deadline/gas/expiry/freshness; post-graduation execution
without the exact V4 stack; and an effective live state not separately enabled by
the V2 gates.

Do not add conditional-RPC configuration. Its absence is intentional.

Update `run_pons_runtime()` to own one V2 listener, filter, direct executor,
approval service, phase resolver, price/watch adapters, post-fill orchestrator,
nonce manager, RPC client, and persistence connection. Preserve partial-startup
cleanup, critical task propagation, cancellation, and awaited shutdown. Do not
construct a client per event or instantiate `PonsVaultTrader` for V2.

Keep tracked base and bot overlay V2 automated/manual execution disabled and
dry-run. Retain V1 constants/decoders only for historical reads. Remove active V1
subscription, vault, unlock, pool prediction, and V3 route wiring from new launches.

Update `PONS_PROTOCOL_KNOWLEDGE.md`,
`docs/knowledge-base/13-pons-operator-runbook.md`, configuration references, and
runtime-model documentation. Record the migration and rollback path in
`Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`. Document
old-vault WETH recovery as separately owned and unauthorized here.

**Pattern reference:** Reuse `PonsConfig` Pydantic v2 validators, overlay merging,
`resolve_pons_trading_eoa()`, `run_pons_runtime()`,
`_best_effort_startup_cleanup()`, task watchdogs, and shared secret redaction.

## 14. Required change 10: alerts and observability

Update launch, trade, approval, phase, exit, and operator alerts to use V2 terms.
Launch alerts must distinguish curve, static deployer, fee recipient, transaction
sender, opening-buy recipient/quote/tokens, affiliates, pair capability, tax
snapshot/target, threshold, phase, venue, filter decision, and trade status.

An unsupported pair or split creator launch may be alerted only when the existing
decision has `alert_allowed=true`; its payload must say it was not executable. A
below-minimum raw observation does not produce the qualified launch alert.

Add stable structured events and bounded metrics for decode/enrichment/dedupe,
identity and pair capability, authorization timing, tax boundary, quote protection,
ordinary submission/inclusion, actual tax/fee/refund/gas, EOA reconciliation,
allowance state, phase/venue transitions, V4 validation, exit/restart, and unarmed
positions. Measure discovery-to-delivery separately from enqueue-to-Telegram and
discovery-to-entry. Keep addresses and payloads out of metric labels.

Listener and executor code must never send Telegram directly.

**Pattern reference:** Reuse `pons_message_formatter.py`,
`_enqueue_pons_launch_alert()`, `enqueue_pons_alert()`, `PonsHotPathMetrics`, token
events, and shared structured logging/redaction.

## 15. Non-negotiable safety invariants

- `LaunchFilterDecision` remains the sole buy/alert policy object.
- Creator supply remains a separate required execution-boundary result.
- Unsupported pair, split identity, unknown phase, stale quote, unready allowance,
  and incomplete evidence are non-executable.
- One EOA nonce owner serializes entry, approval, automated exit, and manual exit.
- One raw entry/exit transaction is broadcast once through the existing provider
  race; duplicate acknowledgements never become duplicate fills.
- All minimum outputs are nonzero and quote-derived.
- Network work never occurs inside a SQLite write transaction.
- Cancellation is preserved and owned resources are closed exactly once.
- Redis is never execution authority.
- No pending-transaction surveillance or public-mempool gas-war behavior is added.
- No production signer, funds, approval, broadcast, deployment, or restart is used
  for implementation verification.
- Tracked V2 execution remains disabled/dry-run.

## 16. Required tests and verification

Write focused tests after implementing each production slice. Cover at minimum:

### Protocol, listener, and policy

- exact event/topic and three outer selectors, V1-shape rejection, malformed ABI,
  wrong stack/target, and every V2 tuple field;
- regression coverage that preserves the deployed 3-second anti-snipe snapshot,
  state/read surface, exemption behavior, charge event, quote deductions/gross-up,
  and fee meanings, and that cannot silently adopt the local reference factory's
  stale 15-second default or the local curve/interface omissions;
- direct, LaunchAndBuy, no-buy, multiple-buy, wrong-curve, unrelated-log, refund,
  recipient-not-deployer, split-identity, and declared-affiliate receipts;
- raw observation persistence, accepted-event 0.01 ETH gate, dedupe retention,
  persistence rollback, reconnect, replay/live handoff, and cancellation;
- deployer/fee-recipient/sender/buyer/recipient propagation through all consumers;
- native executable and nonzero-pair alert-only outcomes;
- validated V2 supply, opening-token cheap gate, deployer-balance authoritative
  gate, mismatch/unavailable failure, and no V1 fixed-supply authority.

### Entry and transport

- full safe decision plus allowed supply permits one entry; every incomplete,
  late, unsafe, failed, or cancelled outcome releases or reconciles the nonce and
  never broadcasts;
- exact tax decay, confirmed-header boundary, idle-chain monotonic fallback, guard
  second, and nonzero-actual-tax circuit break;
- fresh quote, integer math, partial fill, nonzero minimum, 500-BPS bound, adverse
  movement, phase change, refund, receipt mismatch, and wrong recipient;
- fee refresh, capital/balance/gas cap, signing failure, provider disagreement,
  already-known, revert, timeout, uncertain nonce, restart, and duplicate callback;
- assertion that no conditional-RPC method or pending-transaction path exists.

### Approval, phase, V4, and exits

- exact curve allowance and both exact Permit2 layers, expiry, wrong spender,
  insufficient allowance, approval failure, restart reconciliation, and no arm
  before readiness;
- phases 0–3, phase-0 ready-to-graduate hold, unknown/regressed/unavailable phase,
  and phase change between quote and sign;
- exact pool-key/pool-ID reconstruction, Quoter tuple, router command/action order,
  uint128 bounds, deadline, slippage, receipt and balance reconciliation;
- curve and V4 sell fills, transition/rescued holds, partial and complete exits;
- creator/affiliate curve sells and post-graduation Transfer-plus-Swap attribution,
  receipt ordering, replay/dedupe, and no router-sender misattribution;
- shared automated/manual route with no V1 fallback;
- bundle recipient ranking, affiliate exclusions, and unchanged strategy thresholds.

### Persistence, runtime, and alerts

- additive schema, V1 backfill/defaults, nullable V2 pool until phase 2, no
  curve-as-pool, idempotent attempts, rollback, interrupted approval/exit, and
  restart repair;
- effective base/bot config remains disabled/dry-run and every mixed/stale stack is
  rejected;
- one resource/nonce owner under concurrent entry, approval, exit, manual action,
  cancellation, and shutdown;
- startup success/mismatch/partial failure, watchdog failure, and cleanup;
- Telegram-visible V2 payloads for traded, skipped, unsupported pair, split
  identity, transition, rescued, approval failure, and phase-2 route;
- correction of the three stale baseline expectations described in `V2-TEST-01`.

Run focused Pons tests, then the full relevant suite and mandatory source gates:

- `poetry run pytest -q` with the exact selection reported;
- `poetry run mypy src/`;
- `poetry run black src/ --check`;
- `poetry run ruff check src/`.

Classify every failure as introduced, pre-existing, environment-blocked, or a
contract discrepancy. No Foundry gate is required because no Solidity may change.

**Pattern reference:** Follow tests-after-production placement, Poetry execution,
strict mypy, Black, Ruff, and completion traceability in `AGENTS.md`.

## 17. Deliverables

Deliver:

- explicit V2 protocol, metadata, launch, curve, phase, quote, receipt, allowance,
  position, and venue contracts;
- V2-only listener with raw observation and accepted launch semantics;
- exact identity/affiliation/opening-buy mapping;
- unchanged unified authorization with V2 supply semantics;
- direct EOA curve entry through ordinary provider race;
- centralized allowance readiness;
- exact phase-aware curve and Universal Router V4 exits;
- migrated post-fill, price, dump/creator watch, bundle/strategy, manual trade,
  lifecycle, and restart paths;
- additive normalized persistence preserving V1 history;
- validated disabled/dry-run V2 configuration;
- alerts, metrics, documentation, focused tests, and completion traceability.

Do not deliver new Solidity, a vault, conditional RPC, a V1 dual runtime, an
unverified router placeholder, a hidden live toggle, exploratory spike work, or any
production mutation.

## 18. Completion evidence and traceability

The completion response must include:

1. a requirement-by-requirement matrix with changed files/symbols, tests, and status;
2. the bounded pre-edit drift-check result for every pinned address/hash/getter/ABI;
3. proof of exact identity and opening-buy propagation through every named consumer;
4. proof that conditional RPC and active V1/vault/V3 paths are absent;
5. deterministic curve and V4 encoder/quote/receipt fixture results;
6. migration/restart evidence and historical V1 preservation;
7. focused/full test and mypy/Black/Ruff results;
8. effective merged configuration proving V2 disabled/dry-run;
9. sanitized shadow/replay output with no signing or broadcast;
10. explicit residual owners: live deployment/cutover, signer/funding, and old-vault
    WETH recovery; and
11. confirmation that no key, approval, transaction, deployment, restart, commit,
    push, or publication occurred.

For every original requirement report `implemented`, `verified`, `blocked`, or
`not applicable`. Do not call the migration complete if a mandatory source gate or
settled route contract is blocked.

**Pattern reference:** Use the repository's requirement traceability, effective
configuration, dry-run, signer, runtime-doctor, and operator-runbook evidence gates.

## 19. Mandatory claim verification before any code

Before writing a single line of production code, re-open this prompt,
`Resources/prompts/Pons_V2_Migration.md`, `AGENTS.md`, `pyproject.toml`,
`.cursor/rules/project-rules-and-memories.md`, pertinent Pons knowledge-base pages,
every live module and symbol named here, effective configuration, schema/migrations,
relevant tests, current git status/diff, and every exact
`External_Projects_to_Reference/ponsfamily-main` file classified in section 2.1.
This is confirmation of the supplied reuse boundary, not delegated source discovery:
the known local/deployed differences are expected and must not trigger redesign.

Confirm, without redesigning the task, that:

- every named module, class, function, method, field, signature, and caller still
  exists with the stated relationship;
- the active checkout still has the V1 assumptions this task replaces;
- chain ID, every pinned address/runtime code hash, factory dependency getter,
  tax getter, event/topic, selector, tuple, phase, Quoter, Router, Permit2, and
  PoolManager contract still match sections 2 and 3; and
- each local `ponsfamily-main` source is used only within its stated classification,
  with the local 15-second factory default and omitted local curve/interface
  anti-snipe behavior rejected as runtime authority; and
- the effective configuration and current schema still match the stated pre-state.

Create a concise pre-implementation matrix with only `confirmed-current`,
`already-handled`, `stale`, or `contradicted`. There should be no
`unknown-needs-spike` category: this task does not delegate discovery. A cheap
read-only equality check is permitted; a new census, policy choice, provider probe,
route search, or architecture exercise is not.

If any material claim is stale or contradicted, flag it to the owner with exact
evidence and stop before implementation. Do not guess, silently substitute another
module/address/signature, mix deployed stacks, or repair the task contract on your
own. If all claims match, implement exactly as specified.

Immediately before sign-off, re-read this entire prompt and verify every
requirement against the actual diff, effective configuration, artifacts, and test
output.

**Pattern reference:** Use the Mandatory Claim Verification Gate and requirement
traceability convention in `AGENTS.md` and
`Resources-tracked/prompts/prompt_structure.md`; limit it to verification of this
settled implementation contract.

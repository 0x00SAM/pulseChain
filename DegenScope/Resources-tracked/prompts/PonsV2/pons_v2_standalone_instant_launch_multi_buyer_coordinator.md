# Task: Implement the Standalone Robinhood Pons V2 Instant Launch & Multi-Buyer Coordinator

## Task metadata

- **Repository:** `DegenScope-V2-Production`
- **Subsystem:** `PonsV2/`
- **Task type:** standalone TypeScript implementation
- **Scope:** native-ETH Pons V2 launch plus pre-graduation bonding-curve buys
- **Foundational ABI commit:** `2d3f2df627625432de70e73c51a02bdd33eb357b`

## Executor contract

Implement a functional standalone TypeScript subsystem named **Robinhood Pons v2
Instant Launch & Multi-Buyer Coordinator**.

`PonsV2/` was copied from the standalone Uniswap coordinator. Preserve its useful
architecture—creator launch, verified handoff, creator gate, buyer configuration,
simulation, receipts, and local artifacts—but replace all protocol behavior with
verified Robinhood Pons V2 behavior.

This task does **not** integrate with DegenScope's Python runtime. Do not modify or
import:

```text
src/degenscope_v2/
src/degenscope_v2/web/main.py
scripts/deploy_development.sh
```

Do not commit private keys, broadcast funded transactions, deploy contracts, or
push further commits unless separately authorized. Preserve unrelated worktree
changes.

## Authoritative materials

Read before editing:

```text
Resources-tracked/Pons_V2_docs.md
Resources-tracked/Pons_V2_abi_evidence.md
contracts/abis/PonsV2BondingCurve.json
contracts/abis/PonsV2LaunchAndBuy.json
contracts/abis/PonsV2LaunchFactory.json
contracts/abis/PonsV2LauncherToken.json
contracts/abis/PonsV2UniversalRouter.json
contracts/abis/PonsV2V4Quoter.json
src/degenscope_v2/pons/constants.py
src/degenscope_v2/pons/v2_identity.py
src/degenscope_v2/pons/v2_protocol.py
src/degenscope_v2/trading/pons_v2_quote.py
src/degenscope_v2/trading/pons_v2_executor.py
src/degenscope_v2/monitoring/pons_v2_listener.py
```

The Python files are protocol-reference evidence only. `PonsV2/` must not import
them, execute them, shell out to them, or depend on DegenScope service lifecycle.

The checked-in ABI artifacts are coordinator-focused, provenance-labelled
interfaces, not a claim of complete compiler-generated V2 ABIs. If a required
surface is missing, add a precise minimal ABI entry only after verifying it from
the evidence and live chain. Do not guess selectors or silently use the V1 ABI.

## Objective

Implement this standalone flow:

```text
creator signer
    ↓
read-only Pons preflight
    ↓
canonical launchAndBuy transaction
    ↓
confirmed TokenLaunched + creator CurveBuy receipt
    ↓
verified Pons handoff
    ↓
first observed head where every configured buyer's live recipient tax is zero
    ↓
batch-aware four-wallet ETH dispatch
    ↓
buyerA/buyerB/buyerC/buyerD: independently simulated and broadcast together
```

Support:

1. coordinated launch mode;
2. recovery/manual mode from a verified handoff;
3. fixed ETH input limits per configured wallet;
4. independent signer and nonce ownership per EOA using the donor send behavior,
   without introducing a custom nonce manager;
5. synchronized, batch-aware dispatch for up to four configured buyers, with a
   serialized fallback when batch safety cannot be proven;
6. local JSON launch, handoff, and result artifacts;
7. dry-run by default with explicit live confirmation.

## Settled Pons V2 architecture

Reverify this architecture read-only before implementation and fail closed if live
state contradicts it. Do not choose among alternate launch routes.

- Chain ID: `4663`.
- Factory: `0x7eD598BcEf8bd9Edd8C97A195C6d13f40801EC7e`.
- Launch-and-buy forwarder:
  `0xe33E9E479dF8802cb0866d5d05258bEc4cF62948`.
- Pair token: `address(0)` for native ETH.
- Creator route:
  `launchAndBuy(TokenParams, launchConfigId, address(0), quoteIn,
  minTokensOut, recipient, snipeTaxExemptions)`.
- Creator value: `launchFee() + quoteIn`.
- Secondary route: `BondingCurve.buy(quoteIn, minTokensOut, recipient)`.
- Secondary value: `quoteIn`.
- Neither `launchAndBuy` nor `BondingCurve.buy` has an on-chain deadline.
- For this task, `launchAndBuy(..., snipeTaxExemptions)` receives `[]`; no
  configured secondary buyer may be pre-exempted from snipe tax.

Do not substitute a Universal Router, V4 pool, V4 hook, or speculative alternate
route for the first ETH-only implementation slice. Graduated V4 ABI and documents
may remain as future protocol evidence, but graduated V4 execution is out of scope
for this task.

## Mandatory preflight

Before constructing creator or buyer calldata, validate the protocol, configuration,
economics, recipient, and balance prerequisites:

- chain ID and non-empty runtime code;
- pinned runtime identity for factory and launch-and-buy forwarder;
- `factory.launchForwarder()` equals the pinned forwarder;
- creator signer and creator `canLaunch` where available;
- selected launch config exists and is enabled;
- live `launchFee()`;
- live `maxCreatorTaxBps()`;
- live `snipeTaxStartBps()` and `snipeTaxSeconds()`;
- `previewLaunchEconomics(launchConfigId, address(0))`;
- `TokenParams.expectedEconomics` matches the preview;
- `TokenParams.creatorTaxBps <= maxCreatorTaxBps()`;
- nonzero creator fee recipient, creator buy recipient, quote input, and salt;
- positive creator `minTokensOut` derived from verified Pons V2 launch economics;
- creator-controlled salt policy;
- native ETH pair configuration;
- creator and buyer balance plus gas headroom;

The implementation must read live values during preflight rather than treating
currently observed values as permanent constants.

After those checks, build the final calldata and value, including the positive
creator or buyer minimum output. Then perform gas estimation and `eth_call` against
that exact transaction. Only a successful final simulation, together with explicit
`--confirm-live`, permits submission. Gas estimation and `eth_call` are therefore
post-build simulation steps, not prerequisites that can happen before calldata
exists.

## Creator launch

Use one canonical coordinated-launch path:

```text
launchAndBuy
  → confirmed receipt
  → receipt-backed creator gate
  → secondary buyer batch
```

Do not retain a generic donor-style post-launch creator mode for coordinated
launch. Recovery mode may consume an existing confirmed handoff, but must validate
its immutable identities and current chain state before broadcasting.

The returned launch transaction and its receipt must be validated together:

- the transaction hash returned by the send operation equal to the receipt's
  `transactionHash`;
- the transaction sender equal to the configured creator signer;
- the transaction target equal to the pinned LaunchAndBuy forwarder;
- `TokenLaunched` emitted by the pinned Pons V2 factory (the forwarder is the
  transaction target, not the event emitter);
- `TokenLaunched.deployer` equal to the transaction sender;
- expected token and curve;
- native ETH pair;
- decoded `launchAndBuy` calldata and `TokenLaunched.launchConfigId` both equal
  the configured launch config ID. `getLaunchedToken(token)` does not expose a
  launch config ID; validate it separately only against fields its tuple
  exposes, including token, curve, deployer, creator fee recipient, pair token,
  graduation threshold, creator tax/buyback state where applicable, and
  existence/phase;
- creator opening `CurveBuy`;
- creator recipient. Do not require `CurveBuy.buyer` to equal the creator EOA:
  accept the documented launch-deployer or LaunchAndBuy-forwarder identity, while
  requiring the intended creator recipient;
- actual quote input, token output, fees, and taxes;
- `CurveBuyRefunded`, when emitted, matched by its indexed buyer to the
  corresponding `CurveBuy.buyer`, not to the token recipient.

Do not treat planned launch values as actual fills.

The configured launch salt is part of the launch identity. Persist it in the
launch artifact before execution and reuse it exactly on rerun or manual
reconciliation. Never silently generate a replacement salt after an ambiguous
submission or failed process.

The creator's launch-time `minTokensOut` must be positive and derived with a
verified procedure: either reproduce the initial Pons V2 curve/economics math
from the selected launch configuration using integer arithmetic, or use a
no-broadcast `launchAndBuy` simulation with a positive probe minimum to obtain
the expected opening output before applying the configured slippage policy. Do
not discover it with `minTokensOut = 0`, and never broadcast a zero minimum.
Re-simulate and estimate gas against the final `launchAndBuy` calldata containing
that actual minimum, and document which verified procedure was used.

## Snipe-tax policy

Snipe tax is keyed by recipient, not transaction sender. The snipe-tax schedule
is fixed per launch while the current tax decays during the opening window;
factory values are live launch settings, not permanent constants.

For coordinated launch:

1. resolve the creator recipient and every buyer recipient;
2. deduplicate recipients;
3. pass an empty `snipeTaxExemptions` list; no secondary buyer recipient may be
   deliberately exempted in this implementation slice;
4. remember that the factory/forwarder automatically exempts the launch deployer,
   creator fee recipient, and creator opening-buy recipient as applicable;
5. verify that each configured buyer recipient is distinct from those automatic
   creator exemptions and is not exempt on the resolved curve;
6. fail closed if the launch call path unexpectedly adds a configured buyer to
   the exemption set.

The required end-to-end behavior is to release the entire configured buyer batch
at the first observed chain head where every configured buyer's recipient-specific
tax gate is clear. All configured secondary buyers are non-exempt in this task:

1. resolve all signer accounts and recipients during launch confirmation;
   complete signer/client setup, configuration validation, and balance/gas
   checks during this preparation window so the zero-tax release path does not
   contain avoidable setup or sleep delays;
2. subscribe to new heads immediately after the creator receipt when the RPC
   transport supports it;
3. when only HTTP is available, poll the block number at a bounded 200 ms
   interval and perform tax reads only when the head changes;
4. immediately check the current head, then at each subsequent new head read
   `currentSnipeTaxBps(recipient)` for all configured
   buyers in parallel, using the same head when the RPC supports block-tagged
   reads;
5. proceed immediately when every buyer reads zero; do not sleep after that
   observation, and do not infer zero from a timer or from one buyer reaching
   zero earlier;
6. if the bounded wait expires while any buyer tax remains nonzero, record the
   batch as blocked/skipped and do not broadcast it.

If the resolved curve does not expose a callable recipient-specific tax read, or
that read is unavailable or reverts, fail closed. Do not replace the live tax
gate with elapsed time, a source default, or a guessed selector.

Recovery mode cannot change an existing launch's exemption list, so it uses the
same new-head zero-tax gate and never assumes that a configured number of seconds
has elapsed. A fixed sleep is not sufficient: the verified live curve behavior is
nonlinear. The 2026-09-24 live audit reported
`snipeTaxStartBps() == 9900` and `snipeTaxSeconds() == 3`, while the tracked docs
prose describes a five-second window and the published source default is fifteen
seconds. The existing V2 reference implementation reproduces the deployed
right-shift-style decay, but its intermediate values are illustrative only, not
protocol constants or release conditions. Read the actual curve function and live
launch settings for every run.

Use the captured live `snipeTaxSeconds` and the curve's `launchedAt()` (or the
launch block timestamp) to identify the earliest protocol window boundary. The
default local stop deadline is that launch timestamp plus the live window plus a
two-second guard. If the launch timestamp cannot be resolved, use the gate-start
time plus the same window and guard. Permit an explicit larger override up to
120 seconds, never a shorter one. Do not wait a full additional window merely
because receipt processing was slow. The guard only prevents an unbounded wait;
it does not authorize the trade. A new-head read showing
`currentSnipeTaxBps(recipient) == 0` is the only release condition.

Parse and verify `SnipeTaxCharged(address,uint256)` when present in a receipt. A
successful buyer result must not report a nonzero actual snipe tax. If the live
deployment does not emit that event for a zero-tax buy, receipt settlement still
comes from `CurveBuy` and `CurveBuyRefunded`; do not require an event that the
verified live surface does not provide.

## Batch-aware bonding-curve buys

Pons V2 is a mutable constant-product bonding curve. Each successful buy changes
the reserves and therefore changes the next quote. The donor's concurrent
`Promise.all` dispatch may be reused only after adapting it to the bounded batch
below; never quote all buyers independently from one snapshot and hope that a
large slippage value makes the stale plans safe.

For one configured batch of one to four buyers (all non-exempt in this task),
after the first observed zero-tax head:

1. capture the observed head and take one fresh authoritative curve snapshot,
   preferably at that same block tag for all reads;
2. read `getLaunchedToken(token)`, curve identity, native-quote capability,
   phase, `getReserves()`, `feeBps()`, `creatorTaxBps()`, `sellableTokens()`,
   `readyToGraduate()`, and each buyer's zero tax state;
3. enumerate every internal order of the configured buyers (at most `4! = 24`)
   and simulate each order using the exact Pons integer math, including reserves,
   fees, creator tax, sellable-token limits, spent input, and refunds;
4. for each buyer, derive the worst execution rate/output across all permitted
   internal orders, then compute its positive `minTokensOut` from that worst
   internal result and the buyer's configured external-market slippage allowance;
5. prove that every permitted order remains phase `0`, keeps `sellableTokens() > 0`
   for every member, and produces no clamped/partial final fill or graduation
   transition. If this cannot be proven, do not dispatch the batch; use the
   serialized fallback below or stop according to the configured safe policy;
6. build all four-or-fewer direct curve transactions from those per-buyer
   minimums, then run final gas estimation and `eth_call` for all of them in
   parallel against the captured plan head where the RPC supports block tags;
7. if any final simulation fails, do not broadcast any part of the batch; refresh
   the head/snapshot and replan immediately within the bounded local policy,
   without waiting for another tax window; use the serialized fallback or stop
   if the batch still cannot be proven safe;
8. once every final simulation succeeds and `--confirm-live` is present, broadcast
   the independently signed direct curve transactions together in the same send
   turn, with no intentional inter-buyer delay, then await and settle their
   receipts concurrently.

The captured plan head is the quote and simulation reference, not a requirement
that all four transactions land in that same block. Do not add a same-head wait,
receipt-by-receipt barrier, or deliberate sleep between the four sends.

The parallel send is a synchronized, batch-aware dispatch, not permission to
reuse stale quotes. The sequencer may include the transactions in any order; the
permutation analysis must make every permitted internal order satisfy its own
minimum. External traders may still move the curve between simulation and
inclusion, so the configured external slippage allowance is a finite risk
budget, not a guarantee of execution. A newer head arriving during the critical
path is expected and is not, by itself, a reason to discard the batch, wait for
another head, or serialize the buys. Only a failed final simulation, a phase or
identity contradiction, or another explicit safety failure may stop/replan it.
These remain separate EOA transactions; do not replace them with a router call,
contract multicall, or shared nonce.

Batch mode is limited to the configured buyer set of at most four wallets. If
more than four buyers are configured, use the serialized fallback rather than
silently truncating the batch or approximating its permutations.

If the batch cannot be proven safe, the serialized fallback is:

```text
buyer A:
  fresh state → fresh quote → positive minimum → simulate → send → receipt
buyer B:
  repeat every read immediately after buyer A reaches an unambiguous terminal state
buyer C/D:
  repeat the same flow
```

Non-mutating work such as signer loading, recipient resolution, balance checks,
tax reads, and final simulations may be concurrent. Mutating curve transactions
may be broadcast concurrently only as the fully simulated bounded batch above.
The four sends are not atomic: if one send fails or becomes ambiguous after a
sibling has been accepted, record each known submission, stop any unsent
remainder, and require manual reconciliation rather than resending automatically.

`slippageBps` is the buyer's external-market allowance after known internal batch
impact has already been priced exactly. Preserve a positive minimum and keep the
value finite, per-buyer, and operator-configurable; the operator may choose a
deliberately high value when accepting the corresponding price risk. Do not use
`minTokensOut = 0`, `9_999` bps merely to force fills, or a shared minimum across
buyers. The current donor configuration's `1_000` bps is an inherited starting
value, not a protocol guarantee or a substitute for batch-aware quoting. Do not
silently change that default in code.

The exact Pons quote must account for:

- base fee;
- creator tax;
- zero snipe tax after the release head;
- mutable reserves;
- sellable-token clamping;
- partial-fill refunds;
- the configured external slippage allowance.

`amountWei` is the requested maximum input, not necessarily the actual amount
spent. Persist separately:

- requested quote input;
- actual quote input;
- tokens received;
- refund;
- base fee;
- creator tax;
- snipe tax;
- minimum output;
- receipt hash.

`BondingCurve.buy` has no on-chain deadline parameter. Use only a coordinator-side
plan expiry or quote-freshness limit, named accurately in the Pons configuration
(`quoteFreshnessSeconds` or equivalent). Do not retain a donor `deadlineSeconds`
field with misleading on-chain semantics, invent a deadline argument, or route
through another contract to obtain one.

## Graduation policy

This task implements launch plus pre-graduation bonding-curve buys only.

Before releasing a synchronized batch, require phase `0`, an executable native
curve, `sellableTokens() > 0`, and `readyToGraduate() == false`, then require the
permutation proof to show that no internal order exhausts the sellable allocation
or triggers graduation. The serialized fallback repeats these checks before each
buyer.

External activity can still graduate the launch after the snapshot. If a submitted
batch member encounters `CurveGraduated`, a graduation phase change, or another
definite receipt failure, record that result and do not automatically rebroadcast
or route the remaining buyers through V4. An ambiguous submission stops manual
reconciliation for the affected batch. The task has no speculative graduated-V4
fallback.

If a safe serialized fallback reaches a terminal `Swept`, `PoolCreated`, or
`Rescued` state, record explicit terminal/skipped results and stop the remaining
buyers. Use receipt events to record actual input, tokens out, and refund.

## Pons-specific handoff

Do not retain donor `poolKey` or `poolId` as required handoff fields.

The verified handoff must contain at least:

- schema version;
- chain ID;
- factory;
- launch-and-buy forwarder;
- launch transaction and block;
- launch block timestamp or resolved curve `launchedAt()`;
- launch transaction sender;
- entrypoint: `launch_and_buy`;
- launch log index for the validated `TokenLaunched` event;
- exact configured salt;
- token;
- curve;
- launcher/deployer;
- creator fee recipient;
- creator buy recipient;
- launch config ID;
- native ETH pair marker;
- expected launch economics;
- creator requested quote input;
- creator configured minimum output;
- creator actual quote input;
- creator tokens received;
- creator refund;
- declared snipe-tax exemptions: `[]` for this task;
- launch-time `snipeTaxStartBps` and `snipeTaxSeconds` read during preflight;
- current phase;
- graduation threshold;
- verification timestamp.

The handoff must be receipt-derived and revalidated against live chain state before
recovery execution. A JSON field claiming `verified` is not sufficient.

## Receipt settlement

A successful secondary buyer requires:

- successful receipt status;
- receipt hash equal to the transaction hash returned by the send operation;
- `CurveBuy` emitted by the expected curve;
- expected signer as buyer;
- expected recipient;
- decoded actual quote input;
- decoded token output;
- decoded fee and tax;
- decoded refund, if present;
- zero actual snipe tax.

`CurveBuyRefunded` is keyed by indexed `buyer`, not `recipient`. Attribute each
refund to the corresponding `CurveBuy.buyer` within the same curve transaction,
including the LaunchAndBuy opening case where the observed buyer may be the
forwarder. Never key refunds only by recipient. Validate that the actual quote
input plus refund equals the requested quote input when a refund is emitted;
otherwise fail closed on an ambiguous or unmatched refund.

Separate contract custom errors from local validation, plan expiry, tax blocking,
phase blocking, nonce failure, RPC failure, broadcast uncertainty, and receipt
failure. Unknown revert selectors must become `unknown_contract_error`, never a
successful or generic slippage result.

## Persistence, ambiguity, and manual recovery

Preserve the donor's lightweight JSON artifact model. Do not introduce a database,
transaction journal, signed-ready state machine, attempt-generation framework,
automatic replacement engine, background recovery service, or distributed lease
manager.

- Persist the configured launch salt and launch inputs before attempting the live
  launch, then write the receipt-derived Pons handoff before starting secondary
  buyers.
- Preserve the donor result artifacts and record available transaction hashes,
  receipts, actual fills, failures, and skipped buyers.
- Where practical within the existing JSON model, checkpoint the aggregate result
  after each buyer reaches a definite result. This is operator evidence, not an
  automatic recovery ledger.
- Do not automatically retry or rebroadcast a launch or buyer whose send/receipt
  outcome is ambiguous. Stop any remaining batch/fallback dispatch, record the
  ambiguity with non-secret evidence, and require manual on-chain reconciliation
  before retrying.
- A deliberate retry is an operator action only after the previous transaction's
  state has been established. Never silently generate a new launch salt or replay
  a capital transaction because a local artifact is missing.
- Treat one live coordinator invocation per handoff as the supported operating
  model. Do not add a lease subsystem merely to enforce this rule.
- Never store private keys or secret-bearing environment values.

## Wallets and configuration

Reuse the same wallet identities as the Uniswap donor:

- `creator`;
- `buyerA`;
- `buyerB`;
- `buyerC`;
- `buyerD`, when configured.

Do not copy or print private keys. Preserve the same EVM wallet identities but
keep signer configuration independent: resolve keys only from
`PONS_V2_SIGNER_<ALIAS>_PRIVATE_KEY` in the Pons environment. Do not read donor
`UNISWAP_SIGNER_*` variables or donor env files. Each EOA remains separately
funded and signed, with no custom nonce manager.

The Pons configuration may add only the minimal protocol-specific fields needed
for this flow: a bounded local tax-wait override and `quoteFreshnessSeconds` in
place of the donor's misleading `deadlineSeconds`. The launch configuration must
send `snipeTaxExemptions: []`; secondary buyer recipients are non-exempt and are
released only after the live new-head tax gate reads zero.

Refactor all active names, package metadata, CLI output, configuration, scripts,
tests, logs, and documentation from Uniswap to Pons V2. Remove active donor
dependencies such as the Uniswap launch/router/V3/V4 SDKs unless a verified Pons
surface proves one is required. Do not delete historical donor documentation or
future graduated-V4 evidence when clearly labelled.

## Safety boundaries

- dry-run/simulation is the default;
- live broadcast requires explicit `--confirm-live`;
- dry-run resolves addresses, performs reads, builds calldata, estimates gas, and
  uses `eth_call` only; it does not sign, reserve a nonce, or broadcast;
- do not perform funded live execution during implementation;
- do not deploy contracts;
- do not modify DegenScope Python files;
- do not add Telegram, FastAPI, SQLite, Redis, or service-lifecycle integration;
- do not add non-ETH pair support;
- do not add speculative graduated-V4 fallback behavior;
- do not push commits unless separately authorized.

## Verification

After the production path is implemented and independently re-inspected:

1. run TypeScript build/typecheck;
2. validate JSON and ABI artifacts;
3. test launch and curve-buy encoding;
4. test empty buyer exemption configuration, new-head zero-tax gating, and
   timeout behavior;
5. test four-buyer permutation quoting, synchronized dispatch, serialized fallback,
   fresh-state quoting, and positive slippage floors;
6. test partial fills, refunds, graduation stops, and receipt settlement;
7. test creator sender/deployer/forwarder/factory identity checks, buyer-keyed
   refund attribution, handoff validation, signer aliases, ambiguous-send stop
   behavior, and error classification;
8. run read-only live checks for chain identity, forwarder, launch config, fee,
   economics, pair state, curve state, and tax;
9. perform final-calldata launch `eth_call`/gas estimation without broadcasting;
10. simulate buyer execution from an existing verified handoff.

Do not claim an end-to-end launch plus buyer simulation from disconnected live-RPC
`eth_call`s whose state is not persisted. No funded live transaction may be
broadcast.

## Final report

Report:

- changed files;
- exact Pons launch and buy route;
- verified addresses and selectors;
- same EOA identity mapping with the isolated Pons signer environment;
- tax-head gating, batch ordering/slippage, and serialized fallback behavior;
- graduation-stop behavior;
- JSON artifacts, ambiguity stop, and manual recovery behavior;
- tests and commands run;
- read-only live evidence;
- unresolved discrepancies;
- confirmation that no funded transaction was broadcast.

If any required live behavior contradicts the checked-in evidence, stop the
affected path and report the discrepancy. Do not invent a fallback route.

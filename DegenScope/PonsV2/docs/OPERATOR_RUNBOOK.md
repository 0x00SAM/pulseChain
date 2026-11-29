# Pons V2 Operator Runbook

Run from `PonsV2/`. Copy `.env.example` to the ignored `PonsV2/.env`, restrict
it with `chmod 600 .env`, and enter the Robinhood RPC and Pons-specific signer
values there. Use the same EVM wallet
identities as the donor; Pons does not read the donor's environment variables or
environment file. HTTP RPC is required. An existing operator WSS endpoint is
used when `ROBINHOOD_RPC_WSS` or
`ROBINHOOD_WSS_URL` is set; otherwise the coordinator uses its 200 ms HTTP
block-number fallback. When WSS is active, Pons reads state at the WSS-observed
block through that same provider after checking its chain ID.

## Read-only checks

```bash
npm install
set -a; . ./.env; set +a
npm run validate:metadata -- --config config/instant-launch.json
npm run inspect:protocol -- --config config/instant-launch.json
npm run build
npm test
```

The logo must already be uploaded to IPFS and `metadata.logo` must use its
`ipfs://<CID>` URI. `validate:metadata` retrieves it through the Pinata public
gateway and validates its type, signature, and 8 MiB limit. The coordinated
launch repeats this check before launch simulation or submission. Social values
must be empty or HTTPS URLs. They are written on chain in
launch calldata; after confirmation, Pons reads `getTokenInfo()` and checks
those values against the launch.

`inspect:protocol` checks chain 4663, pinned factory and LaunchAndBuy runtime
identity, `factory.launchForwarder()`, and current launch economics/settings.
It does not sign or send a transaction.

## Coordinated launch

Review the existing salt and amount limits in `config/instant-launch.json`.
The local artifact retains legacy `extraData`, while the Pons V2 `TokenParams`
sent on chain has no `extraData` field. The default configured slippage remains
1,000 bps; operators may choose another finite value after reviewing simulation
results, but the code does not silently change that default.

Dry-run is the default:

```bash
npm run execute:coordinated-launch -- --config config/instant-launch.json
```

The flow validates live Pons preflight state, simulates `launchAndBuy` first
with a positive probe minimum, derives a positive configured minimum, then
estimates gas and simulates the exact final calldata. It records the configured
salt and launch inputs before any live send.

`--confirm-live` is required to send. Use it only after reviewing the calldata,
minimum output, creator recipient, secondary recipient identities, and amounts:

```bash
npm run execute:coordinated-launch -- \
  --config config/instant-launch.json --confirm-live
```

The launcher passes `snipeTaxExemptions: []`. Secondary recipients equal to the
creator/deployer, creator fee recipient, or creator opening-buy recipient are
rejected before launch. After receipt, the coordinator checks the live
`snipeTaxExempt` and `currentSnipeTaxBps` selectors on the actual curve. A missing
or reverting live selector blocks buyer dispatch.

The first observed new head where every configured secondary recipient has zero
live tax triggers one fresh curve snapshot and an exhaustive internal ordering
proof. For up to four buyers it simulates every permutation, mutating reserves
after each exact integer quote. Internal price impact is included before the
per-buyer external slippage floor. Graduation-edge, clamped, or partial-fill
orders are rejected. Safe buyers receive final parallel gas and `eth_call`
checks, then their independent EOAs send in the same event-loop turn. No
same-head barrier or intentional send delay is used.

For an unsafe batch or more than four buyers, the configured buyer set is
processed through a fresh-state serialized fallback. If a send or receipt is
ambiguous, known hashes are recorded, automatic retries stop, and chain
reconciliation is required. Each returned hash begins receipt tracking while
sibling sends remain in flight. JSON receipt updates are serialized in process.
Artifacts distinguish contract errors, unknown contract selectors, local
validation, tax and phase blocks, plan expiry, nonce and RPC failures,
broadcast uncertainty, and receipt failures.

Receipts record actual input, token output, fee, creator tax, and buyer-keyed
refund. A partial fill after external curve movement is accepted only when its
actual input and output satisfy Pons' price bound and the refund reconciles to
the configured input.

## Manual handoff recovery

The launch handoff is written from the confirmed transaction and receipt, then
revalidated against current chain state before recovery:

```bash
npm run execute:coordinator -- \
  --handoff research/launches/pons-v2-example-handoff.json \
  --config config/buyer-batch.json
```

Recovery is dry-run by default. Add `--confirm-live` only after confirming that
the previous launch and any earlier buyer attempts have been reconciled. Existing
attempt artifacts block another live dispatch when they record a send, receipt,
or unresolved outcome. A deliberately changed output path is an operator action
after on-chain reconciliation, never a way to bypass an ambiguous result.

No transaction in this runbook uses a deadline argument: Pons V2 curve buys have
no on-chain deadline. `quoteFreshnessSeconds` bounds the local plan lifetime, and
`taxWaitOverrideSeconds` may extend the live tax wait up to 120 seconds but may
not shorten the captured live tax window plus its guard.

# Robinhood Pons V2 Instant Launch & Multi-Buyer Coordinator

This TypeScript package runs a native ETH Pons V2 launch and coordinates the
creator opening buy with up to four independent secondary EOAs. It is standalone
from the DegenScope Python runtime.

## On-chain routes

- Creator launch and opening buy: `launchAndBuy(TokenParams, launchConfigId,
  address(0), quoteIn, minTokensOut, recipient, [])` at
  `0xe33E9E479dF8802cb0866d5d05258bEc4cF62948`; `msg.value` is the live launch
  fee plus creator quote input.
- Secondary buy: `BondingCurve.buy(quoteIn, minTokensOut, recipient)` directly
  against the curve recorded by the factory; `msg.value` is the configured input.
- Chain ID: `4663`. Factory:
  `0x7eD598BcEf8bd9Edd8C97A195C6d13f40801EC7e`.

The task uses curve trading only. V4 artifacts in this directory are historical
graduation evidence and are not an execution route.

## Setup and read-only inspection

Run commands from `PonsV2/`. Source the existing environment without printing it:

```bash
npm install
cp .env.example .env
chmod 600 .env
# Add Robinhood RPC and PONS_V2_SIGNER_* values to this local Pons-only file.
set -a; . ./.env; set +a
npm run inspect:protocol -- --config config/instant-launch.json
npm run build
```

Optional new-head subscription uses an operator-provided
`ROBINHOOD_RPC_WSS` or `ROBINHOOD_WSS_URL`. Without one, the coordinator polls
HTTP block numbers every 200 ms and reads recipient taxes only when the head
changes. A WSS endpoint is chain-checked and also serves the block-tagged tax,
identity, curve-snapshot, and final simulation reads for its observed head.

The creator and buyers use the same EVM wallet identities as the donor, while
Pons reads keys only from its isolated signer environment:

```text
PONS_V2_SIGNER_CREATOR_PRIVATE_KEY
PONS_V2_SIGNER_BUYERA_PRIVATE_KEY
PONS_V2_SIGNER_BUYERB_PRIVATE_KEY
PONS_V2_SIGNER_BUYERC_PRIVATE_KEY
PONS_V2_SIGNER_BUYERD_PRIVATE_KEY
```

Keys belong only in the untracked environment. Wallet clients and transaction
signatures remain independent per EOA; the package adds no nonce manager.

## Coordinated launch

`config/instant-launch.json` holds the active operator-provided token identity,
metadata, launch settings, and coordinated buyer inputs. Review it before each run.
`extraData` remains in the local configuration artifact; Pons V2 `TokenParams`
does not have an `extraData` member, so it is not sent on chain.

Upload the logo to IPFS separately and set `metadata.logo` to its canonical
`ipfs://<CID>` URI. Before launch, the pipeline resolves that CID through the
public Pinata gateway and checks content type, image signature, and the 8 MiB
limit. The same check is available as a separate read-only preflight command.
Social fields must be empty or HTTPS links and are passed directly in launch
calldata. After a confirmed launch, the receipt validator reads `getTokenInfo()`
and compares the on-chain logo, description, socials, and deployer with the
decoded launch calldata. Run the optional metadata check without signing or
sending a transaction:

```bash
npm run validate:metadata -- --config config/instant-launch.json
```

The command defaults to dry-run. It validates the live factory and forwarder,
launch config, live launch fee and tax settings, native economics, signers,
recipients, and balances. It uses a positive `launchAndBuy` simulation probe to
derive creator `minTokensOut`, then estimates and simulates the final calldata.
No zero minimum is used.

```bash
npm run execute:coordinated-launch -- --config config/instant-launch.json
```

Only a later explicitly authorized operator run may add `--confirm-live`:

```bash
npm run execute:coordinated-launch -- \
  --config config/instant-launch.json --confirm-live
```

Before a send, the exact salt, inputs, calldata, and positive minimum are written
to `research/launches/`. A prior attempted or ambiguous launch artifact blocks
automatic resubmission. The launch receipt and transaction are checked together;
the launch config ID is validated from decoded calldata and `TokenLaunched`,
while `getLaunchedToken` is checked only for fields that it actually exposes.

## Buyer release and dispatch

Every buyer recipient must be distinct from the creator/deployer, creator fee
recipient, and creator opening-buy recipient. The launch passes an empty
`snipeTaxExemptions` list. Once the curve exists, every secondary recipient must
also pass the live `snipeTaxExempt(address)` check. Each new head is checked for
zero `currentSnipeTaxBps(recipient)` across the full set; elapsed time never
releases the batch.

At the first observed all-zero head, the coordinator reads one curve snapshot,
simulates every internal ordering from that same state using exact integer buy
math and each wallet's own amount, and rejects graduation-edge, clamped, or
partial-fill orderings. Each wallet's minimum is derived from its worst known
internal output first, then its configured finite external slippage allowance is
applied. The donor's 1,000 bps default is unchanged.

When the proof succeeds, final gas estimates and `eth_call` checks run in
parallel, followed by independent EOA sends in the same event-loop turn. A newer
head alone does not discard the plan. If a synchronized batch cannot be proven
safe, the coordinator uses a fresh-state serialized fallback or stops. If a
final batch simulation fails, it refreshes and replans once immediately, then
uses the serialized fallback or stops. The serialized fallback waits for each
unambiguous receipt before planning the next wallet.

Manual/recovery mode consumes a receipt-backed handoff and revalidates its launch
transaction, receipt, calldata, event, factory record, curve identity, and current
phase before any buyer operation:

```bash
npm run execute:coordinator -- \
  --handoff research/launches/pons-v2-example-handoff.json \
  --config config/buyer-batch.json
```

Add `--confirm-live` only for an explicitly authorized operator execution.
Any send error or unresolved receipt is treated as ambiguous: known hashes are
recorded, no automatic resend occurs, and manual chain reconciliation is
required. Each returned hash begins receipt tracking immediately while sibling
sends remain in flight. Concurrent result checkpoints are serialized to one JSON
artifact. Artifacts retain a failure class; known revert selectors include the
contract error name and raw bytes, while unknown selectors are recorded as
`unknown_contract_error`. A send error remains `broadcast_uncertainty`, with its
underlying nonce or RPC classification retained separately.

Receipt settlement records actual quote spent and buyer-keyed refunds. If
external activity causes a partial fill after the snapshot, the receipt is
accepted only when it satisfies Pons' requested-input price bound and the
returned input plus refund reconciles to the configured input.

## Local verification

After reviewing source and the exact active path:

```bash
npm run build
npm test
```

No funded transaction is part of implementation verification.

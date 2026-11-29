# Multi-Buyer Instant Launch Execution Coordinator

> Historical Uniswap-donor design. The active Pons V2 contract is documented in
> `../../../README.md` and `../../OPERATOR_RUNBOOK.md`.

**Date:** 2026-08-05  
**Status:** Approved design; implementation pending written-spec review

## Goal

Add a separate off-chain execution layer that accepts a verified Instant Launch
handoff, optionally runs the creator's post-launch buy first, and then submits
fixed-ETH buys from a configurable list of controlled, independently funded
EOAs concurrently.

The layer must support both:

1. Automatic operation in the same end-to-end command as launch and optional
   atomic creator buy.
2. Manual or recovery operation from a persisted verified handoff file.

The existing launch and atomic creator-buy layer remains the sole owner of
launch construction, launch simulation, receipt verification, token prediction,
pool initialization verification, and creator-buy verification.

## Scope boundary

This phase adds no Solidity contract and no third-party launch integration.
Every buyer continues to use the official Robinhood Uniswap v4 pool and official
Universal Router through an independent EOA transaction.

The coordinator does not re-decode `TokenLaunched`, rediscover the pool, or
repeat launch verification. It consumes the verified handoff produced by the
existing launch layer and performs only structural handoff validation, buyer
quoting, simulation, signing, submission, and result recording.

## Authority and safety assumptions

- Robinhood Chain ID is `4663`.
- Robinhood uses sequencer ordering; the coordinator does not assume public
  pending-transaction visibility or Ethereum-style mempool priority.
- The launch layer must return only after its required receipt and event/pool
  checks succeed.
- A creator buy embedded in the atomic launch is considered the creator-first
  gate and does not get sent again.
- If the launch has no embedded creator buy and a post-launch creator buy is
  configured, that transaction is sent and confirmed before any secondary buy
  is submitted.
- A creator-first submission order is enforceable within this coordinator, but
  cannot guarantee priority against unrelated external wallets or the
  sequencer's final ordering.

## Architecture

### Launch handoff

The existing launch executor returns and persists a machine-readable
`VerifiedLaunchHandoff`:

```json
{
  "schemaVersion": 1,
  "status": "verified",
  "chainId": 4663,
  "token": "0x0000000000000000000000000000000000000000",
  "poolId": "0x0000000000000000000000000000000000000000000000000000000000000000",
  "poolKey": {
    "currency0": "0x0000000000000000000000000000000000000000",
    "currency1": "0x0000000000000000000000000000000000000000",
    "fee": 2500,
    "tickSpacing": 60,
    "hooks": "0x0000000000000000000000000000000000000000"
  },
  "launchTransaction": "0x0000000000000000000000000000000000000000000000000000000000000000",
  "launchBlock": 0,
  "creator": "0x0000000000000000000000000000000000000000",
  "creatorBuy": {
    "status": "confirmed",
    "mode": "inLaunch",
    "transaction": "0x0000000000000000000000000000000000000000000000000000000000000000",
    "amountInWei": "0"
  }
}
```

The zero values above are schema examples only; validation rejects zero token,
pool, transaction, creator, or amount values where the field is required.
The `status` must be `verified`, the chain must be 4663, and the handoff token,
pool key, and pool ID must be internally consistent with the launch artifact.

The handoff is passed in memory during automatic operation and written to disk
for audit and recovery. It contains no private key or secret.

### Buyer coordinator

The coordinator has one responsibility: execute configured buys after the
verified handoff's creator-first gate is satisfied.

Automatic flow:

```text
launch build
  -> launch simulation
  -> launch broadcast
  -> existing launch verification
  -> VerifiedLaunchHandoff
  -> creator gate
  -> quote/simulate each buyer
  -> concurrently submit independent buyer EOAs
  -> persist per-buyer results
```

If `creatorBuy.mode` is `inLaunch`, the creator gate is already satisfied by
the verified atomic-launch receipt. If it is `postLaunch`, the coordinator
uses the creator signer alias, sends the configured exact-input buy, waits for
its successful receipt, and only then starts the secondary batch.

The secondary batch uses `Promise.allSettled`-style independent execution:
one failed buyer does not invalidate successful independent buys. Each buyer
gets its own nonce read, quote, minimum output, deadline, gas estimate,
`eth_call`, signed transaction, receipt, and result status.

## Configuration

Add an optional `coordinator` section to the launch configuration. Existing
direct and atomic launch configurations remain valid when this section is
omitted.

```json
{
  "coordinator": {
    "enabled": true,
    "handoffOut": "research/launches/latest-handoff.json",
    "creatorBuy": {
      "mode": "inLaunch"
    },
    "buyers": [
      {
        "id": "buyerA",
        "signer": "buyerA",
        "amountWei": "100000000000000",
        "slippageBps": 100,
        "recipient": "self",
        "deadlineSeconds": 120
      },
      {
        "id": "buyerB",
        "signer": "buyerB",
        "amountWei": "50000000000000",
        "slippageBps": 100,
        "recipient": "self",
        "deadlineSeconds": 120
      }
    ],
    "abortSecondaryOnCreatorFailure": true
  }
}
```

Rules:

- `enabled` defaults to `true` when a coordinator section exists; setting it
  to `false` disables automatic secondary execution.
- An empty buyer list is valid and performs no secondary transactions.
- Each buyer ID is unique and each signer alias is explicit.
- `amountWei` is a positive decimal integer string and is the exact native ETH
  input for that buyer.
- `slippageBps` is an integer from 0 through 9,999.
- `deadlineSeconds` is an integer bounded to a safe operational window.
- `recipient: "self"` resolves to the buyer signer address. An explicit
  recipient address is also supported, but it cannot be zero.
- `abortSecondaryOnCreatorFailure` defaults to `true`.
- The coordinator must reject duplicate signer aliases unless explicitly
  configured otherwise; this prevents nonce ownership collisions.

### Signer secrets

Signer aliases resolve only from environment variables. The tracked example
contains placeholders, never key material:

```bash
PONS_V2_SIGNER_CREATOR_PRIVATE_KEY=
PONS_V2_SIGNER_BUYERA_PRIVATE_KEY=
PONS_V2_SIGNER_BUYERB_PRIVATE_KEY=
```

The implementation normalizes aliases to environment names, derives the EOA
address, and verifies that the configured signer address is the intended buyer
before simulation or broadcast. Private keys are never logged, serialized into
handoffs, or included in errors.

## Execution modes

### Automatic

The launch command enables the coordinator by default when configured:

```bash
npm run execute:coordinated-launch -- \
  --config config/instant-coordinated-launch.example.json \
  --confirm-live
```

The command must refuse broadcast without `--confirm-live`. It runs the
existing launch simulation and verification first, then hands the verified
artifact to the coordinator in memory and persists the same artifact for
recovery.

### Manual/recovery

The coordinator can consume a previously persisted verified handoff:

```bash
npm run execute:coordinator -- \
  --handoff research/launches/latest-handoff.json \
  --config config/buyer-batch.json \
  --confirm-live
```

Manual mode still validates chain ID, signer aliases, token/pool structural
consistency, buyer balances, current quote, gas estimate, and full simulation.
It does not repeat launch event discovery.

### Dry-run default

Without `--confirm-live`, automatic and manual modes build and simulate all
transactions but send none. The dry-run output reports:

- creator gate status;
- every signer address, without private keys;
- exact ETH amount per buyer;
- expected token amount and minimum output;
- deadline and gas estimate;
- predicted total ETH requirement;
- whether each buyer passed or failed simulation.

## Failure behavior

- Failed launch simulation prevents launch broadcast and coordinator startup.
- Failed atomic creator buy reverts the launch transaction, so no secondary buy
  is attempted.
- Failed post-launch creator buy aborts the secondary batch by default.
- A secondary buyer with insufficient ETH for input plus gas is rejected before
  broadcast.
- A quote, gas estimate, or `eth_call` failure rejects only that buyer during
  the secondary batch; other independent buyers may continue.
- A duplicate nonce, replacement, reverted receipt, or dropped transaction is
  recorded as a failed buyer result and never reported as success.
- A stale or malformed handoff fails before any buyer transaction is built.
- A mismatched chain, token, pool key, or pool ID fails closed.
- No retry may resend a signed transaction under a new nonce without explicit
  operator action; recovery uses the persisted result and current nonce.

## Testing requirements

### Unit tests

- Parse valid multi-buyer configuration with exact decimal ETH amounts.
- Reject zero/negative amounts, duplicate IDs, duplicate signer aliases, zero
  recipients, invalid slippage, and invalid deadlines.
- Resolve signer aliases without exposing private keys.
- Resolve `self` recipient to the signer address.
- Accept `inLaunch` creator status without sending a duplicate creator buy.
- Require and sequence a `postLaunch` creator buy before secondary dispatch.
- Build one official Universal Router transaction per buyer with the configured
  exact input and explicit minimum output.
- Prove secondary dispatch starts only after the creator receipt succeeds.
- Prove one failed secondary result does not erase successful results.
- Validate and round-trip the persisted handoff schema.

### Robinhood dry-run/replay tests

Using the verified live PTAT launch handoff as a sanitized fixture:

- Run the coordinator with multiple buyer configs and no private keys.
- Verify all transaction builds and simulations are dry-run only.
- Verify the creator in-launch status suppresses duplicate creator execution.
- Verify total configured ETH and per-buyer outputs are recorded.
- Verify no private key, RPC URL, or secret is present in output artifacts.

No live multi-buyer broadcast is part of this phase unless separately
authorized after the dry-run passes.

## Deliverables

- Coordinator configuration schema and example.
- Verified handoff type, persistence, and automatic launch-layer integration.
- Signer-alias resolver with environment-only key access.
- Concurrent independent buyer execution using official Universal Router swaps.
- Manual/recovery coordinator command.
- Dry-run and replay tests.
- Updated runbook and security notes.

## Non-goals

- No custom Solidity helper or batch-buy contract.
- No pre-signed transaction pool or transaction bundle.
- No private launchpad API or frontend integration.
- No duplicate launch verification path in the coordinator.
- No assumption that controlled transactions can outrank unrelated external
  buyers after a launch is public.

# Argus_Arc Mainnet runbook

## Service boundary

`degenscope-argus-arc.service` is a separate, disabled-by-default Arc lane. The
production deploy script installs the unit and reloads systemd; it does not enable or
start it. The API remains on port 8002. Argus_Arc uses the same SQLite database with
`schema_mode=verify`, and requires `persistence.maintenance.enabled=false` in its bot
overlay. The API/Pons schema owner keeps its existing `manage` behavior.

Local development is clean-slate only for the discarded Argus historical-catalog schema:
the former local database files were deleted by the owner, and Arc-owned migrations 046
and 048 no longer create those obsolete tables. Recreate the local database through the
normal schema owner before starting Arc. Do not attempt to upgrade or run an older Argus
binary against a database created with this refactored migration set. Shared Pons and
non-Argus migrations/data are not reset by this change.

The lane must not start when the schema head/checksums, canonical schema, SQLite
integrity, chain identity, contract code identity, or Portal/registry route preflight
fails. A read-only preflight may report a usable RPC route while capital remains blocked
by independent fee, quote/sell route, live provenance, signer, or operator gates.

## Live-only discovery and creator history

At startup the runtime captures the current safety-lagged Arc head, advances the
Portal #7 confirmed cursor to that head, and begins live intake at the next block.
WSS wakes the listener; canonical HTTP log reads confirm/catch up only within the
current process lifetime. Downtime launches are intentionally not replayed as fresh
alerts or entries. There is no Portal #1–#6 catalog, Portal #7 deployment-block scan,
`getTokens()` enumeration, historical Portal RPC fan-out, or global historical-catalog
readiness gate.

Creator graph bootstrap and prior-launch counts use the local SQLite launch ledger
only. An empty ledger is a valid starting point; it does not trigger provider history
scans or block otherwise-qualified live launches. Current-launch provenance and all
other live quality, protocol, route, fee, custody, and buy-safety checks remain in force.
The global creator-sale watcher is armed from each durably persisted live launch.
Owned positions restore their own watchers and may do position-scoped catch-up.
Historical manual routing is explicit, on demand, and must resolve exact token
identity, originating Portal, ABI/route, and S10 executable support.

## Current evidence and safe fallback

- Arc Mainnet is chain 5042; the official RPC configured as `ARC_DOCS_HTTP` is
  `https://rpc.mainnet.arc.io`.
- S1 exercised Chainstack HTTP accounts 1–5 for chain ID, head, and Portal code. Their
  WebSocket routes for accounts 2–5 still require individual empirical verification.
- PublicNode was tried as a candidate. HTTP returned 403 in the probe environment;
  WebSocket subscriptions were observed, but reconnect acknowledgement was not
  consistent. Neither result makes PublicNode an authority or a production-ready route.
- S1 observed the same 20,000,000,000 wei base fee from Alchemy and Chainstack at the
  captured Mainnet head. S5 recorded 158 receipt-successful pool swaps, including 96
  type-2 envelopes; the lowest observed type-2 `maxFeePerGas` was 21,141,808,346 wei.
  This is an empirically included envelope, not a claimed protocol minimum. Before
  signing, fee admission now requires two independent RPC families to agree on the same
  recent canonical block hash and base fee, then applies
  `max(gasPrice, 2 * baseFee + priorityFee, empirical envelope guard)` under the
  configured per-gas and per-transaction caps. Any provider disagreement, insufficient
  independent providers, stale head, or cap breach fails closed. The testnet-labelled
  20 Gwei documentation value is not used as Mainnet fee authority.
- S2 is `PENDING_NOT_DEMONSTRATED`; pending acceleration stays disabled.
- S5 now proves receipt-backed Portal #7 buy and sell routes for the verified ERC-20
  USDC quote with `expectConvert=1`; this does not authorize another quote asset or
  replace current route/registry refresh. S1 accepts the bounded dynamic fee-admission
  policy above without claiming an immutable protocol floor. S7/S9/S10 readiness and
  configured live spend/gas caps remain independent gates; capital stays off until each
  required gate is accepted.
- Automated signing reads `TRADING_PRIVATE_KEY`. Manual signing reads only
  `ARGUS_ARC_MANUAL_KEY`; Gate F/G must verify the effective secret and matching EOA
  against the configured Pons owner. Never substitute the suffixed Argus placeholder.
- The current owner’s Arc manual Buy buttons use the configured `USDC` quote presets
  `$5`, `$10`, and `$20`. Keep these quote amounts in `config/argus_arc/operator.yaml`;
  the buttons remain hidden until manual trading and a supported executable quote route
  are enabled. Do not copy Pons ETH sizes into USDC.
- Automated entry size is the explicit `automated_buy_amounts_raw` quote amount and must
  also fit within `quote_spend_limits_raw`. For the separately gated one-position live
  canary, Gate G calculates 10% from the freshly verified available quote balance after
  gas and reserve requirements, writes that resulting raw-unit amount to the existing
  effective operator config, and attests it. No 10% constant is stored in source or
  tracked config.

Ordinary dry-run never signs, sends, reserves a live nonce, or creates an approval.
Recovery preserves those invariants. Signed-no-broadcast is separate, stores permanent
`broadcast_forbidden` state, and has no send route. Production sends require the
separately authorized production/canary gate.

## Read-only operations

Run commands from `/var/www/degenscope` with the repository virtual environment. Never
put provider credentials, private keys, Telegram tokens, or raw secret-bearing URLs in
command arguments or captured output.

```sh
./.venv/bin/python scripts/argus_arc_ops.py monitor
./.venv/bin/python scripts/argus_arc_ops.py preflight
./.venv/bin/python scripts/argus_arc_ops.py journal
./.venv/bin/python scripts/argus_arc_ops.py reconcile
./.venv/bin/python scripts/argus_arc_ops.py graph-repair
./.venv/bin/python scripts/argus_arc_ops.py forensics --attempt-id ATTEMPT_ID
./.venv/bin/python scripts/argus_arc_ops.py schema-rehearsal
```

These operations verify configuration and summarize durable state. `reconcile` only
reads transaction/receipt state; it never rebroadcasts. `graph-repair` compares local
creator-launch ledger facts with durable creator-risk snapshots and emits drift findings
without querying Portal history or modifying SQLite. `schema-rehearsal` uses SQLite's
online backup API and applies migrations only to the temporary rehearsal copy.

## Finance recovery and manual review

Inspect a journal with `journal` or `forensics`. An unresolved live attempt must retain
its exact signed envelope, expected transaction hash, chain-qualified nonce owner,
position, and recovery state. Recovery may only rebroadcast that same envelope after
its persisted hash and current live gates agree. Diagnostic envelopes are never
broadcast. A command or financial attempt in `uncertain` or `manual_review` remains
owned by the existing idempotency key; do not create a replacement command to bypass
reconciliation.

The Telegram Force Sell action is restricted to the automated Arc owner. Manual sells
select only the requesting Telegram user's position. Automatic exits cannot select a
manual position. Any command currently lacking a proven route remains in manual review.

## Rollout gates

Follow TDD gates A–H in order. Keep `bots/argus-arc-sniper.yaml` disabled for production
until the migration rehearsal, effective-config attestation, secret-to-EOA mapping,
read-only/shadow review, owner-destination Telegram dry-run, and signed-no-broadcast
restart proof are accepted. The one-position automated canary is separately authorized
and requires at most one live position. Manual Telegram canary is separate. F100
authorizes bounded spikes only; it is not standing authorization for routine trading.

## Rollback

Stop/disable only `degenscope-argus-arc.service`, retain journals, deliveries, positions,
and WAL state, and leave Pons/API running. Do not run a destructive down migration. Use
the backup and schema rehearsal evidence for recovery decisions; resume only after the
operator review identifies the exact attempt/position state.

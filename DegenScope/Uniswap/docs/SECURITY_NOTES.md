# Security notes

- Chain guard: every live path requires chain id `4663`.
- Deployment guard: the SDK registry is not trusted by itself; configured
  launcher, factory, strategy, vault, FeeSplitter, v4 manager, and quoter
  addresses must have runtime bytecode. A future release should pin and compare
  bytecode hashes from the recorded deployment manifest.
- Version guard: historical strategy addresses are retained for research only.
  New launches use the current Robinhood Instant Launch registry.
- Address prediction: UERC20 CREATE2 is keyed by name, symbol, decimals, the
  launcher-side creator, and graffiti/wallet context. Metadata URIs do not alter
  the token address, but changing name/symbol or wallet context does.
- Fixed supply: Instant Launch requires exactly `1e27` raw units and 18
  decimals. Do all arithmetic with `bigint`.
- Pool collision: before broadcast, reject non-empty code at the predicted token
  address and check that the derived v4 pool is not already initialized.
- Launch value: Instant Launch expects zero native value. A nonzero value is a
  configuration error and can strand funds in the launcher.
- Beneficiary safety: reject zero address, launcher, and vault as fee
  beneficiary. Treat a beneficiary NFT as transferable economic ownership.
- Buy safety: for an already initialized pool, quote immediately before buying;
  for an atomic launch, use the deterministic official Instant Launch math
  because the pool is uninitialized until the same transaction. Both paths set
  an explicit deadline and minimum output; never submit an unbounded swap.
- Atomic route safety: require the official UniversalRouterStrategy launcher
  immutable to equal the current LiquidityLauncher, encode the complete nested
  `(commands, inputs, deadline)` route, and require exact equality among
  transaction value, native distribution amount, and native settlement.
- Custody: the creator does not own the LP NFT. FeeSplitter permanently holds
  it; the beneficiary vault NFT is the fee claim.
- Replay/nonce: use a unique salt and verify predicted address is unused. Read
  nonce immediately before a live send and serialize signer usage.
- Secrets: `.env.example` has placeholders only. Scripts never print private
  keys, raw RPC URLs, or secret-bearing configuration.
- Fork/live gap: a successful `eth_call` is required but is not a guarantee of
  sequencer inclusion. Preserve receipt/event verification after broadcast.
- LBP warning: LBP/CCA parameters are a different risk surface—auction blocks,
  floor price, hook, positions, recipients, migration delay, and quote approval
  all require separate validation. Do not reuse Instant Launch configData for
  an LBP strategy.
- Multi-buyer signer safety: buyer private keys are resolved only from
  `UNISWAP_SIGNER_<ALIAS>_PRIVATE_KEY`; aliases are validated, duplicate signer
  aliases are rejected, and keys never enter JSON, handoffs, logs, or errors.
- Creator-first ordering: the coordinator does not submit secondary buys until
  an embedded creator buy is confirmed by the launch receipt or a separate
  creator buy has confirmed. This controls our own transaction order but cannot
  guarantee priority against unrelated external buyers or the Robinhood
  sequencer.
- Batch safety: each EOA has independent nonce and wallet ownership. Secondary
  operations use independent settled results, so one failure is not silently
  reported as success for another. Dry-run is the default and requires explicit
  `--confirm-live` for broadcast.

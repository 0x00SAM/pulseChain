# Pons V2 Security Notes

- Chain guard: require chain ID `4663` on every runtime entry.
- Runtime guard: compare pinned factory and LaunchAndBuy bytecode hashes and
  require `factory.launchForwarder()` to equal the configured forwarder.
- Launch authority: validate `launchConfigId` from decoded launch calldata and
  the factory `TokenLaunched` event. `getLaunchedToken` does not expose that
  field; check only its returned token, curve, deployer, creator fee recipient,
  pair token, graduation threshold, creator tax, buyback state, phase, and
  existence.
- Exemptions: launch with an empty explicit exemption list. Reject each
  secondary recipient if it equals an automatic creator exemption, and check
  live `snipeTaxExempt(address)` after the curve exists.
- Tax: observe recipient-specific `currentSnipeTaxBps` on new heads. Elapsed
  time is only a bounded stop; it never authorizes dispatch.
- Slippage: price the worst internal ordering first, then apply the configured
  finite external slippage allowance. Never set `minTokensOut` to zero.
- Graduation: require phase zero and prove every permutation avoids inventory
  exhaustion, a clamped fill, a refund, or graduation before synchronized sends.
- Ambiguity: preserve every returned transaction hash and stop on a send error
  or unresolved receipt. Never automatically resend an ambiguous transaction.
- Failure evidence: retain known revert bytes and selectors; classify unknown
  selectors as `unknown_contract_error`. A send error stays ambiguous even when
  its underlying cause resembles a nonce or RPC failure.
- Secrets: signer keys use the isolated `PONS_V2_SIGNER_*_PRIVATE_KEY`
  environment names and never enter tracked files or artifacts. Matching EVM
  wallet identities require separately configured Pons variables.
- Scope: the Pons V2 coordinator does not execute graduated V4 trades and does
  not add a nonce manager, database, or DegenScope runtime integration.

`OFFICIAL_ROBINHOOD_LAUNCH_MAP.md`, `CASE_STUDY_ANALYSIS.md`, and the dated
`superpowers/` documents are retained as clearly historical Uniswap-donor
research; they are not instructions for current Pons V2 execution.

# Pons V2 coordinator ABI evidence

Status: materials prepared for the ETH-only implementation slice. This file is
provenance and scope evidence; it is not a claim that the published source tree
is a byte-for-byte verified build of every live contract.

## Authority and deployment

| Surface | Authority | Robinhood Chain address | Checked-in artifact |
| --- | --- | --- | --- |
| V2 factory | Official Pons V2 Solidity source and V2 docs | `0x7eD598BcEf8bd9Edd8C97A195C6d13f40801EC7e` | `contracts/abis/PonsV2LaunchFactory.json` |
| Launch-and-buy router | Official V2 docs, cross-checked against two independent live integrations | `0xe33E9E479dF8802cb0866d5d05258bEc4cF62948` | `contracts/abis/PonsV2LaunchAndBuy.json` |
| Per-launch bonding curve | Official V2 Solidity source, with live-surface additions called out below | per-launch; resolve from `getLaunchedToken(token).curve` | `contracts/abis/PonsV2BondingCurve.json` |
| Per-launch token | Official V2 Solidity source plus standard ERC-20 surface | per-launch; resolve from `TokenLaunched` | `contracts/abis/PonsV2LauncherToken.json` |
| Graduated V4 quoter | Uniswap V4 interface already used by the Robinhood deployment | `0x8dc178efb8111bb0973dd9d722ebeff267c98f94` | `contracts/abis/PonsV2V4Quoter.json` |
| Graduated V4 router | Uniswap Universal Router interface already used by the Robinhood deployment | `0x8876789976decbfcbbbe364623c63652db8c0904` | `contracts/abis/PonsV2UniversalRouter.json` |

The official repository's root `abi.json` is explicitly a V1 factory ABI. It
must not be used for V2. The V2 source snapshot used for the source-derived
entries is `ponsdotdev/pons-labs` commit
`162310fbd1217717e2f5e4cde794d6a11322b469`; the relevant files are under
`contractsV2/src/v2/`.

On 2026-09-24, a read-only call to the live factory returned
`launchForwarder() == 0xe33E9E479dF8802cb0866d5d05258bEc4cF62948`, matching the
pinned router. The same read-only audit observed `launchFee() == 0.0005 ETH`,
`launchEnabled() == true`, `launchConfigCount() == 1`,
`maxCreatorTaxBps() == 1000`, `snipeTaxStartBps() == 9900`, and
`snipeTaxSeconds() == 3`. These values are audit evidence only; the executor
must read them live during preflight rather than treating them as constants.

## ETH-only call contract

The coordinator implementation should bind `pairToken` to the zero address.
For the creator transaction:

```text
launchAndBuy(
  TokenParams,
  launchConfigId,
  address(0),
  quoteIn,
  minTokensOut,
  recipient,
  snipeTaxExemptions
)
msg.value = launchFee() + quoteIn
```

The router's `launchAndBuy` signature and return tuple are documented by Pons
and independently cross-checked in the following integrations:

- `slightlyuseless/pons-launch-engine` commit `29205ab128d110a1464d9c7fe2f293c1bcc14641`
- `0xhamssog/pons-bundler` commit `6e3b0d1876f631a5fbbaa75fdb9f78f5e1fb6eb6`
- `ponsmcp/pons-mcp` commit `77f395c546a7a8e8cd05104089c68f88289db8fd`

Those repositories are corroboration only; their code is not copied into the
runtime. The official Pons docs state that the router appends the opening-buy
recipient to the snipe-tax exemption set. Therefore an ETH launch with a
creator buy must reserve one exemption slot for that recipient; the final
exemption limit must be enforced from the documented/live contract behavior,
not inferred from a configurable wallet count.

After the launch, each secondary wallet calls the resolved curve directly:

```text
buy(quoteIn, minTokensOut, recipient)
msg.value = quoteIn
```

All wallets must use the same native ETH quote. A Pons V2 curve is a mutable
constant-product market, not an immutable launch pool: one fill changes the
next quote. The coordinator therefore needs a per-curve serialization lane,
fresh reserve/tax reads and a new `minTokensOut` for each wallet. Independent
wallet signers remain separate, but their buy planning cannot safely reuse one
parallel snapshot.

## Required read-only preflight

Before signing any creator or buyer transaction, the implementation must read
and validate:

1. chain ID `4663`, non-empty code and pinned runtime identity for the factory,
   launch-and-buy router, quoter and Universal Router;
2. factory `launchForwarder()` equals the pinned launch-and-buy router, or fail
   closed rather than silently using a rotated forwarder;
3. the actual creator alias with `canLaunch(creator)`, the selected
   `getLaunchConfig(launchConfigId).enabled`, `launchFee()`,
   `maxCreatorTaxBps()`, and `previewLaunchEconomics(launchConfigId, address(0))`;
4. `TokenParams.expectedEconomics` equal to that preview and a nonzero,
   creator-controlled salt policy;
5. launch-and-buy value equal to `launchFee + quoteIn`, with no ERC-20 approval
   branch in this ETH-only slice;
6. receipt-backed `TokenLaunched` output, followed by
   `getLaunchedToken(token)`, `curve.pairToken() == address(0)`,
   `curve.isNativeQuote() == true`, and the curve's live reserves,
   `feeBps()`, `creatorTaxBps()`, `currentSnipeTaxBps(recipient)`,
   `sellableTokens()` and `readyToGraduate()` before each secondary buy;
7. `eth_call`/gas estimation for every transaction and wallet-native balance
   plus gas headroom before signing.

Factory values such as `snipeTaxSeconds` and `snipeTaxStartBps` are live
configuration, not permanent source defaults. Read them on each launch
preflight. The current live deployment has differed from the source defaults
in the past.

## Error-decoding material

`PonsV2LaunchFactory.json` and `PonsV2BondingCurve.json` include the custom
errors declared by the published V2 source, including the argument-bearing
errors needed for operational classification (`LaunchEconomicsMismatch`,
`PairTokenDecimalsMismatch`, `TimelockNotElapsed`, `SlippageExceeded`, and
`NativeValueMismatch`). The router artifact includes the documented router
surface and the factory/curve errors that can be surfaced through its call.

The future executor must decode the revert selector first and retain the raw
revert bytes in the durable attempt record. Unknown selectors are a distinct
`unknown_contract_error` outcome, never a successful or generic “slippage”
classification.

## Known source/live discrepancies that must not be guessed over

1. The official V2 source snapshot is source-only and its current factory calls
   `PonsV2BondingCurve.exemptFromSnipeTax`, while that function is absent from
   the published curve file. A temporary `forge build` therefore fails at this
   interface seam. This is evidence that the source snapshot is not sufficient
   to label the hand-authored artifacts as compiler-generated verified ABIs.
2. The official docs/source comments refer to
   `PonsV2LaunchDeployer.predictLaunchAddresses`, but the published deployer
   file does not expose that function. Address prediction is therefore outside
   the first ETH coordinator slice unless a live ABI or verified source proves
   the exact function.
3. The official repository does not publish the launch-and-buy router source or
   a complete V2 generated ABI. The checked-in router artifact is deliberately
   a minimal, provenance-labeled interface for the exact documented call; it
   is not a claim of a complete router ABI.
4. The curve artifact includes `snipeTaxExempt`, `launchedAt`, `launchSupply`,
   and `reservedTokens` because independent live integrations expose and use
   those selectors. They are marked as live-surface compatibility entries, not
   source-derived proof. If a live read contradicts one, the coordinator must
   disable that read and retain the safe fallback rather than reinterpret the
   result.

These discrepancies do not prevent a minimal ETH launch-and-buy coordinator
from being implemented with the exact call surfaces above, but they do prevent
claiming full verified-ABI coverage until an authoritative generated ABI or
matching verified source is obtained.

## External references

- Official source: <https://github.com/ponsdotdev/pons-labs>
- Official V2 docs: <https://docs.ponsfamily.com/v2>
- Robinhood Chain Pons API/selector reference: <https://docs.bitquery.io/docs/blockchain/robinhood/pons-api/>
- Corroborating launch engine: <https://github.com/slightlyuseless/pons-launch-engine>
- Corroborating bundler: <https://github.com/0xhamssog/pons-bundler>
- Corroborating read-only MCP implementation: <https://github.com/ponsmcp/pons-mcp>

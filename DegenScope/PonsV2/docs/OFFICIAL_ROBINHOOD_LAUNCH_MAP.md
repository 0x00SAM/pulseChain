# Official Robinhood launch map

> Historical Uniswap-donor research. This is not the active Pons V2 launch or
> execution contract; see `../README.md` and `OPERATOR_RUNBOOK.md`.

Repository evidence is pinned locally under `External_Projects_to_Reference/`:

- `uniswap-sdks` liquidity-launcher-sdk commit `92b5d32ca6350ef97c16ddb777925f651f5d04c9`.
- `liquidity-launcher` HEAD `91f34c7eceb8a9d55e33cc2ce3c38e89872bcbd7`.
- `uerc20-factory` Robinhood deployment commit `a747318`.
- `continuous-clearing-auction` HEAD `6c9e559e63a7a141a4fe4bd5aa0f47fee1354b58`.

The supplied tokens use Instant Launch. This is an official Uniswap deployment
variant, not an auction and not a third-party launchpad.

## Instant Launch on Robinhood (the case-study flow)

The wallet submits one `LiquidityLauncher.multicall` with `msg.value == 0`:

1. `createToken` calls the official UERC20 factory. The fixed launch preset is
   18 decimals and `1_000_000_000 * 10^18` raw units. The launcher is the mint
   recipient so the next call can pull the full supply.
2. `distributeToken` approves/pulls the full supply into an official,
   hookless `InstantLaunchStrategy`.
3. The strategy initializes a native ETH/v4 pool with `fee=2500`,
   `tickSpacing=60`, `hooks=address(0)`, and its immutable `initialTick`.
4. The strategy creates one-sided liquidity through the official v4
   PositionManager. The LP position NFT is held by the FeeSplitter, not the
   creator.
5. For the fee-on deployment, `configData` is
   `abi.encode(InstantLaunchConfig({feeBeneficiary}))`. The BeneficiaryVault
   mints a separate transferable ERC721 keyed by the LP token id to that
   beneficiary. For fee-off, the same field is filled with the protocol
   placeholder and the vault is disabled by the strategy immutable.

The creator purchase may be an ordinary post-launch Uniswap v4 exact-input swap
through the Universal Router, or an optional atomic buy in the same launcher
multicall through the official Robinhood `UniversalRouterStrategy`. The atomic
route is `abi.encode(commands, inputs, deadline)` and uses native ETH,
`V4_SWAP`, the hookless pool key, exact `SETTLE`, and explicit `TAKE`. There is
no privileged creator-buy method and no custom helper contract in this flow.

## Current Robinhood address map

These addresses were read from the official SDK registry and checked for
non-empty runtime bytecode at live block `28090206` by
`npm run inspect:network`:

| Role | Address |
| --- | --- |
| Chain | `4663` |
| LiquidityLauncher | `0xe050309b2F42cD5f788aB6eE1a07467770C03BF7` |
| UERC20Factory | `0x000000e200088D55C39a11F609E5F667729ad49b` |
| Instant strategy, fees on | `0xF0C0a0f3a0c09023c8E4747DEED996FE8648e85e` |
| Instant strategy, fees off | `0x3fe607E7236DDa841bC805dDe8821339f012dcE3` |
| FeeSplitter, fees on | `0x7198C32a497c09497e04C86cf8F77A244A9E4b8F` |
| FeeSplitter, fees off | `0xDF50f4ea2207F9D2A753a3DaE729B36FDEF13b23` |
| BeneficiaryVault | `0x587D2fDDDF14F6f84022b51e8c3a473eB88C4544` |
| CompoundingClaimRecipient | `0x666DA63451A502A323677C2Ef5F763181358be9b` |
| v4 PoolManager | `0x8366a39CC670B4001A1121B8F6A443A643e40951` |
| v4 PositionManager | `0x58daec3116aae6D93017bAAea7749052E8a04fA7` |
| Universal Router | `0x8876789976dEcBfCbBbe364623C63652db8C0904` |
| v4 Quoter | `0x8Dc178eFB8111BB0973Dd9d722ebeFF267c98F94` |
| Permit2 | `0x000000000022D473030F116dDEE9F6B43aC78BA3` |

The older case-study transactions use the old launcher
`0x00004c4ccc709Ef590F7C81102C0689F0263D4e9` and historical official strategy
instances. They remain valid evidence, but must not be selected for a new launch
without matching their deployment-era constructor and bytecode.

## Separate official LBP/CCA flow

An LBP launch is materially different: create or deposit the token, distribute
to `LBPStrategy` with `configData = abi.encode(MigratorParameters, bytes
auctionParameters)`, create a CCA auction, accept bids through
`ContinuousClearingAuction.submitBid`, then allow claims/exits and call the
permissionless strategy migration after graduation and the migration block.
The official CCA factory on Robinhood is
`0x000000001F26a0044BaA66024e7b6599c61963F8`; the current LBP strategy is
`0x05d552391067389EE44fec3924157ed33F976000`. Neither case-study launch uses
this path.

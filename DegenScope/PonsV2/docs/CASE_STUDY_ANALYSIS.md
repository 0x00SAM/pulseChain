# RADAR and LEAK case studies

> Historical Uniswap-donor evidence only. These launches do not establish the
> Pons V2 route; see `../README.md` for the active coordinator contract.

Status labels: **CONFIRMED** means read from a Robinhood RPC transaction,
receipt, or official source; **DERIVED** means decoded or calculated from those
facts; **UNRESOLVED** means intentionally not guessed.

## Summary

| Token | Launch transaction | Launch shape | Strategy | Creator buy |
| --- | --- | --- | --- | --- |
| RADAR `0x48D2...347F` | `0x27dad6...2996b` (creation was separate) | `distributeToken` | `0xcE57498D3474DCC244dFb6710fFbE6D4441cD2b2` | `0x05cb5a...7932d` |
| LEAK `0xa85B...5e12` | `0x9e44aa...4dd70` | atomic `multicall` | `0x60D73b21cDf2EA846ab3d58699BBbb8F29d72491` | `0x533d76...a21` |
| ABE `0xbcA2...BE96` | `0x2dbdca...8cde` | helper contract creation; launch plus buy in constructor | `0xcE57498D3474DCC244dFb6710fFbE6D4441cD2b2` | same transaction, `0.7 ETH` |
| Pink Socks `0x86c8...70F0` | `0xcf3b62...06dd` | atomic `multicall` | `0x60D73b21cDf2EA846ab3d58699BBbb8F29d72491` | not evidenced in launch receipt |

Both historical strategies are official Instant Launch generations. Their
unverified explorer pages do not make them third-party: the official SDK
deployment registry and matching constructor immutables identify them as
official deployments.

## RADAR

**CONFIRMED creation:**

- Tx `0x1abeec34f8c19910d7a1e50bc62425735337b756e1b30a28ee1f234416092cc6`.
- Block `26843389`, sender `0x95832dAc232cEB0Dc8A55808Ab9E4516d030e884`.
- Official old launcher `0x00004c4ccc709Ef590F7C81102C0689F0263D4e9` calls UERC20Factory.
- Name `RADAR`, symbol `RADAR`, decimals `18`, raw supply
  `1000000000000000000000000000`, recipient launcher.
- Metadata website is
  `https://x.com/auctionradar_RH/status/2084280393478320627`; description and
  extraData are empty; the complete image URI is in
  `research/launches/radar-case.json`.

**CONFIRMED distribution:**

- Tx `0x27dad6ac40dcc96a6178519a292f1c048df49a3581ee410d718b719c7172996b`,
  block `26843404`, value `0`.
- Strategy receives all `1e27` raw tokens.
- `configData` decodes as `feeBeneficiary =
  0x95832dAc232cEB0Dc8A55808Ab9E4516d030e884`.
- Salt is
  `0x40ae63e4616ac922848833b608bc66c9ca10d4855b4d59b47659436117d39098`.
- Receipt contains pool initialization, one-sided liquidity, LP NFT id
  `452061`, BeneficiaryVault registration for the creator, and LP NFT transfer
  to FeeSplitter.

**CONFIRMED creator buy:**

- Tx `0x05cb5a10df10c681918eb9d50006267ec54cff30f38e69ea34ed424ae967932d`.
- Creator sends `0.1 ETH` to Universal Router, command `0x10` (`V4_SWAP`).
- Pool key is native ETH/RADAR, fee `2500`, spacing `60`, hook zero.
- Receipt transfers `35471552600765141414986911` RADAR base units to the
  creator. This is a normal v4 purchase, not a strategy call.

## LEAK

**CONFIRMED atomic launch:**

- Tx `0x9e44aa6882ecccbe2cdb10dc77db3e08f9a1f78db9adea8301919c7afcb4dd70`,
  block `26693684`, sender `0x53854EdF8DCD8eED337C3Cb30E6E5ffd65CC4EbD`.
- Outer method is `multicall(bytes[])`; the two inner calls are `createToken`
  followed by `distributeToken`.
- Name `THE LEAK`, symbol `LEAK`, decimals `18`, raw supply `1e27`, recipient
  launcher.
- Description: `We found the pond before it opened. Now something leaked out.`
- Website: `https://x.com/0xSLK`.
- Image:
  `ipfs://bafybeihujpgzlpyhmebjqmkw54uvgq52fssivapzd3mcebzwm5srcroxxm`.
- `extraData` carries the X verification JSON envelope; the exact bytes and
  decoded launch calls are saved in `research/launches/leak-case.json`.
- `feeBeneficiary` is the separate address
  `0x73b7bf9FB3F7C8369dC7635dBFC775799be64Ad2`, not the creator.

**CONFIRMED creator buy:**

- Tx `0x533d76fd20cdf6e31551b7a65b307efe2ee3346c6c759846e77c77410487a21`.
- Creator sends `27089021790880477` wei (`0.027089021790880477 ETH`) to the
  same Universal Router v4 exact-input path.
- Pool key is native ETH/LEAK, fee `2500`, spacing `60`, hook zero.

## Shared and differing parameters

**Shared/derived protocol parameters:** UERC20, 18 decimals, fixed raw supply
`1e27`, launcher recipient, native ETH currency0, v4 fee `2500`, tick spacing
`60`, hook zero, single-sided v4 liquidity, FeeSplitter custody, and ordinary
Universal Router creator buys.

**Creator-selected:** name, symbol, metadata, fee beneficiary, user salt, and
creator buy amount. RADAR used a separate create then distribute transaction;
LEAK used one atomic multicall. RADAR beneficiary equals its creator; LEAK uses
a distinct beneficiary.

**Not evidenced in these cases:** CCA bid, claim, auction end, or migration.
Those are LBP-only lifecycle concepts and must not be added to an Instant Launch
implementation.

## ABE and Pink Socks comparison

**ABE — confirmed Instant Launch with a wrapper:** transaction
`0x2dbdcac8e8d6809250063af784677476ee05609bbb7554b34566a39676758cde` is a
contract-creation transaction from `0xD8B19dF1a3292B79073e9124F4A88b37D0008C27`
with `0.7 ETH`. The constructor calls the old official launcher, UERC20Factory,
the official Instant strategy, PositionManager, PoolManager, and Universal
Router. It then transfers `217987305442653196978510483` ABE units from the
helper to the creator. The helper has only token/native rescue plus getter
functions after construction. This is not a CCA/Crowd auction; it is an
Instant Launch plus a custom atomic creator-buy wrapper.

**Pink Socks — confirmed direct Instant Launch:** transaction
`0xcf3b62539e9eb2aed14788bc7b00a118425e6d9c6ee025c27ebad06763c606dd` is a
zero-value old-launcher `multicall` with `createToken` followed by
`distributeToken`, using the same official Instant strategy generation as LEAK.
Its metadata strings are empty and its X-verification payload is in the recorded
case JSON. The launch receipt initializes the native-ETH v4 pool and parks the
LP NFT with FeeSplitter; no creator buy appears in that receipt.

## Majority decision

All four samples are confirmed Instant Launch protocol deployments: three use a
direct launcher call (`RADAR`, `LEAK`, `Pink Socks`) and one uses a custom
constructor wrapper around the same Instant strategy (`ABE`). None uses the
official CCA/LBP `LBPStrategy`, CCA factory, auction bidding, claims, or migration
flow. Therefore the majority implementation for pools.trade should be Instant
Launch, with an optional atomic creator-buy wrapper modeled after ABE—not the
Crowd/CCA path.

import type { Address, Hex } from 'viem'

import {
  buildVerifiedHandoff,
  type CreatorBuyHandoff,
  type VerifiedLaunchHandoff,
} from './handoff.js'
import type { V4PoolKey } from './sdk.js'

type LaunchHandoffBase = {
  token: Address
  poolId: Hex
  poolKey: V4PoolKey
  launchHash: Hex
  launchBlock: bigint
  creator: Address
}

export function handoffFromAtomicLaunch(params: LaunchHandoffBase & { amountInWei: bigint }): VerifiedLaunchHandoff {
  const creatorBuy: CreatorBuyHandoff = {
    status: 'confirmed',
    mode: 'inLaunch',
    transaction: params.launchHash,
    amountInWei: params.amountInWei.toString(),
  }
  return buildVerifiedHandoff({ ...params, creatorBuy })
}

export function handoffFromDirectLaunch(params: LaunchHandoffBase & {
  creatorBuy: { mode: 'postLaunch'; amountInWei: bigint }
}): VerifiedLaunchHandoff {
  const creatorBuy: CreatorBuyHandoff = {
    status: 'notStarted',
    mode: 'postLaunch',
    amountInWei: params.creatorBuy.amountInWei.toString(),
  }
  return buildVerifiedHandoff({ ...params, creatorBuy })
}

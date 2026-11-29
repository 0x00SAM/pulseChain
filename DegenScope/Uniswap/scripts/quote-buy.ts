import { parseArgs } from 'node:util'
import { getAddress } from 'viem'
import sdk from '../src/sdk.js'
import { publicClient } from '../src/network.js'

const { values } = parseArgs({ options: { token: { type: 'string' }, eth: { type: 'string' } } })
if (!values.token || !values.eth) throw new Error('Usage: npm run quote:buy -- --token ADDRESS --eth WEI')
const token = getAddress(values.token)
const exactAmountInWei = BigInt(values.eth)
const result = await sdk.quoteInstantLaunchBuy(publicClient(), { v4Quoter: getAddress('0x8Dc178eFB8111BB0973Dd9d722ebeFF267c98F94'), token, exactAmountInWei })
console.log(JSON.stringify({ token, exactAmountInWei: exactAmountInWei.toString(), amountOut: result.amountOut.toString(), gasEstimate: result.gasEstimate.toString() }, null, 2))

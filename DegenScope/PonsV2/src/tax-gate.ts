import {
  createPublicClient,
  webSocket,
  type Address,
  type PublicClient,
} from 'viem'

import { curveAbi } from './pons-abi.js'
import { optionalWssUrl, ROBINHOOD_CHAIN, ROBINHOOD_CHAIN_ID } from './network.js'

export type TaxHeadResult = {
  blockNumber: bigint
  taxBpsByRecipient: ReadonlyMap<Address, bigint>
}

type HeadListener = (blockNumber: bigint) => void

/** Starts at receipt time, using the configured WSS feed or a 200 ms HTTP poll. */
export class HeadFeed {
  private readonly seen: bigint[] = []
  private readonly listeners = new Set<HeadListener>()
  private unwatch: (() => void) | undefined
  private wsClient: PublicClient | undefined
  private pollTimer: ReturnType<typeof setInterval> | undefined
  private polling = false
  private pollInFlight = false
  private active = false
  private highest = -1n
  private readFailure: string | undefined
  public mode: 'wss' | 'http' = 'http'

  public constructor(private readonly client: PublicClient) {}

  public async start(): Promise<void> {
    if (this.active) return
    this.active = true
    const configuredWss = optionalWssUrl()
    if (configuredWss) {
      try {
        this.wsClient = createPublicClient({
          chain: ROBINHOOD_CHAIN,
          transport: webSocket(configuredWss, { retryCount: 0, reconnect: false }),
        }) as PublicClient
        const chainId = await this.wsClient.getChainId()
        if (chainId !== ROBINHOOD_CHAIN_ID) {
          throw new Error('Configured WSS endpoint is on the wrong chain')
        }
        this.unwatch = this.wsClient.watchBlockNumber({
          emitOnBegin: true,
          onBlockNumber: (blockNumber) => this.publish(blockNumber),
          onError: () => { void this.startHttpPolling() },
        })
        this.mode = 'wss'
      } catch {
        await this.startHttpPolling()
      }
    } else {
      await this.startHttpPolling()
    }
    if (this.mode === 'wss') {
      try {
        this.publish(await this.wsClient!.getBlockNumber())
      } catch {
        this.readFailure = 'Initial current-head read failed'
      }
    }
  }

  public latest(): bigint | undefined {
    return this.highest < 0n ? undefined : this.highest
  }

  /** Use the same provider that supplied the head for block-tagged state reads. */
  public stateClient(): PublicClient {
    return this.mode === 'wss' && this.wsClient ? this.wsClient : this.client
  }

  public async next(after: bigint, timeoutMs: number): Promise<bigint | undefined> {
    const available = this.seen.find((head) => head > after)
    if (available !== undefined) return available
    if (timeoutMs <= 0) return undefined
    return new Promise((resolve) => {
      let settled = false
      const finish = (value: bigint | undefined): void => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        this.listeners.delete(onHead)
        resolve(value)
      }
      const onHead: HeadListener = (head) => {
        if (head > after) finish(head)
      }
      const timer = setTimeout(() => finish(undefined), timeoutMs)
      this.listeners.add(onHead)
      const raced = this.seen.find((head) => head > after)
      if (raced !== undefined) finish(raced)
    })
  }

  public stop(): void {
    this.active = false
    this.unwatch?.()
    this.unwatch = undefined
    this.wsClient?.transport.destroy?.()
    this.wsClient = undefined
    if (this.pollTimer !== undefined) clearInterval(this.pollTimer)
    this.pollTimer = undefined
    this.listeners.clear()
  }

  public failure(): string | undefined {
    return this.readFailure
  }

  private publish(blockNumber: bigint): void {
    if (!this.active || blockNumber <= this.highest) return
    this.readFailure = undefined
    this.highest = blockNumber
    this.seen.push(blockNumber)
    if (this.seen.length > 2048) this.seen.shift()
    for (const listener of this.listeners) listener(blockNumber)
  }

  private async startHttpPolling(): Promise<void> {
    if (!this.active || this.polling) return
    this.unwatch?.()
    this.unwatch = undefined
    this.wsClient?.transport.destroy?.()
    this.wsClient = undefined
    this.mode = 'http'
    this.polling = true
    const poll = async (): Promise<void> => {
      if (this.pollInFlight) return
      this.pollInFlight = true
      try {
        this.publish(await this.client.getBlockNumber({ cacheTime: 0 }))
        this.readFailure = undefined
      } catch {
        this.readFailure = 'HTTP block-number read failed'
      } finally {
        this.pollInFlight = false
      }
    }
    await poll()
    this.pollTimer = setInterval(() => void poll(), 200)
  }
}

export async function assertRecipientsNonExempt(params: {
  client: PublicClient
  curve: Address
  recipients: readonly Address[]
  blockNumber?: bigint
}): Promise<void> {
  const unique = uniqueRecipients(params.recipients)
  const checks = await Promise.all(unique.map(async (recipient) => {
    try {
      return await params.client.readContract({
        address: params.curve,
        abi: curveAbi,
        functionName: 'snipeTaxExempt',
        args: [recipient],
        ...(params.blockNumber === undefined ? {} : { blockNumber: params.blockNumber }),
      })
    } catch {
      throw new Error('Curve snipeTaxExempt(address) read is unavailable; refusing buyer dispatch')
    }
  }))
  const exempt = unique.filter((_recipient, index) => checks[index] !== false)
  if (exempt.length > 0) {
    throw new Error(`Configured secondary recipient unexpectedly exempt: ${exempt.join(', ')}`)
  }
}

export async function waitForAllZeroTaxes(params: {
  feed: HeadFeed
  curve: Address
  recipients: readonly Address[]
  launchTimestamp: bigint
  liveWindowSeconds: bigint
  taxWaitOverrideSeconds?: number
}): Promise<TaxHeadResult> {
  const requiredSeconds = Number(params.liveWindowSeconds + 2n)
  if (requiredSeconds > 120) {
    throw new Error('Live tax window plus guard exceeds the 120 second local wait bound')
  }
  const override = params.taxWaitOverrideSeconds ?? 0
  if (override !== 0 && override < requiredSeconds) {
    throw new Error('taxWaitOverrideSeconds cannot shorten the live tax window plus guard')
  }
  const waitSeconds = Math.max(requiredSeconds, override)
  const absoluteDeadlineMs = Number(params.launchTimestamp + BigInt(waitSeconds)) * 1000
  const currentHead = params.feed.latest()
  let lastExamined = currentHead === undefined ? -1n : currentHead - 1n
  let examinedHead = false

  while (true) {
    if (examinedHead && Date.now() >= absoluteDeadlineMs) {
      const feedFailure = params.feed.failure()
      if (feedFailure) throw new Error(`Zero-tax head gate failed: ${feedFailure}`)
      throw new Error('Zero-tax head gate timed out with one or more recipient taxes nonzero')
    }
    const available = params.feed.latest()
    if (available !== undefined && available > lastExamined) {
      const nextHead = await params.feed.next(lastExamined, 0)
      if (nextHead !== undefined) {
        const taxBpsByRecipient = await readTaxesAtHead({
          client: params.feed.stateClient(),
          curve: params.curve,
          recipients: params.recipients,
          blockNumber: nextHead,
        })
        lastExamined = nextHead
        examinedHead = true
        if ([...taxBpsByRecipient.values()].every((tax) => tax === 0n)) {
          return { blockNumber: nextHead, taxBpsByRecipient }
        }
      }
    }

    const remainingMs = absoluteDeadlineMs - Date.now()
    if (remainingMs <= 0) {
      const latest = params.feed.latest()
      if (!examinedHead && latest !== undefined && latest > lastExamined) continue
      const feedFailure = params.feed.failure()
      if (feedFailure) throw new Error(`Zero-tax head gate failed: ${feedFailure}`)
      throw new Error('Zero-tax head gate timed out with one or more recipient taxes nonzero')
    }
    await params.feed.next(lastExamined, Math.min(remainingMs, 1_000))
  }
}

export async function readTaxesAtHead(params: {
  client: PublicClient
  curve: Address
  recipients: readonly Address[]
  blockNumber: bigint
}): Promise<ReadonlyMap<Address, bigint>> {
  const unique = uniqueRecipients(params.recipients)
  const values = await Promise.all(unique.map(async (recipient) => {
    try {
      return await params.client.readContract({
        address: params.curve,
        abi: curveAbi,
        functionName: 'currentSnipeTaxBps',
        args: [recipient],
        blockNumber: params.blockNumber,
      })
    } catch {
      throw new Error('Curve currentSnipeTaxBps(address) read is unavailable; refusing buyer dispatch')
    }
  }))
  return new Map(unique.map((recipient, index) => [recipient, values[index] ?? -1n]))
}

function uniqueRecipients(recipients: readonly Address[]): Address[] {
  const byLowerCase = new Map<string, Address>()
  for (const recipient of recipients) byLowerCase.set(recipient.toLowerCase(), recipient)
  return [...byLowerCase.values()]
}

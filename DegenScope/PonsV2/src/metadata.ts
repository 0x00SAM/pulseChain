import { ipfsCidFromLogoUri } from './network.js'

const IPFS_GATEWAY = 'https://gateway.pinata.cloud/ipfs/'
const MAX_LOGO_BYTES = 8 * 1024 * 1024
const SUPPORTED_IMAGE_TYPES = new Set([
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
])

export type ValidatedLogo = {
  cid: string
  contentType: string
  sizeBytes: number
}

export async function validatePreuploadedLogo(logoUri: string): Promise<ValidatedLogo> {
  const cid = ipfsCidFromLogoUri(logoUri)
  const response = await fetch(`${IPFS_GATEWAY}${cid}`, {
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`IPFS logo gateway returned HTTP ${response.status}`)
  const contentType = response.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase()
  if (!contentType || !SUPPORTED_IMAGE_TYPES.has(contentType)) {
    throw new Error('IPFS logo must resolve to PNG, JPEG, WebP, or GIF content')
  }
  const declaredSize = Number(response.headers.get('content-length'))
  if (Number.isFinite(declaredSize) && declaredSize > MAX_LOGO_BYTES) {
    throw new Error('IPFS logo exceeds the 8 MiB size limit')
  }
  if (!response.body) throw new Error('IPFS logo gateway returned no image body')

  const reader = response.body.getReader()
  let sizeBytes = 0
  const chunks: Uint8Array[] = []
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (!value) continue
    sizeBytes += value.byteLength
    if (sizeBytes > MAX_LOGO_BYTES) {
      await reader.cancel()
      throw new Error('IPFS logo exceeds the 8 MiB size limit')
    }
    chunks.push(value)
  }
  if (sizeBytes === 0) throw new Error('IPFS logo is empty')
  const bytes = new Uint8Array(sizeBytes)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  if (!matchesImageSignature(bytes, contentType)) {
    throw new Error('IPFS logo bytes do not match the declared image type')
  }
  return { cid, contentType, sizeBytes }
}

function matchesImageSignature(bytes: Uint8Array, contentType: string): boolean {
  if (contentType === 'image/png') {
    return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
      .every((byte, index) => bytes[index] === byte)
  }
  if (contentType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  }
  if (contentType === 'image/gif') {
    return new TextDecoder().decode(bytes.subarray(0, 6)).match(/^GIF8[79]a$/) !== null
  }
  return contentType === 'image/webp'
    && new TextDecoder().decode(bytes.subarray(0, 4)) === 'RIFF'
    && new TextDecoder().decode(bytes.subarray(8, 12)) === 'WEBP'
}

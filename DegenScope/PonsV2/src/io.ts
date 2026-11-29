import { randomUUID } from 'node:crypto'
import { readFile, rename, mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

import { parseVerifiedLaunchHandoff, type VerifiedLaunchHandoff } from './handoff.js'
import {
  coordinatorSchema,
  launchConfigSchema,
  type CoordinatorConfig,
  type LaunchConfig,
} from './network.js'

const writes = new Map<string, Promise<void>>()

export async function readLaunchConfig(path: string): Promise<LaunchConfig> {
  const raw = JSON.parse(await readFile(resolve(path), 'utf8')) as unknown
  return launchConfigSchema.parse(raw)
}

export async function readHandoff(path: string): Promise<VerifiedLaunchHandoff> {
  const raw = JSON.parse(await readFile(resolve(path), 'utf8')) as unknown
  return parseVerifiedLaunchHandoff(raw)
}

export async function readCoordinatorConfig(path: string): Promise<CoordinatorConfig> {
  const raw = JSON.parse(await readFile(resolve(path), 'utf8')) as unknown
  const value = typeof raw === 'object' && raw !== null && 'coordinator' in raw
    ? raw.coordinator
    : raw
  return coordinatorSchema.parse(value)
}

export async function readJson(path: string): Promise<unknown | undefined> {
  try {
    return JSON.parse(await readFile(resolve(path), 'utf8')) as unknown
  } catch (error) {
    if (isMissingFile(error)) return undefined
    throw error
  }
}

export async function writeJson(path: string, value: unknown): Promise<void> {
  const target = resolve(path)
  const prior = writes.get(target) ?? Promise.resolve()
  const current = prior.catch(() => undefined).then(async () => {
    await mkdir(dirname(target), { recursive: true })
    const temporary = `${target}.${process.pid}.${randomUUID()}.tmp`
    await writeFile(temporary, `${JSON.stringify(value, replacer, 2)}\n`, 'utf8')
    await rename(temporary, target)
  })
  writes.set(target, current)
  try {
    await current
  } finally {
    if (writes.get(target) === current) writes.delete(target)
  }
}

export async function writeHandoff(path: string, handoff: VerifiedLaunchHandoff): Promise<void> {
  await writeJson(path, handoff)
}

function replacer(_key: string, value: unknown): unknown {
  return typeof value === 'bigint' ? value.toString() : value
}

function isMissingFile(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error
    && error.code === 'ENOENT'
}

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { parseVerifiedLaunchHandoff, type VerifiedLaunchHandoff } from './handoff.js'
import { coordinatorSchema, launchConfigSchema, type CoordinatorConfig, type LaunchConfig } from './network.js'

export async function readLaunchConfig(path: string): Promise<LaunchConfig> {
  const raw = JSON.parse(await readFile(resolve(path), 'utf8')) as unknown
  return launchConfigSchema.parse(raw)
}

export async function readHandoff(path: string): Promise<VerifiedLaunchHandoff> {
  const raw = JSON.parse(await readFile(resolve(path), 'utf8')) as unknown
  return parseVerifiedLaunchHandoff(raw)
}

export async function readCoordinatorConfig(path: string): Promise<CoordinatorConfig> {
  const raw = JSON.parse(await readFile(resolve(path), 'utf8')) as { coordinator?: unknown } | unknown
  const value = typeof raw === 'object' && raw !== null && 'coordinator' in raw ? raw.coordinator : raw
  return coordinatorSchema.parse(value)
}

export async function writeHandoff(path: string, handoff: VerifiedLaunchHandoff): Promise<void> {
  await writeJson(path, handoff)
}

export async function writeJson(path: string, value: unknown): Promise<void> {
  const target = resolve(path)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, `${JSON.stringify(value, replacer, 2)}\n`, 'utf8')
}

function replacer(_key: string, value: unknown): unknown {
  return typeof value === 'bigint' ? value.toString() : value
}

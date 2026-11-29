import { parseArgs } from 'node:util'

import { readLaunchConfig } from '../src/io.js'
import { validatePreuploadedLogo } from '../src/metadata.js'

const { values } = parseArgs({ options: { config: { type: 'string' } } })
if (!values.config) throw new Error('Metadata validation requires --config')

const config = await readLaunchConfig(values.config)
const logo = await validatePreuploadedLogo(config.metadata.logo)
const result = {
  schemaVersion: 1,
  checkedAt: new Date().toISOString(),
  config: values.config,
  status: 'validated',
  logo,
  socialLinks: Object.fromEntries(
    Object.entries(config.metadata.socials).map(([name, value]) => [name, value ? 'https_url' : 'empty']),
  ),
}
console.log(JSON.stringify(result, null, 2))

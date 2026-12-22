import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { toolboxSkills } from '../scripts/lib/skill-usage/archive.mjs'

const root = join(import.meta.dirname, '..')
const json = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))

describe('plugin manifests', () => {
  it('lists every flat skill in the Cursor manifest, which has no root scan', () => {
    const listed = json('.cursor-plugin/plugin.json').skills.map((path) =>
      path.replace(/^\.\//, ''),
    )
    expect(listed.sort()).toEqual([...toolboxSkills(root)].sort())
  })

  it('names the plugin toolbox in both marketplaces, so install ids match', () => {
    expect(json('.claude-plugin/plugin.json').name).toBe('toolbox')
    expect(json('.cursor-plugin/plugin.json').name).toBe('toolbox')
    for (const path of ['.claude-plugin/marketplace.json', '.cursor-plugin/marketplace.json'])
      expect(json(path).plugins.map((plugin) => plugin.name)).toContain('toolbox')
  })

  it('pins the skeleton plugin to a commit the pin workflow can move', () => {
    const { plugins } = json('.claude-plugin/marketplace.json')
    const pins = plugins.map((plugin) => plugin.source.sha).filter(Boolean)
    expect(pins).toHaveLength(1)
    expect(plugins.find((plugin) => plugin.name === 'skeleton').source.sha).toMatch(
      /^[0-9a-f]{40}$/,
    )
  })
})

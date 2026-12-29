#!/usr/bin/env node
import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { RENAMED_SKILLS } from './lib/renamed-skills.mjs'

const root = resolve(new URL('..', import.meta.url).pathname)
const destination = process.env.TOOLBOX_SKILLS_DIR ?? join(homedir(), '.agents', 'skills')
const retired = ['refine-agent-work', ...Object.keys(RENAMED_SKILLS)]
const registry = JSON.parse(await readFile(join(root, 'skills-lock.json'), 'utf8'))
const managed = Object.keys(registry.skills ?? registry)
async function exists(path) {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}
async function digest(path) {
  return createHash('sha256')
    .update(await readFile(join(path, 'SKILL.md')))
    .digest('hex')
}
await mkdir(destination, { recursive: true })
for (const slug of [...managed, ...retired]) {
  const target = join(destination, slug)
  if (!(await exists(target))) continue
  await rm(target, { recursive: true, force: true })
}
for (const slug of managed) {
  const source = join(root, slug)
  if (!(await exists(source))) throw new Error(`Registry skill is missing: ${slug}`)
  await cp(source, join(destination, slug), { recursive: true, errorOnExist: true })
}
const installed = {}
for (const slug of managed) installed[slug] = await digest(join(destination, slug))
await mkdir(join(destination, '_agent'), { recursive: true })
await writeFile(
  join(destination, '_agent', 'toolbox-install.json'),
  JSON.stringify(
    {
      schemaVersion: 1,
      source: root,
      installedAt: new Date().toISOString(),
      skills: installed,
      retired,
    },
    null,
    2,
  ) + '\n',
)
console.log(JSON.stringify({ destination, skills: managed.length }))

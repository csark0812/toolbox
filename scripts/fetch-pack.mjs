#!/usr/bin/env node
// Fetch a comparison skill pack at a pinned commit into _agent/packs/<name>, with the per-runner
// workspace setup its docs call for. Usage: node scripts/fetch-pack.mjs pstack
import { execFileSync } from 'node:child_process'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const CLAUDE_MODELS = [
  '# pstack model configuration for the Claude Code bench runner (models available to Agent).',
  '# Same roles as /setup-pstack writes at 0.15.51, with each slug mapped to its Claude Code model.',
  '# defaults: 3',
  '# budget: large (xhigh)',
  'feature, refactoring: claude-opus-5-5',
  'bug-fix: claude-opus-5-5',
  'perf-issue: claude-opus-5-5',
  'hillclimb: claude-opus-5-5',
  'judgment and prose: claude-opus-5-5',
  'arena runners: claude-fable-5-2, claude-opus-5-5',
  'arena cross-judge pool: claude-opus-5-5',
  'swarm workers: claude-opus-5-5',
  'interrogate reviewers: claude-fable-5-2, claude-opus-5-5',
  '',
].join('\n')

/** Pinned so every bench compares against the same pack. Bump deliberately and say so in the report. */
export const PACKS = {
  pstack: {
    repo: 'https://github.com/backnotprop/pstack',
    // 0.15.51 (2026-12-04). Was 6f131f13 (2026-10-15) through held-out v12.
    commit: 'dc94ac8e82547383d997359742240076e43cf474',
    // /setup-pstack writes the settings file in home (~/.claude/rules/ on Claude Code since 0.15.28,
    // ~/.agents/ elsewhere); sealed runs cannot read home, so the bench places the same file in the
    // workspace, where Claude Code loads project rules, and the entry prompt names it.
    setup: {
      claude: {
        '.agents/pstack-models.md': CLAUDE_MODELS,
        '.claude/rules/pstack-models.md': CLAUDE_MODELS,
      },
      codex: {
        '.agents/pstack-models.md': [
          '# pstack model configuration for the Codex bench runner: subagents run on the parent model.',
          '# defaults: 3',
          '# budget: large (xhigh)',
          'feature, refactoring: inherit-parent',
          'bug-fix: inherit-parent',
          'perf-issue: inherit-parent',
          'hillclimb: inherit-parent',
          'judgment and prose: inherit-parent',
          'swarm workers: inherit-parent',
          '',
        ].join('\n'),
      },
    },
    entryNote: 'Its model settings file is .agents/pstack-models.md.',
    claudeAgents: ['agents'],
  },
  // The visual-design comparison pack. Its one skill is model-invoked, so it needs no entry prompt
  // and no setup: it routes from its description like a toolbox skill.
  'taste-skill': {
    repo: 'https://github.com/Leonxlnx/taste-skill',
    commit: '6010f91a9935f1c167dfc500fb1a475681892e6b',
    setup: {},
  },
}

export async function fetchPack(name) {
  const pack = PACKS[name]
  if (!pack) throw new Error(`Unknown pack ${name}; known: ${Object.keys(PACKS).join(', ')}`)
  const dir = join('_agent/packs', name)
  await rm(dir, { recursive: true, force: true })
  await mkdir(dir, { recursive: true })
  execFileSync('git', ['init', '-q', dir])
  execFileSync('git', ['-C', dir, 'fetch', '-q', '--depth', '1', pack.repo, pack.commit])
  execFileSync('git', ['-C', dir, 'checkout', '-q', 'FETCH_HEAD'])
  for (const [runner, files] of Object.entries(pack.setup))
    for (const [path, content] of Object.entries(files)) {
      const target = join(dir, `workspace-${runner}`, path)
      await mkdir(join(target, '..'), { recursive: true })
      await writeFile(target, content)
    }
  // Claude Code loads subagent definitions from .claude/agents; pstack's entry skill spawns them.
  for (const agentDir of pack.claudeAgents ?? []) {
    const target = join(dir, 'workspace-claude', '.claude', 'agents')
    await mkdir(target, { recursive: true })
    execFileSync('sh', ['-c', `cp ${join(dir, agentDir)}/*.md "${target}/"`])
  }
  await writeFile(join(dir, 'entry-note.txt'), pack.entryNote ?? '')
  return { dir, commit: pack.commit }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const result = await fetchPack(process.argv[2] ?? 'pstack')
  console.log(JSON.stringify(result))
}

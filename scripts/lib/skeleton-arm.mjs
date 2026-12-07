// Skeleton as a second bench factor. An arm with the `+skeleton` suffix (`full+skeleton`,
// `pack:pstack@poteto-mode+skeleton`) installs the same skills as its base arm, and its workspace
// is a Skeleton-maintained repository: `skeleton init` (context guide in AGENTS.md, skeleton.toml,
// scripts), the CLI in node_modules, and every project README annotated as its project's owning
// document. Nothing in a frozen task set changes; the overlay is built per run, before the baseline
// commit, so it is part of the repository the agent starts from.
import { execFileSync, spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'

/** The Skeleton release every `+skeleton` arm uses. Change it only between benches. */
export const SKELETON_VERSION = '11.1.6'
export const SKELETON_SUFFIX = '+skeleton'
/** Where the bench driver installs the pinned CLI once; each run copies it into its workspace. */
export const SKELETON_CLI_DIR = '_agent/skeleton-cli'

/** `pack:pstack@poteto-mode+skeleton` → `{ base: 'pack:pstack@poteto-mode', skeleton: true }`. */
export function splitArm(arm) {
  return arm.endsWith(SKELETON_SUFFIX)
    ? { base: arm.slice(0, -SKELETON_SUFFIX.length), skeleton: true }
    : { base: arm, skeleton: false }
}

/** Install the pinned CLI where runs copy it from. Idempotent. */
export function installSkeletonCli(dir = SKELETON_CLI_DIR) {
  const installed = join(dir, 'node_modules/@csark0812/skeleton/package.json')
  if (
    existsSync(installed) &&
    JSON.parse(readFileSync(installed, 'utf8')).version === SKELETON_VERSION
  )
    return
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'package.json'), '{"private":true}\n')
  execFileSync(
    'npm',
    [
      'install',
      '--prefix',
      dir,
      '--no-save',
      '--omit=optional',
      `@csark0812/skeleton@${SKELETON_VERSION}`,
    ],
    { stdio: 'inherit' },
  )
}

const MARKER = /\n\n<!-- (?:source-of-truth|doc-meta|review-deps): .* -->/g

/** First sentence of a README's first prose paragraph: the owner summary `skeleton context` ranks on. */
export function readmeSummary(text) {
  const paragraph = text
    .split('\n')
    .slice(1)
    .find((line) => line.trim() && !/^(#|<!--|[-*>|`])/.test(line.trim()))
  return (paragraph ?? text.split('\n')[0].replace(/^#+\s*/, ''))
    .trim()
    .split(/(?<=\.)\s/)[0]
    .replace(/\.$/, '')
    .replaceAll('-->', '->')
}

/** The README with Skeleton's owner markers after its title, the way a maintained repo carries them. */
export function annotateReadme(text, project, folders) {
  const deps = [
    ...folders.map((folder) => `${project}/${folder}/**`),
    `${project}/package.json`,
  ].join(',')
  const [title, ...rest] = text.split('\n')
  return [
    title,
    '',
    `<!-- source-of-truth: ${readmeSummary(text)} -->`,
    '',
    '<!-- doc-meta: owner=eng -->',
    '',
    `<!-- review-deps: paths=${deps} -->`,
    ...rest,
  ].join('\n')
}

/** Inverse of annotateReadme, so a hidden check sees the README it was written against. */
export const stripMarkers = (text) => text.replace(MARKER, '')

const CODE_FOLDERS = ['src', 'lib', 'bin', 'scripts', 'ops', 'tools', 'config', 'public', 'styles']

/**
 * Make a prepared workspace a Skeleton-maintained repository. Runs before the baseline commit.
 * @param {string} workspace the run's workspace root (contains projects/)
 */
export function addSkeleton(workspace, cliDir = SKELETON_CLI_DIR) {
  const pkg = join(cliDir, 'node_modules/@csark0812/skeleton')
  if (!existsSync(pkg)) throw new Error(`Skeleton CLI missing at ${pkg}; the driver installs it`)
  const target = join(workspace, 'node_modules/@csark0812/skeleton')
  cpSync(pkg, target, { recursive: true })
  mkdirSync(join(workspace, 'node_modules/.bin'), { recursive: true })
  symlinkSync('../@csark0812/skeleton/dist/cli.js', join(workspace, 'node_modules/.bin/skeleton'))
  const manifest = JSON.parse(readFileSync(join(workspace, 'package.json'), 'utf8'))
  manifest.devDependencies = { '@csark0812/skeleton': SKELETON_VERSION }
  writeFileSync(join(workspace, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`)
  execFileSync(process.execPath, [join(target, 'dist/cli.js'), 'init', '--no-skills'], {
    cwd: workspace,
    stdio: 'pipe',
    env: { ...process.env, DO_NOT_TRACK: '1' },
  })
  const ignore = join(workspace, '.gitignore')
  const ignored = existsSync(ignore) ? readFileSync(ignore, 'utf8').trimEnd() : ''
  writeFileSync(ignore, `${ignored}\nnode_modules/\n`.trimStart())
  // Project READMEs are the owning documents; the default scan only covers docs/ and the root.
  const toml = join(workspace, 'skeleton.toml')
  writeFileSync(
    toml,
    readFileSync(toml, 'utf8').replace(
      '  "docs/**",\n',
      '  "docs/**",\n  "projects/*/README.md",\n  "projects/*/docs/**",\n',
    ),
  )
  const projects = join(workspace, 'projects')
  for (const name of existsSync(projects) ? readdirSync(projects) : []) {
    const readme = join(projects, name, 'README.md')
    if (!existsSync(readme)) continue
    const folders = CODE_FOLDERS.filter((folder) => existsSync(join(projects, name, folder)))
    writeFileSync(readme, annotateReadme(readFileSync(readme, 'utf8'), `projects/${name}`, folders))
  }
}

/**
 * Set a `+skeleton` run's owner markers aside so a hidden check sees the project as its author
 * froze it, and return the function that puts them back. When the README still matches HEAD, Git
 * is told to skip it while the markers are aside, so a "work tree is clean" check still holds; a
 * README the agent changed stays visible to Git.
 * @param {string} projectDir the project folder the hidden check reads
 */
export function setMarkersAside(projectDir) {
  const readme = join(projectDir, 'README.md')
  if (!existsSync(readme)) return () => {}
  const annotated = readFileSync(readme, 'utf8')
  const stripped = stripMarkers(annotated)
  if (stripped === annotated) return () => {}
  const git = (...args) =>
    execFileSync('git', args, { cwd: projectDir, stdio: 'pipe', encoding: 'utf8' })
  const unchanged =
    spawnSync('git', ['diff', '--quiet', 'HEAD', '--', 'README.md'], { cwd: projectDir }).status ===
    0
  writeFileSync(readme, stripped)
  if (unchanged) git('update-index', '--assume-unchanged', 'README.md')
  return () => {
    writeFileSync(readme, annotated)
    if (unchanged) git('update-index', '--no-assume-unchanged', 'README.md')
  }
}

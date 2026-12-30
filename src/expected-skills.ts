/** Canonical installation and composition contract. */
export const SKILLS = [
  { slug: 'council', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  { slug: 'grill', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  { slug: 'taste', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  { slug: 'smooth-states', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  { slug: 'swatches', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  {
    slug: 'fix-bug',
    kind: 'process',
    invocation: 'automatic',
    required: [],
    optional: [],
  },
  { slug: 'tdd', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  {
    slug: 'split-commits',
    kind: 'process',
    invocation: 'explicit',
    required: [],
    optional: [],
  },
  {
    slug: 'orchestrate',
    kind: 'orchestrator',
    invocation: 'explicit',
    required: [],
    optional: ['council'],
  },
  { slug: 'user-flow-checks', kind: 'process', invocation: 'explicit', required: [], optional: [] },
  {
    slug: 'write-docs',
    kind: 'process',
    invocation: 'explicit',
    required: [],
    optional: [],
  },
  { slug: 'plain-english', kind: 'process', invocation: 'explicit', required: [], optional: [] },
  { slug: 'hillclimb', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  { slug: 'retro', kind: 'process', invocation: 'explicit', required: [], optional: [] },
  { slug: 'lessons', kind: 'process', invocation: 'explicit', required: [], optional: [] },
  {
    slug: 'quantum-safe-crypto',
    kind: 'process',
    invocation: 'explicit',
    required: [],
    optional: [],
  },
] as const
export const EXPECTED_SKILLS = SKILLS.map((skill) => skill.slug)
export type SkillSlug = (typeof SKILLS)[number]['slug']

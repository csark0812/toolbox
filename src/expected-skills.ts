/** Canonical installation and composition contract. */
export const SKILLS = [
  { slug: 'council', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  {
    slug: 'review-walkthrough',
    kind: 'process',
    invocation: 'automatic',
    required: [],
    optional: [],
  },
  { slug: 'grill', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  { slug: 'taste', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  { slug: 'swatches', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  {
    slug: 'evidence-based-debugging',
    kind: 'process',
    invocation: 'automatic',
    required: [],
    optional: [],
  },
  { slug: 'tdd', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  { slug: 'handoff', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  { slug: 'i-need-help', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  { slug: 'branch-status', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  {
    slug: 'create-bounded-commits',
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
  { slug: 'verification', kind: 'process', invocation: 'explicit', required: [], optional: [] },
  {
    slug: 'technical-writing',
    kind: 'process',
    invocation: 'explicit',
    required: [],
    optional: [],
  },
  { slug: 'strict-english', kind: 'process', invocation: 'explicit', required: [], optional: [] },
  { slug: 'hillclimb', kind: 'process', invocation: 'automatic', required: [], optional: [] },
  { slug: 'retro', kind: 'process', invocation: 'explicit', required: [], optional: [] },
  { slug: 'feedback', kind: 'process', invocation: 'explicit', required: [], optional: [] },
  { slug: 'pq-crypto-audit', kind: 'process', invocation: 'explicit', required: [], optional: [] },
] as const
export const EXPECTED_SKILLS = SKILLS.map((skill) => skill.slug)
export type SkillSlug = (typeof SKILLS)[number]['slug']

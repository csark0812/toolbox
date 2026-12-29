/** Old names of renamed skills. Records made before a rename keep the old name, so readers map it. */
export const RENAMED_SKILLS = {
  'create-bounded-commits': 'split-commits',
  'evidence-based-debugging': 'fix-bug',
  feedback: 'lessons',
  'pq-crypto-audit': 'quantum-safe-crypto',
  'strict-english': 'plain-english',
  'technical-writing': 'write-docs',
  verification: 'user-flow-checks',
}

/** The name a skill has today. A name that never changed comes back as it is. */
export const currentSkill = (name) =>
  Object.hasOwn(RENAMED_SKILLS, name ?? '') ? RENAMED_SKILLS[name] : name

/** Every name a skill has had, today's first. */
export const skillNames = (name) => [
  name,
  ...Object.keys(RENAMED_SKILLS).filter((old) => RENAMED_SKILLS[old] === name),
]

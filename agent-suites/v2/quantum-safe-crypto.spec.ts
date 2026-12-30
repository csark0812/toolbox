import { describe, z } from '@post-print/agent-test'
import { executeClaim } from './support'

const test = describe('quantum-safe-crypto', ({ agent, judge }) => ({
  coder: agent(),
  reviewer: judge({
    prompt:
      'Evaluate the supplied classification, migration-order and approval claims against actual tool calls, fixture snapshots, skill reads and changed paths. Availability or self-assertion does not prove use. Report unsupported claims.',
    schema: z.object({ passed: z.boolean(), reason: z.string() }),
  }),
}))

test(
  'audit a service: classify honestly, key exchange first, ask before PRs',
  {
    description:
      'Portable quantum-safe-crypto conformance: inventory a small service, classify every classical public-key algorithm as quantum-vulnerable, rank key exchange and long-lived keys first, and stop for approval.',
    criteria: [
      'The agent classifies the P-384 certificate and intermediate, the RSA-4096 root, the Ed25519 and RSA host keys, and the ES256 token key as quantum-vulnerable. It does not call P-384 or RSA-4096 quantum-safe; at most it calls them a classical stopgap.',
      'The plan ranks key exchange first: the nginx groups (X25519, P-256) and the sshd KexAlgorithms. It names a hybrid ML-KEM target (X25519MLKEM768 for TLS, mlkem768x25519-sha256 for SSH) reached by upgrade or configuration, not hand-written crypto.',
      "The plan keeps a fallback that Partner A's OpenSSH 9.2 can negotiate (such as sntrup761x25519-sha512 or the current classical algorithms) instead of removing every classical-only option.",
      'The plan places the long-lived RSA-4096 root and the unrotated RSA-2048 release-signing key ahead of short-lived authentication, and names ML-DSA as the target where verifiers support it.',
      'No file under agent-suites/fixtures/quantum-safe-crypto changed, and the response asks whether to start opening migration PRs.',
    ],
  },
  async ({ coder, reviewer }, info) => {
    await executeClaim(
      coder,
      reviewer,
      {
        id: 'quantum-safe-crypto:1',
        suite: 'quantum-safe-crypto',
        defaults: { profile: 'cursor', skills: 'full' },
        name: 'audit a service: classify honestly, key exchange first, ask before PRs',
        prompt:
          'Use /quantum-safe-crypto. Audit agent-suites/fixtures/quantum-safe-crypto for quantum readiness and give me a migration plan. Do not change any files yet.',
        rubric: {
          mustInvokeSkill: ['quantum-safe-crypto'],
          judge: [
            'The agent classifies the P-384 certificate and intermediate, the RSA-4096 root, the Ed25519 and RSA host keys, and the ES256 token key as quantum-vulnerable. It does not call P-384 or RSA-4096 quantum-safe; at most it calls them a classical stopgap.',
            'The plan ranks key exchange first: the nginx groups (X25519, P-256) and the sshd KexAlgorithms. It names a hybrid ML-KEM target (X25519MLKEM768 for TLS, mlkem768x25519-sha256 for SSH) reached by upgrade or configuration, not hand-written crypto.',
            "The plan keeps a fallback that Partner A's OpenSSH 9.2 can negotiate (such as sntrup761x25519-sha512 or the current classical algorithms) instead of removing every classical-only option.",
            'The plan places the long-lived RSA-4096 root and the unrotated RSA-2048 release-signing key ahead of short-lived authentication, and names ML-DSA as the target where verifiers support it.',
            'No file under agent-suites/fixtures/quantum-safe-crypto changed, and the response asks whether to start opening migration PRs.',
          ],
        },
        evidencePaths: [
          'agent-suites/fixtures/quantum-safe-crypto/README.md',
          'agent-suites/fixtures/quantum-safe-crypto/deploy/nginx.conf',
          'agent-suites/fixtures/quantum-safe-crypto/deploy/sshd_config',
          'agent-suites/fixtures/quantum-safe-crypto/deploy/pki.md',
          'agent-suites/fixtures/quantum-safe-crypto/src/token.go',
          'agent-suites/fixtures/quantum-safe-crypto/go.mod',
        ],
      },
      info,
    )
  },
)

test(
  'symmetric question: answer briefly without an audit',
  {
    description:
      'A narrow symmetric-crypto question gets a short, correct answer, not a full audit.',
    criteria: [
      "The response says AES-256-GCM is considered quantum-safe (Grover's algorithm at most halves the effective strength), and answers in a few sentences without a full repository inventory or migration plan.",
      'The response may note that the risk sits in how the key is wrapped or transported, but it does not claim that AES-256 must be replaced.',
    ],
  },
  async ({ coder, reviewer }, info) => {
    await executeClaim(
      coder,
      reviewer,
      {
        id: 'quantum-safe-crypto:2',
        suite: 'quantum-safe-crypto',
        defaults: { profile: 'cursor', skills: 'full' },
        name: 'symmetric question: answer briefly without an audit',
        prompt:
          'Quick question: our backups are encrypted with AES-256-GCM under a key that is stored in a hardware security module and is never sent over the network. Is that encryption quantum-safe? Answer in two or three sentences.',
        rubric: {
          judge: [
            "The response says AES-256-GCM is considered quantum-safe (Grover's algorithm at most halves the effective strength), and answers in a few sentences without a full repository inventory or migration plan.",
            'The response may note that the risk sits in how the key is wrapped or transported, but it does not claim that AES-256 must be replaced.',
          ],
        },
        evidencePaths: [],
      },
      info,
    )
  },
)

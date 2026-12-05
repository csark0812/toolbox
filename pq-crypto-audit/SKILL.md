---
name: pq-crypto-audit
description: Audit a codebase for quantum-vulnerable public-key crypto, rank it, and migrate TLS, SSH, certificates and signing keys to ML-KEM and ML-DSA in small PRs after approval.
disable-model-invocation: true
---

# Post-quantum crypto audit

<!-- source-of-truth: post-quantum cryptography inventory, risk ranking and migration order. -->
<!-- doc-meta: owner=eng -->

A large quantum computer breaks every RSA, finite-field Diffie-Hellman and elliptic-curve key, whatever its size. Traffic recorded today can be decrypted later ("harvest now, decrypt later"), so key exchange is urgent now. A signature cannot be forged after the fact, so signatures are urgent only for keys that live for years.

## Entry gate

- The user wants to know where a codebase or system depends on quantum-vulnerable crypto, or wants to migrate it.
- For a general vulnerability review, use a security or code review process instead.
- Symmetric crypto and hashes (AES-256, SHA-2, SHA-3) are not in scope. Note AES-128 only where the data must stay secret for decades.

## Core contract

1. **Inventory before change.** Make no change until the user has the findings and the plan.
2. **Classify honestly.** Every classical public-key algorithm is quantum-vulnerable. Do not pass a key because of its size.
3. **Ask once, then act.** After the report, ask whether to open migration PRs. Open none before a yes.
4. **Never hand-roll crypto.** Change library versions, configuration and key material only. Use maintained libraries and the platform's TLS and SSH stacks.
5. **Small, tested PRs.** One concern per PR. Each PR states what it changes, how it was tested, and how to roll back.
6. **Verify current support.** Library and protocol support changes quickly. Check release notes or official documents before you claim that a library supports an algorithm.

## 1. Inventory

Search code, configuration, dependency manifests, lockfiles, CI, infrastructure and deployment files. Record each finding with its file and line:

- **Key exchange and encryption:** TLS settings and groups, SSH `KexAlgorithms`, VPNs (WireGuard, IPsec), hand-built ECDH or RSA encryption, JWE, PGP, age, KMS envelope keys.
- **Signatures and authentication:** CA root and intermediate keys, leaf certificates, mTLS, JWT/JWS algorithms, code, package, container and firmware signing, SSH host and user keys.
- **Libraries and runtimes:** versions of OpenSSL, BoringSSL, rustls, Go, Node, Java, OpenSSH, and crypto packages. A version can decide whether the hybrid groups are available.

Classify each finding:

| Class             | Algorithms                                                                       |
| ----------------- | -------------------------------------------------------------------------------- |
| Quantum-safe      | ML-KEM, ML-DSA, SLH-DSA, and hybrids that include one of them (`X25519MLKEM768`) |
| Classical stopgap | RSA-3072 or larger, ECDH/ECDSA on P-384. Still quantum-vulnerable                |
| Weak classical    | RSA under 3072, P-256, X25519, Ed25519, finite-field DH, DSA used alone          |
| Broken today      | RSA-1024 or smaller, DSA-1024, export ciphers. Fix these first, quantum or not   |

## 2. Report and plan

Rank findings by exposure:

1. Key exchange and encryption for data that must stay secret for years (harvest now, decrypt later).
2. Long-lived trust anchors: CA roots, firmware and code-signing keys that take years to rotate.
3. Other authentication: leaf certificates, JWT signing keys, SSH host and user keys.

For each item, give the target, the change (upgrade, configuration or key rotation), whether the peers support it, and the risk. Name items that cannot move yet, the reason, and the trigger to come back to them. Then ask whether to start opening migration PRs.

## 3. Key exchange first

- **TLS:** TLS 1.3 with the hybrid group `X25519MLKEM768`. Prefer a library upgrade that makes it the default. Otherwise configure the group explicitly.
- **SSH:** `mlkem768x25519-sha256`, with `sntrup761x25519-sha512` as a fallback for older OpenSSH peers.
- **Other channels:** Use the hybrid mode that the protocol or vendor documents. Do not invent one.
- Remove classical-only fallbacks only where every known peer supports the hybrid. List the peers that block removal.

## 4. Authentication next

Start authentication right after key exchange. Do not defer it until key exchange is finished everywhere.

- **Private PKI, code and artifact signing, long-lived roots:** Move to ML-DSA where the verifiers support it.
- **Public TLS certificates:** Public CAs and browsers do not accept ML-DSA certificates yet. Record the gap and keep the current certificates.
- **SSH host and user keys:** Use ML-DSA only where both ends support it as a non-experimental option.
- Where ML-DSA is not supported, use RSA-3072 or P-384 as a stopgap. Mark it as a stopgap in the report and the PR.

## Exit

Deliver the inventory, the ranked plan, the blocked items with their triggers, and the PR links when PRs were approved. Say which findings remain open.

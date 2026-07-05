# 005-trust-model-no-zk

## Title: Trust Model — Signatures + Merkle for Housing; Zero-Knowledge Stays a Dominion/AEC Differentiator

## Status: Accepted

## Context

ADR-002 committed this domain to SHA-256 hashing, Ed25519 signatures, and Merkle
chaining for evidence integrity. ADR-004 adopted the shared `@sovereign/kernel`
contract. A strategic question was left open by both: **does the HUD NSPIRE
housing-inspection domain actually need zero-knowledge (ZK) proofs?**

The sibling platform, Sovereign-Dominion, markets ZK (a QSSM post-quantum lattice
scheme / a curve-based SNARK) as a headline capability for its AEC/structural
domain, and its `docs/ROADMAP.md` §0 raised this exact question as the decision that
gates all further crypto work. Since ADR-004, Dominion has made that crypto **real**:
the kernel now ships a real Merkle Mountain Range audit (`kernel/src/mmr.js`, with
O(log n) inclusion proofs) and real Ed25519 seal signatures (`kernel/src/ed25519.js`)
— the two properties this domain depends on are no longer mocked. That removes the
last reason to defer the decision: we can now judge it against working code.

NSPIRE evidence needs exactly three cryptographic properties:

1. **Integrity** — the evidence was not altered → a Merkle log over SHA-256.
2. **Tamper-evidence** — the record cannot be silently rewritten → a real MMR.
3. **Non-repudiation** — *this credentialed inspector* attested → Ed25519 signatures.

None of these is a zero-knowledge property. ZK buys **privacy** — proving a fact
without revealing the underlying data — which matters when hiding client PII. This
domain, by design (ADR-001/004), has **no client PII, consent, or eligibility data
at all**: it is an evidence-and-attestation problem about a dwelling unit's physical
condition, not a person's record. There is nothing to hide that a signature over a
public evidence hash does not already cover.

## Decision

**The Housing domain ships on signatures + Merkle, and does NOT adopt zero-knowledge
proofs.** ZK stays a Sovereign-Dominion/AEC differentiator, not a Housing dependency.

Concretely:

- Evidence integrity, tamper-evidence, and non-repudiation are provided by the real
  SHA-256 + MMR + Ed25519 already in `@sovereign/kernel` — nothing further is required
  for the domain's trust guarantees.
- We will **not** build or integrate a SNARK/lattice proving system for Housing. A
  proving system that is never needed is a liability, not an asset (it is code to
  audit, key material to manage, and a claim to defend).
- If **selective disclosure** of an inspection record is ever genuinely required
  (e.g. proving "no life-threatening deficiency" to a funder without releasing the
  full report), the path is a signature scheme built for it — **BBS+** — not a
  general SNARK. This is recorded as a seam, not a commitment.

## Consequences

### Positive

- **No wasted crypto.** We avoid building a proving system for a privacy property the
  domain does not have.
- **Honest capability claims.** The domain claims exactly what it delivers (integrity,
  tamper-evidence, non-repudiation) — consistent with the platform's crypto-honesty
  principle. It does not claim ZK it does not use.
- **Faster to real.** The trust is already real in `@sovereign/kernel`; the domain
  inherits it rather than waiting on a SNARK.

### Negative / accepted trade-offs

- **No ZK marketing line for Housing.** Acceptable — the differentiator lives in the
  AEC domain, where a private witness (e.g. a proprietary structural calculation) is a
  real thing to hide.
- **The remaining crypto gap is key custody, not proofs.** Ed25519 signing is real, but
  the signer currently uses a dev key; production non-repudiation requires a KMS/HSM
  behind the signer seam plus a rotation policy (Dominion ROADMAP §1 #4). That is the
  real crypto work item for this domain — not ZK.

## Alternatives Considered

- **Build a SNARK / QSSM proving system for Housing now.** Rejected: no client PII or
  private witness to protect; it would be effort spent defending a claim the domain
  does not need.
- **Adopt BBS+ selective disclosure now.** Deferred: there is no current requirement to
  disclose a partial inspection result without the whole. Recorded as the seam to reach
  for if that requirement appears — chosen over a SNARK because selective disclosure,
  not general zero-knowledge, is the actual shape of any future need here.

## Conclusion

Zero-knowledge is the right tool for hiding private data, and this domain has none. The
NSPIRE trust guarantees — integrity, tamper-evidence, non-repudiation — are fully met by
the signatures + Merkle stack that is already real in `@sovereign/kernel`. We adopt that
stack and explicitly scope ZK out of Housing, keeping it a Dominion/AEC differentiator.
Deciding this now, against working crypto, prevents building a proving system that would
never be used and keeps the domain's claims honest.

## References

- ADR-002 (Cryptographic Evidence) — SHA-256 / Ed25519 / Merkle for this domain.
- ADR-004 (Kernel Integration) — the shared `@sovereign/kernel` contract; no PII in this domain.
- Sovereign-Dominion `docs/ROADMAP.md` §0 (the trust-model decision) and Tier 1 (real
  `mmr.js` + `ed25519.js`, both merged) — the working crypto this decision relies on.

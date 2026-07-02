# 004-kernel-integration

## Title: Adopt the Sovereign Dominion Kernel Contract as the Shared Trust Substrate

## Status: Accepted

## Context

`Sovereign-Dominion` (the sibling structural-compliance platform: IBC 1604 beam
verification via ZK proof, Merkle audit log, and a self-healing invariant runtime)
has been drafting a merge between the two platforms under `docs/UNIFICATION.md`
and has since extracted the shared engine into a standalone package,
`@sovereign/kernel` (`kernel/` in that repo): a pure, framework-neutral
`Intent → Gate → Verify → Execute → Observe → Seal` loop with no DOM and no
backend dependency, runnable in Node and the browser.

That spec's first draft guessed the domain of this repo before it could be
reviewed, assuming a homeless-services HMIS (coordinated entry, VAWA DV
segregation, HUD LSA/APR/CAPER/PIT reporting). That guess was wrong. This
repo's own accepted ADRs (001–003) establish a different domain: **HUD NSPIRE
physical housing inspection** — an offline-first inspector app producing
SHA-256/Ed25519/Merkle-chained cryptographic evidence of dwelling-unit
condition (ADR-002), verified by Rust backend services against a formal
spec-first model (ADR-001). There is no client PII, consent, or eligibility
determination in this domain at all — it is an evidence-and-attestation
problem, not an eligibility problem.

Read structurally, that makes this repo a **sibling of Dominion's AEC domain**,
not a homeless-services domain: both are "inspect an object, hash the
evidence, gate it against invariants, seal a verified compliance record" —
Dominion for beams, this repo for dwelling units. The mismatch was in the
object being inspected, not in the shape of the problem.

## Decision

Adopt `@sovereign/kernel`'s contract as the shared verification substrate for
this platform's `Intent`/`Invariant`/`CapabilityRegistration`/`Seal` model,
registering as the **Housing** domain (`domain: "housing"`), sibling to
Dominion's **AEC** domain (`domain: "aec"`), per
`Sovereign-Dominion/docs/UNIFICATION.md` §4–5.

Concretely, this repo:

- Registers its actions (`inspection.submit_evidence`, `inspection.finalize`,
  …) and its own invariants (evidence immutability, chain of custody,
  inspector credentialing, dual attestation — see
  `constitution/charter.housing-inspection.yaml`) with the kernel's
  `CapabilityRegistry`, exactly as Dominion's `kernel/test/kernel.test.mjs`
  demonstrates for the AEC domain.
- Mirrors the kernel's contract types locally in `packages/shared-types`
  (this repo and `Sovereign-Dominion` are separate repositories with no shared
  package registry today, so the types are duplicated by hand rather than
  imported — see "Consequences" below) alongside the domain-specific payload
  types this platform actually needs: `DwellingUnit`, `InspectionEvidence`,
  `Deficiency`, and the NSPIRE severity scale.
- Does **not** implement a homeless-services eligibility/consent model. That
  framing from the earlier `UNIFICATION.md` draft does not apply here and is
  dropped.

## Consequences

### Positive

- One proven, tested loop (gate/verify/execute/observe/seal) instead of a
  bespoke one for this platform — the mechanism already has a passing smoke
  test in `Sovereign-Dominion`'s `kernel/test/kernel.test.mjs`.
- A shared vocabulary (`Intent`, `Invariant`, `Seal`) between the two
  platforms makes the eventual monorepo unification (`docs/UNIFICATION.md` §5)
  additive rather than a rewrite.
- The Constitution DSL (`appliesWhen`/`mustHold`/`onViolation`/`rationale`)
  gives this platform's evidence-integrity rules the same machine-checkable
  form Dominion uses, instead of ad hoc validation scattered through
  handlers.

### Negative

- **Type duplication.** Until `@sovereign/kernel` is published to a shared
  registry both repos can depend on, `packages/shared-types` hand-mirrors the
  kernel's contract types. Drift between the two copies is a real risk;
  revisit once `@sovereign/kernel` is published (`Sovereign-Dominion`
  `docs/UNIFICATION.md` §5 target).
- **Cross-repo coordination.** Any change to the kernel contract itself
  (`Intent`, `Invariant`, `CapabilityRegistration`, `Seal`) now needs to be
  reflected in both repos until they're unified into one monorepo.

## Alternatives Considered

- **Build a bespoke gate/audit/seal mechanism for this platform alone**:
  rejected — it would duplicate exactly the mechanism Dominion already built
  and tested, for no domain-specific reason (this platform's needs — gate,
  hash-chain audit, rollback, portable credential — are the same shape).
- **Wait for a real published `@sovereign/kernel` package before adopting the
  contract**: rejected — the contract (the TypeScript shapes) is stable and
  cheap to mirror now; waiting would block writing `packages/shared-types`
  and `specifications/` against a moving target instead of the settled one.

## Conclusion

This platform is the **Housing** domain in the Dominion/Dignity kernel merge —
NSPIRE housing inspection, not homeless-services HMIS. It adopts
`@sovereign/kernel`'s `Intent`/`Invariant`/`CapabilityRegistration`/`Seal`
contract and layers its own NSPIRE-specific invariants and payload types on
top, consistent with `Sovereign-Dominion`'s `docs/UNIFICATION.md`.

## Addendum: the type-duplication risk already materialized once

`packages/shared-types/src/charter-compiler.ts` (a TypeScript port of
`Sovereign-Dominion`'s `kernel/src/charter-compiler.js`, added after this ADR
was first accepted) compiles `constitution/charter.housing-inspection.yaml`'s
invariants into real, callable predicates and tests them against constructed
`Intent`s. Doing that surfaced exactly the drift risk flagged above: this
charter's `evidence.hash_immutability` / `evidence.chain_of_custody`
invariants referenced `intent.payload.evidence.*` (a wrapped shape), while
`packages/shared-types/src/domain.ts`'s `SubmitEvidencePayload` and
Dominion's own (already-corrected) sibling charter both treat
`intent.payload` as *being* the evidence record directly. Both this charter
and `SubmitEvidencePayload` are now fixed to the flat shape. This is the
argument for compiling the charter rather than treating it as prose: the
mismatch was invisible until something actually tried to evaluate it.

# Sovereign-Dignity in the Sovereign Ecosystem

**The master six-repo map lives in Sovereign-Dominion:**
[`docs/ECOSYSTEM.md`](https://github.com/JaeTierce31/Sovereign-Dominion/blob/main/docs/ECOSYSTEM.md).
This file records only what that map says about *this* repo, so the repo explains
itself without leaving it.

## Role

Sovereign-Dignity is the **flagship verification domain** of the Sovereign Ecosystem:
HUD NSPIRE physical housing inspection — an offline-first inspector workflow producing
cryptographically hashed and chained evidence of dwelling-unit condition, verified
against machine-checkable charter invariants.

It registers as the **Housing** domain (`domain: "housing"`) on the shared
verification kernel, `@sovereign/kernel`, hosted in the sibling repo
**Sovereign-Dominion**:

```
submitIntent → GATE → VERIFY → EXECUTE → OBSERVE → SEAL
```

Adoption of that contract is recorded in the accepted
[ADR-004](adr/004-kernel-integration.md). Until the kernel is published as a package,
the contract types are hand-mirrored in
[`packages/shared-types`](../packages/shared-types) — a deliberate, ADR-documented
duplication that publishing will retire.

## Lineage — hmis-platform

This repository **is** the continuation of `JaeTierce31/hmis-platform`. That repo's
initial scaffold (README, CODEOWNERS, CONTRIBUTING, editorconfig) was re-committed
here as `feat(repo): initialize HMIS platform monorepo`, and every subsequent piece of
work — the frozen canonical specification v1.0, ADRs 001–004, the housing charter, the
TypeScript charter compiler and its adversarial security suite, the JSON Schemas and
ledger OpenAPI spec — has landed here. The git histories are separate (the scaffold
was re-committed, not forked), which is why the lineage is stated in prose rather than
implied by ancestry. hmis-platform is being retired with a superseded notice pointing
here.

## Siblings

| Repo | Role |
|---|---|
| **Sovereign-Dominion** | Kernel home (`@sovereign/kernel` + Constitution charters) · AEC and Visual domains · reference demo. |
| **Sovereign-Development** | The ecosystem's developer platform — home of the **Peregrine** IDE (consolidating `Peregrine.ai` + `Peregrine.dev`). Kernel integration there is planned, not yet built. |
| **hmis-platform** | Predecessor of this repo; superseded. |

## Standing obligations

- **Mirror discipline:** any change to the `Intent` / `Invariant` /
  `CapabilityRegistration` / `Seal` shapes in Sovereign-Dominion's `kernel/` must be
  reflected in `packages/shared-types` in the same working session (ADR-004).
- **Crypto honesty:** components state exactly what they are — real, honest mock, or
  planned — matching Sovereign-Dominion's
  [`PLATFORM.md`](https://github.com/JaeTierce31/Sovereign-Dominion/blob/main/docs/PLATFORM.md)
  matrix. Never overclaim.
- **Branch topology:** repository content lives on `develop`; `main` is a stub. The
  ecosystem review recommends making `develop` the default branch (or fast-forwarding
  `main`) so the front door shows the real project.

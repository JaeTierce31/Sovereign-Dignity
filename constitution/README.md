# The Constitution — this platform's charter

Machine-checkable invariants the kernel (`@sovereign/kernel`, adopted per
[`docs/adr/004-kernel-integration.md`](../docs/adr/004-kernel-integration.md))
checks on every `Intent` this platform submits, in the same DSL
`Sovereign-Dominion`'s `/constitution` uses.

## Model

An invariant has a predicate for *when it applies* (`appliesWhen`) and a
predicate for *what must hold* (`mustHold`), plus what to do on violation:

- `block` — the Intent is refused before it executes.
- `rollback` — a post-condition drifted; the kernel's self-healing runtime
  rewinds to the last verified-safe state.

## Files

- `charter.housing-inspection.yaml` — this platform's invariants: evidence
  immutability, chain of custody, inspector credentialing, dual attestation,
  deficiency severity disclosure, retention, and append-only audit. Mirrors
  the sibling file in `Sovereign-Dominion`'s `/constitution` — see that
  repo's `constitution/README.md` for why a second, homeless-services-flavored
  charter also exists there (an earlier, incorrect domain guess kept as a DSL
  illustration, not something this platform implements).

Illustrative, not legally reviewed. The real charter must be authored with
counsel and HUD guidance sign-off.

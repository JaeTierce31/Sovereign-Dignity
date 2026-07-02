// Adversarial security regression tests for the charter compiler (TS port).
// Mirrors Sovereign-Dominion's kernel/test/charter-compiler.security.test.mjs.
//
// The compiler evaluates charter-authored expression strings. These tests lock
// in the guarantees an adversarial audit established: no sandbox escape, no
// fail-open on malformed enum values, and clean refusal of resource-abusive
// input.
//
// Run: node --experimental-strip-types test/charter-compiler.security.test.ts

import assert from 'node:assert/strict';
import { compilePredicate } from '../src/charter-compiler.ts';
import type { GateContext } from '../src/kernel-contract.ts';

let passed = 0;
const ok = (name: string) => { console.log(`  ✓ ${name}`); passed++; };

const emptyCtx = (): GateContext => ({
  intent: { id: 'x', domain: 'housing', requiredProofs: [], action: 'x', actor: { id: 'a', role: 'r' }, subject: { id: 's', kind: 'k' }, payload: {} },
  subject: { id: 's', kind: 'k' },
});
const run = (src: string, ctx: GateContext = emptyCtx()) => compilePredicate(src)(ctx);

// ── A. No sandbox escape ────────────────────────────────────────────────────
{
  (globalThis as Record<string, unknown>).__CHARTER_PWNED__ = false;
  const escapes = [
    "intent.constructor.constructor('globalThis.__CHARTER_PWNED__=true')()",
    "subject['constructor']['constructor']('globalThis.__CHARTER_PWNED__=true')()",
    "now.constructor('globalThis.__CHARTER_PWNED__=true')()",
    "sha256.constructor('return 1')()",
    "all.constructor('return 1')()",
  ];
  for (const src of escapes) {
    assert.throws(() => run(src), /Unsupported call target|is not callable|not supported/i, `should refuse: ${src}`);
  }
  assert.equal((globalThis as Record<string, unknown>).__CHARTER_PWNED__, false, 'no escape may execute attacker code');
  delete (globalThis as Record<string, unknown>).__CHARTER_PWNED__;
  ok('every constructor/Function-reflection escape is refused; no attacker code runs');
}

// ── B. Property reads work; only non-whitelisted calls are blocked ─────────
{
  assert.equal(run('intent.constructor != null'), true, 'reading .constructor is allowed (just not callable)');
  assert.equal(run('intent.payload.a.b.c'), false, 'a fully-undefined member chain is falsy, not a crash');
  ok('property reads (incl. .constructor) work; they simply cannot be invoked');
}

// ── C. Ordinal comparisons FAIL CLOSED on unknown enum members ─────────────
{
  const ord = { low: 0, moderate: 1, severe: 2, life_threatening: 3 };
  const cmp = (a: string, b: string) =>
    compilePredicate('intent.a >= intent.b', { ordinals: ord })({
      intent: { id: 'x', domain: 'housing', requiredProofs: [], action: 'x', actor: { id: 'a', role: 'r' }, subject: { id: 's', kind: 'k' }, payload: {}, a, b } as unknown as GateContext['intent'],
      subject: { id: 's', kind: 'k' },
    });

  assert.equal(cmp('life_threatening', 'low'), true);
  assert.equal(cmp('low', 'life_threatening'), false, 'a genuine downgrade is still caught');

  assert.throws(() => cmp('lo', 'life_threatening'), /unknown value/i, "typo'd severity must fail closed");
  assert.throws(() => cmp('zzz', 'severe'), /unknown value/i, 'garbage severity must fail closed');
  assert.throws(() => cmp('severe', 'SEVERE'), /unknown value/i, 'wrong-case severity must fail closed');
  ok('ordinal comparison fails closed (throws) on any unknown enum member — no lexicographic bypass');
}

// ── D. Mixed-type comparisons unaffected by ordinal mode ───────────────────
{
  const ord = { low: 0, moderate: 1, severe: 2, life_threatening: 3 };
  const p = compilePredicate('now() < intent.exp', { ordinals: ord });
  const mk = (exp: number | string): GateContext => ({
    intent: { id: 'x', domain: 'housing', requiredProofs: [], action: 'x', actor: { id: 'a', role: 'r' }, subject: { id: 's', kind: 'k' }, payload: {}, exp } as unknown as GateContext['intent'],
    now: () => Date.now(),
    subject: { id: 's', kind: 'k' },
  });
  assert.equal(p(mk(Date.now() + 1e7)), true, 'number vs number');
  assert.equal(p(mk(String(Date.now() + 1e7))), true, 'number vs numeric-string');
  ok('mixed-type (numeric) comparisons still work under ordinal mode');
}

// ── E. Resource bound: over-long / non-string sources refused cleanly ──────
{
  const huge = '('.repeat(5000) + 'true' + ')'.repeat(5000);
  assert.throws(() => compilePredicate(huge), /too long/i, 'over-length predicate must be refused cleanly');
  assert.throws(() => compilePredicate(42 as unknown as string), /must be a string/i, 'non-string source must be rejected');
  ok('over-long / non-string predicate sources are refused with a clear error (no RangeError)');
}

console.log(`\n${passed} checks passed.`);

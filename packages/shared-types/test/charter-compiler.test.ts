// Charter compiler test — proves constitution/charter.housing-inspection.yaml
// is genuinely machine-checkable from this repo's own tooling, using the
// TypeScript port of Sovereign-Dominion's kernel/src/charter-compiler.js.
//
// Run: node --experimental-strip-types test/charter-compiler.test.ts
// (or: npm test, inside packages/shared-types)

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { compileCharter, compilePredicate } from '../src/charter-compiler.ts';
import type { CharterObj } from '../src/charter-compiler.ts';
import type { GateContext } from '../src/kernel-contract.ts';

let passed = 0;
const ok = (name: string) => { console.log(`  ✓ ${name}`); passed++; };

const charterObj = load(
  readFileSync(new URL('../../../constitution/charter.housing-inspection.yaml', import.meta.url), 'utf8')
) as CharterObj;

const NSPIRE_ORDINALS = { low: 0, moderate: 1, severe: 2, life_threatening: 3 };

// ── 1. The charter compiles without throwing ────────────────────────────────
{
  const compiled = compileCharter(charterObj, { ordinals: NSPIRE_ORDINALS });
  assert.equal(compiled.meta?.domain, 'housing');
  assert.equal(compiled.invariants.length, 7);
  ok(`charter.housing-inspection.yaml compiles (${compiled.invariants.length} invariants)`);
}

const compiled = compileCharter(charterObj, { ordinals: NSPIRE_ORDINALS });
const byId = Object.fromEntries(compiled.invariants.map((i) => [i.id, i]));

// ── 2. inspector.credential_valid ───────────────────────────────────────────
{
  const activeCtx: GateContext = {
    intent: {
      id: 'i1', domain: 'housing' as const, requiredProofs: [],
      action: 'inspection.submit_evidence',
      actor: { id: 'insp-1', role: 'inspector', credential: { kind: 'nspire_inspector', status: 'active', expiresAt: String(Date.now() + 1e7) } },
      subject: { id: 'unit-abc', kind: 'dwelling_unit' },
      payload: {},
    },
    now: () => Date.now(),
  };
  const expiredCtx: GateContext = {
    ...activeCtx,
    intent: {
      ...activeCtx.intent,
      actor: { id: 'insp-1', role: 'inspector', credential: { kind: 'nspire_inspector', status: 'active', expiresAt: String(Date.now() - 1) } },
    },
  };
  const inv = byId['inspector.credential_valid'];
  assert.equal(inv.appliesWhen(activeCtx), true);
  assert.equal(inv.mustHold(activeCtx), true);
  assert.equal(inv.mustHold(expiredCtx), false);
  ok('inspector.credential_valid: active passes, expired fails');
}

// ── 3. evidence.chain_of_custody ────────────────────────────────────────────
// The charter treats `intent.payload` as *being* the InspectionEvidence
// record directly (flat: payload.previousHash), matching
// packages/shared-types/src/domain.ts's SubmitEvidencePayload alias.
{
  const base = {
    id: 'i2', domain: 'housing' as const, requiredProofs: [],
    action: 'inspection.submit_evidence',
    actor: { id: 'insp-1', role: 'inspector' },
    subject: { id: 'unit-abc', kind: 'dwelling_unit' },
  };
  const okCtx: GateContext = { intent: { ...base, payload: { previousHash: 'abc123' } }, subject: { id: 'unit-abc', kind: 'dwelling_unit', evidenceChain: { lastHash: 'abc123' } } };
  const brokenCtx: GateContext = { intent: { ...base, payload: { previousHash: 'deadbeef' } }, subject: { id: 'unit-abc', kind: 'dwelling_unit', evidenceChain: { lastHash: 'abc123' } } };
  const inv = byId['evidence.chain_of_custody'];
  assert.equal(inv.mustHold(okCtx), true);
  assert.equal(inv.mustHold(brokenCtx), false);
  ok('evidence.chain_of_custody: matching hash passes, mismatch fails');
}

// ── 4. inspection.dual_attestation ──────────────────────────────────────────
{
  const base = {
    id: 'i3', domain: 'housing' as const, requiredProofs: [],
    action: 'inspection.finalize',
    actor: { id: 'insp-1', role: 'inspector' },
    subject: { id: 'unit-abc', kind: 'dwelling_unit' },
  };
  const twoHumans: GateContext = { intent: { ...base, payload: { attestations: [{ actorId: 'insp-1', kind: 'human' }, { actorId: 'insp-2', kind: 'human' }] } } };
  const oneHuman: GateContext = { intent: { ...base, payload: { attestations: [{ actorId: 'insp-1', kind: 'human' }] } } };
  const humanPlusAi: GateContext = { intent: { ...base, payload: { attestations: [{ actorId: 'insp-1', kind: 'human' }, { actorId: 'ai-svc', kind: 'ai' }] } } };
  const inv = byId['inspection.dual_attestation'];
  assert.equal(inv.mustHold(twoHumans), true);
  assert.equal(inv.mustHold(oneHuman), false);
  assert.equal(inv.mustHold(humanPlusAi), false, 'AI attestation must not count toward dual human sign-off');
  ok('inspection.dual_attestation: 2 humans passes; 1 human or human+AI fails');
}

// ── 5. deficiency.severity_disclosure (ordinal, not lexicographic) ─────────
{
  const base = {
    id: 'i4', domain: 'housing' as const, requiredProofs: [],
    action: 'inspection.finalize',
    actor: { id: 'insp-1', role: 'inspector' },
    subject: { id: 'unit-abc', kind: 'dwelling_unit' },
  };
  const honest: GateContext = { intent: { ...base, payload: { deficiencies: [{ recordedSeverity: 'life_threatening', evidenceImpliedSeverity: 'life_threatening' }] } } };
  const downgraded: GateContext = { intent: { ...base, payload: { deficiencies: [{ recordedSeverity: 'low', evidenceImpliedSeverity: 'life_threatening' }] } } };
  const inv = byId['deficiency.severity_disclosure'];
  assert.equal(inv.mustHold(honest), true);
  assert.equal(inv.mustHold(downgraded), false, 'downgrading life_threatening to low must be caught');
  ok('deficiency.severity_disclosure: ordinal rank enforced, not lexicographic string order');
}

// ── 6. audit.append_only ────────────────────────────────────────────────────
{
  const mk = (action: string): GateContext => ({
    intent: { id: 'i5', domain: 'housing' as const, requiredProofs: [], action, actor: { id: 'insp-1', role: 'inspector' }, subject: { id: 'x', kind: 'dwelling_unit' }, payload: {} },
  });
  const inv = byId['audit.append_only'];
  assert.equal(inv.appliesWhen(mk('audit.append')), true);
  assert.equal(inv.appliesWhen(mk('inspection.finalize')), false);
  assert.equal(inv.mustHold(mk('audit.append')), true);
  assert.equal(inv.mustHold(mk('audit.delete')), false);
  ok('audit.append_only: startsWith gating + equality both work');
}

// ── 7. compilePredicate standalone (not just via a charter) ────────────────
{
  const pred = compilePredicate("intent.payload.deficiencies.every(d => d.recordedSeverity >= d.evidenceImpliedSeverity)", {
    ordinals: NSPIRE_ORDINALS,
  });
  const ctx: GateContext = {
    intent: {
      id: 'i6', domain: 'housing' as const, requiredProofs: [], action: 'inspection.finalize',
      actor: { id: 'insp-1', role: 'inspector' }, subject: { id: 'unit-abc', kind: 'dwelling_unit' },
      payload: { deficiencies: [{ recordedSeverity: 'severe', evidenceImpliedSeverity: 'moderate' }, { recordedSeverity: 'moderate', evidenceImpliedSeverity: 'moderate' }] },
    },
  };
  assert.equal(pred(ctx), true);
  ok('compilePredicate works standalone, outside a full charter, for .every() method-call syntax');
}

console.log(`\n${passed} checks passed.`);

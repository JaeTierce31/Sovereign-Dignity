// Mirrors the contract implemented by Sovereign-Dominion's `@sovereign/kernel`
// package (`kernel/src/*.js` in that repo, documented in its
// `docs/UNIFICATION.md` §4). See docs/adr/004-kernel-integration.md for why
// this is a hand-mirrored copy rather than an import: the two platforms are
// separate repositories with no shared package registry yet.
//
// Keep this file's shapes in sync with `@sovereign/kernel`'s runtime
// (`intent.js`, `invariant.js`, `capability-registry.js`, `seal.js`) by hand
// until that package is published somewhere both repos can depend on.

export type Domain = 'housing' | 'aec';

export interface ActorRef {
  id: string;
  role: string;
  /** e.g. a HUD NSPIRE inspector certification, checked by inspector.credential_valid. */
  credential?: {
    kind: string;
    status: 'active' | 'expired' | 'revoked';
    expiresAt?: string;
  };
}

export interface SubjectRef {
  id: string;
  /** What kind of thing this Intent concerns, e.g. 'dwelling_unit'. */
  kind: string;
}

export interface Intent<TPayload = unknown> {
  id: string;
  actor: ActorRef;
  subject: SubjectRef;
  action: string;
  domain: Domain;
  payload: TPayload;
  requiredProofs: string[];
  purpose?: string | null;
}

export type ViolationAction = 'block' | 'rollback';

/** The context an invariant's predicates evaluate against (kernel's `ctx`). */
export interface GateContext {
  intent: Intent;
  subject?: SubjectRef & Record<string, unknown>;
  now?: () => number;
  [key: string]: unknown;
}

export type Predicate = (ctx: GateContext) => boolean;

export interface Invariant {
  id: string;
  appliesWhen: Predicate;
  mustHold: Predicate;
  onViolation: ViolationAction;
  rationale: string;
}

export interface GateViolation {
  id: string;
  onViolation: ViolationAction;
  rationale: string;
}

export interface ActionSpec {
  name: string;
  domain: Domain;
  requiredProofs?: string[];
}

export interface CapabilityRegistration {
  domain: Domain;
  actions: ActionSpec[];
  invariants: Invariant[];
}

export interface Seal {
  id: string;
  subject: SubjectRef;
  claims: Record<string, unknown>;
  proofRef: string | null;
  scheme: string | null;
  auditRoot: string | null;
  issuer: string;
  issuedAt: string;
  signature: string;
}

export type KernelSubmitStatus = 'sealed' | 'blocked' | 'proof_failed' | 'no_handler' | 'error';

export interface KernelSubmitResult {
  status: KernelSubmitStatus;
  violations?: GateViolation[];
  seal?: Seal;
  result?: unknown;
}

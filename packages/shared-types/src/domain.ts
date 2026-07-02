// Domain payload types for the Housing (HUD NSPIRE) domain — the data that
// flows through `Intent.payload` for this platform's actions. See
// docs/adr/002-cryptographic-evidence.md and
// constitution/charter.housing-inspection.yaml for the invariants that gate
// these shapes.

/** HUD NSPIRE deficiency severity scale (life-threatening is most severe). */
export type NspireSeverity = 'life_threatening' | 'severe' | 'moderate' | 'low';

/** The five NSPIRE inspectable areas. */
export type NspireInspectableArea =
  | 'site'
  | 'building_exterior'
  | 'building_systems'
  | 'unit'
  | 'common_areas';

export interface DwellingUnit {
  id: string;
  propertyId: string;
  address: string;
  /** The evidence chain's current tip, for evidence.chain_of_custody. */
  evidenceChain?: {
    lastHash: string | null;
    length: number;
  };
}

/** One piece of hashed, chained evidence captured on-device by an inspector. */
export interface InspectionEvidence {
  id: string;
  unitId: string;
  capturedBy: string; // ActorRef.id of the inspector
  capturedAt: string;
  kind: 'photo' | 'document' | 'audio' | 'note';
  /** SHA-256 of the raw evidence bytes — see evidence.hash_immutability. */
  evidenceHash: string;
  /** Hash of the previous evidence item in this unit's chain, or null for the first. */
  previousHash: string | null;
  nspireArea: NspireInspectableArea;
}

export interface Deficiency {
  id: string;
  unitId: string;
  area: NspireInspectableArea;
  description: string;
  /** The severity the evidence supports — see deficiency.severity_disclosure. */
  evidenceImpliedSeverity: NspireSeverity;
  /** The severity actually recorded on the finalized inspection. */
  recordedSeverity: NspireSeverity;
  evidenceIds: string[];
}

/** One inspector or reviewer's sign-off — see inspection.dual_attestation. */
export interface Attestation {
  actorId: string;
  kind: 'human' | 'ai';
  attestedAt: string;
}

/**
 * Intent.payload shape for the `inspection.submit_evidence` action: the
 * payload *is* the evidence record directly (flat), not wrapped under an
 * `evidence` key — this must match constitution/charter.housing-inspection.yaml's
 * invariants, which read `intent.payload.evidenceHash` /
 * `intent.payload.previousHash` directly. (An earlier draft of this type
 * wrapped it in `{ evidence: InspectionEvidence }`; Sovereign-Dominion's
 * kernel/test/charter-compiler.test.mjs caught the mismatch when it compiled
 * the real charter against a constructed Intent.)
 */
export type SubmitEvidencePayload = InspectionEvidence;

/** Intent.payload shape for the `inspection.finalize` action. */
export interface FinalizeInspectionPayload {
  deficiencies: Deficiency[];
  attestations: Attestation[];
}

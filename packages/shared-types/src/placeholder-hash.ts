// Placeholder hash — mirrors Sovereign-Dominion's kernel/src/hash.js exactly
// (same FNV-1a-based algorithm), so charter-compiler.ts's `sha256(x)`
// built-in behaves identically on both sides of the kernel/Housing seam.
// NOT real SHA-256 — same "mock, clearly labeled" swap point as Dominion's
// kernel/src/proof.js and audit.js. Swap this out when the real
// `services/verifier` (Rust) crypto lands, together with Dominion's own
// hash.js → real Moloch MMR swap (see that repo's kernel/README.md).

export function placeholderHash(input: unknown): string {
  const s = typeof input === 'string' ? input : stableStringify(input);
  let h1 = 0x811c9dc5;
  let h2 = 0xc59d1c81;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c;
    h2 = Math.imul(h2 ^ (c << 5), 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

export function stableStringify(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(stableStringify).join(',') + ']';
  const obj = v as Record<string, unknown>;
  return (
    '{' +
    Object.keys(obj)
      .sort()
      .map((k) => JSON.stringify(k) + ':' + stableStringify(obj[k]))
      .join(',') +
    '}'
  );
}

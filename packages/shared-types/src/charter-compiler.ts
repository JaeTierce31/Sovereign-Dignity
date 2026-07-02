// Charter → predicate compiler — TypeScript port of Sovereign-Dominion's
// kernel/src/charter-compiler.js, same grammar and semantics, so
// constitution/charter.housing-inspection.yaml in *this* repo is machine-checkable
// from this repo's own tooling (mobile app pre-validation, this package's
// tests) without needing a live cross-repo import (see
// docs/adr/004-kernel-integration.md on why the kernel contract is mirrored,
// not imported).
//
// Deliberately NOT eval/new Function over the YAML strings — a small
// hand-written tokenizer + recursive-descent parser + tree-walking
// interpreter over a restricted expression grammar. Keep this file's
// behavior in sync with Dominion's charter-compiler.js by hand; the grammar
// comment block below is copied verbatim from that file so a diff between
// the two stays meaningful.
//
// Grammar (precedence low → high):
//   expr       := or
//   or         := and ('||' and)*
//   and        := equality ('&&' equality)*
//   equality   := comparison (('=='|'!=') comparison)*
//   comparison := infixWord (('<'|'<='|'>'|'>=') infixWord)*
//   infixWord  := unary (('in'|'subsetOf'|'contains'|'startsWith') unary)*
//   unary      := '!' unary | postfix
//   postfix    := primary ('.' IDENT | '[' expr ']' | '(' args ')')*
//   primary    := NUMBER | STRING | BOOL | NULL | IDENT | '(' expr ')'
//   args       := (arg (',' arg)*)?
//   arg        := IDENT '=>' expr | expr

import { hash } from './hash.ts';
import type { GateContext, Invariant, ViolationAction } from './kernel-contract.ts';

// ── Tokenizer ────────────────────────────────────────────────────────────

type TokenType = 'STRING' | 'NUMBER' | 'BOOL' | 'NULL' | 'IDENT' | 'PUNCT' | 'EOF';
interface Token {
  type: TokenType;
  value: string | number | boolean | null;
}

const TWO_CHAR_PUNCT = new Set(['==', '!=', '<=', '>=', '&&', '||', '=>']);
const ONE_CHAR_PUNCT = new Set(['<', '>', '!', '(', ')', '.', ',', '[', ']']);
const INFIX_WORDS = new Set(['in', 'subsetOf', 'contains', 'startsWith']);

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = src.length;
  const isDigit = (c: string) => c >= '0' && c <= '9';
  const isIdentStart = (c: string) => /[A-Za-z_]/.test(c);
  const isIdentPart = (c: string) => /[A-Za-z0-9_]/.test(c);

  while (i < n) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { i++; continue; }

    if (c === "'" || c === '"') {
      const quote = c;
      let j = i + 1;
      let s = '';
      while (j < n && src[j] !== quote) {
        if (src[j] === '\\' && j + 1 < n) { s += src[j + 1]; j += 2; } else { s += src[j]; j++; }
      }
      if (j >= n) throw new SyntaxError(`Unterminated string in: ${src}`);
      tokens.push({ type: 'STRING', value: s });
      i = j + 1;
      continue;
    }

    if (isDigit(c)) {
      let j = i;
      while (j < n && (isDigit(src[j]) || src[j] === '.')) j++;
      tokens.push({ type: 'NUMBER', value: Number(src.slice(i, j)) });
      i = j;
      continue;
    }

    if (isIdentStart(c)) {
      let j = i;
      while (j < n && isIdentPart(src[j])) j++;
      const word = src.slice(i, j);
      if (word === 'true') tokens.push({ type: 'BOOL', value: true });
      else if (word === 'false') tokens.push({ type: 'BOOL', value: false });
      else if (word === 'null') tokens.push({ type: 'NULL', value: null });
      else tokens.push({ type: 'IDENT', value: word });
      i = j;
      continue;
    }

    const two = src.slice(i, i + 2);
    if (TWO_CHAR_PUNCT.has(two)) { tokens.push({ type: 'PUNCT', value: two }); i += 2; continue; }
    if (ONE_CHAR_PUNCT.has(c)) { tokens.push({ type: 'PUNCT', value: c }); i++; continue; }

    throw new SyntaxError(`Unexpected character '${c}' at position ${i} in: ${src}`);
  }
  tokens.push({ type: 'EOF', value: null });
  return tokens;
}

// ── AST ──────────────────────────────────────────────────────────────────

type Node =
  | { type: 'Literal'; value: string | number | boolean | null }
  | { type: 'Ident'; name: string }
  | { type: 'Member'; obj: Node; prop: string }
  | { type: 'Index'; obj: Node; index: Node }
  | { type: 'Call'; callee: Node; args: Node[] }
  | { type: 'Lambda'; param: string; body: Node }
  | { type: 'Not'; expr: Node }
  | { type: 'And'; left: Node; right: Node }
  | { type: 'Or'; left: Node; right: Node }
  | { type: 'Eq'; op: '==' | '!='; left: Node; right: Node }
  | { type: 'Cmp'; op: '<' | '<=' | '>' | '>='; left: Node; right: Node }
  | { type: 'InfixWord'; op: 'in' | 'subsetOf' | 'contains' | 'startsWith'; left: Node; right: Node };

// ── Parser ───────────────────────────────────────────────────────────────

function parse(tokens: Token[], source: string): Node {
  let pos = 0;
  const peek = () => tokens[pos];
  const at = (type: TokenType, value?: string) => peek().type === type && (value === undefined || peek().value === value);
  const advance = () => tokens[pos++];
  const expect = (type: TokenType, value?: string): Token => {
    if (!at(type, value)) {
      throw new SyntaxError(`Expected ${value ?? type} but got '${String(peek().value)}' in: ${source}`);
    }
    return advance();
  };

  function parseExpr(): Node { return parseOr(); }

  function parseOr(): Node {
    let node = parseAnd();
    while (at('PUNCT', '||')) { advance(); node = { type: 'Or', left: node, right: parseAnd() }; }
    return node;
  }

  function parseAnd(): Node {
    let node = parseEquality();
    while (at('PUNCT', '&&')) { advance(); node = { type: 'And', left: node, right: parseEquality() }; }
    return node;
  }

  function parseEquality(): Node {
    let node = parseComparison();
    while (at('PUNCT', '==') || at('PUNCT', '!=')) {
      const op = advance().value as '==' | '!=';
      node = { type: 'Eq', op, left: node, right: parseComparison() };
    }
    return node;
  }

  function parseComparison(): Node {
    let node = parseInfixWord();
    while (at('PUNCT', '<') || at('PUNCT', '<=') || at('PUNCT', '>') || at('PUNCT', '>=')) {
      const op = advance().value as '<' | '<=' | '>' | '>=';
      node = { type: 'Cmp', op, left: node, right: parseInfixWord() };
    }
    return node;
  }

  function parseInfixWord(): Node {
    let node = parseUnary();
    while (peek().type === 'IDENT' && INFIX_WORDS.has(peek().value as string)) {
      const op = advance().value as 'in' | 'subsetOf' | 'contains' | 'startsWith';
      node = { type: 'InfixWord', op, left: node, right: parseUnary() };
    }
    return node;
  }

  function parseUnary(): Node {
    if (at('PUNCT', '!')) { advance(); return { type: 'Not', expr: parseUnary() }; }
    return parsePostfix();
  }

  function parsePostfix(): Node {
    let node = parsePrimary();
    for (;;) {
      if (at('PUNCT', '.')) {
        advance();
        const name = expect('IDENT').value as string;
        node = { type: 'Member', obj: node, prop: name };
      } else if (at('PUNCT', '[')) {
        advance();
        const index = parseExpr();
        expect('PUNCT', ']');
        node = { type: 'Index', obj: node, index };
      } else if (at('PUNCT', '(')) {
        advance();
        const args: Node[] = [];
        if (!at('PUNCT', ')')) {
          args.push(parseArg());
          while (at('PUNCT', ',')) { advance(); args.push(parseArg()); }
        }
        expect('PUNCT', ')');
        node = { type: 'Call', callee: node, args };
      } else {
        break;
      }
    }
    return node;
  }

  function parseArg(): Node {
    if (peek().type === 'IDENT' && tokens[pos + 1] && tokens[pos + 1].type === 'PUNCT' && tokens[pos + 1].value === '=>') {
      const param = advance().value as string;
      advance(); // '=>'
      return { type: 'Lambda', param, body: parseExpr() };
    }
    return parseExpr();
  }

  function parsePrimary(): Node {
    const t = peek();
    if (t.type === 'NUMBER') { advance(); return { type: 'Literal', value: t.value as number }; }
    if (t.type === 'STRING') { advance(); return { type: 'Literal', value: t.value as string }; }
    if (t.type === 'BOOL') { advance(); return { type: 'Literal', value: t.value as boolean }; }
    if (t.type === 'NULL') { advance(); return { type: 'Literal', value: null }; }
    if (t.type === 'IDENT') { advance(); return { type: 'Ident', name: t.value as string }; }
    if (at('PUNCT', '(')) {
      advance();
      const node = parseExpr();
      expect('PUNCT', ')');
      return node;
    }
    throw new SyntaxError(`Unexpected token '${String(t.value)}' in: ${source}`);
  }

  const ast = parseExpr();
  expect('EOF');
  return ast;
}

// ── Evaluator ────────────────────────────────────────────────────────────

class Scope {
  vars: Record<string, unknown>;
  parent: Scope | null;
  // No TS parameter-property shorthand here: Node's --experimental-strip-types
  // is type-erasure only, not a transpiler, and parameter properties require
  // actual code generation (the `this.x = x` assignment), not just stripping.
  constructor(vars: Record<string, unknown>, parent: Scope | null = null) {
    this.vars = vars;
    this.parent = parent;
  }
  has(name: string): boolean { return name in this.vars || (this.parent ? this.parent.has(name) : false); }
  get(name: string): unknown {
    if (name in this.vars) return this.vars[name];
    if (this.parent) return this.parent.get(name);
    throw new ReferenceError(`Unknown identifier '${name}'`);
  }
  child(vars: Record<string, unknown>): Scope { return new Scope(vars, this); }
}

const ARRAY_METHODS = new Set(['every', 'some', 'includes']);

function truthy(v: unknown): boolean { return !!v; }

function looseEquals(a: unknown, b: unknown): boolean {
  if (a === null || a === undefined) return b === null || b === undefined;
  return a === b;
}

function sha256Builtin(x: unknown): string { return hash(x); }
function allBuiltin(arr: unknown, pred: (x: unknown) => unknown): boolean {
  return Array.isArray(arr) && arr.every((x) => truthy(pred(x)));
}
function anyBuiltin(arr: unknown, pred: (x: unknown) => unknown): boolean {
  return Array.isArray(arr) && arr.some((x) => truthy(pred(x)));
}

function makeEvaluator(ordinals?: Record<string, number>) {
  function compareOrdinal(l: unknown, r: unknown, op: '<' | '<=' | '>' | '>='): boolean {
    let lv: unknown = l;
    let rv: unknown = r;
    // When ordinals are configured and BOTH operands are strings, the
    // comparison is a ranked-enum comparison (e.g. NSPIRE severity) and each
    // operand MUST be a known member. If either isn't, FAIL CLOSED (throw)
    // rather than silently comparing lexicographically.
    //
    // The lexicographic fallback was a real, safety-critical fail-OPEN:
    // `'lo' >= 'life_threatening'` is `true` lexically, so a malformed or
    // adversarial `recordedSeverity` could satisfy a
    // `recordedSeverity >= evidenceImpliedSeverity` disclosure gate and let a
    // downgraded/mis-typed life-threatening deficiency through. The throw is
    // caught by the gate (a throwing `mustHold` is treated as a violation), so
    // an unrecognized severity blocks the Intent — the safe outcome. Mixed-type
    // comparisons (e.g. `now() < expiresAt`) don't enter this branch.
    if (ordinals && typeof l === 'string' && typeof r === 'string') {
      if (!(l in ordinals) || !(r in ordinals)) {
        throw new Error(
          `ordinal comparison of unknown value(s): ${JSON.stringify(l)} vs ${JSON.stringify(r)} ` +
            `— not in the configured ordinal map {${Object.keys(ordinals).join(', ')}}`
        );
      }
      lv = ordinals[l];
      rv = ordinals[r];
    }
    switch (op) {
      case '<': return (lv as number | string) < (rv as number | string);
      case '<=': return (lv as number | string) <= (rv as number | string);
      case '>': return (lv as number | string) > (rv as number | string);
      case '>=': return (lv as number | string) >= (rv as number | string);
    }
  }

  function makeClosure(lambdaNode: Extract<Node, { type: 'Lambda' }>, scope: Scope) {
    return (arg: unknown) => evaluate(lambdaNode.body, scope.child({ [lambdaNode.param]: arg }));
  }

  function evaluate(node: Node, scope: Scope): unknown {
    switch (node.type) {
      case 'Literal': return node.value;
      case 'Ident': return scope.get(node.name);
      case 'Member': {
        const obj = evaluate(node.obj, scope) as Record<string, unknown> | null | undefined;
        return obj == null ? undefined : obj[node.prop];
      }
      case 'Index': {
        const obj = evaluate(node.obj, scope) as Record<string | number, unknown> | null | undefined;
        const idx = evaluate(node.index, scope) as string | number;
        return obj == null ? undefined : obj[idx];
      }
      case 'Call': {
        const { callee, args } = node;
        const evalArg = (a: Node) => (a.type === 'Lambda' ? makeClosure(a, scope) : evaluate(a, scope));
        if (callee.type === 'Ident') {
          const fn = scope.get(callee.name);
          if (typeof fn !== 'function') throw new TypeError(`'${callee.name}' is not callable`);
          return (fn as (...a: unknown[]) => unknown)(...args.map(evalArg));
        }
        if (callee.type === 'Member') {
          const receiver = evaluate(callee.obj, scope);
          if (Array.isArray(receiver) && ARRAY_METHODS.has(callee.prop)) {
            const method = (receiver as unknown[])[callee.prop as 'every' | 'some' | 'includes'] as (...a: unknown[]) => unknown;
            return method.apply(receiver, args.map(evalArg));
          }
          throw new TypeError(
            `Method '.${callee.prop}()' is not supported on ${Array.isArray(receiver) ? 'arrays' : typeof receiver}`
          );
        }
        throw new TypeError('Unsupported call target');
      }
      case 'Not': return !evaluate(node.expr, scope);
      case 'And': return truthy(evaluate(node.left, scope)) && truthy(evaluate(node.right, scope));
      case 'Or': return truthy(evaluate(node.left, scope)) || truthy(evaluate(node.right, scope));
      case 'Eq': {
        const eq = looseEquals(evaluate(node.left, scope), evaluate(node.right, scope));
        return node.op === '==' ? eq : !eq;
      }
      case 'Cmp': return compareOrdinal(evaluate(node.left, scope), evaluate(node.right, scope), node.op);
      case 'InfixWord': {
        const l = evaluate(node.left, scope);
        const r = evaluate(node.right, scope);
        switch (node.op) {
          case 'in': return Array.isArray(r) ? r.includes(l) : !!(r && typeof r === 'object' && (l as string) in (r as object));
          case 'subsetOf':
            return Array.isArray(l) && Array.isArray(r) && (l as unknown[]).every((x) => (r as unknown[]).includes(x));
          case 'contains':
            if (Array.isArray(l)) return l.includes(r);
            if (typeof l === 'string') return l.includes(r as string);
            return false;
          case 'startsWith': return typeof l === 'string' && l.startsWith(r as string);
        }
      }
      case 'Lambda': throw new Error('A lambda may only appear as a call argument');
    }
  }

  return evaluate;
}

// ── Public API ───────────────────────────────────────────────────────────

export interface CompileOptions {
  /** Named ranks for otherwise-unordered string values (e.g. NSPIRE severity),
   * so `<`/`>=` compare by rank instead of lexicographic string order. In this
   * mode a string-vs-string comparison where either side is NOT a known member
   * throws (fails closed via the gate) rather than comparing lexicographically. */
  ordinals?: Record<string, number>;
  /** Extra callables available to the expression alongside the built-in
   * `now`, `sha256`, `all`, `any`. */
  functions?: Record<string, (...args: unknown[]) => unknown>;
}

export type CompiledPredicate = (ctx: GateContext) => boolean;

const MAX_PREDICATE_LENGTH = 2000;

export function compilePredicate(source: string, options: CompileOptions = {}): CompiledPredicate {
  if (typeof source !== 'string') {
    throw new TypeError('predicate source must be a string');
  }
  // Defense-in-depth: bound parser recursion. A pathological deeply-nested
  // charter string could otherwise overflow the stack; real invariants are
  // well under 200 chars, so 2000 is generous while refusing adversarial
  // input with a clear message instead of a RangeError.
  if (source.length > MAX_PREDICATE_LENGTH) {
    throw new Error(`predicate too long (${source.length} chars; limit ${MAX_PREDICATE_LENGTH})`);
  }
  const ast = parse(tokenize(source), source);
  const evaluate = makeEvaluator(options.ordinals);
  return function evaluatePredicate(ctx: GateContext): boolean {
    const rootScope = new Scope({
      action: ctx.intent?.action,
      intent: ctx.intent,
      subject: ctx.subject,
      now: ctx.now || (() => Date.now()),
      sha256: sha256Builtin,
      all: allBuiltin,
      any: anyBuiltin,
      ...(options.functions || {}),
    });
    return truthy(evaluate(ast, rootScope));
  };
}

export interface CharterInvariantSpec {
  id: string;
  rationale?: string;
  appliesWhen?: string;
  mustHold: string;
  onViolation?: ViolationAction;
}

export interface CharterObj {
  charter?: { id: string; version: string; domain: string };
  invariants: CharterInvariantSpec[];
}

export function compileInvariant(spec: CharterInvariantSpec, options: CompileOptions = {}): Invariant {
  if (!spec || typeof spec.id !== 'string' || typeof spec.mustHold !== 'string') {
    throw new Error('compileInvariant requires { id, mustHold } (appliesWhen optional)');
  }
  return {
    id: spec.id,
    appliesWhen: spec.appliesWhen ? compilePredicate(spec.appliesWhen, options) : () => true,
    mustHold: compilePredicate(spec.mustHold, options),
    onViolation: spec.onViolation === 'rollback' ? 'rollback' : 'block',
    rationale: spec.rationale || '',
  };
}

export interface CompiledCharter {
  meta: CharterObj['charter'];
  invariants: Invariant[];
}

export function compileCharter(charterObj: CharterObj, options: CompileOptions = {}): CompiledCharter {
  if (!charterObj || !Array.isArray(charterObj.invariants)) {
    throw new Error('compileCharter requires { invariants: [...] }');
  }
  return {
    meta: charterObj.charter,
    invariants: charterObj.invariants.map((spec) => compileInvariant(spec, options)),
  };
}

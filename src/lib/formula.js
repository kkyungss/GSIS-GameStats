// A small, safe formula language for stat items.
// Supports numbers, stat keys, + - * / and parentheses.
// Division by zero gives 0, so a player with no attempts shows 0% instead of an error.

const TOKEN = /\s*(?:(\d+(?:\.\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|(.))/y;

function tokenize(src) {
  const tokens = [];
  TOKEN.lastIndex = 0;
  let m;
  while (TOKEN.lastIndex < src.length && (m = TOKEN.exec(src))) {
    if (m[1] !== undefined) tokens.push({ t: 'num', v: parseFloat(m[1]) });
    else if (m[2] !== undefined) tokens.push({ t: 'id', v: m[2] });
    else if (m[3] !== undefined && m[3].trim() !== '') {
      if (!'+-*/()'.includes(m[3])) throw new Error(`Unexpected character "${m[3]}"`);
      tokens.push({ t: 'op', v: m[3] });
    }
  }
  return tokens;
}

// Parses into a tree: {num}, {id}, {op, a, b}, {neg}
export function parseFormula(src) {
  const tokens = tokenize(String(src || ''));
  let i = 0;
  const peek = () => tokens[i];
  const take = () => tokens[i++];

  function primary() {
    const tok = take();
    if (!tok) throw new Error('Formula ends too early');
    if (tok.t === 'num') return { num: tok.v };
    if (tok.t === 'id') return { id: tok.v };
    if (tok.v === '(') {
      const e = expr();
      const close = take();
      if (!close || close.v !== ')') throw new Error('Missing ")"');
      return e;
    }
    if (tok.v === '-') return { neg: primary() };
    throw new Error(`Unexpected "${tok.v}"`);
  }
  function term() {
    let left = primary();
    while (peek() && (peek().v === '*' || peek().v === '/')) {
      const op = take().v;
      left = { op, a: left, b: primary() };
    }
    return left;
  }
  function expr() {
    let left = term();
    while (peek() && (peek().v === '+' || peek().v === '-')) {
      const op = take().v;
      left = { op, a: left, b: term() };
    }
    return left;
  }
  if (tokens.length === 0) throw new Error('Formula is empty');
  const tree = expr();
  if (i < tokens.length) throw new Error(`Unexpected "${tokens[i].v}"`);
  return tree;
}

export function formulaRefs(tree, out = new Set()) {
  if (tree.id) out.add(tree.id);
  if (tree.a) formulaRefs(tree.a, out);
  if (tree.b) formulaRefs(tree.b, out);
  if (tree.neg) formulaRefs(tree.neg, out);
  return out;
}

export function evalTree(tree, get) {
  if (tree.num !== undefined) return tree.num;
  if (tree.id !== undefined) return get(tree.id);
  if (tree.neg) return -evalTree(tree.neg, get);
  const a = evalTree(tree.a, get);
  const b = evalTree(tree.b, get);
  switch (tree.op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return b === 0 ? 0 : a / b;
    default: return 0;
  }
}

// Checks every formula in a list of stat definitions.
// Returns a map key -> error message (empty when everything is valid).
export function validateDefs(defs) {
  const errors = {};
  const keys = new Set();
  for (const d of defs) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(d.key || '')) errors[d.key || '?'] = 'Key must be letters, digits or _ and not start with a digit';
    else if (keys.has(d.key)) errors[d.key] = 'Duplicate key';
    keys.add(d.key);
  }
  const trees = {};
  for (const d of defs) {
    if (d.type !== 'formula') continue;
    try {
      trees[d.key] = parseFormula(d.formula);
      for (const r of formulaRefs(trees[d.key])) {
        if (!keys.has(r)) errors[d.key] = `Unknown item "${r}"`;
      }
    } catch (e) {
      errors[d.key] = e.message;
    }
  }
  // Cycle check
  const state = {};
  const visit = (k, path) => {
    if (state[k] === 2 || !trees[k]) return;
    if (state[k] === 1) { errors[k] = `Formula refers to itself (${[...path, k].join(' → ')})`; return; }
    state[k] = 1;
    for (const r of formulaRefs(trees[k])) visit(r, [...path, k]);
    state[k] = 2;
  };
  Object.keys(trees).forEach((k) => visit(k, []));
  return errors;
}

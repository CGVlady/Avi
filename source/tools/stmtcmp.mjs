// statement by statement: are two builds the same program? Top-level statements are aligned by shape (LCS), then each
// aligned pair is compared with names replaced by bindings (top-level bindings paired through the alignment, locals
// numbered inside the statement). Prints the statements that differ, for a person to read. SPLIT normalization as alpha.mjs.
import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "@babel/parser"; import _traverse from "@babel/traverse"; import _gen from "@babel/generator"; import * as t from "@babel/types";
const traverse = _traverse.default, generate = _gen.default;
const split = (code) => { const ast = parse(code, { sourceType: "module" });
  const list = (p) => p.parentPath && (p.parentPath.isProgram() || p.parentPath.isBlockStatement() || p.parentPath.isSwitchCase()) && p.listKey;
  traverse(ast, { exit(p) {
    if (p.isVariableDeclaration() && list(p) && p.node.declarations.length > 1) p.replaceWithMultiple(p.node.declarations.map((d) => t.variableDeclaration(p.node.kind, [d])));
    else if (p.isArrowFunctionExpression() && p.node.body.type === "UnaryExpression" && p.node.body.operator === "void") p.node.body = t.blockStatement([t.expressionStatement(p.node.body.argument)]);
    // "if ((a, b, c)) S" is "a; b; if (c) S", and the same for return and throw (the minifier folds statements into the test)
    else if ((p.isIfStatement() || p.isReturnStatement() || p.isThrowStatement()) && list(p) && (p.isIfStatement() ? p.node.test : p.node.argument)?.type === "SequenceExpression") {
      const seq = p.isIfStatement() ? p.node.test : p.node.argument, last = seq.expressions[seq.expressions.length - 1];
      if (p.isIfStatement()) p.node.test = last; else p.node.argument = last;
      p.insertBefore(seq.expressions.slice(0, -1).map((e) => t.expressionStatement(e)));
    }
    else if (p.isExpressionStatement() && list(p) && p.node.expression.type === "SequenceExpression") p.replaceWithMultiple(p.node.expression.expressions.map((e) => t.expressionStatement(e)));
  } });
  return generate(ast).code; };
const load = (file) => { const code = split(readFileSync(file, "utf8")); const ast = parse(code, { sourceType: "module" });
  let scope, body; traverse(ast, { "ArrowFunctionExpression|FunctionExpression"(p) { if (p.parentPath.isCallExpression() && p.parentPath.parentPath.isExpressionStatement() && p.parentPath.parentPath.parentPath.isProgram()) { scope = p.scope; body = p.get("body.body"); p.stop(); } } });
  return { code, scope, body }; };
// every other property of the node that is a plain value: the operator (+ or -, < or >=, === or !==), prefix or
// postfix ++, ?., async, generator, the kind of an inner declaration (var/let/const), static, computed, a directive.
// Left out: positions and formatting (start, end, loc, extra), the names and values pushed above, and "shorthand"
// ({a} is {a: a}). A false flag counts as an absent one.
const SKIP = new Set(["type", "start", "end", "loc", "range", "extra", "leadingComments", "trailingComments", "innerComments", "name", "value", "pattern", "flags", "shorthand"]);
const attrs = (x, out) => { for (const k in x) { if (SKIP.has(k)) continue; const v = x[k]; if (v !== undefined && v !== null && v !== false && typeof v !== "object") out.push(k + "=" + v); } };
const tok = (st, top, idOf) => { const out = [], loc = new Map();
  st.traverse({ enter(p) { const x = p.node; out.push(x.type); attrs(x, out);
    if (x.type === "Identifier") {
      if (p.parentPath.isLabeledStatement({ label: x }) || p.parentPath.isBreakStatement() || p.parentPath.isContinueStatement()) { out.push("lbl"); return; }
      const ref = p.isReferencedIdentifier() || p.isBindingIdentifier() || p.parentPath.isAssignmentExpression({ left: x });
      const b = ref ? p.scope.getBinding(x.name) : null;
      if (!b) out.push("N:" + x.name); else if (b.scope === top) out.push(idOf(b)); else { if (!loc.has(b)) loc.set(b, loc.size); out.push("L" + loc.get(b)); }
    } else if (x.type === "StringLiteral" || x.type === "NumericLiteral" || x.type === "BooleanLiteral" || x.type === "DirectiveLiteral" || x.type === "BigIntLiteral") out.push(String(x.value));
    else if (x.type === "TemplateElement") out.push(x.value.cooked);
    else if (x.type === "RegExpLiteral") out.push("/" + x.pattern + "/" + x.flags);
    else if (x.type === "ObjectProperty" || x.type === "ObjectMethod" || x.type === "ClassMethod") out.push(x.computed ? "c" : "k", x.kind || "");
  } });
  // the statement node itself (traverse skips the root)
  const root = []; attrs(st.node, root);
  return st.node.type + " " + root.join(",") + " " + out.join("\u0001"); };
const declared = (st, top) => Object.values(top.bindings).filter((b) => b.path === st || st.isAncestor?.(b.path) || b.path.findParent((q) => q === st)).sort((a, b) => a.identifier.start - b.identifier.start);
const [A, B] = [load(process.argv[2]), load(process.argv[3])];
const shapeA = A.body.map((s) => tok(s, A.scope, () => "T")), shapeB = B.body.map((s) => tok(s, B.scope, () => "T"));
const n = A.body.length, m = B.body.length, dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = shapeA[i] === shapeB[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
const pairs = [], onlyA = [], onlyB = []; let i = 0, j = 0;
while (i < n && j < m) { if (shapeA[i] === shapeB[j]) pairs.push([i++, j++]); else if (dp[i + 1][j] >= dp[i][j + 1]) onlyA.push(i++); else onlyB.push(j++); }
while (i < n) onlyA.push(i++); while (j < m) onlyB.push(j++);
// shared ids for top-level bindings declared by aligned statements
const idA = new Map(), idB = new Map(); let k = 0;
const decl = (S) => { const map = new Map(); for (const b of Object.values(S.scope.bindings)) { let p = b.path; while (p && p.parentPath && p.parentPath.node !== S.body[0]?.parentPath?.node) p = p.parentPath; const ix = S.body.findIndex((s) => s.node === p?.node); if (ix >= 0) (map.get(ix) || map.set(ix, []).get(ix)).push(b); } for (const v of map.values()) v.sort((x, y) => x.identifier.start - y.identifier.start); return map; };
const dA = decl(A), dB = decl(B);
for (const [a, b] of pairs) { const x = dA.get(a) || [], y = dB.get(b) || []; for (let q = 0; q < Math.min(x.length, y.length); q++) { idA.set(x[q], "S" + k); idB.set(y[q], "S" + k); k++; } }
// statements left over in the same gap between aligned neighbours (a function rewritten by hand, say) share their names too
{ const gaps = new Map(); const gapOf = (ix, side) => { let g = 0; for (const [a, b] of pairs) { if ((side ? b : a) < ix) g++; else break; } return g; };
  for (const a of onlyA) (gaps.get(gapOf(a, 0)) || gaps.set(gapOf(a, 0), [[], []]).get(gapOf(a, 0)))[0].push(a);
  for (const b of onlyB) (gaps.get(gapOf(b, 1)) || gaps.set(gapOf(b, 1), [[], []]).get(gapOf(b, 1)))[1].push(b);
  for (const [xs, ys] of gaps.values()) { const da = xs.flatMap((a) => dA.get(a) || []), db = ys.flatMap((b) => dB.get(b) || []); if (da.length === db.length) da.forEach((x, q) => { idA.set(x, "G" + k); idB.set(db[q], "G" + k); k++; }); else console.log("gap with", da.length, "vs", db.length, "names:", da.map((x) => x.identifier.name).join(","), "|", db.map((x) => x.identifier.name).join(",")); } }
const fA = (b) => idA.get(b) || "A:" + b.identifier.name, fB = (b) => idB.get(b) || "B:" + b.identifier.name;
const diff = pairs.filter(([a, b]) => tok(A.body[a], A.scope, fA) !== tok(B.body[b], B.scope, fB));
const show = (S, ix) => generate(S.body[ix].node).code.slice(0, +process.env.LEN || 400);
const rep = [];
for (const [a, b] of diff) rep.push(`== differs: A#${a} / B#${b}\n-- A:\n${show(A, a)}\n-- B:\n${show(B, b)}`);
for (const a of onlyA) rep.push(`== only in A #${a}:\n${show(A, a)}`);
for (const b of onlyB) rep.push(`== only in B #${b}:\n${show(B, b)}`);
console.log("statements", n, m, "aligned", pairs.length, "aligned but different", diff.length, "only A", onlyA.length, "only B", onlyB.length);
if (process.argv[4]) writeFileSync(process.argv[4], rep.join("\n\n") + "\n");

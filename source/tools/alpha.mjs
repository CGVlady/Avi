// are two sources the same program up to the names of their variables? (each name replaced by its binding)
import { readFileSync } from "node:fs"; import { createHash } from "node:crypto";
import { parse } from "@babel/parser"; import _traverse from "@babel/traverse";
const traverse = _traverse.default;
import _gen from "@babel/generator"; import * as t from "@babel/types";
const generate = _gen.default;
// SPLIT=1: one declarator per var/let/const statement and one expression per expression statement ("var a, b;" is "var a; var b;",
// "a, b;" is "a; b;") so how the minifier happened to group top-level statements does not count
const split = (code) => { const ast = parse(code, { sourceType: "module" });
  const list = (p) => p.parentPath && (p.parentPath.isProgram() || p.parentPath.isBlockStatement() || p.parentPath.isSwitchCase()) && p.listKey;
  traverse(ast, { exit(p) {
    if (p.isVariableDeclaration() && list(p) && p.node.declarations.length > 1) p.replaceWithMultiple(p.node.declarations.map((d) => t.variableDeclaration(p.node.kind, [d])));
    // "x => void e" is "x => { e; }" (both run e and give undefined): esbuild versions write it either way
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
// every other property of the node that is a plain value: the operator (+ or -, < or >=, === or !==), prefix or
// postfix ++, ?., async, generator, the kind of an inner declaration (var/let/const), static, computed, a directive.
// Left out: positions and formatting (start, end, loc, extra), the names and values pushed above, and "shorthand"
// ({a} is {a: a}). A false flag counts as an absent one.
const SKIP = new Set(["type", "start", "end", "loc", "range", "extra", "leadingComments", "trailingComments", "innerComments", "name", "value", "pattern", "flags", "shorthand"]);
const attrs = (x, out) => { for (const k in x) { if (SKIP.has(k)) continue; const v = x[k]; if (v !== undefined && v !== null && v !== false && typeof v !== "object") out.push(k + "=" + v); } };
function canon(file) {
  const code0 = readFileSync(file, "utf8");
  const code = process.env.SPLIT ? split(code0) : code0; const ast = parse(code, { sourceType: "module" }); const pos = [];
  const ids = new Map(); let n = 0; const out = [];
  traverse(ast, { enter(p) {
    const x = p.node; out.push(x.type); attrs(x, out); while (pos.length < out.length) pos.push(x.start);
    if (x.type === "Identifier" && (p.parentPath.isLabeledStatement({ label: x }) || p.parentPath.isBreakStatement() || p.parentPath.isContinueStatement())) out.push("L"); // a label, not a variable
    else if (x.type === "Identifier") {
      const isBindingRef = p.isReferencedIdentifier() || p.isBindingIdentifier() || (p.parentPath.isAssignmentExpression({ left: x }));
      const b = isBindingRef ? p.scope.getBinding(x.name) : null;
      if (b) { if (!ids.has(b)) ids.set(b, n++); out.push("B" + ids.get(b)); } else out.push("N:" + x.name);
    } else if (x.type === "StringLiteral" || x.type === "NumericLiteral" || x.type === "BooleanLiteral" || x.type === "DirectiveLiteral" || x.type === "BigIntLiteral") out.push(String(x.value));
    else if (x.type === "TemplateElement") out.push(x.value.cooked);
    else if (x.type === "RegExpLiteral") out.push("/" + x.pattern + "/" + x.flags);
    else if (x.type === "ObjectProperty" || x.type === "ObjectMethod" || x.type === "ClassMethod") out.push(x.computed ? "c" : "k", x.kind || "");
  } });
  while (pos.length < out.length) pos.push(pos[pos.length - 1]); out.pos = pos; out.code = code;
  return out;
}
const [a, b] = [canon(process.argv[2]), canon(process.argv[3])];
const h = (x) => createHash("sha1").update(x.join("\u0001")).digest("hex").slice(0, 12);
let i = 0; while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
if (i < a.length && process.env.SHOW) for (const x of [a, b]) console.log("----", x.code.slice(Math.max(0, x.pos[i] - 300), x.pos[i] + 300));
console.log("nodes", a.length, b.length, "same program:", a.length === b.length && i === a.length, h(a), h(b), i < a.length ? "first difference at " + i + ": " + a.slice(i - 6, i + 4).join(" ") + "  |  " + b.slice(i - 6, i + 4).join(" ") : "");

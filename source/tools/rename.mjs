// apply the names: every top-level binding of src/site.js renamed with its scope (babel), shorthand properties
// expanded first so no property name changes; section headers from the parts' summaries -> src/site.named.js
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { parse } from "@babel/parser"; import _traverse from "@babel/traverse"; import _gen from "@babel/generator"; import * as t from "@babel/types";
const traverse = _traverse.default, generate = _gen.default;
const src = readFileSync("src/site.js", "utf8");
const chunks = JSON.parse(readFileSync("names/chunks.json", "utf8"));
const fixed = JSON.parse(readFileSync("names/FIXED.json", "utf8"));
const want = new Map(), what = new Map(), summaries = [];
for (const c of chunks) { const f = `names/part-${c.part}.json`; if (!existsSync(f)) continue; const j = JSON.parse(readFileSync(f, "utf8"));
  summaries.push({ from: c.from, part: c.part, text: j.summary });
  for (const [m, v] of Object.entries(j.names || {})) { want.set(m, v.name); what.set(m, v.what); } }
for (const [m, n] of Object.entries(fixed)) want.set(m, n);
const RESERVED = new Set("break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof new return super switch this throw try typeof var void while with yield let static enum await implements package protected interface private public null true false undefined NaN Infinity arguments eval".split(" "));
const ast = parse(src, { sourceType: "module", attachComment: true });
// every name bound anywhere, and every free name (globals): a new name must be none of them
const taken = new Set(); let progScope;
traverse(ast, { Program(p) { progScope = p.scope; }, Scope(p) { for (const n of Object.keys(p.scope.bindings)) taken.add(n); }, Identifier(p) { if (p.isReferencedIdentifier() && !p.scope.hasBinding(p.node.name)) taken.add(p.node.name); } });
const used = new Set(), plan = [];
for (const [old, bind] of Object.entries(progScope.bindings)) {
  let n = want.get(old); if (!n) continue;
  if (!/^[A-Za-z_$][\w$]*$/.test(n) || RESERVED.has(n)) n = n.replace(/[^\w$]/g, "_");
  let k = n, i = 2; while ((taken.has(k) && k !== old) || used.has(k)) k = n + i++;
  used.add(k); plan.push([old, k]);
}
// expand shorthand properties so renaming a value never renames a key
traverse(ast, { "ObjectProperty"(p) { if (p.node.shorthand) { p.node.shorthand = false; p.node.key = t.identifier(p.node.key.name); } } });
for (const [old, n] of plan) { progScope.rename(old, n); }
// named class expressions keep the new name inside too
traverse(ast, { VariableDeclarator(p) { const i = p.node.init; if (p.parentPath.parentPath.isProgram() && i && i.type === "ClassExpression" && i.id && p.node.id.type === "Identifier" && i.id.name !== p.node.id.name) { if (!p.get("init").scope.hasOwnBinding(p.node.id.name)) p.get("init").scope.rename(i.id.name, p.node.id.name); } } });
// section headers
const body = ast.program.body;
for (const s of summaries) { const st = body.find((b) => b.loc && b.loc.start.line >= s.from); if (!st) continue;
  st.leadingComments = [{ type: "CommentBlock", value: `*\n * ${("PART " + s.part + ". " + s.text).split("\n").join("\n * ")}\n ` }, ...(st.leadingComments || [])]; }
writeFileSync("src/site.named.js", generate(ast, { comments: true, jsescOption: { minimal: true } }).code + "\n");
writeFileSync("names/applied.json", JSON.stringify(Object.fromEntries(plan.map(([o, n]) => [o, { name: n, what: what.get(o) || "" }])), null, 1));
console.log("renamed", plan.length, "of", Object.keys(progScope.bindings).length, "top-level bindings");

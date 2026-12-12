// the live beta program with the shared names put into our naming; dumps the beta-only statements and main-only ones (ours)
import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "@babel/parser"; import _traverse from "@babel/traverse"; import _gen from "@babel/generator"; import * as t from "@babel/types";
const traverse = _traverse.default, generate = _gen.default;
const { map, onlyB, onlyA } = JSON.parse(readFileSync("beta/b2ours.json", "utf8"));
const extra = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], "utf8")) : {};
const rename = (file, mapping, pick, outFile) => {
  const ast = parse(readFileSync(file, "utf8"), { sourceType: "script" });
  let body, scope; traverse(ast, { "ArrowFunctionExpression|FunctionExpression"(p) { if (p.parentPath.isCallExpression() && p.parentPath.parentPath.isExpressionStatement() && p.parentPath.parentPath.parentPath.isProgram()) { scope = p.scope; body = p.get("body.body"); p.stop(); } } });
  traverse(ast, { ObjectProperty(p) { if (p.node.shorthand) { p.node.shorthand = false; p.node.key = t.identifier(p.node.key.name); } } });
  console.log("top bindings", Object.keys(scope.bindings).length); const all = new Set(); traverse(ast, { Scope(p) { for (const k in p.scope.bindings) all.add(k); } });
  const targets = Object.values(mapping).filter((v) => v && !v.includes(".")); const coll = targets.filter((v) => all.has(v) && !mapping[v]);
  if (coll.length) console.log("COLLISIONS", coll.slice(0, 20));
  // vendor refs -> THREE.X (only inside the picked statements)
  for (const k of pick) body[k].traverse({ Identifier(p) { const v = Object.hasOwn(mapping, p.node.name) && mapping[p.node.name]; if (!v || typeof v !== "string" || !v.startsWith("THREE.")) return; const b = p.scope.getBinding(p.node.name); if (!b || b.scope !== scope) return; if (!p.isReferencedIdentifier()) return; p.replaceWith(t.memberExpression(t.identifier("THREE"), t.identifier(v.slice(6)))); p.skip(); } });
  // one pass: every identifier bound at the top scope with a mapped name gets the new name (warn on capture)
  let capt = 0; const ren = (p) => { const nm = p.node.name; if (!Object.hasOwn(mapping, nm)) return; if (!(p.isReferencedIdentifier() || p.isBindingIdentifier())) return; const to = mapping[nm]; if (!to || to.includes(".")) return; const b = p.scope.getBinding(nm); if (!b || b.scope !== scope) return; const c = p.scope.getBinding(to); if (c && c.scope !== scope) capt++; p.node.name = to; };
  traverse(ast, { Identifier: ren });
  console.log("captures", capt);
  // which top-level names do the picked statements still use unmapped (vendor internals)?
  const left = new Set(); for (const k of pick) body[k].traverse({ Identifier(p) { if (!p.isReferencedIdentifier()) return; const b = p.scope.getBinding(p.node.name); if (b && b.scope === scope && !Object.hasOwn(mapping, p.node.name) && !Object.values(mapping).includes(p.node.name)) left.add(p.node.name); } });
  writeFileSync(outFile, pick.map((k) => `// ---- #${k}\n` + generate(body[k].node, { jsescOption: { minimal: true } }).code).join("\n\n"));
  console.log(outFile, "statements", pick.length, "unmapped top-level refs:", [...left].join(" ") || "none");
};
rename("beta/app.js", { ...map, ...extra }, onlyB, "beta/only-beta.ours.js");
// main-only in our naming: applied names over main-live
const applied = JSON.parse(readFileSync("names/applied.json", "utf8")); const plan = JSON.parse(readFileSync("work/plan.json", "utf8"));
const mm = Object.fromEntries(Object.entries(applied).map(([k, v]) => [k, v.name])); for (const [k, l, o] of plan.used) mm[k] = l === "three" ? "THREE." + o : ({ ke: "gsap", Rc: "SplitText", oa: "CustomEase" }[k] || o);
rename("beta/main-live.js", mm, onlyA, "beta/only-main.ours.js");

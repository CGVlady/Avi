// take three.js and GSAP out of src/app.js: name the library bindings our code uses after their exports,
// drop the library code, import the libraries instead -> src/site.js (an ES module)
import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "@babel/parser"; import _traverse from "@babel/traverse"; import _gen from "@babel/generator";
import { P, decls, fp as fpNode } from "./fp.mjs";
const traverse = _traverse.default, generate = _gen.default;
const app = readFileSync("src/app.js", "utf8");
const match = JSON.parse(readFileSync("work/match.json", "utf8"));
// 1. one name per library declaration: walk both in order (the site's is a subsequence of the library's)
const libOf = new Map(), orig = new Map();
for (const lib of ["three", "gsap"]) {
  const ref = decls(P(readFileSync(`work/${lib}.ref.js`, "utf8"), true).body);
  let at = 0;
  for (const d of match.filter((m) => m.lib === lib)) {
    let k = ref.findIndex((r, i) => i >= at && r.fp === d.fp);
    if (k < 0) k = ref.findIndex((r) => r.fp === d.fp);
    libOf.set(d.name, lib); orig.set(d.name, ref[k].name); at = k + 1;
  }
}
// 2. the program and its top-level statements
const ast = parse(app, { sourceType: "script" });
let body; traverse(ast, { Program(p) { body = p.get("body").find((s) => s.isExpressionStatement() && s.get("expression").isCallExpression()).get("expression.callee.body.body"); p.stop(); } });
const declared = (st) => { const n = []; const s = st.node;
  if (s.type === "FunctionDeclaration" || s.type === "ClassDeclaration") n.push(s.id.name);
  if (s.type === "VariableDeclaration") for (const d of s.declarations) if (d.id.type === "Identifier") n.push(d.id.name);
  return n; };
// expression statements of the libraries, by fingerprint
const refExpr = {};
for (const lib of ["three", "gsap"]) { const b = P(readFileSync(`work/${lib}.ref.js`, "utf8"), true).body; refExpr[lib] = new Set(b.filter((x) => x.type === "ExpressionStatement").map((x) => fpNode(x))); }
const strong = (d) => d && d.lib && (d.code || 0) > 30;
const byName = new Map(match.map((m) => [m.name, m]));
let cls = body.map((st) => {
  const n = declared(st);
  if (!n.length) { if (st.node.type === "ExpressionStatement") { const f = fpNode(P(generate(st.node).code, false).body[0]); for (const lib of ["three", "gsap"]) if (refExpr[lib].has(f) && generate(st.node).code.length > 30) return lib; } return null; }
  const libs = new Set(); let weak = true;
  for (const x of n) { const m = byName.get(x); const len = generate(st.node).code.length; if (m && m.lib && len > 30 * n.length) { libs.add(m.lib); weak = false; } else if (!(m && m.lib)) { libs.add("ours"); weak = false; } }
  if (weak) return null;
  return libs.size === 1 ? [...libs][0] : (libs.has("ours") ? "ours" : [...libs][0]);
});
for (let i = 0; i < cls.length; i++) if (cls[i] === null) { let a = i - 1; while (a >= 0 && cls[a] === null) a--; let b = i + 1; while (b < cls.length && cls[b] === null) b++;
  const A = a >= 0 ? cls[a] : "ours", B = b < cls.length ? cls[b] : "ours"; cls[i] = A === B ? A : "?" + A + "|" + B; }
// undecided between two sides: all of its names in one library -> that library, else ours
cls = cls.map((c, i) => { if (!c.startsWith("?")) return c; const [A, B] = c.slice(1).split("|"); const n = declared(body[i]); const libs = new Set(n.map((x) => byName.get(x)?.lib || "ours")); const X = [...libs][0]; return n.length && libs.size === 1 && X !== "ours" && (A === X || B === X) ? X : "ours"; });
// the CustomEase module's head and tail (its paths and the class itself) sit right after GSAP core
{ const g = cls.map((c, i) => c === "gsap" ? i : -1).filter((i) => i >= 0); const last = g[g.length - 1];
  for (let i = last + 1; i < cls.length; i++) { const code = generate(body[i].node).code; if (/^(var Li,|oa\.version|oa\.headless|N_\(\) && Li\.registerPlugin)/.test(code)) cls[i] = "gsap"; else if (i > last + 4) break; }
  for (let i = g[0]; i < last; i++) if (cls[i] !== "gsap") cls[i] = "gsap"; }
// library names are only those declared in library statements
libOf.clear(); body.forEach((st, i) => { if (cls[i] === "three" || cls[i] === "gsap") for (const x of declared(st)) if (orig.has(x)) libOf.set(x, cls[i]); });
const mixed = 0, unsure = cls.map((c, i) => c.startsWith("?") ? i : -1).filter((i) => i >= 0);
console.log("statements", body.length, "ours", cls.filter((c) => c === "ours").length, "three", cls.filter((c) => c === "three").length, "gsap", cls.filter((c) => c === "gsap").length, "mixed", mixed, "unsure", unsure.length);
for (const i of unsure.slice(0, 8)) console.log("  unsure", cls[i], generate(body[i].node).code.slice(0, 140).replace(/\n/g, " "));
// 3. library bindings our code uses
const used = new Map();
body.forEach((st, i) => { if (cls[i] !== "ours") return; st.traverse({ Identifier(p) { if (!p.isReferencedIdentifier()) return; const b = p.scope.getBinding(p.node.name); if (!b) return; const top = b.scope.path.isArrowFunctionExpression() && b.scope.path.parentPath.isCallExpression(); if (top && libOf.has(p.node.name)) used.set(p.node.name, libOf.get(p.node.name)); } }); });
const three = await import("three"), gsapAll = { ...(await import("gsap")), ...(await import("gsap/CustomEase")), ...(await import("gsap/SplitText")) };
const notExported = [...used].filter(([m, lib]) => !((lib === "three" ? three : gsapAll)[orig.get(m)] !== undefined));
console.log("library names used by our code", used.size, "not exported:", notExported.map(([m]) => m + "=" + orig.get(m)).join(" ") || "none");
writeFileSync("work/plan.json", JSON.stringify({ cls, used: [...used].map(([m, lib]) => [m, lib, orig.get(m)]) }));
// diagnostics: our statements that use library internals
const internals = new Set(notExported.map(([m]) => m));
body.forEach((st, i) => { if (cls[i] !== "ours") return; let hit = []; st.traverse({ Identifier(p) { if (internals.has(p.node.name) && p.isReferencedIdentifier()) { const b = p.scope.getBinding(p.node.name); if (b && b.scope.path.isArrowFunctionExpression()) hit.push(p.node.name); } } });
  if (hit.length) console.log("#" + i, "line", st.node.loc.start.line, [...new Set(hit)].join(","), "|", generate(st.node).code.slice(0, 150).replace(/\n/g, " ")); });
const idx = (c) => cls.map((x, i) => x === c ? i : -1).filter((i) => i >= 0);
for (const lib of ["three", "gsap"]) { const ix = idx(lib); console.log(lib, "statements", ix[0], "..", ix[ix.length - 1], "lines", body[ix[0]].node.loc.start.line, "..", body[ix[ix.length - 1]].node.loc.end.line); }
// 4. write src/site.js: our statements only, library names as THREE.X / gsap / CustomEase / SplitText
import * as t from "@babel/types";
const fixed = { ke: "gsap", Rc: "SplitText", oa: "CustomEase" };
const usedMap = new Map([...used].map(([m, lib]) => [m, { lib, name: fixed[m] || orig.get(m) }]));
body.forEach((st, i) => { if (cls[i] !== "ours") return; st.traverse({ Identifier(p) {
  const u = usedMap.get(p.node.name); if (!u) return; const b = p.scope.getBinding(p.node.name); if (!b || !(b.scope.path.isArrowFunctionExpression() && b.scope.path.parentPath.isCallExpression())) return;
  if (!(p.isReferencedIdentifier() || p.parentPath.isAssignmentExpression({ left: p.node }))) return;
  p.replaceWith(u.lib === "three" ? t.memberExpression(t.identifier("THREE"), t.identifier(u.name)) : t.identifier(u.name)); p.skip(); } }); });
const ours = body.filter((_, i) => cls[i] === "ours").map((st) => st.node);
const gs = [...new Set([...usedMap.values()].filter((u) => u.lib === "gsap").map((u) => u.name))];
const head = `// VLADYONE portfolio — the site's program, restored from the round-118 build (see source/README.md)\nimport * as THREE from "three";\nimport { gsap } from "gsap";\nimport { CustomEase } from "gsap/CustomEase";\nimport { SplitText } from "gsap/SplitText";\n\n`;
const code = generate(t.program(ours), { retainLines: false, comments: true, jsescOption: { minimal: true } }).code;
writeFileSync("src/site.js", head + code + "\n");
console.log("site.js written; gsap names", gs.join(","), "statements", ours.length);

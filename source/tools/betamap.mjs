// beta (live) top-level names -> our source names, through the statements beta shares with live main
import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "acorn"; import { fp } from "./fp.mjs";
const body = (file) => parse(readFileSync(file, "utf8"), { ecmaVersion: "latest", sourceType: "script" }).body.find((s) => s.type === "ExpressionStatement" && s.expression.type === "CallExpression").expression.callee.body.body;
const declared = (s) => { const n = [];
  if ((s.type === "FunctionDeclaration" || s.type === "ClassDeclaration") && s.id) n.push(s.id.name);
  if (s.type === "VariableDeclaration") for (const d of s.declarations) { const walk = (p) => { if (!p) return; if (p.type === "Identifier") n.push(p.name); else if (p.type === "ObjectPattern") p.properties.forEach((q) => walk(q.value || q.argument)); else if (p.type === "ArrayPattern") p.elements.forEach(walk); else if (p.type === "AssignmentPattern") walk(p.left); else if (p.type === "RestElement") walk(p.argument); }; walk(d.id); }
  return n; };
const A = body("beta/main-live.js").map((s) => ({ s, fp: fp(s), names: declared(s) })), B = body("beta/app.js").map((s) => ({ s, fp: fp(s), names: declared(s) }));
const n = A.length, m = B.length, dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i].fp === B[j].fp ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
let i = 0, j = 0; const pairs = [], onlyA = [], onlyB = [];
while (i < n && j < m) { if (A[i].fp === B[j].fp) pairs.push([i++, j++]); else if (dp[i + 1][j] >= dp[i][j + 1]) onlyA.push(i++); else onlyB.push(j++); }
while (i < n) onlyA.push(i++); while (j < m) onlyB.push(j++);
const b2m = new Map(); let clash = 0;
for (const [a, b] of pairs) { const x = A[a].names, y = B[b].names; if (x.length !== y.length) { clash++; continue; } y.forEach((nm, k) => { if (b2m.has(nm) && b2m.get(nm) !== x[k]) clash++; b2m.set(nm, x[k]); }); }
// main-live name -> ours
const applied = JSON.parse(readFileSync("names/applied.json", "utf8")), plan = JSON.parse(readFileSync("work/plan.json", "utf8"));
const fixed = { ke: "gsap", Rc: "SplitText", oa: "CustomEase" }; const lib = new Map(plan.used.map(([mm, l, o]) => [mm, l === "three" ? "THREE." + o : (fixed[mm] || o)]));
const out = {}; let ours = 0, vend = 0, none = 0; const noneList = [];
for (const [bn, mn] of b2m) { if (applied[mn]) { out[bn] = applied[mn].name; ours++; } else if (lib.has(mn)) { out[bn] = lib.get(mn); vend++; } else if (fixed[mn]) { out[bn] = fixed[mn]; vend++; } else { out[bn] = null; none++; noneList.push(bn + "=" + mn); } }
// main-live top-level names of our statements that applied.json lacks (sanity)
console.log("pairs", pairs.length, "onlyMain", onlyA.length, "onlyBeta", onlyB.length, "names", b2m.size, "clash", clash, "-> ours", ours, "vendor", vend, "unnamed (vendor internals)", none);
// names declared only in beta-only statements, and their refs
const betaOnlyNames = onlyB.flatMap((k) => B[k].names), mainOnlyNames = onlyA.flatMap((k) => A[k].names);
console.log("beta-only decl names", betaOnlyNames.join(" "));
console.log("main-only decl names", mainOnlyNames.join(" "), "->", mainOnlyNames.map((x) => applied[x]?.name || lib.get(x) || "?").join(" "));
writeFileSync("beta/b2ours.json", JSON.stringify({ map: out, onlyB, onlyA, betaOnlyNames, mainOnlyNames }, null, 0));

// the live program with its statements in the order our single-file build emits them: three.js, GSAP, then ours
// (the live build ran a few of our modules before three.js and between three.js and GSAP; see README)
import { readFileSync, writeFileSync } from "node:fs"; import { parse } from "acorn"; import { fp } from "./fp.mjs";
const [, , liveFile, outFile] = process.argv;
const body = (code) => parse(code, { ecmaVersion: "latest", sourceType: "script" }).body.find((s) => s.type === "ExpressionStatement" && s.expression.type === "CallExpression").expression.callee.body.body;
const appTxt = readFileSync("src/app.js", "utf8"), live = readFileSync(liveFile, "utf8");
const A = body(appTxt), L = body(live), cls = JSON.parse(readFileSync("work/plan.json", "utf8")).cls;
const fa = A.map(fp), fl = L.map(fp), n = A.length, m = L.length, dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = fa[i] === fl[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
const lc = new Array(m).fill(null); let i = 0, j = 0;
while (i < n && j < m) { if (fa[i] === fl[j]) lc[j++] = cls[i++]; else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
// unmatched live statements take the class of their neighbours (vendor code is never patched)
for (let k = 0; k < m; k++) if (lc[k] === null) { let a = k - 1; while (a >= 0 && lc[a] === null) a--; let b = k + 1; while (b < m && lc[b] === null) b++; lc[k] = a >= 0 && b < m && lc[a] === lc[b] ? lc[a] : "ours"; }
const text = (s) => { const t = live.slice(s.start, s.end); return /Declaration$/.test(s.type) && s.type !== "VariableDeclaration" || t.endsWith(";") ? t : t + ";"; };
const pick = (c) => L.map((s, k) => (lc[k] === c ? text(s) : null)).filter((x) => x !== null);
const runs = []; for (let k = 0; k < m; k++) if (!runs.length || runs[runs.length - 1][0] !== lc[k]) runs.push([lc[k], k, k]); else runs[runs.length - 1][2] = k;
console.log("live statements", m, "runs", runs.map(([c, a, b]) => `${c} ${a}-${b}`).join(", "));
// EARLY=1: our first run (src/early.js) stays ahead of the libraries, as the build now emits it
const first = runs[0][0] === "ours" ? runs[0][2] : -1, early = process.env.EARLY ? L.slice(0, first + 1).map(text) : [];
const oursRest = L.map((s, k) => (lc[k] === "ours" && !(process.env.EARLY && k <= first) ? text(s) : null)).filter((x) => x !== null);
writeFileSync(outFile, '"use strict";(()=>{' + [...early, ...pick("three"), ...pick("gsap"), ...oursRest].join("\n") + "})();");

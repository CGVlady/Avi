import { readFileSync } from "node:fs"; import { parse } from "acorn"; import { fp } from "./fp.mjs";
const txt = (f) => readFileSync(f, "utf8");
const body = (f) => parse(txt(f), { ecmaVersion: "latest", sourceType: "script" }).body.find((s) => s.type === "ExpressionStatement" && s.expression.type === "CallExpression").expression.callee.body.body;
const A = body("beta/main-live.js"), B = body("beta/app.js"), fa = A.map(fp), fb = B.map(fp), ta = txt("beta/main-live.js");
const n = A.length, m = B.length, dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = fa[i] === fb[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
let i = 0, j = 0; const b2a = new Map();
while (i < n && j < m) { if (fa[i] === fb[j]) b2a.set(j++, i++); else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
const applied = JSON.parse(txt("names/applied.json"));
const ours = (s) => s.replace(/[A-Za-z_$][\w$]*/g, (w) => applied[w]?.name || w);
for (const k of JSON.parse(txt("beta/b2ours.json")).onlyB) { let p = k - 1; while (p >= 0 && !b2a.has(p)) p--; const a = b2a.get(p);
  console.log(`beta #${k} after main #${a}:`, ours(ta.slice(A[a].start, A[a].start + 110)).replace(/\s+/g, " ")); }

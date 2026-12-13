// every literal of two programs (strings, template parts, numbers, regexes; shaders are strings), as multisets
import { readFileSync } from "node:fs";
import * as acorn from "acorn";
const lits = (f) => { const m = new Map();
  for (const t of acorn.tokenizer(readFileSync(f, "utf8"), { ecmaVersion: "latest" })) {
    const k = t.type.label; let v;
    if (k === "string" || k === "template") v = "s:" + t.value; else if (k === "num") v = "n:" + Number(t.value); else if (k === "regexp") v = "r:/" + t.value.pattern + "/" + t.value.flags; else continue;
    m.set(v, (m.get(v) || 0) + 1); } return m; };
const [A, B] = [lits(process.argv[2]), lits(process.argv[3])];
const show = (v) => JSON.stringify(v.length > 90 ? v.slice(0, 90) + "…" : v);
let n = 0, chars = 0, glsl = 0;
for (const [v, c] of A) { chars += v.length * c; if (/gl_FragColor|gl_Position|void main/.test(v)) glsl++; }
console.log("distinct literals", A.size, B.size, "| GLSL-bearing", glsl, "| total literal chars", chars);
for (const [v, c] of A) if (B.get(v) !== c) { n++; console.log("A", c, "B", B.get(v) || 0, show(v)); }
for (const [v, c] of B) if (!A.has(v)) { n++; console.log("A 0 B", c, show(v)); }
console.log("differences", n);

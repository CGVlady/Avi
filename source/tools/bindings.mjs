// top-level bindings of src/site.js with their lines, and 8 chunks on statement boundaries
import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "@babel/parser";
const src = readFileSync("src/site.js", "utf8");
const ast = parse(src, { sourceType: "module" });
const out = [];
for (const st of ast.program.body) {
  const names = [];
  if (st.type === "FunctionDeclaration" || st.type === "ClassDeclaration") names.push(st.id.name);
  if (st.type === "VariableDeclaration") for (const d of st.declarations) if (d.id.type === "Identifier") names.push(d.id.name);
  out.push({ line: st.loc.start.line, end: st.loc.end.line, names });
}
const total = src.split("\n").length, per = Math.ceil(total / 8), chunks = [];
let start = 1;
for (let k = 1; k <= 8; k++) {
  const target = k * per; let endLine = total;
  if (k < 8) { const st = out.find((s) => s.end >= target); endLine = st ? st.end : total; }
  const names = out.filter((s) => s.line >= start && s.line <= endLine).flatMap((s) => s.names);
  chunks.push({ part: k, from: start, to: endLine, names });
  start = endLine + 1; if (start > total) break;
}
writeFileSync("names/chunks.json", JSON.stringify(chunks, null, 1));
console.log("lines", total, "top-level names", out.flatMap((s) => s.names).length);
for (const c of chunks) console.log("part", c.part, c.from, "-", c.to, "names", c.names.length);

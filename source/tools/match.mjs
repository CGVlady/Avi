// match the site's top-level declarations against the libraries' own, by fingerprint
import { readFileSync, writeFileSync } from "node:fs";
import { P, decls } from "./fp.mjs";
const app = readFileSync("src/app.js", "utf8");
const prog = P(app, false);
const body = prog.body[1].expression.callee.body.body;
const ours = decls(body);
const lineOf = (pos) => app.slice(0, pos).split("\n").length;
const refs = {};
for (const lib of ["three", "gsap"]) {
  const r = decls(P(readFileSync(`work/${lib}.ref.js`, "utf8"), true).body);
  const m = new Map(); for (const d of r) { if (!m.has(d.fp)) m.set(d.fp, []); m.get(d.fp).push(d.name); }
  refs[lib] = m;
}
const out = ours.map((d) => {
  const t = refs.three.get(d.fp), g = refs.gsap.get(d.fp);
  return { ...d, line: lineOf(d.start), lib: t ? "three" : g ? "gsap" : "", names: t || g || [] };
});
writeFileSync("work/match.json", JSON.stringify(out));
const by = (f) => out.filter(f).length;
console.log("declarations", out.length, "three", by((d) => d.lib === "three"), "gsap", by((d) => d.lib === "gsap"), "unmatched", by((d) => !d.lib));
// unmatched inside library ranges
const um = out.filter((d) => !d.lib);
const inThree = um.filter((d) => d.line >= 285 && d.line <= 21082), inG = um.filter((d) => d.line >= 25312 && d.line <= 29760);
console.log("unmatched in three range", inThree.length, inThree.slice(0, 12).map((d) => d.name + "@" + d.line).join(" "));
console.log("unmatched in gsap range", inG.length, inG.slice(0, 12).map((d) => d.name + "@" + d.line).join(" "));
const ambiguous = out.filter((d) => d.names.length > 1);
console.log("ambiguous", ambiguous.length, ambiguous.slice(0, 6).map((d) => d.name + "=" + d.names.join("|")).join(" "));

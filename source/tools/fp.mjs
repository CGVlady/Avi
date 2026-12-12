// fingerprints of top-level declarations: the AST without identifier names
import { parse } from "acorn"; import { createHash } from "node:crypto";
export function fp(node) {
  const out = [];
  (function walk(n, parentKey) {
    if (!n || typeof n.type !== "string") return;
    out.push(n.type);
    if (n.type === "Literal") out.push(n.regex ? "/" + n.regex.pattern + "/" + n.regex.flags : JSON.stringify(n.value ?? n.raw));
    if (n.type === "TemplateElement") out.push(JSON.stringify(n.value.cooked));
    if (n.type === "MemberExpression" && !n.computed && n.property.type === "Identifier") { walk(n.object); out.push("." + n.property.name); return; }
    if ((n.type === "Property" || n.type === "MethodDefinition" || n.type === "PropertyDefinition") && !n.computed && n.key.type === "Identifier") { out.push("#" + n.key.name); walk(n.value); return; }
    for (const k of Object.keys(n)) { if (k === "type" || k === "start" || k === "end" || k === "loc" || k === "range" || k === "raw") continue; const v = n[k]; if (Array.isArray(v)) v.forEach((c) => walk(c)); else if (v && typeof v.type === "string") walk(v); }
  })(node);
  return createHash("sha1").update(out.join(" ")).digest("hex").slice(0, 16);
}
export function decls(body) {
  const r = [];
  for (const st of body) {
    if (st.type === "FunctionDeclaration") r.push({ name: st.id.name, fp: fp({ ...st, id: null }), start: st.start, kind: "function" });
    else if (st.type === "ClassDeclaration") r.push({ name: st.id.name, fp: fp({ ...st, id: null }), start: st.start, kind: "class" });
    else if (st.type === "VariableDeclaration") for (const d of st.declarations) if (d.id.type === "Identifier") r.push({ name: d.id.name, fp: d.init ? fp(d.init) : "noinit", start: d.start, kind: "var" });
    else if (st.type === "ExportNamedDeclaration" && st.declaration) r.push(...decls([st.declaration]));
  }
  return r;
}
export const P = (src, module) => parse(src, { ecmaVersion: "latest", sourceType: module ? "module" : "script" });

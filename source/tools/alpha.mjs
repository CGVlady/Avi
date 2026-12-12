// are two sources the same program up to the names of their variables? (each name replaced by its binding)
import { readFileSync } from "node:fs"; import { createHash } from "node:crypto";
import { parse } from "@babel/parser"; import _traverse from "@babel/traverse";
const traverse = _traverse.default;
function canon(file) {
  const ast = parse(readFileSync(file, "utf8"), { sourceType: "module" });
  const ids = new Map(); let n = 0; const out = [];
  traverse(ast, { enter(p) {
    const x = p.node; out.push(x.type);
    if (x.type === "Identifier") {
      const isBindingRef = p.isReferencedIdentifier() || p.isBindingIdentifier() || (p.parentPath.isAssignmentExpression({ left: x }));
      const b = isBindingRef ? p.scope.getBinding(x.name) : null;
      if (b) { if (!ids.has(b)) ids.set(b, n++); out.push("B" + ids.get(b)); } else out.push("N:" + x.name);
    } else if (x.type === "StringLiteral" || x.type === "NumericLiteral" || x.type === "BooleanLiteral") out.push(String(x.value));
    else if (x.type === "TemplateElement") out.push(x.value.cooked);
    else if (x.type === "RegExpLiteral") out.push("/" + x.pattern + "/" + x.flags);
    else if (x.type === "ObjectProperty" || x.type === "ObjectMethod" || x.type === "ClassMethod") out.push(x.computed ? "c" : "k", x.kind || "");
  } });
  return out;
}
const [a, b] = [canon(process.argv[2]), canon(process.argv[3])];
const h = (x) => createHash("sha1").update(x.join("\u0001")).digest("hex").slice(0, 12);
let i = 0; while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
console.log("nodes", a.length, b.length, "same program:", a.length === b.length && i === a.length, h(a), h(b), i < a.length ? "first difference at " + i + ": " + a.slice(i - 6, i + 4).join(" ") + "  |  " + b.slice(i - 6, i + 4).join(" ") : "");

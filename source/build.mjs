// Rebuild the site page from the restored sources: page.html + head.js + style.css + app.js
// CONTACT_EMAIL (environment) fills the contact address; without it a placeholder stays.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { transformSync, buildSync } from "esbuild";
const src = (f) => readFileSync(new URL(`./src/${f}`, import.meta.url), "utf8");
const js = (code) => transformSync(code, { minify: true, target: "es2020", charset: "utf8", legalComments: "none" }).code.trim();
const css = transformSync(src("style.css"), { loader: "css", minify: true }).code.trim();
// the program: src/site.js with three.js and GSAP from npm (or the one-file src/app.js with APP=app.js)
// src/parts/*.js are one program in one scope, joined in the order of src/parts/ORDER, then bundled with the libraries
const joined = () => src("parts/ORDER").split("\n").filter(Boolean).map((f) => src(`parts/${f}`)).join("");
const app = () => process.env.APP === "app.js" ? js(src("app.js")) : buildSync({ stdin: { contents: joined(), resolveDir: new URL("./src/", import.meta.url).pathname, sourcefile: "site.js" }, bundle: true, format: "iife", minify: true, target: "es2020", charset: "utf8", legalComments: "none", write: false, logLevel: "warning" }).outputFiles[0].text.trim();
let page = src("page.html")
  .replace("<script>/*HEAD*/</script>", () => `<script>${js(src("head.js"))}</script>`)
  .replace("<style>/*STYLE*/</style>", () => `<style>${css}</style>`)
  // (round 118) GitHub only: films keep up with the connection (src/abr.js, does nothing on other hosts)
  .replace("<script>/*APP*/</script>", () => `<script>\n${src("abr.js")}</script>\n<script>${app()}</script>`);
if (process.env.CONTACT_EMAIL) page = page.split("__CONTACT_EMAIL__").join(process.env.CONTACT_EMAIL);
mkdirSync(new URL("./dist/", import.meta.url), { recursive: true });
writeFileSync(new URL("./dist/index.html", import.meta.url), page);
console.log("dist/index.html", page.length, "bytes");

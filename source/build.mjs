// Rebuild the site page from the restored sources: page.html + head.js + style.css + app.js
// CONTACT_EMAIL (environment) fills the contact address; without it a placeholder stays.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { transformSync, buildSync } from "esbuild";
import { execSync } from "node:child_process";
// BETA=1 builds the beta (the visit report, the frame probe, the BETA toolbar, ?qa hooks); without it they are left out entirely
const BETA = !!process.env.BETA;
const label = () => { try { return "beta " + execSync("git describe --always --dirty", { cwd: new URL("./", import.meta.url).pathname, encoding: "utf8" }).trim(); } catch { return "beta"; } };
const define = { __BETA__: String(BETA), __BUILD__: JSON.stringify(process.env.BUILD_LABEL || (BETA ? label() : "")) };
const src = (f) => readFileSync(new URL(`./src/${f}`, import.meta.url), "utf8");
const js = (code) => transformSync(code, { minify: true, target: "es2020", charset: "utf8", legalComments: "none" }).code.trim();
const css = transformSync(src("style.css"), { loader: "css", minify: true }).code.trim();
// the program: src/site.js with three.js and GSAP from npm (or the one-file src/app.js with APP=app.js)
// strict mode as the live page ("use strict" before the bundle: esbuild drops it when it turns the modules into one function)
// src/parts/*.js are one program in one scope, joined in the order of src/parts/ORDER, then bundled with the libraries
const joined = () => src("parts/ORDER").split("\n").filter(Boolean).map((f) => src(`parts/${f}`)).join("");
const app = () => process.env.APP === "app.js" ? js(src("app.js")) : buildSync({ stdin: { contents: joined(), resolveDir: new URL("./src/", import.meta.url).pathname, sourcefile: "site.js" }, bundle: true, format: "iife", minify: true, target: "es2020", charset: "utf8", legalComments: "none", define, banner: { js: '"use strict";' }, write: false, logLevel: "warning" }).outputFiles[0].text.trim().replace(/^"use strict";\n/, "\"use strict\";");
// each inline script and the style sit between line breaks, as on the live page: "<script>\n" … "\n\n</script>"
const wrap = (tag, code) => `<${tag}>\n${code}\n\n</${tag}>`;
let page = src("page.html")
  .replace("<script>/*HEAD*/</script>", () => wrap("script", js(src("head.js"))))
  .replace("<style>/*STYLE*/</style>", () => wrap("style", css))
  // (round 118) GitHub only: films keep up with the connection (src/abr.js, does nothing on other hosts)
  .replace("<script>/*APP*/</script>", () => `<script>\n${src("abr.js")}</script>\n${wrap("script", app())}`);
// the beta page on GitHub (/Avi/beta/): the page's own content inside the artifact-style shell of src/page-beta.html
if (BETA) page = src("page-beta.html").replace("<!--PAGE-->", () => page.slice(page.indexOf("<title>"), page.lastIndexOf("</body>")).replace("<title>VLADYONE Studio</title>", "<title>VLADYONE Beta</title>").replace("</head>\n<body>\n", ""));
if (process.env.CONTACT_EMAIL) page = page.split("__CONTACT_EMAIL__").join(process.env.CONTACT_EMAIL);
const out = BETA ? "dist-beta/" : "dist/";
mkdirSync(new URL(`./${out}`, import.meta.url), { recursive: true });
writeFileSync(new URL(`./${out}index.html`, import.meta.url), page);
console.log(`${out}index.html`, page.length, "bytes");

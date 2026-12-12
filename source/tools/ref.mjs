// reference bundles of the libraries with their own names (syntax minified as the site's build, names kept)
import { buildSync } from "esbuild";
const opt = { bundle: true, format: "esm", write: true, minifySyntax: true, minifyWhitespace: false, target: "es2020", logLevel: "error" };
buildSync({ ...opt, stdin: { contents: 'export * from "three";', resolveDir: process.cwd() }, outfile: "work/three.ref.js" });
buildSync({ ...opt, stdin: { contents: 'export * from "gsap"; export * from "gsap/CustomEase"; export * from "gsap/SplitText";', resolveDir: process.cwd() }, outfile: "work/gsap.ref.js" });
console.log("refs written");

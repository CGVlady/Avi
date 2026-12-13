// Test copies for GitHub Pages, built from source: <repo>/test/ (main) and <repo>/test/beta/ (beta).
//   node build.mjs && BETA=1 BUILD_LABEL="beta source <commit>" node build.mjs
//   node tools/publish-test.mjs <live index.html> <repo root>
// Each copy is the built page byte for byte, plus only:
//   - <base href="/Avi/"> on the main copy, so its relative asset paths (photos/, videos/, music/) reach the
//     site's files from /Avi/test/ (the beta shell already has it);
//   - <meta name="robots" content="noindex"> on both, so search engines keep showing the live site only;
//   - the contact address in place of __CONTACT_EMAIL__, read from the live page at run time.
// The address is never stored in this file and never printed. The script checks that undoing these
// three changes gives the built page back exactly.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const [live, repo] = process.argv.slice(2);
if (!live || !repo) throw new Error("usage: node tools/publish-test.mjs <live index.html> <repo root>");
const root = new URL("../", import.meta.url).pathname;
const HOLE = "__CONTACT_EMAIL__";
const BASE = '<base href="/Avi/">';
const ROBOTS = '<meta name="robots" content="noindex">';

const found = [...new Set(readFileSync(live, "utf8").match(/[A-Za-z0-9._%+-]+@gmail\.com/g) || [])];
if (found.length !== 1) throw new Error(`expected one contact address in the live page, found ${found.length}`);
const mail = found[0];
const count = (s, t) => s.split(t).length - 1;
const uses = count(readFileSync(live, "utf8"), mail); // as many places as on the live page (2: the text and the mailto link)

const make = (built, head, insert) => {
  if (count(built, HOLE) !== uses) throw new Error(`expected ${uses} × ${HOLE} in the build, found ${count(built, HOLE)}`);
  if (count(built, mail) !== 0) throw new Error("the build already holds the address");
  if (count(built, head) !== 1) throw new Error(`head anchor not found once: ${head}`);
  const page = built.replace(head, () => head + insert).split(HOLE).join(mail);
  // undo and compare
  const back = page.split(mail).join(HOLE).replace(head + insert, () => head);
  if (back !== built) throw new Error("undoing the changes does not give the build back");
  if (count(page, HOLE) || count(page, mail) !== uses) throw new Error("address not filled in every place");
  return page;
};

const out = [
  ["test/index.html", make(readFileSync(root + "dist/index.html", "utf8"), "<head>\n", `${BASE}\n${ROBOTS}\n`)],
  ["test/beta/index.html", make(readFileSync(root + "dist-beta/index.html", "utf8"), BASE, ROBOTS)],
];
for (const [path, page] of out) {
  mkdirSync(repo + "/" + path.replace(/[^/]+$/, ""), { recursive: true });
  writeFileSync(repo + "/" + path, page);
  console.log(path, Buffer.byteLength(page), "bytes, ok");
}

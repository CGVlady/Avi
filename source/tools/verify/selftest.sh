#!/usr/bin/env bash
# Do the code checks catch a difference? Each case spoils a copy of the published test page in one small place and
# runs static.sh on it; the case passes when static.sh reports a FAIL other than the rebuild check (step 0).
# usage: bash selftest.sh <work dir> [repo root]
set -uo pipefail
W=$(realpath -m "$1"); R=$(realpath "${2:-$(dirname "$0")/../../..}"); HERE=$(dirname "$(realpath "$0")")
redact() { node -e 'const fs=require("fs");const s=fs.readFileSync(process.argv[1],"utf8");fs.writeFileSync(process.argv[2],s.replace(/[A-Za-z0-9._%+-]{1,64}@gmail\.com/g,"__CONTACT_EMAIL__"))' "$1" "$2"; }
# name | what is spoiled (a JavaScript expression on the page text s)
cases=(
  'one number in a shader|s.replace("gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );", "gl_FragColor = vec4( 1.0, 0.0, 0.0, 0.999 );")'
  'one operator in the program|s.replace("e.length>0", "e.length>=0")'
  'one string in the program|s.replace("pic retry", "pic retrY")'
  'one CSS value|s.replace("--bg: #050505", "--bg: #050506")'
  'one word of markup|s.replace("NEWSLETTER", "NEWSLETTEr")'
  'strict mode removed from the program|s.replace(/(<script>\n?)"use strict";(\(\(\)=>\{function)/, "$1$2")'
  'head script: one property|s.replace("dataset.look=", "dataset.Look=")'
  'contact address moved|s.replace("href:\"mailto:", "href:\"mail:")'
  'equality flipped (!== to ===)|s.replace("!==", "===")'
  'optional call made plain (?. to .)|s.replace("?.note(", ".note(")'
  'prefix ++ made postfix (same effect here, but a change)|s.replace(";++x){let R=w[x]", ";x++){let R=w[x]")'
  'let made var inside a loop|s.replace("for(let v of[\"texSubImage2D\"", "for(var v of[\"texSubImage2D\"")'
  'unsigned shift made signed (>>> to >>)|s.replace(">>>", ">>")'
  'line break removed after <style>|s.replace("<style>\n:root{--bg", "<style>:root{--bg")'
  'line breaks removed before the last </script>|s.replace(/\n\n<\/script>\n<\/body>/, "</script>\n</body>")'
  'two function declarations swapped (no effect on behaviour, but a change)|SWAP'
)
export ACORN="$R/source/node_modules/acorn"
pass=0; total=0
for c in "${cases[@]}"; do
  name=${c%%|*}; expr=${c#*|}; total=$((total + 1)); F="$W/selftest/case$total"
  rm -rf "$F"; mkdir -p "$F/repo/test/beta" "$F/repo/beta" "$F/roots/live/Avi/beta" "$F/roots/test/Avi/beta"
  cp "$R/index.html" "$F/repo/"; cp "$R/beta/index.html" "$F/repo/beta/"; cp "$R/test/beta/index.html" "$F/repo/test/beta/"
  ln -s "$R/source" "$F/repo/source"
  node -e '
    const fs = require("fs"); const [src, dst, expr] = process.argv.slice(1); const s = fs.readFileSync(src, "utf8");
    let t;
    if (expr === "SWAP") { // two adjacent top-level statements of our program (function declarations), swapped
      const { parse } = require(process.env.ACORN); const i0 = s.lastIndexOf("<script>"), j0 = s.indexOf("</script>", i0);
      const js = s.slice(i0 + 8, j0); const body = parse(js, { ecmaVersion: "latest" }).body.find((x) => x.type === "ExpressionStatement" && x.expression.type === "CallExpression").expression.callee.body.body;
      let k = body.length - 200; while (!(body[k].type === "FunctionDeclaration" && body[k + 1].type === "FunctionDeclaration")) k++;
      const a = body[k], b = body[k + 1];
      const js2 = js.slice(0, a.start) + js.slice(b.start, b.end) + js.slice(a.end, b.start) + js.slice(a.start, a.end) + js.slice(b.end);
      t = s.slice(0, i0 + 8) + js2 + s.slice(j0);
    } else t = eval(expr);
    if (t === s) { console.error("  (case did not change the page)"); process.exit(3); }
    fs.writeFileSync(dst, t);' "$R/test/index.html" "$F/repo/test/index.html" "$expr"
  if [ $? -eq 3 ]; then printf '  ????  %-40s the spoiler found nothing to change\n' "$name"; continue; fi
  redact "$F/repo/index.html" "$F/roots/live/Avi/index.html"; redact "$F/repo/beta/index.html" "$F/roots/live/Avi/beta/index.html"
  redact "$F/repo/test/index.html" "$F/roots/test/Avi/index.html"; redact "$F/repo/test/beta/index.html" "$F/roots/test/Avi/beta/index.html"
  bash "$HERE/static.sh" "$F" "$F/repo" > "$F/static.txt" 2>&1
  caught=$(grep '  FAIL' "$F/static.txt" | grep -v 'source → build' | sed 's/^  FAIL  //' | cut -c1-90 | paste -sd ';' -)
  if [ -n "$caught" ]; then pass=$((pass + 1)); printf '  CAUGHT  %-40s by: %s\n' "$name" "$caught"; else printf '  MISSED  %-40s\n' "$name"; fi
done
echo "== self-test: $pass of $total spoils caught"
[ "$pass" = "$total" ]

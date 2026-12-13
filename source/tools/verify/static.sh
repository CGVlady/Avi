#!/usr/bin/env bash
# Every code check of the published pages against the live ones, with a PASS/FAIL line each.
#   0. the source builds the published test pages again, byte for byte (main and beta)
#   1. the contact address: in the same places as on the live page (never printed)
#   2. the page split into its parts: markup, CSS, abr.js, the head script, the program
#   3. the head script as a program (tools/alpha.mjs, names do not count)
#   4. the program statement by statement, three.js and GSAP included (tools/reorder.mjs + tools/stmtcmp.mjs), after
#      the one known rewrite in the live loader is normalized
#   5. every literal: strings, numbers, regexes, the shaders (tools/literals.mjs)
# usage: bash static.sh <work dir> [repo root]   (needs `npm ci` in source/, or a node_modules link)
set -uo pipefail
W=$(realpath -m "$1"); R=$(realpath "${2:-$(dirname "$0")/../../..}"); S="$R/source"; T="$S/tools"; D="$W/static"
mkdir -p "$D"; fails=0
ok() { printf '  PASS  %s\n' "$1"; }
bad() { printf '  FAIL  %s\n' "$1"; fails=$((fails + 1)); }
check() { if eval "$2"; then ok "$1"; else bad "$1"; fi; }
label=$(grep -o '"beta source [^"]*"' "$R/test/beta/index.html" | head -1 | tr -d '"')

echo "== 0. rebuild from source"
(cd "$S" && node build.mjs >/dev/null && BETA=1 BUILD_LABEL="$label" node build.mjs 2>/dev/null >/dev/null)
mkdir -p "$D/rebuilt"
node "$T/publish-test.mjs" "$R/index.html" "$D/rebuilt" >/dev/null
check "main: source → build → test page = published test/index.html" "cmp -s '$D/rebuilt/test/index.html' '$R/test/index.html'"
check "beta: source → build ($label) → test page = published test/beta/index.html" "cmp -s '$D/rebuilt/test/beta/index.html' '$R/test/beta/index.html'"

echo "== 1. contact address"
node -e '
const fs=require("fs"),[r]=process.argv.slice(1),R=/[A-Za-z0-9._%+-]{1,64}@gmail\.com/;
const live=fs.readFileSync(r+"/index.html","utf8"),A=live.match(R)[0];
const ctx=(f)=>{const s=fs.readFileSync(f,"utf8");const o=[];let i=-1;while((i=s.indexOf(A,i+1))>=0)o.push(s.slice(i-24,i).replace(/[\w$]+=\[/,"V=[")+"|"+s.slice(i+A.length,i+A.length+12).split(A).join("@"));
  const others=(s.split(A).join("").match(/[A-Za-z0-9._%+-]{1,64}@gmail\.com/g)||[]).length;return JSON.stringify([o,others])};
for(const [a,b] of [["index.html","test/index.html"],["beta/index.html","test/beta/index.html"]])console.log((ctx(r+"/"+a)===ctx(r+"/"+b)?"  PASS":"  FAIL")+"  "+b+": the address in the same places as "+a+", no other address");
' "$R" | tee "$D/address.txt"
grep -q FAIL "$D/address.txt" && fails=$((fails + 1))

echo "== 2. page parts"
for pair in "index.html test/index.html main" "beta/index.html test/beta/index.html beta"; do
  set -- $pair
  python3 - "$W/roots/live/Avi/$1" "$W/roots/test/Avi/$1" "$D/$3" <<'EOF' || fails=$((fails + 1))
import re,sys
a,b,out=sys.argv[1:4]
def parts(p):
    s=open(p,encoding='utf-8').read()
    s=s.replace('<head>\n<base href="/Avi/">\n<meta name="robots" content="noindex">\n','<head>\n').replace('<base href="/Avi/"><meta name="robots" content="noindex">','<base href="/Avi/">')
    return re.split(r'(<script[^>]*>.*?</script>|<style[^>]*>.*?</style>)',s,flags=re.S)
A,B=parts(a),parts(b); bad=0
if len(A)!=len(B): print('  FAIL  part count',len(A),len(B)); sys.exit(1)
for i,(x,y) in enumerate(zip(A,B)):
    kind='script' if x.startswith('<script') else 'style' if x.startswith('<style') else 'markup'
    if kind=='script':
        js=lambda t: re.sub(r'</script>$','',re.sub(r'^<script[^>]*>','',t))
        open(f'{out}-live-{i:02d}.js','w').write(js(x)); open(f'{out}-test-{i:02d}.js','w').write(js(y))
        edge=lambda t: (re.match(r'^<script[^>]*>\s*',t).group(), re.search(r'\s*</script>$',t).group())
        if x==y: print(f'  PASS  {out.split("/")[-1]} part {i:2d} script, {len(x)} chars: identical')
        elif edge(x)!=edge(y): print(f'  FAIL  {out.split("/")[-1]} part {i:2d} script: the line breaks at <script> / </script> differ {edge(x)!r} {edge(y)!r}'); bad+=1
        else: print(f'  ....  {out.split("/")[-1]} part {i:2d} script, {len(x)}/{len(y)} chars: compared as a program below')
        continue
    if kind=='style':
        strip=lambda t: re.sub(r'^<style>\n?|\n*</style>$','',t)
        same=x==y  # byte for byte, the line breaks at <style> and </style> included (the same since 9b5529c)
        print(f'  {"PASS" if same else "FAIL"}  {out.split("/")[-1]} part {i:2d} CSS, {len(x)} chars: {"identical" if same else "same rules, but the line breaks at <style> differ" if strip(x)==strip(y) else "DIFFERENT"}')
        bad+=not same; continue
    print(f'  {"PASS" if x==y else "FAIL"}  {out.split("/")[-1]} part {i:2d} markup, {len(x)} chars: {"identical" if x==y else "DIFFERENT"}'); bad+=x!=y
sys.exit(1 if bad else 0)
EOF
done

echo "== 3. head scripts as programs"
for side in main beta; do
  for f in "$D/$side"-live-*.js; do
    g=${f/-live-/-test-}; n=$(wc -c < "$f")
    if cmp -s "$f" "$g"; then continue; fi
    [ "$n" -gt 100000 ] && continue
    r=$(cd "$S" && SPLIT=1 node tools/alpha.mjs "$f" "$g")
    check "$side $(basename "$f" .js | sed 's/-live//'): same program ($r)" "echo '$r' | grep -q 'same program: true'"
  done
done

echo "== 4. the program, statement by statement"
for side in main beta; do
  big=$(ls -S "$D/$side"-live-*.js | head -1); ours=${big/-live-/-test-}
  (cd "$S" && EARLY=1 node tools/reorder.mjs "$big" "$D/$side-live.re.js" > "$D/$side-reorder.txt")
  sed -E 's/\(([A-Za-z_$][A-Za-z0-9_$]*)&&\1\.(name|message)\|\|""\)/(\1?.\2||"")/g' "$D/$side-live.re.js" > "$D/$side-live.norm.js"
  sum=$(cd "$S" && node tools/stmtcmp.mjs "$D/$side-live.norm.js" "$ours" "$D/$side-stmt.txt" | tail -1)
  echo "        $sum"
  diffcount=$(echo "$sum" | sed -E 's/.*aligned but different ([0-9]+).*/\1/')
  leftovers=$(grep -A1 '^== only in' "$D/$side-stmt.txt" | grep -v '^== only in\|^--' | grep -v '^;$' | sed -E '/^var [A-Za-z_$][A-Za-z0-9_$]* = new [A-Za-z_$][A-Za-z0-9_$]*\("beta /d' | wc -l)
  check "$side: aligned statements that differ: $diffcount; unaligned besides empty ';' and the beta label: $leftovers" "[ '$diffcount' = 0 ] && [ '$leftovers' = 0 ]"
done

echo "== 5. literals"
for side in main beta; do
  big=$(ls -S "$D/$side"-live-*.js | head -1); ours=${big/-live-/-test-}
  out=$(cd "$S" && node tools/literals.mjs "$big" "$ours")
  echo "$out" | head -1 | sed 's/^/        /'
  n=$(echo "$out" | tail -1 | grep -o '[0-9]*$')
  expect=0; [ "$side" = beta ] && expect=2
  extra=$(echo "$out" | grep '^A ' | grep -v '"s:beta ' | wc -l)
  check "$side: literals that differ: $n (allowed: the beta label, $expect); others: $extra" "[ '$n' = '$expect' ] && [ '$extra' = 0 ]"
done
for side in main beta; do
  big=$(ls -S "$D/$side"-live-*.js | head -1); ours=${big/-live-/-test-}
  check "$side: both programs start with \"use strict\"" "head -c 13 '$big' | grep -q 'use strict' && head -c 13 '$ours' | grep -q 'use strict'"
done

echo "== static checks: $fails failed"
exit $fails

#!/usr/bin/env bash
# Two site roots to compare, served the way GitHub serves them: <work>/roots/live/Avi and <work>/roots/test/Avi,
# each with index.html and beta/index.html, and the same photos/, videos/, music/ (links into the repository).
#   live: the repository's index.html and beta/index.html (what https://cgvlady.github.io/Avi/ serves)
#   test: test/index.html and test/beta/index.html (https://cgvlady.github.io/Avi/test/, built from source/)
# The contact address is replaced by __CONTACT_EMAIL__ on both sides (it is checked on its own, see README), so no
# result file holds it. Then the two servers start: live on 8731, test on 8732.
# usage: bash setup.sh <work dir> [repo root]      (NOSERVE=1: the roots only, the running servers are left alone)
set -euo pipefail
W=$(realpath -m "$1"); R=$(realpath "${2:-$(dirname "$0")/../../..}"); HERE=$(dirname "$(realpath "$0")")
mkdir -p "$W/roots/live/Avi/beta" "$W/roots/test/Avi/beta" "$W/out"
redact() { node -e 'const fs=require("fs");const s=fs.readFileSync(process.argv[1],"utf8");fs.writeFileSync(process.argv[2],s.replace(/[A-Za-z0-9._%+-]{1,64}@gmail\.com/g,"__CONTACT_EMAIL__"))' "$1" "$2"; }
redact "$R/index.html" "$W/roots/live/Avi/index.html"
redact "$R/beta/index.html" "$W/roots/live/Avi/beta/index.html"
redact "$R/test/index.html" "$W/roots/test/Avi/index.html"
redact "$R/test/beta/index.html" "$W/roots/test/Avi/beta/index.html"
for side in live test; do for d in photos videos music; do ln -sfn "$R/$d" "$W/roots/$side/Avi/$d"; done; done
[ -n "${NOSERVE:-}" ] && { echo "roots ready in $W/roots (servers not touched)"; exit 0; }
pkill -f "verify/server.cjs" 2>/dev/null || true
(node "$HERE/server.cjs" "$W/roots/live" 8731 > "$W/server-live.log" 2>&1 &)
(node "$HERE/server.cjs" "$W/roots/test" 8732 > "$W/server-test.log" 2>&1 &)
sleep 1
for p in 8731 8732; do for u in Avi/ Avi/beta/ Avi/music/forest.mp3; do printf '%s %s\n' "$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$p/$u")" "$p/$u"; done; done

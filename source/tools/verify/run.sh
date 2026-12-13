#!/usr/bin/env bash
# Run visits of the live and the test page side by side and compare each pair.
# usage: bash run.sh <work dir> <parallel> <spec>...
#   spec = dev:mode:flow[:arg[:arg...]]   e.g. desk:frozen:main   android:frozen:core:seed=returning
#          iphone:frozen:core:hash=cones   desk:frozen:main:path=beta/   desk:real:main   android:frozen:main:ref
#   dev desk|android|iphone, mode frozen|real, flow main|core|film|lose|none; args go to ab.cjs as they are.
#   The argument "ref" also makes a second live visit, compared with the first, to show how much a page
#   differs from itself (films arriving a moment earlier or later; in real time, everything that moves).
#   "tref" does the same for the test page (a second test visit, compared with the first).
#   "novideo" makes every film request fail on both pages, which takes the films' timing out of the comparison.
# Needs the servers from setup.sh. Writes <work>/out/<tag>.json and screenshots, <work>/logs/, and the
# comparisons to <work>/report/<spec>.txt with a one-line summary each in <work>/report/summary.txt.
set -uo pipefail
W=$(realpath -m "$1"); P=$2; shift 2; HERE=$(dirname "$(realpath "$0")")
export OUT="$W/out"; mkdir -p "$OUT" "$W/logs" "$W/report"
jobs=(); pairs=()
for spec in "$@"; do
  IFS=: read -r dev mode flow rest <<< "$spec"; args=(); ref=0
  tref=0
  for a in ${rest//:/ }; do if [ "$a" = ref ]; then ref=1; elif [ "$a" = tref ]; then tref=1; else args+=("$a"); fi; done
  name=$(echo "$spec" | sed 's/:t\?ref//g; s/[:=\/]/-/g; s/-$//')
  jobs+=("live|$dev|$mode|$name-live|flow=$flow ${args[*]:-}") ; jobs+=("test|$dev|$mode|$name-test|flow=$flow ${args[*]:-}")
  pairs+=("$name-live $name-test $name")
  if [ $ref = 1 ]; then jobs+=("live|$dev|$mode|$name-live2|flow=$flow ${args[*]:-}"); pairs+=("$name-live $name-live2 $name-REF"); fi
  if [ $tref = 1 ]; then jobs+=("test|$dev|$mode|$name-test2|flow=$flow ${args[*]:-}"); pairs+=("$name-test $name-test2 $name-TREF"); fi
done
printf '%s\n' "${jobs[@]}" | xargs -P "$P" -I{} bash -c '
  IFS="|" read -r side dev mode tag extra <<< "{}"
  echo "$(date +%H:%M:%S) start $tag"
  node "'"$HERE"'/ab.cjs" "$side" "$dev" "$mode" "$tag" $extra > "'"$W"'/logs/$tag.log" 2>&1
  echo "$(date +%H:%M:%S) end   $tag: $(tail -1 "'"$W"'/logs/$tag.log" | cut -c1-160)"'
for p in "${pairs[@]}"; do
  read -r a b n <<< "$p"
  node "$HERE/compare.cjs" "$a" "$b" > "$W/report/$n.txt" 2>&1
  steps=$(grep -c '^  same step\|^  DIFF step' "$W/report/$n.txt"); dsteps=$(grep -c '^  DIFF step' "$W/report/$n.txt")
  shots=$(grep -c '^   shot' "$W/report/$n.txt"); same=$(grep -c 'identical=True' "$W/report/$n.txt")
  checks=$(grep -o '== [0-9]* differing checks' "$W/report/$n.txt" | grep -o '[0-9]*')
  line="$n: steps differing $dsteps/$steps; screenshots pixel-identical $same/$shots; differing checks ${checks:-?}"
  echo "$line" | tee -a "$W/report/summary.txt"
done

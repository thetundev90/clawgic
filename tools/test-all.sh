#!/bin/sh
# Runs the test parts, and the iPhone copy (npm run build first), side by side. tools/test-all.sh [screenshot folder]
cd "$(dirname "$0")"; t=$(mktemp -d); o=${1:-$t}; fail=0
run() { (timeout 90 node test.js $2 $o $3 >$t/$1 2>&1; echo $? >$t/$1.code) & }
run play play; run rescue rescue; run daily daily; run sizes sizes
(timeout 60 node test-app.js $o >$t/app 2>&1; echo $? >$t/app.code) &
for n in 0 6 12 18 24; do run puz$n puzzles $n; done; wait
for f in $t/*.code; do echo "== $(basename $f .code)"; cat ${f%.code}; [ "$(cat $f)" = 0 ] || fail=1; done; exit $fail

#!/bin/sh
# Extracts source/server as it was before the conversion started into tools/strict-types/base (gitignored), on the host.
# instrument.php strips from the instrumented copy every native type that is not in this base, so the recorder sees
# the raw values (no coercion by the types written so far, and no TypeError from a type the evidence contradicts),
# and apply.php --check can tell the conversion's types from the ones that were always there.
set -e
cd "$(dirname "$0")"
REF=${1:-8d3960b09}   # the commit before b117b2fca, the first one that wrote native types
rm -rf base && mkdir base
git -C ../.. archive "$REF" source/server | tar x -C base
echo "$REF" > base/REF

#!/bin/sh
# Records the types the snapshot suites see. Run INSIDE the PHP container from the repository root, e.g.
#   docker exec -w /usr/src/current fieryvoid-php-1 sh tools/strict-types/collect.sh
# Writes /tmp/fvtypes/types.json (override: first argument). The four suites (run.php, classes.php, firing.php, gamedata.php) and
# the static ship generation are the evidence, plus ai-driver.php (the CPU deciders, collect only); all must pass while instrumented. Needs base.sh and install.sh first.
set -e
REPO=$(pwd)
OUT=${1:-/tmp/fvtypes/types.json}
WORK=${FV_WORK:-/tmp/fvtypes}  # work dir (instrumented copy, dumps)
[ -d "$REPO/tools/strict-types/vendor/php-parser" ] || { echo "run tools/strict-types/install.sh first (on the host)"; exit 2; }
php -d memory_limit=-1 "$REPO/tools/strict-types/instrument.php" "$REPO" "$WORK/root"
rm -rf "$WORK/out" && mkdir -p "$WORK/out"  # made here: parallel steps racing on mkdir() trip the error handler
export FV_TYPEREC_OUT="$WORK/out"
cd "$WORK/root"
php -d memory_limit=-1 tests/server/snapshot/run.php
php -d memory_limit=-1 tests/server/snapshot/classes.php | grep -v 'no class'
php -d memory_limit=-1 tests/server/snapshot/firing.php
php -d memory_limit=-1 tests/server/snapshot/gamedata.php
php -d memory_limit=-1 generateStaticShipFile.php > /dev/null
php -d memory_limit=-1 "$REPO/tools/strict-types/ai-driver.php"  # the CPU deciders over the recorded games (evidence only)
php "$REPO/tools/strict-types/merge.php" "$WORK/out" "$OUT"

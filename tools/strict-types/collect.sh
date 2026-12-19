#!/bin/sh
# Records the types the snapshot suites see. Run INSIDE the PHP container from the repository root, e.g.
#   docker exec -w /usr/src/current fvlab-php-1 sh tools/strict-types/collect.sh
# Writes tools/strict-types/.evidence/types.json (override: first argument). The four suites (run.php, classes.php, firing.php, gamedata.php) and
# the static ship generation are the evidence, plus scenarios.php (batch 37), plus ai-driver.php (the CPU deciders, collect only); all must pass while instrumented. Needs base.sh and install.sh first.
set -e
REPO=$(pwd)
OUT=${1:-$REPO/tools/strict-types/.evidence/types.json}  # batch 42: durable (the lab's /tmp is wiped on a re-point); gitignored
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
php -d memory_limit=-1 tests/server/snapshot/scenarios.php  # batch 37: the scripted scenarios (marines, jumps, ramming, hooks ...)
php -d memory_limit=-1 generateStaticShipFile.php > /dev/null
php -d memory_limit=-1 "$REPO/tools/strict-types/ai-driver.php"  # the CPU deciders over the recorded games (evidence only)
# Optional (batch 32): FV_COLLECT_SMOKE=<n> smoke games (smoke.php game <first..first+n-1>, FV_COLLECT_SMOKE_FIRST, default 0) on the
# instrumented copy as evidence too: varied factions, map rules and the CPU seat that the suites never reach. At most 4
# parallel jobs (FV_COLLECT_SMOKE_JOBS), each with FV_TYPEREC_HOLD (default 20000) so a game does not hold every reloaded
# TacGamedata. The games are left in the local DB (smoke-c<date>-<n>); a game that dies only loses its own evidence.
if [ "${FV_COLLECT_SMOKE:-0}" -gt 0 ]; then
    SM_FIRST=${FV_COLLECT_SMOKE_FIRST:-0}
    SM_JOBS=${FV_COLLECT_SMOKE_JOBS:-4}; [ "$SM_JOBS" -gt 4 ] && SM_JOBS=4
    rm -rf "$WORK/smoke" && mkdir -p "$WORK/smoke"
    cd "$REPO"
    seq "$SM_FIRST" $((SM_FIRST + FV_COLLECT_SMOKE - 1)) | FV_SNAPSHOT_ROOT="$WORK/root" FV_TYPEREC_HOLD=${FV_TYPEREC_HOLD:-20000} \
        xargs -P "$SM_JOBS" -I{} sh -c "php -d apc.enable_cli=1 -d memory_limit=-1 tools/strict-types/smoke.php game {} $WORK/smoke c$(date +%m%d%H%M) > /dev/null || echo 'smoke game {} died'"
    php "$REPO/tools/strict-types/smoke.php" report "$WORK/smoke" | tail -3
fi
# FV_COLLECT_BASE=<types.json> (batch 37): fold an earlier collect's evidence in (smoke games not replayed this time).
php "$REPO/tools/strict-types/merge.php" "$WORK/out" "$OUT" ${FV_COLLECT_BASE:+"$FV_COLLECT_BASE"}

#!/bin/sh
# Line coverage of the smoke games and the snapshot suites, in the LAB instance (fvlab-php-1, PCOV), then the report.
# Run on the host from the repository root (the lab must serve this tree: see .claude/skills/lab-instance):
#   sh tools/coverage/run.sh [first=400] [count=48] [jobs=8]     smoke games + suites + report
#   sh tools/coverage/run.sh suites                               only the suites (+ report over what is there)
#   sh tools/coverage/run.sh report                               only the report
# Dumps go to /tmp/fvcov in the container (smoke/ one per game, suite-<name>.cov), smoke results to /tmp/fvcovsmoke,
# the JSON to tools/coverage/out/ (gitignored), the summary to tools/coverage/COVERAGE.md.
DOCKER=${DOCKER:-docker}
command -v "$DOCKER" >/dev/null 2>&1 || DOCKER=/Applications/Docker.app/Contents/Resources/bin/docker
PHPC=${FV_PHP_CONTAINER:-fvlab-php-1}
COVDIR=/tmp/fvcov
INI="PHP_INI_SCAN_DIR=:/usr/src/current/tools/coverage/ini"
MODE=${1:-all}

if [ "$MODE" != suites ] && [ "$MODE" != report ]; then
  FIRST=${1:-400}; COUNT=${2:-48}; JOBS=${3:-8}
  "$DOCKER" exec "$PHPC" sh -c "rm -rf $COVDIR/smoke /tmp/fvcovsmoke"
  FV_COV=$COVDIR/smoke FV_PHP_CONTAINER=$PHPC sh tools/strict-types/smoke.sh "$FIRST" "$COUNT" "$JOBS" /tmp/fvcovsmoke
fi
if [ "$MODE" != report ]; then
  # touch.php is left out: it calls every method on purpose
  for s in run classes firing gamedata scenarios; do
    "$DOCKER" exec -w /usr/src/current -e $INI -e FV_COV_FILE=$COVDIR/suite-$s.cov "$PHPC" sh -c \
      "rm -f $COVDIR/suite-$s.cov; mkdir -p $COVDIR; php -d memory_limit=-1 tests/server/snapshot/$s.php > /tmp/fvcov-$s.txt 2>&1; echo suite $s: exit \$?; tail -1 /tmp/fvcov-$s.txt"
  done
fi
"$DOCKER" exec -w /usr/src/current "$PHPC" php tools/coverage/report.php $COVDIR /tmp/fvcovsmoke

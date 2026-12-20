#!/bin/sh
# Strict-types smoke test: plays games <first> .. <first+count-1> (smoke.php game <n>) in <jobs> parallel processes in the
# PHP container, then prints the grouped errors. Run on the host from the repository root:
#   sh tools/strict-types/smoke.sh 0 40 [jobs=6] [outdir=/tmp/fvsmoke]
# FV_PHP_CONTAINER picks the PHP container (default fvlab-php-1, the lab instance: the main fieryvoid-php-1 is the user's).
# FV_SMOKE_SUBDIR (default empty) is the tree's path under /usr/src/current, e.g. /.claude/worktrees/x on the main instance;
# leave it empty on the lab, which serves the worktree AS /usr/src/current.
# FV_COV=<dir in the container> (lab only, off by default): line coverage with PCOV, one dump per game in <dir> (tools/coverage).
# FV_SNAPSHOT_ROOT=/usr/src/current/tools/strict-types/base (passed through) plays the same games on the pre-typing tree.
FIRST=${1:-0}; COUNT=${2:-40}; JOBS=${3:-6}; OUT=${4:-/tmp/fvsmoke}
DOCKER=${DOCKER:-docker}
command -v "$DOCKER" >/dev/null 2>&1 || DOCKER=/Applications/Docker.app/Contents/Resources/bin/docker
PHPC=${FV_PHP_CONTAINER:-fvlab-php-1}
WD=/usr/src/current${FV_SMOKE_SUBDIR:-}
RUN=$(date +%m%d%H%M)
COV=""
[ -n "${FV_COV:-}" ] && COV="-e PHP_INI_SCAN_DIR=:/usr/src/current/tools/coverage/ini -e FV_COV_DIR=$FV_COV"
"$DOCKER" exec -w "$WD" -e FV_SNAPSHOT_ROOT="${FV_SNAPSHOT_ROOT:-}" $COV "$PHPC" sh -c \
  "mkdir -p $OUT && seq $FIRST $((FIRST + COUNT - 1)) | xargs -P $JOBS -I{} sh -c 'php -d apc.enable_cli=1 -d memory_limit=-1 tools/strict-types/smoke.php game {} $OUT $RUN || echo game {} died'"
"$DOCKER" exec -w "$WD" "$PHPC" php tools/strict-types/smoke.php report "$OUT"

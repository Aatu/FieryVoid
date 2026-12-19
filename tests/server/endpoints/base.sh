#!/bin/sh
# The endpoint suite against the PRE-TYPING tree (tools/strict-types/base.sh's REF), to tell a typing regression from
# original behaviour: checks the REF out as a detached worktree (.claude/worktrees/ep-base of the main checkout),
# re-points the LAB at it (the DB volume stays), generates its static ship files, runs the suite there, then re-points
# the lab back at this tree and removes the worktree. ~2 minutes. Lab only: never the main instance.
set -e
DOCKER=${DOCKER:-$(command -v docker || echo /Applications/Docker.app/Contents/Resources/bin/docker)}
here=$(cd "$(dirname "$0")/../../.." && pwd)
main=$(cd "$(git -C "$here" rev-parse --git-common-dir)/.." && pwd)
ref=$(sed -n 's/^REF=\${1:-\([0-9a-f]*\)}.*/\1/p' "$here/tools/strict-types/base.sh")
base="$main/.claude/worktrees/ep-base"
# fvlab-php-1 sometimes exits 1 and restarts itself: wait until it answers (and php-fpm has synced the tree).
up() { for i in $(seq 1 30); do "$DOCKER" exec fvlab-php-1 true >/dev/null 2>&1 && return 0; sleep 3; done; echo "fvlab-php-1 is not running"; return 1; }
lab() { FV_LAB_SRC="$1" "$DOCKER" compose -f "$main/docker/lab/docker-compose.yml" up -d >/dev/null 2>&1; sleep 20; up; }

[ -d "$base" ] || git -C "$main" worktree add --detach "$base" "$ref" >/dev/null
rm -rf "$base/tests/server/endpoints" && cp -R "$here/tests/server/endpoints" "$base/tests/server/"
# Re-pointing RECREATES the lab containers: their /tmp (the evidence /tmp/fvtypes*/types.json of the strict-types tools)
# is lost. Keep the evidence files on the host and put them back afterwards.
keep=$(mktemp -d)
up
"$DOCKER" exec fvlab-php-1 sh -c 'cd /tmp && ls -d fvtypes*/types.json 2>/dev/null | tar cf - -T - 2>/dev/null' > "$keep/evidence.tar" || true
echo "base $ref: re-pointing the lab at $base (kept $(tar tf "$keep/evidence.tar" 2>/dev/null | wc -l | tr -d ' ') evidence files)"
lab "$base"
for i in 1 2 3; do up && "$DOCKER" exec -w /usr/src/current fvlab-php-1 php generateStaticShipFile.php >/dev/null && break; sleep 5; done
sleep 3; up
status=0
sh "$base/tests/server/endpoints/run.sh" || status=$?
echo "re-pointing the lab back at $here"
lab "$here"
if [ -s "$keep/evidence.tar" ]; then "$DOCKER" exec -i fvlab-php-1 tar xf - -C /tmp < "$keep/evidence.tar"; fi
rm -rf "$keep"
git -C "$main" worktree remove --force "$base"
exit $status

---
name: server-tests
description: Run, read and update FieryVoid's server tests - the six PHP snapshot suites (run, classes, firing, gamedata, touch, scenarios), the wire contract test (server JSON vs the client's TS types) and the endpoint suite - in the local Docker PHP container, and know which of them the release workflow runs. Use before committing a server (PHP) change, when a server test fails, when a change alters game behaviour on purpose and a snapshot must be re-recorded, or when adding a scenario for a rules fix.
---

# Server tests

CLAUDE.md's Tests section is the rule (new behaviour comes with a test; run the tests before committing; re-record
on purpose, never to hide a difference). This skill is how. Details per suite: tests/server/snapshot/README.md,
tests/wire/README.md, tests/server/endpoints/ (run.sh header).

## Where to run
Every command runs in a PHP container of the local Docker setup, from the repository root mounted at
`/usr/src/current`:

    docker exec -w /usr/src/current <container> php tests/server/snapshot/run.php

- `<container>` is the main instance's `fieryvoid-php-1` (`docker compose up -d` in the repo root) - or, when an
  agent works in a worktree or the main instance is busy, the lab instance `fvlab-php-1` serving that worktree
  (see the lab-instance skill). The snapshot suites and the wire corpus touch no database, so either is safe.
- The endpoint suite writes games into the container's database: run it on the lab, or on a main instance whose
  database is disposable.
- On macOS `docker` may not be on PATH: `/Applications/Docker.app/Contents/Resources/bin/docker`.
- On Windows (PowerShell) the same `docker exec` lines work; the `sh ...` scripts need Git Bash or WSL.

## The gates (all must pass before a commit)

| Test | Command (in the container unless marked host) | Time | Needs |
|------|----------------------------------------------|------|-------|
| Recorded games | `php tests/server/snapshot/run.php` | ~6 s | nothing |
| Every ship class | `php tests/server/snapshot/classes.php` | ~4 s | nothing |
| Every weapon fired | `php tests/server/snapshot/firing.php` | ~1 s | nothing |
| Gamedata per class | `php tests/server/snapshot/gamedata.php` | ~2 s | nothing |
| Touch (unreached methods) | `php tests/server/snapshot/touch.php` | ~7 s | nothing |
| Scripted scenarios | `php tests/server/snapshot/scenarios.php` | ~1 s | nothing |
| Wire contract | `php tests/wire/corpus.php`, then on the host `npm run test:wire` | ~20 s | node deps |
| Endpoint suite | host: `sh tests/server/endpoints/run.sh` (`FV_PHP_CONTAINER=` to pick the container) | ~1 min | running site + DB |

Exit 0 = green. Run the endpoint suite and the wire test when a change touches pages, AJAX endpoints or the JSON the
client gets. Client changes also need `npm test` and `npm run typecheck` (host).

A suite's output ends with a one-line summary. Lines such as `error yoluReevaluated/lacannaReev: no class ...`
(classes) or `not yet, ...` (firing) are known, recorded states, not failures: only the exit code and the
`FAIL` / `REGRESSION` / `differ` lines count.

## The release workflow runs them
`.github/workflows/release.yml` (Actions > Release package, run by hand) runs the client tests, then the six snapshot
suites and the wire test, and builds no package when one fails. The PHP part runs in Docker's official `php:8.4-cli`
image (plus mysqli), the same PHP build as the dev containers. It does NOT run the endpoint suite (it needs a site and
a database). The "skip tests" input skips them all; it is temporary.

Why that image: PHP builds differ where `min()` / `max()` get two equal values of different types (`20.0` and `20`,
`"0"` and `0`): the official image returns the second, the runner's own PHP (setup-php) the first. The game does not
care, but the snapshots compare int, float and string exactly, so a suite can pass in Docker and fail elsewhere.
Record and run snapshots in the Docker containers. When writing server code, avoid feeding a float from
`floor()` / `ceil()` / `round()` or a string from the notes or the database into `min()` / `max()` where a tie with an
int is possible: cast first.

## A test fails
1. Read the first difference: the suites print the step / class / scenario and the path that differs, expected vs
   actual.
2. Decide whether the change MEANT to change that. If not, it is a bug in the change: fix the code, not the test.
3. If it did (a rules fix, a new ship, a balance change), re-record only what is affected and check the diff:

        php tests/server/snapshot/run.php --update            recorded games' replies
        php tests/server/snapshot/classes.php --update EA     class snapshots (faction dirs optional)
        php tests/server/snapshot/firing.php --update Laser   firing (name filter optional)
        php tests/server/snapshot/gamedata.php --update EA    gamedata (faction dirs optional)
        php tests/server/snapshot/scenarios.php --update      scenarios (name filter optional)
        node tests/wire/check.mjs --update                    wire baseline (host)

   When run.php says the tape no longer fits (the code now sends the database different statements), the game must
   be recorded again: README "Add a game (record)". touch.php's records come from the original code
   (tools/strict-types/base): read README "Touch test" before changing them.
4. Commit the re-recorded files with the change, and say in the commit message what changed and why.

A new ship class needs its classes and gamedata snapshots: `classes.php --update <dir>` and
`gamedata.php --update <dir>` for its faction directory, then check that only the new class was added.

## Adding a test for a rules fix
- A rule the recorded games and the CPU never reach: a scenario. `tests/server/snapshot/scenarios/<group>.php`
  returns `[name => function (): TacGamedata]`, built with the helpers in `scenarios/lib.php`; README "Scripted
  scenarios" has the full shape. Record with `scenarios.php --update <group>`, and check the test fails without
  the fix (put the old code back, run, restore).
- A weapon or system's own numbers: the firing or gamedata suites usually cover them once re-recorded.
- A page or AJAX endpoint: a step in tests/server/endpoints/endpoints.php, or a small check script there (see
  activeship.php: it prints a JSON list of problems and endpoints.php runs it).
- Game creation: a variant in endpoints.php's GAME CREATION VARIANTS (pageGame / pageSlot / createVariant, and
  startAgainstCpu to start it against CPU slots). Send values the way client/UI/createGame.js does: an edited field
  is the input's text ("3500"), so a new create-game option gets a text case too.
- Saved fleets: tests/server/endpoints/savedfleets.php builds fleets from the real blueprints (static/json) the way
  ajaxInterface.constructSavedShips does, saves, lists and loads them and compares. A new saved field gets a unit there.

---
name: lab-instance
description: Create, point, seed, use and tear down FieryVoid's LAB instance - a second, separate local Docker game server (project fvlab, site http://localhost:8080, MariaDB on 3307, containers fvlab-php-1 / fvlab-mariadb-1 / fvlab-nginx-1) that serves an agent's worktree, so tests, smoke games, coverage and browser checks never disturb the user's main instance (fieryvoid-*, port 80). Use when an agent or worktree needs a running server or database to test against, for PCOV line coverage, or when the user asks to keep the main instance free.
---

# The lab instance

A second local game server, separate from the main one. The main instance (`docker compose up -d` in the
repo root: containers `fieryvoid-*`, site http://localhost, DB port 3306) belongs to the user. Agents test on
the lab instead, so the user can keep working on the main one.

|                | Main (the user's)      | Lab (agents')                                |
|----------------|------------------------|----------------------------------------------|
| Compose        | `docker-compose.yml`   | `docker/lab/docker-compose.yml`, project `fvlab` |
| Site           | http://localhost       | http://localhost:8080                        |
| MariaDB        | port 3306              | port 3307, own volume `fvlab_mariadb_data`   |
| PHP container  | `fieryvoid-php-1`      | `fvlab-php-1` (image `fvlab-php`, with PCOV)   |
| Code in PHP    | repo root at `/usr/src/current` | `FV_LAB_SRC` tree at `/usr/src/current`; whole repo at `/usr/src/repo` |

On macOS `docker` may not be on PATH: use `/Applications/Docker.app/Contents/Resources/bin/docker`.

## Create or re-point it
The lab reuses the main instance's images (`fieryvoid-mariadb`, `fieryvoid-nginx`, and `fieryvoid-php` as
the base of `fvlab-php`), so build the main images once first (`docker compose build` in the repo root).

    FV_LAB_SRC=/abs/path/to/the/worktree docker compose -f docker/lab/docker-compose.yml up -d

- `FV_LAB_SRC` is the tree the lab serves and runs. Give an ABSOLUTE path (a relative one is read from
  docker/lab/). The default is the repo root (the main checkout).
- To serve another worktree, run the same command with another `FV_LAB_SRC`. The containers are recreated;
  the database volume stays, but the container's /tmp is WIPED. Copy anything you want to keep (e.g. type
  evidence in /tmp/fvtypes*) to the host first with `docker cp`, and put it back afterwards.
- The first `up` builds `fvlab-php` (the main PHP image plus PCOV) and creates an empty database from
  db/emptyDatabase.sql (the MariaDB image's first-start init). The init comes from the SERVED tree's
  db/emptyDatabase.sql.
- start.sh in the PHP container rsyncs `/usr/src/current` to `/usr/src/fieryvoid` (what nginx and php-fpm
  serve) and keeps it in sync with inotify, as on the main instance. Wait ~20 s after `up` before testing.

## Seed the database
A fresh lab database is empty. To copy the main instance's database into the lab (reads main only):

    sh docker/lab/seed-from-main.sh

It replaces the lab's B5CGM and prints both game counts. Alternatives: restore one of the dumps in
`tests/client/data/` into `fvlab-mariadb-1` (see the local-games skill). NEVER pipe db/emptyDatabase.sql
into a running server: its header drops B5CGM.

The lab database is disposable: create, play and break games freely.

## Use it
Run commands in `fvlab-php-1`, with `/usr/src/current` as the served tree (no `.claude/worktrees/...` prefix):

    docker exec -w /usr/src/current fvlab-php-1 php tests/server/snapshot/run.php
    docker exec -w /usr/src/current fvlab-php-1 php -l source/server/model/weapons/laser.php

- Browser checks: http://localhost:8080 (logins as in the local-games skill). Use a new browser tab or the
  built-in browser; cookies are per host:port.
- Host tools that talk to MariaDB directly use port 3307 (user root, password fieryvoid, DB B5CGM).
- Scripts that hard-code `fieryvoid-php-1` (some tools/strict-types and tests/wire scripts): point them at
  `fvlab-php-1` (look for a container variable such as FV_PHP_CONTAINER first, else edit the command), and
  drop any worktree subdir setting (e.g. FV_SMOKE_SUBDIR stays empty: the tree IS /usr/src/current).
- The whole repo (every worktree) is visible at `/usr/src/repo`, read and write. Prefer the served tree.

## Line coverage (PCOV)
`fvlab-php` has PCOV, switched off by default (`pcov.enabled=0`), so normal requests pay nothing. Turn it on
per process:

    docker exec -w /usr/src/current fvlab-php-1 php -d pcov.enabled=1 \
      -d pcov.directory=/usr/src/current/source/server my-script.php

In the script, `\pcov\start()` ... `\pcov\stop()`, then `\pcov\collect()` returns file => line => 1 (ran)
or -1 (executable, never ran). PCOV records whether a line ran, not how often, and a closing brace can show as
ran. Write one dump per process and merge them afterwards (a line ran if any dump says 1). Only the main instance's
image lacks PCOV; never add it there.

## Memory: the two instances share one Docker VM
Docker Desktop's VM has ~7.7 GB for ALL containers. Heavy jobs on both instances at once (smoke games,
instrumented runs, --check passes) can be OOM-killed: exit 137, no error message, and
`/sys/fs/cgroup/memory.events` counts `oom_kill`. Run one heavy job at a time, cap parallel jobs (4-8), and
check `docker stats --no-stream`. The user can raise the VM's memory in Docker Desktop's settings.

## Stop, restart, remove

    docker compose -f docker/lab/docker-compose.yml stop        # stop; keeps everything
    docker compose -f docker/lab/docker-compose.yml down        # remove containers; keeps the DB volume
    docker compose -f docker/lab/docker-compose.yml down -v     # also deletes the lab's DB and volumes

`down -v` only ever touches `fvlab_*` volumes; the main instance's `fieryvoid_*` volumes are separate.
Leave the lab running between tasks unless the user asks otherwise; clean up only what you created.

## Rules
- Never run tests, smoke games or DB experiments on the main instance (`fieryvoid-*`) when the lab can do it.
  The main instance is the user's.
- Never stop, rebuild or restart the main instance's containers.
- Say which instance a result came from when you report it.

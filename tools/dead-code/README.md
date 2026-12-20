# Dead-code scan

Report only: nothing is edited. Output: DEAD_CODE.md (tiers, every item with file:line, lines, evidence) and
dead-code.json (same data, for tooling).

## Run (in the PHP container, from the repository root)

    # 1. runtime evidence: the four suites, static ship generation, ai-driver (tools/strict-types/collect.sh)
    FV_WORK=/tmp/fvdead sh tools/strict-types/collect.sh /tmp/fvdead/types.json
    # 2. optional: smoke games on the instrumented copy (needs source/public/static/json, e.g. copied from /tmp/fvdead/root/static/json)
    # FV_TYPEREC_HOLD caps the objects the recorder holds: without it every game reloaded on a poll stays in memory
    # (~5 GB a game) and parallel jobs are OOM-killed (exit 137, no evidence dump)
    FV_SNAPSHOT_ROOT=/tmp/fvdead/root FV_TYPEREC_OUT=/tmp/fvdead/smokeout FV_TYPEREC_HOLD=20000 \
        sh -c 'seq 0 17 | xargs -P 6 -I{} php -d apc.enable_cli=1 -d memory_limit=-1 tools/strict-types/smoke.php game {} /tmp/fvdead/smoke dead'
    php tools/strict-types/merge.php /tmp/fvdead/smokeout /tmp/fvdead/smoke-types.json
    # (batch 32) or steps 1-2 in one: FV_WORK=/tmp/fvdead FV_COLLECT_SMOKE=24 sh tools/strict-types/collect.sh /tmp/fvdead/types.json
    # (the smoke dumps are merged into types.json; pass only that file to scan.php)
    # 3. the scan (~45 s)
    php -d memory_limit=-1 tools/dead-code/scan.php /tmp/fvdead/types.json /tmp/fvdead/smoke-types.json --out tools/dead-code

The touch test is never evidence (it calls everything on purpose); tests/server/snapshot/touch* is left out of the
reference corpus too.

## Rules

References are words (case-insensitive) in: PHP code tokens and PHP strings anywhere in the repo (declarations of the
name taken out), the TS client and tests/client, the legacy JS client, SQL (db/, dumps), JSON/HTML/config. Comments,
*.md, tools/ (typing tool lists) and generated bundles / dist / vendor do not count; they are noted in the evidence.
For properties, JSON does not count either (catalogues and recorded games only echo the serialized object).

- Tier 1: files under source/server neither in the classmap (source/autoload.php) nor named in any include/require
  or config (duplicate `_old` / layoutTest class files say which file the map loads); private methods and
  properties referenced nowhere; commented-out code (`//` runs and `/* */` comments, doc comments excluded) whose
  lines parse as PHP with an assignment / method or static call / new / control flow / return (a bare `f(x);` only
  when written as code) - inside a prose comment only the code lines are counted.
- Tier 2: public/protected methods with no runtime hit and no reference anywhere; single, or a family whose every
  declaration is unreferenced (then no override can be called). Magic methods and methods a builtin parent or
  interface declares (jsonSerialize) are skipped. Public/protected properties referenced nowhere (no PHP read or
  write, no string, not in the TS client that reads the JSON).
- Tier 3: no runtime hit on any declaration of the name, and live references only from tests, from the TS client or
  legacy JS (a same-named client member), from dead code (tiers 1-2, fixpoint), or recursion; public entry pages
  (source/public/*.php) whose file name nothing links to; properties only the legacy JS client reads.

Ship and system classes are never listed as dead (stored by class name in the DB); only whole files the classmap
cannot load are.

## Outputs are not committed

DEAD_CODE.md (~630 KB) and dead-code.json (~1.4 MB) are gitignored: regenerate them with the three steps above
(`--out tools/dead-code`). The first scan was made at abaf34f8b.

## Deleting (Dead code deletion 1, 2026-12-19)

    php tools/dead-code/delete.php <root> <list.tsv> [--dry]

Deletes class members on the AST (commented-out code is never touched): a method with its doc comment, a property
with its doc comment or only its item of a grouped declaration; a line left with only whitespace or a trailing `//`
comment goes whole. Every listed member must be found exactly once. List lines: `relpath TAB Class TAB method|property
TAB name`. The lists of deletion 1 are kept here: private.tsv (3), methods.tsv (54), props.tsv (595).

Run it with the same list on this branch and on aava-php-base-casts (`<root>` = a checkout of it), so the comparison
baseline loses the same lines; commit there, point tools/strict-types/base.sh's REF at it, run base.sh, re-record the
five suites from the base tree (FV_SNAPSHOT_ROOT, `--update`), regenerate the touch targets
(`touch-targets.php tools/strict-types/base <types.json>`), and check that the re-recorded snapshots lose only what
was deleted:

    php tools/dead-code/snapdiff.php <old dir> key1,key2,... files...

(header of snapdiff.php: the old copies come from `git show HEAD:<file>` on the host; the container has no git).

# Strict types tooling: collect, then apply

Evidence-driven native types for source/server (Phase A: coercive mode, no `declare(strict_types=1)` added).

## Setup (once, on the host)

    sh tools/strict-types/install.sh      # nikic/php-parser into tools/strict-types/vendor (gitignored)

## Collect (in the container, ~30 s)

    docker exec -w /usr/src/current fieryvoid-php-1 sh tools/strict-types/collect.sh [/tmp/fvtypes/types.json]

`instrument.php` builds an instrumented copy of the server in /tmp/fvtypes/root (the real source is not touched):
every function and method calls `TypeRec::a()` on entry with its parameters, and every `return expr;` goes through
`TypeRec::r()`. Edits are on the same line, so line numbers are kept. Objects a method ran on are held to the end
of the process and their declared properties are read then. Both snapshot suites (run.php, classes.php) and the
static ship generation (every class with the enhancement offer lists on) run against the copy and must stay green.
`merge.php` sums the per-process dumps into types.json: per `Class::method` the call count, the kinds seen per
parameter and returned; per `Class::$prop` the kinds seen. Kinds: int, float, string, numstr (numeric string),
bool, null, array, or a class name.

## Apply (in the container)

    docker exec -w /usr/src/current fieryvoid-php-1 php -d memory_limit=-1 tools/strict-types/apply.php . /tmp/fvtypes/types.json \
        [--dry] [--report /tmp/fvtypes/report.txt] source/server/model/ships/ShipClasses.php ...

Edits only the given files and directories, by text insertion at the type positions. The rules are in the header
of apply.php: only observed kinds (a float gives int|float; numeric strings plus ints give int|string; objects are
lifted to their root class; more than 3 members stays untyped); parameter types need every ancestor declaration
observed and in the same run, return types every override below; properties the same type in every redeclaration
of the hierarchy, with a default (a missing one becomes an explicit `= null`); defaults never change.

Then: `php -l` the files, run both suites, the static ship generation, and commit only when all are green. A
TypeError there means the evidence missed a path: record a game that reaches it, or leave the member untyped.

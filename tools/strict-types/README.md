# Strict types tooling: collect, then apply

Evidence-driven native types for source/server (Phase A: coercive mode, no `declare(strict_types=1)` added).

## Setup (once, on the host)

    sh tools/strict-types/install.sh      # nikic/php-parser into tools/strict-types/vendor (gitignored)
    sh tools/strict-types/base.sh         # source/server before the conversion into tools/strict-types/base (gitignored)

## Collect (in the container, ~30 s)

    docker exec -w /usr/src/current fieryvoid-php-1 sh tools/strict-types/collect.sh [/tmp/fvtypes/types.json]

`instrument.php` builds an instrumented copy of the server in /tmp/fvtypes/root (the real source is not touched):
every function and method calls `TypeRec::a()` on entry with its parameters, and every `return expr;` goes through
`TypeRec::r()`. Edits are on the same line, so line numbers are kept. Every native type the conversion has written so far (not in
`base/`) is removed from the copy, so the evidence is the callers' raw values, not values coerced by earlier types, and a
wrong type does not stop the run. Objects a method ran on are held to the end
of the process and their declared properties are read then. The three snapshot suites (run.php, classes.php, firing.php) and
the static ship generation (every class with the enhancement offer lists on) run against the copy and must stay green.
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
of the hierarchy, with a default (a missing one becomes an explicit `= null`); defaults never change. The project's
own interfaces are part of the hierarchy (ifaceFamily): a method an own interface declares joins every implementer's
class tree into one family; its parameters get one type, the union of all the family's evidence (every class
declaration needs some), and the interface's return type is written only when every class declaration got the same
one. `--check` judges an interface by its family's evidence, and `--strip` strips the whole family.

`ai-driver.php` (run by collect.sh) gathers evidence for source/server/ai: the replays never run the CPU deciders,
so it plays them again on every recorded submit step (the game loaded over the step's tape by lookup). Collect only,
no snapshots. It also serves as a smoke check after typing ai/: `php tools/strict-types/ai-driver.php` should end
with `0 not ok`. `reach.php <repo> <types.json> <paths>` lists the methods with evidence per file.

## Check the types already written

    docker exec -w /usr/src/current fieryvoid-php-1 php -d memory_limit=-1 tools/strict-types/apply.php . /tmp/fvtypes/types.json \
        --check [--unevidenced] [--strip] source/server

Lists every type the conversion wrote that fresh evidence contradicts (an observed kind not literally in the type).
`--strip` removes those, with all conversion-written types of the same method or property across its class hierarchy;
then a normal apply run on the files writes them again from the evidence. Do this after every re-collect.

Policy: no written non-void type without evidence. `--check --unevidenced` also lists the conversion-written
non-void types with no evidence (void is decided from the code over the override subtree and stays); with `--strip`
they are removed with their method's or property's family, except return types the code alone proves (every
`return` a literal, cast, arithmetic, comparison, `new X` or `$this` that the type takes). Re-apply afterwards.
The applier itself never writes a non-void type without evidence for that declaration.

Then: `php -l` the files, run the three suites, the static ship generation, and commit only when all are green. A
TypeError there means the evidence missed a path: record a game that reaches it, or leave the member untyped.

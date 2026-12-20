# Strict types tooling: collect, then apply

Evidence-driven native types for source/server (Phase A: coercive mode, no `declare(strict_types=1)` added).

## Where to run: the lab instance

Run everything in the LAB instance's PHP container `fvlab-php-1` (see .claude/skills/lab-instance), never in the
user's main `fieryvoid-php-1`. The lab serves the worktree AS `/usr/src/current`, so no worktree prefix is needed.
smoke.sh takes `FV_PHP_CONTAINER` (default `fvlab-php-1`) and `FV_SMOKE_SUBDIR` (default empty: the tree's path
under /usr/src/current, only for a container that mounts the whole repo there, e.g. `/.claude/worktrees/x`).

## Setup (once, on the host)

    sh tools/strict-types/install.sh      # nikic/php-parser into tools/strict-types/vendor (gitignored)
    sh tools/strict-types/base.sh         # source/server before the conversion into tools/strict-types/base (gitignored)

## Collect (in the container, ~30 s)

    docker exec -w /usr/src/current fvlab-php-1 sh tools/strict-types/collect.sh [tools/strict-types/.evidence/types.json]

The default output is `tools/strict-types/.evidence/` (gitignored, batch 42): the lab's /tmp is wiped when it is re-pointed or
recreated, the worktree is not. Keep every types.json there.

`instrument.php` builds an instrumented copy of the server in /tmp/fvtypes/root (the real source is not touched):
every function and method calls `TypeRec::a()` on entry with its parameters, and every `return expr;` goes through
`TypeRec::r()`. Edits are on the same line, so line numbers are kept. Every native type the conversion has written so far (not in
`base/`) is removed from the copy, so the evidence is the callers' raw values, not values coerced by earlier types, and a
wrong type does not stop the run. Objects a method ran on are held to the end
of the process and their declared properties are read then (with `FV_TYPEREC_HOLD=<n>`, the oldest half are read and let go
whenever <n> are held: needed for smoke games, which reload the whole game on every poll and otherwise reach ~5 GB each and
are OOM-killed in parallel; collect.sh runs without it). The four snapshot suites (run.php, classes.php, firing.php, gamedata.php) and
the static ship generation (every class with the enhancement offer lists on) run against the copy and must stay green.
`merge.php` sums the per-process dumps into types.json: per `Class::method` the call count, the kinds seen per
parameter and returned; per `Class::$prop` the kinds seen. Kinds: int, float, string, numstr (numeric string),
bool, null, array, or a class name.

## Apply (in the container)

    docker exec -w /usr/src/current fvlab-php-1 php -d memory_limit=-1 tools/strict-types/apply.php . /tmp/fvtypes/types.json \
        [--dry] [--report /tmp/fvtypes/report.txt] source/server/model/ships/ShipClasses.php ...

Edits only the given files and directories, by text insertion at the type positions. The rules are in the header
of apply.php: only observed kinds (a float gives int|float; numeric strings plus ints give int|string; objects are
lifted to their root class; more than 3 members stays untyped); parameter types need every ancestor declaration
observed and in the same run, return types every override below; properties the same type in every redeclaration
of the hierarchy, with a default (a missing one becomes an explicit `= null`); defaults never change. A grouped
declaration (`public $a, $b = 1;`) with a typed member is split into one declaration per line; a static declaration
is its own property, not part of a non-static family. The project's
own interfaces are part of the hierarchy (ifaceFamily): a method an own interface declares joins every implementer's
class tree into one family; its parameters get one type, the union of all the family's evidence (every class
declaration needs some), and the interface's return type is written only when every class declaration got the same
one. `--check` judges an interface by its family's evidence, and `--strip` strips the whole family.

`ai-driver.php` (run by collect.sh) gathers evidence for source/server/ai: the replays never run the CPU deciders,
so it plays them again on every recorded submit step (the game loaded over the step's tape by lookup). Collect only,
no snapshots. It also serves as a smoke check after typing ai/: `php tools/strict-types/ai-driver.php` should end
with `0 not ok`. `reach.php <repo> <types.json> <paths>` lists the methods with evidence per file.

## Check the types already written

    docker exec -w /usr/src/current fvlab-php-1 php -d memory_limit=-1 tools/strict-types/apply.php . /tmp/fvtypes/types.json \
        --check [--unevidenced] [--strip] source/server

Lists every type the conversion wrote that fresh evidence contradicts (an observed kind not literally in the type).
`--strip` removes those, with all conversion-written types of the same method or property across its class hierarchy;
then a normal apply run on the files writes them again from the evidence. Do this after every re-collect.

Policy: no written non-void type without evidence. `--check --unevidenced` also lists the conversion-written
non-void types with no evidence (void is decided from the code over the override subtree and stays); with `--strip`
they are removed with their method's or property's family, except return types the code alone proves (every
`return` a literal, cast, arithmetic, comparison, `new X` or `$this` that the type takes). Re-apply afterwards.
The applier itself never writes a non-void type without evidence for that declaration.

## The static assignment rule (assign.php, 2026-12-18)

Property evidence is read once, at the end of a run, so it misses intermediate values and float-ness the code
produces (`ShipSystem::$outputMod` was typed `int`: `effectCriticals` adds `round(..)`, PartialBurnout has -0.5). So
apply.php and `--check` also read every assignment in source/server (header of assign.php):
- a property type must take every value any assignment can store: `=`, compound ops, `++`, element writes, by-ref
  passing, foreach / list targets, through `$this`, a known object or (unknown object) every class with that
  property; a dynamic name counts for the whole family unless it is a same-named copy or a foreach over a literal list
  of names. Kinds are inferred conservatively (round / floor / ceil / division / float literals give float, arithmetic
  on unknown operands int|float, calls by native return type or return evidence, locals by all their assignments);
  an assignment of unknown kind leaves the property untyped;
- parameters and returns (narrow rule): a call-site argument or `return` that certainly gives a float or a null the
  type does not take;
- what the code shows for sure joins the evidence where evidence exists (never creates it), so a re-apply writes
  int|float / nullable instead. `--check` lists the static failures after the evidence ones; `--strip` strips both.
  Strip + re-apply until `--check` shows 0 (a strip of a family can change what the next run infers).
`ST_DUMP=1` prints the dynamic-name writes the rule found.

Batch 19 (possible float): in the narrow rule a value that MAY be a float counts, since that is what breaks an int
type in strict mode (and a lossy float-to-int is an error even in coercive mode): an own call whose native return type
or return evidence has float, a sampled array element with float, an arithmetic operand that may be a float (with the
other unknown), and ternary / coalesce / match / max / min / locals where one part may be a float and another is
unknown all give int|float. Nulls stay narrow (only a certain null counts).

Test stand-ins must have the built-ins' signatures: tests/server/snapshot/Tape.php's TapeConnection / TapeStatement /
TapeResult declare mysqli's native parameter and return types (from Reflection), so a strict caller passing an int to
real_escape_string fails in the suites as on a real connection. Every fake connection (firing, gamedata, ai-driver)
is a Tape subclass under the same TapeConnection.

Smoke-found types the recorded evidence never shows (WeaponLoading::__construct $loading null) are lost by a strip +
re-apply of their method: put them on ST_SKIP (apply.php) and type them by hand.

## Write-site evidence (2026-12-18)

instrument.php also wraps every property write in source/server (`=`, compound ops, `=&`, `++`/`--`, element writes,
calls passing a property to a by-reference parameter of a built-in or of an own function that has one, and dynamic
names `$this->$n`) as `\TypeRec::w('<file>:<line>', <write>, fn() => [<receiver>, <name>])`; the recorder reads the
property after the write by reflection and counts its kind under the site and the property's declaring class
(types.json "writes"; merge.php also adds them to "properties"). The static rule then judges a site of unknown kind,
on an unknown receiver or with a dynamic name by what it wrote into the family when it ran (a site that ran but never
wrote the family does not count); a site that never ran still blocks. A redeclaration no run instantiated takes its
literal default as evidence when its family has runtime evidence. DBManager is skipped (the tests set $connection by
reflection). `ST_BLOCKERS=<file>` on an apply run writes the blocker report (untyped property families by cause and
by blocking site, weighted by declarations). Not covered: foreach / list() targets, receivers with side effects.

Batch 22 (unknown-receiver rule): a write through a receiver of unknown class no longer counts for every family of
that name. A site that ran joins and judges only the families its write-site evidence wrote (as before for judging; now
also for the evidence join in apply.php). A site that never ran, with static kinds K, joins and blocks only the
families whose runtime evidence shares a kind group with K (scalar = int/float/numeric string/string, bool, array,
object; null aside); a family with no runtime evidence, and a write of only null or of unknown kind, still count for
all. `ST_NO_UR=1` turns the rule off (to measure it). `touchcheck.php` checks the written types against the touch
test's recorded kinds (check only, never evidence).

Batch 14: a local passed to an own call is unknown only when some own declaration of that name takes that position
by reference; `new`, `parent::`, `self::` and `X::` calls resolve without the overrides below; foreach values and array
reads take the sampled element kinds (types.json propElems / returnElems / paramElems). `ST_MEM=1` prints the static
pass's memory and call-site counts.

Then: `php -l` the files, run the four suites, the static ship generation, and the ENDPOINT SUITE
(`sh tests/server/endpoints/run.sh`, REQUIRED for every typing batch, see below), and commit only when all are green. A
TypeError there means the evidence missed a path: record a game that reaches it, or leave the member untyped.

## Phase B: strict_types per file (strict.php, 2026-12-18)

    docker exec -w /usr/src/current fvlab-php-1 php -d memory_limit=-1 tools/strict-types/strict.php . /tmp/fvtypes/types.json \
        [--phpstan phpstan.json] [--list] [--add source/server/...]

Per file: safe when no recorded call from it (types.json callerArgs), return in it or property write in it needs a
coercion for the current native types, and the PHPStan JSON (a level 5 run with the declare already added) has no
scalar argument error for a built-in in it. --add puts `declare(strict_types=1);` on the `<?php` line of the safe
files (line numbers kept). Strict files that the evidence now contradicts are listed as STRICT WITH COERCION.

## Batch 23: static return inference and hand-judged sites

- A method with NO evidence (never ran) gets a return type when every `return` is statically certain
  (StAssign::certainKinds: literals, casts, comparisons, `new X`, `$this`, constants, a typed parameter the body never
  writes, a typed `$this->prop`, calls on `$this` / `self::` / `parent::` / own functions whose every runnable
  implementation has a native return type, built-ins with a declared return type, and arithmetic / ternary / coalesce /
  match over certain parts). Locals, array reads and other receivers are uncertain: the method stays untyped. The
  override rules are retPlan's as before (every override below typed, by evidence or inference). Parameters are never
  inferred. Repeat the apply run until it writes 0 (a written type makes its callers certain). `ST_NO_INFER=1` turns it
  off; `ST_INFER_LIST=<file>` lists the inferred ones. `--check --unevidenced` counts them as proven by code.
- `SITE_HINTS` (assign.php): hand-judged write sites, "file:line:prop" => receiver class (`recv`, null for a stdClass),
  stored kinds (`kinds`) or `keep` (cannot change the kind), with a one-line `why`. A hint whose site moved is listed
  by apply.php as stale.

## Batch 24: parameter inference from call sites

- A method with NO evidence gets a parameter type from its call sites (StAssign::inferParam, used by paramPlan): every
  site that can reach it is resolved (assign.php's resolution: overrides for `$obj->m()` / `static::`, unknown
  receivers by name) and the argument at that position is certain at every site (certainKinds); the type is the union,
  plus the default's kind (a null default makes it nullable). The family rules are paramPlan's: a child joins its
  nearest ancestor's kinds, a typed descendant must take every member.
- Left untyped: constructors and magic methods (`new $class` builds ships, terrain and criticals by name), a name
  that is any string literal in the code or `Class::name` (callbacks, call_user_func, `self::$method()`), a name
  called or quoted in PHP outside source/server, a name some call could not resolve, unpacked / named / missing
  arguments, a method with no call site; and a touch-test veto: touched.json shows the base tree ran the method fine
  with a kind the type would not take (check only, never evidence).
- Repeat the apply run until it writes 0 (a typed parameter makes its callees' arguments certain); then `--check`,
  strip + re-apply while it is not 0, and touchcheck. `ST_NO_PARAM_INFER=1` turns it off; `ST_PARAM_INFER_LIST=<file>`
  lists the inferred ones; the skip reasons are printed per run.

## Batch 25: certain locals, anchored SITE_HINTS, the declaring-class join

- StAssign::certainLocal (used by certainKinds, so by return and parameter inference): a local is certain when the
  first top-level statement of the function that mentions it is a plain `$x = <certain, without $x>;` (defined on every
  path to a later use) and every write is certain: `=`, compound ops over int/float, `.=`, `??=`, ++/--, element writes
  on an array, a foreach value over a literal array, list() from a literal array; kinds unioned to a fixed point.
  Uncertain: `=&` either way, foreach by reference or as key, by-reference arguments (own by-ref positions, built-ins
  except the in-place array ones such as sort / array_push on an array), a closure's `use (&$x)`, `$$`, extract /
  compact / get_defined_vars / parse_str, global / static / unset / catch, goto. `ST_NO_LOCALS=1` turns it off.
- SITE_HINTS keys are `file|Class::method|prop#n` (`::fn` for functions, `{main}` at file level; n = the nth write
  of that property in the method, source order), with an informational `'line'`; a moved site is noted, a key that
  matches nothing is listed as stale. `ST_HINT_KEYS=1` prints every write site's key.
- The property evidence join: a write through `$this` in a subclass that only inherits the property now joins the
  declaring class's evidence (evidence is keyed by declaring class; before, such writes never joined and their kinds
  blocked the family). `ST_NO_DECL_JOIN=1` turns it off.

## Batch 26: certain receivers, certain locals in the property rule, evidence of uninstantiated classes

- certainKinds also reads a typed property (`$ship->name`) and calls a typed method (`$ship->getName()`) on a receiver
  that is certainly an own class (a typed parameter the body never writes, a certain local, a typed call), not only on
  `$this`: the property's declared type (PHP keeps it invariant below), the return types of the implementation found
  upwards and every override below (all must be typed). `?->` adds null. `ST_NO_RECV=1` turns it off.
- The property rule's kinds() falls back to certainLocal for a local that varKinds cannot place.
- propEv: a property read or a compound op on an object of a class no run instantiated (ShipSystem, Weapon) takes the
  evidence of every redeclaration below it (each must have some), not unknown. `ST_NO_CUR_DESC=1` turns it off.
- SITE_HINTS wildcards: `'*|*::method|prop#*'` matches every write of `prop` in every method of that name (any file or
  class) that has no exact entry (setAmmo, fire for `$ammunition`).
- tools/strict-types/hand-candidates.md: the 40 places where one hand decision types the most.

## Batch 27: hand typing

- ST_SKIP takes `'*::method'` (every class's declaration of the method): a hand-typed family the apply runs must not
  rewrite (getDamage, getDefensiveHitChangeMod / getDefensiveDamageMod, setAmmo). Hand types are still judged by
  `--check` like any written type.
- touchcheck.php skips the targets in tests/server/snapshot/touch/accepted.json (their made-up arguments are known not
  to be what a real caller passes).

## Batch 28: forwarded constructor params, mixed counted apart

- `ctor-forward.php <repo> [--dry] [paths]` (in the container): a constructor param passed as the plain variable to a
  top-level `parent::__construct(...)` (nothing that leaves the body before it), never written in the body, in a strict
  file, with a default the type takes, gets the ancestor constructor's type at that position. Every value that got
  through before already met that type at the parent call, so behaviour is kept (the same TypeError, a few lines
  earlier). Repeats to a fixed point. apply.php still leaves constructors alone; `--check` judges these types like any
  other: where the static rule saw a possible null at a `new X(...)` site (a `?int` ship / system id, a nullable turn)
  the type was widened to nullable by hand (the parent still refuses the null: the call failed before too).
- `scripts/untyped-count.php` counts written `mixed` / `?mixed` apart and prints the typed-not-mixed percentages
  (returns of all functions, and of the functions that can take a return type: constructors, destructors and __clone
  cannot).

## Batch 29: guarded and method forwards

- ctor-forward.php also accepts a param whose only writes are top-level `if ($p == 0) $p = <int/float literal>;` guards
  (no else / elseif) before the parent call, when the literal fits the parent's type. The guard used to turn null /
  false / "0" into the literal too: typed, those now throw; no call site passes one (check `new` sites when adding).
- `--methods`: the same rule for any method whose param is passed verbatim to `parent::sameMethod(...)` (a top-level
  statement, `return parent::m(...)` or `$x = parent::m(...)`), the type being the nearest ancestor declaration's.
  Skipped when an interface the class or an ancestor implements declares the method (own interfaces read from the
  source; of the built-ins only JsonSerializable is known, any other built-in interface skips), for magic methods, and
  when a descendant override already has a typed param there that does not take every member of the new type (PHP checks
  a signature against the nearest ancestor's, so an untyped middle class could have allowed a narrower one below it).

## Batch 30: AST family tools, the comment guard, call-site unknown receivers

All family tools work on the parsed AST (nikic/php-parser), never a regex: commented-out code is never typed. Each
prints what it typed (`--list <file>` writes it), takes `--dry`, has an off switch, and must leave `--check` 0 and
touchcheck 0. Run them in the re-apply loop (after a strip): passthrough, consensus, ctor-forward (`--methods`),
then apply runs to 0.
- `comments.php [--fix]`: the conversion must never edit a comment. Aligns each file's comment tokens with
  tools/strict-types/base by index; INS = a type written into commented-out code (`--fix` puts the base text back),
  OTHER / COUNT = hand edits to read. Batches 27 and 29 had typed 29 commented-out signatures; put back.
- `consensus.php` (ST_NO_CONSENSUS=1 off): an untyped override param whose family (the subtree of the topmost declaring
  ancestor) has exactly one type T on every typed declaration at that position, every ancestor declaration typed, no
  interface declaring the method, no duplicated class name, the param never written, a fitting default, and for a T with
  a scalar member no type-sensitive use in the body (`===`, concatenation / interpolation / echo, is_*(), json_encode,
  match, instanceof ...). The batch-28 rollPulses rule, general.
- `passthrough.php` (ST_NO_PASSTHROUGH=1 off): ctor-forward generalised. In a strict file, a param passed as the plain
  variable to a certain callee (own function, `new X`, `X::m()`, `parent::m()`, `$this->m()` / `self::` / `static::`
  when every override below has the same type there) in a call that always runs when the body gets that far (ptCalls:
  unconditional parts of the top-level statements before anything that can leave the body; not behind && / || / ?? /
  ?:, match arms, closures, nullsafe chains) takes that position's type. Never written; no bare float; method LSP checks
  as ctor-forward's. A value that got past that call before already met the type in a strict call.
- `familytype.php <repo> <method> <pos|r> <type> [--only A,B] [--except A,B] [--dry]`: hand family typing, every
  untyped declaration of the method (classes, interfaces, traits). Put the decision on ST_SKIP with its reason.
- `ctor-why.php [--list]`: why each untyped constructor param is left (parentless, coercive file, no parent call, not
  forwarded, written, parent untyped). `landscape.php [N]`: untyped params by method name / position with the typed
  declarations of the same name.
- apply.php / assign.php: a call site on an unknown receiver (`$x->m(..)` fanned out by name) joins a same-named
  method's evidence only when its sure kinds share a kind group with what that method was seen to receive there
  (ST_NO_UR_CALL=1 off; batch 22's rule for writes, now for calls), and never reaches a private method of another
  class (ST_NO_PRIV=1 off).

## Batch 31: hand constructors from their `new` sites

- apply.php leaves constructors alone; ctor-why.php lists why each is left. Parentless constructors were typed by hand
  from their `new` sites and the property / built-in they feed (DBManager: mysqli_connect / mysqli_select_db in a strict
  file; ChatMessage: the chat table's bind_result columns; the rules: GameRules' casts; AIView: AIConfig::seatLevel).
  Rules built from decoded JSON (TerrainDrift, DustAndMeteors, TerrainLayout, DustZone's spans) take `mixed`: the body
  checks is_array / casts and the value really can be any JSON kind.
- A "not forwarded" constructor param whose first statement stores it into a typed property of a strict file takes
  that property's type (NexusFighterArray / NexusMauler / BSGHypergun `$nrOfShots` -> defaultShots `int|float`).
- Making a coercive file strict lets ctor-forward.php reach its constructors: run it after strict.php `--add`
  (customEscalation.php: 15 params).
- A made-up touch argument that a coercive file now converts (LadderRule's int 1 -> true) shows as a changed return,
  not a TypeError: accept it in accepted.json with the real caller's cast as the reason.

## Batch 32: smoke games as evidence, ST_WHY, the touch-veto list

- `FV_COLLECT_SMOKE=<n>` (collect.sh, optional): after the suites and ai-driver, plays smoke games
  `FV_COLLECT_SMOKE_FIRST` (default 0) .. +n-1 on the instrumented copy (FV_SNAPSHOT_ROOT = the copy), at most 4 parallel
  jobs (`FV_COLLECT_SMOKE_JOBS`), each with `FV_TYPEREC_HOLD` (default 20000); their dumps go to the same out dir, so
  merge.php sums them with the suites'. Smoke games reach code the suites do not (every faction catalogue, map rules, the
  CPU seat). They are real runtime evidence: they create types as well as check them. A game that dies loses only its
  own dump; collect.sh prints the smoke report's last lines. The games stay in the local DB.
- `ST_WHY=<id part>` (apply.php): prints every static call site / return joined into a member's evidence, with its
  kinds (`ST_WHY=changefiringmode`): how a `--check` "seen" kind that no run produced is traced to its writer.
- `ST_TOUCH_VETO_LIST=<file>` (apply.php): appends each param the touch-test veto kept untyped (inferred kinds, the touch
  argument's kind).

## Batch 33: the possible-null rule (opt-in)

- `ST_MAYNULL=1` (assign.php `maybe()`): in the narrow rule a value that MAY be null widens a parameter / return to
  nullable, as a possible float does (batch 19): a ternary / `??` / match with a null arm next to an unknown one, a
  local or param with a null write or a nullable type next to unknown writes. `ST_MAYNULL_CALLS=1` also counts an
  own call whose type or evidence returns null. Batch 35 applied the widening and made it the DEFAULT:
  `ST_MAYNULL=0` turns it off (to measure it). `ST_MAYNULL_CALLS` stays off (batch 34: its callers exclude null first).
- smoke.php: the human slots' limit is 50,000 (random catalogue fleets were refused as too expensive); the CPU slot
  keeps the drawn points.

## Batch 36: restore lost types by widening in place (restore.php)

    php tools/strict-types/restore.php <repo> <oldRepo> [--dry] [--list f]    # old tree: e.g. `git archive <commit> source/server`
    php tools/strict-types/restore.php <repo> --widen <file> [--dry] [--list f]

- Restore: every param / return typed in the old tree and untyped now (same file, class, method, position, param name)
  gets the old type, kept LSP-safe over the own classes and interfaces (a param needs every ancestor declaration typed
  and takes their union; a return needs every override below typed and inside it, and must fit every typed ancestor),
  to a fixed point. Constructors are not checked against ancestors; trait methods and duplicated class names are left.
- Widen: lines `Class::method#p<i> kinds` / `Class::method#r kinds` add kinds to that declaration and to every typed
  override below (param) or typed ancestor above (return). Turn `--check` output into such lines and repeat
  check / widen until `--check` is 0. Never strip and re-apply to repair a contradiction: the strip loses the types
  nobody re-derives (batch 35).

## Batch 37: the scenarios suite, folding old evidence in, the touch veto off switch

- collect.sh also runs tests/server/snapshot/scenarios.php. `FV_COLLECT_BASE=<types.json>`: merge.php folds that earlier
  collect in (its 4th argument), e.g. the smoke-game evidence, instead of replaying the games. Only while the source
  lines have not moved since it was collected (write sites are keyed by file:line; type insertions keep lines).
- `ST_NO_TOUCH_VETO=1` (apply.php): types the call-site-inferred params the touch veto would keep untyped; then accept
  each touch / touchcheck regression in accepted.json with the callers as the reason.


## Batch 38: typed overrides join retPlan, the return buckets

- retPlan (apply.php) used to give up on a parent whose override below was already typed (typed in an earlier run while
  the parent was not: an add-only apply never revisits). Now such an override joins by its declared type (it and every
  override below it already return within it), so the parent takes the union of its own evidence and that type and is
  never narrower. `ST_NO_TYPED_BELOW=1` turns it off.
- `ST_RET_WHY=<file>` (apply.php): one line per untyped return in the targets with why retPlan left it (never ran with an
  uncertain `return` by its shape, body may end without a value, override below, kinds not expressible, ...) or `planned`.

## Batch 39: explicit null returns, trailing comments, for-init locals

- `explicit-null.php <repo> [--dry] [--list f] [paths]` (AST; `ST_NO_EXPLICIT_NULL=1` off): in a named function with a
  value return and no return type (not by-ref, not a generator, not a constructor), bare `return;` -> `return null;`
  and a reachable end gets `return null; ` before the closing brace on the same line (lines kept for the evidence).
  Behaviour unchanged (PHP returned null anyway); then apply runs type the return `?T`. Run it before the apply loop.
- `terminates()` (apply.php, explicit-null.php) drops trailing `Stmt\Nop`s: php-parser makes a comment after the last
  statement a Nop, which made "ends in return" bodies look like they could fall through.
- certainLocal: a top-level `for` whose init assigns the local first is a definition (`ST_NO_FOR_INIT=1` off).
- collect.sh with smoke games: `FV_COLLECT_SMOKE_JOBS=2` while the user's instance runs (4 instrumented games were
  OOM-killed in batch 38); 12 games took ~16 min.

## Batch 40: definite assignment in arms and loops, property inference from write sites, the param buckets

- certainLocal: the defining statement may also be an if / elseif / else, a switch with a default, or a try whose every
  catch defines the local or leaves (`return` / `throw`), each arm defining it before any other mention (`$definesList`;
  a break / continue / goto before the definition fails it; `ST_NO_ARMS=1` off). And a local that lives in one top-level
  loop: the loop header and everything after the loop never mention it, and the body defines it before any other
  mention (a `continue` before that is fine: the next iteration defines it again; `ST_NO_LOOP_LOCAL=1` off).
  `ST_LOCAL_WHY=<file>` appends one line per local certainLocal gives up on, with the reason (and the first statement's
  kind when it is not a definition).
- Properties no run instantiated (no evidence in the whole family; `ST_NO_PROP_INFER=1` off): assign.php
  `propStaticKinds` takes the union of the CERTAIN kinds (certainKinds, not the evidence-fed `kinds()`) of every write
  site in the family plus the defaults: `=` of a certain value, element writes (array), `.=` (string), ++ / -- (int),
  `+=` / `-=` / `*=` of a certain int / float; any other write (by-ref, foreach / list target, a site of uncertain kind)
  and a dynamic-name site that never ran block it. Unknown-receiver sites count as in the static rule.
- `ST_PARAM_WHY=<file>` (apply.php): one line per untyped param in the targets with why paramPlan left it; an
  uncertain call-site argument names its shape (local, param, `$x->p`, array read, `$x->m()` ...).


## Batch 41: outside calls by class, the instanceof guard (opt-in)

- inferParam's "called outside source/server": a `Name::m(` call outside source/server with a literal class name blocks
  only the m of Name's lineage (Name, its ancestors, its descendants); `->m(`, `self::` / `static::` / `$x::` calls and
  strings still block every m of that name (`ST_NO_EXT_CLASS=1` off).
- `ST_GUARD=1` (opt-in, assign.php guardMap): certainKinds takes a variable inside `if ($x instanceof T [&& ..])` or after
  `if (!$x instanceof T [|| ..]) { ..; continue|break|return|throw; }` as a T when the guarded region cannot write it.
  Off by default: on, `--check` lists 26 contradictions on older families (findings, batch 41).
- Entry points are typed by hand from source/public's callers; the live check is now the endpoint suite below.

## The endpoint suite (REQUIRED gate for every typing batch, 2026-12-19)

    sh tests/server/endpoints/run.sh       # the lab (fvlab-php-1, http://nginx inside it), ~15 s, exit 0 = green
    sh tests/server/endpoints/base.sh      # the same against the base tree (REF of base.sh), ~70 s; re-points the lab

The snapshot suites and smoke games call Manager directly with arrays; the pages pass `$_GET` strings, null turns,
activeship -1 / "-1" and JSON bodies. tests/server/endpoints/endpoints.php drives the REAL source/public/*.php over HTTP
(curl, cookie jars) as the TS client calls them: logins, the game lists, create game, take / leave / retake a slot, the
lobby and game pages (with and without turn / activeship), the gamedata.php poll (activeship -1, a string, an empty
turn), randomFleet, chat, saved fleets, the buy (Ready), the CPU fleet's autoCompose, and two whole turns against the
CPU (Deployment, Initial Orders, Movement, Firing; the player's orders from the CPU deciders, tests/server/endpoints/
orders.php, POSTed as the client posts them), with saveOrders save / clear, mineSweep, gravRotate, autoDeploy, replay.
It fails on HTTP >= 500, PHP error text in a reply, a JSON endpoint that does not parse, and any TypeError / fatal /
Uncaught line the PHP error log got during the run. Game-rule `{"error": ..}` replies are printed as notes and pass.
A failure that base.sh does not show is a typing bug: widen in place. base.sh keeps the lab's /tmp/fvtypes*/types.json
across the re-point (recreated containers lose /tmp).

## Batch 42: durable evidence, the guard rule judged

- Evidence lives in `tools/strict-types/.evidence/` (gitignored; collect.sh's default, merge.php creates the folder).
  Current: types42.json (suites + ai-driver + 12 smoke games + types41). Pass it to apply.php / --check as
  `tools/strict-types/.evidence/types42.json` (relative to /usr/src/current).
- ST_GUARD stays opt-in: two groups of contradictions remain (findings batch 42). New ST_SKIP entries:
  PhasedGraviticTorpedo::getPhasingShield, EnergyDrainingField::$radius / $boostRadiusBonus, ThoughtShield::$defenceMod;
  SITE_HINTS `keep` for MovementGamePhase::process's requiredThrust / assignedThrust copies.


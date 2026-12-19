# Wire contract test

Run it in the lab instance (`fvlab-php-1`, see .claude/skills/lab-instance), not the main `fieryvoid-php-1`.

Checks that the JSON the PHP server sends matches the client's TS types (source/public/client-ts/types), with no
browser and no client build. Mismatch list and classes: tools/wire/MISMATCHES.md.

## Run

    docker exec -w /usr/src/current fvlab-php-1 php tests/wire/corpus.php   # the corpus, ~15 s
    yarn test:wire                                                                # schema + check, ~5 s

(In a worktree, `-w` is the worktree's path inside the container, e.g. /usr/src/current/.claude/worktrees/<name>.)
Exit 0 when every mismatch group is in `baseline.json`; a NEW group fails and is printed with a count, an example
value and where it came from. A group that disappeared is printed as `gone`; then rewrite the baseline. Like
tests/server/snapshot/touch/accepted.json, the baseline is what we know and accept today, not what is right.

    node tests/wire/check.mjs --update    rewrite baseline.json (after fixing a mismatch, or accepting a new one)
    node tests/wire/check.mjs --report    write tools/wire/report.json: every group, count, sources, example

## How it works

- **Corpus** (`corpus.php`, into `tests/wire/corpus/`, gitignored, ~150 MB raw, regenerated on demand so it always
  follows the server code): the raw reply text, never decoded and re-encoded, of
  - every step of the recorded games (tests/server/snapshot/games: replayed from their tapes as run.php does;
    polls are Manager::getTacGamedataJSON, submits submitTacGamedata) - `step-raw.php`;
  - every ship class through the gamedata.php suite's two in-memory games (fresh / damaged), encoded as Manager
    encodes (JSON_NUMERIC_CHECK) - `classes-raw.php`, which loads the suite's own helpers;
  - the lobby's blueprint files, as generateStaticShipFile.php makes them - `blueprints-raw.php`.
- **Schema** (`tools/wire/schema.mjs` -> `tools/wire/wire.schema.json`, gitignored): ts-json-schema-generator
  (pinned) over `tools/wire/wire-types.ts`, which only picks the roots from the client's types. Extra server fields
  are allowed (the types list what the client reads). Ship and system roots are Partial: each is half of what the
  client merges (blueprint + compacted server JSON), so only the types of fields that are sent are checked.
- **Check** (`check.mjs`, ajv, pinned): gamedata root, each ship, each system (a craft, `fighter: true`, as
  FighterData, its weapons as systems). `PhpMap<T>` also accepts a list of T (a PHP array keyed 0..n, `[]` when empty) and `PhpObject<T>` also `[]` (types/ship.ts says so). Groups:
  root + path with indexes, ids and "q,r" keys as `*`, + what arrived.

## Mutation check

`WIRE_MUTATE=1` makes step-raw.php send every ship id as a string:

    docker exec -e WIRE_MUTATE=1 -w /usr/src/current fvlab-php-1 php tests/wire/corpus.php games
    yarn test:wire          # FAIL: NEW ship.id: got string
    docker exec -w /usr/src/current fvlab-php-1 php tests/wire/corpus.php games   # restore

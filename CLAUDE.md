# FieryVoid

Shared instructions for anyone working on FieryVoid with Claude. Put personal preferences
(git workflow, what Claude may run, your shell) in CLAUDE.local.md, which is gitignored.

## Rules
- Never edit source/autoload.php by hand; phpab regenerates it during the build.
- Do not edit generated bundles (*.bundle.js); the build regenerates them.

## Client is TypeScript
- The client has been converted from JavaScript to TypeScript. ALL client changes go in the
  TypeScript source only: source/public/client-ts/ (.ts/.tsx).
- Never edit the legacy JavaScript client (source/public/client/): it is kept only as a
  backup and will be retired.
- Before client work, load the ts-port skill (.claude/skills/ts-port).

## Layout
- PHP server code: source/server/model/ (weapons in source/server/model/weapons/).
- Every PHP system class needs a matching client class (in the TypeScript client).
- Legacy JS client (reference only, do not edit): source/public/client/. Hex-target colours there
  were modeMap and modeColorMap in renderer/icon/BallisticIconContainer.js, keyed by firing-mode name.

## Build and debugging
- Build: .\scripts\fvbuild.ps1  (use -Server for PHP-only changes). It finds the php container
  itself, whatever your checkout folder is called.
- In the php container the repo is mounted at /usr/src/current. /usr/src/fieryvoid is a copy
  the container makes at start, and the local site serves from it; refresh it with fvbuild.ps1 -Sync.
  Run commands in /usr/src/current, or their output never reaches the repo.
- Syntax check a PHP file (run from the repo root):
  docker compose exec -w /usr/src/current php php -l source/server/model/weapons/customNexus.php
- If the build fails silently, get the real error with:
  docker compose exec -w /usr/src/current php php -d log_errors=1 -d error_log=/dev/stderr -d error_reporting=E_ALL generateStaticShipFile.php

## Tests
- New features and bug fixes come with tests:
  - client changes: a vitest test in tests/client/;
  - server rules: a scenario in tests/server/snapshot/scenarios/, or a case in the firing / gamedata suites;
  - new pages or AJAX endpoints: a step in the endpoint suite (tests/server/endpoints/).
- Before committing, run the existing tests and keep them passing:
  - client: `npm test` and `npm run typecheck`;
  - server: the snapshot suites (run, classes, firing, gamedata, touch, scenarios); see tests/server/snapshot/README.md;
  - when changing pages or the JSON sent to the client: the endpoint suite and `npm run test:wire`.
- How to run them, read a failure, re-record and add a scenario: the server-tests skill
  (.claude/skills/server-tests/SKILL.md). The release workflow (.github/workflows/release.yml) runs the client tests,
  the six snapshot suites and the wire test, and builds no package when one fails; the endpoint suite is run by hand.
- Keep the tests up to date. When a change alters behaviour on purpose, update the test or re-record the snapshot
  in the same commit and say why in the commit message. Never re-record a snapshot to hide a difference you did
  not expect: find out why it changed first.

## Local notes
- Temporary local notes, plans, drafts and other files that must not go to git go in localNotes/ at the repo
  root. The folder is in .gitignore; create it if it is missing. Don't put such files anywhere else in the repo.

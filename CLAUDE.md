# FieryVoid

## Rules
- Never run any git commands. I manage branches and commits myself in GitHub Desktop.
- Do not touch the database or run DB scripts. I apply DB updates myself in MySQL Workbench.
- Do not delete files. If a file should go, tell me and I will remove it.
- Never edit source/autoload.php by hand; phpab regenerates it during the build.
- Ask before changing more than the files needed for the task at hand.

## Client is TypeScript
- The client has been converted from JavaScript to TypeScript. ALL client changes go in the
  TypeScript source only. Never edit the legacy JavaScript client: it is kept only as a
  backup and will be retired.
- Do not edit generated bundles (*.bundle.js); the build regenerates them.
- TypeScript client location: (to be filled in)

## Layout
- PHP server code: source/server/model/ (weapons in source/server/model/weapons/).
- Every PHP system class needs a matching client class (in the TypeScript client).
- Legacy JS client (reference only, do not edit): source/public/client/. Hex-target colours there
  were modeMap and modeColorMap in renderer/icon/BallisticIconContainer.js, keyed by firing-mode name.

## Build and debugging
- Shell is PowerShell on Windows. Use real values in commands, never angle-bracket placeholders.
- Build: .\scripts\fvbuild.ps1  (use -Server for PHP-only changes)
- PHP container: fieryvoid-php-1. Repo is mounted at /usr/src/fieryvoid; static ship
  generation runs in /usr/src/current.
- Syntax check a PHP file:
  docker exec fieryvoid-php-1 php -l /usr/src/fieryvoid/source/server/model/weapons/customNexus.php
- If the build fails silently, get the real error with:
  docker exec -w /usr/src/current fieryvoid-php-1 php -d log_errors=1 -d error_log=/dev/stderr -d error_reporting=E_ALL generateStaticShipFile.php

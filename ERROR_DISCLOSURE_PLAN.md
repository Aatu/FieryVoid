# Error Disclosure Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> ⛔ **FV house rules override the skill:** NEVER `git commit` (the user reviews and commits by hand), never
> `git add -A`, never commit the two `*.legacy.bundle.js` files. Every "Commit" step below is **"stop and report"**.

⚠️ **PUBLIC REPO.** `Aatu/FieryVoid` is public. Task 1 names a live information leak: deploy Task 1 to
`fieryvoid.eu/game/` (and `/testInstance/`) **before** this file or the change is pushed to GitHub.

**Goal:** No request - erroring or not - sends a player the server's file paths, PHP configuration, PHP-internal
error text or stack traces; every error a player sees carries only a log id that finds the full entry in
`fieryvoid.log`.

**Architecture:** Turn display off in code (not only in the host's php.ini), make the global exception handler
print a fixed message with the log id, drop `file`/`line` from every JSON error reply, widen
`Debug::clientMessage` from "database errors" to "every PHP-internal error", and delete the `phpinfo()` pages.

**Tech Stack:** PHP 8.4 (live: LiteSpeed LSAPI behind nginx; local: php-fpm in Docker), jQuery client.

**Spec:** the 2026-12-03 audit (memory `project_sql_injection_fix_2026_11`, section "2026-12-03 follow-up audit").
Question it answers: *"I've commented out `ini_set('display_errors',1)` in global.php. Is that sufficient to prevent
a disclosure leak when a page errors?"* - No, for the six reasons the tasks below close.

## Status

| # | task | status |
|---|---|---|
| 1 | delete the `phpinfo()` pages | ✅ BUILT 2026-12-03 (uncommitted) - live deletion: Task 7 |
| 2 | global.php: display off in code, handler prints a log id only | ✅ BUILT 2026-12-03 (uncommitted) |
| 3 | no `file` / `line` in JSON error replies (4 endpoints + 5 Manager catches) | ✅ BUILT 2026-12-03 (uncommitted) |
| 4 | `Debug::clientMessage` masks every PHP-internal error, not only DB ones | ✅ BUILT 2026-12-03 (uncommitted) |
| 5 | redact passwords from the logged request | ✅ BUILT 2026-12-03 (uncommitted) |
| 6 | logout.php stops switching display on; guard_debug.php behind MaintenanceGate | ✅ BUILT 2026-12-03 (uncommitted) |
| 7 | live checks after deploy (the user) | ⏳ after deploy |

Regression harness (git-ignored): `bash tests/security/errorDisclosure/run-tests.sh [task numbers]` - a throwaway
`fv-phpcheck:8.4` container, repo read-only, real HTTP via `php -S`; 25 checks, all PASS on 2026-12-03 (every one
that tests a fix watched FAIL first). `php -S` serves index.php for ANY missing file, so the info.php 404 is a live check.

## Global Constraints

- The message a player sees for any non-game error is exactly: `A server error occurred (log id <id>).`
  where `<id>` is the value `Debug::error($e)` returns. Keep `Debug::clientMessage`'s existing DB wording
  (`A database error occurred on the server (log id <id>).`) unchanged - players have seen it.
- App-thrown `Exception` messages (game rules: "Turn already submitted or wrong user", "Unexpected orders", ...)
  keep reaching the player verbatim. Only PHP-internal errors are masked.
- Nothing is lost for debugging: `fieryvoid.log` keeps message, file, line, trace and cause chain exactly as now.
- New catch sites follow the existing rule: client-facing text comes from `Debug::clientMessage($e)`, never `getMessage()`.

## Review Focus

1. **A jQuery AJAX call that fails after this lands** (gamedata.php POST throwing an `Error`, not an `Exception`): the
   global handler must answer JSON `{"error": ..., "logid": ...}` so `confirm.js:2378` can still show the log id -
   pinned by Task 2's `ajaxGetsJson` test.
2. **A fatal error PHP's handlers cannot catch** (memory exhaustion - LiteSpeed's lsphp limits make it likely, see
   `reference_fv_live_litespeed`): the body must carry no path - pinned by Task 2's `fatalShowsNoPath` test.
3. **An app message that happens to be an `ErrorException` on purpose**: none exists today (the only `new ErrorException`
   are the three error handlers) - Task 4's step 1 re-greps so a new one is noticed.
4. **Files that never include global.php** (logout.php, ladder.php, recentgames.php, combatLog.php, declarations.php,
   shaders.php, table.php; chat.php / helper.php are fragments): they rely on the host's setting - Task 7 checks it.
5. **A deploy that uploads but never deletes**: Task 1's deletion must reach the live server - Task 7 requests the URL.

---

### Task 1: Delete the phpinfo() pages

**Files:**
- Delete: `source/public/info.php` (the whole file is `phpinfo();` - full PHP config, server paths, environment, and
  the visitor's own cookies, which turns any XSS into session theft despite HttpOnly)
- Delete: `source/server/handlers/phpinfo.php` (same one line; not web-reachable if `server/` is outside the web root,
  but nothing needs it)

- [ ] **Step 1:** `grep -rn "info.php\|phpinfo" source --include=*.php --include=*.js | grep -v bundle` - expected: no hits
  after the deletion (none existed on 2026-12-03 besides the two files).
- [ ] **Step 2:** Delete both files, and the same two in `C:\FV_env\DouglasChanges` when carrying the change over.
- [ ] **Step 3:** Stop and report.

### Task 2: global.php - display off in code; the handler prints a log id only

**Files:**
- Modify: `source/public/global.php:1-21`
- Test: `source/public/__errtest.php` (temporary, local only - delete in Step 5)

**Interfaces:**
- Produces: the handler's reply shape `{"error": "A server error occurred (log id <id>).", "logid": "<id>"}` for
  AJAX, the same sentence as plain text otherwise.

- [ ] **Step 1: Write the temporary probe** `source/public/__errtest.php`: `require_once 'global.php';` then by
  `?case=`: `throw` → `throw new Exception('SECRET-MSG');`, `error` → `strlen();` (an ArgumentCountError),
  `fatal` → `ini_set('memory_limit','16M'); str_repeat('x', 64 * 1024 * 1024);`.
- [ ] **Step 2: Run against the CURRENT code** (local stack, after `scripts/fvbuild.ps1 -Sync`):
  `curl -s "http://localhost/__errtest.php?case=throw"` - expected today: empty body (display is off locally) - this is
  the "host decides" behaviour. Then temporarily `ini_set('display_errors','1')` in the probe and see message + trace
  come back: the leak the task closes.
- [ ] **Step 3: Implement** in global.php:
  - first executable lines, before `compression_helper.php`: `ini_set('display_errors', '0');`
    `ini_set('display_startup_errors', '0');` `ini_set('log_errors', '1');`
  - the exception handler: `$logid = Debug::error($e);` then, if `!headers_sent()`, `http_response_code(500)`;
    answer JSON (with `Content-Type: application/json; charset=utf-8`) when
    `($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') === 'XMLHttpRequest'` or the `Accept` header contains `application/json`,
    else the plain sentence. Remove the `ini_get('display_errors')` branch and its echo of message and trace entirely
    (`ini_get` returns the raw string, so `stderr` or a `php_value display_errors Off` read as TRUE).
- [ ] **Step 4: Run the probe again** - expected for all three cases: no `SECRET-MSG`, no `/usr/src` path, no `#0`
  trace line. `throw`/`error`: the sentence with a log id, and that id is in `source/logs/fieryvoid.log`;
  `curl -H "X-Requested-With: XMLHttpRequest"` returns parseable JSON with `logid` (**ajaxGetsJson**); `fatal`:
  a 500 with an empty or path-free body (**fatalShowsNoPath**).
- [ ] **Step 5:** Delete `__errtest.php` (and from `/usr/src/fieryvoid` via `fvbuild -Sync`). Stop and report.

### Task 3: No file / line in JSON error replies

**Files:**
- Modify: `source/public/gamedata.php:180-181`, `source/public/chatdata.php:171-172`,
  `source/public/gamelobbyloader.php:135-136`, `source/public/saveFleet.php:60-61`
- Modify: `source/server/controller/Manager.php` catches at 284 (`getGameLobbyDataJSON`), 887 (`getTacGamedata`),
  1000 (`getTacGamedataJSON`), 1036 (`getReplayGameData`), 1193 (`submitSavedFleet`)

- [ ] **Step 1:** `grep -rn "getFile()\|getLine()" source/public source/server/controller` - expected now: the 9 sites.
- [ ] **Step 2:** Delete the `file` and `line` keys at all 9 (keep `error`, `code`, `logid`). The client reads only
  `logid` (`client/UI/confirm.js:2378`; no client code reads `.file`/`.line` - checked 2026-12-03).
- [ ] **Step 3:** Re-run Step 1's grep - expected: no hits (`Debug::error`, in `source/server/lib`, keeps writing file
  and line to the log). `php -l` the six files. Stop and report.

### Task 4: Debug::clientMessage masks every PHP-internal error

**Files:**
- Modify: `source/server/lib/Debug.php` - `clientMessage($e)` and a new `isInternalError($e)`
- Test: scratch script (stdin to `fv-phpcheck:8.4`, DB-free - see `howto_test_other_php_versions`)

**Interfaces:**
- Produces: `Debug::isInternalError(Throwable $e): bool` - true for `ErrorException` (a PHP warning/notice the three
  error handlers turned into an exception) and for `Error` (TypeError, ArgumentCountError, ...); false for a plain
  `Exception` an app `throw` made.

- [ ] **Step 1: Write the failing test:** `clientMessage(new ErrorException('include(/home/u/x.php): Failed to open stream'))`
  contains `log id` and not `/home`; `clientMessage(new TypeError('Cannot assign string to property BaseShip::$id'))`
  contains `log id` and not `BaseShip`; `clientMessage(new Exception('Turn already submitted or wrong user'))` ===
  that text; the DB case (`new Exception('DBManager: x')`) still returns the database sentence. Also re-run
  `grep -rn "new ErrorException" source` - expected: only the three error handlers (global.php, Manager.php,
  ChatManager.php/HelpManager.php) - Review Focus 3.
- [ ] **Step 2:** Run it - expected: the first two FAIL (they return the raw text today).
- [ ] **Step 3: Implement** `isInternalError`; in `clientMessage`, after the DB test, return
  `"A server error occurred (log id $logid)."` (logid from `self::error($e)`, memoised) when it is true.
- [ ] **Step 4:** Run - expected: all PASS. Stop and report.

### Task 5: Redact passwords from the logged request

**Files:**
- Modify: `source/server/lib/Debug.php` - `doLog()` and a new `redactRequest(array $request): array`
- Test: the Task 4 scratch script

**Interfaces:**
- Produces: `Debug::redactRequest(array $request): array` - every key matching `/pass/i` (covers `pass`, `passold`,
  `passnew`, `passnew2`, `password`, `gamePassword`) becomes `'[redacted]'`, recursively for nested arrays; other
  keys unchanged.

- [ ] **Step 1: Failing test:** `redactRequest(['user'=>'a','pass'=>'s1','data'=>['gamePassword'=>'s2']])` ===
  `['user'=>'a','pass'=>'[redacted]','data'=>['gamePassword'=>'[redacted]']]`.
- [ ] **Step 2:** Run - expected FAIL (undefined method).
- [ ] **Step 3:** Implement; `doLog` json-encodes `self::redactRequest($_REQUEST)` instead of `$_REQUEST`.
- [ ] **Step 4:** Run - expected PASS. Stop and report.

### Task 6: logout.php and guard_debug.php

**Files:**
- Modify: `source/public/logout.php:2-3` - delete `ini_set('display_errors',1);` and `error_reporting(E_ALL);`
  (the file has no global.php, so this was the one page that forced display ON).
- Modify: `source/public/guard_debug.php` - after `require_once 'global.php';` add
  `MaintenanceGate::requireAccess('Load guard diagnostics');` (same pattern as `aiBenchmark.php:20`).

- [ ] **Step 1:** Local: `curl -i http://localhost/guard_debug.php` - expected now 200 with the diagnostics.
- [ ] **Step 2:** Make both edits; `fvbuild -Sync`.
- [ ] **Step 3:** Re-run Step 1 - expected **404** (MaintenanceGate answers 404, `arch_maintenance_gate`); with the key
  - 200. Log out in a browser - still lands on index.php. Stop and report.

### Task 7: Live checks after deploy (the user)

- [ ] `https://fieryvoid.eu/game/info.php` and `/testInstance/info.php` → **404**. If 200, the deploy uploads without
  deleting: remove the file on the server by hand.
- [ ] `https://fieryvoid.eu/game/logs/fieryvoid.log` and `https://fieryvoid.eu/logs/fieryvoid.log` → 404/403 (the log
  holds request bodies and session data; it must sit outside the web root).
- [ ] Host panel → PHP settings: `display_errors` **Off** (covers the files in Review Focus 4 that skip global.php).

## Not in this plan (found in passing, 2026-12-03)

- Reflected XSS: `game.php` hands `?gameid=` raw to `chat.php:1026` (`gameid:<?php print($chatgameid) ?>`, inside an
  HTML comment that `-->` escapes). One `(int)` - separate change.
- Ship names written unescaped into server-built combat-log HTML (`shipLink` in GravityWells / Officers /
  specialWeapons, EMStorm) - possible stored XSS; client escaping not checked.

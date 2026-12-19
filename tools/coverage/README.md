# Line coverage: what the smoke games and the snapshot suites really run

PCOV line coverage of `source/server`, recorded in the LAB instance only (`fvlab-php-1`, which has PCOV off by
default; see `.claude/skills/lab-instance`). The main question it answers: which systems the CPU fields but never
uses (the deciders do not error on exotic systems, they just leave them alone).

## Run

On the host, from the repository root, with the lab serving this tree:

    sh tools/coverage/run.sh 400 48 8      # smoke games 400..447 (8 jobs) + the five suites + the report
    sh tools/coverage/run.sh suites        # only the suites, then the report
    sh tools/coverage/run.sh report        # only the report, from the dumps in the container's /tmp/fvcov

Output: `tools/coverage/COVERAGE.md` (committed summary) and `tools/coverage/out/coverage.json` (gitignored: per file,
per class, per fielded system class, the gaps). PCOV overhead: play the same game numbers without coverage into
`/tmp/fvnocov` (`sh tools/strict-types/smoke.sh 400 8 8 /tmp/fvnocov`) before the report and it adds a timing table.

## How it works

- `ini/pcov.ini` turns PCOV on and sets `auto_prepend_file=prepend.php`. A process gets it through
  `PHP_INI_SCAN_DIR=:/usr/src/current/tools/coverage/ini` (the leading `:` keeps the image's own conf.d), and child
  processes inherit it, so `run.php`'s per-step processes and `gamedata.php -j8` are covered too.
- `prepend.php` calls `\pcov\start()` (pcov.enabled alone records nothing with PCOV 1.0.12 / PHP 8.4) and, as the
  very last shutdown function, writes `\pcov\collect()`: with `FV_COV_DIR` one dump per process (a smoke game), with
  `FV_COV_FILE` merged into one file under flock (a suite's many steps). Format: `serialize([file => [line => 1|-1]])`.
- `smoke.sh` with `FV_COV=<dir>` passes both settings into the container. With `FV_COV_DIR` set, `smoke.php` also
  records each game's fleets (ship class, faction, system classes) in `<n>.json` (`fleet`); `seconds` is always there.
- `report.php` merges (a line ran if any dump says 1), maps lines to classes and methods by reflection, reads each
  smoke game's fire orders from the lab database, and judges every system class that appeared in a smoke fleet:
  - a weapon is **used** when it has fire orders (the deciders call `calculateHitBase` / `getDamage` on weapons
    they then do not fire, so its own methods are not proof);
  - another system is **used** when one of its own non-passive, non-getter, non-housekeeping methods ran; a
    data-only subclass is judged by the nearest ancestor with code ("via"). The method lists (`COV_PASSIVE`,
    `COV_HOUSEKEEPING`, the getter rule) are at the top of section 4 of report.php.
- The suites: `run`, `classes`, `firing`, `gamedata`, `scenarios` (`touch` is left out: it calls everything on purpose).

Limits: PCOV records whether a line ran, not for which class, so shared code inherited from a base (Weapon::fire)
cannot be split by subclass; that is why weapons are judged by fire orders. Files no process loaded have no known
executable lines and are counted apart.

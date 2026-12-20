# Server snapshot tests

They guard the PHP game server's behaviour while it is refactored (the strict-types conversion first). Each test is
a recorded game: the orders the players posted, step by step, and what the server answered and wrote to the
database at each step. A run replays the steps against the current code and compares. No browser, web server or
MySQL is needed to run them; the recorded files are all there is.

## Run

In the PHP container, from the repository root (the host checkout is mounted at `/usr/src/current`):

    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/run.php

`run.php <name>` runs one game. Exit 0 when every step matches. Steps are independent (each replays its own tape), so
run.php runs 8 at a time (`-jN` to change it): the twelve games (277 steps) take about 4 seconds. The fixtures are
about 5.7 MB.

A failure names the step and the first difference: either a statement the server sent to the database that is not
the recorded one (the SQL and its values, side by side), or a path in the reply that differs.

## How it works

- **Steps** (`games/<name>/steps.json`): a `submit` is a player's POST to gamedata.php (turn, phase, activeship and
  the ships JSON a client sends) and runs `Manager::submitTacGamedata`; a `poll` is a player's GET, which runs
  `Manager::getTacGamedataJSON` and so also advances the game when the phase is ready. Each step runs in its own
  PHP process (`step.php`), as each request does on the server, with `apc.enable_cli=1`.
- **The database seam** (`Tape.php`): DBManager reaches the database only through its `$this->connection`, so the
  tests put a `TapeConnection` there (DBManager is built without its constructor, by reflection). Recording, it
  passes every statement to MySQL and keeps the answer on the step's tape (`tape/NNN.json.gz`). Replaying, each
  statement must be the next one on the tape, same SQL and same values, and is answered from it.
- **The snapshot** (`expected/NNN.json.gz`): the step's reply (decoded, keys sorted, `last_update` and log ids
  dropped) and the list of database writes (INSERT / UPDATE / DELETE with their values, and the transaction calls).
  Polls give the whole gamedata as that player sees it, so there is one after every phase.
- **Dice**: every roll of the rules goes through `Dice::randomInt` (`source/server/lib/dice.php`); a step seeds
  `mt_srand(seed * 1000 + step)` and sets `Dice::$seeded`, so random_int, mt_rand, rand, array_rand and shuffle all
  come from the one seeded generator, when recording and when replaying.

## The endpoint suite (required with these suites)

The suites call Manager directly and never pass what the pages pass. `sh tests/server/endpoints/run.sh` (host, lab
instance) drives the real source/public/*.php over HTTP as the TS client does, through two whole turns against the CPU;
`sh tests/server/endpoints/base.sh` runs it against the base tree. It is a REQUIRED gate for every typing batch next to
the six suites (run, classes, firing, gamedata, touch, scenarios); details in tools/strict-types/README.md.

## Coverage

    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/coverage.php [--json]

Reads the tapes and snapshots (replays nothing) and lists, per weapon or system class, the fire orders it made, the
shots and hits, interceptions, damage dealt and taken, systems destroyed and criticals (by kind); then the weapon
classes that never fired in any game, to aim the next recordings. Name games to report only those. The weapon classes counted are the ones some
ship or flight class mounts (read from the class snapshots, `classes/`), so base and helper classes no ship carries
(Ammo, AmmoMag, TestGun ...) are left out of the "never fired" list.

## Update the snapshots

When a change is meant to change the server's answers (a rules fix):

    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/run.php --update

This rewrites `expected/` from the current code. It cannot help when the code now sends the database different
statements (the tape no longer fits): then the game has to be recorded again, see below. Check the diff of what
changed before committing it.

## Add a game (record)

Recording plays a game on the local MySQL and **changes it there**: use a local test game you do not mind
advancing. Every player is played by the CPU opponent's deciders (the same orders a client would post).

    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/record.php <name> <gameid> [turns] [seed]

It stops at Initial Orders of the turn `turns` (default 1) after the one the game is in. `FV_CPU_LEVEL=hard` plays the
deciders at another level (stored in scenario.json). For the strict-types conversion, record against the pre-typing tree:
`FV_SNAPSHOT_ROOT=<repo>/tools/strict-types/base` (the Docker config is read from this checkout). Commit
`games/<name>/` whole. To record a game again later the game has to be back where it was: restore it from a dump
(tests/client/data) first.

A game still in its LOBBY can be recorded from the purchase on: `FV_LOBBY_FLEETS=<file>` names a JSON file
`{userid: [lobby entries]}` (the units as the lobby posts them: phpclass, slot, team, enhancementOptions with numberTaken,
bulkBuy, flightSize ...); each player's fleet is one submit step (BuyingGamePhase::process), then every player polls.

## Games

| name | game | covers |
|---|---|---|
| game4315-deploy | 4315 (210 Primus, Demos vs 211 G'Quan, Katoc), turn 1 Deployment -> turn 3 | Deployment orders and phase, turns 1 and 2 at long range (Battle and Heavy Laser shots miss, an Energy Mine hits, criticals) |
| game4506-turn3-fighters | 4506 "Fighter Mission Test" (210 4 Starfury flights + Omega vs 211 3 Frazi flights + Gorith), turn 3 -> 5 | Fighters moving and dogfighting (StdParticleBeam, PairedParticleGun), fighters destroyed and dropping out, LaunchedThisTurn, hangar crits |
| game4553-turn5-fire | 4553 (3 Narn: Frazi flights, Bin'Tak, G'Quan, Varnic vs CPU 229 Centauri: Sentri flights, Primus, Demos, Talvan), turn 5 Firing -> turn 7 | Direct fire at close range with hits (Heavy Array, Twin Array, Heavy Pulse, Heavy Plasma, Matter Cannon, Plasma Accelerator), ballistics, interception, structure and system damage, systems destroyed, criticals (thrusters, reactor, engine, weapons) |
| game4548-turn5 | 4548 "Test" (melkorium 210 vs TutorialAccount 211), turn 5 -> 6 | Initial Orders (power, EW, ballistic launches), Movement (ramming), Pre-Firing (dust zone), Firing (ballistic hits, interception, damage, a system destroyed), turn change (initiative, Deployment skipped) |
| game4069-thirdspace | 4069 "Thirdspace / Mindriders", turn 9 -> 10 | Psionic Lance, Heavy Psionic Lance, Psionic Concentrator, Psionic Torpedo, Telekinetic Cutter, Trioptic Pulsar, Ultra Pulse Cannon, Psychic Field, Shield Reinforcement; diffuser tendrils, thought shields, many criticals |
| game4256-vree | 4256 "Vree Turrets" (56 units incl. asteroids), turn 4 Movement -> 5 | Large Movement phase, Gatling Pulse Cannon, Antiproton Gun (the antimatter weapons did not fire) |
| game4312-shadow-vorlon | 4312 "Shadow and Vorlon Jumps", turn 2 -> 3 | Vorlon Lightning Cannon, Phasing Pulse Cannon, Multiphased Cutter, ramming |
| game4447-mines | 4447 "Mine Detection", turn 1 Movement -> 2 | Captor Mine, Battle Laser, Matter Cannon |
| game4451-missiles | 4451 "Missile Test", turn 1 Movement -> 2 | Missile racks L and LH (Apollo), Frazi fighters |
| game4486-plasma | 4486 "Plasma Test", turn 2 -> 3 | Medium, Heavy and Mega Plasma, Pak'ma'ra Plasma Web, Fuser, Particle Cannon, Twin Array, missile rack S |
| game4491-ion | 4491 "Ion Test", turn 4 -> 5 | Ion Cannon, Ion Torpedo, Dual Ion Bolter, Ionic Laser, Rad Cannon, MagGun, Energy Mine, Heavy Laser, Light Pulse |
| game4514-brakiri | 4514 "Grav Officer Test", turn 3 -> 4 | Graviton Beam and Pulsar, Gravitic Bolt, Fusion Cannon, Heavy Fusion Cannon, Fusion Agitator, Molecular Disruptor and Flayer |
| game990006-nebula | 990006 "ST Nebula KorLyan Orieni" (made by the server's own createGame / lobby submit, fleets by FleetComposer), turn 1 Deployment -> 3, CPU level hard | Nebula and Gravity Well rules (the well's pre-firing ramming), Kor-Lyan missile racks, Limpet Bore, Proximity Laser, Orieni Gatlings, Templar fighters |
| game990008-emstorm | 990008 "ST EMStorm" (Torata vs Gaim), turn 1 Deployment -> 3, hard | EM Storm and asteroids rules |
| game990010-officers | 990010 "ST Officers" (Cascor vs Grome, each unit with an officer and two enhancements), turn 1 Deployment -> 3 | Officers (Ion Technician, Matter Weapons Expert), Improved Reactor / Engine |
| game990012-buying | 990012 "ST Buying Hyach Ipsha", from the LOBBY (FV_LOBBY_FLEETS) to turn 3, hard | The fleet purchase (BuyingGamePhase: officers, enhancements, bulk-bought mines and OSATs numbered #N), Hyach vs Ipsha, Urchin fighters |
| game990011-minors | 990011 "ST Minors" (Abbai vs Markab, officers and enhancements), turn 1 Deployment -> 3 | Moons rule, Laser Technician, Technician |

## Class snapshots (every ship class)

The games above reach only the classes in them. `classes.php` guards all of them (about 2,750 files under
`source/server/model/ships/`), also with no database:

    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/classes.php            compare
    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/classes.php --update   rewrite
    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/classes.php EA Narn    some faction dirs

A run takes about 5 seconds; the snapshots (`classes/<faction dir>.json.gz`, one per directory) are about 3.6 MB.

- **Built as game.php's blueprints are** (`ShipLoader::getShipsByClass`): constructor, `beforeTurn` on each system,
  `Enhancements::setEnhancementOptions` (with the offer lists off, as there), `notesFill`. Dice seeded per class.
- **Snapshotted per class**: the whole `json_encode` of the ship (before ShipCompactor), decoded with int, float
  (`0` vs `0.0`) and numeric strings kept apart - such a change is a behaviour change to make on purpose, with
  `--update`. Plus values only methods give: the filled hit-section table, the section picked from each bearing
  (0..330), `calculateCombatValue`, and per system (a flight's craft and their systems too) `getOutput` and
  `getRemainingHealth`, and per weapon and firing mode (after `changeFiringMode`) range, min/max/avg damage,
  normal load, loading time, rake size, called shot mod, intercept rating, damage type and weapon class. A method
  that throws is stored as its error.
- **Fixture form**: systems are stored as differences from a per-faction table of the commonest values for that
  kind of system (same key set); the test unpacks them and compares whole blueprints, so a changed default fails
  every class that has it. `--update` checks that the packed form unpacks to what was built.
- **Shuttles**: the classes in `model/ships/Shuttle.php` (in no faction dir; a carrier launches them by phpclass) are the
  pseudo dir `_shuttles` (`classes.php _shuttles`). firing.php and coverage.php pick carriers from the other files only.
- **Known failures**: a file whose class cannot be loaded is stored as `no class <name>` (10 today: `_old` copies
  and files whose class has another name), as the server's own loaders skip them too.

## Generated firing test (every mounted weapon class)

The games fire only the weapons in them. `firing.php` makes every weapon class some ship or flight class mounts fire
once in each firing mode, also with no database:

    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/firing.php            compare
    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/firing.php --update   rewrite
    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/firing.php Laser      classes whose name contains Laser
    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/firing.php --list     weapon -> carrier, no firing

- **The game**: built in memory as `DBManager::getTacShips` builds one: the weapon's smallest carrier class (from the
  class snapshots; a ship or flight rather than a mine) against an EA Omega 2 hexes east (1 for range under 2), the
  shooter turned so the target is in arc, start/deploy movement, OEW 2, initiative, the fire order on the weapon,
  `TacGamedata::onConstructed`. Ballistic modes are `ballistic` orders; hex-targeted modes fire at the Omega's hex,
  with a second Omega on the next hex.
- **The resolution**: the Firing phase's own steps, `Firing::prepareFiring`, `Firing::fireWeapons`,
  `Criticals::setCriticals` (FireGamePhase::advance without its database reads and writes). Manager's DBManager is
  a null connection (SELECTs answer nothing, writes are kept in the snapshot).
- **Dice**: seeded per weapon, mode and attempt; a mode that does no damage is retried with up to 4 seeds.
- **Snapshot** (`firing/<weapon file>.json.gz`, one per weapons/ or systems/ file): per weapon and mode the fire
  orders after resolution (needed, rolled, shots, hits, notes), damage entries, criticals and the state of every
  damaged system. A throwing mode is stored as its error.
- **Loadouts and special targets**: a fighter launcher (FighterMissileRack and its subclasses) gets a full rack of
  the fired mode's missile, as tac_ammo gives it (`setAmmo`); MassDriver fires at an Explorer (speed 0, Enormous).
- **At a fighter flight** (`firing/vsFlight/<file>.json.gz`, a second pass): every mode that names a unit and whose
  fire control has a fighter value (`fireControl[0]` not null) fires again at an Aurora Starfury flight. A mode
  that throws is stored as its error (GrapplingClaw, LightMolecularDisruptor, TrekFighterDisabler,
  TrekMediumDisabler throw on a null system at a flight).
- **Combined fire** (`firing/combined/<file>.json.gz`, a third pass): a mode refused alone ("not enough PPBs
  combined", "weapon mis-declared": PhotonicPrismBeam 3-5, NeutronBlaster 2-3, VorlonLightningGun/2 2-6) fires from
  the class mounting most of that gun, facing so the most are in arc, each ordered at the same target in the same
  mode and held loaded 10 turns (NeutronBlaster::readyToCombine). The passes run in this order so the later ones
  cannot change the earlier ones' results. About 1.3 s, 115 KB in all.
- **Not yet**: ProximityLaserNew (two orders: a Targeter hex order, then the laser). Fired but without a real effect:
  MedLightningArrayFtr ("array not charged"), ShadowFighterBomb (no fighters to launch), SensorChargeTransceiver
  (its hex shot takes the "Null target shot" path), the pure interceptors (SentinelPointDefense: fire control all
  null; HeavyInterceptorBattery: fighters only when boosted in Initial Orders), the jump and warp drives and
  similar specials (no to-hit roll). Interception is not run (only the games exercise it).

### Not covered by tests

Weapons whose firing and hit roll are snapshotted, but whose follow-up effect is resolved elsewhere and is not
reached by the in-memory firing test:

| Weapon | Effect | A test would need |
|---|---|---|
| GravityNet (gravitic.php) | Fired in Pre-Firing; a hit lets the firing player move the target ship (D6 hexes, "Ship has been forced to move by a Gravity Net"); only one net moves a ship per turn | the Pre-Firing phase with the net's order, the move declared for the target, then the movement resolved; a recorded game is easiest |
| EWGraviticTractingRod (customEscalation.php, TractingRodHandler) | Same idea as the Gravity Net (pull/move of the hit ship by the largest movement potential) | as above |

`coverage.php` counts the weapon classes this test fires next to the games'.

## Scripted scenarios (rules the games and the CPU never reach)

`scenarios.php` builds small game states by hand and resolves them with the server's own end-of-turn code, also with no
database. Started 2026-12-19 for marines and boarding (the coverage trial, tools/coverage/COVERAGE.md, showed the CPU
never boards and no suite reached the missions):

    docker exec -w /usr/src/current fvlab-php-1 php tests/server/snapshot/scenarios.php            compare
    docker exec -w /usr/src/current fvlab-php-1 php tests/server/snapshot/scenarios.php --update   rewrite
    docker exec -w /usr/src/current fvlab-php-1 php tests/server/snapshot/scenarios.php capture    names containing capture
    docker exec -e FV_SNAPSHOT_ROOT=/usr/src/current/tools/strict-types/base -w /usr/src/current fvlab-php-1 \
        php tests/server/snapshot/scenarios.php                                                     against the base tree

About 0.5 s, fixtures `scenarios/<group>.json.gz` about 69 KB.

- **A group** is `scenarios/<group>.php`, returning `[name => function (): TacGamedata]`, or for several turns
  `[name => ['game' => function (): TacGamedata, 'next' => [function (TacGamedata $nextTurn) ...], 'initialOrders' =>
  bool, 'preFiring' => bool, 'loaded' => function (TacGamedata $gd)]]` ('loaded' runs after onConstructed: state the
  load sets after the enhancements, such as spent magazine rounds or a Gravity Net's phase-5 move distance); the
  builders are in
  `scenarios/lib.php`: `scGame` (real ship classes, positions, facing, speed, slots, teams, initiative, start / deploy /
  end movement, enhancement rows), `scCrit` (a critical as getCriticalsForShips loads it, param json-decoded, a DB id),
  `scAttach` (attachments as the "Attached" notes give them), `scDamage` (an earlier turn's damage), `scFire` (a fire
  order as the client declares it, optional called shot), `scNote` (an individual note as loaded, a DB id), `scBoost`
  (a power boost row), `scPath` (this turn's movement replaced by moves through given hexes). `scNextTurn` is the two-turn helper: the next turn's game rebuilt from the same units, with
  every damage, critical and note the resolved turn left put back by ship and system id as the next load would (fire
  orders not carried; ammunition and enhancement rows are put back by the scenario's 'next' callable).
- **The resolution** is FireGamePhase::advance's: `onConstructed`, `Firing::prepareFiring`, `Firing::automateIntercept`,
  `Firing::fireWeapons`, `Criticals::setCriticals` (whose second pass runs every system's criticalPhaseEffects: the
  marines missions, Limpet Bore, Grappling Claw exchange, the jump-failure roll, docked servicing),
  `JumpEngine::closeExpiredVortices`, `JumpEngine::stampExitManifests`, every ship's `generateIndividualNotes`; each
  ship's `onIndividualNotesLoaded` before `onConstructed`. With 'initialOrders', Initial Orders' jump sweeps first
  (spawnDeclaredVortices, openSignalledGates, spawnExitVortices). With 'preFiring', Pre-Firing first
  (`scPreFiring`: Firing::preparePreFiring and firePreFiringWeapons, game phase 5; collisions, skin dancing, auto-rams,
  meteors, Gravity Nets). Manager's DBManager is a null connection (writes kept).
- **Seeds**: each scenario runs with seeds 1-6 (`SCENARIO_SEEDS`), so the mission tables' branches come from the dice;
  each seed is its own snapshot entry.
- **Snapshot** per seed: every fire order (missions log theirs on the target's RammingAttack), new damage, new or
  changed criticals (param, turn, turnend), every system with damage or criticals, attachments, marine counts, Marines /
  GrapplingClaw ammunition, Fighter Missile Rack missiles, AmmoMagazine rounds, skin-dance results, Gravity Net forced
  moves, system notes (getIndividualNotes: those made, and the
  loaded ones a system keeps), database writes, or the error. A several-turn scenario has one such entry per turn
  (`turn1`, `turn2` ...).
- **Groups**: `marines` (delivery by a Hyach breaching pod in modes 1-3, at a Narn and at a captured ship; capture by
  one or two parties, against a capital, with no defenders left, on a captured ship; wreak havoc, also elite and long
  aboard, at a Narn; sabotage of a weapon, of a small system, of a destroyed one with and without a pod to go back to;
  rescue, elite and late, on a captured ship), `claw` (Drazi Claweagle: capture, sabotage when attached, rescue at a
  small ship, a destroyed claw handing its marines over), `limpet` (a Limpet Bore on its first, third and last turn,
  on a small system, not active yet), `jump` (a Cylon Basestar's boost jump with the drive intact, damaged, destroyed;
  an Omega's jump point: opening turn, opening with a damaged drive, not maintained, maintained with a damaged drive,
  the four-turn cap, out of range, holder destroyed, over two turns; a gate's programmed hold running out over three
  turns; gate claims: one, contested, tied), `docked` (a Gamma Starfury flight in an Omega's hangar: reload after a
  full turn, none the turn it docked, none without a reload pool or with full racks, over two turns, the carrier
  destroyed with the flight inside; a breaching pod's marines and a High Templar's magazine reloaded, with and without a
  pool; a Scribe in a Traveler's Docking Bay repaired by the Traveler's SelfRepair, docked earlier and this turn),
  `ram` (a declared ram at an intact, destroyed and jumped-out ship, a shuttle flight ramming; auto-rams into an
  Enormous starbase: a ship, shuttles skin-dancing at speed 5, 16 and 0, a breaching pod and a Claweagle that never
  attached, a pod attaching to the base; a meteor swarm entered with and without meteor defence), `gravity` (a
  Rogata's Gravity Nets: a move, a larger target, two nets, a Priority net), `exit` (allowReinforcements: a
  reinforcement's jump point exit opened in Initial Orders and its manifest stamped in Firing, a berth on an opener
  that declared nothing refunded, a Shadow's phase-in, a gate's exit held and on its last turn, a gate's reactor shot
  out), `terrain` (a drifting asteroid / meteor swarm overrunning an Omega, a standing one, a flight; the Dust Zone on a
  ship and a flight, a clump crossed and missed), `hooks` (one ship per hook-only system from COVERAGE.md, shot at by
  an Omega with called shots and a Gamma Starfury flight in its hex; criticalPhaseEffects systems pre-damaged; the
  Triad's cooperative structure repair of its friends), `hangar` (an Omega's Hangar and a 6-craft Gamma Starfury
  flight, orders as the 'hangarDockOrder' / 'hangarLaunchOrder' notes: a whole and a partial dock, the approach refused
  by heading, hex and speed gap, a full and a nearly full hangar, an enemy flight, a damaged and a destroyed hangar, the
  carrier destroyed, an unknown flight, dock then launch over two turns; a whole, partial, directed and unknown launch,
  two flights, the default shuttles and an anonymous stash, launches from a damaged, just-hit and destroyed hangar and
  from a destroyed carrier), `officers` (officer rows on two Omegas: the Engineer's and Scavenger's repairs, posts shot
  at (kill rolls), a post or ship destroyed, the shooter's Laser Technician / Anticipator / several, over two turns;
  the Lucky Captain's four Firing feats armed; a Redline Pilot's flight docking within, beyond and far beyond its
  thrust; the Graviton Controller's rotation as the gravRotate order, twice, without him).
- **Snapshot extras** only where present: a reinforcement's `arrival` ([arrivalTurn, arrivalVia]), an exit order's
  `hex` (where it formed), `removed` (a unit docked / off the board), `officers` (the ship's officer list: post, out,
  how, abilities spent), `orderResult` (the answer of a scenario's 'orders' callable, an order judged as it comes).
  A unit's seventh field in scGame is its flight size (populate(), as tac_flightsize does). The null connection answers `select LAST_INSERT_ID()` with the last INSERT's id (1000000
  up), so a unit spawned mid-resolution (a jump point) gets its own id.
- **Next**: see STRICT_TYPES_FINDINGS.md, "Scenarios suite, batch 5".

## Gamedata snapshots (every ship class, as a client is sent it)

`gamedata.php` runs every ship and flight class through the path a poll takes from loaded ships to the JSON sent to
the client, with the individual-notes round trip, also with no database:

    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/gamedata.php            compare
    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/gamedata.php --update   rewrite (only the dirs named, if any)
    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/gamedata.php EA Narn    some faction dirs
    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/gamedata.php -v         every differing class (default 5 per dir)

Faction dirs run in 8 processes (`-jN`; `-j1` inline): about 2.5 s, fixtures `gamedata/<faction dir>.json.gz` about
1.2 MB. `FV_SNAPSHOT_TRACE=1` prints where a stored error was thrown.

- **The game**: the class (ship 1, player 1) against an EA Omega (ship 2, player 2), slots, teams, initiative,
  start/deploy movement, the empty enhancement row; then DBManager's own loaders `getCriticalsForShips`,
  `getDamageForShips` and `getSystemDataForShips` (called by reflection, as getTacShips calls them) over a tape that
  answers their SELECTs, and `TacGamedata::onConstructed`.
- **The note request**: for each phase that writes notes (Deployment, Initial Orders, Movement, Pre-Firing, Firing, in
  that order) every ship's `generateIndividualNotes` and then `saveIndividualNotes`, as the phases do; the
  `tac_individual_notes` INSERTs are kept.
- **The poll**: the game built again (turn 2, Initial Orders), the tape answering `tac_individual_notes` with those
  notes as MySQL returns them (ints, and strings for the text columns), so `getSystemDataForShips` feeds them through
  `addIndividualNote` and `onIndividualNotesLoaded`; then `prepareForPlayer`, `TacGamedata::stripForJson` and
  `json_encode`, as `Manager::getTacGamedataJSON` does (without JSON_NUMERIC_CHECK, so int, float and numeric string
  stay apart).
- **Two games per class**: `fresh` (seen by its owner) and `damaged` (seen by the opponent; damage rows: every third
  system half its health, every fifth one but structure and reactor destroyed, each half-damaged one the first
  critical of its table).
- **Snapshot**: the subject ship's stripped JSON, the notes it saved, and any other database write, packed per
  faction as `classes.php` packs (`pack.php`).
- **Not covered**: ShipCompactor (blueprints only, the static generation reaches it); `Manager::addCpuSlots`;
  getFlightSize / FighterFlight::populate is skipped (BrixadiiGunSat, DalithornMicrosat and DalithornMicrosatRefit
  throw in a flight craft's RammingAttack::stripForJson, getUnit() null; the same in the original code).

## Touch test (methods nothing else reaches)

The CPU does not use every weapon or ability, so some methods are called by no suite. `touch.php` calls each of them
once with made-up but plausible arguments, so a later bug there is at least on record:

    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/touch.php              compare
    docker exec -w /usr/src/current fieryvoid-php-1 php tests/server/snapshot/touch.php Officers.php Weapon::   some targets
    docker exec -e FV_SNAPSHOT_ROOT=/usr/src/current/tools/strict-types/base -w /usr/src/current fieryvoid-php-1 \
        php tests/server/snapshot/touch.php --update                                                   record (base tree)

About 9 s (8 worker processes, `-jN`), fixtures `touch/` about 150 KB. `-v` shows every difference, `--strict` also fails a
target that threw before and now throws another error.

- **Targets** (`touch/targets.json.gz`, made by `touch-targets.php <base tree> <types.json>` from a fresh collect, e.g.
  `FV_WORK=/tmp/fvtypes-touch sh tools/strict-types/collect.sh /tmp/fvtypes-touch/types.json`): every method or
  function in source/server with no evidence (2,626 on 2026-12-18), read from the base tree. 328 are skipped, with the
  reason in the file: database / locks / files / network (DBManager, Manager, Chat/Help/PhaseManager, BlueprintCache,
  Debug, DiscordNotifier, ShipEditorSaving, EffectsTestScenario, MaintenanceGate, PollInstrument, AssetLoader, locks/,
  the random_compat polyfill), bodies with exit / file writes / apcu writes / sleep / sessions / headers / processes,
  names with db / sql / save / insert, abstract methods, the cache-key methods (deploy version), and two that read
  outside source/server or the process's memory. 2,298 are run.
- **Receiver and arguments**: a ship method runs on its class built in a firing.php-style game (that class against an
  EA Omega, movement, OEW, a fire order, enhancement systems, onConstructed; Manager's DBManager a null connection);
  a system or weapon method on the instance inside its smallest carrier (from `classes/`), or built from its constructor
  recipe and mounted on an Omega when no class mounts it; other classes are built from their constructor recipe (else
  without the constructor); an inherited method runs on the nearest concrete class that does not override it.
  Arguments, per parameter: the commonest kind seen for the same position in the method's family, else for the same
  parameter name anywhere, else the base tree's declared type, else a name hint, else int 1; object kinds are the
  game's ship 1 / ship 2 / gamedata / fire order / weapon / system / a DamageEntry / a MovementOrder / an
  OffsetCoordinate; optional parameters are left to their defaults.
- **Snapshot** (`touch/<source dir>.json.gz`): the return value (objects as `@Class#id`, arrays to a depth and
  size, int / float / numeric string apart), or the exception (paths made relative), the receiver's scalar properties
  the call changed, the number of database writes, or the fatal error when the worker died (CPU time limit 10 s or
  memory: the next target runs in a new process). Dice seeded per target.
- **Comparison**: a target that returned on the base tree and throws now is a `REGRESSION`; one that threw on both
  with another message is counted, not failed (typed parameters turn a bad made-up argument's Error into a TypeError);
  `touch/accepted.json` lists the typed tree's results that come from a made-up argument a real caller never passes
  (each with why).
- **Not type evidence.** The arguments are made up, so the test is NOT part of collect.sh. `touch/touched.json.gz`
  (written by `--update`) lists, for each target that did not throw on the base tree, the argument kinds passed and the
  returned kind: a later batch can CHECK written types against it (a kind the type does not take, where the base code
  ran fine, is a contradiction worth a look), never create types from it.

## Against the original code

`FV_SNAPSHOT_ROOT` points the suites at another tree with the same `source/` layout. The strict-types conversion
records new snapshots from the code before any typing (`tools/strict-types/base.sh`; base.sh extracts only
`source/server`, so add the autoloader: `git archive 6bf6f02d4 source/autoload.php | tar x -C tools/strict-types/base`).
Since Phase B (2026-12-18) the base is branch aava-php-base-casts, 6bf6f02d4: the original 8d3960b09 plus only the
integer DB column casts (DBManager::query, LAST_INSERT_ID, the entry scripts' gameid / turn / phase). Re-recording
all four suites from it changed no snapshot byte: the replies go through JSON_NUMERIC_CHECK and the tapes keep
parameters as strings, so the casts show only inside the server (the evidence's int|string members):

    docker exec -e FV_SNAPSHOT_ROOT=/usr/src/current/tools/strict-types/base -w /usr/src/current fieryvoid-php-1 \
        php tests/server/snapshot/gamedata.php --update

then compares the typed code with them; a difference is a typing regression. The gamedata snapshots were recorded
this way. The regression they showed first (2026-12-18, aava-php-strict-types 7f3fa389b; fixed the same day: outputMod
is int|float, and apply.php now checks every assignment, tools/strict-types/README.md "The static assignment rule"):

- `ShipSystem::$outputMod` typed `int`: `effectCriticals` adds `round(...)` (a float) and PartialBurnout's
  `outputMod = -0.5`. With PartialBurnout on a system (Minbari, Sshelath Karaut) onConstructed throws ("Implicit
  conversion from float -0.5 to int"); elsewhere a critical's percentage gives `outputMod` -12 instead of -12.0, and
  0.0 (sent to the client before) is now 0 and dropped by `stripForJson`'s `!== 0`.

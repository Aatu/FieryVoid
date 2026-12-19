<?php
/* Shared builders for scenarios.php: an in-memory game as getTacShips builds one, the orders and criticals a scenario
   needs, the Firing phase resolution and the snapshot of what it did. A group file (scenarios/<group>.php) returns
   [name => function (): TacGamedata], the game ready to resolve (onConstructed is called by scenarioRun). */

const SCENARIO_SEEDS = [1, 2, 3, 4, 5, 6];

/* Null database, as firing.php's: SELECTs answer nothing, writes are kept. */
class ScenarioNullTape extends Tape
{
    private $nextId = 1000000;
    public function __construct() { parent::__construct('replay'); }
    public function next($kind, $sql, array $params, callable $live)
    {
        $sql = self::normaliseSql($sql);
        $params = self::paramsAsStrings($params);
        if ($kind === 'tx' || self::isWrite($sql)) $this->writes[] = ['sql' => $sql, 'params' => $params];
        $insert = preg_match('/^\s*INSERT/i', $sql) ? $this->nextId++ : 0;
        //DBManager::insert asks for the id it made (a spawned unit's, a jump point's): the last INSERT's
        if (preg_match('/^\s*select LAST_INSERT_ID\(\)/i', $sql)) return ['ok' => true, 'insert_id' => 0, 'affected_rows' => 0, 'rows' => [['id' => (string)($this->nextId - 1)]]];
        return ['ok' => true, 'insert_id' => $insert, 'affected_rows' => 0, 'rows' => []];
    }
}

function scMove($id, $type, $x, $y, $facing, $turn, $speed = 0)
{
    $m = new MovementOrder($id, $type, new OffsetCoordinate($x, $y), 0, 0, $speed, $facing, $facing, 0, $turn, 0, 0);
    $m->setReqThrustJSON('[0,0,0,0,0]');
    $m->setAssThrustJSON('[]');
    return $m;
}

/* A game at $turn, Firing phase. $units: list of [class, player (1 or 2, also the team), x, y, facing, speed, flight size].
   Ship ids are 1, 2, ... in that order; initiative falls in that order (the first unit moves last, fires first). */
function scGame(int $turn, array $units): TacGamedata
{
    $gd = new TacGamedata(1, $turn, 3, -1, 1, 'scenario', 'ACTIVE', 0, '', 1, '', '-1x-1', '{}');
    $gd->slots = [
        1 => new PlayerSlot(1, 1, 1, $turn, 3, 'one', 0, 0, 0, 'box', 0, 0, 0, 'one', 0, null),
        2 => new PlayerSlot(2, 2, 2, $turn, 3, 'two', 0, 0, 0, 'box', 0, 0, 0, 'two', 0, null),
    ];
    $ships = [];
    $moveId = 1;
    foreach ($units as $i => $u) {
        [$class, $player, $x, $y, $facing] = $u;
        $speed = $u[5] ?? 0;
        $id = $i + 1;
        $ship = new $class($id, $player, "unit$id", $player);
        if (!empty($u[6])) { $ship->flightSize = $u[6]; $ship->populate(); } //a flight of $u[6] craft (tac_flightsize)
        $ship->team = $player;
        $ship->iniative = $ship->unmodifiedIniative = 10 * (count($units) - $i);
        $ship->setMovement(scMove($moveId++, 'start', $x, $y, $facing, 1, $speed));
        $ship->setMovement(scMove($moveId++, 'deploy', $x, $y, $facing, 1, $speed));
        if ($turn > 1) $ship->setMovement(scMove($moveId++, 'end', $x, $y, $facing, $turn, $speed));
        $ships[] = $ship;
    }
    $gd->setShips($ships);
    $GLOBALS['scenarioUnits'] = $units; //for scNextTurn's reload
    foreach ($ships as $ship) {
        $ship->enhancementOptions[] = array('NONE', '-', 0, 0, 0, 0);
        Enhancements::addEnhancementSystems($ship);
    }
    return $gd;
}

/* A critical as getCriticalsForShips loads it (a DB id, the param already json-decoded). */
function scCrit(TacGamedata $gd, BaseShip $ship, ShipSystem $system, string $class, int $turn, int $turnend = 0, $param = null)
{
    $crit = new $class(++$GLOBALS['scenarioIds'], $ship->id, $system->id, $class, $turn, $turnend);
    $crit->param = $param;
    $system->setCritical($crit, $gd->turn);
    return $crit;
}

/* A marine party's param: its pod, as Marines::onDamagedSystem writes it. */
function scPod(BaseShip $pod): array
{
    return array('id' => $pod->id, 'userid' => $pod->userid, 'team' => $pod->team);
}

/* $unit attached to $target at section $loc, as the "Attached" notes give it on load. */
function scAttach(BaseShip $unit, BaseShip $target, int $loc): void
{
    $target->hasAttached[$unit->id] = $loc;
    $unit->attached[$target->id] = $loc;
}

/* An earlier turn's damage on a system (destroyed: all its health). */
function scDamage(TacGamedata $gd, BaseShip $ship, ShipSystem $system, int $turn, bool $destroy, int $amount = 0): void
{
    $amount = $destroy ? $system->getRemainingHealth() : $amount;
    $d = new DamageEntry(++$GLOBALS['scenarioIds'], $ship->id, 1, $turn, $system->id, $amount, 0, 0, -1, $destroy, false, '', 'Standard');
    $system->damage[] = $d;
}

/* A fire order as the client declares it. */
function scFire(TacGamedata $gd, BaseShip $shooter, Weapon $weapon, BaseShip $target, int $mode, int $calledid = -1): FireOrder
{
    $weapon->changeFiringMode($mode);
    $o = new FireOrder(-1, 'normal', $shooter->id, $target->id, $weapon->id, $calledid, $gd->turn, $mode, 0, 0,
        $weapon->defaultShots, 0, 0, 0, 0, null, -1);
    $o->addToDB = true;
    $weapon->setFireOrder($o);
    return $o;
}

function scSystem(BaseShip $ship, string $name, int $nth = 0): ShipSystem
{
    $found = [];
    foreach ($ship->systems as $s) if ($s->name === $name || get_class($s) === $name) $found[] = $s;
    if (!isset($found[$nth])) throw new RuntimeException("no $name #$nth on " . get_class($ship));
    return $found[$nth];
}

/* Every Marines weapon of a flight's fighters, in fighter order. */
function scFlightMarines(BaseShip $flight): array
{
    $out = [];
    foreach ($flight->systems as $f) if ($f instanceof Fighter) foreach ($f->systems as $s) if ($s instanceof Marines) $out[] = $s;
    return $out;
}

function scAllSystems(BaseShip $ship): array
{
    $all = [];
    foreach ($ship->systems as $s) {
        $all[] = $s;
        if ($s instanceof Fighter) foreach ($s->systems as $sub) $all[] = $sub;
    }
    return $all;
}

/* An individual note as getSystemDataForShips loads it (a DB id: not written again). */
function scNote(BaseShip $ship, ShipSystem $system, int $turn, int $phase, $key, string $human, $value): void
{
    $system->addIndividualNote(new IndividualNote(++$GLOBALS['scenarioIds'], 1, $turn, $phase, $ship->id, $system->id,
        (string)$key, $human, (string)$value));
}

/* FireGamePhase::advance's resolution, in its order: fire, criticals, the end-of-turn jump sweeps, the notes. */
function scResolve(TacGamedata $gd, DBManager $db): void
{
    Firing::prepareFiring($gd, $db);
    Firing::automateIntercept($gd);
    Firing::fireWeapons($gd, $db);
    Criticals::setCriticals($gd);
    JumpEngine::closeExpiredVortices($gd);
    JumpEngine::stampExitManifests($gd, $db);
    foreach ($gd->ships as $ship) $ship->generateIndividualNotes($gd, $db);
}

/* Pre-Firing's resolution, as PreFiringGamePhase::advance runs it (the ramming checks: collisions, skin dancing,
   auto-rams into Enormous units, meteors), for a scenario that asks for it; the Firing phase follows. */
function scPreFiring(TacGamedata $gd): void
{
    $gd->phase = 5;
    Firing::preparePreFiring($gd);
    Firing::firePreFiringWeapons($gd);
    $gd->phase = 3;
}

/* $ship's movement this turn replaced by moves through $hexes ([x, y] each), ending in the last one. */
function scPath(BaseShip $ship, int $turn, array $hexes): void
{
    $kept = array_values(array_filter($ship->movement, fn($m) => $m->turn != $turn || $m->type === 'start' || $m->type === 'deploy'));
    $last = end($kept);
    $speed = $last->speed;
    $facing = $last->facing;
    foreach ($hexes as $h) $kept[] = scMove(++$GLOBALS['scenarioIds'], 'move', $h[0], $h[1], $facing, $turn, $speed);
    $h = end($hexes);
    $kept[] = scMove(++$GLOBALS['scenarioIds'], 'end', $h[0], $h[1], $facing, $turn, $speed);
    $ship->setMovements($kept);
}

/* The end of Initial Orders' jump sweeps, as InitialOrdersGamePhase runs them (declared vortices, gate claims,
   exits), for a scenario whose orders were given in Initial Orders. */
function scInitialOrders(TacGamedata $gd, DBManager $db): void
{
    JumpEngine::spawnDeclaredVortices($gd, $db);
    JumpEngine::openSignalledGates($gd, $db);
    JumpEngine::spawnExitVortices($gd, $db);
}

/* A boost (power type 2) on $system this turn, as the power rows load it. */
function scBoost(TacGamedata $gd, BaseShip $ship, ShipSystem $system, int $amount = 1): void
{
    $system->setPower(new PowerManagementEntry(++$GLOBALS['scenarioIds'], $ship->id, $system->id, 2, $gd->turn, $amount));
}

/* The next turn's game as the next load builds it: fresh ships from the same units (scGame), then every damage,
   critical and note the resolved turn left (old and new, as saved: a DB id, no longer "updated") put back in by
   ship and system id, as getTacShips / getSystemDataForShips load them ($notes: scNotes' store, the notes loaded
   for the turn and the ones it made, which onIndividualNotesLoaded / saveIndividualNotes consume). Fire orders are not carried (a turn loads
   its own). */
function scNextTurn(TacGamedata $old, array $notes): TacGamedata
{
    $gd = scGame($old->turn + 1, $GLOBALS['scenarioUnits']);
    foreach ($old->ships as $oldShip) {
        $ship = $gd->getShipById($oldShip->id);
        $byId = [];
        foreach (scAllSystems($ship) as $s) $byId[$s->id] = $s;
        foreach (scAllSystems($oldShip) as $oldSys) {
            $sys = $byId[$oldSys->id] ?? null;
            if ($sys === null) continue;
            foreach ($oldSys->damage as $d) {
                $d = clone $d;
                if ($d->id < 0) $d->id = ++$GLOBALS['scenarioIds'];
                $d->updated = false;
                $sys->damage[] = $d;
            }
            foreach ($oldSys->criticals as $c) {
                $c = clone $c;
                if ($c->id < 0) $c->id = ++$GLOBALS['scenarioIds'];
                $c->updated = false;
                $c->newCrit = false;
                $sys->setCritical($c, $gd->turn);
            }
            foreach ($notes[$oldShip->id][$oldSys->id] ?? [] as $n) $sys->addIndividualNote(clone $n);
        }
    }
    return $gd;
}

/* The notes on the game's systems now (after a resolution: only the new ones, as saveIndividualNotes inserts only
   those - some systems keep their loaded notes), by ship and system id, added to $store (a new one gets its DB id). */
function scNotes(TacGamedata $gd, array $store, bool $onlyNew = false): array
{
    foreach ($gd->ships as $ship) foreach (scAllSystems($ship) as $sys) foreach ($sys->getIndividualNotes() as $n) {
        if ($onlyNew && $n->id >= 0) continue;
        if ($n->id < 0) { $n = clone $n; $n->id = ++$GLOBALS['scenarioIds']; }
        $store[$ship->id][$sys->id][] = $n;
    }
    return $store;
}

/* Build, resolve, snapshot. A group's scenario is a callable returning the game ready to resolve, or
   ['game' => callable, 'next' => [callable(TacGamedata) ...]]: then each 'next' gets the following turn's game
   (scNextTurn) to add that turn's orders, and the snapshot is one entry per turn. Other keys: 'initialOrders' (run
   Initial Orders' jump sweeps first), 'preFiring' (run Pre-Firing first), 'loaded' (a callable(TacGamedata) run after
   onConstructed, for state the load sets after the enhancements: spent magazine rounds), 'orders' (a callable(TacGamedata,
   DBManager) run after that, its writes kept and its return value snapshotted as 'orderResult': an order the server
   judges as it arrives, such as a Graviton Controller's rotation). */
function scenarioRun($build, string $seedKey): array
{
    Marines::$boardedThisTurn = [];
    $GLOBALS['scenarioIds'] = 500; //critical and damage ids as a DB would give them, the same whichever scenarios run
    Marines::$clawBoardedThisTurn = [];
    $tape = new ScenarioNullTape();
    $db = snapshotDBManager(new TapeConnection($tape));
    Manager::setDBManager($db);
    snapshotSeed(crc32($seedKey));
    $initial = is_array($build) && !empty($build['initialOrders']);
    $preFiring = is_array($build) && !empty($build['preFiring']);
    $loaded = is_array($build) ? ($build['loaded'] ?? null) : null; //state the load itself would set (after onConstructed)
    $orders = is_array($build) ? ($build['orders'] ?? null) : null;
    $GLOBALS['scenarioOrderResult'] = null;
    $steps = is_array($build) ? ($build['next'] ?? []) : [];
    $build = is_array($build) ? $build['game'] : $build;
    $error = null;
    $gd = null;
    $turns = [];
    ob_start();
    try {
        $gd = $build();
        for ($i = 0; ; $i++) {
            $notes = scNotes($gd, []);
            foreach ($gd->ships as $ship) $ship->onIndividualNotesLoaded($gd);
            $gd->onConstructed();
            if ($loaded && $i === 0) $loaded($gd);
            $tape->takeWrites(); //only the resolution's writes
            if ($orders && $i === 0) $GLOBALS['scenarioOrderResult'] = $orders($gd, $db); //an order the server judges as it comes
            if ($initial && $i === 0) scInitialOrders($gd, $db);
            if ($preFiring && $i === 0) scPreFiring($gd);
            scResolve($gd, $db);
            if ($i >= count($steps)) break;
            $turns[] = scSnapshot($gd, null, $tape);
            $gd = scNextTurn($gd, scNotes($gd, $notes, true));
            ($steps[$i])($gd);
        }
    } catch (Throwable $e) {
        $error = get_class($e) . ': ' . $e->getMessage() . ' @' . basename($e->getFile()) . ':' . $e->getLine();
    } finally {
        ob_end_clean();
    }
    if ($gd === null) return ['error' => $error];
    if (!$steps) return scSnapshot($gd, $error, $tape);
    $turns[] = scSnapshot($gd, $error, $tape);
    $out = [];
    foreach ($turns as $i => $t) $out['turn' . ($i + 1)] = $t;
    return $out;
}

function scSnapshot(TacGamedata $gd, ?string $error, ScenarioNullTape $tape): array
{
    $nameOf = function ($shipid, $systemid) use ($gd) {
        $ship = $gd->getShipById((int)$shipid);
        $sys = $ship ? $ship->getSystemById((int)$systemid) : null;
        return "unit$shipid:" . ($sys ? get_class($sys) : '?') . '#' . $systemid;
    };
    $orders = [];
    foreach ($gd->ships as $ship) {
        foreach ($ship->getAllFireOrders() as $o) {
            $orders[] = [
                'shooter' => $o->shooterid, 'weapon' => $nameOf($o->shooterid, $o->weaponid), 'target' => $o->targetid,
                'called' => $o->calledid, 'type' => $o->type, 'mode' => $o->firingMode, 'needed' => $o->needed,
                'rolled' => $o->rolled, 'shots' => $o->shots, 'shotshit' => $o->shotshit, 'notes' => $o->notes,
                'pubnotes' => $o->pubnotes, 'damageclass' => $o->damageclass, 'chosenLocation' => $o->chosenLocation ?? null,
            ];
            if ($o->damageclass === 'jumpexit') $orders[count($orders) - 1]['hex'] = [$o->x, $o->y]; //where the exit formed
        }
    }
    $damages = [];
    foreach ($gd->getNewDamages() as $d) {
        $damages[] = [
            'system' => $nameOf($d->shipid, $d->systemid), 'damage' => $d->damage, 'armour' => $d->armour,
            'destroyed' => $d->destroyed, 'pubnotes' => $d->pubnotes, 'damageclass' => $d->damageclass,
            'shooter' => $d->shooterid ?? null, 'weapon' => $d->weaponid ?? null,
        ];
    }
    $crits = [];
    foreach ($gd->getUpdatedCriticals() as $c) {
        $crits[] = ['system' => $nameOf($c->shipid, $c->systemid), 'id' => $c->id, 'crit' => get_class($c),
            'turn' => $c->turn, 'turnend' => $c->turnend, 'param' => $c->param];
    }
    $ships = [];
    foreach ($gd->ships as $ship) {
        $s = [
            'class' => get_class($ship), 'destroyed' => $ship->isDestroyed(),
            'attached' => $ship->attached ?? [], 'hasAttached' => $ship->hasAttached ?? [],
        ];
        if ($ship->getSystemByName('CnC')) $s['marines'] = $ship->howManyMarines();
        if ($ship->skinDancing) $s['skinDancing'] = $ship->skinDancing;
        if (!empty($ship->removed)) $s['removed'] = true; //docked in a hangar (or otherwise off the board)
        if ($ship->getOfficers()) $s['officers'] = $ship->getOfficers(); //each officer's post and whether he is out
        if ($ship->reinforcement) $s['arrival'] = [$ship->arrivalTurn, $ship->arrivalVia]; //a reinforcement's manifest
        foreach ($ship->movement as $m) if ($m->type === 'prefire') //a Gravity Net's forced move
            $s['forcedMoves'][] = [$m->position->q, $m->position->r, $m->speed, $m->heading, $m->facing, $m->turn, $m->value];
        $systems = [];
        foreach (scAllSystems($ship) as $sys) {
            $entry = [];
            if (count($sys->damage) || count($sys->criticals)) {
                $entry['remainingHealth'] = $sys->getRemainingHealth();
                $entry['destroyed'] = $sys->isDestroyed();
                $entry['criticals'] = array_map(fn($c) => [get_class($c), $c->turn, $c->turnend], array_values($sys->criticals));
            }
            if ($sys instanceof Marines || $sys instanceof GrapplingClaw) $entry['ammunition'] = $sys->ammunition;
            if ($sys instanceof AmmoMagazine) $entry['magazine'] = $sys->ammoCountArray;
            if ($sys instanceof FighterMissileRack) $entry['missiles'] = array_map(fn($a) => $a ? $a->amount : null, $sys->missileArray);
            $notes = array_map(fn($n) => [$n->shipid, $n->systemid, $n->notekey, $n->notevalue], $sys->getIndividualNotes());
            if ($notes) $entry['notes'] = $notes;
            if ($entry) $systems[$nameOf($ship->id, $sys->id)] = $entry;
        }
        ksort($systems, SORT_STRING);
        $s['systems'] = $systems;
        $ships["unit{$ship->id}"] = $s;
    }
    return snapshotNormalise([
        'error' => $error, 'orders' => $orders, 'damages' => $damages, 'criticals' => $crits, 'ships' => $ships,
        'writes' => $tape->takeWrites(),
    ] + ($GLOBALS['scenarioOrderResult'] !== null ? ['orderResult' => $GLOBALS['scenarioOrderResult']] : []));
}

function scenarioDiff($a, $b, $path = '')
{
    if (is_array($a) && is_array($b)) {
        foreach (array_unique(array_merge(array_keys($a), array_keys($b))) as $k) {
            if (!array_key_exists($k, $b)) return "$path/$k: only in expected";
            if (!array_key_exists($k, $a)) return "$path/$k: only in actual " . substr(json_encode($b[$k]), 0, 200);
            $d = scenarioDiff($a[$k], $b[$k], "$path/$k");
            if ($d !== null) return $d;
        }
        return null;
    }
    if ($a === $b) return null;
    return "$path: expected " . substr(json_encode($a, JSON_PRESERVE_ZERO_FRACTION), 0, 200) . ', actual ' . substr(json_encode($b, JSON_PRESERVE_ZERO_FRACTION), 0, 200);
}

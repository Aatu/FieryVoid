<?php declare(strict_types=1);
/**
 * CPU opponent - BOARDING (M1 Marines / M14 Grappling Claw - plans/M1_M14_BOARDING_DESIGN.md 6.1, plans/M1_M14_BOARDING_IMPL.md Task 4).
 *
 * The one home of the boarding VALUE and the per-turn LEDGER, asked by FireDecider (the orders), FlightDecider (pods' movement), ShipDecider
 * (claw ships) and Posture. The RULES are BoardingRules' (the page's click: AIView::boardShot; the server's limits: blockedReason).
 *
 * THE USER'S RULINGS (2026-12-11): MIXED missions - Capture where the boarders heading for a ship can beat its defenders, else Sabotage its
 * heaviest gun; claw ships grapple only a ship that has ALREADY MOVED this turn with initiative strictly below theirs; the same at every
 * level; never Wreak Havoc (Sabotage with no system), never Rescue; an Enormous target only at a 100% attach with a free section (a failed
 * attach rams it); empty attached pods stay attached.
 *
 * VALUE (the AI's value currency, AIView::value):
 *   - Capture = what this unit's marines ADD to P(capture) x the target's value: BoardingRules::captureChance with them minus without them,
 *     the team's other boarders counted (committed(): parties aboard, marines left in the team's units attached to it, the ledger's).
 *   - Sabotage = at each gun of the target this boarder may call (BoardingRules::callable; never a Primary system - the server's party would
 *     go to the C&C instead): P(one of this turn's parties destroys it) (sabotageKill) x the target's value x the gun's share of the
 *     target's fire (LimpetBoreDecider::fires) x BOARD_GUN_VALUE_SHARE. The best gun.
 *   - The larger wins; no callable gun -> Capture; a target already holding the team's capture parties stays Capture (they need help).
 *
 * THE LEDGER: this turn's boarding claims of the bot's units - per target, per unit: the raw attach location (null: attached already, or a
 * tie the server rolls), its contingents and deliveries a turn, its mission, its pod missions. Requests are sliced and a reload makes a new
 * TacGamedata, so it is keyed by the gamedata OBJECT (a WeakMap) and turn/phase, and SEEDED on first use from what that gamedata shows:
 * the bot's units that moved this turn into a quarry's hex, and their boarding orders already filed this turn. A unit's live hasAttached
 * place is never a claim (the server's own limits count it).
 */
class BoardingDecider
{
    //What the last fireRows did, for tac_ai_log.
    public static $last = array('rows' => 0, 'attaching' => 0, 'delivering' => 0);

    private static $ledger = null; //WeakMap: TacGamedata => array('turn', 'phase', 'targets' => target id => unit id => claim)
    private static $fireCache = null; //WeakMap: AIView => target id => system id => fire

    public static function reset(): void
    {
        self::$ledger = null;
        self::$fireCache = null;
        self::$last = array('rows' => 0, 'attaching' => 0, 'delivering' => 0);
    }

    // ------------------------------------------------------------------ who boards whom

    //A unit's boarding mounts with marines left: array('weapon', 'fighter') - Marines on live craft, a Grappling Claw not destroyed.
    public static function boarders(AIView $view, BaseShip $unit): array
    {
        $list = array();
        foreach ($view->mounts($unit) as $mount) {
            $weapon = $mount['weapon'];
            if (!BoardingRules::isBoarder($weapon) || $weapon->isDestroyed()) continue;
            if ($mount['fighter'] !== null && $mount['fighter']->isDestroyed()) continue;
            if ((int)$weapon->ammunition <= 0) continue;
            $list[] = $mount;
        }
        return $list;
    }

    //A ship its crew has lost (ShipDisabled on the C&C, in force this turn): nothing left to board.
    public static function captured(BaseShip $unit, ?int $turn): bool
    {
        $cnc = $unit->getSystemByName('CnC');
        if (!$cnc) return false;
        foreach ($cnc->criticals as $critical) {
            if ($critical->phpclass !== 'ShipDisabled') continue;
            if ((int)$critical->turn <= (int)$turn && ((int)$critical->turnend === 0 || (int)$critical->turnend >= (int)$turn)) return true;
        }
        return false;
    }

    /* The enemy ships $unit may board: no flight, mine or terrain (BoardingRules::boardable), none destroyed or captured; pods: no Advanced
       Armour; claws: no factionAge > 2, and only a ship that has moved this turn with initiative strictly below the claw ship's (the ruling -
       the server refuses a higher one). (Enormous targets: the place decides - fireRows / the movement's checks.) */
    public static function quarries(AIView $view, BaseShip $unit): array
    {
        $claw = !($unit instanceof FighterFlight);
        $list = array();
        foreach ($view->enemies() as $enemy) {
            if (!BoardingRules::boardable($enemy) || $enemy->isDestroyed() || self::captured($enemy, $view->turn)) continue;
            if ($claw) {
                if ((int)$enemy->factionAge > 2 || !empty($enemy->advancedArmor)) continue;
                if (!$view->hasMoved($enemy, $unit) || (int)$enemy->iniative >= (int)$unit->iniative) continue;
            } else if (!empty($enemy->advancedArmor)) {
                continue;
            }
            $list[] = $enemy;
        }
        return $list;
    }

    // ------------------------------------------------------------------ the value

    //Is a capture critical's party the bot's team's (its param, as Marines writes it: id, userid, team)?
    private static function ours(AIView $view, $param): bool
    {
        if (is_array($param) && isset($param['team'])) return (int)$param['team'] === (int)$view->team;
        if (is_object($param) && isset($param->team)) return (int)$param->team === (int)$view->team;
        return false;
    }

    /* The team's marines on and bound for $target, $skip's left out: array('aboard' => capture parties fighting (CaptureShip /
       CaptureShipElite on its C&C, not ended), 'pending' => marines left in the team's units attached to it and in the ledger's claims on
       it (a claim noted as Sabotage left out), 'perTurn' => their deliveries a turn - a boarder with marines each). */
    public static function committed(AIView $view, BaseShip $target, ?int $skip = null): array
    {
        $aboard = 0;
        $cnc = $target->getSystemByName('CnC');
        if ($cnc) {
            foreach ($cnc->criticals as $critical) {
                if ($critical->phpclass !== 'CaptureShip' && $critical->phpclass !== 'CaptureShipElite') continue;
                if ((int)$critical->turnend !== 0 && (int)$critical->turnend <= (int)$view->turn) continue;
                if (self::ours($view, $critical->param)) $aboard++;
            }
        }

        $claims = self::claims($view, $target);
        $pending = 0;
        $perTurn = 0;
        $seen = array();
        foreach ((empty($target->hasAttached) ? array() : $target->hasAttached) as $id => $location) {
            if ($skip !== null && (int)$id === (int)$skip) continue;
            $seen[(int)$id] = true;
            if (isset($claims[(int)$id])) continue; //its claim says what it does
            $unit = $view->gamedata->getShipById($id);
            if (!$unit || $unit->isDestroyed() || $unit->team != $view->team) continue;
            foreach (self::boarders($view, $unit) as $mount) {
                $pending += (int)$mount['weapon']->ammunition;
                $perTurn++;
            }
        }
        foreach ($claims as $id => $claim) {
            if ($skip !== null && (int)$id === (int)$skip) continue;
            if ($claim['mode'] === 2) continue;
            $pending += $claim['contingents'];
            $perTurn += $claim['perTurn'];
        }
        return array('aboard' => $aboard, 'pending' => $pending, 'perTurn' => $perTurn);
    }

    //The fire each gun of $target takes away (LimpetBoreDecider::fires), by system id - every gun of it, asked once a view.
    private static function fires(AIView $view, BaseShip $target): array
    {
        if (self::$fireCache === null) self::$fireCache = new WeakMap();
        $cache = isset(self::$fireCache[$view]) ? self::$fireCache[$view] : array();
        if (!isset($cache[(int)$target->id])) {
            $guns = array();
            foreach ($target->systems as $system) {
                if ($system instanceof Weapon && !$system->isDestroyed() && LimpetBoreDecider::isGun($view, $system)) $guns[] = $system;
            }
            $fires = count($guns) > 0 ? LimpetBoreDecider::fires($view, $target, $guns) : array();
            $cache[(int)$target->id] = array();
            foreach ($guns as $index => $gun) $cache[(int)$target->id][(int)$gun->id] = (float)$fires[$index];
            self::$fireCache[$view] = $cache;
        }
        return $cache[(int)$target->id];
    }

    /* The mission $unit's boarders should fly at $target, boarding at raw location $section (null: a tie, the server rolls):
       array('mode' => 1 Capture | 2 Sabotage, 'system' => the gun called (Sabotage) or null, 'value' => what it is worth). */
    public static function mission(AIView $view, BaseShip $unit, BaseShip $target, ?int $section, ?array $boarders = null): ?array
    {
        if ($boarders === null) $boarders = self::boarders($view, $unit);
        $none = array('mode' => 1, 'system' => null, 'value' => 0.0);
        if (count($boarders) == 0) return $none;

        $weapon = $boarders[0]['weapon'];
        $g = $view->gamedata;
        $elite = !empty($weapon->eliteMarines) || ($weapon instanceof Marines && TacGamedata::$officersPresent && Officers::eliteMarines($unit, $weapon, $view->turn));
        $deliver = BoardingRules::deliveryMod($unit, $weapon, $target, ($section === null) ? -1 : (int)$section, $g);
        $value = (float)$view->value($target);

        //Capture: what this unit's marines add
        $mine = 0;
        foreach ($boarders as $mount) $mine += (int)$mount['weapon']->ammunition;
        $rate = count($boarders);
        $c = self::committed($view, $target, $unit->id);
        $defenders = BoardingRules::defenders($target);
        $attack = BoardingRules::attackMod($target, $elite);
        $defend = BoardingRules::defendMod($target);
        $with = BoardingRules::captureChance($c['pending'] + $mine, $c['perTurn'] + $rate, $c['aboard'], $defenders, $deliver, $attack, $defend);
        $without = ($c['pending'] + $c['aboard'] > 0)
            ? BoardingRules::captureChance($c['pending'], $c['perTurn'], $c['aboard'], $defenders, $deliver, $attack, $defend) : 0.0;
        $capture = array('mode' => 1, 'system' => null, 'value' => max(0.0, $with - $without) * $value);
        if ($c['aboard'] > 0) return $capture; //the team's parties aboard need the help

        //Sabotage: the best gun this boarder may call
        $fires = self::fires($view, $target);
        $total = array_sum($fires);
        if ($total <= 0) return $capture;
        $mod = BoardingRules::sabotageMod($target, $elite);
        $best = null;
        foreach ($target->systems as $system) {
            if (!isset($fires[(int)$system->id]) || $fires[(int)$system->id] <= 0 || (int)$system->location === 0) continue;
            if (!BoardingRules::callable($target, $system, $unit)) continue;
            $kill = BoardingRules::sabotageKill($system->getRemainingHealth(), $deliver, $mod);
            $worth = (1 - pow(1 - $kill, $rate)) * $value * $fires[(int)$system->id] / $total * AIConfig::BOARD_GUN_VALUE_SHARE;
            if ($best === null || $worth > $best['value'] + 1e-9) $best = array('mode' => 2, 'system' => $system, 'value' => $worth);
        }
        if ($best === null || $best['value'] <= $capture['value']) return $capture;
        return $best;
    }

    // ------------------------------------------------------------------ the orders

    /* FireDecider's boarding rows: a pod flight in a quarry's hex or attached (at its host only), a claw ship in a grappleable target's hex
       or attached: each boarder with marines, one order, all at one target - the best mission there (worth x the page's chance) - in the
       mission's mode, the gun called (Sabotage; a boarder the page refuses that call boards in Capture). Never at a captured or destroyed
       target; an Enormous target only at 100% with a free section; pod missions at a target capped at Marines::getMissionCap (the bot's
       earlier ones this turn counted). Rows: FireDecider's ('damage' 0, 'score' the mission's worth) + 'calledid' and 'boarding'
       ('attaching' | 'delivering'). $state: FireDecider's per-target state (its 'value' is used when there). */
    public static function fireRows(AIView $view, array $state = array()): array
    {
        self::$last = array('rows' => 0, 'attaching' => 0, 'delivering' => 0);
        if ((int)$view->gamedata->phase !== 3 || $view->ballistics) return array();

        $rows = array();
        foreach ($view->myUnits() as $unit) {
            if ($view->unitBlock($unit) !== null) continue;
            $boarders = self::boarders($view, $unit);
            if (count($boarders) == 0) continue;
            $flight = ($unit instanceof FighterFlight);

            $targets = array();
            $hostId = null;
            if (!empty($unit->attached)) {
                $keys = array_keys($unit->attached);
                $hostId = (int)$keys[0];
                $host = $view->gamedata->getShipById($hostId);
                if ($host && !$host->isDestroyed() && !self::captured($host, $view->turn) && $host->team != $unit->team) $targets[] = $host;
            } else {
                $here = $unit->getHexPos();
                foreach (self::quarries($view, $unit) as $enemy) {
                    if ($enemy->getHexPos()->distanceTo($here) == 0) $targets[] = $enemy;
                }
            }

            $best = null;
            foreach ($targets as $target) {
                $section = ($hostId !== null) ? (int)$unit->attached[$hostId] : BoardingRules::attachSection($target, $unit, $view->turn);
                $mission = self::mission($view, $unit, $target, $section, $boarders);
                $shots = array();
                foreach ($boarders as $mount) {
                    $shot = $view->boardShot($unit, $mount['weapon'], $target, $mission['mode'], $mission['system']);
                    if ($shot === null && $mission['mode'] === 2) $shot = $view->boardShot($unit, $mount['weapon'], $target, 1, null);
                    if ($shot !== null) $shots[] = array($mount, $shot);
                }
                if (count($shots) == 0) continue;
                if ($hostId === null && !empty($target->Enormous)) {
                    //a failed attach on an Enormous unit rams it: only a sure one, onto a free section
                    $sure = true;
                    foreach ($shots as $pair) if ((int)$pair[1]['chance'] < 100) $sure = false;
                    if (!$sure || self::blocked($view, $unit, $target, $section) !== null) continue;
                }
                if ($flight) {
                    $room = Marines::getMissionCap($target) - self::missions($view, $target, $unit->id);
                    if ($room <= 0) continue;
                    $shots = array_slice($shots, 0, $room);
                }
                $chance = 0;
                foreach ($shots as $pair) $chance += (int)$pair[1]['chance'];
                $score = $mission['value'] * $chance / 100 / count($shots);
                //a claw ship that grapples rides its host for the rest of the game: as ShipDecider's judge, only where the boarding is worth
                //more than that ride (GRAPPLE_COMMIT_SHARE of its own worth) - whatever brought it into the hex (final review #1)
                if (!$flight && $hostId === null) {
                    $commit = (ShipDecider::$grappleCommit !== null) ? (float)ShipDecider::$grappleCommit : AIConfig::GRAPPLE_COMMIT_SHARE;
                    if ($score - $commit * max(1, $view->value($unit)) <= 0) continue;
                }
                if ($best === null || $score > $best['score'] + 1e-9) {
                    $best = array('target' => $target, 'section' => $section, 'mission' => $mission, 'shots' => $shots, 'score' => $score);
                }
            }
            if ($best === null) continue;

            $kind = ($hostId !== null) ? 'delivering' : 'attaching';
            foreach ($best['shots'] as $pair) {
                list($mount, $shot) = $pair;
                $rows[] = array(
                    'unit' => $unit, 'weapon' => $mount['weapon'], 'fighter' => $mount['fighter'], 'target' => $best['target'],
                    'mode' => (int)$shot['mode'], 'chance' => (int)$shot['chance'], 'orders' => 1, 'shots' => (int)$shot['shots'],
                    'damageclass' => $shot['damageclass'], 'damage' => 0, 'score' => $best['mission']['value'],
                    'calledid' => ($shot['calledSystem'] === null) ? -1 : (int)$shot['calledSystem'], 'boarding' => $kind
                );
                self::$last[$kind]++;
            }
            $contingents = 0;
            foreach ($boarders as $mount) $contingents += (int)$mount['weapon']->ammunition;
            self::note($view, $unit, $best['target'], ($hostId !== null) ? null : $best['section'], $contingents, count($boarders),
                (int)$best['mission']['mode'], $flight ? count($best['shots']) : 0);
        }
        self::$last['rows'] = count($rows);
        return $rows;
    }

    // ------------------------------------------------------------------ the ledger

    private static function book(AIView $view): array
    {
        if (self::$ledger === null) self::$ledger = new WeakMap();
        $g = $view->gamedata;
        if (!isset(self::$ledger[$g]) || self::$ledger[$g]['turn'] !== (int)$g->turn || self::$ledger[$g]['phase'] !== (int)$g->phase) {
            self::$ledger[$g] = array('turn' => (int)$g->turn, 'phase' => (int)$g->phase, 'targets' => array());
            self::seed($view);
        }
        return self::$ledger[$g];
    }

    /* Before a decider judges hypothetical places (AIView::atFireTime and its plan rows stand units where they are not): the ledger seeded,
       and the fire of $targets' guns priced, where the units really stand. Neither may be FIRST asked from a place being judged - the seed
       would read the judged unit's own plan row as a move into a quarry's hex and claim it, and the fire would be cached as priced from
       there (Task 5 - FlightDecider::context). */
    public static function prime(AIView $view, array $targets): void
    {
        self::book($view);
        foreach ($targets as $target) self::fires($view, $target);
    }

    //The claims on $target, by unit id.
    private static function claims(AIView $view, BaseShip $target): array
    {
        $book = self::book($view);
        return isset($book['targets'][(int)$target->id]) ? $book['targets'][(int)$target->id] : array();
    }

    /* $unit claims $target this turn: boarding at raw location $section (null: attached already, or a tie), $contingents marines,
       $perTurn deliveries a turn, mission $mode (null: not chosen yet - counted as Capture), $missions pod orders filed. A unit holds one
       claim: a new one replaces it, wherever it was. */
    public static function note(AIView $view, BaseShip $unit, ?BaseShip $target, ?int $section, int $contingents, int $perTurn = 1, ?int $mode = null, int $missions = 0): void
    {
        self::book($view);
        $g = $view->gamedata;
        $book = self::$ledger[$g];
        foreach ($book['targets'] as $id => $claims) unset($book['targets'][$id][(int)$unit->id]);
        $book['targets'][(int)$target->id][(int)$unit->id] = array('location' => ($section === null) ? null : (int)$section,
            'contingents' => (int)$contingents, 'perTurn' => (int)$perTurn, 'mode' => ($mode === null) ? null : (int)$mode, 'missions' => (int)$missions);
        self::$ledger[$g] = $book;
    }

    //The pod missions the bot has filed or planned at $target this turn, $skip's left out.
    private static function missions(AIView $view, BaseShip $target, ?int $skip): int
    {
        $n = 0;
        foreach (self::claims($view, $target) as $id => $claim) if ((int)$id !== (int)$skip) $n += $claim['missions'];
        return $n;
    }

    /* Why $unit may not attach to $target at raw location $location once this turn's claims are counted (the server's limits -
       BoardingRules::blockedReason - with the other claimants standing where they claim), or null. */
    public static function blocked(AIView $view, BaseShip $unit, BaseShip $target, ?int $location): ?string
    {
        $saved = $target->hasAttached;
        try {
            foreach (self::claims($view, $target) as $id => $claim) {
                if ((int)$id === (int)$unit->id || $claim['location'] === null || isset($saved[$id])) continue;
                $target->hasAttached[$id] = $claim['location'];
            }
            return BoardingRules::blockedReason($target, $view->gamedata, $unit, $location);
        } finally {
            $target->hasAttached = $saved;
        }
    return null; }

    /* The claims a new gamedata shows: the bot's boarding orders filed this turn (an earlier slice), and its units with marines that have
       moved this turn into a quarry's hex, unattached (the most valuable quarry there). */
    private static function seed(AIView $view): void
    {
        $g = $view->gamedata;
        foreach ($view->myUnits() as $unit) {
            $filed = array(); //target id => array(orders, mode)
            foreach ($view->mounts($unit) as $mount) {
                if (!BoardingRules::isBoarder($mount['weapon'])) continue;
                foreach ($mount['weapon']->fireOrders as $order) {
                    if ((int)$order->turn !== (int)$g->turn || (int)$order->targetid <= 0) continue;
                    $id = (int)$order->targetid;
                    if (!isset($filed[$id])) $filed[$id] = array(0, (int)$order->firingMode);
                    $filed[$id][0]++;
                }
            }
            $boarders = self::boarders($view, $unit);
            $contingents = 0;
            foreach ($boarders as $mount) $contingents += (int)$mount['weapon']->ammunition;
            $attached = !empty($unit->attached);
            if (count($filed) > 0) {
                foreach ($filed as $id => $order) {
                    $target = $g->getShipById($id);
                    if (!$target) continue;
                    $section = $attached ? null : BoardingRules::attachSection($target, $unit, $g->turn);
                    self::note($view, $unit, $target, $section, $contingents, count($boarders), $order[1], ($unit instanceof FighterFlight) ? $order[0] : 0);
                }
                continue;
            }
            if ($attached || count($boarders) == 0 || $unit->getLastTurnMoved() < (int)$g->turn) continue;
            $here = $unit->getHexPos();
            $pick = null;
            foreach (self::quarries($view, $unit) as $enemy) {
                if ($enemy->getHexPos()->distanceTo($here) != 0) continue;
                if ($pick === null || $view->value($enemy) > $view->value($pick)) $pick = $enemy;
            }
            if ($pick !== null) self::note($view, $unit, $pick, BoardingRules::attachSection($pick, $unit, $g->turn), $contingents, count($boarders));
        }
    }
}

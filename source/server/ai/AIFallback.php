<?php declare(strict_types=1);
/**
 * CPU opponent - the fallback orders (TACTICAL_AI_PLAN.md section 3.3, principle P3).
 *
 * For every phase, the safest legal "do nothing": the orders a bot submits when it has no decider
 * for the phase yet, and the ones it falls back to when a decider's orders are refused. A game
 * with a bot in it can therefore always move on.
 *
 *   Deployment (-1)     first free legal hex of the slot's deployment zone, as the unit stands
 *   Initial Orders (1)  all EW to defence (the DEW row 0 included; none in a nebula) - an LCV's all-but-2 as OEW on the
 *                       nearest enemy ship, the page's LCV rule; no ballistics; a power deficit cleared by switching systems off in system id
 *                       order, primary-section systems last; shields over a shield generator's capacity switched off highest system id first (W1)
 *   Movement (2)        straight on at the current speed
 *   Pre-Firing (5)      nothing
 *   Firing (3)          nothing (the server still intercepts by itself)
 *
 * Until the deciders exist (stages T1-T5) these ARE the bot's play.
 *
 * NOT YET, and each waits for the stage that owns it:
 *   - Initial Orders here clears negative power only the plain way (system id order, 2026-11-27);
 *     choosing WHAT to switch off is PowerDecider's job (stage T3). The server does not refuse a
 *     commit for it - the client does - so this stays the plain retry for when the deciders'
 *     orders are refused.
 *   - Movement here never turns: a unit flying straight into terrain collides, as a human's
 *     would. Steering clear is MoveDecider's job (stage T1b, on ShipMover); this stays the plain
 *     retry for when its orders are refused.
 *
 * Every method returns the plain entries AIOrderBuilder describes - one per unit the bot owns.
 */
class AIFallback
{
    //Entries for the game's current phase.
    public static function orders(TacGamedata $gamedata, int $botId): ?array
    {
        switch ((int)$gamedata->phase) {
            case -1: return self::deployment($gamedata, $botId);
            case 1:  return self::initialOrders($gamedata, $botId);
            case 2:  return self::movement($gamedata, $botId);
            default: return self::nothing($gamedata, $botId); //Pre-Firing, Firing
        }
    return null; }

    //The bot's own units, in the game's order.
    public static function ownUnits(TacGamedata $gamedata, ?int $botId): array
    {
        $units = array();
        foreach ($gamedata->ships as $ship) {
            if ((int)$ship->userid === (int)$botId) $units[] = $ship;
        }
        return $units;
    }

    private static function nothing(TacGamedata $gamedata, int $botId): array
    {
        $entries = array();
        foreach (self::ownUnits($gamedata, $botId) as $ship) $entries[] = AIOrderBuilder::entry($ship);
        return $entries;
    }

    /* DEPLOYMENT. A unit placing this turn gets one 'deploy' row; every other unit gets none
       (DeploymentGamePhase::validateDeployment asks for exactly that). The hex is the first one,
       working outward from the centre of the slot's zone, that the server's own rule accepts and
       that neither terrain nor another unit of this fleet already stands on.

       Facing, heading and speed are the 'start' row's, which is what the client's deploy copies
       (movement.js deploy) - except that a unit which cannot move is placed at speed 0. */
    /* $planned (DeployDecider, stage T1a): ship id => array('x', 'y', 'facing', 'speed') for the
       units a formation has a place for. Those stand where it says; every other unit that places
       now - a mine, one the formation had no room for - gets the fallback hex, clear of the planned
       ones. G3: a place may carry 'value' - a base's spin (FleetDeployer::staticPlan) - which goes into
       the deploy row; a rotating base placed here (no plan) spins -1, the page's rule for "rotating"
       (movement.js canRotate: base and not nonRotating). */
    public static function deployment(TacGamedata $gamedata, int $botId, array $planned = array()): array
    {
        $entries = array();
        $taken = array();
        foreach ($gamedata->blockedHexes ?: array() as $hex) {
            $blocked = new OffsetCoordinate($hex);
            $taken[$blocked->q . ',' . $blocked->r] = true;
        }
        foreach ($planned as $place) $taken[(int)$place['x'] . ',' . (int)$place['y']] = true;

        foreach (self::ownUnits($gamedata, $botId) as $ship) {
            $entry = AIOrderBuilder::entry($ship);

            if (self::placesNow($ship, $gamedata)) {
                $start = $ship->getLastMovement();

                if ($start && isset($planned[(int)$ship->id])) {
                    $place = $planned[(int)$ship->id];
                    $entry['movement'][] = AIOrderBuilder::move('deploy', new OffsetCoordinate((int)$place['x'], (int)$place['y']),
                        $place['speed'], $place['facing'], $place['facing'], $gamedata->turn, 0, isset($place['value']) ? (int)$place['value'] : 0);
                    $entries[] = $entry;
                    continue;
                }

                $hex = self::findDeploymentHex($ship, $gamedata, $start, $taken);
                if ($hex !== null && $start) {
                    $taken[$hex->q . ',' . $hex->r] = true;
                    $speed = self::isImmobile($ship) ? 0 : $start->speed;
                    $spin = (!empty($ship->base) && empty($ship->nonRotating)) ? -1 : 0; //G3: a rotating base's spin
                    $entry['movement'][] = AIOrderBuilder::move('deploy', $hex, $speed, $start->heading, $start->facing, $gamedata->turn, 0, $spin);
                }
            }

            $entries[] = $entry;
        }

        return $entries;
    }

    //Must this unit supply a deploy row in this Deployment phase?
    private static function placesNow(BaseShip $ship, TacGamedata $gamedata): bool
    {
        if ($ship->isDestroyed() || $ship->isTerrain()) return false;
        if ($ship->getTurnPlaced($gamedata) != $gamedata->turn) return false;

        //An arrival from hyperspace is placed by the server (JumpEngine::placeArrivingReinforcements);
        //where it was not, leaving it in hyperspace is the legal "do nothing".
        if (JumpEngine::isArrivingReinforcement($ship, $gamedata)) return false;

        foreach ($ship->movement as $move) {
            if ($move->type == 'deploy' && $move->turn == $gamedata->turn) return false; //already placed
        }

        return true;
    }

    private static function isImmobile(BaseShip $ship): bool
    {
        return !empty($ship->base) || !empty($ship->smallBase) || !empty($ship->osat) || !empty($ship->mine);
    }

    /* The first acceptable hex for $ship, nearest the zone's centre first, or null. A second pass
       allows a hex this fleet already uses: the server has no one-unit-per-hex rule for deployment,
       and a stacked fleet is better than a fleet that cannot be placed. */
    private static function findDeploymentHex(BaseShip $ship, TacGamedata $gamedata, MovementOrder $start, array $taken): ?OffsetCoordinate
    {
        if (!$start) return null;
        $slot = $gamedata->getSlotById($ship->slot);
        if (!$slot) return null;

        $candidates = self::hexesAround((int)$slot->depx, (int)$slot->depy, max((int)$slot->depwidth, (int)$slot->depheight) + 1);

        foreach (array(false, true) as $allowStacking) {
            foreach ($candidates as $hex) {
                if (!$allowStacking && isset($taken[$hex->q . ',' . $hex->r])) continue;

                $probe = new MovementOrder(-1, 'deploy', $hex, 0, 0, $start->speed, $start->heading, $start->facing, false, $gamedata->turn, 0, 0);
                if (DeploymentGamePhase::validateDeploymentArea($gamedata, $ship, $probe)) return $hex;
            }
        }

        return null;
    }

    //Every hex within $radius of ($q, $r), nearest first; ties in a fixed order (row, then column).
    private static function hexesAround(int $q, int $r, int $radius): array
    {
        $radius = max(1, min(40, (int)$radius));
        $centre = new OffsetCoordinate($q, $r);

        $hexes = array();
        for ($dr = -$radius; $dr <= $radius; $dr++) {
            for ($dq = -$radius; $dq <= $radius; $dq++) {
                $hex = new OffsetCoordinate($q + $dq, $r + $dr);
                $distance = (int)$centre->distanceTo($hex);
                if ($distance > $radius) continue;
                $hexes[] = array($distance, $hex->r, $hex->q, $hex);
            }
        }

        usort($hexes, function ($a, $b) {
            if ($a[0] !== $b[0]) return $a[0] - $b[0];
            if ($a[1] !== $b[1]) return $a[1] - $b[1];
            return $a[2] - $b[2];
        });

        return array_map(function ($row) { return $row[3]; }, $hexes);
    }

    /* INITIAL ORDERS. Every ship puts its whole sensor output into defensive EW; the client turns
       unspent EW into DEW at commit in the same way. Flights have no EW of their own to set. */
    private static function initialOrders(TacGamedata $gamedata, int $botId): array
    {
        $entries = array();
        $view = null; //built only for an LCV's lock

        foreach (self::ownUnits($gamedata, $botId) as $ship) {
            $entry = AIOrderBuilder::entry($ship);

            if (!($ship instanceof FighterFlight) && !$ship->isDestroyed() && !$ship->isTerrain()
                && $ship->getTurnDeployed($gamedata) <= $gamedata->turn) {
                /* Power before EW: a scanner switched off for the deficit gives no DEW. The deficit before the shields: a generator
                   switched off holds none. Each row is also written onto its system, so what follows reads the ship as it will be. */
                $rows = array_merge(self::deficitRows($ship, $gamedata->turn), self::shieldRows($ship, $gamedata->turn));
                foreach ($rows as $row) {
                    if (!isset($entry['systems'][$row['systemid']])) $entry['systems'][$row['systemid']] = array('id' => $row['systemid'], 'power' => array());
                    $entry['systems'][$row['systemid']]['power'][] = $row;
                }
                /* EW (the user, 2026-11-27): the DEW row as the page writes it at commit, 0 included - and no EW row at all in a
                   nebula, where the page writes none (EWDecider::plan's rule). An LCV the page holds to "all but 2 points in OEW"
                   (ew.checkLCVSensors) puts them on the nearest enemy ship it may lock on to (lcvTarget). */
                if (!TacGamedata::$nebulaPresent) {
                    //the page's figure (EWDecider::points - EW::getScannerOutput calls a base with a disabled C&C sensorless; the page does not)
                    $output = EWDecider::points($ship, $gamedata->turn);
                    $target = null;
                    if ($output > 2 && $ship->hasSpecialAbility('LCVSensors')) {
                        if ($view === null) $view = new AIView($gamedata, $botId);
                        $target = self::lcvTarget($view, $ship);
                    }
                    if ($target !== null) $entry['EW'][] = AIOrderBuilder::ew($ship->id, $gamedata->turn, 'OEW', $output - 2, $target->id);
                    $entry['EW'][] = AIOrderBuilder::ew($ship->id, $gamedata->turn, 'DEW', $target !== null ? 2 : $output);
                }
            }

            $entries[] = $entry;
        }

        return $entries;
    }

    /* W1 (the user, 2026-11-27): the page will not commit a ship with more active shields than its shield generator holds
       (ship.js checkShieldGenerator - PowerDecider::shields' rule). The plain answer: the lowest system ids keep their shields
       up to the generator's capacity, every other one is switched off. No ranking - this is the retry, not a decision. */
    private static function shieldRows(BaseShip $ship, int|float|null $turn): array
    {
        $active = PowerDecider::activeShields($ship, $turn);
        $capacity = PowerDecider::shieldCapacity($ship, $turn);
        if (count($active) <= $capacity) return array();

        usort($active, function ($a, $b) { return (int)$a->id - (int)$b->id; });
        $rows = array();
        foreach (array_slice($active, max(0, $capacity)) as $shield) {
            $rows[] = self::switchOff($ship, $shield, $turn);
        }
        return $rows;
    }

    /* The user, 2026-11-27: the page will not commit a ship in a power deficit while anything it can switch off still draws power
       (getShipsNegativePower). The plain answer: what the page's Off button allows (PowerDecider::sheddable's list - never the
       reactor or the C&C), switched off until the balance is 0 or more - outer sections' systems first in SYSTEM ID order, then
       the PRIMARY section's (deficitOrder). Only on a ship whose balance
       PowerDecider answers for (understands(): no base, capacitor or boost) and never on a mine - as PowerDecider::plan(). */
    private static function deficitRows(BaseShip $ship, int|float|null $turn): array
    {
        if (!empty($ship->mine) || !PowerDecider::understands($ship, $turn)) return array();
        $balance = PowerDecider::balance($ship, $turn);
        if ($balance >= 0) return array();

        $list = PowerDecider::sheddable($ship, $turn);
        usort($list, array('AIFallback', 'deficitOrder'));
        $rows = array();
        foreach ($list as $system) {
            if ($balance >= 0) break;
            $rows[] = self::switchOff($ship, $system, $turn);
            $balance += $system->powerReq;
        }
        return $rows;
    }

    /* The LCV's OEW target (the user, 2026-11-27: "put the required amount of OEW on the nearest enemy ship"), or null: none (a
       docking rider, whose EW the page suspends, or no enemy to lock on to). Among the units the page lets a ship lock on to
       (EWDecider::lockable - on the board, targetable, not riding a docking bay), never a mine or terrain, and NEVER a true-stealth
       unit, detected or not: the fallback may be reading an UNMASKED load (a retry runs before any mask), where an undetected one
       still stands at its real hex - and masking here a second time is not safe (the Chameleon disguise is applied per mask).
       The nearest ship, ties by id; a flight only when no ship may take it (EWDecider's LCV rule). */
    private static function lcvTarget(AIView $view, BaseShip $ship)
    {
        if (HangarOps::bayCarrierAttachedTo($ship, $view->gamedata) !== null) return null;
        $from = $ship->getHexPos();
        $bestShip = null;
        $bestFlight = null;
        foreach (EWDecider::lockable($view) as $enemy) {
            if (!empty($enemy->trueStealth) || !empty($enemy->mine) || $enemy->isTerrain() || $enemy->isDestroyed()) continue;
            $key = array($from->distanceTo($enemy->getHexPos()), (int)$enemy->id);
            if ($enemy instanceof FighterFlight) {
                if ($bestFlight === null || $key < $bestFlight[0]) $bestFlight = array($key, $enemy);
            } else if ($bestShip === null || $key < $bestShip[0]) {
                $bestShip = array($key, $enemy);
            }
        }
        if ($bestShip !== null) return $bestShip[1];
        return $bestFlight !== null ? $bestFlight[1] : null;
    }

    /* deficitRows' order (the user, 2026-11-27): PRIMARY systems (location 0 - the scanner and the other core systems, which have
       the lowest ids) last; otherwise by system id. Public for ordersHarness, which checks the order. */
    public static function deficitOrder($a, $b): int
    {
        $primaryA = ((int)$a->location === 0) ? 1 : 0;
        $primaryB = ((int)$b->location === 0) ? 1 : 0;
        if ($primaryA !== $primaryB) return $primaryA - $primaryB;
        return (int)$a->id - (int)$b->id;
    }

    //An "off" row for this turn, also written onto the loaded system (PowerDecider's way) so that what is read next sees it off.
    private static function switchOff(BaseShip $ship, $system, int|float|null $turn): array
    {
        $system->power[] = new PowerManagementEntry(-1, $ship->id, $system->id, 1, $turn, 0);
        return AIOrderBuilder::power($ship->id, $system->id, $turn, 1);
    }

    /* MOVEMENT. Each of the bot's ACTIVE units flies straight on: one 'move' row per hex of its
       speed, along its heading. No thrust is needed for that, so there is nothing to pay.
       A unit that cannot move, or is riding another unit, sends no rows - the same empty list the
       client sends for it. */
    private static function movement(TacGamedata $gamedata, int $botId): array
    {
        $active = array();
        foreach ($gamedata->getMyActiveShips() as $ship) $active[$ship->id] = true;

        $entries = array();

        foreach (self::ownUnits($gamedata, $botId) as $ship) {
            $entry = AIOrderBuilder::entry($ship);

            if (isset($active[$ship->id])) $entry['movement'] = self::straightRows($ship, $gamedata);

            $entries[] = $entry;
        }

        return $entries;
    }

    //One unit's "straight on" rows; none for a unit that cannot move or is riding another.
    public static function straightRows(BaseShip $ship, TacGamedata $gamedata): array
    {
        $rows = array();
        if ($ship->isDestroyed() || self::isImmobile($ship) || !empty($ship->attached)) return $rows;

        $last = $ship->getLastMovement();
        if (!$last) return $rows;

        /* Stage T5f-5: a ship owing an extended turn (a Hard bot begins them) completes it before anything else - or the page
           has cancelled it at activation, which ShipMover writes the same way - and only then flies on. */
        if (Movement::getOwedExtendedTurn($ship->movement, $gamedata->turn)) {
            try {
                $mover = ShipMover::forShip($ship, $gamedata);
                if ($mover !== null) {
                    $mover->apply(ShipMover::COMPLETE_EXTENDED); //refused when the page has cancelled it (the forced row is already there)
                    if ($mover->finish()) return $mover->rows();
                }
            } catch (Throwable $e) {
                //the plain rows below
            }
        }

        $order = AIOrderBuilder::initiativeOrder($ship, $gamedata);
        $position = new OffsetCoordinate($last->position);
        for ($step = 0; $step < (int)$last->speed; $step++) {
            $position = $position->moveToDirection((int)$last->heading);
            $rows[] = AIOrderBuilder::move('move', $position, $last->speed, $last->heading, $last->facing, $gamedata->turn, $order);
        }

        return $rows;
    }
}

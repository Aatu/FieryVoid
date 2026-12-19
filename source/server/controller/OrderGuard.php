<?php declare(strict_types=1);

/* ORDER_VALIDATION_PLAN.md - THE SERVER'S CHECKS ON WHAT A SUBMISSION MAY ORDER.

   A submission arrives as a list of POST-side units (Manager::getShipsFromJSON / ShipPayload). Every phase that
   writes orders skips the units the submitter does not own with `$ship->userid != $gameData->forPlayer` - and that
   userid used to be the POST's own claim. This class makes the claims the server's before any phase reads them.

   Log line, one per finding (the shape the thrust validator set, so one grep finds every audit):
       OrderAudit[<check>][LOG-ONLY|ENFORCED]: game <g> turn <t> phase <p> player <u> unit <id>: <reason>
   <u> is the SUBMITTING player. */
class OrderGuard
{
    /* The submit's active-ship check (Manager::submitForPlayer): true when a ship the game has active is missing from the
       posted value. Either side may be a ship id, -1 (none) or a list of ids (ships that move at once): both become id
       lists first. Until 2026-12-19 it was `$posted != $game && array_diff($game, $posted)`, which threw a TypeError
       (a 500) whenever a side was not an array - a single ship id, or -1 against a list. */
    public static function activeShipMismatch(int|array|string|null $game, int|array|string|null $posted): bool
    {
        return count(array_diff(self::activeShipIds($game), self::activeShipIds($posted))) > 0;
    }

    private static function activeShipIds(int|array|string|null $v): array
    {
        if (is_string($v)) { $d = json_decode($v, true); $v = ($d === null) ? (int)$v : $d; }
        if (is_array($v)) return array_values(array_filter(array_map('intval', $v), fn($id) => $id > 0));
        return ((int)$v > 0) ? array((int)$v) : array();
    }

    /* STAGE 2 switch. true (the default, the user's ruling 2026-12-03: enforce, proven by the pre-deploy tests rather
       than by a live log-only cycle) = offending entries are logged as ENFORCED and removed before any phase writes
       them. false = LOG-ONLY: logged and left in place - the fallback if honest play ever trips it. */
    public static $enforceIdentity = true;

    /* STAGE 4 switch. true (the default, D4) = an illegal Initial Orders power allocation REFUSES the whole submission,
       with a message naming the unit and the rule (D1). false = LOG-ONLY. */
    public static $enforcePower = true;

    /* STAGE 1 - OWNERSHIP, enforced from the start (no switch: an honest page posts only its own units - plus a jump
       gate it signals - each under its real owner, so this changes nothing for it).

       Each POST-side unit takes the owner the AUTHORITATIVE gamedata gives it. A unit the game does not have gets
       owner -1, which every phase's guard skips. Same keys back, same objects.

       STAGE 2 - every unit the game has then has its entries pinned (pinEntries). EVERY one, not only the
       submitter's: the gate-signal path reads orders off a gate the submitter does not own.

       Called from Manager::submitForPlayer for every phase except Buying (the slot check owns that) and Movement
       (it matches the server's own active-ship list).

       ⚠️ The id is CAST: TacGamedata::getShipById compares with ===, so a string id would find nothing
       ([[arch_spawned_ship_string_id_trap]]).
       ⚠️ A jump gate the submitter does not own stays not-owned, which is exactly what sends it down
       InitialOrdersGamePhase's gate-signal branch (JUMP_GATES_PLAN.md - anyone may signal a gate). */
    public static function bindOwners(TacGamedata $gd, array $ships, int $userid): array
    {
        foreach ($ships as $ship) {
            $real = $gd->getShipById((int)$ship->id);

            if ($real === null) {
                self::log('owner', true, $gd, $userid, $ship->id, 'unknown unit');
                $ship->userid = -1;
                continue;
            }

            $owner = (int)$real->userid;
            if ((int)$ship->userid !== $owner) {
                self::log('owner', true, $gd, $userid, $ship->id,
                    'claimed for player ' . (int)$ship->userid . ', owned by player ' . $owner);
            }
            $ship->userid = $owner;

            foreach (self::pinEntries($gd, $ship, (int)$gd->turn) as $reason) {
                self::log('identity', self::$enforceIdentity, $gd, $userid, $ship->id, $reason);
            }
        }

        return $ships;
    }

    /* STAGE 2 - ENTRY IDENTITY. Every EW, power and fire entry carries ids of its own, and the server writes THOSE,
       not the unit it was posted under: submitEW the row's shipid, submitPower its shipid/systemid, Firing the
       order's shooterid. So a row posted on your own unit could write power for an enemy's weapon (type 1 = OFFLINE),
       EW for any unit, or an order that fires an enemy's gun. The honest page writes the unit's and system's own ids
       into every entry it makes (ew.js, power.js, weaponManager.js; a flight's craft use the FLIGHT's id and the
       craft system's id).

       Returns one reason per offending entry (the first rule it breaks). With $enforceIdentity it also removes them:
       EW and power rows are dropped; a fire order is marked ->rejected AND detached, the convention
       Firing::validateFireOrders uses (D2).
         EW:    shipid = the unit; turn = $turn; targetid = -1 or a unit the game has.
         power: shipid = the unit; systemid = the (sub)system it was posted under; that system is on the REAL unit
                (a POST can claim a bigger flight than the real one).
         fire:  shooterid = the unit. (Its weaponid is Firing's: validateFireOrders resolves it against the REAL
                shooter and drops what does not name a weapon.)
       A unit the game does not have is not pinned - owner -1 already keeps every phase off it. */
    public static function pinEntries(TacGamedata $gd, BaseShip $postShip, int $turn): array
    {
        $unitId = (int)$postShip->id;
        $real = $gd->getShipById($unitId);
        if ($real === null) return array();

        $reasons = array();

        if (is_array($postShip->EW)) {
            $kept = array();
            foreach ($postShip->EW as $key => $ew) {
                $why = null;
                $what = 'EW row ' . self::word($ew->type);
                if ((int)$ew->shipid !== $unitId) $why = $what . ' names unit ' . (int)$ew->shipid;
                else if ((int)$ew->turn !== $turn) $why = $what . ' is dated turn ' . (int)$ew->turn;
                else if ((int)$ew->targetid !== -1 && $gd->getShipById((int)$ew->targetid) === null) $why = $what . ' targets unknown unit ' . (int)$ew->targetid;

                if ($why === null) $kept[$key] = $ew;
                else $reasons[] = $why;
            }
            if (self::$enforceIdentity && count($kept) !== count($postShip->EW)) $postShip->EW = array_values($kept);
        }

        foreach ($postShip->systems as $system) {
            $realSystem = $real->getSystemById($system->id);
            self::pinSystem($system, $realSystem, $unitId, $reasons);

            //a flight's craft carry systems of their own (its weapons, its boostable systems)
            if (!empty($system->systems) && is_array($system->systems)) {
                foreach ($system->systems as $sub) {
                    $realSub = ($realSystem !== null && method_exists($realSystem, 'getSystemById')) ? $realSystem->getSystemById($sub->id) : null;
                    self::pinSystem($sub, $realSub, $unitId, $reasons);
                }
            }
        }

        return $reasons;
    }

    //One (sub)system's power rows and fire orders - see pinEntries
    private static function pinSystem(ShipSystem $system, ?ShipSystem $realSystem, int $unitId, array &$reasons): void
    {
        $systemId = (int)$system->id;

        if (!empty($system->power) && is_array($system->power)) {
            $kept = array();
            foreach ($system->power as $key => $power) {
                if (!is_object($power)) { $kept[$key] = $power; continue; } //ShipPayload builds objects; DBManager::submitPower copes with the rest
                $why = null;
                $what = 'power row on system ' . $systemId;
                if ((int)$power->shipid !== $unitId) $why = $what . ' names unit ' . (int)$power->shipid;
                else if ((int)$power->systemid !== $systemId) $why = $what . ' names system ' . (int)$power->systemid;
                else if ($realSystem === null) $why = $what . ': the unit has no such system';

                if ($why === null) $kept[$key] = $power;
                else $reasons[] = $why;
            }
            if (self::$enforceIdentity && count($kept) !== count($system->power)) $system->power = array_values($kept);
        }

        if (!empty($system->fireOrders) && is_array($system->fireOrders)) {
            $kept = array();
            foreach ($system->fireOrders as $fire) {
                if ((int)$fire->shooterid === $unitId) { $kept[] = $fire; continue; }
                $reasons[] = 'fire order on system ' . $systemId . ' names shooter ' . (int)$fire->shooterid;
                if (self::$enforceIdentity) $fire->rejected = true;
                else $kept[] = $fire;
            }
            if (self::$enforceIdentity && count($kept) !== count($system->fireOrders)) $system->fireOrders = $kept;
        }
    }

    /* ====================================================================================================================
       STAGE 4 - POWER LEGALITY. What the page lets a player do with power (power.js, SystemInfoButtons), checked against
       the AUTHORITATIVE unit, in Initial Orders - the only phase that writes power rows (the Deployment / Pre-Firing / Fire
       submitPower calls are all inside commented-out "boost in other phases" blocks).

       Each system is read as the PAGE is sent it (stripForJson), not as the server holds it: an Expert Laser / Ion
       Technician makes a weapon boostable only in what the page receives (Officers), and powerLocked exists only there.
       ==================================================================================================================== */

    //Every power row of this turn a POST-side unit carries, its craft's systems included.
    public static function postedPowerRows(BaseShip $postShip, int $turn): array
    {
        $rows = array();
        foreach ($postShip->systems as $system) {
            $all = array($system);
            if (!empty($system->systems) && is_array($system->systems)) $all = array_merge($all, $system->systems);
            foreach ($all as $one) {
                if (empty($one->power) || !is_array($one->power)) continue;
                foreach ($one->power as $row) {
                    if (is_object($row) && (int)$row->turn === $turn) $rows[] = $row;
                }
            }
        }
        return $rows;
    }

    /* The page's power RIGHTS, row by row. One reason per broken rule:
       - boost (2) only on a system the page may boost - boostable as sent; a drive that charges the Ancient way is
         boostable while it may EXTRA-CHARGE, up to getChargeBoostMax levels (the page's JumpEngine constructor);
       - a boost level of at least 1, and the system's boost levels summed within its maxBoostLevel when it has one
         (power.clickPlus; the page writes ONE row per system and raises its amount, so rows are not levels);
       - offline (1) not on a system locked on (powerLocked - SystemInfoButtons canOffline) unless a critical forces it off
         (the page writes that row itself, locked or not). NOT "only where canOffLine":
         the Off button also takes any system that draws power, and the page switches systems off for criticals, jump
         point maintenance and a Vorlon capacitor - an off row on a system that draws nothing frees no power;
       - overload (3) only on an overloadable Weapon (canOverload). */
    public static function powerRights(BaseShip $real, array $rows, int $turn): array
    {
        $reasons = array();
        $known = array();  //spl_object_id => the system as the page sees it
        $levels = array();

        foreach ($rows as $row) {
            $system = $real->getSystemById((int)$row->systemid);
            if ($system === null) continue; //not a system of this unit: Stage 2's to judge
            $key = spl_object_id($system);
            if (!isset($known[$key])) $known[$key] = self::pageSystem($system, $turn);
            $page = $known[$key];
            $type = (int)$row->type;

            if ($type === 2) {
                if (!$page['boostable']) { $reasons[] = $page['label'] . ' cannot be boosted'; continue; }
                if ((int)$row->amount < 1) { $reasons[] = $page['label'] . ' has a boost of ' . (int)$row->amount; continue; }
                $levels[$key] = ($levels[$key] ?? 0) + (int)$row->amount;
            } else if ($type === 1) {
                //a critical forcing it off writes the row itself (power.copyLastTurnPower -> applyForcedOfflineEntry), locked or not
                if ($page['locked'] && !PowerDecider::forcedOff($system, $turn)) $reasons[] = $page['label'] . ' is locked on and cannot be switched off';
            } else if ($type === 3) {
                if (!$page['overloadable']) $reasons[] = $page['label'] . ' cannot overload';
            }
        }

        foreach ($levels as $key => $level) {
            $max = $known[$key]['max'];
            if ($max !== null && $level > (int)$max) $reasons[] = $known[$key]['label'] . ' is boosted ' . $level . ' times, ' . (int)$max . ' at most';
        }

        return $reasons;
    }

    //A system's power rights as the page derives them from what it is sent
    private static function pageSystem(ShipSystem $system, int $turn): array
    {
        $sent = $system->stripForJson();
        $boostable = property_exists($sent, 'boostable') ? (bool)$sent->boostable : (bool)$system->boostable;
        $max = property_exists($sent, 'maxBoostLevel') ? $sent->maxBoostLevel : $system->maxBoostLevel;
        if ($system instanceof JumpEngine && $system->hasAdvancedCharging()) {
            $chargeMax = (int)$system->getChargeBoostMax($turn);
            if ($chargeMax > 0) { $boostable = true; $max = $chargeMax; }
            else $max = 1; //charged: a Jump to Hyperspace, Yes/No. (Uncharged the page offers none - allowed here, judged by the jump checks.)
        }
        $overloadable = ($system instanceof Weapon) && (property_exists($sent, 'overloadable') ? (bool)$sent->overloadable : (bool)$system->overloadable);

        return array('boostable' => $boostable, 'max' => $max, 'locked' => !empty($sent->powerLocked), 'overloadable' => $overloadable,
            'label' => self::word($system->displayName) . ' (#' . (int)$system->id . ')');
    }

    /* Why the balance below cannot judge this unit, or null when it can (PowerDecider::balance ports the page's
       getReactorPower for one reactor): a base (several reactors, its own branch), a Vorlon Power Capacitor (stored
       power and vortex upkeep), a Traveler's bay sharing its riders' surplus (getDockedPowerShared). */
    public static function powerUnmodelled(BaseShip $real): ?string
    {
        if (!empty($real->base) || !empty($real->smallBase)) return 'a base';
        foreach ($real->systems as $system) {
            if ($system->name === 'powerCapacitor') return 'a Power Capacitor';
            if (!empty($system->sharesDockedPower)) return 'a Docking Bay sharing power';
        }
        return null;
    }

    /* Ships the page's commit gate never asks about power (power.getShipsNegativePower): flights, terrain, mines, the
       destroyed and the powerless (reactor gone or shut down), and a unit not on the board yet unless it is a
       reinforcement setting its power up from hyperspace (canManagePowerFromHyperspace). */
    private static function powerSkipped(TacGamedata $gd, BaseShip $real, int $turn): bool
    {
        if ($real instanceof FighterFlight || $real->isTerrain() || !empty($real->mine) || $real->isDestroyed()) return true;
        $reactor = null;
        foreach ($real->systems as $system) { if ($system->name === 'reactor') { $reactor = $system; break; } }
        if ($reactor === null || $reactor->isDestroyed() || PowerDecider::crits($reactor, 'ForcedOfflineOneTurn', $turn) > 0) return true;
        if ($real->getTurnDeployed($gd) > $turn && !(!empty($real->reinforcement) && $real->arrivalTurn === null)) return true;
        return false;
    }

    /* The page's commit gate (getShipsNegativePower): a ship in deficit is refused only while something it may still
       switch off draws power (getRemainingFreeablePower - not the reactor, draws power, not locked on, not destroyed,
       not off, not holding this turn's order). A deficit with nothing left to switch off is let through. $gd must hold
       this submission's power rows (InitialOrdersGamePhase's reload after submitPower); the fire orders are the POST's,
       because this turn's ballistic orders are written after this check. null = nothing to refuse (or not judged).

       ⚠️ $before = the PRE-submission load. Reactor::effectCriticals credits each Plasma Battery's charge from its LATEST
       note into the reactor's outputMod, and this commit writes that note - the charge LEFT after the page spent it -
       before $gd was reloaded. The page judged the turn-start charge, which only $before still holds, so the reactor's
       outputMod is taken from there (balance() is linear in it; nothing else moves the reactor's outputMod mid-phase). */
    public static function powerBalance(TacGamedata $gd, BaseShip $postShip, int $turn, ?TacGamedata $before = null): ?string
    {
        $real = $gd->getShipById((int)$postShip->id);
        if ($real === null || self::powerSkipped($gd, $real, $turn) || self::powerUnmodelled($real) !== null) return null;

        $balance = PowerDecider::balance($real, $turn) + self::efficientTransfer($real, $turn);
        $earlier = $before ? $before->getShipById((int)$postShip->id) : null;
        if ($earlier !== null) $balance += self::reactorOutputMod($earlier) - self::reactorOutputMod($real);
        if ($balance >= 0) return null;

        $freeable = 0;
        foreach ($real->systems as $system) {
            if ($system->name === 'reactor' || !($system->powerReq > 0)) continue;
            if ($system->isDestroyed() || PowerDecider::isOff($system, $turn)) continue;
            if (!empty($system->stripForJson()->powerLocked)) continue;
            if (self::lockedByOrder($system, $postShip, $turn)) continue;
            $freeable += $system->powerReq;
        }
        if ($freeable <= 0) return null;

        return 'reactor deficit of ' . (-$balance) . ' while ' . $freeable . ' power can still be switched off';
    }

    private static function reactorOutputMod(BaseShip $ship): int
    {
        foreach ($ship->systems as $system) { if ($system->name === 'reactor') return (int)$system->outputMod; }
        return 0;
    }

    /* An Expert Technician's Efficient Transfers (officers.efficientTransferBonus): +1 while the player has switched off
       at least one system that draws power. The page adds it to the balance; the server has no twin of it elsewhere. */
    private static function efficientTransfer(BaseShip $real, int $turn): int
    {
        if (!TacGamedata::$officersPresent || !Officers::isActive($real, 'OFF_TECH', $turn)) return 0;
        foreach ($real->systems as $system) {
            if ($system->isDestroyed() || !($system->powerReq > 0)) continue;
            if (PowerDecider::isOff($system, $turn) && !PowerDecider::forcedOff($system, $turn)) return 1;
        }
        return 0;
    }

    //weaponManager.hasFiringOrder in Initial Orders: a BALLISTIC system holding this turn's order (not a homing missile's
    //re-attack, not a Meteor Defence declaration) - the page will not switch it off
    private static function lockedByOrder($system, BaseShip $postShip, int $turn): bool
    {
        if (empty($system->ballistic)) return false;
        $posted = $postShip->getSystemById($system->id);
        if ($posted === null || empty($posted->fireOrders) || !is_array($posted->fireOrders)) return false;
        foreach ($posted->fireOrders as $fire) {
            if ((int)$fire->turn !== $turn || $fire->type === 'meteorDefence') continue;
            if ($fire->damageclass === AmmoMissileHM::REATTACK_CLASS) continue;
            return true;
        }
        return false;
    }

    //InitialOrdersGamePhase, before submitPower: the rights. Logs every problem; when enforcing, refuses (D1).
    public static function auditPowerRights(TacGamedata $gd, BaseShip $postShip, int $userid): void
    {
        $real = $gd->getShipById((int)$postShip->id);
        if ($real === null) return;
        $turn = (int)$gd->turn;
        $reasons = self::powerRights($real, self::postedPowerRows($postShip, $turn), $turn);
        foreach ($reasons as $reason) self::log('power', self::$enforcePower, $gd, $userid, $postShip->id, $reason);
        if (!empty($reasons) && self::$enforcePower) {
            throw new Exception('Orders refused: ' . self::unitLabel($real) . ' - power: ' . $reasons[0] . '.');
        }
    }

    //InitialOrdersGamePhase, after the reload that holds this submission's power rows: the balance. $before - see powerBalance.
    public static function auditPowerBalance(TacGamedata $gd, BaseShip $postShip, int $userid, ?TacGamedata $before = null): void
    {
        $real = $gd->getShipById((int)$postShip->id);
        $turn = (int)$gd->turn;
        if ($real === null || self::powerSkipped($gd, $real, $turn)) return;
        $unmodelled = self::powerUnmodelled($real);
        if ($unmodelled !== null) {
            self::log('power', false, $gd, $userid, $postShip->id, 'unmodelled (' . $unmodelled . ') - allowed');
            return;
        }
        $problem = self::powerBalance($gd, $postShip, $turn, $before);
        if ($problem === null) return;
        self::log('power', self::$enforcePower, $gd, $userid, $postShip->id, $problem);
        if (self::$enforcePower) throw new Exception('Orders refused: ' . self::unitLabel($real) . ' - power: ' . $problem . '.');
    }

    /* A unit for a refusal message: Manager writes Debug::clientMessage's text into JSON by concatenation, and the page
       shows it - so letters, digits and a little punctuation only, plus the id. */
    public static function unitLabel(?BaseShip $real): string
    {
        $name = trim(preg_replace('/[^\p{L}\p{N} #\'().,-]/u', '', (string)$real->name));
        return ($name === '' ? 'unit' : $name) . ' (#' . (int)$real->id . ')';
    }

    //A client-supplied word (an EW type) made safe for one log line
    private static function word(int|string|null $text): string
    {
        return substr(preg_replace('/[^A-Za-z0-9 _-]/', '', (string)$text), 0, 24);
    }

    public static function log(string $check, bool $enforced, TacGamedata $gd, int $userid, ?int $unitId, string $reason): void
    {
        error_log('OrderAudit[' . $check . '][' . ($enforced ? 'ENFORCED' : 'LOG-ONLY') . ']: game ' . (int)$gd->id
            . ' turn ' . (int)$gd->turn . ' phase ' . (int)$gd->phase . ' player ' . $userid
            . ' unit ' . (int)$unitId . ': ' . $reason);
    }
}

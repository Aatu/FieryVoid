<?php

/* ORDER_VALIDATION_PLAN.md - THE SERVER'S CHECKS ON WHAT A SUBMISSION MAY ORDER.

   A submission arrives as a list of POST-side units (Manager::getShipsFromJSON / ShipPayload). Every phase that
   writes orders skips the units the submitter does not own with `$ship->userid != $gameData->forPlayer` - and that
   userid used to be the POST's own claim. This class makes the claims the server's before any phase reads them.

   Log line, one per finding (the shape the thrust validator set, so one grep finds every audit):
       OrderAudit[<check>][LOG-ONLY|ENFORCED]: game <g> turn <t> phase <p> player <u> unit <id>: <reason>
   <u> is the SUBMITTING player. */
class OrderGuard
{
    /* STAGE 2 switch. true (the default, the user's ruling 2026-12-03: enforce, proven by the pre-deploy tests rather
       than by a live log-only cycle) = offending entries are logged as ENFORCED and removed before any phase writes
       them. false = LOG-ONLY: logged and left in place - the fallback if honest play ever trips it. */
    public static $enforceIdentity = true;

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
    private static function pinSystem($system, $realSystem, int $unitId, array &$reasons): void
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

    //A client-supplied word (an EW type) made safe for one log line
    private static function word($text): string
    {
        return substr(preg_replace('/[^A-Za-z0-9 _-]/', '', (string)$text), 0, 24);
    }

    public static function log(string $check, bool $enforced, TacGamedata $gd, int $userid, $unitId, string $reason): void
    {
        error_log('OrderAudit[' . $check . '][' . ($enforced ? 'ENFORCED' : 'LOG-ONLY') . ']: game ' . (int)$gd->id
            . ' turn ' . (int)$gd->turn . ' phase ' . (int)$gd->phase . ' player ' . $userid
            . ' unit ' . (int)$unitId . ': ' . $reason);
    }
}

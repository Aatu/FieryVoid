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
    /* STAGE 1 - OWNERSHIP, enforced from the start (no switch: an honest page posts every unit under its real owner,
       so this changes nothing for it).

       Each POST-side unit takes the owner the AUTHORITATIVE gamedata gives it. A unit the game does not have gets
       owner -1, which every phase's guard skips. Same keys back, same objects.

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
        }

        return $ships;
    }

    public static function log(string $check, bool $enforced, TacGamedata $gd, int $userid, $unitId, string $reason): void
    {
        error_log('OrderAudit[' . $check . '][' . ($enforced ? 'ENFORCED' : 'LOG-ONLY') . ']: game ' . (int)$gd->id
            . ' turn ' . (int)$gd->turn . ' phase ' . (int)$gd->phase . ' player ' . $userid
            . ' unit ' . (int)$unitId . ': ' . $reason);
    }
}

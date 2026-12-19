<?php declare(strict_types=1);
    class Movement{

        /*
         * Rollout safety switch for server-side thrust validation (validateThrustPayment).
         *
         * false (LOG-ONLY, default): the validator DETECTS illegal maneuvers and logs
         *   them, but returns the submitted movement UNCHANGED - it cannot alter or break
         *   any live game. Run in this mode first and watch the logs; a legal game should
         *   produce zero "would reject" lines.
         *
         * true  (ENFORCE): illegal maneuvers are actually dropped and the tail rebuilt as
         *   straight-line movement. Flip this to true only once log-only mode has proven
         *   silent on real, in-progress games.
         */
        public static $enforceThrustValidation = true;

        /* ORDER_VALIDATION_PLAN.md Stage 7b - ShipMover JUDGES every row a Movement commit would store (judgeMovement).
           true (ENFORCED, D4): a refused row and every row after it are dropped and the unit flies straight on to its full
           speed (rebuildStraightTail - validateThrustPayment's convention); false: LOG-ONLY, the rows are stored as posted. */
        public static $enforceMovementJudge = true;

        private static function checkIsNewMove(TacGamedata $gamedata, BaseShip $ship, MovementOrder $move): bool{
            
            
            
            $newship = $gamedata->getShipById($ship->id);
   
            $newmove = $newship->getMovementById($move->id);

            if (!$newmove)
                return true;
          
            return false;
            
        }

        public static function validateMovement(TacGamedata $gamedata, BaseShip $ship): bool{
            
            if ($gamedata->phase == 3){

                $isFlight = ($ship instanceof FighterFlight);

                /* An Expert Evader's Evade (OFFICERS_PLAN.md, user request 2026-10-20): one row a turn, and only
                   for a flight whose Evader serves - asked of the authoritative load, since this POST-side ship
                   carries no officers. */
                $loaded = $gamedata->getShipById($ship->id);
                $mayEvade = $isFlight && TacGamedata::$officersPresent
                    && Officers::mayEvade($loaded) && !self::hasEvaded($loaded, $gamedata->turn);
                $evadeKept = false;
                /* A SHIP keeps nothing but an Expert Anticipator's turn (OFFICERS_PLAN.md Stage 23): one a turn, and only
                   while he serves - asked of the authoritative load too. */
                $mayTurn = !$isFlight && TacGamedata::$officersPresent
                    && Officers::mayAnticipate($loaded) && !self::hasAnticipated($loaded, $gamedata->turn);
                $turnKept = false;
                /* A flight cooling its engines after a Redline Pilot's afterburners (OFFICERS_PLAN.md Stage 32) keeps nothing: no combat
                   pivot, no Evade - the row decides, on the authoritative load. */
                $cooling = $isFlight && $loaded && Officers::isCoolingDown($loaded, $gamedata->turn);

                for ($i=count($ship->movement)-1;$i>=0;$i--){
                    $move = $ship->movement[$i];

                    $isEvade = ($move->type == "evade");
                    $isTurn = self::isAnticipatedTurn($move);
                    if (($isFlight ? ($move->type != "pivotright" && $move->type != "pivotleft" && !$isEvade) : !$isTurn)
						||( $move->turn != $gamedata->turn )
						||$cooling
						||(!self::checkIsNewMove($gamedata, $ship, $move))
						||($isEvade && (!$mayEvade || $evadeKept))
						||($isTurn && (!$mayTurn || $turnKept))){
                        unset($ship->movement[$i]);
                        continue;
                    }
                    if ($isEvade) $evadeKept = true;
                    if ($isTurn) $turnKept = true;

                }

                //Re-index: for a FighterFlight only the surviving new combat pivots are kept,
                //at their ORIGINAL indices, so unset() leaves key gaps. Anything that later
                //json_encodes this array would emit a JSON object and break the client's
                //movements.filter(). Harmless no-op when the keys are already sequential.
                $ship->movement = array_values($ship->movement);

            }else{
                
            //These parts are never used since validateMovement is only called during FireGamePhase, and it has a mistake in it anyway... DK - Nov 2025    
                //$ship = $gamedata->ships[$gamedata->activeship];
                //$moves = $ships[$gamedata->activeship]->movement;     
                
            }
            
            return true;

        }

        /*
         * Server-side thrust validation for a submitted movement array.
         *
         * The client is the only place that normally enforces "a maneuver must be
         * fully paid before it can be committed" (doneAssignThrust). The server has
         * historically trusted whatever movement the client POSTs, so a tampered or
         * buggy client could submit an illegal maneuver - e.g. a turn paid with less
         * than the required directional thrust, or paid through thrusters that are
         * destroyed (game 6790: a Tinashi turned using only 3 of the 7 required thrust
         * because its rear thrusters were gone). This is the authoritative backstop.
         *
         * For each COMMITTED maneuver move (turn/pivot/roll/slip) that carries a real
         * required-thrust array, we recompute calculateThrustStillReq in STRICT mode
         * (the same math the client uses, but counting only surviving thrusters - thrust
         * routed through a destroyed thruster does not count). If any requirement is
         * still unpaid, the maneuver is illegal.
         *
         * An illegal maneuver invalidates every later move this turn (their positions
         * were plotted assuming the maneuver happened), so we drop the maneuver and
         * everything after it. A ship MUST still travel its full speed in hexes, so we
         * do not simply stop it short: instead we rebuild the tail as straight-line
         * "move" steps along the ship's last legal heading until it has covered its full
         * speed, then a final "end". The ship keeps its pre-maneuver heading/facing and
         * coasts straight for the rest of the turn.
         *
         * Returns the (possibly rebuilt) movement array. Flights pay through the "any"
         * slot and validate the same way. Server-generated types (start/end/sync/
         * attached) and non-thrust moves (plain move, jink, speedchange, halfPhase,
         * contract, detach) carry no directional requirement and pass through.
         */
        public static function validateThrustPayment(BaseShip $ship, int|float|null $turn): array{
            if (!is_array($ship->movement))
                return $ship->movement;

            $maneuverTypes = array(
                "turnleft" => true, "turnright" => true,
                "pivotleft" => true, "pivotright" => true,
                "roll" => true, "slipleft" => true, "slipright" => true,
            );

            $hexTypes = array("move" => true, "slipleft" => true, "slipright" => true);

            $sanitised = array();
            $lastLegal = null;      // last move we accepted
            $hexesUsed = 0;         // hexes of speed already spent in the legal prefix
            $truncated = false;
            $illegalType = null;

            foreach ($ship->movement as $move){
                // Preturn/forced moves are generated server-side (rollovers, forced
                // pivots) and are trusted; other-turn moves are history. Keep as-is.
                if ($move->turn != $turn || $move->preturn || !empty($move->forced)){
                    $sanitised[] = $move;
                    $lastLegal = $move;
                    if (isset($hexTypes[$move->type])) $hexesUsed++;
                    continue;
                }

                // Note: $move->commit is not carried through the POST (it defaults to
                // true server-side), so every submitted maneuver is validated - which is
                // exactly the strict behaviour we want.
                /* A JUMP-OUT TERMINATES THE PATH (JUMP_POINTS_PLAN.md section 2.5): the unit
                   leaves the battle here and the hexes it had left are forfeit. Accept it and
                   stop scanning, so the "must still cover its full speed" rebuild below can
                   never fire on a path that legitimately ends short. */
                if ($move->type === 'jumpout'){
                    $sanitised[] = $move;
                    $lastLegal = $move;
                    break;
                }

                $isManeuver = isset($maneuverTypes[$move->type]);
                $needsCheck = $isManeuver
                    && is_array($move->requiredThrust)
                    && self::requiresThrust($move->requiredThrust);

                if ($needsCheck){
                    // excludeDestroyed=true: thrust routed through destroyed thrusters
                    // does not count, so a dead-thruster maneuver is correctly rejected.
                    $stillReq = self::calculateThrustStillReq($ship, $move, true);
                    $unpaid = false;
                    foreach ($stillReq as $req){
                        if ($req > 0){ $unpaid = true; break; }
                    }

                    if ($unpaid){
                        // Illegal maneuver: drop it and everything after it this turn.
                        $truncated = true;
                        $illegalType = $move->type;
                        break;
                    }
                }

                $sanitised[] = $move;
                $lastLegal = $move;
                if (isset($hexTypes[$move->type])) $hexesUsed++;
            }

            if (!$truncated)
                return $ship->movement;

            // LOG-ONLY rollout mode: an illegal maneuver was detected, but we do NOT
            // modify the movement - just record what we WOULD have done. This makes the
            // check incapable of altering a live game while we confirm (via the logs)
            // that it never fires on legitimate play. Flip $enforceThrustValidation to
            // true only once these lines have proven absent for legal games.
            if (!self::$enforceThrustValidation){
                error_log("validateThrustPayment[LOG-ONLY]: WOULD reject illegal '"
                    . $illegalType . "' maneuver for ship " . $ship->id . " turn " . $turn
                    . " (unpaid required thrust). Movement left UNCHANGED.");
                return $ship->movement;
            }

            // Anchor on the last accepted move (its pre-maneuver position/heading/
            // facing/speed); fall back to the ship's last committed move if nothing this
            // turn was accepted (illegal maneuver was the very first move).
            $anchor = $lastLegal ?: $ship->getLastMovement();
            $sanitised = self::rebuildStraightTail($sanitised, $anchor, $hexesUsed, $turn);

            debug::log("validateThrustPayment: rejected illegal '" . $illegalType
                . "' maneuver for ship " . $ship->id . " turn " . $turn
                . " (unpaid required thrust); rebuilt straight-line movement to full speed ("
                . ($anchor ? (int)$anchor->speed : 0) . " hexes).");

            return $sanitised;
        }

        /* ORDER_VALIDATION_PLAN.md Stage 7b - the server JUDGES the rows a Movement commit would store. ShipMover::judge gives
         * each one, in order, to the unit's own rules: is the order allowed at that point, is the row the one the page would
         * build, and is it paid for (live thrusters, at most twice a thruster's rating, the engine's total). Called from
         * MovementGamePhase::process just before submitMovement, on the AUTHORITATIVE unit (its stored movement) and the rows
         * the earlier validators kept.
         *
         * A unit or an order the judge does not model (ShipMover::judge's 'unmodelled') is allowed and logged, and so is a
         * judge that fails. A refused row is logged; ENFORCED, it and every row after it this turn are dropped and the unit
         * flies straight on to its full speed (rebuildStraightTail - validateThrustPayment's convention); LOG-ONLY, the rows
         * are stored as posted. A move that stops short of its speed is refused at count($submitted): it is completed the
         * same way. */
        public static function judgeMovement(BaseShip $activeShip, array $submitted, TacGamedata $gd): array{
            if (!is_array($submitted) || empty($submitted)) return $submitted;
            $turn = (int)$gd->turn;
            $userid = (int)$gd->forPlayer;

            try {
                //M1/M14 2026-12-12: the riders (units attached to it) too - the page's turn cost adds theirs and a larger one blocks manoeuvres
                $verdict = ShipMover::judge($activeShip, $submitted, $turn, ShipMover::riders($activeShip, $gd));
            } catch (Throwable $e) {
                OrderGuard::log('movement', false, $gd, $userid, $activeShip->id, 'unmodelled (the judge failed: ' . get_class($e) . ' ' . substr($e->getMessage(), 0, 160) . ') - allowed');
                return $submitted;
            }

            if ($verdict['unmodelled'] !== null) {
                OrderGuard::log('movement', false, $gd, $userid, $activeShip->id, 'unmodelled (' . $verdict['unmodelled'] . ') - allowed');
                return $submitted;
            }
            if ($verdict['refused'] === null) return $submitted;

            $enforce = self::$enforceMovementJudge;
            OrderGuard::log('movement', $enforce, $gd, $userid, $activeShip->id, $verdict['reason']
                . ($enforce ? ' - the move is cut there and flies straight on' : ''));
            if (!$enforce) return $submitted;

            $kept = array();
            $anchor = null;
            $hexesUsed = 0;
            foreach (array_slice(array_values($submitted), 0, $verdict['refused']) as $move){
                if ($move->turn == $turn && $move->type === 'end') continue; //rebuildStraightTail closes the turn itself
                $kept[] = $move;
                if (!ShipMover::isStoredRow($move, $turn) && empty($move->forced)) continue;
                $anchor = $move;
                if (self::isHexStep($move)) $hexesUsed++;
            }
            if ($anchor === null) $anchor = $activeShip->getLastMovement();

            return self::rebuildStraightTail($kept, $anchor, $hexesUsed, $turn);
        }

        /* Rebuild the tail of a truncated turn: the ship must still cover its full speed in
         * hexes, so it coasts straight along $anchor's heading for the hexes it has left, then
         * ends. $anchor is the last move kept (its position/heading/facing/speed); $hexesUsed is
         * how many hexes the kept moves already covered. Returns $sanitised with the tail added.
         * Shared by validateThrustPayment and validateExtendedTurn (EXTENDED_TURNS_PLAN.md §2.4). */
        private static function rebuildStraightTail(array $sanitised, ?MovementOrder $anchor, int $hexesUsed, int|float|null $turn): array{
            if ($anchor){
                $speed   = (int)$anchor->speed;
                $heading = (int)$anchor->heading;
                $facing  = (int)$anchor->facing;
                // Ensure a real OffsetCoordinate so moveToDirection() is available even if
                // the anchor arrived from POST as an array/stdClass position.
                $pos     = new OffsetCoordinate($anchor->position);

                // One straight "move" per remaining hex of speed.
                for ($h = $hexesUsed; $h < $speed; $h++){
                    $pos = $pos->moveToDirection($heading);
                    $straight = new MovementOrder(
                        null, "move", $pos, 0, 0,
                        $speed, $heading, $facing,
                        false, $turn, 0, 0
                    );
                    $straight->requiredThrust = array(null, null, null, null, null);
                    $straight->assignedThrust = array();
                    $sanitised[] = $straight;
                }

                $sanitised[] = new MovementOrder(
                    null, "end", $pos, 0, 0,
                    $speed, $heading, $facing,
                    false, $turn, 0, 0
                );
            }

            return $sanitised;
        }

        /* True if a requiredThrust array asks for any positive amount of thrust. */
        private static function requiresThrust(int|array $requiredThrust): bool{
            foreach ($requiredThrust as $req){
                if ($req > 0) return true;
            }
            return false;
        }


        /* ================ EVERY HEX A UNIT HAS BEEN IN THIS TURN ===========================
         * MINE_DETECTION_PLAN.md §1.1. Mine detection tests a unit from each of these hexes, and
         * the live sweep (MineSweep) makes them final one by one.
         *
         * Rows can arrive as MovementOrders (a load), or as arrays or plain objects (a POST, or
         * rows a client sent) - trap T4 - so nothing here touches ->position directly. */

        /* A row's position as a fresh OffsetCoordinate, or null when it has none. Unlike
           `new OffsetCoordinate($p)`, safe for a plain object as well as an array. */
        public static function toOffset(?OffsetCoordinate $position): ?OffsetCoordinate{
            if ($position instanceof OffsetCoordinate) return new OffsetCoordinate($position->q, $position->r);
            if (is_array($position) && isset($position['q'], $position['r'])) return new OffsetCoordinate((int)$position['q'], (int)$position['r']);
            if (is_object($position) && isset($position->q, $position->r)) return new OffsetCoordinate((int)$position->q, (int)$position->r);
            return null;
        }

        /* One field of a row of any of the three shapes. */
        public static function rowField(MovementOrder|array $move, string $field){
            if (is_array($move)) return $move[$field] ?? null;
            if (is_object($move)) return $move->$field ?? null;
            return null;
        }

        /* The hexes $unit has been in on $turn, in order: the hex it started the turn in, then each
         * hex it entered. [] for a unit with no row before this turn - it is not on the board.
         *
         * The start is the last row before this turn (getLastTurnMovement), which is also the
         * deploy row of a unit placed this turn. See getHexesEnteredFrom for what counts as
         * entering a hex. */
        public static function getHexesEntered(BaseShip $unit, int|float|null $turn): array{
            $start = $unit->getLastTurnMovement($turn);
            if (!$start) return array();

            return self::getHexesEnteredFrom(self::toOffset($start->position), $unit->movement, $turn);
        }

        /* The same, from a known start hex and a list of rows (only $turn's are read).
         * - ⚠️ 'start' rows are skipped, as getLastTurnMovement skips them: every unit has one dated
         *   turn 1 at the centre of its DEPLOYMENT BOX, and on turn 1 it would otherwise read as a trip
         *   out to the box and back.
         * - 'move', 'slipleft' and 'slipright' enter the hex they name. Turns, pivots, rolls, speed
         *   changes and jinks never change the hex.
         * - Any other row that lands somewhere new got there by travelling, and the hexes on the way
         *   count too. That is how the server's own movement reads: an Uncontrolled HK's drift is a
         *   single 'end' row `speed` hexes along its heading (AutomatedMovement::buildDriftMove,
         *   D8), and a unit riding a host has only 'attached' rows, each a step of the host's path
         *   (the start hex alone would test a breaching pod where its host STARTED, where the old
         *   end-of-move check tested it where the host ended). The line follows the row's heading
         *   when that reaches it, and is the straight hex line otherwise. */
        public static function getHexesEnteredFrom(?OffsetCoordinate $start, array $rows, int|float|null $turn): array{
            if (!($start instanceof OffsetCoordinate)) return array();

            $hexes = array($start);
            $current = $start;
            if (!is_array($rows)) return $hexes;

            foreach ($rows as $move){
                if (self::rowField($move, 'turn') != $turn) continue;

                $type = self::rowField($move, 'type');
                if ($type === 'start') continue;

                $pos = self::toOffset(self::rowField($move, 'position'));
                if ($pos === null) continue;

                if ($type === 'move' || $type === 'slipleft' || $type === 'slipright'){
                    $hexes[] = $pos;
                    $current = $pos;
                    continue;
                }

                if ($pos->equals($current)) continue;

                foreach (self::getLineOfTravel($current, $pos, (int)self::rowField($move, 'heading')) as $hex) $hexes[] = $hex;
                $current = $pos;
            }

            return $hexes;
        }

        /* The hexes after $from up to and including $to: along $heading if that arrives exactly,
           otherwise the straight hex line between them. */
        private static function getLineOfTravel(OffsetCoordinate $from, OffsetCoordinate $to, int $heading): array{
            $distance = (int)$from->distanceTo($to);
            $heading = (($heading % 6) + 6) % 6;

            $line = array();
            $step = $from;
            for ($i = 0; $i < $distance; $i++){
                $step = $step->moveToDirection($heading);
                $line[] = $step;
            }
            if (!empty($line) && end($line)->equals($to)) return $line;

            $line = array();
            $a = $from->toCube();
            $b = $to->toCube();
            for ($i = 1; $i <= $distance; $i++){
                $t = $i / $distance;
                //A hair off the exact midpoint, so a line along a hex edge always rounds the same way.
                $x = $a->x + ($b->x - $a->x) * $t + 1e-6;
                $y = $a->y + ($b->y - $a->y) * $t + 2e-6;
                $z = $a->z + ($b->z - $a->z) * $t - 3e-6;
                $line[] = self::roundCube($x, $y, $z)->toOffset();
            }
            return $line;
        }

        private static function roundCube(int|float $x, int|float $y, int|float $z): CubeCoordinate{
            $rx = round($x); $ry = round($y); $rz = round($z);
            $dx = abs($rx - $x); $dy = abs($ry - $y); $dz = abs($rz - $z);
            if ($dx > $dy && $dx > $dz) $rx = -$ry - $rz;
            else if ($dy > $dz) $ry = -$rx - $rz;
            else $rz = -$rx - $ry;
            return new CubeCoordinate((int)$rx, (int)$ry, (int)$rz);
        }

        /* MINE_DETECTION_PLAN.md §1.4.3 - the STRICT reading the live sweep applies to rows a client
         * posts: from the unit's start hex, every hex must be entered by a 'move' or a slip, each one
         * a neighbour of the last, and nothing else may change the hex ('start' rows aside - see
         * getHexesEnteredFrom; the client posts this turn's rows, and on turn 1 that includes one).
         * Returns one entry per hex entered (the start hex is not listed) - ['hex' => OffsetCoordinate,
         * 'row' => index of the row that entered it] - or null when the rows do not make such a path.
         *
         * Legality is NOT judged here (T22): the commit does that, as it always has. */
        public static function readSweepPath(OffsetCoordinate $start, $rows, $turn): ?array{
            if (!is_array($rows)) return null;

            $path = array();
            $current = $start;
            foreach (array_values($rows) as $index => $move){
                if (self::rowField($move, 'turn') != $turn) continue;

                $type = self::rowField($move, 'type');
                if ($type === 'start') continue;

                $pos = self::toOffset(self::rowField($move, 'position'));
                if ($pos === null) return null;

                if ($type === 'move' || $type === 'slipleft' || $type === 'slipright'){
                    if ($current->distanceTo($pos) != 1) return null;
                    $path[] = array('hex' => $pos, 'row' => $index);
                    $current = $pos;
                } else if (!$pos->equals($current)) {
                    return null;
                }
            }

            return $path;
        }


        /* ================ JUMPING OUT THROUGH A VORTEX ==================================
         * JUMP_POINTS_PLAN.md Stage 4, sections 2.2 and 2.5.
         *
         * A unit whose plotted path ends in an OPEN vortex hex, entered through the hex side the
         * vortex faces, may leave the battle there. The player declares it with the Jump Out
         * button in the Movement tooltip, which appends a movement order of type 'jumpout' whose
         * 'value' is the vortex's ship id. Everything below is the SERVER's half:
         *
         *   process()  -> validateJumpOutSubmission strips an order the path does not justify,
         *                 so a tampered client cannot bank one.
         *   advance()  -> resolveJumpOuts re-runs the same test against the persisted movement
         *                 and removes the units that pass.
         *
         * shipManager.movement (source/public/client/movement.js) mirrors the same rule so the
         * button only offers what the server will honour. THIS is the authority; keep the two in
         * step, and change the rule in plan section 2.2 first.
         *
         * Deliberately NOT touched: the end-of-Fire boost sweep in Firing::fireWeapons. It is the
         * transition path for boost-jumps already committed on the live server when this ships,
         * and the two cannot collide - Movement resolves first, and doHyperspaceJump early-returns
         * on an already-destroyed primary structure. It comes out in the cleanup deploy one cycle
         * later (plan section 4, Stage 2).
         */

        /* This turn's jump-out order in $movement, or null. */
        public static function getJumpOutOrder(array $movement, int|float|null $turn): ?MovementOrder{
            if (!is_array($movement)) return null;

            foreach ($movement as $move){
                if ($move->type === 'jumpout' && $move->turn == $turn) return $move;
            }

            return null;
        }

        /* The OPEN vortex standing in $pos, or null.
         *
         * A vortex is a SpawnJumpPoint terrain unit. JumpEngine::restoreVortexFromNote gives it
         * spawned = declaration turn + 1 (on the declaring turn it is only a "Jump Point Forming"
         * marker, not yet enterable) and removedTurn = close turn + 1, the first turn it is gone -
         * so it stays usable for the whole of the turn it closes on, which is why the closed test
         * is >= and not >. */
        public static function getOpenVortexInHex(TacGamedata $gamedata, OffsetCoordinate $pos): ?BaseShip{
            foreach ($gamedata->ships as $unit){
                if (!($unit instanceof SpawnJumpPoint)) continue;
                /* REINFORCEMENTS_PLAN.md §2.6 - ONE-WAY. A blue exit can never be jumped out
                   of. The subclass passes the instanceof above, so without this line an exit
                   would be a perfectly legal doorway into hyperspace - and it is the hex arriving
                   reinforcements are standing in, so it would be the easiest way off the board there is.
                   Here rather than only in getJumpOutVortex because this is what the client's
                   getVortexInHex mirrors, and the two must give the same answer. */
                if ($unit instanceof SpawnJumpPointExit) continue;
                if ($unit->spawned > $gamedata->turn) continue; //still forming
                if ($unit->removed && $unit->removedTurn !== null && $gamedata->turn >= $unit->removedTurn) continue; //closed
                if ($unit->getHexPos()->equals($pos)) return $unit;
            }

            return null;
        }

        /* The travel direction a unit must be moving in to enter $vortex.
         *
         * The facing names the vortex's MOUTH - the doorway into hyperspace - and a unit uses it
         * by crossing that side INBOUND, so it has to be travelling in the opposite direction:
         * D = (F + 3) % 6. Direction 0 is EAST and increases clockwise (CubeCoordinate::NEIGHBOURS
         * and the client's Offset.neighbours both agree). */
        public static function getVortexEntryDirection(?BaseShip $vortex): ?int{
            $move = $vortex->getLastMovement();
            if (!$move) return null;

            return ((int)$move->facing + 3) % 6;
        }

        /* The direction of the step that last carried this path INTO the hex it ends in, or null.
         *
         * Walks BACKWARDS through the whole array - earlier turns included - because plan section
         * 2.2 judges a unit that is already sitting in the hex on the last step that put it there.
         * A unit with no such step at all (deployed there, a base, an OSAT, anything that has
         * never moved) returns null and cannot use a vortex. So does one that arrived by
         * relocation rather than by a step, because the hex it came from is not a neighbour.
         *
         * Reading POSITIONS rather than move TYPES is what makes a sideslip work: a slip enters
         * the hex from the side it slipped toward, and that step is what is judged - not the
         * unit's heading. It is also why an attached pod can never satisfy this on its own: its
         * rows are all type 'attached' and mirror its host's positions, so they always change hex
         * together and the pod is carried out by the host instead (see resolveJumpOuts). */
        public static function getEntryDirection(array $movement): ?int{
            if (!is_array($movement)) return null;

            $moves = array_values($movement);
            $count = count($moves);
            if ($count < 2) return null;

            $here = new OffsetCoordinate($moves[$count - 1]->position);

            for ($i = $count - 1; $i > 0; $i--){
                $from = new OffsetCoordinate($moves[$i - 1]->position);
                if ($from->equals($here)) continue; //same hex - keep walking back to the step that entered it

                for ($direction = 0; $direction < 6; $direction++){
                    if ($from->moveToDirection($direction)->equals($here)) return $direction;
                }

                return null; //not a neighbour: the unit was put here, it did not fly in
            }

            return null;
        }

        /* The vortex $movement legally leaves through, or null. Four things have to hold: there
         * is a jump-out order this turn, the id it names is a vortex, that vortex is open and
         * standing in the hex the order was given in, and the step that entered the hex was
         * travelling into the vortex's mouth.
         *
         * The path is truncated at the jump-out order before the entry test, because that order
         * is where the unit's movement ENDS - anything a client appended after it is not part of
         * how the unit got there. */
        public static function getJumpOutVortex(array $movement, TacGamedata $gamedata): ?BaseShip{
            $order = self::getJumpOutOrder($movement, $gamedata->turn);
            if (!$order) return null;

            $vortex = $gamedata->getShipById((int)$order->value);
            if (!($vortex instanceof SpawnJumpPoint)) return null;
            //REINFORCEMENTS_PLAN.md §2.6 - the second half of the one-way rule, stated where every
            //jump-out path funnels through (validateJumpOutSubmission and resolveJumpOuts both ask
            //here). getOpenVortexInHex above already refuses to hand one back, so this only ever
            //fires on a hand-forged order naming an exit by id.
            if ($vortex instanceof SpawnJumpPointExit) return null;

            $open = self::getOpenVortexInHex($gamedata, new OffsetCoordinate($order->position));
            if (!$open || (int)$open->id !== (int)$vortex->id) return null;

            $path = array();
            foreach ($movement as $move){
                $path[] = $move;
                if ($move === $order) break;
            }

            $entry = self::getEntryDirection($path);
            if ($entry === null) return null;
            if ($entry !== self::getVortexEntryDirection($vortex)) return null;

            return $vortex;
        }

        /* Called from MovementGamePhase::process. Drops a jump-out order the submitted path does
         * not justify, so it never reaches the database.
         *
         * $history is the AUTHORITATIVE ship's stored movement: the POST carries this turn's moves
         * only, and a unit that was already sitting in the vortex hex is judged on the step that
         * put it there, however many turns back that was. */
        public static function validateJumpOutSubmission(array $submitted, array $history, TacGamedata $gamedata): array{
            if (!is_array($submitted)) return $submitted;
            if (!self::getJumpOutOrder($submitted, $gamedata->turn)) return $submitted;

            $path = array();
            if (is_array($history)){
                foreach ($history as $move){
                    if ($move->turn < $gamedata->turn) $path[] = $move;
                }
            }
            foreach ($submitted as $move) $path[] = $move;

            if (self::getJumpOutVortex($path, $gamedata)) return $submitted;

            error_log("validateJumpOutSubmission: rejected jump-out on turn " . $gamedata->turn
                . " - the submitted path does not enter an open vortex through its mouth. Order dropped.");

            $clean = array();
            foreach ($submitted as $move){
                if ($move->type === 'jumpout' && $move->turn == $gamedata->turn) continue;
                $clean[] = $move;
            }

            return $clean;
        }

        /* Called from MovementGamePhase::advance, off a FRESH gamedata load, once every ship has
         * submitted. Removes every unit whose stored movement holds a legal jump-out.
         *
         * Runs BEFORE the phase's own ship loop so a unit that has left reads isDestroyed() for
         * the rest of advance(): no dummy 'end' move, no post-move stealth check, and no
         * Pre-Firing slot held open for it. */
        public static function resolveJumpOuts(TacGamedata $gamedata, DBManager $dbManager): void{
            $jumped = array();

            foreach ($gamedata->ships as $ship){
                if ($ship->isTerrain() || $ship->mine) continue;
                if ($ship->isDestroyed()) continue;
                if (!self::getJumpOutOrder($ship->movement, $gamedata->turn)) continue;

                if (!self::getJumpOutVortex($ship->movement, $gamedata)){
                    error_log("resolveJumpOuts: REFUSED jump-out for ship " . $ship->id . " on turn "
                        . $gamedata->turn . " - stored path does not enter an open vortex through its mouth.");
                    continue;
                }

                self::applyJumpOut($ship, $gamedata, " jumps out of the battle through a jump vortex.");
                $jumped[] = $ship;

                /* An attached unit rides its host into hyperspace (plan section 5, trap 7). Its
                 * movement rows are all type 'attached' and mirror the host's, so it can never
                 * satisfy the entry test on its own - which is also exactly why it must be taken
                 * here, or it would be left behind sitting on an empty hex. */
                if (!empty($ship->hasAttached)){
                    foreach (array_keys($ship->hasAttached) as $attachedId){
                        $attached = $gamedata->getShipById((int)$attachedId);
                        if (!$attached || $attached->isDestroyed()) continue;
                        self::applyJumpOut($attached, $gamedata, " is carried into hyperspace by " . $ship->name . ".");
                        $jumped[] = $attached;
                    }
                }
            }

            if (empty($jumped)) return;

            /* Phase 2 explicitly. submitFireorders only reads the phase to filter ballistic and
             * pre-firing orders, and these are neither - but passing 1 would silently drop them. */
            $dbManager->submitFireorders($gamedata->id, $gamedata->getNewFireOrders(), $gamedata->turn, 2);
            $dbManager->submitDamages($gamedata->id, $gamedata->turn, $gamedata->getNewDamages());

            foreach ($jumped as $ship){
                $ship->saveIndividualNotes($dbManager);
            }
        }

        /* Take one unit out of the battle through hyperspace. This is
         * JumpEngine::doHyperspaceJump MINUS THE FAILURE ROLL - the risk was taken when the
         * vortex was opened, not when it is used (plan section 2.5) - and minus the assumption
         * that the unit owns a jump engine at all: any unit may use any open vortex, including
         * an enemy's. Keep the two in step; they write the same three records.
         *
         *   1. a RammingAttack fire order, purely so the combat log has a line to render. It is
         *      never resolved: Firing::prepareFiring and the ramming sweep in fireWeapons both
         *      skip HyperspaceJump/JumpFailure orders, which the boost path never needed because
         *      it writes its order AFTER both have run.
         *   2. the 'jumped' note carrying the combat value AS OF NOW - written BEFORE the
         *      structure is destroyed, or the snapshot would already be zero. It hangs on the
         *      JUMP ENGINE when the unit has one, which is where doHyperspaceJump has always put
         *      it and where JumpEngine::onIndividualNotesLoaded reads it back; on the PRIMARY
         *      STRUCTURE when it does not (Structure::onIndividualNotesLoaded is the mirror).
         *   3. the primary structure destroyed with damageclass HyperspaceJump. That is what
         *      takes the unit off the board, and what every "did it jump or was it killed?" test
         *      in the codebase keys off.
         *
         * ⭐ STAGE 6 - A FIGHTER FLIGHT HAS NONE OF THE THREE ANCHORS a hull has, so all three
         * records move one level down. A flight has no primary Structure, so what takes it off the
         * board is EVERY CRAFT destroyed (FighterFlight::isDestroyed is "every fighter destroyed
         * or disengaged") - one HyperspaceJump entry per craft, which is also what makes
         * FighterFlight::hasJumpedToHyperspace answerable. And it has no jump engine either, so
         * the CV note goes on the SAMPLE fighter, where Fighter::onIndividualNotesLoaded reads it
         * back and FighterFlight::getCVBeforeJump asks for it. The RammingAttack log order is the
         * one thing that is the same - a flight carries one.
         *
         * That closes the Stage 4 gap: flights were blocked from jumping out on both sides
         * because this removal path did not exist for them.
         *
         * ⭐ PUBLIC SINCE WALKERS §3.18 (Stage 20): an Extra-Dimensional Jump Drive's abduction takes
         * its target out "as if it had left the game of its own accord via a jump point", which is this
         * function's exact contract - EdjdAbduction::abduct calls it rather than restating the three
         * records.
         */
        public static function applyJumpOut(BaseShip $ship, TacGamedata $gamedata, string $pubNotes): void{
            $rammingSystem = $ship->getSystemByName("RammingAttack");

            if ($rammingSystem){
                $newFireOrder = new FireOrder(
                    -1, "normal", $ship->id, $ship->id,
                    $rammingSystem->id, -1, $gamedata->turn, 1,
                    100, 100, 1, 1, 0,
                    0, 0, 'HyperspaceJump', 10001
                );
                $newFireOrder->pubnotes = $pubNotes;
                $newFireOrder->addToDB = true;
                $rammingSystem->fireOrders[] = $newFireOrder;
            }

            //THE NOTE, ALWAYS BEFORE THE DAMAGE: calculateCombatValue reads the craft/structure
            //this is about to destroy, so a note written afterwards would snapshot a zero.
            $jumpEngine = $ship->getSystemByName("JumpEngine");
            $noteHost = $jumpEngine ? $jumpEngine : $ship->getStructureSystem(0);
            if (!$noteHost && $ship instanceof FighterFlight) $noteHost = $ship->getSampleFighter();
            if ($noteHost){
                $noteHost->addIndividualNote(new IndividualNote(
                    -1, $gamedata->id, $gamedata->turn, $gamedata->phase,
                    $ship->id, $noteHost->id, 'jumped', 'jumped', $ship->calculateCombatValue()
                ));
            }

            if ($ship instanceof FighterFlight){
                foreach ($ship->systems as $craft){
                    if ($craft->isDestroyed($gamedata->turn)) continue; //already lost - nothing left to take
                    $damageEntry = new DamageEntry(
                        -1, $ship->id, -1, $gamedata->turn,
                        $craft->id, $craft->getRemainingHealth(), 0, 0, -1, true, false,
                        "", 'HyperspaceJump'
                    );
                    $damageEntry->updated = true;
                    if ($rammingSystem){ //so submitDamages can find the fire order this belongs to
                        $damageEntry->shooterid = $ship->id;
                        $damageEntry->weaponid = $rammingSystem->id;
                    }
                    $craft->damage[] = $damageEntry;
                }
                return;
            }

            $primaryStruct = $ship->getStructureSystem(0);
            if ($primaryStruct){
                $damageEntry = new DamageEntry(
                    -1, $ship->id, -1, $gamedata->turn,
                    $primaryStruct->id, $primaryStruct->getRemainingHealth(), 0, 0, -1, true, false,
                    "", 'HyperspaceJump'
                );
                $damageEntry->updated = true;
                if ($rammingSystem){ //so submitDamages can find the fire order this belongs to
                    $damageEntry->shooterid = $ship->id;
                    $damageEntry->weaponid = $rammingSystem->id;
                }
                $primaryStruct->damage[] = $damageEntry;
            }
        }


        /* ================ EXTENDED TURNS ================================================
         * EXTENDED_TURNS_PLAN.md Stage 1 (§2). A ship that cannot (or should not) pay for a whole
         * turn pays at least a quarter of it on turn N and names the side, keeps flying straight,
         * and completes the turn as the FIRST order of turn N+1. Three movement rows carry it:
         *
         *   begin         turn N    extendTurnLeft / extendTurnRight; facing and heading unchanged;
         *                           requiredThrust = the full turn; value = what is still owed, BY
         *                           ROLE, as JSON {"any":a,"rear":r,"side":s}.
         *   completion    turn N+1  an ordinary turnleft / turnright on the same side with
         *                           value 'extendedTurn' - so turn delay, shortening, payment
         *                           validation and replay all treat it as the turn it is.
         *   cancellation  turn N+1  extendTurnCancel, forced by the client when completion is
         *                           physically impossible; value = 'thrusters' | 'thrust' |
         *                           'engineShorted'.
         *
         * The begin is deliberately NOT a turn type: the turn delay would start at it, and
         * validateThrustPayment would reject it as an underpaid turn. Turn N's begin row is
         * available at N+1 because getMovesForShips loads turn T-1 - nothing may look for it at
         * N+2.
         *
         * movement.js (shipManager.movement) is the client half and offers only what passes here.
         */

        /* EXTENDED_TURNS_PLAN.md D4 (user ruling 2026-10-01): the row types a ship may NOT add between
           beginning an extended turn and the end of that turn. "A manoeuvre is a turn, pivot or roll."
           Edit this list to change the ruling.
           - 'move' must never be listed: the whole point is that the ship keeps moving.
           - 'speedchange' need not be: a speed change must come before any other order anyway.
           - the extended-turn types are listed so a ship can begin only one at a time.
           ⚠️ MIRROR PAIR with shipManager.movement.extendedTurnBlockedTypes (movement.js). Change one
           and not the other and the client will offer an order the server logs as illegal, or refuse
           one it would accept. */
        public static $extendedTurnBlockedTypes = array(
            'turnleft', 'turnright', 'pivotleft', 'pivotright', 'roll', 'extendTurnLeft', 'extendTurnRight'
        );

        public static function isExtendedTurnStart(MovementOrder $move): bool{
            return $move->type === 'extendTurnLeft' || $move->type === 'extendTurnRight';
        }

        /* The begin row carried over from last turn - the extended turn owed THIS turn - or null. */
        public static function getOwedExtendedTurn(array $movement, int|float|null $turn): ?MovementOrder{
            if (!is_array($movement)) return null;

            $owed = null;
            foreach ($movement as $move){
                if ($move->turn == $turn - 1 && self::isExtendedTurnStart($move)) $owed = $move;
            }

            return $owed;
        }

        /* The amount still owed as written into a begin row's value at CONFIRM: array with keys
           any / rear / side, or null when the value does not read as one. */
        public static function readExtendedTurnSnapshot(MovementOrder $begin): ?array{
            if (!is_string($begin->value)) return null;

            $data = json_decode($begin->value, true);
            if (!is_array($data)) return null;

            $snapshot = array();
            foreach (array('any', 'rear', 'side') as $role){
                if (!isset($data[$role]) || !is_numeric($data[$role])) return null;
                $snapshot[$role] = (int)$data[$role];
            }

            return $snapshot;
        }

        /* Total thrust a requirement asks for (C in the plan). */
        private static function getExtendedTurnCost(array $requiredThrust): int{
            $cost = 0;
            if (!is_array($requiredThrust)) return 0;
            foreach ($requiredThrust as $req){
                if ($req > 0) $cost += (int)$req;
            }

            return $cost;
        }

        /* What the server's own arithmetic says is still unpaid on a begin row, by role: the "either"
         * slot, the aft pair (slots 1+2) and the side pair (slots 3+4). A turn's requirement only
         * ever uses one slot of each pair, so the pair sums need no knowledge of which way round the
         * ship was.
         *
         * ⚠️ RAW thrust (T3): the server ignores HalfEfficiency and FirstThrustIgnored, so it counts at
         * least as much paid as the client did, and its remainder is never larger than an honest
         * client's. That is why every check built on this one is a LOWER bound. */
        private static function getExtendedTurnRawRemainder(BaseShip $ship, MovementOrder $begin): array{
            if (!is_array($begin->requiredThrust) || !is_array($begin->assignedThrust)){
                return array('any' => 0, 'rear' => 0, 'side' => 0);
            }

            $stillReq = self::calculateThrustStillReq($ship, $begin, true);
            $owed = function($slot) use ($stillReq){
                return isset($stillReq[$slot]) ? max(0, (int)$stillReq[$slot]) : 0;
            };

            return array(
                'any'  => $owed(0),
                'rear' => $owed(1) + $owed(2),
                'side' => $owed(3) + $owed(4),
            );
        }

        /* True when the completion's requirement asks for exactly the snapshot, role by role (null
           counts as 0). The client maps the roles onto the thrusters doing each job at N+1 - after a
           roll or pivot that changes which ones (D10, T10) - and the pair sums do not care which. */
        private static function completionMatchesSnapshot(MovementOrder $completion, array $snapshot): bool{
            $req = is_array($completion->requiredThrust) ? $completion->requiredThrust : array();
            $slot = function($i) use ($req){ return isset($req[$i]) ? (int)$req[$i] : 0; };

            return $slot(0) === $snapshot['any']
                && $slot(1) + $slot(2) === $snapshot['rear']
                && $slot(3) + $slot(4) === $snapshot['side'];
        }

        /* Did anything happen to the ship's thrust between the begin and now that could make
           completion physically impossible? A thruster or engine destroyed, or any critical on
           one, from the begin turn onwards. Feeds the cancellation tripwire only. */
        private static function hasThrustChangedSince(BaseShip $ship, ?int $beginTurn): bool{
            foreach ($ship->systems as $system){
                if (!($system instanceof Thruster) && !($system instanceof Engine)) continue;

                if ($system->isDestroyed() && !$system->isDestroyed($beginTurn - 1)) return true;

                foreach ($system->criticals as $critical){
                    if ($critical->turn >= $beginTurn) return true;
                }
            }

            return false;
        }

        /* Engine Shorted this turn: doStuckEngine writes a PRETURN speedchange (D9). */
        private static function hasEngineShortedThisTurn(array $movement, int|float|null $turn): bool{
            if (!is_array($movement)) return false;

            foreach ($movement as $move){
                if ($move->turn == $turn && $move->preturn && $move->type === 'speedchange') return true;
            }

            return false;
        }

        /* Keep $movement[0 .. $index-1] and rebuild the rest of the turn as straight moves, exactly
           as validateThrustPayment does for an underpaid manoeuvre. */
        private static function truncateExtendedTurn(BaseShip $ship, array $movement, $index, int|float|null $turn): array{
            $kept = array_slice($movement, 0, $index);
            $hexesUsed = 0;
            foreach ($kept as $move){
                if ($move->turn == $turn && ($move->type === 'move' || $move->type === 'slipleft' || $move->type === 'slipright')) $hexesUsed++;
            }

            $anchor = !empty($kept) ? end($kept) : $ship->getLastMovement();

            return self::rebuildStraightTail($kept, $anchor, $hexesUsed, $turn);
        }

        /* Called from MovementGamePhase::process, BEFORE validateThrustPayment (T12), so it sees the
         * movement exactly as the client submitted it and validateThrustPayment then judges payment
         * on what survives.
         *
         *   $ship       the AUTHORITATIVE ship (systems, damage, criticals)
         *   $submitted  this turn's movement as POSTed
         *   $history    the authoritative ship's stored movement, which holds turn T-1's begin row
         *   $findings   optional: receives one line per finding, for the replay harness and tests
         *
         * Shares validateThrustPayment's log-only switch. While $enforceThrustValidation is false it
         * logs what it WOULD do and returns $submitted unchanged. Preturn rows and forced rows are
         * skipped by every check, except that a forced cancellation is what (e) and (h) look for.
         *
         * Deliberately NOT checked (§2.1): the turn cost itself. The server recomputes no turn's
         * cost, so a client that understates it can already understate an ordinary turn; extended
         * turns open no new hole. And only LOWER bounds are checked (T3) - paying too much is not a
         * way to cheat, and an upper bound could flag an honest client. */
        public static function validateExtendedTurn(BaseShip $ship, array $submitted, array $history, int|float|null $turn, &$findings = null): array{
            $findings = array();
            if (!is_array($submitted)) return $submitted;

            $movement = array_values($submitted);
            $owed = self::getOwedExtendedTurn($history, $turn);

            $relevant = $owed !== null;
            foreach ($movement as $move){
                if ($move->turn == $turn && (self::isExtendedTurnStart($move) || $move->type === 'extendTurnCancel')) $relevant = true;
            }
            if (!$relevant) return $submitted; //the common case: nothing to look at

            $enforce = self::$enforceThrustValidation;
            $isPlayerRow = function($move) use ($turn){
                return $move->turn == $turn && !$move->preturn && empty($move->forced);
            };
            $find = function($line) use (&$findings, $enforce){
                $findings[] = $line;
                error_log('validateExtendedTurn' . ($enforce ? '' : '[LOG-ONLY]: WOULD') . ' ' . $line);
            };

            /* ---- TURN N: the begin ---- */

            //(a) at most one begin this turn: keep the first.
            $beginIndex = null;
            foreach ($movement as $i => $move){
                if (!$isPlayerRow($move) || !self::isExtendedTurnStart($move)) continue;
                if ($beginIndex === null){ $beginIndex = $i; continue; }
                $find("drop a second extended-turn begin (row " . $i . ") for ship " . $ship->id . " turn " . $turn);
                if ($enforce) $movement[$i] = null;
            }
            if ($enforce) $movement = array_values(array_filter($movement, function($move){ return $move !== null; }));

            if ($beginIndex !== null){
                $begin = $movement[$beginIndex];

                //A row without both thrust arrays cannot be judged (and calculateThrustStillReq would
                //warn on it, which Manager's error handler turns into an exception): drop it.
                if (!is_array($begin->requiredThrust) || !is_array($begin->assignedThrust)){
                    $find("drop a malformed extended-turn begin (no thrust arrays) for ship " . $ship->id . " turn " . $turn);
                    if ($enforce) array_splice($movement, $beginIndex, 1);
                    $beginIndex = null;
                }
            }

            if ($beginIndex !== null){
                $cost = self::getExtendedTurnCost($begin->requiredThrust);
                $remainder = self::getExtendedTurnRawRemainder($ship, $begin);
                $paid = $cost - array_sum($remainder);

                //(c) at least a quarter of the cost paid now, and a cost worth extending.
                if ($cost < 2 || $paid < ceil($cost / 4)){
                    $find("drop an extended-turn begin paying " . $paid . " of " . $cost . " (minimum " . ceil($cost / 4) . ", cost at least 2) for ship " . $ship->id . " turn " . $turn);
                    //The begin changed nothing geometric, so every later move is still valid.
                    if ($enforce){
                        array_splice($movement, $beginIndex, 1);
                        $beginIndex = null;
                    }
                }
            }

            if ($beginIndex !== null){
                //(d) the amount owed may not be smaller, role by role, than the server's own remainder.
                $snapshot = self::readExtendedTurnSnapshot($begin);
                $short = $snapshot === null;
                if (!$short){
                    foreach ($remainder as $role => $amount){
                        if ($snapshot[$role] < $amount) $short = true;
                    }
                }
                if ($short){
                    $corrected = array();
                    foreach ($remainder as $role => $amount){
                        $corrected[$role] = max($amount, $snapshot === null ? 0 : $snapshot[$role]);
                    }
                    $find("raise extended-turn snapshot " . var_export($begin->value, true) . " to " . json_encode($corrected) . " for ship " . $ship->id . " turn " . $turn);
                    if ($enforce) $begin->value = json_encode($corrected);
                }

                //(b) no manoeuvre on the blocked list after the begin (D4).
                for ($i = $beginIndex + 1; $i < count($movement); $i++){
                    $move = $movement[$i];
                    if (!$isPlayerRow($move) || !in_array($move->type, self::$extendedTurnBlockedTypes, true)) continue;
                    $find("truncate at '" . $move->type . "' after an extended-turn begin for ship " . $ship->id . " turn " . $turn . " and rebuild straight");
                    if ($enforce) $movement = self::truncateExtendedTurn($ship, $movement, $i, $turn);
                    break;
                }
            }

            /* ---- TURN N+1: the completion or the cancellation ---- */

            if ($owed !== null){
                $right = $owed->type === 'extendTurnRight';

                //(e) the first order must be the completion or a cancellation. The server cannot pay
                //for the player, so a missing one is treated as cancelled and only logged.
                $first = null;
                foreach ($movement as $move){
                    if ($move->turn != $turn || $move->preturn) continue;
                    if (!empty($move->forced) && $move->type !== 'extendTurnCancel') continue; //forced pivots come first (T19)
                    $first = $move;
                    break;
                }
                $isCompletion = function($move){
                    return ($move->type === 'turnleft' || $move->type === 'turnright') && $move->value === 'extendedTurn';
                };
                if (!$first || ($first->type !== 'extendTurnCancel' && !$isCompletion($first))){
                    $find("note ship " . $ship->id . " turn " . $turn . " owes an extended turn but its first order is "
                        . ($first ? "'" . $first->type . "'" : "missing") . " (treated as cancelled)");
                }

                //(f) the completion asks for exactly what was owed, on the side that was named.
                foreach ($movement as $i => $move){
                    if (!$isPlayerRow($move) || !$isCompletion($move)) continue;
                    $snapshot = self::readExtendedTurnSnapshot($owed);
                    if ($snapshot === null) $snapshot = self::getExtendedTurnRawRemainder($ship, $owed);
                    $sameSide = ($move->type === 'turnright') === $right;
                    if (!$sameSide || !self::completionMatchesSnapshot($move, $snapshot)){
                        $find("truncate at an extended-turn completion asking for " . json_encode($move->requiredThrust)
                            . ($sameSide ? "" : " on the wrong side") . " when " . json_encode($snapshot) . " was owed, for ship "
                            . $ship->id . " turn " . $turn . ", and rebuild straight");
                        if ($enforce) $movement = self::truncateExtendedTurn($ship, $movement, $i, $turn);
                    }
                    break;
                }

                //(g) no speed change at any point of the turn after an extended turn (R4, D6),
                //completed or cancelled. Engine Shorted's own row is preturn (T17) and skipped.
                foreach ($movement as $i => $move){
                    if (!$isPlayerRow($move) || $move->type !== 'speedchange') continue;
                    $find("truncate at a speed change on the turn after an extended turn for ship " . $ship->id . " turn " . $turn . " and rebuild straight at the old speed");
                    if ($enforce) $movement = self::truncateExtendedTurn($ship, $movement, $i, $turn);
                    break;
                }
            }

            //(h) cancellation tripwire - LOG-ONLY PERMANENTLY. Cancelling is allowed only when
            //completion is physically impossible, and the server's thrust maths ignores criticals
            //(T3), so it cannot judge that; it can only notice when nothing at all has changed. That
            //also catches D12 (boost left off or power run short to make completion impossible).
            foreach ($movement as $move){
                if ($move->turn != $turn || $move->type !== 'extendTurnCancel') continue;
                if ($owed === null){
                    $findings[] = "tripwire: ship " . $ship->id . " turn " . $turn . " cancelled an extended turn it did not owe";
                } else if (!self::hasEngineShortedThisTurn($movement, $turn) && !self::hasEngineShortedThisTurn($history, $turn)
                    && !self::hasThrustChangedSince($ship, $owed->turn)){
                    $findings[] = "tripwire: ship " . $ship->id . " turn " . $turn . " cancelled an extended turn ('" . $move->value
                        . "') with nothing changed since the begin";
                } else {
                    break;
                }
                error_log('validateExtendedTurn[TRIPWIRE] ' . end($findings));
                break;
            }

            if (!$enforce) return $submitted;

            if (!empty($findings)){
                debug::log("validateExtendedTurn: ship " . $ship->id . " turn " . $turn . ": " . implode('; ', $findings));
            }

            return $movement;
        }


        public static function isPivoting(?BaseShip $ship, int|float|null $turn, ?TacGamedata $gamedata = null): int{
			if ($ship->agile || $ship instanceof FighterFlight)
				return 0;

            $pivoting = 0; // 0: false, 1: left, 2:right
            foreach ($ship->movement as $move){
                if ($move->turn != $turn || $turn == null)
                    continue;

                if ($move->type == "isPivotingLeft")
                    $pivoting = 1;

                if ($move->type == "isPivotingRight")
                    $pivoting = 2;


                if ($move->type == "pivotright" && !$move->preturn){
                    if ($pivoting == 1){
                        $pivoting = 0;
                    }else if ($pivoting == 0){
                        $pivoting = 2;
                    }
                }

                if ($move->type == "pivotleft" && !$move->preturn){
                    if ($pivoting == 2){
                        $pivoting = 0;
                    }else if ($pivoting == 0){
                        $pivoting = 1;
                    }
                }

                if ($move->value == "turnIntoPivot" && !$move->preturn){
  				   $pivoting = 0;
				}
            }

            // If attached via Grappling Claw and not pivoting itself, inherit host's pivot state
            if ($pivoting === 0 && $gamedata !== null && !empty($ship->attached)) {
                $hostId = key($ship->attached);
                $hostShip = $gamedata->getShipById($hostId);
                if ($hostShip && !($hostShip instanceof FighterFlight)) {
                    $pivoting = self::isPivoting($hostShip, $turn);
                }
            }

            return $pivoting;
        }
        
        public static function hasPivoted(BaseShip $ship, int|float|null $turn, ?TacGamedata $gamedata = null): bool{
            foreach ($ship->movement as $move){
                if ($move->turn != $turn)
                    continue;

                if ($move->type == "pivotleft" || $move->type == "pivotright" )
                    return true;

                if ($move->type == "isPivotingRight" || $move->type == "isPivotingLeft" )
                    return true;
            }

            // If attached via Grappling Claw, inherit pivot penalty from host ship
            if ($gamedata !== null && !empty($ship->attached)) {
                $hostId = key($ship->attached);
                $hostShip = $gamedata->getShipById($hostId);
                if ($hostShip && !($hostShip instanceof FighterFlight)) {
                    if (self::hasPivoted($hostShip, $turn)) return true;
                }
            }

            return false;
        }

        public static function hasTurned(BaseShip $ship, int|float|null $turn): bool{
            foreach ($ship->movement as $move){
                if ($move->turn != $turn)
                    continue;
                if ($move->type == "turnleft" || $move->type == "turnright" )
                    return true;
           }
            return false;
        }
        
        public static function hasRolled(BaseShip $ship, int|float|null $turn, ?TacGamedata $gamedata = null): bool{
            foreach ($ship->movement as $move){
                if ($move->turn != $turn)
                    continue;

                if ($move->type == "roll" || $move->type == "isRolling" )
                    return true;
            }

            // If attached via Grappling Claw, inherit roll penalty from host ship
            if ($gamedata !== null && !empty($ship->attached)) {
                $hostId = key($ship->attached);
                $hostShip = $gamedata->getShipById($hostId);
                if ($hostShip && !($hostShip instanceof FighterFlight)) {
                    if (self::hasRolled($hostShip, $turn)) return true;
                }
            }

            return false;
        }
        
        public static function isRolling(?BaseShip $ship, int|float|null $turn, ?TacGamedata $gamedata = null): bool{
			if ($ship->agile || $ship instanceof FighterFlight)
				return false;

            $rolling = false;
            foreach ($ship->movement as $move){
                if ($move->turn != $turn || $turn == null)
                    continue;

                if ($move->type == "isRolling")
                    $rolling = true;

                if ($move->type == "roll"){
                    $rolling = !$rolling;
                }

            }

            // If attached via Grappling Claw, inherit rolling penalty from host ship
            if (!$rolling && $gamedata !== null && !empty($ship->attached)) {
                $hostId = key($ship->attached);
                $hostShip = $gamedata->getShipById($hostId);
                if ($hostShip && !($hostShip instanceof FighterFlight)) {
                    $rolling = self::isRolling($hostShip, $turn);
                }
            }

            return $rolling;
        }
        		
        public static function isHalfPhased(BaseShip $ship, int|float|null $turn): bool{
            foreach ($ship->movement as $move){
                if ($move->turn != $turn) continue;
                if ($move->type == "halfPhase" ) return true;
            }
            return false;
        }
		
        public static function getJinking(?BaseShip $ship, int|float|null $turn): int{
			$jinking = 0;
			
			foreach ($ship->movement as $move){
           
                if ($move->type == "jink" && $move->turn == $turn){
                    $jinking += (int)$move->value;
                }
                                   
                           
            }
          
            return $jinking;
		}    
		
		public static function getCombatPivots(BaseShip $ship, int|float|null $turn): int{
			$pivots = 0;
			
			foreach ($ship->movement as $move){
           
                if (($move->type == "pivotleft" || $move->type == "pivotright" ) && $move->value == "combatpivot" && $move->turn == $turn){
					$pivots++;
                }
                                   
                           
            }
           
            return $pivots;
		}

		/* Did the flight order an Expert Evader's Evade this turn - the Firing phase's 'evade' row (client movement.js
		   doEvade). Officers::applyEvader and evaderDamageReduction ask it. */
		public static function hasEvaded(BaseShip $ship, int|float|null $turn): bool{
			if (!$ship || !is_array($ship->movement)) return false;
			foreach ($ship->movement as $move){
				if ($move->type == "evade" && $move->turn == $turn) return true;
			}
			return false;
		}

		/* An Expert Anticipator's turn (OFFICERS_PLAN.md Stage 23): the one turn his ship may make in the Firing phase, an ordinary
		   turnleft / turnright row - heading and facing, its thrust paid through the thrusters - marked by its `value`.
		   ⚠️ MIRROR PAIR with shipManager.movement.ANTICIPATED_TURN / isAnticipatedTurn (client movement.js doNormalTurn). */
		const ANTICIPATED_TURN = 'anticipate';
		public static function isAnticipatedTurn(MovementOrder $move): bool{
			return ($move->type == "turnleft" || $move->type == "turnright") && (string)$move->value === self::ANTICIPATED_TURN;
		}

		//Did the ship make an Expert Anticipator's turn this turn - validateMovement's once-a-turn
		public static function hasAnticipated(BaseShip $ship, int|float|null $turn): bool{
			if (!$ship || !is_array($ship->movement)) return false;
			foreach ($ship->movement as $move){
				if ($move->turn == $turn && self::isAnticipatedTurn($move)) return true;
			}
			return false;
		}

		/* An Expert Warrior's CHARGE (OFFICERS_PLAN.md Stage 28): a Movement-phase row of its own, at the ship's hex, no thrust, its
		   `value` the unit charged - declared before the ship's first step into a hex (Officers::validateCharge keeps one only for a ship
		   whose Warrior may charge). Its snap turn is an ordinary turn row marked CHARGE_SNAP_TURN, whose cheaper thrust is the client's
		   alone (movement.php recomputes no turn cost). ⚠️ MIRROR PAIR with shipManager.movement.CHARGE / CHARGE_SNAP_TURN (client movement.js). */
		const CHARGE = 'charge';
		const CHARGE_SNAP_TURN = 'chargesnap';

		//this turn's charge row of the ship, or null
		public static function getChargeRow(?BaseShip $ship, ?int $turn){
			if (!$ship || !is_array($ship->movement)) return null;
			foreach ($ship->movement as $move){
				if ($move->type == self::CHARGE && $move->turn == $turn) return $move;
			}
			return null;
		}

		//a row that takes the unit into another hex - a move or a slip
		public static function isHexStep(MovementOrder $move): bool{
			return $move->type == "move" || $move->type == "slipleft" || $move->type == "slipright";
		}

		/* An Expert Graviton Controller's ROTATION of the gravitic drive (OFFICERS_PLAN.md Stage 31): a Movement-phase row at the ship's hex,
		   no thrust, its `facing` the one the server's d6 gave (die - 1) and its `value` the die; heading and speed unchanged. Only the server
		   writes one (Officers::rotateGravitic), as the last row of a movement lock - MoveLock drops any other.
		   ⚠️ MIRROR PAIR with shipManager.movement.GRAV_ROTATE (client movement.js) and MoveLock's LOCK_TYPES. */
		const GRAV_ROTATE = 'gravRotate';

		//Did the ship rotate its gravitic drive this turn - the -3 to hit (Officers::rotationPenalty)
		public static function hasGravRotated(BaseShip $ship, int|float|null $turn): bool{
			if (!$ship || !is_array($ship->movement)) return false;
			foreach ($ship->movement as $move){
				if ($move->turn == $turn && $move->type == self::GRAV_ROTATE) return true;
			}
			return false;
		}

		/* A Redline Pilot's AFTERBURNERS (OFFICERS_PLAN.md Stage 32): a Movement-phase row of its own at the flight's hex, no thrust - the flight's
		   first order of the turn (Officers::validateRedline keeps one only for a flight whose Redline Pilot serves and which is not cooling off).
		   It raises the flight's thrust that turn (Officers::redlineBurnThrust) and forbids every manoeuvre the next (Officers::isCoolingDown).
		   ⚠️ MIRROR PAIR with shipManager.movement.REDLINE (client movement.js). */
		const REDLINE = 'redline';

		//Did the flight burn its afterburners on $turn
		public static function hasRedlined(BaseShip $ship, int $turn): bool{
			if (!$ship || !is_array($ship->movement)) return false;
			foreach ($ship->movement as $move){
				if ($move->turn == $turn && $move->type == self::REDLINE) return true;
			}
			return false;
		}

		/* A combat pivot made without the thrust for it - a Redline Pilot's (OFFICERS_PLAN.md Stage 32): the row asks the pivot's full cost in
		   requiredThrust and pays what the flight had left in assignedThrust (client movement.js doPivot). Officers::combatPivotPenalty triples
		   the turn's penalty for it. ⚠️ MIRROR PAIR with shipManager.movement.isRedlinePivot (JS). */
		public static function isRedlinePivot(MovementOrder $move): bool{
			if ($move->value != "combatpivot" || ($move->type != "pivotleft" && $move->type != "pivotright")) return false;
			$required = is_array($move->requiredThrust) ? array_sum($move->requiredThrust) : 0;
			$assigned = is_array($move->assignedThrust) ? array_sum($move->assignedThrust) : 0;
			return $assigned < $required;
		}

		//a row the player ordered - not one the turn makes itself: a preturn or forced row, its start, a deployment, a mirrored host move
		public static function isOrderedRow(MovementOrder $move): bool{
			return !$move->preturn && empty($move->forced) && $move->type != "start" && $move->type != "deploy" && $move->type != "attached";
		}

		/* How far this turn's combat pivots turned the flight, in hex sides, rights against lefts: right-left-right
		   is 1, three to one side 3 (180 degrees), four to one side 4. Every flight is agile, so each combat pivot
		   row is one 60-degree step in the direction it names (client doPivot). The Expert Coordinator's "full 180"
		   (Officers::waivesCombatPivotPenalty). ⚠️ MIRROR PAIR with shipManager.movement.getCombatPivotRotation. */
		public static function getCombatPivotRotation(BaseShip $ship, int|float|null $turn): int|float{
			$net = 0;
			foreach ($ship->movement as $move){
				if ($move->value != "combatpivot" || $move->turn != $turn) continue;
				if ($move->type == "pivotright") $net++;
				else if ($move->type == "pivotleft") $net--;
			}
			return abs($net);
		}
       
        public static function getTurnDelay(BaseShip $ship): int|float{
            $turndelay = 0;
			if (!is_array($ship->movement))
				return 0;
			
            $last = null;
            
            foreach ($ship->movement as $move){
                
                if ($move->turn < TacGamedata::$currentTurn -1)
                    continue;
           
                if (($move->type == "move" || $move->type == "slipright" || $move->type == "slipleft" ) && $turndelay > 0){
                    $turndelay--;
                }
                                   
                if ($move->type == "turnleft" || $move->type == "turnright"){
                    if (!$ship->agile || !$last 
                        || ($last->type != "turnleft" && $last->type != "turnright"))
                    {
                        $turndelay += self::calculateTurndelay($ship, $move);
                    }
                }
                $last = $move;
            }
        
            if ($turndelay < 0)
                $turndelay = 0;
        
            return $turndelay;
        }
        
        public static function calculateTurndelay(BaseShip $ship, MovementOrder $move): int|float{
            $speed = $move->speed;
			if ($speed == 0)
				return 0;
				
            $turndelay = ceil($speed * $ship->turndelaycost);
            
            if ($ship instanceof FighterFlight)
				return $turndelay;

            /* OFFICERS_PLAN.md Stage 30 - an Expert Quartermaster's "+10% penalty (round fractions up) to its Turn Delay": on the
               delay speed and rate give, before overthrust shortens it (user ruling 2026-10-24). 0 for every other ship.
               ⚠ MIRROR PAIR with movement.js getQuartermasterTurnDelay(). */
            $turndelay += Officers::turnDelayPenalty($ship, $turndelay);

            $turndelay -= self::calculateExtraThrustSpent($ship, $move);

            /* ELITE / POOR CREW - a FLAT modifier on the delay this turn costs, never on
               turndelaycost (which is the RATE, and is what the SCS and the tooltip print in
               parentheses). Elite Crew: "whenever the ship turns, its Turn Delay value is reduced
               by 1 to a minimum of 1"; Poor Crew: "it adds 1 to turn delay amount". One per level
               of either, and one expression for both - getCrewTurnDelayModifier() is signed.

               ⭐ PLACED BEFORE THE EXISTING FLOOR, which is what implements "to a minimum of 1"
               without a second clamp of its own. A hull with an ordinary crew answers 0 here, so
               every existing figure is unchanged to the byte.

               ⚠ MIRROR PAIR with movement.js applyCrewTurnDelay(), which the client calls from
               BOTH calculateTurndelay and calculateTurndelayAtMove. The client's copy needs a
               floor and an "only when a delay was actually incurred" test of its own because its
               two functions do not share this one's unconditional floor - see the comment there. */
            $turndelay += $ship->getCrewTurnDelayModifier();

            if ($turndelay < 1)
                $turndelay = 1;
                
            return $turndelay;
        }
        
        public static function calculateExtraThrustSpent(BaseShip $ship, MovementOrder $move): int{
            $reg = self::calculateThrustStillReq($ship, $move);

            $extra = 0 - $reg[0];
            
            if ( $extra < 0)
                $extra = 0;
                
            return $extra;

        }
        
        public static function calculateThrustStillReq(BaseShip $ship, MovementOrder $move, bool $excludeDestroyed = false): int|array{
            $assignedarray = self::calculateAssignedThrust($ship, $move, $excludeDestroyed);
            $requiredThrust = $move->requiredThrust;
            $stillReq = $requiredThrust;
            $any = 0;
        
            foreach ($requiredThrust as $i=>$req){
                $ass = $assignedarray[$i];
                
                if ( $ass>$req){
                    $stillReq[$i] = 0;
                    $any += $ass-$req;
                }else{
                    $stillReq[$i] -= $ass;
                }   
            }
            
            $stillReq[0] -= $any;
            
            
            if ($move->type == "pivotright" || $move->type == "pivotleft" && !($ship instanceof FighterFlight)) {
            
                $reversed = self::hasSidesReversedForMovement($ship);
                $right = ($move->type == "pivotright");
                if ($reversed){
                    $right = !$right;
                }
                
                if ($right){
                    if ($assignedarray[1]>0 || $assignedarray[3]>0){
                        $stillReq[2] = -1;
                        $stillReq[4] = -1;
                    }
                    if ($assignedarray[2]>0 || $assignedarray[4]>0){
                        $stillReq[1] = -1;
                        $stillReq[3] = -1;
                    }
                
                }else{
                    if ($assignedarray[1]>0 || $assignedarray[4]>0){
                        $stillReq[2] = -1;
                        $stillReq[3] = -1;
                    }
                    if ($assignedarray[2]>0 || $assignedarray[3]>0){
                        $stillReq[1] = -1;
                        $stillReq[4] = -1;
                    }
                }
                
                
            }
            
            
            return $stillReq;
            
        
        
        }
        
        public static function calculateAssignedThrust(BaseShip $ship, MovementOrder $move, bool $excludeDestroyed = false): array{
            $assignedarray = array(0,0,0,0,0);



            foreach ($move->assignedThrust as $i=>$value){
				if (empty($value))
					continue;

				 if ($ship instanceof FighterFlight){

					$assignedarray[0] += $value;

				}else{
					// Guard against stale thrust keyed by a system id that no longer
					// resolves to a Thruster. System ids are POSITIONAL (assigned in
					// addSystem() construction order), so editing a ship's blueprint
					// mid-game — e.g. inserting FighterRails — shifts every later id.
					// Persisted assignedThrust then points at a different system class
					// (a StdParticleBeam has no ->direction), which used to fatal here
					// with "Undefined property: ...::$direction" and 500 the whole game
					// at load. Skip such orphaned allocations instead of crashing.
					$system = $ship->systems[$i] ?? null;
					if ($system === null || !($system instanceof Thruster)) {
						continue;
					}
					// Strict (server thrust validation) only: a destroyed thruster cannot
					// provide thrust, so a tampered client that routes required thrust
					// through a dead thruster must not pass. The default path leaves
					// existing (turn-delay) callers untouched.
					// CRITICAL: check destruction as of the PREVIOUS turn, not the current one.
						// Movement is plotted in phase 2; damage lands in the fire phase (4). A
						// thruster destroyed during turn T's combat was still alive when turn T's
						// movement was paid, so that payment was LEGAL. Using the current turn here
						// wrongly rejects it (verified: game 4031 turn 2, Demos paid rear thrust
						// through a thruster only destroyed later that same turn). AS OF T-1 = gone
						// before this turn's movement.
						if ($excludeDestroyed && $system->isDestroyed(TacGamedata::$currentTurn - 1)) {
						continue;
					}
					$direction = $system->direction;
					$assignedarray[$direction] += $value;
				}
            }

            return $assignedarray;
        }
        
        public static function hasSidesReversedForMovement(BaseShip $ship): bool{
            $back = self::isGoingBackwards($ship);
            
            $reversed = (($back || self::isRolled($ship)) && !($back && self::isRolled($ship)));
            
            return $reversed;
        }
        

        public static function setPreturnMovementStatusForShip(BaseShip $ship, int|float|null $turn, ?TacGamedata $gamedata = null): array{
            $turn = $turn -1;                 
            
			// Handle attached ships synchronization
			if ($gamedata && !empty($ship->attached)) {             
				$parentId = key($ship->attached);
				$parent = $gamedata->getShipById($parentId);
				if ($parent) {
					$rolled = self::isRolled($parent, $turn);
					$rolling = self::isRolling($parent, $turn);
					$pivoting = self::isPivoting($parent, $turn); // 0: false, 1: left, 2:right
					$lastmove = $parent->getLastMovement();
					
					$location = $ship->attached[$parent->id];
					// Prefer the precise entry-side offset recorded at attach time; fall back to
					// the location-derived offset for in-progress games attached before this change.
					$locOffset = isset($ship->attachedFacing[$parent->id])
						? $ship->attachedFacing[$parent->id]
						: self::getAttachedFacingOffset($location);
					
					// Breaching pods as FighterFlight units cannot roll themselves, 
					// so we adjust their absolute facing by 180 degrees (+3) instead.
					$facingOffset = $locOffset;
					if ($ship instanceof FighterFlight && $rolled) {
						$facingOffset = ($facingOffset + 3) % 6;
					}
					
					$movements = array();            
					
					if ($pivoting == 1){
						$movements[] = new MovementOrder(null, "isPivotingLeft", $lastmove->position, 0,0, $lastmove->speed, $lastmove->heading, ($lastmove->facing + $facingOffset)%6, true, ($turn+1), 0, $ship->iniative);
					}else if ($pivoting == 2){
						$movements[] = new MovementOrder(null, "isPivotingRight", $lastmove->position, 0,0, $lastmove->speed, $lastmove->heading, ($lastmove->facing + $facingOffset)%6, true, ($turn+1), 0, $ship->iniative);
					}
					
					if ($rolling && !($ship instanceof FighterFlight)){
						$movements[] = new MovementOrder(null, "isRolling", $lastmove->position, 0,0, $lastmove->speed, $lastmove->heading, ($lastmove->facing + $facingOffset)%6, true, ($turn+1), 0, $ship->iniative);
						$rolled = !$rolled;
					}
					
					if ($rolled && !($ship instanceof FighterFlight)){
						$movements[] = new MovementOrder(null, "isRolled", $lastmove->position, 0,0, $lastmove->speed, $lastmove->heading, ($lastmove->facing + $facingOffset)%6, true, ($turn+1), 0, $ship->iniative);
					}
					
					// Ensure the pod always has at least one movement order for the new turn 
					// to synchronize its speed, heading, and position with the host ship.
					if (empty($movements)) {
						$movements[] = new MovementOrder(null, "sync", $lastmove->position, 0,0, $lastmove->speed, $lastmove->heading, ($lastmove->facing + $facingOffset)%6, true, ($turn+1), 0, $ship->iniative);
					}
					
					return $movements;
				}         
			}

            $rolled = self::isRolled($ship, $turn);
            $rolling = self::isRolling($ship, $turn);
            $pivoting = self::isPivoting($ship, $turn); // 0: false, 1: left, 2:right
            $lastmove = $ship->getLastMovement();
            $movements = array();            
            
            if ($pivoting == 1){
                $movements[] = new MovementOrder(null, "isPivotingLeft", $lastmove->position, 0,0, $lastmove->speed, $lastmove->heading, $lastmove->facing, true, ($turn+1), 0, $ship->iniative);
                //$movements[] = new MovementOrder(null, "pivotleft", $lastmove->x, $lastmove->y, $lastmove->speed, $lastmove->heading, MathLib::addToHexFacing($lastmove->facing , -1), true, ($turn+1));
            }else if ($pivoting == 2){
                $movements[] = new MovementOrder(null, "isPivotingRight", $lastmove->position, 0,0, $lastmove->speed, $lastmove->heading, $lastmove->facing, true, ($turn+1), 0, $ship->iniative);
                //$movements[] = new MovementOrder(null, "pivotright", $lastmove->x, $lastmove->y, $lastmove->speed, $lastmove->heading, MathLib::addToHexFacing($lastmove->facing , 1), true, ($turn+1));
            }
            
            if ($rolling){
                $movements[] = new MovementOrder(null, "isRolling", $lastmove->position, 0,0, $lastmove->speed, $lastmove->heading, $lastmove->facing, true, ($turn+1), 0, $ship->iniative);
                $rolled = !$rolled;
            }
            if ($rolled){
                $movements[] = new MovementOrder(null, "isRolled", $lastmove->position, 0,0, $lastmove->speed, $lastmove->heading, $lastmove->facing, true, ($turn+1), 0, $ship->iniative);
            }
			
			//Check EVERY Engine on the ship (a hull can carry more than one) for a ControlsStuck crit from the turn
			//just ending. Only the engines that carry it are stuck: their thrust alone goes into the one forced
			//speed change, and any other engine is left to the player as normal.
			$stuckEngines = array();
			foreach ($ship->systems as $engine){
				if (!($engine instanceof Engine) || $engine->isDestroyed()) continue;
				foreach ($engine->criticals as $critical) {
					if ($critical->phpclass === "ControlsStuck" && $critical->inEffect && $critical->turn == $turn) {
						$stuckEngines[] = $engine;
						break;
					}
				}
			}
			if (!empty($stuckEngines)){
				$stuckMove = self::doStuckEngine($ship, $stuckEngines, $turn, $lastmove);
				if ($stuckMove !== null) $movements[] = $stuckMove;
			}

            return $movements;
            
        }//endof setPreturnMovementStatusForShip()

 
        
         public static function isRolled(?BaseShip $ship, int|float|null $turn = -1): bool{
             $ret = false;
             $turnwas = 0;
             $lastmove = $ship->getLastMovement();
             $movements = array();
             
             if ($ship->agile){
                 foreach ($ship->movement as $move){
//                     if ($move->turn != $turn && $turn != -1)
//                         continue;
                     
//                     if ($move->turn != $turnwas){
//                         $ret = false;
//                     }

//                     if ($move->type == "isRolled"){
//                         $ret = true;
//                         $turnwas = $move->turn;
//                     }

                     if ($move->type == "roll")
                         $ret = !$ret;
                }
            }
            else
            {
                foreach ($ship->movement as $move){
                    if ($move->turn != $turn && $turn != -1)
                        continue;

                    if ($move->turn != $turnwas){
                        $ret = false;
                    }

                    if ($move->type == "isRolled"){
                        $ret = true;
                        $turnwas = $move->turn;
                    }
                }
            }
            
            return $ret;
        }
		
		private static function isGoingBackwards(BaseShip $ship): bool{
			$lastmove = $ship->getLastMovement();
			$heading = $lastmove->heading;
			$facing = $lastmove->facing;
			
			return (Mathlib::addToHexFacing($heading, 3) == $facing);
				
		}
		
		public static function getAmountChanneled(ShipSystem $system, BaseShip $ship, int|float|null $turn): int|float{
			$used = 0;
			foreach ($ship->movement as $movement){
				if ($movement->turn != $turn)
					continue;
				
				//print(var_dump($movement->assignedThrust));
				//print("Now handling ".$system->id ."\n\n");
				if (!isset($movement->assignedThrust[$system->id]))
					continue;
					
				$assigned = $movement->assignedThrust[$system->id];
				
				if ($assigned != null){
					$used += $assigned;
				}
				
			}
			
			if ($system->hasCritical("FirstThrustIgnored", $turn))
				$used--;
			
			if ($system->hasCritical("FirstThrustIgnoredOneTurn", $turn))
				$used--;			
				
			$crits = $system->hasCritical("HalfEfficiency", $turn);
			$used = round($used/($crits+1));
			
			return $used;
		
		}


	    //Called from canAccelerate() below	- basically going neither ahead nor backwards
        public static function isOutOfAlignment(BaseShip $ship): bool {
			$lastmove = $ship->getLastMovement();
			$heading = $lastmove->heading;
			$facing = $lastmove->facing;			
			       
	        if ($facing == $heading || Mathlib::addToHexFacing($facing, 3) == $heading || Mathlib::addToHexFacing($facing, -3) == $heading) return false; //in alignment either way
	        return true;
	    }//endof isOutOfAlignment()

	     
		//Called from Engine class function, doEngineShorted()
		public static function hasMainThruster(BaseShip $ship): bool {
		    $mainThrusters = array_filter($ship->systems, function($system) {
		        return $system instanceof Thruster && $system->direction == 2;
		    });

		    return !empty($mainThrusters);
		}//endof hasMainThrusters()


		//Called from Engine class function, doEngineShorted()
		public static function canAccelerate(BaseShip $ship, TacGamedata $gamedata): bool {
		    if ($ship->base || $ship->smallBase || $ship->osat || $ship->isDestroyed()) {
		        return false;
		    }

		    // Check if all engines are destroyed
		    $engines = $ship->getSystemsByName('Engine');
		    $allEnginesDestroyed = array_reduce($engines, function($carry, $engine) {
		        return $carry && $engine->isDestroyed();
		    }, true);

		    if ($allEnginesDestroyed) {
		        return false;
		    }

		    // Engine Shorted Crit: Thrust only via main thrusters
		    if (self::isOutOfAlignment($ship)) {
		        return false;
		    }

		    // A ship still pivoting cannot accelerate even on the hexside where it happens to be back in line with its
		    // heading (client: shipManager.movement.canAccelerate) - the stuck engine stresses the hull instead.
		    if (self::isPivoting($ship, $gamedata->turn) != 0) {
		        return false;
		    }

		    return true;
		}//endof canAccelerate()		

		//Called from doStuckEgine() below, which is called from setPreturnMovementStatus above :)
		public static function sortThrustersAllocations(array $mainThrusters, int|float $maxThrust): array {
		    $remainingThrust = $maxThrust; // Total thrust to allocate
		    $allocations = []; // Array to store final thrust allocation

		    // First, assign maximum thrust to each thruster (up to its output limit)
		    foreach ($mainThrusters as $thruster) {
		        if ($remainingThrust <= 0) {
		            break; // No more thrust to allocate
		        }

		        // Calculate the maximum thrust that can be assigned to this thruster
		        $thrustForThisThruster = min($thruster->output, $remainingThrust);
		        $allocations[$thruster->id] = $thrustForThisThruster;
		        $remainingThrust -= $thrustForThisThruster; // Deduct allocated thrust from remaining

		        // If this thruster is fully allocated, continue to the next one
		    }

		    // If there's any remaining thrust, distribute it evenly across all thrusters
		    if ($remainingThrust > 0) {
		        // Loop through each thruster and add as evenly as possible
		        $thrusterCount = count($mainThrusters);
		        $evenThrust = floor($remainingThrust / $thrusterCount);
		        $leftoverThrust = $remainingThrust % $thrusterCount;

		        foreach ($mainThrusters as $thruster) {
		            if (!isset($allocations[$thruster->id])) {
		                $allocations[$thruster->id] = 0; // Initialize if not allocated
		            }
		            $allocations[$thruster->id] += $evenThrust; // Add even thrust
		        }

		        // Distribute any leftover thrust
		        foreach ($mainThrusters as $thruster) {
		            if ($leftoverThrust > 0) {
		                $allocations[$thruster->id]++;
		                $leftoverThrust--;
		            }
		        }
		    }

		    return $allocations;
		}//endof sortThrustersAllocations()

		
		//Called from setPreturnMovementStatus above if conditions are met.
		//$engines: the stuck Engine, or an array of them when more than one engine on the hull is stuck this turn.
		//Only THEIR thrust is used - an engine that is not stuck contributes nothing here and stays the player's to spend.
		public static function doStuckEngine(BaseShip $ship, array $engines, int|float|null $turn, MovementOrder $lastmove): ?MovementOrder {

		    $newMovement = null;
		    if (!is_array($engines)) $engines = array($engines);

			//Main thrusters by DIRECTION (as hasMainThruster() does), wherever on the hull they sit - plenty of hulls keep
			//them outside the aft section, and an aft section can hold side thrusters. Destroyed ones cannot fire.
			$mainThrusters = array();
		    foreach($ship->systems as $thruster){
		    	if($thruster instanceof Thruster && $thruster->direction == 2 && !$thruster->isDestroyed()) $mainThrusters[] = $thruster;
			}
			//"If there are no main thrusters, then nothing happens" (the engine is offline regardless). Also keeps
			//sortThrustersAllocations() from dividing by a count of zero.
			if (empty($mainThrusters)) return null;

		    // Calculate acceleration from the stuck engine(s).
		    // getOutputWhenOffline() ALREADY carries every critical's outputMod: this runs on the gamedata Manager::changeTurn
		    // has just reloaded, and ShipSystem::onConstructed -> effectCriticals() summed them into $outputMod on that load.
		    // (This used to add each crit's outputMod a second time, so an Output Reduced engine burned 2 short per crit.)
		    $maxThrust = 0;
		    foreach ($engines as $engine){
		        $maxThrust += $engine->getOutputWhenOffline();
		    }
//	        $maxThrust += $engine->getBoostLevel($turn); //Actually this si next turns thrust, where there would be no boost as engine offline.
	        	        		    
    
		    $maxAccel = floor($maxThrust / $ship->accelcost);
			$newHeading	= $lastmove->heading;	 
			    
		    if(self::isGoingBackwards($ship)){ //If main thrusters fire when backwards it SLOWS the ship!
		    	$newSpeed = $lastmove->speed - $maxAccel;
				if($newSpeed < 0 ){
					$newHeading = MathLib::addToHexFacing($lastmove->heading, 3);
            		$newSpeed = $newSpeed * -1;
				}
			}else{			
		    	$newSpeed = $lastmove->speed + $maxAccel;				
			}	
		    $value = $newSpeed - $lastmove->speed;	//Not sure this is needed, but just in case!

		    // Create new movement order with updated speed
		    $newMovement = new MovementOrder(null, "speedchange", $lastmove->position, 0, 0, $newSpeed, $newHeading, $lastmove->facing, true, ($turn+1), $value, $ship->iniative);

			// Allocate thrust to thrusters
			$allocatedThrust = self::sortThrustersAllocations($mainThrusters, $maxThrust);

			// Iterate through the allocated thrust and assign it
			foreach ($allocatedThrust as $systemId => $thrustAllocation) {
			    $newMovement->assignedThrust[$systemId] = $thrustAllocation;  
			}

			return $newMovement;

		}//endof doStuckEngine()

		public static function getAttachedFacingOffset($location): int {
			$locOffset = 0;
			if ($location == 1) $locOffset = 3; // Forward section, pod faces Aft
			else if ($location == 2) $locOffset = 0; // Aft section, pod faces Forward
			else if (in_array($location, [3, 32])) $locOffset = 1; // Port, pod faces Starboard-Forward
			else if ($location == 31) $locOffset = 2; // Port-Forward, pod faces Starboard-Aft
			else if (in_array($location, [4, 42])) $locOffset = 5; // Starboard, pod faces Port-Forward
			else if ($location == 41) $locOffset = 4; // Starboard-Forward, pod faces Port-Aft

			return $locOffset;
		}

		// Returns the precise hex-side facing offset (0-5) for a ship attaching to a target,
		// derived from their current geometric positions. Roll-invariant: offset is measured
		// in the host's unrolled facing-frame so the (FighterFlight + rolled-host) +3 mirror
		// at runtime continues to compose correctly.
		public static function getAttachFacingOffsetFromBearing(BaseShip $target, BaseShip $shooter): int|float|null {
			if (!$target || !$shooter) return null;
			$tf = $target->getFacingAngle();
			$compassHeading = mathlib::getCompassHeadingOfShip($target, $shooter);
			$relativeBearing = mathlib::addToDirection($compassHeading, -$tf);
			$entrySide = ((int) round($relativeBearing / 60.0)) % 6;
			return ($entrySide + 3) % 6;
		}

    

    }
?>

<?php declare(strict_types=1);
/**
 * CPU opponent - the legal move generator for SHIPS (TACTICAL_AI_PLAN.md section 5.4, stage T1b).
 *
 * Movement legality lives in the client (source/public/client/movement.js). The server checks a
 * submitted move only for "was the stated cost paid through thrusters that still exist"
 * (Movement::validateThrustPayment); what a turn costs, when it is allowed, how much the engine
 * has and what a thruster may carry are all decided by the page. A bot has no page, so this class
 * is a PORT of those rules onto the server's own ship objects: it plots one ship's Movement phase
 * order by order, exactly as a player clicks it, and never produces a row the page would refuse.
 *
 *   $mover = ShipMover::forShip($ship, $gamedata);   // null = not a hull this class handles
 *   $mover->options();                               // what may be ordered next
 *   $mover->apply('turnleft');                       // order it (false = refused, nothing changed)
 *   $mover->finish();                                // straight on for the hexes that are left
 *   $mover->rows();                                  // this turn's rows, as AIOrderBuilder posts them
 *
 * ⚠️ MIRROR OF movement.js. Each private method names the client function it ports. Change a
 * movement rule in the client and this must follow - tests/ai/shipMoverHarness.php replays every
 * plan through the real movement.js under node and fails on any difference, in BOTH directions
 * (a row the page would refuse, and an order the page offers that this class does not).
 *
 * WHAT IT HANDLES (stage T1b): ordinary hulls - speed changes, straight moves, turns (with extra
 * thrust to shorten the turn delay), sideslips, and paying for each through the right thrusters.
 * Thruster criticals (Half Efficiency, First Thrust Ignored), lost thrusters, engine damage and
 * boost, agile snap turns, a rolled or reversed ship, Elite / Poor Crew, a Quartermaster and
 * docked LCVs are all costed as the page costs them.
 *
 * FIGHTER FLIGHTS (stage T4) are plotted too, by the page's flight rules: one pool of thrust (the
 * flight's freethrust) and no thrusters, every manoeuvre paid in full on its own row and committed
 * at once (speed changes at their accel cost, turns at ceil(speed x turn cost) and never less than
 * 1, sideslips at 1), facing kept on the heading, and JINKING - a level at a time up to the
 * flight's jinking limit, 1 thrust a level (2 in a nebula). A jink changes no hex, so enumerate()
 * leaves it out and the caller adds levels to the plan it picks (jinkLevels()).
 *
 * GRAVITIC DRIVES (stage T5d) are plotted by the same rules with the page's exceptions: a gravitic
 * hull may turn and change speed while pivoting, rolling or out of alignment, slip while rolling, and
 * out of alignment its speed changes are paid through the thrusters the pivot has turned to the job
 * (directionRequired). Bow-first or stern-first and not pivoting or rolling, it is costed exactly as
 * any other hull. Its gravitic flights are ordinary flights here (the page's "gravitic turn", a
 * flight's turn that keeps its facing, is an order this class does not give).
 *
 * PIVOTS AND ROLLS (stage T5e) as the page gives them: the PIVOT ARROWS (pivotleft / pivotright) start
 * a pivot, or - while pivoting - stop it (the page then writes the opposite pivot, facing unchanged; a
 * non-agile hull starts and stops one a turn; an agile hull's every pivot simply turns its facing), paid
 * any + one of two rear/side thruster pairs, never auto-paid by the page; the ROLL starts one, or stops
 * one carried over from last turn (a roll started this turn cannot be stopped this turn). A pivot left
 * running goes on a step every turn - the page adds that forced step when the ship becomes active
 * (doForcedPivot), and so does this class, at construction (forcedPivot). A roll left running swaps the
 * ship's sides at every turn change. The search tries them only when asked (allowPivots / allowRolls).
 *
 * EXTENDED TURNS (stage T5f-5, EXTENDED_TURNS_PLAN.md) as the page gives them: the BEGIN (extendTurnLeft / extendTurnRight -
 * the map icon when the engine cannot pay a whole turn, else the Make Extended Turn box on a turn's panel: qualifiesExtended),
 * paid as far as it can be and a point short of the whole (D2), at least a quarter (D3), the rest owed BY ROLE in the row's
 * value; after it no turn, pivot, roll or second begin this turn (Movement::$extendedTurnBlockedTypes). The NEXT turn the
 * COMPLETION (completeExtendedTurn) is the only order until it is made - a turn row with value 'extendedTurn', what was owed
 * mapped onto the thrusters doing each job now - or, when it can no longer be paid, the page cancels it by itself at
 * activation (extendTurnCancel, forced - written here at construction, after the forced pivot); either way no speed change
 * all that turn. The search tries a begin only when asked (allowExtendedTurns); an owed completion always comes first.
 *
 * JUMPING OUT (stage T6c) as the page's Jump Out button gives it (canJumpOut / doJumpOut): standing in an open vortex's hex,
 * having entered it through its mouth (the step that put the unit there, earlier turns included), the JUMP_OUT row ends the
 * move - every gate refuses after it, and nothing is left to travel. Only for the vortex the caller names (vortexForJumpOut);
 * the search never tries it.
 *
 * WHAT IT DOES NOT: a ship's jinking, turning into a pivot, an emergency roll,
 * half-phasing, contraction, an Expert Graviton Controller's rotation. It never orders one. Units it
 * refuses outright are listed in unsupportedReason(): remote-controlled flights (Hunter-Killers -
 * AutomatedMovement may be driving them), bases, OSATs, mines, terrain, Mindrider drives, and a unit
 * carrying or riding another.
 *
 * ONE POLICY OF ITS OWN: by default it never overthrusts. The page lets a thruster carry up to twice
 * its rating at the risk of a critical (Criticals: one test per thruster over its rating, the excess
 * added to the roll); a bot's thrusters carry their rating and no more UNLESS allowOverthrust() says
 * how many points over it a thruster may go (stage T5b - the user's ruling of 2026-11-13: players
 * overthrust to make a turn they need, to stay on the map above all). Even then a point goes over a
 * rating only when no thruster facing the right way can take it within its own, and click() keeps
 * the page's ceiling of twice the rating. A plan says what it overthrew (overthrust()), so the
 * decider can weigh the critical it invites.
 */
class ShipMover
{
    const ACCEL = 'accel';
    const DECEL = 'decel';
    const TURN_LEFT = 'turnleft';
    const TURN_RIGHT = 'turnright';
    const SLIP_LEFT = 'slipleft';
    const SLIP_RIGHT = 'slipright';
    const MOVE = 'move';
    const JINK = 'jink'; //a flight's: one more level
    /* Stage T5e: the page's PIVOT ARROWS - start a pivot, or, while pivoting, stop it (the page then writes the opposite
       pivot, facing unchanged) - and the ROLL - start one, or stop one carried over from last turn. */
    const PIVOT_LEFT = 'pivotleft';
    const PIVOT_RIGHT = 'pivotright';
    const ROLL = 'roll';
    /* Stage T5f-5: begin an extended turn (the row's own type), and complete the one owed from last turn (a turn row with
       value 'extendedTurn' - named by this action, as a pivot arrow is). */
    const EXTEND_LEFT = 'extendTurnLeft';
    const EXTEND_RIGHT = 'extendTurnRight';
    const COMPLETE_EXTENDED = 'completeExtendedTurn';
    /* Stage T6c: the page's Jump Out button (movement.js canJumpOut / doJumpOut) - leave the battle through the vortex the caller
       names (vortexForJumpOut), standing in its hex having entered it through its mouth. The row's own type. */
    const JUMP_OUT = 'jumpout';

    //Thruster directions, as Thruster::$direction and a row's requiredThrust index them.
    const DIR_ANY = 0;
    const DIR_RETRO = 1;
    const DIR_MAIN = 2;
    const DIR_PORT = 3;
    const DIR_STBD = 4;

    private ?BaseShip $ship = null;
    private ?int $turn = null;
    private ?int $atInitiative = null;

    /* Every movement row the ship was loaded with, then the ones plotted here - plain arrays in
       the shape the page holds them (type, position, speed, heading, facing, preturn, turn,
       value, requiredThrust, assignedThrust, forced, commit). The page's rules read the whole
       list, so this does too. */
    private array $rows = array();
    private int $loadedCount = 0;
    private int $turnStart = 0;         //stage T8: index of the first row of this turn (see the constructor)
    private bool|array|null $owedMemo = false;      //stage T8: owedExtended()'s answer once worked out (it reads last turn's rows, which never change)

    //id => array('id', 'direction', 'output', 'half', 'fti', 'dead')
    private array $thrusters = array();

    private int $engineThrust = 0;      //the turn's thrust before any of this turn's rows are paid
    private int $engineBoost = 0;       //...of which this turn's engine boost (a Hard bot's power, stage T5f-4): gone next turn
    private bool $adrift = false;
    private bool $engineDestroyed = false;
    private bool $agile = false;
    private bool $gravitic = false;      //a gravitic drive (stage T5d): turns and speed changes in any attitude (see directionRequired)
    private int|float $turnCostRate = 0;
    private int|float $turnDelayRate = 0;
    private int|float $accelCost = 0;
    private bool $submarine = false;
    private int $lcvSurcharge = 0;
    private int $crewMod = 0;
    /* M1/M14 (Task 7): a non-flight rider (a claw ship) of a larger size class is attached - movement.js isManeuverBlockedByAttachment:
       no roll, emergency roll, slip, pivot, turn into pivot, turn or gravitic turn. (Its turn rates are in turnCostRate / turnDelayRate.) */
    private bool $maneuverBlocked = false;
    private bool $flight = false;       //a fighter flight: one pool of thrust, no thrusters
    private ?string $static = null;        //G3: 'base' or 'osat' (staticKind) - the static mode: an OSAT's free turns, a base's forced rotation
    private int $jinkLimit = 0;
    private int $jinkCost = 1;
    private int $overthrust = 0;       //points a thruster may carry over its rating (allowOverthrust); 0 = never
    private bool $shorten = false;      //enumerate() also tries each turn with all the extra thrust it can take (allowShortening)
    private bool $pivots = false;       //enumerate() also tries the pivot arrows (allowPivots, stage T5e)
    private bool $rolls = false;        //enumerate() also tries a roll (allowRolls, stage T5e)
    private bool $extendedTurns = false; //enumerate() also tries beginning an extended turn (allowExtendedTurns, stage T5f-5)
    private int $pivotCost = 0;
    private int|float $rollCost = 0;
    private array $carried = array();    //thruster id => thrust it carried before any row plotted here (Engine Shorted's push)
    private ?BaseShip $vortex = null;        //the jump vortex (SpawnJumpPoint) a JUMP_OUT leaves through (vortexForJumpOut, stage T6c)
    /* JUDGING (ORDER_VALIDATION_PLAN.md Stage 7b - judge()): the posted row under judgement, in rowFromOrder's shape, or null
       while generating - every payment path is then exactly as before. $judgeWhy: why the row under judgement was refused.
       $freeJinks: a flight's jinking levels at no thrust and beyond its limit (serving Expert Pilots) - set by judge() only,
       so the bot's own plotting never counts them. */
    private ?array $posted = null;
    private ?string $judgeWhy = null;
    private string $judgeKind = 'gate';   //...and what kind of reason it is: 'gate', 'geometry' or 'payment' (judgeRow tells the most telling)
    private int $freeJinks = 0;

    //apply()'s extra thrust meaning "as much as can be placed" - a turn delay is never bought below 1 (click()).
    const SHORTEN_MAX = 99;

    /* Why this unit is not one ShipMover plots for, or null when it is. Such a unit keeps the
       fallback: straight on (AIFallback::movement). */
    public static function unsupportedReason(BaseShip $ship, int|float|null $turn): ?string
    {
        $hull = self::unsupportedHullReason($ship);
        if ($hull !== null) return $hull;
        return self::situationReason($ship, $turn);
    }

    //unsupportedReason's answers that are not the hull's: why this unit, of a kind that is moved, gets no mover now (G3: statics too).
    private static function situationReason(BaseShip $ship, int|float|null $turn): ?string
    {
        if (!empty($ship->attached)) return 'riding another unit';
        //(carrying another unit is no reason since M1/M14 Task 7: a host moves, its riders' turn rates and size class modelled - riders())
        if ($ship->isDestroyed()) return 'destroyed';
        if (!$ship->getLastMovement()) return 'not on the board';
        //(an extended turn owed from last turn is no reason since stage T5f-5: it is completed first thing, or cancelled)

        foreach ($ship->movement as $move) {
            if ($move->turn != $turn) continue;
            //Rows only a player (or a special system) writes: this ship has already been given orders this turn.
            if (!$move->preturn && empty($move->forced) && $move->type != 'start' && $move->type != 'deploy') return 'already has orders this turn';
        }

        return null;
    }

    /* The KINDS of unit ShipMover never plots for, whatever the game - unsupportedReason's first answers, which a class's blueprint
       can give as well as a ship in play. Stage T7 (the user, 2026-11-21: "Hide any ships that are currently listed in
       unsupportedReason()"): the lobby hides them for a CPU slot and the server refuses them in a CPU fleet (AIConfig::cpuUnitBlock).
       ⚠️ MIRROR: gamelobby.js gamedata.cpuHullBlock asks the same of the lobby's blueprints - add a kind here, add it there.
       Stage T9, M2 (2026-11-24): a remote-controlled flight (the Orieni Hunter-Killers) is flown since - an ordinary flight to the page;
       while it is Uncontrolled the server flies and rams it (AutomatedMovement), and the bot leaves it alone (MoveDecider, AIView). */
    public static function unsupportedHullReason(BaseShip $ship): ?string
    {
        if ($ship->isTerrain()) return 'terrain';
        if (!empty($ship->base) || !empty($ship->smallBase)) return 'a base';
        if (!empty($ship->osat)) return 'an OSAT';
        if (!empty($ship->mine)) return 'a mine';
        if (!empty($ship->mindrider)) return 'a Mindrider drive';
        return null;
    }

    /* G3 (2026-12-11, plan 10.10 "G3 - bases and OSATs"): the STATIC kinds a CPU player fields - 'base' (a base or a small base), 'osat'
       (an OSAT that is neither a flight - a MicroSAT - nor a mine), or null. Asked of a ship in play or of a blueprint (the lobby's
       static/json flags). ⚠️ unsupportedHullReason keeps answering 'a base' / 'an OSAT' for them: it has TWO meanings - "a CPU player
       cannot field this" (AIConfig::cpuUnitBlock, which asks this first) and "ShipMover does not plot this as a ship" (EnemyForecast,
       judge's 'unmodelled', ShipDecider::fleetTable...) - and only the first changed. ShipMover::forStatic moves them. */
    public static function staticKind(BaseShip $unit): ?string
    {
        if (!empty($unit->base) || !empty($unit->smallBase)) return 'base';
        if (!empty($unit->osat) && empty($unit->flight) && empty($unit->mine)) return 'osat';
        return null;
    }

    //The mover for one of the bot's ships in the game as loaded, or null (see unsupportedReason).
    public static function forShip(BaseShip $ship, TacGamedata $gamedata): ?ShipMover
    {
        if (self::unsupportedReason($ship, $gamedata->turn) !== null) return null;
        return new ShipMover($ship, $gamedata->turn, AIOrderBuilder::initiativeOrder($ship, $gamedata), self::riders($ship, $gamedata));
    }

    /* G3: the mover for one of the bot's STATIC units (staticKind - a base, an OSAT) in the game as loaded, or null - not static, or
       riding / carrying / destroyed / not on the board / already given orders this turn (unsupportedReason's other answers). Its
       plans are staticPlans(): an OSAT's facings (the page's free OSAT turns), a base's forced rotation (forcedRotation). */
    public static function forStatic(BaseShip $ship, TacGamedata $gamedata): ?ShipMover
    {
        if (self::staticKind($ship) === null || self::situationReason($ship, $gamedata->turn) !== null) return null;
        return new ShipMover($ship, $gamedata->turn, AIOrderBuilder::initiativeOrder($ship, $gamedata), self::riders($ship, $gamedata));
    }

    //G3: 'base', 'osat' (this mover is in static mode - staticPlans()) or null.
    public function staticMode(): ?string
    {
        return $this->static;
    }

    /* G3: a static unit's plans, in enumerate()'s shape, "stay" first. An OSAT: one per facing it can reach this turn - 1..3 turns
       right, 1..2 left (the shorter way; 180 degrees by the right), each given by apply() so every row is the page's; as many as
       canTurn allows (a destroyed thruster: none; OSatThrusterCrit: one at most - none when the last row is a turn). A base: its one
       plan, the forced rotation (the constructor's). Not static: none. */
    public function staticPlans(): array
    {
        if ($this->static === null) return array();
        $plans = array($this->plan());
        if ($this->static !== 'osat') return $plans;
        foreach (array(array(self::TURN_RIGHT, 3), array(self::TURN_LEFT, 2)) as $way) {
            $mover = clone $this;
            for ($n = 1; $n <= $way[1]; $n++) {
                if (!$mover->apply($way[0])) break;
                $plans[] = $mover->plan();
            }
        }
        return $plans;
    }

    /* M1/M14 (Task 7): the units attached to $ship (its hasAttached - a host's riders), as the page finds them (gamedata.getShip; one
       it cannot find counts for nothing). What the constructor's $riders takes. */
    public static function riders(BaseShip $ship, TacGamedata $gamedata): array
    {
        $list = array();
        foreach ((empty($ship->hasAttached) ? array() : array_keys($ship->hasAttached)) as $id) {
            $rider = $gamedata->getShipById($id);
            if ($rider) $list[] = $rider;
        }
        return $list;
    }

    /* Direct construction is for the harness, which has no game: $ship is a server ship object
       with its movement rows loaded, $turn the turn being plotted. $riders (M1/M14 Task 7): the units attached to it (riders()) -
       a host's turn rates add every non-flight rider's, and a larger one blocks its manoeuvres (getTurnCost / getTurnDelayCost /
       isManeuverBlockedByAttachment). */
    public function __construct(BaseShip $ship, int|float|null $turn, int $atInitiative = 0, array $riders = array())
    {
        $this->ship = $ship;
        $this->turn = (int)$turn;
        $this->atInitiative = $atInitiative;

        foreach ($ship->movement as $move) $this->rows[] = self::rowFromOrder($move);
        $this->loadedCount = count($this->rows);
        /* Stage T8: the first row of THIS turn - every row before it belongs to an earlier turn (turn 1 and last turn, as the loader
           brings them), so a walk over this turn's rows starts here (rows plotted later are this turn's and come after it). */
        $this->turnStart = $this->loadedCount;
        foreach ($this->rows as $index => $row) {
            if ($row['turn'] == $this->turn) {
                $this->turnStart = $index;
                break;
            }
        }

        $this->agile = !empty($ship->agile);
        $this->gravitic = !empty($ship->gravitic);
        //getTurnCost / getTurnDelayCost: the rates plus every non-flight rider's (M1/M14 Task 7), rounded to hundredths after the sum
        $turnCost = (float)$ship->turncost;
        $turnDelay = (float)$ship->turndelaycost;
        foreach ($riders as $rider) {
            if (!$rider || $rider instanceof FighterFlight) continue;
            $turnCost += (float)$rider->turncost;
            $turnDelay += (float)$rider->turndelaycost;
            if ((int)$rider->shipSizeClass > (int)$ship->shipSizeClass) $this->maneuverBlocked = true; //isManeuverBlockedByAttachment
        }
        $this->turnCostRate = round($turnCost * 100) / 100;
        $this->turnDelayRate = round($turnDelay * 100) / 100;
        $this->accelCost = (float)$ship->accelcost;
        $this->submarine = !empty($ship->submarine);
        $this->flight = ($ship instanceof FighterFlight);
        $this->static = self::staticKind($ship);
        $this->lcvSurcharge = (!$this->flight && !empty($ship->LCVCarrier)) ? (int)HangarOps::dockedLCVCount($ship) : 0;
        $this->crewMod = (int)$ship->getCrewTurnDelayModifier();
        if ($this->flight) {
            $this->jinkLimit = (int)$ship->jinkinglimit;
            $this->jinkCost = TacGamedata::$nebulaPresent ? (int)Nebula::jinkCostMultiplier($ship) : 1; //movement.js jinkLevelCost
        }

        $this->pivotCost = (int)$ship->pivotcost;
        /* Plan 10.10 W0 (2026-11-26): kept as the page has it (movement.js doRoll: requiredThrust = [ship.rollcost, ...]) - the Usuuth
           Sarlon, Serron, Sethrus, Sinthon and Sinthon LCV roll for 1.5. `+ 0` leaves every integer cost an int. */
        $this->rollCost = is_numeric($ship->rollcost) ? $ship->rollcost + 0 : 0;

        $this->readSystems();
        foreach ($this->thrusters as $id => $thruster) $this->carried[$id] = $this->channeledEffective($id);
        $this->forcedPivot();
        $this->forcedExtendedCancel(); //after the forced pivot (EXTENDED_TURNS_PLAN.md T19): its payability sees that facing
        $this->forcedRotation();       //G3: a base's
    }

    /* G3 - doRotate: what the page does when a BASE becomes active (MovementPhaseStrategy doForcedMovementForActiveShip: a base that is
       not nonRotating, every Movement phase of a turn > 0): one FORCED, committed row, rotateLeft when the deploy row's value (the
       page's getRotationMove - movement[1]) is -1, rotateRight when 1, facing and heading one step on that way, the last row's place
       and speed, no thrust. Not an order: actions() leaves it out. The page writes it again on every activation (doRotate is not
       idempotent); the bot writes ONE - none when this turn already has one (a resumed activation). A value of 0 (the page would write
       a row of an undefined type) gives none: the bot always deploys a rotating base with -1 or 1 (FleetDeployer::staticPlan). */
    private function forcedRotation(): void
    {
        if ($this->static !== 'base' || !empty($this->ship->nonRotating) || $this->turn <= 0 || !isset($this->rows[1])) return;
        $step = (int)$this->rows[1]['value'];
        if ($step != -1 && $step != 1) return;
        foreach ($this->rows as $row) {
            if ($row['turn'] == $this->turn && ($row['type'] === 'rotateLeft' || $row['type'] === 'rotateRight')) return; //alreadyDone
        }
        $last = $this->rows[count($this->rows) - 1];
        $facing = Mathlib::addToHexFacing($last['facing'], $step);
        $row = $this->newRow(($step == -1) ? 'rotateLeft' : 'rotateRight', $last['q'], $last['r'], $last['speed'], $facing, $facing, array(null, null, null, null, null), 0);
        $row['forced'] = true;
        $row['commit'] = true;
        $this->rows[] = $row;
    }

    /* doForcedExtendedTurnCancel (stage T5f-5) - what the page does when the ship becomes active, after doForcedPivot: an
       extended turn owed from last turn that can no longer be completed is cancelled, with no pop-up (D5) - a FORCED, committed
       extendTurnCancel row whose value says why ('engineShorted', 'thrust', 'thrusters'). Not an order: actions() leaves it out. */
    private function forcedExtendedCancel(): void
    {
        if (!$this->isExtendedOutstanding()) return;
        $reason = $this->extendedCancelReason();
        if ($reason === null) return;
        $last = $this->rows[count($this->rows) - 1];
        $row = $this->newRow('extendTurnCancel', $last['q'], $last['r'], $last['speed'], $last['heading'], $last['facing'], array(null, null, null, null, null), $reason);
        $row['forced'] = true;
        $row['commit'] = true;
        $this->rows[] = $row;
    }

    /* Stage T5f-5: enumerate() also tries BEGINNING an extended turn (Hard - plan 5.8: "extended turns, where possible"). Off by
       default; an extended turn owed from last turn is completed whatever this says - the page offers nothing else first. */
    public function allowExtendedTurns(bool $on = true): ShipMover
    {
        $this->extendedTurns = (bool)$on;
        return $this;
    }

    /* doForcedPivot - what the page does when the ship becomes active (MovementPhaseStrategy): a pivot carried over from
       last turn goes on a step, facing turned, no thrust, a FORCED row. It is posted with the rest (the server keeps a forced
       pivot - only a forced jink is dropped) and is not an order: actions() leaves it out. */
    private function forcedPivot(): void
    {
        $pivoting = $this->isPivoting();
        if ($pivoting === 'no') return;
        $name = ($pivoting === 'left') ? self::PIVOT_LEFT : self::PIVOT_RIGHT;
        foreach ($this->rows as $row) {
            if ($row['turn'] == $this->turn && $row['type'] === $name && $row['forced']) return; //alreadyDone
        }
        $last = $this->rows[count($this->rows) - 1];
        $row = $this->newRow($name, $last['q'], $last['r'], $last['speed'], $last['heading'],
            Mathlib::addToHexFacing($last['facing'], ($pivoting === 'left') ? -1 : 1), array(null, null, null, null, null), 0);
        $row['forced'] = true;
        $row['commit'] = true;
        $this->rows[] = $row;
    }

    /* Stage T6c: the vortex a JUMP_OUT would leave through - a unit of the board (the bot's own jump point, which MoveDecider
       finds), or null. The search never tries a jump-out; only a caller that names the vortex and asks for it gets one. */
    public function vortexForJumpOut(BaseShip $vortex): ShipMover
    {
        $this->vortex = $vortex;
        return $this;
    }

    /* Stage T5e: enumerate() also tries the pivot arrows / a roll from now on. Off by default - the search is otherwise
       unchanged. ShipDecider asks for them by level (the user's ruling: rare, advanced moves). */
    public function allowPivots(bool $on = true): ShipMover
    {
        $this->pivots = (bool)$on;
        return $this;
    }

    public function allowRolls(bool $on = true): ShipMover
    {
        $this->rolls = (bool)$on;
        return $this;
    }

    /* Let a thruster carry up to $points over its rating from now on (0 = never, the default), within
       the page's own ceiling of twice the rating. Returns the mover. */
    public function allowOverthrust($points): ShipMover
    {
        $this->overthrust = max(0, (int)$points);
        return $this;
    }

    /* TURN SHORTENING (user, 2026-11-19: "an important ability used by most players to increase their ability to
       manoeuvre"). From now on enumerate() also tries every turn of a SHIP with all the extra thrust it can take
       (SHORTEN_MAX - the page's own rule stops it at a delay of 1), so the search reaches the double turns only a
       shortened delay allows. Off by default: the T1b search is unchanged. A flight pays no extra for a turn. */
    public function allowShortening(int|float|bool $on = true): ShipMover
    {
        $this->shorten = (bool)$on;
        return $this;
    }

    /* What the plotted orders have put over the thrusters' ratings: thruster id => points over, for each
       thruster the orders took over its rating (or further over it - Engine Shorted's push may already
       be). Each such thruster rolls for a critical at the end of the turn, the excess added to the roll. */
    public function overthrust(): array
    {
        $over = array();
        foreach ($this->thrusters as $id => $thruster) {
            $now = $this->channeledEffective($id) - $thruster['output'];
            $before = max(0, $this->carried[$id] - $thruster['output']);
            if ($now > $before) $over[$id] = $now;
        }
        return $over;
    }

    /* The engine's thrust for the turn, the thrusters and what ails them, and whether the ship
       can manoeuvre at all - getRemainingEngineThrust (before the rows are taken off), isAdrift
       and isEngineDestroyed. */
    private function readSystems(): void
    {
        $ship = $this->ship;
        $turn = $this->turn;

        //A flight (getRemainingEngineThrust): its free thrust, nothing to destroy or set adrift.
        if ($this->flight) {
            $this->engineThrust = (int)$ship->freethrust;
            $this->engineDestroyed = false;
            $this->adrift = false;
            return;
        }
        $thrust = 0;
        $engines = 0;
        $enginesAlive = 0;
        $disabled = false;

        foreach ($ship->systems as $system) {
            if ($system->hasCritical('ShipDisabledOneTurn', $turn) || $system->hasCritical('ShipDisabled', $turn)) $disabled = true;

            if ($system instanceof Thruster) {
                $dead = $system->isDestroyed();
                $this->thrusters[(int)$system->id] = array(
                    'id' => (int)$system->id,
                    'direction' => (int)$system->direction,
                    'output' => $dead ? 0 : (int)$system->getOutput(),
                    'half' => (int)$system->hasCritical('HalfEfficiency', $turn),
                    'fti' => $system->hasCritical('FirstThrustIgnored', $turn) > 0,
                    'dead' => $dead
                );
            }

            if ($system instanceof Engine) $engines++;
            if ($system->isDestroyed()) continue;

            if ($system instanceof Engine) {
                $enginesAlive++;
                if (!$system->isOfflineOnTurn($turn)) {
                    //systems.js getOutput: rating + criticals + boost, less a one-turn drain
                    $own = (int)$system->getOutput();
                    /* A Trek impulse drive's and a Shadow BioDrive's getOutput() is exactly the figure the page is SENT (its rating
                       plus its nacelles' / its bio-thrusters' sum) - the page then adds the drive's OWN criticals and takes the
                       one-turn drain off itself (Engine::stripForJson publishes it). Without this a damaged drive read high. */
                    if ($system instanceof TrekImpulseDrive || $system instanceof BioDrive) $own += (int)$system->outputMod - (int)$system->sumCriticalParam('EdfThrustDrain');
                    if ($own > 0 || self::boostOf($system, $turn) > 0) {
                        $thrust += max(0, $own + self::boostOf($system, $turn));
                        $this->engineBoost += max(0, min(self::boostOf($system, $turn), $own + self::boostOf($system, $turn)));
                    }
                }
            }

            $thrust -= (int)$system->hasCritical('swtargetheld', $turn); //held by a tractor beam

            //A weapon boosted with thrust takes it from the engine.
            if (!empty($system->thrustBoosted) && !$system->isOfflineOnTurn($turn)) {
                $boost = self::boostOf($system, $turn);
                if ($boost > 0) $thrust -= $boost * (int)self::readProtected($system, 'thrustPerBoost');
            }
        }

        $this->engineThrust = $thrust;
        $this->engineDestroyed = $engines > 0 ? ($enginesAlive == 0) : true;

        $cnc = $ship->getSystemByName('CnC');
        $this->adrift = $disabled || ($cnc && $cnc->isDestroyed());
    }

    private static function boostOf(ShipSystem $system, int $turn): int
    {
        $boost = 0;
        foreach ($system->power as $power) {
            if ($power->turn == $turn && $power->type == 2) $boost += (int)$power->amount;
        }
        return $boost;
    }

    private static function readProtected($object, string $property)
    {
        if (!property_exists($object, $property)) return 0;
        $reader = function () use ($property) { return $this->$property; };
        return $reader->call($object);
    }

    private static function rowFromOrder(MovementOrder $move): array
    {
        $position = Movement::toOffset($move->position);
        return array(
            'type' => $move->type,
            'q' => $position ? $position->q : 0,
            'r' => $position ? $position->r : 0,
            'speed' => (int)$move->speed,
            'heading' => (int)$move->heading,
            'facing' => (int)$move->facing,
            'preturn' => (bool)$move->preturn,
            'turn' => (int)$move->turn,
            'value' => $move->value,
            'requiredThrust' => is_array($move->requiredThrust) ? $move->requiredThrust : array(),
            'assignedThrust' => is_array($move->assignedThrust) ? $move->assignedThrust : array(),
            'forced' => !empty($move->forced),
            'commit' => true
        );
    }


    // =============================================================== what the caller asks

    //Every order that may be given next, and that this class can pay for within its own policy.
    public function options(): array
    {
        $options = array();
        foreach (array(self::ACCEL, self::DECEL, self::TURN_LEFT, self::TURN_RIGHT, self::SLIP_LEFT, self::SLIP_RIGHT, self::MOVE, self::JINK,
            self::PIVOT_LEFT, self::PIVOT_RIGHT, self::ROLL, self::EXTEND_LEFT, self::EXTEND_RIGHT, self::COMPLETE_EXTENDED, self::JUMP_OUT) as $action) {
            if ($this->can($action)) $options[] = $action;
        }
        return $options;
    }

    /* The orders a search tries from a mover, in order: options() less those it would throw away untried (stage T5f-5: each
       extended-turn begin it asked for was a whole payment worked out on every mover of every search, at every level) - no jink;
       pivots, rolls and begins only when allowed, and none of them in an aimed search. Stage T8: NOT asked whether each can be
       given - the search gives it on a copy and drops the copy when apply() refuses, which is exactly what can() did first, on a
       copy of its own (every legal order was worked out twice). */
    private function searchActions(bool $aimed = false): array
    {
        $actions = array();
        foreach (array(self::ACCEL, self::DECEL, self::TURN_LEFT, self::TURN_RIGHT, self::SLIP_LEFT, self::SLIP_RIGHT, self::MOVE,
            self::PIVOT_LEFT, self::PIVOT_RIGHT, self::ROLL, self::EXTEND_LEFT, self::EXTEND_RIGHT, self::COMPLETE_EXTENDED) as $action) {
            if (($action === self::PIVOT_LEFT || $action === self::PIVOT_RIGHT) && ($aimed || !$this->pivots)) continue;
            if ($action === self::ROLL && ($aimed || !$this->rolls)) continue;
            if (($action === self::EXTEND_LEFT || $action === self::EXTEND_RIGHT) && ($aimed || !$this->extendedTurns)) continue;
            $actions[] = $action;
        }
        return $actions;
    }

    public function isFlight(): bool
    {
        return $this->flight;
    }

    //A flight's jinking levels this turn (getJinking), and how many more it may add (canJink's limit) and pay for.
    public function jinking(): int
    {
        $levels = 0;
        foreach ($this->rows as $row) {
            if ($row['turn'] == $this->turn && $row['type'] === 'jink') $levels += (int)$row['value'];
        }
        return $levels;
    }

    public function jinkRoom(): int
    {
        if (!$this->flight || $this->jinkCost <= 0) return 0;
        return max(0, min($this->jinkLimit - $this->jinking(), intdiv(max(0, $this->remainingEngineThrust()), $this->jinkCost)));
    }

    //Add $levels jinking levels (as many as can be had). Returns how many were added.
    public function jinkLevels(int $levels): int
    {
        $added = 0;
        while ($added < $levels && $this->jink()) $added++;
        return $added;
    }

    //Can this order be given now, and paid for?
    public function can(string $action): bool
    {
        $trial = clone $this;
        return $trial->apply($action);
    }

    /* What the PAGE would offer at this point, whatever this class can pay for: the answers of
       canChangeSpeed (one answer, it does not look at the direction), canTurn, canSlip and
       canMove. The harness compares these with the real client. */
    public function clientOffers(): array
    {
        if ($this->static !== null) { //G3: a base offers nothing; an OSAT its turns (canTurn's OSAT branch)
            $turn = ($this->static === 'osat') && $this->canTurn();
            return array(self::ACCEL => false, self::DECEL => false, self::TURN_LEFT => $turn, self::TURN_RIGHT => $turn, self::SLIP_LEFT => false,
                self::SLIP_RIGHT => false, self::MOVE => false, self::PIVOT_LEFT => false, self::PIVOT_RIGHT => false, self::ROLL => false,
                self::EXTEND_LEFT => false, self::EXTEND_RIGHT => false, self::COMPLETE_EXTENDED => false, self::JUMP_OUT => false);
        }
        $speed = $this->canChangeSpeed();
        $offers = array(
            self::ACCEL => $speed,
            self::DECEL => $speed,
            self::TURN_LEFT => $this->canTurn(),
            self::TURN_RIGHT => $this->canTurn(),
            self::SLIP_LEFT => $this->canSlip(false),
            self::SLIP_RIGHT => $this->canSlip(true),
            self::MOVE => $this->canMove()
        );
        if ($this->flight) $offers[self::JINK] = $this->canJink(); //a ship's jinking is not plotted, so not compared
        if (!$this->flight) { //stage T5e: a flight's pivots are the Fire phase's (combat pivots) - not plotted, not compared
            $offers[self::PIVOT_LEFT] = $this->canPivot(false);
            $offers[self::PIVOT_RIGHT] = $this->canPivot(true);
            $offers[self::ROLL] = $this->canRoll();
            //stage T5f-5: qualifiesForExtendedTurn (the map icon, or the box on a turn's panel) and canCompleteExtendedTurn
            $offers[self::EXTEND_LEFT] = $this->qualifiesExtended(false);
            $offers[self::EXTEND_RIGHT] = $this->qualifiesExtended(true);
            $offers[self::COMPLETE_EXTENDED] = $this->canCompleteExtended();
        }
        //stage T6c: canJumpOut - for the vortex this mover was given (the harness gives the page the same board)
        $offers[self::JUMP_OUT] = $this->canJumpOut();
        return $offers;
    }

    /* Give one order. $extraThrust (turns only): thrust paid over the turn's cost to shorten its
       turn delay, one hex per point, never below a delay of 1; a point that cannot be placed is
       left out. Returns false, with nothing changed, when the order is not legal or not payable. */
    public function apply(string $action, int $extraThrust = 0): bool
    {
        //G3: a static unit takes no order but an OSAT's turn
        if ($this->static !== null && !($this->static === 'osat' && ($action === self::TURN_LEFT || $action === self::TURN_RIGHT))) return false;
        switch ($action) {
            case self::ACCEL: return $this->changeSpeed(true);
            case self::DECEL: return $this->changeSpeed(false);
            case self::TURN_LEFT: return $this->turn(false, (int)$extraThrust);
            case self::TURN_RIGHT: return $this->turn(true, (int)$extraThrust);
            case self::SLIP_LEFT: return $this->slip(false);
            case self::SLIP_RIGHT: return $this->slip(true);
            case self::MOVE: return $this->move();
            case self::JINK: return $this->jink();
            case self::PIVOT_LEFT: return $this->pivot(false);
            case self::PIVOT_RIGHT: return $this->pivot(true);
            case self::ROLL: return $this->roll();
            case self::EXTEND_LEFT: return $this->beginExtended(false);
            case self::EXTEND_RIGHT: return $this->beginExtended(true);
            case self::COMPLETE_EXTENDED: return $this->completeExtended((int)$extraThrust);
            case self::JUMP_OUT: return $this->jumpOut();
        }
        return false;
    }

    //Has the ship used all its movement? Only then may the turn's rows be submitted.
    public function isComplete(): bool
    {
        return $this->remainingMovement() == 0;
    }

    //Straight on for every hex that is left.
    public function finish(): bool
    {
        $guard = 0;
        while (!$this->isComplete() && $guard++ < 200) {
            if (!$this->move()) return false;
        }
        return $this->isComplete();
    }

    public function hexesLeft(): int|float
    {
        return max(0, $this->remainingMovement());
    }

    public function thrustLeft(): int
    {
        return $this->remainingEngineThrust();
    }

    /* The engine's thrust for a turn as next turn should have it: this turn's, without this turn's engine boost (stage T5f-5 - what an
       extended turn begun now must leave owed at most, or the page cancels it next turn for want of thrust). A judgement aid. */
    public function thrustNextTurn(): int
    {
        return max(0, $this->engineThrust - $this->engineBoost);
    }

    //How many more hexes the ship must travel before it may turn again (0 = it may turn now).
    public function turnDelay(): int|float
    {
        return $this->currentTurnDelay();
    }

    /* The fastest speed at which the ship could still pay for one turn out of a whole turn's thrust
       (canTurn's price: ceil(speed x turn cost), never under 1, plus the docked-LCV surcharge) - the
       speed beyond which it can only fly straight, brake or slip. A judgement aid for the deciders
       (stage T5: a ship that ends faster than this cannot come about at a map edge next turn), not a
       rule: the thrusters' own ratings are not asked. */
    public function fastestTurnable(bool $boosted = true): int
    {
        return $this->safeSpeed(1.0, $boosted);
    }

    /* The fastest speed at which one turn (canTurn's price, docked LCVs included) costs no more than $share of the
       ship's thrust for a turn - the user's "safe to manoeuvre" (2026-11-19: an Omega, thrust 8, at speed 7-8 is "a bit
       too fast"; at $share 0.75 its safe speed is 6). A judgement aid like fastestTurnable (= $share 1), not a rule.
       $boosted false: on the thrust without this turn's engine boost (stage T5f-4) - a speed built up on a boost has to be
       handled next turn without it. */
    public function safeSpeed(int|float $share, bool $boosted = true): int
    {
        $budget = max(0, $this->engineThrust - ($boosted ? 0 : $this->engineBoost)) * $share;
        for ($speed = 30; $speed > 0; $speed--) {
            if (max(1, (int)ceil($speed * $this->turnCostRate)) + $this->lcvSurcharge <= $budget + 1e-9) return $speed;
        }
        return 0;
    }

    /* The fastest speed at which one turn, EITHER way, stays within the thrusters' ratings: turnRequirement's split - half the cost through
       the side that pushes the turn, half through the main thrusters, the odd point through any - each thruster carrying no more than its
       rating, after a Half Efficiency or First Thrust Ignored critical, and nothing through a destroyed one (2026-11-29, the engagement
       speed - ShipDecider). At speed 0 a turn is one point through any thruster. A judgement aid like safeSpeed, not a rule: overthrust is
       the deciders' to price. A flight has no thrusters - its fastestTurnable. */
    public function fastestWithinRatings(): int
    {
        if ($this->flight) return $this->fastestTurnable();
        $main = $this->ratedCapacity($this->directionRequired(self::DIR_MAIN, false, true));
        $port = $this->ratedCapacity($this->directionRequired(self::DIR_PORT, false, true));
        $stbd = $this->ratedCapacity($this->directionRequired(self::DIR_STBD, false, true));
        $all = 0;
        foreach ($this->thrusters as $thruster) $all += $this->thrusterCapacity($thruster);
        for ($speed = 30; $speed > 0; $speed--) {
            $cost = (int)ceil($speed * $this->turnCostRate) + $this->lcvSurcharge;
            $half = intdiv($cost, 2);
            if ($half <= min($port, $stbd) && $half <= $main && $cost <= $all) return $speed;
        }
        return 0;
    }

    /* How many points of speed $share of a turn's thrust takes off - on the thrust without this turn's engine boost unless $boosted, and
       (a ship) within the ratings of the thrusters a deceleration goes through (canChangeSpeed's direction: its whole cost through them).
       A judgement aid (the engagement ceiling's braking allowance - ShipDecider, FlightDecider). */
    public function brakePerTurn(int|float $share, bool $boosted = false): int
    {
        $thrust = max(0, $this->engineThrust - ($boosted ? 0 : $this->engineBoost)) * $share;
        if (!$this->flight) $thrust = min($thrust, $this->ratedCapacity($this->directionRequired(self::DIR_RETRO, true, false)));
        if ($this->accelCost <= 0) return 30;
        return (int)floor($thrust / $this->accelCost + 1e-9);
    }

    //What the thrusters facing $direction can carry within their ratings this turn (thrusterCapacity summed).
    private function ratedCapacity(int $direction): int
    {
        $total = 0;
        foreach ($this->thrusters as $thruster) {
            if ($thruster['direction'] === (int)$direction) $total += $this->thrusterCapacity($thruster);
        }
        return $total;
    }

    //One thruster's thrust within its rating: channeledEffective of its whole rating (a First Thrust Ignored point lost, Half Efficiency halving).
    private function thrusterCapacity(array $thruster): int
    {
        if ($thruster['dead']) return 0;
        return (int)ceil(max(0, $thruster['output'] - ($thruster['fti'] ? 1 : 0)) / ($thruster['half'] + 1));
    }

    /* Where the plotted orders leave the ship - and (stage T5e) whether it is still pivoting ('no', 'left', 'right') or
       rolling at the end of its move: a pivot or roll left running goes on next turn by itself, so it is part of the end.
       Stage T5f-5: 'extending' - an extended turn begun this turn ('no', 'left', 'right'), completed first thing next turn. */
    public function state(): array
    {
        $last = $this->rows[count($this->rows) - 1];
        $begin = $this->extendedStart();
        return array(
            'position' => new OffsetCoordinate($last['q'], $last['r']),
            'heading' => $last['heading'],
            'facing' => $last['facing'],
            'speed' => $last['speed'],
            'pivoting' => $this->isPivoting(),
            'rolling' => $this->isRolling(),
            'extending' => ($begin === null) ? 'no' : (($begin['type'] === self::EXTEND_RIGHT) ? 'right' : 'left')
        );
    }

    //The hexes entered by the plotted orders, in order (the starting hex is not listed).
    public function path(): array
    {
        $hexes = array();
        for ($i = $this->loadedCount; $i < count($this->rows); $i++) {
            $type = $this->rows[$i]['type'];
            if ($type === 'move' || $type === 'slipleft' || $type === 'slipright') $hexes[] = new OffsetCoordinate($this->rows[$i]['q'], $this->rows[$i]['r']);
        }
        return $hexes;
    }

    /* The orders given so far, in the words apply() takes. The page's forced pivot is not an order (forcedPivot) - and a
       pivot ARROW is named by the arrow clicked, which is the opposite of the row's type when it stopped a pivot. */
    public function actions(): array
    {
        $actions = array();
        for ($i = $this->loadedCount; $i < count($this->rows); $i++) {
            $row = $this->rows[$i];
            if ($row['forced']) continue;
            if ($row['type'] === 'speedchange') $actions[] = $row['accel'] ? self::ACCEL : self::DECEL;
            else if (isset($row['arrow'])) $actions[] = $row['arrow'];
            else $actions[] = $row['type'];
        }
        return $actions;
    }

    /* The extra thrust each of those orders was given - apply()'s second argument, as the points actually placed: a
       turn's shortening, 0 for anything else. apply($actions[$i], $extras[$i]) in turn plots the same rows again. */
    public function extras(): array
    {
        $extras = array();
        for ($i = $this->loadedCount; $i < count($this->rows); $i++) {
            if ($this->rows[$i]['forced']) continue; //not an order (actions())
            $extras[] = isset($this->rows[$i]['extra']) ? (int)$this->rows[$i]['extra'] : 0;
        }
        return $extras;
    }

    /* The plan again with its LAST turn shortened by whatever thrust is spare within the thrusters' ratings (the user's
       ruling, 2026-11-19: "shortening turn delay is always useful (since any delay carries over to next turn as well) if
       you have the spare thrust on that turn, and you won't exceed thruster ratings"). All the thrust the turn can take
       first; when an order after it (a sideslip) can then no longer be paid, a point less, and so on - the spare thrust
       goes into the delay and nothing the plan needs is taken from it. Asked of the mover the plan was found from.
       Returns the mover with the plan plotted that way, or null when there is nothing to gain (no turn, no delay left at
       the end, no thrust to spare). The end state is the plan's own. */
    public function shortened(array $plan): ?ShipMover
    {
        if ($this->flight || empty($plan['actions']) || (int)$plan['turnDelay'] <= 0) return null;
        $last = null;
        foreach ($plan['actions'] as $i => $action) {
            //(an owed extended turn's completion is a turn too, and may be shortened - EXTENDED_TURNS_PLAN.md R5)
            if ($action === self::TURN_LEFT || $action === self::TURN_RIGHT || $action === self::COMPLETE_EXTENDED) $last = $i;
        }
        if ($last === null) return null;

        $extras = isset($plan['extras']) ? $plan['extras'] : array_fill(0, count($plan['actions']), 0);
        $already = (int)$extras[$last];
        for ($extra = self::SHORTEN_MAX; $extra > $already; ) {
            $try = $extras;
            $try[$last] = $extra;
            $mover = clone $this;
            $mover->overthrust = 0;
            $placed = null;
            $paid = true;
            foreach ($plan['actions'] as $i => $action) {
                if (!$mover->apply($action, $try[$i])) {
                    $paid = false;
                    break;
                }
                if ($i == $last) $placed = $mover->lastExtra();
            }
            if ($paid) {
                if (!$mover->isComplete() || $mover->turnDelay() >= (int)$plan['turnDelay']) return null;
                $state = $mover->state();
                if (!$state['position']->equals($plan['position']) || $state['heading'] != $plan['heading'] || $state['facing'] != $plan['facing'] || $state['speed'] != $plan['speed']) return null;
                return $mover;
            }
            if ($placed === null) return null; //an order before the turn failed: cannot happen, the plan was found this way
            $extra = min($extra, $placed) - 1;
        }
        return null;
    }

    /* For the harness: the plotted rows as this class holds them, each paid row with the thrusters
       it was paid through in the order the points were placed ('clicks'). */
    public function plotted(): array
    {
        return array_slice($this->rows, $this->loadedCount);
    }

    /* This turn's rows as a browser posts them (AIOrderBuilder::move), thrust included. A paid
       row's assignedThrust is a list indexed by thruster id with nulls between, which is what a
       JavaScript array keyed by id becomes on the way to the server. */
    public function rows(): array
    {
        $out = array();
        for ($i = $this->loadedCount; $i < count($this->rows); $i++) {
            $row = $this->rows[$i];
            $entry = AIOrderBuilder::move($row['type'], new OffsetCoordinate($row['q'], $row['r']), $row['speed'], $row['heading'], $row['facing'],
                $this->turn, $this->atInitiative, $row['value']);
            $entry['requiredThrust'] = $row['requiredThrust'];
            $entry['forced'] = !empty($row['forced']); //the page's forced pivot (forcedPivot) is posted as the page posts it

            $assigned = array();
            if (count($row['assignedThrust']) > 0) {
                $top = max(array_keys($row['assignedThrust']));
                for ($id = 0; $id <= $top; $id++) $assigned[] = isset($row['assignedThrust'][$id]) ? (int)$row['assignedThrust'][$id] : null;
            }
            $entry['assignedThrust'] = $assigned;
            if (!empty($row['osatTurn'])) { //G3: as the page posts an OSAT's turn (doNormalTurn)
                $entry['requiredThrust'] = 0;
                $entry['assignedThrust'] = array(null);
            }
            $out[] = $entry;
        }
        return $out;
    }

    /* Every distinct place the ship can end this turn, each with one way of getting there: the
       candidates MoveDecider scores (stage T5). A plan is array('actions', 'extras' - see extras(),
       'rows', 'path', 'position', 'heading', 'facing', 'speed', 'thrustLeft', 'turnDelay' - left at
       the end, 'overthrust' - see overthrust(); always empty unless allowOverthrust() was given).

       Bounded: at most $limit plans, PLAINEST FIRST. "Straight on" is always the first; then every
       plan with one manoeuvre (a turn, a slip or a speed change, at each point of the path), then
       two, and so on - and among movers with the same number of manoeuvres, the one nearest the
       end of its move, so plans are finished rather than widened. (Working on the fewest hexes
       left alone filled the quota with slowed-down ships before a single turn at cruising speed
       was tried.) With allowShortening(), each turn is tried a second time with all the extra
       thrust it can take (stage T5c): a plan records it ('extras'). Two plans that end alike
       keep the one with less turn delay left among the plainest.

       $deadline (stage T5f-8): an AIConfig::cpuSeconds() time the search stops at, with what it has
       found - the plainest plans, straight on always among them - and $searchCut set. */
    public static function plans(BaseShip $ship, TacGamedata $gamedata, $limit = 400)
    {
        $start = self::forShip($ship, $gamedata);
        return $start === null ? array() : $start->enumerate($limit);
    }

    //Set by the last enumerate(): its $deadline stopped it before the search was done.
    public bool $searchCut = false;

    /* $seeds (stage T8): pass an array and it collects, as array(mover, order), every order the page offers a mover of the search
       that apply() could not PAY within this mover's overthrust allowance - what enumerateOverthrust() starts from. */
    public function enumerate(int $limit = 400, int|float|null $deadline = null, ?array &$seeds = null): array
    {
        $plans = array();
        $seen = array();
        $serial = 0;
        $this->searchCut = false;

        $straight = clone $this;
        if ($straight->finish()) self::keepPlan($plans, $straight);

        $queue = new SplPriorityQueue();
        $queue->insert($this, array(0, -$this->hexesLeft(), 0));
        $this->search($queue, $plans, $seen, $serial, $limit, $deadline, $seeds);

        return array_values($plans);
    }

    /* Stage T8 - THE OVERTHRUST SEARCH (stage T5b's end states only an overthrust reaches), from where the search within the ratings
       found an order it could not pay: each of $seeds (enumerate()'s) given again with up to $points over a rating, and the movers
       that makes searched on as enumerate() searches, the allowance theirs. Until T8 a whole second enumerate() with the allowance
       did this - and spent most of its time finding again every plan the first one had (the within-ratings orders are paid the same
       way whatever the allowance: clickBest takes a thruster over its rating only when none within its own can take the point),
       which was half the search for 2-35 end states more. Plans as enumerate()'s, at most $limit; $searchCut as enumerate() sets it. */
    public function enumerateOverthrust(array $seeds, int $points, int $limit = 400, int|float|null $deadline = null): array
    {
        $plans = array();
        $seen = array();
        $serial = 0;
        $this->searchCut = false;

        $queue = new SplPriorityQueue();
        foreach ($seeds as $seed) {
            $from = clone $seed[0];
            $from->overthrust = max(0, (int)$points);
            //only a child the allowance really pays over a rating: one that does not is a mover the first search has had already
            //(an extended turn's begin paid no further), and its whole subtree would be searched a second time
            $from->children($seed[1], $queue, $seen, $serial, true);
        }
        $none = null;
        $this->search($queue, $plans, $seen, $serial, $limit, $deadline, $none);

        return array_values($plans);
    }

    //The plainest-first search of enumerate() and enumerateOverthrust(): $queue's movers, and every mover they lead to, until done.
    private function search(SplPriorityQueue $queue, array &$plans, array &$seen, &$serial, int $limit, int|float|null $deadline, ?array &$seeds): void
    {
        $expanded = 0;
        while (!$queue->isEmpty() && count($plans) < $limit && $expanded < $limit * 12) {
            if ($deadline !== null && ($expanded % 16) == 0 && AIConfig::cpuSeconds() > $deadline) {
                $this->searchCut = true;
                break;
            }
            $mover = $queue->extract();
            $expanded++;

            //A turn may still be ordered once the last hex is entered, so a complete mover is a plan AND is expanded.
            if ($mover->isComplete()) self::keepPlan($plans, $mover);

            //(no jink - no hex changes with it: the caller adds levels to the plan it picks; pivots, rolls, begins only when allowed)
            foreach ($mover->searchActions() as $action) {
                $given = $mover->children($action, $queue, $seen, $serial);
                if ($seeds === null) continue;
                /* A seed: an order the ratings could not pay - or an extended turn's BEGIN, which is paid as far as it can be (D2): an
                   allowance pays it further, and leaves less owed next turn (a begin whose remainder next turn's engine could not pay
                   may be one it can - ShipDecider's payable test). */
                if ($given ? ($action === self::EXTEND_LEFT || $action === self::EXTEND_RIGHT) : $mover->unpaid($action)) $seeds[] = array($mover, $action);
            }
        }
    }

    /* $action given to copies of this mover - and a ship's turn, with shortening allowed, once more with all the extra thrust it can
       take - each new mover queued (plainest first). False when apply() refuses the order: then it is not tried at all, shortened or
       not (stage T8: what asking can() first did, on a copy of its own). */
    private function children(string $action, SplPriorityQueue $queue, array &$seen, &$serial, bool $overOnly = false): bool
    {
        $plain = clone $this;
        if (!$plain->apply($action, 0)) return false;
        $shortenable = $this->shorten && !$this->flight && ($action === self::TURN_LEFT || $action === self::TURN_RIGHT || $action === self::COMPLETE_EXTENDED);
        foreach ($shortenable ? array(0, self::SHORTEN_MAX) : array(0) as $extra) {
            if ($extra == 0) {
                $next = $plain;
            } else {
                $next = clone $this;
                if (!$next->apply($action, $extra)) continue;
                if ($next->lastExtra() == 0) continue; //no point could be placed: the plain turn is this one
            }
            if ($overOnly && count($next->overthrust()) == 0) continue; //(enumerateOverthrust's seeds: see there)

            $key = $next->searchKey();
            if (isset($seen[$key])) continue;
            $seen[$key] = true;
            $queue->insert($next, array(-$next->manoeuvres(), -$next->hexesLeft(), -(++$serial)));
        }
        return true;
    }

    /* Stage T8: apply() refused $action although the page offers it - so the THRUST is what it could not place (each order's gate
       below is the one apply() asks first; past it only the payment can fail). What an overthrust allowance may yet pay. A plain
       step never needs thrust, and an owed extended turn is already paid over the ratings when it must be (completeExtended). */
    private function unpaid(string $action): bool
    {
        if ($this->flight) return false; //one pool of thrust, no thrusters to take over a rating
        switch ($action) {
            case self::ACCEL: return $this->canChangeSpeed() && !$this->speedClickWouldUndo(true);
            case self::DECEL: return $this->canChangeSpeed() && !$this->speedClickWouldUndo(false);
            case self::TURN_LEFT: case self::TURN_RIGHT: return $this->canTurn();
            case self::SLIP_LEFT: return $this->canSlip(false);
            case self::SLIP_RIGHT: return $this->canSlip(true);
            case self::PIVOT_LEFT: return $this->canPivot(false);
            case self::PIVOT_RIGHT: return $this->canPivot(true);
            case self::ROLL: return $this->canRoll();
            case self::EXTEND_LEFT: return $this->qualifiesExtended(false);
            case self::EXTEND_RIGHT: return $this->qualifiesExtended(true);
        }
        return false;
    }

    /* Stage T5f-2 - plans that END on chosen hexes (the user's note on game 4774: fighters should "find hexes where there is
       little or no light weapon coverage from the enemy and try to position themselves there"). enumerate() finds the plainest
       plans first, which for a fast flight is a cone: 133 of the ~550 hexes a speed-9 Aurora can end in. This is the same
       search AIMED - best first by how well the hexes left fit the nearest goal (none wasted, none short), then by how far the
       heading is off the goal, then by manoeuvres. Every step is still apply()'s, so every plan is one the page accepts
       (tests/ai/shipMoverHarness.php replays them through movement.js). No jinking, pivot or roll is tried. $goals: "q,r" =>
       the facing the plan must end with, or true for any (a flight's guns bear where it points, and a slip or a speed change
       is cheaper than a turn, so left to itself the search keeps the heading it starts with). Returns up to $limit plans
       ending on a goal - one per end state, as enumerate()'s - from at most $limit x GOAL_EXPANSIONS movers looked at.
       G4c (plan 10.10 - jumping a moved enemy flight): a goal may also be array('facing' => the facing or true, 'from' => an
       OffsetCoordinate) - the plan must ENTER the hex from that neighbour (two units in one hex take their bearings from the hex
       the later mover came in from). Left to the facing alone, the search flew in head on and turned about inside the hex. */
    const GOAL_EXPANSIONS = 40;

    public function enumerateToward(array $goals, int $limit = 4): array
    {
        $plans = array();
        $targets = array();
        $entries = array(); //"q,r" of each goal hex that names the hex to enter it from
        foreach ($goals as $key => $goal) {
            $parts = explode(',', (string)$key);
            if (count($parts) != 2) continue;
            $facing = is_array($goal) ? $goal['facing'] : $goal;
            $from = (is_array($goal) && isset($goal['from'])) ? $goal['from'] : null;
            $targets[] = array(new OffsetCoordinate((int)$parts[0], (int)$parts[1]), ($facing === true) ? null : (int)$facing, $from);
            if ($from !== null) $entries[(int)$parts[0] . ',' . (int)$parts[1]] = true;
        }
        if (count($targets) == 0 || $limit <= 0) return $plans;

        $seen = array();
        $expanded = 0;
        $serial = 0;
        $queue = new SplPriorityQueue();
        $queue->insert($this, array(-$this->goalGap($targets), 0, 0));

        while (!$queue->isEmpty() && count($plans) < $limit && $expanded < $limit * self::GOAL_EXPANSIONS) {
            $mover = $queue->extract();
            $expanded++;

            if ($mover->isComplete() && $mover->meetsGoal($targets)) self::keepPlan($plans, $mover);

            //(no jink, pivot, roll or begin in an aimed search; an owed completion is still made - nothing else is offered first)
            foreach ($mover->searchActions(true) as $action) {
                $next = clone $mover;
                if (!$next->apply($action)) continue;
                $key = $next->searchKey();
                //(G4c: in a goal hex that names its way in, two movers alike but for the hex they came in from are not one)
                if (count($entries) > 0) {
                    $last = $next->rows[count($next->rows) - 1];
                    if (isset($entries[(int)$last['q'] . ',' . (int)$last['r']])) {
                        $in = $next->enteredHex();
                        $key .= '|' . ($in === null ? '' : $in->q . ',' . $in->r);
                    }
                }
                if (isset($seen[$key])) continue;
                $seen[$key] = true;
                $gap = $next->goalGap($targets);
                if ($gap === null) continue; //no goal within what the hexes left, and the speed the thrust could add, can cover
                $queue->insert($next, array(-$gap, -$next->manoeuvres(), -(++$serial)));
            }
        }

        return array_values($plans);
    }

    //enumerateToward(): does this (complete) mover end on one of $targets - its hex, its facing, and the hex it came in from where named?
    private function meetsGoal(array $targets): bool
    {
        $last = $this->rows[count($this->rows) - 1];
        foreach ($targets as $target) {
            list($hex, $facing, $from) = $target;
            if ((int)$hex->q !== (int)$last['q'] || (int)$hex->r !== (int)$last['r']) continue;
            if ($facing !== null && $facing !== (int)$last['facing']) continue;
            if ($from !== null) {
                $in = $this->enteredHex();
                if ($in === null || (int)$in->q !== (int)$from->q || (int)$in->r !== (int)$from->r) continue;
            }
            return true;
        }
        return false;
    }

    //G4c: the hex the last hex entered this turn was entered from (where the unit stood before that move or slip) - null before any.
    private function enteredHex(): ?OffsetCoordinate
    {
        for ($i = count($this->rows) - 1; $i >= $this->loadedCount && $i > 0; $i--) {
            $type = $this->rows[$i]['type'];
            if ($type === 'move' || $type === 'slipleft' || $type === 'slipright') return new OffsetCoordinate($this->rows[$i - 1]['q'], $this->rows[$i - 1]['r']);
        }
        return null;
    }

    /* How badly a mover fits the nearest of $targets (array(hex, facing or null, the hex to enter from or null)), for
       enumerateToward(): 10 for each hex it would have to waste (its hexes left beyond the distance) or add (short of it - only
       as far as its thrust could buy the speed), 1 for each 60 degrees its heading is off the goal, and 1 for each 60 degrees
       between its heading and the facing the goal asks for. A goal with a way in (G4c) is aimed at through that neighbour: the
       neighbour with a hex left to step in - and, once in the goal hex the right way, as reached. Null when no goal is within reach. */
    private function goalGap(array $targets): int|float|null
    {
        $last = $this->rows[count($this->rows) - 1];
        $here = new OffsetCoordinate($last['q'], $last['r']);
        $left = $this->remainingMovement();
        $more = ($this->accelCost > 0) ? (int)floor(max(0, $this->remainingEngineThrust()) / $this->accelCost) : 0;
        $from = Mathlib::hexCoToPixel($here);

        $best = null;
        foreach ($targets as $target) {
            list($hex, $facing, $way) = $target;
            $step = 0; //hexes needed beyond the aim: the step in from the neighbour
            if ($way !== null) {
                $in = $here->equals($hex) ? $this->enteredHex() : null;
                if ($in === null || (int)$in->q !== (int)$way->q || (int)$in->r !== (int)$way->r) {
                    $hex = $way; //not in yet (or in the wrong way): aim at the neighbour, a hex to spare
                    $step = 1;
                }
            }
            $distance = $here->distanceTo($hex);
            if ($distance + $step > $left + $more) continue;
            $fit = 10 * abs($left - $step - $distance);
            if ($distance > 0) {
                $bearing = Mathlib::addToDirection(Mathlib::getCompassHeadingOfPoint($from, Mathlib::hexCoToPixel($hex)), -60 * (int)$last['heading']);
                $fit += (int)round(min($bearing, 360 - $bearing) / 60);
            }
            if ($facing !== null) {
                $steps = (($facing - (int)$last['heading']) % 6 + 6) % 6;
                $fit += min($steps, 6 - $steps);
            }
            if ($best === null || $fit < $best) $best = $fit;
        }
        return $best;
    }

    //Orders plotted so far that are not a plain step forward (the page's forced pivot is no order).
    private function manoeuvres(): int
    {
        $count = 0;
        for ($i = $this->loadedCount; $i < count($this->rows); $i++) {
            if ($this->rows[$i]['type'] !== 'move' && !$this->rows[$i]['forced']) $count++;
        }
        return $count;
    }

    /* One plan per end state: the first found, which is the one with fewest orders among those tried - or, among
       as few orders, the one that leaves less turn delay to start next turn with. */
    private static function keepPlan(array &$plans, ShipMover $mover): void
    {
        $state = $mover->state();
        $key = $state['position']->q . ',' . $state['position']->r . ',' . $state['heading'] . ',' . $state['facing'] . ',' . $state['speed']
            . ',' . $state['pivoting'] . ',' . (int)$state['rolling'] . ',' . $state['extending'];
        $actions = $mover->actions();
        if (isset($plans[$key])) {
            $kept = $plans[$key];
            if (count($kept['actions']) != count($actions) || $kept['turnDelay'] <= $mover->turnDelay()) return;
        }

        $plans[$key] = $mover->plan();
    }

    //The plotted orders as a plan, in the shape enumerate() returns them (a complete mover's).
    public function plan(): array
    {
        return array_merge($this->state(), array(
            'actions' => $this->actions(), 'extras' => $this->extras(), 'rows' => $this->rows(), 'path' => $this->path(),
            'thrustLeft' => $this->thrustLeft(), 'turnDelay' => $this->turnDelay(), 'overthrust' => $this->overthrust(),
            'extendedPayable' => $this->extendedPayableNextTurn()
        ));
    }

    /* Stage T9 (the Hard extended-turn loop found at M8 - self-play 6149: an Omega with two thrusters lost began a left extended turn every
       turn from 10 to 35 and cancelled it for 'thrusters' the next, its facing stuck). Would the extended turn these orders BEGIN be
       completed first thing next turn - or would the page cancel it? The page's own test at activation (forcedExtendedCancel ->
       extendedCancelReason: the engine shorted since, then the owed remainder put on the thrusters that must pay each role - the side role
       on the side the turn needs - and paid greedily within the page's ceiling, criticals included, then the engine's total), asked of a
       copy of this mover moved on to next turn: no thrust spent yet, the engine without this turn's boost (thrustNextTurn), the thrusters as
       they stand. Until then ShipDecider compared the remainder with the engine's TOTAL alone, which a lost side thruster never fails.
       2026-11-26 (the loop seen again in self-play 6321 - a ROLLED HyperionPatrol, its starboard thruster lost, began a right extended turn
       every turn from 13 to 48): the copy had NO rows of next turn, so isRolled() (non-agile: an isRolled row of the turn) read a rolled ship
       as unrolled and put the side role on the live side - and next turn's forced pivot was not played. Now the copy starts next turn as
       the real one does: the start rows the server writes when the turn advances (Movement::setPreturnMovementStatusForShip: isPivoting*,
       isRolling - which flips rolled - and isRolled, from this turn's end), then the page's activation in the constructor's order -
       doForcedPivot before the cancel test (levelsHarness J3). A judgement aid still: criticals taken in this turn's Fire phase cannot be
       foreseen. True when no extended turn is begun. */
    public function extendedPayableNextTurn(): bool
    {
        if ($this->flight || $this->extendedStart() === null) return true;
        return $this->nextTurnMover()->extendedCancelReason() === null;
    }

    /* A copy of this mover moved on to NEXT turn, as the ship will start it once these orders are its turn: no thrust spent yet, the
       engine without this turn's boost (thrustNextTurn), the thrusters as they stand; the start rows the server writes when the turn
       advances (Movement::setPreturnMovementStatusForShip: isPivoting*, isRolling - which flips rolled - and isRolled, from this turn's
       end), then the page's forced pivot. Split out of extendedPayableNextTurn (its cancel test asks it) for G1 (2026-11-27): Hard's
       accelerator timing forecasts an enemy's NEXT move from it (forNextTurn). */
    public function nextTurnMover(): ShipMover
    {
        $pivoting = $this->isPivoting();
        $rolling = $this->isRolling();
        $rolled = $this->isRolled();
        $last = $this->rows[count($this->rows) - 1];

        $next = clone $this;
        $next->turn = $this->turn + 1;
        $next->turnStart = count($next->rows);
        $next->engineThrust = $this->thrustNextTurn();
        $next->engineBoost = 0;
        $next->owedMemo = false;
        foreach (array_keys($next->carried) as $id) $next->carried[$id] = 0;

        $start = array();
        if ($pivoting !== 'no') $start[] = ($pivoting === 'left') ? 'isPivotingLeft' : 'isPivotingRight';
        if ($rolling) { $start[] = 'isRolling'; $rolled = !$rolled; }
        if ($rolled) $start[] = 'isRolled';
        foreach ($start as $type) {
            $row = $next->newRow($type, $last['q'], $last['r'], $last['speed'], $last['heading'], $last['facing'], array(0, 0, 0, 0, 0), 0);
            $row['preturn'] = true;
            $row['commit'] = true;
            $next->rows[] = $row;
        }
        $next->forcedPivot();
        return $next;
    }

    /* G1 (2026-11-27): the mover for $ship's NEXT turn, from the game as loaded after it has moved this turn (the Fire phase) - the
       page's activation played on it (the forced pivot, then an owed extended turn it can no longer complete cancelled). Null for a
       unit ShipMover never plots (unsupportedHullReason), or one riding another (a host moves since M1/M14 Task 7, its riders with it),
       destroyed or off the board. A forecast's tool, never a plan to submit: no row of it is ever posted. */
    public static function forNextTurn(BaseShip $ship, TacGamedata $gamedata): ?ShipMover
    {
        if (self::unsupportedHullReason($ship) !== null || !empty($ship->attached)) return null;
        if ($ship->isDestroyed() || !$ship->getLastMovement()) return null;
        $mover = new ShipMover($ship, $gamedata->turn, AIOrderBuilder::initiativeOrder($ship, $gamedata), self::riders($ship, $gamedata));
        $next = $mover->nextTurnMover();
        $next->forcedExtendedCancel();
        return $next;
    }

    /* Could the ship pay for a turn to that side NEXT turn, at $speed, from the attitude the plotted orders leave it in -
       its thrusters fresh, within their ratings, the engine's thrust as this turn's (stage T5e: the side thrusters a roll
       swaps). Next turn the ship is rolled if it is now and is not rolling at the end of this turn, or the other way round;
       a roll left running must be stopped first, which takes its cost. A judgement aid, not a rule. */
    public function turnPayableNextTurn(bool $right, int $speed): bool
    {
        if ($this->flight) return true;
        $rolled = ($this->isRolled() !== $this->isRolling());
        $last = $this->lastCommitted();
        $backwards = !($last['facing'] == $last['heading'] || Mathlib::addToHexFacing($last['facing'], 1) == $last['heading']
            || Mathlib::addToHexFacing($last['facing'], -1) == $last['heading']);

        $cost = max(1, (int)ceil($speed * $this->turnCostRate)) + $this->lcvSurcharge;
        $stop = $this->isRolling() ? $this->rollCost : 0;
        if ($this->engineThrust < $cost + $stop) return false;
        if ($speed == 0) return true; //one point, through any thruster

        $side = $right ? self::DIR_PORT : self::DIR_STBD; //a turn to starboard is pushed by the port thrusters
        if ($rolled) $side = ($side == self::DIR_PORT) ? self::DIR_STBD : self::DIR_PORT;
        $rear = self::DIR_MAIN;
        if ($backwards) {
            $side = ($side == self::DIR_PORT) ? self::DIR_STBD : self::DIR_PORT;
            $rear = self::DIR_RETRO;
        }
        $capacity = array(0, 0, 0, 0, 0);
        foreach ($this->thrusters as $thruster) {
            if (!$thruster['dead']) $capacity[$thruster['direction']] += $thruster['output'];
        }
        return $capacity[$side] >= intdiv($cost, 2) && $capacity[$rear] >= intdiv($cost, 2);
    }

    //The extra thrust the last order was given (see extras()).
    private function lastExtra(): int
    {
        $row = $this->rows[count($this->rows) - 1];
        return isset($row['extra']) ? (int)$row['extra'] : 0;
    }

    //Two movers with the same key have the same future.
    private function searchKey(): string
    {
        $last = $this->rows[count($this->rows) - 1];
        $slip = '';
        $speedChanges = 0;
        for ($i = $this->loadedCount; $i < count($this->rows); $i++) {
            $type = $this->rows[$i]['type'];
            if ($type === 'slipleft' || $type === 'slipright') $slip = $type . ($i == count($this->rows) - 1 ? '!' : '');
            if ($type === 'speedchange') $speedChanges++;
        }
        //each thruster's channeledReal($id, false), in thruster order - summed in one pass over this turn's rows (stage T8: was a pass a thruster)
        $channeled = array();
        foreach ($this->thrusters as $id => $thruster) $channeled[$id] = 0;
        for ($i = $this->turnStart, $n = count($this->rows); $i < $n; $i++) {
            $row = $this->rows[$i];
            if ($row['turn'] != $this->turn) continue;
            foreach ($row['assignedThrust'] as $id => $amount) {
                if (isset($channeled[$id]) && $amount !== null) $channeled[$id] += (int)$amount;
            }
        }

        //(the thrust left too: a flight has no thrusters to tell two movers' spending apart; and - stage T5e - the pivots and rolls made or running)
        $pivoted = $this->hasPivoted();
        $begin = $this->extendedStart(); //stage T5f-5: a begin made, an owed turn still outstanding
        return implode('|', array($last['q'], $last['r'], $last['heading'], $last['facing'], $last['speed'], $this->remainingMovement(),
            $this->currentTurnDelay(), $slip, $speedChanges, $this->isLastRowTurn() ? 't' : '', implode(',', $channeled), $this->remainingEngineThrust(),
            $this->isPivoting(), (int)$pivoted['left'] . (int)$pivoted['right'], (int)$this->isRolling(), (int)$this->hasRolled(), (int)$this->isRolled(),
            $begin === null ? '' : $begin['type'], (int)$this->isExtendedOutstanding()));
    }

    private function isLastRowTurn(): bool
    {
        return self::isTurn($this->rows[count($this->rows) - 1]);
    }


    // =============================================================== the orders (do*)

    //changeSpeed
    private function changeSpeed(bool $accel): bool
    {
        if (!$this->canChangeSpeed()) return false;
        if ($this->speedClickWouldUndo($accel)) return false; //the page would take the last row back instead of adding one

        $last = $this->lastCommitted();
        $heading = $last['heading'];
        $speed = $last['speed'] + ($accel ? 1 : -1);
        $value = $accel ? 1 : 0;
        if ($speed < 0) { //through a standstill: the ship now backs away
            $heading = Mathlib::addToHexFacing($heading, 3);
            $speed = -$speed;
            $value = 1;
        }

        $required = array(null, null, null, null, null);
        //(the page asks with its "accel" argument true for BOTH arrows - only a pivot asks with it false)
        $required[$this->flight ? self::DIR_ANY : $this->directionRequired($accel ? self::DIR_MAIN : self::DIR_RETRO, true, false)] = $this->speedChangeCost();

        $this->rows[] = $this->newRow('speedchange', $last['q'], $last['r'], $speed, $heading, $last['facing'], $required, $value) + array('accel' => $accel);
        return $this->payLastRow(0);
    }

    //doTurn / doNormalTurn ($graviticFlight: doGraviticTurn's doNormalTurn(ship, right, true) - the facing steps with the heading; judging only)
    private function turn(bool $right, int $extraThrust, bool $graviticFlight = false): bool
    {
        if (!$this->canTurn()) return false;

        /* G3 - doNormalTurn of an OSAT (doTurn never asks canTurn for one: the arrows are its gate): facing AND heading one step,
           requiredThrust 0 (the number - TYPE-ODDITY on the page), assignedThrust [undefined], committed, nothing paid. Held here as
           an empty requirement marked 'osatTurn'; rows() posts it as the page does. */
        if ($this->static === 'osat') {
            $last = $this->rows[count($this->rows) - 1];
            $step = $right ? 1 : -1;
            $row = $this->newRow($right ? 'turnright' : 'turnleft', $last['q'], $last['r'], $last['speed'], Mathlib::addToHexFacing($last['heading'], $step),
                Mathlib::addToHexFacing($last['facing'], $step), array(), 0);
            $row['commit'] = true;
            $row['osatTurn'] = true;
            $this->rows[] = $row;
            return true;
        }

        $required = $this->turnRequirement($right);
        $last = $this->rows[count($this->rows) - 1];
        $step = $right ? 1 : -1;
        $heading = Mathlib::addToHexFacing($last['heading'], $step);

        //a flight's facing follows its heading (doNormalTurn); a flight pays no extra to shorten a turn's delay
        $this->rows[] = $this->newRow($right ? 'turnright' : 'turnleft', $last['q'], $last['r'], $last['speed'],
            $heading, ($this->flight && !$graviticFlight) ? $heading : Mathlib::addToHexFacing($last['facing'], $step), $required, 0);
        return $this->payLastRow($this->flight ? 0 : $extraThrust);
    }

    //doSlip
    private function slip(bool $right): bool
    {
        if (!$this->canSlip($right)) return false;

        $last = $this->rows[count($this->rows) - 1];
        $towards = Mathlib::addToHexFacing($last['heading'], $right ? 1 : -1);
        $position = (new OffsetCoordinate($last['q'], $last['r']))->moveToDirection($towards);

        $required = array(null, null, null, null, null);
        //slipping to starboard is pushed by the port thrusters; a flight's slip is 1 thrust from its pool
        if ($this->flight) $required[self::DIR_ANY] = 1;
        else $required[$this->directionRequired($right ? self::DIR_PORT : self::DIR_STBD, false, true)] = (int)ceil($this->speed() / 5);

        $this->rows[] = $this->newRow($right ? 'slipright' : 'slipleft', $position->q, $position->r, $last['speed'], $last['heading'], $last['facing'], $required, 0);
        return $this->payLastRow(0);
    }

    //doMove
    private function move(): bool
    {
        if (!$this->canMove()) return false;

        $last = $this->rows[count($this->rows) - 1];
        $position = (new OffsetCoordinate($last['q'], $last['r']))->moveToDirection($last['heading']);

        $row = $this->newRow('move', $position->q, $position->r, $last['speed'], $last['heading'], $last['facing'], array(null, null, null, null, null), 0);
        $row['commit'] = true;
        $this->rows[] = $row;
        return true;
    }

    //doJink, a flight adding a level: its whole price on the row, committed at once
    private function jink(): bool
    {
        if (!$this->canJink()) return false;

        $last = $this->lastCommitted();
        $cost = $this->nextJinkFree() ? 0 : $this->jinkCost; //an Expert Pilot's level costs nothing (judging only - see $freeJinks)
        $row = $this->newRow('jink', $last['q'], $last['r'], $last['speed'], $last['heading'], $last['facing'], array(self::DIR_ANY => $cost), 1);
        if ($this->posted !== null) { //judging: the posted payment, not this one
            $this->rows[] = $row;
            return $this->takePosted(count($this->rows) - 1);
        }
        $row['assignedThrust'] = array(self::DIR_ANY => $cost);
        $row['commit'] = true;
        $this->rows[] = $row;
        return true;
    }

    /* doPivot - a pivot ARROW (stage T5e). Not pivoting: a pivot starts that way, the facing turns a step at once and goes on
       turning a step every turn (the page's forced pivot at activation) until stopped. Pivoting: the arrow on that side STOPS it -
       the row is then the opposite pivot and the facing stays. An agile hull's every pivot just turns the facing (isPivoting is
       always "no" for it). Paid any + one rear + one side thruster pair (payPivot); never auto-paid by the page. */
    private function pivot(bool $right): bool
    {
        if (!$this->canPivot($right)) return false;

        $last = $this->rows[count($this->rows) - 1];
        $pivoting = $this->isPivoting();
        $arrow = $right ? self::PIVOT_RIGHT : self::PIVOT_LEFT;
        if ($pivoting !== 'no') $right = !$right;
        $facing = ($pivoting === 'no') ? Mathlib::addToHexFacing($last['facing'], $right ? 1 : -1) : $last['facing'];

        $half = intdiv($this->pivotCost, 2);
        $required = array($this->pivotCost % 2, $half, $half, $half, $half); //Array(any, rear, rear, side, side)
        if ($this->flight) $required = array($this->pivotCost, null, null, null, null); //doPivot: a flight's whole cost from its pool
        $this->rows[] = $this->newRow($right ? 'pivotright' : 'pivotleft', $last['q'], $last['r'], $last['speed'], $last['heading'], $facing, $required, 0)
            + array('arrow' => $arrow);
        return $this->payLastRow(0);
    }

    /* doRoll (stage T5e): a roll starts - the ship is ROLLING until the turn changes, when its sides swap (the server flips
       "rolled"), and goes on rolling, its sides swapping every turn, until stopped - or a roll carried over is STOPPED. The
       whole cost through any thrusters. */
    private function roll(): bool
    {
        if (!$this->canRoll()) return false;

        $last = $this->rows[count($this->rows) - 1];
        $this->rows[] = $this->newRow('roll', $last['q'], $last['r'], $last['speed'], $last['heading'], $last['facing'],
            array($this->rollCost, 0, 0, 0, 0), 'thisTurn');
        return $this->payLastRow(0);
    }

    /* doBeginExtendedTurn / setExtendedTurn (stage T5f-5): the begin row - facing and heading unchanged, the whole turn's
       requirement (calculateRequiredThrust) - paid as far as the thrusters and the engine allow but a point short of the whole
       (D2: assignThrust refuses the last point; the page's default pays as much as it can), at least a quarter (D3), then
       committed with what is still owed, BY ROLE, as its value (doneAssignThrust: JSON {"any","rear","side"}). */
    private function beginExtended(bool $right): bool
    {
        if (!$this->qualifiesExtended($right)) return false;

        $last = $this->rows[count($this->rows) - 1];
        $required = $this->turnRequirement($right);
        $this->rows[] = $this->newRow($right ? self::EXTEND_RIGHT : self::EXTEND_LEFT, $last['q'], $last['r'], $last['speed'], $last['heading'], $last['facing'], $required, 0);
        $index = count($this->rows) - 1;
        if ($this->posted !== null) return $this->takePostedBegin($index); //judging

        for ($guard = 0; $guard < 400; $guard++) {
            $still = $this->stillRequired($index, false);
            if (self::owedTotal($still) <= 1) break;
            $paid = false;
            for ($d = 1; $d <= 4 && !$paid; $d++) {
                if ($still[$d] > 0) $paid = $this->clickBest($index, $d);
            }
            if (!$paid && $still[self::DIR_ANY] > 0) $paid = $this->clickBest($index, null);
            if (!$paid) break;
        }

        $cost = self::owedTotal($required);
        $owed = $this->extendedRoles($this->stillRequired($index, false));
        $paid = $cost - ($owed['any'] + $owed['rear'] + $owed['side']);
        if ($paid < (int)ceil($cost / 4) || $paid > $cost - 1) {
            array_pop($this->rows);
            return false;
        }
        $this->rows[$index]['value'] = json_encode($owed);
        $this->rows[$index]['commit'] = true;
        return true;
    }

    /* doCompleteExtendedTurn (stage T5f-5): the turn owed from last turn, to the side it was begun to, in the hex the ship stands
       in - a turn row with value 'extendedTurn' asking for what was owed, mapped onto the thrusters doing each job now
       (completionRequirement). It cannot be put off or cancelled by choice (R6), so it is paid within the thrusters' ratings if
       it can be and over them (up to the page's own ceiling) if it cannot; overthrust() then reports it. Extra thrust shortens
       its delay (R5), as any turn's. */
    private function completeExtended(int $extraThrust): bool
    {
        if (!$this->canCompleteExtended()) return false;

        $owed = $this->owedExtended();
        $right = ($owed['type'] === self::EXTEND_RIGHT);
        $step = $right ? 1 : -1;
        $last = $this->rows[count($this->rows) - 1];
        $row = $this->newRow($right ? 'turnright' : 'turnleft', $last['q'], $last['r'], $last['speed'], Mathlib::addToHexFacing($last['heading'], $step),
            Mathlib::addToHexFacing($last['facing'], $step), $this->completionRequirement($owed), 'extendedTurn');
        $row['arrow'] = self::COMPLETE_EXTENDED;

        $this->rows[] = $row;
        if ($this->payLastRow($extraThrust)) return true;
        $allowance = $this->overthrust;
        $this->overthrust = self::SHORTEN_MAX; //clickBest's limit: the page's own ceiling (twice a rating) still holds in click()
        $this->rows[] = $row;
        $paid = $this->payLastRow(0); //no shortening bought over a rating (the user's ruling: shorten within the ratings)
        $this->overthrust = $allowance;
        return $paid;
    }

    private function newRow(string $type, ?int $q, ?int $r, int $speed, int $heading, int $facing, array $required, int|string $value): array
    {
        return array(
            'type' => $type, 'q' => (int)$q, 'r' => (int)$r, 'speed' => (int)$speed, 'heading' => (int)$heading, 'facing' => (int)$facing,
            'preturn' => false, 'turn' => $this->turn, 'value' => $value,
            'requiredThrust' => $required, 'assignedThrust' => array(), 'forced' => false, 'commit' => false
        );
    }


    // =============================================================== the gates (can*)

    //canChangeSpeed
    private function canChangeSpeed(): bool
    {
        if ($this->hasJumpedOut()) return false; //stage T6c: a jump-out ends the move (every gate of the page asks)
        //EXTENDED TURNS (R4, D6): no speed change at all the turn after a begin - completed, cancelled or not yet either
        if ($this->owedExtended() !== null) return false;
        if ($this->adrift || $this->engineDestroyed) return false;
        if ($this->speedChangeCost() > $this->remainingEngineThrust()) return false;

        //acceleration must be the first thing in a turn
        foreach ($this->rows as $row) {
            if ($row['turn'] != $this->turn) continue;
            if (!$row['preturn'] && !$row['forced'] && !in_array($row['type'], array('speedchange', 'redline', 'deploy', 'sync', 'attached', 'detach'), true)) return false;
        }

        if ($this->gravitic) return true; //a gravitic drive with the thrust for it changes speed whatever its attitude
        if ($this->isOutOfAlignment() || $this->isPivoting() !== 'no') return false;
        return true;
    }

    //deleteSpeedChange: would a click on this arrow take the last row back instead of adding one?
    private function speedClickWouldUndo(bool $accel): bool
    {
        $heading = $this->lastCommitted()['heading'];
        foreach ($this->rows as $row) {
            if ($row['turn'] != $this->turn || $row['type'] !== 'speedchange') continue;
            if ($row['preturn'] || $row['forced']) continue; //Engine Shorted's push is not the player's to take back
            $matches = ((int)$row['value'] == ($accel ? 1 : 0));
            if ((!$matches && $row['heading'] == $heading) || ($matches && $row['heading'] != $heading)) return true;
        }
        return false;
    }

    //getSpeedChangeCost: a fractional cost is summed over the turn's changes, then rounded up
    private function speedChangeCost(): int
    {
        $cost = $this->accelCost;
        if ($cost == floor($cost)) return (int)$cost;

        $done = 0;
        foreach ($this->rows as $row) {
            if ($row['turn'] == $this->turn && $row['type'] === 'speedchange') $done++;
        }
        return (int)(ceil(($done + 1) * $cost - 1e-9) - ceil($done * $cost - 1e-9));
    }

    /* canTurn (either side - the page's test does not depend on it). A gravitic drive may turn while rolling, pivoting or out of
       alignment. $ignoreThrust (stage T5f-5): every condition but "enough engine thrust for the whole turn" - the page's third
       argument, which qualifiesForExtendedTurn asks with. */
    private function canTurn(bool $ignoreThrust = false): bool
    {
        if ($this->hasJumpedOut()) return false;
        if ($this->maneuverBlocked) return false; //M1/M14 Task 7: isManeuverBlockedByAttachment - asked before the page's OSAT branch, as it is
        if ($this->extendedForbids('turnleft')) return false; //(both sides are on the list: the answer is the same for either)
        /* G3 - the page's OSAT branch (an OSAT that is not a MicroSAT): every system named 'thruster' - destroyed: no turn; its FIRST
           critical OSatThrusterCrit and the LAST row (any turn - getLastMove) a turn: no turn. Otherwise a turn, whatever the
           thrust, delay or attitude. A base never turns. */
        if ($this->static === 'osat') {
            $last = $this->rows[count($this->rows) - 1];
            foreach ($this->ship->systems as $system) {
                if ($system->name !== 'thruster') continue;
                if ($system->isDestroyed()) return false;
                $criticals = array_values($system->criticals);
                if (count($criticals) > 0 && $criticals[0]->phpclass === 'OSatThrusterCrit' && ($last['type'] === 'turnleft' || $last['type'] === 'turnright')) return false;
            }
            return true;
        }
        if ($this->static === 'base') return false;
        if ($this->adrift || $this->engineDestroyed) return false;
        if (!$this->gravitic && $this->isRolling()) return false;

        if ($this->currentTurnDelay() > 0) {
            //an agile ship's snap turn may follow straight on from a turn
            $previous = $this->lastCommitted();
            if (!($this->agile && $previous['turn'] == $this->turn && self::isTurn($previous) && $previous['value'] !== 'extendedTurn')) return false;
        }

        if (!$ignoreThrust && $this->remainingEngineThrust() < max(1, $this->turnCost()) + $this->lcvSurcharge) return false;
        if (!$this->gravitic && $this->isPivoting() !== 'no') return false;
        if (!$this->gravitic && !$this->flight && $this->isOutOfAlignment()) return false;

        return true;
    }

    /* qualifiesForExtendedTurn (stage T5f-5) - when the page lets a ship BEGIN an extended turn, by its map icon (canBeginExtendedTurn:
       the same, and a whole turn unaffordable) or by ticking Make Extended Turn on a turn's panel (this, the turn affordable):
       ships only; canTurn's every condition but the thrust; not after a begin this turn (the list); the delay met outright - a
       single 60 degree turn, no agile snap (D7); a cost of at least 2 (D3) and a quarter of it in engine thrust. */
    private function qualifiesExtended(bool $right): bool
    {
        if ($this->flight) return false;
        if (!$this->canTurn(true)) return false;
        if ($this->extendedForbids($right ? self::EXTEND_RIGHT : self::EXTEND_LEFT)) return false;
        if ($this->currentTurnDelay() > 0) return false;
        $cost = self::owedTotal($this->turnRequirement($right));
        if ($cost < 2) return false;
        return $this->remainingEngineThrust() >= (int)ceil($cost / 4);
    }

    //canCompleteExtendedTurn (stage T5f-5): a turn owed and outstanding, and payable (no reason to cancel it).
    private function canCompleteExtended(): bool
    {
        return $this->isExtendedOutstanding() && $this->extendedCancelReason() === null;
    }

    // --------------------------------------------------------------- jumping out (stage T6c)

    //hasJumpedOut: a jump-out ordered this turn - it ends the unit's movement (getRemainingMovement, every manoeuvre gate)
    public function hasJumpedOut(): bool
    {
        for ($i = $this->turnStart, $n = count($this->rows); $i < $n; $i++) {
            $row = $this->rows[$i]; //(stage T8: this turn's rows only - see turnStart)
            if ($row['turn'] == $this->turn && $row['type'] === self::JUMP_OUT) return true;
        }
        return false;
    }

    /* canJumpOut, for the vortex this mover was given (the page asks every vortex on the board - getVortexInHex; the bot names
       its own). What unsupportedReason refuses (destroyed, terrain, a mine, riding or carrying another unit) never gets a mover;
       checkHasUncommitted is never true here - every row this class plots is paid and committed. */
    private function canJumpOut(): bool
    {
        if ($this->vortex === null) return false;
        if ($this->hasJumpedOut()) return false;
        if ($this->extendedForbids(self::JUMP_OUT)) return false; //an extended turn owed is completed first
        return $this->usableVortex();
    }

    /* getUsableVortex: the unit stands in an OPEN vortex's hex (getVortexInHex: a SpawnJumpPoint - never the blue exit - spawned
       no later than this turn (it forms on the turn it is declared), not closed, with a deploy row to stand in), and the step that
       put it there was travelling into the vortex's mouth: (the vortex's facing + 3) % 6. */
    private function usableVortex(): bool
    {
        $vortex = $this->vortex;
        if (!($vortex instanceof SpawnJumpPoint) || $vortex instanceof SpawnJumpPointExit) return false;
        if ($vortex->spawned !== null && (int)$vortex->spawned !== -1 && (int)$vortex->spawned > $this->turn) return false; //still forming
        if (!empty($vortex->removed) && $vortex->removedTurn !== null && $this->turn >= (int)$vortex->removedTurn) return false; //closed
        $move = $vortex->getLastMovement();
        if (!$move || !$move->position) return false;
        $at = Movement::toOffset($move->position);
        $last = $this->rows[count($this->rows) - 1];
        if ((int)$at->q !== (int)$last['q'] || (int)$at->r !== (int)$last['r']) return false;

        $entry = self::entryDirectionOf($this->rows);
        return $entry !== null && $entry === (((int)$move->facing + 3) % 6);
    }

    /* getEntryDirection: the direction of the step that last carried a path INTO the hex it ends in - walking back through every
       row, earlier turns included (a unit already sitting in the hex is judged on the step that put it there); null when there is
       none, or the hex before it is not a neighbour (it was put there). $rows: arrays with 'q' and 'r', oldest first. */
    public static function entryDirectionOf(array $rows)
    {
        $rows = array_values($rows);
        $count = count($rows);
        if ($count < 2) return null;
        $here = new OffsetCoordinate((int)$rows[$count - 1]['q'], (int)$rows[$count - 1]['r']);
        for ($i = $count - 1; $i > 0; $i--) {
            $from = new OffsetCoordinate((int)$rows[$i - 1]['q'], (int)$rows[$i - 1]['r']);
            if ($from->equals($here)) continue;
            for ($direction = 0; $direction < 6; $direction++) {
                if ($from->moveToDirection($direction)->equals($here)) return $direction;
            }
            return null;
        }
        return null;
    }

    /* doJumpOut: a row that marks the unit as leaving - position, facing, heading and speed copied from the row before it, the
       vortex's id as its value (what the server re-validates against). It moves nothing and costs nothing. */
    private function jumpOut(): bool
    {
        if (!$this->canJumpOut()) return false;
        $last = $this->rows[count($this->rows) - 1];
        $row = $this->newRow(self::JUMP_OUT, $last['q'], $last['r'], $last['speed'], $last['heading'], $last['facing'], array(null, null, null, null, null), (int)$this->vortex->id);
        $row['commit'] = true;
        $this->rows[] = $row;
        return true;
    }

    //canJink, a flight adding a level: the thrust for it, and the jinking limit
    private function canJink(): bool
    {
        if ($this->hasJumpedOut()) return false;
        if ($this->extendedForbids('jink')) return false;
        if (!$this->flight || $this->adrift) return false;
        if (!$this->nextJinkFree() && $this->remainingEngineThrust() < $this->jinkCost) return false;
        return $this->jinking() + 1 <= $this->jinkLimit;
    }

    /* nextJinkIsFree: an Expert Pilot's level - while the flight has fewer of this turn's own jink rows at no thrust than it has
       serving pilots. Always false while generating ($freeJinks is set by judge() alone). */
    private function nextJinkFree(): bool
    {
        if (!$this->flight || $this->freeJinks <= 0) return false;
        $free = 0;
        foreach ($this->rows as $row) {
            if ($row['turn'] != $this->turn || $row['type'] !== 'jink' || $row['forced']) continue;
            if (array_sum(array_map('intval', $row['assignedThrust'])) === 0) $free++;
        }
        return $free < $this->freeJinks;
    }

    private function turnCost(): int
    {
        $rate = $this->turnCostRate;
        if ($this->submarine && $this->isGoingBackwards()) $rate = $rate * 1.33;
        return (int)ceil($this->speed() * $rate);
    }

    //calculateRequiredThrust: half through the side, half through the rear, an odd point anywhere
    private function turnRequirement(bool $right): array
    {
        $required = array(null, null, null, null, null);

        //a flight: the whole cost from its pool, never less than 1 (asked before the speed-0 case, as the page asks it)
        if ($this->flight) return array(max(1, $this->turnCost()), null, null, null, null);

        if ($this->speed() === 0) return array(1 + $this->lcvSurcharge, 0, 0, 0, 0); //one point, through any thruster

        $cost = $this->turnCost() + $this->lcvSurcharge;
        $required[self::DIR_ANY] = $cost % 2;
        $required[$this->directionRequired(self::DIR_MAIN, false, true)] = intdiv($cost, 2);
        //a turn to starboard is pushed by the port thrusters
        $required[$this->directionRequired($right ? self::DIR_PORT : self::DIR_STBD, false, true)] = intdiv($cost, 2);

        return $required;
    }

    //canSlip (a gravitic drive may slip while rolling)
    private function canSlip(bool $right): bool
    {
        if ($this->maneuverBlocked) return false; //M1/M14 Task 7: isManeuverBlockedByAttachment
        if ($this->extendedForbids($right ? 'slipright' : 'slipleft')) return false;
        if ($this->adrift || $this->engineDestroyed) return false;
        if (!$this->gravitic && $this->isRolling()) return false;

        $name = $right ? 'slipright' : 'slipleft';
        $other = $right ? 'slipleft' : 'slipright';
        $moveBetween = true;
        foreach ($this->rows as $row) {
            if ($row['turn'] != $this->turn) continue;
            if ($row['type'] === $other || $row['type'] === $name) $moveBetween = false;
            if ($row['type'] === 'move') $moveBetween = true;
            if ($row['type'] === $other) return false; //one side only in a turn
        }
        if (!$moveBetween) return false;

        $thrust = $this->remainingEngineThrust();
        if (!$this->flight && ceil($this->speed() / 5) > $thrust) return false;
        if ($thrust == 0) return false;
        if ($this->remainingMovement() < 1) return false;

        return true;
    }

    //canMove ('move' is never on the list: only an owed turn not yet completed stops it)
    private function canMove(): bool
    {
        if ($this->extendedForbids('move')) return false;
        return $this->remainingMovement() > 0;
    }

    /* canPivot (stage T5e). A non-agile hull: one pivot started and one stopped a turn, never against the way it pivots, not
       after turning into a pivot; not while rolling unless gravitic; the pivot's cost in thrust left. */
    private function canPivot(bool $right): bool
    {
        if ($this->hasJumpedOut()) return false;
        /* The bot plots a flight's pivots in the Fire phase only (combat pivots). The page also lets a flight pivot in the Movement
           phase (canPivot, gamephase 2: its pivot cost from the pool) - so JUDGING takes one, under the same gate as a ship's. */
        if ($this->flight && $this->posted === null) return false;
        if ($this->maneuverBlocked) return false; //M1/M14 Task 7: isManeuverBlockedByAttachment
        if ($this->extendedForbids($right ? 'pivotright' : 'pivotleft')) return false;
        if ($this->adrift || $this->engineDestroyed) return false;
        if (!$this->gravitic && $this->isRolling()) return false;

        $pivoted = $this->hasPivoted();
        $pivoting = $this->isPivoting();
        if ($this->hasTurnedIntoPivot() && !$this->agile) return false;
        if ($pivoted['right'] && $pivoting !== 'right' && $right && !$this->agile) return false;
        if ($pivoted['left'] && $pivoting !== 'left' && !$right && !$this->agile) return false;
        if ((($right && $pivoting === 'left') || (!$right && $pivoting === 'right')) && !$this->agile) return false; //agile: either way (user ruling 2026-12-03; isPivoting answers 'no' for agile anyway, as on the page)
        if ($this->pivotCost > $this->remainingEngineThrust()) return false;
        return true;
    }

    /* canRoll (stage T5e): the cost in thrust left; a roll started THIS turn cannot be stopped this turn (the page takes it
       back instead), one carried over always can; else one roll a turn (an agile hull: any number), and not while pivoting
       unless gravitic. */
    private function canRoll(): bool
    {
        if ($this->hasJumpedOut()) return false;
        if ($this->flight) return false;
        if ($this->maneuverBlocked) return false; //M1/M14 Task 7: isManeuverBlockedByAttachment
        if ($this->extendedForbids('roll')) return false;
        if ($this->adrift || $this->engineDestroyed) return false;
        if ($this->rollCost > $this->remainingEngineThrust()) return false;

        $rolling = $this->isRolling();
        if (!$this->isRollingForIcon() && $rolling) return false;
        if ($rolling) return true;
        if (!$this->agile && $this->hasRolled()) return false;
        if ($this->isPivoting() !== 'no' && !$this->gravitic) return false;
        return true;
    }


    // =============================================================== paying (assignThrust)

    /* Pay for the row just added, one point at a time, each point through assignThrust's own
       rules; then up to $extra more on a turn. Commits the row and returns true, or removes it
       and returns false when the requirement cannot be met within the thrusters' ratings. */
    private function payLastRow(int $extra): bool
    {
        $index = count($this->rows) - 1;
        if ($this->posted !== null) return $this->takePosted($index); //judging: the posted payment is judged, never made here

        //A flight has no thrusters: the row is paid from its pool in full, and committed (changeSpeed / doNormalTurn / doSlip)
        if ($this->flight) {
            $cost = (int)$this->rows[$index]['requiredThrust'][self::DIR_ANY];
            if ($this->remainingEngineThrust() < $cost) {
                array_pop($this->rows);
                return false;
            }
            $this->rows[$index]['assignedThrust'] = array(self::DIR_ANY => $cost);
            $this->rows[$index]['commit'] = true;
            return true;
        }

        //A pivot is paid through one of two thruster pairs (stage T5e - see stillRequired): the first pair that can pay.
        if (self::isPivotRow($this->rows[$index])) {
            if (!$this->payPivot($index)) {
                array_pop($this->rows);
                return false;
            }
            $this->rows[$index]['commit'] = true;
            return true;
        }

        for ($guard = 0; $guard < 400; $guard++) {
            $still = $this->stillRequired($index, false);

            $direction = null;
            for ($d = 1; $d <= 4; $d++) {
                if ($still[$d] > 0) { $direction = $d; break; }
            }
            if ($direction === null && $still[self::DIR_ANY] <= 0) break; //paid

            if (!$this->clickBest($index, $direction)) {
                array_pop($this->rows);
                return false;
            }
        }

        if (self::isTurn($this->rows[$index])) {
            /* Turn shortening is bought within the thrusters' ratings only, whatever the overthrust allowance (stage T8 - the user's
               ruling of 2026-11-19: shorten "if you have the spare thrust on that turn, and you won't exceed thruster ratings"; an
               allowance is for an order the ratings cannot pay at all, as shortened() and completeExtended already had it). */
            $allowance = $this->overthrust;
            $this->overthrust = 0;
            $placed = 0;
            for ($point = 0; $point < $extra; $point++) {
                if (!$this->clickBest($index, null)) break;
                $placed++;
            }
            $this->overthrust = $allowance;
            if ($placed > 0) $this->rows[$index]['extra'] = $placed; //extras(): the replay gives exactly these clicks again
        }

        $this->rows[$index]['commit'] = true;
        return true;
    }

    /* A pivot row's payment (stage T5e). The page asks any + rear + rear + side + side and, once a point goes through one
       PAIR's directions, drops the other pair (calculateThrustStillReq): clockwise the retro and port jobs or the main and
       starboard jobs, anticlockwise retro and starboard or main and port - "jobs" as thrusterDirectionRequired names them
       for the ship's attitude. Each pair is tried in turn, its odd point through it too; the row is left as it was between
       tries. The page never pays a pivot by itself (autoAssignThrust skips pivots): every point here is a click. */
    private function payPivot(int $index): bool
    {
        $right = ($this->rows[$index]['type'] === 'pivotright');
        $pairs = array(
            array($this->directionRequired(self::DIR_RETRO), $this->directionRequired($right ? self::DIR_PORT : self::DIR_STBD)),
            array($this->directionRequired(self::DIR_MAIN), $this->directionRequired($right ? self::DIR_STBD : self::DIR_PORT))
        );
        foreach ($pairs as $pair) {
            $before = $this->rows[$index];
            if ($this->payThrough($index, $pair)) return true;
            $this->rows[$index] = $before;
        }
        return false;
    }

    private function payThrough(int $index, array $pair): bool
    {
        for ($guard = 0; $guard < 400; $guard++) {
            $still = $this->stillRequired($index, false);
            $direction = null;
            foreach ($pair as $d) {
                if ($still[$d] > 0) { $direction = $d; break; }
            }
            if ($direction === null) {
                for ($d = 1; $d <= 4; $d++) {
                    if ($still[$d] > 0) { $direction = $d; break; }
                }
            }
            if ($direction !== null) {
                if (!$this->clickBest($index, $direction)) return false;
                continue;
            }
            if ($still[self::DIR_ANY] <= 0) return true; //paid
            if (!$this->clickBest($index, $pair[0]) && !$this->clickBest($index, $pair[1]) && !$this->clickBest($index, null)) return false;
        }
        return false;
    }

    /* One more point on row $index: through a thruster facing $direction, or through any when
       $direction is null. Within ratings before over one (allowOverthrust), sound thrusters before
       damaged ones, then the one with most to spare; for "any", the thrusters along the line of
       travel first, as the page's own auto-assign does. */
    private function clickBest(int $index, ?int $direction): bool
    {
        $along = $this->isGoingBackwards() ? self::DIR_RETRO : self::DIR_MAIN;

        $candidates = array();
        foreach ($this->thrusters as $id => $thruster) {
            if ($thruster['dead']) continue;
            if ($direction !== null && $thruster['direction'] != $direction) continue;

            $used = $this->channeledEffective($id);
            $spare = $thruster['output'] + $this->overthrust - $used;
            if ($spare < 1) continue; //never beyond its rating, or beyond the overthrust allowed

            $over = ($used >= $thruster['output']) ? 1 : 0;
            $damaged = ($thruster['half'] > 0 ? 2 : 0) + ($thruster['fti'] ? 1 : 0);
            $candidates[] = array($over, $damaged, $thruster['direction'] == $along ? 0 : 1, -$spare, $id);
        }
        sort($candidates);

        foreach ($candidates as $candidate) {
            if ($this->click($index, $candidate[4])) return true; //the thruster id: the last of the sort keys
        }
        return false;
    }

    //assignThrust: one click on a thruster while row $index waits for thrust
    private function click(int $index, int $id): bool
    {
        $thruster = $this->thrusters[$id];
        if ($this->adrift || $this->engineDestroyed || $thruster['dead']) return false;

        $row = $this->rows[$index];
        $already = $this->channeledEffective($id);
        $still = $this->stillRequired($index, false);
        $isTurn = self::isTurn($row);
        $nothingOwed = ($still[$thruster['direction']] <= 0 && $still[self::DIR_ANY] <= 0);

        if ($nothingOwed && !$isTurn) return false;
        //EXTENDED TURNS (D2, stage T5f-5): a begin is never paid in full - the point that would leave nothing owed is refused
        if (self::isExtendedStartRow($row) && self::owedTotal($still) <= 1) return false;
        if ($nothingOwed && $isTurn && $this->turnDelayOfRow($index) - 1 < 1) return false; //a turn delay is never bought below 1
        if ($thruster['output'] * 2 < $already + 1) return false;

        $step = 1 + $thruster['half'];
        if ($thruster['fti'] && $already <= 0) $step++;

        $assigned = $this->assignedByDirection($index, false);
        $largestRequired = 0;
        $largestElsewhere = 0;
        for ($d = 0; $d <= 4; $d++) {
            if (isset($row['requiredThrust'][$d]) && $row['requiredThrust'][$d] > $largestRequired) $largestRequired = $row['requiredThrust'][$d];
            if ($d != $thruster['direction'] && $assigned[$d] > $largestElsewhere) $largestElsewhere = $assigned[$d];
        }
        if ($assigned[$thruster['direction']] > $largestRequired && $assigned[$thruster['direction']] > $largestElsewhere) return false;

        if ($this->remainingEngineThrust() < $step) return false;

        $this->rows[$index]['assignedThrust'][$id] = (isset($row['assignedThrust'][$id]) ? (int)$row['assignedThrust'][$id] : 0) + $step;
        $this->rows[$index]['clicks'][] = $id;
        return true;
    }

    //getAmountChanneledReal: raw thrust sent through a thruster this turn
    private function channeledReal(int $id, bool $committedOnly): int
    {
        $used = 0;
        for ($i = $this->turnStart, $n = count($this->rows); $i < $n; $i++) {
            $row = $this->rows[$i];
            if ($row['turn'] != $this->turn) continue;
            if ($committedOnly && !$row['commit']) continue;
            if (isset($row['assignedThrust'][$id])) $used += (int)$row['assignedThrust'][$id];
        }
        return $used;
    }

    //countAmountChanneled: what that thrust was worth, after the thruster's criticals
    private function channeledEffective(int $id): int
    {
        $used = $this->channeledReal($id, false);
        if ($this->thrusters[$id]['fti']) $used--;
        return (int)ceil($used / ($this->thrusters[$id]['half'] + 1));
    }

    //calculateAssignedThrust: a row's thrust by thruster direction, after criticals
    private function assignedByDirection(int $index, bool $overthrustCheck): array
    {
        $row = $this->rows[$index];
        $byDirection = array(0, 0, 0, 0, 0);

        foreach ($row['assignedThrust'] as $id => $amount) {
            if ($amount === null || !isset($this->thrusters[$id])) continue;
            $thruster = $this->thrusters[$id];

            $sub = 0;
            if ($thruster['fti']) {
                if ($overthrustCheck) {
                    if ($this->channeledReal($id, false) == $amount) $sub = 1; //the thruster's whole turn went into this row
                } else if ($this->channeledReal($id, true) === 0) {
                    $sub = 1; //the first point through it this turn
                }
            }

            $byDirection[$thruster['direction']] += (int)ceil($amount / ($thruster['half'] + 1)) - $sub;
            if ($byDirection[$thruster['direction']] < 0) $byDirection[$thruster['direction']] = 0;
        }

        return $byDirection;
    }

    //calculateThrustStillReq: what a row still needs; thrust over a direction's need pays the "any" share
    private function stillRequired(int $index, bool $overthrustCheck): array
    {
        $assigned = $this->assignedByDirection($index, $overthrustCheck);
        $required = $this->rows[$index]['requiredThrust'];
        $still = array(0, 0, 0, 0, 0);
        $surplus = 0;

        for ($d = 0; $d <= 4; $d++) {
            //the fraction kept, as the page keeps it (W0): a 1.5 roll still owes 0.5 after one point, so it takes two
            $need = (isset($required[$d]) && is_numeric($required[$d])) ? $required[$d] + 0 : 0;
            if ($assigned[$d] > $need) {
                $surplus += $assigned[$d] - $need;
            } else {
                $still[$d] = $need - $assigned[$d];
            }
        }
        $still[self::DIR_ANY] -= $surplus;

        /* A pivot (stage T5e): once one pair's jobs have a point, the other pair is no longer asked (the page nulls it - a null
           and a 0 answer every test alike). Directions as thrusterDirectionRequired names the jobs for this attitude. */
        $row = $this->rows[$index];
        if (self::isPivotRow($row)) {
            $port = $this->directionRequired(self::DIR_PORT);
            $stbd = $this->directionRequired(self::DIR_STBD);
            $main = $this->directionRequired(self::DIR_MAIN);
            $retro = $this->directionRequired(self::DIR_RETRO);
            if ($row['type'] === 'pivotright') { //clockwise
                if ($assigned[$retro] > 0 || $assigned[$port] > 0) { $still[$main] = 0; $still[$stbd] = 0; }
                else if ($assigned[$main] > 0 || $assigned[$stbd] > 0) { $still[$retro] = 0; $still[$port] = 0; }
            } else {
                if ($assigned[$retro] > 0 || $assigned[$stbd] > 0) { $still[$main] = 0; $still[$port] = 0; }
                else if ($assigned[$main] > 0 || $assigned[$port] > 0) { $still[$retro] = 0; $still[$stbd] = 0; }
            }
        }

        return $still;
    }


    // =============================================================== turn delay

    //calculateCurrentTurndelay
    private function currentTurnDelay(): int|float
    {
        return $this->turnDelayAtRow(count($this->rows) - 1);
    }

    //calculateTurndelayAtMove: counted backwards from row $index to the last turn made
    private function turnDelayAtRow(int $index): int|float
    {
        if ($index < 0) return 0;

        $delay = (int)ceil($this->rows[$index]['speed'] * $this->turnDelayRate);
        if (!$this->flight) $delay += Officers::turnDelayPenalty($this->ship, $delay); //getQuartermasterTurnDelay: not a flight's
        $delay = $this->applyCrew($delay);
        $delay += $this->lcvSurcharge;

        $didTurn = false;
        $moved = 0;
        for ($i = $index; $i >= 0; $i--) {
            $row = $this->rows[$i];
            if ($row['type'] === 'move' || $row['type'] === 'slipleft' || $row['type'] === 'slipright') $moved++;
            if ($row['type'] === 'speedchange' && $this->turnDelayAtRow($i - 1) == 0) return 0; //satisfied before the speed changed
            if ($row['speed'] == 0) return 0;
            if (self::isTurn($row)) {
                $didTurn = true;
                $moved += $this->turnSequenceExtraThrust($i);
                break;
            }
            if ($moved >= $delay) break;
        }

        return $didTurn ? max(0, $delay - $moved) : 0;
    }

    /* calculateTurndelay: the delay row $index's turn costs, with the extra thrust already paid on it - less $lessExtra of it (judging: the
       delay as it stood before the last extra point was clicked) */
    private function turnDelayOfRow(int $index, int $lessExtra = 0): int|float
    {
        $row = $this->rows[$index];
        if ($row['speed'] == 0 || $this->turnDelayRate == 0) return 0;

        $delay = (int)ceil($row['speed'] * $this->turnDelayRate);
        $delay += Officers::turnDelayPenalty($this->ship, $delay);
        $delay -= (self::isTurn($row) ? $this->turnSequenceExtraThrust($index) : $this->extraThrustSpent($index)) - $lessExtra;
        if ($delay < 0) $delay = 0;
        $delay = $this->applyCrew($delay);

        return $delay + $this->lcvSurcharge;
    }

    //applyCrewTurnDelay: Poor Crew always adds; Elite Crew shortens a delay that exists, never below 1
    private function applyCrew(int|float $delay): int|float
    {
        if ($this->crewMod == 0) return $delay;
        if ($this->crewMod > 0) return $delay + $this->crewMod;
        if ($delay <= 0) return $delay;
        return max(1, $delay + $this->crewMod);
    }

    //calculateExtraThrustSpent
    private function extraThrustSpent(int $index): int
    {
        $still = $this->stillRequired($index, true);
        return max(0, -$still[self::DIR_ANY]);
    }

    //calculateTurnSequenceExtraThrust: a run of turns shares one delay
    private function turnSequenceExtraThrust(int $index): int
    {
        $extra = 0;
        while ($index >= 0 && self::isTurn($this->rows[$index])) {
            $extra += $this->extraThrustSpent($index);
            $index--;
        }
        return $extra;
    }


    // =============================================================== the ship's attitude

    private static function isTurn(array $row): bool
    {
        return $row['type'] === 'turnright' || $row['type'] === 'turnleft';
    }

    //getLastCommitedMove
    private function lastCommitted(): array
    {
        //the LAST committed row: found from the end (stage T8: was a walk of every row, keeping the last)
        for ($i = count($this->rows) - 1; $i >= 0; $i--) {
            if ($this->rows[$i]['commit']) return $this->rows[$i];
        }
        return $this->rows[0];
    }

    //getSpeed
    private function speed(): int
    {
        return (int)$this->lastCommitted()['speed'];
    }

    //getRemainingMovement
    private function remainingMovement(): int|float
    {
        if ($this->hasJumpedOut()) return 0; //stage T6c: ordering a jump-out really does end the move
        $used = 0;
        for ($i = $this->turnStart, $n = count($this->rows); $i < $n; $i++) {
            $row = $this->rows[$i];
            if ($row['turn'] != $this->turn || !$row['commit']) continue;
            if ($row['type'] === 'move' || $row['type'] === 'slipleft' || $row['type'] === 'slipright') $used++;
        }
        return $this->speed() - $used;
    }

    //getRemainingEngineThrust
    private function remainingEngineThrust(): int
    {
        $left = $this->engineThrust;
        for ($i = $this->turnStart, $n = count($this->rows); $i < $n; $i++) {
            $row = $this->rows[$i];
            if ($row['turn'] != $this->turn) continue;
            if ($row['preturn'] && $row['type'] === 'speedchange') continue; //Engine Shorted's push is the shorted engine's own
            foreach ($row['assignedThrust'] as $amount) $left -= (int)$amount;
        }
        return $left;
    }

    //isGoingBackwards: the heading lies in the aft half
    private function isGoingBackwards(): bool
    {
        $last = $this->lastCommitted();
        $heading = $last['heading'];
        $facing = $last['facing'];
        return !($facing == $heading || Mathlib::addToHexFacing($facing, 1) == $heading || Mathlib::addToHexFacing($facing, -1) == $heading);
    }

    //isOutOfAlignment: flying neither bow-first nor stern-first
    private function isOutOfAlignment(): bool
    {
        $last = $this->lastCommitted();
        return !($last['facing'] == $last['heading'] || Mathlib::addToHexFacing($last['facing'], 3) == $last['heading']);
    }

    //isRolling
    private function isRolling(): bool
    {
        if ($this->agile) return false;
        $rolling = false;
        for ($i = $this->turnStart, $n = count($this->rows); $i < $n; $i++) {
            $row = $this->rows[$i];
            if ($row['turn'] != $this->turn) continue;
            if ($row['type'] === 'isRolling') $rolling = true;
            if ($row['type'] === 'roll' && $row['commit']) $rolling = !$rolling;
        }
        return $rolling;
    }

    //isRolled
    private function isRolled(): bool
    {
        if ($this->agile) {
            $rolled = false;
            foreach ($this->rows as $row) {
                if ($row['type'] === 'isRolled') $rolled = true;
                if ($row['type'] === 'roll') $rolled = !$rolled;
            }
            return $rolled;
        }

        foreach ($this->rows as $row) {
            if ($row['turn'] == $this->turn && $row['type'] === 'isRolled') return true;
        }
        return false;
    }

    //isPivoting
    private function isPivoting(): string
    {
        if ($this->agile) return 'no';
        $pivoting = 'no';
        for ($i = $this->turnStart, $n = count($this->rows); $i < $n; $i++) {
            $row = $this->rows[$i];
            if ($row['turn'] != $this->turn || !$row['commit']) continue;
            if ($row['type'] === 'isPivotingLeft') $pivoting = 'left';
            if ($row['type'] === 'isPivotingRight') $pivoting = 'right';
            if (!$row['preturn']) {
                if ($row['type'] === 'pivotright' && $pivoting === 'no') $pivoting = 'right';
                else if ($row['type'] === 'pivotleft' && $pivoting === 'no') $pivoting = 'left';
                else if ($row['type'] === 'pivotright' && $pivoting === 'left') $pivoting = 'no';
                else if ($row['type'] === 'pivotleft' && $pivoting === 'right') $pivoting = 'no';
            }
            if ($row['value'] === 'turnIntoPivot') $pivoting = 'no';
        }
        return $pivoting;
    }

    //hasPivoted: which ways a pivot row of this turn (not a preturn one) went - a forced one and a stop included
    private function hasPivoted(): array
    {
        $has = array('left' => false, 'right' => false);
        for ($i = $this->turnStart, $n = count($this->rows); $i < $n; $i++) {
            $row = $this->rows[$i];
            if ($row['turn'] != $this->turn || $row['preturn']) continue;
            if ($row['type'] === 'pivotleft') $has['left'] = true;
            if ($row['type'] === 'pivotright') $has['right'] = true;
        }
        return $has;
    }

    //hasTurnedIntoPivot: a turn into the pivot this turn (an order this class never gives; a loaded row may carry it)
    private function hasTurnedIntoPivot(): bool
    {
        foreach ($this->rows as $row) {
            if ($row['turn'] == $this->turn && $row['value'] === 'turnIntoPivot') return true;
        }
        return false;
    }

    //isRollingForIcon: rolling as the turn began - a roll row of this turn ('thisTurn') does not count
    private function isRollingForIcon(): bool
    {
        if ($this->agile) return false;
        $rolling = false;
        foreach ($this->rows as $row) {
            if ($row['turn'] != $this->turn) continue;
            if ($row['value'] === 'thisTurn' || $row['value'] === 'emergencyRoll') continue;
            if ($row['type'] === 'isRolling') $rolling = true;
            if ($row['type'] === 'roll' && $row['commit']) $rolling = !$rolling;
        }
        return $rolling;
    }

    //hasRolled: a roll row of this turn, or rolling as it began
    private function hasRolled(): bool
    {
        for ($i = $this->turnStart, $n = count($this->rows); $i < $n; $i++) {
            $row = $this->rows[$i];
            if ($row['turn'] == $this->turn && ($row['type'] === 'roll' || $row['type'] === 'isRolling')) return true;
        }
        return false;
    }

    private static function isPivotRow(array $row): bool
    {
        return $row['type'] === 'pivotleft' || $row['type'] === 'pivotright';
    }


    // =============================================================== extended turns (stage T5f-5, movement.js section "EXTENDED TURNS")

    //isExtendedTurnStart
    private static function isExtendedStartRow(array $row): bool
    {
        return $row['type'] === self::EXTEND_LEFT || $row['type'] === self::EXTEND_RIGHT;
    }

    //getExtendedTurnStart: this turn's begin row, or null
    private function extendedStart(): ?array
    {
        for ($i = $this->turnStart, $n = count($this->rows); $i < $n; $i++) {
            $row = $this->rows[$i];
            if ($row['turn'] == $this->turn && self::isExtendedStartRow($row)) return $row;
        }
        return null;
    }

    //getOwedExtendedTurn: LAST turn's begin row (the last of them), or null - the loaded rows hold turn N-1's (Movement's load window)
    private function owedExtended(): bool|array|null
    {
        //(stage T8: worked out once - last turn's rows are all loaded ones and never change; a copy keeps the answer)
        if ($this->owedMemo !== false) return $this->owedMemo;
        $owed = null;
        foreach ($this->rows as $row) {
            if ($row['turn'] == $this->turn - 1 && self::isExtendedStartRow($row)) $owed = $row;
        }
        return $this->owedMemo = $owed;
    }

    //isExtendedTurnOutstanding: a turn owed, and this turn has neither a cancellation nor a COMMITTED completion
    private function isExtendedOutstanding(): bool
    {
        if ($this->owedExtended() === null) return false;
        for ($i = $this->turnStart, $n = count($this->rows); $i < $n; $i++) {
            $row = $this->rows[$i];
            if ($row['turn'] != $this->turn) continue;
            if ($row['type'] === 'extendTurnCancel') return false;
            if ($row['commit'] && self::isTurn($row) && $row['value'] === 'extendedTurn') return false;
        }
        return true;
    }

    /* extendedTurnForbids - THE one predicate every manoeuvre gate asks with the row type it would create: true while an owed
       turn is outstanding (nothing comes before the completion), or after a begin this turn for a type on the server's list
       (Movement::$extendedTurnBlockedTypes - the MIRROR PAIR of the page's own; "a manoeuvre is a turn, a pivot or a roll"). */
    private function extendedForbids(string $type): bool
    {
        if ($this->isExtendedOutstanding()) return true;
        return $this->extendedStart() !== null && in_array($type, Movement::$extendedTurnBlockedTypes, true);
    }

    //getExtendedTurnCost / getExtendedTurnOwedTotal: the positive slots of a requirement, summed
    private static function owedTotal(array $slots): int
    {
        $total = 0;
        foreach ($slots as $amount) {
            if ($amount > 0) $total += (int)$amount;
        }
        return $total;
    }

    //getExtendedTurnRoles: what is still owed BY ROLE - the "either" slot, the aft pair (1 + 2), the side pair (3 + 4)
    private static function extendedRoles(array $still): array
    {
        $owed = function ($slot) use ($still) { return max(0, isset($still[$slot]) ? (int)$still[$slot] : 0); };
        return array('any' => $owed(0), 'rear' => $owed(1) + $owed(2), 'side' => $owed(3) + $owed(4));
    }

    /* getExtendedTurnRemainder: what a begin row left owed, by role - the snapshot in its value (written when it was committed;
       recomputing it would read this turn's criticals), or, only when that does not read, the row's own arrays. */
    private function extendedRemainder(array $begin): array
    {
        $snapshot = is_string($begin['value']) ? json_decode($begin['value'], true) : null;
        if (is_array($snapshot) && isset($snapshot['any'], $snapshot['rear'], $snapshot['side'])) {
            return array('any' => max(0, (int)$snapshot['any']), 'rear' => max(0, (int)$snapshot['rear']), 'side' => max(0, (int)$snapshot['side']));
        }
        foreach ($this->rows as $index => $row) {
            if ($row === $begin) return self::extendedRoles($this->stillRequired($index, false));
        }
        return array('any' => 0, 'rear' => 0, 'side' => 0);
    }

    /* getExtendedTurnCompletionRequirement: the roles mapped onto the thrusters doing each job NOW (the same two
       thrusterDirectionRequired calls a turn's requirement makes) - after a roll the side role lands on the other side's. */
    private function completionRequirement(array $begin): array
    {
        $roles = $this->extendedRemainder($begin);
        $right = ($begin['type'] === self::EXTEND_RIGHT);
        $required = array($roles['any'], null, null, null, null);
        $required[$this->directionRequired(self::DIR_MAIN, false, true)] = $roles['rear'];
        $required[$this->directionRequired($right ? self::DIR_PORT : self::DIR_STBD, false, true)] = $roles['side'];
        return $required;
    }

    /* getExtendedTurnCancelReason: why the owed turn cannot be completed, or null - the engine shorted since the begin (D9)
       first, then the payability dry run, then which it was: too little engine thrust for what is owed, or the thrusters. */
    private function extendedCancelReason(): ?string
    {
        $owed = $this->owedExtended();
        if ($owed === null) return null;
        if ($this->engineShortedSince((int)$owed['turn'])) return 'engineShorted';

        $required = $this->completionRequirement($owed);
        if ($this->canPayRequirement($required)) return null;
        $roles = $this->extendedRemainder($owed);
        return ($this->remainingEngineThrust() < $roles['any'] + $roles['rear'] + $roles['side']) ? 'thrust' : 'thrusters';
    }

    /* hasEngineShortedSince: a preturn speed change this turn (Movement::doStuckEngine's push), or an Engine Shorted critical on an
       engine from the begin's turn on - it always takes the engine offline, the push only on a high roll. */
    private function engineShortedSince(int $beginTurn): bool
    {
        foreach ($this->rows as $row) {
            if ($row['turn'] == $this->turn && $row['preturn'] && $row['type'] === 'speedchange') return true;
        }
        foreach ($this->ship->systems as $system) {
            if ($system->name !== 'engine') continue;
            foreach ($system->criticals as $critical) {
                if ($critical->phpclass === 'EngineShorted' && (int)$critical->turn >= $beginTurn) return true;
            }
        }
        return false;
    }

    /* canPayRequirement - THE PAYABILITY TEST, a dry run of the page's assignThrust (click() here), not a capacity formula: a
       scratch row paid greedily, the thrusters in ascending id cheapest first (First Thrust Ignored 1, Half Efficiency 2), the
       directions first, then the "either" slot - with the page's ceiling of twice a rating, not this class's own policy. */
    private function canPayRequirement(array $required): bool
    {
        $trial = clone $this;
        $last = $trial->rows[count($trial->rows) - 1];
        $trial->rows[] = $trial->newRow('extendTurnCheck', $last['q'], $last['r'], $last['speed'], $last['heading'], $last['facing'], $required, 0);
        $index = count($trial->rows) - 1;

        $order = array();
        $position = 0;
        foreach ($trial->thrusters as $id => $thruster) {
            if ($thruster['dead']) continue;
            $order[] = array(($thruster['fti'] ? 1 : 0) + ($thruster['half'] > 0 ? 2 : 0), $position++, $id);
        }
        usort($order, function ($a, $b) { return ($a[0] != $b[0]) ? $a[0] - $b[0] : $a[1] - $b[1]; });

        for ($guard = 0; $guard < 500; $guard++) {
            $still = $trial->stillRequired($index, false);
            if (self::owedTotal($still) <= 0) return true;
            $paid = false;
            foreach ($order as $entry) {
                if ($paid) break;
                if ($still[$trial->thrusters[$entry[2]]['direction']] > 0) $paid = $trial->click($index, $entry[2]);
            }
            foreach ($order as $entry) {
                if ($paid || $still[self::DIR_ANY] <= 0) break;
                $paid = $trial->click($index, $entry[2]);
            }
            if (!$paid) return false;
        }
        return false;
    }

    /* thrusterDirectionRequired: the thrusters that do a job on a ship flying bow-first do the opposite job on one
       flying stern-first (its heading in the aft half), and a rolled ship's sides are swapped.
       A GRAVITIC drive (stage T5d) differs only out of alignment - pivoted, flying neither bow- nor stern-first: there a
       SPEED CHANGE ($turnOrSlip false) is not reversed for the aft half but turned with the pivot (pivoted to port = going
       starboard-forward: the port thrusters push along the heading, the starboard ones against it); a turn or slip keeps
       the plain rule. $accel is the page's third argument: true for BOTH speed arrows (changeSpeed), false only for a
       pivot - which this class never orders. */
    private function directionRequired(int $direction, bool $accel = false, bool $turnOrSlip = false): int
    {
        if ($direction > 2 && $this->isRolled()) $direction = ($direction == self::DIR_PORT) ? self::DIR_STBD : self::DIR_PORT;

        $outOfAlignment = $this->gravitic && $this->isOutOfAlignment();
        if ($this->isGoingBackwards() && (!$this->gravitic || $turnOrSlip || !$outOfAlignment)) {
            switch ($direction) {
                case self::DIR_RETRO: $direction = self::DIR_MAIN; break;
                case self::DIR_MAIN: $direction = self::DIR_RETRO; break;
                case self::DIR_PORT: $direction = self::DIR_STBD; break;
                case self::DIR_STBD: $direction = self::DIR_PORT; break;
            }
        }

        if ($outOfAlignment && !$turnOrSlip) {
            if ($this->isPivotedPort()) { //the port thrusters do the main ones' job, the starboard ones the retros'
                switch ($direction) {
                    case self::DIR_RETRO: return $accel ? self::DIR_STBD : self::DIR_PORT;
                    case self::DIR_MAIN: return $accel ? self::DIR_PORT : self::DIR_STBD;
                    case self::DIR_PORT: return self::DIR_RETRO;
                    case self::DIR_STBD: return self::DIR_MAIN;
                }
            } else { //pivoted to starboard: the starboard thrusters do the main ones' job, the port ones the retros'
                switch ($direction) {
                    case self::DIR_RETRO: return $accel ? self::DIR_PORT : self::DIR_STBD;
                    case self::DIR_MAIN: return $accel ? self::DIR_STBD : self::DIR_PORT;
                    case self::DIR_PORT: return self::DIR_MAIN;
                    case self::DIR_STBD: return self::DIR_RETRO;
                }
            }
        }

        return $direction;
    }

    //isPivotedPort: out of alignment with the heading one or two hex sides to starboard of the bow - the bow turned to port of the course
    private function isPivotedPort(): bool
    {
        if (!$this->isOutOfAlignment()) return false;
        $last = $this->lastCommitted();
        return Mathlib::addToHexFacing($last['facing'], 1) == $last['heading'] || Mathlib::addToHexFacing($last['facing'], 2) == $last['heading'];
    }


    // =============================================================== JUDGING A SUBMISSION (ORDER_VALIDATION_PLAN.md Stage 7b)
    /* The server used to trust a Movement commit's rows: Movement::validateThrustPayment checks only that a row's OWN stated
       requirement was paid (tests/security/movementBypassProbe.php: a turn stating cost 0, a forged forced turn, unpaid speed
       changes, a heading changed on a plain move, a thruster at 3x its rating, six turns in one hex). judge() replays the posted
       rows through this class: each order is GIVEN through apply() - the page's gate decides - with the posted row as the one
       under judgement ($posted), so every payment path judges the POSTED thrust instead of paying itself. The row the page
       would build must match the posted one; the payment must meet the page's rules. */

    //Officers' special orders: judged by their own validators (Officers::validateCharge, Officers::validateRedline, MoveLock) - judging stops at them.
    private static $officerOrders = array('charge', 'redline', 'gravRotate');

    /* Would DBManager::submitMovement store this row? This turn's, and not a preturn row, a start, a deploy that already has a
       database id (an echo) or a forced jink (the Gravitic Augmenter's, re-added at every load). ⚠️ MIRROR of submitMovement's skips. */
    public static function isStoredRow(MovementOrder $move, int $turn): bool
    {
        if ($move->turn != $turn || $move->type == 'start' || $move->preturn) return false;
        if ($move->type == 'deploy' && (int)$move->id > 0) return false;
        if ($move->type == 'jink' && !empty($move->forced)) return false;
        return true;
    }

    /* Judge a Movement commit. $ship: the AUTHORITATIVE unit, its stored movement as loaded (this turn's preturn rows and the
       loader's forced jinks with it); $submitted: the posted MovementOrders. Only rows submitMovement stores are judged.
       Returns array('refused' => index in $submitted of the first row refused - count($submitted) when the rows stop short of
       the unit's speed - or null, 'reason' => why, 'unmodelled' => why the unit or the rest of its move is not judged, or null).
       $riders (M1/M14 Task 7): the units attached to $ship (riders()). A HOST is judged only when they are given - the page's turn
       cost adds its non-flight riders', so judged without them a host's turn would read as a row the page does not build; until the
       caller passes them (handlers/movement.php judgeMovement does not), a host stays 'unmodelled', as before. */
    public static function judge(BaseShip $ship, array $submitted, int $turn, ?array $riders = null): array
    {
        $verdict = array('refused' => null, 'reason' => null, 'unmodelled' => null);
        $turn = (int)$turn;
        $submitted = array_values($submitted);

        $stores = false;
        foreach ($submitted as $move) if (self::isStoredRow($move, $turn)) $stores = true;
        if (!$stores) return $verdict; //nothing would be stored: nothing to judge

        $why = self::unsupportedHullReason($ship);
        if ($why === null && !empty($ship->attached)) $why = 'riding another unit';
        if ($why === null && !empty($ship->hasAttached) && $riders === null) $why = "carrying another unit (the page's turn cost adds its riders' - not given)";
        if ($why === null && !$ship->getLastTurnMovement($turn)) $why = 'no row before this turn';
        if ($why !== null) {
            $verdict['unmodelled'] = $why;
            return $verdict;
        }

        $mover = new ShipMover($ship, $turn, 0, is_array($riders) ? $riders : array());
        $mover->judgeAllowances();
        $forced = array_slice($mover->rows, $mover->loadedCount); //the page's own at activation: the forced pivot, the extended-turn cancel

        foreach ($submitted as $index => $move) {
            if (!self::isStoredRow($move, $turn)) continue;
            $type = self::word($move->type);
            if (!empty($move->forced)) {
                $want = array_shift($forced);
                if ($want === null || !self::sameGeometry($want, self::rowFromOrder($move))) {
                    return self::refusal($verdict, $index, "row $index '$type': a forced row the turn does not make");
                }
                continue;
            }
            if ($move->type === 'end') {
                /* The page never posts one: it is the closing row of the straight tail the server's own validators rebuild
                   (validateThrustPayment, validateExtendedTurn) before the judge runs. Kept where nothing moves: the full
                   speed used and the unit where, and as, the turn left it. */
                $here = $mover->rows[count($mover->rows) - 1];
                $here['type'] = 'end';
                if ($mover->hasJumpedOut() || $mover->remainingMovement() > 0 || !self::sameGeometry($here, self::rowFromOrder($move))) {
                    return self::refusal($verdict, $index, "row $index 'end': not where, or as, the move ends");
                }
                continue;
            }
            if (in_array($move->type, self::$officerOrders, true)) {
                $verdict['unmodelled'] = "an officer's order ('$type', row $index) - the rest of the move is not judged";
                return $verdict;
            }
            $why = null;
            $next = $mover->judgeRow($move, $why);
            if ($next === null) return self::refusal($verdict, $index, "row $index '$type': $why");
            $mover = $next;
        }

        if (!$mover->hasJumpedOut() && $mover->remainingMovement() > 0) {
            return self::refusal($verdict, count($submitted), 'the move stops ' . $mover->remainingMovement() . ' hex(es) short of its speed');
        }
        return $verdict;
    }

    private static function refusal(array $verdict, $index, string $why): array
    {
        $verdict['refused'] = (int)$index;
        $verdict['reason'] = (string)$why;
        return $verdict;
    }

    //Client text, safe for a log line
    private static function word(string $text): string
    {
        return substr(preg_replace('/[^A-Za-z0-9 _-]/', '', is_scalar($text) ? (string)$text : gettype($text)), 0, 24);
    }

    /* What the page allows a flight that this class's own plotting leaves out (canJink): an Expert Pilot's free levels, beyond the
       jinking limit, and Scout Penetration's one extra level. ⚠️ MIRROR of officers.freeJinks (PILOT_FREE_JINK 1) and
       fighterMissions.extraJinkLevels (JS). */
    private function judgeAllowances(): void
    {
        if (!$this->flight) return;
        $this->freeJinks = (int)Officers::servingCount($this->ship, 'OFF_PILOT', $this->turn);
        $this->jinkLimit += $this->freeJinks;
        if (FighterMissions::isEligible($this->ship)) {
            $mission = FighterMissions::missionOn($this->ship, $this->turn);
            if ($mission['m'] === 'SCOUT') $this->jinkLimit += FighterMissions::SCOUT_JINK;
        }
    }

    private static function sameGeometry(array $a, array $b): bool
    {
        if ($a['type'] !== $b['type']) return false;
        foreach (array('q', 'r', 'speed', 'heading', 'facing') as $field) if ((int)$a[$field] !== (int)$b[$field]) return false;
        return true;
    }

    /* One posted order: given on a copy of this mover, as each action it could be (a speed change: accel, then decel; a pivot row:
       either arrow - the row of a stop is the opposite pivot). Returns the copy with the row taken, or null with $why. A reason
       found after the row's geometry matched (its payment) is told before a gate's refusal, and that before a mismatch. */
    private function judgeRow(MovementOrder $move, &$why): ?ShipMover
    {
        $posted = self::rowFromOrder($move);
        $actions = $this->actionsFor($posted);
        if ($actions === null) {
            $why = 'not an order the page gives in the Movement phase';
            return null;
        }
        $reasons = array('payment' => null, 'gate' => null, 'geometry' => null);
        foreach ($actions as $action) {
            $trial = clone $this;
            $trial->posted = $posted;
            $trial->judgeWhy = null;
            $kind = 'gate';
            if ($trial->give($action)) {
                $why = $trial->differsFromPosted(count($trial->rows) - 1, true);
                $kind = 'geometry';
                if ($why === null && !$trial->paysWith($action) && self::thrustOf($posted['assignedThrust']) > 0) {
                    $why = 'thrust assigned to a row that takes none';
                    $kind = 'payment';
                }
                if ($why === null) {
                    $trial->posted = null;
                    return $trial;
                }
            } else {
                $why = $trial->judgeWhy;
                if ($why !== null) $kind = $trial->judgeKind;
                else $why = "the page does not offer it here (turn delay " . $this->currentTurnDelay() . ', thrust left ' . $this->remainingEngineThrust()
                    . ', speed ' . $this->speed() . ')';
            }
            if ($reasons[$kind] === null) $reasons[$kind] = $why;
        }
        $why = $reasons['payment'] ?? $reasons['gate'] ?? $reasons['geometry'];
        return null;
    }

    //The actions a posted row can be, or null when the page posts no such order in the Movement phase
    private function actionsFor(array $posted): ?array
    {
        $value = $posted['value'];
        switch ($posted['type']) {
            case 'speedchange': return array(self::ACCEL, self::DECEL);
            case 'turnleft':
            case 'turnright':
                $right = ($posted['type'] === 'turnright');
                if ($value === 'extendedTurn') return array(self::COMPLETE_EXTENDED);
                if ($value === 'turnIntoPivot') return array($right ? 'intopivotright' : 'intopivotleft');
                if ($this->flight && $this->gravitic) return array($right ? self::TURN_RIGHT : self::TURN_LEFT, $right ? 'gravturnright' : 'gravturnleft');
                return array($right ? self::TURN_RIGHT : self::TURN_LEFT);
            case 'slipleft': return array(self::SLIP_LEFT);
            case 'slipright': return array(self::SLIP_RIGHT);
            case 'move': return array(self::MOVE);
            case 'pivotleft':
            case 'pivotright': return array(self::PIVOT_LEFT, self::PIVOT_RIGHT);
            case 'roll': return array($value === 'emergencyRoll' ? 'emergencyroll' : self::ROLL);
            case self::EXTEND_LEFT: return array(self::EXTEND_LEFT);
            case self::EXTEND_RIGHT: return array(self::EXTEND_RIGHT);
            case 'jink': return array($this->flight ? self::JINK : 'shipjink');
            case 'halfPhase': return array('halfphase');
            case self::JUMP_OUT: return array(self::JUMP_OUT);
        }
        return null;
    }

    //Give one action while judging: apply()'s, or a row the page gives that this class never plots
    private function give(string $action): bool
    {
        switch ($action) {
            case 'shipjink': return $this->shipJink();
            case 'halfphase': return $this->halfPhase();
            case 'intopivotleft': return $this->turnIntoPivot(false);
            case 'intopivotright': return $this->turnIntoPivot(true);
            case 'emergencyroll': return $this->emergencyRoll();
            case 'gravturnleft': return $this->graviticFlightTurn(false);
            case 'gravturnright': return $this->graviticFlightTurn(true);
            case self::JUMP_OUT: return $this->judgedJumpOut();
        }
        return $this->apply($action, 0);
    }

    //Does this action's row take thrust? (a move and a jump-out never do)
    private function paysWith(string $action): bool
    {
        return $action !== self::MOVE && $action !== self::JUMP_OUT;
    }

    private static function thrustOf(array $assigned): int
    {
        $total = 0;
        if (is_array($assigned)) foreach ($assigned as $amount) if (is_numeric($amount)) $total += abs($amount + 0);
        return $total;
    }

    /* The row the page builds ($index, just added) against the posted one: type, hex, speed, heading, facing, value (an extended
       begin's value is the payment's, judged in takePostedBegin), and a requirement no lower in total or in any direction. */
    private function differsFromPosted(int $index, bool $withValue): ?string
    {
        $built = $this->rows[$index];
        $posted = $this->posted;
        if ($built['type'] !== $posted['type']) return "the page writes a '" . $built['type'] . "' row here";
        foreach (array('q', 'r', 'speed', 'heading', 'facing') as $field) {
            if ((int)$built[$field] !== (int)$posted[$field]) return "$field " . (int)$posted[$field] . ' where the page writes ' . (int)$built[$field];
        }
        if ($withValue && !self::isExtendedStartRow($built) && (string)$built['value'] !== (string)$posted['value']) {
            return "value '" . self::word($posted['value']) . "' where the page writes '" . self::word($built['value']) . "'";
        }
        $page = self::slots5($built['requiredThrust']);
        $stated = self::slots5($posted['requiredThrust']);
        $lower = (array_sum($stated) < array_sum($page) - 1e-9);
        for ($d = 0; $d <= 4; $d++) {
            if ($stated[$d] < 0) $lower = true; //a negative slot would buy turn-delay thrust for nothing
            if ($d > 0 && $stated[$d] < $page[$d] - 1e-9) $lower = true;
        }
        if ($lower) return 'states thrust ' . json_encode($stated) . ' where the page asks ' . json_encode($page);
        return null;
    }

    //A requirement as five numeric slots (any, retro, main, port, starboard); a missing or non-numeric slot reads 0
    private static function slots5(array $slots): array
    {
        $out = array(0, 0, 0, 0, 0);
        if (!is_array($slots)) return $out;
        foreach ($slots as $i => $v) {
            if (is_numeric($i) && $i >= 0 && $i <= 4 && is_numeric($v)) $out[(int)$i] = $v + 0;
        }
        return $out;
    }

    private function judgedRefusal(string $why, string $kind): bool
    {
        array_pop($this->rows);
        $this->judgeWhy = $why;
        $this->judgeKind = $kind;
        return false;
    }

    /* JUDGING's payment, in place of payLastRow / jink's own: the row just built ($index) takes the posted requirement (no lower
       than its own - differsFromPosted) and the posted thrust, which must meet the page's rules (paymentProblem). */
    private function takePosted(int $index): bool
    {
        $differs = $this->differsFromPosted($index, true);
        if ($differs !== null) return $this->judgedRefusal($differs, 'geometry');
        $this->rows[$index]['requiredThrust'] = self::slots5($this->posted['requiredThrust']);
        $why = null;
        $assigned = $this->postedThrust($why);
        if ($assigned === null) return $this->judgedRefusal($why, 'payment');
        $this->rows[$index]['assignedThrust'] = $assigned;
        $why = $this->paymentProblem($index, true);
        if ($why !== null) return $this->judgedRefusal($why, 'payment');
        $this->rows[$index]['commit'] = true;
        return true;
    }

    /* An extended turn's BEGIN (doBeginExtendedTurn / setExtendedTurn): never paid in full - a quarter of the whole at least, a point
       short of it at most (D2, D3) - and its value the snapshot of what that payment leaves owed, by role. */
    private function takePostedBegin(int $index): bool
    {
        $differs = $this->differsFromPosted($index, false);
        if ($differs !== null) return $this->judgedRefusal($differs, 'geometry');
        $this->rows[$index]['requiredThrust'] = self::slots5($this->posted['requiredThrust']);
        $why = null;
        $assigned = $this->postedThrust($why);
        if ($assigned === null) return $this->judgedRefusal($why, 'payment');
        $this->rows[$index]['assignedThrust'] = $assigned;
        $why = $this->paymentProblem($index, false);
        if ($why !== null) return $this->judgedRefusal($why, 'payment');

        $cost = self::owedTotal($this->rows[$index]['requiredThrust']);
        $owed = self::extendedRoles($this->stillRequired($index, false));
        $paid = $cost - ($owed['any'] + $owed['rear'] + $owed['side']);
        if ($paid < (int)ceil($cost / 4) || $paid > $cost - 1) {
            return $this->judgedRefusal("an extended turn begun with $paid of $cost paid (a quarter to one short of it)", 'payment');
        }
        $snapshot = is_string($this->posted['value']) ? json_decode($this->posted['value'], true) : null;
        if (!is_array($snapshot) || (int)($snapshot['any'] ?? -1) !== $owed['any'] || (int)($snapshot['rear'] ?? -1) !== $owed['rear']
            || (int)($snapshot['side'] ?? -1) !== $owed['side']) {
            return $this->judgedRefusal("its value states owed '" . self::word($this->posted['value']) . "' where the payment leaves " . json_encode($owed), 'payment');
        }
        $this->rows[$index]['value'] = $this->posted['value'];
        $this->rows[$index]['commit'] = true;
        return true;
    }

    /* The posted assignedThrust as id => whole amount, or null with $why: a ship's through its working thrusters only, a flight's
       from its pool (slot 0). Nulls and zeros (a JavaScript array's holes) are dropped. */
    private function postedThrust(&$why): ?array
    {
        $out = array();
        $given = is_array($this->posted['assignedThrust']) ? $this->posted['assignedThrust'] : array();
        foreach ($given as $id => $amount) {
            if ($amount === null || $amount === '' || $amount === false) continue;
            if (!is_numeric($amount) || $amount + 0 < 0 || floor($amount + 0) != $amount + 0 || !is_numeric($id)) {
                $why = 'thrust that is not a whole amount through a system';
                return null;
            }
            $amount = (int)$amount;
            if ($amount === 0) continue;
            $id = (int)$id;
            if ($this->flight) {
                if ($id !== self::DIR_ANY) {
                    $why = "a flight's thrust in slot $id (it pays from its pool, slot 0)";
                    return null;
                }
            } else if (!isset($this->thrusters[$id]) || $this->thrusters[$id]['dead']) {
                $why = "thrust through system #$id, not a working thruster of this unit";
                return null;
            }
            $out[$id] = $amount;
        }
        return $out;
    }

    /* The page's payment rules for the row at $index, its posted thrust in place: every thruster within twice its rating (assignThrust's
       ceiling); the requirement met (doneAssignThrust) unless $mustBePaid is false (an extended begin); the engine's thrust for the turn
       not overdrawn; a turn's extra thrust never bought below a delay of 1 (the last extra point clicked with a delay of 2 or more). */
    private function paymentProblem(int $index, bool $mustBePaid): ?string
    {
        $row = $this->rows[$index];
        if ($this->flight) {
            $paid = (int)($row['assignedThrust'][self::DIR_ANY] ?? 0);
            $cost = $row['requiredThrust'][self::DIR_ANY] ?? 0;
            if ($mustBePaid && $paid < $cost - 1e-9) return "paid $paid of $cost";
        } else {
            foreach ($row['assignedThrust'] as $id => $amount) {
                $carried = $this->channeledEffective($id);
                if ($carried > 2 * $this->thrusters[$id]['output']) return "thruster #$id carries $carried this turn, over twice its rating of " . $this->thrusters[$id]['output'];
            }
            $still = $this->stillRequired($index, false);
            if ($mustBePaid) {
                foreach ($still as $owed) if ($owed > 1e-9) return 'unpaid: still owes ' . json_encode($still);
            }
            if (self::isTurn($row) && $still[self::DIR_ANY] < 0 && $this->turnDelayOfRow($index, 1) < 2) {
                return 'extra thrust that takes the turn delay below 1';
            }
        }
        if ($this->remainingEngineThrust() < 0) return 'the engine overdrawn by ' . (-$this->remainingEngineThrust());
        return null;
    }

    // --------------------------------------------------------------- rows the page gives that this class never plots (judging only)

    /* doJink for a SHIP (canJink): a hull with a jinking limit, a level at a time up to it, its pivot cost a level (times the nebula's
       multiplier) through the thrust panel. */
    private function shipJink(): bool
    {
        if ($this->flight || $this->hasJumpedOut() || $this->extendedForbids('jink')) return false;
        $limit = (int)($this->ship->jinkinglimit ?? 0);
        if ($limit <= 0 || $this->remainingEngineThrust() < 1 || $this->jinking() + 1 > $limit) return false;
        $mult = TacGamedata::$nebulaPresent ? (int)Nebula::jinkCostMultiplier($this->ship) : 1;
        $last = $this->lastCommitted();
        $this->rows[] = $this->newRow('jink', $last['q'], $last['r'], $last['speed'], $last['heading'], $last['facing'], array($this->pivotCost * $mult, 0, 0, 0, 0), 1);
        return $this->payLastRow(0);
    }

    /* canHalfPhase / doHalfPhase: a hull with halfPhaseThrust, once a turn, the thrust for it left, its phase drive ('jumpEngine')
       undamaged and powered, two undamaged BioThrusters; the whole cost through the main thrusters, nothing else changed. */
    private function halfPhase(): bool
    {
        $cost = (int)($this->ship->halfPhaseThrust ?? 0);
        if ($cost <= 0 || $this->hasJumpedOut() || $this->extendedForbids('halfPhase')) return false;
        foreach ($this->rows as $row) if ($row['turn'] == $this->turn && $row['type'] === 'halfPhase') return false;
        if ($cost > $this->remainingEngineThrust()) return false;
        $drive = $this->ship->getSystemByName('jumpEngine');
        if (!$drive || $drive->getTotalDamage() > 0 || $drive->isOfflineOnTurn($this->turn)) return false;
        $fresh = 0;
        foreach ($this->ship->systems as $system) if ($system->name === 'BioThruster' && $system->getTotalDamage() == 0) $fresh++;
        if ($fresh < 2) return false;
        $last = $this->rows[count($this->rows) - 1];
        $this->rows[] = $this->newRow('halfPhase', $last['q'], $last['r'], $last['speed'], $last['heading'], $last['facing'], array(0, 0, $cost, 0, 0), 0);
        return $this->payLastRow(0);
    }

    /* canTurnIntoPivot / doIntoPivotTurn: a ship out of alignment, its turn delay met, the turn's price in thrust, turning its heading
       onto its facing (or the reverse of it, flying backwards) - a turn row with value 'turnIntoPivot', priced as any turn. */
    private function turnIntoPivot($right): bool
    {
        if ($this->flight || $this->hasJumpedOut() || $this->extendedForbids($right ? 'turnright' : 'turnleft')) return false;
        if ($this->maneuverBlocked) return false; //M1/M14 Task 7: isManeuverBlockedByAttachment
        if (!$this->isOutOfAlignment()) return false;
        if ($this->isRolling() && !$this->gravitic) return false;
        if ($this->currentTurnDelay() > 0) return false;
        if ($this->remainingEngineThrust() < max(1, $this->turnCost()) + $this->lcvSurcharge) return false;
        $committed = $this->lastCommitted();
        $turned = Mathlib::addToHexFacing($committed['facing'], $right ? -1 : 1);
        if ($turned != $committed['heading'] && $turned != Mathlib::addToHexFacing($committed['heading'], 3)) return false;

        $last = $this->rows[count($this->rows) - 1];
        $heading = $this->isGoingBackwards() ? Mathlib::addToHexFacing($last['facing'], 3) : $last['facing'];
        $this->rows[] = $this->newRow($right ? 'turnright' : 'turnleft', $last['q'], $last['r'], $last['speed'], $heading, $last['facing'],
            $this->turnRequirement($right), 'turnIntoPivot');
        return $this->payLastRow(0);
    }

    /* canEmergencyRoll / doEmergencyRoll: a ship (not an OSAT) that is pivoting and not gravitic, the roll rules (one a turn unless
       agile; a roll carried over may always be stopped), its roll cost - a roll row with value 'emergencyRoll'. */
    private function emergencyRoll(): bool
    {
        if ($this->flight || !empty($this->ship->osat) || $this->hasJumpedOut() || $this->extendedForbids('roll')) return false;
        if ($this->maneuverBlocked) return false; //M1/M14 Task 7: isManeuverBlockedByAttachment
        if ($this->adrift || $this->engineDestroyed || $this->rollCost > $this->remainingEngineThrust()) return false;
        $rolling = $this->isRolling();
        if (!$this->isRollingForIcon() && $rolling) return false;
        if (!$rolling) {
            if (!$this->agile && $this->hasRolled()) return false;
            if ($this->isPivoting() === 'no' || $this->gravitic) return false;
        }
        $last = $this->rows[count($this->rows) - 1];
        $this->rows[] = $this->newRow('roll', $last['q'], $last['r'], $last['speed'], $last['heading'], $last['facing'], array($this->rollCost, 0, 0, 0, 0), 'emergencyRoll');
        return $this->payLastRow(0);
    }

    /* canGraviticTurn / doGraviticTurn: a GRAVITIC FLIGHT out of alignment (or flying backwards) may turn with its facing kept off its
       heading - both step together (doNormalTurn(ship, right, true)); every other gate and the cost are an ordinary turn's (canTurn). */
    private function graviticFlightTurn(bool $right): bool
    {
        if (!$this->flight || !$this->gravitic) return false;
        if ($this->maneuverBlocked) return false; //M1/M14 Task 7: isManeuverBlockedByAttachment
        if (!$this->isGoingBackwards() && !$this->isOutOfAlignment()) return false;
        return $this->turn($right, 0, true);
    }

    /* A jump-out row while judging: its vortex and entry are Movement::validateJumpOutSubmission's (it runs first); here only that
       nothing comes after it, it changes nothing, and it is not given while an owed extended turn waits. */
    private function judgedJumpOut(): bool
    {
        if ($this->hasJumpedOut() || $this->extendedForbids(self::JUMP_OUT)) return false;
        $last = $this->rows[count($this->rows) - 1];
        $row = $this->newRow(self::JUMP_OUT, $last['q'], $last['r'], $last['speed'], $last['heading'], $last['facing'], array(null, null, null, null, null), $this->posted['value']);
        $row['commit'] = true;
        $this->rows[] = $row;
        return true;
    }
}

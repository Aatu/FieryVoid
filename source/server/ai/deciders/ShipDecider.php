<?php declare(strict_types=1);
/**
 * CPU opponent - where a SHIP goes (TACTICAL_AI_PLAN.md sections 5.4 and 10.7, stages T5a-T5c).
 *
 * The moves are ShipMover's: every plan it offers is one the page accepts (tests/ai/
 * shipMoverHarness.php replays them through movement.js). ShipMover finds every place the ship can
 * end this turn - a few dozen for a capital ship, a few hundred for a nimble one - and this class
 * scores each END STATE (hex, facing, heading, speed) in named terms (principle P7). The fire terms
 * are in "value removed" - expected damage times what a point of the unit hit is worth (its value
 * over the damage that finishes it), as FireDecider and FlightDecider count it - and come from the
 * real hit formula (AIView::estimate), never a formula of the bot's own:
 *
 *   offence    this turn's direct fire from the end hex and facing: each loaded gun at the enemy it
 *              does most to, arcs and line of sight asked, every unit where it will stand at the Fire
 *              phase (AIView::atFireTime - a unit yet to move flies straight on, and fire at it counts
 *              MOVE_UNMOVED_OFFENCE: it may yet turn away). No target counts past the damage that
 *              finishes it (removed()), and the ship's own loss stops at its whole value (lost());
 *   launchers  next turn's ballistic launches. A launch is made in Initial Orders from where Movement
 *              left the ship, so the end state decides which launchers bear (the user's note on game
 *              4701: a missile cruiser held course with three racks out of arc) - MOVE_LAUNCH_WEIGHT;
 *   danger     the enemy's fire at the ship there, MOVE_DANGER_WEIGHT against its own - "best trade",
 *              the user's ruling of 2026-11-16 - from the guns loaded this turn (next turn's terms: by
 *              then), as the bot's own are counted. A unit that has moved fires with its arcs. One yet to
 *              move is MORE dangerous (user, 2026-11-19): it sees where the ship ended, so every gun of
 *              it counts at MOVE_UNMOVED_DANGER and the section it hits leans to the ship's worst
 *              (AIView::exposureUnmoved). Each enemy's fire is weighed by the section it meets
 *              (AIView::exposure): a damaged section counts more, a destroyed one - the hit then goes into
 *              the primary structure - far more. A mine is not an enemy here: Hazards prices it;
 *   next turn  the same trade a turn on with everybody flying straight on (MOVE_NEXT_TURN_WEIGHT; both
 *              sides at the same weight - next turn's initiative is unknown): it keeps a ship from flying
 *              past its enemy for one good volley, and brings it in when this turn's guns reach nothing. A
 *              slow gun that fires this turn is not counted again;
 * and the SHAPING terms, in hexes, each worth MOVE_HEX_VALUE of the ship's own value - enough to
 * decide where the fire is slight or even, too little to buy a bad trade:
 *   closing    each hex to the nearest enemy (MOVE_CLOSING_PER_HEX) - the pursuit question of stage
 *              T2, ruled into T5. Always counted: as an on/off term (only with nothing in reach) one
 *              end state with a token shot turned it off for all, and ships drifted away;
 *   formation  each hex beyond MOVE_FORMATION_RANGE from the nearest of the bot's other ships - a loose
 *              formation, the user's ruling;
 *   speed      each point above the comfortable speed of the ship's size, or below MOVE_MIN_SPEED; a
 *              great deal for each point above the SAFE speed - the fastest at which one turn costs at
 *              most MOVE_SAFE_TURN_SHARE of the ship's thrust (user, 2026-11-19: Omegas at 7 and 8 were "too
 *              fast to safely manoeuvre"; only a kill or escaping heavy damage pays for it); more again above
 *              the speed at which a whole turn's thrust no longer pays for a turn (ShipMover::fastestTurnable).
 *              Since 2026-11-29 (plan 10.14, the skill 'engageSpeed') that great deal starts lower near the enemy: within
 *              MOVE_ENGAGE_RANGE at the ENGAGEMENT speed (engagementSpeed - the speed the ship manoeuvres well at), further
 *              off at what it can still brake down to that by the time it gets inside (engageCeiling); since 2026-12-18 (plan
 *              10.21, the skill 'closeIn') that zone is nearer for a ship out of its own range (closeZone);
 *   plainness  a little for each manoeuvre, so the plainest plan wins among equals;
 * and the BOARD (Hazards, stage T5c): a blocked hex entered, ending off the map or heading off it, which
 * outweigh everything; and, priced in value, a drifting field's overrun at the end hex, meteor swarms
 * entered, and the mines the bot can see.
 *
 * TURN SHORTENING (user, 2026-11-19): ShipMover also offers each turn with all the extra thrust it can
 * take (the double turns a shortened delay allows); the plan chosen then has its LAST turn shortened with
 * thrust that would otherwise go unused, within the ratings (ShipMover::shortened).
 *
 * The decision is made on the bot's own MASKED view of the game (principle P2).
 *
 * GRAVITIC hulls (stage T5d) are scored like any other: ShipMover plots them by the page's gravitic
 * rules.
 *
 * PIVOTS AND ROLLS (stage T5e), by the seat's level - the user's notes of 2026-11-19: rare, advanced moves.
 * Every level STOPS a pivot or roll carried over from last turn (the search tries the stop; leaving one
 * running costs MOVE_COST_LEFT_RUNNING). HARD tries, on the end of its best plans, a pivot started and
 * stopped the same turn either way (an agile hull's single and double pivots) and a roll; NORMAL only the
 * roll that frees the turn it wants next turn (the thruster swap); EASY neither (variants()). Each is priced
 * by the engine's -3 on this turn's fire, its cost, ending out of alignment without a gravitic drive (by the
 * share of the ship expected to survive - never below the share of its combat value it has left: "desperate"
 * needs damage), next turn with the sides a roll swaps, and the turn it frees. A PIVOT pays for itself this
 * turn: its next-turn terms are taken from its seed's facing (self-play showed fresh ships pivoting on turn 1
 * for a straight-on projection's sake).
 *
 * LEVELS (stage T5f): the view's skills (AIView::skill, AIConfig::SKILLS) decide what the ship tries and how it weighs it -
 * turn shortening, the overspeed cost, what an enemy yet to move counts for, the pivots and rolls above, Easy's score noise,
 * and whether a target's health is its primary alone (Easy) or its primary plus the section the ship's hits go through
 * (targetsFrom - the user's ruling on game 4774). Since stage T5f-7 an enemy SHIP yet to move stands where the level forecasts it
 * (EnemyForecast, set on the view by MoveDecider) instead of straight on - for every term, this turn's and next turn's.
 *
 * DECISION TIME (stage T5f-8): next turn's terms are asked only of the MOVE_NEXT_TURN_PLANS best end states by this turn's score
 * (judgeAll's two passes), and each ship has MOVE_DECISION_SECONDS of CPU time - the search, then each pass, stops when its share
 * is spent, with the plainest plans found and at least one judged whole.
 *
 * HARD's fleet focus and the one-ply reply (stage T5f-3; the reply rebuilt both-sided at T5f-6 and off at every level): focusFactor
 * and the bestReply branch of fireTerms. Interception is not counted here: it changes how much a volley does, hardly where it is
 * best fired from.
 */
class ShipDecider
{
    //One line per ship moved by the last orders(), for tac_ai_log.
    public static $last = array();
    //(plan 10.21) the engagement-speed zone of the last rows() (closeZone) - for the harness
    public static $lastZone = null;

    public static function reset(): void
    {
        self::$last = array();
        self::$lastZone = null;
    }

    /* Stage T5f-8 (brought forward from T8 - the user, 2026-11-20: "move forward the decision time-improvements currently in Stage
       T8 to compensate for the increased work"): harness overrides of AIConfig::MOVE_NEXT_TURN_PLANS and MOVE_DECISION_SECONDS -
       null = AIConfig's; a budget of 0 = none (the levels harness: a plan must not depend on the machine). Nothing in a game sets
       them. */
    public static $nextTurnPlans = null;
    public static $budget = null;
    /* Stage T8: this decision's share of its SUBMISSION's CPU time (AIConfig::MOVE_SUBMISSION_SECONDS), set by MoveDecider around
       each unit and cleared again - the budget is then the lesser of the two. Null = no share; ignored where the budget is off. */
    public static $share = null;
    /* Stage T6c: null, or callable(array $plan): bool - the only plans rows() may choose from (a jump: JumpDecider). rows() returns
       null when the filter leaves none. Set around one rows() call and cleared again. */
    public static $planFilter = null;
    /* What the last rows() did: 'plans' found, 'judgedNow' (this turn's terms), 'judgedNext' (next turn's too - judged whole),
       'variants' judged whole, 'cut' (the budget stopped the search or the judging), 'choice' (the end state chosen, endKey()),
       'seconds' (CPU). And every rows() of the process by level - the self-play harness reads and empties it. */
    public static $lastTiming = array();
    public static $timings = array();

    /* Stage T8 (decision time, plan section 12 item 4): the ship's guns' expected damage at each enemy from ONE HEX, arcs left out
       (AIView::estimate with $needArc false) - per ship decision. What a gun does from a hex does not depend on which way the ship
       points there, only whether its arc holds the target (checked: 3,888 gun / target pairs, the shooter turned through all six
       facings, none differed), and the end states of a search share their hexes several facings apiece - so each hex is priced
       once and each facing only asks the arcs. Keyed by the board ('now' = the Fire phase, 'next' = a turn on), the hex and what
       else stands on the shooter's own rows (this turn's pivots and rolls; a turn on, its speed, heading and swapped sides). */
    private static $arcFree = array();
    //(2026-11-26) the same, a gun's hit CHANCE at an enemy from one hex, arcs left out - asked only for the committed test (fireTerms)
    private static $arcFreeChance = array();
    /* (2026-12-18, plan 10.19) Hard's one-ply reply with the skill 'readEW': what the side absorbs of an enemy's fire with it on its reply
       hex (ReadEW::absorbedAt), by "enemy index|reply hex" - the side stands where the Fire phase finds it for the whole decision, so a reply
       hex many ends share is asked once. */
    private static $replyAbsorb = array();

    /* The rows for one ship: the ShipMover plan whose end state scores best. $view is the bot's masked view of the Movement
       phase - its level's skills (stage T5f: AIView::skill) decide what the ship may try and how it weighs it; $hazards the
       board, built once for the decision. */
    public static function rows(AIView $view, ShipMover $mover, BaseShip $ship, Hazards $hazards): ?array
    {
        //Stage T5f-8: the ship's CPU time - the search stops at its MOVE_SEARCH_SHARE, this turn's terms at MOVE_JUDGE_SHARE.
        $started = AIConfig::cpuSeconds();
        $budget = self::budgetSeconds();
        $clock = ($budget > 0) ? array($started + $budget * AIConfig::MOVE_JUDGE_SHARE, $started + $budget) : null;
        self::$arcFree = array();
        self::$arcFreeChance = array();
        self::$replyAbsorb = array();
        $timing = array('plans' => 0, 'judgedNow' => 0, 'judgedNext' => 0, 'variants' => 0, 'cut' => false, 'choice' => null, 'seconds' => 0.0, 'budget' => $budget);

        $plans = self::candidates($mover, $view->skill('shortening'), (bool)$view->skill('extendedTurns'),
            ($budget > 0) ? $started + $budget * AIConfig::MOVE_SEARCH_SHARE : null, $timing['cut']);
        /* Stage T6c: only the plans a caller allows (JumpDecider - the end states where a jump vortex can be declared, then the
           one that ends in it through its mouth). None left: null, and the caller decides without the filter. */
        if (self::$planFilter !== null) {
            $plans = array_values(array_filter($plans, self::$planFilter));
            if (count($plans) == 0) {
                self::timed($view, $timing, $started);
                return null;
            }
        }
        $timing['plans'] = count($plans);
        if (count($plans) == 0) {
            self::timed($view, $timing, $started);
            return MoveDecider::choose($mover, $hazards->blocked, $hazards->bounds);
        }

        $context = self::context($view, $ship, $mover);
        self::$lastZone = $context['zone']; //plan 10.21
        $start = $ship->getHexPos();

        //M1/M14: a claw ship also asks for plans into a quarry's hex with the quarry on a claw's arc and a section free (grappleSearch)
        if ($context['grapple'] !== null && self::$planFilter === null && ($clock === null || AIConfig::cpuSeconds() <= $clock[0])) {
            foreach (self::grappleSearch($view, $mover, $ship, $context, $plans, $start, ($clock === null) ? null : $clock[0]) as $plan) $plans[] = $plan;
            $timing['plans'] = count($plans);
        }

        //The fire terms depend only on where the ship ends, which way it points, and whether it pivots or rolls on the way.
        $fire = array();
        $judged = self::judgeAll($view, $ship, $plans, $context, $fire, $hazards, $start, $clock, $timing);
        $timing['judgedNext'] = count($judged);

        //Stage T5e: a pivot or a roll on the end of the best of those plans, as the level allows - while there is time.
        $variants = ($clock === null || AIConfig::cpuSeconds() <= $clock[1]) ? self::variants($mover, $plans, $judged, $context) : array();
        if (count($variants) > 0) {
            $first = count($plans);
            $counts = array('judgedNow' => 0, 'cut' => false);
            foreach (self::judgeAll($view, $ship, $variants, $context, $fire, $hazards, $start, $clock, $counts) as $index => $j) {
                $judged[$first + $index] = $j;
                $timing['variants']++;
            }
            if ($counts['cut']) $timing['cut'] = true;
            foreach ($variants as $variant) $plans[] = $variant;
        }

        /* Easy's score noise (stage T5f, plan 5.8): each end state judged a little better or worse than it is - a draw fixed by
           the seat's seed, the ship and the end state, in hexes of the ship's own value. The board's hazards are thousands:
           noise never takes a ship off the map or into a rock. */
        $noise = (float)$view->skill('noise') * $context['hexValue'];
        /* Stage T6d: a LAST RESORT IS TAKEN when it can be (the user's ruling: a rammer rams "a target it can reach this turn") - when
           some plan ends on a ram worth making (Posture::ramValue > 0), only those plans are chosen from, by the usual score: this
           turn's danger, which a weaponless or dying ship takes wherever it goes, does not talk it out of the ram. */
        $ramming = false;
        foreach ($judged as $j) {
            if (!empty($j['ram']) && $j['ram'] > 0) $ramming = true;
        }
        $best = null;
        $bestScore = null;
        foreach ($judged as $index => $j) {
            if ($ramming && !(!empty($j['ram']) && $j['ram'] > 0)) continue;
            $score = $j['score'] + (($noise > 0) ? $noise * $view->noise('move|' . $ship->id . '|' . self::endKey($plans[$index]) . '|' . count($plans[$index]['actions'])) : 0);
            if ($bestScore === null || $score > $bestScore) {
                $bestScore = $score;
                $best = $index;
            }
        }

        if (is_array(self::$trace)) { //harness only: every plan judged, a variant with its seed (stage T5e)
            self::$traceJudged = array();
            foreach ($judged as $index => $j) {
                $m = self::manoeuvresOf($plans[$index], $context);
                self::$traceJudged[] = array('key' => self::endKey($plans[$index]), 'seed' => isset($plans[$index]['seed']) ? $plans[$index]['seed'] : null,
                    'pivots' => $m['pivotStarts'], 'rolls' => $m['rollStarts'], 'plan' => self::describe($plans[$index]['actions'], $plans[$index]['extras']),
                    'nextOffence' => $j['nextOffence'], 'nextDanger' => $j['nextDanger'], 'shaping' => $j['shaping'], 'score' => $j['score']);
            }
        }

        $plan = $plans[$best];
        $j = $judged[$best];
        $rows = $plan['rows'];
        $timing['choice'] = self::endKey($plan);
        //M1/M14: going in to grapple - the claim on the quarry's section, for the units decided after it (BoardingDecider's ledger)
        $grappled = null;
        if (!empty($j['grapple']) && $j['grapple'] > 0 && $j['grappleTarget'] !== null) {
            $grappled = $view->gamedata->getShipById($j['grappleTarget']);
            if ($grappled) {
                $contingents = 0;
                foreach ($context['grapple']['boarders'] as $mount) $contingents += (int)$mount['weapon']->ammunition;
                BoardingDecider::note($view, $ship, $grappled, $j['grappleSection'], $contingents, count($context['grapple']['boarders']));
            }
        }

        //Thrust left over shortens the last turn's delay (turn shortening): next turn starts free to turn. Not on Easy.
        $shortened = (empty($plan['overthrust']) && $view->skill('shortening')) ? $mover->shortened($plan) : null;
        if ($shortened !== null) $rows = $shortened->rows();
        self::timed($view, $timing, $started);

        $hz = $j['board'];
        self::$last[] = sprintf('%s: %s; fire %.0f, launch %.0f, danger %.0f%s, next %.0f/%.0f, %d hexes off, speed %d (ceiling %d)%s%s%s%s',
            $ship->name, !empty($context['osat']) ? sprintf('OSAT facing %d (turned %d)', (int)$plan['facing'], count($plan['actions'])) //G3
                : (count($plan['actions']) ? self::describe($plan['actions'], $plan['extras']) : 'straight on'),
            $j['offence'], $j['launch'], $j['danger'],
            //plan 10.19: the enemy's fire shared with the side - what it would have been alone, and how many units shared it
            ($context['share'] !== null && isset($j['dangerAlone']) && $j['dangerAlone'] - $j['danger'] >= 0.5) ? sprintf(' (alone %.0f, shared with %d)', $j['dangerAlone'], $j['sharers']) : '',
            $j['nextOffence'], $j['nextDanger'], $j['nearest'], (int)$plan['speed'], isset($j['ceiling']) ? $j['ceiling'] : $context['safe'],
            empty($plan['overthrust']) ? '' : '; OVERTHRUST ' . implode(', ', array_map(function ($id, $x) { return "#$id +$x"; }, array_keys($plan['overthrust']), $plan['overthrust'])),
            $shortened !== null ? '; last turn shortened' : '',
            ($hz['drift'] + $hz['meteors'] + $hz['mines'] > 0) ? sprintf('; hazards: drift %.0f, meteors %.0f, mines %.0f', $hz['drift'], $hz['meteors'], $hz['mines']) : '',
            $timing['cut'] ? sprintf('; OUT OF TIME (%.1f s): %d end states found, %d judged this turn, %d whole', $timing['seconds'], $timing['plans'], $timing['judgedNow'], $timing['judgedNext']) : '')
            . (!empty($j['ram']) && $j['ram'] > 0 ? sprintf('; RAMMING (%s): worth %.0f', ($context['ram'] !== null && $context['ram']->designedToRam) ? 'designed to ram' : 'last resort, Desperate rule', $j['ram']) : '')
            . ($grappled ? sprintf('; GRAPPLING %s (section %s): worth %.0f', $grappled->name, var_export($j['grappleSection'], true), $j['grapple']) : '') //M1/M14
            //plan 10.17: a non-combatant's posture - sheltering by an escort, alone and fleeing, or cornered (then scored as a warship)
            . ($context['nonCombat'] !== null ? (!empty($context['nonCombat']['cornered']) ? '; non-combatant: CORNERED, fights'
                : ($context['nonCombat']['alone'] ? sprintf('; non-combatant: alone, fleeing (%d hexes off)', $j['away'])
                    : sprintf('; non-combatant: sheltering (escort %d hexes, %d closer)', $j['escort'], $j['closer']))) : '')
            //plan 10.16: what the ship was closing to - its fighting range, the distance it was pulled to, the fleet's line (not a sheltering
            //or fleeing non-combatant's: it is worked out, for a cornered one, but not followed)
            . (($context['approach'] !== null && ($context['nonCombat'] === null || !empty($context['nonCombat']['cornered']))) ? sprintf('; range %d%s, pull to %d%s (%s)', $context['approach']['range'],
                ($context['approach']['lock'] <= 0) ? ' (no lock)' : (($context['approach']['lock'] > $context['approach']['held']) ? sprintf(' (lock %d assumed)', $context['approach']['lock']) : ''), $context['approach']['target'],
                //plan 10.19: the quarry readEW chose, when it is not the nearest enemy ship
                (!empty($context['approach']['byQuarry']) && $context['approach']['quarry'] !== $context['approach']['nearestId']) ? ', quarry ' . $context['approach']['quarryUnit']->name : '',
                ($context['approach']['line'] === null) ? 'no line' : 'line ' . $context['approach']['line']) : '')
            //plan 10.21: the engagement-speed zone, when the ship was let run nearer than MOVE_ENGAGE_RANGE (closeZone)
            . ($context['zone'] < AIConfig::MOVE_ENGAGE_RANGE ? sprintf('; zone %d', $context['zone']) : '')
            //G3: the base defence - the ship's role, how far from the nearest base it ends, its leash
            . ($context['leash'] !== null ? sprintf('; %s (base %d hexes, leash %d)', $context['leash']['role'], BaseDefence::distance($context['leash'], $plan['position']),
                $context['leash']['radius']) : '');

        if (is_array(self::$trace)) {
            uasort($judged, function ($a, $b) { return $b['score'] <=> $a['score']; });
            foreach (array_slice($judged, 0, 5, true) as $index => $t) {
                self::$trace[] = sprintf('  %8.1f  %-40s fire %.0f launch %.0f danger %.0f next %.0f/%.0f near %d shaping %.1f hazard %.0f',
                    $t['score'], substr(self::describe($plans[$index]['actions'], $plans[$index]['extras']), 0, 40), $t['offence'], $t['launch'], $t['danger'],
                    $t['nextOffence'], $t['nextDanger'], $t['nearest'], $t['shaping'], $t['hazard']) . (empty($t['committed']) ? '' : ' COMMITTED');
            }
        }

        return $rows;
    }

    /* For the harness and scratch checks only: set to an array and rows() appends its five best
       plans, terms and all - and fills $traceJudged with every plan it judged. Null (the default) in a game. */
    public static $trace = null;
    public static $traceJudged = array();
    //M1/M14 - harness only: overrides AIConfig::GRAPPLE_COMMIT_SHARE (null - the constant) - boardingHarness C4
    public static $grappleCommit = null;

    /* One plan's worth. Fire both ways now and a turn on, next turn's launches; then the shaping
       terms, in hexes of the ship's own value: closing on the nearest enemy (always - enough to bring
       a ship in where the fire is slight, too little to buy a bad trade), formation, speed and
       manoeuvres; then the board. */
    private static function score(array $j, array $context): int|float
    {
        $hexValue = $context['hexValue'];
        $dangerWeight = $context['dangerWeight'];
        $closingWeight = $context['closingWeight'];
        /* Plan 10.17 - a NON-COMBATANT (NonCombatant) not cornered: the enemy's fire at it, counted NONCOMBAT_DANGER_SHARE times a warship's,
           the hexes it keeps from the nearest enemy (a reward) and those it strays past its escort's radius (a cost); shaping and the board as
           for any ship. Its own fire, launches, closing, the pull to a fighting range, rams and grapples are not counted: its guns never draw
           it towards a shot. Cornered (judgeAll) it is scored as a warship. */
        $nonCombat = isset($context['nonCombat']) ? $context['nonCombat'] : null;
        if ($nonCombat !== null && empty($nonCombat['cornered'])) {
            return -AIConfig::NONCOMBAT_DANGER_SHARE * $dangerWeight * ($j['danger'] + AIConfig::MOVE_NEXT_TURN_WEIGHT * $j['nextDanger'])
                + $hexValue * (AIConfig::NONCOMBAT_FLEE_PER_HEX * $j['away'] - AIConfig::NONCOMBAT_SHELTER_PER_HEX * $j['shelter']
                    - AIConfig::NONCOMBAT_CLOSING_PER_HEX * $j['closer'] - $j['shaping'])
                - $j['hazard'];
        }
        if (!empty($j['committed'])) $dangerWeight *= AIConfig::MOVE_COMMITTED_DANGER; //(2026-11-26) see fireTerms
        return $j['offence'] + AIConfig::MOVE_LAUNCH_WEIGHT * $j['launch'] - $dangerWeight * $j['danger']
            + AIConfig::MOVE_NEXT_TURN_WEIGHT * ($j['nextOffence'] - $dangerWeight * $j['nextDanger'])
            - $hexValue * (AIConfig::MOVE_CLOSING_PER_HEX * $closingWeight * $j['closing'] + $j['shaping'])
            - $j['hazard']
            - (isset($j['approach']) ? $j['approach'] : 0) //plan 10.16: the pull to the fighting range
            + (isset($j['ram']) ? $j['ram'] : 0) //stage T6d: a last-resort ram (0 for every ship that does not ram)
            + (isset($j['grapple']) ? max(0, $j['grapple']) : 0); //M1/M14: a grapple worth its commitment - competing with the ordinary plans
    }

    /* Every end state the ship can reach this turn: first within its thrusters' ratings, then - with up
       to MOVE_OVERTHRUST points over a rating - the end states only an overthrust reaches (stage T5b; the
       user's ruling of 2026-11-13: within ratings first, over them only where that is worth the critical
       it invites, which judge() prices). Turns are tried shortened too (allowShortening) - at a level with the skill.
       Stage T5f-5 ($extended, Hard's skill 'extendedTurns'): plans that BEGIN an extended turn too - but never one the page would
       cancel next turn (the thrust paid lost, and the server's tripwire logging a cancellation nothing forced - EXTENDED_TURNS_PLAN.md
       D12): since stage T9 the page's own completion test, asked of next turn (ShipMover::extendedPayableNextTurn - the remainder on
       the thrusters that must pay it); until then only the engine's total (thrustNextTurn), which let a ship with a side thruster
       lost begin and cancel the same turn every turn (self-play 6149, turns 10-35).
       Stage T5f-8: the search stops at $deadline (AIConfig::cpuSeconds) with the plainest plans found so far, and sets $cut. */
    private static function candidates(ShipMover $mover, int|float|bool $shorten = true, bool $extended = false, int|float|null $deadline = null, &$cut = false): array
    {
        if ($mover->staticMode() !== null) return $mover->staticPlans(); //G3: an OSAT's reachable facings (a base's one plan)
        /* Stage T5e: a roll or pivot carried over from last turn may be STOPPED anywhere in the move (a non-gravitic hull
           can neither turn nor slip while it rolls) - the search tries the stop. It starts none: variants() does that. */
        $now = $mover->state();
        $carried = function (ShipMover $m) use ($now, $extended) {
            return $m->allowRolls($now['rolling'])->allowPivots($now['pivoting'] !== 'no')->allowExtendedTurns($extended);
        };
        $payable = function (array $plan) {
            return $plan['extending'] === 'no' || !empty($plan['extendedPayable']);
        };

        $plans = array();
        $seeds = array(); //stage T8: the orders the search within the ratings could not pay - where the overthrust search starts
        $search = $carried(clone $mover);
        foreach ($search->allowShortening($shorten)->enumerate(AIConfig::SHIP_PLANS, $deadline, $seeds) as $plan) {
            if ($payable($plan)) $plans[self::endKey($plan)] = $plan;
        }
        if ($search->searchCut) {
            $cut = true;
            return array_values($plans);
        }
        if (AIConfig::MOVE_OVERTHRUST > 0 && count($seeds) > 0) {
            foreach ($search->enumerateOverthrust($seeds, AIConfig::MOVE_OVERTHRUST, AIConfig::SHIP_PLANS, $deadline) as $plan) {
                $key = self::endKey($plan);
                if (!isset($plans[$key]) && $payable($plan)) $plans[$key] = $plan;
            }
            if ($search->searchCut) $cut = true;
        }
        return array_values($plans);
    }

    //Stage T5f-8: a ship's decision budget in CPU seconds (0 = none) and how many plans next turn's terms are asked of.
    private static function budgetSeconds(): int|float
    {
        $budget = self::budgetOn() ? ((self::$budget === null) ? AIConfig::MOVE_DECISION_SECONDS : (float)self::$budget) : 0;
        //stage T8: no more than the submission's share - and never 0, which would mean "none"
        if ($budget > 0 && self::$share !== null) $budget = min($budget, max(0.001, (float)self::$share));
        return $budget;
    }

    //Is there a decision budget at all (stage T8: MoveDecider shares a submission's out only then)? A harness's 0 = none.
    public static function budgetOn(): bool
    {
        return self::$budget === null || (float)self::$budget > 0;
    }

    private static function nextTurnCap(): int
    {
        return (self::$nextTurnPlans === null) ? AIConfig::MOVE_NEXT_TURN_PLANS : max(1, (int)self::$nextTurnPlans);
    }

    //Close a decision's $timing: its CPU seconds, kept as $lastTiming and under the level in $timings.
    private static function timed(AIView $view, array &$timing, int|float $started): void
    {
        $timing['seconds'] = AIConfig::cpuSeconds() - $started;
        self::$lastTiming = $timing;
        self::$timings[$view->level][] = $timing;
    }

    private static function endKey(array $plan): string
    {
        return $plan['position']->q . ',' . $plan['position']->r . ',' . $plan['heading'] . ',' . $plan['facing'] . ',' . $plan['speed']
            . ',' . $plan['pivoting'] . ',' . (int)$plan['rolling'] . ',' . (isset($plan['extending']) ? $plan['extending'] : 'no');
    }

    /* M1/M14 (plans/M1_M14_BOARDING_IMPL.md Task 6): the plans the plainest-first search does not offer a claw ship - into a quarry's hex
       by an edge that gives a free section, ending with a claw on arc to it. For each of its nearest quarries (BOARD_AIMED_QUARRY) within
       its reach this turn (PowerDecider::maxMove - a quarry has moved this turn: it stands where the Fire phase finds it), its hex ENTERED
       from each neighbour whose way in gives a section the server would let it grapple (BoardingRules::attachSection with the ship standing
       there, in from that neighbour - the ship moves after the quarry, so its way in sets the bearing; BoardingDecider::blocked - this turn's
       claims standing), at the facing nearest its heading in that puts a claw on arc to the quarry (AIView::onArc). ShipMover::
       enumerateToward, BOARD_AIMED_PLANS a goal; a goal the search already reached (the hex, the way in and the facing) is not asked again.
       $until (CPU seconds, null = no budget): nothing more is asked once this turn's judging time is spent. */
    private static function grappleSearch(AIView $view, ShipMover $mover, BaseShip $ship, array $context, array $plans, OffsetCoordinate $start, int|float|null $until = null): array
    {
        $reached = array(); //"q,r<q,r|facing": each plan's end, the hex it came in from and its facing
        foreach ($plans as $plan) {
            $path = isset($plan['path']) ? $plan['path'] : array();
            if (count($path) == 0) continue;
            $from = (count($path) >= 2) ? $path[count($path) - 2] : $start;
            $reached[$plan['position']->q . ',' . $plan['position']->r . '<' . $from->q . ',' . $from->r . '|' . (int)$plan['facing']] = true;
        }
        $reach = PowerDecider::maxMove($ship);
        $turn = $view->turn;
        $speed = max(1, (int)$ship->getSpeed()); //(a unit at speed 0 in the hex loses the bearing to the other's way in - never asked so)
        $near = array();
        foreach ($context['grapple']['quarry'] as $quarry) {
            $distance = $start->distanceTo($quarry->getHexPos());
            if ($distance <= $reach) $near[] = array($distance, $quarry);
        }
        usort($near, function ($a, $b) { return $a[0] - $b[0]; });

        $goals = array();
        foreach (array_slice($near, 0, AIConfig::BOARD_AIMED_QUARRY) as $one) {
            $quarry = $one[1];
            $at = $quarry->getHexPos();
            $hex = $at->q . ',' . $at->r;
            for ($direction = 0; $direction < 6; $direction++) {
                $from = $at->moveToDirection($direction);
                $heading = ($direction + 3) % 6; //from that neighbour into the hex
                foreach (array(0, 1, 5, 2, 4, 3) as $by) { //the facing nearest the heading in first
                    $facing = ($heading + $by) % 6;
                    $ship->movement[] = new MovementOrder(-1, 'move', $from, 0, 0, $speed, $heading, $heading, false, $turn, 0, 0);
                    $ship->movement[] = new MovementOrder(-1, 'move', $at, 0, 0, $speed, $facing, $facing, false, $turn, 0, 0);
                    try {
                        $arc = false;
                        foreach ($context['grapple']['boarders'] as $mount) {
                            if ($view->onArc($ship, $mount['weapon'], $quarry)) {
                                $arc = true;
                                break;
                            }
                        }
                        $free = $arc && BoardingDecider::blocked($view, $ship, $quarry, BoardingRules::attachSection($quarry, $ship, $turn)) === null;
                    } finally {
                        array_pop($ship->movement);
                        array_pop($ship->movement);
                    }
                    if (!$arc) continue;
                    if ($free && !isset($reached[$hex . '<' . $from->q . ',' . $from->r . '|' . $facing])) $goals[] = array($hex, array('facing' => $facing, 'from' => $from));
                    break; //the way in decides the section: one facing a way in
                }
            }
        }

        $found = array();
        foreach ($goals as $one) {
            if ($until !== null && AIConfig::cpuSeconds() > $until) break;
            list($key, $goal) = $one;
            $plans = $mover->enumerateToward(array($key => $goal), AIConfig::BOARD_AIMED_PLANS);
            foreach ($plans as $plan) $found[] = $plan;
            if (is_array(self::$trace)) self::$trace[] = sprintf('  grapple goal %-8s in from %d,%d facing %d: %d plans', $key, $goal['from']->q, $goal['from']->r, $goal['facing'], count($plans));
        }
        return $found;
    }

    /* Judge the plans, with everybody else where the Fire phase should find them, and score them - in TWO PASSES since stage T5f-8
       (plan section 12: "the next-turn terms - a whole second board evaluation per end state - asked only of the end states whose
       this-turn score leaves them within reach of the best"): this turn's terms and the board for every plan, in the search's order
       (plainest first), then next turn's only for the MOVE_NEXT_TURN_PLANS best by this turn's score. A plan not judged whole is no
       candidate: what comes back is the plans judged whole, by index, in the search's order (so the plainest wins a tie).
       $clock: null, or array(this turn's deadline, next turn's) in AIConfig::cpuSeconds() - each pass judges at least one plan;
       $counts gets 'judgedNow' and 'cut'. */
    private static function judgeAll(AIView $view, BaseShip $ship, array $plans, array &$context, array &$fire, Hazards $hazards, OffsetCoordinate $start, ?array $clock = null, array &$counts = array()): array
    {
        $cap = self::nextTurnCap();
        $cut = false;
        $judgedNow = 0;
        $judged = $view->atFireTime(function () use ($view, $ship, $plans, &$context, &$fire, $hazards, $start, $clock, $cap, &$cut, &$judgedNow) {
            $now = array();
            foreach ($plans as $index => $plan) {
                if ($clock !== null && count($now) > 0 && AIConfig::cpuSeconds() > $clock[0]) {
                    $cut = true;
                    break;
                }
                $now[$index] = self::judgeNow($view, $ship, $plan, $context, $fire, $hazards, $start);
                $now[$index]['score'] = self::score($now[$index], $context);
            }
            $judgedNow = count($now);

            /* Plan 10.17 - CORNERED (the user's ruling, option A): a non-combatant that is ALONE (its team has no warship left) and ARMED,
               where every plan of this pass ends with some enemy fire reaching it, fights - its plans are scored as a warship's. Decided
               once a decision (the variants' judging reads it). An unarmed one keeps fleeing. */
            if ($context['nonCombat'] !== null && $context['nonCombat']['cornered'] === null) {
                $cornered = $context['nonCombat']['alone'] && $context['nonCombat']['armed'] && count($now) > 0;
                foreach ($now as $j) {
                    if (!$cornered) break;
                    if ($j['danger'] <= 0) $cornered = false;
                }
                $context['nonCombat']['cornered'] = $cornered;
                if ($cornered) foreach ($now as $index => $j) $now[$index]['score'] = self::score($j, $context);
            }

            uasort($now, function ($a, $b) { return $b['score'] <=> $a['score']; }); //stable: the plainest first among equals
            //stage T6d: a plan that rams (rows() takes one when there is one) is always judged whole - first, whatever its score
            $ramFirst = array();
            foreach ($now as $index => $j) if (!empty($j['ram']) && $j['ram'] > 0) $ramFirst[$index] = $j;
            if (count($ramFirst) > 0) $now = $ramFirst + $now;
            $out = array();
            foreach ($now as $index => $j) {
                if (count($out) >= $cap) break;
                if ($clock !== null && count($out) > 0 && AIConfig::cpuSeconds() > $clock[1]) {
                    $cut = true;
                    break;
                }
                $out[$index] = self::judgeNext($view, $ship, $plans[$index], $context, $j);
            }
            ksort($out);
            return $out;
        }, array((int)$ship->id));
        foreach ($judged as $index => $j) $judged[$index]['score'] = self::score($j, $context);
        $counts['judgedNow'] = (isset($counts['judgedNow']) ? $counts['judgedNow'] : 0) + $judgedNow;
        if ($cut) $counts['cut'] = true;
        return $judged;
    }

    /* Stage T5e - the user's notes of 2026-11-19: pivots and rolls are rare, advanced moves. HARD tries, on the end of each of
       its best plans (MOVE_MANOEUVRE_SEEDS, one per end hex, leaving nothing running): a pivot started and stopped the same turn
       either way - the facing turns a step and the course holds (bringing heavy guns round, hiding a damaged side; a gravitic
       hull then turns freely while pivoted) - an agile hull's single and double pivots, and a roll (its sides swap at the turn
       change, it is stopped next turn). NORMAL tries only the roll, and keeps it only where it frees the turn it wants next turn
       (turnFreed - the thruster swap). EASY tries neither. judge() prices each: the engine's -3 on this turn's fire, the thrust,
       MOVE_COST_PIVOT / MOVE_COST_ROLL, ending out of alignment without a gravitic drive, and next turn with the sides swapped.
       Since stage T5f the level's skill 'manoeuvres' says which: 'all' (Hard), 'swap' (Normal), 'none' (Easy). */
    private static function variants(ShipMover $mover, array $plans, array $judged, array $context): array
    {
        if ($context['manoeuvres'] === 'none' || (!empty($context['flight']))) return array();
        $hard = ($context['manoeuvres'] === 'all');

        uasort($judged, function ($a, $b) { return $b['score'] <=> $a['score']; });
        $seeds = array();
        $seedNext = array(); //each seed's next-turn offence (a roll leaves it as it is)
        foreach (array_keys($judged) as $index) {
            $plan = $plans[$index];
            if ($plan['pivoting'] !== 'no' || $plan['rolling']) continue;
            $hex = $plan['position']->q . ',' . $plan['position']->r;
            if (isset($seeds[$hex])) continue;
            $seeds[$hex] = $plan;
            $seedNext[$hex] = $judged[$index]['nextOffence'];
            if (count($seeds) >= AIConfig::MOVE_MANOEUVRE_SEEDS) break;
        }

        $tails = array();
        if ($hard) {
            $tails = $context['agile']
                ? array(array(ShipMover::PIVOT_LEFT), array(ShipMover::PIVOT_RIGHT), array(ShipMover::PIVOT_LEFT, ShipMover::PIVOT_LEFT), array(ShipMover::PIVOT_RIGHT, ShipMover::PIVOT_RIGHT))
                : array(array(ShipMover::PIVOT_LEFT, ShipMover::PIVOT_LEFT), array(ShipMover::PIVOT_RIGHT, ShipMover::PIVOT_RIGHT)); //start, then the same arrow stops it
        }
        $tails[] = array(ShipMover::ROLL);

        $out = array();
        foreach ($seeds as $hex => $seed) {
            $base = self::replay($mover, $seed, array());
            if ($base === null) continue;
            foreach ($tails as $tail) {
                $grown = self::replay($mover, $seed, $tail);
                if ($grown === null) continue;
                $plan = $grown->plan();
                if ($plan['pivoting'] !== 'no') continue; //never leave a pivot running (a non-agile start the same arrow could not stop)
                $plan['seed'] = self::endKey($seed);
                /* A pivot pays for itself THIS turn: next turn's terms - everybody flying straight on - over-credit a facing turned
                   while the course holds (an aligned ship would simply turn next turn instead). In self-play a fresh Tethys and an
                   agile Halik pivoted on turn 1 with nothing in reach for them (games 4788, 4795). So next turn is judged with the
                   seed's facing. A roll's next turn is its whole point (the sides swap then) and keeps its own. */
                if ($tail !== array(ShipMover::ROLL)) $plan['nextFacing'] = (int)$seed['facing'];
                /* A roll is judged on PROTECTION (its next-turn danger, the sides swapped) and the thruster swap - never on next
                   turn's fire from mirrored arcs, which the straight-on projection over-credits as it did a pivot's turned facing
                   (self-play: fresh Hyperions rolled on turns 1-2). Next turn's fire stays its seed's. */
                else $plan['nextOffence'] = $seedNext[$hex];
                $plan['freed'] = ($tail === array(ShipMover::ROLL)) ? self::turnFreed($base, $grown, $plan, $context) : 0;
                if (!$hard && $plan['freed'] <= 0) continue; //Normal rolls only to swap its side thrusters
                $out[] = $plan;
            }
        }
        return $out;
    }

    //$plan's orders again on a copy of $mover, then $tail: the copy, complete - or null when an order cannot be given.
    private static function replay(ShipMover $mover, array $plan, array $tail): ?ShipMover
    {
        $copy = clone $mover;
        foreach ($plan['actions'] as $i => $action) {
            if (!$copy->apply($action, isset($plan['extras'][$i]) ? $plan['extras'][$i] : 0)) return null;
        }
        foreach ($tail as $action) {
            if (!$copy->apply($action)) return null;
        }
        return $copy->isComplete() ? $copy : null;
    }

    /* The thruster swap (stage T5e, the user's "most common use after hiding damage"): the side the ship wants to turn to next
       turn - its quarry's side of its heading at the end of the move, more than 30 degrees off - cannot be paid for by its side
       thrusters as they are, and can once the roll has swapped them (the roll completes at the turn change; it is stopped first
       thing). MOVE_VALUE_TURN_FREED, or 0. */
    private static function turnFreed(ShipMover $without, ShipMover $with, array $plan, array $context): int|float
    {
        $right = self::wantedSide($plan, $context['quarry']);
        if ($right === null) return 0;
        if ($without->turnPayableNextTurn($right, (int)$plan['speed'])) return 0;
        if (!$with->turnPayableNextTurn($right, (int)$plan['speed'])) return 0;
        /* Plan 10.16: where the pull to the fighting range applies (the end beyond its target), a turn freed towards the quarry is
           worth a TURN of the approach (the pull x v: without it the ship cannot steer in at all) - the fixed value was set against
           the closing term, and the pull outbids it a hex or two at a time (manoeuvreHarness D: a lamed Omega flew on instead). */
        $a = $context['approach'];
        if ($a !== null) {
            $end = PHP_INT_MAX;
            foreach ($a['ships'] as $unit) $end = min($end, (int)$plan['position']->distanceTo($unit->getHexPos()));
            if ($end !== PHP_INT_MAX && $end > $a['target']) return max(AIConfig::MOVE_VALUE_TURN_FREED, $a['pull'] * $a['speed'] / $context['hexValue']);
        }
        return AIConfig::MOVE_VALUE_TURN_FREED;
    }

    //true = starboard, false = port, null = no turn wanted: the nearest quarry within 30 degrees of the heading, dead astern, or none.
    private static function wantedSide(array $plan, array $quarry): ?bool
    {
        $from = Mathlib::hexCoToPixel($plan['position']);
        $nearest = null;
        foreach ($quarry as $unit) {
            $d = $plan['position']->distanceTo($unit->getHexPos());
            if ($nearest === null || $d < $nearest[0]) $nearest = array($d, $unit);
        }
        if ($nearest === null || $nearest[0] == 0) return null;
        $bearing = Mathlib::addToDirection(Mathlib::getCompassHeadingOfPoint($from, $nearest[1]->getCoPos()), -60 * (int)$plan['heading']);
        if ($bearing <= 30 || $bearing >= 330 || abs($bearing - 180) < 1e-6) return null;
        return $bearing < 180;
    }

    /* What a plan's overthrust risks, in hexes: for each thruster it takes over its rating, the end-of-turn
       critical roll (Criticals: d20 + the thruster's damage + the excess; 15 or more First Thrust Ignored,
       20 or more Half Efficiency as well), each expected critical MOVE_COST_THRUSTER_CRIT - the worse one
       counted twice. */
    private static function overthrustRisk(BaseShip $ship, array $overthrust): int|float
    {
        $risk = 0;
        foreach ($overthrust as $id => $excess) {
            $thruster = $ship->getSystemById($id);
            $add = (int)$excess + ($thruster ? (int)floor($thruster->getTotalDamage()) : 0);
            $risk += AIConfig::MOVE_COST_THRUSTER_CRIT * (max(0, min(1, (6 + $add) / 20)) + max(0, min(1, (1 + $add) / 20)));
        }
        return $risk;
    }

    //The plan's orders in a few words: "accel, turnright x2 (shortened), move x5".
    private static function describe(array $actions, array $extras = array()): string
    {
        $out = array();
        foreach ($actions as $i => $action) {
            $word = $action . (!empty($extras[$i]) ? ' (shortened)' : '');
            $last = count($out) - 1;
            if ($last >= 0 && $out[$last][0] === $word) $out[$last][1]++;
            else $out[] = array($word, 1);
        }
        return implode(', ', array_map(function ($a) { return $a[0] . ($a[1] > 1 ? ' x' . $a[1] : ''); }, $out));
    }

    /* What does not depend on the plan: the ship's guns and launchers by kind, the enemies with what
       they carry, and the bot's other ships. Asked BEFORE atFireTime() moves anybody, so "has this
       enemy moved this turn" is read off its own rows. */
    private static function context(AIView $view, BaseShip $ship, ShipMover $mover): array
    {
        $turn = $view->turn;

        //My direct-fire guns: loaded now (they fire this turn), or loaded by next turn.
        $guns = array();
        foreach ($view->mounts($ship) as $mount) {
            $weapon = $mount['weapon'];
            if ($weapon->ballistic || !$view->plainGun($weapon)) continue;
            $why = $view->weaponBlock($ship, $weapon, null);
            $now = ($why === null);
            $next = $now || ($why === 'not loaded' && (int)$weapon->getLoadingTime() <= (int)$weapon->turnsloaded + 1);
            if (!$now && !$next) continue;
            $slow = (int)$weapon->getLoadingTime() > 1;
            $key = get_class($weapon) . '|' . $weapon->firingMode . '|' . AIView::arcKey($weapon) . '|' . (int)$now . (int)$next . '|' . count($weapon->criticals)
                . (AIView::sustained($weapon) ? '|' . json_encode($view->sustainedTargets($weapon)) : ''); //W2: a sustained sequence's target is the weapon's own
            if (!isset($guns[$key])) $guns[$key] = array('weapon' => $weapon, 'count' => 0, 'now' => $now, 'next' => $next, 'slow' => $slow,
                'heavy' => FireDecider::isHeavy($weapon), //stage T5f-3: Hard's fleet focus draws the heavy guns
                'paced' => $view->skill('pacing') && FireDecider::paced($view, $ship, $weapon)); //plan 10.15 (pace())
            $guns[$key]['count']++;
        }
        $paced = false;
        foreach ($guns as $gun) $paced = $paced || $gun['paced'];

        //My launchers that will launch next turn, each in a round the bot uses.
        $launchers = array();
        foreach ($view->mounts($ship) as $mount) {
            $weapon = $mount['weapon'];
            if (!$view->launcherNextTurn($ship, $weapon)) continue;
            if ($weapon instanceof AmmoMissileRackS) {
                $modes = $view->modes($weapon);
                if (count($modes) == 0) continue;
                if (!in_array((int)$weapon->firingMode, $modes, true)) $weapon->changeFiringMode($modes[0]);
            }
            $key = get_class($weapon) . '|' . $weapon->firingMode . '|' . AIView::arcKey($weapon) . '|' . count($weapon->criticals);
            if (!isset($launchers[$key])) $launchers[$key] = array('weapon' => $weapon, 'count' => 0);
            $launchers[$key]['count']++;
        }

        /* The enemies: moved this turn or not, and their guns - by kind with arcs (fire now from a unit that has moved), and
           without; each loaded now (it fires this turn) or by next turn, as the bot counts its own - every player sees an
           enemy weapon's loading on its ship window (until 2026-11-19 a gun still reloading counted as danger too, and in game
           4750 the Omegas ran from G'Quans whose heavy guns had just fired). A mine fires by its own rules, which Hazards
           prices: none of its guns are counted here. */
        $enemies = array();
        foreach ($view->enemies() as $enemy) {
            $moved = $view->hasMoved($enemy, $ship); //(2026-11-26) a parked unit ahead in the initiative order has moved
            $arced = array();
            $any = array();
            if (empty($enemy->mine)) {
                foreach ($view->mounts($enemy) as $mount) {
                    $weapon = $mount['weapon'];
                    if (!$view->plainGun($weapon, $mount['fighter'])) continue;
                    $now = $view->loaded($weapon);
                    $next = $now || (int)$weapon->getLoadingTime() <= (int)$weapon->turnsloaded + 1;
                    if (!$now && !$next) continue;
                    $base = get_class($weapon) . '|' . $weapon->firingMode . '|' . (int)$now . (int)$next;
                    $withArc = $base . '|' . AIView::arcKey($weapon);
                    if (!isset($arced[$withArc])) $arced[$withArc] = array('weapon' => $weapon, 'count' => 0, 'now' => $now, 'next' => $next);
                    $arced[$withArc]['count']++;
                    if (!isset($any[$base])) $any[$base] = array('weapon' => $weapon, 'count' => 0, 'now' => $now, 'next' => $next);
                    $any[$base]['count']++;
                }
            }
            $last = $enemy->getLastMovement();
            $enemies[] = array('unit' => $enemy, 'moved' => $moved, 'arced' => array_values($arced), 'any' => array_values($any),
                'health' => $view->healthLeft($enemy), 'worth' => $view->value($enemy) / $view->healthLeft($enemy),
                //where it stands before it moves, and how far it could go towards the ship (Hard's one-ply reply, stage T5f-3)
                'start' => $enemy->getHexPos(), 'reach' => $last ? max(0, (int)$last->speed) + 1 : 1,
                //G4b (Normal, Hard): the combat pivots a moved enemy flight's thrust left buys it - its guns bear from its best facing
                'pivots' => ($moved && $enemy instanceof FighterFlight && $view->skill('enemyPivots')) ? CombatPivotDecider::enemyPivots($view, $enemy) : 0);
        }

        /* Stage T9, M7 (the skill 'pulsarCharge'): the ship's Pulsar Mines - whole and switched on - and, for each, what one attack of it
           should do to a craft of each enemy flight yet to move (AIView::pulsarAttack): such a flight STARTS its move where it stands now,
           and a mine attacks every craft that was within its 2 hexes and arc at any moment of the craft's move, judged from where the
           mine's ship stood then - for a flight moving after the ship, where it ENDS (PulsarMine::checkForValidTargets; units move in
           initiative order). A flight that has moved already was judged from where the ship began: nothing the ship does now changes it. */
        $pulsars = array();
        if ($view->skill('pulsarCharge')) {
            foreach ($ship->systems as $system) {
                if (!($system instanceof PulsarMine) || $system->isDestroyed() || $system->isOfflineOnTurn($turn)) continue;
                $perCraft = array();
                foreach ($enemies as $e => $enemy) {
                    if ($enemy['moved'] || !($enemy['unit'] instanceof FighterFlight)) continue;
                    $craft = 0;
                    foreach ($enemy['unit']->systems as $fighter) if ($fighter instanceof Fighter && !$fighter->isDestroyed()) $craft++;
                    $attack = $view->pulsarAttack($ship, $system, $enemy['unit']);
                    if ($craft > 0 && $attack > 0) $perCraft[$e] = array('attack' => $attack, 'craft' => $craft);
                }
                if (count($perCraft) > 0) $pulsars[] = array('weapon' => $system, 'flights' => $perCraft);
            }
        }

        //What the ship closes on: the enemy's ships - a capital ship does not chase fighters - or its flights when that is all there is.
        $quarry = array();
        foreach ($enemies as $e) {
            if (!($e['unit'] instanceof FighterFlight) && empty($e['unit']->mine)) $quarry[] = $e['unit'];
        }
        if (count($quarry) == 0) {
            foreach ($enemies as $e) {
                if (empty($e['unit']->mine)) $quarry[] = $e['unit'];
            }
        }

        $friends = array();
        foreach ($view->myUnits() as $unit) {
            if ((int)$unit->id === (int)$ship->id || $unit instanceof FighterFlight) continue;
            $friends[] = $unit;
        }

        /* The ENGAGEMENT SPEED (2026-11-29, plan 10.14; the skill 'engageSpeed'): the ship's own (engagementSpeed), what half its thrust
           brakes in a turn, and how fast the enemy ship nearest it now is going - closing, at the worst - for judgeNow's ceiling. */
        $engage = null;
        if ($view->skill('engageSpeed') && count($quarry) > 0) {
            $closest = null;
            foreach ($quarry as $unit) {
                $d = $ship->getHexPos()->distanceTo($unit->getHexPos());
                if ($closest === null || $d < $closest[0]) $closest = array($d, $unit);
            }
            $last = $closest[1]->getLastMovement();
            $engage = array('speed' => self::engagementSpeed($mover), 'brake' => $mover->brakePerTurn(AIConfig::MOVE_ENGAGE_BRAKE_SHARE),
                'closing' => $last ? max(0, (int)$last->speed) : 0);
        }

        //plan 10.16 (the skill 'approach'): the fighting range, the pull to it and the fleet line - null without them (approach())
        $approach = $view->skill('approach') ? self::approach($view, $ship, $mover) : null;

        $size = max(0, (int)$ship->shipSizeClass);
        $comfort = AIConfig::MOVE_COMFORT_SPEED[0];
        foreach (AIConfig::MOVE_COMFORT_SPEED as $class => $speed) {
            if ($size >= $class) {
                $comfort = $speed;
                break;
            }
        }

        /* Stage T6d (built at T8): a ship that rams as a last resort (Posture::rammer - the Desperate rule, no usable weapon or its
           primary at RAM_PRIMARY_SHARE) and the enemy SHIPS it could ram this turn - "only at a target it can reach this turn": those
           whose hex at the Fire phase is known now (they have moved, or never move), enemy index => that hex. Never a flight. */
        $ram = Posture::rammer($view, $ship);
        $ramTargets = array();
        if ($ram !== null) {
            foreach ($enemies as $e => $enemy) {
                $unit = $enemy['unit'];
                if ($unit instanceof FighterFlight || !empty($unit->mine) || $unit->isTerrain()) continue;
                /* Only an enemy that has MOVED (the user's tester, 2026-11-26, live game 7845: "change targeting for all ramming
                   attacks to only ram ships that have already moved"). Stage T9 had a unit DESIGNED to ram go for one yet to move as
                   well, at its forecast hex; it pursues one now (closingWeight, RAM_PURSUIT) to ram it once it has moved. */
                if ($enemy['moved']) $ramTargets[$e] = $unit->getHexPos()->q . ',' . $unit->getHexPos()->r;
            }
        }

        /* M1/M14 (plans/M1_M14_BOARDING_IMPL.md Task 6): a ship with Grappling Claws and marines in them (BoardingDecider::boarders), not
           riding a host already, and the ships it may grapple this turn (BoardingDecider::quarries: moved this turn, initiative below its
           own) - enemy index => unit. The ledger and the quarries' fire are primed here, where the units stand (BoardingDecider::prime). */
        $grapple = null;
        if (empty($ship->attached)) {
            $claws = BoardingDecider::boarders($view, $ship);
            $targets = (count($claws) > 0) ? BoardingDecider::quarries($view, $ship) : array();
            if (count($targets) > 0) {
                $grapple = array('boarders' => $claws, 'quarry' => array());
                foreach ($enemies as $e => $enemy) {
                    if (in_array($enemy['unit'], $targets, true)) $grapple['quarry'][$e] = $enemy['unit'];
                }
                BoardingDecider::prime($view, $targets);
            }
        }

        /* Plan 10.17 - a NON-COMBATANT (NonCombatant::of): where its escorts should stand at the Fire phase (NonCombatant::escortHex), alone
           or not, armed or not (Posture::usableGuns), the enemy units it keeps away from (every one but a mine - flights hunt freighters),
           and 'cornered' - null until judgeAll decides it. Everything else is worked out as for a warship, so a cornered one is one. */
        $nonCombat = null;
        if (NonCombatant::of($view, $ship)) {
            $escorts = array();
            foreach (NonCombatant::escorts($view) as $escort) $escorts[] = NonCombatant::escortHex($view, $escort, $ship);
            $threats = array();
            foreach ($enemies as $e) {
                if (empty($e['unit']->mine)) $threats[] = $e['unit'];
            }
            $nonCombat = array('escorts' => $escorts, 'alone' => count($escorts) == 0, 'armed' => count(Posture::usableGuns($view, $ship)) > 0,
                'threats' => $threats, 'cornered' => null,
                'from' => $ship->getHexPos()); //where it starts the turn: what its own move closes on the enemy is measured from here (judgeNow 'closer')
        }

        $now = $mover->state(); //before any order: a pivot or roll carried over from last turn (stage T5e)

        //Plan 10.21 (the skill 'closeIn'): the zone the engagement-speed ceiling holds in (closeZone) - judgeNow's
        $zone = self::closeZone($view, $approach, $engage, $nonCombat);

        /* Plan 10.19 (the skill 'readEW'): the enemy's fire this turn shared between the ship and the rest of its side by what each shot
           would do, a unit the enemy has locked weighted EW_LOCK_WEIGHT (ReadEW::prepareShip) - fireTerms' danger. Null without the skill. */
        $share = ReadEW::prepareShip($view, $ship, $enemies);
        return array('guns' => array_values($guns), 'launchers' => array_values($launchers), 'enemies' => $enemies, 'friends' => $friends, 'quarry' => $quarry,
            'share' => $share, //plan 10.19
            'nonCombat' => $nonCombat, //plan 10.17
            'ram' => $ram, 'ramTargets' => $ramTargets, 'pulsars' => $pulsars,
            'grapple' => $grapple, //M1/M14: array('boarders' => its claws' mounts, 'quarry' => enemy index => unit) or null
            'health' => $view->healthLeft($ship), 'worth' => $view->value($ship) / $view->healthLeft($ship), 'comfort' => $comfort,
            //the level's skills (stage T5f, AIConfig::SKILLS) - and Hard's focus target for the fleet's heavy guns (MoveDecider)
            'manoeuvres' => $view->skill('manoeuvres'), 'unmovedDanger' => (float)$view->skill('unmovedDanger'),
            'focus' => $view->focus, 'focusBonus' => (float)$view->skill('fleetFocus'), 'bestReply' => (bool)$view->skill('bestReply'),
            //stage T9: a unit designed to ram PURSUES - its closing counts RAM_PURSUIT times, the enemy's fire at it RAM_DANGER_SHARE as much
            'dangerWeight' => (float)$view->skill('shipDanger') * (($ram !== null && $ram->designedToRam) ? AIConfig::RAM_DANGER_SHARE : 1.0),
            'closingWeight' => ($ram !== null && $ram->designedToRam) ? AIConfig::RAM_PURSUIT : 1.0,
            //(2026-11-26) the skill 'committed', and the enemy SHIPS this ship holds an OEW lock on this turn (enemy id => true) - fireTerms
            'committed' => (bool)$view->skill('committed'), 'locked' => self::locked($view, $ship),
            //plan 10.15: the slow guns' pace (FireDecider::paceCounts) - null when the level does not pace or the ship has no paced gun
            'pace' => $paced ? FireDecider::paceCounts($view, $ship) : null,
            'overspeed' => AIConfig::MOVE_COST_OVERSPEED * (float)$view->skill('overspeed'),
            //judged without this turn's engine boost (Hard's power, stage T5f-4): next turn may not have it
            'turnable' => $mover->fastestTurnable(false), 'safe' => $mover->safeSpeed(AIConfig::MOVE_SAFE_TURN_SHARE, false), 'engage' => $engage,
            'approach' => $approach,
            'zone' => $zone, //plan 10.21
            'leash' => BaseDefence::leash($view, $ship), //G3: the base defence's leash on the ship (null: none)
            'hexValue' => max(1, $view->value($ship)) * AIConfig::MOVE_HEX_VALUE, 'value' => max(1, $view->value($ship)),
            'fullValue' => max(1, (int)$ship->pointCost + (int)$ship->pointCostEnh), //AIView::value with all its combat value left
            'agile' => !empty($ship->agile), 'gravitic' => !empty($ship->gravitic),
            'osat' => ($mover->staticMode() === 'osat'), //G3: judgeNow prices an OSAT's turn (the -1 on its shots)
            'pivotingAtStart' => $now['pivoting'], 'rollingAtStart' => $now['rolling'],
            'alignedAtStart' => ($now['facing'] == $now['heading'] || $now['facing'] == Mathlib::addToHexFacing($now['heading'], 3)));
    }

    /* A plan's pivots and rolls this turn (stage T5e), read off its rows: how many pivot / roll rows (the page's forced pivot is
       none - it is not an order), and how many of them START one rather than stop one carried over - a non-agile hull starts
       at most one of each; an agile hull's every pivot and roll is a whole one. */
    private static function manoeuvresOf(array $plan, array $context): array
    {
        $pivots = 0;
        $rolls = 0;
        foreach ($plan['rows'] as $row) {
            if (!empty($row['forced'])) continue;
            if ($row['type'] === 'pivotleft' || $row['type'] === 'pivotright') $pivots++;
            if ($row['type'] === 'roll') $rolls++;
        }
        $pivotStarts = $context['agile'] ? $pivots : (($context['pivotingAtStart'] === 'no') ? min(1, $pivots) : 0);
        $rollStarts = $context['agile'] ? $rolls : ($context['rollingAtStart'] ? 0 : min(1, $rolls));
        return array('pivots' => $pivots, 'rolls' => $rolls, 'pivotStarts' => $pivotStarts, 'rollStarts' => $rollStarts);
    }

    //A movement row at the plan's end, standing in for one of its manoeuvres while the engine is asked about its fire.
    private static function marker(string $type, MovementOrder $last, ?int $turn, bool $preturn = false): MovementOrder
    {
        return new MovementOrder(-1, $type, new OffsetCoordinate($last->position), 0, 0, (int)$last->speed, (int)$last->heading, (int)$last->facing, $preturn, $turn, 0, 0);
    }

    /* For next turn's terms after a roll was started (stage T5e): the ship as it will be once the roll completed at the turn
       change - its sides swapped (Movement::isRolled: an isRolled row in its latest turn; a row of a later turn ends being
       rolled; an agile hull's every roll row swaps them). Stood at the end of whatever the ship's last row is. */
    private static function sidesSwapped(BaseShip $ship, int $turn, bool $agile): MovementOrder
    {
        $last = $ship->getLastMovement();
        if ($agile) return self::marker('roll', $last, $turn + 1);
        if (Movement::isRolled($ship)) return self::marker('move', $last, $turn + 1);
        return self::marker('isRolled', $last, $turn, true);
    }

    /* Stage T5f-5: an extended turn begun this turn is completed first thing next turn, in the hex it ends in - next turn starts
       turned, heading and facing (and so does its straight continuation on the board). The step it turns by, or 0. */
    private static function extendedStep(array $plan): int
    {
        $extending = isset($plan['extending']) ? $plan['extending'] : 'no';
        if ($extending === 'no') return 0;
        return ($extending === 'right') ? 1 : -1;
    }

    /* Everything one plan is scored by THIS turn (the first pass of judgeAll): its fire both ways, the board, and the shaping terms
       - next turn's terms 0 and the closing this turn's distance alone, until judgeNext() adds them. The ship is put at the plan's
       end for the asking, and taken back. $fire caches the terms that depend only on the end hex and facing. */
    private static function judgeNow(AIView $view, BaseShip $ship, array $plan, array $context, array &$fire, Hazards $hazards, OffsetCoordinate $start): array
    {
        $m = self::manoeuvresOf($plan, $context);
        $end = new MovementOrder(-1, 'move', $plan['position'], 0, 0, $plan['speed'], $plan['heading'], $plan['facing'], false, $view->turn, 0, 0);
        //(2026-11-26) in an enemy's hex, the hex it came in from first - the bearing between the two is taken from there (enteredFrom)
        $before = $view->enteredFrom($plan, array_map(function ($e) { return $e['unit']; }, $context['enemies']));
        if ($before !== null) $ship->movement[] = $before;
        $ship->movement[] = $end;
        $markers = 0;
        try {
            /* This turn's fire with the plan's pivots and rolls on the shot (stage T5e): a pivot this turn, or a roll at fire
               time, takes 3 off every shot of the ship - the engine's own rule (Weapon::calculateHitBase), its rows stood in. */
            for ($i = 0; $i < $m['pivots']; $i++, $markers++) $ship->movement[] = self::marker('pivotright', $ship->getLastMovement(), $view->turn);
            for ($i = 0; $i < $m['rolls']; $i++, $markers++) $ship->movement[] = self::marker('roll', $ship->getLastMovement(), $view->turn);
            /* G3: an OSAT that turned this turn takes 1 off every shot (weapon.php: OSAT and Movement::hasTurned) - its turn stood in */
            $osatTurned = !empty($context['osat']) && count($plan['actions']) > 0;
            if ($osatTurned) {
                $ship->movement[] = self::marker('turnright', $ship->getLastMovement(), $view->turn);
                $markers++;
            }
            $key = $plan['position']->q . ',' . $plan['position']->r . ',' . $plan['facing'] . '|' . $m['pivots'] . '|' . $m['rolls'] . ($osatTurned ? '|t' : '')
                . (($before !== null) ? '|from ' . $before->position->q . ',' . $before->position->r : '');
            if (!isset($fire[$key])) $fire[$key] = self::fireTerms($view, $ship, $context, 'now|' . $plan['position']->q . ',' . $plan['position']->r . '|' . $m['pivots'] . '|' . $m['rolls'] . ($osatTurned ? '|t' : ''));
            $terms = $fire[$key];
            for (; $markers > 0; $markers--) array_pop($ship->movement);

            //the board, next turn's straight continuation included - turned by an extended turn begun now (stage T5f-5)
            $nextPlan = $plan;
            $step = self::extendedStep($plan);
            if ($step != 0) $nextPlan['heading'] = Mathlib::addToHexFacing((int)$plan['heading'], $step);
            $board = $hazards->judge($ship, $start, $nextPlan, $context['worth']);

            //stage T6d: a last-resort ram from here - the best of the ram targets standing in this hex at the Fire phase (Posture::ramValue)
            $ram = 0.0;
            if ($context['ram'] !== null) {
                $hex = $plan['position']->q . ',' . $plan['position']->r;
                foreach ($context['ramTargets'] as $e => $at) {
                    if ($at !== $hex) continue;
                    $enemy = $context['enemies'][$e];
                    $ram = max($ram, Posture::ramValue($view, $ship, $context['ram'], $enemy['unit'],
                        array($enemy['health'], $enemy['worth'], $context['health'], $context['worth'], $context['dangerWeight'])));
                }
            }

            /* M1/M14 (Task 6): the GRAPPLE from here - a quarry (BoardingDecider::quarries: moved this turn, initiative below the ship's, so
               the ship moves later and ITS way in sets both bearings - the rows above, enteredFrom's included) standing in this hex, a claw
               on arc to it (AIView::onArc), its section free with this turn's claims standing (BoardingDecider::blocked - a tie the server
               rolls: refused if any section is), the page's chance (BoardingRules::chance) - a sure one at an Enormous quarry (a failed
               attach rams it): chance x what the mission there is worth (BoardingDecider::mission, every claw's marines - as FireDecider's
               rows value it), less the manoeuvre the ship gives up attached: GRAPPLE_COMMIT_SHARE of its own value (the user's ruling of
               2026-12-11 - only when boarding is worth more than its guns, the lost manoeuvre priced in). score() counts it only above 0. */
            $grapple = 0.0;
            $grappleTarget = null;
            $grappleSection = null;
            if ($context['grapple'] !== null) {
                $commit = (self::$grappleCommit !== null) ? (float)self::$grappleCommit : AIConfig::GRAPPLE_COMMIT_SHARE;
                foreach ($context['grapple']['quarry'] as $unit) {
                    if ($unit->getHexPos()->distanceTo($plan['position']) != 0) continue;
                    $claw = null;
                    foreach ($context['grapple']['boarders'] as $mount) {
                        if ($view->onArc($ship, $mount['weapon'], $unit)) {
                            $claw = $mount['weapon'];
                            break;
                        }
                    }
                    if ($claw === null) continue;
                    $section = BoardingRules::attachSection($unit, $ship, $view->turn);
                    if (BoardingDecider::blocked($view, $ship, $unit, $section) !== null) continue;
                    $chance = BoardingRules::chance($ship, $unit, $claw, $view->gamedata);
                    if ($chance <= 0 || (!empty($unit->Enormous) && $chance < 100)) continue;
                    $mission = BoardingDecider::mission($view, $ship, $unit, $section, $context['grapple']['boarders']);
                    $value = $chance / 100 * $mission['value'] - $commit * $context['value'];
                    if ($grappleTarget === null || $value > $grapple) {
                        $grapple = $value;
                        $grappleTarget = (int)$unit->id;
                        $grappleSection = $section;
                    }
                }
            }
        } finally {
            for (; $markers > 0; $markers--) array_pop($ship->movement);
            array_pop($ship->movement);
            if ($before !== null) array_pop($ship->movement);
        }

        //shaping, in hexes: formation, speed, manoeuvres
        $shaping = AIConfig::MOVE_FORMATION_PER_HEX * max(0, $terms['friend'] - AIConfig::MOVE_FORMATION_RANGE);
        $speed = (int)$plan['speed'];
        /* (2026-11-29, plan 10.14) the engagement speed: near the enemy the ceiling the overspeed cost starts at is the speed the ship
           manoeuvres well at, the safe speed further off (engageCeiling); a ship damage holds under speed 5 pays the slow cost only
           below its engagement speed */
        $floor = AIConfig::MOVE_MIN_SPEED;
        $ceiling = $context['safe'];
        $overFrom = $ceiling; //where the overspeed cost starts
        if ($context['engage'] !== null) {
            $floor = min($floor, $context['engage']['speed']);
            $ceiling = self::engageCeiling($context['engage']['speed'], $context['safe'], $context['engage']['brake'], $terms['nearest'], $context['engage']['closing'],
                $context['zone']); //plan 10.21: nearer for a ship out of its own range (closeZone)
            $overFrom = $ceiling;
            /* Plan 10.21 (the final review, 2026-12-19 - the user: "Go with staying within the safe speed"): the zone lifts the ceiling
               towards the safe speed only. A plan ABOVE the safe speed is charged from the ceiling it had without the zone, as it was
               without the skill - else the lifted ceiling made every point past the safe speed cheaper too (a Kolosk, safe 7, ended at 8
               for a launch). */
            if ($context['zone'] < AIConfig::MOVE_ENGAGE_RANGE && $speed > $context['safe'])
                $overFrom = self::engageCeiling($context['engage']['speed'], $context['safe'], $context['engage']['brake'], $terms['nearest'], $context['engage']['closing']);
        }
        if ($speed < $floor) $shaping += AIConfig::MOVE_COST_SLOW * ($floor - $speed);
        if ($speed > $context['comfort']) $shaping += AIConfig::MOVE_COST_FAST * ($speed - $context['comfort']);
        if ($speed > $overFrom) $shaping += $context['overspeed'] * ($speed - $overFrom);
        if ($speed > $context['turnable']) $shaping += AIConfig::MOVE_COST_UNTURNABLE * ($speed - $context['turnable']);
        foreach ($plan['actions'] as $action) {
            if ($action === ShipMover::ACCEL || $action === ShipMover::DECEL) $shaping += AIConfig::MOVE_COST_SPEED_CHANGE;
            else if ($action === ShipMover::SLIP_LEFT || $action === ShipMover::SLIP_RIGHT) $shaping += AIConfig::MOVE_COST_SLIP;
            else if ($action === ShipMover::EXTEND_LEFT || $action === ShipMover::EXTEND_RIGHT) $shaping += AIConfig::MOVE_COST_TURN + AIConfig::MOVE_COST_EXTENDED_TURN;
            else if ($action !== ShipMover::MOVE) $shaping += AIConfig::MOVE_COST_TURN;
        }
        if (!empty($plan['overthrust'])) $shaping += self::overthrustRisk($ship, $plan['overthrust']);

        /* Plan 10.16 (the skill 'approach'): each hex the end lies beyond the TARGET distance from the nearest enemy ship costs the pull (in
           value - a turn in range is worth what the guns do there, a hex 1/v of a turn); each hex nearer than the fleet line allows costs as
           straying from the fleet does (MOVE_FORMATION_PER_HEX), so a leader waits for the fleet unless a real shot pays for going ahead. */
        $approach = 0.0;
        if ($context['approach'] !== null) {
            $a = $context['approach'];
            $approach = $a['pull'] * max(0, $terms['quarryDist'] - $a['target']); //plan 10.19: from the quarry (the nearest ship without readEW)
            if ($a['hold'] !== null) $shaping += AIConfig::MOVE_FORMATION_PER_HEX * max(0, $a['hold'] - $terms['nearestShip']);
        }
        /* G3 (plan 10.10 - the base defence): each hex the end lies beyond its role's leash from the nearest live base costs the pull for that
           hex (the pull earns nothing out there) and BASE_LEASH_PER_HEX hexes - a real shot can still pay for stepping out. */
        $leashOver = 0;
        if ($context['leash'] !== null) {
            $leashOver = BaseDefence::over($context['leash'], $plan['position']);
            if ($context['approach'] !== null) $approach += $context['approach']['pull'] * $leashOver;
            $shaping += AIConfig::BASE_LEASH_PER_HEX * $leashOver;
        }

        /* Pivots and rolls (stage T5e): each started (a non-agile pivot's start and its stop), a pivot or roll carried over and
           left running, ending out of alignment without a gravitic drive - a ship expected to die this turn hardly minds (the
           "desperate" swing of the guns) - and the thruster swap a roll buys (variants()). */
        $shaping += AIConfig::MOVE_COST_PIVOT * ($context['agile'] ? $m['pivotStarts'] : 2 * $m['pivotStarts']);
        $shaping += AIConfig::MOVE_COST_ROLL * $m['rollStarts'];
        if (($context['pivotingAtStart'] !== 'no' && $plan['pivoting'] !== 'no') || ($context['rollingAtStart'] && $plan['rolling'])) $shaping += AIConfig::MOVE_COST_LEFT_RUNNING;
        if (!$context['gravitic'] && $plan['facing'] != $plan['heading'] && $plan['facing'] != Mathlib::addToHexFacing($plan['heading'], 3)) {
            /* A pivot started this turn (the ship began its move aligned): times its survival - the share of the ship expected
               to outlast this turn's fire, but never below the share of its combat value it still has (the danger term runs high,
               section 10.7; in self-play a fresh Tethys read "doomed" on turn 1 at 13 hexes: "desperate" needs real damage). A
               ship that began its move misaligned pays it whole: realigning comes first. */
            $survival = $context['alignedAtStart'] ? max(1 - min(1, $terms['danger'] / $context['value']), $context['value'] / $context['fullValue']) : 1;
            $shaping += AIConfig::MOVE_COST_MISALIGNED * $survival;
        }
        if (!empty($plan['freed'])) $shaping -= $plan['freed'];

        /* Plan 10.17 - a non-combatant's terms: hexes from its end to the nearest enemy unit where the Fire phase should find it (judgeAll
           runs inside AIView::atFireTime) - 'away'; to the nearest escort's hex - 'escort' (-1 alone); and past NONCOMBAT_ESCORT_RADIUS -
           'shelter' (0 alone); and, escorted, the hexes its own move brings it nearer that enemy than its start hex is - 'closer' (the
           anti-goal: it never closes on the enemy while it has an escort). All 0 for any other ship. */
        $away = 0;
        $escort = -1;
        $shelter = 0;
        $closer = 0;
        if ($context['nonCombat'] !== null) {
            $away = PHP_INT_MAX;
            $awayFrom = PHP_INT_MAX;
            foreach ($context['nonCombat']['threats'] as $threat) {
                $away = min($away, (int)$plan['position']->distanceTo($threat->getHexPos()));
                $awayFrom = min($awayFrom, (int)$context['nonCombat']['from']->distanceTo($threat->getHexPos()));
            }
            if ($away === PHP_INT_MAX) $away = 0;
            foreach ($context['nonCombat']['escorts'] as $hex) {
                $d = (int)$plan['position']->distanceTo($hex);
                if ($escort < 0 || $d < $escort) $escort = $d;
            }
            if ($escort >= 0) $shelter = max(0, $escort - AIConfig::NONCOMBAT_ESCORT_RADIUS);
            if ($escort >= 0 && $awayFrom !== PHP_INT_MAX) $closer = max(0, $awayFrom - $away);
        }

        return array('offence' => $terms['offence'], 'launch' => $terms['launch'], 'danger' => $terms['danger'], 'ram' => $ram, 'committed' => $terms['committed'],
            //plan 10.19: the danger unshared, and how many of the side's units shared it (0 without the skill 'readEW') - the log line
            'dangerAlone' => $terms['dangerAlone'], 'sharers' => ($context['share'] !== null) ? (int)$context['share']['units'] : 0,
            'away' => $away, 'escort' => $escort, 'shelter' => $shelter, 'closer' => $closer, //plan 10.17
            'grapple' => $grapple, 'grappleTarget' => $grappleTarget, 'grappleSection' => $grappleSection, //M1/M14
            'nextOffence' => 0, 'nextDanger' => 0, 'shaping' => $shaping, 'approach' => $approach, 'leash' => $leashOver, 'nearestShip' => $terms['nearestShip'],
            'nearest' => $terms['nearest'], 'closing' => $terms['nearest'], 'ceiling' => $ceiling,
            'hazard' => $board['total'], 'board' => $board,
            //for judgeNext(): the slow guns this turn's fire used, and whether a roll begun now swaps the sides by next turn
            'firedSlow' => $terms['firedSlow'], 'swap' => ($m['rollStarts'] % 2) == 1);
    }

    /* The second pass of judgeAll: next turn's terms for a plan judgeNow() judged - everybody a turn on, flying straight on
       (AIView::ahead): no pivot or roll on the shot (the bot stops a roll first thing), the sides as a roll begun now leaves them,
       a pivot variant's facing as its seed's (variants(): a pivot pays for itself this turn), an extended turn begun now completed
       (stage T5f-5). Returns $j whole. */
    private static function judgeNext(AIView $view, BaseShip $ship, array $plan, array $context, array $j): array
    {
        $end = new MovementOrder(-1, 'move', $plan['position'], 0, 0, $plan['speed'], $plan['heading'], $plan['facing'], false, $view->turn, 0, 0);
        if (isset($plan['nextFacing'])) $end->facing = (int)$plan['nextFacing'];
        $step = self::extendedStep($plan);
        if ($step != 0) {
            $end->heading = Mathlib::addToHexFacing((int)$plan['heading'], $step);
            $end->facing = Mathlib::addToHexFacing((int)$plan['facing'], $step);
        }
        $ship->movement[] = $end;
        try {
            $next = $view->ahead(function () use ($view, $ship, $context, $j) {
                if ($j['swap']) $ship->movement[] = self::sidesSwapped($ship, $view->turn, $context['agile']);
                try {
                    return self::nextTerms($view, $ship, $context, $j['firedSlow'], $j['swap']);
                } finally {
                    if ($j['swap']) array_pop($ship->movement);
                }
            });
        } finally {
            array_pop($ship->movement);
        }
        if (isset($plan['nextOffence'])) $next['offence'] = $plan['nextOffence']; //a roll: next turn's fire is its seed's (variants())

        $j['nextOffence'] = $next['offence'];
        $j['nextDanger'] = $next['danger'];
        $j['closing'] = $j['nearest'] + AIConfig::MOVE_CLOSING_NEXT_TURN * $next['nearest'];
        return $j;
    }

    /* This turn's fire both ways, next turn's launches, and the distances, with the ship at the end
       state judged and everybody else where the Fire phase should find them. */
    private static function fireTerms(AIView $view, BaseShip $ship, array $context, string $hexKey): array
    {
        $clear = self::lines($view, $ship, $context['enemies']);
        $damage = array();
        $firedSlow = array();
        //each gun at each enemy in its range that its arc holds from this facing - priced once a hex (gunFire), whatever the facing
        $distance = self::distances($ship, $context['enemies']);
        /* COMMITTED (the user, 2026-11-26: "in general AI ships are a bit too avoidant - where they have an EW lock on a ship and can get
           a decent shot with heavy weapons they should favour that over running away"; and the Orieni mediums of 7845, "able to move
           after the enemy and line up a good shot"): a place is committed when, from it, a loaded HEAVY gun (FireDecider::isHeavy) has
           MOVE_COMMITTED_CHANCE or better at an enemy ship the ship holds an OEW lock on - or when an enemy ship that has MOVED (the ship
           moves after it: where it stands and its arcs are known) has at least half of the ship's loaded guns on it at that chance (an
           attack run). score() then weighs the place's danger MOVE_COMMITTED_DANGER as much. The skill 'committed'. */
        $loadedGuns = 0;
        $bearing = array(); //moved enemy ship index => guns with the chance on it
        $committed = false;
        foreach ($context['guns'] as $index => $gun) {
            if (!$gun['now']) continue;
            $loadedGuns += $gun['count'];
            foreach ($context['enemies'] as $e => $enemy) {
                if (!$gun['weapon']->ignoresLoS && !$clear[$e]) continue;
                if ($gun['weapon']->range != 0 && $distance[$e] > $gun['weapon']->range) continue; //(estimate()'s own range test, asked first: it is cheaper than the arc)
                if (!$view->onArc($ship, $gun['weapon'], $enemy['unit'])) continue;
                $d = self::gunFire($view, $ship, $gun['weapon'], $enemy['unit'], $hexKey, $index, $e) * $gun['count']
                    * ($enemy['moved'] ? 1 : AIConfig::MOVE_UNMOVED_OFFENCE) * self::focusFactor($gun, $enemy, $context);
                if ($d > 0) $damage[$index][$e] = $d;
                if ($d <= 0 || !$context['committed'] || $enemy['unit'] instanceof FighterFlight || !empty($enemy['unit']->mine)) continue;
                $lockShot = $gun['heavy'] && isset($context['locked'][(int)$enemy['unit']->id]);
                if (!$lockShot && !$enemy['moved']) continue;
                if (!isset(self::$arcFreeChance[$hexKey][$index][$e])) self::$arcFreeChance[$hexKey][$index][$e] = (float)$view->chanceOf($ship, $gun['weapon'], $enemy['unit'], false);
                if (self::$arcFreeChance[$hexKey][$index][$e] < AIConfig::MOVE_COMMITTED_CHANCE) continue;
                if ($lockShot) $committed = true;
                if ($enemy['moved']) $bearing[$e] = (isset($bearing[$e]) ? $bearing[$e] : 0) + $gun['count'];
            }
            if (isset($damage[$index]) && $gun['slow']) $firedSlow[$index] = $gun['count']; //(plan 10.15: how many - pace() may keep some)
        }
        foreach ($bearing as $count) if ($loadedGuns > 0 && 2 * $count >= $loadedGuns) $committed = true;
        $launches = array();
        foreach ($context['launchers'] as $index => $launcher) {
            foreach ($context['enemies'] as $e => $enemy) {
                $d = $view->launchEstimate($ship, $launcher['weapon'], $enemy['unit']) * $launcher['count'] * ($enemy['moved'] ? 1 : AIConfig::MOVE_UNMOVED_OFFENCE);
                if ($d > 0) $launches[$index][$e] = $d;
            }
        }

        //each target's health from where the ship stands: the section its hits go through (stage T5f - Normal and Hard)
        $targets = self::targetsFrom($view, $ship, $context['enemies']);

        //The enemy's fire: from its arcs once it has moved; every gun, and towards the ship's worst side, while it has yet to.
        $inward = self::lines($view, $ship, $context['enemies'], true);
        $incoming = array();
        /* Plan 10.19 (the skill 'readEW'): each enemy's fire shared with the side (ReadEW::shipDanger) - and the same unshared in
           $incomingAlone ('dangerAlone', for the log). Without the skill: the fire as if every gun were aimed at the ship alone. */
        $share = isset($context['share']) ? $context['share'] : null;
        $incomingAlone = array();
        foreach ($context['enemies'] as $e => $enemy) {
            $dAlone = 0;
            if ($share === null) $d = self::incoming($view, $ship, $enemy, $inward[$e]);
            else {
                $s = ReadEW::shipDanger($view, $ship, $share, $e, $inward[$e], $context['worth']);
                $d = $s['shared'];
                $dAlone = $s['alone'];
            }
            /* The one-ply reply, BOTH SIDES (plan 5.8, Hard: "assume each enemy's best reply"; the skill 'bestReply'): an enemy yet
               to move sees where the ship ended and either flies on or closes as near as its speed and a point allow (replyHex).
               It takes the one worse for the ship - the ship's fire at it against its fire at the ship, both priced where it would
               end (worseReply) - and the ship's offence at it and danger from it are then that one's. Stage T5f-3 priced only the
               enemy's fire from the closer hex, so Hard stood off and lost; this version (T5f-6) prices what closing costs it too. */
            if (!$enemy['moved'] && $context['bestReply'] && isset($enemy['start'])) {
                $closer = self::replyHex($enemy, $ship->getHexPos());
                if ($closer !== null) {
                    $last = $enemy['unit']->getLastMovement();
                    $enemy['unit']->movement[] = new MovementOrder(-1, 'move', $closer, 0, 0, (int)$last->speed, (int)$last->heading, (int)$last->facing, false, $view->turn, 0, 0);
                    $atReply = array();
                    $dReplyAlone = 0;
                    try {
                        if ($share === null) $dReply = self::incoming($view, $ship, $enemy, $view->clearLine($enemy['unit'], $ship));
                        else {
                            /* plan 10.19: shared out by what the side absorbs with the enemy HERE, on its reply hex (ReadEW::absorbedAt) -
                               not at its straight-on place: who else it reaches changes as it closes (2026-12-18, the deferred minor) */
                            $replyKey = $e . '|' . $closer->q . ',' . $closer->r;
                            if (!isset(self::$replyAbsorb[$replyKey])) self::$replyAbsorb[$replyKey] = ReadEW::absorbedAt($view, $share, $e);
                            $replyShare = $share;
                            $replyShare['absorb'][$e] = self::$replyAbsorb[$replyKey];
                            $s = ReadEW::shipDanger($view, $ship, $replyShare, $e, $view->clearLine($enemy['unit'], $ship), $context['worth']);
                            $dReply = $s['shared'];
                            $dReplyAlone = $s['alone'];
                        }
                        $clear = $view->clearLine($ship, $enemy['unit']);
                        foreach ($context['guns'] as $index => $gun) {
                            if (!$gun['now'] || (!$gun['weapon']->ignoresLoS && !$clear)) continue;
                            $x = $view->estimate($ship, $gun['weapon'], $enemy['unit'], true) * $gun['count'] * AIConfig::MOVE_UNMOVED_OFFENCE * self::focusFactor($gun, $enemy, $context);
                            if ($x > 0) $atReply[$index] = $x;
                        }
                    } finally {
                        array_pop($enemy['unit']->movement);
                    }
                    $offStraight = 0;
                    foreach ($damage as $row) $offStraight += isset($row[$e]) ? $row[$e] : 0;
                    $exposure = $view->exposureUnmoved($ship, $enemy['unit']) * $context['unmovedDanger'];
                    if (self::worseReply(array('offence' => $offStraight, 'danger' => $d * $exposure), array('offence' => array_sum($atReply), 'danger' => $dReply * $exposure),
                        $targets[$e]['worth'], $context['worth'], $context['dangerWeight'])) {
                        foreach (array_keys($damage) as $index) unset($damage[$index][$e]);
                        foreach ($atReply as $index => $x) $damage[$index][$e] = $x;
                        $d = $dReply;
                        $dAlone = $dReplyAlone;
                    }
                }
            }
            if ($d <= 0 && $dAlone <= 0) continue;
            $exposure = $enemy['moved'] ? $view->exposure($ship, $enemy['unit']) : $view->exposureUnmoved($ship, $enemy['unit']);
            if ($d > 0) $incoming[] = array($enemy['moved'] ? $d : $d * $context['unmovedDanger'], $exposure);
            if ($dAlone > 0) $incomingAlone[] = array($enemy['moved'] ? $dAlone : $dAlone * $context['unmovedDanger'], $exposure);
        }

        self::shipsFirst($view, $ship, $context, $damage, $hexKey); //the slow guns kept for a ship, as the Fire phase keeps them (FireDecider::shipsFirst)

        /* Plan 10.15: the slow guns as the Fire phase will pace them - so four guns on a target under FIRE_PACE_CHANCE are worth what the two
           that would fire are (the user's notes on game 6515: Sunhawks "too focused on lining up the enemy for a shot with all 4"), and the
           ones kept count next turn (firedSlow) */
        if ($context['pace'] !== null) {
            $avail = array();
            foreach ($context['guns'] as $index => $gun) $avail[$index] = $gun['count'];
            self::pace($view, $ship, $context, $damage, $firedSlow, $hexKey, FireDecider::paceBudget($context['pace']), $avail);
        }

        //stage T9, M7: the Pulsar Mines at the enemy flights that start their move within reach of where the ship ends - shared out with the guns
        foreach (self::pulsarFire($view, $ship, $context) as $key => $row) $damage[$key] = $row;

        $danger = self::lost($incoming, $context['health'], $context['worth']);
        $nearestShip = ($context['approach'] !== null) ? self::nearest($ship, $context['approach']['ships']) : 0;
        return array('offence' => self::removed($damage, $targets), 'launch' => self::removed($launches, $targets),
            'danger' => $danger, 'firedSlow' => $firedSlow, 'committed' => $committed,
            'dangerAlone' => ($share === null) ? $danger : self::lost($incomingAlone, $context['health'], $context['worth']), //plan 10.19
            'nearest' => self::nearest($ship, $context['quarry']), 'friend' => self::nearest($ship, $context['friends']),
            //plan 10.16: hexes to the nearest enemy SHIP where the Fire phase should find it (the pull and the line measure from it)
            'nearestShip' => $nearestShip,
            //plan 10.19: hexes to the QUARRY approach() chose by readEW (the pull measures from it) - else the nearest enemy ship's
            'quarryDist' => ($context['approach'] !== null && !empty($context['approach']['byQuarry'])) ? self::nearest($ship, array($context['approach']['quarryUnit'])) : $nearestShip);
    }

    //(2026-11-26) The enemy ships $ship holds an OEW lock on this turn - its own OEW rows of the turn, a point or more: enemy id => true.
    private static function locked(AIView $view, BaseShip $ship): array
    {
        $out = array();
        foreach ($ship->EW as $entry) {
            if ($entry->type === 'OEW' && (int)$entry->turn === (int)$view->turn && (int)$entry->amount >= 1) $out[(int)$entry->targetid] = true;
        }
        return $out;
    }

    /* The value a set of guns should remove: each gun, best first, goes to the target where it adds most,
       and no target counts past the damage that finishes it - a crippled ship is worth its value, no more.
       (Uncapped, worth = value / health made one volley at a near-dead ship score in the tens of thousands,
       and in the first self-play game a ship fled off the map from such "danger" and another chased it
       there for the kill.) $damage: gun index => enemy index => expected damage; $enemies: enemy index =>
       array('health', 'worth'). FlightDecider prices its fire the same way. */
    public static function removed(array $damage, array $enemies): int|float
    {
        $order = array();
        foreach ($damage as $gun => $row) {
            $order[$gun] = 0;
            foreach ($row as $e => $d) $order[$gun] = max($order[$gun], $d * $enemies[$e]['worth']);
        }
        arsort($order);

        $booked = array();
        $total = 0;
        foreach (array_keys($order) as $gun) {
            $bestAdd = 0;
            $bestTarget = null;
            foreach ($damage[$gun] as $e => $d) {
                $room = $enemies[$e]['health'] - (isset($booked[$e]) ? $booked[$e] : 0);
                $add = max(0, min($d, $room)) * $enemies[$e]['worth'];
                if ($add > $bestAdd) {
                    $bestAdd = $add;
                    $bestTarget = $e;
                }
            }
            if ($bestTarget === null) continue;
            $booked[$bestTarget] = (isset($booked[$bestTarget]) ? $booked[$bestTarget] : 0) + $damage[$gun][$bestTarget];
            $total += $bestAdd;
        }
        return $total;
    }

    /* The value a unit should lose to $incoming - a list of (expected damage, exposure) per enemy -
       counted no further than the damage that finishes it ($health): each enemy's share weighed by the
       section it meets, the whole scaled down when it is more than the unit has left. */
    public static function lost(array $incoming, int|float $health, int|float $worth): int|float
    {
        $raw = 0;
        $weighted = 0;
        foreach ($incoming as $one) {
            $raw += $one[0];
            $weighted += $one[0] * $one[1];
        }
        if ($raw > $health) $weighted *= $health / $raw;
        return $weighted * $worth;
    }

    /* Enemy index => is the line of fire clear - from the ship to the enemy, or ($inward) from the enemy to
       the ship, as the engine asks it from the shooter: asked once a position, not once a gun. */
    private static function lines(AIView $view, BaseShip $ship, array $enemies, bool $inward = false): array
    {
        $clear = array();
        foreach ($enemies as $e => $enemy) $clear[$e] = $inward ? $view->clearLine($enemy['unit'], $ship) : $view->clearLine($ship, $enemy['unit']);
        return $clear;
    }

    //Enemy index => hexes from the ship to it, where both stand now.
    private static function distances(BaseShip $ship, array $enemies): array
    {
        $from = $ship->getHexPos();
        $out = array();
        foreach ($enemies as $e => $enemy) $out[$e] = $from->distanceTo($enemy['unit']->getHexPos());
        return $out;
    }

    /* A ship's ENGAGEMENT SPEED (2026-11-29, plan 10.14 - the user: within 10-20 hexes "you want to ensure you can manoeuvre well"): the
       fastest at which one turn costs no more than MOVE_ENGAGE_TURN_SHARE of its unboosted thrust, at most MOVE_ENGAGE_MAX_SPEED and never
       under MOVE_MIN_SPEED - unless damage holds it lower: never above the speed at which one turn either way fits its thrusters' ratings
       (a lost side thruster: 1 or 0 - "to keep the ability to turn") or its engine's thrust at all. */
    public static function engagementSpeed(ShipMover $mover): int
    {
        $speed = min(AIConfig::MOVE_ENGAGE_MAX_SPEED, max(AIConfig::MOVE_MIN_SPEED, $mover->safeSpeed(AIConfig::MOVE_ENGAGE_TURN_SHARE, false)));
        return min($speed, $mover->fastestWithinRatings(), $mover->fastestTurnable(false));
    }

    /* The speed a unit may END this turn at before every point more costs as overspeed (plan 10.14): its engagement speed $engage within
       $zone of the enemy ($distance, from where it ends); further off whatever $brake points a turn bring down to $engage in the turns
       before it gets inside - the enemy closing at $closing as well - and never above $top (a ship's safe speed). $zone: MOVE_ENGAGE_RANGE,
       or nearer for a ship out of its own range (plan 10.21 - closeZone; flights always the default). */
    public static function engageCeiling(int $engage, int $top, int $brake, int|float $distance, int $closing, int|float $zone = AIConfig::MOVE_ENGAGE_RANGE): int
    {
        $speed = min($engage, $top);
        if ($distance <= $zone) return $speed;
        //each speed more closes faster and so leaves fewer turns to brake in: once one is too fast, every faster one is
        while ($speed < $top) {
            $next = $speed + 1;
            $turns = (int)ceil(($distance - $zone) / max(1, $next + $closing));
            if ($next > $engage + $brake * $turns) break;
            $speed = $next;
        }
        return $speed;
    }

    /* PLAN 10.16 - CLOSING TO THE FIGHTING RANGE, AS A FLEET (the user's notes on live game 7976, 2026-12-10; the skill 'approach'). The
       movement scores this turn and half of next, so fire two turns or more off counted nowhere while the fire taken on the way in did, and
       ships whose guns need short range (the Pak'ma'ra plasma) held at a middle distance where nobody fires. Against the enemy SHIP nearest
       $ship now (never a flight, a mine or terrain - none: null, no approach terms): its RANGE PROFILE (rangeProfile); its FIGHTING RANGE -
       the furthest distance at which it still does MOVE_APPROACH_SHARE of its best (the peak - P(1) for every hull the plan measured); what
       a turn there is worth, in value, no more than finishing the target; the PULL for each hex the end lies beyond the TARGET distance -
       MOVE_APPROACH_WEIGHT x that worth / the hull's engagement speed (approachSpeed); and the FLEET LINE (fleetLine): with one, the target
       distance is no nearer than MOVE_APPROACH_LEAD inside it ('hold' - judgeNow costs each hex nearer). Null too when the ship has no gun
       that could fire at the target (nothing to close for).
       PLAN 10.19 - THE BEST TARGET (the skill 'readEW'; the user: "Ships which have low DEW and you have at least soft-locked will be
       prioritised for approaching and lining up weapons"): the quarry is chosen among the EW_QUARRY_CANDIDATES enemy ships nearest the ship
       (the nearest first, then by distance and id), each priced at the lock the ship holds on IT or the soft lock it would put on
       (rangeProfile's $ownLock) - so its own OEW and the target's DEW are in - and scored by its worth over the turns to get within its
       fighting range (worth / max(1, (distance - range) / speed)); the highest wins, the nearest keeps a tie. 'byQuarry' (false without
       the skill), 'quarryUnit', 'nearestId': the pull measures from the quarry (judgeNow), the fleet line from the nearest ship still. */
    public static function approach(AIView $view, BaseShip $ship, ShipMover $mover): ?array
    {
        $ships = self::enemyShips($view);
        if (count($ships) == 0) return null;
        $target = null;
        $closest = PHP_INT_MAX;
        foreach ($ships as $unit) {
            $d = $ship->getHexPos()->distanceTo($unit->getHexPos());
            if ($d < $closest) {
                $closest = $d;
                $target = $unit;
            }
        }
        $nearest = $target;
        $readEW = ReadEW::on($view);
        $speed = self::approachSpeed($view, $mover);
        $candidates = array($nearest);
        if ($readEW) {
            $others = array();
            foreach ($ships as $unit) {
                if ($unit !== $nearest) $others[] = array($ship->getHexPos()->distanceTo($unit->getHexPos()), (int)$unit->id, $unit);
            }
            usort($others, function ($a, $b) { return ($a[0] <=> $b[0]) ?: ($a[1] <=> $b[1]); });
            foreach (array_slice($others, 0, max(0, AIConfig::EW_QUARRY_CANDIDATES - 1)) as $row) $candidates[] = $row[2];
        }
        $pick = null;
        $nearestRange = null; //plan 10.21: the fighting range against the nearest enemy ship - the one the speed ceiling measures from
        foreach ($candidates as $unit) {
            $terms = self::quarryTerms($view, $ship, $unit, $readEW);
            if ($unit === $nearest && $terms !== null) $nearestRange = $terms['range'];
            if ($terms === null) continue;
            if (!$readEW) {
                $pick = $terms;
                break;
            }
            $terms['score'] = $terms['worth'] / max(1, ($ship->getHexPos()->distanceTo($unit->getHexPos()) - $terms['range']) / $speed);
            if ($pick === null || $terms['score'] > $pick['score']) $pick = $terms;
        }
        if ($pick === null) return null;
        $line = self::fleetLine($view, $ship, $ships);
        $hold = ($line === null) ? null : $line - AIConfig::MOVE_APPROACH_LEAD;
        return array('ships' => $ships, 'quarry' => (int)$pick['unit']->id, 'range' => $pick['range'], 'lock' => $pick['lock'], 'held' => $pick['held'],
            'worth' => $pick['worth'], 'speed' => $speed, 'pull' => AIConfig::MOVE_APPROACH_WEIGHT * $pick['worth'] / $speed, 'line' => $line, 'hold' => $hold,
            'target' => ($hold === null) ? $pick['range'] : max($pick['range'], $hold),
            'byQuarry' => $readEW, 'quarryUnit' => $pick['unit'], 'nearestId' => (int)$nearest->id, //plan 10.19
            'nearestRange' => $nearestRange); //plan 10.21 (closeZone) - null when no gun of the ship would hurt the nearest ship
    }

    /* PLAN 10.21 - SHIPS CLOSE FAST WHEN OUT OF RANGE (the skill 'closeIn'; plans/SHIP_CLOSING_DESIGN.md). The distance from the nearest
       enemy ship within which the engagement-speed ceiling holds (engageCeiling's $zone): the ship's fighting range against that ship
       ($approach['nearestRange'] - approach()) plus MOVE_CLOSE_LEAD turns at its approach speed, when nearer than MOVE_ENGAGE_RANGE - so a
       ship out of its own range may end faster, braking down in time, never above its safe speed (the user: "Go with staying within the
       safe speed"). MOVE_ENGAGE_RANGE (today's zone) without the skill, an approach, a fighting range against the nearest ship, or an
       engagement speed; for a NON-COMBATANT ($nonCombat: context()'s - whether it is cornered is decided only after the speed is priced,
       so none runs); and for a ship damage holds under MOVE_MIN_SPEED (it is no part of the fleet line either, plan 10.16). */
    public static function closeZone(AIView $view, $approach, $engage, $nonCombat)
    {
        if (!$view->skill('closeIn') || $approach === null || !isset($approach['nearestRange']) || $nonCombat !== null) return AIConfig::MOVE_ENGAGE_RANGE;
        if ($engage === null || $engage['speed'] < AIConfig::MOVE_MIN_SPEED) return AIConfig::MOVE_ENGAGE_RANGE;
        return (int)min(AIConfig::MOVE_ENGAGE_RANGE, ceil($approach['nearestRange'] + AIConfig::MOVE_CLOSE_LEAD * $approach['speed']));
    }

    /* approach()'s terms for closing on $target: array('unit', 'range' - the fighting range, 'lock' / 'held' - rangeProfile's, 'worth' - a
       turn there, no more than finishing it) - null when no gun of the ship would do anything to it. $ownLock: rangeProfile's (plan 10.19). */
    private static function quarryTerms(AIView $view, $ship, $target, $ownLock)
    {
        $lock = 0;
        $held = 0;
        $profile = self::rangeProfile($view, $ship, $target, $lock, $held, $ownLock);
        $peak = (count($profile) > 0) ? max($profile) : 0;
        if ($peak <= 0) return null;
        $range = 1;
        foreach ($profile as $d => $damage) {
            if ($damage >= AIConfig::MOVE_APPROACH_SHARE * $peak) $range = $d;
        }
        $health = $view->healthLeft($target, $ship);
        $worth = min($profile[$range], $health) * $view->value($target) / $health;
        return array('unit' => $target, 'range' => $range, 'lock' => $lock, 'held' => $held, 'worth' => $worth);
    }

    //Plan 10.16: the enemy SHIPS - what a ship closes on and the fleet line is measured from (no flight, mine or terrain).
    public static function enemyShips(AIView $view): array
    {
        $out = array();
        foreach ($view->enemies() as $unit) {
            if ($unit instanceof FighterFlight || !empty($unit->mine) || $unit->isTerrain()) continue;
            $out[] = $unit;
        }
        return $out;
    }

    /* Plan 10.16 - $ship's RANGE PROFILE against $target: distance (1 .. its longest gun's range, MOVE_APPROACH_MAX_RANGE at most) =>
       expected damage, uncapped. Its plain direct-fire guns of the kinds the bot fires - loaded or not (a gun reloading now is loaded by the
       time the ship arrives) and switched on or not (power) - by the real hit formula (AIView::estimate), at the largest OEW lock the ship
       holds on any one enemy this turn (what it can put on this one by then - never the lock it happens to hold on another) or the soft lock
       it would put on once its guns reach (assumedLock), whichever is larger, from the best of its six facings. Which guns bear from a
       facing is geometry: asked once, where the ship stands now - the bearing between the two does not change along the line that joins
       them, on which the ship is stood at each distance (rayHexes), so the target is hit on the same side throughout (its facing as it
       stands). Empty when no gun counts. $lock is set to the lock it was priced at (0: none), $held to the largest it holds.
       $ownLock (plan 10.19, the skill 'readEW' - approach() choosing among targets): the lock is the one the ship holds on $target itself (or
       the soft lock, larger) - a lock held on another enemy is not this one's - and $held that lock. */
    public static function rangeProfile(AIView $view, BaseShip $ship, ?BaseShip $target, &$lock = 0, &$held = 0, bool $ownLock = false): array
    {
        $kinds = array();
        foreach ($view->mounts($ship) as $mount) {
            $weapon = $mount['weapon'];
            if ($weapon->ballistic || !$view->plainGun($weapon)) continue;
            $why = $view->weaponBlock($ship, $weapon, null);
            if ($why !== null && $why !== 'not loaded' && $why !== 'offline') continue;
            $key = get_class($weapon) . '|' . $weapon->firingMode . '|' . AIView::arcKey($weapon) . '|' . count($weapon->criticals);
            if (!isset($kinds[$key])) $kinds[$key] = array('weapon' => $weapon, 'count' => 0);
            $kinds[$key]['count']++;
        }
        $kinds = array_values($kinds);
        if (count($kinds) == 0) return array();
        $reach = 0;
        foreach ($kinds as $kind) $reach = max($reach, ((int)$kind['weapon']->range === 0) ? AIConfig::MOVE_APPROACH_MAX_RANGE : (int)$kind['weapon']->range);
        $reach = min($reach, AIConfig::MOVE_APPROACH_MAX_RANGE);

        $last = $ship->getLastMovement();
        $stand = function (OffsetCoordinate $hex, $facing) use ($ship, $last, $view) {
            $ship->movement[] = new MovementOrder(-1, 'move', new OffsetCoordinate($hex->q, $hex->r), 0, 0, (int)$last->speed, (int)$last->heading, $facing, false, $view->turn, 0, 0);
        };
        //facing => the kinds whose arc holds the target from there
        $bears = array_fill(0, 6, array());
        for ($facing = 0; $facing < 6; $facing++) {
            $stand($ship->getHexPos(), $facing);
            try {
                foreach ($kinds as $k => $kind) {
                    if ($view->onArc($ship, $kind['weapon'], $target)) $bears[$facing][] = $k;
                }
            } finally {
                array_pop($ship->movement);
            }
        }

        /* the lock: the largest OEW on any one enemy this turn - or, larger, the soft lock the ship would put on (assumedLock: EWDecider
           puts OEW up only once a gun reaches, so a ship still closing holds none) - put on the target for the asking (and the ship's EW
           put back after) */
        $locks = array();
        foreach ($ship->EW as $entry) {
            if ($entry->type !== 'OEW' || (int)$entry->turn !== (int)$view->turn) continue;
            $locks[(int)$entry->targetid] = (isset($locks[(int)$entry->targetid]) ? $locks[(int)$entry->targetid] : 0) + (int)$entry->amount;
        }
        $held = (count($locks) > 0) ? max($locks) : 0;
        if ($ownLock) $held = isset($locks[(int)$target->id]) ? $locks[(int)$target->id] : 0; //plan 10.19
        $lock = max($held, self::assumedLock($view, $ship));
        $saved = $ship->EW;
        $ew = array();
        foreach ($saved as $entry) {
            if (!($entry->type === 'OEW' && (int)$entry->targetid === (int)$target->id)) $ew[] = $entry;
        }
        if ($lock > 0) $ew[] = new EWentry(-1, $ship->id, $view->turn, 'OEW', $lock, $target->id);

        $profile = array();
        $ship->EW = $ew;
        try {
            foreach (self::rayHexes($target->getHexPos(), $ship->getHexPos(), $reach) as $d => $hex) {
                $stand($hex, (int)$last->facing);
                try {
                    $byKind = array();
                    foreach ($kinds as $k => $kind) {
                        $byKind[$k] = ((int)$kind['weapon']->range !== 0 && $d > (int)$kind['weapon']->range) ? 0.0
                            : (float)$view->estimate($ship, $kind['weapon'], $target, false) * $kind['count'];
                    }
                } finally {
                    array_pop($ship->movement);
                }
                $best = 0.0;
                foreach ($bears as $ks) {
                    $sum = 0.0;
                    foreach ($ks as $k) $sum += $byKind[$k];
                    $best = max($best, $sum);
                }
                $profile[$d] = $best;
                /* (decision time) a gun's fire only falls with distance - its range penalty grows, its fire control does not - so once the
                   whole has fallen to half the fighting range's line, it never comes back up to it: the rest of the line is not asked */
                if ($best <= 0.5 * AIConfig::MOVE_APPROACH_SHARE * max($profile)) break;
            }
        } finally {
            $ship->EW = $saved;
        }
        return $profile;
    }

    /* Plan 10.16 - the lock $ship WOULD put on the enemy it closes on once its guns reach (the user's ruling, 2026-12-10: "so long as the
       ship has EW to use it would at least normally soft lock it's intended target(s)"). EWDecider's close-range rule: a soft lock
       (EW_SOFT_LOCK) with at least EW_CLOSE_MIN_DEW of the points kept on DEW; EW_TURTLE_LOCK at most for a missile ship turtling (the skill
       'missileTurtle'); 0 for a ship with Kirishiac ELINT modules (all its points stay DEW) or none to spare. As first built the profile
       was priced at the lock the ship held this turn alone - and EWDecider locks only once a gun reaches, so a ship still closing held none
       and, its range penalty doubled, its fighting range collapsed (self-play medians with a lock / without: Warbird 12 / 5, Vorchan 4 / 2,
       Pa'da'shar 5 / 3 - in 21-32% of ship decisions): a pull to knife range, held back only by the fleet line. */
    public static function assumedLock(AIView $view, BaseShip $ship): int
    {
        if (!empty($ship->getElintModules())) return 0;
        $points = EWDecider::points($ship, $view->turn);
        $lock = min(AIConfig::EW_SOFT_LOCK, $points - (int)ceil($points * AIConfig::EW_CLOSE_MIN_DEW));
        if ($lock > 0 && $view->skill('missileTurtle') && EWDecider::missileShip($view, $ship)) $lock = min($lock, AIConfig::EW_TURTLE_LOCK);
        return max(0, $lock);
    }

    /* Plan 10.16: distance => the hex at that distance from $from on the straight line towards $toward (and on past it), for 1 .. $reach - the
       first hex at each distance as the line is walked in small steps (each step at most one hex on, so no distance is skipped). $toward in
       $from's own hex: the line runs along direction 0. (Public since 2026-12-18: ReadEW::attackHex walks the same line.) */
    public static function rayHexes(OffsetCoordinate $from, OffsetCoordinate $toward, int $reach): array
    {
        $a = Mathlib::hexCoToPixel($from);
        $b = Mathlib::hexCoToPixel($toward);
        $dx = $b['x'] - $a['x'];
        $dy = $b['y'] - $a['y'];
        $length = sqrt($dx * $dx + $dy * $dy);
        if ($length < 1e-9) {
            $dx = 1.0;
            $dy = 0.0;
            $length = 1.0;
        }
        $dx /= $length;
        $dy /= $length;
        $out = array();
        for ($t = 0.0; count($out) < $reach && $t <= 2.0 * $reach + 2; $t += 0.2) {
            $h = Mathlib::pixelCoToHex($a['x'] + $dx * $t, $a['y'] + $dy * $t);
            $hex = new OffsetCoordinate((int)$h['x'], (int)$h['y']);
            $d = (int)$from->distanceTo($hex);
            if ($d >= 1 && $d <= $reach && !isset($out[$d])) $out[$d] = $hex;
        }
        ksort($out);
        return $out;
    }

    /* Plan 10.16 - the speed the pull divides by: the HULL's engagement speed (10.14's MOVE_ENGAGE_TURN_SHARE test, between MOVE_MIN_SPEED and
       MOVE_ENGAGE_MAX_SPEED) before damage limits it - its safe speed, at least MOVE_MIN_SPEED, at a level without 'engageSpeed'. The user's
       ruling (2026-12-10): a ship that damage holds to speed 1 or 0 to keep its turn (engagementSpeed) would otherwise be pulled five times
       harder - enough to outweigh the overspeed cost and make it speed up and lose its turn - or divide by 0. */
    private static function approachSpeed(AIView $view, ShipMover $mover): int
    {
        if ($view->skill('engageSpeed')) return min(AIConfig::MOVE_ENGAGE_MAX_SPEED, max(AIConfig::MOVE_MIN_SPEED, $mover->safeSpeed(AIConfig::MOVE_ENGAGE_TURN_SHARE, false)));
        return max(AIConfig::MOVE_MIN_SPEED, $mover->safeSpeed(AIConfig::MOVE_SAFE_TURN_SHARE, false));
    }

    /* Plan 10.16 - THE FLEET LINE (the user: "incorporate some behaviour around maintaining overall fleet formation on approach" - no ship
       charging in alone, no leader running ahead of the fleet). For $unit (a ship or a flight), from the bot's OTHER ships that move with the
       fleet (fleetTable): each one's REACH - hexes to the nearest of $enemyShips at the end of its move this turn: where it stands once it has
       moved (or was decided earlier in this activation: MoveDecider stands it at its end), else where it stands less its present speed (the
       most it can close flying on); the line is the smallest reach within which half their value stands - a small straggler holds nobody
       back, and nobody runs off ahead of most of the fleet. Null with no such ship (a lone ship, or only flights and bases besides it). */
    public static function fleetLine(AIView $view, BaseShip $unit, array $enemyShips): ?int
    {
        if (count($enemyShips) == 0) return null;
        //G3 (the base defence): the line is counted over the unit's own group - a guard has none (its leash holds it)
        $role = BaseDefence::role($view, $unit);
        if ($role === 'guard') return null;
        $reaches = array();
        $total = 0.0;
        foreach (self::fleetTable($view) as $id => $entry) {
            if ($id === (int)$unit->id) continue;
            if ($role !== null && BaseDefence::role($view, $entry['unit']) !== $role) continue;
            $member = $entry['unit'];
            $at = $member->getHexPos();
            $near = PHP_INT_MAX;
            foreach ($enemyShips as $enemy) $near = min($near, (int)$at->distanceTo($enemy->getHexPos()));
            if (!$view->hasMoved($member, $unit)) {
                $last = $member->getLastMovement();
                $near = max(0, $near - ($last ? max(0, (int)$last->speed) : 0));
            }
            $reaches[] = array($near, $entry['value']);
            $total += $entry['value'];
        }
        if (count($reaches) == 0 || $total <= 0) return null;
        usort($reaches, function ($a, $b) { return $a[0] <=> $b[0]; });
        $held = 0.0;
        foreach ($reaches as $reach) {
            $held += $reach[1];
            if ($held >= 0.5 * $total - 1e-9) return $reach[0];
        }
        return $reaches[count($reaches) - 1][0];
    }

    /* Plan 10.16 - the bot's ships that move with the fleet, for the fleet line: no flight, base, OSAT, mine or terrain; only a ship ShipMover
       plots; not one leaving the battle (JumpDecider::pending) or ramming (Posture::rammer - a unit designed to ram pursues by its own rule, a
       last-resort rammer dives in); not one whose DAMAGE holds its engagement speed under MOVE_MIN_SPEED (crippled - the user's ruling,
       2026-12-10: the fleet does not wait for a ship that can no longer manoeuvre). Unit id => array('unit', 'value' - AIView::value). Worked
       out once a view and kept on it (AIView::$fleet - MoveDecider's view is one activation's); the reaches are measured anew each time
       (fleetLine). */
    public static function fleetTable(AIView $view): ?array
    {
        if ($view->fleet !== null) return $view->fleet;
        $table = array();
        foreach ($view->myUnits() as $unit) {
            if ($unit instanceof FighterFlight || !empty($unit->base) || !empty($unit->smallBase) || !empty($unit->osat) || !empty($unit->mine)) continue;
            if ($unit->isTerrain() || $unit->isDestroyed()) continue;
            if (NonCombatant::of($view, $unit)) continue; //plan 10.17: warships never wait for a freighter, nor does one set the line
            $value = $view->value($unit);
            if ($value <= 0) continue;
            /* a kind of unit ShipMover plots - never ShipMover::forShip, which refuses a ship that already has its orders this turn: every
               fleet ship that moved before this one (or was decided earlier in this activation) would drop out of the line, the last to
               move seeing none (self-play 6687) */
            //(a HOST stays in the line since M1/M14 Task 7 - it moves, its riders' turn rates on it: ShipMover::riders)
            if (ShipMover::unsupportedHullReason($unit) !== null || !empty($unit->attached) || !$unit->getLastMovement()) continue;
            $mover = new ShipMover($unit, $view->gamedata->turn, 0, ShipMover::riders($unit, $view->gamedata));
            if ($mover->isFlight()) continue;
            if (JumpDecider::pending($view, $unit) !== null || Posture::rammer($view, $unit) !== null) continue;
            if (self::crippled($unit, $mover)) continue;
            $table[(int)$unit->id] = array('unit' => $unit, 'value' => $value);
        }
        $view->fleet = $table;
        return $table;
    }

    /* Plan 10.16 (the user's ruling, 2026-12-10): has DAMAGE held this ship's engagement speed (engagementSpeed - 10.14: a lost side
       thruster, 1 or 0) under MOVE_MIN_SPEED? A hull slow by design is not crippled: an engine or thruster of it must be damaged, lost or
       hit by a critical. */
    public static function crippled(BaseShip $ship, ShipMover $mover): bool
    {
        if (self::engagementSpeed($mover) >= AIConfig::MOVE_MIN_SPEED) return false;
        foreach ($ship->systems as $system) {
            if (!($system instanceof Engine) && !($system instanceof Thruster)) continue;
            if ($system->isDestroyed() || $system->getTotalDamage() > 0 || count($system->criticals) > 0) return true;
        }
        return false;
    }

    //Hexes from the ship to the nearest of $units (0 when there are none).
    private static function nearest(BaseShip $ship, array $units): int|float
    {
        $nearest = PHP_INT_MAX;
        foreach ($units as $unit) $nearest = min($nearest, $ship->getHexPos()->distanceTo($unit->getHexPos()));
        return ($nearest === PHP_INT_MAX) ? 0 : $nearest;
    }

    /* The trade a turn on, every unit having flown straight on (AIView::ahead): the guns that will be
       loaded then - less a slow one that fires this turn - against every enemy, all of whom move again
       in an order nobody knows yet: fire at them counts MOVE_UNMOVED_OFFENCE, theirs bears from any arc
       at MOVE_UNMOVED_DANGER_NEXT. */
    private static function nextTerms(AIView $view, BaseShip $ship, array $context, array $firedSlow, bool $swap): array
    {
        $clear = self::lines($view, $ship, $context['enemies']);
        $damage = array();
        //each gun at each enemy its arc holds a turn on - priced once a hex (gunFire): the speed, heading and swapped sides in the key
        $at = $ship->getLastMovement();
        $hexKey = 'next|' . $at->position->q . ',' . $at->position->r . '|' . (int)$at->speed . '|' . (int)$at->heading . '|' . (int)$swap;
        $distance = self::distances($ship, $context['enemies']);
        $left = array(); //(plan 10.15) the guns of each kind loaded next turn: a slow gun kept back this turn is
        foreach ($context['guns'] as $index => $gun) {
            $left[$index] = $gun['count'] - (isset($firedSlow[$index]) ? $firedSlow[$index] : 0);
            if (!$gun['next'] || $left[$index] <= 0) continue;
            foreach ($context['enemies'] as $e => $enemy) {
                if (!$gun['weapon']->ignoresLoS && !$clear[$e]) continue;
                if ($gun['weapon']->range != 0 && $distance[$e] > $gun['weapon']->range) continue;
                if (!$view->onArc($ship, $gun['weapon'], $enemy['unit'])) continue;
                $d = self::gunFire($view, $ship, $gun['weapon'], $enemy['unit'], $hexKey, $index, $e) * $left[$index] * AIConfig::MOVE_UNMOVED_OFFENCE
                    * self::focusFactor($gun, $enemy, $context);
                if ($d > 0) $damage[$index][$e] = $d;
            }
        }
        self::shipsFirst($view, $ship, $context, $damage, $hexKey); //next turn's slow guns kept for a ship too
        //plan 10.15: next turn's fire paced too - the guns loaded then, and those back the turn after, against half the battery
        if ($context['pace'] !== null) {
            $none = array();
            self::pace($view, $ship, $context, $damage, $none, $hexKey, self::nextPaceBudget($context, $firedSlow), $left);
        }

        $inward = self::lines($view, $ship, $context['enemies'], true);
        $incoming = array();
        foreach ($context['enemies'] as $e => $enemy) {
            $d = 0;
            foreach ($enemy['any'] as $kind) {
                if (!$kind['next'] || (!$inward[$e] && !$kind['weapon']->ignoresLoS)) continue;
                $d += $view->estimate($enemy['unit'], $kind['weapon'], $ship, false) * $kind['count'];
            }
            if ($d > 0) $incoming[] = array($d * AIConfig::MOVE_UNMOVED_DANGER_NEXT, $view->exposure($ship, $enemy['unit']));
        }

        return array('offence' => self::removed($damage, self::targetsFrom($view, $ship, $context['enemies'])), 'danger' => self::lost($incoming, $context['health'], $context['worth']),
            'nearest' => self::nearest($ship, $context['quarry']));
    }

    /* Plan 10.15 - the PACED slow guns' fire as FireDecider will give it (paceBudget), in $damage (gun index => enemy index => damage, as
       fireTerms and nextTerms build it; $avail: gun index => how many of the kind it was priced for). A kind whose best shot is at
       FIRE_PACE_CHANCE or better fires whole and spends the budget; the poorer kinds share what is left, the most damaging gun first; the
       rest of a kind is kept: its rows scaled to the guns that fire, $fired (index => guns fired) set for each paced kind priced. The chance
       is the real formula's, arcs left out, cached as the committed test's ($arcFreeChance, by $hexKey). */
    private static function pace(AIView $view, BaseShip $ship, array $context, array &$damage, array &$fired, string $hexKey, int $budget, array $avail): void
    {
        $priced = array(); //the paced kinds with a shot here
        foreach ($damage as $index => $row) {
            if (is_int($index) && count($row) > 0 && !empty($context['guns'][$index]['paced']) && $avail[$index] > 0) $priced[] = $index;
        }
        //every one of them within the budget: nothing is kept whatever the chances - the same answer without asking them (decision time)
        $total = 0;
        foreach ($priced as $index) $total += $avail[$index];
        if ($total <= $budget) {
            foreach ($priced as $index) $fired[$index] = $avail[$index];
            return;
        }

        $poorer = array();
        foreach ($damage as $index => $row) {
            if (!is_int($index) || count($row) == 0 || empty($context['guns'][$index]['paced']) || $avail[$index] <= 0) continue;
            $e = array_search(max($row), $row);
            if (!isset(self::$arcFreeChance[$hexKey][$index][$e])) {
                self::$arcFreeChance[$hexKey][$index][$e] = (float)$view->chanceOf($ship, $context['guns'][$index]['weapon'], $context['enemies'][$e]['unit'], false);
            }
            if (self::$arcFreeChance[$hexKey][$index][$e] >= AIConfig::FIRE_PACE_CHANCE) {
                $budget -= $avail[$index];
                $fired[$index] = $avail[$index];
            } else {
                $poorer[$index] = max($row) / $avail[$index];
            }
        }
        arsort($poorer);
        foreach (array_keys($poorer) as $index) {
            $n = $avail[$index];
            $fire = max(0, min($n, $budget));
            $budget -= $fire;
            $fired[$index] = $fire;
            if ($fire == $n) continue;
            if ($fire == 0) {
                unset($damage[$index]);
                continue;
            }
            foreach ($damage[$index] as $e => $d) $damage[$index][$e] = $d * $fire / $n;
        }
    }

    /* SHIPS FIRST IN THE MOVEMENT (the user, 2026-12-10, on the Fire phase's rule FireDecider::shipsFirst - the skill 'shipsFirst': "This feels
       like a disconnect we should fix"). A slow gun kind (more than a turn of loading) whose row in $damage (gun index => enemy index =>
       damage, as fireTerms and nextTerms build it) holds an enemy SHIP at its floor or better (FireDecider::minimumChance) loses its FLIGHT
       entries: the Fire phase offers it no flight then, so a place is worth no more for turning a heavy gun onto fighters it would not fire
       at. Where it has no ship shot that good, the flights stay - it takes them then. The chance is the real formula's, arcs left out (the
       rows are those the arc holds), cached as the committed test's ($arcFreeChance, by $hexKey).
       Option C (the user, 2026-12-17 - FireDecider::shipsFirst): an ANTI-SHIP gun kind (FireDecider::antiShip, in the mode it is in) loses its
       flight entries while the enemy has any ship on the board (enemyShips - asked only when such a row holds a flight), ship entry or not. */
    private static function shipsFirst(AIView $view, BaseShip $ship, array $context, array &$damage, string $hexKey): void
    {
        if (!$view->skill('shipsFirst')) return;
        $premium = $view->skill('pulsePremium');
        $enemyShips = null;
        foreach ($damage as $index => $row) {
            if (!is_int($index) || empty($context['guns'][$index]['slow'])) continue;
            $weapon = $context['guns'][$index]['weapon'];
            $flights = array();
            $shipShot = false;
            foreach ($row as $e => $d) {
                $unit = $context['enemies'][$e]['unit'];
                if ($unit instanceof FighterFlight) {
                    $flights[] = $e;
                    continue;
                }
                if ($shipShot || $d <= 0) continue;
                if (!isset(self::$arcFreeChance[$hexKey][$index][$e])) self::$arcFreeChance[$hexKey][$index][$e] = (float)$view->chanceOf($ship, $weapon, $unit, false);
                if (self::$arcFreeChance[$hexKey][$index][$e] >= FireDecider::minimumChance($weapon, false, $premium)) $shipShot = true;
            }
            if (!$shipShot && count($flights) > 0 && FireDecider::antiShip($weapon)) {
                if ($enemyShips === null) $enemyShips = count(self::enemyShips($view)) > 0;
                $shipShot = $enemyShips;
            }
            if ($shipShot) foreach ($flights as $e) unset($damage[$index][$e]);
        }
    }

    /* Plan 10.15 - next turn's pace budget, after this turn's fire ($firedSlow: gun index => how many fired): the paced guns loaded then (those
       kept, and those back by then) and those back the turn after (a 2-turn gun fired now among them), against half the battery. */
    private static function nextPaceBudget(array $context, array $firedSlow): int
    {
        $counts = $context['pace'];
        $firedNow = 0;
        $backAfter = 0;
        foreach ($firedSlow as $index => $n) {
            if (empty($context['guns'][$index]['paced'])) continue;
            $firedNow += $n;
            if ((int)$context['guns'][$index]['weapon']->getLoadingTime() <= 2) $backAfter += $n;
        }
        $loaded = max(0, $counts['ready'][0] - $firedNow) + $counts['ready'][1];
        return max(0, $loaded + $counts['ready'][2] + $backAfter - intdiv($counts['battery'], 2));
    }

    /* What gun $index ($weapon) should do to enemy $e ($target) from the hex the ship stands in, ARC LEFT OUT (AIView::estimate,
       $needArc false) - asked by a caller that has found the arc holds the target for the facing it judges (estimate() with the
       arc is exactly onArc ? this : 0), worked out once per $hexKey (see $arcFree) and pair, only for pairs some facing needs. */
    private static function gunFire(AIView $view, BaseShip $ship, Weapon $weapon, BaseShip $target, string $hexKey, int $index, int $e): int|float
    {
        if (!isset(self::$arcFree[$hexKey][$index][$e])) self::$arcFree[$hexKey][$index][$e] = (float)$view->estimate($ship, $weapon, $target, false);
        return self::$arcFree[$hexKey][$index][$e];
    }

    /* Stage T9, M7: what the ship's Pulsar Mines ($context['pulsars']) should do from the end state judged to the enemy flights yet to
       move - each flight's start hex (where it stands now: $enemy['start']) within the mine's range (2) and its arc from the ship's end
       facing, the line between clear (PulsarMine::checkTargetConditions). Every live craft is attacked once, up to the mine's 18 attacks
       (createFireOrders - the flights in the game's unit order, as it walks them). Rows for ShipDecider::removed, keyed 'pulsar:mine:enemy'
       with that flight alone in them: the mine's attacks at one flight are no use at another, so it is not one gun choosing a target. */
    private static function pulsarFire(AIView $view, BaseShip $ship, array $context): array
    {
        $rows = array();
        if (count($context['pulsars']) == 0) return $rows;
        foreach ($context['pulsars'] as $m => $pulsar) {
            $mine = $pulsar['weapon'];
            $left = 18;
            foreach ($pulsar['flights'] as $e => $flight) {
                if ($left <= 0) break;
                if (!self::pulsarReaches($view, $ship, $mine, $context['enemies'][$e]['start'])) continue;
                $attacks = min($left, $flight['craft']);
                $left -= $attacks;
                $rows['pulsar:' . $m . ':' . $e] = array($e => $attacks * $flight['attack']);
            }
        }
        return $rows;
    }

    /* Would $mine, on $ship where it stands now, attack a craft on $hex? PulsarMine::checkTargetConditions: within the mine's range (2),
       in its arc - the bearing taken as dead ahead (0) when the craft shares the ship's hex - and a clear line. (Public for
       tests/ai/gravityNetHarness.php, which holds it to the engine's own attacks.) */
    public static function pulsarReaches(AIView $view, BaseShip $ship, Weapon $mine, OffsetCoordinate $hex): bool
    {
        $from = $ship->getHexPos();
        $distance = $from->distanceTo($hex);
        if ($distance > (int)$mine->range) return false;
        if ($distance == 0) {
            if (!Mathlib::isInArc(0, $mine->startArc, $mine->endArc)) return false;
        } else if (!$view->onArcHex($ship, $mine, $hex)) {
            return false;
        }
        $blocked = is_array($view->gamedata->blockedHexes) ? $view->gamedata->blockedHexes : array();
        return count($blocked) == 0 || !Mathlib::isLoSBlocked($from, $hex, $blocked);
    }

    /* What one enemy's guns loaded now should do to the ship this turn: from their arcs once it has moved (a flight from the best facing its
       combat pivots reach - G4b, Normal and Hard), every gun while it has yet to. */
    private static function incoming(AIView $view, BaseShip $ship, array $enemy, bool $clear): int|float
    {
        $kinds = array();
        foreach ($enemy['moved'] ? $enemy['arced'] : $enemy['any'] as $kind) {
            if (!$kind['now'] || (!$clear && !$kind['weapon']->ignoresLoS)) continue;
            $kinds[] = $kind;
        }
        if (!empty($enemy['pivots'])) return CombatPivotDecider::danger($view, $enemy['unit'], $kinds, $ship, $enemy['pivots']);
        $d = 0;
        foreach ($kinds as $kind) $d += $view->estimate($enemy['unit'], $kind['weapon'], $ship, $enemy['moved']) * $kind['count'];
        return $d;
    }

    /* The one-ply reply's choice (stage T5f-6): is $reply worse for the ship than $straight? Each array('offence' => the ship's
       expected damage at the enemy, 'danger' => the enemy's at the ship, its exposure and weight in) - their net for the ship in
       value: the ship's fire times what a point of the enemy is worth, less its losses times its own worth and the danger weight.
       The enemy flies on unless closing is strictly worse for the ship. */
    private static function worseReply(array $straight, array $reply, $worthEnemy, $worthShip, $dangerWeight): bool
    {
        $net = function (array $option) use ($worthEnemy, $worthShip, $dangerWeight) {
            return $option['offence'] * $worthEnemy - $dangerWeight * $option['danger'] * $worthShip;
        };
        return $net($reply) < $net($straight);
    }

    /* Where an enemy yet to move would end to shoot at $end best, for the one-ply reply: from where it starts, $enemy['reach']
       hexes towards $end - its speed and a point it could add - stopping a hex short. Null when that is no nearer than flying
       straight on takes it. */
    private static function replyHex(array $enemy, OffsetCoordinate $end)
    {
        $at = $enemy['start'];
        for ($step = 0; $step < $enemy['reach'] && $at->distanceTo($end) > 1; $step++) {
            $best = null;
            for ($direction = 0; $direction < 6; $direction++) {
                $n = $at->moveToDirection($direction);
                if ($best === null || $n->distanceTo($end) < $best->distanceTo($end)) $best = $n;
            }
            $at = $best;
        }
        return ($at->distanceTo($end) < $enemy['unit']->getHexPos()->distanceTo($end)) ? $at : null;
    }

    /* HARD's fleet focus (stage T5f-3, the skill 'fleetFocus'): a heavy gun's fire at the target MoveDecider chose for the
       fleet counts 1 + the skill - so the fleet's ships each move to bring their heavy guns on the same ship. 1 otherwise. */
    private static function focusFactor(array $gun, array $enemy, array $context): int|float
    {
        if ($context['focusBonus'] <= 0 || $context['focus'] === null || empty($gun['heavy'])) return 1.0;
        return ((int)$enemy['unit']->id === (int)$context['focus']) ? 1 + $context['focusBonus'] : 1.0;
    }

    /* The enemies as targets of fire from where $shooter stands now (stage T5f, the user's ruling on game 4774): each one's
       health and worth from that side - AIView::healthLeft with the shooter, the section its hits go through - at a level
       with the skill 'sectionHealth'. Any weight already in an enemy's worth (FlightDecider's interception weight) is kept.
       Without the skill, as they are. FlightDecider asks it too. */
    public static function targetsFrom(AIView $view, BaseShip $shooter, array $enemies): array
    {
        if (!$view->skill('sectionHealth')) return $enemies;
        foreach ($enemies as $e => $enemy) {
            $health = $view->healthLeft($enemy['unit'], $shooter);
            $enemies[$e]['worth'] = $enemy['worth'] * $enemy['health'] / $health;
            $enemies[$e]['health'] = $health;
        }
        return $enemies;
    }
}

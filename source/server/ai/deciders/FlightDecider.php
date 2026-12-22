<?php declare(strict_types=1);
/**
 * CPU opponent - where a fighter flight goes (TACTICAL_AI_PLAN.md section 5.4; stage T4, "flight
 * tactics: escort, strike, intercept"; reworked 2026-11-19 on the user's notes on game 4750).
 *
 * The moves are ShipMover's: every plan it offers is one the page accepts (tests/ai/
 * shipMoverHarness.php replays them through movement.js, jinking included), and so is the jinking
 * added to the plan chosen. This class only CHOOSES among the places the flight can end this turn,
 * scoring each in named terms (principle P7), in "value removed" - expected damage times what a
 * point of the unit hit is worth (its value over the damage that finishes it, FireDecider's worth),
 * no target counted past the damage that finishes it (ShipDecider::removed / lost):
 *
 *   offence  what the flight's guns should do from there, in their arcs, at THIS turn's Fire phase
 *            (AIView::atFireTime: a unit yet to move flies straight on, and fire at it counts
 *            MOVE_UNMOVED_OFFENCE). EVERY enemy unit is a target; an enemy flight near the bot's ships
 *            is worth FLIGHT_INTERCEPT_WEIGHT more to a flight that can shoot fighters;
 *   danger   what the enemy's guns could do to the flight there (FLIGHT_DANGER_WEIGHT): an enemy that
 *            has moved from its arcs - a flight moving after it knows which guns bear -, one yet to move
 *            with every gun at MOVE_UNMOVED_DANGER (it may turn to bring them to bear). The enemy's EW is
 *            this turn's, in sight since Initial Orders closed - its CCEW included;
 *   jinking  each place is priced twice, as it is and with all the jinking the thrust left allows
 *            (5% a level off the flight's own fire and off the fire aimed at it), and the better kept;
 *   closing  with nothing in reach from anywhere this turn, each hex between the flight's guns' reach
 *            and its nearest target - the raiders near the bot's ships when there are any
 *            (FLIGHT_CLOSING_PER_HEX) - while that target is within two turns;
 *   escort   with the enemy further off than that, each hex beyond FLIGHT_ESCORT_RANGE of the nearest
 *            of the bot's ships (FLIGHT_TETHER_PER_HEX): a flight with nothing to do keeps with the
 *            fleet, rather than flying into the enemy alone;
 *   board    the hazards ShipDecider pays (Hazards, stage T5c): terrain, the map edge, drifting fields,
 *            meteor swarms, the mines the bot can see.
 *
 * Its MISSION is named for the log: INTERCEPT when an enemy flight is within FLIGHT_INTERCEPT_RANGE of
 * one of the bot's ships and the flight's guns can fire at fighters, STRIKE otherwise. Until 2026-11-19
 * an intercepting flight counted ONLY those raiders as targets: in game 4750 an Aurora flight moving
 * last, with the Frazi out of its reach, fled from two G'Quans it could have fired on from 2-5 hexes
 * (its danger priced every G'Quan gun whatever its arc).
 *
 * LEVELS (stage T5f; the user's notes on game 4774): what the flight's own losses count for against the damage it deals
 * (the skill 'flightDanger' - Easy bold, Normal warier, Hard warier still), Hard pricing every jinking level on its best
 * places ('jink' = 'any': jinking takes the same 5% off both sides, so the trade turns where one side's chances run out
 * first), Easy's score noise, and each target's health from the flight's side (ShipDecider::targetsFrom). Plan 10.22 (the skill
 * 'flightDangerMoved' - the user, 2026-12-19: "Go with the even trade only against moved enemies"): fire from an enemy that has MOVED
 * counts that weight instead (Normal and Hard 1.0) - a flight moving after the enemy sees its coverage and takes an even trade into a
 * gap; fire from one yet to move keeps flightDanger. judge()'s 'risk' is the danger so weighed; every score but a rammer's subtracts it.
 *
 * G4c (plan 10.10, the skill 'jumpFlights' - Normal and Hard): the places that JUMP a moved enemy flight - its hex entered from astern
 * or a rear quarter, outside its forward guns' arcs - are asked of an aimed search (jumpSearch) and judged as any other place; in an
 * enemy's hex a place is keyed by the hex it came in from too (placeKey), since the bearings there are taken from it.
 *
 * G4d (plan 10.10, the skill 'thrustReserve' - Normal and Hard): while enemy flights YET TO MOVE could jump the flight, each place has a
 * term more - reserve: the return fire lost by the combat pivots its thrust spent no longer keeps (reserve(): never above 0 - it is 0 out
 * of their reach, and where all the turn's thrust is kept - so it never draws a flight toward them); each place is then judged and flown
 * by its plan that leaves most thrust, at every jinking level with the thrust that level leaves (jinkLeft) - jinking, manoeuvres and the
 * reserve on one scale. A flight that moves after every enemy flight keeps nothing back for it.
 *
 * NOT YET: pivots during Movement (combat pivots are CombatPivotDecider's, in the Fire phase), docking and launching (the bot's flights
 * start on the map), Fighter Missions, flights working together (T5f-3).
 */
class FlightDecider
{
    //What the last orders() did, for tac_ai_log: missions given, flights jinking, flights that had to fire (stage T6g), Hunter-Killers (M2).
    //(stage T9, M11: 'home' - flights going home to reload, 'docking' - of them, those flown into their carrier's hex to dock)
    //(G4c: 'jumpAsked' / 'jumpFound' - approaches into a moved enemy flight's hex asked of the aimed search / reached; 'jumping' - flights
    //that end in one, in from astern or a rear quarter. G4d: 'threatened' - flights enemy flights yet to move could jump, 'reserving' - of
    //them, those that kept thrust for a combat pivot or more, 'kept' - the pivots kept. Plan 10.16: 'held' - held by the fleet line. G3:
    //'leashed' - flights on the base defence's attack leash. M1/M14: 'board' - pod flights with a quarry to board, 'boardIn' - of them, those
    //that end in a quarry's hex to board it. Plan 10.18: 'wing' - decisions whose wing holds the flight and another, 'sharers' - the most
    //units such a decision shared the enemy's fire with; 'pressed' - flights whose danger weight their idle turns lowered, 'pressLow' /
    //'pressHigh' - the lowest and highest such weight. Plan 10.19: 'covered' - decisions closing where a target less covered by CCEW than the
    //nearest is in the closing term). Plan 10.23: 'setup' - decisions setting up next turn's attack, no attack paying now (FlightAmbush::beyondNext); 'ambush' - decisions
    //priced against an enemy flight yet to move that could reach them (FlightAmbush::prepare); 'cut' / 'cutN' - the share of the chosen place's
    //fire the firing order cut, summed, and how many such places)
    public static $last = array('strike' => 0, 'intercept' => 0, 'escort' => 0, 'jinking' => 0, 'searched' => 0, 'found' => 0, 'forced' => 0, 'hunt' => 0, 'ramming' => 0,
        'home' => 0, 'docking' => 0, 'jumpAsked' => 0, 'jumpFound' => 0, 'jumping' => 0,
            'threatened' => 0, 'reserving' => 0, 'kept' => 0, 'held' => 0, 'leashed' => 0, 'board' => 0, 'boardIn' => 0, 'wing' => 0, 'sharers' => 0, 'pressed' => 0, 'pressLow' => 0, 'pressHigh' => 0,
            'covered' => 0, 'setup' => 0, 'ambush' => 0, 'cut' => 0, 'cutN' => 0);

    //Stage T6g: what a place where a flight that must fire cannot is marked down by - more than any other term can make up.
    const MUST = 1.0e6;
    //(2026-11-29, plan 10.14) the fastest a flight's engagement ceiling ever rises to far off (ShipMover's speed loops stop at 30 too)
    const ENGAGE_TOP = 30;

    public static function reset(): void
    {
        self::$last = array('strike' => 0, 'intercept' => 0, 'escort' => 0, 'jinking' => 0, 'searched' => 0, 'found' => 0, 'forced' => 0, 'hunt' => 0, 'ramming' => 0,
            'home' => 0, 'docking' => 0, 'jumpAsked' => 0, 'jumpFound' => 0, 'jumping' => 0,
            'threatened' => 0, 'reserving' => 0, 'kept' => 0, 'held' => 0, 'leashed' => 0, 'board' => 0, 'boardIn' => 0, 'wing' => 0, 'sharers' => 0, 'pressed' => 0, 'pressLow' => 0, 'pressHigh' => 0,
            'covered' => 0, 'setup' => 0, 'ambush' => 0, 'cut' => 0, 'cutN' => 0);
    }

    //For the harness and scratch checks only: set to an array and rows() appends its six best places, terms and all.
    public static $trace = null;

    /* Stage T8 (decision time): the flight's guns' expected damage at each enemy from one hex at one jinking level, arcs left out
       (AIView::estimate, $needArc false) - per flight decision. As for a ship (ShipDecider::$arcFree): what a gun does from a hex
       does not depend on which way the flight points or how fast it goes (checked over 4,752 gun / target pairs, flights jinking
       included), only whether the arc holds the target - and a flight's places are judged once per facing. */
    private static $arcFree = array();
    //G4d: the flight's fire at each enemy flight yet to move where it would jump it (reserve()) - "hex|jinking" => enemy => gun => damage
    private static $reserveFire = array();

    //Stage T8: this flight's share of its submission's CPU time (set by MoveDecider around each unit, then cleared); null = no budget.
    public static $share = null;
    public static $lastShare = null; //...the share the last rows() had (for the harnesses)
    public static $lastPick = null; //plan 10.23: the terms of the place the last rows() chose - judge()'s (for the harnesses)

    /* The rows for one flight: a ShipMover plan, with jinking levels after it. $view is the bot's
       masked view of the Movement phase; $hazards the board, built once for the decision. */
    public static function rows(AIView $view, ShipMover $mover, BaseShip $flight, Hazards $hazards): array
    {
        self::$arcFree = array();
        self::$reserveFire = array();
        FlightAmbush::reset(); //plan 10.23: its per-decision estimates and the side's ships
        self::$lastPick = null;
        /* Stage T8: the flight's share of its submission's CPU time, when MoveDecider gives one (AIConfig::MOVE_SUBMISSION_SECONDS) -
           the search stops at MOVE_SEARCH_SHARE of it (plainest plans first), the coverage search is not begun past MOVE_JUDGE_SHARE's
           start, and the judging stops at the end with at least one place judged. No share: as before, unbounded. */
        $started = AIConfig::cpuSeconds();
        $deadline = (self::$share !== null) ? $started + max(0.001, (float)self::$share) : null;
        $searchEnd = ($deadline === null) ? null : $started + (float)self::$share * AIConfig::MOVE_SEARCH_SHARE;
        self::$lastShare = self::$share;
        $plans = $mover->enumerate(AIConfig::FLIGHT_PLANS, $searchEnd);
        if (count($plans) == 0) return MoveDecider::choose($mover, $hazards->blocked, $hazards->bounds);

        //plan 10.18 (the skill 'pressure'): its first turn in reach since its last shot, before context() prices its idle turns
        Posture::noteReach($view, $flight);
        $context = self::context($view, $flight, $mover);
        if ($context['pressure'] < 1) {
            self::$last['pressLow'] = (self::$last['pressed'] == 0) ? $context['dangerWeight'] : min(self::$last['pressLow'], $context['dangerWeight']);
            self::$last['pressHigh'] = max(self::$last['pressHigh'], $context['dangerWeight']);
            self::$last['pressed']++;
        }
        //plan 10.18 (the skill 'wing'): the enemy's fire shared with the rest of the bot's side - before the searches, which judge with it
        FlightWing::prepare($view, $flight, $context);
        if ($context['ambushFlights'] > 0) self::$last['ambush']++; //plan 10.23
        if ($context['wing'] !== null && isset($context['wing']['in'][(int)$flight->id]) && count($context['wing']['in']) > 1) {
            self::$last['wing']++;
            self::$last['sharers'] = max(self::$last['sharers'], $context['sharers']);
        }
        $start = $flight->getHexPos();

        //Stage T5f-2: the places around the targets the enemy's guns cover least, which the plainest-first search never reaches.
        if ($searchEnd === null || AIConfig::cpuSeconds() < $searchEnd) {
            foreach (self::coverageSearch($view, $mover, $flight, $plans, $context, $hazards, $start, $searchEnd) as $plan) $plans[] = $plan;
        }
        //G4c (Normal, Hard): the ways into a moved enemy flight's hex from astern or a rear quarter, which the plainest-first search rarely offers
        $jumped = array(); //"q,r" of each enemy flight's hex asked => its facing
        if ($context['ram'] === null && $context['home'] === null && ($searchEnd === null || AIConfig::cpuSeconds() < $searchEnd)) {
            foreach (self::jumpSearch($view, $mover, $flight, $plans, $context, $start, $jumped, $searchEnd) as $plan) $plans[] = $plan;
        }
        //(2026-11-29, plan 10.14) a flight over its engagement ceilings also asks for plans that brake down to them (brakedPlans)
        if ($context['engage'] !== null && $context['ram'] === null && $context['home'] === null && ($searchEnd === null || AIConfig::cpuSeconds() < $searchEnd)) {
            foreach (self::brakedPlans($mover, $context, $searchEnd) as $plan) $plans[] = $plan;
        }
        //Stage T9, M2: a flight designed to ram also asks for plans that END where its quarry will be at the Fire phase
        if ($context['ram'] !== null && ($searchEnd === null || AIConfig::cpuSeconds() < $searchEnd)) {
            foreach (self::ramSearch($view, $mover, $flight, $plans, $context) as $plan) $plans[] = $plan;
        }
        //M1/M14: a pod flight also asks for plans into its quarry's hex at the Fire phase, by an edge that gives a free section
        if ($context['board'] !== null && ($searchEnd === null || AIConfig::cpuSeconds() < $searchEnd)) {
            foreach (self::boardSearch($view, $mover, $flight, $plans, $context, $start, $searchEnd) as $plan) $plans[] = $plan;
        }
        /* Stage T9, M11 - HOME TO RELOAD (HangarDecider::home: dry, with a carrier that can take it and reload it). Where the carrier has
           moved this turn - its end known - the flight flies a plan that lets it dock (dockRows); else it closes on where the carrier
           will be (judge()'s 'home', in hexes) and keeps out of fire, the places nearer it asked of an aimed search too. */
        if ($context['home'] !== null) {
            $docking = self::dockRows($view, $mover, $plans, $flight, $context['home']);
            if ($docking !== null) {
                self::$last['home']++;
                self::$last['docking']++;
                return $docking;
            }
            $hex = $context['home']['hex'];
            foreach ($mover->enumerateToward(array($hex->q . ',' . $hex->r => true), AIConfig::FLIGHT_HOME_PLANS) as $plan) $plans[] = $plan;
        }

        /* One estimate per place and facing: that is all fire and danger depend on - and per jinking level. The most a
           place allows is what the plan to it that leaves most thrust can buy. (G4c, 'jumpFlights': in an enemy's hex at the Fire
           phase the hex the plan came in from too - placeKey.) */
        //(M1/M14: a pod flight at every level - the way into a quarry's hex picks the section it boards)
        $occupied = (!$view->skill('jumpFlights') && $context['board'] === null) ? array() : $view->atFireTime(function () use ($context) {
            $hexes = array();
            foreach ($context['enemies'] as $enemy) $hexes[$enemy['unit']->getHexPos()->q . ',' . $enemy['unit']->getHexPos()->r] = true;
            return $hexes;
        }, array((int)$flight->id));
        $groups = array();
        foreach ($plans as $index => $plan) $groups[self::placeKey($plan, $occupied, $start)][] = $index;
        /* G4d: while enemy flights yet to move could jump the flight (the skill 'thrustReserve'), the thrust a place keeps is worth something
           at every jinking level - so each place is judged, and flown, by its plan that leaves most thrust (jinking or not), and the thrust
           left after each jinking level is known (jinkLeft). Otherwise as before: the plainest plan unjinked, the one leaving most thrust
           when it jinks. */
        $reserveOn = count($context['threats']) > 0;
        $jinkable = array(); //key => array(the plan leaving most thrust, the jinking levels it has room for, level => thrust left after it or null)
        foreach ($groups as $key => $indexes) {
            $pick = $indexes[0];
            foreach ($indexes as $index) {
                if ($plans[$index]['thrustLeft'] > $plans[$pick]['thrustLeft']) $pick = $index;
            }
            if ($reserveOn) {
                list($room, $left) = self::jinkLeft($mover, $plans[$pick]);
                $jinkable[$key] = array($pick, $room, $left);
            } else {
                $jinkable[$key] = array($pick, self::jinkRoom($mover, $plans[$pick]), null);
            }
        }

        //Each place, as it is and jinking all the thrust allows: array of jinking levels => its terms. (Stage T8: until the share is spent.)
        $judged = $view->atFireTime(function () use ($view, $flight, $plans, $groups, $jinkable, $context, $hazards, $start, $deadline, $reserveOn) {
            $out = array();
            foreach ($groups as $key => $indexes) {
                if ($deadline !== null && count($out) > 0 && AIConfig::cpuSeconds() > $deadline) break;
                $out[$key] = array(0 => self::judge($view, $flight, $plans[$reserveOn ? $jinkable[$key][0] : $indexes[0]], 0, $context, $hazards, $start, self::kept($jinkable[$key], 0)));
                $room = $jinkable[$key][1];
                if ($room > 0) $out[$key][$room] = self::judge($view, $flight, $plans[$jinkable[$key][0]], $room, $context, $hazards, $start, self::kept($jinkable[$key], $room));
            }
            return $out;
        }, array((int)$flight->id));

        //Nothing in reach from anywhere: close on the target, or keep with the fleet when it is further than two turns off.
        $inReach = false;
        foreach ($judged as $variants) {
            foreach ($variants as $j) if ($j['offence'] > 0) $inReach = true;
        }
        //(a flight designed to ram never falls back to escorting: it hunts - see $score below; M1/M14: nor does a pod flight - it boards)
        $farOff = ($context['ram'] === null && $context['board'] === null) && ($context['nearest'] > 2 * self::reach($plans, $context['guns']));
        self::$last[($context['home'] === null && !$inReach && $farOff && !$context['lastStand']) ? 'escort' : $context['mission']]++;
        if ($context['hold'] !== null && $context['home'] === null && $context['ram'] === null && $context['board'] === null) self::$last['held']++; //plan 10.16
        if ($context['leash'] !== null && $context['home'] === null && $context['ram'] === null && $context['board'] === null) self::$last['leashed']++; //G3
        //plan 10.19: closing (nothing in reach, the target within two turns) where a target less covered by CCEW than the nearest is in the term
        if ($context['home'] === null && $context['ram'] === null && $context['board'] === null && !$context['lastStand'] && !$inReach && !$farOff
            && !empty($context['coverDiffers'])) self::$last['covered']++;

        /* A SIDE DOWN TO ITS FIGHTERS (stage T6g, AIConfig::FLIGHT_MAX_IDLE_TURNS): with no fleet to keep with, each hex short of
           the target costs at every distance - the flight does not fly further off than it must; and a flight that MUST fire this
           turn goes where a gun of it has a solid shot (FLIGHT_MUST_CHANCE, its jinking counted: an enemy moving after it must not
           take the shot away - the first self-play batch's forced flights jinked their chances down to the 5% floor and lost them),
           else where it has any shot FireDecider takes, else as near as it can get - the best such place by the usual terms. */
        $must = $context['mustShoot'];
        $tier = 0; //2: a solid shot can be had this turn; 1: only a shot over the floor; 0: none
        $leashed = false; //a place within FLIGHT_LEASH of the target can be reached this turn
        foreach ($judged as $variants) {
            foreach ($variants as $j) {
                if ($must) $tier = max($tier, ($j['shoots'] >= AIConfig::FLIGHT_MUST_CHANCE) ? 2 : (($j['shoots'] > 0) ? 1 : 0));
                if ($j['leash'] == 0) $leashed = true;
            }
        }
        if ($must) self::$last['forced']++;

        /* Stage T9, M2 - A FLIGHT DESIGNED TO RAM (the Orieni Hunter-Killers; the user, 2026-11-23: units designed to ram "can and should
           always Ram"). Where some place ends in a quarry's hex at the Fire phase, only those places are chosen from, by what the ram
           should do there (judge()'s 'ram' - the flight's own speed and jinking lower its chance, so the slower, unjinked way in wins) and
           the board's hazards: rams resolve before the other fire, so the fire the flight would take there counts for nothing. Else it
           HUNTS: each hex short of its nearest quarry costs RAM_PURSUIT times a flight's closing, speed beyond the chase speed as a hex
           short (it must still be able to stop on its quarry), and the fire it would take only RAM_DANGER_SHARE as much. */
        $ramming = false;
        if ($context['ram'] !== null) {
            foreach ($judged as $variants) {
                foreach ($variants as $j) if ($j['ram'] > 0) $ramming = true;
            }
            if ($ramming) self::$last['ramming']++;
        }
        /* M1/M14 (Task 5) - A POD FLIGHT BOARDS. Where some place ends in a quarry's hex with a boarding worth something there (judge()'s
           'board': unjinked, a free section, the speeds matched), only those places are chosen from - by that worth, less the fire the flight
           takes there and the board's hazards. Else it closes: each hex beyond its boarding reach of the nearest quarry next turn costs
           BOARD_PURSUIT times a flight's closing, each hex to that quarry a flight's closing (2026-12-12, game 7035: inside the reach no place
           was better than another, and a pod pointed away flew on), speed beyond the chase speed as a hex short, the fire it takes at the
           level's caution, and each hex beyond the fleet a flight's tether. */
        //(design 4, anti-goal: "pods run through heavy fire into low-value boardings" - a boarding place counts only where its worth is at
        //least BOARD_RISK_SHARE of the fire taken there; the same at every level - design 6.8 - so not at the level's caution)
        $boards = function (array $j) use ($context) {
            return $j['board'] > 0 && $j['board'] >= AIConfig::BOARD_RISK_SHARE * $j['danger'];
        };
        $boarding = false;
        if ($context['board'] !== null) {
            foreach ($judged as $variants) {
                foreach ($variants as $j) if ($boards($j)) $boarding = true;
            }
        }
        /* plan 10.23 (the skill 'flightSetup') - WHEN NO ATTACK PAYS, SET UP NEXT TURN'S: a striking flight with a target in reach but no
           judged place whose offence beats its risk scores each place also by the hexes it would still lack next turn (beyondNext) and
           its distance beyond the fleet - everything else in the strike score stays, so a waiting place out of ambush reach wins. Not
           going home, ramming, boarding, or down to its fighters. (Hard's extra jinking levels are judged below: one that pays turns it off.) */
        $paying = function (array $judged) {
            foreach ($judged as $variants) {
                foreach ($variants as $j) if ($j['offence'] - $j['risk'] > 0) return true;
            }
            return false;
        };
        $setup = !empty($context['setupOn']) && $inReach && $context['home'] === null && $context['ram'] === null && $context['board'] === null
            && !$context['lastStand'] && !$must && !$paying($judged);
        $score = function (array $j) use ($context, $inReach, $farOff, $must, $tier, $leashed, $ramming, $boarding, $boards, &$setup) {
            //stage T9, M11: going home to reload - each hex from where the carrier will be, as a flight's closing, and the fire it takes there
            //(plan 10.22: every score but a rammer's subtracts judge()'s 'risk' - the danger at the flight's caution, by who has moved)
            if ($context['home'] !== null) return -$j['risk'] - $j['hazard'] - AIConfig::FLIGHT_CLOSING_PER_HEX * $j['home'];
            if ($context['board'] !== null) {
                if ($boarding) return $boards($j) ? $j['board'] - $j['risk'] - $j['hazard'] : -self::MUST;
                return -$j['risk'] - $j['hazard']
                    - AIConfig::FLIGHT_CLOSING_PER_HEX * (AIConfig::BOARD_PURSUIT * $j['beyondBoard'] + $j['boardNear'] + $j['fast'])
                    - AIConfig::FLIGHT_TETHER_PER_HEX * $j['beyondFleet'];
            }
            if ($context['ram'] !== null) {
                //(never jinking into a ram: it lowers the ram's chance and buys nothing - and where a ram already finishes the target
                //either way the two would tie)
                if ($ramming) return ($j['ram'] > 0 && $j['jink'] == 0) ? $j['ram'] - $j['hazard'] : -self::MUST;
                /* (2026-11-26) no ram this turn: within ramming reach of the quarry for next turn (beyondRam - each hex beyond it
                   costs as a hex short did), and there close to the fleet, for its covering fire (the tester: "move within ramming
                   range for next turn, or stay close to own ships for covering fire") - no longer onto the quarry's own hex. */
                return -$context['ramDanger'] * $j['danger'] - $j['hazard']
                    - AIConfig::FLIGHT_CLOSING_PER_HEX * (AIConfig::RAM_PURSUIT * $j['beyondRam'] + $j['fast'])
                    - AIConfig::FLIGHT_TETHER_PER_HEX * $j['beyondFleet'];
            }
            $s = $j['offence'] - $j['risk'] - $j['hazard'] - $context['support'] * $j['apart']
                - AIConfig::FLIGHT_COST_SLOW * $j['slow'] //(2026-11-26) under speed 5 a flight loses initiative
                + $j['reserve'] //G4d: the return fire its kept pivots buy against enemy flights yet to move
                - $context['holdCost'] * $j['held'] //plan 10.16: moving first, held by the fleet line
                - $context['holdCost'] * $j['baseOver']; //G3: each hex beyond the base defence's attack leash
            //(2026-11-29, plan 10.14) near the enemy, thrust kept for three turns - two at the most
            if ($context['engage'] !== null) $s -= $context['engage']['costThree'] * $j['overThree'] + $context['engage']['costTwo'] * $j['overTwo'];
            //down to its fighters: within FLIGHT_LEASH of the target where it can be, else as near as it gets - before anything else
            if ($context['lastStand']) $s -= $leashed ? (($j['leash'] > 0) ? self::MUST : 0) : self::MUST * $j['leash'];
            if ($context['lastStand']) $s -= AIConfig::FLIGHT_CLOSING_PER_HEX * ($j['short'] + $j['fast']);
            else if (!$inReach) $s -= $farOff ? AIConfig::FLIGHT_TETHER_PER_HEX * $j['beyondFleet'] : AIConfig::FLIGHT_CLOSING_PER_HEX * $j['shortEW']; //plan 10.19: cover in
            else if ($setup) $s -= AIConfig::FLIGHT_CLOSING_PER_HEX * $j['beyondNext'] + AIConfig::FLIGHT_TETHER_PER_HEX * $j['beyondFleet']; //plan 10.23
            if ($must && $tier == 2) $s -= ($j['shoots'] >= AIConfig::FLIGHT_MUST_CHANCE) ? 0 : self::MUST;
            else if ($must && $tier == 1) $s -= ($j['shoots'] > 0) ? 0 : self::MUST;
            else if ($must) $s -= self::MUST * ($j['short'] + $j['fast']); //as near as it can get - without outrunning the chase
            return $s;
        };

        /* HARD jinks at whatever level pays (stage T5f, the user's ruling on game 4774: "balance having reasonable hit chances
           vs reducing chances of being hit to near 0" - there, 3 hexes off a CCEW ship, jinking 4-6). Jinking takes the same
           5% off both sides' chances, so the trade turns only where one side's chances run out first: every level between
           none and the most the thrust allows is priced, on the places that already score best (FLIGHT_JINK_PLACES). */
        if ($view->skill('jink') === 'any' && ($deadline === null || AIConfig::cpuSeconds() <= $deadline)) {
            $top = array();
            foreach ($judged as $key => $variants) {
                $top[$key] = max(array_map($score, $variants));
            }
            arsort($top);
            $view->atFireTime(function () use ($view, $flight, $plans, $jinkable, $context, $hazards, $start, &$judged, $top) {
                foreach (array_slice(array_keys($top), 0, AIConfig::FLIGHT_JINK_PLACES) as $key) {
                    for ($level = 1; $level < $jinkable[$key][1]; $level++) $judged[$key][$level] = self::judge($view, $flight, $plans[$jinkable[$key][0]], $level, $context, $hazards, $start, self::kept($jinkable[$key], $level));
                }
            }, array((int)$flight->id));
            if ($setup && $paying($judged)) $setup = false; //plan 10.23: a jinking level that pays - an attack after all
        }

        /* Easy's score noise (stage T5f, plan 5.8): each place judged a little better or worse than it is, a draw fixed by the
           seat's seed - in hexes of the flight's own value, as a ship's. */
        $noise = (float)$view->skill('noise') * AIConfig::MOVE_HEX_VALUE * $view->value($flight);

        $best = null;
        $bestScore = null;
        $scores = array();
        foreach ($judged as $key => $variants) {
            foreach ($variants as $levels => $j) {
                $s = $score($j);
                $scores[$key . ($levels > 0 ? ' jink ' . $levels : '')] = array($s, $j);
                if ($noise > 0) $s += $noise * $view->noise('flight|' . $flight->id . '|' . $key . '|' . $levels);
                if ($bestScore === null || $s > $bestScore) {
                    $bestScore = $s;
                    $best = array($key, $levels);
                }
            }
        }
        if (is_array(self::$trace)) {
            uasort($scores, function ($a, $b) { return $b[0] <=> $a[0]; });
            foreach (array_slice($scores, 0, 6, true) as $place => $t) {
                self::$trace[] = sprintf('  %8.1f  %-16s fire %.0f danger %.0f (alone %.0f) hazard %.0f short %d beyond %d', $t[0], $place, $t[1]['offence'], $t[1]['danger'], $t[1]['dangerAlone'], $t[1]['hazard'], $t[1]['short'], $t[1]['beyondFleet'])
                    . ($reserveOn ? sprintf(' reserve %.0f (%d pivots)', $t[1]['reserve'], $t[1]['pivots']) : '')
                    . ($context['board'] !== null ? sprintf(' board %.0f (unit %s section %s) beyondBoard %d near %d', $t[1]['board'], var_export($t[1]['boardTarget'], true), var_export($t[1]['boardSection'], true), $t[1]['beyondBoard'], $t[1]['boardNear']) : '');
            }
        }

        //The plan to that place: the plainest, or - when it jinks, or keeps thrust for pivots (G4d) - the one leaving most thrust.
        list($key, $levels) = $best;
        $jink = ($levels > 0);
        $pick = ($jink || $reserveOn) ? $jinkable[$key][0] : $groups[$key][0];

        $plotted = self::replay($mover, $plans[$pick]);
        if ($plotted === null) return MoveDecider::choose($mover, $hazards->blocked, $hazards->bounds); //cannot happen: the plan was found this way
        if ($jink && $plotted->jinkLevels($levels) > 0) self::$last['jinking']++;
        if ($setup) self::$last['setup']++; //plan 10.23
        self::$lastPick = $judged[$key][$levels];
        if ($context['fireOrder'] && $judged[$key][$levels]['offenceRaw'] > 0) { //plan 10.23: the share of its fire the firing order cut there
            self::$last['cut'] += 1 - $judged[$key][$levels]['offence'] / $judged[$key][$levels]['offenceRaw'];
            self::$last['cutN']++;
        }
        if (self::jumps($plans[$pick], $jumped, $start)) self::$last['jumping']++;
        //M1/M14: going in to board - the claim on the quarry's section, for the flights decided after it (BoardingDecider's ledger)
        if ($context['board'] !== null && $judged[$key][$levels]['board'] > 0) {
            self::$last['boardIn']++;
            $contingents = 0;
            foreach ($context['board']['boarders'] as $mount) $contingents += (int)$mount['weapon']->ammunition;
            $quarry = $view->gamedata->getShipById($judged[$key][$levels]['boardTarget']);
            if ($quarry) BoardingDecider::note($view, $flight, $quarry, $judged[$key][$levels]['boardSection'], $contingents, $context['board']['count']);
        }
        if ($reserveOn) {
            self::$last['threatened']++;
            if ($judged[$key][$levels]['pivots'] > 0) {
                self::$last['reserving']++;
                self::$last['kept'] += $judged[$key][$levels]['pivots'];
            }
        }

        return $plotted->rows();
    }

    /* THE COVERAGE SEARCH (stage T5f-2; the user's note on game 4774: "Hard fighters could also find hexes where there is little
       or no light weapon coverage from the enemy and try to position themselves there. Normal mode could do a simpler search
       for this positioning too"). The plainest-first search reaches only the near-straight cone of a fast flight's places (133
       of the ~550 hexes a speed-9 Aurora can end in). So every hex within FLIGHT_COVERAGE_RANGE of a target the flight could
       reach, facing that target (a flight's guns bear forward), is judged as if the flight stood there - the real fire both
       ways, the enemy's arcs where it has moved - and the best of those the search did not reach (the level's skill
       'coverageGoals': Normal a few, Hard more, Easy none) are asked of ShipMover::enumerateToward. Returns the plans found;
       rows() judges them again with their real paths, among all the others.
       Each place gets an aimed search of AIConfig::FLIGHT_COVERAGE_PLANS, and up to FLIGHT_COVERAGE_TRIES x 'coverageGoals' places
       are asked (the user's notes on game 5826: with 2 and 3x an Aurora moving last, heading away from all three enemies, reached
       none of its 12 places - the loop back needed a longer search, and the best-scored places can all lie beyond the enemy, out of
       any plan's reach - and ended 9-11 hexes off with no shot). $until (CPU seconds, null = no budget): no place is asked once the
       flight's search time is spent. */
    private static function coverageSearch(AIView $view, ShipMover $mover, BaseShip $flight, array $plans, array $context, Hazards $hazards, OffsetCoordinate $start, int|float|null $until = null): array
    {
        $wanted = (int)$view->skill('coverageGoals');
        if ($wanted <= 0 || count($context['guns']) == 0) return array();

        $reached = array();
        $speed = 0;
        foreach ($plans as $plan) {
            $reached[$plan['position']->q . ',' . $plan['position']->r . ',' . $plan['facing']] = true;
            $speed = max($speed, (int)$plan['speed']);
        }
        $last = $flight->getLastMovement();
        $now = $last ? (int)$last->speed : $speed;

        //Each hex near a target in reach, facing it: "q,r,facing" => the place as a plan (no path: the board is asked again later)
        $candidates = array();
        foreach ($context['enemies'] as $enemy) {
            $at = $enemy['unit']->getHexPos();
            if ($start->distanceTo($at) > $speed + AIConfig::FLIGHT_COVERAGE_RANGE) continue;
            $toward = Mathlib::hexCoToPixel($at);
            foreach (self::around($at, AIConfig::FLIGHT_COVERAGE_RANGE) as $hex) {
                if ($start->distanceTo($hex) > $speed - 1) continue; //further, a plan rarely has the thrust left to turn and face it
                $facing = ($hex->equals($at)) ? (int)$last->facing
                    : ((int)round(Mathlib::getCompassHeadingOfPoint(Mathlib::hexCoToPixel($hex), $toward) / 60)) % 6;
                $key = $hex->q . ',' . $hex->r . ',' . $facing;
                if (isset($reached[$key]) || isset($candidates[$key])) continue;
                $candidates[$key] = array('position' => $hex, 'heading' => $facing, 'facing' => $facing, 'speed' => $now, 'path' => array());
            }
        }
        if (count($candidates) == 0) return array();

        $scored = $view->atFireTime(function () use ($view, $flight, $candidates, $context, $hazards, $start) {
            $out = array();
            foreach ($candidates as $key => $place) {
                $j = self::judge($view, $flight, $place, 0, $context, $hazards, $start);
                $out[$key] = $j['offence'] - $j['risk'] - $j['hazard']; //(plan 10.22: so a gap that pays at the even trade is searched at all)
            }
            return $out;
        }, array((int)$flight->id));
        arsort($scored);

        //the best places first, until $wanted of them are reached (a place may be out of the thrust's reach: then the next)
        $found = array();
        $asked = 0;
        $reachedGoals = 0;
        foreach (array_keys($scored) as $key) {
            if ($reachedGoals >= $wanted || $asked >= AIConfig::FLIGHT_COVERAGE_TRIES * $wanted || $scored[$key] <= 0) break;
            if ($until !== null && AIConfig::cpuSeconds() > $until) break;
            $asked++;
            $place = $candidates[$key];
            $got = $mover->enumerateToward(array($place['position']->q . ',' . $place['position']->r => $place['facing']), AIConfig::FLIGHT_COVERAGE_PLANS);
            foreach ($got as $plan) $found[] = $plan;
            if (count($got) > 0) $reachedGoals++;
            if (is_array(self::$trace)) self::$trace[] = sprintf('  coverage goal %-10s %8.1f  %d plans', $key, $scored[$key], count($got));
        }
        self::$last['searched'] += $asked;
        self::$last['found'] += $reachedGoals;
        return $found;
    }

    /* G4c - JUMPING A MOVED ENEMY FLIGHT (plan 10.10; the skill 'jumpFlights' - Normal and Hard; the user, 2026-12-06: "if an enemy fighter
       flight is jinking, you can move onto the same hex from a direction they are not facing and as long as your own flight is not jinking it
       will ignore the jinking to-hit penalty"). Two units in one hex take their bearings from the hex the later mover came in from (mathlib::
       getCompassHeadingOfShip; judge() stands the flight there - AIView::enteredFrom): a flight that enters a moved enemy flight's hex on the
       enemy's own facing F (from astern) or F-1 / F+1 (a rear quarter) has the enemy dead ahead, while the enemy's forward guns need three or
       two combat pivots to answer - G4b prices them, at the -1. The plainest-first search reaches that hex, if at all, the plainest way (mostly
       head on), so for each of the FLIGHT_JUMP_TARGETS nearest moved enemy flights within the flight's reach (its speed and all its thrust -
       PowerDecider::maxMove), ShipMover::enumerateToward is asked for FLIGHT_JUMP_PLANS plans into its hex on each of the three headings, ENTERED
       from the neighbour behind that heading (asked by its facing alone, the search flew in head on and turned about in the hex) - one a search
       already reached is not asked again. No new term: rows() judges the places found as any other, jinking levels included (unjinked,
       the engine ignores the target's jinking from its hex - Weapon::calculateHitBase). $jumped is filled with the hexes asked ("q,r" => the
       enemy's facing). $until (CPU seconds, null = no budget): nothing more is asked once the flight's search time is spent. */
    private static function jumpSearch(AIView $view, ShipMover $mover, BaseShip $flight, array $plans, array $context, OffsetCoordinate $start, array &$jumped, int|float|null $until = null): array
    {
        if (!$view->skill('jumpFlights')) return array();
        $antiFighter = false;
        foreach ($context['guns'] as $gun) if (isset($gun['weapon']->fireControl[0])) $antiFighter = true;
        if (!$antiFighter) return array();

        $reach = PowerDecider::maxMove($flight);
        $near = array();
        foreach ($context['enemies'] as $enemy) {
            if (!$enemy['moved'] || !($enemy['unit'] instanceof FighterFlight)) continue;
            $last = $enemy['unit']->getLastMovement();
            if (!$last || !$last->position) continue;
            $distance = $start->distanceTo($enemy['unit']->getHexPos());
            if ($distance == 0 || $distance > $reach) continue;
            $near[] = array($distance, $enemy['unit']->getHexPos(), (int)$last->facing);
        }
        if (count($near) == 0) return array();
        usort($near, function ($a, $b) { return $a[0] - $b[0]; });

        //the places the searches already have: "q,r,facing<entered from"
        $reached = array();
        foreach ($plans as $plan) {
            $from = self::entryHex($plan, $start);
            $reached[$plan['position']->q . ',' . $plan['position']->r . ',' . $plan['facing'] . '<' . $from->q . ',' . $from->r] = true;
        }

        $found = array();
        foreach (array_slice($near, 0, AIConfig::FLIGHT_JUMP_TARGETS) as $one) {
            list(, $at, $facing) = $one;
            $hex = $at->q . ',' . $at->r;
            $jumped[$hex] = $facing;
            foreach (array(0, 5, 1) as $turn) { //astern first, then the quarters
                if ($until !== null && AIConfig::cpuSeconds() > $until) break 2;
                $heading = ($facing + $turn) % 6;
                $from = $at->moveToDirection(($heading + 3) % 6);
                if (isset($reached[$hex . ',' . $heading . '<' . $from->q . ',' . $from->r])) continue;
                self::$last['jumpAsked']++;
                $got = $mover->enumerateToward(array($hex => array('facing' => $heading, 'from' => $from)), AIConfig::FLIGHT_JUMP_PLANS);
                if (count($got) > 0) self::$last['jumpFound']++;
                foreach ($got as $plan) $found[] = $plan;
                if (is_array(self::$trace)) self::$trace[] = sprintf('  jump goal %-8s heading %d  %d plans', $hex, $heading, count($got));
            }
        }
        return $found;
    }

    /* The key rows() judges a place under: its hex and facing - and, in an enemy's hex at the Fire phase ($occupied, "q,r" => true: filled
       only with the skill 'jumpFlights'), the hex it came in from, which the bearings there are taken from (AIView::enteredFrom): a plan in
       from astern and one head on are not one place. */
    private static function placeKey(array $plan, array $occupied, OffsetCoordinate $start): string
    {
        $key = $plan['position']->q . ',' . $plan['position']->r . ',' . $plan['facing'];
        if (!isset($occupied[$plan['position']->q . ',' . $plan['position']->r])) return $key;
        $from = self::entryHex($plan, $start);
        return $key . '<' . $from->q . ',' . $from->r;
    }

    //The hex a plan entered its end hex from: the one before it on its path, or where the flight started (one hex in - or none).
    private static function entryHex(array $plan, OffsetCoordinate $start): OffsetCoordinate
    {
        $path = isset($plan['path']) ? $plan['path'] : array();
        return (count($path) >= 2) ? $path[count($path) - 2] : $start;
    }

    //G4c, for the log: does the plan end in a hex jumpSearch asked ($jumped), in from astern or a rear quarter of the enemy flight there?
    private static function jumps(array $plan, array $jumped, OffsetCoordinate $start): bool
    {
        $hex = $plan['position']->q . ',' . $plan['position']->r;
        if (!isset($jumped[$hex])) return false;
        $from = self::entryHex($plan, $start);
        foreach (array(2, 3, 4) as $side) {
            $rear = $plan['position']->moveToDirection(($jumped[$hex] + $side) % 6);
            if ((int)$rear->q === (int)$from->q && (int)$rear->r === (int)$from->r) return true;
        }
        return false;
    }

    //Every hex within $radius of $center, $center included. (Plan 10.18: public - FlightWing::places gives the wing the coverage search's places.)
    public static function around(OffsetCoordinate $center, int $radius): array
    {
        $seen = array($center->q . ',' . $center->r => $center);
        $frontier = array($center);
        for ($step = 0; $step < $radius; $step++) {
            $next = array();
            foreach ($frontier as $hex) {
                for ($direction = 0; $direction < 6; $direction++) {
                    $n = $hex->moveToDirection($direction);
                    $key = $n->q . ',' . $n->r;
                    if (isset($seen[$key])) continue;
                    $seen[$key] = $n;
                    $next[] = $n;
                }
            }
            $frontier = $next;
        }
        return array_values($seen);
    }

    //The flight with one of its plans plotted again, or null.
    private static function replay(ShipMover $mover, array $plan): ?ShipMover
    {
        $plotted = clone $mover;
        foreach ($plan['actions'] as $action) {
            if (!$plotted->apply($action)) return null;
        }
        return $plotted->isComplete() ? $plotted : null;
    }

    //The jinking levels a plan leaves room for (ShipMover::jinkRoom once it is plotted).
    private static function jinkRoom(ShipMover $mover, array $plan): int
    {
        $plotted = self::replay($mover, $plan);
        return $plotted === null ? 0 : $plotted->jinkRoom();
    }

    /* G4d: the same room, and the thrust the plan leaves after each jinking level up to it - array(room, level => thrust left), the levels
       added one at a time as rows() adds them (an Expert Pilot's free level costs nothing). */
    private static function jinkLeft(ShipMover $mover, array $plan): array
    {
        $plotted = self::replay($mover, $plan);
        if ($plotted === null) return array(0, array(0 => (int)$plan['thrustLeft']));
        $room = $plotted->jinkRoom();
        $left = array(0 => (int)$plotted->thrustLeft());
        for ($level = 1; $level <= $room; $level++) {
            $left[$level] = ($plotted->jinkLevels(1) > 0) ? (int)$plotted->thrustLeft() : $left[$level - 1];
        }
        return array($room, $left);
    }

    //G4d: the thrust a place keeps at $level of jinking ($entry: rows()'s $jinkable entry), or null when no reserve is priced.
    private static function kept(array $entry, int $level): ?int
    {
        if ($entry[2] === null) return null;
        return isset($entry[2][$level]) ? $entry[2][$level] : end($entry[2]);
    }

    /* What does not depend on the place: the flight's guns, the enemies (moved or not, their guns with and without arcs,
       what each is worth to this flight), whom it closes on, and its mission's name. A mine is not a target or a gun
       here: Hazards prices it. */
    /* (2026-11-29, plan 10.14) Plans that BRAKE to the engagement ceilings. The plainest-first search spends its quota on the flight's own
       speed and a point either side (a Frazi at 18: 17-19 and nothing else, its expansions spent before a second speed change), so a flight
       over its three-turn or two-turn ceiling - where it would end flying straight on - could never come down to it. For each such ceiling,
       the same search again from the flight braked to it (or as far as its thrust allows: a speed change comes first in a move), at most
       FLIGHT_BRAKE_PLANS plans each. */
    private static function brakedPlans(ShipMover $mover, array $context, int|float|null $searchEnd): array
    {
        $e = $context['engage'];
        $speed = (int)$mover->state()['speed'];
        $ahead = max(0, (int)$context['nearest'] - $speed); //where flying straight at the nearest target would leave it
        $targets = array();
        foreach (array('three', 'two') as $k) {
            $ceiling = ShipDecider::engageCeiling($e[$k], self::ENGAGE_TOP, $e['brake'], $ahead, $e['closing']);
            if ($ceiling < $speed - 1) $targets[$ceiling] = true; //a point down the plain search finds itself
        }
        $plans = array();
        foreach (array_keys($targets) as $target) {
            $braked = clone $mover;
            $now = $speed;
            while ($now > $target && $braked->apply(ShipMover::DECEL)) $now--;
            if ($now >= $speed - 1) continue;
            foreach ($braked->enumerate(AIConfig::FLIGHT_BRAKE_PLANS, $searchEnd) as $plan) $plans[] = $plan;
        }
        return $plans;
    }

    //($mover: the flight's ShipMover, for its engagement speeds - without one there are none)
    private static function context(AIView $view, BaseShip $flight, ?ShipMover $mover = null): array
    {
        $guns = self::gunGroups($view, $flight);

        $antiFighter = false;
        foreach ($view->mounts($flight) as $mount) {
            if ($view->plainGun($mount['weapon'], $mount['fighter']) && isset($mount['weapon']->fireControl[0])) $antiFighter = true;
        }
        $ships = array();
        foreach ($view->myUnits() as $mine) {
            if (!($mine instanceof FighterFlight)) $ships[] = $mine;
        }

        $enemies = array();
        $raiders = array();
        $pileOn = (float)$view->skill('pileOn');
        $enemyFlights = false;
        $enemyFlightsUnmoved = false;
        foreach ($view->enemies() as $enemy) {
            if (!empty($enemy->mine)) continue;
            $moved = $view->hasMoved($enemy, $flight); //(2026-11-26) a parked unit ahead in the initiative order has moved

            $raider = false;
            if ($antiFighter && $enemy instanceof FighterFlight) {
                foreach ($ships as $mine) {
                    if ($enemy->getHexPos()->distanceTo($mine->getHexPos()) <= AIConfig::FLIGHT_INTERCEPT_RANGE) {
                        $raider = true;
                        break;
                    }
                }
            }

            //its guns that fire this turn: loaded (every player sees an enemy weapon's loading)
            $arced = array();
            $any = array();
            foreach ($view->mounts($enemy) as $mount) {
                $weapon = $mount['weapon'];
                if (!$view->plainGun($weapon, $mount['fighter']) || !$view->loaded($weapon)) continue;
                $base = get_class($weapon) . '|' . $weapon->firingMode;
                $withArc = $base . '|' . AIView::arcKey($weapon);
                if (!isset($arced[$withArc])) $arced[$withArc] = array('weapon' => $weapon, 'count' => 0);
                $arced[$withArc]['count']++;
                if (!isset($any[$base])) $any[$base] = array('weapon' => $weapon, 'count' => 0);
                $any[$base]['count']++;
            }

            $health = $view->healthLeft($enemy);
            /* HARD piles onto a damaged target (stage T5f-3, the skill 'pileOn' - user, 2026-11-19): worth more by the share of
               its value already lost, and the fleet's focus target (MoveDecider) by half the skill more. */
            $pile = 1.0;
            if ($pileOn > 0) {
                $full = max(1, (int)$enemy->pointCost + (int)$enemy->pointCostEnh);
                $pile += $pileOn * max(0, 1 - $view->value($enemy) / $full);
                if ($view->focus !== null && (int)$enemy->id === (int)$view->focus) $pile += $pileOn / 2;
            }
            $enemies[] = array('unit' => $enemy, 'moved' => $moved, 'arced' => array_values($arced), 'any' => array_values($any),
                'health' => $health, 'worth' => $view->value($enemy) / $health * ($raider ? AIConfig::FLIGHT_INTERCEPT_WEIGHT : 1) * $pile,
                //G4b (Normal, Hard): the combat pivots a moved enemy flight's thrust left buys it - its guns bear from its best facing
                'pivots' => ($moved && $enemy instanceof FighterFlight && $view->skill('enemyPivots')) ? CombatPivotDecider::enemyPivots($view, $enemy) : 0);
            if ($raider) $raiders[] = $enemy;
            if ($enemy instanceof FighterFlight) {
                $enemyFlights = true;
                if (!$moved) $enemyFlightsUnmoved = true;
            }
        }

        $closing = count($raiders) > 0 ? $raiders : array_map(function ($e) { return $e['unit']; }, $enemies);

        /* Stage T9, M2: a flight DESIGNED to ram (the Hunter-Killers - Posture::flightRams: its craft that can ram) closes on its QUARRY
           alone - the largest enemy ships within reach first (Posture::ramQuarry) - and rams in judge(). */
        $ramCraft = Posture::flightRams($view, $flight);
        $quarry = array();
        if (count($ramCraft) > 0) {
            $quarry = Posture::ramQuarry($flight, array_map(function ($e) { return $e['unit']; }, $enemies));
            if (count($quarry) > 0) $closing = $quarry;
        }
        $quarryIds = array();
        foreach ($quarry as $unit) $quarryIds[(int)$unit->id] = true;

        /* M1/M14 (plans/M1_M14_BOARDING_IMPL.md Task 5): a flight whose craft carry MARINES (BoardingDecider::boarders), with enemy ships it may
           board (BoardingDecider::quarries) and not attached already (an attached flight posts no movement), BOARDS: it closes on those ships
           alone, and judge()'s 'board' prices each place in one's hex at the Fire phase. The ledger and the quarries' fire are primed here,
           where the units stand - neither may first be asked from a place being judged (BoardingDecider::prime). */
        $board = null;
        if (!(count($ramCraft) > 0 && count($quarry) > 0) && empty($flight->attached)) {
            $boarders = BoardingDecider::boarders($view, $flight);
            $quarries = (count($boarders) > 0) ? BoardingDecider::quarries($view, $flight) : array();
            if (count($quarries) > 0) {
                $ids = array();
                foreach ($quarries as $unit) $ids[(int)$unit->id] = true;
                $board = array('quarry' => $ids, 'count' => count($boarders), 'boarders' => $boarders);
                $closing = $quarries;
                BoardingDecider::prime($view, $quarries);
            }
        }

        $nearest = PHP_INT_MAX;
        $chase = PHP_INT_MAX; //stage T6g: the speed closing in may build up to - the nearest target's, FLIGHT_CHASE_MARGIN over
        $targetSpeed = 0;
        foreach ($closing as $target) {
            $d = $flight->getHexPos()->distanceTo($target->getHexPos());
            if ($d >= $nearest) continue;
            $nearest = $d;
            $last = $target->getLastMovement();
            $targetSpeed = $last ? max(0, (int)$last->speed) : 0;
            $chase = $targetSpeed + AIConfig::FLIGHT_CHASE_MARGIN;
        }

        //plan 10.23 (the skill 'flightSetup'): each closing target's fighting range (FlightAmbush::fightingRange - judge()'s beyondNext and,
        //below, the hex the cover is measured at), asked here, outside atFireTime, once a decision; none without the skill
        $setupOn = (bool)$view->skill('flightSetup');
        $fightRange = array();
        if ($setupOn) {
            foreach ($closing as $target) $fightRange[(int)$target->id] = FlightAmbush::fightingRange($view, $flight, $guns, $target);
        }

        /* Plan 10.19 (the skill 'readEW'): each closing target's CCEW cover in hexes (ReadEW::cover - judge()'s 'shortEW'), and whether the
           target least in (hexes from the flight now + its cover) is another than the nearest ('coverDiffers'). Null / false without it.
           The cover is the CCEW reaching the hex the flight would attack from - its reach in judge()'s closing term (its longest gun's range,
           0 with none) from the target, towards where the flight is now (ReadEW::attackHex). Plan 10.23 follow-up (2026-12-20, the user: "fix
           ReadEW cover to use the fighting range too"): with 'flightSetup', that target's fighting range instead - fighter guns have no hard
           range, so the longest gun's range put the attack hex on the target's own. */
        $cover = null;
        $coverDiffers = false;
        if (ReadEW::on($view) && count($closing) > 0) {
            $cover = array();
            $nearestUnit = null;
            $nearestD = PHP_INT_MAX;
            $leastUnit = null;
            $least = null;
            $reach = 0;
            foreach ($guns as $gun) $reach = max($reach, (float)$gun['weapon']->range);
            foreach ($closing as $target) {
                $cover[(int)$target->id] = ReadEW::cover($view, $target, $flight, $setupOn ? $fightRange[(int)$target->id] : $reach);
                $d = $flight->getHexPos()->distanceTo($target->getHexPos());
                if ($d < $nearestD) {
                    $nearestD = $d;
                    $nearestUnit = $target;
                }
                if ($least === null || $d + $cover[(int)$target->id] < $least) {
                    $least = $d + $cover[(int)$target->id];
                    $leastUnit = $target;
                }
            }
            $coverDiffers = ($leastUnit !== $nearestUnit);
        }

        /* The ENGAGEMENT SPEED (2026-11-29, plan 10.14; the skill 'engageSpeed' - the user: fighters "should aim to keep enough thrust to make 2
           or ideally three turns" within range of the enemy fleet): the fastest speeds at which three turns, and two, cost no more than the
           flight's thrust (never under MOVE_MIN_SPEED), what half its thrust brakes in a turn, the nearest target's speed (ShipDecider::
           engageCeiling's closing), and what a point over each costs - the second as a ship's point over its safe speed. */
        $engage = null;
        if ($mover !== null && $view->skill('engageSpeed') && count($closing) > 0) {
            $overspeed = (float)$view->skill('overspeed');
            $engage = array('three' => max(AIConfig::MOVE_MIN_SPEED, $mover->safeSpeed(1 / 3)), 'two' => max(AIConfig::MOVE_MIN_SPEED, $mover->safeSpeed(0.5)),
                'brake' => $mover->brakePerTurn(AIConfig::MOVE_ENGAGE_BRAKE_SHARE), 'closing' => $targetSpeed,
                'costThree' => AIConfig::FLIGHT_COST_THREE_TURNS * $overspeed,
                'costTwo' => AIConfig::MOVE_COST_OVERSPEED * $overspeed * AIConfig::MOVE_HEX_VALUE * max(1, $view->value($flight)));
        }

        /* HARD's mutual support (stage T5f-3, the skill 'support'): a cost in hexes of the flight's own value for each hex beyond
           FLIGHT_SUPPORT_RANGE of the nearest other flight of the bot, while the enemy has flights - in full while they have yet
           to move (they could fall on a flight caught alone), a quarter once they have: a flight moving after the enemy's
           fighters knows where they are, and is the likelier to go for them (the user, 2026-11-19). */
        $support = 0.0;
        if ((float)$view->skill('support') > 0 && $enemyFlights) {
            $support = (float)$view->skill('support') * AIConfig::MOVE_HEX_VALUE * $view->value($flight) * ($enemyFlightsUnmoved ? 1.0 : 0.25);
        }

        /* G4d - THE THRUST RESERVE (Normal, Hard - the skill 'thrustReserve'): the enemy flights YET TO MOVE that could jump this flight - with
           a gun that can fire at fighters - each with its enemy index, its hex now, how far it could move (PowerDecider::maxMove: its speed
           and all its thrust) and its guns' longest range; each of the flight's gun groups' gain in approach directions per pivot kept
           (reserveGains); a combat pivot's cost. None without the skill, for a flight that cannot fire at fighters or is attached. */
        $threats = array();
        $gains = array();
        $pivotCost = 0;
        $fullPivots = 0;
        if ($view->skill('thrustReserve') && $antiFighter && empty($flight->attached)) {
            foreach ($enemies as $e => $entry) {
                if ($entry['moved'] || !($entry['unit'] instanceof FighterFlight)) continue;
                $range = -1;
                foreach ($entry['any'] as $kind) {
                    if (!isset($kind['weapon']->fireControl[0])) continue;
                    $range = ((int)$kind['weapon']->range === 0 || $range === 0) ? 0 : max($range, (int)$kind['weapon']->range); //(0: no limit)
                }
                if ($range < 0) continue;
                $move = PowerDecider::maxMove($entry['unit']);
                $threats[] = array('e' => $e, 'at' => $entry['unit']->getHexPos(), 'move' => $move, 'reach' => ($range === 0) ? PHP_INT_MAX : $move + $range);
            }
            if (count($threats) > 0) {
                $pivotCost = CombatPivotDecider::cost($flight, $view->turn);
                //the pivots all its thrust this turn would keep, were none of it spent moving: what each place's reserve is measured from
                if ($pivotCost > 0) $fullPivots = min(CombatPivotDecider::MOST, intdiv(max(0, CombatPivotDecider::thrustLeft($flight, $view->turn)), $pivotCost));
                foreach ($guns as $g => $gun) $gains[$g] = self::reserveGains($gun['weapon']);
            }
        }

        $health = $view->healthLeft($flight);
        $lastStand = Posture::lastStand($view); //stage T6g: the side down to its fighters

        /* Plan 10.16 (the skill 'approach'; the user's ruling of 2026-12-10 - "a bit more leniency for fighters (whilst maintaining the behaviour
           that if the fighter rolls badly on Initiative it tends to stay safe with it's fleet)"): a flight that moves BEFORE the enemy ship
           nearest it is held by the fleet's line (ShipDecider::fleetLine) FLIGHT_APPROACH_LEAD inside it - each hex it ends nearer that enemy
           than the line allows costs what a ship's line costs (MOVE_FORMATION_PER_HEX hexes of its own value), so a real shot still pays for
           going on; one that moves after it is free, as before. A flight never gets a ship's pull, and the side down to its fighters has no
           line to keep to. */
        $hold = null;
        $enemyShips = array();
        if ($view->skill('approach') && !$lastStand) {
            $enemyShips = ShipDecider::enemyShips($view);
            $first = null;
            $closest = PHP_INT_MAX;
            foreach ($enemyShips as $unit) {
                $d = $flight->getHexPos()->distanceTo($unit->getHexPos());
                if ($d < $closest) {
                    $closest = $d;
                    $first = $unit;
                }
            }
            if ($first !== null && !$view->hasMoved($first, $flight)) {
                $line = ShipDecider::fleetLine($view, $flight, $enemyShips);
                if ($line !== null) $hold = $line - AIConfig::FLIGHT_APPROACH_LEAD;
            }
        }
        $hunting = count($ramCraft) > 0 && count($quarry) > 0;
        //stage T9, M11: a dry flight with a carrier to reload it goes home (HangarDecider::home - null when it does not)
        //(home() asks Posture::usableGuns itself: gunGroups still lists a gatling whose rounds are spent)
        //(M1/M14: nor a pod flight with marines and a quarry - its marines are no gun, so usableGuns calls it dry)
        $home = (!$hunting && $board === null) ? HangarDecider::home($view, $flight) : null;
        //plan 10.18 (the skill 'pressure'): bolder for each turn it could have attacked and did not (Posture::pressure - 1 without the skill)
        $pressure = Posture::pressure($view, $flight);
        //plan 10.22 (the skill 'flightDangerMoved'): its losses to fire from an enemy that has moved, and to fire from one yet to move
        $weights = FlightWing::weights($view, $flight);
        //plan 10.23 (the skills 'flightReach' and 'fireOrder'): the enemy entries' reach and first-fire marks - here, outside atFireTime
        $ambushFlights = FlightAmbush::prepare($view, $flight, $enemies);
        return array('guns' => $guns, 'enemies' => $enemies, 'closing' => $closing, 'nearest' => $nearest, 'chase' => $chase, 'engage' => $engage,
            'cover' => $cover, 'coverDiffers' => $coverDiffers, //plan 10.19
            'lastStand' => $lastStand, 'mustShoot' => $lastStand && isset(Posture::$mustShoot[(int)$flight->id]),
            //stage T9, M2: the ram (one craft's - they are all alike), how many craft can ram, and the quarry's ids
            'ram' => $hunting ? $ramCraft[0]['ram'] : null, 'ramCount' => count($ramCraft), 'quarry' => $quarryIds,
            //...and what the fire it takes hunting counts for: a designed rammer's (a Delegor's) - not the level's fighter caution
            'ramDanger' => (float)$view->skill('shipDanger') * AIConfig::RAM_DANGER_SHARE,
            'home' => $home,
            //M1/M14: boarding - array('quarry' => the quarries' ids, 'count' => its boarders, 'boarders' => their mounts) or null
            'board' => $board,
            'mission' => ($home !== null) ? 'home' : ($hunting ? 'hunt' : (($board !== null) ? 'board' : (count($raiders) > 0 ? 'intercept' : 'strike'))), 'health' => $health, 'worth' => $view->value($flight) / $health,
            //the level's skills (stage T5f): what the flight's own losses count for (plan 10.22: 'dangerWeight' to fire from an enemy yet to
            //move, 'movedWeight' to fire from one that has moved - judge()'s 'risk'), an enemy yet to move, staying together
            'dangerWeight' => $weights['unmoved'], 'movedWeight' => $weights['moved'], 'pressure' => $pressure, 'unmovedDanger' => (float)$view->skill('unmovedDanger'), 'support' => $support,
            //plan 10.23 (the skill 'fireOrder'): its fire counted only for the craft that live to fire it (judge(), FlightWing::plan)
            'fireOrder' => (bool)$view->skill('fireOrder'),
            //plan 10.23 (the skill 'flightReach'): the enemy flights yet to move priced from where they could reach (FlightAmbush::prepare)
            'ambushFlights' => $ambushFlights,
            //plan 10.23 (the skill 'flightSetup'): when no attack pays, set up next turn's (rows(), judge()'s 'beyondNext')
            'setupOn' => $setupOn, 'fightRange' => $fightRange,
            //G4d: the enemy flights yet to move that could jump it, its guns' gain per pivot kept, a combat pivot's cost
            'threats' => $threats, 'gains' => $gains, 'pivotCost' => $pivotCost, 'fullPivots' => $fullPivots,
            //plan 10.16: the nearest an enemy ship may be where it ends (null: free), the enemy ships, and what a hex nearer costs
            'hold' => $hold, 'enemyShips' => $enemyShips, 'holdCost' => AIConfig::MOVE_FORMATION_PER_HEX * AIConfig::MOVE_HEX_VALUE * max(1, $view->value($flight)),
            //G3: the base defence's leash on a flight - the attack group's (null: none); each hex beyond it costs holdCost
            'leash' => $lastStand ? null : BaseDefence::leash($view, $flight));
    }

    /* G4d: what keeping combat pivots adds to a gun's reach of approach directions - pivots kept (0..CombatPivotDecider::MOST) => the share
       of the six hex directions (relative to its facing) that some facing within that many pivots puts in its arc, less the share its facing
       holds with none. A forward-only gun (330..30): 0, 2/6, 4/6, 5/6 - the user's arithmetic (one of six approach directions with no pivot,
       three with one, five with two, all six with three); a turret's all 0. */
    private static function reserveGains(Weapon $weapon): array
    {
        $holds = array();
        for ($d = 0; $d < 6; $d++) {
            foreach (AIView::arcsOf($weapon) as $arc) {
                if (Mathlib::isInArc(60 * $d, $arc[0], $arc[1])) { $holds[$d] = true; break; }
            }
        }
        $share = array();
        for ($p = 0; $p <= CombatPivotDecider::MOST; $p++) {
            $covered = 0;
            for ($d = 0; $d < 6; $d++) {
                for ($f = -$p; $f <= $p; $f++) {
                    if (isset($holds[(($d - $f) % 6 + 6) % 6])) { $covered++; break; }
                }
            }
            $share[$p] = $covered / 6;
        }
        $gains = array();
        foreach ($share as $p => $s) $gains[$p] = $s - $share[0];
        return $gains;
    }

    /* G4d - THE THRUST RESERVE (plan 10.10; the skill 'thrustReserve' - Normal, Hard; the user's ruling 2, "Priced": each pivot kept "is
       valued by the return fire it buys against the enemy flights that could jump the flight"). What $pivots combat pivots kept at $hex buy:
       for each enemy flight yet to move that could reach the hex this turn (its speed and all its thrust, and its guns' range - context
       'threats'), the flight's fire at it - stood in the hex, or as near it as its move reaches when only its guns' range brings it in
       reach - arcs left out, at the flight's jinking and the -1 a combat pivot costs; each gun's share times what the pivots add to the
       approach directions it can face (reserveGains: the enemy may come from any of six); counted as fire at an enemy yet to move is
       (MOVE_UNMOVED_OFFENCE - it may not come at all). Given out as the flight's other fire is (ShipDecider::removed: each gun once, no
       target past the damage that finishes it). The term is what that falls short of the same, unjinked, with the pivots ALL the turn's
       thrust would keep (context 'fullPivots') - 0 or less: a place out of every such flight's reach costs nothing, as does one that keeps
       all its thrust; a positive return fire would draw the flight toward the enemy flights it guards against. The flight's fire is asked
       once a hex, jinking level and enemy (self::$reserveFire). */
    private static function reserve(AIView $view, BaseShip $flight, OffsetCoordinate $hex, int $jink, int $pivots, array $context, array $targets): int|float
    {
        $kept = array();
        $whole = array();
        $full = $context['fullPivots'];
        foreach ($context['threats'] as $threat) {
            if ($hex->distanceTo($threat['at']) > $threat['reach']) continue;
            $e = $threat['e'];
            //what the pivots this place keeps buy (at its jinking) - and what all the flight's thrust kept would (unjinked)
            foreach (self::reserveFire($view, $flight, $hex, (int)$jink, $threat, $context) as $g => $d) {
                $gain = isset($context['gains'][$g][$pivots]) ? $context['gains'][$g][$pivots] : 0;
                if ($d > 0 && $gain > 0) $kept[$g][$e] = $d * $gain * AIConfig::MOVE_UNMOVED_OFFENCE;
            }
            foreach (self::reserveFire($view, $flight, $hex, 0, $threat, $context) as $g => $d) {
                $gain = isset($context['gains'][$g][$full]) ? $context['gains'][$g][$full] : 0;
                if ($d > 0 && $gain > 0) $whole[$g][$e] = $d * $gain * AIConfig::MOVE_UNMOVED_OFFENCE;
            }
        }
        $value = function (array $damage) use ($targets) { return (count($damage) > 0) ? ShipDecider::removed($damage, $targets) : 0.0; };
        return $value($kept) - $value($whole);
    }

    /* G4d: the flight's fire, gun group => expected damage, at the enemy flight of $threat where it would jump the flight at $hex - in the
       hex, or as near it as its move reaches - arcs left out, the flight jinking $jink and at the -1 a combat pivot costs. Once a hex, jinking
       level and enemy (self::$reserveFire). */
    private static function reserveFire(AIView $view, BaseShip $flight, OffsetCoordinate $hex, int $jink, array $threat, array $context): array
    {
        $e = $threat['e'];
        $cacheKey = $hex->q . ',' . $hex->r . '|' . $jink;
        if (isset(self::$reserveFire[$cacheKey][$e])) return self::$reserveFire[$cacheKey][$e];

        $enemy = $context['enemies'][$e]['unit'];
        $last = $enemy->getLastMovement();
        $fire = array();
        if ($last) {
            $distance = $hex->distanceTo($threat['at']);
            $spot = ($distance <= $threat['move']) ? $hex : self::along($hex, $threat['at'], $distance - $threat['move']);
            //the flight's jinking as asked (judge() stands it at the place with ITS level - this may be another), and the pivot's -1
            $rows = count($flight->movement);
            $now = $flight->getLastMovement();
            if ($now->type === 'jink') array_pop($flight->movement); //(judge's own jink row: put back below)
            if ($jink > 0) $flight->movement[] = new MovementOrder(-1, 'jink', $hex, 0, 0, $now->speed, $now->heading, $now->facing, false, $view->turn, $jink, 0);
            CombatPivotDecider::pivot($view, $flight, true, 1, 0);
            $enemy->movement[] = new MovementOrder(-1, 'move', $spot, 0, 0, $last->speed, $last->heading, $last->facing, false, $view->turn, 0, 0);
            try {
                foreach ($context['guns'] as $g => $gun) {
                    if ($gun['weapon']->range != 0 && $hex->distanceTo($spot) > $gun['weapon']->range) continue;
                    $fire[$g] = (float)$view->estimate($flight, $gun['weapon'], $enemy, false) * $gun['count'];
                }
            } finally {
                array_pop($enemy->movement);
                array_splice($flight->movement, $rows - (($now->type === 'jink') ? 1 : 0));
                if ($now->type === 'jink') $flight->movement[] = $now;
            }
        }
        return self::$reserveFire[$cacheKey][$e] = $fire;
    }

    /* The flight's guns that will fire this turn, by kind: a flight's fighters carry the same guns,
       so one of each is asked and counted for all. array(array('weapon', 'count')). (Plan 10.18: public - FlightWing prices the wing's
       other members with it.) */
    public static function gunGroups(AIView $view, BaseShip $flight): array
    {
        $groups = array();
        foreach ($view->mounts($flight) as $mount) {
            $weapon = $mount['weapon'];
            if (!$view->plainGun($weapon, $mount['fighter']) || $weapon->ballistic) continue;
            if ($weapon->isOfflineOnTurn($view->turn) || !$view->loaded($weapon)) continue;
            $key = get_class($weapon) . ':' . $weapon->firingMode;
            if (!isset($groups[$key])) $groups[$key] = array('weapon' => $weapon, 'count' => 0);
            $groups[$key]['count']++;
        }
        return array_values($groups);
    }

    /* judge()'s offence (plan 10.18: public - FlightWing prices the wing's members with it): gun index => enemy index => expected damage,
       $flight's gun groups ($guns, gunGroups) at each of $enemies (context()'s) from where it stands now, at $jink levels of jinking - each
       gun in range, line of fire clear ($outward: enemy index => clearLine from the flight; a gun that ignores it fires anyway) and on its
       arc, times its count, fire at an enemy yet to move at MOVE_UNMOVED_OFFENCE. Each pair priced once a flight, hex and jinking level
       ($arcFree) - this facing asks only the arcs: estimate() with the arc is exactly onArc ? the arc-free answer : 0; its range test asked
       first, the cheaper. */
    public static function gunDamage(AIView $view, $flight, array $guns, array $enemies, array $outward, $jink)
    {
        $damage = array();
        $from = $flight->getHexPos();
        $hexKey = $flight->id . '|' . $from->q . ',' . $from->r . '|' . (int)$jink;
        foreach ($guns as $g => $gun) {
            foreach ($enemies as $e => $enemy) {
                if (!$gun['weapon']->ignoresLoS && !$outward[$e]) continue;
                if ($gun['weapon']->range != 0 && $from->distanceTo($enemy['unit']->getHexPos()) > $gun['weapon']->range) continue;
                if (!$view->onArc($flight, $gun['weapon'], $enemy['unit'])) continue;
                if (!isset(self::$arcFree[$hexKey][$g][$e])) self::$arcFree[$hexKey][$g][$e] = (float)$view->estimate($flight, $gun['weapon'], $enemy['unit'], false);
                $d = self::$arcFree[$hexKey][$g][$e] * $gun['count'] * ($enemy['moved'] ? 1 : AIConfig::MOVE_UNMOVED_OFFENCE);
                if ($d > 0) $damage[$g][$e] = $d;
            }
        }
        return $damage;
    }

    /* judge()'s danger, before it is summed (plan 10.18: public - FlightWing asks it of every unit of the side): the enemy's fire at $unit (a
       flight or a ship) where it stands now - list of array('e' => enemy index in $enemies (context()'s), 'k' => the gun kind's index in the
       enemy's 'arced' list (moved: a flight moving after it knows which guns bear) or 'any' list (yet to move: every gun), 'one' => one gun's
       expected damage, 'count' => its guns, 'moved'). An enemy flight with combat pivots in hand (G4b, 'pivots') is one entry, 'k' 'pivots':
       its best facing's fire (CombatPivotDecider::danger), count 1. $inward: enemy index => clearLine from the enemy to $unit (a gun that
       ignores it fires anyway). Entries with no damage are left out. Plan 10.23: each entry's 'flight' - the enemy is a fighter flight (the
       firing order: FlightWing::danger's 'rawShips' sums the rest); an enemy marked 'ambushReach' (FlightAmbush::prepare - the skill
       'flightReach') priced by FlightAmbush::entries, one marked 'ambushFirst' (a moved enemy flight - 'fireOrder') x FlightAmbush::movedSurvival.
       Only the flight decider's context() marks them: ShipDecider's enemy lists (ReadEW) are priced as before. */
    public static function incoming(AIView $view, $unit, array $enemies, array $inward)
    {
        $out = array();
        foreach ($enemies as $e => $enemy) {
            //plan 10.23 (the skill 'flightReach' - FlightAmbush::prepare): an enemy yet to move priced from where it could reach
            if (isset($enemy['ambushReach'])) {
                foreach (FlightAmbush::entries($view, $unit, $e, $enemies) as $in) $out[] = $in;
                continue;
            }
            $list = $enemy['moved'] ? $enemy['arced'] : $enemy['any'];
            $flightE = ($enemy['unit'] instanceof FighterFlight); //plan 10.23 (the skill 'fireOrder' - FlightWing::danger's 'rawShips')
            if (!empty($enemy['pivots'])) {
                $kinds = array();
                foreach ($list as $kind) {
                    if (!$inward[$e] && !$kind['weapon']->ignoresLoS) continue;
                    $kinds[] = $kind;
                }
                $one = CombatPivotDecider::danger($view, $enemy['unit'], $kinds, $unit, $enemy['pivots']);
                if (!empty($enemy['ambushFirst'])) $one *= FlightAmbush::movedSurvival($view, $e, $enemies); //plan 10.23 (the skill 'fireOrder')
                if ($one > 0) $out[] = array('e' => $e, 'k' => 'pivots', 'one' => $one, 'count' => 1, 'moved' => $enemy['moved'], 'flight' => $flightE);
                continue;
            }
            foreach ($list as $k => $kind) {
                if (!$inward[$e] && !$kind['weapon']->ignoresLoS) continue;
                $one = $view->estimate($enemy['unit'], $kind['weapon'], $unit, $enemy['moved']);
                if (!empty($enemy['ambushFirst'])) $one *= FlightAmbush::movedSurvival($view, $e, $enemies); //plan 10.23 (the skill 'fireOrder')
                if ($one > 0) $out[] = array('e' => $e, 'k' => $k, 'one' => $one, 'count' => $kind['count'], 'moved' => $enemy['moved'], 'flight' => $flightE);
            }
        }
        return $out;
    }

    //How far the flight can bring its guns this turn: its fastest plan's hexes and its longest gun.
    private static function reach(array $plans, array $guns): int|float
    {
        $speed = 0;
        foreach ($plans as $plan) $speed = max($speed, (int)$plan['speed']);
        $range = 0;
        foreach ($guns as $gun) $range = max($range, (float)$gun['weapon']->range);
        return $speed + $range;
    }

    /* Everything one end state is scored by, jinking $jink levels. The flight is put there for the asking - its jinking
       as a 'jink' row, which the hit formula reads both ways (Movement::getJinking) - and taken back. $kept (G4d): the thrust the plan
       leaves after that jinking, when the reserve is priced (rows()' kept()) - null: no reserve. */
    private static function judge(AIView $view, BaseShip $flight, array $plan, int $jink, array $context, Hazards $hazards, OffsetCoordinate $start, ?int $kept = null): array
    {
        //(2026-11-26) in an enemy's hex, the hex it came in from first - the bearing between the two is taken from there (enteredFrom)
        $before = $view->enteredFrom($plan, array_map(function ($e) { return $e['unit']; }, $context['enemies']));
        if ($before !== null) $flight->movement[] = $before;
        $flight->movement[] = new MovementOrder(-1, 'move', $plan['position'], 0, 0, $plan['speed'], $plan['heading'], $plan['facing'], false, $view->turn, 0, 0);
        if ($jink > 0) $flight->movement[] = new MovementOrder(-1, 'jink', $plan['position'], 0, 0, $plan['speed'], $plan['heading'], $plan['facing'], false, $view->turn, $jink, 0);
        try {
            //lines of fire, each way, once a place (line of sight is the expensive question on an asteroid map)
            $outward = array();
            $inward = array();
            foreach ($context['enemies'] as $e => $enemy) {
                $outward[$e] = $view->clearLine($flight, $enemy['unit']);
                $inward[$e] = $view->clearLine($enemy['unit'], $flight);
            }

            //offence: each kind of gun at every enemy (gunDamage), then given out as ShipDecider gives a ship's guns
            $damage = self::gunDamage($view, $flight, $context['guns'], $context['enemies'], $outward, $jink);
            $short = PHP_INT_MAX;
            //plan 10.19 (the skill 'readEW'): the same with each target's CCEW cover added (ReadEW::cover) - the score's closing term
            $cover = isset($context['cover']) ? $context['cover'] : null;
            $shortEW = PHP_INT_MAX;
            foreach ($context['guns'] as $gun) {
                foreach ($context['closing'] as $target) {
                    $x = max(0, $flight->getHexPos()->distanceTo($target->getHexPos()) - (float)$gun['weapon']->range);
                    $short = min($short, $x);
                    if ($cover !== null) $shortEW = min($shortEW, $x + $cover[(int)$target->id]);
                }
            }
            if (count($context['guns']) == 0) {
                foreach ($context['closing'] as $target) {
                    $x = $flight->getHexPos()->distanceTo($target->getHexPos());
                    $short = min($short, $x);
                    if ($cover !== null) $shortEW = min($shortEW, $x + $cover[(int)$target->id]);
                }
            }
            /* (2026-11-26) A flight designed to ram, with no quarry it can ram this turn (only one that has MOVED is rammed - see
               $ram below): the hexes it ends beyond its ramming reach NEXT turn (PowerDecider::maxMove from this end state: its speed
               and all its thrust) of the nearest quarry - within that reach it need not close any further. */
            $beyondRam = 0;
            if ($context['ram'] !== null) {
                $nextReach = PowerDecider::maxMove($flight);
                $beyondRam = PHP_INT_MAX;
                foreach ($context['closing'] as $target) $beyondRam = min($beyondRam, max(0, $flight->getHexPos()->distanceTo($target->getHexPos()) - $nextReach));
                if ($beyondRam === PHP_INT_MAX) $beyondRam = 0;
            }
            //plan 10.23 (the skill 'flightSetup'): the hexes it would still lack NEXT turn to bring a gun to bear on a target (FlightAmbush::beyondNext)
            $beyondNext = 0;
            if (!empty($context['setupOn'])) {
                $beyondNext = FlightAmbush::beyondNext($flight, $context['closing'], $cover, isset($context['fightRange']) ? $context['fightRange'] : array());
            }
            /* M1/M14: a pod flight with no boarding place this turn - the same, of the nearest quarry it may board; and (2026-12-12, the user's
               game 7035) the hexes to that quarry itself ($boardNear): within the reach every place scored alike, so a pod pointed away flew on
               and circled at the reach's edge all game - that reach is speed and every point of thrust straight at it, while a boarding needs
               the pod turned to it and slowed to within its free thrust of the quarry's speed */
            $beyondBoard = 0;
            $boardNear = 0;
            if ($context['board'] !== null) {
                $nextReach = PowerDecider::maxMove($flight);
                $beyondBoard = PHP_INT_MAX;
                $boardNear = PHP_INT_MAX;
                foreach ($context['closing'] as $target) {
                    $d = $flight->getHexPos()->distanceTo($target->getHexPos());
                    $beyondBoard = min($beyondBoard, max(0, $d - $nextReach));
                    $boardNear = min($boardNear, $d);
                }
                if ($beyondBoard === PHP_INT_MAX) $beyondBoard = 0;
                if ($boardNear === PHP_INT_MAX) $boardNear = 0;
            }

            /* Stage T6g: a flight that must fire this turn needs a place where a gun of it would really be fired - at or above
               FireDecider's floor (an expected damage above 0 may come from a 1% chance FireDecider never takes), and its higher
               floor for a shot from exactly between two of the target's sections (AIView::onEdge, FIRE_MIN_CHANCE_EDGE). */
            //stage T6g: how many hexes beyond FLIGHT_LEASH of the nearest target it closes on (where they will be at the Fire phase)
            $leash = 0;
            if ($context['lastStand']) {
                $apart = PHP_INT_MAX;
                foreach ($context['closing'] as $target) $apart = min($apart, $flight->getHexPos()->distanceTo($target->getHexPos()));
                $leash = ($apart === PHP_INT_MAX) ? 0 : max(0, $apart - AIConfig::FLIGHT_LEASH);
            }

            //(2026-11-29, plan 10.14) the points of speed over the three-turn and two-turn ceilings, from where it ends (engageCeiling)
            $overThree = 0;
            $overTwo = 0;
            if ($context['engage'] !== null) {
                $e = $context['engage'];
                $near = PHP_INT_MAX;
                foreach ($context['closing'] as $target) $near = min($near, $flight->getHexPos()->distanceTo($target->getHexPos()));
                $speed = (int)$plan['speed'];
                $overThree = max(0, $speed - ShipDecider::engageCeiling($e['three'], self::ENGAGE_TOP, $e['brake'], $near, $e['closing']));
                $overTwo = max(0, $speed - ShipDecider::engageCeiling($e['two'], self::ENGAGE_TOP, $e['brake'], $near, $e['closing']));
            }

            $shoots = 0; //the best chance at the Fire phase of a shot FireDecider would take from here (its jinking counted), or 0
            if ($context['mustShoot']) {
                foreach ($context['guns'] as $gun) {
                    $floor = FireDecider::minimumChance($gun['weapon'], true, $view->skill('pulsePremium'));
                    foreach ($context['enemies'] as $e => $enemy) {
                        if (!$gun['weapon']->ignoresLoS && !$outward[$e]) continue;
                        $need = $view->onEdge($flight, $enemy['unit']) ? max($floor, AIConfig::FIRE_MIN_CHANCE_EDGE) : $floor;
                        $chance = $view->chanceOf($flight, $gun['weapon'], $enemy['unit'], true);
                        if ($chance >= $need) $shoots = max($shoots, $chance);
                    }
                }
            }

            /* danger: an enemy that has moved from its arcs (a flight from the best facing its combat pivots reach - G4b); one yet to move with
               every gun (incoming) - each gun's fire shared with the rest of the bot's side (plan 10.18, FlightWing::danger: $context['absorb'],
               which FlightWing::prepare fills - empty, as with the skill 'wing' off, the share is 1 and the danger today's) */
            $incoming = self::incoming($view, $flight, $context['enemies'], $inward);
            //plan 10.19 (the skill 'readEW'): each enemy's lock on the flight here - its CCEW reaches 10 hexes - weighs its share (ReadEW::weights)
            $locks = ReadEW::weights($view, $context['enemies'], $flight);
            //plan 10.22: and weighed by the flight's caution - each enemy's share by whether it has moved (context()'s two weights)
            $danger = FlightWing::danger($incoming, isset($context['absorb']) ? $context['absorb'] : array(), $context['worth'], $context['health'], $context['unmovedDanger'], $locks,
                array('moved' => $context['movedWeight'], 'unmoved' => $context['dangerWeight']));

            //escort: how far beyond the fleet; mutual support (Hard): how far from the nearest other flight of the bot
            $fleet = PHP_INT_MAX;
            $wing = PHP_INT_MAX;
            foreach ($view->myUnits() as $mine) {
                if ((int)$mine->id === (int)$flight->id) continue;
                if ($mine instanceof FighterFlight) $wing = min($wing, $flight->getHexPos()->distanceTo($mine->getHexPos()));
                else $fleet = min($fleet, $flight->getHexPos()->distanceTo($mine->getHexPos()));
            }

            //plan 10.16: how many hexes nearer the enemy ship nearest it than the fleet line holds a flight that moves first
            $held = 0;
            if ($context['hold'] !== null) {
                $near = PHP_INT_MAX;
                foreach ($context['enemyShips'] as $unit) $near = min($near, $flight->getHexPos()->distanceTo($unit->getHexPos()));
                if ($near !== PHP_INT_MAX) $held = max(0, $context['hold'] - $near);
            }
            //G3: hexes beyond the base defence's attack leash
            $baseOver = ($context['leash'] !== null) ? BaseDefence::over($context['leash'], $flight->getHexPos()) : 0;

            $board = $hazards->judge($flight, $start, $plan, $context['worth']);
            //each target's health from where the flight stands: the section its hits go through (stage T5f - Normal and Hard)
            $targets = ShipDecider::targetsFrom($view, $flight, $context['enemies']);

            //G4d: the combat pivots the thrust kept here buys, and the return fire they buy against enemy flights yet to move that could jump it
            $pivots = 0;
            $reserve = 0.0;
            if ($kept !== null && count($context['threats']) > 0 && $context['pivotCost'] > 0 && $context['fullPivots'] > 0) {
                $pivots = min(CombatPivotDecider::MOST, intdiv(max(0, (int)$kept), $context['pivotCost']));
                $reserve = self::reserve($view, $flight, $plan['position'], (int)$jink, $pivots, $context, $targets);
            }

            /* Stage T9, M2: the best ram from here - a quarry standing in this hex at the Fire phase, the flight's speed and jinking
               as this place has them. Only a quarry that has MOVED this turn (the user's tester, 2026-11-26, live game 7845: "change
               targeting for all ramming attacks to only ram ships that have already moved" - one yet to move may simply fly off). */
            $ram = 0.0;
            if ($context['ram'] !== null) {
                foreach ($context['enemies'] as $enemy) {
                    if (!isset($context['quarry'][(int)$enemy['unit']->id]) || !$enemy['moved']) continue;
                    if ($flight->getHexPos()->distanceTo($enemy['unit']->getHexPos()) != 0) continue;
                    $ram = max($ram, Posture::flightRamValue($view, $flight, $context['ram'], $enemy['unit'], $context['ramCount'], $enemy['health'], $enemy['worth']));
                }
            }

            /* M1/M14 (Task 5): the best BOARDING from here - a quarry standing in this hex at the Fire phase, the plan not jinking (the page's
               chance is 0 jinking): the page's attach chance (BoardingRules::chance - both speeds as this place has them, the section the way
               in gives) x what the mission there is worth (BoardingDecider::mission - the delivery odds are inside it), a quarry yet to move
               counting BOARD_UNMOVED_SHARE (its hex is a forecast). Nothing where the server would refuse the section with this turn's claims
               standing (BoardingDecider::blocked - a tie the server rolls: refused if any of its sections is), nor at an Enormous quarry short
               of a sure attach (a failed one rams it - FireDecider would not board it). */
            $boardValue = 0.0;
            $boardTarget = null;
            $boardSection = null;
            if ($context['board'] !== null && (int)$jink === 0) {
                $marines = $context['board']['boarders'][0]['weapon'];
                foreach ($context['enemies'] as $enemy) {
                    $unit = $enemy['unit'];
                    if (!isset($context['board']['quarry'][(int)$unit->id])) continue;
                    if ($flight->getHexPos()->distanceTo($unit->getHexPos()) != 0) continue;
                    $section = BoardingRules::attachSection($unit, $flight, $view->turn);
                    if (BoardingDecider::blocked($view, $flight, $unit, $section) !== null) continue;
                    $chance = BoardingRules::chance($flight, $unit, $marines, $view->gamedata);
                    if ($chance <= 0 || (!empty($unit->Enormous) && $chance < 100)) continue;
                    $mission = BoardingDecider::mission($view, $flight, $unit, $section, $context['board']['boarders']);
                    $value = $chance / 100 * $mission['value'] * ($enemy['moved'] ? 1.0 : AIConfig::BOARD_UNMOVED_SHARE);
                    if ($value > $boardValue) {
                        $boardValue = $value;
                        $boardTarget = (int)$unit->id;
                        $boardSection = $section;
                    }
                }
            }
        } finally {
            if ($jink > 0) array_pop($flight->movement);
            array_pop($flight->movement);
            if ($before !== null) array_pop($flight->movement);
        }

        /* plan 10.23 (the skill 'fireOrder'): a craft destroyed before its step does not fire (Firing::fireWeapons - ships, then fighters at
           fighters, then fighters at ships): its fire at a ship counted for the share the enemy's whole fire leaves, at a fighter for the
           share its ships' leave (FlightAmbush::fireOrder). The danger is unchanged - a lost craft costs its value AND its fire. */
        $offenceRaw = ShipDecider::removed($damage, $targets);
        $offence = $offenceRaw;
        $survive = array('ship' => 1.0, 'fighter' => 1.0);
        if (!empty($context['fireOrder'])) {
            $survive = array('ship' => FlightAmbush::survives($danger['rawAll'], $context['health']), 'fighter' => FlightAmbush::survives($danger['rawShips'], $context['health']));
            $offence = ShipDecider::removed(FlightAmbush::fireOrder($damage, $context['enemies'], $danger, $context['health']), $targets);
        }

        return array('offence' => $offence, 'offenceRaw' => $offenceRaw, 'survive' => $survive, //plan 10.23
            'danger' => $danger['shared'], 'dangerAlone' => $danger['alone'], //plan 10.18
            'risk' => $danger['risk'], //plan 10.22: the danger as the flight's caution counts it - what every score but a rammer's subtracts
            'short' => ($short === PHP_INT_MAX) ? 0 : $short,
            'shortEW' => ($cover === null) ? (($short === PHP_INT_MAX) ? 0 : $short) : (($shortEW === PHP_INT_MAX) ? 0 : $shortEW), //plan 10.19
            'beyondFleet' => ($fleet === PHP_INT_MAX) ? 0 : max(0, $fleet - AIConfig::FLIGHT_ESCORT_RANGE),
            'apart' => ($wing === PHP_INT_MAX) ? 0 : max(0, $wing - AIConfig::FLIGHT_SUPPORT_RANGE),
            'hazard' => $board['total'], 'shoots' => $shoots, 'fast' => max(0, (int)$plan['speed'] - $context['chase']),
            'slow' => max(0, AIConfig::MOVE_MIN_SPEED - (int)$plan['speed']), 'leash' => $leash, //(2026-11-26: 'slow' - points under speed 5)
            'ram' => $ram, 'jink' => (int)$jink, 'beyondRam' => $beyondRam, 'beyondNext' => $beyondNext, //plan 10.23
            'overThree' => $overThree, 'overTwo' => $overTwo,
            //M1/M14: the boarding's worth here, the quarry and the raw section it boards (null: a tie), hexes beyond next turn's reach of one,
            //hexes to the nearest (2026-12-12)
            'board' => $boardValue, 'boardTarget' => $boardTarget, 'boardSection' => $boardSection, 'beyondBoard' => $beyondBoard, 'boardNear' => $boardNear,
            'reserve' => $reserve, 'pivots' => $pivots, //G4d
            'held' => $held, //plan 10.16
            'baseOver' => $baseOver, //G3
            //stage T9, M11: hexes from where the carrier of a flight going home will be
            'home' => ($context['home'] !== null) ? $plan['position']->distanceTo($context['home']['hex']) : 0);
    }

    /* Stage T9, M11: the rows that let a flight going home dock this turn, or null. Only once its carrier has MOVED this turn (its end
       known) and did not pivot or roll: a plan ending in the carrier's hex, on its heading, its speed within the flight's thrust of the
       carrier's (HangarOps::canApproachCarrier - the server asks the same when the dock order is resolved). The plans searched, then an
       aimed search to that hex and heading (a flight's facing follows its heading); the plainest kept, jinking all the thrust left allows
       (the flight takes this turn's fire there - jinking costs the dock nothing). */
    private static function dockRows(AIView $view, ShipMover $mover, array $plans, BaseShip $flight, array $home)
    {
        $carrier = $home['carrier'];
        $turn = $view->turn;
        if ($carrier->getLastTurnMoved() < $turn) return null;
        if (Movement::isPivoting($carrier, $turn, $view->gamedata) || Movement::isRolling($carrier, $turn, $view->gamedata)) return null;
        $end = $carrier->getLastMovement();
        if (!$end || !$end->position) return null;
        $thrust = (int)$flight->getEffectiveFreeThrust($turn);
        $fits = function (array $plan) use ($end, $thrust) {
            return (int)$plan['position']->q === (int)$end->position->q && (int)$plan['position']->r === (int)$end->position->r
                && (int)$plan['heading'] === (int)$end->heading && abs((int)$plan['speed'] - (int)$end->speed) <= $thrust;
        };
        $found = null;
        foreach ($plans as $plan) {
            if ($fits($plan)) { $found = $plan; break; }
        }
        if ($found === null) {
            foreach ($mover->enumerateToward(array($end->position->q . ',' . $end->position->r => (int)$end->heading), AIConfig::FLIGHT_HOME_PLANS) as $plan) {
                if ($fits($plan)) { $found = $plan; break; }
            }
        }
        if ($found === null) return null;
        $plotted = self::replay($mover, $found);
        if ($plotted === null) return null;
        $room = $plotted->jinkRoom();
        if ($room > 0 && $plotted->jinkLevels($room) > 0) self::$last['jinking']++;
        return $plotted->rows();
    }

    /* Stage T9, M2: the plans the plainest-first search does not offer a flight designed to ram - it lists every plan of few orders
       before any of many, and running a flight up to its top speed is many orders (self-play 6158: three Hunter-Killer flights crept
       up at speed 4-6, none in reach of a ram, and were shot down). For each of its nearest quarry (RAM_AIMED_QUARRY), where the
       quarry should stand at the Fire phase (where it has moved to, or the level's forecast / straight on): plans that END there
       when the flight can get there this turn (its speed and all its thrust - PowerDecider::maxMove), else plans that end as far
       along the way to it as that allows. ShipMover::enumerateToward, RAM_AIMED_PLANS a goal, any facing (a ram has no arc). */
    private static function ramSearch(AIView $view, ShipMover $mover, BaseShip $flight, array $plans, array $context): array
    {
        $reached = array();
        foreach ($plans as $plan) $reached[$plan['position']->q . ',' . $plan['position']->r] = true;
        $start = $flight->getHexPos();
        $reach = PowerDecider::maxMove($flight);
        $goals = $view->atFireTime(function () use ($context, $start, $reach, $reached) {
            $near = array();
            foreach ($context['enemies'] as $enemy) {
                if (!isset($context['quarry'][(int)$enemy['unit']->id])) continue;
                $at = $enemy['unit']->getHexPos();
                $near[] = array($start->distanceTo($at), $at);
            }
            usort($near, function ($a, $b) { return $a[0] - $b[0]; });
            $out = array();
            foreach (array_slice($near, 0, AIConfig::RAM_AIMED_QUARRY) as $one) {
                list($distance, $at) = $one;
                //in reach: its hex; else the hex as far along the way to it as the flight can go
                $goal = ($distance <= $reach) ? $at : self::along($start, $at, $reach);
                $key = $goal->q . ',' . $goal->r;
                if (!isset($reached[$key])) $out[$key] = true;
            }
            return $out;
        }, array((int)$flight->id));

        $found = array();
        foreach (array_keys($goals) as $key) {
            foreach ($mover->enumerateToward(array($key => true), AIConfig::RAM_AIMED_PLANS) as $plan) $found[] = $plan;
        }
        return $found;
    }

    /* M1/M14 (plans/M1_M14_BOARDING_IMPL.md Task 5): the plans the plainest-first search does not offer a pod flight - into a quarry's hex
       at the Fire phase, by an edge that gives a free section. For each of its nearest quarries (BOARD_AIMED_QUARRY), where it should stand
       at the Fire phase: within the flight's reach this turn (PowerDecider::maxMove), its hex ENTERED from each neighbour whose way in gives
       a section the server would let it board (BoardingRules::attachSection with the flight standing there in from that neighbour;
       BoardingDecider::blocked - this turn's claims standing) - or, where the quarry moves after the flight at speed, the hex alone (two
       units in one hex take their bearing from the later mover's way in - mathlib::getCompassHeadingOfShip - so the flight's entry
       chooses nothing); beyond its reach, the hex as far along the way to it as the flight can go. ShipMover::enumerateToward,
       BOARD_AIMED_PLANS a goal, any facing; a goal the searches already reached is not asked again. $until (CPU seconds, null = no
       budget): nothing more is asked once the flight's search time is spent. */
    private static function boardSearch(AIView $view, ShipMover $mover, BaseShip $flight, array $plans, array $context, OffsetCoordinate $start, int|float|null $until = null): array
    {
        $reached = array(); //"q,r" and "q,r<q,r" (the hex it came in from) of each plan's end
        foreach ($plans as $plan) {
            $hex = $plan['position']->q . ',' . $plan['position']->r;
            $from = self::entryHex($plan, $start);
            $reached[$hex] = true;
            $reached[$hex . '<' . $from->q . ',' . $from->r] = true;
        }
        $reach = PowerDecider::maxMove($flight);
        $turn = $view->turn;
        $speed = max(1, (int)$flight->getSpeed()); //(a unit at speed 0 in the hex loses the bearing to the other's way in - never asked so)
        $goals = $view->atFireTime(function () use ($view, $flight, $context, $start, $reach, $reached, $turn, $speed) {
            $near = array();
            foreach ($context['enemies'] as $enemy) {
                if (!isset($context['board']['quarry'][(int)$enemy['unit']->id])) continue;
                $near[] = array($start->distanceTo($enemy['unit']->getHexPos()), $enemy['unit']);
            }
            usort($near, function ($a, $b) { return $a[0] - $b[0]; });
            $out = array();
            foreach (array_slice($near, 0, AIConfig::BOARD_AIMED_QUARRY) as $one) {
                list($distance, $quarry) = $one;
                $at = $quarry->getHexPos();
                $hex = $at->q . ',' . $at->r;
                if ($distance > $reach) {
                    $goal = self::along($start, $at, $reach);
                    $key = $goal->q . ',' . $goal->r;
                    if (!isset($reached[$key])) $out[] = array($key, true);
                    continue;
                }
                if (BaseShip::hasBetterIniative($quarry, $flight) && (int)$quarry->getSpeed() !== 0) {
                    if (!isset($reached[$hex])) $out[] = array($hex, true);
                    continue;
                }
                for ($direction = 0; $direction < 6; $direction++) {
                    $from = $at->moveToDirection($direction);
                    if (isset($reached[$hex . '<' . $from->q . ',' . $from->r])) continue;
                    $heading = ($direction + 3) % 6; //from that neighbour into the hex
                    $flight->movement[] = new MovementOrder(-1, 'move', $from, 0, 0, $speed, $heading, $heading, false, $turn, 0, 0);
                    $flight->movement[] = new MovementOrder(-1, 'move', $at, 0, 0, $speed, $heading, $heading, false, $turn, 0, 0);
                    try {
                        $free = BoardingDecider::blocked($view, $flight, $quarry, BoardingRules::attachSection($quarry, $flight, $turn)) === null;
                    } finally {
                        array_pop($flight->movement);
                        array_pop($flight->movement);
                    }
                    if ($free) $out[] = array($hex, array('facing' => true, 'from' => $from));
                }
            }
            return $out;
        }, array((int)$flight->id));

        $found = array();
        foreach ($goals as $one) {
            if ($until !== null && AIConfig::cpuSeconds() > $until) break;
            list($key, $goal) = $one;
            foreach ($mover->enumerateToward(array($key => $goal), AIConfig::BOARD_AIMED_PLANS) as $plan) $found[] = $plan;
            if (is_array(self::$trace)) self::$trace[] = sprintf('  board goal %-8s %s', $key, is_array($goal) ? 'in from ' . $goal['from']->q . ',' . $goal['from']->r : 'any way in');
        }
        return $found;
    }

    //The hex $steps hexes from $from on the way to $to (each step to the neighbour nearest it).
    private static function along(OffsetCoordinate $from, OffsetCoordinate $to, int|float $steps): CubeCoordinate|OffsetCoordinate|null
    {
        $at = $from;
        for ($i = 0; $i < $steps && $at->distanceTo($to) > 0; $i++) {
            $best = null;
            for ($direction = 0; $direction < 6; $direction++) {
                $next = $at->moveToDirection($direction);
                if ($best === null || $next->distanceTo($to) < $best->distanceTo($to)) $best = $next;
            }
            $at = $best;
        }
        return $at;
    }
}

<?php

/* CPU opponent - FIGHTERS: PRICE THE AMBUSH, COUNT THE FIRING ORDER, SET UP NEXT TURN'S ATTACK (TACTICAL_AI_PLAN.md section 10.23; design
   plans/FIGHTER_AMBUSH_DESIGN.md, plan plans/FIGHTER_AMBUSH_PLAN.md).

   The user, 2026-12-19, on games 7750 and 7754 (bold flights destroyed when they lost initiative to enemy fighters): "price an enemy yet to
   move by where it could get to, not one guessed spot and add a term that sets up next turn's attack when no attack pays now ... where there
   are several enemy fighters with better initiative then caution is appropriate [and] will prevent the CPU fighter from moving to places it
   can be ambushed, but STILL should try and find space to deal damage"; and "getting ambushed is doubly costly for fighters targeting a ship
   because they get destroyed and don't deal any damage to the ship" (Firing::fireWeapons: ship fire first, then fighters at fighters, then
   fighters at ships - a craft destroyed before its step does not fire).

   Three skills, each a part:
     flightReach  an enemy yet to move priced from the hex it could reach nearest each place (standIn), cut by the share of it the bot's ships'
                  fighter guns would leave (survives) and by what coming there pays it (pays) - FlightDecider::incoming, through keys only the
                  flight decider's context() puts on its enemy entries (ships' own danger, read through the same incoming() by ReadEW, never
                  changes).
     fireOrder    a flight's expected damage cut by the share of its craft destroyed before it fires.
     flightSetup  when no attack pays, the hexes still lacking next turn scored, so the flight waits within a turn of a shot.

   This class holds the helpers; FlightDecider, FlightWing and MoveDecider's log line call them. */
class FlightAmbush
{
    //per-decision results, cleared by reset() at each FlightDecider::rows(): entries() by unit, place and enemy; shipFire() by enemy and hex;
    //movedSurvival() by enemy index
    private static $cache = array();
    private static $fire = array();
    private static $moved = array();
    //the bot's side's SHIPS for this decision (prepare() - FlightWing::side less its flights): they fire first (Firing::fireWeapons)
    private static $ships = array();

    public static function reset()
    {
        self::$cache = array();
        self::$fire = array();
        self::$moved = array();
        self::$ships = array();
    }

    /* Marks FlightDecider::context()'s $enemies for the new pricing - asked in context(), OUTSIDE atFireTime (its hexes are the turn's start;
       inside it every unit stood would read as moved - FlightWing::side). With the skill 'flightReach': each enemy yet to move that moves
       (not attached to a host - it moves with it - nor a base, OSAT, mine or terrain) gets 'ambushReach' => array('start' => its hex now, 'move' =>
       PowerDecider::maxMove) - incoming() then prices it by entries(). With 'fireOrder': each enemy FLIGHT that has moved gets 'ambushFirst' - its
       fire x movedSurvival(). With either, the side's ships are kept for shipFire(). Returns how many enemy flights got a reach. Only these
       keys drive the pricing: ShipDecider's enemy lists (ReadEW prices ships through the same incoming()) never have them. */
    public static function prepare(AIView $view, $flight, array &$enemies)
    {
        $reach = (bool)$view->skill('flightReach');
        $first = (bool)$view->skill('fireOrder');
        self::$ships = array();
        if (!$reach && !$first) return 0;
        $count = 0;
        foreach (array_keys($enemies) as $e) {
            $unit = $enemies[$e]['unit'];
            if ($reach && !$enemies[$e]['moved'] && empty($unit->attached) && empty($unit->base) && empty($unit->smallBase) && empty($unit->osat)
                && empty($unit->mine) && !$unit->isTerrain()) {
                $enemies[$e]['ambushReach'] = array('start' => $unit->getHexPos(), 'move' => PowerDecider::maxMove($unit));
                if ($unit instanceof FighterFlight) $count++;
            }
            if ($first && $enemies[$e]['moved'] && $unit instanceof FighterFlight) $enemies[$e]['ambushFirst'] = true;
        }
        foreach (FlightWing::side($view, $flight) as $unit) {
            if (!($unit instanceof FighterFlight)) self::$ships[] = $unit;
        }
        return $count;
    }

    /* A FIGHTER GUN: a plain gun (AIView::plainGun), loaded, with a fire control against fighters, that reloads in a turn - the guns a ship
       spends on fighters (FireDecider's 'shipsFirst' keeps slower ones for ships), and the guns a flight returns fire with. */
    public static function fighterGun(AIView $view, Weapon $weapon, $fighter = null)
    {
        return $view->plainGun($weapon, $fighter) && $view->loaded($weapon) && isset($weapon->fireControl[0]) && (int)$weapon->getLoadingTime() <= 1;
    }

    /* How many enemy flights could stand in $hex at the Fire phase - the ones that have moved there and the ones whose reach covers it (at
       least 1): a gun fires once, so the bot's ships' fire there is split between them. */
    public static function rivals(OffsetCoordinate $hex, array $enemies)
    {
        $count = 0;
        foreach ($enemies as $enemy) {
            if (!($enemy['unit'] instanceof FighterFlight)) continue;
            if (isset($enemy['ambushReach'])) {
                if ($enemy['ambushReach']['start']->distanceTo($hex) <= $enemy['ambushReach']['move']) $count++;
            } else if ($enemy['moved'] && $enemy['unit']->getHexPos()->equals($hex)) {
                $count++;
            }
        }
        return max(1, $count);
    }

    /* X unsplit: what the side's ships' fighter guns would do to $enemy where it stands now (each gun on its arc: a ship that has moved where
       it ended, one yet to move where atFireTime stands it) - asked inside atFireTime. */
    public static function shipFire(AIView $view, $enemy)
    {
        $last = $enemy->getLastMovement();
        $at = $enemy->getHexPos();
        $key = (int)$enemy->id . '|' . $at->q . ',' . $at->r . '|' . ($last ? (int)$last->facing : 0);
        if (isset(self::$fire[$key])) return self::$fire[$key];
        $sum = 0.0;
        foreach (self::$ships as $ship) {
            foreach ($view->mounts($ship) as $mount) {
                if (self::fighterGun($view, $mount['weapon'], $mount['fighter'])) $sum += (float)$view->estimate($ship, $mount['weapon'], $enemy, true);
            }
        }
        self::$fire[$key] = $sum;
        return $sum;
    }

    /* incoming()'s entries for enemy $e (one with 'ambushReach' - prepare()) at $unit where it stands now (inside atFireTime), the line of fire
       taken as clear: every loaded gun ('any' - arcs left out, as for any enemy yet to move) from its stand-in (standIn: in $unit's hex from
       astern when in reach), the unit's jinking as the game reads it there. An enemy FLIGHT's x s x p:
         X = shipFire() at the stand-in / rivals() there        s = survives(X, its health)
         F = its fire at the unit (one x count summed)          R = the unit's fighter guns at it, a flight's (a ship's are in X)
         G = min(F x s, the unit's health) x the unit's worth per point
         L = min(X + R, its health) x its worth per point       p = pays(G, L)
       An enemy SHIP: its fire from the stand-in as it is - ships do not hunt fighters, and fire first. */
    public static function entries(AIView $view, $unit, $e, array $enemies)
    {
        $enemy = $enemies[$e];
        $target = $enemy['unit'];
        $last = $unit->getLastMovement();
        $facing = $last ? (int)$last->facing : 0;
        $at = $unit->getHexPos();
        $key = (int)$unit->id . '|' . $at->q . ',' . $at->r . '|' . $facing . '|' . (int)Movement::getJinking($unit, $view->turn) . '|' . (int)$e;
        if (isset(self::$cache[$key])) return self::$cache[$key];

        $stand = self::standIn($enemy['ambushReach']['start'], $enemy['ambushReach']['move'], $at, $facing);
        $was = $target->getLastMovement();
        $speed = $was ? (int)$was->speed : 0;
        $heading = $was ? (int)$was->heading : 0;
        $faces = $was ? (int)$was->facing : 0;
        $pushed = 0;
        $out = array();
        try {
            if ($stand['from'] !== null) {
                $target->movement[] = new MovementOrder(-1, 'move', $stand['from'], 0, 0, $speed, $heading, $faces, false, $view->turn, 0, 0);
                $pushed++;
            }
            $target->movement[] = new MovementOrder(-1, 'move', $stand['hex'], 0, 0, $speed, $heading, $faces, false, $view->turn, 0, 0);
            $pushed++;

            $isFlight = $target instanceof FighterFlight;
            foreach ($enemy['any'] as $k => $kind) {
                $one = (float)$view->estimate($target, $kind['weapon'], $unit, false);
                if ($one > 0) $out[] = array('e' => $e, 'k' => $k, 'one' => $one, 'count' => $kind['count'], 'moved' => false, 'flight' => $isFlight);
            }
            if ($isFlight && count($out) > 0) {
                $health = $view->healthLeft($target);
                $x = self::shipFire($view, $target) / self::rivals($stand['hex'], $enemies);
                $s = self::survives($x, $health);
                $f = 0.0;
                foreach ($out as $in) $f += $in['one'] * $in['count'];
                $r = 0.0;
                if ($unit instanceof FighterFlight) {
                    foreach ($view->mounts($unit) as $mount) {
                        if (self::fighterGun($view, $mount['weapon'], $mount['fighter'])) $r += (float)$view->estimate($unit, $mount['weapon'], $target, true);
                    }
                }
                $mine = $view->healthLeft($unit);
                $gain = min($f * $s, $mine) * $view->value($unit) / max(1, $mine);
                $loss = min($x + $r, $health) * $view->value($target) / max(1, $health);
                $factor = $s * self::pays($gain, $loss);
                $kept = array();
                foreach ($out as $in) {
                    $in['one'] *= $factor;
                    if ($in['one'] > 0) $kept[] = $in;
                }
                $out = $kept;
            }
        } finally {
            for ($i = 0; $i < $pushed; $i++) array_pop($target->movement);
        }
        self::$cache[$key] = $out;
        return $out;
    }

    /* s for an enemy flight that has MOVED ('ambushFirst' - prepare()): the share of it the side's ships' first fire leaves, where it stands (inside
       atFireTime), split with the rivals there - its fire at any unit counts that much. Once per enemy a decision. */
    public static function movedSurvival(AIView $view, $e, array $enemies)
    {
        if (isset(self::$moved[$e])) return self::$moved[$e];
        $unit = $enemies[$e]['unit'];
        self::$moved[$e] = self::survives(self::shipFire($view, $unit) / self::rivals($unit->getHexPos(), $enemies), $view->healthLeft($unit));
        return self::$moved[$e];
    }

    /* Where an enemy unit that starts the turn on $start and can move $move hexes would stand to fire at a unit at $at facing $facing:
       array('d' => hexes it would still lack, 'hex' => the stand-in hex, 'from' => the hex it entered by, or null).
         d > 0  on the straight line from $at toward $start, d hexes from $at (ShipDecider::rayHexes - so about $move from its start);
         d = 0  in $at's own hex, entered from astern ($facing + 3) - the game ignores the unit's jinking at range 0 (Weapon.php, same-hex
                direct fire by a shooter not itself jinking), and an ambusher comes from behind, where the unit's guns bear least. */
    public static function standIn(OffsetCoordinate $start, $move, OffsetCoordinate $at, $facing)
    {
        $d = max(0, (int)$start->distanceTo($at) - max(0, (int)$move));
        if ($d === 0) return array('d' => 0, 'hex' => $at, 'from' => $at->moveToDirection(((int)$facing + 3) % 6));
        $ray = ShipDecider::rayHexes($at, $start, $d);
        //(the walk finds every distance on a line this short; the nearest hex it did find, should one ever be missed)
        $hex = isset($ray[$d]) ? $ray[$d] : (empty($ray) ? $start : end($ray));
        return array('d' => $d, 'hex' => $hex, 'from' => null);
    }

    //The share of a unit with $health left that survives $damage: 1 - min(1, damage / health); none of a unit with nothing left.
    public static function survives($damage, $health)
    {
        if ($health <= 0) return 0.0;
        return 1.0 - min(1.0, max(0.0, (float)$damage) / (float)$health);
    }

    /* THE FIRING ORDER (the skill 'fireOrder'): $damage (FlightDecider::gunDamage's - gun => enemy index => expected damage) with each
       entry at a SHIP cut to the share of the flight surviving the enemy's whole fire ($danger['rawAll'] - fighters at ships fire last)
       and each at a FIGHTER flight to the share surviving the enemy SHIPS' fire ($danger['rawShips'] - fighters at fighters fire together),
       damage over the flight's $health left standing for the share of its craft destroyed. $enemies: FlightDecider::context()'s. */
    public static function fireOrder(array $damage, array $enemies, array $danger, $health)
    {
        $atShip = self::survives($danger['rawAll'], $health);
        $atFighter = self::survives($danger['rawShips'], $health);
        foreach ($damage as $g => $row) {
            foreach ($row as $e => $d) $damage[$g][$e] = $d * (($enemies[$e]['unit'] instanceof FighterFlight) ? $atFighter : $atShip);
        }
        return $damage;
    }

    /* SET UP NEXT TURN'S ATTACK (the skill 'flightSetup'): the hexes $flight, where it stands now (inside judge(), at the place, as beyondRam
       is measured), would still lack NEXT turn to bring its guns to bear on the nearest of $closing (context()'s) - each target's distance
       plus its CCEW cover ($cover: target id => hexes, ReadEW::cover - null without readEW) less PowerDecider::maxMove (speed and all its
       thrust) and its fighting range ($ranges: target id => hexes, fightingRange - 0 for one not given). 0 within that reach, or with no
       target. */
    public static function beyondNext($flight, array $closing, ?array $cover, array $ranges)
    {
        if (count($closing) == 0) return 0;
        $reach = PowerDecider::maxMove($flight);
        $at = $flight->getHexPos();
        $best = PHP_INT_MAX;
        foreach ($closing as $target) {
            $id = (int)$target->id;
            $gap = $at->distanceTo($target->getHexPos()) + (($cover !== null && isset($cover[$id])) ? $cover[$id] : 0) - $reach - (isset($ranges[$id]) ? $ranges[$id] : 0);
            $best = min($best, (int)max(0, ceil($gap)));
        }
        return $best;
    }

    /* THE FIGHTING RANGE (the skill 'flightSetup' - beyondNext's $ranges): the farthest distance at which $flight's guns ($guns:
       FlightDecider::gunGroups) still do MOVE_APPROACH_SHARE of their peak damage to $target - ShipDecider::quarryTerms' rule for a ship's -
       by the real hit formula (AIView::estimate, no arc: a facing changes in Movement). The flight is stood 0 .. MOVE_APPROACH_MAX_RANGE
       hexes from the target on the line toward where it is now (ShipDecider::rayHexes); a gun with a hard range counts nothing beyond it.
       Fighter guns have none (range 0), so the hit chance's fall with distance and the target's profile set it: the same rangePenalty gives
       2 hexes against a Tinashi and 5 against a Primus (the user, 2026-12-19: "use the hit-formula fighting range"). 0 with no gun that
       would hurt it. Asked in context(), outside atFireTime, once a target a decision; the flight's movement is put back. */
    public static function fightingRange(AIView $view, $flight, array $guns, $target)
    {
        if (count($guns) == 0) return 0;
        $last = $flight->getLastMovement();
        $speed = $last ? (int)$last->speed : 0;
        $heading = $last ? (int)$last->heading : 0;
        $facing = $last ? (int)$last->facing : 0;
        $at = $target->getHexPos();
        $hexes = array(0 => $at) + ShipDecider::rayHexes($at, $flight->getHexPos(), AIConfig::MOVE_APPROACH_MAX_RANGE);
        $profile = array();
        $peak = 0.0;
        foreach ($hexes as $d => $hex) {
            $flight->movement[] = new MovementOrder(-1, 'move', new OffsetCoordinate($hex->q, $hex->r), 0, 0, $speed, $heading, $facing, false, $view->turn, 0, 0);
            try {
                $sum = 0.0;
                foreach ($guns as $gun) {
                    if ((int)$gun['weapon']->range !== 0 && $d > (int)$gun['weapon']->range) continue;
                    $sum += (float)$view->estimate($flight, $gun['weapon'], $target, false) * $gun['count'];
                }
            } finally {
                array_pop($flight->movement);
            }
            $profile[$d] = $sum;
            $peak = max($peak, $sum);
            if ($sum <= 0 && $peak > 0) break; //(past the last gun's reach: it only falls from here)
        }
        if ($peak <= 0) return 0;
        $range = 0;
        foreach ($profile as $d => $sum) {
            if ($sum >= AIConfig::MOVE_APPROACH_SHARE * $peak) $range = $d;
        }
        return $range;
    }

    /* How much coming pays an enemy that would gain $gain (the worth of what it would do) for $loss (the worth of what it would lose):
       max(0, 1 - loss / gain) - in full where it costs nothing, not at all where it would lose as much as it wins; 0 with nothing to gain. */
    public static function pays($gain, $loss)
    {
        if ($gain <= 0) return 0.0;
        return max(0.0, 1.0 - max(0.0, (float)$loss) / (float)$gain);
    }
}

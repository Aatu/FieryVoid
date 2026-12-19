<?php
/**
 * CPU opponent - FIGHTERS THAT ATTACK TOGETHER (TACTICAL_AI_PLAN.md section 10.18, plans/FIGHTER_WING_DESIGN.md - approved 2026-12-17;
 * the skill 'wing', Normal and Hard).
 *
 * Game 8135 (the user, 2026-12-17): "the player worked out that if they just assigned a lot of CCEW their ships and kept them stacked
 * then the CPU fighters' risk/reward calculation would prevent them from ever actually attacking". Each flight priced every gun of the
 * stack as firing at it alone (FlightDecider::judge), so it held off at 11 hexes all game - even on turns the stack's CCEW was light.
 *
 * THE SHARE (design 2). Each enemy gun kind k fires once. Its fire at a unit u is worth a(k, u) to the enemy - one gun's expected damage
 * at u times u's worth per point (AIView::value over AIView::healthLeft); A(k) is the same summed over the OTHER units of the bot's side
 * k could fire at. The flight's share of each gun of k is a / (a + A): alone (A = 0) it is 1 and the danger is today's, to the decimal;
 * five flights equally exposed take a fifth each; a jinking flight is a worse target, so its share falls as well as its damage.
 *
 * THE WING (design 3). At each flight decision the bot's flights still to move that could strike this turn (members()) are planned as a
 * group (plan()): each where what it adds to the group's fire, less its caution times the fire it takes there shared with the side and
 * the others, is best - a member that cannot pay its way drops out. The members left stand at their wing places when the deciding
 * flight's share is worked out; its own move is still the full search, only its danger shared. Nothing is stored between activations:
 * each plans again from what has really happened.
 */
class FlightWing
{
    /* The share of one enemy gun's fire a unit takes: $a = the gun's expected damage at it x its worth per point, $absorbed = the same summed
       over the other units of its side the gun could fire at. 1 with nothing else to fire at, 0 when the gun can do nothing to it. */
    public static function share($a, $absorbed)
    {
        if ($absorbed <= 0) return 1.0;
        if ($a <= 0) return 0.0;
        return $a / ($a + $absorbed);
    }

    /* The value a unit should lose to the enemy's fire, shared (design 2): $incoming is FlightDecider::incoming's list - array('e' => enemy
       index, 'k' => gun kind index or 'pivots', 'one' => one gun's expected damage, 'count' => guns, 'moved' => has the enemy moved), the unit
       stood where it is judged; $absorb the side's absorption, e => k => sum of one x worth over the other units. Per enemy, the sum of each
       kind's share x one x count, times $unmovedDanger for an enemy yet to move; then ShipDecider::lost over the enemies in order, capped at
       $health - judge()'s danger summed as judge() sums it. array('shared' => that, 'alone' => the same with every share 1). $locks (plan 10.19,
       the skill 'readEW'): e => the enemy's lock weight on the unit (ReadEW::weights) - its a is one x worth x that; a missing one is 1.
       $weights (plan 10.22, the skill 'flightDangerMoved'): array('moved', 'unmoved') - what the unit's losses to an enemy that has moved,
       and to one yet to move, count for (weights()); given, 'risk' too: the shared loss with each enemy's share weighed by its weight - the
       weight rides in ShipDecider::lost's exposure slot, so the health cap by the raw damage is unchanged. With one weight in play (the two
       equal, or every enemy firing on one side of the initiative) it is that weight x 'shared', today's product to the bit. Plan 10.23 (the
       firing order, FlightAmbush::fireOrder): 'rawAll' - the damage itself, shared, each enemy yet to move x $unmovedDanger, no weight and
       no cap - and 'rawShips', the same from the enemies that are not fighter flights. */
    public static function danger(array $incoming, array $absorb, $worth, $health, $unmovedDanger, array $locks = array(), ?array $weights = null)
    {
        $shared = array();
        $alone = array();
        $moved = array();
        $flights = array(); //plan 10.23: which enemies are fighter flights (an entry without 'flight' counts as a ship)
        foreach ($incoming as $in) {
            $e = $in['e'];
            if (!isset($shared[$e])) {
                $shared[$e] = 0;
                $alone[$e] = 0;
                $moved[$e] = $in['moved'];
                $flights[$e] = !empty($in['flight']);
            }
            $a = $in['one'] * $worth * (isset($locks[$e]) ? $locks[$e] : 1.0);
            $shared[$e] += self::share($a, isset($absorb[$e][$in['k']]) ? $absorb[$e][$in['k']] : 0) * $in['one'] * $in['count'];
            $alone[$e] += $in['one'] * $in['count'];
        }
        $lists = array('shared' => array(), 'alone' => array(), 'risk' => array());
        $sides = array(); //plan 10.22: which sides of the initiative fire ('moved' / 'unmoved' => true)
        $rawAll = 0.0;
        $rawShips = 0.0;
        foreach ($shared as $e => $d) {
            $factor = $moved[$e] ? 1 : $unmovedDanger;
            $rawAll += $d * $factor;
            if (!$flights[$e]) $rawShips += $d * $factor;
            if ($d > 0) {
                $lists['shared'][] = array($d * $factor, 1.0);
                $side = $moved[$e] ? 'moved' : 'unmoved';
                $sides[$side] = true;
                if ($weights !== null) $lists['risk'][] = array($d * $factor, $weights[$side]);
            }
            if ($alone[$e] > 0) $lists['alone'][] = array($alone[$e] * $factor, 1.0);
        }
        $out = array('shared' => ShipDecider::lost($lists['shared'], $health, $worth), 'alone' => ShipDecider::lost($lists['alone'], $health, $worth),
            'rawAll' => $rawAll, 'rawShips' => $rawShips); //plan 10.23
        if ($weights !== null) {
            if ($weights['moved'] == $weights['unmoved'] || count($sides) < 2) {
                $out['risk'] = $weights[isset($sides['moved']) ? 'moved' : 'unmoved'] * $out['shared'];
            } else {
                $out['risk'] = ShipDecider::lost($lists['risk'], $health, $worth);
            }
        }
        return $out;
    }

    /* THE BOT'S SIDE for $flight's decision (design 2): its own units on the board and its teammates' (GravityNetDecider::friends - same team,
       targetable), less $flight itself, mines, terrain, the destroyed - and the bot's own flights still to move: those count only as wing
       stand-ins at their wing places (plan()), never straight on. Ships still to move stay - atFireTime stands them straight on, as today.
       Asked OUTSIDE atFireTime: inside it every unit it stood reads as moved (its stand-in row is of this turn). */
    public static function side(AIView $view, $flight)
    {
        $out = array();
        foreach (GravityNetDecider::friends($view) as $unit) {
            if ((int)$unit->id === (int)$flight->id) continue;
            if (!empty($unit->mine) || $unit->isTerrain() || $unit->isDestroyed()) continue;
            if ($unit instanceof FighterFlight && (int)$unit->userid === (int)$view->botId && !$view->hasMoved($unit, $flight)) continue;
            $out[] = $unit;
        }
        return $out;
    }

    /* What $units absorb of each enemy gun kind's fire (design 2's A(k)): array('absorb' => e => k => the sum over $units of one gun's
       expected damage at the unit x its worth per point (AIView::value over healthLeft - the whole unit, a ship's too, not its section),
       'units' => how many of them some enemy gun can fire at). $enemies: FlightDecider::context()'s (the deciding flight's view of who has
       moved). Each unit where it stands - asked inside atFireTime, so where it will be at the Fire phase. */
    public static function absorbed(AIView $view, array $units, array $enemies)
    {
        $absorb = array();
        $count = 0;
        foreach ($units as $unit) {
            $inward = array();
            foreach ($enemies as $e => $enemy) $inward[$e] = $view->clearLine($enemy['unit'], $unit);
            $incoming = FlightDecider::incoming($view, $unit, $enemies, $inward);
            if (count($incoming) == 0) continue;
            $count++;
            $worth = $view->value($unit) / max(1, $view->healthLeft($unit));
            $locks = array(); //plan 10.19: the enemy's lock weight on the unit (ReadEW::weight - 1 without the skill 'readEW', the product exact)
            foreach ($incoming as $in) {
                if (!isset($locks[$in['e']])) $locks[$in['e']] = ReadEW::weight($view, $enemies[$in['e']]['unit'], $unit);
                if (!isset($absorb[$in['e']][$in['k']])) $absorb[$in['e']][$in['k']] = 0.0;
                $absorb[$in['e']][$in['k']] += $in['one'] * $worth * $locks[$in['e']];
            }
        }
        return array('absorb' => $absorb, 'units' => $count);
    }

    /* A flight's danger weights (design 3; plan 10.22): what its own losses count for - to fire from an enemy that has moved this turn (the
       skill 'flightDangerMoved') and from one yet to move ('flightDanger') - each times the pressure of its idle turns (design 4,
       Posture::pressure), as FlightDecider::context()'s 'movedWeight' and 'dangerWeight'. array('moved', 'unmoved'). */
    public static function weights(AIView $view, $member)
    {
        $pressure = Posture::pressure($view, $member);
        return array('moved' => (float)$view->skill('flightDangerMoved') * $pressure, 'unmoved' => (float)$view->skill('flightDanger') * $pressure);
    }

    /* How far from an enemy a flight's guns count for the wing: its longest usable gun's range, at most FLIGHT_COVERAGE_RANGE - a gun of
       range 0 (no limit: its hit chance falls with the range instead) counts that much, as far as the wing's places lie from an enemy
       (places()). -1: no usable gun. */
    public static function gunRange(AIView $view, $flight)
    {
        $range = -1;
        foreach (Posture::usableGuns($view, $flight) as $gun) {
            $r = (int)$gun->range;
            $range = max($range, ($r <= 0) ? AIConfig::FLIGHT_COVERAGE_RANGE : min($r, AIConfig::FLIGHT_COVERAGE_RANGE));
        }
        return $range;
    }

    /* Has $flight an enemy (no mine) within its REACH (design 3): PowerDecider::maxMove (its speed and all its thrust) plus gunRange(), of
       where both stand now - it could bring its guns to bear this turn. */
    public static function reach(AIView $view, $flight)
    {
        $range = self::gunRange($view, $flight);
        if ($range < 0) return false;
        $reach = PowerDecider::maxMove($flight) + $range;
        $at = $flight->getHexPos();
        foreach ($view->enemies() as $enemy) {
            if (!empty($enemy->mine)) continue;
            if ($at->distanceTo($enemy->getHexPos()) <= $reach) return true;
        }
        return false;
    }

    /* Is $flight HELD BY THE FLEET LINE (plan 10.16, FlightDecider::context()'s test - the user's ruling that a flight with bad initiative
       stays with its fleet): the skill 'approach', the side not down to its fighters, the enemy ship nearest it yet to move when it moves,
       and a line to hold to (ShipDecider::fleetLine). Asked outside atFireTime (inside it every unit stood reads as moved). */
    public static function heldByLine(AIView $view, $flight)
    {
        if (!$view->skill('approach') || Posture::lastStand($view)) return false;
        $ships = ShipDecider::enemyShips($view);
        $first = null;
        $closest = PHP_INT_MAX;
        foreach ($ships as $unit) {
            $d = $flight->getHexPos()->distanceTo($unit->getHexPos());
            if ($d < $closest) {
                $closest = $d;
                $first = $unit;
            }
        }
        if ($first === null || $view->hasMoved($first, $flight)) return false;
        return ShipDecider::fleetLine($view, $flight, $ships) !== null;
    }

    /* The WING'S MEMBERS besides $flight (design 3.1): the bot's flights still to move this turn - on the board, not attached, at a speed,
       with a usable gun - that are not going home (HangarDecider::home), hunting a quarry to ram or carrying marines (those keep their own
       logic), nor held by the fleet line, with an enemy in their reach. By initiative, then id. Asked outside atFireTime. */
    public static function members(AIView $view, $flight)
    {
        $out = array();
        $enemies = null;
        foreach ($view->myUnits() as $unit) {
            if (!($unit instanceof FighterFlight) || (int)$unit->id === (int)$flight->id) continue;
            if (!empty($unit->attached) || $view->hasMoved($unit, $flight)) continue;
            if (PowerDecider::speedNow($unit) <= 0 || count(Posture::usableGuns($view, $unit)) == 0) continue;
            if (HangarDecider::home($view, $unit) !== null) continue;
            if (count(Posture::flightRams($view, $unit)) > 0) {
                if ($enemies === null) $enemies = array_values(array_filter($view->enemies(), function ($e) { return empty($e->mine); }));
                if (count(Posture::ramQuarry($unit, $enemies)) > 0) continue;
            }
            if (count(BoardingDecider::boarders($view, $unit)) > 0) continue;
            if (self::heldByLine($view, $unit) || !self::reach($view, $unit)) continue;
            $out[] = $unit;
        }
        usort($out, function ($a, $b) { return ((int)$a->iniative <=> (int)$b->iniative) ?: ((int)$a->id <=> (int)$b->id); });
        return $out;
    }

    /* A member's WING PLACES (design 3.2 - FlightDecider::coverageSearch's candidates): each hex within gunRange() of an enemy of $enemies
       (context()'s), no further from the member than the fastest its plans go less one (its speed now: a flight's speed changes by one a
       turn), facing that enemy (in the enemy's own hex: the member's facing), at its speed now. array('position', 'heading', 'facing',
       'speed'), one per "q,r,facing". Where the units stand now - asked outside atFireTime. */
    public static function places(AIView $view, $member, array $enemies)
    {
        $range = self::gunRange($view, $member);
        $last = $member->getLastMovement();
        if ($range < 0 || !$last) return array();
        $start = $member->getHexPos();
        $speed = PowerDecider::speedNow($member);
        $out = array();
        foreach ($enemies as $enemy) {
            $at = $enemy['unit']->getHexPos();
            if ($start->distanceTo($at) > $speed + $range) continue;
            $toward = Mathlib::hexCoToPixel($at);
            foreach (FlightDecider::around($at, $range) as $hex) {
                if ($start->distanceTo($hex) > $speed) continue;
                $facing = ($hex->equals($at)) ? (int)$last->facing
                    : ((int)round(Mathlib::getCompassHeadingOfPoint(Mathlib::hexCoToPixel($hex), $toward) / 60)) % 6;
                $key = $hex->q . ',' . $hex->r . ',' . $facing;
                if (!isset($out[$key])) $out[$key] = array('position' => $hex, 'heading' => $facing, 'facing' => $facing, 'speed' => $speed);
            }
        }
        return array_values($out);
    }

    /* THE STRIKE PLANNED AS A GROUP (design 3). The wing: $flight (unless it keeps its own logic - going home, hunting, boarding - or is held
       by the fleet line) and $members (members() when null; asked outside atFireTime, as this is). Each one's places (places()) sampled at
       the Fire phase unjinked, offence first (FlightDecider::gunDamage, valued as ShipDecider::removed), the FLIGHT_WING_PLACES best kept
       (ties: nearer an enemy) and only those given the enemy's fire (FlightDecider::incoming) - every member priced against $context's
       enemies, as the deciding flight sees them. A member's offence is what it ADDS to the group's fire (ShipDecider::removed over every
       member's guns, with it and without it - no target counted past the damage that finishes it); its danger the enemy's fire at it shared
       with the side ($fixed - absorbed()'s) and the other members where they stand; its score offence - risk (danger()'s, each enemy's
       share weighed by weights() - plan 10.22). Plan 10.23 ($context['fireOrder']): each member's fire in the group's cut by the firing
       order (FlightAmbush::fireOrder), the fire at it shared with the side and the members in with it, as judge() shares the deciding
       flight's. All start at
       their best place by their own offence; FLIGHT_WING_ROUNDS best-response rounds; then while a score is 0 or below the lowest drops out,
       one more round after each drop. No member is sampled once CPU seconds pass $until (null: no limit) - the deciding flight always is.
       A wing of one changes nothing (no stand-in): with no member, nothing is sampled.
       array('in' => id => array('place', 'score', 'offence', 'danger', 'risk', 'incoming' and 'locks' - its sampled row's), 'standIns' => id => a
       'move' row at its place - the members in other than $flight, never put on a unit, 'absorb' => e => k => the stand-ins' one x worth x
       the enemy's lock weight on each (plan 10.19, ReadEW::weights - 1 without the skill 'readEW') summed, as absorbed() gives it). */
    public static function plan(AIView $view, $flight, array $context, array $fixed, $until, ?array $members = null)
    {
        $out = array('in' => array(), 'standIns' => array(), 'absorb' => array());
        if ($members === null) $members = self::members($view, $flight);
        if (count($members) == 0) return $out;
        $enemies = $context['enemies'];
        $joins = count($context['guns']) > 0 && $context['home'] === null && $context['ram'] === null && $context['board'] === null && $context['hold'] === null;
        $info = array();
        foreach ($joins ? array_merge(array($flight), $members) : $members as $unit) {
            $health = $view->healthLeft($unit);
            $info[(int)$unit->id] = array('unit' => $unit, 'places' => self::places($view, $unit, $enemies), 'guns' => FlightDecider::gunGroups($view, $unit),
                'health' => $health, 'worth' => $view->value($unit) / max(1, $health), 'weights' => self::weights($view, $unit));
        }

        $sampled = $view->atFireTime(function () use ($view, $flight, $info, $enemies, $until) {
            $stand = function ($unit, array $place) use ($view) {
                $unit->movement[] = new MovementOrder(-1, 'move', $place['position'], 0, 0, $place['speed'], $place['heading'], $place['facing'], false, $view->turn, 0, 0);
            };
            $got = array();
            foreach ($info as $id => $m) {
                if ($id !== (int)$flight->id && $until !== null && AIConfig::cpuSeconds() > $until) break;
                $unit = $m['unit'];
                $rows = array();
                foreach ($m['places'] as $place) {
                    $stand($unit, $place);
                    try {
                        $outward = array();
                        foreach ($enemies as $e => $enemy) $outward[$e] = $view->clearLine($unit, $enemy['unit']);
                        $damage = FlightDecider::gunDamage($view, $unit, $m['guns'], $enemies, $outward, 0);
                    } finally {
                        array_pop($unit->movement);
                    }
                    $own = (count($damage) > 0) ? ShipDecider::removed($damage, $enemies) : 0.0;
                    if ($own <= 0) continue;
                    $near = PHP_INT_MAX;
                    foreach ($enemies as $enemy) $near = min($near, $place['position']->distanceTo($enemy['unit']->getHexPos()));
                    $rows[] = array('place' => $place, 'damage' => $damage, 'own' => $own, 'near' => $near);
                }
                usort($rows, function ($a, $b) { return ($b['own'] <=> $a['own']) ?: ($a['near'] <=> $b['near']); });
                $rows = array_slice($rows, 0, AIConfig::FLIGHT_WING_PLACES);
                foreach ($rows as $i => $row) {
                    $stand($unit, $row['place']);
                    try {
                        $inward = array();
                        foreach ($enemies as $e => $enemy) $inward[$e] = $view->clearLine($enemy['unit'], $unit);
                        $rows[$i]['incoming'] = FlightDecider::incoming($view, $unit, $enemies, $inward);
                        $rows[$i]['locks'] = ReadEW::weights($view, $enemies, $unit); //plan 10.19: stood at the place (CCEW reaches 10 hexes)
                    } finally {
                        array_pop($unit->movement);
                    }
                }
                if (count($rows) > 0) $got[$id] = $rows;
            }
            return $got;
        }, array((int)$flight->id));

        $unmoved = $context['unmovedDanger'];
        //the absorption member $id's share is taken against: the side's, plus every other member in where it stands
        $absorbFor = function ($id, array $in) use ($fixed, $sampled, $info) {
            $absorb = isset($fixed['absorb']) ? $fixed['absorb'] : array();
            foreach ($in as $n => $i) {
                if ($n === $id) continue;
                $locks = $sampled[$n][$i]['locks']; //plan 10.19
                foreach ($sampled[$n][$i]['incoming'] as $entry) {
                    if (!isset($absorb[$entry['e']][$entry['k']])) $absorb[$entry['e']][$entry['k']] = 0.0;
                    $absorb[$entry['e']][$entry['k']] += $entry['one'] * $info[$n]['worth'] * (isset($locks[$entry['e']]) ? $locks[$entry['e']] : 1.0);
                }
            }
            return $absorb;
        };
        /* plan 10.23 (the skill 'fireOrder'): member $n's fire at its place in $in only for the craft that live to fire it - the fire at it
           shared with the side and with the members $in has with it, as judge() shares the deciding flight's (FlightAmbush::fireOrder);
           remembered by member, place and who is in. Without the skill its sampled damage as it is. */
        $fireOrder = !empty($context['fireOrder']);
        $cut = array();
        $damageOf = function ($n, array $in) use ($fireOrder, &$cut, $sampled, $info, $unmoved, $absorbFor, $enemies) {
            $i = $in[$n];
            if (!$fireOrder) return $sampled[$n][$i]['damage'];
            $sorted = $in;
            ksort($sorted);
            $key = $n . '|' . json_encode($sorted);
            if (!isset($cut[$key])) {
                $raw = self::danger($sampled[$n][$i]['incoming'], $absorbFor($n, $in), $info[$n]['worth'], $info[$n]['health'], $unmoved, $sampled[$n][$i]['locks']);
                $cut[$key] = FlightAmbush::fireOrder($sampled[$n][$i]['damage'], $enemies, $raw, $info[$n]['health']);
            }
            return $cut[$key];
        };
        //the group's fire (keys "id|g"), less member $skip's - the others' cut as with $skip in (a member's offence is its own fire, not
        //the fire its being there spares the others: their danger already counts it)
        $group = function (array $in, $skip = null) use ($damageOf, $enemies) {
            $damage = array();
            foreach ($in as $n => $i) {
                if ($n === $skip) continue;
                foreach ($damageOf($n, $in) as $g => $row) $damage[$n . '|' . $g] = $row;
            }
            return (count($damage) > 0) ? ShipDecider::removed($damage, $enemies) : 0.0;
        };
        //member $id at its sampled place $i, the others where $in has them: array(score, offence, danger, risk - plan 10.22: the danger
        //weighed by its weights, each enemy by whether it has moved)
        $terms = function ($id, $i, array $in) use ($sampled, $info, $unmoved, $absorbFor, $group) {
            $in[$id] = $i;
            $offence = $group($in) - $group($in, $id);
            $danger = self::danger($sampled[$id][$i]['incoming'], $absorbFor($id, $in), $info[$id]['worth'], $info[$id]['health'], $unmoved, $sampled[$id][$i]['locks'], $info[$id]['weights']);
            return array($offence - $danger['risk'], $offence, $danger['shared'], $danger['risk']);
        };
        //one best-response round: each member in turn (the deciding flight first) takes its best place, the others standing
        $round = function (array $in) use ($sampled, $terms) {
            foreach (array_keys($in) as $id) {
                $best = $in[$id];
                $bestScore = null;
                foreach (array_keys($sampled[$id]) as $i) {
                    $s = $terms($id, $i, $in)[0];
                    if ($bestScore === null || $s > $bestScore) {
                        $bestScore = $s;
                        $best = $i;
                    }
                }
                $in[$id] = $best;
            }
            return $in;
        };

        $in = array();
        foreach (array_keys($sampled) as $id) $in[$id] = 0; //(each member's rows are best by its own offence first)
        for ($r = 0; $r < AIConfig::FLIGHT_WING_ROUNDS && count($in) > 0; $r++) $in = $round($in);
        while (count($in) > 0) {
            $low = null;
            $lowScore = null;
            foreach ($in as $id => $i) {
                $s = $terms($id, $i, $in)[0];
                if ($lowScore === null || $s < $lowScore) {
                    $lowScore = $s;
                    $low = $id;
                }
            }
            if ($lowScore > 0) break;
            unset($in[$low]);
            if (count($in) > 0) $in = $round($in);
        }

        foreach ($in as $id => $i) {
            list($score, $offence, $danger, $risk) = $terms($id, $i, $in);
            $place = $sampled[$id][$i]['place'];
            $locks = $sampled[$id][$i]['locks']; //plan 10.19
            $out['in'][$id] = array('place' => $place, 'score' => $score, 'offence' => $offence, 'danger' => $danger, 'risk' => $risk, //plan 10.22
                'incoming' => $sampled[$id][$i]['incoming'], 'locks' => $locks); //(its sampled row's: the readEW harness recomputes the danger)
            if ($id === (int)$flight->id) continue;
            $out['standIns'][$id] = new MovementOrder(-1, 'move', $place['position'], 0, 0, $place['speed'], $place['heading'], $place['facing'], false, $view->turn, 0, 0);
            foreach ($sampled[$id][$i]['incoming'] as $entry) {
                if (!isset($out['absorb'][$entry['e']][$entry['k']])) $out['absorb'][$entry['e']][$entry['k']] = 0.0;
                $out['absorb'][$entry['e']][$entry['k']] += $entry['one'] * $info[$id]['worth'] * (isset($locks[$entry['e']]) ? $locks[$entry['e']] : 1.0);
            }
        }
        return $out;
    }

    /* Fills $context (FlightDecider::context()'s, before rows()' searches) with the side's absorption for $flight's decision: 'absorb' (e => k
       => the side's sum and the wing's stand-ins' - FlightDecider::judge shares each gun's fire by it), 'sharers' (the units sharing it: the
       side's some enemy gun can fire at, and the stand-ins), 'wing' (plan()'s - the strike planned as a group, given at most
       FLIGHT_WING_SHARE of the flight's CPU share; null without the skill). With the skill 'wing' off: nothing absorbs - every share is 1,
       every decision today's. */
    public static function prepare(AIView $view, $flight, array &$context)
    {
        $context['absorb'] = array();
        $context['wing'] = null;
        $context['sharers'] = 0;
        if (!$view->skill('wing')) return;

        $units = self::side($view, $flight); //(outside atFireTime - see side())
        $enemies = $context['enemies'];
        $fixed = $view->atFireTime(function () use ($view, $units, $enemies) {
            return self::absorbed($view, $units, $enemies);
        }, array((int)$flight->id));
        $context['absorb'] = $fixed['absorb'];
        $context['sharers'] = $fixed['units'];

        //the wing (design 3): its members yet to move stand at their wing places for this flight's share - never straight on (side())
        $until = (FlightDecider::$share === null) ? null : AIConfig::cpuSeconds() + AIConfig::FLIGHT_WING_SHARE * (float)FlightDecider::$share;
        $wing = self::plan($view, $flight, $context, $fixed, $until);
        $context['wing'] = $wing;
        foreach ($wing['absorb'] as $e => $kinds) {
            foreach ($kinds as $k => $sum) $context['absorb'][$e][$k] = (isset($context['absorb'][$e][$k]) ? $context['absorb'][$e][$k] : 0.0) + $sum;
        }
        $context['sharers'] += count($wing['standIns']);
        if (is_array(FlightDecider::$trace)) {
            foreach ($wing['in'] as $id => $entry) FlightDecider::$trace[] = sprintf('  wing %d at %d,%d score %.1f', $id, $entry['place']['position']->q, $entry['place']['position']->r, $entry['score']);
        }
    }
}

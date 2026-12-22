<?php declare(strict_types=1);
/**
 * CPU opponent - W11 (TACTICAL_AI_PLAN.md 10.10, "W11 as built"): what a BOOST is worth, for PowerDecider, in Initial Orders.
 *
 * WEAPONS THAT BOOST FOR THEIR SHOT (the user, 2026-11-28: "the Brakiri (and some other factions I think) weapons that can be boosted for
 * extra damage or pulses e.g Gravitic Bolt and Gravitic Pulsar. Can the Hard CPU consider boosting these when it has spare power (by
 * deactivating out of arc weapons for example) and thinks it'll have a good shot on that turn" - "All of them"): AIConfig::BOOST_WEAPONS.
 * Each is priced at every level on a COPY boosted that far (AIView::boosted - the engine's own setSystemDataWindow: the Bolt's 9 / 12 / 15,
 * the Pulsar's D2 / D3+1 / D3+2 pulses, the Cutter's 3d10+10 rake 8, the Agitator's extra d10s, a Repeater's extra shots - AIView::chainShots)
 * at its best enemy, the two closing at the speeds they have now, with half the ship's EW locked on (EW is decided after power - its share
 * AIConfig::BOOST_OEW_SHARE), and an enemy out of the gun's arc as the ship stands counted at AIConfig::BOOST_TURN_SHARE (Movement may turn
 * the ship to it). A gun is only boosted for a GOOD shot: its plain shot at that enemy at least FireDecider's floor for it.
 * THE COOLDOWN (the user's ruling "Lost shots priced"): a level is bought only when the boosted shot now beats the plain shot now PLUS the
 * shots the cooldown loses - each turn of it the plain shot again, at FIRE_HOLD_CONFIDENCE a turn ahead (a loading gun loses its share of a
 * shot) - and a Bolt's or Pulsar's full boost's forced critical roll at AIConfig::BOOST_CRIT_COST of a shot. Nothing is lost when the shot is
 * the gun's last (FireDecider::lastShots: the ship leaving, doomed, or the gun's section). So a Bolt boosts into heavy armour (12 - 6 is twice
 * 9 - 6), at a ship about to be lost, or never; the Agitator (no cooldown) whenever its shot is good and the power is there.
 * THE EM-WAVE DISRUPTOR does no damage; since N7 its dropout is valued (AIView::DROPOUT), so FireDecider fires it at flights. A boost gives it a
 * gun, which intercepts on its own (InterceptModel), and the boost is still priced as INTERCEPTION only: a gun a level while the enemy could put
 * more interceptable shots on the ship than it has intercepting guns, worth its rating off the largest shot left uncovered (the Interceptor
 * ruling's measure). The extra gun's offensive shot at a flight is not counted.
 *
 * THE SPARK FIELD (the user, 2026-11-28: "All should consider boosting for this unique system. Generally the damage to allies for Ipsha is
 * minimal due to their EM Hardened characteristic. However, not boosting/or deactivating the Spark Field until the enemy is likely to be in
 * range is typical"): every unit but its own ship within its radius of the ship's end hex takes d6+1 less a point a level (armour ignored,
 * structure never harmed), the radius 2 + 2 a level; one field a unit, the least boosted first (SparkFieldHandler). Priced on the board
 * Initial Orders guesses everywhere (sparkBoard): the ship flying straight on, every other unit spread round its straight-on guess as
 * AoEDecider spreads it (AOE_SPREAD), an enemy flight that could reach the ship also AIConfig::SPARK_STRIKE_ODDS to end within a hex of it;
 * what lands on the enemy less what lands on friends, in value (AoEDecider's measure, a ship's hits at AIConfig::SPARK_SHIP_SHARE).
 */
class BoostDecider
{
    /* A Gravitic Bolt's / Graviton Pulsar's / Gravitic Cutter's getNormalLoad is its loading time PLUS its boost levels (an old rule of
       longer recharges, a cooldown since 2020 - "NO +1 turn"): it charges nothing past its loading time. */
    public static function loadQuirk(Weapon $weapon): bool
    {
        if (!isset(AIConfig::BOOST_WEAPONS[get_class($weapon)])) return false;
        return (int)$weapon->getNormalLoad() === (int)$weapon->getLoadingTime() + (int)$weapon->maxBoostLevel;
    }

    // ------------------------------------------------------------------ the weapons (Hard - PowerDecider::boost)

    /* $ship's weapons worth boosting this turn: a list of array('weapon', 'levels', 'gain', 'price', 'gains' => level => gain above 0, 'unit'
       => the price of a level) - 'levels' / 'gain' / 'price' the weapon's best level (expected damage, net of what the cooldown loses), the
       best gain for its power first; PowerDecider::boost buys the best level it can pay for. $enemies: the visible enemy units. */
    public static function weaponOptions(AIView $view, BaseShip $ship, array $enemies): array
    {
        $turn = $view->turn;
        $lock = (int)floor(EWDecider::points($ship, $turn) * AIConfig::BOOST_OEW_SHARE);
        $last = null;
        $incoming = null;
        $options = array();
        foreach ($ship->systems as $weapon) {
            if (!($weapon instanceof Weapon) || !isset(AIConfig::BOOST_WEAPONS[get_class($weapon)])) continue;
            $limit = self::limit($view, $weapon, $turn);
            if ($limit < 1) continue;
            $price = PowerDecider::boostPrice($weapon, 0);
            if ($price === null) continue;

            if (AIConfig::BOOST_WEAPONS[get_class($weapon)] === 'guns') {
                if ($incoming === null) $incoming = self::incoming($view, $ship, $enemies);
                $option = self::interceptOption($ship, $weapon, $limit, $incoming, $turn);
                if ($option !== null) $options[] = $option + array('price' => $price * $option['levels'], 'unit' => $price);
                continue;
            }

            $values = self::shotValues($view, $ship, $weapon, $enemies, $limit, $lock);
            if ($values === null || $values[0] <= 0) continue;
            if ($last === null) $last = FireDecider::lastShots($view, $ship);
            $lastShot = $last['leaving'] || $last['doomed'] || !empty($last['sections'][(int)$weapon->location]);

            $best = null;
            $gains = array();
            for ($level = 1; $level <= $limit; $level++) {
                $lost = $lastShot ? 0 : self::lostShots($weapon, $level, $values[0]);
                $crit = self::forcedCritical($weapon, $level) ? AIConfig::BOOST_CRIT_COST * $values[0] : 0;
                $gain = $values[$level] - $values[0] - $lost - $crit;
                if ($gain <= 0) continue;
                $gains[$level] = $gain;
                if ($best === null || $gain > $best['gain']) $best = array('weapon' => $weapon, 'levels' => $level, 'gain' => $gain, 'price' => $price * $level);
            }
            if ($best !== null) $options[] = $best + array('gains' => $gains, 'unit' => $price);
        }
        usort($options, function ($a, $b) {
            $x = $a['gain'] / max(1, $a['price']);
            $y = $b['gain'] / max(1, $b['price']);
            if ($x != $y) return ($x > $y) ? -1 : 1;
            return (int)$a['weapon']->id - (int)$b['weapon']->id;
        });
        return $options;
    }

    /* The most levels the page's plus button lets $weapon take this turn, 0 where it takes none: boostable, switched on (canBoost - a
       cooldown forces it off), LOADED (the page's initBoostableInfo takes the boost of an unloaded gun back off), no order and no boost or
       overload of its own yet, not locked; up to its maxBoostLevel where the class has a limit (hasMaxBoost - the Bolt, Pulsar, Cutter,
       Agitator), else AIConfig::BOOST_OPEN_LIMIT (the Repeaters and the EM-Wave Disruptor have none). */
    private static function limit(AIView $view, Weapon $weapon, ?int $turn): int
    {
        if ($weapon->isDestroyed() || empty($weapon->boostable) || PowerDecider::isOff($weapon, $turn) || !$view->loaded($weapon)) return 0;
        foreach ($weapon->power as $power) {
            if ((int)$power->turn === (int)$turn && ((int)$power->type === 2 || (int)$power->type === 3)) return 0;
        }
        foreach ($weapon->fireOrders as $fire) {
            if ((int)$fire->turn === (int)$turn) return 0;
        }
        $sent = $weapon->stripForJson();
        if (!empty($sent->powerLocked)) return 0;
        if ($weapon instanceof ParticleRepeater || $weapon instanceof RepeaterGun || $weapon instanceof EMWaveDisruptor) return AIConfig::BOOST_OPEN_LIMIT;
        return max(0, isset($sent->maxBoostLevel) ? (int)$sent->maxBoostLevel : (int)$weapon->maxBoostLevel);
    }

    /* What $weapon's shot should do at each boost level 0..$limit (level => expected damage), at the best of $enemies for that level - or
       null when no enemy gives it a GOOD plain shot (FireDecider::minimumChance). Each enemy is asked with both closing at the speeds they
       have now (PowerDecider::nearer), $lock points of the ship's OEW on it, and a target out of arc as the ship stands at
       AIConfig::BOOST_TURN_SHARE. */
    private static function shotValues(AIView $view, BaseShip $ship, Weapon $weapon, array $enemies, int $limit, int $lock): int|float|array|null
    {
        $turn = $view->turn;
        $floor = FireDecider::minimumChance($weapon);
        $values = null;
        foreach ($enemies as $enemy) {
            $steps = PowerDecider::speedNow($ship) + PowerDecider::speedNow($enemy);
            //the arc as the units stand - before nearer(), which can walk the two into one hex, where every bearing reads dead ahead
            $share = $view->onArc($ship, $weapon, $enemy) ? 1 : AIConfig::BOOST_TURN_SHARE;
            $row = PowerDecider::nearer($ship, $enemy, $steps, $turn, function () use ($view, $ship, $enemy, $weapon, $limit, $lock, $turn, $floor, $share) {
                $kept = $ship->EW;
                //(no OEW on a flight: Normal and Hard put none on fighters - the 5826 ruling, CCEW covers them)
                if ($lock > 0 && !($enemy instanceof FighterFlight)) $ship->EW[] = new EWentry(-1, $ship->id, $turn, 'OEW', $lock, $enemy->id);
                try {
                    $plain = $view->boosted($weapon, 0);
                    if ($view->chanceOf($ship, $plain, $enemy, false) < $floor) return null;
                    $row = array();
                    for ($level = 0; $level <= $limit; $level++) $row[$level] = $share * $view->estimate($ship, $view->boosted($weapon, $level), $enemy, false);
                    return $row;
                } finally {
                    $ship->EW = $kept;
                }
            });
            if ($row === null) continue;
            if ($values === null) $values = $row;
            else foreach ($row as $level => $value) $values[$level] = max($values[$level], $value);
        }
        return $values;
    }

    /* The turns a boost of $levels keeps $weapon off after it fires (its own applyCooldown): a Bolt's / Pulsar's / Makar Plasma Charge's a
       turn a level (ForcedOfflineForTurns to turn + levels), a Cutter's one, a Particle Repeater's a turn for each pair of shots past two
       (rounded up), a Repeater Gun's a turn an extra shot; the Fusion Agitator and the EM-Wave Disruptor none. */
    public static function cooldown(Weapon $weapon, int $levels): int
    {
        if ($levels <= 0) return 0;
        $class = get_class($weapon);
        if ($class === 'GraviticBolt' || $class === 'GravitonPulsar' || $class === 'RepeaterGun' || $class === 'NexusPlasmaCharge') return (int)$levels;
        if ($class === 'GraviticCutter') return 1;
        if ($class === 'ParticleRepeater') return (int)ceil(($levels - 1) / 2);
        return 0;
    }

    //A Bolt or Pulsar boosted to its full maxBoostLevel rolls a critical when it fires (GraviticBolt forceCriticalRoll, GravitonPulsar testCritical).
    private static function forcedCritical(Weapon $weapon, int $levels): bool
    {
        $class = get_class($weapon);
        return ($class === 'GraviticBolt' || $class === 'GravitonPulsar') && (int)$levels >= (int)$weapon->maxBoostLevel;
    }

    //What the cooldown of a boost of $levels costs: the plain shot $plain each turn it is off, FIRE_HOLD_CONFIDENCE a turn ahead, a loading gun's share of it.
    private static function lostShots(Weapon $weapon, int $levels, int|float $plain): int|float
    {
        $lost = 0;
        $weight = 1;
        for ($t = 1; $t <= self::cooldown($weapon, $levels); $t++) {
            $weight *= AIConfig::FIRE_HOLD_CONFIDENCE;
            $lost += $weight * $plain / max(1, (int)$weapon->getLoadingTime());
        }
        return $lost;
    }

    /* The enemy's interceptable shots that could reach $ship this turn, each its expected damage, largest first: every loaded plain gun
       that can be intercepted (FireDecider::interceptable), a gun at a time, the two closing at the speeds they have now. */
    private static function incoming(AIView $view, $ship, array $enemies): array
    {
        $turn = $view->turn;
        $shots = array();
        foreach ($enemies as $enemy) {
            $steps = PowerDecider::speedNow($ship) + PowerDecider::speedNow($enemy);
            $found = PowerDecider::nearer($ship, $enemy, $steps, $turn, function () use ($view, $ship, $enemy) {
                $list = array();
                foreach ($view->mounts($enemy) as $mount) {
                    $gun = $mount['weapon'];
                    if (!$view->plainGun($gun, $mount['fighter']) || !$view->loaded($gun) || !FireDecider::interceptable($gun)) continue;
                    $damage = $view->estimate($enemy, $gun, $ship, false);
                    if ($damage <= 0) continue;
                    $guns = max(1, (int)$gun->guns);
                    for ($g = 0; $g < $guns; $g++) $list[] = $damage / $guns;
                }
                return $list;
            });
            $shots = array_merge($shots, $found);
        }
        rsort($shots);
        return $shots;
    }

    //The EM-Wave Disruptor's option: a level a shot past the ship's intercepting guns, worth its rating off each such shot (see the head).
    private static function interceptOption(BaseShip $ship, Weapon $weapon, int $limit, array $incoming, ?int $turn): ?array
    {
        $capacity = 0;
        foreach ($ship->systems as $system) {
            if (!($system instanceof Weapon) || $system->ballistic || $system->isDestroyed() || PowerDecider::isOff($system, $turn)) continue;
            if ((int)$system->intercept <= 0 || $system->loadingtime > $system->turnsloaded) continue;
            $capacity += max(1, (int)$system->guns);
        }
        $rating = max(0, (int)$weapon->intercept) * 5 / 100;
        $levels = 0;
        $gain = 0;
        $gains = array();
        for ($k = $capacity; $k < count($incoming) && $levels < $limit; $k++) {
            $levels++;
            $gain += $rating * $incoming[$k];
            if ($gain > 0) $gains[$levels] = $gain;
        }
        return ($levels > 0 && $gain > 0) ? array('weapon' => $weapon, 'levels' => $levels, 'gain' => $gain, 'gains' => $gains) : null;
    }

    /* The live weapon as the server will load it boosted (W11): the figures its setSystemDataWindow sets, copied from its boosted copy - so
       what is decided next this phase (EW) sees the boosted gun. Public properties only. */
    public static function refresh(AIView $view, Weapon $weapon): void
    {
        $copy = $view->boosted($weapon, AIView::boostLevel($weapon, $view->turn));
        $public = get_object_vars($weapon);
        foreach (array('minDamage', 'maxDamage', 'minDamageArray', 'maxDamageArray', 'curDamage', 'maxpulses', 'defaultShots', 'guns', 'raking', 'range', 'intercept') as $name) {
            if (array_key_exists($name, $public)) $weapon->$name = $copy->$name;
        }
    }

    // ------------------------------------------------------------------ the Plasma Batteries (Hard - PowerDecider::boost)

    //What $ship's Plasma Batteries hold, as the page reads them (shipManager.systems.getOutput of each that stands).
    public static function batteryCharge(BaseShip $ship): int
    {
        $charge = 0;
        foreach ($ship->systems as $system) {
            if ($system instanceof PlasmaBattery && !$system->isDestroyed()) $charge += max(0, (int)$system->getOutput());
        }
        return $charge;
    }

    /* The charge a boost must leave in $ship's batteries (the user, 2026-11-28: "Keep what webs need"): a point for each Plasma Web of the
       ship that could fire Anti-Fighter this turn - whole, switched on, loaded, and an enemy flight that could come within its Anti-Fighter
       range (AIView::webRange, mode 2), both moving as far as they can - no more than the batteries hold. 0 on a ship without a battery. */
    public static function webReserve(AIView $view, BaseShip $ship, array $enemies): int
    {
        $charge = self::batteryCharge($ship);
        if ($charge <= 0) return 0;
        $turn = $view->turn;
        $webs = 0;
        foreach ($ship->systems as $web) {
            if (!($web instanceof PakmaraPlasmaWeb) || $web->isDestroyed() || PowerDecider::isOff($web, $turn) || !$view->loaded($web)) continue;
            $range = AIView::webRange($web, 2, $turn);
            foreach ($enemies as $enemy) {
                if (!($enemy instanceof FighterFlight)) continue;
                $reach = PowerDecider::maxMove($ship) + PowerDecider::maxMove($enemy) + $range;
                if ($ship->getHexPos()->distanceTo($enemy->getHexPos()) <= $reach) {
                    $webs++;
                    break;
                }
            }
        }
        return min($charge, $webs);
    }

    /* power.js checkBoostValid, for a level of $scanner to be clicked when $levels are already bought and the ship's balance stands at
       $surplus: on a Pak'ma'ra ship with charge in its batteries the reactor's surplus WITHOUT that charge must pay the scanner's rating
       (as boosted so far) plus one - "Power from Plasma Batteries cannot be used to boost sensors". */
    public static function scannerBoostValid(BaseShip $ship, ShipSystem $scanner, ?int $turn, int $levels, int|float $surplus): bool
    {
        if ($ship->faction !== "Pak'ma'ra Confederacy") return true;
        $battery = self::batteryCharge($ship);
        if ($battery <= 0) return true;
        $sent = $scanner->stripForJson();
        $strength = $scanner->isDestroyed() || PowerDecider::isOff($scanner, $turn) ? 0
            : max(0, (int)(isset($sent->output) ? $sent->output : $scanner->output) + (int)(isset($sent->outputMod) ? $sent->outputMod : $scanner->outputMod) + (int)$levels);
        if (isset($sent->edfDrain)) $strength = max(0, $strength - (int)$sent->edfDrain);
        return $surplus - $battery >= $strength + 1;
    }

    // ------------------------------------------------------------------ the Spark Field (every level - PowerDecider::sparkFields)

    //$ship's Spark Fields a decision is made for: whole and not forced off by the game (the deficit's own "off" rows do not count).
    public static function sparkFields(BaseShip $ship, ?int $turn): array
    {
        $list = array();
        foreach ($ship->systems as $system) {
            if ($system instanceof SparkField && !$system->isDestroyed() && !PowerDecider::forcedOff($system, $turn)) $list[] = $system;
        }
        return $list;
    }

    //The most levels the page's plus button lets $field take (0 for a field that cannot be boosted - a mine's - or is not loaded).
    public static function sparkLimit(AIView $view, SparkField $field): int
    {
        $sent = $field->stripForJson();
        if (empty($sent->boostable) && empty($field->boostable)) return 0;
        if (!$view->loaded($field)) return 0;
        return max(0, isset($sent->maxBoostLevel) ? (int)$sent->maxBoostLevel : (int)$field->maxBoostLevel);
    }

    /* The board a Spark Field of $ship meets this turn (see the head): array('centre' => the ship's straight-on end, 'units' => list of
       array('unit', 'enemy' => bool, 'ends' => list of array(hex, odds), 'strike' => odds of ending within a hex of the ship)). Every unit
       on the board that a field touches (not terrain, not a mine, not the ship itself), the bot's and its allies' too. */
    public static function sparkBoard(AIView $view, BaseShip $ship): array
    {
        $turn = $view->turn;
        $guess = function ($unit) use ($turn) {
            $row = AIView::straightOn($unit, $turn);
            return ($row !== null) ? $row->position : $unit->getHexPos();
        };
        $centre = $guess($ship);
        $enemyIds = array();
        foreach ($view->enemies() as $enemy) $enemyIds[(int)$enemy->id] = true;
        $units = array();
        foreach ($view->gamedata->ships as $unit) {
            if ($unit === $ship || (int)$unit->id === (int)$ship->id || !empty($unit->mine) || $unit instanceof Mine || !$view->onBoard($unit)) continue;
            $enemy = isset($enemyIds[(int)$unit->id]);
            if (!$enemy && $unit->team != $ship->team) continue; //a hostile unit the bot cannot see
            $at = $guess($unit);
            $spread = AIConfig::AOE_SPREAD[($unit instanceof FighterFlight) ? 'flight' : 'ship'];
            $ends = array();
            foreach (self::within($at, 2) as $hex) {
                $ring = $at->distanceTo($hex);
                $ends[] = array($hex, $spread[$ring] / (($ring == 0) ? 1 : 6 * $ring));
            }
            $strike = 0;
            if ($enemy && $unit instanceof FighterFlight && $unit->getHexPos()->distanceTo($centre) <= PowerDecider::maxMove($unit)) $strike = AIConfig::SPARK_STRIKE_ODDS;
            $units[] = array('unit' => $unit, 'enemy' => $enemy, 'ends' => $ends, 'strike' => $strike, 'harm' => array());
        }
        return array('centre' => $centre, 'units' => $units);
    }

    //The odds that board unit $u ends within $radius of the field's centre.
    private static function oddsWithin(array $board, array $u, int $radius): int|float
    {
        if ($radius < 0) return 0;
        $odds = 0;
        foreach ($u['ends'] as $end) {
            if ($end[0]->distanceTo($board['centre']) <= $radius) $odds += $end[1];
        }
        return ($radius >= 1) ? max($odds, $u['strike']) : $odds;
    }

    /* What $field boosted $level should land, net (enemies less friends), in value - over what the fields already planned cover ($claimed:
       unit id => the radius covered). $boxes (by reference): the same in boxes, enemies only - sparkReach's measure. */
    public static function sparkValue(AIView $view, array &$board, SparkField $field, int $level, array $claimed, &$boxes = null): int|float
    {
        $radius = (int)$field->baseOutput + 2 * (int)$level;
        $value = 0;
        $boxes = 0;
        foreach ($board['units'] as $k => $u) {
            $id = (int)$u['unit']->id;
            $covered = isset($claimed[$id]) ? self::oddsWithin($board, $u, $claimed[$id]) : 0;
            $odds = self::oddsWithin($board, $u, $radius) - $covered;
            if ($odds <= 0) continue;
            if (!isset($board['units'][$k]['harm'][$level])) $board['units'][$k]['harm'][$level] = self::sparkHarm($view, $u['unit'], $field, $level);
            list($boxHarm, $worthHarm) = $board['units'][$k]['harm'][$level];
            if ($u['enemy']) {
                $value += $odds * $worthHarm;
                $boxes += $odds * $boxHarm;
            } else {
                $value -= $odds * $worthHarm;
            }
        }
        return $value;
    }

    /* What a Spark Field boosted $level does to $unit: array(boxes, value) - d6+1 (+ the field's damageMod) less a point a level, never
       below 0 (SparkField::getDamage), armour ignored (an advanced-armoured craft keeps half of it - getSystemArmourBase); a flight takes it
       on every craft (each no more than the craft has left), a ship once, at AIConfig::SPARK_SHIP_SHARE (structure is never harmed). Value
       = boxes x the unit's worth a box (AoEDecider::harm's measure). */
    private static function sparkHarm(AIView $view, BaseShip $unit, SparkField $field, int $level): array
    {
        $health = $view->healthLeft($unit);
        if ($health <= 0) return array(0, 0);
        $worth = $view->value($unit) / $health;
        $mod = (int)(new ReflectionProperty($field, 'damageMod'))->getValue($field);
        $faces = array();
        for ($k = 1; $k <= 6; $k++) $faces[] = max(0, $k + 1 + $mod - (int)$level);

        $boxes = 0;
        if ($unit instanceof FighterFlight) {
            foreach ($unit->systems as $craft) {
                if (!($craft instanceof Fighter) || $craft->isDestroyed()) continue;
                $armour = 0;
                if (!empty($craft->advancedArmor)) {
                    $sum = is_array($craft->armour) ? array_sum($craft->armour) / max(1, count($craft->armour)) : (int)$craft->armour;
                    $armour = floor($sum / 2);
                }
                $left = $craft->getRemainingHealth();
                foreach ($faces as $damage) $boxes += min(max(0, $damage - $armour), $left) / 6;
            }
        } else {
            foreach ($faces as $damage) $boxes += min($damage, $health) / 6;
            $boxes *= AIConfig::SPARK_SHIP_SHARE;
        }
        $boxes = min($boxes, $health);
        return array($boxes, $boxes * $worth);
    }

    /* replan(): what each of $ship's Spark Fields should do this turn UNBOOSTED, in boxes on the enemy (field id => boxes) - 0 when no enemy
       is likely in its radius. The deficit's order (PowerDecider::sheddable) reads it as it reads a gun's damage. */
    public static function sparkReach(AIView $view, BaseShip $ship): array
    {
        $fields = self::sparkFields($ship, $view->turn);
        if (count($fields) == 0) return array();
        $board = self::sparkBoard($view, $ship);
        $out = array();
        foreach ($fields as $field) {
            $boxes = 0;
            self::sparkValue($view, $board, $field, 0, array(), $boxes);
            $out[(int)$field->id] = $boxes;
        }
        return $out;
    }

    //The radius $field reaches at $level (SparkField::getAoE).
    public static function sparkRadius(SparkField $field, int $level): int
    {
        return (int)$field->baseOutput + 2 * (int)$level;
    }

    //Every hex within $radius of $centre (AoEDecider's ring walk).
    private static function within(OffsetCoordinate $centre, int $radius): array
    {
        $hexes = array($centre->q . ',' . $centre->r => $centre);
        $frontier = array($centre);
        for ($ring = 1; $ring <= $radius; $ring++) {
            $next = array();
            foreach ($frontier as $hex) {
                for ($direction = 0; $direction < 6; $direction++) {
                    $step = $hex->moveToDirection($direction);
                    $key = $step->q . ',' . $step->r;
                    if (isset($hexes[$key])) continue;
                    $hexes[$key] = $step;
                    $next[] = $step;
                }
            }
            $frontier = $next;
        }
        return array_values($hexes);
    }
}

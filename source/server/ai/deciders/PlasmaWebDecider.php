<?php declare(strict_types=1);
/**
 * CPU opponent - the PLASMA WEB (the Pak'ma'ra's), in the Fire phase (W7 - TACTICAL_AI_PLAN.md 10.10, "W7 as built").
 *
 * A web fires at a HEX, in one of two modes (PakmaraPlasmaWeb):
 *   1 DEFENSIVE (range 100, no power): every shot fired from that hex at the web's OWN ship this turn - direct fire from a unit standing
 *     there, a ballistic launched from it - is -10 to hit, and -2 damage when it is a Laser, Antimatter or Particle weapon
 *     (getDefensiveHitChangeMod / getDefensiveDamageMod: a DefensiveSystem of the web's ship, read for shots at that ship only, from
 *     inside the web's arc). Two webs of one ship at one hex add nothing - the ship's "Shield" bucket keeps the strongest
 *     (BaseShip::getHitChanceMod) - but two ships may each web one hex: each protects only itself.
 *   2 ANTI-FIGHTER (range 3): d6+2 plasma to every craft of every flight in the hex, the bot's own included, a flight hit once a turn by
 *     any web's direct shot (PakmaraPlasmaWeb::$alreadyEngagedDirect); the cloud stays into next turn's Movement and burns flights that
 *     move into it (not counted). It needs a point of power: a boost, or a Plasma Battery's charge (the page's commit gate:
 *     shipManager.power.getPlasmaBatteryShipsNegativePower - the unboosted Anti-Fighter orders no more than the batteries hold).
 *
 * The user's rulings (2026-11-28): a Defensive web goes where it cuts the most expected enemy fire at its ship - priced by the ENGINE with
 * the web's order standing on it (AIView::estimate - the real hit formula and the damage step's getDamageMod; the enemy's ballistics
 * by AIView::launched) - an enemy's fire counted in full at a ship it holds an OEW lock on, else shared over the bot's units its guns can
 * reach; only ever ONE Defensive web per hex per ship; Anti-Fighter only when it is worth more than the best Defensive hex left; the
 * batteries charged as the page charges them (PowerDecider::batteries) and no web boosted; every level alike.
 *
 * THE MEASURE is value, as FireDecider counts it: damage saved on the web's ship (or done to a flight) x its worth a box (value / what
 * is left of it). Greedy over every web's options: the best (web, hex, mode) left, then the next - a web one order, a ship's hex one
 * Defensive web, a flight one Anti-Fighter web, a ship's Anti-Fighter webs within its batteries' charge. A web with nothing worth
 * doing is not fired (it cannot intercept - its rating is 0 - so it is not held for that either).
 *
 * LEGALITY IS THE PAGE'S (weaponManager.targetHex): AIView::webShot is the port; tests/ai/fireOracle.js clicks every hex and the plan
 * through it, and the battery gate after (replayWebs).
 */
class PlasmaWebDecider
{
    //What the last plan did, for tac_ai_log.
    public static $last = array('defensive' => 0, 'antifighter' => 0);

    /* The plan: a list of array('unit', 'weapon', 'hex', 'mode', 'shot' (AIView::webShot's answer), 'value', 'kind' => 'defensive' |
       'antifighter'). $view: the Fire phase. */
    public static function plan(AIView $view): array
    {
        self::$last = array('defensive' => 0, 'antifighter' => 0);
        if ($view->ballistics || (int)$view->gamedata->phase !== 3) return array();

        $webs = array();
        foreach ($view->myUnits() as $unit) {
            if ($unit instanceof FighterFlight) continue;
            foreach ($view->mounts($unit) as $mount) {
                if ($mount['fighter'] === null && $mount['weapon'] instanceof PakmaraPlasmaWeb) $webs[] = array('unit' => $unit, 'weapon' => $mount['weapon'], 'mode' => (int)$mount['weapon']->firingMode);
            }
        }
        if (count($webs) == 0) return array();
        $enemies = $view->enemies();

        $cache = array('fire' => array(), 'reach' => array(), 'saved' => array());
        $options = array();
        $charge = array(); //ship id => the battery points left for unboosted Anti-Fighter webs
        foreach ($webs as $index => $web) {
            $ship = $web['unit'];
            $id = (int)$ship->id;
            if (!isset($charge[$id])) $charge[$id] = self::charge($ship);

            //Defensive: every hex an enemy fires at this ship from - where it stands, or where a ballistic at it was launched
            foreach (self::sources($view, $ship, $enemies) as $key => $source) {
                $shot = $view->webShot($ship, $web['weapon'], $source['hex'], 1);
                if ($shot === null) continue;
                $value = self::saved($view, $ship, $web['weapon'], $source, $cache) * self::worth($view, $ship);
                if ($value > 0) $options[] = array('web' => $index, 'kind' => 'defensive', 'key' => $key, 'hex' => $source['hex'], 'shot' => $shot, 'value' => $value);
            }

            //Anti-Fighter: every hex within its range an enemy flight is in, with no flight of the bot's side there
            if (self::boosted($web['weapon'], $view->turn) || $charge[$id] > 0) {
                foreach (self::flightHexes($view, $enemies) as $key => $hex) {
                    $shot = $view->webShot($ship, $web['weapon'], $hex, 2);
                    if ($shot === null) continue;
                    $options[] = array('web' => $index, 'kind' => 'antifighter', 'key' => $key, 'hex' => $hex, 'shot' => $shot, 'value' => null);
                }
            }
        }

        $plan = array();
        $usedWeb = array();
        $usedHex = array();      //"ship id:hex key" => true - one Defensive web a hex a ship
        $burnt = array();        //flight id => true - a flight is hit by one Anti-Fighter web a turn
        while (true) {
            $best = null;
            foreach ($options as $n => $option) {
                $web = $webs[$option['web']];
                $id = (int)$web['unit']->id;
                if (isset($usedWeb[$option['web']])) continue;
                if ($option['kind'] === 'defensive') {
                    if (isset($usedHex[$id . ':' . $option['key']])) continue;
                    $value = $option['value'];
                } else {
                    if (!self::boosted($web['weapon'], $view->turn) && $charge[$id] <= 0) continue;
                    $value = self::burns($view, $web['unit'], $web['weapon'], $option['hex'], $burnt, $enemies);
                }
                if ($value <= 0 || ($best !== null && $value <= $best['value'])) continue;
                $best = array('n' => $n, 'value' => $value);
            }
            if ($best === null) break;

            $option = $options[$best['n']];
            $web = $webs[$option['web']];
            $id = (int)$web['unit']->id;
            $usedWeb[$option['web']] = true;
            if ($option['kind'] === 'defensive') {
                $usedHex[$id . ':' . $option['key']] = true;
                self::$last['defensive']++;
            } else {
                if (!self::boosted($web['weapon'], $view->turn)) $charge[$id]--;
                foreach (self::flightsAt($enemies, $option['hex']) as $flight) $burnt[(int)$flight->id] = true;
                self::$last['antifighter']++;
            }
            $plan[] = array('unit' => $web['unit'], 'weapon' => $web['weapon'], 'hex' => $option['hex'], 'mode' => (int)$option['shot']['mode'],
                'shot' => $option['shot'], 'value' => $best['value'], 'kind' => $option['kind']);
        }

        //each web in the mode its order is in; the others as they were (webShot leaves a web in the mode it asked)
        $planned = array();
        foreach ($plan as $row) $planned[spl_object_id($row['weapon'])] = $row['mode'];
        foreach ($webs as $web) {
            $mode = $planned[spl_object_id($web['weapon'])] ?? $web['mode'];
            if ((int)$web['weapon']->firingMode !== $mode) $web['weapon']->changeFiringMode($mode);
        }
        return $plan;
    }

    /* Where the enemy's fire at $ship comes from this turn: hex key => array('hex', 'units' => the enemy units standing there,
       'launches' => array(shooter, weapon, order) - the enemy's ballistics at $ship launched from it). */
    public static function sources(AIView $view, BaseShip $ship, array $enemies): array
    {
        $sources = array();
        $at = function (OffsetCoordinate $hex) use (&$sources) {
            $key = $hex->q . ',' . $hex->r;
            if (!isset($sources[$key])) $sources[$key] = array('hex' => new OffsetCoordinate($hex->q, $hex->r), 'units' => array(), 'launches' => array());
            return $key;
        };
        foreach ($enemies as $enemy) {
            if (!empty($enemy->mine) || $enemy->isTerrain()) continue;
            $sources[$at($enemy->getHexPos())]['units'][] = $enemy;
        }
        foreach ($view->gamedata->ships as $shooter) {
            if ($shooter->team == $ship->team) continue;
            foreach ($shooter->getAllFireOrders($view->turn) as $fire) {
                if ($fire->type !== 'ballistic' || (int)$fire->targetid !== (int)$ship->id) continue;
                $weapon = $shooter->getSystemById($fire->weaponid);
                if (!($weapon instanceof Weapon)) continue;
                try {
                    $from = $weapon->getFiringHex($view->gamedata, $fire);
                } catch (Throwable $e) {
                    continue;
                }
                if (!($from instanceof OffsetCoordinate)) continue;
                $sources[$at($from)]['launches'][] = array($shooter, $weapon, $fire);
            }
        }
        return $sources;
    }

    /* The damage a Defensive web's order at the source's hex saves $ship this turn: each enemy gun there that can reach it (loaded - a
       gun on its way back from a shot fires nothing), priced by the engine without the order and with it, by the share of the gun's fire
       expected at $ship (share()); and each ballistic at $ship launched from the hex, in full. Remembered per ship, web arc and hex. */
    public static function saved(AIView $view, BaseShip $ship, Weapon $web, array $source, array &$cache): int|float
    {
        $key = (int)$ship->id . '|' . AIView::arcKey($web) . '|' . $source['hex']->q . ',' . $source['hex']->r;
        if (isset($cache['saved'][$key])) return $cache['saved'][$key];

        $guns = array();
        foreach ($source['units'] as $enemy) {
            foreach ($view->mounts($enemy) as $mount) {
                $gun = $mount['weapon'];
                if (!$view->plainGun($gun, $mount['fighter']) || !$view->loaded($gun)) continue;
                $fireKey = (int)$enemy->id . ':' . (int)$gun->id . ':' . (int)$ship->id;
                if (!isset($cache['fire'][$fireKey])) $cache['fire'][$fireKey] = $view->estimate($enemy, $gun, $ship, true);
                if ($cache['fire'][$fireKey] <= 0) continue;
                $guns[] = array($enemy, $gun, $cache['fire'][$fireKey], self::share($view, $enemy, $gun, $ship, $cache));
            }
        }
        $launches = array();
        foreach ($source['launches'] as $launch) {
            $without = self::launchDamage($view, $launch);
            if ($without > 0) $launches[] = array($launch, $without);
        }

        $saved = 0;
        if (count($guns) + count($launches) > 0) {
            $order = new FireOrder(-1, 'normal', $ship->id, -1, $web->id, -1, $view->turn, 1, 100, 0, 1, 0, 0, (int)$source['hex']->q, (int)$source['hex']->r, 'plasma');
            $web->fireOrders[] = $order;
            try {
                foreach ($guns as $g) {
                    list($enemy, $gun, $without, $share) = $g;
                    $saved += $share * max(0, $without - $view->estimate($enemy, $gun, $ship, true));
                }
                foreach ($launches as $l) $saved += max(0, $l[1] - self::launchDamage($view, $l[0]));
            } finally {
                $web->fireOrders = array_values(array_filter($web->fireOrders, function ($fire) use ($order) { return $fire !== $order; }));
            }
        }
        return $cache['saved'][$key] = $saved;
    }

    /* How much of $gun's fire is expected at $ship (the user's ruling): all of it when the gun's unit holds an OEW lock on $ship this turn
       (the enemy's EW of the turn is on every screen in the Fire phase); else an even share over the bot's units the gun can reach. */
    public static function share(AIView $view, BaseShip $enemy, Weapon $gun, BaseShip $ship, array &$cache): int|float
    {
        foreach ($enemy->EW as $entry) {
            if ((int)$entry->turn === (int)$view->turn && $entry->type === 'OEW' && (int)$entry->targetid === (int)$ship->id && (int)$entry->amount > 0) return 1.0;
        }
        $key = (int)$enemy->id . ':' . (int)$gun->id;
        if (!isset($cache['reach'][$key])) {
            $reach = 0;
            foreach ($view->myUnits() as $unit) {
                $fireKey = $key . ':' . (int)$unit->id;
                if (!isset($cache['fire'][$fireKey])) $cache['fire'][$fireKey] = $view->estimate($enemy, $gun, $unit, true);
                if ($cache['fire'][$fireKey] > 0) $reach++;
            }
            $cache['reach'][$key] = max(1, $reach);
        }
        return 1.0 / $cache['reach'][$key];
    }

    //An enemy ballistic at the ship: what it should do there (AIView::launched - the engine's formula from its launch hex), 0 when it cannot be priced.
    private static function launchDamage(AIView $view, array $launch): int|float|null
    {
        list($shooter, $weapon, $fire) = $launch;
        $mode = (int)$weapon->firingMode;
        try {
            if (TacGamedata::$officersPresent && $weapon->damageType === 'Piercing') return 0; //⚠️ AIView's header: pricing it may spend an Expert Gunner's bonus
            $target = $view->gamedata->getShipById($fire->targetid);
            $shot = $view->launched($shooter, $weapon, $target, (int)$fire->firingMode, max(1, (int)$fire->shots));
            return ($shot === null) ? 0 : (float)$shot['damage'];
        } catch (Throwable $e) {
            return 0;
        } finally {
            if ((int)$weapon->firingMode !== $mode) $weapon->changeFiringMode($mode);
        }
    return null; }

    //What one box of $unit is worth to the bot (FireDecider's measure, as AoEDecider::harm counts it).
    private static function worth(AIView $view, BaseShip $unit): int|float
    {
        return $view->value($unit) / max(1, $view->healthLeft($unit));
    }

    /* What an Anti-Fighter web at $hex should do: d6+2 to every live craft of every ENEMY flight there not burnt by another web this turn,
       each to what its armour (Weapon::getSystemArmourComplete - plasma takes the better half off) and its flight's shields leave of it,
       no more than the craft has left - as value. 0 when a flight of the bot's side is in the hex (the web burns every flight there). */
    public static function burns(AIView $view, BaseShip $ship, Weapon $web, OffsetCoordinate $hex, array $burnt, array $enemies): int|float
    {
        foreach ($view->gamedata->ships as $unit) {
            if (!($unit instanceof FighterFlight) || $unit->isDestroyed() || $unit->team != $ship->team) continue;
            if ($unit->getHexPos()->equals($hex)) return 0;
        }
        $value = 0;
        foreach (self::flightsAt($enemies, $hex) as $flight) {
            if (isset($burnt[(int)$flight->id])) continue;
            $order = new FireOrder(-1, 'normal', $ship->id, $flight->id, $web->id, -1, $view->turn, 2, 100, 0, 1, 0, 0, (int)$hex->q, (int)$hex->r, 'plasma');
            $shield = 0;
            try {
                $shield = (float)$flight->getDamageMod($ship, null, $view->turn, $web);
            } catch (Throwable $e) {
                $shield = 0;
            }
            $dealt = 0;
            foreach ($flight->systems as $craft) {
                if (!($craft instanceof Fighter) || $craft->isDestroyed()) continue;
                try {
                    $armour = (float)$web->getSystemArmourComplete($flight, $craft, $view->gamedata, $order);
                } catch (Throwable $e) {
                    $armour = (float)(is_array($craft->armour) ? max($craft->armour) : $craft->armour);
                }
                $left = $craft->getRemainingHealth();
                for ($roll = 1; $roll <= 6; $roll++) $dealt += min($left, max(0, $roll + 2 - $shield - $armour)) / 6;
            }
            $health = $view->healthLeft($flight);
            $value += min($dealt, $health) * $view->value($flight) / max(1, $health);
        }
        return $value;
    }

    //The enemy flights standing on $hex.
    private static function flightsAt(array $enemies, OffsetCoordinate $hex): array
    {
        $list = array();
        foreach ($enemies as $enemy) {
            if ($enemy instanceof FighterFlight && !$enemy->isDestroyed() && $enemy->getHexPos()->equals($hex)) $list[] = $enemy;
        }
        return $list;
    }

    //Every hex an enemy flight stands in: key => hex.
    private static function flightHexes(AIView $view, array $enemies): array
    {
        $hexes = array();
        foreach ($enemies as $enemy) {
            if (!($enemy instanceof FighterFlight) || $enemy->isDestroyed()) continue;
            $hex = $enemy->getHexPos();
            $hexes[$hex->q . ',' . $hex->r] = new OffsetCoordinate($hex->q, $hex->r);
        }
        return $hexes;
    }

    //The page's battery figure for $ship's Anti-Fighter webs: what its Plasma Batteries still stand hold (shipManager.systems.getOutput).
    public static function charge(BaseShip $ship): int
    {
        $charge = 0;
        foreach ($ship->systems as $system) {
            if ($system instanceof PlasmaBattery && !$system->isDestroyed()) $charge += (int)$system->getOutput();
        }
        return $charge;
    }

    //Is the web boosted this turn (an Anti-Fighter web that draws no battery: shipManager.power.getBoost)?
    public static function boosted(Weapon $web, ?int $turn): bool
    {
        foreach ($web->power as $power) {
            if ((int)$power->turn === (int)$turn && (int)$power->type === 2 && (int)$power->amount > 0) return true;
        }
        return false;
    }

    /* The plan as the entries' systems: unit id => weapon id => array('id', 'fireOrders') - an order a gun, as weaponManager.targetHex
       builds it ('normal', no unit, the hex in x / y). */
    public static function systems(array $plan, int|float|null $turn): array
    {
        $out = array();
        foreach ($plan as $p) {
            $order = AIOrderBuilder::fire($p['unit']->id, -1, $p['weapon']->id, $turn, $p['shot']['mode'], $p['shot']['shots'], $p['shot']['damageclass'], 'normal');
            $order['x'] = (int)$p['hex']->q;
            $order['y'] = (int)$p['hex']->r;
            $out[(int)$p['unit']->id][(int)$p['weapon']->id] = array('id' => (int)$p['weapon']->id, 'fireOrders' => array_fill(0, $p['shot']['orders'], $order));
        }
        return $out;
    }

    //One line for tac_ai_log, or '' when no web fired.
    public static function describe(): string
    {
        if (self::$last['defensive'] + self::$last['antifighter'] == 0) return '';
        return 'Plasma Webs: ' . self::$last['defensive'] . ' defensive, ' . self::$last['antifighter'] . ' anti-fighter';
    }
}

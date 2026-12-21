<?php
/**
 * CPU opponent - the CHAFF LAUNCHER (the Brixadii's NexusChaffLauncher), in the Fire phase (N4 - TACTICAL_AI_PLAN.md 10.10 NEXUS).
 *
 * A launcher fires at a HEX (one mode, range 100, no damage): every shot fired from that hex at the launcher's OWN ship this turn - direct
 * fire from a unit standing there, a ballistic launched from it - takes the launcher's interception (NexusChaffLauncher::calculateHitBase
 * adds its getInterceptionMod, rating 2 = 10 points, to the shot's totalIntercept, which Weapon::fire takes off the need). Lasers and other
 * uninterceptable shots too; never one that cannot be intercepted at all (doNotIntercept - a ram), never a unit with Advanced Sensors.
 * Left unfired it is an ordinary interceptor (intercept 2, canInterceptUninterceptable): automateIntercept puts it on ONE shot at its ship.
 *
 * So, as the Plasma Web's Defensive mode (PlasmaWebDecider - the pattern this follows, and whose share() it uses): a launcher goes where it
 * cuts the most expected enemy fire at its ship - each enemy gun at the hex priced by the engine (AIView::estimate, counted in full at a ship
 * its unit locks, else shared over the bot's units it reaches), the chaff's points taken off its chance (AIView::damageAfter - as the
 * engine takes totalIntercept off the need); each enemy ballistic at the ship launched from the hex (AIView::launched) the same way - and
 * only when that saves more than the one interception it would make unfired (held(): the single shot it would stop best). The rule's "not
 * cumulative: several Chaff Launchers on one hex apply only once" - one launcher a hex a ship (two ships may each chaff one hex: each
 * protects only itself). Greedy over every launcher's options by what firing gains over holding. Every level alike.
 *
 * ⚠️ Not counted (second order): a fired chaff also counts as an interceptor on the shot (numInterceptors), so a direct shot's later
 * interceptors lose 5 points each; held, the launcher may not be the shot's first interceptor (its own rating then degraded).
 *
 * LEGALITY IS THE PAGE'S (weaponManager.targetHex): AIView::chaffShot; tests/ai/fireOracle.js clicks every hex and the plan through it.
 */
class ChaffDecider
{
    //What the last plan did, for tac_ai_log.
    public static $last = array('fired' => 0, 'held' => 0);

    /* The plan: a list of array('unit', 'weapon', 'hex', 'mode', 'shot' (AIView::chaffShot's answer), 'value' (what firing saves, as
       value), 'held' (what holding it would save)). $view: the Fire phase. */
    public static function plan(AIView $view)
    {
        self::$last = array('fired' => 0, 'held' => 0);
        if ($view->ballistics || (int)$view->gamedata->phase !== 3) return array();

        $launchers = array();
        foreach ($view->myUnits() as $unit) {
            if ($unit instanceof FighterFlight) continue;
            foreach ($view->mounts($unit) as $mount) {
                if ($mount['fighter'] === null && $mount['weapon'] instanceof NexusChaffLauncher) $launchers[] = array('unit' => $unit, 'weapon' => $mount['weapon']);
            }
        }
        if (count($launchers) == 0) return array();
        $enemies = $view->enemies();

        $cache = array('fire' => array(), 'reach' => array(), 'saved' => array(), 'sources' => array());
        $options = array();
        $hold = array(); //launcher index => what holding it saves, as value
        foreach ($launchers as $index => $launcher) {
            $ship = $launcher['unit'];
            $id = (int)$ship->id;
            if (!isset($cache['sources'][$id])) $cache['sources'][$id] = self::sources($view, $ship, $enemies);
            $worth = self::worth($view, $ship);
            $hold[$index] = self::held($view, $ship, $launcher['weapon'], $cache) * $worth;
            foreach ($cache['sources'][$id] as $key => $source) {
                $shot = $view->chaffShot($ship, $launcher['weapon'], $source['hex']);
                if ($shot === null) continue;
                $value = self::saved($view, $ship, $launcher['weapon'], $source, $cache) * $worth;
                if ($value > 0) $options[] = array('launcher' => $index, 'key' => $key, 'hex' => $source['hex'], 'shot' => $shot, 'value' => $value);
            }
        }

        $plan = array();
        $used = array();     //launcher index => true
        $usedHex = array();  //"ship id:hex key" => true - one launcher a hex a ship
        while (true) {
            $best = null;
            foreach ($options as $n => $option) {
                if (isset($used[$option['launcher']])) continue;
                $id = (int)$launchers[$option['launcher']]['unit']->id;
                if (isset($usedHex[$id . ':' . $option['key']])) continue;
                $gain = $option['value'] - $hold[$option['launcher']];
                if ($gain <= 0 || ($best !== null && $gain <= $best['gain'])) continue;
                $best = array('n' => $n, 'gain' => $gain);
            }
            if ($best === null) break;

            $option = $options[$best['n']];
            $launcher = $launchers[$option['launcher']];
            $used[$option['launcher']] = true;
            $usedHex[(int)$launcher['unit']->id . ':' . $option['key']] = true;
            self::$last['fired']++;
            $plan[] = array('unit' => $launcher['unit'], 'weapon' => $launcher['weapon'], 'hex' => $option['hex'], 'mode' => (int)$option['shot']['mode'],
                'shot' => $option['shot'], 'value' => $option['value'], 'held' => $hold[$option['launcher']]);
        }
        self::$last['held'] = count($launchers) - count($plan);
        return $plan;
    }

    /* Where the enemy's fire at $ship comes from this turn, as NexusChaffLauncher::calculateHitBase finds it: hex key => array('hex',
       'units' => the enemy units standing there (their direct fire), 'launches' => array(shooter, weapon, order) - the enemy's ballistics
       at $ship launched from it: where the shooter stood at the end of the launch turn's movement (getLastTurnMovement of the order's turn,
       the launcher's own rule). A unit with Advanced Sensors is immune - never a source. */
    public static function sources(AIView $view, $ship, array $enemies)
    {
        $sources = array();
        $at = function (OffsetCoordinate $hex) use (&$sources) {
            $key = $hex->q . ',' . $hex->r;
            if (!isset($sources[$key])) $sources[$key] = array('hex' => new OffsetCoordinate($hex->q, $hex->r), 'units' => array(), 'launches' => array());
            return $key;
        };
        foreach ($enemies as $enemy) {
            if (!empty($enemy->mine) || $enemy->isTerrain() || $enemy->hasSpecialAbility('AdvancedSensors')) continue;
            $sources[$at($enemy->getHexPos())]['units'][] = $enemy;
        }
        foreach ($view->gamedata->ships as $shooter) {
            if ($shooter->team == $ship->team || $shooter->isDestroyed() || $shooter->hasSpecialAbility('AdvancedSensors')) continue;
            foreach ($shooter->getAllFireOrders($view->turn) as $fire) {
                if ($fire->type !== 'ballistic' || (int)$fire->targetid !== (int)$ship->id) continue;
                $weapon = $shooter->getSystemById($fire->weaponid);
                if (!($weapon instanceof Weapon) || $weapon->doNotIntercept) continue;
                $movement = $shooter->getLastTurnMovement($fire->turn);
                if ($movement === null || !($movement->position instanceof OffsetCoordinate)) continue;
                $sources[$at($movement->position)]['launches'][] = array($shooter, $weapon, $fire);
            }
        }
        return $sources;
    }

    /* The damage a launcher's order at the source's hex saves $ship this turn (before its worth a box): each enemy gun there that can
       reach it (loaded, one that can be intercepted at all), its expected fire at $ship (AIView::estimate x PlasmaWebDecider::share) less
       what is left of it at the chaff's points off its chance; and each ballistic at $ship launched from the hex, in full. Remembered per
       ship, launcher arc and hex. */
    public static function saved(AIView $view, $ship, Weapon $launcher, array $source, array &$cache)
    {
        $key = (int)$ship->id . '|' . AIView::arcKey($launcher) . '|' . $source['hex']->q . ',' . $source['hex']->r;
        if (isset($cache['saved'][$key])) return $cache['saved'][$key];

        $saved = 0;
        foreach ($source['units'] as $enemy) {
            foreach (self::guns($view, $enemy, $ship, $cache) as $g) {
                list($gun, $without, $share) = $g;
                $saved += $share * $without * self::cut($view, $enemy, $gun, $ship, $launcher, null);
            }
        }
        foreach ($source['launches'] as $launch) {
            list($shooter, $weapon, $fire) = $launch;
            $saved += self::launchSaved($view, $shooter, $weapon, $fire, $ship, $launcher);
        }
        return $cache['saved'][$key] = $saved;
    }

    /* What holding $launcher saves $ship (before its worth a box): the ONE shot automateIntercept would give it - the enemy gun's shot at
       $ship it stops most of (Firing::isLegalIntercept: within its arc, not a ram), share-weighted as saved() counts it. Every enemy's: an
       interceptor stops a shot from a unit with Advanced Sensors as any other (that immunity is the fired chaff's alone). */
    public static function held(AIView $view, $ship, Weapon $launcher, array &$cache)
    {
        $best = 0;
        foreach ($view->enemies() as $enemy) {
            if (!empty($enemy->mine) || $enemy->isTerrain()) continue;
            foreach (self::guns($view, $enemy, $ship, $cache) as $g) {
                list($gun, $without, $share) = $g;
                if (!self::canIntercept($view, $launcher, $enemy, $gun, $ship, null)) continue;
                $best = max($best, $share * $without * self::cut($view, $enemy, $gun, $ship, $launcher, null));
            }
        }
        foreach ($view->gamedata->ships as $shooter) {
            if ($shooter->team == $ship->team || $shooter->isDestroyed()) continue;
            foreach ($shooter->getAllFireOrders($view->turn) as $fire) {
                if ($fire->type !== 'ballistic' || (int)$fire->targetid !== (int)$ship->id) continue;
                $weapon = $shooter->getSystemById($fire->weaponid);
                if (!($weapon instanceof Weapon) || $weapon->doNotIntercept) continue;
                if (!self::canIntercept($view, $launcher, $shooter, $weapon, $ship, $fire)) continue;
                $best = max($best, self::launchSaved($view, $shooter, $weapon, $fire, $ship, $launcher));
            }
        }
        return $best;
    }

    //$enemy's guns that can reach $ship now: array(gun, expected damage at $ship, share of it at $ship) - cached as PlasmaWebDecider caches.
    private static function guns(AIView $view, $enemy, $ship, array &$cache)
    {
        $list = array();
        foreach ($view->mounts($enemy) as $mount) {
            $gun = $mount['weapon'];
            if (!$view->plainGun($gun, $mount['fighter']) || !$view->loaded($gun) || $gun->doNotIntercept) continue;
            $fireKey = (int)$enemy->id . ':' . (int)$gun->id . ':' . (int)$ship->id;
            if (!isset($cache['fire'][$fireKey])) $cache['fire'][$fireKey] = $view->estimate($enemy, $gun, $ship, true);
            if ($cache['fire'][$fireKey] <= 0) continue;
            $list[] = array($gun, $cache['fire'][$fireKey], PlasmaWebDecider::share($view, $enemy, $gun, $ship, $cache));
        }
        return $list;
    }

    /* The share of a shot's expected damage the launcher's points take away: the engine's figure for the launcher on that shot
       (getInterceptionMod - 0 at a hex-targeted shot, a nebula's -1, the launcher's criticals), off the shot's chance (AIView::damageAfter).
       0..1. $fire: the ballistic's own order, else a throwaway direct one in the gun's mode. */
    private static function cut(AIView $view, $shooter, Weapon $gun, $ship, Weapon $launcher, $fire)
    {
        $mode = (int)$gun->firingMode;
        try {
            if (TacGamedata::$officersPresent && $gun->damageType === 'Piercing') return 0; //⚠️ AIView's header: pricing it may spend an Expert Gunner's bonus
            $order = ($fire !== null) ? $fire : new FireOrder(-1, 'normal', $shooter->id, $ship->id, $gun->id, -1, $view->turn, $mode, 0, 0, $gun->defaultShots, 0, 0, null, null, null);
            $points = (int)$launcher->getInterceptionMod($view->gamedata, $order);
            if ($points <= 0) return 0;
            $shot = ($fire !== null) ? $view->launched($shooter, $gun, $ship, (int)$fire->firingMode, max(1, (int)$fire->shots)) : $view->reprice($shooter, $gun, $ship, $mode);
            if ($shot === null) return 0;
            $before = $view->damageAfter($shot, $gun, 0);
            if ($before <= 0) return 0;
            return max(0, min(1, ($before - $view->damageAfter($shot, $gun, $points)) / $before));
        } catch (Throwable $e) {
            return 0;
        } finally {
            if ((int)$gun->firingMode !== $mode) $gun->changeFiringMode($mode);
        }
    }

    //An enemy ballistic at $ship: what the launcher's points take off what it should do (AIView::launched - the engine's formula from its launch hex).
    private static function launchSaved(AIView $view, $shooter, Weapon $weapon, $fire, $ship, Weapon $launcher)
    {
        $mode = (int)$weapon->firingMode;
        try {
            if (TacGamedata::$officersPresent && $weapon->damageType === 'Piercing') return 0;
            $shot = $view->launched($shooter, $weapon, $ship, (int)$fire->firingMode, max(1, (int)$fire->shots));
            if ($shot === null || $shot['damage'] <= 0) return 0;
            return (float)$shot['damage'] * self::cut($view, $shooter, $weapon, $ship, $launcher, $fire);
        } catch (Throwable $e) {
            return 0;
        } finally {
            if ((int)$weapon->firingMode !== $mode) $weapon->changeFiringMode($mode);
        }
    }

    //Could the launcher, held, intercept that shot (Firing::isLegalIntercept on a throwaway order, or the ballistic's own)?
    private static function canIntercept(AIView $view, Weapon $launcher, $shooter, Weapon $gun, $ship, $fire)
    {
        try {
            $order = ($fire !== null) ? $fire : new FireOrder(-1, 'normal', $shooter->id, $ship->id, $gun->id, -1, $view->turn, (int)$gun->firingMode, 0, 0, $gun->defaultShots, 0, 0, null, null, null);
            return (bool)Firing::isLegalIntercept($view->gamedata, $launcher, $order);
        } catch (Throwable $e) {
            return false;
        }
    }

    //What one box of $unit is worth to the bot (FireDecider's measure, as PlasmaWebDecider counts it).
    private static function worth(AIView $view, $unit)
    {
        return $view->value($unit) / max(1, $view->healthLeft($unit));
    }

    /* The plan as the entries' systems: unit id => weapon id => array('id', 'fireOrders') - an order a launcher, as weaponManager.targetHex
       builds it ('normal', no unit, the hex in x / y). */
    public static function systems(array $plan, $turn)
    {
        return PlasmaWebDecider::systems($plan, $turn);
    }

    //One line for tac_ai_log, or '' when the bot has no launcher.
    public static function describe()
    {
        if (self::$last['fired'] + self::$last['held'] == 0) return '';
        return 'Chaff Launchers: ' . self::$last['fired'] . ' fired, ' . self::$last['held'] . ' held to intercept';
    }
}

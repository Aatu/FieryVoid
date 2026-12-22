<?php
/**
 * CPU opponent - the WATER CASTER (NexusWaterCaster: the Makar's and the Qom Yomin Hauler's), in the Fire phase (N5 - TACTICAL_AI_PLAN.md
 * 10.10 NEXUS).
 *
 * A caster fires at a HEX (one live mode, range 100, no damage, auto-hits): every shot fired from that hex at the caster's OWN ship this
 * turn - direct fire from a unit standing there, a ballistic launched from it - is -10 to hit (getDefensiveHitChangeMod: 2), and loses 2
 * damage when it is an Antimatter, Electromagnetic, Ion, Laser, Matter, Particle, Plasma or Projectile weapon, or an Antimatter Torpedo
 * (getDefensiveDamageMod). It is a DefensiveSystem of the "Shield" type, so the ship's bucket keeps the strongest single source
 * (BaseShip::getHitChanceMod / getDamageMod): two casters of one ship at one hex add nothing - the rule's "not cumulative" - and a ship's
 * own stronger shield leaves it nothing to add; two ships may each cast at one hex: each protects only itself. Advanced Sensors zero the
 * to-hit half against a young race, not the damage half (the bucket's own rule). Its boosted anti-fighter mode is commented out of the
 * server class, so it has no other use: left unfired it does NOTHING (intercept 0).
 *
 * So it is the Plasma Web's Defensive mode (PlasmaWebDecider - the pattern, whose sources() and saved() this uses unchanged: the engine's
 * own pricing with the caster's order standing on it, AIView::estimate for the guns at the hex - in full at a ship their unit locks, else
 * shared over the bot's units they reach - and AIView::launched for the ballistics launched from it): a caster goes where it cuts the most
 * expected enemy fire at its ship, one caster a hex a ship; greedy over every caster's options. No hold-back test (the Chaff Launcher's
 * held()): unfired it saves nothing. Every level alike. A Water Caster draws 1 power and PowerDecider never switches a hex weapon off.
 *
 * LEGALITY IS THE PAGE'S (weaponManager.targetHex): AIView::casterShot; tests/ai/fireOracle.js clicks every hex and the plan through it.
 */
class WaterCasterDecider
{
    //What the last plan did, for tac_ai_log.
    public static $last = array('fired' => 0, 'idle' => 0);

    /* The plan: a list of array('unit', 'weapon', 'hex', 'mode', 'shot' (AIView::casterShot's answer), 'value' (what it saves, as value)).
       $view: the Fire phase. */
    public static function plan(AIView $view)
    {
        self::$last = array('fired' => 0, 'idle' => 0);
        if ($view->ballistics || (int)$view->gamedata->phase !== 3) return array();

        $casters = array();
        foreach ($view->myUnits() as $unit) {
            if ($unit instanceof FighterFlight) continue;
            foreach ($view->mounts($unit) as $mount) {
                if ($mount['fighter'] === null && $mount['weapon'] instanceof NexusWaterCaster) $casters[] = array('unit' => $unit, 'weapon' => $mount['weapon']);
            }
        }
        if (count($casters) == 0) return array();
        $enemies = $view->enemies();

        $cache = array('fire' => array(), 'reach' => array(), 'saved' => array(), 'sources' => array());
        $options = array();
        foreach ($casters as $index => $caster) {
            $ship = $caster['unit'];
            $id = (int)$ship->id;
            if (!isset($cache['sources'][$id])) $cache['sources'][$id] = PlasmaWebDecider::sources($view, $ship, $enemies);
            $worth = self::worth($view, $ship);
            foreach ($cache['sources'][$id] as $key => $source) {
                $shot = $view->casterShot($ship, $caster['weapon'], $source['hex']);
                if ($shot === null) continue;
                $value = PlasmaWebDecider::saved($view, $ship, $caster['weapon'], $source, $cache) * $worth;
                if ($value > 0) $options[] = array('caster' => $index, 'key' => $key, 'hex' => $source['hex'], 'shot' => $shot, 'value' => $value);
            }
        }

        $plan = array();
        $used = array();     //caster index => true
        $usedHex = array();  //"ship id:hex key" => true - one caster a hex a ship
        while (true) {
            $best = null;
            foreach ($options as $n => $option) {
                if (isset($used[$option['caster']])) continue;
                $id = (int)$casters[$option['caster']]['unit']->id;
                if (isset($usedHex[$id . ':' . $option['key']])) continue;
                if ($best !== null && $option['value'] <= $best['value']) continue;
                $best = array('n' => $n, 'value' => $option['value']);
            }
            if ($best === null) break;

            $option = $options[$best['n']];
            $caster = $casters[$option['caster']];
            $used[$option['caster']] = true;
            $usedHex[(int)$caster['unit']->id . ':' . $option['key']] = true;
            self::$last['fired']++;
            $plan[] = array('unit' => $caster['unit'], 'weapon' => $caster['weapon'], 'hex' => $option['hex'], 'mode' => (int)$option['shot']['mode'],
                'shot' => $option['shot'], 'value' => $option['value']);
        }
        self::$last['idle'] = count($casters) - count($plan);
        return $plan;
    }

    //What one box of $unit is worth to the bot (FireDecider's measure, as PlasmaWebDecider counts it).
    private static function worth(AIView $view, $unit)
    {
        return $view->value($unit) / max(1, $view->healthLeft($unit));
    }

    /* The plan as the entries' systems: unit id => weapon id => array('id', 'fireOrders') - an order a caster, as weaponManager.targetHex
       builds it ('normal', no unit, the hex in x / y). */
    public static function systems(array $plan, $turn)
    {
        return PlasmaWebDecider::systems($plan, $turn);
    }

    //One line for tac_ai_log, or '' when the bot has no caster.
    public static function describe()
    {
        if (self::$last['fired'] + self::$last['idle'] == 0) return '';
        return 'Water Casters: ' . self::$last['fired'] . ' fired, ' . self::$last['idle'] . ' idle';
    }
}

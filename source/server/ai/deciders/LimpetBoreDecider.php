<?php declare(strict_types=1);
/**
 * CPU opponent - the LIMPET BORE TORPEDO (Kor-Lyan), in Initial Orders (W9 - TACTICAL_AI_PLAN.md 10.10, "W9 as built").
 *
 * A ballistic that makes CALLED SHOTS ONLY, at any system on an enemy ship's outer sections or a primary-targetable one, whatever side
 * faces the launcher (AIView::limpetShot - the page's rules, judged by fireOracle.js replayLimpets). It does no damage when it hits: it
 * ATTACHES to the called system (LimpetBoreTorpedo::onDamagedSystem - next turn when it hit the system's own section, or an LCV; a turn
 * or more later when it must cross the hull), and from then on each Critical phase rolls d10 >= 7 - the turns it has been attached
 * (ShipSystem::doLimpetBore): a blast of 2d10+10 on that system, armour ignored - destroyed if that is all it has left. Five tries, at
 * 40% rising to 80%, so the blast all but always comes (99.3%). No effect on a system with Advanced Armour, nor on an OSAT.
 *
 * THE USER'S RULINGS (2026-12-06, asked): the Limpet goes at the enemy's HEAVIEST GUN - "the enemy weapon whose loss removes the most fire
 * at the CPU's ships over the next few turns, valued on the same scale as its other shots, so it also picks which ship to launch at; on a
 * tie, prefer a system on the section facing the launch, because the Limpet attaches a turn sooner there" - and the SAME AT EVERY LEVEL
 * (the levels differ only in the launch floor: BallisticDecider::floor).
 *
 * So each callable enemy weapon is priced by:
 *   - its FIRE: what it should do a turn to the bot's units - the most it could do to any one of them (as AIView::threat counts an
 *     enemy's guns), arc-free (a facing changes in Movement), where they stand now or a turn straight on, whichever is more ("the next
 *     few turns" - a short-ranged gun closing in counts), over its loading time (a 3-turn gun fires a third as often). Direct-fire guns
 *     and launchers alike (a rack's missiles are fire too); not a gun with no damage of its own, a support weapon, a hex weapon, a ram;
 *   - the chance the blast DESTROYS it: P(2d10 + 10 >= what it has left) - a damaged gun breaks the same, it still fires till then;
 *   - the chance the Limpet lands: its hit chance less what the target's interceptors should take off it (InterceptModel - this turn's
 *     other launches at that unit included: the salvos BallisticDecider has planned, and the Limpets before it). It is launched only at
 *     the level's floor of that or better (BallisticDecider::floor - Easy: any chance worth an order).
 * Score = landing chance x destroy chance x fire. Greedy over the launchers: the best (launcher, gun) left, then the next with it
 * counted - one Limpet a gun, and never a gun that has one on it already (a LimpetBore / LimpetBoreTravelling critical still running:
 * every player sees them in the ship window). Ties: the gun on the section the launch should meet (the shot's 'hitLoc' - every gun on an
 * LCV counts as met), then the lower system id. Ammunition is spent freely until it is gone (the E2 ruling).
 *
 * NOT YET: a system other than a gun (engines, hangars - the ruling chose guns), the delay before the blast (the target may die first),
 * guns the enemy has not yet brought to bear on anything of the bot's (fire 0 now and a turn on).
 */
class LimpetBoreDecider
{
    //What the last plan did, for tac_ai_log.
    public static $last = array('limpets' => 0, 'targets' => 0, 'calls' => array());

    /* The plan: a list of array('unit', 'weapon', 'target', 'system' (the gun called), 'shot' (AIView::limpetShot), 'chance' (after
       interception), 'fire', 'kill', 'score', 'facing'). $view: Initial Orders. $ballistics: BallisticDecider::plan's rows this turn - the
       launches whose interception the Limpets share. */
    public static function plan(AIView $view, array $ballistics = array()): array
    {
        self::$last = array('limpets' => 0, 'targets' => 0, 'calls' => array());
        if (!$view->ballistics) return array();

        $launchers = array();
        foreach ($view->myUnits() as $unit) {
            if ($unit instanceof FighterFlight || $view->unitBlock($unit) !== null) continue;
            foreach ($view->mounts($unit) as $mount) {
                $weapon = $mount['weapon'];
                if ($mount['fighter'] === null && $weapon instanceof LimpetBoreTorpedo && $view->limpetBlock($unit, $weapon) === null) $launchers[] = array('unit' => $unit, 'weapon' => $weapon);
            }
        }
        if (count($launchers) == 0) return array();

        //the enemy ships a Limpet can work on, and their guns it could break: enemy id => array('unit', 'guns' => list of array('system', 'fire', 'kill'))
        $targets = array();
        foreach ($view->enemies() as $enemy) {
            if ($enemy instanceof FighterFlight || !empty($enemy->mine) || $enemy->isTerrain() || $enemy instanceof OSAT) continue;
            $candidates = array();
            foreach ($enemy->systems as $system) {
                if (!($system instanceof Weapon) || !AIView::limpetCallable($enemy, $system) || !empty($system->advancedArmor)) continue;
                if (self::attached($system, $view->turn) || !self::isGun($view, $system)) continue;
                $kill = self::killChance($system->getRemainingHealth());
                if ($kill > 0) $candidates[] = array('system' => $system, 'kill' => $kill);
            }
            if (count($candidates) == 0) continue;
            $fires = self::fires($view, $enemy, array_column($candidates, 'system'));
            $guns = array();
            foreach ($candidates as $index => $candidate) {
                if ($fires[$index] > 0) $guns[] = $candidate + array('fire' => $fires[$index]);
            }
            if (count($guns) > 0) $targets[(int)$enemy->id] = array('unit' => $enemy, 'guns' => $guns);
        }
        if (count($targets) == 0) return array();

        $model = new InterceptModel($view);
        $volleys = self::volleys($view, $ballistics);
        $called = array(); //system id => true: a Limpet planned at it this turn
        $plan = array();
        while (count($launchers) > 0) {
            $pick = null;
            foreach ($launchers as $index => $launcher) {
                foreach ($targets as $id => $target) {
                    $option = self::best($view, $model, $launcher, $target, isset($volleys[$id]) ? $volleys[$id] : array(), $called);
                    if ($option !== null && ($pick === null || self::better($option, $pick))) $pick = $option + array('index' => $index, 'id' => $id);
                }
            }
            if ($pick === null) break;

            $launcher = $launchers[$pick['index']];
            unset($launchers[$pick['index']]);
            $called[(int)$pick['system']->id] = true;
            $volleys[$pick['id']][] = array('unit' => $launcher['unit'], 'weapon' => $launcher['weapon'], 'shot' => $pick['shot'], 'ballistic' => true);
            $plan[] = array('unit' => $launcher['unit'], 'weapon' => $launcher['weapon'], 'target' => $targets[$pick['id']]['unit'], 'system' => $pick['system'],
                'shot' => $pick['shot'], 'chance' => $pick['chance'], 'fire' => $pick['fire'], 'kill' => $pick['kill'], 'score' => $pick['score'], 'facing' => $pick['facing']);
            //(the launcher is left in the mode its order is in - it has one)
            if ((int)$launcher['weapon']->firingMode !== (int)$pick['shot']['mode']) $launcher['weapon']->changeFiringMode((int)$pick['shot']['mode']);
        }

        $ships = array();
        $calls = array();
        foreach ($plan as $row) {
            $ships[(int)$row['target']->id] = true;
            $calls[] = $row['system']->displayName . ' #' . $row['system']->id . ' on ' . $row['target']->name; //(the id: three Heavy Lasers of one ship read as three calls)
        }
        self::$last = array('limpets' => count($plan), 'targets' => count($ships), 'calls' => $calls);
        return $plan;
    }

    /* One launcher's best call at one enemy ship, those planned before it counted: array('system', 'shot', 'chance', 'fire', 'kill',
       'score', 'facing'), or null when it has no call there at the level's floor. */
    private static function best(AIView $view, InterceptModel $model, array $launcher, array $target, array $volley, array $called): ?array
    {
        $enemy = $target['unit'];
        $floor = BallisticDecider::floor($view, $enemy);
        $best = null;
        $landed = array(); //the chance after interception, by the chance before it (every call at one ship is intercepted alike)
        foreach ($target['guns'] as $gun) {
            $system = $gun['system'];
            if (isset($called[(int)$system->id])) continue;
            $shot = $view->limpetShot($launcher['unit'], $launcher['weapon'], $enemy, $system);
            if ($shot === null) continue;
            $key = (int)$shot['chance'];
            if (!isset($landed[$key])) $landed[$key] = self::landing($model, $launcher, $enemy, $shot, $volley);
            $chance = $landed[$key];
            if ($chance < $floor) continue;
            $option = array('system' => $system, 'shot' => $shot, 'chance' => $chance, 'fire' => $gun['fire'], 'kill' => $gun['kill'],
                'score' => $chance / 100 * $gun['kill'] * $gun['fire'],
                'facing' => ($enemy instanceof LCV) || ($shot['hitLoc'] !== null && (int)$shot['hitLoc'] === (int)$system->location));
            if ($option['score'] > 0 && ($best === null || self::better($option, $best))) $best = $option;
        }
        return $best;
    }

    //Is option $a better than $b: the score, then (a tie - the ruling) the gun on the section the launch meets, then the lower system id.
    private static function better(array $a, array $b): bool
    {
        if (abs($a['score'] - $b['score']) > 1e-9) return $a['score'] > $b['score'];
        if ($a['facing'] !== $b['facing']) return $a['facing'];
        return (int)$a['system']->id < (int)$b['system']->id;
    }

    //The Limpet's chance once the target's interceptors have had their say, this turn's other launches at it counted (InterceptModel).
    private static function landing(InterceptModel $model, array $launcher, BaseShip $enemy, array $shot, array $volley): int|float
    {
        $entries = $volley;
        $entries[] = array('unit' => $launcher['unit'], 'weapon' => $launcher['weapon'], 'shot' => $shot, 'ballistic' => true);
        //(N6: InterceptModel::resolve - the target's free interceptors and hex defences counted, the shot as a Water Caster leaves it)
        foreach ($model->resolve($enemy, $entries) as $row) {
            if ($row['entry']['weapon'] === $launcher['weapon']) return max(0, (int)$row['entry']['shot']['chance'] - $row['order']->totalIntercept);
        }
        return (int)$shot['chance'];
    }

    /* BallisticDecider's planned launches as volley entries by target (InterceptModel's shape) - each row's shot as the view priced it
       (a torpedo row: its volley, torpedoShot). */
    private static function volleys(AIView $view, array $ballistics): array
    {
        $volleys = array();
        foreach ($ballistics as $row) {
            if (!isset($row['target']) || $row['target'] === null) continue;
            $shot = !empty($row['torpedo'])
                ? $view->torpedoShot($row['unit'], $row['weapon'], $row['target'], (int)$row['orders'])
                : $view->shot($row['unit'], $row['weapon'], $row['target'], (int)$row['mode']);
            if ($shot === null) continue;
            $volleys[(int)$row['target']->id][] = array('unit' => $row['unit'], 'weapon' => $row['weapon'], 'shot' => $shot, 'ballistic' => true);
        }
        return $volleys;
    }

    /* A weapon whose loss takes fire away from the enemy: a direct-fire gun with damage of its own (AIView::plainGun), or a launcher (a
       rack's missiles, a torpedo) - not a hex weapon, a ram, a jump engine, a support weapon, nor one out of ammunition. */
    public static function isGun(AIView $view, Weapon $weapon): bool
    {
        $vars = get_object_vars($weapon);
        if (array_key_exists('ammunition', $vars) && $vars['ammunition'] !== null && (int)$vars['ammunition'] <= 0) return false;
        if ($view->plainGun($weapon)) return true;
        return $weapon->ballistic && !$weapon->isDestroyed() && !$weapon->hextarget && empty($weapon->hextargetArray) && !$weapon->isRammingAttack
            && !($weapon instanceof JumpEngine) && $weapon->maxDamage > 0 && $weapon->weaponClass !== 'Support';
    }

    /* The fire each of $weapons (of $enemy) takes away, in their order: the most the weapon could do to any one of the bot's units
       (AIView::estimate, arc-free, in its current mode) where they stand now or a turn straight on (AIView::ahead - one pass for the
       ship's guns), whichever is more, over its loading time. */
    public static function fires(AIView $view, BaseShip $enemy, array $weapons): array
    {
        $mine = $view->myUnits();
        $most = function () use ($view, $enemy, $weapons, $mine) {
            $best = array();
            foreach ($weapons as $index => $weapon) {
                $best[$index] = 0;
                foreach ($mine as $unit) $best[$index] = max($best[$index], $view->estimate($enemy, $weapon, $unit, false));
            }
            return $best;
        };
        $now = $most();
        $next = $view->ahead($most);
        $fires = array();
        foreach ($weapons as $index => $weapon) $fires[$index] = max($now[$index], $next[$index]) / max(1, (int)$weapon->getLoadingTime());
        return $fires;
    }

    /* The chance a Limpet's blast (2d10 + 10, armour ignored - ShipSystem::doLimpetBore) destroys a system with $left boxes: the blast
       destroys what it meets in full ("damageDealt >= maxDamage"). */
    public static function killChance(int|float $left): int|float
    {
        $need = (int)$left - 10; //what the 2d10 must reach
        if ($need <= 2) return 1.0;
        if ($need > 20) return 0.0;
        $ways = 0;
        for ($a = 1; $a <= 10; $a++) {
            for ($b = 1; $b <= 10; $b++) {
                if ($a + $b >= $need) $ways++;
            }
        }
        return $ways / 100;
    }

    /* Has $system a Limpet on it already - a LimpetBore critical (attached, still trying) or a LimpetBoreTravelling one (crossing the hull)
       that has not run out? (Both are shown in the ship window: nothing the page hides.) */
    public static function attached(ShipSystem $system, ?int $turn): bool
    {
        foreach ($system->criticals as $critical) {
            if ($critical->phpclass !== 'LimpetBore' && $critical->phpclass !== 'LimpetBoreTravelling') continue;
            if ((int)$critical->turnend === 0 || (int)$critical->turnend >= (int)$turn) return true;
        }
        return false;
    }

    /* The plan as the entries' systems: unit id => weapon id => array('id', 'fireOrders') - the page's one order (targetShip's plain
       loop, the system clicked): 'ballistic', at the ship, calledid the gun, the weapon's mode and shots, its damage class. */
    public static function systems(array $plan, int|float|null $turn): array
    {
        $out = array();
        foreach ($plan as $p) {
            $order = AIOrderBuilder::fire($p['unit']->id, $p['target']->id, $p['weapon']->id, $turn, $p['shot']['mode'], $p['shot']['shots'], $p['shot']['damageclass'], 'ballistic');
            $order['calledid'] = (int)$p['system']->id;
            $out[(int)$p['unit']->id][(int)$p['weapon']->id] = array('id' => (int)$p['weapon']->id, 'fireOrders' => array($order));
        }
        return $out;
    }
}

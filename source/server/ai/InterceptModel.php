<?php declare(strict_types=1);
/**
 * CPU opponent - what the enemy's interceptors will do to a volley (the user's feedback on stage T2,
 * 2026-11-15; used by FireDecider, and for missiles by BallisticDecider - stage T4).
 *
 * "There are only so many interceptor shots available for target, so it's possible to saturate the
 * enemy with fire." Interception is not a penalty on every shot. Each interceptor gun stops ONE
 * shot (Firing::automateIntercept), the one where it stops the most damage
 * (Firing::getBestInterception); a direct shot loses 1 (5%) more of every further interceptor put
 * on it (Weapon::getInterceptionMod), a ballistic one does not - so six interceptors can pile on a
 * lone missile and take it from 90% to nothing (self-play game 4700, 2026-11-15), while six missiles
 * at the same ship each lose one interceptor's worth and mostly get through.
 *
 * So a volley at one unit is valued as the server will leave it: the shots the bot plans at it are
 * made into throwaway fire orders and given that unit's interceptors exactly as automateIntercept
 * gives them - interceptors in Firing::compareInterceptAbility order, each gun to the shot where it
 * stops the most damage, by the server's own legality test (Firing::isLegalIntercept), its own
 * interception figure (each weapon's real getInterceptionMod) and its own estimate of what a shot
 * would do (getBestInterception's, ported in weight()). The selection loop is ported rather than
 * called because the server's re-tests the geometry on every call and a decision asks it thousands
 * of times; legality and weights are cached here. ⚠️ MIRROR of Firing::automateIntercept /
 * getBestInterception: tests/ai/fireHarness.php runs the real automateIntercept on every planned
 * volley and fails on any difference in a shot's total interception (allocateAll - the server's one
 * list; `--targets=nexus` / `free` meet the special interceptors below).
 *
 * The interceptors are gathered by the bot itself (pool(), a copy of
 * Firing::getUnassignedInterceptors for one unit), because the server's version would tell the bot
 * what it may not know (principle P2): it switches a missile rack into Interceptor mode when its
 * magazine holds Interceptor rounds - an enemy's rounds are hidden, so racks are not counted - and it
 * reads how much ammunition a fighter gun has left, which is the enemy's business too. Everything
 * else is what the server uses without being asked: loaded, switched on, a gun that loads in a turn
 * (a slower one needs a self-intercept order, which would be hidden), in arc of the shot. What the
 * enemy fires offensively this turn is hidden, so every such gun is taken to intercept - the worst
 * case, and what an idle gun does. Not counted: a flight stopping missiles aimed at a ship in its hex
 * (its Defensive Intercept mission).
 *
 * N6 (plan 10.10 NEXUS - interception against the Nexus defences, and the same mechanics elsewhere):
 *   - FREE INTERCEPTORS (Weapon::$freeintercept - a Protector, a Guardian Array, a Flak Cannon...) stop
 *     shots at the units of their side too, where their own test says they reach (isLegalIntercept ->
 *     canFreeInterceptShot): defenders() gives a volley its target's interceptors and every free one of
 *     its side, each as if nothing else came at its own unit (the worst case again).
 *   - MULTIPLIED interceptors (MULTIPLIED - CIDS, ACIDS, Scatterguns) have the guns a die gives when they
 *     fire nothing (beforeFiringOrderResolution); the roll is never seen - the die's mean (guns()) - and
 *     each engages one shot once. An Interdictor engages a shot no other Interdictor has.
 *   - a SAND CASTER (and the Grome / Orieni Flak Cannon it copies - BLANKET) that intercepts one shot intercepts
 *     every other shot of that shooter at the same unit (fireDefensively - an uninterceptable one at its own rating,
 *     halved, and only at its own unit).
 *   - an enemy's CHAFF LAUNCHER or WATER CASTER fired at a hex: the chaff's interception on every shot
 *     from there at its ship before the guns are given out (its calculateHitBase, in prepareFiring), the
 *     caster's -2 to hit (10%) / -2 damage on the shots' own price (orders()). The bot never sees such an order
 *     this turn, so resolve() gives each that could fire the one that hurts the volley most - or none
 *     (an unfired launcher still intercepts one shot).
 */
class InterceptModel
{
    /* N6: interceptors whose guns the server multiplies when they fire nothing offensively - class => the die's faces (each class's
       beforeFiringOrderResolution, which prepareFiring runs before automateIntercept): CIDS d3+1, ACIDS d4+2, Scattergun d6, Light
       Scattergun d3. Each also engages a shot ONCE (its getInterceptionMod is 0 at an order it has intercepted - alreadyIntercepted).
       Listed before a parent class (first instanceof match). */
    const MULTIPLIED = array(
        'NexusCIDS' => array(2, 3, 4),
        'NexusACIDS' => array(3, 4, 5, 6),
        'LightScattergun' => array(1, 2, 3),
        'ScatterGun' => array(1, 2, 3, 4, 5, 6),
    );

    /* N6: interceptors that, having intercepted one shot, intercept every other shot of that shooter at the same unit (each class's
       fireDefensively - the same code in all three): the Polaren Sand Caster, the Grome Flak Cannon it was copied from, the Orieni Flak Array. */
    const BLANKET = array('NexusSandCaster', 'GromeFlakCannon', 'OrieniFlakArray');

    /** @var AIView */
    private ?AIView $view = null;
    private array $pools = array();     //unit id => its interceptors
    private array $defenders = array(); //unit id => the interceptors that may act on shots at it (defenders())
    private array $hexWeapons = array(); //unit id => its Chaff Launchers and Water Casters
    private array $legal = array();     //"interceptor:shooter:weapon:mode:type:target" => bool
    private array $weights = array();   //"shooter:weapon:mode:location:target" => getBestInterception's estimate
    private array $listed = array();    //unit id => its place in the game's list of units
    private array $rolls = array();     //weapon (spl_object_id) => the guns its die gave (setRoll - the fire harness)
    private array $casts = array();     //"target:shooter:weapon:mode:ballistic:casters" => a caster's change to a plain shot (cast())

    public function __construct(AIView $view)
    {
        $this->view = $view;
        foreach (array_values($view->gamedata->ships) as $index => $unit) $this->listed[(int)$unit->id] = $index;
    }

    /* One unit's interceptors, in the order the server tries them (Firing::compareInterceptAbility,
       a stable sort over the unit's systems as listed). */
    public function pool(?BaseShip $unit): array
    {
        $id = (int)$unit->id;
        if (isset($this->pools[$id])) return $this->pools[$id];

        $gamedata = $this->view->gamedata;
        $turn = (int)$gamedata->turn;
        $valid = Closure::bind(function ($gd, $weapon) { return self::isValidInterceptor($gd, $weapon); }, null, Firing::class);
        $list = array();

        if ($unit instanceof FighterFlight) {
            foreach ($unit->systems as $fighter) {
                if (!($fighter instanceof Fighter) || $fighter->isDestroyed()) continue;
                $exclusiveFired = false;
                $own = array();
                foreach ($fighter->systems as $weapon) {
                    if (!($weapon instanceof Weapon)) continue;
                    if ($weapon->exclusive && $weapon->firedOnTurn($turn)) {
                        $exclusiveFired = true;
                        continue;
                    }
                    if (isset($weapon->ammunition)) continue; //how much is left is the enemy's business
                    if (!$weapon->firedOnTurn($turn) && $weapon->intercept > 0 && $valid($gamedata, $weapon)) $own[] = $weapon;
                }
                if (!$exclusiveFired) $list = array_merge($list, $own);
            }
        } else if (!(($unit->unavailable === true) || $unit->isDisabled())) {
            foreach ($unit->systems as $weapon) {
                if (!($weapon instanceof Weapon)) continue;
                if ($weapon->getMeteorDefenceOrder($turn) !== null) continue;
                if ($weapon->canModesIntercept) continue; //its rounds are hidden
                if ((!$weapon->firedOnTurn($turn) || $weapon->canSplitShots) && $weapon->intercept > 0 && $valid($gamedata, $weapon)) $list[] = $weapon;
            }
        }

        usort($list, array('Firing', 'compareInterceptAbility'));
        return $this->pools[$id] = $list;
    }

    /* N6: the interceptors that may act on shots at $target - its own (pool) and every FREE interceptor (Weapon::$freeintercept) of the
       other units of its side, which the server's one list (automateIntercept) gives a shot at a friend where their own test passes
       (isLegalIntercept -> canFreeInterceptShot, asked per order in allocate). Each friend's as if nothing came at its own unit - the
       worst case. Ordered as that one list orders them (a stable sort of every unit's, in the game's order of units). */
    public function defenders(BaseShip $target): array
    {
        $id = (int)$target->id;
        if (isset($this->defenders[$id])) return $this->defenders[$id];
        $list = array();
        foreach ($this->view->gamedata->ships as $unit) {
            if ((int)$unit->id === $id) {
                $list = array_merge($list, $this->pool($unit));
                continue;
            }
            if ($unit->team != $target->team || !$this->fights($unit)) continue;
            foreach ($this->pool($unit) as $weapon) if ($weapon->freeintercept) $list[] = $weapon;
        }
        usort($list, array('Firing', 'compareInterceptAbility'));
        return $this->defenders[$id] = $list;
    }

    //Is $unit on the board for automateIntercept (deployed this turn)?
    private function fights(BaseShip $unit): bool
    {
        return $unit->getTurnDeployed($this->view->gamedata) <= (int)$this->view->gamedata->turn;
    }

    /* N6: the guns $interceptor intercepts with - a multiplied one's (MULTIPLIED) when it fires nothing: the roll if the harness told it
       (setRoll), else its die's mean, a half rounded up (CIDS 3, ACIDS 5, Scattergun 4, Light Scattergun 2) - the roll is made as fire
       resolves, and nobody sees it before. */
    private function guns(Weapon $interceptor): int
    {
        $faces = self::multiplied($interceptor);
        if ($faces === null) return (int)$interceptor->guns;
        $key = spl_object_id($interceptor);
        if (isset($this->rolls[$key])) return $this->rolls[$key];
        return (int)floor(array_sum($faces) / count($faces) + 0.5);
    }

    //N6: a multiplied interceptor's die (MULTIPLIED), or null
    public static function multiplied(Weapon $weapon): ?array
    {
        foreach (self::MULTIPLIED as $class => $faces) if ($weapon instanceof $class) return $faces;
        return null;
    }

    //N6 (the fire harness): the guns $weapon's die gave this turn, as the server rolled it
    public function setRoll(Weapon $weapon, int $guns): void
    {
        $this->rolls[spl_object_id($weapon)] = (int)$guns;
    }

    /* What a volley at one unit should do once that unit's interceptors - and its Chaff Launchers and Water
       Casters (resolve) - have had their say. $entries: list of array('unit' => the shooter, 'weapon',
       'shot' => an AIView shot, 'ballistic' => bool); one weapon at most once. Each weapon is left in its shot's mode. */
    public function value(?BaseShip $target, array $entries): int|float
    {
        if (self::$shared === null) return self::sum($this->view, $this->resolve($target, $entries));
        $key = $this->volleyKey($target, $entries);
        if (isset(self::$shared[$key])) {
            self::$reused++;
            foreach ($entries as $entry) { //as working it out would leave them
                if ((int)$entry['weapon']->firingMode !== (int)$entry['shot']['mode']) $entry['weapon']->changeFiringMode((int)$entry['shot']['mode']);
            }
            return self::$shared[$key]['value'];
        }
        $value = self::sum($this->view, $this->resolve($target, $entries));
        //the weapons are held so that no other object can take one's spl_object_id while the value is kept
        self::$shared[$key] = array('value' => $value, 'weapons' => array_column($entries, 'weapon'));
        return $value;
    }

    /* VALUES KEPT BETWEEN PLANS (2026-12-22). CombatPivotDecider prices the fleet's whole fire plan again at every facing of every flight -
       up to some 60 plans in one decision, each with a model of its own - and only the one flight's facing differs between them, so nearly
       every volley comes back unchanged (97-98% of them; a 10,000-point fleet firing at Brixadii took 16 seconds). While it does, value()
       keeps its answers in $shared (keepValues / dropValues; null: nothing is kept). Exact, not an estimate: nothing on the board but that
       flight's pivots changes meanwhile, and the key holds all a value is made of beside the board - the target, and each shot in full IN
       ITS ORDER (of hexes that hurt a volley alike resolve() takes the first listed) with its weapon and its flight's pivots. $sharing false
       turns it off (tests/server/interceptModel.php compares the two); $reused counts the answers given from it. */
    public static $shared = null;
    public static $sharing = true;
    public static $reused = 0;

    public static function keepValues()
    {
        self::$shared = self::$sharing ? array() : null;
    }

    public static function dropValues()
    {
        self::$shared = null;
    }

    private function volleyKey($target, array $entries)
    {
        $parts = array((int)$target->id);
        foreach ($entries as $entry) {
            $shot = $entry['shot'];
            unset($shot['members'], $shot['primary']); //a combined shot's mounts: whole weapons and ships, and nothing here reads them
            $parts[] = array(spl_object_id($entry['weapon']), (int)$entry['unit']->id, !empty($entry['ballistic']), $this->view->pivotKey($entry['unit']), $shot);
        }
        return md5(serialize($parts)); //the key itself would be tens of kB for a big volley
    }

    private static function sum(AIView $view, array $rows)
    {
        $value = 0;
        foreach ($rows as $row) $value += $view->damageAfter($row['entry']['shot'], $row['entry']['weapon'], $row['order']->totalIntercept);
        return $value;
    }

    /* The volley's orders (orders()) once the target's defences have had their say - each order's totalIntercept and numInterceptors
       filled by allocate() over defenders(), each entry's 'shot' as a Water Caster's order leaves it. N6: the target's Chaff Launchers
       and Water Casters that could fire and carry no order the bot can see (the Fire phase hides this turn's; a human's is never seen
       before it resolves) are each given the order that leaves the volley worth least - at the hex one of its shots comes from - or
       none, when holding it does (an unfired Chaff Launcher intercepts one shot); one weapon after another, each on the choices before
       it. The orders tried are put on the enemy's weapon and taken off again before this returns. */
    public function resolve($target, array $entries)
    {
        $unseen = (count($entries) > 0) ? $this->unseenCasts($target) : array();
        if (count($unseen) == 0) return $this->rows($target, $entries);

        $hexes = array();
        foreach ($entries as $entry) {
            $hex = $this->entryHex($entry);
            if ($hex !== null) $hexes[$hex->q . ',' . $hex->r] = $hex;
        }
        $placed = array();
        try {
            foreach ($unseen as $weapon) {
                $best = null;
                $least = self::sum($this->view, $this->rows($target, $entries));
                foreach ($hexes as $hex) {
                    if (!$this->view->onArcHex($target, $weapon, $hex)) continue;
                    $order = $this->castAt($target, $weapon, $hex);
                    try {
                        $worth = self::sum($this->view, $this->rows($target, $entries));
                    } finally {
                        self::takeOff($weapon, $order);
                    }
                    if ($worth < $least - 1e-9) {
                        $least = $worth;
                        $best = $hex;
                    }
                }
                if ($best !== null) $placed[] = array($weapon, $this->castAt($target, $weapon, $best));
            }
            return $this->rows($target, $entries);
        } finally {
            foreach ($placed as $cast) self::takeOff($cast[0], $cast[1]);
        }
    }

    //The orders of a volley, the casts standing on the board counted (orders()), given out by allocate() over defenders().
    private function rows($target, array $entries)
    {
        $rows = $this->orders($target, $entries);
        $this->allocate($this->defenders($target), array_column($rows, 'order'));
        return $rows;
    }

    /* N6: the target's Chaff Launchers and Water Casters a human could fire at the bot's shots this turn and whose order the bot does
       not see: loaded, switched on, not shot away, its unit able to fight. */
    private function unseenCasts($target)
    {
        if ($target instanceof FighterFlight || $target->unavailable === true || $target->isDisabled()) return array();
        $list = array();
        foreach ($this->hexWeaponsOf($target) as $weapon) {
            if ($this->castHex($weapon) !== null) continue;
            if ($weapon->isDestroyed() || $weapon->isOfflineOnTurn($this->view->turn) || $weapon->stowed || !$this->view->loaded($weapon)) continue;
            $list[] = $weapon;
        }
        return $list;
    }

    //N6: $unit's Chaff Launchers and Water Casters
    private function hexWeaponsOf($unit)
    {
        $id = (int)$unit->id;
        if (!isset($this->hexWeapons[$id])) {
            $this->hexWeapons[$id] = array();
            if (!($unit instanceof FighterFlight)) {
                foreach ($unit->systems as $system) {
                    if ($system instanceof NexusChaffLauncher || $system instanceof NexusWaterCaster) $this->hexWeapons[$id][] = $system;
                }
            }
        }
        return $this->hexWeapons[$id];
    }

    //N6: a throwaway order of $weapon (a Chaff Launcher or Water Caster of $unit) at $hex, put on the weapon - as a human's would stand
    private function castAt($unit, Weapon $weapon, OffsetCoordinate $hex)
    {
        $order = new FireOrder(-1, 'normal', $unit->id, -1, $weapon->id, -1, $this->view->turn, 1, 100, 0, 1, 0, 0, $hex->q, $hex->r);
        $weapon->fireOrders[] = $order;
        return $order;
    }

    private static function takeOff(Weapon $weapon, FireOrder $order)
    {
        $weapon->fireOrders = array_values(array_filter($weapon->fireOrders, function ($fire) use ($order) { return $fire !== $order; }));
    }

    /* N6: the hex this turn's order of a Chaff Launcher or Water Caster is aimed at, or null when it has none. An order at a unit is at
       that unit's hex (NexusChaffLauncher::calculateHitBase). */
    private function castHex(Weapon $weapon)
    {
        foreach ($weapon->fireOrders as $fire) {
            if ((int)$fire->turn !== (int)$this->view->turn || $fire->type !== 'normal') continue;
            if ((int)$fire->targetid !== -1) {
                $unit = $this->view->gamedata->getShipById((int)$fire->targetid);
                return $unit ? $unit->getHexPos() : null;
            }
            return new OffsetCoordinate((int)$fire->x, (int)$fire->y);
        }
        return null;
    }

    //N6: where an entry's shot comes from, for a hex defence - a direct shot's shooter now, a ballistic's launch hex (its unit at the end of last turn)
    private function entryHex(array $entry)
    {
        if (empty($entry['ballistic'])) return $entry['unit']->getHexPos();
        $movement = $entry['unit']->getLastTurnMovement($this->view->turn);
        return $movement ? $movement->position : null;
    }

    private static function sameHex($a, $b)
    {
        return $a !== null && $b !== null && (int)$a->q === (int)$b->q && (int)$a->r === (int)$b->r;
    }

    private function orderHex(FireOrder $order)
    {
        $shooter = $this->view->gamedata->getShipById($order->shooterid);
        if ($order->type === 'ballistic') {
            $movement = $shooter->getLastTurnMovement($order->turn);
            return $movement ? $movement->position : null;
        }
        return $shooter->getHexPos();
    }

    /* The throwaway orders of a volley - one per gun - in the order the server lists them: unit by
       unit as the game lists its units, within a unit system by system (getAllFireOrders). N6: an
       entry's shot from a hex the target's Water Caster has an order at (one standing on the board -
       a human's in the fire harness, or one resolve() tries) is priced as the engine prices it then
       (cast()); each row's entry carries the shot as priced. */
    public function orders(?BaseShip $target, array $entries): array
    {
        usort($entries, function ($a, $b) {
            $ua = $this->listed[(int)$a['unit']->id];
            $ub = $this->listed[(int)$b['unit']->id];
            if ($ua !== $ub) return $ua - $ub;
            return $this->view->mountIndex($a['unit'], $a['weapon']) - $this->view->mountIndex($b['unit'], $b['weapon']);
        });

        $turn = $this->view->turn;
        $orders = array();
        foreach ($entries as $entry) {
            $entry['shot'] = $this->cast($target, $entry);
            $weapon = $entry['weapon'];
            $shot = $entry['shot'];
            if ((int)$weapon->firingMode !== (int)$shot['mode']) $weapon->changeFiringMode((int)$shot['mode']);
            /* Stage T9 (M8): a Ballistic Torpedo volley at a SHIP ('merged') is ONE order by the time interception is allocated - the server
               merges a launcher's torpedoes at one ship first (BallisticTorpedo::beforeFiringOrderResolution, in Firing::prepareFiring) -
               carrying all of them as its shots. */
            $merged = !empty($shot['merged']);
            $count = $merged ? 1 : max(1, (int)$shot['orders']);
            $shots = $merged ? max(1, (int)$shot['orders']) * max(1, (int)$shot['shots']) : $shot['shots'];
            for ($gun = 0; $gun < $count; $gun++) {
                $order = new FireOrder(-1, !empty($entry['ballistic']) ? 'ballistic' : 'normal', $entry['unit']->id, $target->id, $weapon->id, -1, $turn,
                    (int)$shot['mode'], (int)$shot['chance'], 0, $shots, 0, 0, null, null, $shot['damageclass']);
                $order->needed = (int)$shot['chance'];
                if (isset($shot['calledCraft'])) $order->calledid = (int)$shot['calledCraft']; //W8: a Shredder's attack at a flight is called at a craft
                if (isset($shot['calledSystem'])) $order->calledid = (int)$shot['calledSystem']; //W9: a Limpet Bore's call (AIView::price)
                $order->chosenLocation = ($shot['hitLoc'] !== null) ? (int)$shot['hitLoc'] : 0;
                $order->totalIntercept = 0;
                $order->numInterceptors = 0;
                $orders[] = array('order' => $order, 'entry' => $entry);
            }
        }
        return $orders;
    }

    /* N6: $entry's shot as the target's Water Casters leave it - each caster with an order this turn at the hex the shot comes from takes
       its -2 to hit and -2 damage (a DefensiveSystem of the Shield type, read by the shooting weapon's calculateHitBase - several at one
       hex: the strongest, once). The change is the ENGINE's, on the gun's plain shot (AIView::reprice, or launched for a missile) with
       those orders standing and without them: the chance and each hit's damage move by as much, whatever else the shot carries. The shot
       unchanged when no caster's order is at its hex, or the engine cannot price it plainly. */
    private function cast($target, array $entry)
    {
        $shot = $entry['shot'];
        $active = array();
        $from = null;
        foreach ($this->hexWeaponsOf($target) as $weapon) {
            if (!($weapon instanceof NexusWaterCaster) || ($hex = $this->castHex($weapon)) === null) continue;
            if ($from === null) $from = $this->entryHex($entry);
            if (self::sameHex($from, $hex)) $active[] = $weapon;
        }
        if (count($active) == 0) return $shot;

        $unit = $entry['unit'];
        $weapon = $entry['weapon'];
        $ballistic = !empty($entry['ballistic']);
        $key = $target->id . ':' . $unit->id . ':' . $weapon->id . ':' . (int)$shot['mode'] . ':' . (int)$ballistic . ':' . (int)$from->q . ',' . (int)$from->r
            . ':' . implode(',', array_map('spl_object_id', $active));
        if (!array_key_exists($key, $this->casts)) {
            $price = function () use ($unit, $weapon, $target, $shot, $ballistic) {
                try {
                    return $ballistic ? $this->view->launched($unit, $weapon, $target, (int)$shot['mode']) : $this->view->reprice($unit, $weapon, $target, (int)$shot['mode']);
                } catch (Throwable $e) {
                    return null; //a shot the engine cannot price plainly keeps its own figures
                }
            };
            $with = $price();
            $kept = array();
            foreach ($active as $caster) {
                $kept[] = array($caster, $caster->fireOrders);
                $caster->fireOrders = array_values(array_filter($caster->fireOrders, function ($fire) { return (int)$fire->turn !== (int)$this->view->turn; }));
            }
            try {
                $without = $price();
            } finally {
                foreach ($kept as $k) $k[0]->fireOrders = $k[1];
            }
            $this->casts[$key] = ($with === null || $without === null) ? null
                : array('chance' => $with['chance'] - $without['chance'], 'perHit' => $with['perHit'] - $without['perHit'], 'needed' => $with['needed'] - $without['needed']);
        }
        $change = $this->casts[$key];
        if ($change === null) return $shot;
        $shot['chance'] = max(0, (int)$shot['chance'] + $change['chance']);
        $shot['perHit'] = max(0, $shot['perHit'] + $change['perHit']);
        if (isset($shot['needed'])) $shot['needed'] += $change['needed'];
        return $shot;
    }

    /* Firing::automateIntercept's allocation, for the orders of one unit's volley and the interceptors
       that may act on them (defenders()): each gun of each interceptor, in turn, to the shot where it
       stops the most damage (getBestInterception, ported), its figure added as addToInterceptionTotal adds it.
       addToInterceptionTotal itself is not called: its fireDefensively could spend an interceptor
       missile or charge a weapon, in a game that is only being imagined - what a weapon's own
       fireDefensively does to other shots is ported (the BLANKET ones' - blanket()). Fills each order's
       totalIntercept and numInterceptors. N6: first, a Chaff Launcher's order standing at a hex gives
       every shot from there at its ship its interception (as its calculateHitBase does in prepareFiring). */
    public function allocate(array $pool, array $orders): void
    {
        $this->allocateWith($pool, $orders);
    }

    /* N6: the server's ONE allocation - every interceptor of every unit in a list (automateIntercept), every order given to it - for
       orders at several units at once (the fire harness, which holds it to the real one). allocate() over defenders() is the same for a
       volley at one unit; with free interceptors a unit's own and a friend's may be shared between the volleys, as here. */
    public function allocateAll(array $orders)
    {
        $pool = array();
        foreach ($this->view->gamedata->ships as $unit) {
            if ($this->fights($unit)) $pool = array_merge($pool, $this->pool($unit));
        }
        usort($pool, array('Firing', 'compareInterceptAbility'));
        /* the orders as the server lists them - unit by unit, a unit's system by system (getAllFireOrders), a weapon's in the order given:
           an interceptor goes to the FIRST of shots it stops alike, and a free one may choose between shots at different units */
        $gamedata = $this->view->gamedata;
        $place = function (FireOrder $order) use ($gamedata) {
            $unit = $gamedata->getShipById($order->shooterid);
            return array($this->listed[(int)$order->shooterid], $this->view->mountIndex($unit, $unit->getSystemById($order->weaponid)));
        };
        usort($orders, function ($a, $b) use ($place) { return $place($a) <=> $place($b); });
        $this->allocateWith($pool, $orders);
    }

    private function allocateWith(array $pool, array $orders)
    {
        $gamedata = $this->view->gamedata;
        foreach ($orders as $order) {
            $order->totalIntercept = 0;
            $order->numInterceptors = 0;
        }

        /* W8: a Shredder's ATTACK (an order of its hex mode at a unit) reaches automateIntercept with the weapon no longer hex-targeted -
           AntimatterShredder::calculateHitBase leaves it so for that very reason (Weapon::getInterceptionMod gives a hex-targeted shot 0).
           The bot's view keeps the weapon as the page has it (AIView::engineHitBase puts it back), so for the allocation it is set as the
           engine has it, and put back after. */
        $unHexed = array();
        foreach ($orders as $order) {
            if ((int)$order->targetid === -1) continue;
            $weapon = $gamedata->getShipById($order->shooterid)->getSystemById($order->weaponid);
            if (!($weapon instanceof AntimatterShredder) || empty($weapon->hextargetArray[(int)$order->firingMode]) || isset($unHexed[spl_object_id($weapon)])) continue;
            $unHexed[spl_object_id($weapon)] = array($weapon, $weapon->hextarget, $weapon->hextargetArray);
            $weapon->hextarget = false;
            $weapon->hextargetArray[(int)$order->firingMode] = false;
        }
        try {
            $this->chaff($orders);
            $incoming = array();
            foreach ($orders as $order) {
                if ($order->needed - $order->totalIntercept > 0) $incoming[] = $order; //automateIntercept: a shot with no chance left is not in the list
            }
            if (count($incoming) > 0) $this->allocateGuns($gamedata, $pool, $incoming, $orders);
        } finally {
            foreach ($unHexed as $kept) {
                $kept[0]->hextarget = $kept[1];
                $kept[0]->hextargetArray = $kept[2];
            }
        }
    }

    /* N6: NexusChaffLauncher::calculateHitBase, for the orders here - each launcher of a unit fired at with an order this turn at a hex gives
       every shot at its ship from that hex (a direct one's shooter now, a ballistic's launch hex) its interception, as an interceptor does
       (numInterceptors counted); never a doNotIntercept weapon's, never a shooter with Advanced Sensors. */
    private function chaff(array $orders): void
    {
        $gamedata = $this->view->gamedata;
        $targets = array();
        foreach ($orders as $order) $targets[(int)$order->targetid] = true;
        foreach (array_keys($targets) as $id) {
            if ($id === -1) continue;
            $unit = $gamedata->getShipById($id);
            if ($unit === null) continue;
            foreach ($this->hexWeaponsOf($unit) as $launcher) {
                if (!($launcher instanceof NexusChaffLauncher) || ($hex = $this->castHex($launcher)) === null) continue;
                foreach ($orders as $order) {
                    if ((int)$order->targetid !== $id || ($order->type !== 'normal' && $order->type !== 'ballistic')) continue;
                    if (!self::sameHex($this->orderHex($order), $hex)) continue;
                    $shooter = $gamedata->getShipById($order->shooterid);
                    if ($shooter->isDestroyed() || $shooter->hasSpecialAbility('AdvancedSensors')) continue;
                    if ($shooter->getSystemById($order->weaponid)->doNotIntercept) continue;
                    $order->totalIntercept += $launcher->getInterceptionMod($gamedata, $order);
                    $order->numInterceptors++;
                }
            }
        }
    }

    /* allocate()'s loop: each gun of each interceptor to the incoming order where it stops the most. N6: a launcher whose chaff is fired
       intercepts nothing; a multiplied interceptor has its die's guns (guns()) and engages a shot once; an Interdictor a shot no other
       Interdictor has; a BLANKET interceptor's shot (a Sand Caster's, a Flak Cannon's) brings every other shot of that shooter at the same unit
       ($orders - all of them, as the server's getAllFireOrders) under it too. */
    private function allocateGuns(?TacGamedata $gamedata, array $pool, array $incoming, array $orders): void
    {
        $interdicted = array(); //order (spl_object_id) => engaged by an Interdictor
        foreach ($pool as $interceptor) {
            if ($interceptor instanceof NexusChaffLauncher && $this->castHex($interceptor) !== null) continue;
            $once = (self::multiplied($interceptor) !== null) ? array() : null; //orders it has engaged
            $interdictor = ($interceptor instanceof Interdictor);
            $guns = $this->guns($interceptor);
            for ($gun = 0; $gun < $guns; $gun++) {
                $best = null;
                $bestStopped = 0;
                foreach ($incoming as $order) {
                    if ($once !== null && isset($once[spl_object_id($order)])) continue;
                    if ($interdictor && isset($interdicted[spl_object_id($order)])) continue;
                    if (!$this->legal($interceptor, $order)) continue;
                    $mod = $interceptor->getInterceptionMod($gamedata, $order);
                    if ($mod <= 0) continue;

                    $before = $order->needed - $order->totalIntercept;
                    $after = max(0, $before - $mod);
                    $modifier = min(100, $before) - $after;
                    if ($modifier <= 0) $modifier = 0.1 * ($before - $after);
                    $stopped = $modifier * $this->weight($order);
                    if ($stopped > $bestStopped) {
                        $best = $order;
                        $bestStopped = $stopped;
                    }
                }
                if ($best === null) continue;
                $best->totalIntercept += $interceptor->getInterceptionMod($gamedata, $best);
                $best->numInterceptors++;
                if ($once !== null) $once[spl_object_id($best)] = true;
                if ($interdictor) $interdicted[spl_object_id($best)] = true;
                if (self::blankets($interceptor)) $this->blanket($gamedata, $interceptor, $best, $orders);
            }
        }
    }

    //N6: does $weapon intercept every shot of a shooter once it intercepts one (BLANKET)?
    private static function blankets(Weapon $weapon)
    {
        foreach (self::BLANKET as $class) if ($weapon instanceof $class) return true;
        return false;
    }

    /* N6: NexusSandCaster::fireDefensively (GromeFlakCannon's, OrieniFlakArray's) - having intercepted $intercepted, the weapon intercepts every other order of its shooter
       at the same unit (in the list or not), at its own figure (its getInterceptionMod: an uninterceptable shot's halved) - a doNotIntercept
       weapon's never, an uninterceptable one's only at the caster's own unit. */
    private function blanket($gamedata, Weapon $caster, FireOrder $intercepted, array $orders)
    {
        $own = (int)$caster->getUnit()->id;
        foreach ($orders as $order) {
            if ($order === $intercepted || (int)$order->shooterid !== (int)$intercepted->shooterid || (int)$order->targetid !== (int)$intercepted->targetid) continue;
            $weapon = $gamedata->getShipById($order->shooterid)->getSystemById($order->weaponid);
            if ($weapon->doNotIntercept) continue;
            if ($weapon->uninterceptable && (int)$order->targetid !== $own) continue;
            $order->totalIntercept += $caster->getInterceptionMod($gamedata, $order);
            $order->numInterceptors++;
        }
    }

    //Firing::isLegalIntercept, asked once per interceptor and kind of shot.
    private function legal(Weapon $interceptor, FireOrder $order): bool
    {
        $key = spl_object_id($interceptor) . ':' . $order->shooterid . ':' . $order->weaponid . ':' . $order->firingMode . ':' . $order->type . ':' . $order->targetid;
        if (!isset($this->legal[$key])) $this->legal[$key] = (bool)Firing::isLegalIntercept($this->view->gamedata, $interceptor, $order);
        return $this->legal[$key];
    }

    /* getBestInterception's estimate of what a shot would do - the figure an interceptor is given to
       the shot with the most of (ported: a shot's real damage is not the point here, the server's
       estimate of it is). The firing weapon is in the order's mode. */
    private function weight(FireOrder $order): int|float
    {
        $key = $order->shooterid . ':' . $order->weaponid . ':' . $order->firingMode . ':' . $order->chosenLocation . ':' . $order->targetid;
        if (isset($this->weights[$key])) return $this->weights[$key];

        $gamedata = $this->view->gamedata;
        $shooter = $gamedata->getShipById($order->shooterid);
        $target = $gamedata->getShipById($order->targetid);
        $weapon = $shooter->getSystemById($order->weaponid);

        $location = ($order->chosenLocation > 0) ? $order->chosenLocation : 0;
        if ($target instanceof FighterFlight) {
            $armour = $target->getSampleFighter()->getArmourComplete($target, $shooter, $weapon->weaponClass);
        } else {
            $armour = $target->getStructureSystem($location)->getArmourComplete($target, $shooter, $weapon->weaponClass);
        }
        $expected = max(0.5, (($weapon->minDamage + $weapon->maxDamage) / 2) - $armour);
        switch ($weapon->damageType) {
            case 'Flash':
                $expected = $expected * 1.25;
                break;
            case 'Raking':
                if ($expected > 10) $expected = min(10, $expected - $armour);
                break;
            case 'Piercing':
                $expected = $expected * 1.1;
                break;
            case 'Pulse':
                $expected = 0.5 * $expected * max(2, $weapon->maxpulses);
                break;
            case 'Standard':
                break;
            default:
                $expected = $expected * 0.9;
                break;
        }
        if ($weapon->maxDamage == 0) $expected = 10;
        $expected = max(0.1, $expected) * max(1, $weapon->shots);
        if ($order->calledid != -1) $expected = $expected * 1.1;

        return $this->weights[$key] = $expected;
    }
}

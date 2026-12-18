<?php
/**
 * The effects test page (effectsTest.php): a made-up game, never in the database, whose current turn
 * has one test case for each effect the client draws - a hit and a miss where the two take different
 * paths - plus damage, a system and a ship destroyed, an interception and jump points. game.php shows
 * it as a spectator sees a game, in the replay, so pressing Play draws them all; a check script
 * (scripts/effects-check.mjs) plays it in 2D, in 3D and on WebGL 1 and fails on any error.
 *
 * NO SHIP OR SYSTEM IS NAMED BY ID. Each case says what it needs - a weapon whose animation is
 * "ball", hex-targeted and ballistic, say - and the ship comes from the game's own classes: the
 * case's preferred class while it still has such a weapon, otherwise the first class by name that
 * has one (a search through every class, slower, only after the game changed). A case that no class
 * meets any more is listed in missing(): the page says so in its console, so the check fails and
 * names it, rather than quietly testing something else.
 *
 * Built from the real ship classes, fire orders, moves and damage entries, loaded the way
 * DBManager::getTacGamedata loads a game (onConstructed) and sent through TacGamedata::stripForJson,
 * so the client gets exactly what it gets from a real game.
 *
 * The client's effect paths (AllWeaponFireAgainstShipAnimation, HexTargetedWeaponFireAnimation):
 * laser; bolt (beams fall in it too); ball and torpedo; trail (missiles); hex-targeted ball and blink.
 */
class EffectsTestScenario
{
    const GAME_ID = -1;
    const TURN = 2;
    /** Fire: the replay of the current turn plays straight from the page's gamedata (no replay.php). */
    const PHASE = 3;

    const LEFT = 1;  // the shooters, facing east
    const RIGHT = 2; // the targets, facing west

    /**
     * The weapon cases. Each: what the weapon must be (animation, ballistic, hextarget: the three that
     * pick the client's path), whether the shot hits, and the class to use while it still qualifies.
     * hex: fired at a hex (offset from the target, in hexes) instead of at the target.
     * destroys: the hit destroys a system of the target (not its structure).
     */
    private static function weaponCases(): array
    {
        return array(
            'bolt hit' => array('animation' => 'bolt', 'ballistic' => false, 'hextarget' => false, 'hit' => true, 'prefer' => 'Bintak'),
            'bolt miss' => array('animation' => 'bolt', 'ballistic' => false, 'hextarget' => false, 'hit' => false, 'prefer' => 'Bintak'),
            'laser hit, destroys a system' => array('animation' => 'laser', 'ballistic' => false, 'hextarget' => false, 'hit' => true, 'destroys' => true, 'prefer' => 'Bintak'),
            'laser miss' => array('animation' => 'laser', 'ballistic' => false, 'hextarget' => false, 'hit' => false, 'prefer' => 'Bintak'),
            'beam hit' => array('animation' => 'beam', 'ballistic' => false, 'hextarget' => false, 'hit' => true, 'prefer' => 'AdvancedSeffensa'),
            'torpedo hit (ballistic)' => array('animation' => 'torpedo', 'ballistic' => true, 'hextarget' => false, 'hit' => true, 'prefer' => 'Bintak'),
            'missile hit (trail, ballistic)' => array('animation' => 'trail', 'ballistic' => true, 'hextarget' => false, 'hit' => true, 'prefer' => 'Demos'),
            'ball at a hex (ballistic)' => array('animation' => 'ball', 'ballistic' => true, 'hextarget' => true, 'hit' => true, 'hex' => array(-3, 1), 'prefer' => 'Bintak'),
            'blink at a hex' => array('animation' => 'blink', 'ballistic' => false, 'hextarget' => true, 'hit' => true, 'hex' => array(-2, -2), 'prefer' => 'DarkKnife'),
        );
    }

    /** @var array|null the built game and its report, once per request */
    private static $built = null;

    /** The game as JSON, as game.php inlines it. */
    public static function json(): string
    {
        $data = self::built()['gamedata']->stripForJson();
        return json_encode($data, JSON_NUMERIC_CHECK | JSON_PARTIAL_OUTPUT_ON_ERROR);
    }

    /** Each case and what plays it: [case => "Class: weapon"]. */
    public static function cases(): array
    {
        return self::built()['cases'];
    }

    /** The cases no ship class meets any more: [case => what it needs]. */
    public static function missing(): array
    {
        return self::built()['missing'];
    }

    private static function built(): array
    {
        if (self::$built === null) self::$built = self::build();
        return self::$built;
    }

    private static function build(): array
    {
        $gamedata = new TacGamedata(self::GAME_ID, self::TURN, self::PHASE, array(-1), -1, 'Effects test', 'ACTIVE', 0,
            '4.StarsBlue.jpg', -1, 'One of each weapon effect. Press Play.', '42x30', null);
        $gamedata->slots = array(
            1 => new PlayerSlot(self::LEFT, 1, 1, self::TURN, self::PHASE, 'Shooters', 0, -19, 0, 'box', 5, 30, 1, 'Shooters', 0, null),
            2 => new PlayerSlot(self::RIGHT, 2, 2, self::TURN, self::PHASE, 'Targets', 0, 18, 0, 'box', 5, 30, 1, 'Targets', 0, null),
        );
        $cases = array();
        $missing = array();
        $ships = array();
        $shipCases = array(); // ship id => the cases it plays (its name in the Order of Battle)
        $nextId = 1;
        $place = function ($class, $slot, $q, $r) use (&$ships, &$nextId) {
            $ship = self::ship($class, $nextId++, $slot, $q, $r, $slot === self::LEFT ? 0 : 3);
            $ships[] = $ship;
            return $ship;
        };
        $played = function ($ship, $case, $what) use (&$cases, &$shipCases) {
            $cases[$case] = $what;
            $shipCases[$ship->id][] = $case;
        };

        // the target: a warship with an interceptor (the interception case), else any warship
        $targetClass = self::findClass('Primus', function ($ship) { return self::interceptor($ship) !== null; });
        if ($targetClass === null) {
            $missing['interception'] = 'a ship with a weapon that intercepts';
            $targetClass = self::findClass('Primus', function ($ship) { return true; });
        }
        $target = $place($targetClass, self::RIGHT, 4, 0);

        // the shooters: one ship per class, each firing every case its class was picked for, in a column
        $shooters = array();
        $order = 0;
        $row = -3;
        foreach (self::weaponCases() as $name => $case) {
            $class = self::findClass($case['prefer'], function ($ship) use ($case) { return self::weaponFor($ship, $case) !== null; });
            if ($class === null) {
                $missing[$name] = "a weapon with animation \"{$case['animation']}\""
                    . ($case['ballistic'] ? ', ballistic' : ', not ballistic') . ($case['hextarget'] ? ', hex-targeted' : ', fired at a ship');
                continue;
            }
            if (!isset($shooters[$class])) {
                $shooters[$class] = $place($class, self::LEFT, -4, $row);
                $row += 2;
            }
            $shooter = $shooters[$class];
            $weapon = self::weaponFor($shooter, $case);
            $played($shooter, $name, $class . ': ' . $weapon->displayName);
            $type = $case['ballistic'] ? 'ballistic' : 'normal';
            if (isset($case['hex'])) {
                $at = $target->getLastMovement()->position;
                self::fire($order, $shooter, $weapon, null, $case['hit'], $type, $at->q + $case['hex'][0], $at->r + $case['hex'][1]);
                continue;
            }
            $fireOrderId = self::fire($order, $shooter, $weapon, $target, $case['hit'], $type);
            if (!$case['hit']) continue;
            $system = !empty($case['destroys']) ? self::destroyable($target) : null;
            if ($system !== null) {
                self::damage($target, $system, $system->maxhealth + 2, $fireOrderId, true);
            } else {
                self::damage($target, self::structure($target), 6, $fireOrderId, false);
            }
        }

        // interception: the target's interceptor against the first direct shot at it
        $interceptor = self::interceptor($target);
        $firstShot = self::firstShotAt($target, $ships);
        if ($interceptor !== null && $firstShot !== null) {
            $interceptor->setFireOrder(new FireOrder(++$order, 'intercept', $target->id, $firstShot->id, $interceptor->id, -1,
                self::TURN, 1, 0, 0, 1, 0, 0, 0, 0, null, -1));
            $played($target, 'interception', $targetClass . ': ' . $interceptor->displayName);
        } elseif ($interceptor !== null) {
            $missing['interception'] = 'a direct shot at the target to intercept';
        }

        // a ship destroyed: a shooter's idle direct-fire weapon through a second target's primary structure
        $victimClass = self::findClass('Demos', function ($ship) { return true; });
        $victim = $place($victimClass, self::RIGHT, 4, 3);
        $killer = self::killer($ships);
        if ($killer !== null) {
            $structure = self::structure($victim);
            self::damage($victim, $structure, $structure->maxhealth + 10, self::fire($order, $killer[0], $killer[1], $victim, true, 'normal'), true);
            $played($victim, 'ship destroyed', $victimClass);
        } else {
            $missing['ship destroyed'] = 'a shooter with a direct-fire weapon left over';
        }

        // a jump: a ship with a jump engine moves two hexes east into its jump point and jumps out; the jump point collapses
        $jumperClass = self::findClass('Gquan', function ($ship) { return $ship->getSystemByName('JumpEngine') !== null; });
        if ($jumperClass !== null) {
            $jumper = $place($jumperClass, self::LEFT, -5, 5);
            foreach (array(array(-4, 5, 'move'), array(-3, 5, 'move'), array(-3, 5, 'end')) as $k => $step) {
                $jumper->setMovement(new MovementOrder($jumper->id * 10 + 3 + $k, $step[2], new OffsetCoordinate($step[0], $step[1]),
                    0, 0, 5, 0, 0, 0, self::TURN, 0, 1));
            }
            $vortex = $place('SpawnJumpPoint', self::LEFT, -3, 5);
            self::face($vortex, 3); // the jump point faces the ship coming in
            $vortex->spawned = 1;
            $vortex->removed = true;
            $vortex->removedTurn = self::TURN + 1; // collapses at the end of this turn
            $vortex->vortexHolderId = $jumper->id;
            $vortex->name = 'jump point';
            // as Movement::applyJumpOut leaves a ship that jumped: its primary structure "destroyed" by the jump
            $structure = self::structure($jumper);
            $structure->setDamage(new DamageEntry(900, $jumper->id, self::GAME_ID, self::TURN, $structure->id, 0, 0, 0, -1, 1, 0, '', 'HyperspaceJump'));
            $played($jumper, 'jump out, jump point collapses', $jumperClass);
        } else {
            $missing['jump out, jump point collapses'] = 'a ship with a jump engine';
        }

        // a jump point exit forming at the end of this turn, opened by the target
        $exit = $place('SpawnJumpPointExit', self::RIGHT, 2, -4);
        $exit->spawned = self::TURN + 1;
        $exit->vortexHolderId = $target->id;
        $played($exit, 'jump point exit forms', 'SpawnJumpPointExit');

        // each ship's name says what it is there for
        foreach ($ships as $ship) {
            if (isset($shipCases[$ship->id])) $ship->name = implode(', ', $shipCases[$ship->id]);
        }
        $target->name = 'target' . ($target->name !== '' ? ': ' . $target->name : '');

        $gamedata->setShips($ships);
        // as DBManager::getTacGamedata after loading: among other things each system's destroyed flag from its damage
        $gamedata->onConstructed();
        return array('gamedata' => $gamedata, 'cases' => $cases, 'missing' => $missing);
    }

    /** A weapon in the sense of the cases: a gun, not a jump engine or a ramming attack. */
    private static function isGun($system): bool
    {
        return $system instanceof Weapon && !($system instanceof JumpEngine) && !($system instanceof RammingAttack);
    }

    /** The case's weapon on the ship, by what it is (as built: firing mode 1), or null. */
    private static function weaponFor($ship, array $case)
    {
        foreach ($ship->systems as $system) {
            if (!self::isGun($system)) continue;
            if ($system->animation !== $case['animation']) continue;
            if ((bool)$system->ballistic !== $case['ballistic'] || (bool)$system->hextarget !== $case['hextarget']) continue;
            return $system;
        }
        return null;
    }

    /** A direct-fire weapon of the ship that intercepts, or null. */
    private static function interceptor($ship)
    {
        foreach ($ship->systems as $system) {
            if (self::isGun($system) && $system->intercept > 0 && !$system->ballistic && !$system->hextarget) return $system;
        }
        return null;
    }

    /** A system the target can lose without its structure: its first gun that is not the interceptor, or null. */
    private static function destroyable($ship)
    {
        $interceptor = self::interceptor($ship);
        foreach ($ship->systems as $system) {
            if (self::isGun($system) && $system !== $interceptor) return $system;
        }
        return null;
    }

    /** The first direct shot at the ship (what its interceptor intercepts), or null. */
    private static function firstShotAt($target, array $ships)
    {
        foreach ($ships as $ship) {
            foreach ($ship->systems as $system) {
                foreach ($system->fireOrders as $fireOrder) {
                    if ($fireOrder->targetid == $target->id && $fireOrder->type === 'normal') return $fireOrder;
                }
            }
        }
        return null;
    }

    /** A shooter's direct-fire weapon not yet firing: [ship, weapon], or null. */
    private static function killer(array $ships): ?array
    {
        foreach ($ships as $ship) {
            if ($ship->team !== self::LEFT) continue;
            foreach ($ship->systems as $system) {
                if (self::isGun($system) && !$system->ballistic && !$system->hextarget && empty($system->fireOrders)
                    && in_array($system->animation, array('laser', 'bolt', 'beam'), true)) return array($ship, $system);
            }
        }
        return null;
    }

    /**
     * The class to use for a need: the preferred one while it meets it, otherwise the first warship
     * class by name that does (every class built in turn: slow, only after the game changed), or null.
     */
    private static function findClass(string $preferred, callable $need): ?string
    {
        $ship = self::blueprint($preferred);
        if ($ship !== null && $need($ship)) return $preferred;
        $names = ShipLoader::getShipClassnames();
        sort($names);
        foreach ($names as $name) {
            $ship = self::blueprint($name);
            if ($ship !== null && $need($ship)) return get_class($ship);
        }
        return null;
    }

    /** A warship of the class (not a flight, base, mine or terrain), or null. */
    private static function blueprint(string $class)
    {
        if (!class_exists($class)) return null;
        try {
            $ship = new $class(1, 1, 'x', 1);
        } catch (Throwable $e) {
            return null;
        }
        if (!($ship instanceof BaseShip) || $ship instanceof FighterFlight || $ship instanceof Terrain || $ship->base || $ship->mine) return null;
        return $ship;
    }

    private static function fire(&$order, $shooter, $weapon, $target, $hit, $type, $x = 0, $y = 0)
    {
        $order++;
        $fireOrder = new FireOrder($order, $type, $shooter->id, $target ? $target->id : -1, $weapon->id, -1, self::TURN, 1,
            50, $hit ? 10 : 90, 1, $hit ? 1 : 0, 0, $x, $y, null, $order);
        $fireOrder->notes = 'effects test';
        $weapon->setFireOrder($fireOrder);
        return $fireOrder->id;
    }

    private static function damage($ship, $system, $amount, $fireOrderId, $destroyed): void
    {
        static $id = 0;
        $system->setDamage(new DamageEntry(++$id, $ship->id, self::GAME_ID, self::TURN, $system->id,
            $amount, 2, 0, $fireOrderId, $destroyed ? 1 : 0, 0, '', null));
    }

    /** The ship's primary structure (location 0). */
    private static function structure($ship)
    {
        foreach ($ship->systems as $system) {
            if ($system instanceof Structure && $system->location == 0) return $system;
        }
        throw new Exception("no primary structure on {$ship->phpclass}");
    }

    private static function ship($class, $id, $slot, $q, $r, $heading)
    {
        $ship = new $class($id, $slot, '', $slot);
        $ship->team = $slot;
        $ship->iniative = $id * 10; // as the initiative roll leaves it (a number; "N/A" means not rolled)
        $position = new OffsetCoordinate($q, $r);
        $ship->setMovement(new MovementOrder($id * 10 + 1, 'start', $position, 0, 0, 5, $heading, $heading, 0, 1, 0, 0));
        $ship->setMovement(new MovementOrder($id * 10 + 2, 'deploy', $position, 0, 0, 5, $heading, $heading, 0, 1, 0, 0));
        return $ship;
    }

    /** Turns a ship placed by ship() to face another way. */
    private static function face($ship, int $heading): void
    {
        foreach ($ship->movement as $move) {
            $move->heading = $heading;
            $move->facing = $heading;
        }
    }
}

<?php
/**
 * A ship variant: a list of changes over a PHP ship class (SHIP_VARIANTS_PLAN.md).
 *
 *   { "base": "Gkarith",
 *     "ship":    { "forwardDefense": 14, "pointCost": 520, "hitChart": {...} },
 *     "remove":  [12],
 *     "change":  { "9":  { "args": [4, 12, 0, 4, 1] } },
 *     "replace": { "14": { "class": "MediumPulse", "args": [3, 6, 3, 90, 270], "location": 2 } },
 *     "add":     [ { "id": 500, "class": "LightPulse", "args": [2, 4, 2, 270, 90], "location": 1 } ] }
 *
 * build() constructs the base class with this variant active: BaseShip::addSystem() hands each system the
 * class adds to onAddSystem(), which leaves it out (remove), rebuilds it from new constructor arguments
 * (change: same class) or puts another system under its id (replace). After the constructor the added
 * systems are mounted (ids 500-999) and the ship values set. Then checks that the class code did not use
 * a changed system after adding it (see afterConstruct()). Every problem is collected; build() throws
 * a ShipVariantException listing them all, check() returns them.
 *
 * Values the class code sets on a system BEFORE adding it (`$x = new Thruster(...); $x->foo = 1;
 * $this->addFrontSystem(9, $x);`) would be lost by a change or replace. So while a variant is built every
 * system made records the arguments it was made with (onNewSystem(), from ShipSystem::__construct), and a
 * system that `new Class(...those arguments)` does not rebuild exactly is locked.
 *
 * describe() is the editor's view of a class: every system with its arguments, parameter names and lock.
 */
class ShipVariant
{
    /** The variant being built; BaseShip::addSystem() calls onAddSystem() while it is set. */
    public static $building = null;

    /** Ship values a variant may set, and their kind. */
    const SHIP_VALUES = array(
        'shipClass' => 'string', 'pointCost' => 'int',
        'forwardDefense' => 'int', 'sideDefense' => 'int',
        'turncost' => 'number', 'turndelaycost' => 'number', 'accelcost' => 'number',
        'rollcost' => 'number', 'pivotcost' => 'number',
        'iniativebonus' => 'int', 'hitChart' => 'hitChart',
    );

    /** Systems a variant may not touch, nor add: they are not built from their constructor arguments
        alone, or other systems are wired to them (subclasses included). */
    const LOCKED_CLASSES = array(
        'Structure', 'RammingAttack', 'Magazine', 'AmmoMagazine', 'DiffuserTendril', 'EnergyDiffuser',
        'BioDrive', 'BioThruster', 'TrekImpulseDrive', 'TrekImpulseDriveKelly', 'NacelleKelly',
        'TrekShieldProjection', 'TrekShieldProjector', 'Fighter',
    );

    private $def;
    private $errors = array();
    private $ship = null;
    private $seen = array();      // ids the class added
    private $originals = array(); // id => [the class's own system, its state when added, op]
    private $madeWith;            // system => the arguments of `new Class(...)`, as made (onNewSystem)
    private $describing = null;   // describe(): id => [system, location, its state when added, arguments]

    /** Locked classes a variant may still CHANGE - new arguments, same class - but not remove, replace or add
        (the class itself only, not its subclasses). A section's Structure: the game takes each section's first
        Structure as its own (getStructureSystem), and adding the primary one adds the Ramming Attack, so the
        sections keep theirs; their armour and boxes are plain arguments. An outer Structure
        (Structure::createAsOuter: arcs and tag set after construction) stays locked: it does not rebuild. */
    const CHANGE_ONLY_CLASSES = array('Structure');

    public static function isChangeOnly($className) {
        foreach (self::CHANGE_ONLY_CLASSES as $c) if (strcasecmp($className, $c) === 0) return true;
        return false;
    }

    private function __construct(array $def) { $this->def = $def; $this->madeWith = new SplObjectStorage(); }

    /** The ship this variant describes. Throws ShipVariantException with every problem found. */
    public static function build(array $def, ...$constructorArgs) {
        $variant = new ShipVariant($def);
        $ship = $variant->run($constructorArgs ?: array(0, 0, '', 0));
        if ($variant->errors) throw new ShipVariantException($variant->errors);
        return $ship;
    }

    /** Every problem with this variant (none: an empty array). */
    public static function check(array $def) {
        $variant = new ShipVariant($def);
        $variant->run(array(0, 0, '', 0));
        return $variant->errors;
    }

    /** A game's ship: the plain PHP class when $version is null, else the variant version
        (['id' => version id, 'definition' => array]), which must be a variant of $phpclass. */
    public static function construct($phpclass, $version, ...$constructorArgs) {
        if ($version === null) return new $phpclass(...$constructorArgs);
        if (($version['definition']['base'] ?? null) !== $phpclass) {
            throw new ShipVariantException(array("version {$version['id']} is not a variant of $phpclass"));
        }
        $ship = self::build($version['definition'], ...$constructorArgs);
        $ship->variantVersionId = (int)$version['id'];
        $ship->variantDefinition = $version['definition'];
        return $ship;
    }

    /** A fresh ship built as $ship was: its PHP class, or its variant version. For what the hull itself offers
        (limits, prices), which a loaded or posted ship no longer shows (FleetPrice, Officers). */
    public static function fresh(BaseShip $ship, string $name = 'offers'): BaseShip {
        $version = $ship->variantVersionId === null ? null : array('id' => $ship->variantVersionId, 'definition' => $ship->variantDefinition);
        return self::construct(get_class($ship), $version, -1, -1, $name, -1);
    }

    /** Ship id => version, for the variant ships among $ships (as ShipPayload::buildShips takes it). */
    public static function versionsOf($ships) {
        $out = array();
        foreach ($ships as $ship) {
            if ($ship->variantVersionId !== null) $out[(int)$ship->id] = array('id' => $ship->variantVersionId, 'definition' => $ship->variantDefinition);
        }
        return $out;
    }

    /** The editor's view of a ship class (SHIP_VARIANTS_PLAN.md step 5): its ship values, hull locations, and
        every system with the arguments it was made with, its constructor's parameters, and why it is locked
        (null: a variant may remove, change or replace it). Throws ShipVariantException if it does not build. */
    public static function describe($phpclass) {
        $variant = new ShipVariant(array('base' => $phpclass));
        $variant->describing = array();
        $ship = $variant->run(array(0, 0, '', 0));
        if ($ship === null) throw new ShipVariantException($variant->errors ?: array("$phpclass does not build"));

        $systems = array();
        foreach ($variant->describing as $id => list($system, $loc, $state, $args, $why)) {
            $class = get_class($system);
            if ($why === null && self::stateOf($system) !== $state) $why = 'the ship class changes it after adding it';
            elseif ($why === null && ($where = $variant->findReference($ship, $system)) !== null) $why = "the ship class links it from $where";
            $systems[] = array(
                'id' => $id, 'class' => $class, 'name' => $system->displayName ?? $system->name ?? $class,
                'hitChartName' => $system->hitChartName ?? null, //the hit chart may name it by this too (getSystemsByNameLoc)
                'location' => $loc, 'args' => $args, 'params' => self::paramsOf($class), 'locked' => $why,
                'changeOnly' => $why === null && self::isChangeOnly($class),
            );
        }
        $values = array();
        foreach (array_keys(self::SHIP_VALUES) as $name) $values[$name] = $ship->$name ?? null;
        return array('base' => $phpclass, 'faction' => $ship->faction, 'ship' => $values,
            'locations' => array_keys($variant->hullLocations($ship)), 'systems' => $systems,
            'chartTargets' => self::chartTargets($ship));
    }

    /** What a hit chart entry can name on a built ship (getSystemsByNameLoc, getSystemsByTag): `sections`, each hull
        location's system names (displayName and hitChartName) - a plain entry there, or "loc:name" from another
        section; `tags`, the systems' tags - with every name, a "TAG:name" entry. Structure and Primary are the
        editor's to add. */
    public static function chartTargets($ship) {
        $sections = array();
        foreach (array_keys((new ShipVariant(array()))->hullLocations($ship)) as $loc) $sections[$loc] = array();
        $tags = array();
        foreach ($ship->systems as $system) {
            foreach ($system->getTags() as $tag) $tags[$tag] = true;
            if (!isset($sections[$system->location])) continue;
            foreach (array($system->displayName ?? null, $system->hitChartName ?? null) as $name) {
                if (is_string($name) && $name !== '') $sections[$system->location][$name] = true;
            }
        }
        foreach ($sections as $loc => $names) $sections[$loc] = array_keys($names);
        return array('sections' => (object)$sections, 'tags' => array_keys($tags));
    }

    /** The system classes the editor offers to add or put in with replace, with their constructors' parameters:
        not locked, not abstract, and not a family's base class (no name of its own). */
    public static function systemClasses() {
        $out = array();
        foreach (self::autoloadedClasses() as $class) {
            if (!is_subclass_of($class, 'ShipSystem') || self::isLocked($class)) continue;
            $reflection = new ReflectionClass($class);
            if ($reflection->isAbstract()) continue;
            $defaults = $reflection->getDefaultProperties();
            if (empty($defaults['name']) || empty($defaults['displayName'])) continue; //a family's base (Weapon, Pulse, ...), not a system
            $out[$reflection->getName()] = self::paramsOf($reflection->getName());
        }
        ksort($out);
        return $out;
    }

    /** The names a hit chart can use for a system of each class systemClasses() lists: [displayName, hitChartName|null]
        as the class declares them (getSystemsByNameLoc matches either). */
    public static function systemClassNames() {
        $out = array();
        foreach (array_keys(self::systemClasses()) as $class) {
            $d = (new ReflectionClass($class))->getDefaultProperties();
            $out[$class] = array($d['displayName'], $d['hitChartName'] ?? null);
        }
        return $out;
    }

    /** A constructor's parameters: [{name, default?}], `default` only on an optional one with a known default. */
    public static function paramsOf($class) {
        $constructor = (new ReflectionClass($class))->getConstructor();
        $out = array();
        foreach ($constructor ? $constructor->getParameters() : array() as $p) {
            $param = array('name' => $p->getName());
            if ($p->isDefaultValueAvailable()) {
                try { $param['default'] = $p->getDefaultValue(); } catch (\Throwable $e) { /* a constant it cannot read */ }
            }
            $out[] = $param;
        }
        return $out;
    }

    /** Class names the autoloader knows (source/autoload.php's classmap, lower case), ship files left out
        (no system is defined there, and loading every ship is slow and heavy). */
    private static function autoloadedClasses() {
        $source = file_get_contents(dirname(__DIR__, 3) . '/autoload.php');
        preg_match_all("/^\s*'([a-z0-9_]+)' => '([^']*)'/m", $source, $m, PREG_SET_ORDER);
        $names = array();
        foreach ($m as list(, $name, $path)) if (strpos($path, '/model/ships/') === false) $names[] = $name;
        return array_filter($names, function ($c) {
            ob_start();
            try { return class_exists($c); } catch (\Throwable $e) { return false; } finally { ob_end_clean(); }
        });
    }

    public static function isLocked($className) {
        foreach (self::LOCKED_CLASSES as $locked) {
            if (strcasecmp($className, $locked) === 0 || is_subclass_of($className, $locked)) return true;
        }
        return false;
    }

    private function error($message) { $this->errors[] = $message; }

    // ------------------------------------------------------------------ build

    private function run(array $constructorArgs) {
        if (!$this->checkShape()) return null;
        if (self::$building !== null) throw new LogicException('ShipVariant::build is not re-entrant');
        $base = $this->def['base'];
        self::$building = $this;
        try {
            ob_start(); //some ship files echo stray bytes
            try {
                $ship = new $base(...$constructorArgs);
            } finally {
                ob_end_clean();
            }
            $this->afterConstruct($ship);
        } catch (\Throwable $e) {
            $this->error('building it failed: ' . $e->getMessage());
            return null;
        } finally {
            self::$building = null;
        }
        return $ship;
    }

    /** Called by BaseShip::addSystem() for each system the class adds. Returns [system, location] to
        register, or null to leave it out. */
    public function onAddSystem($ship, $id, $system, $loc) {
        if ($this->ship === null) $this->ship = $ship;
        if ($ship !== $this->ship) return array($system, $loc); //another ship built inside the constructor
        $this->seen[$id] = true;
        if ($this->describing !== null) {
            // every system as if changed to its own arguments: the class's system is kept aside, untouched by
            // the mounting, and a copy is mounted, so afterwards describe() checks it as a change would
            $why = self::isLocked(get_class($system)) && !self::isChangeOnly(get_class($system)) ? 'its kind of system is locked' : $this->notRebuildable($system);
            $this->describing[$id] = array($system, $loc, self::stateOf($system), $this->madeWith[$system] ?? null, $why);
            if ($why !== null) return array($system, $loc);
            $copy = $this->scratchCopy($system);
            foreach (self::KEPT_ON_CHANGE as $name) $copy->$name = $system->$name;
            return array($copy, $loc);
        }
        $op = $this->opFor($id);
        if ($op === null) return array($system, $loc);

        if (self::isLocked(get_class($system)) && !($op === 'change' && self::isChangeOnly(get_class($system)))) {
            $this->error("$op $id: " . get_class($system) . (self::isChangeOnly(get_class($system)) ? ' may only be changed' : ' is locked'));
            return array($system, $loc);
        }
        $this->originals[$id] = array($system, self::stateOf($system), $op);
        if ($op === 'remove') return null;
        if (($why = $this->notRebuildable($system)) !== null) {
            $this->error("$op $id: $why - locked");
            return array($system, $loc);
        }
        if ($op === 'change') {
            $new = $this->makeSystem("change $id", get_class($system), $this->def['change'][$id]['args'], true);
            if ($new !== null) foreach (self::KEPT_ON_CHANGE as $name) $new->$name = $system->$name;
        } else {
            $spec = $this->def['replace'][$id];
            $new = $this->makeSystem("replace $id", $spec['class'], $spec['args']);
            if (isset($spec['location'])) $loc = $spec['location'];
        }
        return array($new ?? $system, $loc);
    }

    private function opFor($id) {
        if (in_array($id, $this->def['remove'] ?? array(), true)) return 'remove';
        if (isset($this->def['change'][$id])) return 'change';
        if (isset($this->def['replace'][$id])) return 'replace';
        return null;
    }

    private function afterConstruct($ship) {
        if ($this->ship === null) $this->ship = $ship; //a class that adds no systems
        foreach (array('change', 'replace') as $op) {
            foreach (array_keys($this->def[$op] ?? array()) as $id) {
                if (!isset($this->seen[$id])) $this->error("$op $id: the ship has no system $id");
            }
        }
        // a remove of an id the class no longer has is fine: that system is gone anyway

        // The class code must not have used a system after adding it: changed after the add call (a
        // change or replace would lose that), or linked from another system or from the ship.
        foreach ($this->originals as $id => list($original, $state, $op)) {
            if (self::stateOf($original) !== $state) {
                $this->error("$op $id: the ship class changes this system after adding it - locked");
            } elseif (($where = $this->findReference($ship, $original)) !== null) {
                $this->error("$op $id: the ship class links it from $where - locked");
            }
        }

        $locations = $this->hullLocations($ship);
        foreach ($this->def['add'] ?? array() as $n => $spec) {
            $loc = $spec['location'];
            if (!isset($locations[$loc])) { $this->error("add {$spec['id']}: no location $loc on this hull"); continue; }
            $system = $this->makeSystem("add {$spec['id']}", $spec['class'], $spec['args']);
            if ($system === null) continue;
            try {
                $ship->addVariantSystem($spec['id'], $system, $loc);
            } catch (\InvalidArgumentException $e) {
                $this->error("add {$spec['id']}: " . $e->getMessage());
            }
        }
        foreach ($this->def['replace'] ?? array() as $id => $spec) {
            if (isset($spec['location']) && !isset($locations[$spec['location']])) {
                $this->error("replace $id: no location {$spec['location']} on this hull");
            }
        }

        foreach ($this->def['ship'] ?? array() as $name => $value) $ship->$name = $value;
        $this->checkHitChart($ship, $locations);
    }

    /** Called by ShipSystem::__construct while a variant is built: records the arguments the system was
        made with - those of the outermost constructor call on it, the `new Class(...)`. PHP reports a
        parameter's CURRENT value, so a constructor that reassigns one before calling its parent records
        the new value: notRebuildable() finds that out. */
    public function onNewSystem($system) {
        $args = null;
        foreach (debug_backtrace(DEBUG_BACKTRACE_PROVIDE_OBJECT, 16) as $frame) {
            if (($frame['function'] ?? '') === '__construct' && ($frame['object'] ?? null) === $system) $args = $frame['args'] ?? array();
        }
        if ($args !== null) $this->madeWith[$system] = array_values($args);
    }

    /** Why `new Class(...the arguments it was made with)` would not be this system, or null when it would. */
    private function notRebuildable($system) {
        $args = $this->madeWith[$system] ?? null;
        if ($args === null) return 'its constructor arguments are not known';
        foreach ($args as $a) if (!self::plainValue($a, 0)) return 'it is made with arguments that are not plain values';
        try {
            $copy = $this->scratchCopy($system);
        } catch (\Throwable $e) {
            return 'it cannot be rebuilt from its arguments';
        }
        return self::plainState($copy) === self::plainState($system) ? null : 'the ship class sets values on it beyond its arguments';
    }

    /** `new Class(...the arguments it was made with)`, not recorded. */
    private function scratchCopy($system) {
        $class = get_class($system);
        $saved = self::$building;
        self::$building = null;
        try { return new $class(...$this->madeWith[$system]); } finally { self::$building = $saved; }
    }

    /** Properties a class may set on a system before adding it that a `change` carries over to the rebuilt
        system (its label: "Cargo Bay A"), so they do not lock it. */
    const KEPT_ON_CHANGE = array('displayName');

    /** A system's state with other objects by class only (stateOf() also tells them apart), to compare a
        copy; KEPT_ON_CHANGE left out. */
    private static function plainState($system) {
        $flat = function ($value, $depth) use (&$flat) {
            if (is_object($value)) return '#' . get_class($value);
            if (!is_array($value) || $depth > 6) return $value;
            $out = array();
            foreach ($value as $k => $v) $out[$k] = $flat($v, $depth + 1);
            return $out;
        };
        $props = (array)$system;
        foreach (self::KEPT_ON_CHANGE as $name) unset($props[$name]);
        return md5(serialize($flat($props, 0)));
    }

    /** `new $class(...$args)`, or null with an error. */
    /** $changing: a change (same class) - a change-only class may be made. */
    private function makeSystem($what, $class, array $args, $changing = false) {
        if (!$this->checkSystemClass($what, $class, $args, $changing)) return null;
        try {
            return new $class(...$args);
        } catch (\Throwable $e) {
            $this->error("$what: new $class(...) failed: " . $e->getMessage());
            return null;
        }
    }

    private function checkSystemClass($what, $class, $args, $changing = false) {
        if (!is_string($class) || !preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $class) || !class_exists($class)
            || !is_subclass_of($class, 'ShipSystem')) {
            $this->error("$what: " . var_export($class, true) . ' is not a ship system class');
            return false;
        }
        $reflection = new ReflectionClass($class);
        if ($reflection->isAbstract()) { $this->error("$what: $class is abstract"); return false; }
        if (self::isLocked($class) && !($changing && self::isChangeOnly($class))) { $this->error("$what: $class is locked"); return false; }
        $constructor = $reflection->getConstructor();
        $min = $constructor ? $constructor->getNumberOfRequiredParameters() : 0;
        $max = !$constructor ? 0 : ($constructor->isVariadic() ? PHP_INT_MAX : $constructor->getNumberOfParameters());
        if (count($args) < $min || count($args) > $max) {
            $this->error("$what: $class takes " . ($min === $max ? $min : "$min.." . ($max === PHP_INT_MAX ? '' : $max))
                . ' arguments, not ' . count($args));
            return false;
        }
        return true;
    }

    /** Where the ship or one of its systems still holds $object, or null. */
    private function findReference($ship, $object) {
        if (self::holds((array)$ship, $object, 0, array('systems'))) return 'the ship';
        foreach ($ship->systems as $id => $system) {
            if ($system === $object) return "system $id";
            if (self::holds((array)$system, $object, 0, array('unit'))) return "system $id";
        }
        return null;
    }

    private static function holds($value, $object, $depth, $skip = array()) {
        if ($value === $object) return true;
        if ($depth > 4) return false;
        if (is_array($value)) {
            foreach ($value as $key => $v) {
                $name = is_string($key) ? preg_replace('/^\0[^\0]*\0/', '', $key) : $key;
                if ($depth === 0 && in_array($name, $skip, true)) continue;
                if ((is_array($v) || $v === $object) && self::holds($v, $object, $depth + 1)) return true;
            }
        }
        return false;
    }

    /** A system's state, for "did it change?": its properties, other objects by class and identity. */
    private static function stateOf($system) {
        return md5(serialize(self::flatten((array)$system, 0)));
    }

    private static function flatten($value, $depth) {
        if (is_object($value)) return '#' . get_class($value) . '@' . spl_object_id($value);
        if (!is_array($value) || $depth > 6) return $value;
        $out = array();
        foreach ($value as $k => $v) $out[$k] = self::flatten($v, $depth + 1);
        return $out;
    }

    private function hullLocations($ship) {
        $locations = array(0 => true);
        foreach ($ship->getLocations() as $line) if (isset($line['loc'])) $locations[(int)$line['loc']] = true;
        return $locations;
    }

    // ------------------------------------------------------------------ hit chart

    /** Entries that name no system are an error, unless the base class has the same entry broken. */
    private function checkHitChart($ship, $locations) {
        if (!isset($this->def['ship']['hitChart']) && empty($this->def['remove']) && empty($this->def['replace'])) return;
        foreach (array_keys($ship->hitChart) as $loc) {
            if (!isset($locations[$loc])) $this->error("hitChart: no location $loc on this hull");
        }
        $broken = self::brokenChartEntries($ship);
        if (!$broken) return;
        $base = $this->def['base'];
        ob_start();
        try { $plain = new $base(0, 0, '', 0); } finally { ob_end_clean(); }
        $alreadyBroken = array_flip(self::brokenChartEntries($plain));
        foreach ($broken as $entry) {
            if (!isset($alreadyBroken[$entry])) $this->error("hitChart: $entry names no system there");
        }
    }

    private static function brokenChartEntries($ship) {
        $broken = array();
        foreach ($ship->hitChart as $loc => $chart) {
            foreach ($chart as $name) {
                if ($name === 'Primary' && $loc != 0) continue;
                if (strpos($name, 'TAG:') === 0) { //by tag or name, from any direction (the arc is the hit's)
                    if (self::anyTagged($ship, substr($name, 4))) continue;
                } elseif (count($ship->getSystemsByNameLoc($name, $loc, 0, true)) > 0) continue;
                $broken[] = "location $loc \"$name\"";
            }
        }
        return array_values(array_unique($broken));
    }

    /** Whether a TAG: entry finds a system on some arc: one with that tag, or of that displayName (getSystemsByTag). */
    private static function anyTagged($ship, $tag) {
        foreach ($ship->systems as $system) {
            if (strcasecmp((string)($system->displayName ?? ''), $tag) === 0 || $system->checkTag($tag)) return true;
        }
        return false;
    }

    // ------------------------------------------------------------------ shape

    /** The definition's form: known keys, types, id ranges, one operation per id. */
    private function checkShape() {
        $d = $this->def;
        foreach (array_keys($d) as $key) {
            if (!in_array($key, array('base', 'ship', 'remove', 'change', 'replace', 'add'), true)) $this->error("unknown key \"$key\"");
        }
        $base = $d['base'] ?? null;
        if (!is_string($base) || !preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $base) || !class_exists($base)
            || !is_subclass_of($base, 'BaseShip') || (new ReflectionClass($base))->isAbstract()) {
            $this->error('base ' . var_export($base, true) . ' is not a ship class');
        } elseif (is_a($base, 'FighterFlight', true)) { //the base class FighterFlight too
            $this->error("base $base is a flight: flights cannot have variants yet");
        }

        foreach ($d['ship'] ?? array() as $name => $value) $this->checkShipValue($name, $value);
        if (isset($d['ship']) && !is_array($d['ship'])) $this->error('ship must be an object');

        $used = array();
        $classId = function ($id, $op) use (&$used) {
            if (!is_int($id) || $id < 0 || $id > BaseShip::MAX_CLASS_SYSTEM_ID) {
                $this->error("$op: " . var_export($id, true) . ' is not a ship class system id (0..' . BaseShip::MAX_CLASS_SYSTEM_ID . ')');
                return;
            }
            if (isset($used[$id])) $this->error("$op $id: id $id already has a $used[$id]");
            else $used[$id] = $op;
        };
        if (isset($d['remove']) && (!is_array($d['remove']) || !array_is_list($d['remove']))) $this->error('remove must be a list of ids');
        else foreach ($d['remove'] ?? array() as $id) $classId($id, 'remove');
        foreach (array('change', 'replace') as $op) {
            if (!isset($d[$op])) continue;
            if (!is_array($d[$op])) { $this->error("$op must be an object keyed by id"); continue; }
            foreach ($d[$op] as $id => $spec) {
                $classId($id, $op);
                $allowed = $op === 'change' ? array('args') : array('class', 'args', 'location');
                if (!is_array($spec) || array_diff(array_keys($spec), $allowed)) { $this->error("$op $id: only " . implode(', ', $allowed)); continue; }
                $this->checkArgs("$op $id", $spec['args'] ?? null);
                if ($op === 'replace' && !is_string($spec['class'] ?? null)) $this->error("replace $id: class missing");
                if (isset($spec['location']) && !is_int($spec['location'])) $this->error("replace $id: location must be an int");
            }
        }
        if (isset($d['add']) && (!is_array($d['add']) || !array_is_list($d['add']))) $this->error('add must be a list');
        else {
            $last = BaseShip::MAX_CLASS_SYSTEM_ID;
            foreach ($d['add'] ?? array() as $n => $spec) {
                if (!is_array($spec) || array_diff(array_keys($spec), array('id', 'class', 'args', 'location'))
                    || !isset($spec['id'], $spec['class'], $spec['location'])) {
                    $this->error("add #$n: needs id, class, args and location, nothing else"); continue;
                }
                $id = $spec['id'];
                if (!is_int($id) || $id <= BaseShip::MAX_CLASS_SYSTEM_ID || $id > BaseShip::MAX_SYSTEM_ID) {
                    $this->error("add #$n: id " . var_export($id, true) . ' is not in ' . (BaseShip::MAX_CLASS_SYSTEM_ID + 1) . '..' . BaseShip::MAX_SYSTEM_ID);
                } elseif ($id <= $last) {
                    $this->error("add $id: ids must rise (after $last)");
                } else $last = $id;
                if (!is_int($spec['location'])) $this->error("add #$n: location must be an int");
                if (!is_string($spec['class'])) $this->error("add #$n: class must be a class name");
                $this->checkArgs("add #$n", $spec['args'] ?? null);
            }
        }
        return !$this->errors;
    }

    private function checkArgs($what, $args) {
        if (!is_array($args) || !array_is_list($args)) { $this->error("$what: args must be a list"); return; }
        foreach ($args as $i => $arg) {
            if (!self::plainValue($arg, 0)) $this->error("$what: argument $i must be a number, string, boolean, null or a list of them");
        }
    }

    private static function plainValue($v, $depth) {
        if (is_int($v) || is_float($v) || is_bool($v) || $v === null) return true;
        if (is_string($v)) return strlen($v) <= 200;
        if (is_array($v) && $depth < 2) {
            foreach ($v as $k => $x) if (!(is_int($k) || is_string($k)) || !self::plainValue($x, $depth + 1)) return false;
            return true;
        }
        return false;
    }

    private function checkShipValue($name, $value) {
        if (!isset(self::SHIP_VALUES[$name])) { $this->error("ship.$name cannot be set"); return; }
        $kind = self::SHIP_VALUES[$name];
        $ok = $kind === 'int' ? is_int($value)
            : ($kind === 'number' ? (is_int($value) || is_float($value))
            : ($kind === 'string' ? (is_string($value) && trim($value) !== '' && strlen($value) <= 100)
            : self::validHitChart($value)));
        if (!$ok) $this->error("ship.$name: " . ($kind === 'hitChart' ? 'hit chart must be {location: {roll 1..20: name}}, each ending at 20' : "must be a $kind"));
        elseif (is_int($value) && ($value < 0 || $value > 100000)) $this->error("ship.$name: out of range");
    }

    private static function validHitChart($chart) {
        if (!is_array($chart) || !$chart) return false;
        foreach ($chart as $loc => $rows) {
            if (!is_int($loc) || !is_array($rows) || !$rows) return false;
            foreach ($rows as $roll => $name) {
                if (!is_int($roll) || $roll < 1 || $roll > 20 || !is_string($name) || trim($name) === '' || strlen($name) > 100) return false;
            }
            if (max(array_keys($rows)) !== 20) return false;
        }
        return true;
    }
}

/** Every problem a variant has, at once. */
class ShipVariantException extends RuntimeException
{
    public $errors;
    public function __construct(array $errors) {
        $this->errors = $errors;
        parent::__construct('ship variant: ' . implode('; ', $errors));
    }
}

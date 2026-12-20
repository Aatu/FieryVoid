<?php
/* The static assignment rule (included by apply.php; uses its $classes, $children, $asts, $fev).
 *
 * A property type must take EVERY value any code in source/server can store in that property, read from the code:
 *   - every `$this->p = e`, `$obj->p = e` (obj's class known from `new`, a parameter type or the evidence; otherwise
 *     every class with a property p), compound `+= -= *= /= .= %= **= ??=`, `++ / --`, element writes `$x->p[..] = `
 *     (the property must take array), by-reference passing to a function, `list()` / `foreach` targets and `=&`;
 *   - a dynamic name (`$this->$n = e`, `$x->{$n}[..] = e`) counts for every property of the target's family, except a
 *     copy of a same-named property (`$a->$n = $b->$n`, `= $defaults[$n]`), which keeps each value's kind, and a write
 *     to a local stdClass;
 *   - kinds are inferred conservatively (stExprKinds): literals, casts, comparisons, concatenation; round / floor /
 *     ceil / division / float literals and arithmetic with a float give float; arithmetic on unknown operands gives
 *     int|float; built-in functions by their declared return type; own functions and methods by their native return
 *     type or their return evidence; local variables by all their assignments in the function and a parameter by its
 *     type or evidence; anything else (array reads, untyped calls with no evidence) is unknown;
 *   - an unknown value leaves the property untyped; so does any kind the type does not literally take.
 * For parameters and returns the rule is narrower (stSureKinds: only what the code shows for sure, arithmetic on
 * unknown operands stays unknown, own calls are unknown): a written type is wrong when a `return e` or an argument at a
 * call site that resolves to the method certainly gives a float or a null the type does not take (`return round(..)`
 * typed int). An unresolved `$obj->m(..)` counts for every method m.
 */

use PhpParser\Node;
use PhpParser\Node\Expr;
use PhpParser\Node\Scalar;

/** True when $kind (an observed kind) is one of the members of the native type $type. */
function stAccepts(array $classes, string $type, string $kind): bool
{
    $type = trim(ltrim(trim($type), ':'));
    $members = [];
    if (str_starts_with($type, '?')) { $members['null'] = 1; $type = substr($type, 1); }
    foreach (explode('|', $type) as $m) $members[strtolower(ltrim(trim($m), '\\'))] = 1;
    if (isset($members['mixed'])) return true;
    switch ($kind) {
        case 'int': return isset($members['int']);
        case 'float': return isset($members['float']);
        case 'string': case 'numstr': return isset($members['string']);
        case 'bool': return isset($members['bool']);
        case 'null': return isset($members['null']);
        case 'array': return isset($members['array']) || isset($members['iterable']);
        case 'other': return false;
    }
    if (isset($members['object']) || isset($members['self']) || isset($members['static'])) return true;
    $lc = strtolower($kind);
    $line = array_merge([$lc], isset($classes[$lc]) ? ancestors($classes, $lc) : []);
    foreach ($line as $a) {
        if (isset($members[$a])) return true;
        foreach ($classes[$a]['ext'] ?? [] as $i) if (isset($members[strtolower($i)])) return true;
    }
    foreach (array_keys($members) as $m) if (class_exists($kind, false) && is_a($kind, $m, true)) return true;
    return false;
}

/* Hand-judged write sites (batch 23): "file|Class::method|prop#n" => decision, read by StAssign::add() before the site is
   counted. Batch 25: keyed by an anchor that survives line moves, the enclosing named method or function ('::fn' for a
   function, '{main}' at file level) and the nth write to that property in it (in source order); 'line' is informational
   (apply.php notes a hint whose site moved). `ST_HINT_KEYS=1` on an apply run prints every write site's key.
   A site the tooling cannot place (a never-ran write of unknown kind or on an unknown receiver) blocks a whole property
   family; a person reads the code and decides. Keys: 'recv' => own class lc or list of them (the receiver's class; null:
   a stdClass or another non-own object, the write counts for no family), 'kinds' => list of kinds the write stores,
   'keep' => true (the write cannot change the property's kind: a by-ref helper that only rewrites elements in place),
   'why' => one line. A hint that no longer matches a site is listed by apply.php (stale: renamed, or a write to the
   same property was added above it in the method). */
const SITE_HINTS = [
    'source/server/Phase/MovementGamePhase.php|MovementGamePhase::process|requiredThrust#1' => ['line' => 405, 'recv' => 'MovementOrder', 'keep' => true, 'why' => "batch 42: same-named copy from \$move, an element of \$ship->movement (MovementOrders), into a new MovementOrder (attached units' moves)"],
    'source/server/Phase/MovementGamePhase.php|MovementGamePhase::process|assignedThrust#1' => ['line' => 406, 'recv' => 'MovementOrder', 'keep' => true, 'why' => "batch 42: same-named copy from \$move, an element of \$ship->movement (MovementOrders), into a new MovementOrder (attached units' moves)"],
    'source/server/handlers/firing.php|Firing::getGateSignalBlock|firingMode#1' => ['line' => 742, 'recv' => 'FireOrder', 'kinds' => ['int'], 'why' => "batch 32: \$fire is a FireOrder (the caller's \$fireOrders loop); \$maxHold = JumpEngine::getGateMaxHold() = max(1, int - (int)floor(..)), an int"],
    'source/server/model/ships/ShipClasses.php|BaseShip::remapChameleonFireOrders|firingMode#1' => ['line' => 1261, 'recv' => 'FireOrder', 'keep' => true, 'why' => "batch 32: clampChameleonFiringMode returns the order's own firingMode or 1"],
    'source/server/model/TacGamedata.php|TacGamedata::hideSystemFireOrders|firingMode#1' => ['line' => 1980, 'kinds' => ['int'], 'why' => "batch 32: array_search's false is replaced in the if below it; firingModes' keys are ints, so the key found or min(keys) is an int"],
    'source/server/ai/deciders/BoostDecider.php|BoostDecider::refresh|minDamage#1' => ['line' => 231, 'keep' => true, 'why' => "same-named copy from AIView::boosted(), a clone of the same weapon"],
    'source/server/ai/deciders/BoostDecider.php|BoostDecider::refresh|maxDamage#1' => ['line' => 231, 'keep' => true, 'why' => "same-named copy from AIView::boosted(), a clone of the same weapon"],
    'source/server/ai/deciders/BoostDecider.php|BoostDecider::refresh|minDamageArray#1' => ['line' => 231, 'keep' => true, 'why' => "same-named copy from AIView::boosted(), a clone of the same weapon"],
    'source/server/ai/deciders/BoostDecider.php|BoostDecider::refresh|maxDamageArray#1' => ['line' => 231, 'keep' => true, 'why' => "same-named copy from AIView::boosted(), a clone of the same weapon"],
    'source/server/ai/deciders/BoostDecider.php|BoostDecider::refresh|curDamage#1' => ['line' => 231, 'keep' => true, 'why' => "same-named copy from AIView::boosted(), a clone of the same weapon"],
    'source/server/ai/deciders/BoostDecider.php|BoostDecider::refresh|maxpulses#1' => ['line' => 231, 'keep' => true, 'why' => "same-named copy from AIView::boosted(), a clone of the same weapon"],
    'source/server/ai/deciders/BoostDecider.php|BoostDecider::refresh|defaultShots#1' => ['line' => 231, 'keep' => true, 'why' => "same-named copy from AIView::boosted(), a clone of the same weapon"],
    'source/server/ai/deciders/BoostDecider.php|BoostDecider::refresh|guns#1' => ['line' => 231, 'keep' => true, 'why' => "same-named copy from AIView::boosted(), a clone of the same weapon"],
    'source/server/ai/deciders/BoostDecider.php|BoostDecider::refresh|raking#1' => ['line' => 231, 'keep' => true, 'why' => "same-named copy from AIView::boosted(), a clone of the same weapon"],
    'source/server/ai/deciders/BoostDecider.php|BoostDecider::refresh|range#1' => ['line' => 231, 'keep' => true, 'why' => "same-named copy from AIView::boosted(), a clone of the same weapon"],
    'source/server/ai/deciders/BoostDecider.php|BoostDecider::refresh|intercept#1' => ['line' => 231, 'keep' => true, 'why' => "same-named copy from AIView::boosted(), a clone of the same weapon"],
    'source/server/model/ships/Enhancements.php|Enhancements::sysEnhApplyGSGT|fireControl#1' => ['line' => 4441, 'keep' => true, 'why' => "sysEnhBumpFireControl rewrites the elements of an array in place, leaves a non-array alone"],
    'source/server/model/weapons/customTrek.php|MicroJumpSystem::setLoading|loadingtime#1' => ['line' => 3459, 'kinds' => ['int', 'float', 'null'], 'why' => "setLoading's \$loading is a WeaponLoading: its typed int|float|null \$loadingtime"],
    'source/server/model/weapons/customTrek.php|MicroJumpSystemKelly::setLoading|loadingtime#1' => ['line' => 4942, 'kinds' => ['int', 'float', 'null'], 'why' => "setLoading's \$loading is a WeaponLoading: its typed int|float|null \$loadingtime"],
    'source/server/model/weapons/supportWeapons.php|TransverseDrive::setLoading|loadingtime#1' => ['line' => 846, 'kinds' => ['int', 'float', 'null'], 'why' => "setLoading's \$loading is a WeaponLoading: its typed int|float|null \$loadingtime"],
    'source/server/ai/AIView.php|AIView::engineHitBase|range#1' => ['line' => 1530, 'keep' => true, 'why' => "list() restores the values read from the same four properties three lines up"],
    'source/server/ai/AIView.php|AIView::engineHitBase|rangeArray#1' => ['line' => 1530, 'keep' => true, 'why' => "list() restores the values read from the same four properties three lines up"],
    'source/server/ai/AIView.php|AIView::engineHitBase|hextarget#1' => ['line' => 1530, 'keep' => true, 'why' => "list() restores the values read from the same four properties three lines up"],
    'source/server/ai/AIView.php|AIView::engineHitBase|hextargetArray#1' => ['line' => 1530, 'keep' => true, 'why' => "list() restores the values read from the same four properties three lines up"],
    'source/server/model/weapons/customNexus.php|NexusFighterArray::__construct|defaultShots#1' => ['line' => 3473, 'kinds' => ['int'], 'why' => "NexusLightParticleArray \$nrOfShots: int default, no caller passes another"],
    'source/server/model/weapons/customNexus.php|NexusFighterArray::__construct|shots#1' => ['line' => 3474, 'kinds' => ['int'], 'why' => "NexusLightParticleArray \$nrOfShots: int default, no caller passes another"],
    'source/server/model/weapons/customNexus.php|NexusFighterArray::__construct|intercept#1' => ['line' => 3475, 'kinds' => ['int'], 'why' => "NexusLightParticleArray \$nrOfShots: int default, no caller passes another"],
    'source/server/model/weapons/customNexus.php|NexusMauler::__construct|defaultShots#1' => ['line' => 4125, 'kinds' => ['int'], 'why' => "NexusMauler \$nrOfShots: int default, the callers pass int literals"],
    'source/server/model/weapons/customNexus.php|NexusMauler::__construct|shots#1' => ['line' => 4126, 'kinds' => ['int'], 'why' => "NexusMauler \$nrOfShots: int default, the callers pass int literals"],
    'source/server/model/weapons/customBSG.php|BSGHypergun::__construct|defaultShots#1' => ['line' => 36, 'kinds' => ['int'], 'why' => "BSGHypergun \$nrOfShots: int default, the one caller passes 4"],
    'source/server/model/weapons/customBSG.php|BSGHypergun::__construct|shots#1' => ['line' => 37, 'kinds' => ['int'], 'why' => "BSGHypergun \$nrOfShots: int default, the one caller passes 4"],
    'source/server/model/weapons/ammo.php|Ammo::__construct|fireControl#1' => ['line' => 32, 'kinds' => ['array'], 'why' => "Ammo's ?array \$fireControl, inside if (\$fireControl != null): never null there"],
    'source/server/model/systems/baseSystems.php|MineControllerDEW::onIndividualNotesLoaded|range#1' => ['line' => 17566, 'kinds' => ['int', 'float'], 'why' => "\$weaponMax = min(int, int|float \$this->rangeSetting)"],
    // batch 25
    'source/server/model/weapons/plasma.php|HyperplasmaCutter::beforeFiringOrderResolution|guns#2' => ['line' => 2099, 'kinds' => ['int'], 'why' => "\$this->guns++ after \$this->guns = 0 two lines up: always int"],
    'source/server/handlers/firing.php|Firing::validateMeteorDefenceDeclaration|shots#1' => ['line' => 199, 'recv' => 'fireorder', 'kinds' => ['int'], 'why' => "\$fire is an element of \$fireOrders (FireOrder); \$guns is 0 or max(1, (int)..) from getMeteorDefenceBlock's by-ref"],
    'source/server/model/weapons/gravitic.php|HypergravitonBlaster::resolveRakingWithTransfer|shots#2' => ['line' => 1611, 'recv' => 'fireorder', 'kinds' => ['int'], 'why' => "\$transferOrder from buildTransferFireOrder (a new FireOrder); max(1, \$attempts), \$attempts = 0 then ++ in rollToHitWithRakeReroll"],
    'source/server/model/weapons/weapon.php|Weapon::changeFiringMode|shots#1' => ['line' => 3691, 'keep' => true, 'why' => "\$shotsArray is never written anywhere (stays array()): the line never runs"],
    'source/server/ai/AIView.php|AIView::simulateGroup|fireOrders#2' => ['line' => 2976, 'keep' => true, 'why' => "list() restores the values \$saved read from the same properties of the same weapon (line 2967)"],
    'source/server/ai/AIView.php|AIView::simulateGroup|isCombined#2' => ['line' => 2976, 'keep' => true, 'why' => "list() restores the values \$saved read from the same properties of the same weapon (line 2967)"],
    'source/server/ai/AIView.php|AIView::simulateGroup|alreadyConsidered#2' => ['line' => 2976, 'keep' => true, 'why' => "list() restores the values \$saved read from the same properties of the same weapon (line 2967)"],
    'source/server/ai/AIView.php|AIView::simulateGroup|doNotIntercept#1' => ['line' => 2976, 'keep' => true, 'why' => "list() restores the values \$saved read from the same properties of the same weapon (line 2967)"],
    'source/server/ai/InterceptModel.php|InterceptModel::allocate|hextarget#2' => ['line' => 177, 'keep' => true, 'why' => "restores the value \$unHexed read from the same property of the same weapon (line 169)"],
    'source/server/ai/InterceptModel.php|InterceptModel::allocate|hextargetArray#2' => ['line' => 178, 'keep' => true, 'why' => "restores the value \$unHexed read from the same property of the same weapon (line 169)"],
    'source/server/model/weapons/customNexus.php|NexusFighterArray::__construct|damagebonus#1' => ['line' => 3472, 'kinds' => ['int'], 'why' => "no ship builds NexusFighterArray; its siblings' callers pass int literals for the damage bonus"],
    // batch 26
    '*|*::setAmmo|ammunition#*' => ['kinds' => ['int'], 'why' => "setAmmo's \$amount: the tac_ammo amount column (int-cast) or the fighter ammo payload (JSON ints); int at every override that ran (1,236 calls)"],
    'source/server/handlers/firing.php|Firing::fire|ammunition#1' => ['line' => 2923, 'keep' => true, 'why' => "restores \$savedAmmo, read from the same weapon's \$ammunition at line 2908 (null: not restored)"],
    'source/server/model/systems/HangarOps.php|HangarOps::copyFighterStateToTarget|ammunition#1' => ['line' => 7300, 'keep' => true, 'why' => "copies \$ammunition between two weapons of the family (both isset)"],
    'source/server/model/systems/ShipSystem.php|ShipSystem::incrementMarineAmmo|ammunition#1' => ['line' => 788, 'keep' => true, 'why' => "++ on a Marines system's int \$ammunition"],
    'source/server/model/systems/ShipSystem.php|ShipSystem::incrementMarineAmmo|ammunition#2' => ['line' => 799, 'keep' => true, 'why' => "++ on a Marines system's int \$ammunition"],
    'source/server/model/ships/Enhancements.php|Enhancements::setEnhancementsFighter|ammunition#1' => ['line' => 2414, 'kinds' => ['int'], 'why' => "+= \$enhCount, an enhancementOptions count (index 2): 0 or the tac_enhancements amount (int-cast DB column), ints only"],
    'source/server/model/ships/Enhancements.php|Enhancements::setEnhancementsFighter|ammunition#2' => ['line' => 2422, 'kinds' => ['int'], 'why' => "+= \$enhCount, an enhancementOptions count (index 2): 0 or the tac_enhancements amount (int-cast DB column), ints only"],
    'source/server/model/ships/Enhancements.php|Enhancements::setEnhancementsFighter|ammunition#3' => ['line' => 2427, 'kinds' => ['int'], 'why' => "+= \$enhCount, an enhancementOptions count (index 2): 0 or the tac_enhancements amount (int-cast DB column), ints only"],
    'source/server/model/ships/Enhancements.php|Enhancements::setEnhancementsShip|ammunition#1' => ['line' => 2769, 'kinds' => ['int'], 'why' => "+= \$enhCount, an enhancementOptions count (index 2): 0 or the tac_enhancements amount (int-cast DB column), ints only"],
    'source/server/model/ships/Enhancements.php|Enhancements::setEnhancementsShip|ammunition#2' => ['line' => 2774, 'kinds' => ['int'], 'why' => "+= \$enhCount, an enhancementOptions count (index 2): 0 or the tac_enhancements amount (int-cast DB column), ints only"],
    '*|*::fire|ammunition#*' => ['kinds' => ['int'], 'why' => "the fire() overrides: `\$this->ammunition--` on the int count, then `-= \$enhCount`, an enhancementOptions count (int)"],
    'source/server/model/weapons/specialWeapons.php|GrapplingClaw::exchangeMarines|ammunition#1' => ['line' => 10456, 'recv' => 'grapplingclaw', 'kinds' => ['int'], 'why' => "\$claw is a ship system named GrapplingClaw; += \$currAmmo, this claw's own int \$ammunition"],
    'source/server/model/weapons/customTrek.php|CombatTransporter::__construct|ammunition#1' => ['line' => 3034, 'kinds' => ['int'], 'why' => "no ship builds CombatTransporter (the commented-out callers pass int literals)"],
];

final class StAssign
{
    /** SITE_HINTS key => true for every entry a write matched */
    public static array $hintUsed = [];
    private string $anchorFn = '{main}';   // the enclosing named function or method ("Class::method", "::function")
    private array $anchorCount = [];       // "file|anchorFn|prop" => writes seen so far
    /** "lc::prop" or "*::prop" (any class) => list of [kinds|null, where] */
    public array $props = [];
    /** class lc => list of where: dynamic-name writes of unknown kind on that class family ('*' = unknown object) */
    public array $dynamic = [];
    /** "Key#r" => list of [kinds, where] (sure kinds) and "Key#p<i>" => same, for call sites */
    public array $sure = [];
    /** "mlc#p<i>" => list of [kinds, where]: call sites on an unknown receiver, which count for every method of that name
        (kept once here, not copied to every such method: that was 12.8M entries and 2.5 GB) */
    public array $sureStar = [];
    private array $typeOf = [];   // "lc::$prop" => native type text (any: original or written)
    private array $retOf = [];    // "lc::mlc" => native return type text
    private array $byName = [];   // mlc => [class lc, ...]
    private array $fnCtx = [];
    /** mlc (own function or method name, '__construct' for `new`) => [position => true, '*' => true for a by-reference variadic]:
        the parameters some own declaration of that name takes by reference (a call to one passes that argument by reference) */
    private array $byRefPos = [];
    /* Batch 24, parameter inference from call sites (inferParam): the call sites ([call node, ctx]), per own key the
       sites whose resolution reaches it, per name the unknown-receiver sites (they reach every method of that name),
       method names some call could not resolve, and every string literal (a method named in a string may be called
       dynamically: callbacks, call_user_func, `self::$method()`). */
    private array $callSites = [];
    private array $argSites = [];
    private array $argSitesStar = [];
    private array $unresolvedName = [];
    private array $strNames = [];
    private ?array $externalNames = null;

    public function __construct(private array $classes, private array $children, private array $fev, array $asts)
    {
        foreach ($classes as $lc => $c) {
            foreach ($c['props'] as $name => $p) if ($p->type !== null) $this->typeOf["$lc::\$$name"] = self::typeText($p->type);
            foreach ($c['methods'] as $mlc => [$m]) {
                $this->byName[$mlc][] = $lc;
                if ($m->returnType !== null) $this->retOf["$lc::$mlc"] = self::typeText($m->returnType);
                foreach ($m->params as $i => $p) if ($p->byRef) $this->byRefPos[$mlc][$p->variadic ? '*' : $i] = true;
            }
        }
        foreach ($GLOBALS['funcs'] as [, $node]) foreach ($node->params as $i => $p) if ($p->byRef) $this->byRefPos[strtolower($node->name->toString())][$p->variadic ? '*' : $i] = true;
        foreach ($asts as $file => $ast) $this->walk($ast, null, null, $file);
    }

    public static function rel(string $file): string
    {
        $i = strpos($file, '/source/server/');
        return $i === false ? basename($file) : substr($file, $i + 1);
    }

    /** Why a value's kind is unknown (the blocker report): array read, untyped call, ... */
    private static function cause(?Expr $e): string
    {
        while ($e instanceof Expr\Ternary || $e instanceof Expr\BinaryOp\Coalesce) $e = $e instanceof Expr\Ternary ? $e->else : $e->right;
        return match (true) {
            $e instanceof Expr\ArrayDimFetch => 'array read',
            $e instanceof Expr\FuncCall, $e instanceof Expr\MethodCall, $e instanceof Expr\StaticCall, $e instanceof Expr\NullsafeMethodCall => 'untyped call',
            $e instanceof Expr\Variable => 'local of unknown kind',
            $e instanceof Expr\PropertyFetch, $e instanceof Expr\NullsafePropertyFetch, $e instanceof Expr\StaticPropertyFetch => 'property read',
            default => 'other expression',
        };
    }

    public static function typeText(Node $t): string
    {
        if ($t instanceof Node\NullableType) return '?' . self::typeText($t->type);
        if ($t instanceof Node\UnionType) return implode('|', array_map(fn($x) => self::typeText($x), $t->types));
        if ($t instanceof Node\IntersectionType) return 'object';
        return $t->toString();
    }

    /** Kinds of a type's members (for reading a typed property or calling a typed method). */
    private function kindsOfType(string $t): ?array
    {
        $out = [];
        if (str_starts_with($t, '?')) { $out['null'] = 1; $t = substr($t, 1); }
        foreach (explode('|', $t) as $m) {
            $l = strtolower(ltrim($m, '\\'));
            switch ($l) {
                case 'int': case 'float': case 'string': case 'bool': case 'array': case 'null': $out[$l] = 1; break;
                case 'false': case 'true': $out['bool'] = 1; break;
                case 'void': case 'never': $out['null'] = 1; break;
                case 'mixed': case 'object': case 'iterable': case 'callable': case 'self': case 'static': return null;
                default: $out[$m] = 1;
            }
        }
        return $out;
    }

    private function walk($n, ?string $class, $fn, string $file): void
    {
        if (is_array($n)) { foreach ($n as $x) $this->walk($x, $class, $fn, $file); return; }
        if (!$n instanceof Node) return;
        if ($n instanceof Node\Stmt\ClassLike) $class = $n->name ? strtolower($n->name->toString()) : null;
        if ($n instanceof Node\FunctionLike && !$n instanceof Expr\ArrowFunction) {
            $fn = $n;
            if ($n instanceof Node\Stmt\Function_) $class = null;
        }
        if ($n instanceof Node\Stmt\ClassMethod || $n instanceof Node\Stmt\Function_) { // the SITE_HINTS anchor (batch 25)
            $prevAnchor = $this->anchorFn;
            $this->anchorFn = ($n instanceof Node\Stmt\ClassMethod && $class !== null ? $this->classes[$class]['name'] : '') . '::' . $n->name->toString();
            foreach ($n->getSubNodeNames() as $s) $this->walk($n->$s, $class, $fn, $file);
            $this->anchorFn = $prevAnchor;
            return;
        }
        $where = self::rel($file) . ':' . $n->getStartLine(); // the site key of the write-site evidence (instrument.php)
        $ctx = [$class, $fn];
        if ($n instanceof Scalar\String_) { $v = strtolower(trim($n->value)); $this->strNames[$v] = true; if (($cp = strrpos($v, '::')) !== false) $this->strNames[substr($v, $cp + 2)] = true; }
        if ($n instanceof Expr\Assign || $n instanceof Expr\AssignOp || $n instanceof Expr\AssignRef) {
            $this->target($n->var, $n, $ctx, $where);
        } elseif ($n instanceof Expr\PreInc || $n instanceof Expr\PostInc || $n instanceof Expr\PreDec || $n instanceof Expr\PostDec) {
            $this->target($n->var, $n, $ctx, $where);
        } elseif ($n instanceof Node\Stmt\Foreach_) {
            foreach ([$n->keyVar, $n->valueVar] as $v) if ($v !== null) $this->target($v, null, $ctx, $where);
        } elseif ($n instanceof Expr\FuncCall || $n instanceof Expr\MethodCall || $n instanceof Expr\StaticCall
                  || $n instanceof Expr\NullsafeMethodCall || $n instanceof Expr\New_) {
            $this->call($n, $ctx, $where);
        } elseif ($n instanceof Node\Stmt\Return_ && $n->expr !== null && $fn instanceof Node\Stmt\ClassMethod && $class !== null) {
            $k = $this->kinds($n->expr, $ctx, true);
            if ($k !== null) $this->sure[$this->classes[$class]['name'] . '::' . $fn->name->toString() . '#r'][] = [$k, $where];
        }
        foreach ($n->getSubNodeNames() as $s) $this->walk($n->$s, $class, $fn, $file);
    }

    /** The property a write lands in: [[class lc or '*', ...], name or null (dynamic), element write?] or null. */
    private function propOf(Expr $t, array $ctx): ?array
    {
        $elem = false;
        while ($t instanceof Expr\ArrayDimFetch) { $t = $t->var; $elem = true; }
        if (!$t instanceof Expr\PropertyFetch && !$t instanceof Expr\NullsafePropertyFetch) return null;
        $name = $t->name instanceof Node\Identifier ? $t->name->toString() : null;
        $cls = $this->classesOf($t->var, $ctx);
        return [$cls, $name, $elem, $t];
    }

    /** Own classes an object expression can be: lc names, or ['*'] when unknown, or [] when it is not an own object. */
    private function classesOf(Expr $v, array $ctx): array
    {
        [$class, $fn] = $ctx;
        if ($v instanceof Expr\Variable && $v->name === 'this') return $class !== null ? [$class] : ['*'];
        $k = $this->kinds($v, $ctx, false);
        if ($k === null) return ['*'];
        $out = [];
        foreach (array_keys($k) as $kk) {
            $l = strtolower($kk);
            if (isset($this->classes[$l])) $out[] = $l;
            elseif (!in_array($kk, ['int', 'float', 'string', 'numstr', 'bool', 'array', 'null'], true) && strtolower($kk) !== 'stdclass') return ['*'];
        }
        return $out;
    }

    private function add(array $cls, ?string $name, ?array $kinds, string $where, string $cause = '', ?array $certain = null): void
    {
        $hk = null;
        if ($name !== null) { // the site's anchor (batch 25): file|Class::method|prop#nth write of that property in the method
            $a = substr($where, 0, strrpos($where, ':')) . '|' . $this->anchorFn . '|' . $name;
            $hk = "$a#" . ($this->anchorCount[$a] = ($this->anchorCount[$a] ?? 0) + 1);
            if (getenv('ST_HINT_KEYS')) fwrite(STDERR, "ST_HINT_KEY $where:$name => $hk\n");
        }
        if ($hk !== null && !isset(SITE_HINTS[$hk]) && ($mp = strrpos($this->anchorFn, '::')) !== false
            && isset(SITE_HINTS[$wk = '*|*::' . substr($this->anchorFn, $mp + 2) . "|$name#*"])) $hk = $wk; // batch 26: every write of the property in every method of that name
        if ($hk !== null && ($h = SITE_HINTS[$hk] ?? null) !== null) { // a hand-judged site (batch 23)
            if (!isset(self::$hintUsed[$hk]) && isset($h['line']) && $h['line'] !== (int)substr($where, strrpos($where, ':') + 1)) fwrite(STDERR, "SITE_HINTS: $hk moved from line {$h['line']} to $where (the hint still applies; update 'line')\n");
            self::$hintUsed[$hk] = true;
            if (!empty($h['keep'])) return;                     // the write keeps the property's kind
            if (array_key_exists('recv', $h)) $cls = $h['recv'] === null ? [] : (array)$h['recv']; // null: not an own object
            if (isset($h['kinds'])) $kinds = $certain = array_fill_keys($h['kinds'], 1);
            if (!$cls) return;
        }
        if ($name === null) {
            foreach ($cls as $c) $this->dynamic[$c][] = $where;
            return;
        }
        if (($tr = getenv('ST_TRACE')) && $tr === $name) fwrite(STDERR, "ST_TRACE $where " . implode(",", $cls) . " <- " . ($kinds === null ? "unknown ($cause)" : implode(",", array_keys($kinds))) . " certain " . json_encode($certain) . "\n");
        foreach ($cls as $c) $this->props["$c::$name"][] = [$kinds, $where, $kinds === null ? $cause : '', $certain];
    }

    private function target(Expr $t, ?Expr $op, array $ctx, string $where): void
    {
        if ($t instanceof Expr\List_ || $t instanceof Expr\Array_) {
            foreach ($t->items as $it) if ($it !== null) $this->target($it->value, null, $ctx, $where);
            return;
        }
        $p = $this->propOf($t, $ctx);
        if ($p === null) return;
        [$cls, $name, $elem, $fetch] = $p;
        if (!$cls) return; // a local stdClass or a non-object
        if ($name === null && ($names = $this->literalNames($fetch->name, $ctx[1])) !== null) { // foreach (array('a', 'b') as $n) $this->$n = ..
            foreach ($names as $nm) {
                $f2 = clone $fetch; $f2->name = new Node\Identifier($nm);
                $t2 = $t;
                if ($t instanceof Expr\ArrayDimFetch) { $t2 = $f2; } // element write: the array kind is all that matters
                $op2 = $op;
                if ($op instanceof Expr\Assign && self::sameNameCopy($fetch->name, $op->expr) && !$op->expr instanceof Expr\ArrayDimFetch) {
                    $r2 = clone $op->expr; $r2->name = new Node\Identifier($nm); // `$a->$n = $b->$n` over the list: `$a->x = $b->x`
                    $op2 = clone $op; $op2->expr = $r2;
                }
                $this->target($elem ? new Expr\ArrayDimFetch($f2) : $f2, $op2, $ctx, $where);
            }
            return;
        }
        if ($elem && $name === null) return; // element write through a dynamic name: keeps the kind (Officers::addPiercingMode writes only into arrays it checked)
        if ($elem) { $this->add($cls, $name, ['array' => 1], $where, '', ['array' => 1]); return; }
        if ($op === null || $op instanceof Expr\AssignRef) { $this->add($cls, $name, null, $where, $op ? 'by-ref' : 'foreach/list target'); return; }
        if ($op instanceof Expr\Assign) {
            if ($name === null && self::sameNameCopy($fetch->name, $op->expr)) return;
            $this->add($cls, $name, $this->kinds($op->expr, $ctx, false), $where, self::cause($op->expr), getenv('ST_NO_PROP_INFER') ? null : $this->certainKinds($op->expr, $ctx));
            return;
        }
        // compound: the current value's kinds (the property's own type, or the evidence of the class) with the operand
        $cur = $this->currentKinds($cls, $name);
        if ($op instanceof Expr\AssignOp\Concat) $k = ['string' => 1];
        elseif ($op instanceof Expr\AssignOp\Coalesce) $k = $this->union($cur, $this->kinds($op->expr, $ctx, false));
        elseif ($op instanceof Expr\AssignOp\Plus || $op instanceof Expr\AssignOp\Minus || $op instanceof Expr\AssignOp\Mul
                || $op instanceof Expr\AssignOp\Div || $op instanceof Expr\AssignOp\Pow) {
            $k = self::arith(get_class($op), $cur, $this->kinds($op->expr, $ctx, false), false);
        } elseif ($op instanceof Expr\AssignOp) $k = ['int' => 1]; // % & | ^ << >>
        else { // ++ / --: keeps int and float; null++ is int
            $k = $cur === null ? null : $cur;
            if ($k !== null && isset($k['null'])) $k['int'] = 1;
        }
        // batch 40, for propStaticKinds: what the op certainly adds next to the property's other writes
        $ck = null;
        if ($op instanceof Expr\AssignOp\Concat) $ck = ['string' => 1];
        elseif ($op instanceof Expr\PreInc || $op instanceof Expr\PostInc || $op instanceof Expr\PreDec || $op instanceof Expr\PostDec) $ck = ['int' => 1];
        elseif (($op instanceof Expr\AssignOp\Plus || $op instanceof Expr\AssignOp\Minus || $op instanceof Expr\AssignOp\Mul)
                && !getenv('ST_NO_PROP_INFER') && ($ok2 = $this->certainKinds($op->expr, $ctx)) !== null && !array_diff(array_keys($ok2), ['int', 'float'])) $ck = $ok2 + ['int' => 1];
        $this->add($cls, $name, $k, $where, 'compound op on unknown', $ck);
    }

    /** The evidence of a property on an object of class $c (lc). Batch 26: a class no run instantiated (ShipSystem,
        Weapon) has none, but the object is one of its subclasses: the evidence of every redeclaration below (each must
        have some). `ST_NO_CUR_DESC=1` turns that off. */
    private function propEv(string $c, string $name): ?array
    {
        $ev = $GLOBALS['pev'][$this->classes[$c]['name'] . '::$' . $name] ?? null;
        if ($ev !== null || getenv('ST_NO_CUR_DESC')) return $ev;
        foreach (descendants($this->children, $c) as $d) {
            if (!isset($this->classes[$d]['props'][$name])) continue;
            $dev = $GLOBALS['pev'][$this->classes[$d]['name'] . '::$' . $name] ?? null;
            if ($dev === null) return null;
            $ev = ($ev ?? []) + $dev;
        }
        return $ev;
    }

    private function currentKinds(array $cls, ?string $name): ?array
    {
        if ($name === null) return null;
        $out = [];
        foreach ($cls as $c) {
            if ($c === '*') return null; // the conversion's own type would be judged by itself: use the evidence instead
            $ev = $this->propEv($c, $name);
            if ($ev === null) return null;
            $out += $ev;
        }
        unset($out['numstr']);
        return $out ?: null;
    }

    /** The names a dynamic `$n` takes when it is the value of a foreach over a literal list of strings. */
    private function literalNames($nameExpr, $fn): ?array
    {
        if (!$nameExpr instanceof Expr\Variable || !is_string($nameExpr->name) || $fn === null) return null;
        $found = null;
        $walk = function ($n) use (&$walk, &$found, $nameExpr) {
            if (is_array($n)) { foreach ($n as $x) $walk($x); return; }
            if (!$n instanceof Node) return;
            if ($n instanceof Node\Stmt\Foreach_ && $n->valueVar instanceof Expr\Variable && $n->valueVar->name === $nameExpr->name && $n->expr instanceof Expr\Array_) {
                $names = [];
                foreach ($n->expr->items as $it) { if (!$it || !$it->value instanceof Scalar\String_) { $found = false; return; } $names[] = $it->value->value; }
                $found = $found === null ? $names : false;
            }
            foreach ($n->getSubNodeNames() as $s) $walk($n->$s);
        };
        $walk($fn->getStmts() ?? []);
        return is_array($found) ? $found : null;
    }

    /** `$a->$n = $b->$n`, `$a->$n = $b->{$n}`, `= $defaults[$n]`: a same-named copy, the kind of each value kept. */
    private static function sameNameCopy($nameExpr, Expr $rhs): bool
    {
        if (!$nameExpr instanceof Expr\Variable || !is_string($nameExpr->name)) return false;
        $n = $nameExpr->name;
        if (($rhs instanceof Expr\PropertyFetch || $rhs instanceof Expr\NullsafePropertyFetch)
            && $rhs->name instanceof Expr\Variable && $rhs->name->name === $n) return true;
        if ($rhs instanceof Expr\ArrayDimFetch && $rhs->dim instanceof Expr\Variable && $rhs->dim->name === $n) return true;
        return false;
    }

    private function call(Expr $c, array $ctx, string $where): void
    {
        $targets = $this->resolve($c, $ctx);
        if (!$c instanceof Expr\FuncCall) { // batch 24: sites for inferParam
            $nm = $c instanceof Expr\New_ ? '__construct' : ($c->name instanceof Node\Identifier ? strtolower($c->name->toString()) : null);
            if ($nm !== null) {
                if (!$targets) $this->unresolvedName[$nm] = true;
                $sid = count($this->callSites);
                $this->callSites[] = [$c, $ctx];
                $star = false;
                foreach ($targets as $t) {
                    if ($t[0] !== 'own' || $t[2] === null) continue;
                    if (!empty($t[4])) $star = true; else $this->argSites[$t[2]][] = $sid;
                }
                if ($star) $this->argSitesStar[$nm][] = $sid;
            }
        }
        foreach ($c->args as $i => $a) {
            if (!$a instanceof Node\Arg || $a->unpack) continue;
            $byRef = false;
            $pair = false; // [sure kinds, where], computed once per argument and shared by every target (memory)
            $starName = null;
            foreach ($targets as $target) {
                [$kind, $node, $key] = $target;
                if ($kind === 'internal') {
                    $params = $node->getParameters();
                    $rp = $params[$i] ?? (($last = end($params)) && $last->isVariadic() ? $last : null);
                    if ($rp && $rp->isPassedByReference()) $byRef = $node->getName();
                } else {
                    $p = $node->params[$i] ?? null;
                    if ($p && $p->byRef) $byRef = true;
                    if ($p && !$p->byRef && $key !== null) {
                        if (!empty($target[4])) { // fanned out from an unknown receiver: recorded once by name below
                            $starName = strtolower($node->name->toString());
                            continue;
                        }
                        if ($pair === false) { $k = $this->kinds($a->value, $ctx, true); $pair = $k === null ? null : [$k, $where]; }
                        if ($pair !== null) $this->sure["$key#p$i"][] = $pair;
                    }
                }
            }
            if ($starName !== null) {
                if ($pair === false) { $k = $this->kinds($a->value, $ctx, true); $pair = $k === null ? null : [$k, $where]; }
                if ($pair !== null) $this->sureStar["$starName#p$i"][] = $pair;
            }
            if ($byRef !== false && ($p = $this->propOf($a->value, $ctx)) !== null && $p[0]) {
                $arrayFn = is_string($byRef) && (str_starts_with($byRef, 'array_') || in_array($byRef, ['sort', 'rsort', 'usort', 'uasort', 'uksort', 'ksort', 'krsort', 'asort', 'arsort', 'shuffle', 'natsort', 'natcasesort'], true));
                $this->add($p[0], $p[1], $arrayFn || $p[2] ? ['array' => 1] : null, $where, 'by-ref argument');
            }
        }
    }

    /** What a call can run: [['internal', ReflectionFunction, null] | ['own', node, key]]; [] when unknown. */
    private function resolve(Expr $c, array $ctx): array
    {
        [$class] = $ctx;
        if ($c instanceof Expr\FuncCall) {
            if (!$c->name instanceof Node\Name) return [];
            $n = $c->name->toString();
            if (function_exists($n) && (new ReflectionFunction($n))->isInternal()) return [['internal', new ReflectionFunction($n), null]];
            foreach ($GLOBALS['funcs'] as [, $node, $key]) if (strcasecmp($node->name->toString(), $n) === 0) return [['own', $node, $key]];
            return [];
        }
        if ($c instanceof Expr\New_) {
            if (!$c->class instanceof Node\Name) return [];
            $cls = [strtolower($c->class->toString())];
            $mlc = '__construct';
        } else {
            if (!$c->name instanceof Node\Identifier) return [];
            $mlc = strtolower($c->name->toString());
            if ($c instanceof Expr\StaticCall) {
                if (!$c->class instanceof Node\Name) return [];
                $cn = strtolower($c->class->toString());
                if ($cn === 'parent') $cls = $class !== null && $this->classes[$class]['parent'] ? [$this->classes[$class]['parent']] : [];
                elseif ($cn === 'self' || $cn === 'static') $cls = $class !== null ? [$class] : [];
                else $cls = [$cn];
            } else {
                $cls = $this->classesOf($c->var, $ctx);
            }
        }
        // late binding (overrides below the class can run) only for `$obj->m()` and `static::m()`; `new X`, `parent::m()`,
        // `self::m()` and `X::m()` run exactly the implementation found upwards (fanning `parent::__construct` out to every
        // ship class was 11k call-site entries per ship file)
        $virtual = !$c instanceof Expr\New_ && (!$c instanceof Expr\StaticCall || strtolower($c->class->toString()) === 'static');
        $out = [];
        foreach ($cls as $lc) {
            if ($lc === '*') {
                foreach ($this->byName[$mlc] ?? [] as $o) {
                    // batch 30: a private method is callable only inside its own class (ProximityMine::getHitSection is not
                    // BaseShip::getHitSection on an unknown `$target`). ST_NO_PRIV=1 turns this off.
                    if ($o !== $class && $this->classes[$o]['methods'][$mlc][0]->isPrivate() && !getenv('ST_NO_PRIV')) continue;
                    $out[] = $this->own($o, $mlc) + [4 => true];
                }
                continue;
            }
            if (!isset($this->classes[$lc])) continue;
            foreach (array_merge([$lc], ancestors($this->classes, $lc)) as $a) {
                if (isset($this->classes[$a]['methods'][$mlc])) { $out[] = $this->own($a, $mlc); break; }
            }
            if ($virtual) foreach (descendants($this->children, $lc) as $d) if (isset($this->classes[$d]['methods'][$mlc])) $out[] = $this->own($d, $mlc);
        }
        return $out;
    }

    private function own(string $lc, string $mlc): array
    {
        [$m, $key] = $this->classes[$lc]['methods'][$mlc];
        return ['own', $m, $key, $lc];
    }

    private function union(?array $a, ?array $b): ?array
    {
        return $a === null || $b === null ? null : $a + $b;
    }

    /** Sure mode (batch 19): a value that may be a float is what breaks an int type, so an unknown part does not hide a
        float-kinded one: when the union is unknown and some part may be a float, it gives int|float. */
    private static function mayFloat(?array ...$parts): ?array
    {
        foreach ($parts as $p) if ($p !== null && isset($p['float'])) return ['int' => 1, 'float' => 1];
        return null;
    }

    /** Sure mode (batch 33): as mayFloat, and a part that may be null makes the result possibly null too (a ternary or
        `??` with a null arm, a local with a null assignment or a nullable param; ST_MAYNULL_CALLS=1 adds an own call
        returning ?T): a null is what breaks a non-nullable parameter. On by default since batch 35 (ST_MAYNULL=0 off), which applied the widening it asked
        for: 716 params / 19 returns (with calls 1,139 / 42) against /tmp/fvtypes33 (batch 33). */
    private static function maybe(?array ...$parts): ?array
    {
        $out = self::mayFloat(...$parts) ?? [];
        if (getenv('ST_MAYNULL') !== '0') foreach ($parts as $p) if ($p !== null && isset($p['null'])) $out['null'] = 1;
        return $out ?: null;
    }

    private function sureUnion(?array $a, ?array $b, bool $sure): ?array
    {
        $u = $this->union($a, $b);
        return $u === null && $sure ? self::maybe($a, $b) : $u;
    }

    /** Kinds of arithmetic on two kind sets ($sure: unknown operands give unknown, not int|float). */
    private static function arith(string $op, ?array $a, ?array $b, bool $sure): ?array
    {
        $isDiv = str_ends_with($op, '\\Div'); $isPow = str_ends_with($op, '\\Pow'); $isPlus = str_ends_with($op, '\\Plus');
        if ($a === null || $b === null) {
            if ($sure) {
                $known = $a ?? $b;
                if ($isDiv || ($known !== null && isset($known['float']) && count($known) === 1)) return ['float' => 1];
                if ($known !== null && isset($known['float'])) return ['int' => 1, 'float' => 1]; // a float-kinded operand: may give a float
                return null;
            }
            return ['int' => 1, 'float' => 1];
        }
        $out = [];
        foreach (array_keys($a) as $x) foreach (array_keys($b) as $y) {
            if ($x === 'array' || $y === 'array') { if ($isPlus && $x === 'array' && $y === 'array') $out['array'] = 1; else return null; continue; }
            $num = fn($k) => match ($k) { 'int', 'bool', 'null' => 'int', 'float' => 'float', 'numstr', 'string' => 'any', default => 'obj' };
            [$nx, $ny] = [$num($x), $num($y)];
            if ($nx === 'obj' || $ny === 'obj') return null;
            if ($nx === 'any' || $ny === 'any') { $out['int'] = 1; $out['float'] = 1; continue; }
            if ($nx === 'float' || $ny === 'float') { $out['float'] = 1; continue; }
            if ($isDiv) { $out['int'] = 1; $out['float'] = 1; continue; }
            if ($isPow) { $out['int'] = 1; $out['float'] = 1; continue; }
            $out['int'] = 1;
        }
        return $out;
    }

    /** Kinds an expression can have; null when unknown. $sure: only what the code certainly shows. */
    public function kinds(?Expr $e, array $ctx, bool $sure, int $depth = 0): ?array
    {
        if ($e === null || $depth > 12) return null;
        $k = fn($x) => $this->kinds($x, $ctx, $sure, $depth + 1);
        [$class, $fn] = $ctx;
        if ($e instanceof Scalar\Int_) return ['int' => 1];
        if ($e instanceof Scalar\Float_) return ['float' => 1];
        if ($e instanceof Scalar\String_) return [is_numeric($e->value) ? 'numstr' : 'string' => 1];
        if ($e instanceof Scalar\InterpolatedString || $e instanceof Expr\BinaryOp\Concat || $e instanceof Expr\Cast\String_
            || $e instanceof Scalar\MagicConst) return ['string' => 1];
        if ($e instanceof Expr\Array_ || $e instanceof Expr\Cast\Array_) return ['array' => 1];
        if ($e instanceof Expr\Cast\Int_ || $e instanceof Expr\BinaryOp\Mod || $e instanceof Expr\BinaryOp\BitwiseAnd
            || $e instanceof Expr\BinaryOp\BitwiseOr || $e instanceof Expr\BinaryOp\BitwiseXor || $e instanceof Expr\BinaryOp\ShiftLeft
            || $e instanceof Expr\BinaryOp\ShiftRight || $e instanceof Expr\BitwiseNot || $e instanceof Expr\BinaryOp\Spaceship) return ['int' => 1];
        if ($e instanceof Expr\Cast\Double) return ['float' => 1];
        if ($e instanceof Expr\Cast\Bool_ || $e instanceof Expr\BooleanNot || $e instanceof Expr\Isset_ || $e instanceof Expr\Empty_
            || $e instanceof Expr\Instanceof_ || $e instanceof Expr\BinaryOp\Identical || $e instanceof Expr\BinaryOp\NotIdentical
            || $e instanceof Expr\BinaryOp\Equal || $e instanceof Expr\BinaryOp\NotEqual || $e instanceof Expr\BinaryOp\Smaller
            || $e instanceof Expr\BinaryOp\SmallerOrEqual || $e instanceof Expr\BinaryOp\Greater || $e instanceof Expr\BinaryOp\GreaterOrEqual
            || $e instanceof Expr\BinaryOp\BooleanAnd || $e instanceof Expr\BinaryOp\BooleanOr || $e instanceof Expr\BinaryOp\LogicalAnd
            || $e instanceof Expr\BinaryOp\LogicalOr || $e instanceof Expr\BinaryOp\LogicalXor) return ['bool' => 1];
        if ($e instanceof Expr\ConstFetch) {
            $n = strtolower($e->name->toString());
            if ($n === 'null') return ['null' => 1];
            if ($n === 'true' || $n === 'false') return ['bool' => 1];
            if (defined($e->name->toString())) { $v = constant($e->name->toString()); return [is_int($v) ? 'int' : (is_float($v) ? 'float' : (is_string($v) ? 'string' : 'other')) => 1]; }
            return null;
        }
        if ($e instanceof Expr\ClassConstFetch && $e->class instanceof Node\Name && $e->name instanceof Node\Identifier) {
            $cn = strtolower($e->class->toString());
            if (($cn === 'self' || $cn === 'static') && $class !== null) $cn = $class;
            foreach (isset($this->classes[$cn]) ? array_merge([$cn], ancestors($this->classes, $cn)) : [] as $a) {
                foreach ($GLOBALS['classNodes'][$a]->getConstants() as $cc) foreach ($cc->consts as $c1) {
                    if ($c1->name->toString() === $e->name->toString()) return $k($c1->value);
                }
            }
            return null;
        }
        if ($e instanceof Expr\UnaryMinus || $e instanceof Expr\UnaryPlus) {
            $x = $k($e->expr);
            if ($x === null) return $sure ? null : ['int' => 1, 'float' => 1];
            return self::arith('Minus', ['int' => 1], $x, $sure);
        }
        if ($e instanceof Expr\BinaryOp\Plus || $e instanceof Expr\BinaryOp\Minus || $e instanceof Expr\BinaryOp\Mul
            || $e instanceof Expr\BinaryOp\Div || $e instanceof Expr\BinaryOp\Pow) {
            return self::arith(get_class($e), $k($e->left), $k($e->right), $sure);
        }
        if ($e instanceof Expr\Ternary) return $this->sureUnion($e->if === null ? $k($e->cond) : $k($e->if), $k($e->else), $sure);
        if ($e instanceof Expr\BinaryOp\Coalesce) {
            $l = $k($e->left);
            if ($l !== null) unset($l['null']);
            return $this->sureUnion($l, $k($e->right), $sure);
        }
        if ($e instanceof Expr\Match_) {
            $out = []; $unknown = false;
            foreach ($e->arms as $arm) { $x = $k($arm->body); if ($x === null) { if (!$sure) return null; $unknown = true; continue; } $out += $x; }
            if ($unknown) return self::maybe($out);
            return $out;
        }
        if ($e instanceof Expr\Assign || $e instanceof Expr\AssignRef) return $k($e->expr);
        if ($e instanceof Expr\New_) return $e->class instanceof Node\Name && !in_array(strtolower($e->class->toString()), ['static', 'self', 'parent'], true)
            ? [$e->class->toString() => 1] : null;
        if ($e instanceof Expr\Clone_) return $k($e->expr);
        if ($e instanceof Expr\Variable) {
            if ($e->name === 'this') return $class !== null ? [$this->classes[$class]['name'] => 1] : null;
            if (!is_string($e->name) || $fn === null) return null;
            if (getenv('ST_GUARD') && ($g = $this->guardKind($e, $fn)) !== null) return [$g => 1]; // batch 41, opt-in (see guardMap; batch 42 judged it)
            $vk = $this->varKinds($e->name, $ctx, $sure, $depth);
            if ($vk === null && !$sure && !getenv('ST_NO_LOCALS') && !$this->isParam($fn, $e->name)) { // batch 26: a certain local
                $vk = $this->certainLocal($e->name, $ctx, $depth);
            }
            return $vk;
        }
        if (($e instanceof Expr\PropertyFetch || $e instanceof Expr\NullsafePropertyFetch) && $e->name instanceof Node\Identifier) {
            $out = [];
            foreach ($this->classesOf($e->var, $ctx) as $c) {
                if ($c === '*') return null;
                $t = null;
                foreach (array_merge([$c], ancestors($this->classes, $c)) as $a) if (isset($this->typeOf["$a::\${$e->name}"])) { $t = $this->typeOf["$a::\${$e->name}"]; break; }
                if ($t === null) { // untyped: its evidence (the static kinds joined, see apply.php)
                    $ev = $this->propEv($c, $e->name->toString());
                    if ($ev === null) return null;
                    $out += $ev;
                    continue;
                }
                $x = $this->kindsOfType($t);
                if ($x === null) return null;
                $out += $x;
            }
            if ($e instanceof Expr\NullsafePropertyFetch) $out['null'] = 1;
            return $out ?: null;
        }
        if ($e instanceof Expr\ArrayDimFetch && $e->dim !== null) {
            if ($sure) return self::mayFloat($this->elemKinds($e->var, $ctx, false, $depth + 1)); // sampled: only a possible float counts
            return $this->elemKinds($e->var, $ctx, $sure, $depth + 1);
        }
        if ($e instanceof Expr\FuncCall || $e instanceof Expr\MethodCall || $e instanceof Expr\StaticCall || $e instanceof Expr\NullsafeMethodCall) {
            if ($e instanceof Expr\FuncCall && $e->name instanceof Node\Name) {
                $n = strtolower($e->name->toString());
                if (in_array($n, ['max', 'min'], true)) {
                    $out = [];
                    $unknown = false;
                    foreach ($e->args as $a) { if (!$a instanceof Node\Arg || $a->unpack) return null; $x = $k($a->value); if ($x === null) { if (!$sure) return null; $unknown = true; continue; } $out += $x; }
                    if ($unknown) return self::mayFloat($out);
                    return $out ?: null;
                }
                if ($n === 'abs') { $x = $e->args ? $k($e->args[0]->value) : null; return $x === null ? ($sure ? null : ['int' => 1, 'float' => 1]) : self::arith('Minus', ['int' => 1], $x, $sure); }
            }
            $targets = $this->resolve($e, $ctx);
            if (!$targets) return null;
            $out = [];
            $mayFloat = false; // sure mode: some target may return a float
            $mayNull = false; // sure mode: some target may return null
            foreach ($targets as $t) {
                if ($t[0] === 'internal') {
                    $rt = $t[1]->getReturnType();
                    if ($rt === null) return null;
                    $x = $this->kindsOfType((string)$rt);
                    if ($sure && $x !== null && count($x) > 1) { // json_encode string|false: not for sure; array_sum int|float may be a float
                        if (isset($x['float'])) $mayFloat = true; else return null;
                        continue;
                    }
                } elseif ($sure) {
                    // an own method's type or evidence says what it may return, not what it certainly does; only a
                    // possible float counts (getDamage(): int|float into an int parameter)
                    $lc = $t[3] ?? null;
                    $mlc = strtolower($t[1]->name->toString());
                    if ($lc !== null && isset($this->retOf["$lc::$mlc"])) $x = $this->kindsOfType($this->retOf["$lc::$mlc"]);
                    elseif ($lc === null && $t[1]->returnType !== null) $x = $this->kindsOfType(self::typeText($t[1]->returnType));
                    else $x = $this->fev[$t[2]]['return'] ?? null;
                    if ($x !== null && isset($x['float'])) $mayFloat = true;
                    if ($x !== null && isset($x['null']) && getenv('ST_MAYNULL_CALLS')) $mayNull = true; // batch 33: a ?T return (off: 1,139 params, mostly getShipById-style lookups the callers check; see findings)
                    continue;
                } else {
                    $lc = $t[3] ?? null;
                    $mlc = strtolower($t[1]->name->toString());
                    if ($lc !== null && isset($this->retOf["$lc::$mlc"])) $x = $this->kindsOfType($this->retOf["$lc::$mlc"]);
                    elseif ($lc === null && $t[1]->returnType !== null) $x = $this->kindsOfType(self::typeText($t[1]->returnType));
                    else { $x = $this->fev[$t[2]]['return'] ?? null; if ($x === [] ) $x = ['null' => 1]; }
                }
                if ($x === null) return null;
                $out += $x;
            }
            if ($mayFloat || $mayNull) return ($mayFloat ? ['int' => 1, 'float' => 1] : []) + ($mayNull ? ['null' => 1] : []);
            if ($sure && !$out) return null;
            if ($e instanceof Expr\NullsafeMethodCall) $out['null'] = 1;
            return $out;
        }
        return null;
    }

    /** Static return inference (batch 23): the kinds a `return` expression CERTAINLY falls within, from the code alone
        (no evidence): literals, casts, comparisons, `new X`, `$this`, constants, a typed parameter the body never writes,
        a typed `$this->prop` / `self::$prop`, calls to own methods and functions with a native return type (every
        override that can run must have one) and built-ins with a declared return type; arithmetic, ternary, coalesce,
        match and clone over parts that are themselves certain. Null when any part is uncertain (locals, array reads,
        untyped calls, properties of other objects): the method stays untyped. */
    /** Batch 24: the kinds a parameter of a method with no evidence takes, from its call sites: every site that can reach
        it resolved (own resolution, overrides, unknown receivers by name) and its argument at $i certain
        (certainKinds) at every one. Returns the kinds, or a skip reason (string). The default is added by the caller. */
    public function inferParam(string $key, string $mlc, int $i, bool $hasDefault, ?string $lc = null): array|string
    {
        if (str_starts_with($mlc, '__')) return 'constructor or magic method';
        if (isset($this->strNames[$mlc])) return 'named in a string literal';
        if ($this->externalNames === null) $this->externalNames = self::externalCallNames();
        if (isset($this->externalNames[$mlc])) {
            /* Batch 41: an outside call `Name::m(` with a literal class reaches only Name's m (or the one it inherits), so
               it no longer blocks an unrelated class's m (Manager::saveOrders from source/public vs DBManager::saveOrders).
               `->m(`, `self::` / `static::` / `$x::` and strings still block every m. ST_NO_EXT_CLASS=1 off. */
            $ext = $this->externalNames[$mlc];
            if ($ext === true || $lc === null || getenv('ST_NO_EXT_CLASS')) return 'called outside source/server';
            foreach ($ext as $xc => $_) if ($this->classRelated($xc, $lc)) return 'called outside source/server';
        }
        if (isset($this->unresolvedName[$mlc])) return 'unresolved call site';
        $sites = array_unique(array_merge($this->argSites[$key] ?? [], $this->argSitesStar[$mlc] ?? []));
        if (!$sites) return 'no call site';
        $out = [];
        foreach ($sites as $sid) {
            [$c, $ctx] = $this->callSites[$sid];
            if ($c instanceof Expr\New_ || (!$c instanceof Expr\FuncCall && $c->isFirstClassCallable())) return 'dynamic call';
            foreach ($c->args as $j => $a) {
                if (!$a instanceof Node\Arg) return 'dynamic call';
                if ($j <= $i && ($a->unpack || $a->name !== null)) return 'unpacked or named argument';
            }
            $a = $c->args[$i] ?? null;
            if ($a === null) { if (!$hasDefault) return 'missing argument'; continue; }
            $x = $this->certainKinds($a->value, $ctx);
            if ($x === null) { // batch 40: with the argument's shape (ST_PARAM_WHY)
                $v = $a->value;
                $shape = $v instanceof Expr\Variable && is_string($v->name) ? ($ctx[1] !== null && $this->isParam($ctx[1], $v->name) ? 'param' : 'local')
                    : ($v instanceof Expr\PropertyFetch || $v instanceof Expr\NullsafePropertyFetch ? ($v->var instanceof Expr\Variable && $v->var->name === 'this' ? '$this->p' : '$x->p')
                    : (($v instanceof Expr\MethodCall || $v instanceof Expr\NullsafeMethodCall) ? '$x->m()' : (new \ReflectionClass($v))->getShortName()));
                return "uncertain argument: $shape";
            }
            $out += $x;
        }
        return $out ?: 'only defaults';
    }

    /** True when $a and $b are the same own class or one is an ancestor of the other (an unknown class: true). */
    private function classRelated(string $a, string $b): bool
    {
        if (!isset($this->classes[$a]) || !isset($this->classes[$b])) return true;
        foreach ([[$a, $b], [$b, $a]] as [$x, $y]) {
            for ($c = $x, $n = 0; $c !== null && $n < 50; $c = $this->classes[$c]['parent'] ?? null, $n++) { if ($c === $y) return true; }
        }
        return false;
    }

    /** Method names called (`->m(` / `::m(`) or named in a string in the PHP outside source/server (source/public pages, scripts). */
    private static function externalCallNames(): array
    {
        $root = dirname(__DIR__, 2) . '/source';
        $out = [];
        $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS));
        foreach ($it as $f) {
            if ($f->getExtension() !== 'php' || str_starts_with($f->getPathname(), $root . '/server/')) continue;
            $toks = token_get_all(file_get_contents($f->getPathname()));
            $prev = null; $prev2 = null;
            foreach ($toks as $t) {
                if (!is_array($t)) { $prev2 = $prev; $prev = $t; continue; }
                if ($t[0] === T_WHITESPACE || $t[0] === T_COMMENT || $t[0] === T_DOC_COMMENT) continue;
                if ($t[0] === T_STRING && is_array($prev) && in_array($prev[0], [T_OBJECT_OPERATOR, T_NULLSAFE_OBJECT_OPERATOR, T_DOUBLE_COLON], true)) {
                    $m = strtolower($t[1]);
                    $cn = $prev[0] === T_DOUBLE_COLON && is_array($prev2) && in_array($prev2[0], [T_STRING, T_NAME_FULLY_QUALIFIED], true) ? strtolower(ltrim($prev2[1], '\\')) : null;
                    if ($cn !== null && !in_array($cn, ['self', 'static', 'parent'], true)) { if (($out[$m] ?? null) !== true) $out[$m][$cn] = true; }
                    else $out[$m] = true;
                }
                if ($t[0] === T_CONSTANT_ENCAPSED_STRING) { $v = strtolower(trim(substr($t[1], 1, -1))); $out[$v] = true; if (($cp = strrpos($v, '::')) !== false) $out[substr($v, $cp + 2)] = true; }
                $prev2 = $prev; $prev = $t;
            }
        }
        return $out;
    }

    public function certainKinds(?Expr $e, array $ctx, int $depth = 0): ?array
    {
        if ($e === null || $depth > 12) return null;
        $k = fn($x) => $this->certainKinds($x, $ctx, $depth + 1);
        [$class, $fn] = $ctx;
        if ($e instanceof Scalar\Int_ || $e instanceof Scalar\Float_ || $e instanceof Scalar\String_ || $e instanceof Scalar\InterpolatedString
            || $e instanceof Scalar\MagicConst || $e instanceof Expr\BinaryOp\Concat || $e instanceof Expr\Cast\String_ || $e instanceof Expr\Array_
            || $e instanceof Expr\Cast\Array_ || $e instanceof Expr\Cast\Int_ || $e instanceof Expr\Cast\Double || $e instanceof Expr\Cast\Bool_
            || $e instanceof Expr\BooleanNot || $e instanceof Expr\Isset_ || $e instanceof Expr\Empty_ || $e instanceof Expr\Instanceof_
            || $e instanceof Expr\BinaryOp\Identical || $e instanceof Expr\BinaryOp\NotIdentical || $e instanceof Expr\BinaryOp\Equal
            || $e instanceof Expr\BinaryOp\NotEqual || $e instanceof Expr\BinaryOp\Smaller || $e instanceof Expr\BinaryOp\SmallerOrEqual
            || $e instanceof Expr\BinaryOp\Greater || $e instanceof Expr\BinaryOp\GreaterOrEqual || $e instanceof Expr\BinaryOp\BooleanAnd
            || $e instanceof Expr\BinaryOp\BooleanOr || $e instanceof Expr\BinaryOp\LogicalAnd || $e instanceof Expr\BinaryOp\LogicalOr
            || $e instanceof Expr\BinaryOp\LogicalXor || $e instanceof Expr\BinaryOp\Spaceship || $e instanceof Expr\BinaryOp\Mod
            || $e instanceof Expr\BinaryOp\BitwiseAnd || $e instanceof Expr\BinaryOp\BitwiseOr || $e instanceof Expr\BinaryOp\BitwiseXor
            || $e instanceof Expr\BinaryOp\ShiftLeft || $e instanceof Expr\BinaryOp\ShiftRight || $e instanceof Expr\BitwiseNot) {
            return $this->kinds($e, $ctx, false, $depth); // forms whose kind is fixed (kinds() reads nothing else for them)
        }
        if ($e instanceof Expr\ConstFetch || $e instanceof Expr\ClassConstFetch) {
            if ($e instanceof Expr\ClassConstFetch && !($e->class instanceof Node\Name && $e->name instanceof Node\Identifier)) return null;
            $x = $this->kinds($e, $ctx, false, $depth); // a literal constant's value (other: unknown)
            return $x === null || isset($x['other']) ? null : $x;
        }
        if ($e instanceof Expr\UnaryMinus || $e instanceof Expr\UnaryPlus) {
            $x = $k($e->expr);
            return $x === null ? null : self::arith('Minus', ['int' => 1], $x, true);
        }
        if ($e instanceof Expr\BinaryOp\Plus || $e instanceof Expr\BinaryOp\Minus || $e instanceof Expr\BinaryOp\Mul
            || $e instanceof Expr\BinaryOp\Div || $e instanceof Expr\BinaryOp\Pow) {
            $a = $k($e->left); $b = $a === null ? null : $k($e->right);
            return $a === null || $b === null ? null : self::arith(get_class($e), $a, $b, true);
        }
        if ($e instanceof Expr\Ternary) return $this->union($e->if === null ? $k($e->cond) : $k($e->if), $k($e->else));
        if ($e instanceof Expr\BinaryOp\Coalesce) {
            $l = $k($e->left);
            if ($l === null) return null;
            unset($l['null']);
            return $this->union($l, $k($e->right));
        }
        if ($e instanceof Expr\Match_) {
            $out = [];
            foreach ($e->arms as $arm) { $x = $k($arm->body); if ($x === null) return null; $out += $x; }
            return $out ?: null;
        }
        if ($e instanceof Expr\Assign) return $k($e->expr);
        if ($e instanceof Expr\Clone_) return $k($e->expr);
        if ($e instanceof Expr\New_) {
            if (!$e->class instanceof Node\Name) return null;
            $cn = strtolower($e->class->toString());
            if ($cn === 'self' || $cn === 'static') return $class !== null ? [$this->classes[$class]['name'] => 1] : null;
            return $cn === 'parent' ? null : [$e->class->toString() => 1];
        }
        if ($e instanceof Expr\Variable) {
            if ($e->name === 'this') return $class !== null ? [$this->classes[$class]['name'] => 1] : null;
            if (!is_string($e->name) || $fn === null) return null;
            if (getenv('ST_GUARD') && ($g = $this->guardKind($e, $fn)) !== null) return [$g => 1]; // batch 41, opt-in (see guardMap; batch 42 judged it)
            foreach ($fn->params as $p) {
                if (!$p->var instanceof Expr\Variable || $p->var->name !== $e->name) continue;
                if ($p->type === null || $p->byRef || $p->variadic || $this->writesVar($fn, $e->name)) return null;
                return $this->kindsOfType(self::typeText($p->type));
            }
            return getenv('ST_NO_LOCALS') ? null : $this->certainLocal($e->name, $ctx, $depth); // a local (batch 25)
        }
        if ($e instanceof Expr\PropertyFetch && $e->var instanceof Expr\Variable && $e->var->name === 'this' && $class !== null
            && $e->name instanceof Node\Identifier) {
            foreach (array_merge([$class], ancestors($this->classes, $class)) as $a) {
                if (isset($this->typeOf["$a::\${$e->name}"])) return $this->kindsOfType($this->typeOf["$a::\${$e->name}"]);
            }
            return null;
        }
        if (getenv('ST_NO_RECV') === false && ($e instanceof Expr\PropertyFetch || $e instanceof Expr\NullsafePropertyFetch)
            && $e->name instanceof Node\Identifier) { // batch 26: a typed property of a certain own-class receiver
            $recv = $this->certainRecv($e->var, $ctx, $depth, $e instanceof Expr\NullsafePropertyFetch);
            if ($recv === null) return null;
            $out = [];
            foreach ($recv as $lc) {
                $t = null;
                foreach (array_merge([$lc], ancestors($this->classes, $lc)) as $a) if (isset($this->typeOf["$a::\${$e->name}"])) { $t = $this->typeOf["$a::\${$e->name}"]; break; }
                $x = $t === null ? null : $this->kindsOfType($t);
                if ($x === null) return null;
                $out += $x;
            }
            if ($e instanceof Expr\NullsafePropertyFetch) $out['null'] = 1;
            return $out ?: null;
        }
        if (getenv('ST_NO_RECV') === false && ($e instanceof Expr\MethodCall || $e instanceof Expr\NullsafeMethodCall)
            && !($e->var instanceof Expr\Variable && $e->var->name === 'this') && $e->name instanceof Node\Identifier && !$e->isFirstClassCallable()) {
            // batch 26: a call on a certain own-class receiver: the implementation found upwards and every override below
            $recv = $this->certainRecv($e->var, $ctx, $depth, $e instanceof Expr\NullsafeMethodCall);
            if ($recv === null) return null;
            $mlc = strtolower($e->name->toString());
            $out = [];
            foreach ($recv as $lc) {
                $impl = [];
                foreach (array_merge([$lc], ancestors($this->classes, $lc)) as $a) if (isset($this->classes[$a]['methods'][$mlc])) { $impl[] = $a; break; }
                if (!$impl) return null; // __call or not an own method
                foreach (descendants($this->children, $lc) as $d) if (isset($this->classes[$d]['methods'][$mlc])) $impl[] = $d;
                foreach ($impl as $a) {
                    if (!isset($this->retOf["$a::$mlc"])) return null;
                    $x = $this->kindsOfType($this->retOf["$a::$mlc"]);
                    $rt = $this->classes[$a]['methods'][$mlc][0]->returnType;
                    if ($x !== null && $rt !== null && in_array(strtolower(self::typeText($rt)), ['void', 'never'], true)) $x = ['null' => 1];
                    if ($x === null) return null;
                    $out += $x;
                }
            }
            if ($e instanceof Expr\NullsafeMethodCall) $out['null'] = 1;
            return $out ?: null;
        }
        if ($e instanceof Expr\FuncCall || $e instanceof Expr\MethodCall || $e instanceof Expr\StaticCall) {
            if ($e instanceof Expr\MethodCall && !($e->var instanceof Expr\Variable && $e->var->name === 'this')) return null; // receiver: $this only
            $targets = $this->resolve($e, $ctx);
            if (!$targets) return null;
            $out = [];
            foreach ($targets as $t) {
                if (!empty($t[4])) return null;
                if ($t[0] === 'internal') {
                    $rt = $t[1]->getReturnType();
                    if ($rt === null || $t[1]->returnsReference()) return null;
                    $x = $this->kindsOfType((string)$rt);
                } else {
                    $lc = $t[3] ?? null;
                    $mlc = strtolower($t[1]->name->toString());
                    if ($lc !== null) $x = isset($this->retOf["$lc::$mlc"]) ? $this->kindsOfType($this->retOf["$lc::$mlc"]) : null;
                    else $x = $t[1]->returnType !== null ? $this->kindsOfType(self::typeText($t[1]->returnType)) : null;
                    if ($x !== null && isset($x['null']) && $t[1]->returnType !== null && in_array(strtolower(self::typeText($t[1]->returnType)), ['void', 'never'], true)) $x = ['null' => 1];
                }
                if ($x === null) return null;
                $out += $x;
            }
            return $out ?: null;
        }
        return null;
    }

    /** Batch 25, certain locals: a local (not a parameter) is certain when the first top-level statement of the function
        that mentions it is a plain `$x = <certain>;` (so it is defined on every path to a later use), every later write is
        certain (`=`, compound ops over certain kinds, ++/--, `??=`, element writes on an array, a foreach value over a
        literal array, list() from a literal array) and nothing writes it behind the rule's back: by reference (`=&`,
        foreach by ref, an own or built-in by-reference parameter other than the in-place array built-ins on an array,
        a closure's `use (&$x)`), `$$`, extract / compact / get_defined_vars / parse_str, global / static, unset, catch,
        goto. The kinds are the union of all writes, to a fixed point (compound ops feed back). Null when uncertain. */
    private array $localMemo = [];
    private const ARRAY_INPLACE = ['sort', 'rsort', 'usort', 'uasort', 'uksort', 'ksort', 'krsort', 'asort', 'arsort', 'natsort',
        'natcasesort', 'shuffle', 'array_push', 'array_pop', 'array_shift', 'array_unshift', 'array_splice', 'array_multisort', 'array_walk'];

    /** Batch 26: the own classes (lc) a receiver expression certainly is one of (or a subclass of), or null: every kind
        certainKinds gives must be an own class; a possible null only through `?->`. */
    private function certainRecv(Expr $v, array $ctx, int $depth, bool $nullsafe): ?array
    {
        $k = $this->certainKinds($v, $ctx, $depth + 1);
        if ($k === null) return null;
        $out = [];
        foreach (array_keys($k) as $kk) {
            if ($kk === 'null' && $nullsafe) continue;
            $l = strtolower(ltrim((string)$kk, '\\'));
            if (!isset($this->classes[$l])) return null;
            $out[] = $l;
        }
        return $out ?: null;
    }

    private function isParam($fn, string $name): bool
    {
        foreach ($fn->getParams() as $p) if ($p->var instanceof Expr\Variable && $p->var->name === $name) return true;
        return false;
    }

    /** Batch 41, the instanceof-guard rule (still OPT-IN after batch 42, which judged its contradictions: findings batch 42 and
        hand-candidates "Next after batch 42". OPT-IN: ST_GUARD=1; on, the apply runs wrote 31 params + 6 returns, and --check
        then listed 26 contradictions on older hand / family types the newly certain receivers reach, e.g. every
        getDefensiveDamageMod p0 `BaseShip` fed a `?BaseShip` through torpedo.php's getPhasingShield; not widened in batch 41): a variable read inside `if ($x instanceof T [&& ...]) { here }`
        or after `if (!$x instanceof T [|| ...]) { ...; continue / break / return / throw; }` in the rest of that statement
        list is certainly a T, when nothing in the guarded region can write $x (assignments, ++/--, foreach / list / catch
        targets, unset / global / static, by-reference arguments of own or built-in functions, an unknown callee, a
        closure's `use (&$x)`); a function with `$$` / extract / compact / get_defined_vars / parse_str gets no guards.
        Per function: one pass maps each guarded Variable node to T. */
    private array $guardMemo = [];

    private function guardKind(Expr\Variable $e, $fn): ?string
    {
        $fid = spl_object_id($fn);
        if (!isset($this->guardMemo[$fid])) $this->guardMemo[$fid] = $this->guardMap($fn);
        return $this->guardMemo[$fid][spl_object_id($e)] ?? null;
    }

    private function guardMap($fn): array
    {
        $map = [];
        $stmts = $fn->getStmts() ?? [];
        $dyn = false;
        $scan = function ($n) use (&$scan, &$dyn) {
            if ($dyn) return;
            if (is_array($n)) { foreach ($n as $x) $scan($x); return; }
            if (!$n instanceof Node) return;
            if ($n instanceof Node\FunctionLike && !$n instanceof Expr\ArrowFunction || $n instanceof Node\Stmt\ClassLike) return;
            if ($n instanceof Expr\Variable && !is_string($n->name)) { $dyn = true; return; }
            if ($n instanceof Expr\FuncCall && !$n->name instanceof Node\Name) { $dyn = true; return; }
            if ($n instanceof Expr\FuncCall && in_array(strtolower($n->name->toString()), ['extract', 'compact', 'get_defined_vars', 'parse_str'], true)) { $dyn = true; return; }
            foreach ($n->getSubNodeNames() as $k) $scan($n->$k);
        };
        $scan($stmts);
        if ($dyn) return [];
        $isV = fn($v, string $name) => $v instanceof Expr\Variable && $v->name === $name;
        $inList = function ($l, string $name) use (&$inList, $isV): bool {
            foreach ($l->items as $it) {
                if ($it === null) continue;
                if ($isV($it->value, $name)) return true;
                if (($it->value instanceof Expr\List_ || $it->value instanceof Expr\Array_) && $inList($it->value, $name)) return true;
            }
            return false;
        };
        $writes = function ($n, string $name) use (&$writes, $isV, $inList): bool {
            if (is_array($n)) { foreach ($n as $x) if ($writes($x, $name)) return true; return false; }
            if (!$n instanceof Node) return false;
            if ($n instanceof Expr\Closure) { foreach ($n->uses as $u) if ($u->var->name === $name && $u->byRef) return true; return false; }
            if ($n instanceof Node\FunctionLike && !$n instanceof Expr\ArrowFunction || $n instanceof Node\Stmt\ClassLike) return false;
            if (($n instanceof Expr\Assign || $n instanceof Expr\AssignOp || $n instanceof Expr\AssignRef || $n instanceof Expr\PreInc
                || $n instanceof Expr\PostInc || $n instanceof Expr\PreDec || $n instanceof Expr\PostDec) && $isV($n->var, $name)) return true;
            if ($n instanceof Expr\AssignRef && $isV($n->expr, $name)) return true;
            if (($n instanceof Expr\Assign || $n instanceof Expr\AssignRef) && ($n->var instanceof Expr\List_ || $n->var instanceof Expr\Array_) && $inList($n->var, $name)) return true;
            if ($n instanceof Node\Stmt\Foreach_ && ($isV($n->keyVar, $name) || $isV($n->valueVar, $name)
                || (($n->valueVar instanceof Expr\List_ || $n->valueVar instanceof Expr\Array_) && $inList($n->valueVar, $name)))) return true;
            if ($n instanceof Node\Stmt\Global_ || $n instanceof Node\Stmt\Static_ || $n instanceof Node\Stmt\Unset_) {
                foreach ($n->vars as $v) if ($isV($v instanceof Node\StaticVar ? $v->var : $v, $name)) return true;
            }
            if ($n instanceof Node\Stmt\Catch_ && $n->var !== null && $isV($n->var, $name)) return true;
            if (($n instanceof Expr\FuncCall || $n instanceof Expr\MethodCall || $n instanceof Expr\StaticCall
                || $n instanceof Expr\NullsafeMethodCall || $n instanceof Expr\New_) && !(!$n instanceof Expr\New_ && $n->isFirstClassCallable())) {
                foreach ($n->args as $i => $a) {
                    if (!$a instanceof Node\Arg) return true;
                    if (!$isV($a->value, $name)) continue;
                    if ($a->unpack) return true;
                    if ($n instanceof Expr\FuncCall && $n->name instanceof Node\Name && function_exists($n->name->toString())) {
                        $rf = new ReflectionFunction($n->name->toString());
                        if ($rf->isInternal()) {
                            $ps = $rf->getParameters();
                            $rp = $ps[$i] ?? (($l = end($ps)) && $l->isVariadic() ? $l : null);
                            if ($rp && $rp->isPassedByReference()) return true;
                            continue;
                        }
                    }
                    $callee = $n instanceof Expr\New_ ? ($n->class instanceof Node\Name ? '__construct' : null)
                        : (($n->name instanceof Node\Identifier || $n->name instanceof Node\Name) ? strtolower($n->name->toString()) : null);
                    if ($callee === null || isset($this->byRefPos[$callee][$i]) || isset($this->byRefPos[$callee]['*'])) return true;
                }
            }
            foreach ($n->getSubNodeNames() as $k) if ($writes($n->$k, $name)) return true;
            return false;
        };
        $instOf = function ($c): ?array { // [$name, T] for `$x instanceof T` with a plain class name
            if (!$c instanceof Expr\Instanceof_ || !$c->expr instanceof Expr\Variable || !is_string($c->expr->name) || !$c->class instanceof Node\Name) return null;
            $t = $c->class->toString();
            if (in_array(strtolower($t), ['self', 'static', 'parent'], true) || $c->expr->name === 'this') return null;
            return [$c->expr->name, ltrim($t, '\\')];
        };
        $chain = function ($c, string $op) use (&$chain): array { // the operands of a top-level && / || chain
            return $c instanceof $op ? array_merge($chain($c->left, $op), $chain($c->right, $op)) : [$c];
        };
        $leavesList = function (array $l): bool {
            $last = null;
            foreach ($l as $x) if (!$x instanceof Node\Stmt\Nop) $last = $x;
            return $last instanceof Node\Stmt\Return_ || $last instanceof Node\Stmt\Continue_ || $last instanceof Node\Stmt\Break_
                || $last instanceof Node\Stmt\Expression && $last->expr instanceof Expr\Throw_;
        };
        $record = null; $walkList = null;
        $record = function ($n, array $g) use (&$record, &$walkList, &$map, $instOf, $chain, $writes) {
            if (is_array($n)) {
                if ($n && reset($n) instanceof Node\Stmt) { $walkList($n, $g); return; }
                foreach ($n as $x) $record($x, $g);
                return;
            }
            if (!$n instanceof Node) return;
            if ($n instanceof Node\FunctionLike || $n instanceof Node\Stmt\ClassLike) return;
            if ($n instanceof Expr\Variable && is_string($n->name) && isset($g[$n->name])) $map[spl_object_id($n)] = $g[$n->name];
            if ($n instanceof Node\Stmt\If_) {
                $record($n->cond, $g);
                $in = $g;
                foreach ($chain($n->cond, Expr\BinaryOp\BooleanAnd::class) as $c) {
                    if (($x = $instOf($c)) && !$writes($n->stmts, $x[0]) && !$writes($n->cond, $x[0])) $in[$x[0]] = $x[1];
                }
                $walkList($n->stmts, $in);
                foreach ($n->elseifs as $ei) { $record($ei->cond, $g); $walkList($ei->stmts, $g); }
                if ($n->else) $walkList($n->else->stmts, $g);
                return;
            }
            foreach ($n->getSubNodeNames() as $k) $record($n->$k, $g);
        };
        $walkList = function (array $list, array $g) use (&$record, $instOf, $chain, $writes, $leavesList) {
            foreach (array_values($list) as $i => $s) {
                $record($s, $g);
                if ($s instanceof Node\Stmt\If_ && !$s->elseifs && $s->else === null && $leavesList($s->stmts)) {
                    $rest = array_slice(array_values($list), $i + 1);
                    foreach ($chain($s->cond, Expr\BinaryOp\BooleanOr::class) as $c) {
                        if ($c instanceof Expr\BooleanNot && ($x = $instOf($c->expr)) && !$writes($rest, $x[0]) && !$writes($s->cond, $x[0])) $g[$x[0]] = $x[1];
                    }
                }
                // a write in this statement ends any guard on that variable for the statements after it
                foreach (array_keys($g) as $v) if ($writes($s, $v)) unset($g[$v]);
            }
        };
        $walkList($stmts, []);
        return $map;
    }

    private string $lw = '';

    private function certainLocal(string $name, array $ctx, int $depth): ?array
    {
        [, $fn] = $ctx;
        if (in_array($name, ['GLOBALS', '_GET', '_POST', '_REQUEST', '_SESSION', '_SERVER', '_COOKIE', '_FILES', '_ENV', 'http_response_header'], true)) return null;
        if ($fn instanceof Expr\Closure) foreach ($fn->uses as $u) if ($u->var->name === $name) return null;
        $id = spl_object_id($fn) . "\$$name";
        if (array_key_exists($id, $this->localMemo)) return $this->localMemo[$id] === 'busy' ? null : $this->localMemo[$id];
        $this->localMemo[$id] = 'busy';
        $this->lw = '';
        $res = $this->certainLocalScan($name, $ctx, $depth);
        $this->localMemo[$id] = $res;
        if ($res === null && ($wf = getenv('ST_LOCAL_WHY'))) {
            $fnName = $fn instanceof Node\Stmt\ClassMethod || $fn instanceof Node\Stmt\Function_ ? $fn->name->toString() : '{closure}';
            file_put_contents($wf, (is_string($ctx[0] ?? null) ? $ctx[0] : "?") . "::$fnName\t\$$name\t" . ($this->lw ?: 'kinds') . "\n", FILE_APPEND);
        }
        return $res;
    }

    private function certainLocalScan(string $name, array $ctx, int $depth): ?array
    {
        [, $fn] = $ctx;
        $stmts = $fn->getStmts() ?? [];
        $isVar = fn($v) => $v instanceof Expr\Variable && $v->name === $name;
        $mentions = function ($n) use (&$mentions, $name): bool {
            if (is_array($n)) { foreach ($n as $x) if ($mentions($x)) return true; return false; }
            if (!$n instanceof Node) return false;
            if ($n instanceof Expr\Variable && ($n->name === $name || !is_string($n->name))) return true;
            if ($n instanceof Expr\Closure) { foreach ($n->uses as $u) if ($u->var->name === $name) return true; return false; }
            if ($n instanceof Node\FunctionLike && !$n instanceof Expr\ArrowFunction || $n instanceof Node\Stmt\ClassLike) return false;
            foreach ($n->getSubNodeNames() as $s) if ($mentions($n->$s)) return true;
            return false;
        };
        // definite assignment: the first top-level statement mentioning it is `$x = <expr without $x>;`
        // (batch 40: or an if / elseif / else, a switch with a default, or a try whose every catch defines it or
        // leaves, each arm defining it the same way before any other mention; ST_NO_ARMS=1 off)
        $leaves = fn($s) => $s instanceof Node\Stmt\Return_ || $s instanceof Node\Stmt\Expression && $s->expr instanceof Expr\Throw_;
        $hasJump = function ($n) use (&$hasJump): bool {
            if (is_array($n)) { foreach ($n as $x) if ($hasJump($x)) return true; return false; }
            if (!$n instanceof Node) return false;
            if ($n instanceof Node\Stmt\Break_ || $n instanceof Node\Stmt\Continue_ || $n instanceof Node\Stmt\Goto_) return true;
            if ($n instanceof Node\FunctionLike || $n instanceof Node\Stmt\ClassLike) return false;
            foreach ($n->getSubNodeNames() as $k) if ($hasJump($n->$k)) return true;
            return false;
        };
        $defines = null;
        $definesList = function (array $list, bool $jumpOk = false) use (&$defines, $mentions, $leaves, $hasJump): bool {
            foreach ($list as $s) {
                if ($mentions($s)) return $defines($s);
                if ($leaves($s)) return true;
                if (!$jumpOk && $hasJump($s)) return false;
            }
            return false;
        };
        $defines = function ($s) use (&$defines, $definesList, $mentions, $isVar): bool {
            if ($s instanceof Node\Stmt\Expression && $s->expr instanceof Expr\Assign && $isVar($s->expr->var) && !$mentions($s->expr->expr)) return true;
            // batch 39: a top-level `for` whose init assigns it first (the init always runs, before the condition)
            if ($s instanceof Node\Stmt\For_ && !getenv('ST_NO_FOR_INIT')) {
                foreach ($s->init as $ie) {
                    if ($ie instanceof Expr\Assign && $isVar($ie->var) && !$mentions($ie->expr)) return true;
                    if ($mentions($ie)) return false;
                }
                return false;
            }
            if (getenv('ST_NO_ARMS')) return false;
            if ($s instanceof Node\Stmt\If_) {
                if ($s->else === null || $mentions($s->cond) || !$definesList($s->stmts) || !$definesList($s->else->stmts)) return false;
                foreach ($s->elseifs as $ei) if ($mentions($ei->cond) || !$definesList($ei->stmts)) return false;
                return true;
            }
            if ($s instanceof Node\Stmt\Switch_) {
                if ($mentions($s->cond) || !$s->cases) return false;
                $default = false;
                foreach ($s->cases as $i => $c) {
                    if ($c->cond === null) $default = true; elseif ($mentions($c->cond)) return false;
                    if (!$c->stmts) { if ($i === count($s->cases) - 1) return false; continue; } // falls through to the next case
                    if (!$definesList($c->stmts)) return false;
                }
                return $default;
            }
            if ($s instanceof Node\Stmt\TryCatch) {
                if ($s->finally !== null || !$definesList($s->stmts)) return false;
                foreach ($s->catches as $c) if (($c->var !== null && $isVar($c->var)) || !$definesList($c->stmts)) return false;
                return true;
            }
            return false;
        };
        $first = null;
        $firstKind = 'none';
        foreach ($stmts as $s) {
            if (!$mentions($s)) continue;
            $firstKind = substr(strrchr(get_class($s), '\\'), 1) . ($s instanceof Node\Stmt\Expression ? ':' . substr(strrchr(get_class($s->expr), '\\'), 1) : '');
            if ($defines($s)) $first = $s;
            // batch 40: a local that lives in one top-level loop: the body defines it before any other mention (a
            // break / continue before that is fine), the loop header does not mention it, and nothing after the loop
            // does (ST_NO_LOOP_LOCAL=1 off)
            elseif (!getenv('ST_NO_LOOP_LOCAL') && ($s instanceof Node\Stmt\Foreach_ || $s instanceof Node\Stmt\While_
                    || $s instanceof Node\Stmt\Do_ || $s instanceof Node\Stmt\For_)) {
                $head = $s instanceof Node\Stmt\Foreach_ ? [$s->expr, $s->keyVar, $s->valueVar]
                    : ($s instanceof Node\Stmt\For_ ? [$s->init, $s->cond, $s->loop] : [$s->cond]);
                $after = array_slice($stmts, array_search($s, $stmts, true) + 1);
                if (!$mentions($head) && !$mentions($after) && $definesList($s->stmts, true)) $first = $s;
            }
            break;
        }
        if ($first === null) { $this->lw = 'no definition first: ' . $firstKind; return null; }
        // the writes, and the uses that make it uncertain
        $writes = [];
        $bad = false;
        $inList = function ($l) use (&$inList, $isVar): bool {
            foreach ($l->items as $it) {
                if ($it === null) continue;
                if ($isVar($it->value)) return true;
                if (($it->value instanceof Expr\List_ || $it->value instanceof Expr\Array_) && $inList($it->value)) return true;
            }
            return false;
        };
        $walk = function ($n) use (&$walk, &$writes, &$bad, $isVar, $name, $inList) {
            if ($bad) return;
            if (is_array($n)) { foreach ($n as $x) $walk($x); return; }
            if (!$n instanceof Node) return;
            if ($n instanceof Expr\Closure) { foreach ($n->uses as $u) if ($u->var->name === $name && $u->byRef) $bad = true; return; }
            if ($n instanceof Node\FunctionLike && !$n instanceof Expr\ArrowFunction || $n instanceof Node\Stmt\ClassLike) return;
            if ($n instanceof Expr\Variable && !is_string($n->name)) { $bad = true; return; }
            if ($n instanceof Node\Stmt\Goto_) { $bad = true; return; }
            if ($n instanceof Expr\Assign || $n instanceof Expr\AssignOp || $n instanceof Expr\PreInc || $n instanceof Expr\PostInc
                || $n instanceof Expr\PreDec || $n instanceof Expr\PostDec) {
                if ($isVar($n->var)) $writes[] = $n;
                elseif ($n->var instanceof Expr\ArrayDimFetch) { $b = $n->var; while ($b instanceof Expr\ArrayDimFetch) $b = $b->var; if ($isVar($b)) $writes[] = ['elem']; }
            }
            if ($n instanceof Expr\AssignRef && ($isVar($n->var) || $isVar($n->expr))) { $bad = true; return; }
            if ($n instanceof Expr\AssignRef && $n->expr instanceof Expr\ArrayDimFetch) { $b = $n->expr; while ($b instanceof Expr\ArrayDimFetch) $b = $b->var; if ($isVar($b)) { $bad = true; return; } }
            if ($n instanceof Node\Stmt\Foreach_) {
                if ($n->keyVar !== null && $isVar($n->keyVar)) { $bad = true; return; }
                if ($isVar($n->valueVar)) { if ($n->byRef) { $bad = true; return; } $writes[] = ['foreach', $n->expr]; }
                elseif (($n->valueVar instanceof Expr\List_ || $n->valueVar instanceof Expr\Array_) && $inList($n->valueVar)) { $bad = true; return; }
            }
            if ($n instanceof Expr\Assign && ($n->var instanceof Expr\List_ || $n->var instanceof Expr\Array_)) {
                foreach ($n->var->items as $j => $it) {
                    if ($it === null) continue;
                    if ($it->value instanceof Expr\List_ || $it->value instanceof Expr\Array_) { if ($inList($it->value)) { $bad = true; return; } continue; }
                    if (!$isVar($it->value)) continue;
                    if ($it->byRef || $it->key !== null || !$n->expr instanceof Expr\Array_) { $bad = true; return; }
                    $src = $n->expr->items[$j] ?? null;
                    if ($src === null || $src->key !== null || $src->unpack || $src->byRef) { $bad = true; return; }
                    $writes[] = ['list', $src->value];
                }
            }
            if ($n instanceof Expr\List_ || $n instanceof Expr\Array_) foreach ($n->items as $it) if ($it && $it->byRef && $isVar($it->value)) { $bad = true; return; }
            if ($n instanceof Node\Stmt\Global_ || $n instanceof Node\Stmt\Static_ || $n instanceof Node\Stmt\Unset_) {
                foreach ($n->vars as $v) if ($isVar($v instanceof Node\StaticVar ? $v->var : $v)) { $bad = true; return; }
            }
            if ($n instanceof Node\Stmt\Catch_ && $n->var !== null && $isVar($n->var)) { $bad = true; return; }
            if ($n instanceof Expr\FuncCall && $n->name instanceof Node\Name
                && in_array(strtolower($n->name->toString()), ['extract', 'compact', 'get_defined_vars', 'parse_str', 'func_get_args'], true)) { $bad = true; return; }
            foreach ($n->getSubNodeNames() as $s) $walk($n->$s);
        };
        $walk($stmts);
        if ($bad) { $this->lw = 'unsafe use'; return null; }
        // by reference: built-ins (the in-place array ones only on an array, checked below) and own by-ref positions
        $inplace = false;
        $refWalk = function ($n) use (&$refWalk, &$bad, &$inplace, $isVar) {
            if ($bad) return;
            if (is_array($n)) { foreach ($n as $x) $refWalk($x); return; }
            if (!$n instanceof Node) return;
            if ($n instanceof Node\FunctionLike && !$n instanceof Expr\ArrowFunction || $n instanceof Node\Stmt\ClassLike) return;
            if ($n instanceof Expr\FuncCall || $n instanceof Expr\MethodCall || $n instanceof Expr\StaticCall
                || $n instanceof Expr\NullsafeMethodCall || $n instanceof Expr\New_) {
                if (!$n instanceof Expr\New_ && $n->isFirstClassCallable()) { foreach ($n->getSubNodeNames() as $s) $refWalk($n->$s); return; }
                foreach ($n->args as $i => $a) {
                    if (!$a instanceof Node\Arg) { $bad = true; return; }
                    if (!$isVar($a->value)) continue;
                    if ($a->unpack) { $bad = true; return; }
                    if ($n instanceof Expr\FuncCall && $n->name instanceof Node\Name && function_exists($n->name->toString())) {
                        $rf = new ReflectionFunction($n->name->toString());
                        if ($rf->isInternal()) {
                            $ps = $rf->getParameters();
                            $rp = $ps[$i] ?? (($l = end($ps)) && $l->isVariadic() ? $l : null);
                            if ($rp && $rp->isPassedByReference()) {
                                if ($i === 0 && in_array(strtolower($n->name->toString()), self::ARRAY_INPLACE, true)) $inplace = true;
                                else { $bad = true; return; }
                            }
                            continue;
                        }
                    }
                    $callee = $n instanceof Expr\New_ ? ($n->class instanceof Node\Name ? '__construct' : null)
                        : (($n->name instanceof Node\Identifier || $n->name instanceof Node\Name) ? strtolower($n->name->toString()) : null);
                    if ($callee === null || isset($this->byRefPos[$callee][$i]) || isset($this->byRefPos[$callee]['*'])) { $bad = true; return; }
                }
            }
            foreach ($n->getSubNodeNames() as $s) $refWalk($n->$s);
        };
        $refWalk($stmts);
        if ($bad) { $this->lw = 'by-ref use'; return null; }
        // the kinds, to a fixed point
        $out = [];
        for ($round = 0; $round < 6; $round++) {
            $prev = $out;
            foreach ($writes as $w) {
                if (is_array($w)) {
                    if ($w[0] === 'elem') { if (array_diff(array_keys($out), ['array', 'null'])) return null; $out['array'] = 1; continue; }
                    if ($w[0] === 'list') { $x = $this->certainKinds($w[1], $ctx, $depth + 1); if ($x === null) return null; $out += $x; continue; }
                    // foreach value: only over a literal array whose items are certain
                    if (!$w[1] instanceof Expr\Array_) return null;
                    foreach ($w[1]->items as $it) {
                        if ($it === null || $it->unpack || $it->byRef) return null;
                        $x = $this->certainKinds($it->value, $ctx, $depth + 1);
                        if ($x === null) return null;
                        $out += $x;
                    }
                    continue;
                }
                if ($w instanceof Expr\Assign) { $x = $this->certainKinds($w->expr, $ctx, $depth + 1); if ($x === null) return null; $out += $x; continue; }
                if ($w instanceof Expr\PreInc || $w instanceof Expr\PostInc || $w instanceof Expr\PreDec || $w instanceof Expr\PostDec) {
                    if (!$out) continue; // the first round may meet it before the assignments
                    if (array_diff(array_keys($out), ['int', 'float', 'null'])) return null;
                    if (isset($out['null'])) $out['int'] = 1; // null++ is 1 (null-- stays null)
                    continue;
                }
                // compound ops
                if ($w instanceof Expr\AssignOp\Concat) { $out['string'] = 1; continue; }
                if ($w instanceof Expr\AssignOp\Coalesce) { $x = $this->certainKinds($w->expr, $ctx, $depth + 1); if ($x === null) return null; $out += $x; continue; }
                $x = $this->certainKinds($w->expr, $ctx, $depth + 1);
                if ($x === null) return null;
                if (!$out) continue;
                if ($w instanceof Expr\AssignOp\Plus || $w instanceof Expr\AssignOp\Minus || $w instanceof Expr\AssignOp\Mul
                    || $w instanceof Expr\AssignOp\Div || $w instanceof Expr\AssignOp\Pow) {
                    if (array_diff(array_keys($out), ['int', 'float']) || array_diff(array_keys($x), ['int', 'float'])) return null;
                    $map = [Expr\AssignOp\Plus::class => Expr\BinaryOp\Plus::class, Expr\AssignOp\Minus::class => Expr\BinaryOp\Minus::class,
                            Expr\AssignOp\Mul::class => Expr\BinaryOp\Mul::class, Expr\AssignOp\Div::class => Expr\BinaryOp\Div::class,
                            Expr\AssignOp\Pow::class => Expr\BinaryOp\Pow::class];
                    $r = self::arith($map[get_class($w)], $out, $x, true);
                    if ($r === null) return null;
                    $out += $r;
                } elseif ($w instanceof Expr\AssignOp\Mod || $w instanceof Expr\AssignOp\BitwiseAnd || $w instanceof Expr\AssignOp\BitwiseOr
                          || $w instanceof Expr\AssignOp\BitwiseXor || $w instanceof Expr\AssignOp\ShiftLeft || $w instanceof Expr\AssignOp\ShiftRight) {
                    if (array_diff(array_keys($out), ['int', 'float']) || array_diff(array_keys($x), ['int', 'float'])) return null;
                    $out['int'] = 1;
                } else return null;
            }
            if ($inplace && array_diff(array_keys($out), ['array'])) return null;
            if ($out === $prev) break;
            if ($round === 5) return null;
        }
        return $out ?: null;
    }

    /** True when the function body writes the variable (assignment, ++/--, foreach / list target, by-reference use,
        global / static, unset) or uses variable variables, compact/extract: then a typed parameter's kind is not certain. */
    private function writesVar(Node\FunctionLike $fn, string $name): bool
    {
        $hit = false;
        $isVar = fn($v) => $v instanceof Expr\Variable && ($v->name === $name || !is_string($v->name));
        $walk = function ($n) use (&$walk, &$hit, $isVar, $name) {
            if ($hit) return;
            if (is_array($n)) { foreach ($n as $x) $walk($x); return; }
            if (!$n instanceof Node) return;
            if ($n instanceof Node\FunctionLike && !$n instanceof Expr\ArrowFunction) { // closures: only a by-ref use
                if ($n instanceof Expr\Closure) foreach ($n->uses as $u) if ($u->var->name === $name && $u->byRef) $hit = true;
                return;
            }
            if (($n instanceof Expr\Assign || $n instanceof Expr\AssignOp || $n instanceof Expr\AssignRef || $n instanceof Expr\PreInc
                 || $n instanceof Expr\PostInc || $n instanceof Expr\PreDec || $n instanceof Expr\PostDec) && $isVar($n->var)) $hit = true;
            if ($n instanceof Expr\AssignRef && $isVar($n->expr)) $hit = true;
            if ($n instanceof Node\Stmt\Foreach_ && ($isVar($n->valueVar) || $isVar($n->keyVar) || $n->byRef)) $hit = true;
            if (($n instanceof Expr\List_ || $n instanceof Expr\Array_) ) foreach ($n->items as $it) if ($it && $isVar($it->value) && $it->byRef) $hit = true;
            if ($n instanceof Expr\Assign && ($n->var instanceof Expr\List_ || $n->var instanceof Expr\Array_)) {
                $f = function ($l) use (&$f, $isVar, &$hit) { foreach ($l->items as $it) { if ($it === null) continue; if ($isVar($it->value)) $hit = true; elseif ($it->value instanceof Expr\List_ || $it->value instanceof Expr\Array_) $f($it->value); } };
                $f($n->var);
            }
            if ($n instanceof Node\Stmt\Global_ || $n instanceof Node\Stmt\Static_ || $n instanceof Node\Stmt\Unset_) foreach ($n->vars as $v) if ($isVar($v instanceof Node\StaticVar ? $v->var : $v)) $hit = true;
            if ($n instanceof Expr\FuncCall && $n->name instanceof Node\Name && in_array(strtolower($n->name->toString()), ['extract', 'compact', 'get_defined_vars', 'parse_str'], true)) $hit = true;
            if ($n instanceof Expr\Variable && !is_string($n->name)) $hit = true;
            foreach ($n->getSubNodeNames() as $s) $walk($n->$s);
        };
        $walk($fn->getStmts() ?? []);
        return $hit || $this->passedByRef($fn, $name, false);
    }

    /** Element kinds of an array expression, from the sampled element evidence (types.json propElems, returnElems):
        a property read on a resolved receiver or an own call; null when unknown. */
    private function elemKinds(Expr $e, array $ctx, bool $sure, int $depth): ?array
    {
        if ($sure) return null; // sampled evidence: what may be there, not what certainly is
        $arrayOnly = fn(?array $k) => $k !== null && !array_diff(array_keys($k), ['array', 'null']);
        if (($e instanceof Expr\PropertyFetch || $e instanceof Expr\NullsafePropertyFetch) && $e->name instanceof Node\Identifier) {
            $name = $e->name->toString();
            $out = [];
            foreach ($this->classesOf($e->var, $ctx) as $c) {
                if ($c === '*') return null;
                // the object may be the class or any subclass: every declaration of the property up and below it
                $seen = false;
                foreach (array_merge([$c], ancestors($this->classes, $c), descendants($this->children, $c)) as $a) {
                    if (!isset($this->classes[$a]['props'][$name])) continue;
                    $pid = $this->classes[$a]['name'] . '::$' . $name;
                    $ev = $GLOBALS['pev'][$pid] ?? null;
                    // a redeclaration that holds only int / float / null (Ammo::$damage, the warhead value, below
                    // ShipSystem::$damage, the DamageEntry list): reading an element of it gives null, not an element
                    if ($ev !== null && !array_diff(array_keys($ev), ['int', 'float', 'null'])) { $out['null'] = 1; $seen = true; continue; }
                    if (!$arrayOnly($ev)) return null;
                    $el = $GLOBALS['pelev'][$pid] ?? null;
                    if ($el === null) continue; // never held a non-empty array
                    $out += $el; $seen = true;
                }
                if (!$seen) return null;
            }
            return $out ?: null;
        }
        if ($e instanceof Expr\MethodCall || $e instanceof Expr\StaticCall || $e instanceof Expr\FuncCall) {
            $targets = $this->resolve($e, $ctx);
            if (!$targets) return null;
            $out = [];
            foreach ($targets as $t) {
                if ($t[0] !== 'own' || $t[2] === null) return null;
                $ev = $this->fev[$t[2]] ?? null;
                if ($ev === null || !$arrayOnly($ev['return'] ?? null)) return null;
                $out += $ev['returnElems'] ?? [];
            }
            return $out ?: null;
        }
        return null;
    }

    /** A local variable: every assignment to it in the function, and the parameter's type or evidence. */
    private function varKinds(string $name, array $ctx, bool $sure, int $depth): ?array
    {
        [$class, $fn] = $ctx;
        $id = spl_object_id($fn) . "\$$name/" . (int)$sure;
        if (array_key_exists($id, $this->fnCtx)) return $this->fnCtx[$id] === 'busy' ? null : $this->fnCtx[$id];
        $this->fnCtx[$id] = 'busy';
        $out = [];
        $ok = true;
        foreach ($fn->getParams() as $i => $p) {
            if ($p->var->name !== $name) continue;
            if ($p->byRef || $p->variadic) { $ok = false; break; }
            if ($p->type !== null) { $x = $this->kindsOfType(self::typeText($p->type)); }
            else {
                $key = $fn instanceof Node\Stmt\ClassMethod && $class !== null ? $this->classes[$class]['name'] . '::' . $fn->name->toString()
                     : ($fn instanceof Node\Stmt\Function_ ? '::' . $fn->name->toString() : null);
                $x = $key !== null ? ($this->fev[$key]['params'][$i] ?? null) : null;
                if ($x !== null && $fn instanceof Node\Stmt\ClassMethod && $class !== null && strtolower($fn->name->toString()) !== '__construct') { // as apply.php types it: with the ancestors' evidence (not constructors: their positions are unrelated)
                    foreach (ancestors($this->classes, $class) as $a) {
                        $ak = $this->classes[$a]['methods'][strtolower($fn->name->toString())][1] ?? null;
                        if ($ak !== null) $x += $this->fev[$ak]['params'][$i] ?? [];
                    }
                }
                if ($x !== null && $p->default !== null) { $d = $this->kinds($p->default, $ctx, $sure, $depth + 1); $x = $this->union($x, $d); }
            }
            if ($x === null) { if ($sure) { $paramUnk = true; continue; } $ok = false; break; }
            $out += $x;
        }
        if ($ok && $fn instanceof Expr\Closure) foreach ($fn->uses as $u) if ($u->var->name === $name) $ok = false;
        $unk = $paramUnk ?? false; // sure mode: an assignment of unknown kind (the result is then only a possible float, or unknown)
        $walk = function ($n) use (&$walk, &$out, &$ok, &$unk, $name, $ctx, $sure, $depth) {
            if (!$ok) return;
            if (is_array($n)) { foreach ($n as $x) $walk($x); return; }
            if (!$n instanceof Node) return;
            if ($n instanceof Node\FunctionLike || $n instanceof Node\Stmt\ClassLike) return;
            $isVar = fn($v) => $v instanceof Expr\Variable && $v->name === $name;
            if ($n instanceof Expr\Assign && $isVar($n->var)) {
                $x = $this->kinds($n->expr, $ctx, $sure, $depth + 1);
                if ($x === null) { if ($sure) $unk = true; else { $ok = false; return; } } // sure: keep looking for a float
                else $out += $x;
            } elseif (($n instanceof Expr\AssignOp || $n instanceof Expr\AssignRef || $n instanceof Expr\PreInc || $n instanceof Expr\PostInc
                       || $n instanceof Expr\PreDec || $n instanceof Expr\PostDec) && $isVar($n->var)) {
                if ($n instanceof Expr\AssignOp\Concat) $out['string'] = 1;
                elseif ($n instanceof Expr\AssignOp\Plus || $n instanceof Expr\AssignOp\Minus || $n instanceof Expr\AssignOp\Mul
                        || $n instanceof Expr\AssignOp\Div || $n instanceof Expr\AssignOp\Pow) {
                    $x = self::arith(get_class($n), $out ?: null, $this->kinds($n->expr, $ctx, $sure, $depth + 1), $sure);
                    if ($x === null) { if ($sure) $unk = true; else { $ok = false; return; } }
                    else $out += $x;
                } elseif ($n instanceof Expr\PreInc || $n instanceof Expr\PostInc || $n instanceof Expr\PreDec || $n instanceof Expr\PostDec) {
                    if (isset($out['null'])) $out['int'] = 1;
                } else { $ok = false; return; }
            } elseif (($n instanceof Expr\ArrayDimFetch) && $isVar($n->var)) {
                $out['array'] = 1; // $x[] = ... (also reads; harmless: the kinds only grow)
            } elseif ($n instanceof Node\Stmt\Foreach_ && ($isVar($n->valueVar) || ($n->keyVar && $isVar($n->keyVar)))) {
                if ($n->byRef || !$isVar($n->valueVar)) { $ok = false; return; } // a key variable: left unknown
                $x = $this->elemKinds($n->expr, $ctx, $sure, $depth + 1); // the element kinds of what it walks
                if ($x === null && $sure && ($f = self::mayFloat($this->elemKinds($n->expr, $ctx, false, $depth + 1))) !== null) { $out += $f; $unk = true; }
                elseif ($x === null) { if ($sure) $unk = true; else { $ok = false; return; } }
                else $out += $x;
            } elseif ($n instanceof Node\Stmt\Global_ || $n instanceof Node\Stmt\Static_) {
                foreach ($n instanceof Node\Stmt\Global_ ? $n->vars : $n->vars as $v) if (($v instanceof Expr\Variable && $v->name === $name) || ($v instanceof Node\StaticVar && $v->var->name === $name)) { $ok = false; return; }
            } elseif ($n instanceof Expr\Assign && ($n->var instanceof Expr\List_ || $n->var instanceof Expr\Array_)) {
                $f = function ($l) use (&$f, $isVar, &$ok) { foreach ($l->items as $it) { if ($it === null) continue; if ($isVar($it->value)) $ok = false; elseif ($it->value instanceof Expr\List_ || $it->value instanceof Expr\Array_) $f($it->value); } };
                $f($n->var);
                if (!$ok) return;
            }
            foreach ($n->getSubNodeNames() as $s) $walk($n->$s);
        };
        $walk($fn->getStmts() ?? []);
        // a variable passed to a by-reference parameter of a built-in (preg_match's $m, ...) can take anything
        if ($ok) $ok = !$this->passedByRef($fn, $name, $sure);
        $res = $ok && !$unk && $out ? $out : null;
        if ($res === null && $sure) $res = self::maybe($out); // some assignment may give a float or null, others unknown
        $this->fnCtx[$id] = $res;
        return $res;
    }

    private function passedByRef($fn, string $name, bool $sure): bool
    {
        $found = false;
        $walk = function ($n) use (&$walk, &$found, $name, $sure) {
            if ($found) return;
            if (is_array($n)) { foreach ($n as $x) $walk($x); return; }
            if (!$n instanceof Node) return;
            if ($n instanceof Node\FunctionLike || $n instanceof Node\Stmt\ClassLike) return;
            if ($n instanceof Expr\FuncCall || $n instanceof Expr\MethodCall || $n instanceof Expr\StaticCall
                || $n instanceof Expr\NullsafeMethodCall || $n instanceof Expr\New_) {
                foreach ($n->args as $i => $a) {
                    if (!$a instanceof Node\Arg || !$a->value instanceof Expr\Variable || $a->value->name !== $name) continue;
                    if ($n instanceof Expr\FuncCall && $n->name instanceof Node\Name && function_exists($n->name->toString())) {
                        $rf = new ReflectionFunction($n->name->toString());
                        if ($rf->isInternal()) {
                            $ps = $rf->getParameters();
                            $rp = $ps[$i] ?? (($l = end($ps)) && $l->isVariadic() ? $l : null);
                            if ($rp && $rp->isPassedByReference()) $found = true;
                            continue;
                        }
                    }
                    // an own function or method: by reference only when some own declaration of that name takes this
                    // position by reference (the precomputed byRefPos); a dynamic name or callee may be anything
                    $callee = $n instanceof Expr\New_ ? ($n->class instanceof Node\Name ? '__construct' : null)
                        : (($n->name instanceof Node\Identifier || $n->name instanceof Node\Name) ? strtolower($n->name->toString()) : null);
                    // ($sure, the narrow rule for parameters and returns, keeps the old reading: any own call may take it
                    // by reference; resolving more locals there widened the joined evidence and the strip + re-apply
                    // loop stopped converging)
                    if ($sure || $callee === null || isset($this->byRefPos[$callee][$i]) || isset($this->byRefPos[$callee]['*'])) $found = true;
                }
            }
            foreach ($n->getSubNodeNames() as $s) $walk($n->$s);
        };
        $walk($fn->getStmts() ?? []);
        return $found;
    }

    /** Kind groups for the unknown-receiver rule (batch 22): scalars (int, float, numeric string, string), bool, array,
        object; null is left out (any property can hold one). */
    public static function kindGroups(array $kinds): array
    {
        $g = [];
        foreach (array_keys($kinds) as $k) {
            if ($k === 'null') continue;
            $g[match ($k) { 'int', 'float', 'numstr', 'string' => 'scalar', 'bool' => 'bool', 'array' => 'array', default => 'object' }] = 1;
        }
        return $g;
    }

    /** The unknown-receiver rule (batch 22): a write of kinds $kinds through a receiver of unknown class that never ran
        can be a write into the family $tree (lc list) only when the family's runtime evidence shares a kind group with
        it (an int written through an unknown `$x->damage` is not ShipSystem's array `damage`). Families with no runtime
        evidence, and a write of only null (or of unknown kind), could be any. */
    public function familyMayTake(array $tree, string $name, ?array $kinds): bool
    {
        if (getenv('ST_NO_UR') || $kinds === null || !($kg = self::kindGroups($kinds))) return true; // ST_NO_UR=1: the rule off (to measure it)
        $seen = false;
        foreach ($tree as $lc) {
            $ev = $GLOBALS['pev0'][($this->classes[$lc]['name'] ?? '') . '::$' . $name] ?? null;
            if (!$ev) continue;
            $seen = true;
            if (array_intersect_key(self::kindGroups($ev), $kg)) return true;
        }
        return !$seen;
    }

    /** Kinds the write-site evidence recorded at $where for property $name of any class in $tree (lc set);
        null when the site never ran, [] when it ran but never wrote this family. */
    public function siteKinds(string $where, string $name, array $tree): ?array
    {
        $ev = $GLOBALS['wev'][$where] ?? null;
        if ($ev === null) return null;
        $out = [];
        foreach ($ev as $pid => $kinds) {
            [$c, $p] = explode('::$', $pid, 2);
            if ($p === $name && isset($tree[strtolower($c)])) $out += $kinds;
        }
        return $out;
    }

    /** Problems of a property type under the static rule: list of "where: kinds" ([] = fine). A write site of unknown
        kind, on an unknown receiver or with a dynamic name is judged by its write-site evidence when it ran. */
    public function propProblems(string $lc, string $name, string $type, bool $causes = false): array
    {
        $anc = ancestors($this->classes, $lc);
        $root = $anc ? end($anc) : $lc;
        $tree = array_merge([$root], descendants($this->children, $root));
        $treeSet = array_fill_keys($tree, true);
        $out = [];
        $fits = function (array $kinds) use ($type): bool {
            foreach (array_keys($kinds) as $kk) if (!stAccepts($this->classes, $type, $kk)) return false;
            return true;
        };
        foreach (array_merge($tree, ['*']) as $c) {
            foreach (array_unique($this->dynamic[$c] ?? []) as $w) {
                $sk = $this->siteKinds($w, $name, $treeSet);
                if ($sk === null) { $out[] = $causes ? [$w, 'dynamic name'] : "$w: dynamic name"; continue; }
                if (!$fits($sk)) $out[] = $causes ? [$w, 'evidence ' . implode(',', array_keys($sk))] : "$w: dynamic name, seen " . implode(',', array_keys($sk));
            }
            foreach ($this->props["$c::$name"] ?? [] as [$kinds, $w, $cause]) {
                if ($kinds === null || $c === '*') {
                    $sk = $this->siteKinds($w, $name, $treeSet);
                    if ($sk !== null) { // the site ran: what it wrote into this family (nothing: it writes other classes)
                        if (!$sk) continue;
                        $kinds = ($kinds ?? []) + $sk;
                    } elseif ($c === '*' && !$this->familyMayTake($tree, $name, $kinds)) continue; // never ran, another family's kind
                }
                if ($kinds === null) { $out[] = $causes ? [$w, ($c === '*' ? "unknown receiver, $cause" : $cause) . (isset($GLOBALS['wev'][$w]) ? ' (ran)' : '')] : "$w: unknown"; continue; }
                if (!$fits($kinds)) $out[] = $causes ? [$w, ($c === '*' ? 'unknown receiver: ' : 'kinds: ') . implode(',', array_keys($kinds))] : "$w: " . implode(',', array_keys($kinds));
            }
        }
        return $out;
    }

    /** Batch 40: every kind any write site in the property's family can store (the static rule's kinds: a superset),
        for a family no run ever instantiated; null when a site is of unknown kind, a dynamic name may write it, or
        nothing in source/server writes it. */
    public function propStaticKinds(string $lc, string $name): ?array
    {
        $anc = ancestors($this->classes, $lc);
        $root = $anc ? end($anc) : $lc;
        $tree = array_merge([$root], descendants($this->children, $root));
        $treeSet = array_fill_keys($tree, true);
        $out = []; $n = 0;
        foreach (array_merge($tree, ['*']) as $c) {
            foreach (array_unique($this->dynamic[$c] ?? []) as $w) { // a dynamic name: only a site that ran, by what it wrote
                $sk = $this->siteKinds($w, $name, $treeSet);
                if ($sk === null) return null;
                $out += $sk;
            }
            foreach ($this->props["$c::$name"] ?? [] as [$kinds0, $w, $cause, $kinds]) { // the certain kinds, not the evidence-fed ones
                if ($c === '*') {
                    $sk = $this->siteKinds($w, $name, $treeSet);
                    if ($sk === []) continue; // ran, wrote other families
                    if ($sk === null && !$this->familyMayTake($tree, $name, $kinds0)) continue;
                }
                if ($kinds === null) return null;
                $out += $kinds; $n++;
            }
        }
        return $n ? $out : null;
    }

    /** "Class::method#..." names a private method (batch 30) */
    public function isPrivate(string $id): bool
    {
        if (!preg_match('/^([^:]+)::([^:#]+)#/', $id, $mm)) return false;
        $m = $this->classes[strtolower($mm[1])]['methods'][strtolower($mm[2])][0] ?? null;
        return $m instanceof Node\Stmt\ClassMethod && $m->isPrivate();
    }

    /** Problems of a written parameter or return type under the narrow rule ("Key#r", "Key#p0"). */
    public function sureProblems(string $id, string $type): array
    {
        $out = [];
        $star = preg_match('/::([^:#]+)#(p\d+)$/', $id, $mm) ? ($this->sureStar[strtolower($mm[1]) . '#' . $mm[2]] ?? []) : [];
        if ($star && !getenv('ST_NO_PRIV') && $this->isPrivate($id)) $star = []; // batch 30: unknown receivers never reach a private method
        foreach (array_merge($this->sure[$id] ?? [], $star) as [$kinds, $w]) {
            foreach (array_keys($kinds) as $kk) {
                if ($kk !== 'float' && $kk !== 'null') continue; // the narrow rule: a float or a null the type does not take
                if (!stAccepts($this->classes, $type, $kk)) { $out[] = "$w: " . implode(',', array_keys($kinds)); break; }
            }
        }
        return $out;
    }
}

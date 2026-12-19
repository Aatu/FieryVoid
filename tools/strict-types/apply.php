<?php
/* Writes native types into the real source from the recorder's evidence (coercive mode: no declare(strict_types)).
 *
 *   php apply.php <repo root> <types.json> [--dry] [--report <file>] <file or dir under source/server> ...
 *
 * Only the given files are edited; the whole of source/server is read to find every override and redeclaration.
 * Text edits at the type positions only (everything else byte-identical). The rules (README.md):
 *   - a type comes from observed values only (numeric strings are strings; a float makes it int|float; null makes
 *     it nullable; objects are lifted to the root class of their hierarchy); more than 3 members, or an unknown
 *     kind of value, leaves the member untyped;
 *   - parameters: the method's own calls must have evidence, and the nearest ancestor declaration must either be
 *     typed already or get a type in the same run (a parent left untyped would make a typed child narrower, a fatal
 *     error); each declaration gets the union of its own evidence and its nearest ancestor's type or planned kinds,
 *     so children are never narrower than parents (a wider child is legal: contravariance). A declaration is not
 *     typed when a descendant already typed would not take every member (the child would become narrower);
 *     constructors are exempt (PHP does not check their signatures against the parent's): their own evidence only;
 *   - returns: the method and every override below it must have evidence (or all be void); each gets the union of
 *     its subtree, so children are never wider; a body that can end without a return value is not typed;
 *     return values whose kind shows in the code (return null; return -array_sum(..); return $a . $b; ...) are
 *     added even when not observed (exprKinds);
 *     void when no declaration in the subtree returns a value;
 *   - properties: every redeclaration in the hierarchy gets the same type; all must be observed and edited in the
 *     same run; a declaration without a default gets `= null` and a nullable type (same value as before);
 *   - by-reference and variadic parameters, defaults that are not literals, and members already typed are left alone;
 *   - policy (2026-12-18): no non-void type is written without runtime evidence for that declaration (a wrong
 *     return or class type still throws in coercive mode on an untested path). void is the one exception: it is
 *     decided from the code across the whole override subtree. --check --unevidenced lists written non-void types
 *     with no evidence; with --strip they are removed (with their family), except returns the code alone proves
 *     (every return a literal, cast, arithmetic, comparison, `new X` or `$this` the type takes).
 *
 *   php apply.php <repo root> <types.json> --check [--unevidenced] [--wide] [--strip] <file or dir> ...
 *
 * --wide (Phase B, 2026-12-18) also judges an int|string type (int and string both members) whose evidence has no
 * string or numeric string any more as wrong, so --strip and a re-apply narrow it (parameters and properties only).
 *
 * Checks the native types the conversion wrote (those not in tools/strict-types/base, see base.sh) against the
 * evidence: a type contradicts it when an observed kind is not literally one of its members (a numeric string for
 * int, an int for float, null for a non-nullable type, an object not of the named class or a subclass; only `mixed`
 * takes everything). Members with no evidence are counted, not judged. With --strip the contradicted types are
 * removed, together with every conversion-written type of the same method (parameters and return) or property in
 * the whole class hierarchy, so that a normal run afterwards writes them again consistently from the evidence.
 */
require __DIR__ . '/lib.php';

use PhpParser\Node;
use PhpParser\Node\Expr;
use PhpParser\Node\Stmt;

$args = array_slice($argv, 1);
$repo = realpath(array_shift($args));
$db = json_decode(file_get_contents(array_shift($args)), true);
$dry = false; $reportFile = null; $targets = []; $check = false; $strip = false; $unevidenced = false; $wide = false;
for ($i = 0; $i < count($args); $i++) {
    if ($args[$i] === '--dry') $dry = true;
    elseif ($args[$i] === '--report') $reportFile = $args[++$i];
    elseif ($args[$i] === '--check') $check = true;
    elseif ($args[$i] === '--strip') $strip = true;
    elseif ($args[$i] === '--unevidenced') $unevidenced = true;
    elseif ($args[$i] === '--wide') $wide = true;
    else {
        $t = realpath($args[$i]);
        if ($t === false) { fwrite(STDERR, "no such file or directory: {$args[$i]}\n"); exit(2); } // false would match every file
        $targets[] = $t;
    }
}
/* Members never typed (2026-12-18): they oscillate under strip + re-apply - each apply run writes them from the evidence and
   the next --check contradicts them (the static rule reads another kind at a call site only while the family is untyped).
   "class::method" => list of 0-based parameter indexes, or 'all' (every parameter and the return); "class::$prop". Lower case. */
const ST_SKIP = [
    // batch 42, the guard rule's static misses (ST_GUARD on by default): left untyped so the newly certain receivers do not
    // feed kinds no run can produce into older hand types
    'phasedgravitictorpedo::getphasingshield' => 'all', // its ?ShipSystem return makes torpedo.php:460 a ShipSystem call site that passes applyPhasing's
        // ?BaseShip $target to every getDefensiveDamageMod p0 (hand BaseShip); null cannot get there: getPhasingShield reads $target->factionAge first
    'energydrainingfield::$radius' => 'all', 'energydrainingfield::$boostradiusbonus' => 'all', // Enhancements.php:2729 `+= $enhCount` (an int
        // count the rule cannot see) made them int|float, contradicting the hand `int` getEdfRadius / getEdfBoostedRadius; evidence: int only
    'thoughtshield::$defencemod' => 'all', // int|float|string|null from SupportWeapons' reinforceAmount (client notes, individualNotesTransfer[0]);
        // typed, the hand int|float getDefensiveHitChangeMod return contradicts it; evidence int / float only (the TS client sends numbers)
    'aiorderbuilder::move' => 'all',
    'shipsystem::returnmarines' => [2], // batch 37: $critical->param (an untyped property, any kind); the body guards with is_array: left untyped
    'gravitywells::getpullpath' => 'all',
    'mathlib::addtohexfacing' => 'all',
    'movementorder::__construct' => [6, 7], // batch 38: typed by hand int|float|null (every call site's kinds; the body casts)
    'ballistic::__construct' => [3], // batch 38: typed by hand ?int (the one call site, TacGamedata.php:437)
    'baseship::dogethitsectionpos' => [0], // smoke batch 20: an AoE shot at a flight passes an OffsetCoordinate (Fighter::getArmourBase), never in the evidence; typed by hand
    'weaponloading::__construct' => [0], // smoke batch 19: getTurnsloaded() null in real games, never in the evidence; typed by hand (a strip leaves it untyped)
    'rammingattack::getterrainhexesat' => [2],
    'baseship::getstructuresystem' => [0], // smoke batch 26: a hit-table entry '0:Structure' passes the location as a string; int|string|array|null by hand
    'fighterflight::getstructuresystem' => [0], // (the override of the above)
    'baseship::getstructuresystembywalk' => [0], // (the above's non-int path: null, string, array, an int when the table is off)
    'nebula::offensivebonus' => 'all', // batch 26: \$ob int|float (an offensive bonus may be halved), `return \$ob` for <= 0; int|float -> int|float by hand
    'limpetboredecider::landing' => 'all', // smoke batch 25: $row['order']->totalIntercept (int|float) subtracted from an int chance; int|float by hand
    'aiview::flag' => 'all', // smoke batch 24: returns any weapon property (a string flightExclusiveGroup); mixed by hand
    'shield::getcapacityagainstshooter' => [1], // touch tests batch 21: TrekShieldProjection(Kelly) pass a null shooter; ?BaseShip by hand
    'movement::rowfield' => [0], // touch tests batch 21: MoveLock::sameOrder passes an array row (the body has an is_array branch); by hand
    'shipsystem::setdamages' => [0], 'dualweapon::setdamages' => [0], 'duoweapon::setdamages' => [0], // dead method, array of DamageEntry by hand
    '*::getdamage' => 'all', // hand batch 27: ?FireOrder on all 721 declarations (evidence FireOrder|null; pulse setMin/MaxDamage pass null);
        // returns on the 101 untyped: int|float (dice sums, literals, round(), rake sums), int|float|null for the 86 whose switch on the mode can fall off the end (null = no damage) and Weapon::getDamage above them, the SW ammo's int|array -> int
    '*::getdefensivehitchangemod' => [0, 1, 2, 3, 4], '*::getdefensivedamagemod' => [0, 1, 2, 3, 4], // hand batch 27: the callers'
        // declared types (BaseShip::getHitChanceMod / getDamageMod: BaseShip, BaseShip, ?OffsetCoordinate, int|float|null, ShipSystem;
        // Torpedo::applyPhasing passes an array|OffsetCoordinate $pos)
    '*::setammo' => [0, 1], // hand batch 27: int, int (DB int columns via prepared statements, JSON ints; $amount is stored in the int $ammunition)
    // hand batch 27: the 26 never-ran Weapon / AmmoMissileTemplate fire($gamedata, $fireOrder) overrides take TacGamedata, FireOrder
    // like the 96 typed ones (Weapon::fire is reached only from the firing phase with the game and the order)
    // hand batch 27: stripForJson / stripForJsonDisguised return stdClass on all 28 untyped (each builds a new stdClass or returns parent's)
    // hand batch 28: the families' untyped params as their typed siblings' (callers already pass those to the typed ones);
    // returns by hand (not on ST_SKIP: apply never rewrites a written return): getDefensive*Mod / getInterceptionMod /
    // rollPulses / getExtraPulses / calculateRangePenalty int|float, getPulses int|float (Pulse tree int|float|null), testCritical array
    '*::testcritical' => [0, 2, 3], // BaseShip, array, int|float (ShipSystem::testCritical's)
    '*::applycooldown' => [0], // hand batch 30: TacGamedata as the typed siblings (called from fire(TacGamedata)); HvyGraviticBolt's ?TacGamedata (its fireDefensively(?TacGamedata) calls it)
    '*::whiledocked' => [0], // hand batch 30: BaseShip (HangarOps::serviceDockedFlights passes a FighterFlight, the only caller)
    'hvygraviticbolt::getboostlevel' => [0], 'hvygraviticbolt::getcurdamage' => [0], 'nexusplasmachargethrust::getboostlevel' => [0], 'nexusplasmachargethrust::getextradicebyboostlevel' => [0], 'nexuschargedplasmagun::getboostlevel' => [0], 'nexuschargedplasmagun::getextradicebyboostlevel' => [0], 'nexusheavychargedplasmagun::getboostlevel' => [0], 'nexusheavychargedplasmagun::getextradicebyboostlevel' => [0], // hand batch 32: the private boost pairs (never ran): int|float|string|null turn as NexusPlasmaCharge's (callers pass setSystemDataWindow's int|float|null, TacGamedata::\$currentTurn (untyped), \$gamedata->turn, FireOrder::\$turn int|float|string|null); returns int|float (+= PowerManagementEntry::\$amount)
    'boardingdecider::note' => [3], 'boardingdecider::blocked' => [3], 'boardingdecider::mission' => [3], 'boardingrules::blockedreason' => [3], // hand batch 32: ?int section / location (smoke evidence typed int; BoardingRules::attachSection returns ?int, note() is called with `(\$hostId !== null) ? null : ..`, and blockedReason / note handle null: smoke 0+48 TypeErrors in games 12, 26)
    '*::changefiringmode' => [0], // hand batch 31: int|string|null (evidence int only; --check's static rule sees int, null, string at weapon.php:838, where $this->changeFiringMode($this->firingMode) passes the property, whose declared defaults include mode names 'AoE' / 'Intercept' / 'Ballistic')
    'aiview::__construct' => [2], 'dbmanager::__construct' => 'all', 'chatmessage::__construct' => 'all', // hand batch 31: constructors from their new sites (README Batch 31)
    '*::getsystemarmourstandard' => 'all', // hand batch 30: dead (no caller, no base declaration); getSystemArmourBase's types, returns int (0)
    '*::getspecialabilityvalue' => [0], // hand batch 30: ?array on the SpecialAbility family's $args (BaseShip::getSpecialAbilityValue passes
        // its ?array $args = null, the only caller; the bodies read ['shooter'] / ['target'] or ignore it); BaseShip's own #0 is the string ability
    '*::getinterceptionmod' => [1], // FireOrder (Weapon's; Firing passes the intercepted order)
    '*::rollpulses' => [0, 1, 2], '*::getextrapulses' => [0, 1], '*::getpulses' => [0], // int|float|null turn, int|float needed / rolled
    '*::calculaterangepenalty' => [0], // int|float distance (Weapon's)
    // hand batch 29: the interception queries, the callers' declared types (Firing::isLegalIntercept: ?TacGamedata, FireOrder,
    // getShipById ?BaseShip x3, getSystemById ?ShipSystem; the meteor defence passes a ?FireOrder; firing.php:263 a null
    // shooter / weapon). The overrides' bodies use none of them. Returns bool (Weapon::canInterceptAtAll returned `true`).
    '*::caninterceptatall' => 'all', '*::canfreeinterceptshot' => 'all',
    // hand batch 29, shields: the untyped overrides as their typed root / siblings. doesProtectFromDamage: ShipSystem's params,
    // returns int|float (0, capacity / shots + armour). absorbDamage: DiffuserTendril / ThirdspaceShield's (callers pass
    // the BaseShip, a +/- int|float amount, ?int ids). doProtect: ?BaseShip shooter (Particle passes getUnit()), ?ShipSystem
    // protected (Particle's getStructureSystem), int|float damage / armour; ShipSystem's return int|array (TrekShieldProjection
    // returns 0 when cloaked)
    '*::doesprotectfromdamage' => 'all', '*::absorbdamage' => 'all', '*::doprotect' => 'all',
    // hand batch 29: onDamagedSystem's untyped overrides as Weapon's (each forwards to parent::onDamagedSystem or is reached
    // only through Weapon::doDamage / the shield hooks with literal 0, 0); Weapon's returns void (`return;`)
    '*::ondamagedsystem' => 'all',
    // hand batch 29: ammoExplosion(BaseShip, TacGamedata, int damage (the int rackExplosionDamage), int roll (Dice::d(20)));
    // getPrice(BaseShip $unit): int (callers pass the ship / flight; returns the int enhancementPrice); calculateHitBase's
    // untyped overrides ?TacGamedata, FireOrder as the 60 typed siblings (AIView passes its ?TacGamedata)
    '*::ammoexplosion' => 'all', '*::getprice' => 'all', '*::calculatehitbase' => [0, 1],
    'ammomagazine::$remainingammo' => true,
    'damageentry::$turn' => true, 'fireorder::$turn' => true, 'individualnote::$turn' => true, // batch 14: typed, ~200 int|string|null
                                                                                             // params reading ->turn read float
];
function stItem(Stmt\Property $p, string $name): Node\PropertyItem
{
    foreach ($p->props as $it) if ($it->name->toString() === $name) return $it;
    throw new LogicException("no $name");
}
/* A grouped declaration (`public $a, $b = 1;`) with a typed member is split into one declaration per line (a type
   covers the whole statement; behaviour-preserving); members not typed stay as they were. [start, modifiers text,
   indent], or null when it cannot be split simply (a comment between the members, an attribute, not alone on its line):
   then its family stays untyped. */
function stGroupSplit(string $src, Stmt\Property $p): ?array
{
    $items = $p->props;
    if ($p->attrGroups) return null;
    for ($i = 1; $i < count($items); $i++) {
        $gap = substr($src, $items[$i - 1]->getEndFilePos() + 1, $items[$i]->getStartFilePos() - $items[$i - 1]->getEndFilePos() - 1);
        if (!preg_match('/^\s*,\s*$/', $gap)) return null;
    }
    $start = $p->getStartFilePos();
    if ($p->getDocComment() !== null) $start = max($start, $p->getDocComment()->getEndFilePos() + 1);
    while ($start < strlen($src) && ctype_space($src[$start])) $start++;
    $mods = substr($src, $start, $items[0]->getStartFilePos() - $start);
    if (!preg_match('/^(?:(?:public|protected|private|var|readonly)\s+)+$/i', $mods)) return null;
    $ls = strrpos(substr($src, 0, $start), "\n");
    $indent = substr($src, $ls === false ? 0 : $ls + 1, $start - ($ls === false ? 0 : $ls + 1));
    if (trim($indent) !== '') return null;
    return [$start, $mods, $indent];
}
function stSkipped(string $lc, string $mlc, ?int $param): bool
{
    $s = ST_SKIP["$lc::$mlc"] ?? ST_SKIP["*::$mlc"] ?? null; // '*::method': every class (a hand-typed family)
    if ($s === null) return false;
    return $s === 'all' || ($param !== null && in_array($param, $s, true));
}
$isTarget = function (string $file) use ($targets): bool {
    foreach ($targets as $t) if ($file === $t || str_starts_with($file, $t . '/')) return true;
    return false;
};

/* ---- read everything ---- */
$classes = []; // lc name => [name, parent lc, file, methods lc => [node, key], props => [name => node]]
$files = [];   // file => [src, tokens]
$funcs = [];   // global functions: [file, node, key]
$classNodes = []; $asts = [];
foreach (stServerFiles($repo) as $file) {
    $src = file_get_contents($file);
    try { $ast = stParser()->parse($src); } catch (Throwable $e) { continue; }
    $files[$file] = [$src, stParser()->getTokens()];
    $asts[$file] = $ast;
    $walk = function ($n) use (&$walk, &$classes, &$funcs, &$classNodes, $file) {
        if (is_array($n)) { foreach ($n as $x) $walk($x); return; }
        if (!$n instanceof Node) return;
        if ($n instanceof Stmt\ClassLike && $n->name !== null) {
            $lc = strtolower($n->name->toString());
            if (isset($classes[$lc])) return; // duplicate class name (an _old copy): the first wins, as in the classmap
            $c = ['name' => $n->name->toString(), 'parent' => null, 'file' => $file, 'iface' => !$n instanceof Stmt\Class_,
                  'ext' => [], 'methods' => [], 'props' => []];
            if ($n instanceof Stmt\Class_) {
                if ($n->extends) $c['parent'] = strtolower($n->extends->toString());
                foreach ($n->implements as $i) $c['ext'][] = $i->toString();
            }
            foreach ($n->getMethods() as $m) $c['methods'][strtolower($m->name->toString())] = [$m, stKey($n, $m)];
            foreach ($n->getProperties() as $p) foreach ($p->props as $item) $c['props'][$item->name->toString()] = $p;
            $classes[$lc] = $c;
            $classNodes[$lc] = $n;
            return;
        }
        if ($n instanceof Stmt\Function_) { $funcs[] = [$file, $n, stKey(null, $n)]; return; }
        foreach ($n->getSubNodeNames() as $s) $walk($n->$s);
    };
    $walk($ast);
}
$children = [];
foreach ($classes as $lc => $c) if ($c['parent'] !== null) $children[$c['parent']][] = $lc;

function ancestors(array $classes, string $lc): array
{
    $out = [];
    while (($p = $classes[$lc]['parent'] ?? null) !== null && isset($classes[$p])) { $out[] = $p; $lc = $p; }
    return $out;
}
function descendants(array $children, string $lc): array
{
    static $memo = []; // one class tree per run
    if (isset($memo[$lc])) return $memo[$lc];
    $out = [];
    foreach ($children[$lc] ?? [] as $c) { $out[] = $c; array_push($out, ...descendants($children, $c)); }
    return $memo[$lc] = $out;
}
/** True when $lc or an ancestor extends/implements something outside source/server that has $method / is unknown. */
function externalHas(array $classes, string $lc, string $method): bool
{
    foreach (array_merge([$lc], ancestors($classes, $lc)) as $a) {
        $c = $classes[$a];
        if ($c['parent'] !== null && !isset($classes[$c['parent']])) {
            if (!class_exists($c['parent']) || method_exists($c['parent'], $method)) return true;
        }
        foreach ($c['ext'] as $i) {
            if (isset($classes[strtolower($i)])) continue; // own interfaces: handled as part of the hierarchy (ifaceFamily)
            if (!interface_exists($i) || method_exists($i, $method)) return true;
        }
    }
    return false;
}
/** The project's own interfaces as part of the hierarchy. When $lc's tree (from its root class down) has a class
    implementing an own interface that declares $mlc, the family is every class tree joined through such interfaces
    (each interface's implementers, from their root classes down) plus the interfaces: lc names, interfaces included.
    [] when no own interface declaring $mlc is involved (the ordinary rules apply). Parameters of a family all get
    one type (the union of its declarations' evidence, all needed); an interface's return type is written only when
    every class declaration of the family has the same one. */
function ifaceFamily(array $classes, array $children, string $lc, string $mlc): array
{
    static $memo = [], $implementers = null;
    if ($implementers === null) {
        $implementers = [];
        foreach ($classes as $c => $info) foreach ($info['ext'] as $i) $implementers[strtolower($i)][] = $c;
    }
    if (!isset($classes[$lc])) return [];
    $rootOf = function (string $c) use ($classes): string { $a = ancestors($classes, $c); return $a ? end($a) : $c; };
    if ($classes[$lc]['iface']) { // start from an interface: from its first implementer (or nothing)
        $first = ($implementers[$lc] ?? [])[0] ?? null;
        return $first === null || !isset($classes[$lc]['methods'][$mlc]) ? [] : ifaceFamily($classes, $children, $first, $mlc);
    }
    $start = $rootOf($lc);
    if (isset($memo["$start::$mlc"])) return $memo["$start::$mlc"];
    $roots = [$start => true]; $ifaces = []; $queue = [$start];
    while ($queue) {
        $r = array_pop($queue);
        foreach (array_merge([$r], descendants($children, $r)) as $c) {
            foreach ($classes[$c]['ext'] as $i) {
                $il = strtolower($i);
                if (!isset($classes[$il]) || !$classes[$il]['iface'] || !isset($classes[$il]['methods'][$mlc]) || isset($ifaces[$il])) continue;
                $ifaces[$il] = true;
                foreach ($implementers[$il] ?? [] as $d) {
                    $dr = $rootOf($d);
                    if (!isset($roots[$dr])) { $roots[$dr] = true; $queue[] = $dr; }
                }
            }
        }
    }
    $out = [];
    if ($ifaces) {
        $out = array_keys($ifaces);
        foreach (array_keys($roots) as $r) array_push($out, $r, ...descendants($children, $r));
    }
    foreach (array_keys($roots) as $r) $memo["$r::$mlc"] = $out;
    return $out;
}
function rootClass(array $classes, string $name): string
{
    $lc = strtolower($name);
    if (!isset($classes[$lc])) return $name;
    $anc = ancestors($classes, $lc);
    return $classes[$anc ? end($anc) : $lc]['name'];
}

/** Native type for a set of observed kinds, or null when it cannot be typed. */
function typeFor(array $classes, array $kinds): ?string
{
    $nullable = isset($kinds['null']);
    unset($kinds['null']);
    if (!$kinds) return null;
    $m = [];
    foreach (array_keys($kinds) as $k) {
        switch ($k) {
            case 'int': $m['int'] = 1; break;
            case 'float': $m['int'] = 1; $m['float'] = 1; break;
            case 'string': case 'numstr': $m['string'] = 1; break;
            case 'bool': $m['bool'] = 1; break;
            case 'array': $m['array'] = 1; break;
            case 'other': return null;
            default: $m['~' . rootClass($classes, $k)] = 1;
        }
    }
    if (count($m) > 3) return null;
    $order = ['int' => 0, 'float' => 1, 'string' => 2, 'bool' => 3, 'array' => 4];
    $names = array_keys($m);
    usort($names, fn($a, $b) => [$order[$a] ?? 9, $a] <=> [$order[$b] ?? 9, $b]);
    $names = array_map(fn($n) => ltrim($n, '~'), $names);
    if ($nullable) return count($names) === 1 ? '?' . $names[0] : implode('|', $names) . '|null';
    return implode('|', $names);
}

/** Kind of a default value expression, or false when it is not a literal. */
function defaultKind(?Expr $e)
{
    if ($e === null) return null;
    if ($e instanceof Node\Scalar\Int_) return 'int';
    if ($e instanceof Node\Scalar\Float_) return 'float';
    if ($e instanceof Node\Scalar\String_) return is_numeric($e->value) ? 'numstr' : 'string';
    if ($e instanceof Expr\Array_) return 'array';
    if ($e instanceof Expr\UnaryMinus) return defaultKind($e->expr);
    if ($e instanceof Expr\ConstFetch) {
        $n = strtolower($e->name->toString());
        if ($n === 'null') return 'null';
        if ($n === 'true' || $n === 'false') return 'bool';
    }
    return false;
}

/** Kinds a return expression can have that are clear from its form alone (literals, arithmetic, casts, numeric
    built-ins, comparisons, concatenation); [] when it cannot be told without running it. */
function exprKinds(Expr $e): array
{
    $dk = defaultKind($e);
    if ($dk !== false && $dk !== null) return [$dk];
    if ($e instanceof Expr\UnaryMinus || $e instanceof Expr\UnaryPlus) return ['int', 'float'];
    if ($e instanceof Expr\BinaryOp\Plus || $e instanceof Expr\BinaryOp\Minus || $e instanceof Expr\BinaryOp\Mul
        || $e instanceof Expr\BinaryOp\Div || $e instanceof Expr\BinaryOp\Mod || $e instanceof Expr\BinaryOp\Pow) return ['int', 'float'];
    if ($e instanceof Expr\BinaryOp\Concat || $e instanceof Expr\Cast\String_ || $e instanceof Node\Scalar\InterpolatedString) return ['string'];
    if ($e instanceof Expr\Cast\Int_) return ['int'];
    if ($e instanceof Expr\Cast\Double) return ['float'];
    if ($e instanceof Expr\Cast\Bool_ || $e instanceof Expr\BooleanNot || $e instanceof Expr\BinaryOp\Identical
        || $e instanceof Expr\BinaryOp\NotIdentical || $e instanceof Expr\BinaryOp\Equal || $e instanceof Expr\BinaryOp\NotEqual
        || $e instanceof Expr\BinaryOp\Smaller || $e instanceof Expr\BinaryOp\SmallerOrEqual || $e instanceof Expr\BinaryOp\Greater
        || $e instanceof Expr\BinaryOp\GreaterOrEqual || $e instanceof Expr\BinaryOp\BooleanAnd || $e instanceof Expr\BinaryOp\BooleanOr
        || $e instanceof Expr\Instanceof_) return ['bool'];
    if ($e instanceof Expr\Cast\Array_) return ['array'];
    if ($e instanceof Expr\FuncCall && $e->name instanceof Node\Name) {
        switch (strtolower($e->name->toString())) {
            case 'count': case 'intval': case 'strlen': return ['int'];
            case 'floor': case 'ceil': case 'floatval': return ['float'];
            case 'array_sum': case 'abs': case 'round': return ['int', 'float'];
        }
    }
    return [];
}

/** True when the statement list always ends in return/throw/exit. */
function terminates(array $stmts): bool
{
    while ($stmts && end($stmts) instanceof Stmt\Nop) array_pop($stmts); // a trailing comment is a Nop (batch 39)
    $last = end($stmts);
    if (!$last) return false;
    if ($last instanceof Stmt\Return_) return true;
    if ($last instanceof Stmt\Expression && ($last->expr instanceof Expr\Throw_ || $last->expr instanceof Expr\Exit_)) return true;
    if ($last instanceof Stmt\If_) {
        if (!$last->else || !terminates($last->stmts) || !terminates($last->else->stmts)) return false;
        foreach ($last->elseifs as $ei) if (!terminates($ei->stmts)) return false;
        return true;
    }
    return false;
}

$fev = $db['functions'];
$pev = $db['properties'];
$pev0 = $pev; // the runtime evidence alone (the unknown-receiver rule, assign.php familyMayTake)
$pelev = $db['propElems'] ?? []; // sampled element kinds of array properties (assign.php: foreach values, array reads)
$wev = $db['writes'] ?? []; // write-site evidence: "source/server/..php:line" => ["Class::$prop" => kinds] (TypeRec::w)
/* A redeclaration no run instantiated holds its default until a write changes it, and every write is judged by the
   static rule or its write-site evidence: so its literal default is its evidence, when its family has runtime evidence. */
foreach ($classes as $lc => $c) {
    foreach ($c['props'] as $name => $p) {
        if ($p->isStatic() || isset($pev[$c['name'] . '::$' . $name])) continue;
        $dk = defaultKind(stItem($p, $name)->default);
        if ($dk === false) continue;
        $anc = ancestors($classes, $lc);
        $root = $anc ? end($anc) : $lc;
        foreach (array_merge([$root], descendants($children, $root)) as $a) {
            if (isset($classes[$a]['props'][$name]) && !$classes[$a]['props'][$name]->isStatic() && !empty($pev[$classes[$a]['name'] . '::$' . $name])) {
                $pev[$c['name'] . '::$' . $name] = [$dk ?? 'null' => 0];
                break;
            }
        }
    }
}
require __DIR__ . '/assign.php';
for ($pass = 0; $pass < 2; $pass++) { // the second pass infers with the joined evidence (a parameter made int|float by a call site);
    // more passes do not converge (batch 11: 4 passes took 4 minutes and spread kinds from unresolved receivers)
$before = [$fev, $pev];
$static = null; // the previous pass's object freed first: two alive at once doubled the peak memory
$static = new StAssign($classes, $children, $fev, $asts);
if ($pass === 0) foreach (array_diff_key(SITE_HINTS, StAssign::$hintUsed) as $k => $_) fwrite(STDERR, "SITE_HINTS: no write matches $k (stale?)\n");
if (getenv('ST_MEM')) fwrite(STDERR, sprintf("pass %d: %d MB, %d sure ids, %d sure entries, %d by name, %d prop ids\n", $pass, memory_get_usage(true) >> 20, count($static->sure), array_sum(array_map('count', $static->sure)), array_sum(array_map('count', $static->sureStar)), count($static->props)));
if (getenv('ST_MEM') && $pass === 0) { $c = array_map('count', $static->sure); arsort($c); foreach (array_slice($c, 0, 8, true) as $i => $n) fwrite(STDERR, "  $n $i\n"); $ws = []; foreach ($static->sure as $l) foreach ($l as [, $w]) $ws[$w] = ($ws[$w] ?? 0) + 1; arsort($ws); foreach (array_slice($ws, 0, 8, true) as $i => $n) fwrite(STDERR, "  $n $i\n"); }
/* What the code shows for sure joins the evidence where there is evidence already (never creates it): a `return
   round(..)` or an argument `$x / 2` makes the member int|float; a property's assigned kinds likewise. */
if ($why = getenv('ST_WHY')) { foreach ([$static->sure, $static->sureStar] as $tbl) foreach ($tbl as $id => $list) if (stripos($id, $why) !== false) foreach ($list as [$kinds, $w]) fwrite(STDERR, "why $id: " . implode(',', array_keys($kinds)) . " at $w\n"); } // ST_WHY=<id part>: the static sites joined into that evidence
foreach ($static->sure as $id => $list) {
    preg_match('/^(.*)#(r|p(\d+))$/', $id, $mm);
    if (!isset($fev[$mm[1]])) continue;
    foreach ($list as [$kinds]) {
        if ($mm[2] === 'r') { if (!empty($fev[$mm[1]]['return'])) foreach ($kinds as $k => $_) $fev[$mm[1]]['return'][$k] ??= 0; }
        elseif (!empty($fev[$mm[1]]['params'][(int)$mm[3]])) foreach ($kinds as $k => $_) $fev[$mm[1]]['params'][(int)$mm[3]][$k] ??= 0;
    }
}
if ($static->sureStar) { // call sites on an unknown receiver: every method of that name
    $keysByName = [];
    foreach (array_keys($fev) as $fk) if (($cp = strrpos($fk, '::')) !== false) $keysByName[strtolower(substr($fk, $cp + 2))][] = $fk;
    foreach ($static->sureStar as $sid => $list) {
        [$mlc, $pi] = explode('#p', $sid);
        foreach ($keysByName[$mlc] ?? [] as $fk) {
            if (empty($fev[$fk]['params'][(int)$pi])) continue;
            if (!getenv('ST_NO_PRIV') && $static->isPrivate("$fk#p$pi")) continue; // batch 30: unknown receivers never reach a private method
            // batch 30, the unknown-receiver rule for call sites (as batch 22's for writes): a site whose sure kinds share no
            // kind group (scalar / bool / array / object; null aside) with what this method was seen to receive there is
            // taken to call another family of the same name (BaseShip::getSpecialAbilityValue's string ability name is not
            // the SpecialAbility systems' array $args). ST_NO_UR_CALL=1 turns it off.
            $evg = StAssign::kindGroups(array_filter($fev[$fk]['params'][(int)$pi], fn($c) => $c > 0));
            foreach ($list as [$kinds]) {
                $sg = StAssign::kindGroups($kinds);
                if (!getenv('ST_NO_UR_CALL') && $sg && $evg && !array_intersect_key($sg, $evg)) continue;
                foreach ($kinds as $k => $_) $fev[$fk]['params'][(int)$pi][$k] ??= 0;
            }
        }
    }
}
$treeOf = []; // lc => [tree lc list, tree lc set] (the unknown-receiver rule below)
foreach ($static->props as $id => $list) {
    [$c, $name] = explode('::', $id);
    foreach ($c === '*' ? array_keys($classes) : [$c] as $lc) {
        if ($c !== '*' && !isset($classes[$lc]['props'][$name]) && !getenv('ST_NO_DECL_JOIN')) { // batch 25: a write through $this in a
            // subclass that inherits the property joins the declaring class's evidence (evidence is keyed by declaring class)
            foreach (ancestors($classes, $lc) as $a) if (isset($classes[$a]['props'][$name])) { $lc = $a; break; }
        }
        $pid = ($classes[$lc]['name'] ?? '') . '::$' . $name;
        if (!isset($pev[$pid])) continue;
        if ($c === '*' && !isset($treeOf[$lc])) {
            $anc = ancestors($classes, $lc);
            $tl = array_merge([$anc ? end($anc) : $lc], descendants($children, $anc ? end($anc) : $lc));
            $treeOf[$lc] = [$tl, array_fill_keys($tl, true)];
        }
        foreach ($list as [$kinds, $w]) {
            if ($c === '*' && !getenv('ST_NO_UR')) { // an unknown receiver (batch 22): only into the families it wrote when it ran, or could write
                $sk = $static->siteKinds($w, $name, $treeOf[$lc][1]);
                if ($sk === [] || ($sk === null && !$static->familyMayTake($treeOf[$lc][0], $name, $kinds))) continue;
            }
            foreach ($kinds ?? [] as $k => $_) $pev[$pid][$k] ??= 0;
        }
    }
}
if ($before === [$fev, $pev]) break;
if (getenv('ST_PASSES')) fwrite(STDERR, "pass $pass joined more evidence\n");
}
if ($check) { require __DIR__ . '/check.php'; exit(0); }

/* ---- per method: what each declaration could take on its own ---- */
$decl = []; // "lc::mlc" => info
foreach ($classes as $lc => $c) {
    foreach ($c['methods'] as $mlc => [$m, $key]) {
        $ev = $fev[$key] ?? null;
        $returns = stOwnReturns($m, $hasYield);
        $valueReturns = array_filter($returns, fn($r) => $r->expr !== null);
        $decl["$lc::$mlc"] = [
            'class' => $lc, 'node' => $m, 'file' => $c['file'], 'ev' => $ev, 'iface' => $c['iface'],
            'abstract' => $m->stmts === null, 'external' => externalHas($classes, $lc, $mlc),
            'void' => !$valueReturns && !$hasYield && !$m->byRef && $m->stmts !== null,
            'retOk' => $m->stmts !== null && !$hasYield && !$m->byRef && count($valueReturns) === count($returns) && terminates($m->stmts),
        ];
    }
}
$declOf = fn(string $lc, string $mlc) => $decl["$lc::$mlc"] ?? null;

/* Return type of a declaration: [type, kinds] or false. Typed only when every override below it is typed too
   (each with the union of its own subtree, so a child is never wider than its parent). */
$retMemo = [];
$inferred = []; // ids whose return type came from static inference (batch 23), not evidence
$retWhy = []; // batch 38: id => why retPlan left it (ST_RET_WHY=<file> writes it)
$rw = function (string $id, string $why) use (&$retWhy) { $retWhy[$id] ??= $why; return false; };
$retPlan = function (string $id) use (&$retPlan, &$retMemo, &$inferred, &$retWhy, $rw, $decl, $declOf, $classes, $children, $isTarget, $static) {
    if (array_key_exists($id, $retMemo)) return $retMemo[$id] === false ? false : $retMemo[$id][0];
    $retMemo[$id] = false; // no cycles in a class tree, but be safe
    $d = $decl[$id];
    [$lc, $mlc] = explode('::', $id);
    if ($d['node']->returnType !== null || in_array($mlc, ['__construct', '__destruct', '__clone'], true) || stSkipped($lc, $mlc, null)
        || !$isTarget($d['file']) || $d['abstract'] || $d['iface'] || $d['external'])
        return $rw($id, $d['node']->returnType !== null ? 'typed' : (stSkipped($lc, $mlc, null) ? 'ST_SKIP' : ($d['abstract'] ? 'abstract' : ($d['iface'] ? 'interface' : ($d['external'] ? 'external parent' : 'ctor/not target')))));
    $kinds = []; $voids = 0; $n = 0;
    foreach ($children[$lc] ?? [] as $child) {
        // the nearest overrides below: walk down until a class declares it
        $stack = [$child];
        while ($stack) {
            $c = array_pop($stack);
            if (($cd = $declOf($c, $mlc)) !== null && $cd['node']->returnType !== null && !getenv('ST_NO_TYPED_BELOW')) {
                // batch 38: an override already typed joins by its declared type (it and everything below it already
                // return within it), so the parent takes the union of its own evidence and that type: never narrower
                $tt = StAssign::typeText($cd['node']->returnType);
                $tk = strtolower($tt) === 'void' ? [] : stTypeKinds($cd['node']->returnType);
                if ($tk === null) return $rw($id, 'override below: typed ' . $tt);
                $n++;
                if (strtolower($tt) === 'void') $voids++; else $kinds += $tk;
            } elseif ($cd !== null) {
                if ($retPlan("$c::$mlc") === false) return $rw($id, 'override below: ' . preg_replace('/^override below: /', '', $retWhy["$c::$mlc"] ?? '?'));
                [$t, $k] = $retMemo["$c::$mlc"];
                $n++;
                if ($t === 'void') $voids++; else $kinds += $k;
            } else {
                foreach ($children[$c] ?? [] as $cc) $stack[] = $cc;
            }
        }
    }
    if ($d['void']) {
        if ($voids !== $n) return $rw($id, 'void here, value below');
        $retMemo[$id] = ['void', []];
        return 'void';
    }
    if ($voids) return $rw($id, 'value here, void below');
    if (!$d['retOk']) return $rw($id, 'body may end without a value');
    if ($d['ev'] === null && !getenv('ST_NO_INFER')) { // never ran (batch 23): typed only when every return is statically certain
        foreach (stOwnReturns($d['node']) as $r) {
            $x = $static->certainKinds($r->expr, [$lc, $d['node']]);
            if ($x === null) return $rw($id, 'never ran, uncertain return: ' . stRetShape($r->expr));
            $kinds += $x;
        }
        $type = typeFor($classes, $kinds);
        if ($type === null) return $rw($id, 'never ran, too many kinds');
        $inferred[$id] = $type;
        $retMemo[$id] = [$type, $kinds];
        return $type;
    }
    if (empty($d['ev']['return'])) return $rw($id, 'ran, no return observed');
    foreach ($d['ev']['return'] as $k => $c) $kinds[$k] = 1;
    foreach (stOwnReturns($d['node']) as $r) { // returns on paths the tests did not take (return null; return -array_sum(..); ...)
        foreach (exprKinds($r->expr) as $lk) $kinds[$lk] = 1;
    }
    $type = typeFor($classes, $kinds);
    if ($type === null) return $rw($id, 'ran, kinds not expressible');
    $retMemo[$id] = [$type, $kinds];
    return $type;
};
/** Shape of a return expression (ST_RET_WHY buckets). */
function stRetShape(?Expr $e): string
{
    if ($e instanceof Expr\MethodCall || $e instanceof Expr\NullsafeMethodCall) return ($e->var instanceof Expr\Variable && $e->var->name === 'this') ? 'call $this->m()' : 'call $x->m()';
    if ($e instanceof Expr\StaticCall) return 'static call';
    if ($e instanceof Expr\FuncCall) return 'function call';
    if ($e instanceof Expr\PropertyFetch || $e instanceof Expr\NullsafePropertyFetch) return ($e->var instanceof Expr\Variable && $e->var->name === 'this') ? 'property $this->p' : 'property $x->p';
    if ($e instanceof Expr\Variable) return 'local / param';
    if ($e instanceof Expr\ArrayDimFetch) return 'array read';
    return $e === null ? 'none' : (new \ReflectionClass($e))->getShortName();
}


/** Kinds of a native type's members (for a typed ancestor's parameter); null when typeFor cannot express it. */
function stTypeKinds(Node|string $t): ?array
{
    $out = [];
    foreach (explode('|', is_string($t) ? $t : StAssign::typeText($t)) as $m) {
        if (str_starts_with($m, '?')) { $out['null'] = 1; $m = substr($m, 1); }
        $l = strtolower(ltrim($m, '\\'));
        switch ($l) {
            case 'int': case 'float': case 'string': case 'bool': case 'array': case 'null': $out[$l] = 1; break;
            case 'false': case 'true': $out['bool'] = 1; break;
            case 'mixed': case 'object': case 'iterable': case 'callable': case 'self': case 'static': case 'void': case 'never': return null;
            default: $out[ltrim($m, '\\')] = 1;
        }
    }
    return $out;
}

/* Parameter $i of a declaration: ['typed', kinds] (typed already), ['new', kinds, type] (typed in this run) or false.
   The nearest ancestor declaration must be typed or planned (its kinds join this one's: never narrower); a
   descendant already typed must take every member of the new type. Constructors: own evidence only. */
$paramMemo = []; $paramWhy = [];
$paramInferred = []; $paramSkip = []; // batch 24: params inferred from call sites ("id#i" => type), skip reasons => count
$paramPlan = function (string $id, int $i) use (&$paramPlan, &$paramWhy, &$paramMemo, &$paramInferred, &$paramSkip, $decl, $declOf, $classes, $children, $isTarget, $static) {
    if (array_key_exists("$id#$i", $paramMemo)) return $paramMemo["$id#$i"];
    $paramMemo["$id#$i"] = false;
    $d = $decl[$id];
    [$lc, $mlc] = explode('::', $id);
    $p = $d['node']->params[$i] ?? null;
    if ($p === null || $p->byRef || $p->variadic || stSkipped($lc, $mlc, $i)) { $paramWhy["$id#$i"] = $p === null ? 'no param' : ($p->byRef ? 'by reference' : ($p->variadic ? 'variadic' : 'ST_SKIP')); return false; }
    if ($p->type !== null) {
        $k = stTypeKinds($p->type);
        return $paramMemo["$id#$i"] = $k === null ? false : ['typed', $k];
    }
    $dk = defaultKind($p->default);
    $infer = $d['ev'] === null && !getenv('ST_NO_PARAM_INFER'); // never ran (batch 24): from the call sites
    if ($dk === false || !$isTarget($d['file']) || ($d['ev'] === null && !$infer) || $d['abstract'] || $d['iface'] || $d['external']
        || (!$infer && empty($d['ev']['params'][$i])) || ifaceFamily($classes, $children, $lc, $mlc)) {
        $paramWhy["$id#$i"] = $dk === false ? 'non-literal default' : ($d['abstract'] || $d['iface'] ? 'abstract / interface' : (ifaceFamily($classes, $children, $lc, $mlc) ? 'interface family' : ($d['ev'] === null ? 'never ran (inference off)' : (empty($d['ev']['params'][$i]) ? 'ran, never passed' : 'not a target'))));
        return false;
    }
    $kinds = [];
    if ($infer) {
        $x = $static->inferParam($classes[$lc]['methods'][$mlc][1], $mlc, $i, $p->default !== null, $lc);
        if (is_string($x)) { $paramSkip[explode(':', $x)[0]] = ($paramSkip[explode(':', $x)[0]] ?? 0) + 1; $paramWhy["$id#$i"] = "never ran: $x"; return false; }
        $kinds = $x;
        /* A veto, never evidence: the touch test (tests/server/snapshot/touch) ran this method on the base tree with a
           made-up argument of another kind and the base code ran fine with it; the type would make that a TypeError. */
        static $touched = null;
        $touched ??= json_decode(gzdecode(file_get_contents(dirname(__DIR__, 2) . '/tests/server/snapshot/touch/touched.json.gz')), true);
        $tk = $touched[$classes[$lc]['name'] . '::' . $d['node']->name->toString()]['args'][$i] ?? null;
        // batch 37: ST_NO_TOUCH_VETO=1 types them anyway (every call site in source/server is certain, so the touch argument
        // is made up); then accept each touch regression in accepted.json with the callers as the reason.
        if (!getenv('ST_NO_TOUCH_VETO') && $tk !== null && !isset($kinds[$tk]) && !($tk === 'int' && isset($kinds['float'])) && !($tk === 'numstr' && isset($kinds['string']))
            && !(isset($classes[strtolower($tk)]) && array_filter(array_keys($kinds), fn($k) => isset($classes[strtolower($k)]) && ($k === $tk || in_array(strtolower($k), ancestors($classes, strtolower($tk)), true))))) {
            $paramSkip['touch test passed another kind'] = ($paramSkip['touch test passed another kind'] ?? 0) + 1;
            if ($vl = getenv('ST_TOUCH_VETO_LIST')) file_put_contents($vl, $classes[$lc]['name'] . '::' . $d['node']->name->toString() . "#p$i " . $d['file'] . ':' . $d['node']->getStartLine() . ' inferred ' . implode('|', array_keys($kinds)) . " touch $tk\n", FILE_APPEND); // batch 32: list the vetoes
            $paramWhy["$id#$i"] = 'never ran: touch veto';
            return false;
        }
    } else foreach ($d['ev']['params'][$i] as $k => $n) $kinds[$k] = 1;
    if ($dk !== null) $kinds[$dk] = 1;
    if ($mlc !== '__construct') {
        foreach (ancestors($classes, $lc) as $a) {
            if ($declOf($a, $mlc) === null) continue;
            $ap = $paramPlan("$a::$mlc", $i);
            if ($ap === false) { $paramWhy["$id#$i"] = 'ancestor untyped: ' . ($paramWhy["$a::$mlc#$i"] ?? '?'); return false; }
            $kinds += $ap[1];
            break; // the nearest declaration already holds its own ancestors' kinds
        }
    }
    $t = typeFor($classes, $kinds);
    if ($t === null) { $paramWhy["$id#$i"] = ($d['ev'] === null ? 'never ran' : 'ran') . ': kinds not expressible'; return false; }
    $members = stTypeKinds($t);
    static $typedBelow = []; // "lc::mlc" => descendant declarations with a typed parameter somewhere (computed once)
    if ($mlc !== '__construct' && !isset($typedBelow[$id])) {
        $typedBelow[$id] = [];
        foreach (descendants($children, $lc) as $c) {
            $cd = $declOf($c, $mlc);
            if ($cd === null) continue;
            foreach ($cd['node']->params as $cp) if ($cp->type !== null) { $typedBelow[$id][] = $cd; break; }
        }
    }
    if ($mlc !== '__construct') {
        foreach ($typedBelow[$id] as $cd) {
            $cp = $cd['node']->params[$i] ?? null;
            if ($cp === null || $cp->type === null) continue;
            foreach (array_keys($members ?? []) as $k) if (!stAccepts($classes, StAssign::typeText($cp->type), $k)) { $paramWhy["$id#$i"] = 'typed override below is narrower'; return false; }
        }
    }
    if ($infer) $paramInferred["$id#$i"] = $t;
    return $paramMemo["$id#$i"] = ['new', $kinds, $t];
};

$edits = []; // file => [[pos, len, text]]
$groups = []; // grouped declarations with typed members: spl id => [file, node, [name => type]]
$stats = ['params' => 0, 'returns' => 0, 'void' => 0, 'props' => 0];
$report = []; $blockers = []; // "root::$prop" => [[site|null, cause], ...] (ST_BLOCKERS)
$noReturnType = ['__construct', '__destruct', '__clone'];

foreach ($decl as $id => $d) {
    if (!$isTarget($d['file']) || $d['iface'] || $d['abstract'] || $d['external']) continue;
    [$lc, $mlc] = explode('::', $id);
    $m = $d['node'];
    $tokens = $files[$d['file']][1];
    $anc = array_values(array_filter(array_map(fn($a) => $declOf($a, $mlc), ancestors($classes, $lc))));
    $desc = array_values(array_filter(array_map(fn($a) => $declOf($a, $mlc), descendants($children, $lc))));

    /* parameters (a family joined through an own interface: see the family pass below) */
    if (($d['ev'] !== null || !getenv('ST_NO_PARAM_INFER')) && !ifaceFamily($classes, $children, $lc, $mlc)) {
        foreach ($m->params as $i => $p) {
            if ($p->type !== null) continue;
            $plan = $paramPlan($id, $i);
            if ($plan === false || $plan[0] !== 'new') continue;
            $t = $plan[2];
            $edits[$d['file']][] = [$p->getStartFilePos(), 0, $t . ' '];
            $stats['params']++;
            $report[] = "param  {$d['node']->name}@{$classes[$lc]['name']} \${$p->var->name}: $t";
        }
    }

    /* return type */
    if ($m->returnType !== null || in_array($mlc, $noReturnType, true)) continue;
    $type = $retPlan($id);
    if ($type === false) continue;
    $edits[$d['file']][] = [stParamsClose($tokens, $m) + 1, 0, ': ' . $type];
    $stats[$type === 'void' ? 'void' : 'returns']++;
    $report[] = "return {$m->name}@{$classes[$lc]['name']}: $type";
}

/* families joined through own interfaces: one parameter type for every declaration; the interface's return type
   when all class declarations agree */
$famDone = [];
foreach ($decl as $id => $d) {
    [$lc, $mlc] = explode('::', $id);
    $fam = ifaceFamily($classes, $children, $lc, $mlc);
    if (!$fam) continue;
    $members = [];
    foreach ($fam as $c) if (($x = $declOf($c, $mlc)) !== null) $members["$c::$mlc"] = $x;
    ksort($members);
    $fkey = implode(',', array_keys($members));
    if (isset($famDone[$fkey])) continue;
    $famDone[$fkey] = true;
    $classMembers = array_filter($members, fn($x) => !$x['iface']);
    $max = 0;
    foreach ($members as $x) $max = max($max, count($x['node']->params));
    for ($i = 0; $i < $max; $i++) {
        $kinds = []; $ok = true; $untyped = [];
        foreach ($members as $x) {
            $p = $x['node']->params[$i] ?? null;
            if ($p === null) continue;
            if ($p->byRef || $p->variadic || !$isTarget($x['file']) || defaultKind($p->default) === false) { $ok = false; break; }
            if ($p->type !== null) { $ok = false; break; } // already typed (by the code or a run): leave the family alone
            if (!$x['iface']) {
                if ($x['ev'] === null || $x['abstract'] || $x['external'] || empty($x['ev']['params'][$i])) { $ok = false; break; }
                foreach ($x['ev']['params'][$i] as $k => $n) $kinds[$k] = 1;
            }
            if (($dk = defaultKind($p->default)) !== null) $kinds[$dk] = 1;
            $untyped[] = [$x, $p];
        }
        if (!$ok || !$untyped) continue;
        $t = typeFor($classes, $kinds);
        if ($t === null) continue;
        foreach ($untyped as [$x, $p]) {
            $edits[$x['file']][] = [$p->getStartFilePos(), 0, $t . ' '];
            $stats['params']++;
            $report[] = "param  {$x['node']->name}@{$classes[$x['class']]['name']} \${$p->var->name}: $t (interface family)";
        }
    }
    /* interface return: every class declaration of the family typed alike (they are typed above, per subtree) */
    if (!$classMembers || in_array($mlc, $noReturnType, true)) continue;
    $types = [];
    foreach ($classMembers as $cid => $x) {
        $t = $x['node']->returnType !== null ? false : $retPlan($cid);
        $types[$t === false ? "\0" : $t] = true;
    }
    if (count($types) !== 1 || isset($types["\0"])) continue;
    $t = array_key_first($types);
    foreach ($members as $x) {
        if (!$x['iface'] || $x['node']->returnType !== null || !$isTarget($x['file'])) continue;
        $tokens = $files[$x['file']][1];
        $edits[$x['file']][] = [stParamsClose($tokens, $x['node']) + 1, 0, ': ' . $t];
        $stats[$t === 'void' ? 'void' : 'returns']++;
        $report[] = "return {$x['node']->name}@{$classes[$x['class']]['name']}: $t (interface, all implementers agree)";
    }
}

/* properties */
foreach ($classes as $lc => $c) {
    if (!$isTarget($c['file'])) continue;
    foreach ($c['props'] as $name => $p) {
        if ($p->type !== null || $p->isStatic()) continue; // static properties: no evidence (the recorder reads objects)
        if ($lc === 'dbmanager') continue; // the snapshot tests set $connection by reflection (a TapeConnection)
        $family = [];
        $anc = ancestors($classes, $lc);
        $root = $anc ? end($anc) : $lc; // the whole hierarchy: siblings' redeclarations must match the parent's type too
        foreach (array_merge([$root], descendants($children, $root)) as $a) {
            // a static declaration is another property: PHP forbids redeclaring static as non-static along an
            // inheritance line, so a static one can only sit in another branch and need not match
            if (isset($classes[$a]['props'][$name]) && !$classes[$a]['props'][$name]->isStatic()) $family[$a] = $classes[$a]['props'][$name];
        }
        foreach ($family as $a => $_) if (isset(ST_SKIP[$a . '::$' . strtolower($name)])) continue 2; // an oscillator (ST_SKIP)
        $kinds = []; $ok = true;
        $famId = "$root::\$$name";
        // batch 40: a family no run instantiated takes the static kinds of every write site plus the defaults
        // (assign.php propStaticKinds; ST_NO_PROP_INFER=1 off)
        $noEv = true;
        foreach ($family as $a => $_) if (isset($pev[$classes[$a]['name'] . '::$' . $name])) { $noEv = false; break; }
        $sk = $noEv && !getenv('ST_NO_PROP_INFER') ? $static->propStaticKinds($lc, $name) : null;
        foreach ($family as $a => $fp) {
            $ev = $pev[$classes[$a]['name'] . '::$' . $name] ?? ($sk !== null ? [] : null);
            $badGroup = count($fp->props) > 1 && stGroupSplit($files[$classes[$a]['file']][0], $fp) === null;
            if ($ev === null || !$isTarget($classes[$a]['file']) || $fp->type !== null || $badGroup) {
                $ok = false;
                $blockers[$famId] ??= [[null, $ev === null ? 'no evidence (' . $classes[$a]['name'] . ')' : ($fp->type !== null ? 'redeclaration typed already' : ($badGroup ? 'grouped, not splittable' : 'not in targets'))]];
                break;
            }
            $dk = defaultKind(stItem($fp, $name)->default);
            if ($dk === false) { $ok = false; $blockers[$famId] ??= [[null, 'non-literal default']]; break; }
            $kinds[$dk ?? 'null'] = 1;
            foreach ($ev as $k => $n) $kinds[$k] = 1;
        }
        if ($ok && $sk !== null) { $kinds += $sk; $propInferred[] = "{$c['name']}::\$$name"; }
        if (!$ok || !isset($family[$lc])) continue;
        $t = typeFor($classes, $kinds);
        if ($t === null) { $blockers[$famId] ??= [[null, 'no type for kinds ' . implode(',', array_keys($kinds))]]; continue; }
        if ($sp = $static->propProblems($lc, $name, $t)) { // an assignment of unknown kind, or a dynamic name
            $blockers[$famId] ??= $static->propProblems($lc, $name, $t, true);
            $report[] = "untyped {$c['name']}::\$$name ($t): static: " . implode('; ', array_slice($sp, 0, 3));
            continue;
        }
        $item = stItem($p, $name);
        if (count($p->props) > 1) $groups[spl_object_id($p)] = [$c['file'], $p, ($groups[spl_object_id($p)][2] ?? []) + [$name => $t]];
        else {
            $edits[$c['file']][] = [$item->getStartFilePos(), 0, $t . ' '];
            if ($item->default === null) $edits[$c['file']][] = [$item->getEndFilePos() + 1, 0, ' = null'];
        }
        $stats['props']++;
        $report[] = "prop   {$c['name']}::\$$name: $t";
    }
}

foreach ($groups as [$file, $p, $types]) {
    [$start, $mods, $indent] = stGroupSplit($files[$file][0], $p);
    $src = $files[$file][0];
    $lines = [];
    foreach ($p->props as $it) {
        $n = $it->name->toString();
        $text = substr($src, $it->getStartFilePos(), $it->getEndFilePos() + 1 - $it->getStartFilePos());
        $lines[] = isset($types[$n]) ? $mods . $types[$n] . ' ' . $text . ($it->default === null ? ' = null' : '') . ';' : $mods . $text . ';';
    }
    $edits[$file][] = [$start, $p->getEndFilePos() + 1 - $start, implode("\n" . $indent, $lines)];
}

/* ---- evidence coverage of the targets ---- */
$members = 0; $withEv = 0;
foreach ($decl as $d) {
    if (!$isTarget($d['file']) || $d['abstract']) continue;
    $members++;
    if ($d['ev'] !== null) $withEv++;
}

foreach ($edits as $file => $e) {
    $new = stApplyEdits($files[$file][0], $e);
    if (!$dry) file_put_contents($file, $new);
}
if ($reportFile) file_put_contents($reportFile, implode("\n", $report) . "\n");
if ($wf = getenv('ST_RET_WHY')) { // batch 38: why each untyped return in the targets is left (one line per declaration)
    $out = [];
    foreach ($decl as $id => $d) {
        [, $mlc] = explode('::', $id);
        if ($d['node']->returnType !== null || in_array($mlc, $noReturnType, true) || !$isTarget($d['file'])) continue;
        if ($retPlan($id) !== false) { $out[] = "$id\tplanned"; continue; }
        $out[] = "$id\t" . ($retWhy[$id] ?? '?');
    }
    file_put_contents($wf, implode("\n", $out) . "\n");
}
if ($wf = getenv('ST_PARAM_WHY')) { // batch 40: why each untyped param in the targets is left
    $out = [];
    foreach ($decl as $id => $d) {
        if (!$isTarget($d['file'])) continue;
        foreach ($d['node']->params as $i => $p) {
            if ($p->type !== null) continue;
            $plan = $paramPlan($id, $i);
            $out[] = "$id#p$i\t" . ($plan !== false ? 'planned' : ($paramWhy["$id#$i"] ?? (ifaceFamily($classes, $children, ...explode('::', $id)) ? 'interface family' : '?')));
        }
    }
    file_put_contents($wf, implode("\n", $out) . "\n");
}
if ($bf = getenv('ST_BLOCKERS')) { // the blocker report: what keeps untyped property families untyped
    $byCause = []; $bySite = []; $siteCause = []; $declOf = [];
    foreach ($blockers as $fam => $list) {
        $causes = [];
        foreach ($list as [$w, $cause]) {
            $cc = preg_replace(['/^(evidence|kinds|unknown receiver:) .*/', '/^no evidence .*/', '/^no type for kinds .*/'], ['$1 does not fit', 'no evidence for a redeclaration', 'no type for the kinds'], $cause);
            $causes[$cc] = 1;
            if ($w !== null) { $bySite[$w][$fam] = 1; $siteCause[$w][$cc] = 1; }
        }
        [$rl, $pn] = explode('::$', $fam);
        $nDecl = 0;
        foreach (array_merge([$rl], descendants($children, $rl)) as $d) if (isset($classes[$d]['props'][$pn]) && $classes[$d]['props'][$pn]->type === null) $nDecl++;
        $declOf[$fam] = $nDecl;
        foreach ($causes as $cc => $_) { $byCause[$cc][0] = ($byCause[$cc][0] ?? 0) + 1; $byCause[$cc][1] = ($byCause[$cc][1] ?? 0) + $nDecl; }
    }
    uasort($byCause, fn($a, $b) => $b[1] <=> $a[1]);
    $wt = fn($fams) => array_sum(array_map(fn($f) => $declOf[$f], array_keys($fams)));
    uasort($bySite, fn($a, $b) => $wt($b) <=> $wt($a));
    $o = [count($blockers) . " untyped property families, " . array_sum($declOf) . " untyped declarations\n-- per cause: families, declarations (a family can have several causes):"];
    foreach ($byCause as $cc => [$n, $nd]) $o[] = sprintf("%6d %6d  %s", $n, $nd, $cc);
    $o[] = "-- sites blocking the most declarations: declarations, families:";
    foreach (array_slice($bySite, 0, 80, true) as $w => $fams) $o[] = sprintf("%6d %4d  %-58s %s  e.g. %s", $wt($fams), count($fams), $w, implode('/', array_keys($siteCause[$w])), implode(' ', array_slice(array_keys($fams), 0, 4)));
    $o[] = "-- families by declarations:";
    arsort($declOf);
    foreach (array_slice($declOf, 0, 40, true) as $f => $n) $o[] = sprintf("%6d  %s: %s", $n, $f, implode('; ', array_map(fn($x) => ($x[0] ?? '') . ' ' . $x[1], array_slice($blockers[$f], 0, 3))));
    file_put_contents($bf, implode("\n", $o) . "\n");
}
if (getenv("ST_DUMP")) { foreach ($static->dynamic as $c => $w) echo "dynamic-name writes on $c: ", implode(" ", array_unique($w)), "\n"; } // ST_DUMP=1: where the dynamic-name rule bites
if ($paramInferred || $paramSkip) {
    arsort($paramSkip);
    fwrite(STDERR, count($paramInferred) . " params inferred from call sites (no evidence); skipped: " . implode(', ', array_map(fn($k, $v) => "$k $v", array_keys($paramSkip), $paramSkip)) . "\n");
    if ($fl = getenv('ST_PARAM_INFER_LIST')) file_put_contents($fl, implode("\n", array_map(fn($k, $v) => "$k: $v", array_keys($paramInferred), $paramInferred)) . "\n");
}
if ($inferred) { fwrite(STDERR, count($inferred) . " return types inferred from the code (no evidence)\n"); if ($fl = getenv('ST_INFER_LIST')) file_put_contents($fl, implode("\n", array_map(fn($k, $v) => "$k: $v", array_keys($inferred), $inferred)) . "\n"); }
printf("%d of %d methods in the targets were called by the tests; typed %d params, %d returns, %d void, %d properties%s\n",
    $withEv, $members, $stats['params'], $stats['returns'], $stats['void'], $stats['props'], $dry ? ' (dry run)' : '');

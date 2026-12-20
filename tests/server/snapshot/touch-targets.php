<?php
/**
 * Generates touch/targets.json.gz, the method list of the touch test (touch.php): every method and function in
 * source/server that no recorded evidence reaches (a fresh tools/strict-types collect), with a recipe for its receiver
 * and its arguments. Run once when the evidence or the code changes; the test itself needs neither the parser nor
 * types.json.
 *
 *   php -d memory_limit=-1 tests/server/snapshot/touch-targets.php <base tree> <types.json>
 *   e.g. php -d memory_limit=-1 tests/server/snapshot/touch-targets.php tools/strict-types/base /tmp/fvtypes-touch/types.json
 *
 * The code is read from the BASE tree (the original code, its own native types only), so the recipes do not lean on
 * the conversion's types. Recipes, in this order of preference per parameter:
 *   1. the same method (same name, same position) elsewhere in the class family with evidence: its commonest kind;
 *   2. evidence for the same parameter NAME in any evidenced function: its commonest kind;
 *   3. the declared native type in the base tree; 4. a name hint (ids, lists, ships); else int 1.
 * Optional parameters are left out (their defaults are the most plausible arguments). An object kind becomes a
 * reference into the test's in-memory game: ship1 (the receiver's ship / shooter), ship2 (the target), gd (the
 * TacGamedata), fire (a fire order), weapon, system, damage (a DamageEntry), move (a MovementOrder), coord; any other
 * class is `new Class()` if that works, else null.
 * Skipped (side effects outside memory or no meaningful in-memory receiver) are listed with the reason in the file.
 */
require dirname(__DIR__, 3) . '/tools/strict-types/lib.php';

use PhpParser\Node;

$base = realpath($argv[1] ?? '') ?: exit("usage: touch-targets.php <base tree> <types.json>\n");
$types = json_decode(file_get_contents($argv[2]), true)['functions'];

/* Files left out whole: database, files, sessions, the network, process control. */
const TOUCH_DENY_FILES = [
    'controller/DBManager.php' => 'database', 'controller/Manager.php' => 'database and locks',
    'controller/ChatManager.php' => 'database', 'controller/HelpManager.php' => 'database',
    'controller/PhaseManager.php' => 'database',
    'lib/BlueprintCache.php' => 'files', 'lib/Debug.php' => 'log files', 'lib/DiscordNotifier.php' => 'network',
    'lib/ShipEditorSaving.php' => 'database and files', 'lib/EffectsTestScenario.php' => 'database',
    'lib/MaintenanceGate.php' => 'files', 'lib/PollInstrument.php' => 'files', 'lib/AssetLoader.php' => 'files',
    'server_load_guard.php' => 'process', 'varconfig.php' => 'config',
];
const TOUCH_DENY_DIRS = ['lib/random_compat-2.0.2/' => 'polyfill', 'locks/' => 'lock files'];
/* Calls in a body that mean a side effect outside memory: the method is skipped. */
const TOUCH_DENY_CALLS = ['file_put_contents', 'fopen', 'fwrite', 'unlink', 'mkdir', 'rename', 'copy', 'rmdir', 'touch',
    'session_start', 'session_destroy', 'header', 'setcookie', 'sleep', 'usleep', 'mail', 'curl_init', 'curl_exec',
    'exec', 'shell_exec', 'system', 'passthru', 'proc_open', 'popen', 'flock', 'apcu_store', 'apcu_delete', 'apcu_clear_cache',
    'set_time_limit', 'ignore_user_abort', 'register_shutdown_function'];
const TOUCH_DENY_NEW = ['dbmanager', 'mysqli'];
/* Static calls that make a result differ between the base and the typed tree (not behaviour): the cache prefix holds the deploy version. */
const TOUCH_DENY_STATIC = ['getcacheprefix' => 'cache key (deploy version)'];
/* Methods that read files outside source/server (the base tree has only source/server). */
const TOUCH_DENY_METHODS = ['ShipCustomization::catalog' => 'reads source/public', 'AIBenchmark::host' => 'process memory figures'];

$parents = [];   // class (lower) => parent (lower)
$names = [];     // lower => declared name
$abstract = [];  // lower => true
$methods = [];   // class lower => method lower => info
$byName = [];    // param name => kinds (evidence summed over evidenced functions)
$targets = [];
$skipped = [];

$files = [];
foreach (stServerFiles($base) as $file) {
    $rel = substr($file, strlen($base) + strlen('/source/server/'));
    try { $ast = stParser()->parse(file_get_contents($file)); } catch (Throwable $e) { continue; }
    $files[$rel] = $ast;
    stEachFunction($ast, function ($class, $fn) use ($rel, &$parents, &$names, &$abstract, &$methods, &$byName, $types) {
        $k = stKey($class, $fn);
        if ($k === null) return;
        $cl = $class ? strtolower($class->name->toString()) : '';
        if ($class instanceof Node\Stmt\Class_) {
            $names[$cl] = $class->name->toString();
            if ($class->extends) $parents[$cl] = strtolower($class->extends->toString());
            if ($class->isAbstract()) $abstract[$cl] = true;
        } elseif ($class) {
            $names[$cl] = $class->name->toString();
            $abstract[$cl] = true; // interface / trait: no receiver of its own
        }
        $params = [];
        foreach ($fn->params as $i => $p) {
            $params[] = [
                'name' => $p->var instanceof Node\Expr\Variable && is_string($p->var->name) ? $p->var->name : "p$i",
                'type' => $p->type ? touchTypeName($p->type) : null,
                'optional' => $p->default !== null || $p->variadic,
                'byref' => $p->byRef,
            ];
        }
        $ev = $types[$k] ?? null;
        if ($ev) foreach ($params as $i => $p) foreach ($ev['params'][$i] ?? [] as $kind => $n) $byName[$p['name']][$kind] = ($byName[$p['name']][$kind] ?? 0) + $n;
        $methods[$cl][strtolower($fn->name->toString())] = [
            'key' => $k, 'file' => $rel, 'params' => $params, 'evidence' => $ev,
            'static' => $fn instanceof Node\Stmt\Function_ || $fn->isStatic(),
            'abstract' => $fn instanceof Node\Stmt\ClassMethod && ($fn->isAbstract() || $fn->stmts === null),
            'private' => $fn instanceof Node\Stmt\ClassMethod && $fn->isPrivate(),
            'deny' => touchDenyBody($fn),
            'function' => $fn instanceof Node\Stmt\Function_,
        ];
    });
}
// classes declared without any method still have a parent
foreach ($files as $rel => $ast) {
    $walk = function ($n) use (&$walk, &$parents, &$names, &$abstract) {
        if (is_array($n)) { foreach ($n as $x) $walk($x); return; }
        if (!$n instanceof Node) return;
        if ($n instanceof Node\Stmt\Class_ && $n->name) {
            $cl = strtolower($n->name->toString());
            $names[$cl] = $n->name->toString();
            if ($n->extends) $parents[$cl] = strtolower($n->extends->toString());
            if ($n->isAbstract()) $abstract[$cl] = true;
        }
        foreach ($n->getSubNodeNames() as $s) $walk($n->$s);
    };
    $walk($ast);
}
$children = [];
foreach ($parents as $c => $p) $children[$p][] = $c;
foreach ($children as &$list) sort($list);
unset($list);

function touchTypeName($t): string
{
    if ($t instanceof Node\NullableType) return '?' . touchTypeName($t->type);
    if ($t instanceof Node\UnionType) return implode('|', array_map('touchTypeName', $t->types));
    if ($t instanceof Node\Identifier || $t instanceof Node\Name) return $t->toString();
    return 'mixed';
}

/* The reason a body is not touched, or null. */
function touchDenyBody($fn): ?string
{
    $why = null;
    $walk = function ($n) use (&$walk, &$why) {
        if ($why !== null) return;
        if (is_array($n)) { foreach ($n as $x) $walk($x); return; }
        if (!$n instanceof Node) return;
        if ($n instanceof Node\Expr\Exit_) { $why = 'exit'; return; }
        if ($n instanceof Node\Expr\FuncCall && $n->name instanceof Node\Name && in_array(strtolower($n->name->toString()), TOUCH_DENY_CALLS, true)) { $why = $n->name->toString(); return; }
        if ($n instanceof Node\Expr\StaticCall && $n->name instanceof Node\Identifier && isset(TOUCH_DENY_STATIC[strtolower($n->name->toString())])) { $why = TOUCH_DENY_STATIC[strtolower($n->name->toString())]; return; }
        if ($n instanceof Node\Expr\New_ && $n->class instanceof Node\Name && in_array(strtolower($n->class->toString()), TOUCH_DENY_NEW, true)) { $why = 'new ' . $n->class->toString(); return; }
        foreach ($n->getSubNodeNames() as $s) $walk($n->$s);
    };
    $walk($fn->stmts ?? []);
    return $why;
}

function touchIsA(string $c, string $root): bool
{
    global $parents;
    for ($i = 0; $c !== '' && $i < 50; $i++) {
        if ($c === $root) return true;
        $c = $parents[$c] ?? '';
    }
    return false;
}

/* The method's family: the same name in ancestors and descendants of the class (their evidence stands in). */
function touchFamilyEvidence(string $cl, string $m): array
{
    global $parents, $children, $methods;
    $out = [];
    for ($c = $parents[$cl] ?? ''; $c !== ''; $c = $parents[$c] ?? '') if (isset($methods[$c][$m]['evidence'])) $out[] = $methods[$c][$m]['evidence'];
    $stack = $children[$cl] ?? [];
    while ($stack) {
        $c = array_shift($stack);
        if (isset($methods[$c][$m]['evidence'])) $out[] = $methods[$c][$m]['evidence'];
        foreach ($children[$c] ?? [] as $x) $stack[] = $x;
    }
    return $out;
}

/* The commonest kind (null only when nothing else was seen). */
function touchPickKind(array $kinds): ?string
{
    if (!$kinds) return null;
    arsort($kinds);
    foreach ($kinds as $k => $n) if ($k !== 'null') return $k;
    return 'null';
}

function touchRecipe(array $p, ?string $kind, string $how)
{
    $name = strtolower($p['name']);
    $target = str_contains($name, 'target') || str_contains($name, 'enemy') || str_contains($name, 'victim');
    if ($kind === null) {
        $t = $p['type'];
        if ($t !== null) { $kind = ltrim(explode('|', $t)[0], '?'); $how = 'declared'; }
    }
    if ($kind === null) {
        $how = 'name';
        if (preg_match('/(gamedata|gd)$/', $name)) $kind = 'tacgamedata';
        elseif (preg_match('/fire(order)?$|^order$/', $name)) $kind = 'fireorder';
        elseif (preg_match('/^(ship|shooter|unit|target|targetship|attacker|owner)$/', $name)) $kind = 'baseship';
        elseif (preg_match('/^weapon$/', $name)) $kind = 'weapon';
        elseif (preg_match('/^(pos|position|hex|coord|coordinate|from|to|targetpos|targethex|center|centre)$/', $name)) $kind = 'offsetcoordinate';
        elseif (preg_match('/^(system|sys|structure|targetsystem)$/', $name)) $kind = 'shipsystem';
        elseif (preg_match('/^(name|mode|text|notes?|key|type|phpclass|faction)$/', $name)) $kind = 'string';
        elseif (preg_match('/(s|list|array|data|orders|options)$/', $name)) $kind = 'array';
        else $kind = 'int';
    }
    $k = strtolower($kind);
    switch ($k) {
        case 'int': case 'integer':
            return ['v', preg_match('/target(id)?$|shipid$|enemy/', $name) ? 2 : (preg_match('/turn$/', $name) ? 1 : 1), $how];
        case 'float': return ['v', 1.5, $how];
        case 'numstr': return ['v', '1', $how];
        case 'string': return ['v', '', $how];
        case 'bool': case 'false': case 'true': return ['v', false, $how];
        case 'array': case 'iterable': return ['v', [], $how];
        case 'null': case 'mixed': return ['v', null, $how];
        case 'callable': case 'closure': return ['fn', null, $how];
        case 'object': case 'stdclass': return ['new', 'stdClass', $how];
        case 'self': case 'static': return ['v', null, $how];
    }
    if (touchIsA($k, 'tacgamedata')) return ['gd', null, $how];
    if (touchIsA($k, 'fireorder')) return ['fire', null, $how];
    if (touchIsA($k, 'baseship')) return [$target ? 'ship2' : 'ship1', null, $how];
    if (touchIsA($k, 'weapon')) return ['weapon', null, $how];
    if (touchIsA($k, 'shipsystem')) return ['system', null, $how];
    if (touchIsA($k, 'damageentry')) return ['damage', null, $how];
    if (touchIsA($k, 'movementorder')) return ['move', null, $how];
    if (touchIsA($k, 'offsetcoordinate')) return ['coord', null, $how];
    global $names;
    return ['new', $names[$k] ?? $kind, $how];
}

function touchArgs(string $cl, string $m, array $info): array
{
    global $byName;
    $fam = $cl === '' ? [] : touchFamilyEvidence($cl, $m);
    $args = [];
    foreach ($info['params'] as $i => $p) {
        if ($p['optional']) break;
        $kinds = [];
        foreach ($fam as $ev) foreach ($ev['params'][$i] ?? [] as $k => $n) $kinds[$k] = ($kinds[$k] ?? 0) + $n;
        if ($kinds) { $args[] = touchRecipe($p, touchPickKind($kinds), 'family'); continue; }
        if (isset($byName[$p['name']])) { $args[] = touchRecipe($p, touchPickKind($byName[$p['name']]), 'name evidence'); continue; }
        $args[] = touchRecipe($p, null, 'none');
    }
    return $args;
}

/* A concrete class that runs $cl's $m: $cl itself, or the nearest concrete descendant that does not override it. */
function touchReceiver(string $cl, string $m): ?string
{
    global $abstract, $children, $methods;
    $queue = [$cl];
    while ($queue) {
        $c = array_shift($queue);
        if ($c !== $cl && isset($methods[$c][$m])) continue; // overridden below: that override runs, not ours
        if (empty($abstract[$c])) return $c;
        foreach ($children[$c] ?? [] as $x) $queue[] = $x;
    }
    return null;
}

/* The constructor a class runs (its own or inherited). */
function touchCtor(string $c): ?array
{
    global $methods, $parents;
    for (; $c !== ''; $c = $parents[$c] ?? '') if (isset($methods[$c]['__construct'])) return [$c, $methods[$c]['__construct']];
    return null;
}

$count = 0;
foreach ($methods as $cl => $list) {
    foreach ($list as $m => $info) {
        if ($info['evidence']) continue;
        $count++;
        $rel = $info['file'];
        $why = TOUCH_DENY_FILES[$rel] ?? null;
        foreach (TOUCH_DENY_DIRS as $d => $r) if (str_starts_with($rel, $d)) $why = $r;
        if (str_ends_with($rel, '_old.php') || str_ends_with($rel, '.old')) $why = 'old copy';
        if ($why === null && $info['abstract']) $why = 'abstract';
        if ($why === null && isset(TOUCH_DENY_METHODS[$info['key']])) $why = TOUCH_DENY_METHODS[$info['key']];
        if ($why === null && $info['deny']) $why = str_contains($info['deny'], ' ') ? $info['deny'] : 'calls ' . $info['deny'];
        if ($why === null && preg_match('/db|database|sql|save|insert/i', $m)) $why = 'name says database';
        $recv = null; $ctor = null;
        if ($why === null && ($info['static'] || $info['function']) && $cl !== '' && touchIsA($cl, 'shipsystem') && ($c = touchCtor($cl))) $ctor = touchArgs($c[0], '__construct', $c[1]);
        if ($why === null && !$info['static'] && !$info['function']) {
            $recv = touchReceiver($cl, $m);
            if ($recv === null) $why = 'no concrete class runs it';
            elseif (!touchIsA($recv, 'baseship') && ($c = touchCtor($recv))) $ctor = touchArgs($c[0], '__construct', $c[1]);
        }
        if ($why !== null) { $skipped[$why][] = $info['key']; continue; }
        $targets[$rel][] = array_filter([
            'm' => $info['key'], 'static' => $info['static'] || $info['function'] ? true : null,
            'recv' => $recv ? $names[$recv] : null, 'ctor' => $ctor, 'args' => touchArgs($cl, $m, $info),
            'private' => $info['private'] ? true : null,
        ], fn($v) => $v !== null);
    }
}
ksort($targets, SORT_STRING);
foreach ($skipped as &$l) sort($l);
unset($l);
ksort($skipped, SORT_STRING);
$out = __DIR__ . '/touch/targets.json.gz';
@mkdir(dirname($out), 0777, true);
file_put_contents($out, gzencode(json_encode(['targets' => $targets, 'skipped' => $skipped],
    JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR), 9));
$n = array_sum(array_map('count', $targets));
printf("%d methods with no evidence: %d targets in %d files, %d skipped\n", $count, $n, count($targets), array_sum(array_map('count', $skipped)));
foreach ($skipped as $why => $l) printf("  skipped %-40s %d\n", $why, count($l));

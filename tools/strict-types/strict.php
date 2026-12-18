<?php
/* Phase B: which files of source/server can take declare(strict_types=1), from the recorder's evidence.
 *   php strict.php <repo root> <types.json> [--phpstan <phpstan json>] [--list] [--add <file or dir> ...]
 *
 * strict_types is decided per file: calls MADE FROM a strict file (to own functions and to built-ins), the returns of
 * functions DECLARED in it and the property writes IN it are checked exactly. A file is safe when, against the
 * native types of the current (typed) tree:
 *   - no recorded call from it to an own function passes a scalar the parameter takes only by coercion (types.json
 *     callerArgs: numeric or other string to int / float, int or float to string, bool to int / float / string,
 *     float to int; int to float is allowed in strict mode too);
 *   - no function declared in it returned such a value for its declared return type (functions.return);
 *   - no property write in it stored such a value into a typed property (writes);
 *   - (built-ins, not instrumented) PHPStan reports no argument type error for an internal function or method in it
 *     (--phpstan: the JSON of a PHPStan run over the files WITH the declare added, so PHPStan checks them strictly).
 * A file is also left out when none of its functions ran (no evidence) and it has some function with a body.
 * Prints the decision per file with the reasons; --add inserts the declare into the safe files under the given paths. */
require __DIR__ . '/lib.php';

use PhpParser\Node;

$args = array_slice($argv, 1);
$repo = realpath(array_shift($args));
$db = json_decode(file_get_contents(array_shift($args)), true);
$phpstan = null; $add = []; $list = false;
while ($args) {
    $a = array_shift($args);
    if ($a === '--phpstan') $phpstan = json_decode(file_get_contents(array_shift($args)), true);
    elseif ($a === '--list') $list = true;
    elseif ($a === '--add') { while ($args && !str_starts_with($args[0], '--')) $add[] = realpath(array_shift($args)); }
}

/** Does a value of $kind pass $type exactly (strict mode)? null when the type takes no scalar (a TypeError in both modes). */
function strictTakes(string $type, string $kind): ?bool
{
    $set = array_map('strtolower', explode('|', ltrim(str_replace(['(', ')'], '', $type), '?')));
    if (in_array('mixed', $set, true)) return true;
    $scalar = array_intersect($set, ['int', 'float', 'string', 'bool', 'true', 'false']);
    if (!$scalar) return null;
    return match ($kind) {
        'int' => in_array('int', $set, true) || in_array('float', $set, true),
        'float' => in_array('float', $set, true),
        'string', 'numstr' => in_array('string', $set, true) || in_array('callable', $set, true),
        'bool' => (bool)array_intersect($set, ['bool', 'true', 'false']),
        default => true,
    };
}

// the typed tree's declarations
$fnFile = []; $pType = []; $rType = []; $propType = []; $fileFns = []; $isStrict = []; $hasBody = [];
foreach (stServerFiles($repo) as $file) {
    $rel = substr($file, strlen($repo) + 1);
    $src = file_get_contents($file);
    try { $ast = stParser()->parse($src); } catch (Throwable $e) { continue; }
    $isStrict[$rel] = (bool)preg_match('/declare\s*\(\s*strict_types\s*=\s*1\s*\)/', $src);
    $fileFns[$rel] = [];
    $hasBody[$rel] = false;
    stEachFunction($ast, function ($class, $fn) use (&$fnFile, &$pType, &$rType, &$fileFns, &$hasBody, $rel) {
        $k = stKey($class, $fn);
        if ($k === null) return;
        $fnFile[$k] = $rel;
        if ($fn->getStmts() !== null) { $fileFns[$rel][] = $k; $hasBody[$rel] = true; }
        foreach ($fn->getParams() as $i => $p) if ($p->type !== null) $pType[$k][$i] = typeStr($p->type);
        if ($fn->getReturnType() !== null) $rType[$k] = typeStr($fn->getReturnType());
    });
    $walk = function ($n) use (&$walk, &$propType) {
        if (is_array($n)) { foreach ($n as $x) $walk($x); return; }
        if (!$n instanceof Node) return;
        if ($n instanceof Node\Stmt\ClassLike && $n->name !== null) {
            foreach ($n->getProperties() as $p) if ($p->type !== null) foreach ($p->props as $pp) $propType[$n->name->toString() . '::$' . $pp->name->toString()] = typeStr($p->type);
        }
        foreach ($n->getSubNodeNames() as $s) $walk($n->$s);
    };
    $walk($ast);
}
function typeStr(Node $t): string
{
    if ($t instanceof Node\NullableType) return '?' . typeStr($t->type);
    if ($t instanceof Node\UnionType) return implode('|', array_map('typeStr', $t->types));
    if ($t instanceof Node\IntersectionType) return '(' . implode('&', array_map('typeStr', $t->types)) . ')';
    return $t->toString();
}

$why = []; // file => reason => [detail => true]
$note = function (string $file, string $reason, string $detail) use (&$why) { $why[$file][$reason][$detail] = true; };
$label = fn(string $k) => in_array($k, ['numstr', 'string'], true) ? 'string' : $k;

foreach ($db['callerArgs'] ?? [] as $callee => $byFile) {
    foreach ($byFile as $cf => $ps) {
        if (!isset($isStrict[$cf])) continue; // tests, source/public, built-in callbacks
        foreach ($ps as $i => $kinds) {
            $t = $pType[$callee][$i] ?? null;
            if ($t === null) continue;
            foreach ($kinds as $kind => $_) if (strictTakes($t, $kind) === false) $note($cf, "call: {$label($kind)} to $t param", "$callee #$i");
        }
    }
}
foreach ($db['functions'] as $k => $ev) {
    $t = $rType[$k] ?? null; $f = $fnFile[$k] ?? null;
    if ($t === null || $f === null) continue;
    foreach ($ev['return'] ?? [] as $kind => $_) if (strictTakes($t, $kind) === false) $note($f, "return: {$label($kind)} for $t", $k);
}
foreach ($db['writes'] ?? [] as $site => $props) {
    $f = preg_replace('/:\d+$/', '', $site);
    foreach ($props as $pid => $kinds) {
        $t = $propType[$pid] ?? null;
        if ($t === null) continue;
        foreach ($kinds as $kind => $_) if (strictTakes($t, $kind) === false) $note($f, "property write: {$label($kind)} to $t", "$pid at $site");
    }
}
if ($phpstan !== null) {
    foreach ($phpstan['files'] ?? [] as $path => $r) {
        $rel = ($q = strpos($path, 'source/server/')) !== false ? substr($path, $q) : $path;
        foreach ($r['messages'] as $m) {
            if (!preg_match('/^Parameter #\d+ \$\w+ of (?:function (\w+)|method (\w+)::\w+\(\)) expects (.+), (.+) given\.$/', $m['message'], $mm)) continue;
            $internal = $mm[1] !== '' ? function_exists($mm[1]) && (new ReflectionFunction($mm[1]))->isInternal()
                : class_exists($mm[2], false) && (new ReflectionClass($mm[2]))->isInternal();
            // only a scalar given where a scalar is expected is a strict_types matter (an array, object or callback
            // mismatch fails, or not, the same in both modes)
            $scalar = '/^(int|float|string|bool|true|false|numeric-string|non-empty-string|non-falsy-string|lowercase-string|int<[^>]*>|-?\d+(\.\d+)?|\'[^\']*\'|"[^"]*")$/';
            $given = explode('|', $mm[4]);
            if (array_filter($given, fn($g) => !preg_match($scalar, trim($g)))) continue;
            if (str_starts_with($mm[3], 'callable')) continue;
            if ($internal) $note($rel, 'built-in argument (PHPStan)', ($mm[1] ?: $mm[2]) . " expects {$mm[3]}, {$mm[4]} given, line {$m['line']}");
        }
    }
}
$ran = [];
foreach ($fileFns as $f => $ks) foreach ($ks as $k) if (isset($db['functions'][$k])) { $ran[$f] = true; break; }

$safe = []; $byDir = [];
foreach ($isStrict as $f => $strict) {
    $dir = preg_replace('#^source/server/#', '', dirname($f));
    if (str_starts_with($dir, 'model/ships/')) $dir = 'model/ships/<faction dirs>';
    $state = $strict ? (isset($why[$f]) ? 'STRICT WITH COERCION' : 'strict') : (isset($why[$f]) ? 'coercion' : ($hasBody[$f] && !isset($ran[$f]) ? 'no evidence' : 'safe'));
    $byDir[$dir][$state] = ($byDir[$dir][$state] ?? 0) + 1;
    if ($state === 'safe') $safe[] = $f;
    if ($list && $state !== 'safe' && $state !== 'strict') {
        echo "$state  $f\n";
        foreach ($why[$f] ?? [] as $r => $ds) echo "    $r: " . implode(', ', array_slice(array_keys($ds), 0, 6)) . (count($ds) > 6 ? ' ... (' . count($ds) . ')' : '') . "\n";
    }
}
ksort($byDir);
echo "\nper directory (strict / safe / coercion / no evidence):\n";
foreach ($byDir as $d => $c) printf("  %-40s %4d %5d %4d %4d%s\n", $d, $c['strict'] ?? 0, $c['safe'] ?? 0, $c['coercion'] ?? 0, $c['no evidence'] ?? 0,
    isset($c['STRICT WITH COERCION']) ? "  STRICT WITH COERCION: {$c['STRICT WITH COERCION']}" : '');
$reasons = [];
foreach ($why as $f => $rs) foreach ($rs as $r => $_) $reasons[$r] = ($reasons[$r] ?? 0) + 1;
arsort($reasons);
echo "\nreasons (files):\n";
foreach ($reasons as $r => $n) printf("  %4d  %s\n", $n, $r);

if ($add) {
    $n = 0;
    foreach ($safe as $f) {
        $abs = "$repo/$f";
        $hit = false;
        foreach ($add as $t) if ($abs === $t || str_starts_with($abs, $t . '/')) $hit = true;
        if (!$hit || str_contains($f, '/random_compat-')) continue; // vendored polyfill: left as it is
        $src = file_get_contents($abs);
        if (!preg_match('/^<\?php[ \t]*\r?\n/', $src, $m)) { echo "skipped (no leading <?php line): $f\n"; continue; }
        // on the <?php line, so line numbers are kept
        file_put_contents($abs, rtrim($m[0], "\r\n") . ' declare(strict_types=1);' . substr($m[0], strlen(rtrim($m[0], "\r\n"))) . substr($src, strlen($m[0])));
        $n++;
    }
    echo "\ndeclare(strict_types=1) added to $n files\n";
}

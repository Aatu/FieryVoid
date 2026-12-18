<?php
// Checks the typed tree's native types against tests/server/snapshot/touch/touched.json.gz (argument / return kinds of the
// touch test's made-up calls): lists every kind a written type does not take. A CHECK only, never type evidence.
//   docker exec -w /usr/src/current fieryvoid-php-1 php -d memory_limit=-1 tools/strict-types/touchcheck.php
require_once __DIR__ . '/../../tests/server/snapshot/bootstrap.php';
$t = json_decode(gzdecode(file_get_contents(__DIR__ . '/../../tests/server/snapshot/touch/touched.json.gz')), true);
function ok(?ReflectionType $rt, string $k, bool $ret): bool {
    if ($rt === null) return true;
    $types = $rt instanceof ReflectionUnionType ? $rt->getTypes() : [$rt];
    if ($rt->allowsNull() && $k === 'null') return true;
    foreach ($types as $ty) {
        $n = $ty instanceof ReflectionNamedType ? $ty->getName() : (string)$ty;
        if ($n === 'mixed') return true;
        if ($ret && $n === 'void' && $k === 'null') return true;
        if ($n === $k) return true;
        if ($n === 'float' && $k === 'int') return true;
        if ($n === 'string' && $k === 'numstr') return true;
        if (in_array($n, ['object', 'self', 'static'], true) && !in_array($k, ['int','float','string','numstr','bool','array','null'], true)) return true;
        if ($n === 'bool' && ($k === 'true' || $k === 'false')) return true;
        if (class_exists($k) || interface_exists($k)) { if (is_a($k, $n, true)) return true; }
        if ($n === 'iterable' && $k === 'array') return true;
        if ($n === 'callable' && in_array($k, ['string','array','Closure'], true)) return true;
    }
    return false;
}
$bad = 0; $n = 0;
// targets in touch/accepted.json: their made-up arguments are known not to be what a real caller passes (each with why)
$acc = [];
foreach (array_keys(json_decode(file_get_contents(__DIR__ . '/../../tests/server/snapshot/touch/accepted.json'), true)) as $k) $acc[substr($k, strrpos($k, ' ') + 1)] = true;
foreach ($t as $id => $e) {
    if (isset($acc[$id])) continue;
    if (!str_contains($id, '::')) { $f = $id; if (!function_exists($f)) continue; $r = new ReflectionFunction($f); }
    else { [$c, $m] = explode('::', $id, 2); if (!method_exists($c, $m)) continue; $r = new ReflectionMethod($c, $m); }
    $ps = $r->getParameters(); $n++;
    foreach ($e['args'] ?? [] as $i => $k) {
        $p = $ps[$i] ?? null; if ($p === null || $p->isVariadic()) continue;
        if (!ok($p->getType(), $k, false)) { echo "param $id #$i \$" . $p->getName() . ": " . $p->getType() . " <- $k\n"; $bad++; }
    }
    if (isset($e['return']) && !ok($r->getReturnType(), $e['return'], true)) { echo "return $id: " . $r->getReturnType() . " <- {$e['return']}\n"; $bad++; }
}
echo "$bad contradictions over $n of " . count($t) . " touched targets\n";

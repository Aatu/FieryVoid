<?php
declare(strict_types=1);
/* Why is each untyped constructor param left untyped? (batch 30, hand-candidates "Next" A). Diagnostic only, writes nothing.
   Usage (container, repo root): php -d memory_limit=-1 tools/strict-types/ctor-why.php [--list]
   One reason per param, the first that applies, in ctor-forward.php's order: parentless class, coercive file, no top-level
   parent::__construct (or something that can leave the body before it), the param is not passed plainly to it, it is
   written in the body, the parent's position is untyped (or unknown), its default does not fit. --list prints every param. */
require __DIR__ . '/lib.php';

use PhpParser\Node;
use PhpParser\NodeFinder;
use PhpParser\ParserFactory;

$list = in_array('--list', $argv, true);
$parser = (new ParserFactory)->createForNewestSupportedVersion();
$pp = new PhpParser\PrettyPrinter\Standard;
$finder = new NodeFinder;
$it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator('source/server', FilesystemIterator::SKIP_DOTS));
$classes = []; $asts = [];
foreach ($it as $f) {
    if ($f->getExtension() !== 'php') continue;
    $src = file_get_contents($f->getPathname());
    try { $ast = $parser->parse($src); } catch (Throwable $e) { continue; }
    $asts[$f->getPathname()] = [$src, $ast];
    foreach ($finder->findInstanceOf($ast, Node\Stmt\Class_::class) as $c) {
        if ($c->name === null) continue;
        $ctor = $c->getMethod('__construct');
        $classes[strtolower($c->name->toString())] = ['parent' => $c->extends ? strtolower($c->extends->toString()) : null,
            'ctor' => $ctor ? array_map(fn($p) => $p->type ? $pp->prettyPrint([$p->type]) : null, $ctor->params) : null];
    }
}
$parentCtor = function (?string $lc) use (&$classes): ?array {
    for ($i = 0; $lc !== null && $i < 50; $i++) { if (!isset($classes[$lc])) return null; if ($classes[$lc]['ctor'] !== null) return $classes[$lc]['ctor']; $lc = $classes[$lc]['parent']; }
    return null;
};
$count = []; $lines = [];
foreach ($asts as $file => [$src, $ast]) {
    $strict = (bool)preg_match('/declare\s*\(\s*strict_types\s*=\s*1\s*\)/', $src);
    foreach ($finder->findInstanceOf($ast, Node\Stmt\Class_::class) as $c) {
        $ctor = $c->getMethod('__construct');
        if ($ctor === null || $ctor->stmts === null) continue;
        $call = null;
        foreach ($ctor->stmts as $st) {
            $e = $st instanceof Node\Stmt\Expression ? $st->expr : null;
            if ($e instanceof Node\Expr\StaticCall && $e->class instanceof Node\Name && strtolower($e->class->toString()) === 'parent'
                && $e->name instanceof Node\Identifier && strtolower($e->name->toString()) === '__construct') { $call = $e; break; }
            if ($finder->findFirst([$st], fn($x) => $x instanceof Node\Stmt\Return_ || $x instanceof Node\Expr\Throw_ || $x instanceof Node\Expr\Exit_)) break;
        }
        $pc = $c->extends ? $parentCtor(strtolower($c->extends->toString())) : null;
        foreach ($ctor->params as $i => $pa) {
            if ($pa->type || !$pa->var instanceof Node\Expr\Variable || !is_string($pa->var->name)) continue;
            $name = $pa->var->name;
            $pos = null;
            if ($call) foreach ($call->args as $k => $a) if ($a instanceof Node\Arg && $a->value instanceof Node\Expr\Variable && $a->value->name === $name) $pos = $k;
            $written = $finder->findFirst($ctor->stmts, fn($x) => ($x instanceof Node\Expr\Assign || $x instanceof Node\Expr\AssignOp || $x instanceof Node\Expr\AssignRef)
                && $x->var instanceof Node\Expr\Variable && $x->var->name === $name);
            $why = match (true) {
                !$c->extends => 'parentless class',
                !$strict => 'coercive file',
                $call === null => 'no top-level parent call',
                $pos === null => 'not passed plainly to the parent',
                $written !== null => 'written in the body (line ' . $written->getStartLine() . ')',
                $pc === null || ($pc[$pos] ?? null) === null => 'parent position untyped / unknown',
                default => 'other (default / guard / variadic)',
            };
            $count[$why] = ($count[$why] ?? 0) + 1;
            $lines[] = sprintf("%s:%d %s \$%s: %s", $file, $ctor->getStartLine(), $c->name, $name, $why);
        }
    }
}
arsort($count);
foreach ($count as $w => $n) echo str_pad((string)$n, 5), " $w\n";
if ($list) echo implode("\n", $lines), "\n";

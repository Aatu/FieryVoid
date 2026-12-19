<?php
declare(strict_types=1);
/* Constructor parameters forwarded verbatim to parent::__construct (batch 28).

   Usage (in the container): php tools/strict-types/ctor-forward.php <repo> [--dry] [paths...]

   apply.php leaves constructors untyped by design (`new $class` builds ships, terrain, criticals and systems by name, so
   the call sites cannot be resolved). But most untyped constructors only pass their parameters on: a child constructor
   param P gets the type of the ancestor constructor's param at position k when
   - `parent::__construct(...)` is a top-level statement of the body, with no `return` / `throw` / `exit` before it,
     and P is passed as the plain variable at position k (no unpacking, no named arguments, a non-variadic position);
   - P is never written in the body (no assignment, compound op, ++/--, by-reference capture, unset);
   - the child's file is strict (so the parent call already checked P strictly: no caller that worked before can fail,
     and a coercive caller only gets the coercion the parent's type would have given anyway);
   - P's default, if any, is a literal the type takes (null needs a nullable type).
   Then every value that got through before already met the ancestor's type at the parent call, so typing P with it
   changes no behaviour except to throw the same TypeError a few lines earlier. Repeated to a fixed point (a typed
   ancestor makes its children's forwarding certain). Prints what it typed. */
require __DIR__ . '/lib.php';

use PhpParser\Node;
use PhpParser\NodeFinder;
use PhpParser\ParserFactory;

$args = array_slice($argv, 1);
$repo = realpath(array_shift($args) ?? '.') ?: '.';
$dry = in_array('--dry', $args, true);
$paths = array_values(array_filter($args, fn($a) => $a !== '--dry'));
if ($paths === []) $paths = [$repo . '/source/server'];

$parser = (new ParserFactory)->createForNewestSupportedVersion();
$pp = new PhpParser\PrettyPrinter\Standard;
$finder = new NodeFinder;

/** @return list<string> */
function cfFiles(string $repo): array
{
    $out = [];
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($repo . '/source/server', FilesystemIterator::SKIP_DOTS));
    foreach ($it as $f) if ($f->getExtension() === 'php') $out[] = $f->getPathname();
    sort($out);
    return $out;
}

$all = cfFiles($repo);
$inPaths = function (string $file) use ($paths): bool {
    foreach ($paths as $p) {
        $r = realpath($p);
        if ($r !== false && ($file === $r || str_starts_with($file, $r . '/'))) return true;
    }
    return false;
};

$round = 0; $total = 0;
do {
    $round++;
    // class index: lc name => [parent lc|null, ctor params (list of [type text|null, variadic])]
    $classes = []; $asts = [];
    foreach ($all as $file) {
        $src = file_get_contents($file);
        if (!str_contains($src, '<?php')) continue;
        try { $ast = $parser->parse($src); } catch (Throwable $e) { continue; }
        $asts[$file] = [$src, $ast];
        foreach ($finder->findInstanceOf($ast, Node\Stmt\Class_::class) as $c) {
            if ($c->name === null) continue;
            $lc = strtolower($c->name->toString());
            if (isset($classes[$lc])) { $classes[$lc]['dup'] = true; continue; } // two classes of one name (_old copies): ambiguous
            $ctor = $c->getMethod('__construct');
            $params = null;
            if ($ctor) {
                $params = [];
                foreach ($ctor->params as $pa) $params[] = [$pa->type ? $pp->prettyPrint([$pa->type]) : null, $pa->variadic];
            }
            $classes[$lc] = ['parent' => $c->extends ? strtolower($c->extends->toString()) : null, 'params' => $params, 'dup' => false];
        }
    }
    $ancestorCtor = function (?string $lc) use (&$classes): ?array {
        for ($i = 0; $lc !== null && $i < 50; $i++) {
            if (!isset($classes[$lc]) || $classes[$lc]['dup']) return null;
            if ($classes[$lc]['params'] !== null) return $classes[$lc]['params'];
            $lc = $classes[$lc]['parent'];
        }
        return null;
    };

    $n = 0;
    foreach ($asts as $file => [$src, $ast]) {
        if (!$inPaths($file)) continue;
        if (!preg_match('/declare\s*\(\s*strict_types\s*=\s*1\s*\)/', $src)) continue;
        $ins = [];
        foreach ($finder->findInstanceOf($ast, Node\Stmt\Class_::class) as $c) {
            if ($c->name === null || !$c->extends) continue;
            $ctor = $c->getMethod('__construct');
            if (!$ctor || $ctor->stmts === null) continue;
            $untyped = [];
            foreach ($ctor->params as $i => $pa) if (!$pa->type && !$pa->variadic && !$pa->byRef && $pa->var instanceof Node\Expr\Variable && is_string($pa->var->name)) $untyped[$pa->var->name] = $i;
            if (!$untyped) continue;
            // the top-level parent::__construct call, nothing that leaves the body before it
            $call = null;
            foreach ($ctor->stmts as $st) {
                if ($st instanceof Node\Stmt\Expression && $st->expr instanceof Node\Expr\StaticCall
                    && $st->expr->class instanceof Node\Name && strtolower($st->expr->class->toString()) === 'parent'
                    && $st->expr->name instanceof Node\Identifier && strtolower($st->expr->name->toString()) === '__construct') { $call = $st->expr; break; }
                if ($finder->findFirst([$st], fn($x) => $x instanceof Node\Stmt\Return_ || $x instanceof Node\Expr\Throw_ || $x instanceof Node\Expr\Exit_)) break;
            }
            if ($call === null) continue;
            $pc = $ancestorCtor(strtolower($c->extends->toString()));
            if ($pc === null) continue;
            // parameters written anywhere in the body
            $written = [];
            foreach ($finder->find($ctor->stmts, fn($x) => $x instanceof Node\Expr\Assign || $x instanceof Node\Expr\AssignOp
                || $x instanceof Node\Expr\AssignRef || $x instanceof Node\Expr\PreInc || $x instanceof Node\Expr\PreDec
                || $x instanceof Node\Expr\PostInc || $x instanceof Node\Expr\PostDec) as $w) {
                foreach ($finder->findInstanceOf([$w->var], Node\Expr\Variable::class) as $v) if (is_string($v->name)) $written[$v->name] = true;
                if ($w instanceof Node\Expr\AssignRef) foreach ($finder->findInstanceOf([$w->expr], Node\Expr\Variable::class) as $v) if (is_string($v->name)) $written[$v->name] = true;
            }
            foreach ($finder->findInstanceOf($ctor->stmts, Node\Stmt\Unset_::class) as $u) foreach ($finder->findInstanceOf($u->vars, Node\Expr\Variable::class) as $v) if (is_string($v->name)) $written[$v->name] = true;
            foreach ($finder->findInstanceOf($ctor->stmts, Node\Expr\Closure::class) as $cl) foreach ($cl->uses as $use) if ($use->byRef && is_string($use->var->name)) $written[$use->var->name] = true;
            foreach ($finder->findInstanceOf($ctor->stmts, Node\Stmt\Foreach_::class) as $fe) foreach ($finder->findInstanceOf(array_filter([$fe->keyVar, $fe->valueVar]), Node\Expr\Variable::class) as $v) if (is_string($v->name)) $written[$v->name] = true;
            if ($finder->findFirst($ctor->stmts, fn($x) => $x instanceof Node\Expr\FuncCall && $x->name instanceof Node\Name
                && in_array(strtolower($x->name->toString()), ['extract', 'parse_str', 'compact', 'get_defined_vars'], true))) continue;
            foreach ($call->args as $k => $arg) {
                if (!$arg instanceof Node\Arg || $arg->unpack || $arg->name !== null || $arg->byRef) continue 2;
            }
            foreach ($call->args as $k => $arg) {
                if (!$arg->value instanceof Node\Expr\Variable || !is_string($arg->value->name)) continue;
                $name = $arg->value->name;
                if (!isset($untyped[$name]) || isset($written[$name])) continue;
                [$type, $variadic] = $pc[$k] ?? [null, true];
                if ($type === null || $variadic) continue;
                $pa = $ctor->params[$untyped[$name]];
                if ($pa->default !== null && !cfDefaultFits($pa->default, $type)) continue;
                $ins[$pa->getStartFilePos()] = "$type ";
                printf("%s:%d %s::__construct \$%s : %s\n", substr($file, strlen($repo) + 1), $ctor->getStartLine(), $c->name, $name, $type);
                unset($untyped[$name]);
                $n++;
            }
        }
        if (!$ins || $dry) continue;
        krsort($ins);
        foreach ($ins as $at => $txt) $src = substr($src, 0, $at) . $txt . substr($src, $at);
        file_put_contents($file, $src);
    }
    $total += $n;
    fwrite(STDERR, "round $round: $n params\n");
} while ($n > 0 && !$dry);
fwrite(STDERR, "total: $total params\n");

function cfDefaultFits(Node\Expr $d, string $type): bool
{
    $members = array_map('strtolower', preg_split('/[|]/', ltrim($type, '?')));
    $nullable = str_starts_with($type, '?') || in_array('null', $members, true) || in_array('mixed', $members, true);
    if ($d instanceof Node\Expr\ConstFetch) {
        $c = strtolower($d->name->toString());
        if ($c === 'null') return $nullable;
        if ($c === 'true' || $c === 'false') return in_array('bool', $members, true) || in_array($c, $members, true);
        return false;
    }
    if ($d instanceof Node\Expr\UnaryMinus) $d = $d->expr;
    if ($d instanceof Node\Scalar\Int_) return in_array('int', $members, true) || in_array('float', $members, true);
    if ($d instanceof Node\Scalar\Float_) return in_array('float', $members, true);
    if ($d instanceof Node\Scalar\String_) return in_array('string', $members, true);
    if ($d instanceof Node\Expr\Array_) return in_array('array', $members, true);
    return false;
}

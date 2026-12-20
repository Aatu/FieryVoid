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
$methods = in_array('--methods', $args, true); // batch 29: also methods forwarding to parent::sameMethod (LSP checks below)
$paths = array_values(array_filter($args, fn($a) => $a !== '--dry' && $a !== '--methods'));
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
    $classes = []; $asts = []; $ifaces = [];
    foreach ($all as $file) {
        $src = file_get_contents($file);
        if (!str_contains($src, '<?php')) continue;
        try { $ast = $parser->parse($src); } catch (Throwable $e) { continue; }
        $asts[$file] = [$src, $ast];
        foreach ($finder->findInstanceOf($ast, Node\Stmt\Class_::class) as $c) {
            if ($c->name === null) continue;
            $lc = strtolower($c->name->toString());
            if (isset($classes[$lc])) { $classes[$lc]['dup'] = true; continue; } // two classes of one name (_old copies): ambiguous
            $ms = [];
            foreach ($c->getMethods() as $m) {
                $ps = [];
                foreach ($m->params as $pa) $ps[] = [$pa->type ? $pp->prettyPrint([$pa->type]) : null, $pa->variadic];
                $ms[strtolower($m->name->toString())] = $ps;
            }
            $classes[$lc] = ['parent' => $c->extends ? strtolower($c->extends->toString()) : null, 'params' => $ms['__construct'] ?? null,
                'methods' => $ms, 'ifaces' => array_map(fn($n) => strtolower($n->toString()), $c->implements), 'dup' => false];
        }
        foreach ($finder->findInstanceOf($ast, Node\Stmt\Interface_::class) as $i) {
            $ifaces[strtolower($i->name->toString())] = ['extends' => array_map(fn($n) => strtolower($n->toString()), $i->extends),
                'methods' => array_map(fn($m) => strtolower($m->name->toString()), $i->getMethods())];
        }
    }
    // the nearest ancestor's declaration of method $m (what parent::m() runs): its params, or null (unknown / ambiguous)
    $ancestorDecl = function (?string $lc, string $m) use (&$classes): ?array {
        for ($i = 0; $lc !== null && $i < 50; $i++) {
            if (!isset($classes[$lc]) || $classes[$lc]['dup']) return null;
            if (isset($classes[$lc]['methods'][$m])) return $classes[$lc]['methods'][$m];
            $lc = $classes[$lc]['parent'];
        }
        return null;
    };
    // is $m declared by an interface the class or an ancestor implements (own or built-in: their signatures bind too)?
    $ifaceDeclares = function (string $lc, string $m) use (&$classes, &$ifaces): bool {
        $todo = [];
        for ($i = 0; $lc !== null && $i < 50; $i++) {
            if (!isset($classes[$lc])) return true;
            array_push($todo, ...$classes[$lc]['ifaces']);
            $lc = $classes[$lc]['parent'];
        }
        $seen = [];
        while ($todo) {
            $n = array_pop($todo);
            if (isset($seen[$n])) continue;
            $seen[$n] = true;
            if (!isset($ifaces[$n])) { if ($n !== 'jsonserializable' || $m === 'jsonserialize') return true; continue; } // built-in: only JsonSerializable is known
            if (in_array($m, $ifaces[$n]['methods'], true)) return true;
            array_push($todo, ...$ifaces[$n]['extends']);
        }
        return false;
    };
    // every descendant declaration of $m with a typed param at $k must still take every member of $type (PHP checks a
    // child's signature against its nearest ancestor's, so an untyped middle allowed narrower types below it)
    $descendantsOk = function (string $lc, string $m, int $k, string $type) use (&$classes): bool {
        $need = cfMembers($type);
        foreach ($classes as $d => $info) {
            if ($d === $lc || !isset($info['methods'][$m])) continue;
            $p = $info['parent'];
            for ($i = 0; $p !== null && $i < 50 && $p !== $lc; $i++) $p = $classes[$p]['parent'] ?? null;
            if ($p !== $lc) continue;
            if ($info['dup']) return false;
            $t = $info['methods'][$m][$k][0] ?? null;
            if ($t === null) continue;
            if (array_diff($need, cfMembers($t))) return false;
        }
        return true;
    };

    $n = 0;
    foreach ($asts as $file => [$src, $ast]) {
        if (!$inPaths($file)) continue;
        if (!preg_match('/declare\s*\(\s*strict_types\s*=\s*1\s*\)/', $src)) continue;
        $ins = [];
        foreach ($finder->findInstanceOf($ast, Node\Stmt\Class_::class) as $c) {
            if ($c->name === null || !$c->extends) continue;
            $clc = strtolower($c->name->toString());
            if ($classes[$clc]['dup'] ?? true) continue;
            foreach ($c->getMethods() as $ctor) {
            $mlc = strtolower($ctor->name->toString());
            $isCtor = $mlc === '__construct';
            if (!$isCtor && (!$methods || str_starts_with($mlc, '__'))) continue;
            if ($ctor->stmts === null) continue;
            if (!$isCtor && $ifaceDeclares($clc, $mlc)) continue;
            $untyped = [];
            foreach ($ctor->params as $i => $pa) if (!$pa->type && !$pa->variadic && !$pa->byRef && $pa->var instanceof Node\Expr\Variable && is_string($pa->var->name)) $untyped[$pa->var->name] = $i;
            if (!$untyped) continue;
            // the top-level parent::__construct call, nothing that leaves the body before it
            $call = null; $guards = []; $guardLit = [];
            foreach ($ctor->stmts as $st) {
                // batch 29: `if ($p == 0) $p = <number literal>;` before the call (no else): the guard's write is allowed
                $g = $isCtor ? cfGuard($st) : null;
                if ($g !== null) { $guards[spl_object_id($g[2])] = true; $guardLit[$g[0]][] = $g[1]; continue; }
                // methods: also `return parent::m(...);` and `$x = parent::m(...);` (run on every path that gets this far)
                $e = $st instanceof Node\Stmt\Expression ? $st->expr : (!$isCtor && $st instanceof Node\Stmt\Return_ ? $st->expr : null);
                if (!$isCtor && $e instanceof Node\Expr\Assign && $e->var instanceof Node\Expr\Variable && $st instanceof Node\Stmt\Expression) $e = $e->expr;
                if ($e instanceof Node\Expr\StaticCall
                    && $e->class instanceof Node\Name && strtolower($e->class->toString()) === 'parent'
                    && $e->name instanceof Node\Identifier && strtolower($e->name->toString()) === $mlc) { $call = $e; break; }
                if ($finder->findFirst([$st], fn($x) => $x instanceof Node\Stmt\Return_ || $x instanceof Node\Expr\Throw_ || $x instanceof Node\Expr\Exit_)) break;
            }
            if ($call === null) continue;
            $pc = $ancestorDecl(strtolower($c->extends->toString()), $mlc);
            if ($pc === null) continue;
            // parameters written anywhere in the body
            $written = [];
            foreach ($finder->find($ctor->stmts, fn($x) => $x instanceof Node\Expr\Assign || $x instanceof Node\Expr\AssignOp
                || $x instanceof Node\Expr\AssignRef || $x instanceof Node\Expr\PreInc || $x instanceof Node\Expr\PreDec
                || $x instanceof Node\Expr\PostInc || $x instanceof Node\Expr\PostDec) as $w) {
                if (isset($guards[spl_object_id($w)])) continue;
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
                foreach ($guardLit[$name] ?? [] as $lit) if (!cfDefaultFits($lit, $type)) continue 2;
                if (!$isCtor && !$descendantsOk($clc, $mlc, $untyped[$name], $type)) continue;
                $ins[$pa->getStartFilePos()] = "$type ";
                printf("%s:%d %s::%s \$%s : %s\n", substr($file, strlen($repo) + 1), $ctor->getStartLine(), $c->name, $ctor->name, $name, $type);
                unset($untyped[$name]);
                $n++;
            }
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

/** @return list<string> lower-case members, `?T` as T|null */
function cfMembers(string $type): array
{
    $m = array_map(fn($x) => strtolower(trim($x)), explode('|', ltrim($type, '?')));
    if (str_starts_with($type, '?')) $m[] = 'null';
    return $m;
}

/** `if ($p == 0) $p = <int/float literal>;` (or `{ ... }`, `0 == $p`), no else / elseif: [name, literal, the Assign] */
function cfGuard(Node\Stmt $st): ?array
{
    if (!$st instanceof Node\Stmt\If_ || $st->elseifs || $st->else || count($st->stmts) !== 1) return null;
    $c = $st->cond;
    if (!$c instanceof Node\Expr\BinaryOp\Equal) return null;
    [$v, $z] = $c->left instanceof Node\Expr\Variable ? [$c->left, $c->right] : [$c->right, $c->left];
    if (!$v instanceof Node\Expr\Variable || !is_string($v->name) || !$z instanceof Node\Scalar\Int_ || $z->value !== 0) return null;
    $b = $st->stmts[0];
    if (!$b instanceof Node\Stmt\Expression || !$b->expr instanceof Node\Expr\Assign) return null;
    $a = $b->expr;
    if (!$a->var instanceof Node\Expr\Variable || $a->var->name !== $v->name) return null;
    $lit = $a->expr instanceof Node\Expr\UnaryMinus ? $a->expr->expr : $a->expr;
    if (!$lit instanceof Node\Scalar\Int_ && !$lit instanceof Node\Scalar\Float_) return null;
    return [$v->name, $a->expr, $a];
}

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

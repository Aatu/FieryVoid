<?php
/* Shared by instrument.php and apply.php: the parser, and the key a function or method is recorded under. */
spl_autoload_register(function (string $c): void {
    if (str_starts_with($c, 'PhpParser\\')) {
        $f = __DIR__ . '/vendor/php-parser/lib/' . str_replace('\\', '/', $c) . '.php';
        if (is_file($f)) require $f;
    }
});

use PhpParser\Node;
use PhpParser\ParserFactory;

function stParser(): PhpParser\Parser
{
    static $p = null;
    return $p ??= (new ParserFactory())->createForHostVersion();
}

/** Files of source/server (the faction ship data included). */
function stServerFiles(string $root): array
{
    $files = [];
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root . '/source/server', FilesystemIterator::SKIP_DOTS));
    foreach ($it as $f) if ($f->getExtension() === 'php') $files[] = $f->getPathname();
    sort($files);
    return $files;
}

/** Key of a function-like as the recorder writes it: Class::method, or ::function. Null for closures. */
function stKey(?Node\Stmt\ClassLike $class, Node\FunctionLike $fn): ?string
{
    if ($fn instanceof Node\Stmt\ClassMethod) {
        if ($class === null || $class->name === null) return null;
        return $class->name->toString() . '::' . $fn->name->toString();
    }
    if ($fn instanceof Node\Stmt\Function_) return '::' . $fn->name->toString();
    return null;
}

/** Returns of $fn's own body (not of nested closures, functions or classes). Sets $hasYield. */
function stOwnReturns(Node\FunctionLike $fn, ?bool &$hasYield = null): array
{
    $out = [];
    $hasYield = false;
    $walk = function ($n) use (&$walk, &$out, &$hasYield) {
        if (is_array($n)) { foreach ($n as $x) $walk($x); return; }
        if (!$n instanceof Node) return;
        if ($n instanceof Node\FunctionLike || $n instanceof Node\Stmt\ClassLike) return;
        if ($n instanceof Node\Stmt\Return_) $out[] = $n;
        if ($n instanceof Node\Expr\Yield_ || $n instanceof Node\Expr\YieldFrom) $hasYield = true;
        foreach ($n->getSubNodeNames() as $s) $walk($n->$s);
    };
    $walk($fn->getStmts() ?? []);
    return $out;
}

/** Calls $cb($class, $fn) for every named function and method (with or without a body). */
function stEachFunction(array $ast, callable $cb): void
{
    $walk = function ($n, $class) use (&$walk, $cb) {
        if (is_array($n)) { foreach ($n as $x) $walk($x, $class); return; }
        if (!$n instanceof Node) return;
        if ($n instanceof Node\Stmt\ClassLike) $class = $n;
        if ($n instanceof Node\Stmt\ClassMethod || $n instanceof Node\Stmt\Function_) $cb($class, $n);
        foreach ($n->getSubNodeNames() as $s) $walk($n->$s, $class);
    };
    $walk($ast, null);
}

/** Token index of the first token at or after byte $pos. */
function stTokenAt(array $tokens, int $pos): int
{
    $lo = 0; $hi = count($tokens) - 1;
    while ($lo < $hi) {
        $mid = intdiv($lo + $hi, 2);
        if ($tokens[$mid]->pos < $pos) $lo = $mid + 1; else $hi = $mid;
    }
    return $lo;
}

/** Byte offset of the ')' closing $fn's parameter list. */
function stParamsClose(array $tokens, Node\FunctionLike $fn): int
{
    $params = $fn->getParams();
    if ($params) {
        $i = stTokenAt($tokens, end($params)->getEndFilePos() + 1);
    } else {
        $i = stTokenAt($tokens, $fn->name->getEndFilePos() + 1);
        while ($tokens[$i]->text !== '(') $i++;
    }
    while ($tokens[$i]->text !== ')') $i++;
    return $tokens[$i]->pos;
}

/** Byte offset of the '{' opening $fn's body. */
function stBodyOpen(array $tokens, Node\FunctionLike $fn): int
{
    $i = stTokenAt($tokens, stParamsClose($tokens, $fn));
    while ($tokens[$i]->text !== '{') $i++;
    return $tokens[$i]->pos;
}

/** Applies [pos, deleteLen, text] edits to $src (any order). */
function stApplyEdits(string $src, array $edits): string
{
    usort($edits, fn($a, $b) => $b[0] <=> $a[0]);
    foreach ($edits as [$pos, $len, $text]) $src = substr($src, 0, $pos) . $text . substr($src, $pos + $len);
    return $src;
}

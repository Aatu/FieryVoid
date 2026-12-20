<?php
declare(strict_types=1);
/* Explicit null returns (batch 39). AST only: commented-out code is never touched.

   Usage (in the container): php tools/strict-types/explicit-null.php <repo> [--dry] [--list <file>] [paths...]
   Off switch: ST_NO_EXPLICIT_NULL=1 (prints nothing, writes nothing).

   apply.php's retPlan leaves a return untyped when the body "may end without a value": a bare `return;` or a reachable
   end next to `return <value>;`. PHP returns null in both cases, so this tool makes that null explicit, which keeps
   behaviour exactly:
   - every bare `return;` of the function's own body (not of nested closures / functions / classes) becomes `return null;`;
   - when the body does not always end in return / throw / exit (apply.php's terminates()), `return null; ` is inserted
     right before the body's closing brace, on the same line (line numbers kept: evidence is keyed by file:line).
   Only named functions and methods with a body and at least one `return <value>;`, without a declared return type,
   not by-reference, not generators, not __construct / __destruct / __clone. A `return` whose text is not plainly
   `return;` (a comment inside it) leaves the whole function alone. Then an apply run types the return as ?T from the
   evidence plus the explicit nulls. */
require __DIR__ . '/lib.php';

use PhpParser\Node;
use PhpParser\Node\Expr;
use PhpParser\Node\Stmt;
use PhpParser\ParserFactory;

if (getenv('ST_NO_EXPLICIT_NULL')) { fwrite(STDERR, "explicit-null: off (ST_NO_EXPLICIT_NULL)\n"); exit(0); }
$args = array_slice($argv, 1);
$repo = realpath(array_shift($args) ?? '.') ?: '.';
$dry = false; $listFile = null; $paths = [];
for ($i = 0; $i < count($args); $i++) {
    if ($args[$i] === '--dry') $dry = true;
    elseif ($args[$i] === '--list') $listFile = $args[++$i];
    else $paths[] = $args[$i];
}
if ($paths === []) $paths = [$repo . '/source/server'];

/** True when the statement list always ends in return/throw/exit (apply.php's terminates()). */
function enTerminates(array $stmts): bool
{
    while ($stmts && end($stmts) instanceof Stmt\Nop) array_pop($stmts); // a trailing comment is a Nop (batch 39)
    $last = end($stmts);
    if (!$last) return false;
    if ($last instanceof Stmt\Return_) return true;
    if ($last instanceof Stmt\Expression && ($last->expr instanceof Expr\Throw_ || $last->expr instanceof Expr\Exit_)) return true;
    if ($last instanceof Stmt\If_) {
        if (!$last->else || !enTerminates($last->stmts) || !enTerminates($last->else->stmts)) return false;
        foreach ($last->elseifs as $ei) if (!enTerminates($ei->stmts)) return false;
        return true;
    }
    return false;
}

$files = [];
foreach ($paths as $p) {
    if (is_file($p)) { $files[] = realpath($p); continue; }
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($p, FilesystemIterator::SKIP_DOTS));
    foreach ($it as $f) if ($f->getExtension() === 'php') $files[] = $f->getPathname();
}
sort($files);
$parser = (new ParserFactory)->createForNewestSupportedVersion();
$list = []; $nBare = 0; $nEnd = 0; $nFn = 0; $skipped = [];
foreach ($files as $file) {
    $src = file_get_contents($file);
    if (!str_contains($src, '<?php')) continue;
    try { $ast = $parser->parse($src); } catch (Throwable $e) { continue; }
    $edits = []; // [pos, len, text]
    stEachFunction($ast, function (?Stmt\ClassLike $class, Node\FunctionLike $fn) use (&$edits, &$list, &$nBare, &$nEnd, &$nFn, &$skipped, $src, $file, $repo) {
        if ($fn->getStmts() === null || $fn->getReturnType() !== null || $fn->byRef) return;
        $name = $fn->name->toString();
        if (in_array(strtolower($name), ['__construct', '__destruct', '__clone'], true)) return;
        $returns = stOwnReturns($fn, $hasYield);
        if ($hasYield) return;
        $bare = array_values(array_filter($returns, fn($r) => $r->expr === null));
        if (count($bare) === count($returns)) return; // no value return: void, not this tool's
        $end = !enTerminates($fn->getStmts());
        if (!$bare && !$end) return;
        $id = ($class && $class->name ? $class->name->toString() : '') . '::' . $name;
        $mine = [];
        foreach ($bare as $r) {
            $s = $r->getStartFilePos(); $e = $r->getEndFilePos();
            $txt = substr($src, $s, $e - $s + 1);
            if (!preg_match('/^return\s*;$/i', $txt)) { $skipped[] = "$id: $txt"; return; }
            $mine[] = [$s, $e - $s + 1, 'return null;'];
        }
        if ($end) {
            $close = $fn->getEndFilePos();
            if ($src[$close] !== '}') { $skipped[] = "$id: no closing brace"; return; }
            $mine[] = [$close, 0, 'return null; '];
        }
        foreach ($mine as $m) $edits[] = $m;
        $nFn++; $nBare += count($bare); $nEnd += $end ? 1 : 0;
        $list[] = substr($file, strlen($repo) + 1) . ':' . $fn->getStartLine() . " $id bare=" . count($bare) . ($end ? ' end' : '');
    });
    if (!$edits || $dry) continue;
    usort($edits, fn($a, $b) => $b[0] <=> $a[0]);
    foreach ($edits as [$pos, $len, $text]) $src = substr($src, 0, $pos) . $text . substr($src, $pos + $len);
    file_put_contents($file, $src);
}
foreach ($skipped as $s) fwrite(STDERR, "left: $s\n");
if ($listFile) file_put_contents($listFile, implode("\n", $list) . "\n");
printf("explicit-null%s: %d functions, %d bare returns -> return null, %d explicit ends added\n", $dry ? ' (dry)' : '', $nFn, $nBare, $nEnd);

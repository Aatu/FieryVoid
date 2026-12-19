<?php
declare(strict_types=1);
// Shared helpers of the AST family tools (consensus.php, passthrough.php; batch 30).
use PhpParser\Node;
use PhpParser\NodeFinder;

/** @return list<string> sorted lower-case members, `?T` as T|null */
function csMembers(string $type): array
{
    $m = array_map(fn($x) => strtolower(trim($x)), explode('|', ltrim($type, '?')));
    if (str_starts_with($type, '?')) $m[] = 'null';
    $m = array_values(array_unique($m)); sort($m);
    return $m;
}
function csDefaultFits(Node\Expr $d, array $members): bool
{
    if ($d instanceof Node\Expr\ConstFetch) {
        $c = strtolower($d->name->toString());
        if ($c === 'null') return in_array('null', $members, true) || in_array('mixed', $members, true);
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
/** is variable $name written anywhere in $stmts? */
function csWritten(array $stmts, string $name, NodeFinder $finder): bool
{
    $isV = fn($v) => $v instanceof Node\Expr\Variable && $v->name === $name;
    $hit = $finder->findFirst($stmts, function ($x) use ($isV, $finder) {
        if ($x instanceof Node\Expr\Assign || $x instanceof Node\Expr\AssignOp || $x instanceof Node\Expr\AssignRef) {
            if ($finder->findFirst([$x->var], $isV)) return true;
            if ($x instanceof Node\Expr\AssignRef && $finder->findFirst([$x->expr], $isV)) return true;
        }
        if (($x instanceof Node\Expr\PreInc || $x instanceof Node\Expr\PreDec || $x instanceof Node\Expr\PostInc || $x instanceof Node\Expr\PostDec)
            && $finder->findFirst([$x->var], $isV)) return true;
        if ($x instanceof Node\Stmt\Unset_ && $finder->findFirst($x->vars, $isV)) return true;
        if ($x instanceof Node\Stmt\Foreach_ && $finder->findFirst(array_filter([$x->keyVar, $x->valueVar]), $isV)) return true;
        if ($x instanceof Node\Expr\Closure) foreach ($x->uses as $u) if ($u->byRef && $u->var->name === $GLOBALS['csName']) return true;
        if ($x instanceof Node\Expr\FuncCall && $x->name instanceof Node\Name
            && in_array(strtolower($x->name->toString()), ['extract', 'parse_str', 'get_defined_vars', 'settype'], true)) return true;
        return false;
    });
    return $hit !== null;
}
/** does the body use $name in a way where a coerced scalar (int / float / numeric string) could behave differently? */
function csScalarUnsafe(array $stmts, string $name, NodeFinder $finder): bool
{
    $isV = fn($v) => $v instanceof Node\Expr\Variable && $v->name === $name;
    $direct = fn($e) => $e !== null && $isV($e);
    $hit = $finder->findFirst($stmts, function ($x) use ($isV, $direct, $finder) {
        if ($x instanceof Node\Expr\BinaryOp\Identical || $x instanceof Node\Expr\BinaryOp\NotIdentical
            || $x instanceof Node\Expr\BinaryOp\Concat || $x instanceof Node\Expr\AssignOp\Concat)
            return $finder->findFirst([$x->left ?? $x->var, $x->right ?? $x->expr], $isV) !== null;
        if ($x instanceof Node\Scalar\InterpolatedString || $x instanceof Node\Stmt\Echo_ || $x instanceof Node\Expr\Print_
            || $x instanceof Node\Expr\Match_ || $x instanceof Node\Expr\Instanceof_ || $x instanceof Node\Expr\Cast\String_)
            return $finder->findFirst($x instanceof Node\Expr\Match_ ? [$x->cond] : [$x], $isV) !== null;
        if ($x instanceof Node\Expr\FuncCall && $x->name instanceof Node\Name) {
            $fn = strtolower($x->name->toString());
            if ((str_starts_with($fn, 'is_') || in_array($fn, ['gettype', 'get_debug_type', 'var_export', 'var_dump', 'print_r', 'json_encode',
                'serialize', 'strval', 'settype', 'in_array', 'array_search', 'array_keys', 'sprintf', 'printf', 'implode', 'str_repeat',
                'strlen', 'error_log', 'debug_zval_refcount'], true))
                && $finder->findFirst($x->args, $isV) !== null) return true;
        }
        return false;
    });
    return $hit !== null;
}


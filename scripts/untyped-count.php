<?php
declare(strict_types=1);
// Counts what the strict-types conversion still has to do across source/server, leaving out the
// per-faction ship data directories (source/server/model/ships/<faction>/), but keeping the
// ship base classes directly in model/ships (ShipClasses.php, FighterFlight.php, ...).
// Usage: php scripts/untyped-count.php [--files] [--all] [path ...]
//   --files  also lists per-file counts (worst first)
//   --all    includes the per-faction ship data directories
//   path     count only these files / directories instead of source/server
$root = dirname(__DIR__);
$args = array_slice($argv, 1);
$perFile = in_array('--files', $args, true);
$all = in_array('--all', $args, true);
$paths = array_values(array_filter($args, fn($a) => $a !== '--files' && $a !== '--all'));
if ($paths === []) $paths = [$root . '/source/server'];

$files = [];
foreach ($paths as $p) {
    if (is_file($p)) { $files[] = realpath($p); continue; }
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($p, FilesystemIterator::SKIP_DOTS));
    foreach ($it as $f) {
        if ($f->getExtension() !== 'php') continue;
        $path = $f->getPathname();
        if (!$all && preg_match('#/source/server/model/ships/[^/]+/#', $path)) continue; // faction data
        $files[] = $path;
    }
}
sort($files);

$skipTokens = [T_WHITESPACE, T_COMMENT, T_DOC_COMMENT];
$modifiers = [T_PUBLIC, T_PRIVATE, T_PROTECTED, T_VAR, T_STATIC, T_READONLY];
$noReturn = ['__construct', '__destruct', '__clone'];

$tot = ['files' => 0, 'strict' => 0, 'params' => 0, 'untypedParams' => 0, 'functions' => 0,
        'noReturn' => 0, 'props' => 0, 'untypedProps' => 0,
        'mixedParams' => 0, 'mixedReturns' => 0, 'mixedProps' => 0];
// `mixed` / `?mixed` is written, but says nothing: counted apart from the real types.
$isMixed = fn(string $type) => in_array(strtolower(str_replace(' ', '', $type)), ['mixed', '?mixed'], true);
$rows = [];
foreach ($files as $file) {
    $src = file_get_contents($file);
    if (!str_contains($src, '<?php')) continue; // not PHP code (e.g. ships/hit.php is notes)
    $t = array_values(array_filter(PhpToken::tokenize($src), fn($x) => !in_array($x->id, $skipTokens, true)));
    $n = count($t);
    $r = ['strict' => 0, 'untypedParams' => 0, 'noReturn' => 0, 'untypedProps' => 0];
    $tot['files']++;
    if (preg_match('/declare\s*\(\s*strict_types\s*=\s*1\s*\)/', $src)) { $r['strict'] = 1; $tot['strict']++; }
    $depth = 0; $classDepth = []; // brace depths at which a class body opens
    $pendingClass = false;
    for ($i = 0; $i < $n; $i++) {
        $tok = $t[$i];
        if (in_array($tok->id, [T_CLASS, T_TRAIT, T_INTERFACE, T_ENUM], true)
            && !($i > 0 && $t[$i - 1]->id === T_DOUBLE_COLON)) { $pendingClass = true; continue; }
        if ($tok->text === '{' || $tok->id === T_CURLY_OPEN || $tok->id === T_DOLLAR_OPEN_CURLY_BRACES) {
            $depth++;
            if ($pendingClass && $tok->text === '{') { $classDepth[] = $depth; $pendingClass = false; }
            continue;
        }
        if ($tok->text === '}') {
            if ($classDepth && end($classDepth) === $depth) array_pop($classDepth);
            $depth--; continue;
        }
        $inClassBody = $classDepth && end($classDepth) === $depth;
        // properties
        if ($inClassBody && in_array($tok->id, $modifiers, true)) {
            $j = $i; while ($j < $n && in_array($t[$j]->id, $modifiers, true)) $j++;
            if ($t[$j]->id === T_FUNCTION || $t[$j]->id === T_CONST) { $i = $j - 1; continue; }
            $typed = $t[$j]->id !== T_VARIABLE;
            $ptype = ''; for ($k = $j; $k < $n && $t[$k]->id !== T_VARIABLE; $k++) $ptype .= $t[$k]->text;
            $propMixed = $typed && $isMixed($ptype);
            $pd = 0;
            for (; $j < $n && !($pd === 0 && $t[$j]->text === ';'); $j++) {
                if (in_array($t[$j]->text, ['(', '['], true)) $pd++;
                if (in_array($t[$j]->text, [')', ']'], true)) $pd--;
                if ($pd === 0 && $t[$j]->id === T_VARIABLE) {
                    $tot['props']++;
                    if (!$typed) { $tot['untypedProps']++; $r['untypedProps']++; }
                    elseif ($propMixed) $tot['mixedProps']++;
                }
            }
            $i = $j; continue;
        }
        if ($tok->id !== T_FUNCTION) continue;
        $j = $i + 1;
        if ($t[$j]->text === '&') $j++;
        if ($t[$j]->text === '(') continue; // closure
        $name = $t[$j]->text;
        $tot['functions']++;
        $j++; // at '('
        $pd = 0; $paramStart = true; $paramTyped = false; $paramType = '';
        for (; $j < $n; $j++) {
            $x = $t[$j];
            if (in_array($x->text, ['(', '['], true)) { $pd++; if ($pd === 1) { $paramStart = true; $paramTyped = false; $paramType = ''; } continue; }
            if (in_array($x->text, [')', ']'], true)) { $pd--; if ($pd === 0) break; continue; }
            if ($pd !== 1) continue;
            if ($x->text === ',') { $paramStart = true; $paramTyped = false; $paramType = ''; continue; }
            if ($x->text === '=') { $paramStart = false; continue; }
            if (!$paramStart) continue;
            if ($x->id === T_VARIABLE) {
                $tot['params']++;
                if (!$paramTyped) { $tot['untypedParams']++; $r['untypedParams']++; }
                elseif ($isMixed($paramType)) $tot['mixedParams']++;
                $paramStart = false; continue;
            }
            if (in_array($x->id, $modifiers, true) || $x->id === T_ELLIPSIS || $x->text === '&'
                || $x->id === T_AMPERSAND_NOT_FOLLOWED_BY_VAR_OR_VARARG || $x->id === T_AMPERSAND_FOLLOWED_BY_VAR_OR_VARARG
                || $x->id === T_ATTRIBUTE) continue;
            $paramTyped = true; $paramType .= $x->text;
        }
        if (!in_array(strtolower($name), $noReturn, true)) $tot['needReturn'] = ($tot['needReturn'] ?? 0) + 1;
        if (($t[$j + 1]->text ?? '') !== ':' && !in_array(strtolower($name), $noReturn, true)) {
            $tot['noReturn']++; $r['noReturn']++;
        } elseif (($t[$j + 1]->text ?? '') === ':') {
            $rtype = ''; for ($k = $j + 2; $k < $n && !in_array($t[$k]->text, ['{', ';'], true); $k++) $rtype .= $t[$k]->text;
            if ($isMixed($rtype)) $tot['mixedReturns']++;
        }
        $i = $j;
    }
    $rows[substr($file, strlen($root) + 1)] = $r;
}

printf("files %d (strict_types %d) | untyped params %d of %d | missing return types %d of %d functions | untyped properties %d of %d\n",
    $tot['files'], $tot['strict'], $tot['untypedParams'], $tot['params'], $tot['noReturn'], $tot['functions'],
    $tot['untypedProps'], $tot['props']);
$pct = fn($a, $b) => $b ? sprintf('%.1f%%', 100 * $a / $b) : '-';
$retTotal = $tot['needReturn'] ?? 0; // constructors / destructors / __clone take no return type
printf("mixed (written, counted apart): params %d | returns %d | properties %d\n",
    $tot['mixedParams'], $tot['mixedReturns'], $tot['mixedProps']);
printf("typed, not mixed: params %s | returns %s of all functions (%s of the %d that can take one) | properties %s\n",
    $pct($tot['params'] - $tot['untypedParams'] - $tot['mixedParams'], $tot['params']),
    $pct($tot['functions'] - $tot['noReturn'] - $tot['mixedReturns'], $tot['functions']),
    $pct($retTotal - $tot['noReturn'] - $tot['mixedReturns'], $retTotal), $retTotal,
    $pct($tot['props'] - $tot['untypedProps'] - $tot['mixedProps'], $tot['props']));
if ($perFile) {
    uasort($rows, fn($a, $b) => ($b['untypedParams'] + $b['noReturn'] + $b['untypedProps']) <=> ($a['untypedParams'] + $a['noReturn'] + $a['untypedProps']));
    foreach ($rows as $f => $r) printf("%5d params %5d returns %5d props %s %s\n", $r['untypedParams'], $r['noReturn'], $r['untypedProps'], $r['strict'] ? 'strict' : '      ', $f);
}

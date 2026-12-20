<?php
/* Dead-code scan (report only, edits nothing). Run INSIDE the PHP container from the repository root:
 *
 *   php -d memory_limit=-1 tools/dead-code/scan.php <types.json> [more types.json ...] [--out tools/dead-code]
 *
 * <types.json>: runtime evidence from tools/strict-types/collect.sh (the four suites, static ship generation,
 * ai-driver), plus optionally a merge of smoke-game dumps (see README.md). The touch test is NOT evidence.
 * Writes <out>/DEAD_CODE.md and <out>/dead-code.json.
 *
 * Tiers (see README.md for the full rules):
 *   1  commented-out code; unreferenced private methods / properties; PHP files nobody loads; duplicate class files
 *      the classmap does not load
 *   2  public / protected methods with no runtime hit and no reference to the name in any code or string anywhere
 *      (PHP code + strings, TS client, legacy JS, tests, tools, SQL, JSON, config); comments and *.md do not count.
 *      Singles (override nothing, overridden by nothing) and whole families (every declaration of the name dead).
 *      Public / protected properties referenced nowhere (not in PHP, not in the TS client that reads the JSON).
 *   3  no runtime hit, and the name is referenced only from: dead code (tiers 1-2, to a fixed point), tests/tools,
 *      the TS client / legacy JS (a same-named client method, not a caller), or a builtin parent could call it.
 */
require __DIR__ . '/../strict-types/lib.php';

use PhpParser\Node;

$args = array_slice($argv, 1);
$outDir = 'tools/dead-code';
$typeFiles = [];
for ($i = 0; $i < count($args); $i++) {
    if ($args[$i] === '--out') { $outDir = $args[++$i]; continue; }
    $typeFiles[] = $args[$i];
}
if (!$typeFiles) { fwrite(STDERR, "usage: scan.php <types.json> [...] [--out dir]\n"); exit(2); }
$repo = getcwd();

/* ---------- runtime evidence ---------- */
$ran = []; // lowercase "class::method" => calls
foreach ($typeFiles as $tf) {
    $d = json_decode(file_get_contents($tf), true);
    foreach ($d['functions'] ?? [] as $k => $e) $ran[strtolower($k)] = ($ran[strtolower($k)] ?? 0) + ($e['calls'] ?? 1);
    // smoke dumps merged by merge.php have the same shape
}
fwrite(STDERR, count($ran) . " functions with runtime evidence\n");

/* ---------- the corpus ---------- */
$skipDir = '#/(\.git|\.claude|node_modules|vendor|dist|tools/strict-types/base|tools/dead-code|tests/server/snapshot/touch)(/|$)#';
$skipFile = '#(\.bundle\.js|\.min\.js|/touch(-targets)?\.php|/autoload_old\.php)$#';
$textExt = ['ts' => 'ts', 'tsx' => 'ts', 'mts' => 'ts', 'js' => 'js', 'mjs' => 'js', 'json' => 'data', 'sql' => 'data',
    'html' => 'data', 'sh' => 'data', 'ps1' => 'data', 'conf' => 'data', 'yml' => 'data', 'yaml' => 'data', 'xml' => 'data',
    'md' => 'doc', 'txt' => 'doc', 'old' => 'data'];
$phpFiles = []; $textFiles = [];
$it = new RecursiveIteratorIterator(new RecursiveCallbackFilterIterator(
    new RecursiveDirectoryIterator($repo, FilesystemIterator::SKIP_DOTS),
    fn($f) => !preg_match($skipDir, substr($f->getPathname(), strlen($repo)))));
foreach ($it as $f) {
    $rel = substr($f->getPathname(), strlen($repo) + 1);
    if (preg_match($skipFile, '/' . $rel)) continue;
    $ext = strtolower($f->getExtension());
    if ($ext === 'php') $phpFiles[] = $rel;
    elseif (isset($textExt[$ext])) $textFiles[$rel] = $textExt[$ext];
    elseif (in_array($f->getFilename(), ['Dockerfile', 'makefile', 'nginx.conf'], true)) $textFiles[$rel] = 'data';
}
sort($phpFiles);

/** Category of a reference location. */
function refCat(string $rel, string $kind): string
{
    if ($kind === 'doc') return 'doc';
    if (str_starts_with($rel, 'source/public/client-ts/')) return 'ts';
    if (str_starts_with($rel, 'tests/client/') && $kind !== 'data') return 'ts';
    if (str_starts_with($rel, 'source/public/client/') || $kind === 'js') return 'legacyjs';
    if ($kind === 'data') return str_ends_with($rel, '.sql') || str_ends_with($rel, '.old') ? 'sql' : 'data';
    if (str_starts_with($rel, 'tools/')) return 'tool';
    if (preg_match('#^(tests|test)/#', $rel)) return 'testtool';
    if (str_starts_with($rel, 'scripts/')) return 'php';
    if (str_starts_with($rel, 'source/')) return 'php';
    return 'testtool'; // repo-root scripts (generateStaticShipFile.php is handled as php below)
}

$words = [];        // lowercase word => [cat => count]
$wordLoc = [];      // lowercase word => list of [rel, line] (php code only)
$addWords = function (string $text, string $cat, ?string $rel = null, int $line = 0) use (&$words, &$wordLoc) {
    if (!preg_match_all('/[A-Za-z_][A-Za-z0-9_]*/', $text, $m, PREG_OFFSET_CAPTURE)) return;
    foreach ($m[0] as [$w, $off]) {
        $w = strtolower($w);
        $words[$w][$cat] = ($words[$w][$cat] ?? 0) + 1;
        if ($rel !== null) $wordLoc[$w][] = [$rel, $line + substr_count($text, "\n", 0, $off)];
    }
};
$entryPhp = ['generateStaticShipFile.php', 'generateStaticShipFileWeb.php', 'checkShipData.php', 'checkHangarSpawnables.php'];
$commentToks = []; // rel => list of PhpToken comments (source/ only)
foreach ($phpFiles as $rel) {
    $src = file_get_contents("$repo/$rel");
    $cat = in_array($rel, $entryPhp, true) ? 'php' : refCat($rel, 'php');
    foreach (PhpToken::tokenize($src) as $t) {
        if ($t->id === T_COMMENT || $t->id === T_DOC_COMMENT) {
            $addWords($t->text, 'comment');
            if (str_starts_with($rel, 'source/') && $t->id === T_COMMENT) $commentToks[$rel][] = $t;
            continue;
        }
        if (in_array($t->id, [T_STRING, T_NAME_QUALIFIED, T_NAME_FULLY_QUALIFIED, T_VARIABLE, T_CONSTANT_ENCAPSED_STRING,
            T_ENCAPSED_AND_WHITESPACE, T_INLINE_HTML, T_STRING_VARNAME], true) || $t->text === '"') {
            $isStr = in_array($t->id, [T_CONSTANT_ENCAPSED_STRING, T_ENCAPSED_AND_WHITESPACE, T_INLINE_HTML], true);
            $c2 = ($cat === 'php' && $isStr) ? 'phpstr' : $cat;
            $addWords($t->text, $c2, $cat === 'php' ? $rel : null, $t->line);
        }
    }
}
foreach ($textFiles as $rel => $kind) {
    $src = @file_get_contents("$repo/$rel");
    if ($src === false || strlen($src) > 64 << 20) continue;
    $addWords($src, refCat($rel, $kind));
}
fwrite(STDERR, count($phpFiles) . " php files, " . count($textFiles) . " text files, " . count($words) . " words\n");

/* ---------- declarations (source/ PHP only) ---------- */
$classes = [];   // lc name => [name, file, parent(lc|null), ifaces(lc[]), kind, line, decls...]
$methods = [];   // list of method records
$props = [];
$classFiles = []; // lc class => list of files declaring it
$funcs = [];      // top-level functions
$fileAst = [];
$srcPhp = array_values(array_filter($phpFiles, fn($r) => str_starts_with($r, 'source/')));
foreach ($srcPhp as $rel) {
    $src = file_get_contents("$repo/$rel");
    try { $ast = stParser()->parse($src); } catch (Throwable $e) { fwrite(STDERR, "parse error $rel\n"); continue; }
    $fileAst[$rel] = $ast;
    $walk = function ($n) use (&$walk, $rel, &$classes, &$methods, &$props, &$classFiles, &$funcs) {
        if (is_array($n)) { foreach ($n as $x) $walk($x); return; }
        if (!$n instanceof Node) return;
        if ($n instanceof Node\Stmt\ClassLike && $n->name !== null) {
            $lc = strtolower($n->name->toString());
            $classFiles[$lc][] = $rel;
            $parent = ($n instanceof Node\Stmt\Class_ && $n->extends) ? strtolower($n->extends->toString()) : null;
            $ifaces = [];
            if ($n instanceof Node\Stmt\Class_) foreach ($n->implements as $x) $ifaces[] = strtolower($x->toString());
            if ($n instanceof Node\Stmt\Interface_) foreach ($n->extends as $x) $ifaces[] = strtolower($x->toString());
            $kind = $n instanceof Node\Stmt\Interface_ ? 'interface' : ($n instanceof Node\Stmt\Trait_ ? 'trait' : 'class');
            if (!isset($classes[$lc]) || !str_contains($rel, '_old'))
                $classes[$lc] = ['name' => $n->name->toString(), 'file' => $rel, 'parent' => $parent, 'ifaces' => $ifaces,
                    'kind' => $kind, 'abstract' => $n instanceof Node\Stmt\Class_ && $n->isAbstract()];
            foreach ($n->stmts as $s) {
                if ($s instanceof Node\Stmt\ClassMethod) {
                    $doc = $s->getDocComment();
                    $start = $doc ? $doc->getStartLine() : $s->getStartLine();
                    $up = 0;
                    foreach ($s->params as $p) if ($p->type === null) $up++;
                    $name = $s->name->toString();
                    $methods[] = ['class' => $n->name->toString(), 'lcclass' => $lc, 'name' => $name, 'lc' => strtolower($name),
                        'file' => $rel, 'line' => $s->getStartLine(), 'start' => $start, 'end' => $s->getEndLine(),
                        'vis' => $s->isPrivate() ? 'private' : ($s->isProtected() ? 'protected' : 'public'),
                        'static' => $s->isStatic(), 'abstract' => $s->isAbstract() || $kind === 'interface', 'ckind' => $kind,
                        'untypedParams' => $up,
                        'untypedReturn' => ($s->returnType === null && !in_array(strtolower($name), ['__construct', '__destruct', '__clone'], true)) ? 1 : 0];
                } elseif ($s instanceof Node\Stmt\Property) {
                    foreach ($s->props as $pp) {
                        $doc = $s->getDocComment();
                        $props[] = ['class' => $n->name->toString(), 'lcclass' => $lc, 'name' => $pp->name->toString(),
                            'lc' => strtolower($pp->name->toString()), 'file' => $rel, 'line' => $pp->getStartLine(),
                            'start' => $doc ? $doc->getStartLine() : $s->getStartLine(), 'end' => $s->getEndLine(),
                            'vis' => $s->isPrivate() ? 'private' : ($s->isProtected() ? 'protected' : 'public'),
                            'static' => $s->isStatic(), 'untyped' => $s->type === null ? 1 : 0, 'shared' => count($s->props) > 1,
                            'ckind' => $kind];
                    }
                }
            }
        }
        if ($n instanceof Node\Stmt\Function_) $funcs[] = ['name' => $n->name->toString(), 'file' => $rel, 'start' => $n->getStartLine(), 'end' => $n->getEndLine()];
        foreach ($n->getSubNodeNames() as $s) $walk($n->$s);
    };
    $walk($ast);
}
fwrite(STDERR, count($classes) . " classes, " . count($methods) . " methods, " . count($props) . " properties\n");

/* ---------- classmap ---------- */
$map = [];
if (preg_match_all("#'([a-z0-9_\\\\]+)' => '([^']+)'#", file_get_contents("$repo/source/autoload.php"), $m, PREG_SET_ORDER))
    foreach ($m as [, $c, $f]) $map[$c] = 'source' . $f;
$mappedFiles = array_flip(array_values($map));

/* ---------- hierarchy helpers ---------- */
$ancestors = function (string $lc) use (&$classes): array { // own ancestors incl. interfaces (lc), and builtin ones
    $own = []; $builtin = []; $todo = [$lc]; $seen = [];
    while ($todo) {
        $c = array_pop($todo);
        if (isset($seen[$c])) continue;
        $seen[$c] = true;
        if (!isset($classes[$c])) { $builtin[] = $c; continue; }
        if ($c !== $lc) $own[] = $c;
        if ($classes[$c]['parent']) $todo[] = $classes[$c]['parent'];
        foreach ($classes[$c]['ifaces'] as $i) $todo[] = $i;
    }
    return [$own, $builtin];
};
$declByName = []; // lc method name => list of indexes
foreach ($methods as $i => $mm) $declByName[$mm['lc']][] = $i;
$declClassesByName = [];
foreach ($methods as $i => $mm) $declClassesByName[$mm['lc']][$mm['lcclass']] = $i;
$propDeclCount = [];
foreach ($props as $p) $propDeclCount[$p['lc']] = ($propDeclCount[$p['lc']] ?? 0) + 1;
$classDeclCount = [];
foreach ($classFiles as $c => $fs) $classDeclCount[$c] = count($fs);
$funcDeclCount = [];
foreach ($funcs as $f) $funcDeclCount[strtolower($f['name'])] = ($funcDeclCount[strtolower($f['name'])] ?? 0) + 1;

/** Reference counts of a name by category, its own declarations taken out of 'php'. */
$refs = function (string $lc) use (&$words, &$declByName, &$propDeclCount, &$classDeclCount, &$funcDeclCount): array {
    $r = $words[$lc] ?? [];
    $decl = count($declByName[$lc] ?? []) + ($propDeclCount[$lc] ?? 0) + ($classDeclCount[$lc] ?? 0) + ($funcDeclCount[$lc] ?? 0);
    $r['php'] = ($r['php'] ?? 0) - $decl;
    if ($r['php'] <= 0) unset($r['php']);
    return $r;
};
$liveCats = ['php', 'phpstr', 'ts', 'legacyjs', 'data', 'sql', 'testtool'];
$hasLiveRef = fn(array $r) => (bool)array_intersect_key($r, array_flip($liveCats));
// properties: serialized JSON (catalogues, recorded games) only echoes the object, it is no reader
$propLiveCats = ['php', 'phpstr', 'ts', 'legacyjs', 'sql', 'testtool'];
$noteOf = function (array $r): string {
    $o = [];
    if (isset($r['comment']) || isset($r['doc'])) $o[] = 'mentioned in comments/docs (' . (($r['comment'] ?? 0) + ($r['doc'] ?? 0)) . ')';
    if (isset($r['tool'])) $o[] = "named in tools/ ({$r['tool']}; typing tool lists, not callers)";
    if (isset($r['data'])) $o[] = "appears in JSON data ({$r['data']}; serialized output)";
    return $o ? '; ' . implode('; ', $o) : '';
};
$fmtRefs = function (array $r): string {
    $o = [];
    foreach ($r as $c => $n) $o[] = "$c $n";
    return $o ? implode(', ', $o) : 'none';
};

/* ---------- Tier 1: dead files ---------- */
$items = ['1' => [], '2' => [], '3' => []];
$deadFile = [];
$untypedOfRange = function (string $file, int $a, int $b) use (&$methods, &$props): array {
    $u = ['params' => 0, 'returns' => 0, 'props' => 0];
    foreach ($methods as $mm) if ($mm['file'] === $file && $mm['line'] >= $a && $mm['line'] <= $b) { $u['params'] += $mm['untypedParams']; $u['returns'] += $mm['untypedReturn']; }
    foreach ($props as $p) if ($p['file'] === $file && $p['line'] >= $a && $p['line'] <= $b) $u['props'] += $p['untyped'];
    return $u;
};
foreach ($srcPhp as $rel) {
    if (isset($mappedFiles[$rel]) || $rel === 'source/autoload.php') continue;
    if (!str_starts_with($rel, 'source/server/')) continue; // source/public/*.php are entry points (judged below)
    $base = strtolower(basename($rel));
    $stem = strtolower(basename($rel, '.php'));
    // included anywhere? (basename as a word sequence in any non-doc file)
    $inc = [];
    foreach ($phpFiles as $o) if ($o !== $rel && stripos(file_get_contents("$repo/$o"), $base) !== false) $inc[] = $o;
    foreach ($textFiles as $o => $k) if ($k !== 'doc' && stripos((string)@file_get_contents("$repo/$o"), $base) !== false) $inc[] = $o;
    $declared = [];
    foreach ($classFiles as $c => $fs) if (in_array($rel, $fs, true)) $declared[] = $c;
    $dupOf = [];
    foreach ($declared as $c) if (isset($map[$c]) && $map[$c] !== $rel) $dupOf[] = $classes[$c]['name'] . ' (map loads ' . $map[$c] . ')';
    $lines = substr_count(file_get_contents("$repo/$rel"), "\n") + 1;
    $why = $dupOf ? 'duplicate class file: ' . implode('; ', $dupOf) : ($declared ? 'declares ' . implode(', ', $declared) . ', not in the classmap' : 'no class, not in the classmap');
    $incNonSelf = array_values(array_filter($inc, fn($o) => !str_contains($o, 'autoload.sh')));
    if ($incNonSelf) {
        if (!$declared) continue; // included plain file: alive
        $items['3'][] = ['kind' => 'file', 'where' => "$rel:1", 'lines' => $lines, 'u' => $untypedOfRange($rel, 1, PHP_INT_MAX),
            'evidence' => "$why; its name appears in " . implode(', ', array_slice($incNonSelf, 0, 3)) . ' (check whether that is a load)'];
        continue;
    }
    $deadFile[$rel] = true;
    $items['1'][] = ['kind' => 'file', 'where' => "$rel:1", 'lines' => $lines, 'u' => $untypedOfRange($rel, 1, PHP_INT_MAX),
        'evidence' => "$why; file name included/required nowhere (PHP, config, scripts)"];
}
// misnamed files the map does load (informational, not dead)
$misnamed = [];
foreach ($classFiles as $c => $fs) foreach ($fs as $f) {
    if (!str_contains($f, '/ships/')) continue;
    $fileStems = strtolower(basename($f, '.php'));
    $all = array_keys(array_filter($classFiles, fn($x) => in_array($f, $x, true)));
    if (count($all) === 1 && $fileStems !== $c && ($map[$c] ?? null) === $f) $misnamed[] = "$f declares {$classes[$c]['name']} (loaded by the map; misnamed, alive)";
}

/* ---------- entry points (source/public/*.php) ---------- */
foreach ($srcPhp as $rel) {
    if (!preg_match('#^source/public/[^/]+\.php$#', $rel)) continue;
    $base = basename($rel);
    $stem = strtolower(basename($rel, '.php'));
    $hits = 0; $where = [];
    foreach ($phpFiles as $o) if ($o !== $rel && stripos(file_get_contents("$repo/$o"), $base) !== false) { $hits++; $where[] = $o; }
    foreach ($textFiles as $o => $k) if ($k !== 'doc' && stripos((string)@file_get_contents("$repo/$o"), $base) !== false) { $hits++; $where[] = $o; }
    if ($hits === 0) {
        $lines = substr_count(file_get_contents("$repo/$rel"), "\n") + 1;
        $items['3'][] = ['kind' => 'endpoint', 'where' => "$rel:1", 'lines' => $lines, 'u' => $untypedOfRange($rel, 1, PHP_INT_MAX),
            'evidence' => "public page/endpoint whose file name appears in no PHP, TS, JS, HTML or config file (a bookmark or an external link could still open it)"];
    }
}

/* ---------- methods ---------- */
$builtinHas = function (array $builtins, string $name): ?string {
    foreach ($builtins as $b) if ((class_exists($b) || interface_exists($b)) && method_exists($b, $name)) return $b;
    return null;
};
$methodRan = fn(array $mm) => isset($GLOBALS['ran'][strtolower($mm['class'] . '::' . $mm['name'])]);
$deadMethodRanges = []; // rel => list of [start, end] (tiers 1-2), for the "only from dead code" fixpoint
$cand = [];             // method index => reason (no runtime, no live ref) waiting on the tier decision
$traps = ['code' => [], 'magic' => [], 'builtin' => [], 'runtime' => [], 'strings' => [], 'ts' => [], 'legacyjs' => [], 'testtool' => [], 'data' => [], 'family-alive' => []];
$familyDead = []; // lc name => bool, every declaration without runtime hit and no live reference
foreach ($declByName as $lc => $idxs) {
    $r = $refs($lc);
    $anyRan = false;
    foreach ($idxs as $i) if ($methodRan($methods[$i])) $anyRan = true;
    $familyDead[$lc] = !$anyRan && !$hasLiveRef($r);
}
foreach ($methods as $i => $mm) {
    if (isset($deadFile[$mm['file']])) continue;
    $lc = $mm['lc'];
    if (str_starts_with($lc, '__')) { $traps['magic'][] = $i; continue; }
    if ($methodRan($mm)) continue;
    [$ownAnc, $builtinAnc] = $ancestors($mm['lcclass']);
    if ($b = $builtinHas($builtinAnc, $mm['name'])) { $traps['builtin'][] = [$i, $b]; continue; }
    $r = $refs($lc);
    $over = []; $under = [];
    foreach ($ownAnc as $a) if (isset($declClassesByName[$lc][$a])) $over[] = $classes[$a]['name'];
    foreach ($declClassesByName[$lc] as $c => $j) {
        if ($c === $mm['lcclass']) continue;
        [$a2] = $ancestors($c);
        if (in_array($mm['lcclass'], $a2, true)) $under[] = $classes[$c]['name'];
    }
    $u = ['params' => $mm['untypedParams'], 'returns' => $mm['untypedReturn'], 'props' => 0];
    $lines = $mm['end'] - $mm['start'] + 1;
    $loc = "{$mm['file']}:{$mm['line']}";
    $label = "{$mm['class']}::{$mm['name']}()";
    $docNote = $noteOf($r);
    if (!$hasLiveRef($r)) {
        $sameName = count($declByName[$lc]);
        if ($mm['vis'] === 'private') {
            $items['1'][] = ['kind' => 'private method', 'what' => $label, 'where' => $loc, 'lines' => $lines, 'u' => $u,
                'evidence' => "private, no runtime hit, name referenced nowhere$docNote"];
        } elseif (!$over && !$under) {
            $items['2'][] = ['kind' => $mm['abstract'] ? 'abstract/interface method' : 'method', 'what' => $label, 'where' => $loc, 'lines' => $lines, 'u' => $u,
                'evidence' => "{$mm['vis']}, no runtime hit, name referenced nowhere (PHP code/strings, TS client, legacy JS, tests, SQL, JSON/config); overrides nothing, not overridden" . ($sameName > 1 ? "; $sameName unrelated classes declare the name, none ran" : '') . $docNote];
        } else {
            $items['2'][] = ['kind' => 'method (dead family)', 'what' => $label, 'where' => $loc, 'lines' => $lines, 'u' => $u,
                'evidence' => "{$mm['vis']}, no runtime hit; the name is called nowhere, so no declaration of it can run (" . ($over ? 'overrides ' . implode(', ', array_slice($over, 0, 2)) : 'overridden by ' . implode(', ', array_slice($under, 0, 3))) . "; every declaration of the name is dead)$docNote"];
        }
        $deadMethodRanges[$mm['file']][] = [$mm['start'], $mm['end']];
        continue;
    }
    $cand[$i] = $r;
}
// Tier 3: candidates whose only live references are in tests/tools, the client (same-named client methods),
// or inside dead methods (fixpoint).
$inDead = function (string $rel, int $line) use (&$deadMethodRanges): bool {
    foreach ($deadMethodRanges[$rel] ?? [] as [$a, $b]) if ($line >= $a && $line <= $b) return true;
    return false;
};
$t3done = [];
do {
    $changed = false;
    foreach ($cand as $i => $r) {
        if (isset($t3done[$i])) continue;
        $mm = $methods[$i];
        $lc = $mm['lc'];
        // every declaration of the name must be without runtime hit (else the callers are live callers of the family)
        $famRan = false;
        foreach ($declByName[$lc] as $j) if ($methodRan($methods[$j])) $famRan = true;
        if ($famRan) { continue; }
        $phpLive = 0; $phpDead = 0; $own = 0;
        foreach ($wordLoc[$lc] ?? [] as [$f, $l]) {
            // the declaration lines themselves
            $isDecl = false;
            foreach ($declByName[$lc] as $j) if ($methods[$j]['file'] === $f && $methods[$j]['line'] === $l) $isDecl = true;
            if ($isDecl) continue;
            if ($f === $mm['file'] && $l >= $mm['start'] && $l <= $mm['end']) { $own++; continue; } // recursion
            if ($inDead($f, $l)) $phpDead++; else $phpLive++;
        }
        if ($phpLive > 0 || isset($r['data'])) continue;
        $other = array_intersect_key($r, array_flip(['ts', 'legacyjs', 'testtool']));
        $why = [];
        if ($phpDead) $why[] = "called only from dead code ($phpDead site(s) inside tier 1-2 methods)";
        if (isset($other['testtool'])) $why[] = "referenced only by tests/tools ({$other['testtool']})";
        if (isset($other['ts'])) $why[] = "name appears in the TS client ({$other['ts']}; a same-named client member, the client cannot call PHP methods)";
        if (isset($other['legacyjs'])) $why[] = "name appears in the legacy JS client ({$other['legacyjs']})";
        if (!$why && $own) $why[] = 'only calls itself';
        if (!$why) continue;
        $items['3'][] = ['kind' => 'method', 'what' => "{$mm['class']}::{$mm['name']}()", 'where' => "{$mm['file']}:{$mm['line']}",
            'lines' => $mm['end'] - $mm['start'] + 1, 'u' => ['params' => $mm['untypedParams'], 'returns' => $mm['untypedReturn'], 'props' => 0],
            'evidence' => "{$mm['vis']}, no runtime hit (nor any same-named declaration); " . implode('; ', $why) . $noteOf($r)];
        foreach ($other as $c => $n) $traps[$c][] = $i;
        if ($phpDead) { $deadMethodRanges[$mm['file']][] = [$mm['start'], $mm['end']]; $changed = true; }
        $t3done[$i] = true;
    }
} while ($changed);
foreach ($cand as $i => $r) if (!isset($t3done[$i])) {
    if (isset($r['php'])) $traps['code'][] = $i; // kept by a PHP code reference
    elseif (isset($r['phpstr'])) $traps['strings'][] = $i; // kept only by a string (callback, method_exists, registry)
    elseif (isset($r['data'])) $traps['data'][] = $i;
}

/* ---------- properties ---------- */
foreach ($props as $p) {
    if (isset($deadFile[$p['file']])) continue;
    $r = $refs($p['lc']);
    $pl = array_intersect_key($r, array_flip($propLiveCats));
    if ($pl && array_keys($pl) !== ['legacyjs']) continue;
    // any runtime write/read evidence of the property?
    $loc = "{$p['file']}:{$p['line']}";
    $lines = $p['shared'] ? 1 : $p['end'] - $p['start'] + 1;
    $docNote = $noteOf($r);
    $tier = $pl ? '3' : ($p['vis'] === 'private' ? '1' : '2');
    $items[$tier][] = ['kind' => "{$p['vis']} property", 'what' => "{$p['class']}::\${$p['name']}", 'where' => $loc, 'lines' => $lines,
        'u' => ['params' => 0, 'returns' => 0, 'props' => $p['untyped']],
        'evidence' => ($pl ? "read only by the retired legacy JS client ({$pl['legacyjs']}); " : '') . "no PHP read/write or string anywhere, not in the TS client (which would read it from the JSON), tests or SQL$docNote"];
}

/* ---------- Tier 1: commented-out code ---------- */
$codey = function (array $ast): bool {
    $ok = false;
    $walk = function ($n) use (&$walk, &$ok) {
        if ($ok) return;
        if (is_array($n)) { foreach ($n as $x) $walk($x); return; }
        if (!$n instanceof Node) return;
        if ($n instanceof Node\Expr\Assign || $n instanceof Node\Expr\AssignOp || $n instanceof Node\Expr\MethodCall
            || $n instanceof Node\Expr\StaticCall || $n instanceof Node\Expr\New_ || $n instanceof Node\Expr\PropertyFetch
            || $n instanceof Node\Stmt\If_ || $n instanceof Node\Stmt\Foreach_ || $n instanceof Node\Stmt\For_
            || $n instanceof Node\Stmt\While_ || $n instanceof Node\Stmt\Switch_ || $n instanceof Node\Stmt\Echo_
            || $n instanceof Node\Stmt\ClassMethod || $n instanceof Node\Stmt\Function_ || $n instanceof Node\Stmt\Unset_
            || $n instanceof Node\Expr\PostInc || $n instanceof Node\Expr\PreInc || $n instanceof Node\Expr\PostDec
            || ($n instanceof Node\Stmt\Return_ && $n->expr !== null) || $n instanceof Node\Expr\ArrayDimFetch) { $ok = true; return; }
        if ($n instanceof Node\Expr\FuncCall) $GLOBALS['sawFuncCall'] = true;
        foreach ($n->getSubNodeNames() as $s) $walk($n->$s);
    };
    $walk($ast);
    return $ok;
};
$tryParse = function (string $code) use ($codey): bool {
    $code = trim($code);
    if ($code === '' || !preg_match('/[;{}]\s*$|\)\s*$/', $code)) return false;
    foreach (['', ';', "\n}", "\n}}"] as $suffix) {
        try { $ast = stParser()->parse("<?php\n" . $code . $suffix); } catch (Throwable $e) { continue; }
        $GLOBALS['sawFuncCall'] = false;
        if ($ast && $codey($ast)) return true;
        // a bare function call counts only when written as code: name( with no space, ending in ';'
        if ($ast && $GLOBALS['sawFuncCall'] && preg_match('/[A-Za-z_]\w*\([^()]*(\([^()]*\)[^()]*)*\)\s*;\s*$/', $code) && !preg_match('/[A-Za-z_]\w* \(/', $code)) return true;
    }
    return false;
};
$commentBlocks = 0; $commentLines = 0;
$inAnyDead = function (string $rel, int $line) use (&$deadMethodRanges, &$deadFile): bool {
    if (isset($deadFile[$rel])) return true;
    foreach ($deadMethodRanges[$rel] ?? [] as [$a, $b]) if ($line >= $a && $line <= $b) return true;
    return false;
};
foreach ($commentToks as $rel => $toks) {
    // runs of // lines on consecutive lines, and /* */ blocks
    $runs = [];
    $cur = null;
    foreach ($toks as $t) {
        if (str_starts_with($t->text, '/*')) {
            if ($cur) { $runs[] = $cur; $cur = null; }
            $body = preg_replace(['#^/\*+#', '#\*+/$#'], '', $t->text);
            $body = preg_replace('/^\s*\*(?!\/)/m', '', $body);
            $runs[] = ['start' => $t->line, 'end' => $t->line + substr_count($t->text, "\n"), 'lines' => explode("\n", $body), 'block' => true];
            continue;
        }
        if (!str_starts_with($t->text, '//') && !str_starts_with($t->text, '#')) continue;
        $text = preg_replace('#^(//+|\#)#', '', rtrim($t->text, "\r\n"));
        if ($cur && $t->line === $cur['end'] + 1) { $cur['end'] = $t->line; $cur['lines'][] = $text; }
        else { if ($cur) $runs[] = $cur; $cur = ['start' => $t->line, 'end' => $t->line, 'lines' => [$text], 'block' => false]; }
    }
    if ($cur) $runs[] = $cur;
    foreach ($runs as $run) {
        // split a run into maximal sub-runs that parse as code (greedy from each start)
        $n = count($run['lines']);
        $k = 0;
        while ($k < $n) {
            $best = -1;
            if (trim($run['lines'][$k]) !== '' && !preg_match('/^\s*(@|TODO|FIXME|NOTE|XXX)/i', $run['lines'][$k])) {
                for ($e = $n - 1; $e >= $k; $e--) {
                    if ($e - $k > 80) continue;
                    if ($tryParse(implode("\n", array_slice($run['lines'], $k, $e - $k + 1)))) { $best = $e; break; }
                }
            }
            if ($best < 0) { $k++; continue; }
            $from = $run['start'] + $k; $to = $run['start'] + $best;
            if ($run['block']) { $from = $run['start']; $to = $run['end']; } // a /* */ block goes whole only if all of it parsed
            $whole = !$run['block'] || ($k === 0 && $best === $n - 1) || trim(implode('', array_slice($run['lines'], 0, $k))) === '' && trim(implode('', array_slice($run['lines'], $best + 1))) === '';
            if ($run['block'] && !$whole) { $from = $run['start'] + $k; $to = $run['start'] + $best; }
            if (!$inAnyDead($rel, $from)) {
                $snippet = trim(preg_replace('/\s+/', ' ', implode(' ', array_slice($run['lines'], $k, min(2, $best - $k + 1)))));
                $items['1'][] = ['kind' => 'commented-out code' . ($run['block'] ? ' (/* */)' : ''), 'what' => mb_strimwidth($snippet, 0, 70, '...'),
                    'where' => "$rel:$from", 'lines' => $to - $from + 1, 'u' => ['params' => 0, 'returns' => 0, 'props' => 0],
                    'evidence' => ($run['block'] && !$whole ? 'part of a /* */ comment that also holds prose; ' : '') . 'parses as PHP (assignment/call/control flow), not a doc comment'];
                $commentBlocks++; $commentLines += $to - $from + 1;
            }
            $k = $best + 1;
        }
    }
}

/* ---------- report ---------- */
$tierName = ['1' => 'Tier 1: delete safely', '2' => 'Tier 2: high confidence', '3' => 'Tier 3: probably dead, needs the user\'s eye'];
$md = "# Dead code scan\n\nGenerated by tools/dead-code/scan.php (re-run: see tools/dead-code/README.md). Report only; nothing was deleted.\n"
    . "Runtime evidence: " . implode(', ', $typeFiles) . " (" . count($ran) . " functions ran). The touch test is not evidence.\n\n";
$md .= "| tier | items | lines | untyped params | untyped returns | untyped props |\n|---|---|---|---|---|---|\n";
$json = [];
foreach ($items as $t => $list) {
    usort($list, fn($a, $b) => $b['lines'] <=> $a['lines'] ?: strcmp($a['where'], $b['where']));
    $items[$t] = $list;
    $s = ['n' => count($list), 'lines' => 0, 'params' => 0, 'returns' => 0, 'props' => 0];
    foreach ($list as $x) { $s['lines'] += $x['lines']; $s['params'] += $x['u']['params']; $s['returns'] += $x['u']['returns']; $s['props'] += $x['u']['props']; }
    $md .= "| $t | {$s['n']} | {$s['lines']} | {$s['params']} | {$s['returns']} | {$s['props']} |\n";
    $json[$t] = ['summary' => $s, 'items' => $list];
}
$md .= "\nUntyped counts are over every file (the faction ship directories included); scripts/untyped-count.php leaves those out.\n";
foreach ($items as $t => $list) {
    $byKind = [];
    foreach ($list as $x) { $byKind[$x['kind']][0] = ($byKind[$x['kind']][0] ?? 0) + 1; $byKind[$x['kind']][1] = ($byKind[$x['kind']][1] ?? 0) + $x['lines']; }
    $md .= "\n## {$tierName[$t]}\n\n";
    foreach ($byKind as $k => [$n, $l]) $md .= "- $k: $n items, $l lines\n";
    $md .= "\n| lines | kind | what | where | evidence |\n|---|---|---|---|---|\n";
    foreach ($list as $x) $md .= "| {$x['lines']} | {$x['kind']} | " . str_replace('|', '\\|', $x['what'] ?? '') . " | {$x['where']} | " . str_replace('|', '\\|', $x['evidence']) . " |\n";
}
$md .= "\n## Traps that kept code alive (no runtime hit, but...)\n\n";
$show = function (array $idx, int $n) use (&$methods) {
    $o = [];
    foreach (array_slice($idx, 0, $n) as $i) { $i = is_array($i) ? $i : [$i]; $mm = $methods[$i[0]]; $o[] = "{$mm['class']}::{$mm['name']}" . (isset($i[1]) ? " ({$i[1]})" : '') . " {$mm['file']}:{$mm['line']}"; }
    return $o ? "\n  - " . implode("\n  - ", $o) : '';
};
$md .= "- magic methods (skipped whole): " . count($traps['magic']) . "\n";
$md .= "- a builtin parent/interface declares the method (PHP calls it): " . count($traps['builtin']) . $show($traps['builtin'], 8) . "\n";
$md .= "- the name is called/named in live PHP code (polymorphic calls on a receiver that may be this class, or a same-named method elsewhere; not proven either way): " . count($traps['code']) . "\n";
$md .= "- the name appears in live PHP only inside a string (callbacks, method_exists, call_user_func, registries, \$obj->\$name()): " . count($traps['strings']) . $show($traps['strings'], 15) . "\n";
$md .= "- the name appears in data files (JSON/SQL/HTML/config): " . count($traps['data']) . $show($traps['data'], 8) . "\n";
$md .= "\n## Misnamed ship files (alive: the classmap loads them)\n\n" . ($misnamed ? '- ' . implode("\n- ", $misnamed) : 'none') . "\n";
@mkdir($outDir, 0777, true);
file_put_contents("$outDir/DEAD_CODE.md", $md);
file_put_contents("$outDir/dead-code.json", json_encode($json, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
foreach ($json as $t => $x) fwrite(STDERR, "tier $t: {$x['summary']['n']} items, {$x['summary']['lines']} lines\n");

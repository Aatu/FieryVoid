<?php
/**
 * SHIP_VARIANTS_PLAN.md step 1: which line of which ship file adds which system id.
 *
 *   php scripts/shipids/recordCallSites.php --out=/tmp/sites.json
 *
 * Builds every ship class with BaseShip::$systemLog on, so each addSystem() call records the id it gave
 * and the first caller outside ShipClasses.php (the ship file's line). Every call site is then either
 * SAFE - one add call on the line, one id, the same in every class that runs it - and goes into "edits"
 * for insertIds.php, or FLAGGED for a hand fix:
 *   loop       the line gave more than one id in one class
 *   shared     the line gave different ids in different classes (a constructor reached through inheritance)
 *   multi      more than one add call on the line
 *   indirect   the line has no add call of its own (a helper or parent constructor added the system)
 *   unrun      an add call in a loadable ship file that no class ran (conditional code, or a class that does not build)
 *   deadfile   an add call in a file the autoloader never loads (its class name is mapped to another file);
 *              left as it is
 * Calls that already name their id are only checked (the id must match), not edited. The automatic
 * Ramming Attack of the first primary Structure is recognised and left out: it takes the Structure's
 * id - 1 by itself.
 */

require_once dirname(__DIR__, 2) . '/source/autoload.php';
require_once __DIR__ . '/shipClassList.php';

$out = null;
foreach (array_slice($argv, 1) as $arg) {
    if (preg_match('/^--out=(.*)$/', $arg, $m)) $out = $m[1];
}
if ($out === null) { fwrite(STDERR, "--out=FILE\n"); exit(2); }

$ROOT = dirname(__DIR__, 2) . '/';
$SHIPS_DIR = $ROOT . 'source/server/model/ships/';
const ADD_CALL = '/\$this->add\w*System\s*\(/';

$sites = array();     // "file:line" => array(class => ids[])
$explicit = array();  // "file:line" => true when the call named its id
$buildErrors = array();

foreach (shipClassList() as $className => $classFile) {
    {
        BaseShip::$systemLog = array();
        ob_start();
        try {
            new $className(0, 0, '', 0, 0, false, false, array());
        } catch (\Throwable $e) {
            $buildErrors[$className] = $e->getMessage();
        }
        ob_end_clean();
        $log = BaseShip::$systemLog;
        BaseShip::$systemLog = null;
        foreach ($log as $n => $entry) {
            list($shipClass, $id, $sysClass, $loc, $named, $path, $line) = $entry;
            //the automatic Ramming Attack: logged from the same line as the Structure that follows it
            $next = $log[$n + 1] ?? null;
            if ($sysClass === 'RammingAttack' && $loc === 0 && $next !== null && $next[3] === 0
                && is_a($next[2], 'Structure', true) && $next[1] === $id + 1 && $next[5] === $path && $next[6] === $line) continue;
            $rel = substr($path, 0, strlen($ROOT)) === $ROOT ? substr($path, strlen($ROOT)) : $path;
            $key = $rel . ':' . $line;
            $sites[$key][$shipClass][] = $id;
            if ($named) $explicit[$key] = true;
        }
    }
}

$edits = array();
$flagged = array();
$fileLines = array();
$lineOf = function ($rel, $line) use ($ROOT, &$fileLines) {
    if (!isset($fileLines[$rel])) $fileLines[$rel] = file($ROOT . $rel);
    return $fileLines[$rel][$line - 1] ?? '';
};
$mismatches = array();
foreach ($sites as $key => $byClass) {
    list($rel, $line) = explode(':', $key);
    $text = $lineOf($rel, (int)$line);
    $calls = preg_match_all(ADD_CALL, $text);
    $idSets = array_unique(array_map('json_encode', $byClass));
    $why = null;
    if ($calls === 0) $why = 'indirect';
    elseif ($calls > 1) $why = 'multi';
    else {
        foreach ($byClass as $ids) if (count($ids) > 1) { $why = 'loop'; break; }
        if ($why === null && count($idSets) > 1) $why = 'shared';
    }
    $ids = reset($byClass);
    if ($why === null && isset($explicit[$key])) {
        //already named: the named id must be the one it got (it did, or addSystem would have thrown)
        continue;
    }
    if ($why !== null) {
        $flagged[] = array('site' => $key, 'why' => $why, 'text' => trim($text), 'classes' => $byClass);
        continue;
    }
    $edits[] = array('file' => $rel, 'line' => (int)$line, 'id' => $ids[0], 'text' => $text, 'hash' => null);
}

//add calls in ship files that no class ran
$ran = array();
$loadable = array_flip(shipClassList()); //files the autoloader loads a ship class from
foreach (array_keys($sites) as $key) $ran[$key] = true;
foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($SHIPS_DIR, FilesystemIterator::SKIP_DOTS)) as $f) {
    if (substr($f->getFilename(), -4) !== '.php') continue;
    $rel = substr($f->getPathname(), strlen($ROOT));
    if ($rel === 'source/server/model/ships/ShipClasses.php') continue;
    $className = substr($f->getFilename(), 0, -4);
    ob_start();
    $isFlight = class_exists($className) && is_subclass_of($className, 'FighterFlight'); //out of scope
    ob_end_clean();
    if ($isFlight) continue;
    $source = file_get_contents($f->getPathname());
    $lines = explode("\n", codeOnly($source));
    $textLines = explode("\n", $source);
    foreach ($lines as $i => $code) {
        if (!preg_match(ADD_CALL, $code)) continue;
        if (!isset($ran[$rel . ':' . ($i + 1)])) $flagged[] = array('site' => $rel . ':' . ($i + 1), 'why' => isset($loadable[$rel]) ? 'unrun' : 'deadfile', 'text' => trim($textLines[$i]), 'classes' => array());
    }
}

/** The source with every comment blanked out (line breaks kept, so line numbers stay). */
function codeOnly($source) {
    $out = '';
    foreach (token_get_all($source) as $t) {
        if (is_array($t) && ($t[0] === T_COMMENT || $t[0] === T_DOC_COMMENT)) $out .= preg_replace('/[^\n]/', ' ', $t[1]);
        else $out .= is_array($t) ? $t[1] : $t;
    }
    return $out;
}

$fileHashes = array();
foreach ($edits as $e) $fileHashes[$e['file']] = md5_file($ROOT . $e['file']);
usort($flagged, function ($a, $b) { return strcmp($a['why'] . $a['site'], $b['why'] . $b['site']); });
file_put_contents($out, json_encode(array('fileHashes' => $fileHashes, 'edits' => $edits, 'flagged' => $flagged,
    'buildErrors' => $buildErrors), JSON_PRETTY_PRINT));

$counts = array();
foreach ($flagged as $f) $counts[$f['why']] = ($counts[$f['why']] ?? 0) + 1;
echo count($edits) . " safe edits in " . count($fileHashes) . " files; flagged: " . json_encode($counts)
    . "; build errors: " . count($buildErrors) . " -> $out\n";

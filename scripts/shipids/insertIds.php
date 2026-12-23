<?php
/**
 * SHIP_VARIANTS_PLAN.md step 1: writes the recorded ids into the ship files.
 *
 *   php scripts/shipids/insertIds.php --sites=/tmp/sites.json [--dry-run]
 *
 * Reads recordCallSites.php's output:
 *   - every SAFE site: `$this->addFrontSystem(new X(...))` -> `$this->addFrontSystem(7, new X(...))`
 *     (the id goes in after the first add call's bracket; the rest of the line is kept as it is);
 *   - every LOOP site whose ids run on without a gap, F..L, in one class: the call takes `$systemId++`
 *     and `$systemId = F; ...` goes in just before the nearest `for (` above it, with the same indentation.
 * A file whose contents changed since the recording is refused (hash check), and so is a loop site
 * that does not fit that pattern: those are left for a hand fix and listed.
 */

$opts = array('sites' => null, 'dry-run' => false);
foreach (array_slice($argv, 1) as $arg) {
    if (preg_match('/^--sites=(.*)$/', $arg, $m)) $opts['sites'] = $m[1];
    elseif ($arg === '--dry-run') $opts['dry-run'] = true;
    else { fwrite(STDERR, "unknown argument $arg\n"); exit(2); }
}
if ($opts['sites'] === null) { fwrite(STDERR, "--sites=FILE\n"); exit(2); }

$ROOT = dirname(__DIR__, 2) . '/';
$data = json_decode(file_get_contents($opts['sites']), true);
const ADD_CALL = '/(\$this->add\w*System\s*\()/';

$byFile = array(); // file => [ [line, kind, payload] ]
foreach ($data['edits'] as $e) $byFile[$e['file']][] = array($e['line'], 'id', $e['id']);
$refused = array();
foreach ($data['flagged'] as $f) {
    if ($f['why'] !== 'loop') continue;
    list($file, $line) = explode(':', $f['site']);
    if (count($f['classes']) !== 1) { $refused[] = $f['site'] . ' (loop run by several classes)'; continue; }
    $ids = reset($f['classes']);
    if ($ids !== range($ids[0], $ids[0] + count($ids) - 1)) { $refused[] = $f['site'] . ' (ids with gaps)'; continue; }
    $byFile[$file][] = array((int)$line, 'loop', array($ids[0], end($ids)));
}

$changedFiles = 0; $changedLines = 0;
foreach ($byFile as $file => $changes) {
    $path = $ROOT . $file;
    $source = file_get_contents($path);
    if (isset($data['fileHashes'][$file]) && md5($source) !== $data['fileHashes'][$file]) {
        $refused[] = "$file (changed since the recording)";
        continue;
    }
    $eol = strpos($source, "\r\n") !== false ? "\r\n" : "\n";
    $lines = explode("\n", $source); //"\r" stays on each line's end
    $inserts = array(); // index => line to insert before it
    $ok = true;
    foreach ($changes as list($line, $kind, $payload)) {
        $i = $line - 1;
        if ($kind === 'id') {
            $new = preg_replace(ADD_CALL, '${1}' . $payload . ', ', $lines[$i], 1, $count);
        } else {
            list($first, $last) = $payload;
            $new = preg_replace(ADD_CALL, '${1}$systemId++, ', $lines[$i], 1, $count);
            $for = null;
            for ($j = $i - 1; $j >= 0 && $j >= $i - 200; $j--) {
                if (preg_match('/^(\s*)for\s*\(/', $lines[$j], $m)) { $for = $j; break; }
            }
            if ($for === null) { $refused[] = "$file:$line (no for loop above)"; $ok = false; break; }
            $inserts[$for] = $m[1] . "\$systemId = $first; //the systems this loop adds take ids $first..$last, in order"
                . (substr($lines[$j], -1) === "\r" ? "\r" : '');
        }
        if ($count !== 1) { $refused[] = "$file:$line (no add call)"; $ok = false; break; }
        $lines[$i] = $new;
        $changedLines++;
    }
    if (!$ok) continue;
    krsort($inserts);
    foreach ($inserts as $at => $text) array_splice($lines, $at, 0, array($text));
    if (!$opts['dry-run']) file_put_contents($path, implode("\n", $lines));
    $changedFiles++;
}

echo ($opts['dry-run'] ? '[dry run] ' : '') . "$changedLines lines in $changedFiles files"
    . (count($refused) ? "; refused:\n  " . implode("\n  ", $refused) : '') . "\n";
exit(count($refused) ? 1 : 0);

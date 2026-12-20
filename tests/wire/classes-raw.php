<?php
/**
 * Every ship class of one faction dir through the gamedata.php snapshot suite's two in-memory games ('fresh', seen
 * by the owner; 'damaged', seen by the opponent), printing {class: {fresh: text, damaged: text}} where each text is
 * the poll's raw JSON, encoded as Manager::getTacGamedataJSON encodes it.
 *   php -d memory_limit=-1 tests/wire/classes-raw.php <faction dir>
 *
 * The suite's helpers (gamedataBuild, gamedataDamageRows, GamedataTape ...) are loaded from
 * tests/server/snapshot/gamedata.php itself: its text up to its main section, so the two stay one code path.
 */
$suite = dirname(__DIR__) . '/server/snapshot/gamedata.php';
$src = file_get_contents($suite);
$cut = strpos($src, "\nif (\$worker) {");
if ($cut === false) { fwrite(STDERR, "gamedata.php changed: its main section was not found\n"); exit(2); }
$dirArg = $argv[1] ?? '';
$argv = [$suite]; // the suite's own argument parsing sees none
$code = substr($src, 5, $cut - 5); // drop "<?php"
$code = str_replace('__DIR__', var_export(dirname($suite), true), $code);
eval($code);

function wireRun($class, $variant)
{
    $damaged = $variant === 'damaged';
    [$damageRows, $critRows] = $damaged ? gamedataDamageRows($class) : [[], []];
    $answers = ['tac_damage' => $damageRows, 'tac_critical' => $critRows];
    snapshotSeed(crc32("$class:$variant"));
    [$gd, $db] = gamedataBuild($class, 1, 1, -1, $answers, $tape);
    $noteRows = [];
    foreach (GAMEDATA_NOTE_PHASES as $phase) {
        $gd->setPhase($phase);
        foreach ($gd->ships as $ship) $ship->generateIndividualNotes($gd, $db);
        foreach ($gd->ships as $ship) $ship->saveIndividualNotes($db);
    }
    foreach ($tape->takeWrites() as $w) {
        if (preg_match('/^\s*INSERT INTO tac_individual_notes/i', $w['sql'])) {
            $p = $w['params'];
            $noteRows[] = [2000 + count($noteRows), (int)$p[0], (int)$p[1], (int)$p[2], (int)$p[3], (int)$p[4], $p[5], $p[6], $p[7]];
        }
    }
    [$gd2] = gamedataBuild($class, $damaged ? 2 : 1, 2, 1, $answers + ['tac_individual_notes' => $noteRows], $tape2);
    $gd2->prepareForPlayer();
    $data = $gd2->stripForJson();
    return json_encode($data, JSON_NUMERIC_CHECK | JSON_PARTIAL_OUTPUT_ON_ERROR); // as Manager::getTacGamedataJSON
}

$res = [];
$files = glob("$shipRoot/$dirArg/*.php");
sort($files, SORT_STRING);
foreach ($files as $f) {
    $name = basename($f, '.php');
    if (!class_exists($name)) continue;
    ob_start();
    try {
        foreach (['fresh', 'damaged'] as $variant) {
            try {
                $res[$name][$variant] = wireRun($name, $variant);
            } catch (Throwable $e) {
                // the suite stores these as errors too; not wire data
            }
        }
    } finally {
        ob_end_clean();
    }
    gc_collect_cycles();
}
echo json_encode($res, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

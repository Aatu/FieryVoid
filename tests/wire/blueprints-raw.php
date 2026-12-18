<?php
/**
 * The lobby's blueprint files (static/json/<faction>.json, served by gamelobbyloader.php), made as
 * generateStaticShipFile.php makes them, but written to <outdir> instead of source/public/static/json.
 *   php -d memory_limit=-1 tests/wire/blueprints-raw.php <outdir>
 */
require_once dirname(__DIR__) . '/server/snapshot/bootstrap.php';
require_once SNAPSHOT_ROOT . '/source/server/lib/ShipCompactor.php';
$outDir = $argv[1];
if (!is_dir($outDir)) mkdir($outDir, 0777, true);

ob_start();
$byFaction = ShipLoader::getAllShipsStatic(null);
ob_end_clean();
foreach ($byFaction as $faction => $ships) {
    $compacted = [];
    foreach ($ships as $ship) {
        if ($ship instanceof BaseShip) $compacted[$ship->phpclass] = ShipCompactor::compactShipObject($ship);
    }
    // generateStaticShipFile.php: encodeCompactFactionData, then decoded (assoc) and encoded again
    $compactJson = json_encode($compacted, JSON_NUMERIC_CHECK | JSON_PARTIAL_OUTPUT_ON_ERROR | JSON_UNESCAPED_UNICODE);
    $payload = [$faction => json_decode($compactJson, true)];
    file_put_contents("$outDir/$faction.json", json_encode($payload, JSON_NUMERIC_CHECK | JSON_PARTIAL_OUTPUT_ON_ERROR | JSON_UNESCAPED_UNICODE));
    echo "$faction\n";
}

<?php
// TEMPORARY (2026-12-20): why the runner's ammo magazine output is a float. Remove after.
require __DIR__ . '/../../tests/server/snapshot/bootstrap.php';
$dump = function ($label, $m) {
    echo str_pad($label, 14), ' output=', var_export($m->output, true), ' outputMod=', var_export($m->outputMod, true),
        ' remaining=', var_export($m->remainingAmmo, true), ' capacity=', var_export($m->capacity, true),
        ' getOutput=', var_export($m->getOutput(), true), ' counts=', json_encode($m->ammoCountArray ?? null), PHP_EOL;
};
foreach (['oracleScoutAM', 'dewMineValor'] as $name) {
    echo "== $name\n";
    mt_srand(crc32($name)); Dice::$seeded = true;
    Enhancements::$offerChoiceLists = false; Enhancements::$offerSystemEnhancements = false;
    $ship = new $name(0, 0, "", 0, 0, false, false, array());
    $m = null; foreach ($ship->systems as $s) if ($s instanceof AmmoMagazine) { $m = $s; break; }
    $dump('constructed', $m);
    foreach ($ship->systems as $system) $system->beforeTurn($ship, 0, 0);
    $dump('beforeTurn', $m);
    Enhancements::setEnhancementOptions($ship);
    $dump('enhancements', $m);
    $ship->notesFill();
    $dump('notesFill', $m);
    echo 'ammo sizes: ', json_encode($m->ammoSizeArray ?? null), PHP_EOL;
}
echo 'min(20.0,20)=', var_export(min(20.0, 20), true), ' min(20,20.0)=', var_export(min(20, 20.0), true), PHP_EOL;
echo 'uname: ', php_uname(), PHP_EOL;

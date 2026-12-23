<?php
/**
 * SHIP_VARIANTS_PLAN.md step 5c: checks every ship variant's latest version against today's ship and
 * system classes, and records the result in ship_variant.broken (a broken variant is not offered in the
 * lobby; its owner sees the problems in the ship editor and saves a fixed version). Run after a deploy
 * that changes ship or system classes:
 *
 *   php scripts/shipvariants/checkShipVariants.php
 *   FV_DB_HOST=mariadb FV_DB_USER=root FV_DB_PASS=fieryvoid php scripts/shipvariants/checkShipVariants.php   (local Docker)
 *
 * The ship editor rechecks a player's own variants too, whenever it lists them.
 */
require_once dirname(__DIR__, 2) . '/source/autoload.php';
require_once dirname(__DIR__, 2) . '/source/server/varconfig.php'; //at file scope: Manager reads its globals
//the tests' overrides, for the local Docker setup (whose checkout's varconfig.php may name another server)
foreach (array('FV_DB_HOST' => 'database_host', 'FV_DB_NAME' => 'database_name', 'FV_DB_USER' => 'database_user', 'FV_DB_PASS' => 'database_password') as $env => $var) {
    if (getenv($env) !== false) $$var = getenv($env);
}

$db = Manager::getDbManagerForScripts();
$store = new ShipVariantStore($db);
$broken = 0; $all = 0;
foreach ($db->getAllShipVariants() as $variant) {
    $all++;
    $problems = $store->recheck($variant);
    if ($problems) {
        $broken++;
        echo "BROKEN {$variant['id']} \"{$variant['name']}\" ({$variant['base_class']}): " . implode('; ', $problems) . "\n";
    }
}
echo "$all variants checked, $broken broken\n";
exit($broken ? 1 : 0);

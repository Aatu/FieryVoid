<?php
/**
 * Ship variants in the database (SHIP_VARIANTS_PLAN.md step 4): saving versions (ShipVariantStore), and games
 * building their variant ships from the stored version - on load, and when a player posts orders. Runs
 * against the local database (db/shipVariants.sql applied), in the PHP container:
 *
 *     docker compose exec php php /usr/src/current/tests/server/shipVariantStore.php
 *
 * It makes its own players, variants and ship rows (game id 990001, never a real game) and deletes them
 * at the end, also after a failure. Exits 1 on a failure.
 */
$root = dirname(__DIR__, 2);
require_once $root . '/source/autoload.php';

$failed = 0;
function check($what, $ok, $detail = '') {
    global $failed;
    echo ($ok ? 'ok   ' : 'FAIL ') . $what . ($ok || $detail === '' ? '' : "  [$detail]") . "\n";
    if (!$ok) $failed++;
}
function refused($what, $fn, $needle) {
    try { $fn(); check("refused: $what", false, 'not refused'); }
    catch (ShipVariantException $e) { check("refused: $what", stripos($e->getMessage(), $needle) !== false, $e->getMessage()); }
}

$host = getenv('FV_DB_HOST') ?: 'mariadb'; $name = getenv('FV_DB_NAME') ?: 'B5CGM';
$user = getenv('FV_DB_USER') ?: 'root'; $pass = getenv('FV_DB_PASS') ?: 'fieryvoid';
$db = new DBManager($host, 3306, $name, $user, $pass);
$raw = mysqli_connect($host, $user, $pass, $name, 3306);
const GAME = 990001;

$players = array();
foreach (array('A', 'B', 'C') as $p) {
    mysqli_query($raw, "INSERT INTO player (username, password, accesslevel) VALUES ('variant_test_$p', '!', 1)");
    $players[$p] = mysqli_insert_id($raw);
}
function cleanup() {
    global $raw, $players;
    $ids = implode(',', $players);
    mysqli_query($raw, "DELETE FROM tac_ship WHERE tacgameid = " . GAME);
    mysqli_query($raw, "DELETE v FROM ship_variant_version v JOIN ship_variant s ON s.id = v.variant_id WHERE s.owner_id IN ($ids)");
    mysqli_query($raw, "DELETE FROM ship_variant WHERE owner_id IN ($ids)");
    mysqli_query($raw, "DELETE FROM player_permission WHERE player_id IN ($ids)");
    mysqli_query($raw, "DELETE FROM player WHERE id IN ($ids)");
}
register_shutdown_function('cleanup');
list($A, $B, $C) = array($players['A'], $players['B'], $players['C']);

$store = new ShipVariantStore($db);
$v1 = array('base' => 'Gkarith', 'change' => array(9 => array('args' => array(4, 12, 0, 5, 1))));

// ------------------------------------------------------------------ permission
check('no permission: may not make variants', !$store->canMakeVariants($A));
refused('create without the permission', function () use ($store, $A, $v1) { $store->create($A, 'Refit', $v1); }, 'may not make');
mysqli_query($raw, "INSERT INTO player_permission (player_id, permission, granted_by) VALUES ($A, 'make_variants', $A), ($B, 'make_variants', $B)");
check('with make_variants: may', $store->canMakeVariants($A));
mysqli_query($raw, "UPDATE player SET accesslevel = 5 WHERE id = $C");
check('an admin (accesslevel 5) may, without the permission', $store->canMakeVariants($C));

// ------------------------------------------------------------------ versions
$made = $store->create($A, "  G'Karith Refit ", $v1, 'first');
$variant = $db->getShipVariant($made['variant']);
check('create: a variant owned by its maker, base and name kept', $variant['owner_id'] === $A && $variant['base_class'] === 'Gkarith' && $variant['name'] === "G'Karith Refit");
check('create: version 1 is the latest', $variant['latest_version_id'] === $made['version']
    && $db->getShipVariantVersions(array($made['version']))[$made['version']]['version_no'] === 1);
check('saving the same definition adds no version', $store->save($A, $made['variant'], $v1) === $made['version']
    && count($db->getShipVariantDefinitions($made['variant'])) === 1);
$v2 = $v1; $v2['ship'] = array('forwardDefense' => 14);
$second = $store->save($A, $made['variant'], $v2, 'tougher front');
check('a changed definition is version 2, now the latest', $second !== $made['version'] && $db->getShipVariant($made['variant'])['latest_version_id'] === $second
    && $db->getShipVariantVersions(array($second))[$second]['version_no'] === 2);
check('version 1 is unchanged', $db->getShipVariantVersions(array($made['version']))[$made['version']]['definition'] == $v1);
refused('another player saves it', function () use ($store, $B, $made, $v2) { $store->save($B, $made['variant'], $v2); }, 'only its owner');
refused('a version on another base class', function () use ($store, $A, $made) { $store->save($A, $made['variant'], array('base' => 'Bintak')); }, 'must be based on Gkarith');
refused('an invalid definition (every problem listed)', function () use ($store, $A, $made) {
    $store->save($A, $made['variant'], array('base' => 'Gkarith', 'remove' => array(23), 'change' => array(99 => array('args' => array(1)))));
}, 'locked');
refused('an empty name', function () use ($store, $A, $v1) { $store->create($A, '  ', $v1); }, 'needs a name');
refused('a definition over 64 KB', function () use ($store, $A, $made) {
    $big = array('base' => 'Gkarith', 'ship' => array('shipClass' => 'x'));
    $big['add'] = array();
    for ($i = 500; $i < 1000; $i++) $big['add'][] = array('id' => $i, 'class' => 'LightPulse', 'args' => array(2, 4, 2, 270, 90, str_repeat('x', 150)), 'location' => 1);
    $store->save($A, $made['variant'], $big);
}, 'larger than');

$withAdd = $v2; $withAdd['add'] = array(array('id' => 500, 'class' => 'LightPulse', 'args' => array(2, 4, 2, 270, 90), 'location' => 1));
$store->save($A, $made['variant'], $withAdd);
$store->save($A, $made['variant'], $v2); //500 dropped: retired
refused('re-adding an id an earlier version added and dropped', function () use ($store, $A, $made, $withAdd) { $store->save($A, $made['variant'], $withAdd); }, 'take a new id');
$other = $withAdd; $other['add'][0]['id'] = 501;
check('a new id is fine', is_int($store->save($A, $made['variant'], $other)));

// ------------------------------------------------------------------ a game's ships
mysqli_query($raw, "INSERT INTO tac_ship (playerid, tacgameid, name, phpclass, slot, variantversionid) VALUES ($A, " . GAME . ", 'Refit', 'Gkarith', 1, $second)");
$variantShipId = mysqli_insert_id($raw);
mysqli_query($raw, "INSERT INTO tac_ship (playerid, tacgameid, name, phpclass, slot) VALUES ($B, " . GAME . ", 'Plain', 'Gkarith', 2)");
$plainShipId = mysqli_insert_id($raw);

$loaded = $db->getShipByIdFromDB($variantShipId);
check('load: a variant ship is built as its version', $loaded->variantVersionId === $second && $loaded->systems[9]->maxhealth === 12 && $loaded->forwardDefense === 14);
$plainLoaded = $db->getShipByIdFromDB($plainShipId);
check('load: a plain ship is the PHP class', $plainLoaded->variantVersionId === null && $plainLoaded->systems[9]->maxhealth === 10 && $plainLoaded->forwardDefense === 15);
$json = json_decode(json_encode($loaded->stripForJson(), JSON_PARTIAL_OUTPUT_ON_ERROR));
check('gamedata names the version for the client', ($json->variantVersionId ?? null) === $second && !isset(json_decode(json_encode($plainLoaded->stripForJson(), JSON_PARTIAL_OUTPUT_ON_ERROR))->variantVersionId));

$gamedata = new class { public $id = GAME; public $slots; public $ships = array();
    function __construct() { $this->slots = array(1 => (object)array('team' => 1), 2 => (object)array('team' => 2)); }
    function setShips($ships) { $this->ships = $ships; }
    function getShipById($id) { foreach ($this->ships as $s) if ($s->id == $id) return $s; return null; } };
$db->getTacShips($gamedata, 1, false);
$byId = array(); foreach ($gamedata->ships as $s) $byId[$s->id] = $s;
check('getTacShips: the variant ship as its version, the other plain', isset($byId[$variantShipId], $byId[$plainShipId])
    && $byId[$variantShipId]->systems[9]->maxhealth === 12 && $byId[$plainShipId]->systems[9]->maxhealth === 10);

$map = $db->getShipVariantVersionsByShip(GAME);
check('the game\'s variant ships by ship id: only the variant one', array_keys($map) === array($variantShipId) && $map[$variantShipId]['id'] === $second);

// ------------------------------------------------------------------ posted orders
$post = array(
    array('id' => $variantShipId, 'userid' => $A, 'name' => 'Refit', 'slot' => 1, 'phpclass' => 'Gkarith', 'movement' => array(), 'EW' => array(), 'systems' => array()),
    array('id' => $plainShipId, 'userid' => $B, 'name' => 'Plain', 'slot' => 2, 'phpclass' => 'Gkarith', 'variantVersionId' => $second, 'movement' => array(), 'EW' => array(), 'systems' => array()),
);
Manager::setDBManager($db);
$fromJson = new ReflectionMethod('Manager', 'getShipsFromJSON');
$posted = $fromJson->invoke(null, json_encode($post), GAME);
check('posted: the variant ship is rebuilt as the game\'s version', $posted[$variantShipId]->variantVersionId === $second && $posted[$variantShipId]->systems[9]->maxhealth === 12);
check('posted: a version id the client claims for a plain ship is ignored', $posted[$plainShipId]->variantVersionId === null && $posted[$plainShipId]->systems[9]->maxhealth === 10);
$noGame = $fromJson->invoke(null, json_encode($post));
check('posted without a game: plain classes (nothing is taken from the post)', $noGame[$variantShipId]->variantVersionId === null);
$cpu = AIOrderBuilder::build($post, ShipVariant::versionsOf($gamedata->ships));
check('the CPU player\'s orders: its variant ships as their versions too', $cpu[$variantShipId]->systems[9]->maxhealth === 12 && $cpu[$plainShipId]->variantVersionId === null);

mysqli_query($raw, "INSERT INTO tac_ship (playerid, tacgameid, name, phpclass, slot, variantversionid) VALUES ($A, " . GAME . ", 'Lost', 'Gkarith', 1, 999999999)");
$lostId = mysqli_insert_id($raw);
$threw = null;
try { $db->getShipByIdFromDB($lostId); } catch (Exception $e) { $threw = $e->getMessage(); }
check('a ship naming a missing version is an error, not another ship', $threw !== null && strpos($threw, 'missing') !== false, (string)$threw);
mysqli_query($raw, "INSERT INTO tac_ship (playerid, tacgameid, name, phpclass, slot, variantversionid) VALUES ($A, " . GAME . ", 'Wrong', 'Bintak', 1, $second)");
$wrongId = mysqli_insert_id($raw);
$threw = null;
try { $db->getShipByIdFromDB($wrongId); } catch (Exception $e) { $threw = $e->getMessage(); }
check('a version of another class than the row\'s is an error', $threw !== null && strpos($threw, 'not a variant of Bintak') !== false, (string)$threw);

echo $failed ? "\n$failed check(s) FAILED\n" : "\nall checks passed\n";
exit($failed ? 1 : 0);

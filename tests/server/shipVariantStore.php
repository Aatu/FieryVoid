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
TacGamedata::$currentTurn = 1; //as in a game: stripForJson asks for the turn
/** One ship of the test game, loaded as a game loads it. */
function loadShip($id) {
    global $db;
    $gamedata = new TacGamedata(GAME, 1, 1, -1, 1, 'variant test', 'ACTIVE', 0, '', 1, '', '-1x-1', '{}');
    $gamedata->slots = array();
    foreach (array(1, 2) as $slot) $gamedata->slots[$slot] = new PlayerSlot($slot, $slot, $slot, 1, 1, "slot $slot", 0, 0, 0, 'box', 0, 0, 0, '', 0, null);
    $db->getTacShips($gamedata, 1, false);
    foreach ($gamedata->ships as $ship) if ((int)$ship->id === (int)$id) return $ship;
    return null;
}

$players = array();
foreach (array('A', 'B', 'C') as $p) {
    mysqli_query($raw, "INSERT INTO player (username, password, accesslevel) VALUES ('variant_test_$p', '!', 1)");
    $players[$p] = mysqli_insert_id($raw);
}
function cleanup() {
    global $raw, $players;
    $ids = implode(',', $players);
    mysqli_query($raw, "DELETE FROM tac_ship WHERE tacgameid = " . GAME);
    mysqli_query($raw, "DELETE FROM tac_game WHERE id = " . GAME);
    mysqli_query($raw, "DELETE s FROM tac_saved_ship s JOIN tac_saved_list l ON l.id = s.listid WHERE l.userid IN ($ids)");
    mysqli_query($raw, "DELETE FROM tac_saved_list WHERE userid IN ($ids)");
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
}, 'may only be changed; change 99');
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

$loaded = loadShip($variantShipId);
check('load: a variant ship is built as its version', $loaded->variantVersionId === $second && $loaded->systems[9]->maxhealth === 12 && $loaded->forwardDefense === 14);
$plainLoaded = loadShip($plainShipId);
check('load: a plain ship is the PHP class', $plainLoaded->variantVersionId === null && $plainLoaded->systems[9]->maxhealth === 10 && $plainLoaded->forwardDefense === 15);
$json = json_decode(json_encode($loaded->stripForJson(), JSON_PARTIAL_OUTPUT_ON_ERROR));
check('gamedata names the version for the client', ($json->variantVersionId ?? null) === $second && !isset(json_decode(json_encode($plainLoaded->stripForJson(), JSON_PARTIAL_OUTPUT_ON_ERROR))->variantVersionId));

$gamedata = new TacGamedata(GAME, 1, 1, -1, 1, 'variant test', 'ACTIVE', 0, '', 1, '', '-1x-1', '{}');
foreach (array(1, 2) as $slot) $gamedata->slots[$slot] = new PlayerSlot($slot, $slot, $slot, 1, 1, "slot $slot", 0, 0, 0, 'box', 0, 0, 0, '', 0, null);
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
try { loadShip($lostId); } catch (Exception $e) { $threw = $e->getMessage(); }
mysqli_query($raw, "DELETE FROM tac_ship WHERE id = $lostId");
check('a ship naming a missing version is an error, not another ship', $threw !== null && strpos($threw, 'missing') !== false, (string)$threw);
mysqli_query($raw, "INSERT INTO tac_ship (playerid, tacgameid, name, phpclass, slot, variantversionid) VALUES ($A, " . GAME . ", 'Wrong', 'Bintak', 1, $second)");
$wrongId = mysqli_insert_id($raw);
$threw = null;
try { loadShip($wrongId); } catch (Exception $e) { $threw = $e->getMessage(); }
check('a version of another class than the row\'s is an error', $threw !== null && strpos($threw, 'not a variant of Bintak') !== false, (string)$threw);

// ------------------------------------------------------------------ buying (step 4b)
mysqli_query($raw, "DELETE FROM tac_ship WHERE tacgameid = " . GAME);
mysqli_query($raw, "INSERT INTO tac_game (id, name, status, slots, creator) VALUES (" . GAME . ", 'variant test', 'LOBBY', 2, $A)");
$latestA = $db->getShipVariant($made['variant'])['latest_version_id'];
$bMade = $store->create($B, 'Bintak B', array('base' => 'Bintak', 'ship' => array('pointCost' => 999)));
$game = $db->getGameRowLight(GAME);
$buyable = function ($buyer, $vid, $class) use ($game) { return Manager::buyableVariantVersion($game, $buyer, $vid, $class); };
check('B may buy the creator A\'s latest version', $buyable($B, $latestA, 'Gkarith')['id'] === $latestA);
check('B may buy B\'s own', $buyable($B, $bMade['version'], 'Bintak')['id'] === $bMade['version']);
$threw = function ($fn) { try { $fn(); return null; } catch (Exception $e) { return $e->getMessage(); } };
check('C may not buy B\'s (neither C\'s nor the creator\'s)', strpos((string)$threw(function () use ($buyable, $C, $bMade) { $buyable($C, $bMade['version'], 'Bintak'); }), 'not available') !== false);
check('an older version may not be bought', strpos((string)$threw(function () use ($buyable, $B, $second) { $buyable($B, $second, 'Gkarith'); }), 'changed since') !== false);
check('a version of another class than posted', strpos((string)$threw(function () use ($buyable, $B, $latestA) { $buyable($B, $latestA, 'Bintak'); }), 'not a variant of') !== false);
mysqli_query($raw, "UPDATE ship_variant SET broken = 'base class changed' WHERE id = {$bMade['variant']}");
check('a broken variant may not be bought', strpos((string)$threw(function () use ($buyable, $B, $bMade) { $buyable($B, $bMade['version'], 'Bintak'); }), 'cannot be bought') !== false);
mysqli_query($raw, "UPDATE ship_variant SET broken = NULL, deleted = 1 WHERE id = {$bMade['variant']}");
check('a deleted variant may not be bought', strpos((string)$threw(function () use ($buyable, $B, $bMade) { $buyable($B, $bMade['version'], 'Bintak'); }), 'not available') !== false);
mysqli_query($raw, "UPDATE ship_variant SET deleted = 0 WHERE id = {$bMade['variant']}");

$lobbyPost = array(array('id' => '1734190000000ab12c', 'userid' => $B, 'name' => 'Bought', 'slot' => 2, 'phpclass' => 'Gkarith', 'variantVersionId' => $latestA,
    'movement' => array(), 'EW' => array(), 'systems' => array()),
    array('id' => '1734190000000zz99q', 'userid' => $B, 'name' => 'Plain buy', 'slot' => 2, 'phpclass' => 'Gkarith', 'movement' => array(), 'EW' => array(), 'systems' => array()));
$bought = $fromJson->invoke(null, json_encode($lobbyPost), GAME, $B);
check('lobby post: a variant purchase is built as that version', $bought['1734190000000ab12c']->variantVersionId === $latestA && $bought['1734190000000ab12c']->systems[501]->location === 1);
check('lobby post: an ordinary purchase is the plain class', $bought['1734190000000zz99q']->variantVersionId === null);
$refusedPost = $lobbyPost; $refusedPost[0]['variantVersionId'] = $second;
check('lobby post: a version the buyer may not buy refuses the post', strpos((string)$threw(function () use ($fromJson, $refusedPost, $B) { $fromJson->invoke(null, json_encode($refusedPost), GAME, $B); }), 'changed since') !== false);
$id = $db->submitShip(GAME, $bought['1734190000000ab12c'], $B);
$row = mysqli_fetch_row(mysqli_query($raw, "SELECT variantversionid FROM tac_ship WHERE id = $id"));
check('submitShip writes the version', (int)$row[0] === $latestA);
$plainId = $db->submitShip(GAME, $bought['1734190000000zz99q'], $B);
$row = mysqli_fetch_row(mysqli_query($raw, "SELECT variantversionid FROM tac_ship WHERE id = $plainId"));
check('submitShip writes NULL for a plain ship', $row[0] === null);
check('... and the game loads it as its version', loadShip($id)->variantVersionId === $latestA);
mysqli_query($raw, "UPDATE tac_game SET status = 'ACTIVE' WHERE id = " . GAME);
$late = $fromJson->invoke(null, json_encode(array($lobbyPost[1] + array('variantVersionId' => $latestA))), GAME, $B);
check('outside the lobby a claimed version is no purchase: ignored', $late['1734190000000zz99q']->variantVersionId === null);

// ------------------------------------------------------------------ blueprints (shipVariants.php)
mysqli_query($raw, "UPDATE tac_game SET status = 'LOBBY' WHERE id = " . GAME);
$bp = Manager::getShipVariantBlueprints(GAME, $B);
$pool = $bp['buyable'][ShipVariantStore::POOL];
$keyA = 'Gkarith#' . $latestA; $keyB = 'Bintak#' . $bMade['version'];
check('B\'s buy list: B\'s own and the creator\'s, keyed Class#version', isset($pool[$keyA], $pool[$keyB]) && count($pool) === 2, implode(',', array_keys($pool)));
check('a buy list blueprint: filed in the pool, names version, owner and name', $pool[$keyA]['faction'] === ShipVariantStore::POOL && $pool[$keyA]['variantVersionId'] === $latestA
    && $pool[$keyA]['variantOwner'] === 'variant_test_A' && $pool[$keyA]['shipClass'] === "G'Karith Refit" && $pool[$keyA]['phpclass'] === 'Gkarith');
check('a buy list blueprint carries the variant\'s values', $pool[$keyB]['pointCost'] === 999 && !isset($pool[$keyA]['variantDefinition']));
check('the game\'s ships: their versions under the base faction', isset($bp['inGame']['Narn Regime'][$keyA]) && $bp['inGame']['Narn Regime'][$keyA]['faction'] === 'Narn Regime');
$bpC = Manager::getShipVariantBlueprints(GAME, $C);
check('C\'s buy list: only the creator\'s (C has none)', array_keys($bpC['buyable'][ShipVariantStore::POOL]) === array($keyA));
mysqli_query($raw, "UPDATE tac_game SET status = 'ACTIVE' WHERE id = " . GAME);
check('nothing to buy outside the lobby', Manager::getShipVariantBlueprints(GAME, $B)['buyable'][ShipVariantStore::POOL] === array());

// ------------------------------------------------------------------ saved fleets
mysqli_query($raw, "INSERT INTO tac_saved_list (name, userid, points, isPublic) VALUES ('variant test', $B, 1000, 0)");
$listId = mysqli_insert_id($raw);
$db->submitSavedShip($listId, $B, $bought['1734190000000ab12c']);
$db->submitSavedShip($listId, $B, $bought['1734190000000zz99q']);
$saved = $db->getSavedShips($listId);
$savedVersions = array_map(function ($s) { return $s->variantVersionId; }, $saved);
sort($savedVersions);
check('a saved fleet keeps and loads the version (and the plain ship)', $savedVersions === array(null, $latestA));
$fromSaved = new ReflectionMethod('Manager', 'getSavedShipsFromJSON');
check('saving a fleet with a version that does not exist is refused', strpos((string)$threw(function () use ($fromSaved, $B) {
    $fromSaved->invoke(null, json_encode(array(array('id' => 1, 'phpclass' => 'Gkarith', 'name' => 'x', 'variantVersionId' => 999999999))), $B); }), 'does not exist') !== false);

// ------------------------------------------------------------------ the editor's requests (shipVariantEdit.php, step 5)
$ask = function ($who, $input) use ($store) { return $store->editorRequest($who, $input); };
check('editor: refused without the right to make variants', $ask(999999999, array('action' => 'mine'))[0] === 403);
check('editor: no action / unknown action', $ask($A, null)[0] === 400 && $ask($A, array('action' => 'drop'))[0] === 400);
list($st, $r) = $ask($A, array('action' => 'describe', 'phpclass' => 'Gkarith'));
check('editor describe: the class as the editor shows it', $st === 200 && $r['base'] === 'Gkarith' && count($r['systems']) === 29);
check('editor describe: only a ship class (not a system, a flight, or a missing one)', $ask($A, array('action' => 'describe', 'phpclass' => 'LightPulse'))[0] === 400
    && $ask($A, array('action' => 'describe', 'phpclass' => 'Gorith'))[0] === 400 && $ask($A, array('action' => 'describe', 'phpclass' => 'No such'))[0] === 400);
list($st, $r) = $ask($A, array('action' => 'check', 'definition' => $v2, 'name' => 'Tough'));
check('editor check: no problems, and the ship as the pool would list it', $st === 200 && $r['errors'] === array() && $r['blueprint']['forwardDefense'] === 14
    && $r['blueprint']['shipClass'] === 'Tough' && $r['blueprint']['faction'] === ShipVariantStore::POOL);
list($st, $r) = $ask($A, array('action' => 'check', 'definition' => array('base' => 'Gkarith', 'remove' => array(23))));
check('editor check: the problems, no ship', $st === 200 && count($r['errors']) === 1 && $r['blueprint'] === null);
list($st, $r) = $ask($A, array('action' => 'mine'));
$mine = array_column($r['variants'], null, 'id');
$defs = $db->getShipVariantDefinitions($made['variant']);
check("editor mine: the player's variants with their latest definition", isset($mine[$made['variant']]) && $mine[$made['variant']]['definition'] == end($defs)['definition']
    && $mine[$made['variant']]['versions'] === count($defs) && count($defs) > 2
    && $mine[$made['variant']]['latestVersionId'] === $db->getShipVariant($made['variant'])['latest_version_id'] && !isset($mine[999999]));
list($st, $r) = $ask($A, array('action' => 'create', 'name' => 'Editor made', 'definition' => $v1));
check('editor create: a new variant and version', $st === 200 && $r['variant'] > 0 && $db->getShipVariant($r['variant'])['owner_id'] === $A);
$made2 = $r;
list($st, $r) = $ask($A, array('action' => 'save', 'variant' => $made2['variant'], 'definition' => $v2));
check('editor save: a new version', $st === 200 && $r['version'] !== $made2['version'] && $db->getShipVariant($made2['variant'])['latest_version_id'] === $r['version']);
list($st, $r) = $ask($B, array('action' => 'save', 'variant' => $made2['variant'], 'definition' => $v1));
check("editor save: another's variant is refused with the reason", $st === 422 && strpos(implode(';', $r['errors']), 'only its owner') !== false);
check('editor: a request without a definition is refused', $ask($A, array('action' => 'check'))[0] === 422);
list($st, $r) = $ask($A, array('action' => 'classes'));
check('editor classes: parameters, and the names a hit chart can use', $st === 200 && $r['classes']['LightPulse'][0]['name'] === 'armour'
    && $r['names']['LightPulse'][0] === (new LightPulse(1, 1, 1, 0, 0))->displayName);

// ------------------------------------------------------------------ broken variants (step 5c)
//a version that no longer checks out (as after an upstream change of its base class): written past the checks
$bad = array('base' => 'Gkarith', 'change' => array(99 => array('args' => array(4, 12, 0, 5, 1))));
$badJson = json_encode($bad);
$db->insertShipVariantVersion($made2['variant'], $A, $badJson, hash('sha256', $badJson), null);
list($st, $r) = $ask($A, array('action' => 'mine'));
$m = array_column($r['variants'], null, 'id');
check('mine rechecks: a variant whose latest version fails lists its problems', count($m[$made2['variant']]['problems']) === 1
    && strpos($m[$made2['variant']]['problems'][0], 'has no system 99') !== false && $m[$made['variant']]['problems'] === array());
check('... and records it as broken', strpos((string)$db->getShipVariant($made2['variant'])['broken'], 'has no system 99') !== false
    && $db->getShipVariant($made['variant'])['broken'] === null);
mysqli_query($raw, "UPDATE tac_game SET status = 'LOBBY' WHERE id = " . GAME);
$offered = Manager::getShipVariantBlueprints(GAME, $A)['buyable'][ShipVariantStore::POOL];
check('a broken variant is not offered in the lobby', !array_filter(array_keys($offered), function ($k) use ($db, $made2) {
    return $k === ShipVariantStore::blueprintKey('Gkarith', $db->getShipVariant($made2['variant'])['latest_version_id']); }) && count($offered) > 0);
$store->save($A, $made2['variant'], $v2);
check('saving a fixed version clears it', $db->getShipVariant($made2['variant'])['broken'] === null);
$store->recheck($db->getShipVariant($made2['variant']));
check('recheck of a fine variant leaves it fine', $db->getShipVariant($made2['variant'])['broken'] === null);

// ------------------------------------------------------------------ deleting
list($st, $r) = $ask($B, array('action' => 'delete', 'variant' => $made2['variant']));
check("editor delete: another's variant is refused, and stays", $st === 422 && strpos(implode(';', $r['errors']), 'only its owner') !== false
    && !$db->getShipVariant($made2['variant'])['deleted']);
$keptVersion = $db->getShipVariant($made2['variant'])['latest_version_id'];
list($st, $r) = $ask($A, array('action' => 'delete', 'variant' => $made2['variant']));
check('editor delete: the owner deletes it (marked, not removed)', $st === 200 && $r['deleted'] === $made2['variant']
    && $db->getShipVariant($made2['variant'])['deleted'] === true);
check('... its versions stay for the games that have them', isset($db->getShipVariantVersions(array($keptVersion))[$keptVersion]));
list($st, $r) = $ask($A, array('action' => 'mine'));
check('... it is no longer among the player\'s variants', !in_array($made2['variant'], array_column($r['variants'], 'id'), true));
check('... and may not be saved to or deleted again', $ask($A, array('action' => 'save', 'variant' => $made2['variant'], 'definition' => $v2))[0] === 422
    && $ask($A, array('action' => 'delete', 'variant' => $made2['variant']))[0] === 422);

echo $failed ? "\n$failed check(s) FAILED\n" : "\nall checks passed\n";
exit($failed ? 1 : 0);

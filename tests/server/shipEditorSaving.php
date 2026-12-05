<?php
/**
 * Ship editor saving (source/server/lib/ShipEditorSaving.php): who may save, which paths, what is
 * written. Run in the PHP container:
 *
 *     docker compose exec php php /usr/src/current/tests/server/shipEditorSaving.php
 *
 * Works in a temporary folder; prints each check and exits 1 on a failure.
 */
$root = dirname(__DIR__, 2);
require_once $root . '/source/server/lib/Features.php';
require_once $root . '/source/server/lib/ShipEditorSaving.php';

$failed = 0;
function check($what, $ok) {
    global $failed;
    echo ($ok ? 'ok   ' : 'FAIL ') . $what . "\n";
    if (!$ok) $failed++;
}

// who: the flag AND a local host
Features::override('shipEditorSave', false);
check('flag off: no saving, even on localhost', !ShipEditorSaving::canSave('localhost'));
Features::override('shipEditorSave', true);
check('flag on, localhost: saving', ShipEditorSaving::canSave('localhost'));
check('flag on, localhost:8080: saving', ShipEditorSaving::canSave('localhost:8080'));
check('flag on, 127.0.0.1: saving', ShipEditorSaving::canSave('127.0.0.1'));
check('flag on, LOCALHOST: saving', ShipEditorSaving::canSave('LOCALHOST'));
check('flag on, a public host: no saving', !ShipEditorSaving::canSave('fieryvoid.eu'));
check('flag on, localhost.evil.com: no saving', !ShipEditorSaving::canSave('localhost.evil.com'));
check('flag on, no host: no saving', !ShipEditorSaving::canSave(''));
check('flag on, localhost:1:2: no saving', !ShipEditorSaving::canSave('localhost:1:2'));

// where: a temporary public folder with one model
$public = sys_get_temp_dir() . '/fv-ship-editor-' . getmypid();
mkdir($public . '/img/3d/narn', 0777, true);
file_put_contents($public . '/img/3d/narn/gquan.glb', 'glb');
file_put_contents($public . '/secret.php', '<?php');
$json = $public . '/img/3d/narn/gquan.json';

foreach (array(
    'img/3d/../secret.glb', 'img/3d/narn/../../secret.glb', '/etc/passwd', 'img/3d/narn/gquan.php',
    'img/maps/x.glb', 'img/3d/narn/gquan.glb.json', 'img/3d/narn/gquan', '', null, 5
) as $bad) {
    list($status) = ShipEditorSaving::save($public, array('modelPath' => $bad, 'materials' => array()));
    check('refuses the path ' . var_export($bad, true), $status === 400);
}
list($status) = ShipEditorSaving::save($public, array('modelPath' => 'img/3d/narn/none.glb', 'materials' => array()));
check('refuses a model that is not there', $status === 404);
check('refuses no input', ShipEditorSaving::save($public, null)[0] === 400);

foreach (array(
    'not a colour' => array('Material.003' => 'red'),
    'short hex' => array('Material.003' => '#f00'),
    'hex without #' => array('Material.003' => '8a1a1a'),
    'hex with more after it' => array('Material.003' => '#8a1a1az'),
    'a number' => array('Material.003' => 5),
    'a list' => array('#8a1a1a'),
    'an empty name' => array('' => '#8a1a1a'),
    'a long name' => array(str_repeat('a', 129) => '#8a1a1a'),
    'not a map' => 'x',
) as $what => $materials) {
    list($status) = ShipEditorSaving::save($public, array('modelPath' => 'img/3d/narn/gquan.glb', 'materials' => $materials));
    check('refuses ' . $what, $status === 400);
}
$many = array();
for ($i = 0; $i <= ShipEditorSaving::MAX_MATERIALS; $i++) $many['m' . $i] = '#000000';
check('refuses too many materials', ShipEditorSaving::save($public, array('modelPath' => 'img/3d/narn/gquan.glb', 'materials' => $many))[0] === 400);
check('nothing written by a refused save', !is_file($json));

// what: the colours, lower case, sorted, next to the model
list($status, $body) = ShipEditorSaving::save($public, array(
    'modelPath' => 'img/3d/narn/gquan.glb', 'materials' => array('Material.003' => '#8A1A1A', 'Hull' => '#102030')
));
check('saves: 200, names the file', $status === 200 && $body['file'] === 'img/3d/narn/gquan.json');
$saved = json_decode(file_get_contents($json), true);
check('writes the colours, lower case, by name', $saved === array('materials' => array('Hull' => '#102030', 'Material.003' => '#8a1a1a')));

// the file may hold more than colours later (system positions): a save keeps the rest
file_put_contents($json, json_encode(array('systems' => array('a' => 1), 'materials' => array('Old' => '#ffffff'))));
ShipEditorSaving::save($public, array('modelPath' => 'img/3d/narn/gquan.glb', 'materials' => array('Hull' => '#000000')));
$saved = json_decode(file_get_contents($json), true);
check('keeps what else the file holds; replaces the colours', $saved === array('systems' => array('a' => 1), 'materials' => array('Hull' => '#000000')));
ShipEditorSaving::save($public, array('modelPath' => 'img/3d/narn/gquan.glb', 'materials' => array()));
check('no colours: an empty map, not a list', strpos(file_get_contents($json), '"materials": {}') !== false);

// a ship class's entry in img/3d/ships.json
$catalog = $public . '/img/3d/ships.json';
$ship = function ($input) use ($public) { return ShipEditorSaving::saveShip($public, $input); };
$good = array('phpclass' => 'Gquan', 'model' => 'img/3d/narn/gquan.glb', 'scale' => 1.5, 'height' => 30);
foreach (array(
    'no class' => array('phpclass' => null),
    'a class with a dot' => array('phpclass' => 'Gquan.x'),
    'a class with a slash' => array('phpclass' => '../Gquan'),
    'an empty class' => array('phpclass' => ''),
    'a long class' => array('phpclass' => str_repeat('a', 101)),
    'a model outside img/3d' => array('model' => 'img/3d/../secret.glb'),
    'a model that is no .glb' => array('model' => 'img/3d/narn/gquan.json'),
    'scale 0' => array('scale' => 0),
    'a negative scale' => array('scale' => -1),
    'a scale over 100' => array('scale' => 101),
    'a scale as text' => array('scale' => '1'),
    'no scale' => array('scale' => null),
    'a height as text' => array('height' => '25'),
    'a height over 1000' => array('height' => 1001),
    'a height under -1000' => array('height' => -1001),
    'no height' => array('height' => null),
    'an infinite height' => array('height' => INF),
    'NaN scale' => array('scale' => NAN),
    'NaN height' => array('height' => NAN),
) as $what => $change) {
    list($status) = $ship(array_merge($good, $change));
    check('ship: refuses ' . $what, $status === 400);
}
check('ship: refuses a missing model', $ship(array_merge($good, array('model' => 'img/3d/narn/none.glb')))[0] === 404);
check('ship: refuses no input', $ship(null)[0] === 400);
check('ship: nothing written by a refused save', !is_file($catalog));

list($status, $body) = $ship($good);
check('ship: saves, names the file', $status === 200 && $body['file'] === 'img/3d/ships.json');
check('ship: writes the entry', json_decode(file_get_contents($catalog), true) === array('Gquan' => array('model' => 'img/3d/narn/gquan.glb', 'scale' => 1.5, 'height' => 30)));
check('ship: a whole scale stays a number', $ship(array_merge($good, array('scale' => 1)))[0] === 200
    && json_decode(file_get_contents($catalog), true)['Gquan']['scale'] === 1);
file_put_contents($catalog, json_encode(array('Primus' => array('model' => 'p.glb'), 'Gquan' => array('model' => 'old.glb', 'scale' => 9, 'systems' => array('a' => 1)))));
$ship(array('phpclass' => 'Altarian', 'model' => 'img/3d/narn/gquan.glb', 'scale' => 1, 'height' => 25));
$ship($good);
$saved = json_decode(file_get_contents($catalog), true);
check('ship: other classes kept, sorted by class', array_keys($saved) === array('Altarian', 'Gquan', 'Primus') && $saved['Primus'] === array('model' => 'p.glb'));
check('ship: the rest of the entry kept', $saved['Gquan'] === array('model' => 'img/3d/narn/gquan.glb', 'scale' => 1.5, 'systems' => array('a' => 1), 'height' => 30));
list($status, $body) = $ship(array('phpclass' => 'Gquan', 'model' => null));
$saved = json_decode(file_get_contents($catalog), true);
check('ship: no model takes model, scale and height away, keeps the rest', $status === 200 && $saved['Gquan'] === array('systems' => array('a' => 1)));
$ship(array('phpclass' => 'Altarian', 'model' => null));
$saved = json_decode(file_get_contents($catalog), true);
check('ship: an entry left empty goes', !isset($saved['Altarian']));
$ship(array('phpclass' => 'Primus', 'model' => null));
$ship(array('phpclass' => 'Gquan', 'model' => null));
file_put_contents($catalog, '{}');
$ship(array('phpclass' => 'Gquan', 'model' => null));
check('ship: an empty catalog stays an object', trim(file_get_contents($catalog)) === '{}');

// the save folder: varconfig's $ship_editor_public_dir when it is a folder
check('publicDir: the fallback without the setting', ShipEditorSaving::publicDir('/fallback') === '/fallback');
$ship_editor_public_dir = $public;
check('publicDir: the setting', ShipEditorSaving::publicDir('/fallback') === $public);
$ship_editor_public_dir = $public . '/missing';
check('publicDir: the fallback if the setting is no folder', ShipEditorSaving::publicDir('/fallback') === '/fallback');

array_map('unlink', glob($public . '/img/3d/narn/*'));
unlink($catalog);
rmdir($public . '/img/3d/narn'); rmdir($public . '/img/3d'); rmdir($public . '/img');
unlink($public . '/secret.php'); rmdir($public);

echo $failed ? "$failed failed\n" : "all passed\n";
exit($failed ? 1 : 0);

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
// a ship class's entry in img/3d/ships.json
$catalog = $public . '/img/3d/ships.json';
$ship = function ($input) use ($public) { return ShipEditorSaving::saveShip($public, $input); };
$good = array('phpclass' => 'Gquan', 'model' => 'img/3d/narn/gquan.glb', 'scale' => 1.5, 'height' => 30);
foreach (array(
    'img/3d/../secret.glb', 'img/3d/narn/../../secret.glb', '/etc/passwd', 'img/3d/narn/gquan.php',
    'img/maps/x.glb', 'img/3d/narn/gquan.glb.json', 'img/3d/narn/gquan', '', 5
) as $bad) {
    list($status) = $ship(array_merge($good, array('model' => $bad)));
    check('ship: refuses the model path ' . var_export($bad, true), $status === 400);
}
$many = array();
for ($i = 0; $i <= ShipEditorSaving::MAX_MATERIALS; $i++) $many['m' . $i] = '#000000';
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
    'too many materials' => $many,
) as $what => $materials) {
    list($status) = $ship(array_merge($good, array('materials' => $materials)));
    check('ship: refuses colours: ' . $what, $status === 400);
}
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
foreach (array(
    'not a map' => 'spin',
    'no part' => array('axis' => 'y', 'rpm' => 2),
    'an empty part' => array('node' => '', 'axis' => 'y', 'rpm' => 2),
    'a long part name' => array('node' => str_repeat('a', 129), 'axis' => 'y', 'rpm' => 2),
    'axis w' => array('node' => 'Ring', 'axis' => 'w', 'rpm' => 2),
    'axis Y' => array('node' => 'Ring', 'axis' => 'Y', 'rpm' => 2),
    'no rpm' => array('node' => 'Ring', 'axis' => 'y'),
    'rpm as text' => array('node' => 'Ring', 'axis' => 'y', 'rpm' => '2'),
    'rpm over 60' => array('node' => 'Ring', 'axis' => 'y', 'rpm' => 61),
    'rpm under -60' => array('node' => 'Ring', 'axis' => 'y', 'rpm' => -61),
    'NaN rpm' => array('node' => 'Ring', 'axis' => 'y', 'rpm' => NAN),
) as $what => $spin) {
    list($status) = $ship(array_merge($good, array('spin' => $spin)));
    check('ship: refuses spin: ' . $what, $status === 400);
}
check('ship: refuses a missing model', $ship(array_merge($good, array('model' => 'img/3d/narn/none.glb')))[0] === 404);
check('ship: refuses no input', $ship(null)[0] === 400);
check('ship: nothing written by a refused save', !is_file($catalog));

list($status, $body) = $ship($good);
check('ship: saves, names the file', $status === 200 && $body['file'] === 'img/3d/ships.json');
check('ship: writes the entry', json_decode(file_get_contents($catalog), true) === array('Gquan' => array('model' => 'img/3d/narn/gquan.glb', 'scale' => 1.5, 'height' => 30)));
// colours: lower case, sorted by name; none, no materials key
$ship(array_merge($good, array('materials' => array('Material.003' => '#8A1A1A', 'Hull' => '#102030'))));
check('ship: writes the colours, lower case, by name', json_decode(file_get_contents($catalog), true)['Gquan']['materials'] === array('Hull' => '#102030', 'Material.003' => '#8a1a1a'));
$ship(array_merge($good, array('materials' => array())));
check('ship: no colours, no materials key', !isset(json_decode(file_get_contents($catalog), true)['Gquan']['materials']));
check('ship: a whole scale stays a number', $ship(array_merge($good, array('scale' => 1)))[0] === 200
    && json_decode(file_get_contents($catalog), true)['Gquan']['scale'] === 1);
$ship(array_merge($good, array('spin' => array('node' => 'Ring', 'axis' => 'z', 'rpm' => -1.5))));
check('ship: writes the spin', json_decode(file_get_contents($catalog), true)['Gquan']['spin'] === array('node' => 'Ring', 'axis' => 'z', 'rpm' => -1.5));
$ship(array_merge($good, array('spin' => null)));
check('ship: no spin, no spin key', !isset(json_decode(file_get_contents($catalog), true)['Gquan']['spin']));
$ship(array_merge($good, array('spin' => array('node' => 'Ring', 'axis' => 'y', 'rpm' => 2))));
$ship(array('phpclass' => 'Gquan', 'model' => null));
check('ship: no model takes the spin away', !isset(json_decode(file_get_contents($catalog), true)['Gquan']));
file_put_contents($catalog, json_encode(array('Primus' => array('model' => 'p.glb'), 'Gquan' => array('model' => 'old.glb', 'scale' => 9, 'materials' => array('x' => '#000000'), 'notes' => 'kept'))));
$ship(array('phpclass' => 'Altarian', 'model' => 'img/3d/narn/gquan.glb', 'scale' => 1, 'height' => 25));
$ship($good);
$saved = json_decode(file_get_contents($catalog), true);
check('ship: other classes kept, sorted by class', array_keys($saved) === array('Altarian', 'Gquan', 'Primus') && $saved['Primus'] === array('model' => 'p.glb'));
check('ship: the rest of the entry kept; colours replaced', $saved['Gquan'] === array('model' => 'img/3d/narn/gquan.glb', 'scale' => 1.5, 'notes' => 'kept', 'height' => 30));
$ship(array_merge($good, array('materials' => array('x' => '#000000'))));
list($status, $body) = $ship(array('phpclass' => 'Gquan', 'model' => null));
$saved = json_decode(file_get_contents($catalog), true);
check('ship: no model takes model, scale, height, colours and spin away, keeps the rest', $status === 200 && $saved['Gquan'] === array('notes' => 'kept'));
// system positions: by id, in id order; ids 0, 1 stay a map; not sent keeps them; none, no key
foreach (array(
    'not a map' => 'systems',
    'a bad id' => array('a b' => array(1, 2, 3)),
    'two numbers' => array('5' => array(1, 2)),
    'a map for a position' => array('5' => array('x' => 1, 'y' => 2, 'z' => 3)),
    'a text coordinate' => array('5' => array(1, '2', 3)),
    'NaN' => array('5' => array(1, NAN, 3)),
    'too far' => array('5' => array(1, 2, 100001)),
) as $what => $systems) {
    check('ship: refuses systems: ' . $what, $ship(array_merge($good, array('systems' => $systems)))[0] === 400);
}
check('ship: refuses over 500 systems', $ship(array_merge($good, array('systems' => array_fill(0, 501, array(0, 0, 0)))))[0] === 400);
$ship(array_merge($good, array('systems' => array('12' => array(1.5, -2, 30), '0' => array(0, 0, 0), '3' => array(4, 5, 6)))));
$written = file_get_contents($catalog);
check('ship: writes the systems by id, in id order', json_decode($written, true)['Gquan']['systems'] === array(0 => array(0, 0, 0), 3 => array(4, 5, 6), 12 => array(1.5, -2, 30))
    && strpos($written, '"0": [') !== false && array_keys((array)json_decode($written)->Gquan->systems) === array(0, 3, 12));
$ship($good);
check('ship: systems not sent are kept', isset(json_decode(file_get_contents($catalog), true)['Gquan']['systems'][12]));
$ship(array('phpclass' => 'Primus', 'model' => 'img/3d/narn/gquan.glb', 'scale' => 1, 'height' => 25, 'systems' => array('1' => array(1, 1, 1))));
check('ship: another class\'s ids 0, 1 stay a map', strpos(file_get_contents($catalog), '"0": [') !== false);
$ship(array_merge($good, array('systems' => array())));
check('ship: no systems, no systems key', !isset(json_decode(file_get_contents($catalog), true)['Gquan']['systems']));
// pearl fields (client-ts/renderer/modelPearl.ts PearlOverrides): each optional, checked, colours lower case, by name;
// not sent kept; none, no key; a faction's too
$pearl = array('on' => true, 'tint' => 0.4, 'noseColour' => '#0A1450', 'layers' => 2,
    'blotches' => array('1' => array('size' => 10, 'colour' => '#1A1D5E')));
foreach (array(
    'not a map' => 'pearl',
    'an unknown field' => array('Hull' => array('glow' => 1)),
    'tint over 1' => array('Hull' => array('tint' => 1.5)),
    'tint as text' => array('Hull' => array('tint' => '0.5')),
    'on as a number' => array('Hull' => array('on' => 1)),
    'a bad nose colour' => array('Hull' => array('noseColour' => 'blue')),
    'five layers' => array('Hull' => array('layers' => 5)),
    'half a layer' => array('Hull' => array('layers' => 1.5)),
    'a layer index 4' => array('Hull' => array('blotches' => array('4' => array('size' => 10)))),
    'a layer field unknown' => array('Hull' => array('blotches' => array('0' => array('glow' => 1)))),
    'a layer size 0' => array('Hull' => array('blotches' => array('0' => array('size' => 0)))),
    'an empty name' => array('' => $pearl),
) as $what => $given) {
    check('ship: refuses pearl: ' . $what, $ship(array_merge($good, array('pearl' => $given)))[0] === 400);
}
list($status) = $ship(array_merge($good, array('pearl' => array('Hull' => $pearl, 'Fin' => array('on' => false), 'Empty' => array()))));
$written = file_get_contents($catalog);
$saved = json_decode($written, true)['Gquan'];
check('ship: writes the pearl fields by name, colours lower case, empty ones left out', $status === 200 && array_keys($saved['pearl']) === array('Fin', 'Hull')
    && $saved['pearl']['Hull']['noseColour'] === '#0a1450' && $saved['pearl']['Hull']['blotches'] === array('1' => array('colour' => '#1a1d5e', 'size' => 10))
    && $saved['pearl']['Fin'] === array('on' => false));
$ship(array_merge($good, array('pearl' => array('Hull' => array('blotches' => array('0' => array('size' => 3)))))));
check('ship: a pearl\'s layer 0 alone stays a map', strpos(file_get_contents($catalog), '"0": {') !== false);
$ship(array_merge($good, array('pearl' => array('Hull' => $pearl))));
$ship($good);
check('ship: pearl not sent is kept', isset(json_decode(file_get_contents($catalog), true)['Gquan']['pearl']['Hull']));
$ship(array_merge($good, array('pearl' => null)));
check('ship: no pearl, no pearl key', !isset(json_decode(file_get_contents($catalog), true)['Gquan']['pearl']));
list($status) = ShipEditorSaving::saveFaction($public, array('faction' => 'Narn Regime', 'palette' => array(), 'pearl' => array('Hull' => $pearl)));
$factions = json_decode(file_get_contents($catalog), true)['_factions'];
check('faction: writes its pearl fields', $status === 200 && $factions['Narn Regime']['pearl']['Hull']['layers'] === 2);
check('faction: refuses a bad pearl', ShipEditorSaving::saveFaction($public, array('faction' => 'Narn Regime', 'palette' => array(), 'pearl' => array('Hull' => array('tint' => 2))))[0] === 400);
ShipEditorSaving::saveFaction($public, array('faction' => 'Narn Regime', 'palette' => array(), 'pearl' => null));
$factions = json_decode(file_get_contents($catalog), true)['_factions'] ?? array();
check('faction: no pearl, no pearl key', !isset($factions['Narn Regime']['pearl']));
$ship(array_merge($good, array('systems' => array('3' => array(4, 5, 6)))));
$ship(array('phpclass' => 'Gquan', 'model' => null));
check('ship: no model takes the systems away', !isset(json_decode(file_get_contents($catalog), true)['Gquan']['systems']));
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

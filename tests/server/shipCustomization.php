<?php
/**
 * A player's customization (source/server/lib/ShipCustomization.php): what validate() lets through. Run in the PHP
 * container:
 *
 *     docker compose exec php php /usr/src/current/tests/server/shipCustomization.php
 *
 * Prints each check and exits 1 on a failure.
 */
$root = dirname(__DIR__, 2);
require_once $root . '/source/server/lib/ShipEditorSaving.php';
require_once $root . '/source/server/lib/ShipCustomization.php';

$failed = 0;
function check($what, $ok) {
    global $failed;
    echo ($ok ? 'ok   ' : 'FAIL ') . $what . "\n";
    if (!$ok) $failed++;
}

// the Minbari faction lets a player set the pearl skin's nose colour; the Sharlin its blotch colours too
ShipCustomization::setCatalog(array(
    'Sharlin' => array('model' => 'x.gltf', 'player' => array('decal' => array('Minbari base' => array('pearlBlotches' => true)))),
    '_factions' => array('Minbari Federation' => array('player' => array('decal' => array('Minbari base' => array('pearlNose' => true)))))
));
$validate = function ($phpclass, $given) { return ShipCustomization::validate($phpclass, 'Minbari Federation', $given); };

list($error, $out) = $validate('Sharlin', array('decal' => array('Minbari base' => array('pearlNose' => '#AA0000', 'pearlBlotches' => array('1' => '#00FF00', '0' => '#0000ff')))));
check('pearl: the nose and blotch colours, lower case, layers in order', $error === null && $out['decal']['Minbari base']['pearlNose'] === '#aa0000'
    && (array)$out['decal']['Minbari base']['pearlBlotches'] === array('0' => '#0000ff', '1' => '#00ff00'));
list($error, $out) = $validate('Sharlin', array('decal' => array('Minbari base' => array('pearlBlotches' => array('0' => '#0000ff')))));
check('pearl: layer 0 alone is stored as a map', $error === null && json_encode($out) === '{"decal":{"Minbari base":{"pearlBlotches":{"0":"#0000ff"}}}}');
check('pearl: refuses blotch colours where not marked (another class)', $validate('Tinashi', array('decal' => array('Minbari base' => array('pearlBlotches' => array('0' => '#0000ff')))))[0] !== null);
check('pearl: the nose by the faction\'s mark (another class)', $validate('Tinashi', array('decal' => array('Minbari base' => array('pearlNose' => '#0000ff'))))[0] === null);
foreach (array(
    'a bad nose colour' => array('pearlNose' => 'red'),
    'blotches as a colour' => array('pearlBlotches' => '#0000ff'),
    'no blotch colours' => array('pearlBlotches' => array()),
    'a layer index 4' => array('pearlBlotches' => array('4' => '#0000ff')),
    'a bad layer colour' => array('pearlBlotches' => array('0' => 'blue')),
    'another material' => null,
) as $what => $fields) {
    $given = $fields === null ? array('decal' => array('Minbari grey' => array('pearlNose' => '#0000ff'))) : array('decal' => array('Minbari base' => $fields));
    check('pearl: refuses ' . $what, $validate('Sharlin', $given)[0] !== null);
}

echo $failed ? "$failed failed\n" : "all passed\n";
exit($failed ? 1 : 0);

<?php
/**
 * The guns and the name of each craft of a flight, for flights that have had them wrong. No database. Run in the PHP container:
 *
 *     docker compose exec -w /usr/src/current php php tests/server/fighterWeapons.php
 *
 * A linked weapon is one system with several shots: a "pair of guns" is ONE NexusLightIonGun with 2 shots, not two of them.
 * Prints each check and exits 1 on a failure.
 */
require_once dirname(__DIR__, 2) . '/source/autoload.php';

//flight => the weapons of one craft, in order, with the shots of a linked one (ramming left out)
$expected = array(
    'VelraxCasrissAFighter' => array('NexusLightIonGun 2 shots'),
    'VelraxCasrissBFighter' => array('NexusLightIonGun 2 shots', 'FighterMissileRack'),
);

//flight => the name shown for one craft
$names = array('VelraxCasrissAFighter' => 'Casriss-A', 'VelraxCasrissBFighter' => 'Casriss-B');

$failed = 0;
foreach ($expected as $class => $weapons) {
    ob_start(); //some ship files have blank lines round their code
    $flight = new $class(1, 1, 'test', 1);
    ob_end_clean();
    $bad = $flight->systems ? array() : array('no craft');
    foreach ($flight->systems as $craft) {
        $got = array();
        foreach ($craft->systems as $system) {
            if ($system instanceof RammingAttack) continue;
            $got[] = get_class($system) . ($system instanceof LinkedWeapon ? " {$system->shots} shots" : '');
        }
        if ($craft->displayName !== $names[$class] || $craft->name !== $class) $bad[] = "craft {$craft->id} is named {$craft->displayName} ({$craft->name})";
        if ($got !== $weapons) $bad[] = "craft {$craft->id}: " . implode(', ', $got);
    }
    echo ($bad ? 'FAIL ' : 'ok   ') . "$class: each craft is a {$names[$class]} with " . implode(', ', $weapons) . ($bad ? ' - ' . implode('; ', $bad) : '') . "\n";
    if ($bad) $failed++;
}
echo $failed ? "$failed failed\n" : "all passed\n";
exit($failed ? 1 : 0);

<?php
/* For endpoints.php: a Trek shield projection on a CLOAKED ship protects from nothing, and doProtect says so in the shape
   ShipSystem's damage code reads (['dmg' => ..., 'armor' => ...]) - until 2026-12-20 it returned 0, an int. Unreachable
   in play (doesProtectFromDamage gives 0 when cloaked, so the projection is never chosen); this pins the method. The
   plain projection (Vulcan Shran) and the Kelly one. Prints a JSON list of problems ([] = all right). */
require_once dirname(__DIR__) . '/snapshot/bootstrap.php';

$problems = [];
foreach (['VulcanShran' => 'TrekShieldProjection', 'KellyTrekConstitution' => 'TrekShieldProjectionKelly'] as $class => $projClass) {
    try {
        $ship = new $class(1, 1, 'cloaked', 1);
        $ship->isCloaked = true;
        $proj = null;
        foreach ($ship->systems as $s) if (get_class($s) === $projClass) { $proj = $s; break; }
        if ($proj === null) { $problems[] = "$class: no $projClass"; continue; }
        $shooter = new Omega(2, 2, 'shooter', 2);
        $weapon = null;
        foreach ($shooter->systems as $s) if ($s instanceof Weapon) { $weapon = $s; break; }
        $order = new FireOrder(1, 'normal', 2, 1, $weapon->id, -1, 1, 1, 100, 100, 1, 1, 0, 0, 0, 'Standard', 10000);
        $got = $proj->doProtect(null, $order, $ship, $shooter, $weapon, $proj, 10, 2);
        if ($got !== ['dmg' => 10, 'armor' => 2]) $problems[] = "$class $projClass cloaked doProtect returned " . json_encode($got) . ' (want {"dmg":10,"armor":2})';
    } catch (Throwable $e) {
        $problems[] = "$class: " . get_class($e) . ': ' . $e->getMessage() . ' @' . basename($e->getFile()) . ':' . $e->getLine();
    }
}
echo json_encode($problems);

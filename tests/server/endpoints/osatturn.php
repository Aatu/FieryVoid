<?php
/* For endpoints.php: the CPU's OSAT turn (ShipMover static mode, G3) posted in the TS client's shape - requiredThrust []
   and assignedThrust [] - not the legacy page's 0 and [null] (until 2026-12-19). A GOD Heavy Satellite (Alpha), an OSAT,
   in a built game on turn 1 (start and deploy rows only: not yet ordered), turned right and left. Prints a JSON list of problems ([] = all right). */
require_once dirname(__DIR__) . '/snapshot/bootstrap.php';

/* A game on turn 1 with the OSAT (player 1) and an Omega (player 2), as getTacShips builds one: start and deploy rows only.
   Self-contained (not scenarios/lib.php's scGame): base.sh runs this suite on the pre-typing tree, which has no scenarios. */
function osatGame(): TacGamedata
{
    $gd = new TacGamedata(1, 1, 2, -1, 1, 'osat turn', 'ACTIVE', 0, '', 1, '', '-1x-1', '{}');
    $gd->slots = [
        1 => new PlayerSlot(1, 1, 1, 1, 2, 'one', 0, 0, 0, 'box', 0, 0, 0, 'one', 0, null),
        2 => new PlayerSlot(2, 2, 2, 1, 2, 'two', 0, 0, 0, 'box', 0, 0, 0, 'two', 0, null),
    ];
    $ships = [];
    foreach ([['GODAlphaAM', 1, 0, 0, 0, 0], ['Omega', 2, 10, 0, 3, 5]] as $i => [$class, $player, $x, $y, $facing, $speed]) {
        $ship = new $class($i + 1, $player, 'unit' . ($i + 1), $player);
        $ship->team = $player;
        $ship->iniative = $ship->unmodifiedIniative = 10 * (2 - $i);
        foreach (['start', 'deploy'] as $n => $type) {
            $m = new MovementOrder(2 * $i + $n + 1, $type, new OffsetCoordinate($x, $y), 0, 0, $speed, $facing, $facing, 0, 1, 0, 0);
            $m->setReqThrustJSON('[0,0,0,0,0]');
            $m->setAssThrustJSON('[]');
            $ship->setMovement($m);
        }
        $ships[] = $ship;
    }
    $gd->setShips($ships);
    return $gd;
}

$problems = [];
try {
    $gd = osatGame();
    $osat = $gd->ships[0];
    foreach ([ShipMover::TURN_RIGHT, ShipMover::TURN_LEFT] as $way) {
        $mover = ShipMover::forStatic($osat, $gd);
        if ($mover === null || $mover->staticMode() !== 'osat') { $problems[] = 'no OSAT mover for GODAlphaAM'; break; }
        if (!$mover->apply($way)) { $problems[] = "the OSAT cannot $way"; continue; }
        $rows = $mover->rows();
        $row = end($rows);
        if (!$row || !in_array($row['type'], ['turnright', 'turnleft'], true)) { $problems[] = "$way: no turn row: " . json_encode($rows); continue; }
        if ($row['requiredThrust'] !== [] || $row['assignedThrust'] !== []) {
            $problems[] = "$way: posted requiredThrust " . json_encode($row['requiredThrust']) . ', assignedThrust ' . json_encode($row['assignedThrust']) . ' (want [] and [])';
        }
    }
} catch (Throwable $e) {
    $problems[] = get_class($e) . ': ' . $e->getMessage() . ' @' . basename($e->getFile()) . ':' . $e->getLine();
}
echo json_encode($problems);

<?php
/* For endpoints.php: the CPU never BEGINS an extended turn it could not complete next turn (ShipDecider::candidates keeps
   only plans whose begin passes ShipMover::extendedPayableNextTurn - the page's completion test asked of next turn). Such a
   begin would be cancelled next turn with nothing changed: the thrust lost, and validateExtendedTurn's tripwire logged
   (KNOWN_BUGS until 2026-12-20; a probe of every ship class at speeds 5/8/12 found 176 such begins, all filtered).
   A Salbez Avrtz at speed 12 can begin one but never complete it: no candidate plan may extend. An Omega at speed 12 can
   complete one: its candidates must include an extending plan, so the check cannot pass by the filter dropping all of them.
   Self-contained (base.sh runs this suite on the pre-typing tree). Prints a JSON list of problems ([] = all right). */
require_once dirname(__DIR__) . '/snapshot/bootstrap.php';

function extendedGame(string $class, int $speed): TacGamedata
{
    $gd = new TacGamedata(1, 1, 2, -1, 1, 'extended turn', 'ACTIVE', 0, '', 1, '', '-1x-1', '{}');
    $gd->slots = [
        1 => new PlayerSlot(1, 1, 1, 1, 2, 'one', 0, 0, 0, 'box', 0, 0, 0, 'one', 0, null),
        2 => new PlayerSlot(2, 2, 2, 1, 2, 'two', 0, 0, 0, 'box', 0, 0, 0, 'two', 0, null),
    ];
    $ships = [];
    foreach ([[$class, 1, 0, 0, 0, $speed], ['Omega', 2, 40, 0, 3, 5]] as $i => [$c, $player, $x, $y, $facing, $sp]) {
        $ship = new $c($i + 1, $player, 'unit' . ($i + 1), $player);
        $ship->team = $player;
        $ship->iniative = $ship->unmodifiedIniative = 10 * (2 - $i);
        foreach (['start', 'deploy'] as $n => $type) {
            $m = new MovementOrder(2 * $i + $n + 1, $type, new OffsetCoordinate($x, $y), 0, 0, $sp, $facing, $facing, 0, 1, 0, 0);
            $m->setReqThrustJSON('[0,0,0,0,0]');
            $m->setAssThrustJSON('[]');
            $ship->setMovement($m);
        }
        $ships[] = $ship;
    }
    $gd->setShips($ships);
    return $gd;
}

//how many of the CPU's candidate plans (extended turns allowed, as on Hard) begin an extended turn
function extendingCandidates(TacGamedata $gd): int
{
    $candidates = new ReflectionMethod('ShipDecider', 'candidates');
    $candidates->setAccessible(true);
    $plans = $candidates->invoke(null, ShipMover::forShip($gd->ships[0], $gd), true, true);
    return count(array_filter($plans, fn($p) => ($p['extending'] ?? 'no') !== 'no'));
}

$problems = [];
try {
    $gd = extendedGame('SalbezAvrtz', 12);
    $begin = ShipMover::forShip($gd->ships[0], $gd);
    if (!$begin->apply(ShipMover::EXTEND_RIGHT)) $problems[] = 'SalbezAvrtz speed 12 can no longer begin an extended turn (pick another doomed ship)';
    else if ($begin->extendedPayableNextTurn()) $problems[] = 'SalbezAvrtz speed 12: its extended turn now counts as completable (pick another doomed ship)';
    $n = extendingCandidates($gd);
    if ($n > 0) $problems[] = "SalbezAvrtz speed 12: $n candidate plans begin an extended turn it cannot complete next turn";

    if (extendingCandidates(extendedGame('Omega', 12)) === 0) $problems[] = 'Omega speed 12: no candidate plan begins an extended turn (the control)';
} catch (Throwable $e) {
    $problems[] = get_class($e) . ': ' . $e->getMessage() . ' @' . basename($e->getFile()) . ':' . $e->getLine();
}
echo json_encode($problems);

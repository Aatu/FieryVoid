<?php
/* For endpoints.php: the submit's active-ship check (OrderGuard::activeShipMismatch) on every shape the pages send -
   a ship id, -1 or "-1", a list or its JSON text - on either side. Prints a JSON list of problems ([] = all right). */
require_once dirname(__DIR__) . '/snapshot/bootstrap.php';

$problems = [];
foreach ([
    [-1, -1, false], [-1, [5], false], [-1, '-1', false], [[5], [5], false], [[5, 6], [6, 5], false], [5, [5], false],
    [[5], 5, false], [5, 5, false], [[5], '[5]', false], [[], -1, false],
    [5, 7, true], [[5, 6], [5], true], [[5], -1, true], [5, [], true], [[5], '[6]', true],
] as [$game, $posted, $want]) {
    $call = 'activeShipMismatch(' . json_encode($game) . ', ' . json_encode($posted) . ')';
    try {
        $got = OrderGuard::activeShipMismatch($game, $posted);
        if ($got !== $want) $problems[] = "$call = " . json_encode($got) . ', expected ' . json_encode($want);
    } catch (Throwable $e) {
        $problems[] = "$call threw " . get_class($e) . ': ' . $e->getMessage();
    }
}
echo json_encode($problems);

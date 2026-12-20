<?php
/* Gravity Net (Minbari Rogata, unit1, two nets): Pre-Firing's shot (calculateHitBase, fire) and, on a hit, the
   target's forced move (beforeDamage -> GravityNetHandler::getPrimaryGravNetPerTarget -> doGravityNetMove: a "prefire"
   movement order to the declared hex, written with Manager::insertSingleMovement). Each net's order pair as the client
   declares it: the shot ('gravitic') and the destination hex ('gravNetMoveHex'). The net's rolled 'gravityNetMove'
   note is put in as the Pre-Firing load reads it (onIndividualNotesLoaded, phase 5: moveDistance). */

/* $nets: list of [net index, mode, move distance, [x, y]] at unit2 ($target, 2 hexes ahead). */
function scGravNet(string $target, array $nets): array
{
    return ['preFiring' => true,
        'loaded' => function (TacGamedata $gd) use ($nets) {
            foreach ($nets as [$n, , $dist]) scSystem($gd->getShipById(1), 'GravityNet', $n)->moveDistance = $dist;
        },
        'game' => function () use ($target, $nets) {
            $gd = scGame(2, [['Rogata', 1, 0, 0, 0, 5], [$target, 2, 2, 0, 3, 4]]);
            [$ship, $tgt] = $gd->ships;
            foreach ($nets as [$n, $mode, $dist, $hex]) {
                $net = scSystem($ship, 'GravityNet', $n);
                scNote($ship, $net, 2, 2, 'gravityNetMove', 'Gravity Net Max Move: ' . $dist, $dist);
                $net->changeFiringMode($mode);
                $shot = new FireOrder(++$GLOBALS['scenarioIds'], 'prefiring', $ship->id, $tgt->id, $net->id, -1, 2, $mode,
                    0, 0, 1, 0, 0, 0, 0, 'gravitic', -1);
                $move = new FireOrder(++$GLOBALS['scenarioIds'], 'prefiring', $ship->id, -1, $net->id, -1, 2, $mode,
                    0, 0, 1, 0, 0, $hex[0], $hex[1], 'gravNetMoveHex', -1);
                $net->setFireOrder($shot);
                $net->setFireOrder($move);
            }
            return $gd;
        }];
}

return [
    'gravnet-move' => scGravNet('Tethys', [[0, 1, 3, [4, 1]]]),
    'gravnet-larger-target' => scGravNet('Omega', [[0, 1, 3, [4, 1]]]),
    'gravnet-two-nets' => scGravNet('Tethys', [[0, 1, 2, [3, 0]], [1, 1, 5, [6, 1]]]),
    'gravnet-priority' => scGravNet('Tethys', [[0, 2, 2, [3, 0]], [1, 1, 5, [6, 1]]]),
];

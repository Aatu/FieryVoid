<?php
/* Reinforcement exits (allowReinforcements) and the gate's reactor loss: a reinforcement still in hyperspace
   declaring a jump point exit in Initial Orders (spawnExitVortices / openExitVortex: the deviation roll, the
   SpawnJumpPointExit put on the board, the scatter note, the moved declaration), and the Firing phase's manifest
   (stampExitManifests / stampArrivingReinforcements: the opener and its riders stamped with next turn's arrival, a
   berth on an opener that formed no exit refunded); a Shadow's phasing drive (SpawnJumpPointPhaseIn); a gate holding
   an exit (collectGateExits) for its riders, with the hold running out; a gate whose reactor is shot out this turn
   (destroyGateOnReactorLoss). */

/* A reinforcement unit: bought as one, still in hyperspace, riding $via (null: its own exit). */
function scReinforcement(BaseShip $ship, ?int $via = null): void
{
    $ship->reinforcement = true;
    $ship->arrivalTurn = null;
    $ship->arrivalVia = $via;
}

/* $ship's exit declaration on its JumpEngine this turn: the hex and the facing (mode = facing + 1), as saved. */
function scExitOrder(TacGamedata $gd, BaseShip $ship, int $x, int $y, int $facing): FireOrder
{
    $engine = JumpEngine::getUnitJumpEngines($ship)[0]; //a JumpEngine or a subclass (PhasingDrive)
    $o = new FireOrder(++$GLOBALS['scenarioIds'], 'normal', $ship->id, -1, $engine->id, -1, $gd->turn, $facing + 1,
        0, 0, 1, 0, 0, $x, $y, 'jumpexit', -1);
    $engine->setFireOrder($o);
    return $o;
}

/* unit1 ($opener, player 1) in hyperspace declaring an exit at (6,0); unit2 an Omega on the board (player 2);
   unit3 a Hyperion riding unit1; unit4 a Hyperion riding unit5, a reinforcement that declared nothing. */
function scExitGame(string $opener = 'Omega', bool $declare = true): array
{
    return ['initialOrders' => true, 'game' => function () use ($opener, $declare) {
        $gd = scGame(2, [[$opener, 1, -20, 0, 0, 5], ['Omega', 2, 0, 0, 3, 5], ['Hyperion', 1, -20, 0, 0, 5],
            ['Hyperion', 1, -20, 0, 0, 5], ['Hyperion', 1, -20, 0, 0, 5]]);
        $gd->rules = new GameRules(['allowReinforcements' => 1]);
        [$a, , $rider, $stranded, $silent] = $gd->ships;
        scReinforcement($a);
        scReinforcement($rider, $a->id);
        scReinforcement($stranded, $silent->id);
        scReinforcement($silent);
        if ($declare) scExitOrder($gd, $a, 6, 0, 3);
        return $gd;
    }];
}

/* A gate (unit1) holding an exit (unit3, a SpawnJumpPointExit) for $hold turns from turn 2; unit4 a Hyperion in
   hyperspace riding the gate. */
function scGateExit(int $turn, int $hold): callable
{
    return function () use ($turn, $hold) {
        $gd = scGame($turn, [['JumpgateCapital', 1, 0, 0, 0, 0], ['Omega', 2, 6, 0, 3, 0], ['SpawnJumpPointExit', 1, 1, 0, 0, 0],
            ['Hyperion', 1, -20, 0, 0, 5]]);
        $gd->rules = new GameRules(['allowReinforcements' => 1]);
        [$gate, , $vortex, $rider] = $gd->ships;
        scReinforcement($rider, $gate->id);
        $engine = scSystem($gate, 'JumpEngine');
        scNote($gate, $engine, 2, 2, $vortex->id, 'Vortex', '2,-1,');
        scNote($gate, $engine, 2, 2, $vortex->id, 'VortexHold', "$hold,1"); //hold, winner
        return $gd;
    };
}

/* A gate (unit1) whose Reactor is destroyed this turn; with $vortex, holding an entrance (unit3) as well. */
function scGateReactor(bool $vortex, bool $earlier = false): callable
{
    return function () use ($vortex, $earlier) {
        $gd = scGame(3, [['JumpgateCapital', 1, 0, 0, 0, 0], ['Omega', 2, 6, 0, 3, 0], ['SpawnJumpPoint', 1, 1, 0, 0, 0]]);
        [$gate, , $jp] = $gd->ships;
        $reactor = scSystem($gate, 'Reactor');
        scDamage($gd, $gate, $reactor, $earlier ? 2 : 3, true);
        if ($vortex) {
            $engine = scSystem($gate, 'JumpEngine');
            scNote($gate, $engine, 2, 2, $jp->id, 'Vortex', '2,-1,');
            scNote($gate, $engine, 2, 2, $jp->id, 'VortexHold', '3,1');
        }
        return $gd;
    };
}

return [
    'exit-opens' => scExitGame(),
    'exit-none-declared' => scExitGame('Omega', false),
    'exit-phasing-drive' => scExitGame('ShadowDestroyer'),
    'gate-exit-held' => scGateExit(2, 3),
    'gate-exit-last-turn' => scGateExit(3, 1),
    'gate-reactor-lost' => scGateReactor(false),
    'gate-reactor-lost-holding-vortex' => scGateReactor(true),
    'gate-reactor-lost-earlier' => scGateReactor(false, true),
];

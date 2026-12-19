<?php
/**
 * The orders a player owes now, made by the CPU opponent's deciders (as tests/server/snapshot/record.php does): the
 * endpoint suite POSTs them to gamedata.php as the client would. Reads the real (lab) database; writes nothing.
 *
 *   php orders.php <gameid> <userid>   -> {"owes":bool,"turn":..,"phase":..,"activeship":..,"ships":"<json text>"}
 */
require_once dirname(__DIR__) . '/snapshot/bootstrap.php';

[$self, $gameid, $userid] = $argv + [null, 0, 0];
$gameid = (int)$gameid;
$userid = (int)$userid;

$plain = snapshotDBManager(snapshotRealConnection());
Manager::setDBManager($plain);
$gd = $plain->getTacGamedata($userid, $gameid);

$out = ['owes' => false, 'turn' => (int)$gd->turn, 'phase' => (int)$gd->phase, 'activeship' => $gd->activeship, 'status' => $gd->status];
if ($gd->status === 'ACTIVE' && TacticalAI::owes($gd, $userid)) {
    $seat = ['playerid' => $userid, 'cpu' => ['level' => 'normal', 'seed' => 1]];
    $phase = (int)$gd->phase;
    $entries = null;
    try {
        if ($phase == -1) $entries = DeployDecider::orders($gd, $userid, $seat);
        else if ($phase == 1) $entries = TacticalAI::initialOrders($gd, $userid, $seat);
        else if ($phase == 2) $entries = MoveDecider::orders($gd, $userid, $seat, [], null);
        else if ($phase == 5) $entries = TacticalAI::preFiring($gd, $userid, $seat);
        else if ($phase == 3) $entries = FireDecider::orders($gd, $userid, $seat);
    } catch (Throwable $e) {
        $out['deciderError'] = get_class($e) . ': ' . $e->getMessage();
    }
    if ($entries === null) $entries = AIFallback::orders($gd, $userid);
    $out['owes'] = true;
    $out['ships'] = json_encode($entries, JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
}
echo json_encode($out);

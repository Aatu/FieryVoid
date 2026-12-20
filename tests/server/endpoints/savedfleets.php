<?php
/**
 * SAVED FLEETS, included by endpoints.php (uses its call(), fail(), $p1, $p2, $notes).
 *
 * Saves fleets through saveFleet.php built the way the lobby builds them (ajaxInterface.constructSavedShips) from the
 * REAL blueprints the lobby loads (source/public/static/json - generate them first, see run.sh), then reads them back
 * through getSavedFleets.php / loadSavedFleet.php and checks that what was saved is what loads:
 *   - every unit, its class and name (quotes, unicode, HTML), lobby-style TEXT ids ("1797792882247hg3x1") - also two
 *     ids that share their millisecond, as a just-loaded fleet's ids do (gamedata.doLoadFleet mints them in one loop);
 *   - a flight's size, ship and fighter missile loads, a unit enhancement and an officer, a per-system enhancement,
 *     a reinforcement flag, a bulk of mines, pre-battle damage and a destroyed system;
 *   - the fleet's name, points and public flag; the public toggle and delete, and that the other player can do neither.
 */

/** Every blueprint unit the lobby can buy: [faction, unit] pairs, read once. */
function sfBlueprints(): array
{
    static $all = null;
    if ($all !== null) return $all;
    $all = [];
    $dir = __DIR__ . '/../../../source/public/static/json';
    foreach (glob("$dir/*.json") ?: [] as $file) {
        $d = json_decode((string)file_get_contents($file), true);
        if (!is_array($d)) continue;
        foreach ($d as $faction => $units) if (is_array($units)) foreach ($units as $u) if (is_array($u) && isset($u['phpclass'])) $all[] = [$faction, $u];
    }
    if (!$all) fail("saved fleets: no blueprints in $dir (generate the static ship files first)");
    return $all;
}

function sfList($v): array { return is_array($v) ? array_values($v) : []; }

/** getSavedFleets.php's row for list $id, or null. */
function sfListed(Client $c, int $id, string $label): ?array
{
    $mine = call($c, $label, 'GET', 'getSavedFleets.php');
    foreach ((is_array($mine) && isset($mine['fleets']) ? $mine['fleets'] : (array)$mine) as $f) if (is_array($f) && (int)($f['id'] ?? 0) === $id) return $f;
    return null;
}

/** The first blueprint unit $pred accepts (it gets the unit), or null. */
function sfPick(string $what, callable $pred): ?array
{
    foreach (sfBlueprints() as [$faction, $u]) if ($pred($u)) return $u;
    fail("saved fleets: no blueprint unit $what");
    return null;
}

/** A lobby id: Date.now() + 5 random base-36 letters (gamelobby.ts updateFleet). $ms: the millisecond part, to share it. */
function sfId(?string $ms = null): string
{
    //A shared millisecond collides under (int) only when the letters start with a letter ((int) stops there), so those do.
    return ($ms ?? (string)(int)(microtime(true) * 1000)) . ($ms === null ? '' : 'x') . substr(str_shuffle('abcdefghijklmnopqrstuvwxyz0123456789'), 0, $ms === null ? 5 : 4);
}

/** One saved-fleet row from a blueprint, as constructSavedShips builds it. $o: name, id, take {enhID: n}, sysEnh rows,
    preBattleDamage, flightSize, reinforcement, bulkBuy. */
function sfRow(Client $c, array $bp, array $o = []): array
{
    $flight = !empty($bp['flight']);
    $size = $flight ? (int)($o['flightSize'] ?? $bp['flightSize'] ?? 1) : 0;
    $row = ['phpclass' => $bp['phpclass'], 'userid' => $c->userid, 'team' => 1, 'id' => $o['id'] ?? sfId(),
        'name' => $o['name'] ?? ($bp['name'] ?: $bp['shipClass']), 'pointCostEnh' => 0, 'pointCostEnh2' => 0];
    if (isset($o['bulkBuy'])) $row['bulkBuy'] = $o['bulkBuy'];
    if (!empty($o['reinforcement'])) $row['reinforcement'] = true;
    $systems = [];
    foreach (sfList($bp['systems'] ?? []) as $sys) {
        if ($flight) {
            $fs = [];
            foreach (sfList($sys['systems'] ?? []) as $f) {
                $ammo = [];
                foreach (($f['missileArray'] ?? []) as $k => $m) {
                    $ammo[$k] = $m['amount'];
                    $row['pointCostEnh2'] += ($m['cost'] ?? 0) * $m['amount'] * $size;
                }
                $fs[$f['id']] = ['id' => $f['id'], 'fireOrders' => [], 'ammo' => $ammo, 'individualNotesTransfer' => []];
            }
            $systems[$sys['id']] = ['id' => $sys['id'], 'systems' => $fs, 'individualNotesTransfer' => []];
        } else {
            $ammo = [];
            foreach (($sys['missileArray'] ?? []) as $k => $m) {
                $ammo[$k] = $m['amount'];
                $row['pointCostEnh2'] += ($m['cost'] ?? 0) * $m['amount'];
            }
            $systems[$sys['id']] = ['id' => $sys['id'], 'power' => [], 'fireOrders' => [], 'ammo' => $ammo, 'individualNotesTransfer' => []];
        }
    }
    $row['systems'] = $systems;
    if ($flight) $row['flightSize'] = $size;
    $opts = $bp['enhancementOptions'] ?? [];
    foreach ($opts as &$opt) if (isset($o['take'][$opt[0]])) {
        $opt[2] = $o['take'][$opt[0]];
        $row['pointCostEnh'] += $opt[4] * $opt[2];
    }
    unset($opt);
    $row['enhancementOptions'] = $opts;
    if (!empty($o['preBattleDamage'])) $row['preBattleDamage'] = $o['preBattleDamage'];
    if (!empty($o['sysEnh'])) $row['systemEnhancements'] = $o['sysEnh'];
    return $row;
}

/** Saves $rows as fleet $name, finds it in getSavedFleets.php and loads it. Returns [listRow, loadReply] or nulls. */
function sfSaveAndLoad(Client $c, string $label, string $name, array $rows, int $points, bool $public = false): array
{
    $r = call($c, "save fleet: $label", 'POST', 'saveFleet.php', ['name' => $name, 'userid' => $c->userid, 'points' => $points,
        'isPublic' => $public, 'ships' => json_encode($rows)]);
    if (!is_array($r) || empty($r['listId'])) { fail("save fleet: $label: no listId: " . json_encode($r)); return [null, null]; }
    $listid = (int)$r['listId'];
    $row = sfListed($c, $listid, "saved fleets: $label");
    if ($row === null) fail("saved fleets: $label: list $listid is not in getSavedFleets.php");
    else {
        if ((string)$row['name'] !== stored($name)) fail("saved fleets: $label: name " . json_encode($row['name']) . ", saved " . json_encode($name));
        if ((int)$row['points'] !== $points) fail("saved fleets: $label: points " . json_encode($row['points']) . ", saved $points");
        if ((bool)$row['isPublic'] !== $public) fail("saved fleets: $label: isPublic " . json_encode($row['isPublic']));
    }
    $load = call($c, "load fleet: $label", 'POST', 'loadSavedFleet.php', ['listid' => $listid, 'includeDamage' => true, 'includeCriticals' => true]);
    if (!is_array($load) || empty($load['success'])) { fail("load fleet: $label: " . json_encode($load)); return [$row, null]; }
    if (count($load['ships'] ?? []) !== count($rows))
        fail("load fleet: $label: " . count($load['ships'] ?? []) . " units loaded, " . count($rows) . " saved");
    return [$row + ['listid' => $listid], $load];
}

/** The loaded unit named $name (names are unique per test fleet). */
function sfUnit(?array $load, string $name): ?array
{
    $want = stored($name) ?: 'NAMELESS UNIT'; //stored without emoji; a name that was only emoji gets the server's stand-in
    foreach (($load['ships'] ?? []) as $s) if ((string)($s['name'] ?? '') === $want) return $s;
    fail("load fleet: no unit named " . json_encode($name) . ' came back');
    return null;
}

function sfTaken(?array $unit, string $enhID): int
{
    foreach (($unit['enhancementOptions'] ?? []) as $opt) if (($opt[0] ?? null) === $enhID) return (int)$opt[2];
    return 0;
}

/** Ammo of the first missile system: system id => [mode => amount]. */
function sfAmmo(?array $unit): array
{
    $out = [];
    foreach (sfList($unit['systems'] ?? []) as $sys) {
        foreach (($sys['missileArray'] ?? []) as $k => $m) $out[$sys['id']][$k] = $m['amount'];
        foreach (sfList($sys['systems'] ?? []) as $f) foreach (($f['missileArray'] ?? []) as $k => $m) $out['f' . $f['id']][$k] = $m['amount'];
    }
    return $out;
}

/* ---------------------------------------------------------------------------------------------------------------- */

$noFlight = fn($u) => empty($u['flight']) && empty($u['mine']) && empty($u['base']) && empty($u['osat']);
$hasMissiles = function ($u) { foreach (sfList($u['systems'] ?? []) as $s) if (!empty($s['missileArray'])) return true; return false; };
$plainEnh = function ($u) { foreach (($u['enhancementOptions'] ?? []) as $o) if (count($o) === 7 && $o[3] > 0 && strpos($o[0], 'OFF_') !== 0) return $o[0]; return null; };
$officer = function ($u) { foreach (($u['enhancementOptions'] ?? []) as $o) if ($o[0] === 'OFF_TECH' && $o[3] > 0) return $o[0]; return null; };

$missileShip = sfPick('with missiles, an enhancement and an Expert Technician', fn($u) => $noFlight($u) && $hasMissiles($u) && $plainEnh($u) && $officer($u));
$refitShip = sfPick('with a per-system enhancement offer', fn($u) => $noFlight($u) && !empty($u['systemEnhancementOffers']));
$missileFlight = sfPick('flight with fighter missiles', function ($u) {
    if (empty($u['flight'])) return false;
    foreach (sfList($u['systems'] ?? []) as $s) foreach (sfList($s['systems'] ?? []) as $f) if (!empty($f['missileArray'])) return true;
    return false;
});
$mine = sfPick('mine', fn($u) => !empty($u['mine']));

if ($missileShip && $refitShip && $missileFlight && $mine) {
    $stamp = date('His');

    // 1. one of everything a lobby fleet carries
    $names = ['missile' => 'Ammo "Ship" <b>Ä</b>', 'refit' => "Refit O'Brien", 'flight' => 'Flight 🚀', 'emoji' => '🚀', 'mine' => 'Mines', 'late' => 'Late arrival'];
    $offer = $refitShip['systemEnhancementOffers'][0]; // [enhID, limit, price, priceStep, systemid]
    $refitSys = null;
    foreach (sfList($refitShip['systems']) as $s) if ((int)$s['id'] === (int)$offer[4]) $refitSys = $s;
    $dmgSys = null; // a system of the missile ship (not a launcher) to scratch
    foreach (sfList($missileShip['systems']) as $s) if (empty($s['missileArray']) && (int)($s['maxhealth'] ?? 0) > 3) { $dmgSys = $s; break; }
    $plain = $plainEnh($missileShip);
    $rows = [
        sfRow($p1, $missileShip, ['name' => $names['missile'], 'take' => [$plain => 1, 'OFF_TECH' => 1],
            'preBattleDamage' => $dmgSys ? ['sys' => [(string)$dmgSys['id'] => ['d' => 2, 'k' => 0]]] : []]),
        sfRow($p1, $refitShip, ['name' => $names['refit'],
            'sysEnh' => [[$offer[0], $offer[0], 1, $offer[1], $offer[2], $offer[3], $offer[4], $refitSys['name'] ?? '']]]),
        sfRow($p1, $missileFlight, ['name' => $names['flight'], 'flightSize' => 3, 'preBattleDamage' => ['ftr' => ['1' => ['d' => 1]]]]),
        sfRow($p1, $mine, ['name' => $names['mine'], 'bulkBuy' => 3]),
        sfRow($p1, $missileShip, ['name' => $names['late'], 'reinforcement' => true]),
        sfRow($p1, $mine, ['name' => $names['emoji']]),
    ];
    $fleetName = "EP fleet \"all\" <i>Ä</i> 'x' 🚀 $stamp";
    [$list, $load] = sfSaveAndLoad($p1, 'one of everything', $fleetName, $rows, 4321);
    if ($load) {
        $sentAmmo = sfAmmo(['systems' => $missileShip['systems']]);
        $u = sfUnit($load, $names['missile']);
        if ($u) {
            if (($u['phpclass'] ?? '') !== $missileShip['phpclass']) fail('load fleet: the missile ship came back as ' . ($u['phpclass'] ?? '?'));
            if (sfTaken($u, $plain) !== 1) fail("load fleet: enhancement $plain is " . sfTaken($u, $plain) . ', saved 1');
            if (sfTaken($u, 'OFF_TECH') !== 1) fail('load fleet: the Expert Technician is ' . sfTaken($u, 'OFF_TECH') . ', saved 1');
            $gotAmmo = array_intersect_key(sfAmmo($u), $sentAmmo);
            if ($gotAmmo != $sentAmmo) fail('load fleet: missile loads ' . json_encode($gotAmmo) . ', saved ' . json_encode($sentAmmo));
            if ($dmgSys && (int)($u['preBattleDamage']['sys'][(string)$dmgSys['id']]['d'] ?? 0) !== 2)
                fail('load fleet: system ' . $dmgSys['id'] . ' damage ' . json_encode($u['preBattleDamage'] ?? null) . ', saved 2');
            if (!empty($u['reinforcement'])) fail('load fleet: an ordinary unit came back as a reinforcement');
        }
        $u = sfUnit($load, $names['refit']);
        if ($u) {
            $got = 0;
            foreach (($u['systemEnhancements'] ?? []) as $r) if (($r[0] ?? '') === $offer[0] && (int)($r[6] ?? -1) === (int)$offer[4]) $got = (int)$r[2];
            if ($got !== 1) fail("load fleet: per-system enhancement {$offer[0]} on system {$offer[4]} is $got, saved 1 (" . json_encode($u['systemEnhancements'] ?? null) . ')');
        }
        $u = sfUnit($load, $names['flight']);
        if ($u) {
            if ((int)($u['flightSize'] ?? 0) !== 3) fail('load fleet: flight size ' . json_encode($u['flightSize'] ?? null) . ', saved 3');
            if (!sfAmmo($u)) fail('load fleet: the flight came back without missile loads');
            if ((int)($u['preBattleDamage']['ftr']['1']['d'] ?? 0) !== 1) fail('load fleet: fighter 1 damage ' . json_encode($u['preBattleDamage'] ?? null) . ', saved 1');
        }
        $u = sfUnit($load, $names['mine']);
        if ($u && (int)($u['bulkBuy'] ?? 0) !== 3) fail('load fleet: the mines came back as a bulk of ' . json_encode($u['bulkBuy'] ?? null) . ', saved 3');
        sfUnit($load, $names['emoji']);
        $u = sfUnit($load, $names['late']);
        if ($u && empty($u['reinforcement'])) fail('load fleet: the reinforcement came back front-line');
        // the four load toggles
        foreach ([[false, false], [true, false], [false, true]] as [$dmg, $crit])
            call($p1, 'load fleet: one of everything, damage ' . json_encode($dmg) . ' criticals ' . json_encode($crit), 'POST', 'loadSavedFleet.php',
                ['listid' => $list['listid'], 'includeDamage' => $dmg, 'includeCriticals' => $crit]);
    }

    // 2. a just-loaded fleet saved again: its ids share one millisecond (doLoadFleet mints them in one loop)
    $ms = (string)(int)(microtime(true) * 1000);
    $rows = [];
    foreach (['Twin A', 'Twin B', 'Twin C'] as $n) $rows[] = sfRow($p1, $missileShip, ['name' => $n, 'id' => sfId($ms)]);
    [$list2, $load2] = sfSaveAndLoad($p1, 'ids sharing a millisecond', "EP twins $stamp", $rows, 900, true);
    if ($load2) foreach (['Twin A', 'Twin B', 'Twin C'] as $n) sfUnit($load2, $n);

    // 3. ownership: the other player may load a public fleet, but neither toggle nor delete it; the owner can do both
    if ($list2) {
        $id = $list2['listid'];
        call($p2, 'load a public fleet (not the owner)', 'POST', 'loadSavedFleet.php', ['listid' => $id]);
        call($p2, 'toggle a fleet (not the owner)', 'POST', 'changeAvailabilityFleet.php', ['id' => $id], 'json', true, true);
        call($p2, 'delete a fleet (not the owner)', 'POST', 'deleteSavedFleet.php', ['id' => $id], 'json', true, true);
        $still = sfListed($p1, $id, 'saved fleets after the other player tried');
        if ($still === null) fail('saved fleets: the other player deleted a fleet that is not theirs');
        elseif (!(bool)$still['isPublic']) fail('saved fleets: the other player made a fleet that is not theirs private');
        call($p1, 'make the fleet private', 'POST', 'changeAvailabilityFleet.php', ['id' => $id]);
        $after = sfListed($p1, $id, 'saved fleets after the toggle');
        if ($after === null || (bool)$after['isPublic']) fail('saved fleets: the owner\'s toggle did not make the fleet private: ' . json_encode($after));
    }
    foreach (array_filter([$list, $list2]) as $l) {
        call($p1, "delete fleet {$l['listid']}", 'POST', 'deleteSavedFleet.php', ['id' => $l['listid']]);
        if (sfListed($p1, $l['listid'], 'saved fleets after the delete') !== null) fail("saved fleets: fleet {$l['listid']} is still listed after its delete");
    }

    // 4. what saveFleet.php must refuse without a PHP error: no units, a bogus class
    $r = call($p1, 'save an empty fleet', 'POST', 'saveFleet.php', ['name' => "EP empty $stamp", 'userid' => $p1->userid, 'points' => 0, 'isPublic' => false, 'ships' => '[]'], 'json', true, true);
    if (!is_array($r) || !isset($r['error'])) fail('save fleet: an empty fleet was saved: ' . json_encode($r));
    $r = call($p1, 'save a bogus class', 'POST', 'saveFleet.php', ['name' => "EP bogus $stamp", 'userid' => $p1->userid, 'points' => 0, 'isPublic' => false,
        'ships' => json_encode([['phpclass' => 'NoSuchShip', 'id' => sfId(), 'name' => 'x', 'systems' => []]])], 'json', true, true);
    if (!is_array($r) || !isset($r['error'])) fail('save fleet: a bogus class was saved: ' . json_encode($r));
}

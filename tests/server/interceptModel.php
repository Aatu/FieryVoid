<?php
/**
 * What the CPU opponent thinks the enemy's interceptors will do to a volley (source/server/ai/InterceptModel.php), on boards built in
 * memory. No database. Run in the PHP container:
 *
 *     docker compose exec -w /usr/src/current php php tests/server/interceptModel.php
 *
 *   1. the rules, one at a time, against figures worked out here;
 *   2. resolve() against a brute-force search written here (every Chaff Launcher and Water Caster at every hex, one after another);
 *   3. what must not matter or change: asking twice, the board, the order of the shots (but for ties between hexes);
 *   4. every volley's value, and whole fire decisions, against tests/server/data/interceptModel.json.
 *
 *   5. the values kept between the plans of one combat pivot decision (InterceptModel::$shared): the same answers with and without.
 *
 * Prints each check and exits 1 on a failure. --record writes the file of part 4 again: only for a change of the predictions made on
 * purpose, said so in the commit message.
 */
$root = dirname(__DIR__, 2);
ini_set('memory_limit', '1024M');
require_once $root . '/source/autoload.php';
require_once __DIR__ . '/support/aiBoard.php';
set_error_handler(function ($no, $message, $file, $line) { throw new ErrorException($message, 0, $no, $file, $line); });

$failed = 0;
function check($what, $ok, $detail = '') {
    global $failed;
    echo ($ok ? 'ok   ' : 'FAIL ') . $what . (!$ok && $detail !== '' ? " - $detail" : '') . "\n";
    if (!$ok) $failed++;
}
function same($a, $b) { return abs($a - $b) < 1e-9; }
function intercepts(array $rows) { return array_map(function ($row) { return $row['order']->totalIntercept; }, $rows); }
function unitOf(AIView $view, $class) {
    foreach ($view->gamedata->ships as $unit) if ($unit instanceof $class) return $unit;
    throw new Exception("no $class on the board");
}
function only(array $entries, callable $keep) { return array_values(array_filter($entries, $keep)); }

const ATTACKERS = array('Omega', 'Hyperion', 'Tethys', 'OlympusAM', 'AuroraStarfury', 'Gquan');
//each family of defences InterceptModel knows, and ships and a flight with none of them
const DEFENDERS = array(
    'Chaff Launchers' => array('BrixadiiWarshipEscort', 'BrixadiiWarship2108', 'BrixadiiPoliceEscort'),
    'Water Casters' => array('MakarSraeloonRefit', 'QomYominAuxDestroyer', 'MakarNiskanRefit'),
    'Sand Casters' => array('PolarenAkrynev', 'PolarenArimetEscort'),
    'Flak Cannons' => array('GromeAdrinaAM', 'GromeGralacAM'),
    'Flak Arrays' => array('FlameOfPurityGCAM', 'KobolMercury'),
    'CIDS and ACIDS' => array('CraytanAprinan', 'CraytanCrimur'),
    'Scatterguns' => array('Erlorra', 'fwellgonAM', 'DroftaN'),
    'Interdictors' => array('HyachAlichiKav', 'HyachEvirolKon'),
    'Guardian Arrays' => array('Balvarin', 'Adira'),
    'ordinary interceptors' => array('Omega', 'Hyperion', 'AuroraStarfury'),
);

// ---------------------------------------------------------------- 1. the rules

$view = AiBoard::view(ATTACKERS, DEFENDERS['ordinary interceptors'], 8, 3);
$model = new InterceptModel($view);
$omega = null;
foreach ($view->enemies() as $enemy) if ($enemy instanceof Omega) $omega = $enemy;
$volley = AiBoard::volley($view, $omega);

check('no shots: worth nothing, no orders', $model->value($omega, array()) == 0 && $model->resolve($omega, array()) === array());

//a lone direct shot: each interceptor that may act on it gives its rating less one for every interceptor before it, until no chance is left
$plain = only($volley, function ($e) { return !$e['weapon']->uninterceptable && !$e['weapon']->doNotIntercept && !$e['weapon']->ballistic && $e['shot']['orders'] == 1; });
check('a lone direct shot: there is one to try', count($plain) > 0);
$wrong = array();
foreach ($plain as $entry) {
    $order = $model->orders($omega, array($entry))[0]['order'];
    $left = $order->needed;
    $before = 0;
    $total = 0;
    foreach ($model->defenders($omega) as $weapon) {
        if (!Firing::isLegalIntercept($view->gamedata, $weapon, $order)) continue;
        for ($gun = 0; $gun < $weapon->guns; $gun++) {
            $cut = max(0, $weapon->intercept - (($entry['weapon']->noInterceptDegradation) ? 0 : $before)) * 5;
            if ($cut <= 0 || $left - $total <= 0) continue;
            $total += $cut;
            $before++;
        }
    }
    $got = $model->resolve($omega, array($entry))[0]['order'];
    if (!same($got->totalIntercept, $total) || $got->numInterceptors !== $before) $wrong[] = get_class($entry['weapon']) . ": {$got->totalIntercept} for $total";
}
check('a lone direct shot: every interceptor in arc, each 5% less than the one before', $wrong === array(), implode(', ', $wrong));

//the same shot as a missile: no interceptor takes less for the ones before it
$racks = array();
foreach ($view->myUnits() as $unit) foreach ($view->mounts($unit) as $mount) if ($mount['weapon'] instanceof AmmoMissileRackS) $racks[] = array($unit, $mount['weapon']);
check('a lone missile: there is a launcher to try', count($racks) > 0);
list($unit, $rack) = $racks[0];
$missile = array('unit' => $unit, 'weapon' => $rack, 'ballistic' => true, 'shot' => array('mode' => (int)$rack->firingMode, 'chance' => 500, 'perHit' => 10, 'orders' => 1,
    'shots' => 1, 'damageclass' => 'Standard', 'hitLoc' => null));
$row = $model->resolve($omega, array($missile))[0]['order'];
$total = 0;
$count = 0;
foreach ($model->defenders($omega) as $weapon) {
    if (!Firing::isLegalIntercept($view->gamedata, $weapon, $row)) continue;
    $total += $weapon->intercept * 5 * $weapon->guns;
    $count += $weapon->guns;
}
check('a lone missile: every interceptor in arc at its full rating', $count > 1 && same($row->totalIntercept, $total) && $row->numInterceptors === $count, "{$row->totalIntercept} for $total");

//of two missiles alike the interceptors go to the first; called at a system, the second is worth a tenth more to stop and draws them
$pair = array();
foreach (array_slice($racks, 0, 2) as list($unit, $rack)) $pair[] = array('unit' => $unit, 'weapon' => $rack) + $missile;
foreach ($pair as $i => $entry) $pair[$i]['shot']['chance'] = 90;
$plainPair = intercepts((new InterceptModel($view))->resolve($omega, $pair));
$pair[1]['shot']['calledSystem'] = 1;
$calledPair = intercepts((new InterceptModel($view))->resolve($omega, $pair));
check('a called shot draws the interceptors', count($pair) === 2 && $plainPair[0] > $plainPair[1] && $calledPair[1] > $calledPair[0], json_encode(array($plainPair, $calledPair)));

$lasers = only($volley, function ($e) { return $e['weapon']->uninterceptable; });
check('a laser: ordinary interceptors do nothing to it', count($lasers) > 0 && array_sum(intercepts($model->resolve($omega, $lasers))) == 0);

//each interceptor stops one shot: many shots together lose no more than its guns can take
$guns = array_sum(array_map(function ($w) { return $w->guns; }, $model->defenders($omega)));
$used = array_sum(array_map(function ($row) { return $row['order']->numInterceptors; }, $model->resolve($omega, $plain)));
check('a whole volley: no more interceptions than guns to make them', $used > 0 && $used <= $guns, "$used of $guns");
$alone = 0;
foreach ($plain as $entry) $alone += $model->value($omega, array($entry));
check('a whole volley: shots together lose less than each alone', $model->value($omega, $plain) > $alone);

//Chaff Launchers: from one hex, the best launcher order covers every shot of the volley, lasers too; destroyed launchers do nothing
$view = AiBoard::view(array('Omega'), array('BrixadiiWarship2108'), 8, 3);
$target = unitOf($view, 'BrixadiiWarship2108');
$lasers = only(AiBoard::volley($view, $target), function ($e) { return $e['weapon']->uninterceptable; });
$model = new InterceptModel($view);
$with = intercepts($model->resolve($target, $lasers));
check('chaff: lasers from its hex are all cut by at least 10%', count($lasers) > 0 && min($with) >= 10, implode(',', $with));
$launchers = only($target->systems, function ($s) { return $s instanceof NexusChaffLauncher; });
foreach ($launchers as $launcher) $launcher->damage = array(new DamageEntry(-1, $target->id, -1, AiBoard::TURN - 1, $launcher->id, 10, 0, 0, -1, true, false, ''));
$gone = (new InterceptModel($view))->resolve($target, $lasers);
foreach ($launchers as $launcher) $launcher->damage = array();
check('chaff: a destroyed launcher cuts nothing', count($launchers) > 0 && array_sum(intercepts($gone)) == 0);
$loaded = array_map(function ($l) { return $l->turnsloaded; }, $launchers);
foreach ($launchers as $launcher) $launcher->turnsloaded = 0;
$empty = (new InterceptModel($view))->resolve($target, $lasers);
foreach ($launchers as $i => $launcher) $launcher->turnsloaded = $loaded[$i];
check('chaff: an unloaded launcher cuts nothing', array_sum(intercepts($empty)) == 0);
//an order the bot can see is used where it stands: aimed at an empty hex, it neither covers the volley nor is tried elsewhere
foreach ($launchers as $launcher) $launcher->fireOrders[] = new FireOrder(-1, 'normal', $target->id, -1, $launcher->id, -1, AiBoard::TURN, 1, 100, 0, 1, 0, 0, 20, 20);
$elsewhere = (new InterceptModel($view))->resolve($target, $lasers);
foreach ($launchers as $launcher) $launcher->fireOrders = array();
check('chaff: a launcher seen firing at another hex cuts nothing', array_sum(intercepts($elsewhere)) == 0);

//a Water Caster takes the shot's own chance and damage down
$view = AiBoard::view(array('Omega', 'Hyperion'), array('MakarSraeloonRefit'), 8, 3);
$target = unitOf($view, 'MakarSraeloonRefit');
$volley = AiBoard::volley($view, $target);
$rows = (new InterceptModel($view))->resolve($target, $volley);
$cut = 0;
$raised = 0;
foreach ($rows as $row) {
    foreach ($volley as $entry) {
        if ($entry['weapon'] !== $row['entry']['weapon']) continue;
        if ($row['entry']['shot']['chance'] < $entry['shot']['chance']) $cut++;
        if ($row['entry']['shot']['chance'] > $entry['shot']['chance'] || $row['entry']['shot']['perHit'] > $entry['shot']['perHit']) $raised++;
    }
}
check('Water Caster: lowers the chance of shots, raises none', $cut > 0 && $raised === 0, "$cut cut, $raised raised");

//a free interceptor covers its friends
$view = AiBoard::view(ATTACKERS, DEFENDERS['Guardian Arrays'], 8, 3);
$model = new InterceptModel($view);
$target = unitOf($view, 'Adira');
$borrowed = only($model->defenders($target), function ($w) use ($target) { return $w->getUnit() !== $target; });
check('free interceptors: a friend\'s Guardian Arrays count, its ordinary guns do not', count($borrowed) > 0
    && count(only($borrowed, function ($w) { return !$w->freeintercept; })) === 0);

//the multiplied interceptors' dice
foreach (array('NexusCIDS' => 3, 'NexusACIDS' => 5, 'ScatterGun' => 4, 'LightScattergun' => 2) as $class => $mean) {
    $faces = InterceptModel::MULTIPLIED[$class];
    check("$class: its die's mean, a half rounded up, is $mean guns", (int)floor(array_sum($faces) / count($faces) + 0.5) === $mean);
}

// ---------------------------------------------------------------- 2. against brute force

/* What resolve() should answer, the long way: a fresh model for every question, real orders on the enemy's weapons. One launcher after
   another takes the hex that leaves the volley worth least, or stays unfired. */
function bruteForce(AIView $view, $target, array $entries) {
    $rows = function () use ($view, $target, $entries) {
        $model = new InterceptModel($view);
        $rows = $model->orders($target, $entries);
        $model->allocate($model->defenders($target), array_column($rows, 'order'));
        return $rows;
    };
    $worth = function (array $rows) use ($view) {
        $sum = 0;
        foreach ($rows as $row) $sum += $view->damageAfter($row['entry']['shot'], $row['entry']['weapon'], $row['order']->totalIntercept);
        return $sum;
    };
    $casters = array();
    if (!($target instanceof FighterFlight) && !$target->isDisabled() && count($entries) > 0) {
        foreach ($target->systems as $system) {
            if (!($system instanceof NexusChaffLauncher) && !($system instanceof NexusWaterCaster)) continue;
            if (count($system->fireOrders) === 0 && !$system->isDestroyed() && !$system->isOfflineOnTurn($view->turn) && $view->loaded($system)) $casters[] = $system;
        }
    }
    $hexes = array();
    foreach ($entries as $entry) $hexes[$entry['unit']->getHexPos()->q . ',' . $entry['unit']->getHexPos()->r] = $entry['unit']->getHexPos();
    foreach ($casters as $caster) {
        $choices = array(array($worth($rows()), array()));
        foreach ($hexes as $hex) {
            if (!$view->onArcHex($target, $caster, $hex)) continue;
            $order = new FireOrder(-1, 'normal', $target->id, -1, $caster->id, -1, $view->turn, 1, 100, 0, 1, 0, 0, $hex->q, $hex->r);
            $caster->fireOrders = array($order);
            $choices[] = array($worth($rows()), array($order));
        }
        $pick = $choices[0];
        foreach ($choices as $choice) if ($choice[0] < $pick[0] - 1e-9) $pick = $choice;
        $caster->fireOrders = $pick[1];
    }
    $out = $rows();
    foreach ($casters as $caster) $caster->fireOrders = array();
    return array($worth($out), $out);
}

function figures(array $rows) {
    return array_map(function ($row) {
        return array($row['order']->shooterid, $row['order']->weaponid, $row['order']->totalIntercept, $row['order']->numInterceptors, $row['entry']['shot']['chance'],
            $row['entry']['shot']['perHit']);
    }, $rows);
}

// ---------------------------------------------------------------- 3. and what must not matter; 4. gathered for the recording

$found = array('volleys' => array(), 'decisions' => array());
foreach (DEFENDERS as $family => $classes) {
    $tried = 0;
    $wrong = array('brute' => array(), 'order' => array(), 'again' => array(), 'board' => array());
    foreach (array(array(6, 1), array(10, 2), array(14, 3)) as list($distance, $seed)) {
        $view = AiBoard::view(ATTACKERS, $classes, $distance, $seed);
        $model = new InterceptModel($view);
        foreach ($view->enemies() as $target) {
            $whole = AiBoard::volley($view, $target);
            //the whole volley, every third shot, the first four, the last alone
            $parts = array($whole, only($whole, function ($e) use ($whole) { return array_search($e, $whole, true) % 3 === 0; }), array_slice($whole, 0, 4), array_slice($whole, -1));
            foreach ($parts as $n => $entries) {
                if (count($entries) === 0) continue;
                $name = "$family d$distance " . get_class($target) . " #$n";
                $before = AiBoard::orders($view->gamedata);
                $rows = $model->resolve($target, $entries);
                $value = $model->value($target, $entries);
                if (AiBoard::orders($view->gamedata) !== $before) $wrong['board'][] = $name;
                list($bruteValue, $bruteRows) = bruteForce($view, $target, $entries);
                if (!same($value, $bruteValue) || figures($rows) != figures($bruteRows)) $wrong['brute'][] = "$name: $value for $bruteValue";
                if ($model->value($target, $entries) !== $value || (new InterceptModel($view))->value($target, $entries) !== $value) $wrong['again'][] = $name;
                if (!same($model->value($target, array_reverse($entries)), $value)) $wrong['order'][] = $name;
                $found['volleys'][$name] = array('value' => round($value, 6), 'intercepts' => array_map(function ($x) { return round($x, 3); }, intercepts($rows)));
                $tried++;
            }
        }
    }
    check("$family: as brute force finds ($tried volleys)", $tried > 0 && $wrong['brute'] === array(), implode('; ', array_slice($wrong['brute'], 0, 3)));
    check("$family: the same asked again, and by a fresh model", $wrong['again'] === array(), implode('; ', array_slice($wrong['again'], 0, 3)));
    /* Not so against Chaff Launchers and Water Casters: of hexes that hurt a volley alike the first listed is taken, and the next launcher
       chooses on top of that. An answer kept for a volley must therefore be kept for its shots IN THEIR ORDER. */
    if ($family !== 'Chaff Launchers' && $family !== 'Water Casters') {
        check("$family: the order the shots are listed in does not matter", $wrong['order'] === array(), implode('; ', array_slice($wrong['order'], 0, 3)));
    } else if ($family === 'Chaff Launchers') {
        check("$family: the order the shots are listed in can matter (a tie between hexes)", count($wrong['order']) > 0);
    }
    check("$family: no order left on the board", $wrong['board'] === array(), implode('; ', array_slice($wrong['board'], 0, 3)));
}

// ---------------------------------------------------------------- 4. whole fire decisions

//Flights with thrust to spare make the bot price its whole fire plan at many facings (CombatPivotDecider).
const FLEET = array('Omega', 'NovaStarfury', 'Hyperion', 'AuroraStarfury', 'OlympusAM', 'NovaStarfury', 'Tethys', 'TigerStarfury');
$pricing = 0;
foreach (DEFENDERS as $family => $classes) {
    foreach (array(array(4, 2, 'hard'), array(6, 1, 'normal')) as list($distance, $seed, $level)) {
        $gamedata = AiBoard::make(FLEET, array_merge($classes, $classes), $distance, $seed);
        $entries = FireDecider::orders($gamedata, 1, array('playerid' => 1, 'cpu' => array('level' => $level, 'seed' => 1)));
        $pricing += CombatPivotDecider::$last['priced'];
        $found['decisions']["$family d$distance $level"] = array('orders' => md5(json_encode($entries)), 'summary' => FireDecider::$lastSummary);
    }
}
check("whole fire decisions: combat pivots are priced ($pricing facings)", $pricing > 100);

//The Thirdspace's combined shots, priced at many facings
$thirdspace = AiBoard::make(array('ShipSurgesphere', 'ShipBattleglobe', 'FtrAnemone', 'ShipTetraEscort', 'FtrUrchin'), DEFENDERS['Scatterguns'], 4, 2);
$entries = FireDecider::orders($thirdspace, 1, array('playerid' => 1, 'cpu' => array('level' => 'hard', 'seed' => 1)));
check('combined shots: planned, with combat pivots priced', strpos(FireDecider::$lastSummary, 'combined') !== false && CombatPivotDecider::$last['priced'] > 0, FireDecider::$lastSummary);
$found['decisions']['Thirdspace d4 hard'] = array('orders' => md5(json_encode($entries)), 'summary' => FireDecider::$lastSummary);

// ---------------------------------------------------------------- 5. values kept between the plans of one combat pivot decision

/* CombatPivotDecider prices the whole fire plan at each facing of each flight; InterceptModel::$shared keeps the volleys' values between
   those plans. Kept or worked out, the decision must be the same, and what is kept must be used. */
check('kept values: none outside a combat pivot decision', InterceptModel::$shared === null);
$used = 0;
$differ = array();
foreach (DEFENDERS as $family => $classes) {
    foreach (array(array(4, 5), array(8, 6)) as list($distance, $seed)) {
        $answers = array();
        foreach (array(true, false) as $keep) {
            $view = AiBoard::view(FLEET, $classes, $distance, $seed);
            InterceptModel::$sharing = $keep;
            InterceptModel::$reused = 0;
            try {
                $pivots = CombatPivotDecider::plan($view);
                $answers[] = json_encode(array($pivots, CombatPivotDecider::$last, FireDecider::planWorth($view, FireDecider::plan($view))));
            } finally {
                InterceptModel::$sharing = true;
            }
            if ($keep) $used += InterceptModel::$reused;
            else if (InterceptModel::$reused > 0) $differ[] = "$family d$distance: reused while off";
        }
        if ($answers[0] !== $answers[1]) $differ[] = "$family d$distance: {$answers[0]} for {$answers[1]}";
    }
}
check("kept values: the same pivots and plans with and without ($used reused)", $used > 1000 && $differ === array(), implode('; ', array_slice($differ, 0, 3)));
check('kept values: none left after the decision', InterceptModel::$shared === null);

//what must tell two volleys apart
$view = AiBoard::view(FLEET, DEFENDERS['Chaff Launchers'], 4, 5);
$model = new InterceptModel($view);
$target = unitOf($view, 'BrixadiiWarship2108');
$volley = AiBoard::volley($view, $target);
$flight = null;
foreach ($volley as $entry) if ($entry['unit'] instanceof FighterFlight) $flight = $entry['unit'];
$fresh = function (InterceptModel $model, $target, $entries) {
    InterceptModel::$shared = array();
    $model->value($target, $entries);
    return function ($target, $entries) use ($model) {
        $before = InterceptModel::$reused;
        $model->value($target, $entries);
        return InterceptModel::$reused > $before;
    };
};
$other = null;
foreach ($view->enemies() as $enemy) if ($enemy !== $target) $other = $enemy;
$ask = $fresh($model, $target, $volley);
check('kept values: the same volley again is reused', $ask($target, $volley));
check('kept values: not for another target', !$ask($other, $volley));
check('kept values: not for one shot fewer', !$ask($target, array_slice($volley, 1)));
check('kept values: not for the shots in another order (ties between hexes)', !$ask($target, array_reverse($volley)));
foreach (array('chance' => 1, 'perHit' => 0.001, 'orders' => 1) as $field => $more) {
    $changed = $volley;
    $changed[0]['shot'][$field] += $more;
    check("kept values: not for a shot with another $field", !$ask($target, $changed));
}
$changed = $volley;
$changed[0]['ballistic'] = true;
check('kept values: not for a ballistic shot in place of a direct one', !$ask($target, $changed));
$changed = $volley;
$changed[0]['weapon'] = $volley[count($volley) - 1]['weapon'];
$changed[0]['unit'] = $volley[count($volley) - 1]['unit'];
check('kept values: not for the same figures from another weapon', !$ask($target, $changed));
check('kept values: there is a flight in the volley', $flight !== null);
$pivot = new ReflectionMethod('CombatPivotDecider', 'pivot');
$added = $pivot->invoke(null, $view, $flight, true, 1);
check('kept values: not once a flight firing in it has pivoted', !$ask($target, $volley));
array_splice($flight->movement, -$added);
check('kept values: reused again once it is back', $ask($target, $volley));
//a combined shot (the Thirdspace's) lists its group's weapons, each with its whole ship: a key that wrote them out took longer than the value
$changed = $volley;
$changed[0]['shot']['members'] = array(array('unit' => $volley[0]['unit'], 'weapon' => $volley[0]['weapon']));
$changed[0]['shot']['primary'] = $changed[0]['shot']['members'][0];
check('kept values: a combined shot\'s list of weapons is left out of the key', $ask($target, $changed));
InterceptModel::$shared = null;

//a weapon with two modes, left in the other one
$view = AiBoard::view(array('Primus', 'Omega'), DEFENDERS['Chaff Launchers'], 6, 3);
$model = new InterceptModel($view);
$target = unitOf($view, 'BrixadiiWarship2108');
$volley = AiBoard::volley($view, $target);
$moded = only($volley, function ($e) { return count($e['weapon']->firingModes) > 1; });
$ask = $fresh($model, $target, $volley);
foreach ($moded as $entry) $entry['weapon']->changeFiringMode(((int)$entry['shot']['mode'] === 1) ? 2 : 1);
check("kept values: a reused value leaves each weapon in its shot's mode, as working it out does", count($moded) > 0 && $ask($target, $volley)
    && only($moded, function ($e) { return (int)$e['weapon']->firingMode !== (int)$e['shot']['mode']; }) === array());
InterceptModel::$shared = null;

//a decision that fails part way keeps nothing
$view = AiBoard::view(FLEET, DEFENDERS['Chaff Launchers'], 4, 5);
foreach ($view->enemies() as $enemy) $enemy->systems = array(null); //the plan cannot be made
$threw = false;
try { CombatPivotDecider::plan($view); } catch (Throwable $e) { $threw = true; }
check('kept values: none left after a decision that threw', $threw && InterceptModel::$shared === null);

// ---------------------------------------------------------------- the recording

$file = __DIR__ . '/data/interceptModel.json';
if (in_array('--record', $argv, true)) {
    file_put_contents($file, json_encode($found, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");
    echo "recorded " . count($found['volleys']) . " volleys and " . count($found['decisions']) . " decisions\n";
} else {
    $expected = json_decode(file_get_contents($file), true);
    $found = json_decode(json_encode($found), true); //as the file holds numbers
    foreach (array('volleys', 'decisions') as $part) {
        $changed = array();
        foreach ($expected[$part] + $found[$part] as $name => $ignored) if (($expected[$part][$name] ?? null) != ($found[$part][$name] ?? null)) $changed[] = $name;
        check(count($expected[$part]) . " recorded $part: unchanged", count($expected[$part]) > 0 && $changed === array(), count($changed) . ' changed: ' . implode('; ', array_slice($changed, 0, 5)));
    }
}

echo $failed ? "$failed failed\n" : "all passed\n";
exit($failed ? 1 : 0);

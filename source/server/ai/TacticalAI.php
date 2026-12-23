<?php declare(strict_types=1);
/**
 * CPU opponent - one bot makes one submission (TACTICAL_AI_PLAN.md section 3.2).
 *
 * The bot is a player: it loads the game as its own player would, decides, and submits through
 * Manager::submitShipsForPlayer - the body a browser's POST runs, line for line. Nothing in a
 * phase, handler or rule knows a bot is there (principle P1).
 *
 * A phase with a decider (Deployment, Initial Orders, Movement, Pre-Firing, Firing) plays its decision; a phase without
 * one plays the fallback (AIFallback), which is also what a refused decision is replaced with.
 *
 * A refusal is an AI defect and is logged as one (tac_ai_log, kind 'defect'). A bot refused
 * AIConfig::STALL_LIMIT times at the same point of the game surrenders its seat, so a human is
 * never left waiting on a broken bot (plan section 4, "stall guard").
 */
class TacticalAI
{
    /* Phases to play on the fallback although a decider exists. For the harnesses only (a ladder
       against "the bot without stage X", the hit-rate comparison of stage T3): nothing in the
       game sets it. */
    public static $without = array();

    //One line about the last Initial Orders decision, for tac_ai_log.
    public static $lastSummary = '';

    /* Play $seat's bot once, if it owes the game anything. $seat is a DBManager::getCpuSeats row.
       Returns array('status' => ..., 'error' => text or null):
         'idle'         nothing owed (not its turn, already submitted, game not running)
         'submitted'    one submission accepted
         'rejected'     the server refused the submission; logged, and counted towards the stall guard
         'surrendered'  the stall guard gave the seat up
         'pending'      stage T8: a Movement submission not finished by $deadline (a microtime(), null = none) - the units decided
                        so far are kept in tac_ai_state and the next play() of the same activation decides the rest and submits */
    public static function play(int $gameid, array $seat, int|float|null $deadline = null): array
    {
        $gameid = (int)$gameid;
        $botId = (int)$seat['playerid'];
        $db = Manager::getDBManager();

        $gamedata = $db->getTacGamedata($botId, $gameid);
        if (!$gamedata || !self::owes($gamedata, $botId)) return self::result('idle');

        $turn = $gamedata->turn;
        $phase = $gamedata->phase;
        $activeship = $gamedata->activeship;
        $at = $turn . ':' . $phase . ':' . json_encode($activeship);

        $state = $db->getAiState($gameid, $botId);
        $refusals = (isset($state['stall']['at']) && $state['stall']['at'] === $at) ? (int)$state['stall']['n'] : 0;

        if ($refusals >= AIConfig::STALL_LIMIT) {
            $ships = AIOrderBuilder::build(array_map(array('AIOrderBuilder', 'entry'), AIFallback::ownUnits($gamedata, $botId)), ShipVariant::versionsOf($gamedata->ships));
            unset($gamedata);
            $error = self::submit($gameid, $botId, $turn, $phase, $activeship, $ships, 'SURRENDERED');
            $db->aiLog($gameid, $botId, $turn, $phase, 'defect',
                'Gave the seat up after ' . $refusals . ' refused submissions.' . ($error === null ? '' : ' The surrender was refused too: ' . $error), AIConfig::LOG_CAP);
            return self::result($error === null ? 'surrendered' : 'rejected', $error);
        }

        /* The decision. A phase with a decider uses it; a phase without one, a decider that threw,
           and any retry after a refusal play the fallback (principle P3). Deciders so far:
           Deployment (stage T1a), Initial Orders (stage T3 - power and EW; masks $gamedata too),
           Movement (stage T1b - holds course, steers clear of terrain),
           Firing (stage T2 - direct fire; it masks $gamedata in place, as the view of the bot's
           own player, which is why the fallback below reads nothing a mask touches),
           Pre-Firing (stage T9, M6 - the Gravity Nets; it masks $gamedata too). */
        $entries = null;
        $summary = null;
        $status = '';
        $posture = null; //stage T6b: this turn's count of turns in a row the side could not fight, to keep once the submission is in

        /* Stage T6g: the turn each of the bot's flights on the board last fired (tac_ai_state 'shots' - the load brings back this
           turn's fire orders only), and so the ones that must fire this turn should the side be down to its fighters. Read before
           the deciders run (they read Posture::$mustShoot) and kept with this phase's orders once the submission is in. */
        $flights = array();
        foreach (AIFallback::ownUnits($gamedata, $botId) as $unit) {
            if ($unit instanceof FighterFlight && !$unit->isDestroyed() && $unit->getTurnDeployed($gamedata) <= (int)$turn) $flights[] = (int)$unit->id;
        }
        $shotsBefore = (isset($state['shots']) && is_array($state['shots'])) ? $state['shots'] : array();
        $shots = Posture::shots($shotsBefore, $flights, array(), $turn);
        Posture::$mustShoot = Posture::mustShoot($shots, $turn);
        /* Plan 10.18 (the skill 'pressure'): the same turns for the flights' idle count, the first turn each began its move with an enemy in
           reach since its last shot (tac_ai_state 'reach' - FlightDecider notes it as a flight moves; kept with this phase's orders), and a
           "Most Points after Turn N" scenario's N, its last turns counting as idle (read for Movement only - a SELECT, no change). */
        Posture::$shots = $shots;
        $reachBefore = (isset($state['reach']) && is_array($state['reach'])) ? $state['reach'] : array();
        Posture::$reach = Posture::keepReach($reachBefore, $flights);
        Posture::$turnLimit = ((int)$phase === 2) ? Posture::turnLimit($db->getGameScenario($gameid)['scenario']) : null;
        /* G3 (plan 10.10 - the base defence): the fleet ships' roles, decided once a game (BaseDefence) - read before the deciders run,
           kept with this phase's orders once the submission is in (they change when a ship takes its role, and are dropped with the last base). */
        $rolesBefore = (isset($state['roles']) && is_array($state['roles'])) ? $state['roles'] : array();
        BaseDefence::$roles = $rolesBefore;
        BaseDefence::reset();
        if ($refusals == 0 && !in_array((int)$phase, self::$without, true)) {
            try {
                if ($phase == -1) {
                    $entries = DeployDecider::orders($gamedata, $botId, $seat);
                    $summary = HangarDecider::describeDocks(); //stage T9, M2 (null when nothing starts docked)
                }
                else if ($phase == 1) {
                    Posture::$last = null;
                    $entries = self::initialOrders($gamedata, $botId, $seat);
                    $summary = self::$lastSummary;
                    /* SURRENDER (stage T6b - the user's ruling of 2026-11-21): none of the side's units can damage any enemy for
                       the second turn running, while it is behind on value, from turn 3 on. The ordinary surrender path, as a
                       player's; the orders just decided are not needed. */
                    if (Posture::$last !== null) {
                        $run = (isset($state['posture']['turn']) && (int)$state['posture']['turn'] === (int)$turn - 1) ? (int)$state['posture']['run'] : 0;
                        $posture = array('turn' => (int)$turn, 'run' => Posture::run(Posture::$last, $run));
                        $summary .= '; ' . Posture::describe(Posture::$last);
                        if (Posture::surrender(Posture::$last, $turn, $run)) {
                            $entries = array_map(array('AIOrderBuilder', 'entry'), AIFallback::ownUnits($gamedata, $botId));
                            $status = 'SURRENDERED';
                            $summary = 'SURRENDERED: no unit could damage an enemy for ' . $posture['run'] . ' turns, ' . Posture::describe(Posture::$last);
                        }
                    }
                }
                else if ($phase == 2) {
                    /* Stage T8: an activation too big for one request is decided over several - the units an earlier request of this
                       same activation decided are handed back; when this request's time runs out first, the ones decided are kept and
                       nothing is submitted ('pending': the driver stops, and the next request carries on). */
                    $resume = (isset($state['moving']['at']) && $state['moving']['at'] === $at && is_array($state['moving']['rows'])) ? $state['moving']['rows'] : array();
                    $entries = MoveDecider::orders($gamedata, $botId, $seat, $resume, $deadline);
                    $summary = MoveDecider::$lastSummary; //null unless a flight was moved
                    if (count(MoveDecider::$pending) > 0) {
                        $state['moving'] = array('at' => $at, 'rows' => MoveDecider::$decided);
                        $state['roles'] = BaseDefence::$roles; //G3: the roles decided so far
                        $state['reach'] = Posture::$reach; //plan 10.18
                        $db->setAiState($gameid, $botId, $turn, $state);
                        return self::result('pending');
                    }
                }
                else if ($phase == 5) {
                    //stage T9, M6 + W10: Pre-Firing - the Gravity Nets and Gravitic Shifters (a seat is owed this phase only with a pre-firing weapon ready)
                    $entries = self::preFiring($gamedata, $botId, $seat);
                    $summary = self::$lastSummary; //null when nothing fired
                }
                else if ($phase == 3) {
                    $entries = FireDecider::orders($gamedata, $botId, $seat);
                    $summary = FireDecider::$lastSummary;
                }
            } catch (Throwable $e) {
                Debug::error($e);
                $db->aiLog($gameid, $botId, $turn, $phase, 'defect', 'Decider threw: ' . get_class($e) . ': ' . $e->getMessage() . ' (' . basename($e->getFile()) . ':' . $e->getLine() . ')', AIConfig::LOG_CAP);
                $entries = null;
                $summary = null;
            }
        }
        if ($entries === null) $entries = AIFallback::orders($gamedata, $botId);
        $shots = Posture::shots($shots, $flights, Posture::firing($entries), $turn); //stage T6g: a launch or a shot this phase
        $ships = AIOrderBuilder::build($entries, ShipVariant::versionsOf($gamedata->ships));
        unset($gamedata, $entries); //the load is the big thing in memory, and process() makes its own

        $error = self::submit($gameid, $botId, $turn, $phase, $activeship, $ships, $status);

        if ($error === null) {
            if ($summary !== null) $db->aiLog($gameid, $botId, $turn, $phase, 'decision', $summary, AIConfig::LOG_CAP);
            if ($refusals > 0 || $posture !== null || $shots != $shotsBefore || isset($state['moving']) || BaseDefence::$roles != $rolesBefore || Posture::$reach != $reachBefore) {
                unset($state['stall'], $state['moving']); //(stage T8: a Movement activation decided over several requests is in)
                if ($posture !== null) $state['posture'] = $posture;
                $state['shots'] = $shots;
                $state['roles'] = BaseDefence::$roles; //G3
                $state['reach'] = Posture::$reach; //plan 10.18
                $db->setAiState($gameid, $botId, $turn, $state);
            }
            return self::result($status === 'SURRENDERED' ? 'surrendered' : 'submitted');
        }

        $state['stall'] = array('at' => $at, 'n' => $refusals + 1);
        unset($state['moving']); //the retry plays the fallback, from scratch
        $db->setAiState($gameid, $botId, $turn, $state);
        $db->aiLog($gameid, $botId, $turn, $phase, 'defect', 'Submission refused: ' . $error, AIConfig::LOG_CAP);

        return self::result('rejected', $error);
    }

    /* PRE-FIRING (stage T9, M6; W10): the Gravity Nets (GravityNetDecider) and the Gravitic Shifters (GraviticShifterDecider), on ONE
       masked view of the bot's (principle P2 - the mask is put on once: prepareForPlayer must never run twice on a load). No faction
       carries both, and neither prices the other's effect (a net moves a unit, a shifter turns one). Returns the entries, one per unit
       the bot owns, its nets' and shifters' orders on them; the line for tac_ai_log is left in $lastSummary (null when nothing fired). */
    public static function preFiring(TacGamedata $gamedata, int $botId, array $seat): array
    {
        $gamedata->prepareForPlayer();
        $view = new AIView($gamedata, $botId, AIConfig::seatLevel($seat), AIConfig::seatSeed($seat));
        $nets = GravityNetDecider::plan($view);
        $shifts = GraviticShifterDecider::plan($view);

        $systems = GravityNetDecider::systems($nets, $view->turn);
        foreach (GraviticShifterDecider::systems($shifts, $view->turn) as $unitId => $rows) {
            foreach ($rows as $systemId => $system) $systems[$unitId][$systemId] = $system;
        }
        $entries = array();
        foreach (AIFallback::ownUnits($gamedata, $botId) as $unit) {
            $entry = AIOrderBuilder::entry($unit);
            if (isset($systems[(int)$unit->id])) {
                foreach ($systems[(int)$unit->id] as $systemId => $system) $entry['systems'][$systemId] = $system;
            }
            $entries[] = $entry;
        }

        $lines = array();
        if (count($nets) > 0) $lines[] = GravityNetDecider::describe($nets);
        if (count($shifts) > 0) $lines[] = GraviticShifterDecider::describe($shifts);
        self::$lastSummary = (count($lines) > 0) ? implode('; ', $lines) : null;
        return $entries;
    }

    /* INITIAL ORDERS (stage T3): power first, then electronic warfare - a scanner switched off for
       want of power has no points to give. Returns the entries, one per unit the bot owns; the
       line for tac_ai_log is left in $lastSummary.

       Power is decided on the bot's own ships, which no mask touches. EW is decided on the MASKED
       load (principle P2); the one thing taken from before the mask is the enemy's EW of LAST
       turn, which every player was shown then (EWDecider::remembered). */
    public static function initialOrders(TacGamedata $gamedata, int $botId, array $seat): array
    {
        $remembered = EWDecider::remembered($gamedata, $botId);
        $power = PowerDecider::plan($gamedata, $botId);

        $gamedata->prepareForPlayer();
        $view = new AIView($gamedata, $botId, AIConfig::seatLevel($seat), AIConfig::seatSeed($seat));
        //(2026-11-26, Normal and Hard - the skill 'powerReach') a deficit paid again with the enemy in view: guns out of reach first
        $power = PowerDecider::replan($view, $power);
        /* W11 (every level): the Ipsha Spark Fields - off while no enemy is likely in reach, boosted to reach one - after the deficit's
           decisions (what a field frees goes back to them) and before Hard's boosts (which spend what is left) */
        $power = PowerDecider::sparkFields($view, $power);
        //Can the side still fight (stage T6b)? Asked first, on the masked view; play() keeps the count of turns and surrenders
        Posture::assess($view);
        /* Stage T6c: ships that leave the battle - their jump points declared now, flown into this turn, left through next turn.
           Before Hard's boosts, EW and launches: a ship in a power deficit keeps its jump engine on by switching something else off
           (PowerDecider::keepOn, which balances the books without boosts - so none may have been bought yet), and what follows must
           see that. */
        $jumps = JumpDecider::plan($view, new Hazards($view), $power);
        //Hard's boosts (stage T5f-4): on the masked view, as they depend on where the enemy is - and before EW, which spends a boosted scanner
        $power = PowerDecider::boost($view, $power);
        /* W1 (every level - the page's commit gate): shields over the shield generator's capacity switched off, least useful first.
           After boost() (Hard's generator levels) and after every deficit decision (one may have switched the generator off). */
        $power = PowerDecider::shields($view, $power);
        /* Hard's Interceptors turned to offence against a fighter-heavy enemy (stage T7): after boost() - a boost row would make its
           understands() refuse the ship - and before EW, which then sees them as the anti-fighter guns they will be this turn. */
        $power = PowerDecider::interceptors($view, $power);
        //(2026-11-26) a ship that ended its move off the map, where the scenario says it is lost: its reactor overloaded (self-destruct)
        $power = PowerDecider::overloadOffMap($view, $power);
        $ew = EWDecider::plan($view, $remembered);

        /* Ballistics (stage T4) last: a launch is priced with the EW just decided, so that split
           is stood on the bot's own ships first - what a player's page holds when he clicks a
           torpedo on to a target after setting his EW. */
        foreach (AIFallback::ownUnits($gamedata, $botId) as $unit) {
            $id = (int)$unit->id;
            if (!isset($ew[$id])) continue;
            $rows = array();
            foreach ($unit->EW as $entry) {
                if ((int)$entry->turn !== (int)$gamedata->turn) $rows[] = $entry;
            }
            foreach ($ew[$id] as $row) $rows[] = new EWentry(-1, $id, $row['turn'], $row['type'], $row['amount'], $row['targetid']);
            $unit->EW = $rows;
        }
        $ballisticPlan = BallisticDecider::plan($view);
        $launches = BallisticDecider::systems($ballisticPlan, $gamedata->turn);
        //stage T9 (the user's note 4): area-effect weapons - Energy Mines - launched at the hex an enemy is guessed to end in
        $mines = AoEDecider::systems(AoEDecider::plan($view), $gamedata->turn);
        //W7: the Proximity Lasers - a hex to fire from by each ship's guessed end, then the shot at it (two orders a laser)
        foreach (ProximityLaserDecider::systems(ProximityLaserDecider::plan($view), $gamedata->turn) as $unitId => $rows) {
            foreach ($rows as $systemId => $system) $mines[$unitId][$systemId] = $system;
        }
        //W9: the Limpet Bore Torpedoes - a called shot at the enemy's heaviest gun they can break (the salvos above share its interception)
        foreach (LimpetBoreDecider::systems(LimpetBoreDecider::plan($view, $ballisticPlan), $gamedata->turn) as $unitId => $rows) {
            foreach ($rows as $systemId => $system) $mines[$unitId][$systemId] = $system;
        }
        /* W7 (the user, 2026-11-28): the Plasma Batteries' charge, as the page posts it at this commit - last, on the ships as every power
           decision above has left them (PowerDecider::batteries) - so a Plasma Web may fire Anti-Fighter in the Fire phase. */
        $batteries = array();
        foreach (AIFallback::ownUnits($gamedata, $botId) as $unit) {
            foreach (PowerDecider::batteries($unit, $gamedata->turn) as $batteryId => $charge) {
                $batteries[(int)$unit->id][$batteryId] = array('id' => $batteryId, 'individualNotesTransfer' => array($charge));
            }
        }
        //stage T9, M13: Adaptive Armour - turn 1's pre-allocated points, and every turn the points the hits have unlocked
        $armour = AdaptiveArmourDecider::plan($view);

        $entries = array();
        foreach (AIFallback::ownUnits($gamedata, $botId) as $unit) {
            $entry = AIOrderBuilder::entry($unit);
            $id = (int)$unit->id;
            if (isset($jumps[$id])) {
                $engineId = (int)$jumps[$id]['engine']->id;
                $entry['systems'][$engineId] = array('id' => $engineId, 'fireOrders' => array(JumpDecider::declaration($unit, $jumps[$id], $gamedata->turn)));
            }
            if (isset($ew[$id])) $entry['EW'] = $ew[$id];
            if (isset($power[$id])) {
                foreach ($power[$id] as $row) {
                    if (!isset($entry['systems'][$row['systemid']])) $entry['systems'][$row['systemid']] = array('id' => $row['systemid'], 'power' => array());
                    $entry['systems'][$row['systemid']]['power'][] = $row;
                }
            }
            if (isset($launches[$id])) {
                foreach ($launches[$id] as $systemId => $system) {
                    $entry['systems'][$systemId] = isset($entry['systems'][$systemId]) ? array_merge($entry['systems'][$systemId], $system) : $system;
                }
            }
            if (isset($mines[$id])) {
                foreach ($mines[$id] as $systemId => $system) {
                    $entry['systems'][$systemId] = isset($entry['systems'][$systemId]) ? array_merge($entry['systems'][$systemId], $system) : $system;
                }
            }
            if (isset($batteries[$id])) {
                foreach ($batteries[$id] as $systemId => $system) {
                    $entry['systems'][$systemId] = isset($entry['systems'][$systemId]) ? array_merge($entry['systems'][$systemId], $system) : $system;
                }
            }
            if (isset($armour[$id])) {
                foreach ($armour[$id] as $systemId => $system) {
                    if (!isset($entry['systems'][$systemId])) $entry['systems'][$systemId] = $system;
                    //a craft's row may carry its launches already: its controller joins the craft's own systems
                    else if (isset($system['systems'])) $entry['systems'][$systemId]['systems'] = array_merge($entry['systems'][$systemId]['systems'] ?? array(), $system['systems']);
                    else $entry['systems'][$systemId] = array_merge($entry['systems'][$systemId], $system);
                }
            }
            $entries[] = $entry;
        }

        $e = EWDecider::$last;
        $p = PowerDecider::$last;
        $b = BallisticDecider::$last;
        self::$lastSummary = 'EW: ' . $e['offensive'] . ' of ' . $e['points'] . ' points offensive, on ' . $e['targets'] . ' enemies (' . $e['ships'] . ' ships)'
            . (!empty($e['elint']) ? '; ELINT: ' . implode('; ', $e['elint']) : '') //plan 10.10 G2
            . ($p['off'] > 0 ? '; power: ' . $p['off'] . ' systems switched off' : '')
            . ($p['short'] > 0 ? ', ' . $p['short'] . ' ships still short' : '')
            . ($p['scanner'] + $p['engine'] + $p['generator'] + $p['weapons'] > 0 ? '; boosts: scanner +' . $p['scanner'] . ', engine +' . $p['engine']
                . ($p['generator'] > 0 ? ', shield generator +' . $p['generator'] : '') . ($p['weapons'] > 0 ? ', weapons +' . $p['weapons'] : '') //W11
                . ' (' . $p['idle'] . ' idle guns switched off)' : '')
            . ($p['sparkOff'] + $p['sparkLevels'] > 0 ? '; Spark Fields: ' . $p['sparkOff'] . ' off, +' . $p['sparkLevels'] . ' boost levels' : '') //W11
            . ($p['shields'] > 0 ? '; ' . $p['shields'] . ' shields switched off over the generators\' capacity' : '')
            . ($p['interceptors'] > 0 ? '; ' . $p['interceptors'] . ' Interceptors boosted to fire at fighters' : '')
            . (count($p['overload']) > 0 ? '; off the map, reactor overloaded: ' . implode(', ', $p['overload']) : '')
            . ($b['launches'] > 0 ? '; ballistics: ' . $b['launches'] . ' launchers at ' . $b['targets'] . ' enemies' : '')
            . (AoEDecider::$last['launches'] > 0 ? '; area-effect: ' . AoEDecider::$last['launches'] . ' mines at the guessed hexes of ' . AoEDecider::$last['targets'] . ' enemies' : '')
            . (ProximityLaserDecider::$last['lasers'] > 0 ? '; proximity lasers: ' . ProximityLaserDecider::$last['lasers'] . ' at ' . ProximityLaserDecider::$last['targets'] . ' ships' : '')
            . (LimpetBoreDecider::$last['limpets'] > 0 ? '; limpet bores: ' . LimpetBoreDecider::$last['limpets'] . ' at ' . LimpetBoreDecider::$last['targets'] . ' ships ('
                . implode(', ', LimpetBoreDecider::$last['calls']) . ')' : '') //W9
            . (AdaptiveArmourDecider::$last['points'] > 0 ? '; adaptive armour: ' . AdaptiveArmourDecider::$last['points'] . ' points on ' . AdaptiveArmourDecider::$last['controllers'] . ' units' : '')
            . (count(JumpDecider::$last) > 0 ? '; ' . implode('; ', JumpDecider::$last) : '');

        return $entries;
    }

    /* Does this bot owe the current phase a submission? The same tests the game itself applies to
       a human: in Movement, holding the activation; in every other phase, a slot that has not
       caught up with the game (TacGamedata::hasAlreadySubmitted). A surrendered seat owes nothing. */
    public static function owes(TacGamedata $gamedata, int $botId): ?bool
    {
        if ($gamedata->status !== 'ACTIVE') return false;

        $slots = $gamedata->getSlotsByPlayerId($botId);
        if (count($slots) == 0) return false;
        foreach ($slots as $slot) {
            if ($slot->surrendered !== null) return false;
        }

        switch ((int)$gamedata->phase) {
            case 2:
                return count($gamedata->getMyActiveShips()) > 0;
            case -1: case 1: case 5: case 3:
                return !$gamedata->hasAlreadySubmitted($botId);
            default:
                return false;
        }
    return null; }

    /* Submit, and say what went wrong: null when accepted, otherwise the server's error text.
       Manager's own catch covers an Exception. An Error (a null dereference inside process(),
       say) is not caught there and would leave the transaction open and the bot's submit lock
       held for 15 minutes, so it is closed down here - a bot's failure must never take the
       request it rides in down with it. */
    private static function submit(int $gameid, int $botId, int|float|null $turn, ?int $phase, int|array|null $activeship, array $ships, string $status): ?string
    {
        try {
            $reply = Manager::submitShipsForPlayer($gameid, $botId, $turn, $phase, $activeship, $ships, $status, 0);
        } catch (Throwable $e) {
            $db = Manager::getDBManager();
            $db->endTransaction(true);
            $db->releasePlayerSubmitLock($gameid, $botId);
            if (class_exists('DiscordNotifier')) DiscordNotifier::clear();
            Debug::error($e);
            return get_class($e) . ': ' . $e->getMessage();
        }

        $decoded = json_decode((string)$reply, true);
        if (is_array($decoded) && isset($decoded['error'])) return (string)$decoded['error'];
        if (!is_array($decoded)) return 'Unreadable reply: ' . substr((string)$reply, 0, 300);

        return null;
    }

    private static function result(string $status, $error = null): array
    {
        return array('status' => $status, 'error' => $error);
    }
}

<?php declare(strict_types=1);
/**
 * CPU opponent - power, in Initial Orders (TACTICAL_AI_PLAN.md section 5.3, stage T3).
 *
 * ⚠️ THE POWER BALANCE IS THE CLIENT'S. The server has no twin of shipManager.power.getReactorPower:
 * it stores whatever power rows it is sent, and "you need to turn off systems before you can commit
 * the turn" is said by the page alone (gamedata.js, shipManager.power.getShipsNegativePower). A bot
 * that commits a ship in deficit is therefore a bot CHEATING, and nothing downstream would stop it.
 * balance() is a PORT of getReactorPower and tests/ai/ordersOracle.js replays every decision
 * through the real power.js. Change the balance in the client and it must be ported here.
 *
 * What this does, and all it does:
 *   - a system the game has forced off (a ForcedOffline critical) gets the "off" row the page
 *     writes for it at the start of the turn (power.js applyForcedOfflineEntry). The server reads
 *     the critical by itself (ShipSystem::isOfflineOnTurn), so this is for agreement, not for rule;
 *   - a ship in deficit switches systems off, least useful first, until it is not:
 *       the jump engine (the bot does not jump before stage T6), weapons still loading, other
 *       systems, loaded weapons, and only then the engine, a shield generator (W1) and the scanner;
 *   - (W1) a ship whose active gravitic shields / Abbai shield projectors outnumber its shield generator's capacity switches the
 *     least useful off until they fit (shields()) - the page's commit gate, ship.js checkShieldGenerator.
 * It overloads no weapon, and a reactor only on a ship lost off the map (overloadOffMap, 2026-11-26).
 * A bot posts only this turn's rows, and carries nothing over: the same deficit
 * switches the same systems off again next turn, and a ship that has its power back gets everything back.
 *
 * HARD boosts as well (boost(), stage T5f-4 - the skill 'powerBoost'): one-turn guns that can reach
 * nothing this turn, and that no enemy shot needs for interception, are switched off and their power -
 * with any the reactor has spare - buys boost levels on the scanner or the engine, through the page's
 * own prices (power.js countBoostPowerUsed) and buttons (canBoost, clickPlus). ordersOracle.js clicks
 * every boost in through the real power.js. Every other level never boosts.
 *
 * W11 - POWER MODELS (TACTICAL_AI_PLAN.md 10.10, "W11 as built"): balance() is now the page's whole formula - a Mag-Gravitic
 * reactor's FIXED power (every system on is a draw: the Ipsha, whose hulls carry more Surge Cannons than the reactor can power, so a
 * deficit is their every turn), a Plasma Battery's stored charge (in the reactor's outputMod in Initial Orders - it covers a deficit
 * before anything goes off, as for a player), and this turn's boosts and overloads at the page's prices. sparkFields() (every level)
 * switches an Ipsha Spark Field off while no enemy is likely in its reach, and boosts it to reach one; boost() (Hard) also boosts
 * the weapons that boost for their shot (AIConfig::BOOST_WEAPONS - BoostDecider prices them), keeps a Pak'ma'ra ship's battery
 * charge for the Plasma Webs that could fire Anti-Fighter, and follows the page's "no battery power for the sensors".
 *
 * LEFT ALONE (principle P4) - no rows at all: ships with a Power Capacitor (the Vorlons - W12), and a ship that somehow carries a
 * boost or an overload this turn the bot did not write. G3 (plan 10.10 "G3 - bases and OSATs"): a base (a reactor per section) is no
 * longer left alone - balance() ports the page's base branch.
 */
class PowerDecider
{
    /* What the last plan did, for tac_ai_log: 'off' systems switched off for a deficit, 'short' ships still in deficit; what
       boost() did: 'idle' guns switched off to pay for boosts, 'scanner' / 'engine' / 'generator' (W1 - a shield generator) boost
       levels bought, 'weapons' weapon boost levels (W11); what shields() did: 'shields' shields switched off over the generator's
       capacity (W1); what interceptors() did: 'interceptors' Interceptors boosted to fire at fighters (stage T7); and what sparkFields()
       did (W11): 'sparkOff' Spark Fields switched off, 'sparkLevels' their boost levels. */
    public static $last = array('off' => 0, 'short' => 0, 'idle' => 0, 'scanner' => 0, 'engine' => 0, 'generator' => 0, 'weapons' => 0, 'shields' => 0, 'interceptors' => 0, 'sparkOff' => 0, 'sparkLevels' => 0, 'overload' => array());

    /* W11: the power rows the bot wrote this turn (spl_object_id of each PowerManagementEntry => true) - its own boosts do not make
       understands() refuse the ship ("a ship that somehow carries a boost" is one carrying a boost the bot did not write). */
    private static $own = array();

    /* (2026-11-26) ship id => the systems plan() switched off for a deficit this turn, in order - replan() picks them again once the
       enemy can be seen. */
    public static $shed = array();

    /* Systems the bot never switches off: the page ties other rules to them. (W1, 2026-11-27: the shield generator is no longer one of
       them - the page will not commit a ship in deficit while it is on, as it draws power and has an Off button; sheddable() puts it
       before the scanner, the user's ruling, and shields() then switches every shield off with it.) */
    const KEEP_ON = array('reactor', 'cnC');

    //W1: the systems the page counts against a shield generator's capacity (ship.js checkShieldGenerator - by name)
    const GENERATOR_SHIELDS = array('graviticShield', 'abbaiShieldProjector');

    /* The bot's power rows for this turn: ship id => list of AIOrderBuilder::power rows. Every row
       is also written onto the loaded system, so that what is decided next (the scanner's output,
       which guns count) sees the ship as the server will. */
    public static function plan(TacGamedata $gamedata, int $botId): array
    {
        $turn = (int)$gamedata->turn;
        $plan = array();
        self::$last = array('off' => 0, 'short' => 0, 'idle' => 0, 'scanner' => 0, 'engine' => 0, 'generator' => 0, 'weapons' => 0, 'shields' => 0, 'interceptors' => 0, 'sparkOff' => 0, 'sparkLevels' => 0, 'overload' => array());
        self::$shed = array();
        self::$own = array();

        foreach (AIFallback::ownUnits($gamedata, $botId) as $ship) {
            if ($ship instanceof FighterFlight || $ship->isTerrain() || $ship->isDestroyed()) continue;
            if ($ship->getTurnDeployed($gamedata) > $turn) continue;

            $rows = array();
            foreach ($ship->systems as $system) {
                if ($system->isDestroyed() || !self::forcedOff($system, $turn) || self::hasRow($system, $turn, 1)) continue;
                $rows[] = self::switchOff($ship, $system, $turn);
            }

            //(a mine is asked for no balance by the page - only for the rows above)
            if (empty($ship->mine) && self::understands($ship, $turn)) {
                $balance = self::balance($ship, $turn);
                if ($balance < 0) {
                    foreach (self::sheddable($ship, $turn) as $system) {
                        if ($balance >= 0) break;
                        $rows[] = self::switchOff($ship, $system, $turn);
                        $balance += $system->powerReq;
                        self::$last['off']++;
                        self::$shed[(int)$ship->id][] = $system;
                    }
                    if ($balance < 0) self::$last['short']++; //nothing left to switch off: the page lets that through too
                    /* (2026-12-12, the user's game 7035) what the last system switched off overpays goes back on: a Claweagle 3 short
                       switched its two Particle Beams off (1 each), then its Scanner (3) - the beams off for nothing */
                    else self::giveBack($ship, $turn, $rows);
                }
            }

            if (count($rows) > 0) $plan[(int)$ship->id] = $rows;
        }

        return $plan;
    }

    /* NORMAL and HARD (the skill 'powerReach', 2026-11-26): the deficit's choice made again with the enemy in view - plan() runs
       before the view is masked and cannot ask where the enemy is. For every ship plan() switched systems off for (self::$shed),
       those rows are taken back and the deficit is paid again in sheddable()'s order with reaches(): the loaded guns that can reach
       no enemy this turn go first. Run before anything else reads the power (Posture, JumpDecider, boost, EW). */
    public static function replan(AIView $view, array $plan): array
    {
        if (!$view->skill('powerReach') || count(self::$shed) == 0) return $plan;
        $turn = $view->turn;
        $enemies = array();
        foreach ($view->enemies() as $enemy) {
            if (empty($enemy->mine)) $enemies[] = $enemy;
        }
        if (count($enemies) == 0) return $plan;

        foreach (AIFallback::ownUnits($view->gamedata, $view->botId) as $ship) {
            $id = (int)$ship->id;
            if (!isset(self::$shed[$id])) continue;
            //take the deficit's rows back: the "off" entry switchOff() wrote on each system, and its row in the plan
            $ids = array();
            foreach (self::$shed[$id] as $system) {
                $ids[(int)$system->id] = true;
                foreach ($system->power as $k => $power) {
                    if ((int)$power->turn === (int)$turn && (int)$power->type === 1 && (int)$power->id === -1) {
                        unset($system->power[$k]);
                        $system->power = array_values($system->power);
                        break;
                    }
                }
            }
            $kept = array();
            foreach (isset($plan[$id]) ? $plan[$id] : array() as $row) {
                if ((int)$row['type'] === 1 && isset($ids[(int)$row['systemid']])) continue;
                $kept[] = $row;
            }
            self::$last['off'] -= count(self::$shed[$id]);

            $reach = self::reaches($view, $ship, $enemies, true);
            $reach['spark'] = BoostDecider::sparkReach($view, $ship); //W11: what each Spark Field should do this turn unboosted
            $balance = self::balance($ship, $turn);
            $shed = array();
            foreach (self::sheddable($ship, $turn, $reach) as $system) {
                if ($balance >= 0) break;
                $kept[] = self::switchOff($ship, $system, $turn);
                $balance += $system->powerReq;
                $shed[] = $system;
            }
            self::$last['off'] += count($shed);
            self::$shed[$id] = $shed;
            if ($balance >= 0) self::giveBack($ship, $turn, $kept); //(2026-12-12, game 7035 - as plan(): what the last one overpays goes back on)
            if (count($kept) > 0) $plan[$id] = $kept;
            else unset($plan[$id]);
        }
        return $plan;
    }

    /* W11 - THE IPSHA SPARK FIELD, at EVERY level (the user, 2026-11-28: "All should consider boosting for this unique system. Generally
       the damage to allies for Ipsha is minimal due to their EM Hardened characteristic. However, not boosting/or deactivating the Spark
       Field until the enemy is likely to be in range is typical."). After the deficit's decisions (plan, replan) and before Hard's boosts.
       Per field of each ship whose balance this class answers for, the ship's fields in system order: what it should land at each boost
       level the page allows (BoostDecider::sparkValue - enemies less friends, over what the fields already decided cover: one field a unit,
       SparkFieldHandler); the best level with a value above 0 the ship can pay for - its spare power, then guns that surely reach nothing
       this turn (idle(), as Hard's boosts are paid; a field the deficit switched off must also pay for itself again) - is taken; with none,
       the field is switched OFF (a Spark Curtain's field - output above 0, an anti-ballistic shield - is left on) and the power it frees
       switches back on what the deficit switched off, the last first, while it pays. */
    public static function sparkFields(AIView $view, array $plan): array
    {
        self::$last['sparkOff'] = 0;
        self::$last['sparkLevels'] = 0;
        $turn = $view->turn;
        $claimed = array(); //unit id => the radius the fields decided so far cover it to
        foreach (AIFallback::ownUnits($view->gamedata, $view->botId) as $ship) {
            if ($ship instanceof FighterFlight || $ship->isTerrain() || $ship->isDestroyed() || !empty($ship->mine)) continue;
            if ($ship->getTurnDeployed($view->gamedata) > $turn || $view->unitBlock($ship) !== null) continue;
            $fields = BoostDecider::sparkFields($ship, $turn);
            if (count($fields) == 0 || !self::understands($ship, $turn)) continue;

            $id = (int)$ship->id;
            $rows = isset($plan[$id]) ? $plan[$id] : array();
            $board = BoostDecider::sparkBoard($view, $ship);
            $idle = null;
            foreach ($fields as $field) {
                $shed = self::isOff($field, $turn); //the deficit's own row (a forced one is not in the list)
                $limit = BoostDecider::sparkLimit($view, $field);
                $price = ($limit > 0) ? self::boostPrice($field, 0) : null;
                if ($price === null) $limit = 0;
                if ($idle === null) $idle = self::idle($view, $ship, self::reaches($view, $ship, self::visibleEnemies($view)));
                $spare = self::balance($ship, $turn);
                $freeable = 0;
                foreach ($idle as $gun) if (!self::isOff($gun, $turn)) $freeable += $gun->powerReq;

                $best = null;
                $loaded = $view->loaded($field);
                for ($level = 0; $level <= $limit && $loaded; $level++) {
                    $value = BoostDecider::sparkValue($view, $board, $field, $level, $claimed);
                    if ($value <= 0) continue;
                    $cost = $price === null ? 0 : $price * $level;
                    if ($shed) $cost += $field->powerReq;
                    if ($cost > $spare + $freeable) continue;
                    if ($best === null || $value > $best['value']) $best = array('level' => $level, 'value' => $value, 'cost' => $cost);
                }

                if ($best === null) {
                    //no enemy likely in reach of any level the ship can pay for: off (and what it frees given back to the deficit)
                    if (!$shed && (int)$field->getOutput() <= 0 && self::canSwitchOff($field, $turn)) {
                        $rows[] = self::switchOff($ship, $field, $turn);
                        self::$last['sparkOff']++;
                        self::giveBack($ship, $turn, $rows);
                    }
                    continue;
                }

                if ($shed) {
                    self::switchBackOn($field, $turn, $rows);
                    if (isset(self::$shed[$id])) {
                        self::$shed[$id] = array_values(array_filter(self::$shed[$id], function ($s) use ($field) { return $s !== $field; }));
                        self::$last['off']--;
                    }
                }
                //the idle guns the level needs, least useful first - none unless the spare power falls short (the field is back on by now)
                $balance = self::balance($ship, $turn) - (($price === null) ? 0 : $price * $best['level']);
                foreach ($idle as $gun) {
                    if ($balance >= 0) break;
                    if (self::isOff($gun, $turn)) continue;
                    $rows[] = self::switchOff($ship, $gun, $turn);
                    $balance += $gun->powerReq;
                    self::$last['idle']++;
                }
                if ($best['level'] > 0) {
                    $rows[] = self::ownRow($ship, $field, 2, $turn, $best['level']);
                    self::$last['sparkLevels'] += $best['level'];
                }
                foreach ($board['units'] as $u) {
                    $unitId = (int)$u['unit']->id;
                    $claimed[$unitId] = max(isset($claimed[$unitId]) ? $claimed[$unitId] : -1, BoostDecider::sparkRadius($field, $best['level']));
                }
            }
            if (count($rows) > 0) $plan[$id] = $rows;
            else unset($plan[$id]);
        }
        return $plan;
    }

    //The visible enemy units, mines aside.
    private static function visibleEnemies(AIView $view): array
    {
        $enemies = array();
        foreach ($view->enemies() as $enemy) {
            if (empty($enemy->mine)) $enemies[] = $enemy;
        }
        return $enemies;
    }

    //The page's Off button (SystemInfoButtons canOffline): a system that draws power, is on, is not locked on and holds no order this turn.
    private static function canSwitchOff(ShipSystem $system, ?int $turn): bool
    {
        if ($system->powerReq <= 0 || $system->isDestroyed() || self::isOff($system, $turn)) return false;
        if (!empty($system->stripForJson()->powerLocked)) return false;
        foreach ($system->fireOrders as $fire) {
            if ((int)$fire->turn === (int)$turn) return false;
        }
        return true;
    }

    /* W11: switch back on what the deficit switched off on $ship (self::$shed - plan(), replan()), the last first, each that the balance
       can now pay for. */
    private static function giveBack(BaseShip $ship, ?int $turn, array &$rows): void
    {
        $id = (int)$ship->id;
        if (empty(self::$shed[$id])) return;
        $balance = self::balance($ship, $turn);
        $kept = array();
        foreach (array_reverse(self::$shed[$id]) as $system) {
            if ($balance - $system->powerReq >= 0 && self::switchBackOn($system, $turn, $rows)) {
                $balance -= $system->powerReq;
                self::$last['off']--;
                continue;
            }
            $kept[] = $system;
        }
        self::$shed[$id] = array_reverse($kept);
    }

    /* HARD's power management (stage T5f-4, the skill 'powerBoost' - the user's note 10 on game 4750: "switch off light
       weapons out of arc/range on early turns to boost Scanner or Engine; back on as the enemy nears"). Adds to plan()'s rows
       and returns them; writes every row onto its system, as plan() does, so the EW decided next sees a boosted scanner.

       Run on the MASKED view (it reads where the enemy is - principle P2) and before EW. Per ship whose balance this class
       answers for (understands()) and that is not in deficit:
         - which guns REACH an enemy this turn (reaches()): the units as close as both could come, the real hit formula with
           every EW point locked on - the best case, so a gun goes off only when it surely cannot fire;
         - how many enemy SHOTS could reach the ship: an interceptor stops one shot, so that many of the ship's one-turn
           interceptors stay on, the best rating first;
         - every other one-turn gun the page's Off button allows is IDLE: it pays for boosts, least useful first, and only
           as many as a level needs (a gun is never switched off for nothing);
         - (W1) a level of a SHIELD GENERATOR before anything else, for each shield over its capacity that faces enemy fire this
           turn (generatorLevelsWanted);
         - a level of the SCANNER first while there is a fight this turn (a loaded gun of either side reaches), else the
           ENGINE; whichever cannot be bought, the other. "Back on as the enemy nears" needs nothing more: a one-turn gun
           switched off is loaded again the turn it is switched back on (Weapon::calculateLoading), and the bot carries no
           row over - every turn starts with every gun on.
       Only an ordinary Scanner / ELINT Scanner (every EW system of the ship one of those) and an ordinary Engine are boosted:
       their price and limit are the page's (boostPrice, boostLimit); anything else is left alone (P4). Not modelled: arcs
       (a facing changes in Movement - the same guess EWDecider makes), so a gun out of arc but in range stays on. */
    public static function boost(AIView $view, array $plan): array
    {
        if (!$view->skill('powerBoost')) return $plan;
        $turn = $view->turn;

        $enemies = array();
        foreach ($view->enemies() as $enemy) {
            if (empty($enemy->mine)) $enemies[] = $enemy;
        }

        foreach (AIFallback::ownUnits($view->gamedata, $view->botId) as $ship) {
            if ($ship instanceof FighterFlight || $ship->isTerrain() || $ship->isDestroyed() || !empty($ship->mine)) continue;
            if ($ship->getTurnDeployed($view->gamedata) > $turn || $view->unitBlock($ship) !== null) continue;
            if (!self::understands($ship, $turn)) continue;
            /* W11 (the user, 2026-11-28: "Keep what webs need"): a Pak'ma'ra ship keeps a point of its batteries' charge for every Plasma Web
               that could fire Anti-Fighter this turn - the balance counts the charge, a boost would spend it */
            $reserve = BoostDecider::webReserve($view, $ship, $enemies);
            $budget = self::balance($ship, $turn) - $reserve;
            if ($budget < 0) continue;

            $reach = self::reaches($view, $ship, $enemies);
            $idle = self::idle($view, $ship, $reach);
            $scanner = self::boostable($ship, $turn, 'scanner');
            $engine = self::boostable($ship, $turn, 'engine');
            /* W11 (the user, 2026-11-28: Hard "considers boosting when it has spare power ... and thinks it'll have a good shot"): the
               weapons that boost for their shot - BoostDecider::weaponOptions, each its best level and what it gains net of the shots its
               cooldown loses - before the scanner while there is a fight; none has a gain where nothing can be reached */
            $options = $reach['fight'] ? BoostDecider::weaponOptions($view, $ship, $enemies) : array();
            $order = $reach['fight'] ? array('weapons', 'scanner', 'engine') : array('engine');
            $boughtWeapons = array();
            /* W1 (2026-11-27): a shield GENERATOR first - a level for each shield over its capacity that faces enemy fire able to reach
               the ship this turn (generatorLevelsWanted), paid as the others are: spare power, then idle guns (the user's ruling,
               "Spare + idle guns"). shields() later switches off whatever the capacity, boosted, still cannot hold. */
            $generator = self::generatorBoostable($ship, $turn);
            $wanted = ($generator !== null) ? self::generatorLevelsWanted($view, $ship, $turn) : 0;
            if ($wanted > 0) array_unshift($order, 'generator');
            $levels = array('generator' => 0, 'scanner' => 0, 'engine' => 0);
            $systems = array('generator' => $generator, 'scanner' => $scanner, 'engine' => $engine);
            $rows = array();

            while (true) {
                $bought = false;
                foreach ($order as $kind) {
                    if ($kind === 'weapons') {
                        //the weapons best for their power first, each at the level of most gain the budget (and the idle guns) can pay for
                        $freeable = 0;
                        foreach ($idle as $gun) $freeable += $gun->powerReq;
                        foreach ($options as $k => $option) {
                            $level = 0;
                            foreach ($option['gains'] as $n => $gain) {
                                if ($option['unit'] * $n <= $budget + $freeable && ($level == 0 || $gain > $option['gains'][$level])) $level = $n;
                            }
                            if ($level == 0) continue;
                            $price = $option['unit'] * $level;
                            $freed = 0;
                            $take = 0;
                            while ($budget + $freed < $price && $take < count($idle)) $freed += $idle[$take++]->powerReq;
                            foreach (array_splice($idle, 0, $take) as $gun) {
                                $rows[] = self::switchOff($ship, $gun, $turn);
                                self::$last['idle']++;
                            }
                            $budget += $freed - $price;
                            $boughtWeapons[] = array('weapon' => $option['weapon'], 'levels' => $level);
                            unset($options[$k]);
                            $bought = true;
                            break;
                        }
                        if ($bought) break;
                        continue;
                    }
                    $system = $systems[$kind];
                    if ($system === null || $levels[$kind] >= self::boostLimit($system)) continue;
                    if ($kind === 'generator' && $levels[$kind] >= $wanted) continue;
                    $price = self::boostPrice($system, $levels[$kind]);
                    if ($price === null) continue;
                    //W11 - power.js checkBoostValid: a Pak'ma'ra ship may not pay a sensor boost from its Plasma Batteries
                    if ($kind === 'scanner' && !BoostDecider::scannerBoostValid($ship, $system, $turn, $levels['scanner'], $budget + $reserve)) continue;
                    //the idle guns this level needs, least useful first - none unless the budget falls short
                    $freed = 0;
                    $take = 0;
                    while ($budget + $freed < $price && $take < count($idle)) $freed += $idle[$take++]->powerReq;
                    if ($budget + $freed < $price) continue;
                    foreach (array_splice($idle, 0, $take) as $gun) {
                        $rows[] = self::switchOff($ship, $gun, $turn);
                        self::$last['idle']++;
                    }
                    $budget += $freed - $price;
                    $levels[$kind]++;
                    $bought = true;
                    break;
                }
                if (!$bought) break;
            }

            foreach ($levels as $kind => $count) {
                if ($count <= 0) continue;
                $rows[] = self::ownRow($ship, $systems[$kind], 2, $turn, $count);
                self::$last[$kind] += $count;
            }
            foreach ($boughtWeapons as $option) {
                $rows[] = self::ownRow($ship, $option['weapon'], 2, $turn, $option['levels']);
                BoostDecider::refresh($view, $option['weapon']); //the live weapon as the server will load it: what EW decides next sees
                self::$last['weapons'] += $option['levels'];
            }
            if (count($rows) > 0) $plan[(int)$ship->id] = array_merge(isset($plan[(int)$ship->id]) ? $plan[(int)$ship->id] : array(), $rows);
        }

        return $plan;
    }

    /* HARD's INTERCEPTORS IN OFFENSIVE MODE (stage T7, the skill 'interceptorBoost'). The user, 2026-11-21: "To make sure that EA
       interceptors systems can only be fired offensively by CPU players when boosted (their fire control against everything is null
       until then, preventing players from targeting a shot in the client). It's important that the AI follows this rule too. We can
       make it so only a Hard opponent boosts some Interceptors when facing a lot of enemy fighters, Easy and Normal just skip this
       mechanic."
       THE RULE needs nothing here: an Interceptor (InterceptorMkI and its family) has fire control null against everything until it
       is boosted, so AIView::shot refuses it ('fc') exactly as the page refuses the click. Boosted in Initial Orders - free, one
       level - its own setSystemDataWindow gives it fire control against fighters for the turn (6, 8 or 10, what the page is then
       sent) and takes its intercept rating away (its Energy Web stays).
       WHEN AND HOW MANY (the user's rulings of 2026-11-21, asked):
         - the enemy is FIGHTER-HEAVY - EW_FIGHTER_HEAVY of its visible value in flights, the CCEW rule's measure
           (EWDecider::fighterHeavy) - and an enemy flight can reach the ship this turn: a boosted Interceptor of it would have a
           chance at the flight with both as close as they could come (boost()'s reach: maxMove both ways and POWER_REACH_SLACK,
           every EW point locked on);
         - one Interceptor stays on interception for each interceptable shot the enemy SHIPS could put on the ship this turn (a
           loaded gun in reach that can be intercepted - a laser cannot - or a loaded launcher in range: one a gun), the best
           intercept ratings first; the rest are boosted, but never more than half of the ship's Interceptors.
       WHICH ONES (stage T7b-2 - the user, 2026-11-21, after self-play 5824's 79 boosted Interceptor-turns gave 11 shots: "It is
       actually quite rare in practice to fire interceptors at fighters, but if we can prioritise Interceptors likely to have arcs for
       boost, that would be good"): only an Interceptor whose arc covers one of the flights in reach, the ship at its facing of the start
       of the turn (the likeliest it will have - arcs are not known before Movement) and the flight where it stands; those covering the
       most flights first, then the lowest ratings (the best stay on interception), then the highest ids. One with no flight in its arc
       is never boosted: that boost could only cost its interception.
       Only an Interceptor the page's plus button takes (boostable, not switched off, under its maxBoostLevel - power.js clickPlus;
       tests/ai/ordersOracle.js clicks every one in), loaded, with fire control null against everything now and some once boosted.
       Each is written onto its system with the fire control and rating the server will give it, so what is decided next sees the
       ship's anti-fighter guns as they will be. Only on a ship whose power this class answers for (understands(), principle P4 -
       the boost costs no power, so no budget). Runs after boost(): before it, an Interceptor's boost row would make boost()'s
       understands() refuse the ship; here the scanner and engine boosts boost() just bought are the bot's own and do not count. */
    public static function interceptors(AIView $view, array $plan): array
    {
        self::$last['interceptors'] = 0;
        if (!$view->skill('interceptorBoost')) return $plan;
        $turn = $view->turn;

        $enemies = EWDecider::lockable($view);
        if (!EWDecider::fighterHeavy($view, $enemies)) return $plan;
        $flights = array();
        $ships = array();
        foreach ($enemies as $enemy) {
            if (!empty($enemy->mine)) continue;
            if ($enemy instanceof FighterFlight) $flights[] = $enemy;
            else $ships[] = $enemy;
        }
        if (count($flights) == 0) return $plan;

        foreach (AIFallback::ownUnits($view->gamedata, $view->botId) as $ship) {
            if ($ship instanceof FighterFlight || $ship->isTerrain() || $ship->isDestroyed() || !empty($ship->mine)) continue;
            if ($ship->getTurnDeployed($view->gamedata) > $turn || $view->unitBlock($ship) !== null) continue;
            //principle P4, as for every power row: a ship whose power the port does not answer for gets none (powerless, a capacitor...)
            if (!self::understands($ship, $turn, true)) continue;

            $interceptors = self::offensiveInterceptors($view, $ship, $turn);
            $most = intdiv(count($interceptors), 2);
            if ($most < 1) continue;

            //the flights a boosted Interceptor of this ship could reach this turn (its boosted fire control: one family, one figure a class)
            $reached = self::flightsInReach($view, $ship, $flights, $interceptors[0]['gun'], $interceptors[0]['boosted']['fireControl']);
            if (count($reached) == 0) continue;
            $count = min($most, count($interceptors) - self::shipShots($view, $ship, $ships));
            if ($count <= 0) continue;

            //only those with a flight in reach in their arc as the units stand now: the most flights covered, then the lowest ratings, first
            $arced = array();
            foreach ($interceptors as $entry) {
                $entry['covers'] = 0;
                foreach ($reached as $flight) if ($view->onArc($ship, $entry['gun'], $flight)) $entry['covers']++;
                if ($entry['covers'] > 0) $arced[] = $entry;
            }
            usort($arced, function ($a, $b) {
                if ($a['covers'] !== $b['covers']) return $b['covers'] - $a['covers'];
                if ((int)$a['gun']->intercept !== (int)$b['gun']->intercept) return (int)$a['gun']->intercept - (int)$b['gun']->intercept;
                return (int)$b['gun']->id - (int)$a['gun']->id;
            });

            $rows = array();
            foreach (array_slice($arced, 0, $count) as $entry) {
                $gun = $entry['gun'];
                $rows[] = self::ownRow($ship, $gun, 2, $turn, 1);
                $gun->fireControl = $entry['boosted']['fireControl'];
                $gun->intercept = $entry['boosted']['intercept'];
                self::$last['interceptors']++;
            }
            $plan[(int)$ship->id] = array_merge(isset($plan[(int)$ship->id]) ? $plan[(int)$ship->id] : array(), $rows);
        }

        return $plan;
    }

    /* (2026-11-26, live game 7845 - the user's tester: "if it exits at end of movement it's destroyed per scenario and should
       overload its reactor") A ship of the bot's that ended last turn's move off the map, where the scenario says a unit off it is
       lost (Hazards::mapRule - "Can't end movement outside map" / "Cannot leave map at all"), overloads its reactor: the page's
       boost on the Reactor (power.js setBoost - a power row of type 2), which the server blows up at the start of this turn's Fire
       phase (Firing::fireWeapons, Reactor::isOverloading). The Crusader of 7845 had lost its retro and side thrusters, was carried
       off the board on turn 7 and came back. Every reactor of the ship, as the page would do it; a flight has none. Names the
       ships in self::$last['overload']. */
    public static function overloadOffMap(AIView $view, array $plan): array
    {
        self::$last['overload'] = array();
        $turn = $view->turn;
        foreach (AIFallback::ownUnits($view->gamedata, $view->botId) as $ship) {
            if ($ship instanceof FighterFlight || $ship->isTerrain() || $ship->isDestroyed() || !empty($ship->mine)) continue;
            if ($ship->getTurnDeployed($view->gamedata) > $turn || !Hazards::lostOffMap($ship, $view->gamedata)) continue;
            $rows = array();
            foreach ($ship->systems as $system) {
                if (!($system instanceof Reactor) || $system->isDestroyed() || self::hasRow($system, $turn, 2)) continue;
                $rows[] = self::ownRow($ship, $system, 2, $turn, 1);
            }
            if (count($rows) == 0) continue;
            $plan[(int)$ship->id] = array_merge(isset($plan[(int)$ship->id]) ? $plan[(int)$ship->id] : array(), $rows);
            self::$last['overload'][] = $ship->name;
        }
        return $plan;
    }

    /* W1 - THE SHIELD GENERATOR (TACTICAL_AI_PLAN.md 10.10, "W1 as built"). The page will not commit a ship whose active gravitic
       shields and Abbai shield projectors outnumber its shield generator's capacity (ship.js checkShieldGenerator: the generator's
       output plus its boost, 0 when it is destroyed or switched off; gamedata.js "too many active shields"). Every level - this is
       legality, not skill: per ship, the shields over that capacity are switched off, LEAST USEFUL FIRST (rankShields: each shield's
       rating times the enemy fire that can reach it from inside its arc this turn). Run after boost(), which may have bought Hard
       generator levels first, and after every deficit decision (plan, replan, JumpDecider::keepOn), which may have switched the
       generator itself off. Ships not on the board yet are left, as plan() leaves them. */
    public static function shields(AIView $view, array $plan): array
    {
        self::$last['shields'] = 0;
        $turn = $view->turn;
        foreach (AIFallback::ownUnits($view->gamedata, $view->botId) as $ship) {
            if ($ship instanceof FighterFlight || $ship->isTerrain() || $ship->isDestroyed() || !empty($ship->mine)) continue;
            if ($ship->getTurnDeployed($view->gamedata) > $turn) continue;
            $active = self::activeShields($ship, $turn);
            $excess = count($active) - self::shieldCapacity($ship, $turn);
            if ($excess <= 0) continue;
            $rows = array();
            foreach (array_slice(self::rankShields($view, $ship, $active), 0, $excess) as $row) {
                $rows[] = self::switchOff($ship, $row['shield'], $turn);
                self::$last['shields']++;
            }
            $plan[(int)$ship->id] = array_merge(isset($plan[(int)$ship->id]) ? $plan[(int)$ship->id] : array(), $rows);
        }
        return $plan;
    }

    //The shields the page counts against the generator (by name), neither destroyed nor switched off this turn.
    public static function activeShields(BaseShip $ship, int|float|null $turn): array
    {
        $list = array();
        foreach ($ship->systems as $system) {
            if (!in_array($system->name, self::GENERATOR_SHIELDS, true) || $system->isDestroyed() || self::isOff($system, $turn)) continue;
            $list[] = $system;
        }
        return $list;
    }

    /* ship.js checkShieldGenerator's capacity: output + boost of the shield generator - the LAST one that is neither destroyed nor
       off (the page's loop overwrites); 0 without one. The page reads the raw output, as sent (a critical's outputMod is not in it). */
    public static function shieldCapacity(BaseShip $ship, int|float|null $turn): int
    {
        $capacity = 0;
        foreach ($ship->systems as $system) {
            if ($system->name !== 'shieldGenerator' || $system->isDestroyed() || self::isOff($system, $turn)) continue;
            $capacity = (int)$system->output + self::boostLevels($system, $turn);
        }
        return $capacity;
    }

    /* $shields ranked LEAST USEFUL FIRST, each as array('shield', 'worth', 'tie'): worth = the shield's rating (output + outputMod)
       times the enemy fire that can reach the ship from inside its arc this turn (shieldThreats - the bearing as the units stand,
       measured as the engine measures it: BaseShip::getBearingOnUnit, the arc test of checkIsValidAffectingSystem); tie = the same
       with each enemy's worth over its distance, for when no fire reaches; then the later system first. */
    private static function rankShields(AIView $view, BaseShip $ship, array $shields): array
    {
        $threats = self::shieldThreats($view, $ship);
        $rows = array();
        foreach ($shields as $shield) {
            $rating = max(0, (int)$shield->output + (int)$shield->outputMod);
            $fire = 0;
            $tie = 0;
            foreach ($threats as $threat) {
                if (!Mathlib::isInArc($threat['bearing'], (int)$shield->startArc, (int)$shield->endArc)) continue;
                $fire += $threat['fire'];
                $tie += $threat['tie'];
            }
            $rows[] = array('shield' => $shield, 'worth' => $rating * $fire, 'tie' => $rating * $tie);
        }
        usort($rows, function ($a, $b) {
            if ($a['worth'] != $b['worth']) return ($a['worth'] < $b['worth']) ? -1 : 1;
            if ($a['tie'] != $b['tie']) return ($a['tie'] < $b['tie']) ? -1 : 1;
            return (int)$b['shield']->id - (int)$a['shield']->id;
        });
        return $rows;
    }

    /* Per visible enemy (mines aside): its bearing from $ship (degrees from the ship's facing, as the units stand - Movement comes
       later, and a launch is made from where the enemy stands now), the fire it could put on the ship this turn, and its worth over
       its distance. The fire is replan()'s LIKELY case: the two closing at the speeds they have now, no EW lock, every loaded plain
       gun's estimate with no arc asked (a facing changes in Movement); plus each loaded launcher's launch estimate from where it stands. */
    private static function shieldThreats(AIView $view, BaseShip $ship): array
    {
        $turn = $view->turn;
        $threats = array();
        foreach ($view->enemies() as $enemy) {
            if (!empty($enemy->mine)) continue;
            $fire = 0;
            foreach ($view->mounts($enemy) as $mount) {
                $gun = $mount['weapon'];
                if (!$gun->ballistic || $mount['fighter'] !== null || $gun instanceof JumpEngine || $gun->hextarget) continue;
                if ($gun->isDestroyed() || !$view->loaded($gun)) continue;
                $fire += $view->launchEstimate($enemy, $gun, $ship);
            }
            $fire += self::nearer($ship, $enemy, self::speedNow($ship) + self::speedNow($enemy), $turn, function () use ($view, $ship, $enemy) {
                $sum = 0;
                foreach ($view->mounts($enemy) as $mount) {
                    $gun = $mount['weapon'];
                    if (!$view->plainGun($gun, $mount['fighter']) || !$view->loaded($gun)) continue;
                    $sum += $view->estimate($enemy, $gun, $ship, false);
                }
                return $sum;
            });
            $distance = $ship->getHexPos()->distanceTo($enemy->getHexPos());
            $threats[] = array('bearing' => $ship->getBearingOnUnit($enemy), 'fire' => $fire, 'tie' => $view->value($enemy) / max(1, $distance));
        }
        return $threats;
    }

    /* HARD (boost()): how many generator levels are worth buying - the shields over the capacity, most useful first, that face some
       enemy fire this turn (rankShields' worth above 0). A level holds one more shield on. */
    private static function generatorLevelsWanted(AIView $view, BaseShip $ship, ?int $turn): int
    {
        $active = self::activeShields($ship, $turn);
        $capacity = self::shieldCapacity($ship, $turn);
        if (count($active) <= $capacity) return 0;
        $wanted = 0;
        foreach (array_slice(array_reverse(self::rankShields($view, $ship, $active)), $capacity) as $row) {
            if ($row['worth'] > 0) $wanted++;
        }
        return $wanted;
    }

    /* The shield generator a boost would go on (the one shieldCapacity() reads), or null: alive, switched on, boostable, not boosted
       yet this turn, and at a price the port knows (boostPrice - its boostEfficiency is its power need, power.js countBoostPowerUsed).
       The page's plus button: canBoost (not switched off) and no maxBoostLevel (hasMaxBoost is false). */
    private static function generatorBoostable(BaseShip $ship, ?int $turn): ?ShipSystem
    {
        $found = null;
        foreach ($ship->systems as $system) {
            if ($system->name !== 'shieldGenerator' || $system->isDestroyed() || self::isOff($system, $turn)) continue;
            $found = $system;
        }
        if ($found === null || empty($found->boostable) || self::hasRow($found, $turn, 2) || self::boostPrice($found, 0) === null) return null;
        return $found;
    }

    //shipManager.power.getBoost: the boost levels of $system's rows of this turn.
    private static function boostLevels(ShipSystem $system, int|float|null $turn): int
    {
        $levels = 0;
        foreach ($system->power as $power) {
            if ((int)$power->turn === (int)$turn && (int)$power->type === 2) $levels += (int)$power->amount;
        }
        return $levels;
    }

    /* $ship's Interceptors that a boost would turn to offence, each as array('gun' => the weapon, 'boosted' => array('fireControl',
       'intercept') as the server will set them): fire control null against everything now and some once boosted, an intercept rating
       now and none then; loaded; and a boost the page's plus button takes (power.js clickPlus: boostable, not switched off -
       canBoost - and under the maxBoostLevel hasMaxBoost() holds it to). */
    private static function offensiveInterceptors(AIView $view, BaseShip $ship, ?int $turn): array
    {
        $list = array();
        foreach ($ship->systems as $system) {
            if (!($system instanceof InterceptorMkI) || $system->isDestroyed() || empty($system->boostable)) continue;
            if (self::isOff($system, $turn) || self::hasRow($system, $turn, 2) || (int)$system->maxBoostLevel < 1) continue;
            if ((int)$system->intercept <= 0 || !$view->loaded($system)) continue;
            $fc = $system->fireControl;
            if (isset($fc[0]) || isset($fc[1]) || isset($fc[2])) continue;
            $boosted = self::boostedState($system, $turn);
            if (!isset($boosted['fireControl'][0]) || $boosted['intercept'] > 0) continue;
            $list[] = array('gun' => $system, 'boosted' => $boosted);
        }
        return $list;
    }

    /* The fire control and intercept rating the server gives $gun boosted this turn - its OWN setSystemDataWindow (what
       prepareForPlayer's beforeTurn sweep runs, and so what the page is sent), on a copy: that method also rebuilds the damage
       arrays and firing mode, which the live weapon must not have done twice. */
    private static function boostedState(Weapon $gun, ?int $turn): array
    {
        $copy = clone $gun;
        $copy->power[] = new PowerManagementEntry(-1, 0, $gun->id, 2, $turn, 1);
        $copy->setSystemDataWindow($turn);
        return array('fireControl' => $copy->fireControl, 'intercept' => (int)$copy->intercept);
    }

    /* Which of these enemy flights $gun, given fire control $fireControl (its boosted one), could hit this turn - both as close as they
       could come, every EW point of the ship locked on (boost()'s reach test). The arcs are asked separately (interceptors()). */
    private static function flightsInReach(AIView $view, BaseShip $ship, array $flights, Weapon $gun, array $fireControl): array
    {
        $turn = $view->turn;
        $points = EWDecider::points($ship, $turn);
        $own = self::maxMove($ship);
        $reached = array();
        foreach ($flights as $flight) {
            $steps = $own + self::maxMove($flight) + AIConfig::POWER_REACH_SLACK;
            $inReach = self::nearer($ship, $flight, $steps, $turn, function () use ($view, $ship, $flight, $gun, $fireControl, $points, $turn) {
                $keptEW = $ship->EW;
                $keptFc = $gun->fireControl;
                if ($points > 0) $ship->EW[] = new EWentry(-1, $ship->id, $turn, 'OEW', $points, $flight->id);
                $gun->fireControl = $fireControl;
                try {
                    return $view->estimate($ship, $gun, $flight, false) > 0;
                } finally {
                    $ship->EW = $keptEW;
                    $gun->fireControl = $keptFc;
                }
            });
            if ($inReach) $reached[] = $flight;
        }
        return $reached;
    }

    /* How many interceptable shots these enemy SHIPS could put on $ship this turn: one per loaded gun that can be intercepted
       (FireDecider::interceptable - a laser cannot) and would have a chance at the ship, and per loaded launcher in range - each with
       both as close as they could come and every EW point of the enemy locked on (boost()'s reach test). An interceptor stops one
       ORDER, so a gun counts once whatever its shots or pulses. */
    private static function shipShots(AIView $view, BaseShip $ship, array $ships): int|float
    {
        $turn = $view->turn;
        $own = self::maxMove($ship);
        $shots = 0;
        foreach ($ships as $enemy) {
            $steps = $own + self::maxMove($enemy) + AIConfig::POWER_REACH_SLACK;
            $enemyPoints = EWDecider::points($enemy, $turn);
            $shots += self::nearer($ship, $enemy, $steps, $turn, function () use ($view, $ship, $enemy, $enemyPoints, $turn) {
                $kept = $enemy->EW;
                if ($enemyPoints > 0) $enemy->EW[] = new EWentry(-1, $enemy->id, $turn, 'OEW', $enemyPoints, $ship->id);
                try {
                    $distance = $ship->getHexPos()->distanceTo($enemy->getHexPos());
                    $count = 0;
                    foreach ($view->mounts($enemy) as $mount) {
                        $gun = $mount['weapon'];
                        if ($gun->isDestroyed() || !$view->loaded($gun) || !FireDecider::interceptable($gun) || $view->sustainedHit($gun, $ship)) continue; //(W2: a sustained follow-up that hits by itself)
                        if ($gun->ballistic) {
                            if ($gun instanceof JumpEngine || ((int)$gun->range > 0 && $distance > (int)$gun->range)) continue;
                        } else if (!$view->plainGun($gun) || $view->estimate($enemy, $gun, $ship, false) <= 0) {
                            continue;
                        }
                        $count += max(1, (int)$gun->guns);
                    }
                    return $count;
                } finally {
                    $enemy->EW = $kept;
                }
            });
        }
        return $shots;
    }

    /* Which of $ship's guns could fire at an enemy this turn, and what the enemy could fire at it: array('guns' => weapon id
       => true for a gun of the ship that reaches some enemy, 'shots' => how many enemy orders could reach the ship (one per
       loaded gun or launcher - an interceptor stops one order), 'fight' => a LOADED gun of either side reaches - EW has a use
       this turn). Each pair
       is asked with the ship as close to the enemy as both could come (maxMove, both ways) and the best case for the shooter:
       every EW point of its ship locked on to the other, no DEW against it (this turn's is not set yet). (Public since the user's
       ruling on game 5826: EWDecider asks it whether any return fire could reach a ship at all.)
       $likely (2026-11-26, replan()): the likely case instead - the two closing at the speeds they have now, no slack, and no EW
       lock (this turn's EW is not set yet, and it is spread): a deficit must switch something off either way, and the best case
       gave 6197's White Star Molecular Pulsars 14 damage each 19 hexes out with all 10 of its points on one Bin'Tak (0.4 without).
       It adds 'plain' (weapon id => true: every plain gun asked) and 'damage' (weapon id => its best expected damage at an enemy). */
    public static function reaches(AIView $view, BaseShip $ship, array $enemies, bool $likely = false): array
    {
        $turn = $view->turn;
        $result = array('guns' => array(), 'shots' => 0, 'fight' => false);
        $points = $likely ? 0 : EWDecider::points($ship, $turn);
        $own = self::maxMove($ship);

        foreach ($enemies as $enemy) {
            $steps = $likely ? self::speedNow($ship) + self::speedNow($enemy) : $own + self::maxMove($enemy) + AIConfig::POWER_REACH_SLACK;
            $enemyPoints = ($enemy instanceof FighterFlight) ? 0 : EWDecider::points($enemy, $turn);
            /* W11 ($likely): which guns have the enemy in arc AS THE UNITS STAND - asked before nearer(), which can walk the two into one
               hex, where every bearing reads dead ahead */
            $inArc = array();
            if ($likely) {
                foreach ($view->mounts($ship) as $mount) {
                    $gun = $mount['weapon'];
                    if (!$gun->isDestroyed() && $view->plainGun($gun)) $inArc[(int)$gun->id] = $view->onArc($ship, $gun, $enemy);
                }
            }
            self::nearer($ship, $enemy, $steps, $turn, function () use ($view, $ship, $enemy, $points, $enemyPoints, $turn, $likely, $inArc, &$result) {
                $keptOwn = $ship->EW;
                $keptEnemy = $enemy->EW;
                if ($points > 0) $ship->EW[] = new EWentry(-1, $ship->id, $turn, 'OEW', $points, $enemy->id);
                if ($enemyPoints > 0) $enemy->EW[] = new EWentry(-1, $enemy->id, $turn, 'OEW', $enemyPoints, $ship->id);
                try {
                    $distance = $ship->getHexPos()->distanceTo($enemy->getHexPos());
                    foreach ($view->mounts($ship) as $mount) {
                        $gun = $mount['weapon'];
                        //($likely: every enemy is asked, for the best damage of each gun)
                        if ($gun->isDestroyed() || $gun->isOfflineOnTurn($turn) || (!$likely && isset($result['guns'][(int)$gun->id]))) continue;
                        if ($gun->ballistic) {
                            //a launcher of its own launches this turn with this turn's EW: a fight, if it is loaded and in range
                            if (!($gun instanceof JumpEngine) && !$gun->hextarget && $view->loaded($gun) && ((int)$gun->range == 0 || $distance <= (int)$gun->range)) $result['fight'] = true;
                            continue;
                        }
                        if (!$view->plainGun($gun)) continue;
                        if ($likely) $result['plain'][(int)$gun->id] = true;
                        $damage = $view->estimate($ship, $gun, $enemy, false);
                        if ($damage <= 0) continue;
                        $result['guns'][(int)$gun->id] = true;
                        if ($likely) {
                            $result['damage'][(int)$gun->id] = max(isset($result['damage'][(int)$gun->id]) ? $result['damage'][(int)$gun->id] : 0, $damage);
                            //W11: the same when the enemy is in the gun's arc as the units stand (the ship's facing of the start of the turn) -
                            //sheddable() counts a gun the ship must turn for at AIConfig::SHED_TURN_SHARE
                            $arc = !empty($inArc[(int)$gun->id]) ? $damage : 0;
                            $result['arc'][(int)$gun->id] = max(isset($result['arc'][(int)$gun->id]) ? $result['arc'][(int)$gun->id] : 0, $arc);
                        }
                        if ($view->loaded($gun)) $result['fight'] = true;
                    }
                    foreach ($view->mounts($enemy) as $mount) {
                        $gun = $mount['weapon'];
                        if ($gun->isDestroyed() || ($mount['fighter'] !== null && $mount['fighter']->isDestroyed()) || !$view->loaded($gun)) continue;
                        if ($gun->ballistic) {
                            //a launcher: its launch range (none = any), every round it may send interceptable
                            if ($gun instanceof JumpEngine || $gun->hextarget || ((int)$gun->range > 0 && $distance > (int)$gun->range)) continue;
                        } else {
                            if (!$view->plainGun($gun, $mount['fighter']) || $view->estimate($enemy, $gun, $ship, false) <= 0) continue;
                        }
                        //an interceptor stops one ORDER (InterceptModel) - one per gun, whatever its shots or pulses
                        $result['shots'] += max(1, (int)$gun->guns);
                        $result['fight'] = true;
                    }
                } finally {
                    $ship->EW = $keptOwn;
                    $enemy->EW = $keptEnemy;
                }
            });
        }

        return $result;
    }

    /* The one-turn guns of $ship that may pay for a boost, least useful first: on, loaded in a turn, ones the page's Off button
       allows (canOffline), reaching no enemy this turn - and not among the interceptors kept for the enemy's shots (the best
       intercept ratings, one per shot). A gun with ammunition, a compound gun or one with a firing order is left alone. */
    private static function idle(AIView $view, BaseShip $ship, array $reach): array
    {
        $turn = $view->turn;
        $guns = array();
        $interceptors = array();
        $drives = array();
        $immobile = self::immobileTarget($view);
        foreach ($ship->systems as $system) {
            /* (2026-11-26 - the user's tester: "unless the enemy team has a stationary base, a Hard opponent should deactivate Mass
               Drivers for spare power") A gun that only ever hits a speed-0 Enormous unit (Weapon::$targetsImmobile - the Mass Driver:
               MassDriver::calculateHitBase) is no use while the enemy has none: it pays first, its slow loading lost for nothing. */
            if ($system instanceof Weapon && !empty($system->targetsImmobile) && !$immobile && $system->powerReq > 0 && !$system->isDestroyed()
                && !self::isOff($system, $turn) && !self::hasRow($system, $turn, 2) && empty($system->stripForJson()->powerLocked)) {
                $ordered = false;
                foreach ($system->fireOrders as $fire) if ((int)$fire->turn === (int)$turn) $ordered = true;
                if (!$ordered) $drives[] = $system;
                continue;
            }
            /* Stage T6e (the user, 2026-11-21): a jump engine with more than half its boxes lost is not used to jump (JumpDecider - its
               failure chance is the share lost) and "can be deactivated for extra power by Hard CPU opponents": it pays first. */
            if ($system instanceof JumpEngine) {
                if (!$system->isDestroyed() && $system->powerReq > 0 && JumpDecider::driveDamage($system) > AIConfig::JUMP_MAX_DRIVE_DAMAGE
                    && !self::isOff($system, $turn) && !self::hasRow($system, $turn, 2) && empty($system->stripForJson()->powerLocked)) {
                    $ordered = false;
                    foreach ($system->fireOrders as $fire) if ((int)$fire->turn === (int)$turn) $ordered = true;
                    if (!$ordered) $drives[] = $system;
                }
                continue;
            }
            if (!($system instanceof Weapon) || $system instanceof DualWeapon || $system instanceof DuoWeapon) continue;
            //(W11) a weapon nobody aims - a Spark Field (sparkFields() decides it), a hex weapon such as a Plasma Web - has no reach to judge it by
            if ($system->hextarget || !empty($system->autoFireOnly)) continue;
            if ($system->powerReq <= 0 || $system->isDestroyed() || self::isOff($system, $turn) || self::hasRow($system, $turn, 2)) continue;
            //(W11: a Gravitic Bolt's and a Graviton Pulsar's normal load is their loading time PLUS their boost levels - an old recharge
            //rule, a cooldown since 2020 - so it charges nothing and is a one-turn gun like any other: BoostDecider::loadQuirk)
            if ($system->ballistic || (int)$system->loadingtime != 1 || ((int)$system->getNormalLoad() > 1 && !BoostDecider::loadQuirk($system)) || !$view->loaded($system)) continue;
            if ($system->alwaysoverloading || $system->isOverloadingOnTurn($turn) || !empty($system->checkAmmoMagazine)) continue;
            $sent = $system->stripForJson();
            $vars = get_object_vars($system); //public properties only (AIView::flag reads a weapon's flags the same way)
            if (!empty($sent->powerLocked) || isset($vars['ammunition']) || isset($sent->ammunition)) continue;
            foreach ($system->fireOrders as $fire) {
                if ((int)$fire->turn === (int)$turn) continue 2;
            }
            if ((int)$system->intercept > 0) $interceptors[] = $system;
            if (isset($reach['guns'][(int)$system->id])) continue;
            $guns[] = $system;
        }

        //the interceptors the enemy's shots could need stay on: one per shot, the best ratings first
        usort($interceptors, function ($a, $b) {
            return ((int)$a->intercept !== (int)$b->intercept) ? (int)$b->intercept - (int)$a->intercept : (int)$a->id - (int)$b->id;
        });
        $kept = array();
        foreach (array_slice($interceptors, 0, $reach['shots']) as $gun) $kept[(int)$gun->id] = true;

        $list = array();
        foreach ($guns as $gun) {
            if (isset($kept[(int)$gun->id])) continue;
            $worth = (($gun->minDamage + $gun->maxDamage) / 2) * max(1, (int)$gun->defaultShots) * max(1, (int)$gun->guns) / $gun->powerReq;
            $list[] = array($worth, (int)$gun->id, $gun);
        }
        usort($list, function ($a, $b) {
            return ($a[0] != $b[0]) ? (($a[0] < $b[0]) ? -1 : 1) : $a[1] - $b[1];
        });
        return array_merge($drives, array_map(function ($row) { return $row[2]; }, $list));
    }

    //Does the enemy have a unit a Mass Driver could hit (MassDriver::calculateHitBase): an Enormous one that is a base or stands at speed 0?
    private static function immobileTarget(AIView $view): bool
    {
        foreach ($view->enemies() as $enemy) {
            if (empty($enemy->Enormous)) continue;
            if (!empty($enemy->base) || !empty($enemy->smallBase) || (int)$enemy->getSpeed() === 0) return true;
        }
        return false;
    }

    /* The system a boost of $kind would go on, or null: 'scanner' - the one the page lets a player boost, its highest-rated
       sensors (power.js getHighestSensorsId: the first of the best by output among those NOT SWITCHED OFF - a destroyed one is
       in the comparison, at 0, and when it comes first the page offers no boost at all), when every EW system of the ship is
       an ordinary Scanner or ELINT Scanner (their price and limit are ported - any other is left alone); 'engine' - an ordinary
       Engine, switched on, the cheapest a level. A destroyed or switched-off system is never the one boosted. */
    private static function boostable(BaseShip $ship, ?int $turn, string $kind): ?ShipSystem
    {
        $best = null;
        $bestKey = null;
        foreach ($ship->systems as $system) {
            if ($kind === 'scanner') {
                if (!($system instanceof Scanner) && $system->outputType !== 'EW') continue;
                $class = get_class($system);
                if ($class !== 'Scanner' && $class !== 'ElintScanner') return null;
                if (self::isOff($system, $turn)) continue;
                $key = $system->isDestroyed() ? 0 : -(int)$system->getOutput();
            } else {
                if (get_class($system) !== 'Engine' || $system->isDestroyed() || self::isOff($system, $turn)) continue;
                $key = self::boostPrice($system, 0);
                if ($key === null) continue;
            }
            if ($bestKey === null || $key < $bestKey || ($key == $bestKey && (int)$system->id < (int)$best->id)) {
                $best = $system;
                $bestKey = $key;
            }
        }
        if ($best === null || $best->isDestroyed() || empty($best->boostable) || self::hasRow($best, $turn, 2)) return null;
        return $best;
    }

    /* What ONE more boost level costs when $levels are bought - power.js countBoostPowerUsed: 'output+1' costs the rating plus
       the level (output+1, output+2, ...), a number that much a level - or null for a price the port does not know. The
       efficiency and rating are the page's (the payload's, which an Advanced Engine Module or an officer may have changed). */
    public static function boostPrice(?ShipSystem $system, int $levels): int|float|null
    {
        $sent = $system->stripForJson();
        $efficiency = isset($sent->boostEfficiency) ? $sent->boostEfficiency : $system->boostEfficiency;
        $output = isset($sent->output) ? (int)$sent->output : (int)$system->output;
        if ($efficiency === 'output+1') return $output + (int)$levels + 1;
        if (is_int($efficiency) || (is_string($efficiency) && ctype_digit($efficiency))) return max(0, (int)$efficiency) > 0 ? (int)$efficiency : null;
        return null;
    }

    /* The most boost levels the page's plus button allows (power.js clickPlus: a limit only where hasMaxBoost() says so - a
       Scanner when its maxBoostLevel is above 0; an Engine never). */
    private static function boostLimit(ShipSystem $system): int
    {
        if ($system instanceof Scanner) {
            $sent = $system->stripForJson();
            $limit = isset($sent->maxBoostLevel) ? (int)$sent->maxBoostLevel : (int)$system->maxBoostLevel;
            return $limit > 0 ? $limit : PHP_INT_MAX;
        }
        return PHP_INT_MAX;
    }

    /* The most hexes a unit could cover this turn: its speed and all the acceleration its thrust buys (an Engine's output, a
       flight's free thrust, over the unit's acceleration cost). A unit that does not move by thrust covers none.
       (Public since stage T6b: Posture's "can it still fight" asks the same reach.) */
    public static function maxMove(BaseShip $unit): int|float
    {
        if (!empty($unit->base) || !empty($unit->smallBase) || !empty($unit->osat) || !empty($unit->mine) || $unit->isTerrain()) return 0;
        $last = $unit->getLastMovement();
        $speed = $last ? max(0, (int)$last->speed) : 0;
        if ($unit instanceof FighterFlight) $thrust = (int)$unit->freethrust;
        else {
            $thrust = 0;
            foreach ($unit->systems as $system) {
                if ($system instanceof Engine && !$system->isDestroyed()) $thrust += max(0, (int)$system->getOutput());
            }
        }
        $accel = (float)$unit->accelcost;
        return $speed + ($accel > 0 ? (int)floor($thrust / $accel) : 0);
    }

    /* Run $work with $ship standing $steps hexes nearer $target (never past it) - a movement row of this turn on top of its
       list, taken off again whatever happens. (Public since stage T6b, for Posture.) */
    //(2026-11-26) The speed a unit has now (its last movement row's), 0 for one that never moves.
    public static function speedNow(BaseShip $unit): int
    {
        if (!empty($unit->base) || !empty($unit->smallBase) || !empty($unit->osat) || !empty($unit->mine) || $unit->isTerrain()) return 0;
        $last = $unit->getLastMovement();
        return $last ? max(0, (int)$last->speed) : 0;
    }

    public static function nearer(BaseShip $ship, BaseShip $target, int|float $steps, ?int $turn, callable $work)
    {
        $last = $ship->getLastMovement();
        $position = $ship->getHexPos();
        $goal = $target->getHexPos();
        for ($i = 0; $i < $steps && $position->distanceTo($goal) > 0; $i++) {
            $best = null;
            for ($direction = 0; $direction < 6; $direction++) {
                $next = $position->moveToDirection($direction);
                if ($best === null || $next->distanceTo($goal) < $best->distanceTo($goal)) $best = $next;
            }
            $position = $best;
        }
        $ship->movement[] = new MovementOrder(-1, 'move', $position, 0, 0, (int)$last->speed, (int)$last->heading, (int)$last->facing, false, $turn, 0, 0);
        try {
            return $work();
        } finally {
            array_pop($ship->movement);
        }
    return null; }

    /* Is this a ship whose balance the port below answers for? $ownBoosts (stage T7, interceptors()): every boost row of the turn is
       taken as the bot's own. Without it a row the bot wrote itself this turn (self::$own - sparkFields(), boost()) still never counts
       against the ship: only a boost or an overload it did not write does (a bot's load carries no power row of the turn it is deciding).
       W11 (2026-11-28): a Mag-Gravitic reactor (fixed power) and a Plasma Battery are no longer refused - balance() ports both. */
    public static function understands(BaseShip $ship, int|float|null $turn, bool $ownBoosts = false): bool
    {
        $reactor = self::reactor($ship);
        if (!$reactor || $reactor->isDestroyed()) return false;
        if (self::crits($reactor, 'ForcedOfflineOneTurn', $turn) > 0) return false; //powerless: the page asks nothing of it

        foreach ($ship->systems as $system) {
            if ($system->name === 'powerCapacitor') return false; //the Vorlons' (W12)
            foreach ($system->power as $power) {
                if ((int)$power->turn !== (int)$turn || isset(self::$own[spl_object_id($power)])) continue;
                if ((int)$power->type === 3 || ((int)$power->type === 2 && !$ownBoosts)) return false;
            }
        }
        return true;
    }

    /* shipManager.power.getReactorPower (a base: its own branch, G3 - below): what the reactor gives beyond the ship's needs, plus
       the need of every system that is off, less this turn's boosts (countBoostPowerUsed) and overloads (a system's need again).
       W11: a FIXED-power reactor (Mag-Gravitic - fixedPower) gives its output whatever is destroyed, and every system that is on and
       not destroyed draws its need from it; a Plasma Battery's charge is already in the reactor's outputMod in Initial Orders
       (Reactor::effectCriticals). Negative = the deficit the page will not let a player commit. Not ported (no ready faction has
       them): the jump engines' abduction / vortex draws (Walkers, Vorlons) and the officers' reactor bonuses. */
    public static function balance(BaseShip $ship, int|float|null $turn): int|float
    {
        if (!empty($ship->base)) {
            /* G3 (plan 10.10 "G3 - bases and OSATs"): getReactorPower's base branch - the page asks ship.base only. A reactor per
               section, sorted by location (getAllReactors): the first one's output whatever its state; then every reactor still
               standing adds its outputMod less its one-turn drain, and takes its section's whole need back off for an
               OutputReducedOneTurn critical of this turn or the last (getPowerNeedForSection). Fixed power if any reactor gives it. */
            $reactors = array_values(array_filter($ship->systems, function ($system) { return $system->name === 'reactor'; }));
            usort($reactors, function ($a, $b) { return (int)$a->location - (int)$b->location; });
            $output = $reactors[0]->output;
            $fixed = false;
            foreach ($reactors as $reactor) {
                if ($reactor->isDestroyed()) continue;
                $sent = $reactor->stripForJson();
                $output += $reactor->outputMod - (isset($sent->edfDrain) ? (int)$sent->edfDrain : 0);
                $fixed = $fixed || !empty($reactor->fixedPower);
                foreach ($reactor->criticals as $critical) {
                    if ($critical->phpclass !== 'OutputReducedOneTurn') continue;
                    if ((int)$critical->turn === (int)$turn - 1 || (int)$critical->turn === (int)$turn) $output -= self::sectionNeed($ship, $reactor->location);
                }
            }
        } else {
            $reactor = self::reactor($ship);
            $sent = $reactor->stripForJson(); //the one-turn drains (Energy Draining Field, EM storm) reach the page as edfDrain
            $output = $reactor->output + $reactor->outputMod - (isset($sent->edfDrain) ? (int)$sent->edfDrain : 0);
            $fixed = !empty($reactor->fixedPower);
        }

        foreach ($ship->systems as $system) {
            if ($system->displayName === 'C&C') $output -= self::crits($system, 'tmppowerdown', $turn);
            if ($system->isDestroyed()) continue;
            if ($fixed) $output -= $system->powerReq;
            if (self::isOff($system, $turn)) {
                $output += $system->powerReq;
                continue;
            }
            foreach ($system->power as $power) {
                if ((int)$power->turn !== (int)$turn) continue;
                if ((int)$power->type === 2) $output -= self::boostUsed($system, $turn);
                else if ((int)$power->type === 3) $output -= $system->powerReq;
            }
        }

        return $output;
    }

    //G3 - power.js getPowerNeedForSection: the need of every system of the section that is not destroyed.
    private static function sectionNeed(BaseShip $ship, $location)
    {
        $need = 0;
        foreach ($ship->systems as $system) {
            if ((int)$system->location === (int)$location && !$system->isDestroyed()) $need += $system->powerReq;
        }
        return $need;
    }

    /* W11 - power.js countBoostPowerUsed: what $system's boost of this turn costs - 'output+1' the rating plus each level (output+1,
       output+2, ...), a number that much a level (0 for a free boost: an Interceptor, a reactor's overload); anything else 0. */
    public static function boostUsed(ShipSystem $system, int|float|null $turn): int|float
    {
        $levels = AIView::boostLevel($system, $turn);
        if ($levels <= 0 || $system->isDestroyed()) return 0;
        $sent = $system->stripForJson();
        $efficiency = isset($sent->boostEfficiency) ? $sent->boostEfficiency : $system->boostEfficiency;
        if ($efficiency === 'output+1') {
            $output = isset($sent->output) ? (int)$sent->output : (int)$system->output;
            $cost = 0;
            for ($i = 1; $i <= $levels; $i++) $cost += $output + $i;
            return $cost;
        }
        if (is_int($efficiency) || (is_string($efficiency) && ctype_digit($efficiency))) return (int)$efficiency * $levels;
        return 0;
    }

    //W11: a power row of the bot's own on $system - written onto the system, remembered as the bot's (understands()), and returned as posted.
    private static function ownRow(BaseShip $ship, ShipSystem $system, int $type, ?int $turn, int $amount): array
    {
        $row = new PowerManagementEntry(-1, $ship->id, $system->id, $type, $turn, $amount);
        $system->power[] = $row;
        self::$own[spl_object_id($row)] = true;
        return AIOrderBuilder::power($ship->id, $system->id, $turn, $type, $amount);
    }

    /* W7 (the user, 2026-11-28: "Charge batteries") - THE PLASMA BATTERIES' CHARGE, as the page posts it at the Initial Orders commit
       (PlasmaBattery.doIndividualNotesTransfer, battery by battery in the ship's system order): what the reactor gives beyond the ship's
       needs - the charge they held counts in it (Reactor::effectCriticals adds it to the reactor's outputMod in Initial Orders) - goes
       back into them, each up to its capacity (what is left of it, an Expert Plasma Scientist's point too: getMaxCapacity), the rest
       lost. The server stores what it is sent (PlasmaBattery::generateIndividualNotes) and asks nothing: a bot that posted none emptied
       its batteries at its first commit - no Anti-Fighter Plasma Web could draw on them (PlasmaWebDecider). PowerDecider makes no other
       decision on such a ship (understands()), so its balance is the page's as the ship is loaded - the rows plan() switched off
       included. battery id => charge; empty for a ship with none, a base (the page balances one its own way) or no reactor. */
    public static function batteries(BaseShip $ship, int|float|null $turn): array
    {
        if (!empty($ship->base) || !empty($ship->smallBase) || $ship instanceof FighterFlight) return array();
        $batteries = array();
        foreach ($ship->systems as $system) {
            if ($system instanceof PlasmaBattery) $batteries[] = $system;
        }
        $reactor = self::reactor($ship);
        if (count($batteries) == 0 || !$reactor || $reactor->fixedPower) return array();

        $surplus = self::balance($ship, $turn);
        $charges = array();
        foreach ($batteries as $battery) {
            $charge = max(0, min((int)$battery->getMaxCapacity(), (int)$surplus));
            $surplus -= $charge;
            $charges[(int)$battery->id] = $charge;
        }
        return $charges;
    }

    /* Stage T6c: keep a system on that plan() switched off for a deficit - a ship leaving the battle needs its jump engine, which
       plan() sheds first - by switching off the next systems in sheddable()'s order instead. $plan is plan()'s (by reference). Returns
       a function that puts everything back, or null (nothing changed) when the system was not switched off by plan() this turn, or
       the rest of the ship cannot pay for it. */
    public static function keepOn($ship, ?ShipSystem $system, array &$plan, ?int $turn)
    {
        $id = (int)$ship->id;
        if (self::forcedOff($system, $turn) || !self::hasRow($system, $turn, 1)) return null;

        $savedPlan = isset($plan[$id]) ? $plan[$id] : null;
        $savedPower = array();
        foreach ($ship->systems as $other) $savedPower[spl_object_id($other)] = array($other, $other->power);
        $undo = function () use (&$plan, $id, $savedPlan, $savedPower) {
            foreach ($savedPower as $saved) $saved[0]->power = $saved[1];
            if ($savedPlan === null) unset($plan[$id]);
            else $plan[$id] = $savedPlan;
        };

        $system->power = array_values(array_filter($system->power, function ($power) use ($turn) { return !((int)$power->turn === (int)$turn && (int)$power->type === 1); }));
        $rows = array();
        foreach (($savedPlan === null ? array() : $savedPlan) as $row) {
            if ((int)$row['systemid'] === (int)$system->id && (int)$row['type'] === 1) continue;
            $rows[] = $row;
        }
        $balance = self::balance($ship, $turn);
        foreach (self::sheddable($ship, $turn) as $other) {
            if ($balance >= 0) break;
            if ($other === $system) continue;
            $rows[] = self::switchOff($ship, $other, $turn);
            $balance += $other->powerReq;
        }
        if ($balance < 0) {
            $undo();
            return null;
        }
        if (count($rows) > 0) $plan[$id] = $rows;
        else unset($plan[$id]);
        return $undo;
    }

    /* The systems a deficit may switch off, in the order they go. What the page's Off button
       allows (SystemInfoButtons canOffline): a system that draws power, is on, and is not locked on.
       THE ORDER (the user's tester, 2026-11-26 - live game 7857: "at first reactor critical the Jump Drive was turned off - this should
       be a last resort for an undamaged jump drive, not the first"; local game 6197: a White Star Command should "keep the Jammer
       powered"): a jump engine too damaged to jump with (JumpDecider::driveDamage over JUMP_MAX_DRIVE_DAMAGE - it is never used);
       with $reach (replan(), the skill 'powerReach' - reaches()), the guns that reach no enemy this turn, loaded or not, the
       shortest-ranged first (the steepest range penalty: the last to come within reach); weapons still loading; every other system;
       the loaded weapons, least fire for its power first; a Jammer; the scanner; and LAST a jump engine with half its boxes or more
       (the user, 2026-11-26: "a Jump Engine with 50% or more health should be the last thing to deactivate. Scanners go before
       it" - an Engine draws no power, so it is never on the list). Until then a jump engine went first whatever its state, and a Jammer with the other systems, before any gun.
       (A gun switched off does not load: "still loading" first kept 6197's White Star Neutron Laser - fired on turn 1, so loading
       on turn 2 - off for the rest of the game, its pulsars on far out of reach. With the reach known, the pulsars go first there.) */
    public static function sheddable(BaseShip $ship, int|float|null $turn, ?array $reach = null): array
    {
        $list = array();
        foreach ($ship->systems as $system) {
            if ($system->powerReq <= 0 || in_array($system->name, self::KEEP_ON, true)) continue;
            if ($system->isDestroyed() || self::isOff($system, $turn)) continue;
            $sent = $system->stripForJson();
            if (!empty($sent->powerLocked)) continue;

            if ($system instanceof JumpEngine) $rank = (JumpDecider::driveDamage($system) > AIConfig::JUMP_MAX_DRIVE_DAMAGE) ? 0 : 6;
            //W11: a Spark Field with the reach known (replan()) - with no enemy likely in its radius it goes with the guns that reach nothing,
            //else with the loaded guns by what it should do (BoostDecider::sparkReach)
            else if ($system instanceof SparkField && $reach !== null && isset($reach['spark'][(int)$system->id])) $rank = ($reach['spark'][(int)$system->id] > 0) ? 3 : 0.5;
            else if ($system instanceof Weapon) {
                $rank = ($system->loadingtime > $system->turnsloaded && $system->loadingtime > $system->overloadturns) ? 1 : 3;
                //with the reach known (replan()), a plain gun that can do nothing this turn goes first, and any other is ranked with the
                //loaded ones by the fire it should give for its power this turn - loading or not (a gun switched off does not load)
                if ($reach !== null && isset($reach['plain'][(int)$system->id])) $rank = isset($reach['damage'][(int)$system->id]) ? 3 : 0.5;
            }
            else if ($system instanceof Jammer) $rank = 3.5;
            else if ($system instanceof Engine) $rank = 4;
            //W1 (the user, 2026-11-27: "Before the Scanner"): every shield goes off with it (shields())
            else if ($system->name === 'shieldGenerator') $rank = 4.5;
            else if ($system instanceof Scanner) $rank = 5;
            else $rank = 2;

            //within a rank: the gun that gives least fire for its power first; anything else in its own order - among the guns that
            //reach nothing, the steepest range penalty first (worth then counts down from it)
            $worth = 0;
            if ($system instanceof Weapon && !($system instanceof JumpEngine)) {
                $worth = (($system->minDamage + $system->maxDamage) / 2) * max(1, (int)$system->defaultShots) * max(1, (int)$system->guns)
                    / max(1, (int)$system->loadingtime) / $system->powerReq;
                $id = (int)$system->id;
                if ($system instanceof SparkField && $reach !== null && isset($reach['spark'][$id])) $worth = $reach['spark'][$id] / $system->powerReq;
                else if ($rank == 0.5) $worth = -1000 * (float)$system->rangePenalty + $worth / 1000;
                else if ($reach !== null && isset($reach['damage'][$id])) {
                    /* W11 (the Ipsha, whose deficit is every turn - which Surge Cannons to power): the fire a gun should give counts in full
                       in its arc as the ship stands, and at AIConfig::SHED_TURN_SHARE where the ship would have to turn to it */
                    $arc = isset($reach['arc'][$id]) ? min($reach['arc'][$id], $reach['damage'][$id]) : $reach['damage'][$id];
                    $fire = $arc + AIConfig::SHED_TURN_SHARE * ($reach['damage'][$id] - $arc);
                    $worth = $fire / max(1, (int)$system->loadingtime) / $system->powerReq;
                }
            }
            $list[] = array($rank, $worth, (int)$system->id, $system);
        }

        usort($list, function ($a, $b) {
            if ($a[0] != $b[0]) return ($a[0] < $b[0]) ? -1 : 1; //(ranks are fractional since 2026-11-26)
            if ($a[1] != $b[1]) return ($a[1] < $b[1]) ? -1 : 1;
            return $a[2] - $b[2];
        });

        return array_map(function ($row) { return $row[3]; }, $list);
    }

    //shipManager.power.isOfflineOnTurn: forced off by a critical, or carrying an "off" row this turn.
    public static function isOff(ShipSystem $system, int|float|null $turn): bool
    {
        return self::forcedOff($system, $turn) || self::hasRow($system, $turn, 1);
    }

    //Forced off by the game (a ForcedOffline critical) - not by a player's own row. Public since stage T6b (Posture).
    public static function forcedOff(?ShipSystem $system, int|float|null $turn): bool
    {
        return self::crits($system, 'ForcedOfflineOneTurn', $turn) > 0 || self::crits($system, 'ForcedOfflineForTurns', $turn) > 0;
    }

    //shipManager.criticals.countCriticalOnTurn, on the criticals the page is sent.
    public static function crits(?ShipSystem $system, string $name, int|float|null $turn): int
    {
        $count = 0;
        foreach ($system->criticals as $critical) {
            if ($critical->phpclass === $name && $critical->turn <= $turn && ($critical->turnend == 0 || $critical->turnend >= $turn)) $count++;
        }
        return $count;
    }

    private static function hasRow(?ShipSystem $system, int|float|null $turn, int $type): bool
    {
        foreach ($system->power as $power) {
            if ((int)$power->turn === (int)$turn && (int)$power->type === $type) return true;
        }
        return false;
    }

    private static function switchOff(BaseShip $ship, ShipSystem $system, ?int $turn): array
    {
        return self::ownRow($ship, $system, 1, $turn, 0);
    }

    /* W11: take back a system's "off" row of this turn (the entry switchOff() wrote, and its row in $rows - by reference). True when there
       was one. */
    private static function switchBackOn(ShipSystem $system, ?int $turn, array &$rows): bool
    {
        $found = false;
        foreach ($system->power as $k => $power) {
            if ((int)$power->turn === (int)$turn && (int)$power->type === 1 && (int)$power->id === -1) {
                unset($system->power[$k]);
                $system->power = array_values($system->power);
                $found = true;
                break;
            }
        }
        if (!$found) return false;
        foreach ($rows as $k => $row) {
            if ((int)$row['type'] === 1 && (int)$row['systemid'] === (int)$system->id) {
                unset($rows[$k]);
                $rows = array_values($rows);
                break;
            }
        }
        return true;
    }

    //shipManager.systems.getSystemByName(ship, "reactor"): the first one.
    private static function reactor(BaseShip $ship): ?ShipSystem
    {
        foreach ($ship->systems as $system) {
            if ($system->name === 'reactor') return $system;
        }
        return null;
    }
}

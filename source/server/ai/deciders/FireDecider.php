<?php declare(strict_types=1);
/**
 * CPU opponent - Firing (TACTICAL_AI_PLAN.md section 5.6, stage T2).
 *
 * Every loaded direct-fire weapon the bot understands is offered every enemy it can legally hit
 * (AIView - the engagement table), and the shots are handed out GREEDILY: the best shot on the
 * board is taken, the damage it should do is booked against its target, and the rest are judged
 * again. What makes a shot good, in named terms (principle P7):
 *
 *   worth   the share of the target this volley should remove, times what the target is worth -
 *           so a cheap kill on a dear ship beats the same damage soaked by a fresh one;
 *   focus   a target already booked for damage draws the next gun (AIConfig::FIRE_FOCUS), until
 *           the plan would kill it FIRE_OVERKILL times over - then further fire counts for nothing
 *           there and the remaining guns look elsewhere. A HEAVY gun is drawn far harder
 *           (FIRE_FOCUS_HEAVY; user, 2026-11-19: concentrate the fleet's heavy firepower to take a
 *           ship down rather than spread it), light guns stay free for fighters and the rest;
 *   threat  the more an enemy can do to this fleet, the sooner it is shot (FIRE_THREAT_WEIGHT).
 *
 * SLOW WEAPONS (the user's feedback, 2026-11-15). A shot costs a weapon its reload, so a slow one
 * fires only at FIRE_MIN_CHANCE_BY_LOAD or better (minimumChance) - a slow PULSE weapon
 * FIRE_PULSE_PREMIUM higher still (2026-11-19: its damage grows much faster than its chance) - and
 * waits when a turn closer is clearly better (holdSlow: the real formula again where both units
 * will be, range penalty and plasma range damage included). A target drawing away lowers the floor
 * to FIRE_MIN_CHANCE_PARTING - by loading time too since stage T6a (game 4774: never under 34% for a
 * 3- or 4-turn gun).
 *
 * PACING (plan 10.15 - the user's notes on game 6515, 2026-12-10; the skill 'pacing', Normal and Hard): a ship's slow guns (paced) fire
 * at a shot of AIConfig::FIRE_PACE_CHANCE or better whatever happens; under it, only while half of them will still be loaded next turn
 * (paceBudget) - "fire some of their heavy weapons to see if they get a lucky hit but also keep some for next turn(s) so that the enemy
 * still has to be wary of return fire". The greedy pick gives the budget to the best of the poorer shots; the joint volley keeps to it.
 *
 * ACCELERATORS (plan 10.10 G1, 2026-11-27 - holdCharge): a weapon that goes on charging after it can fire waits for the charge that
 * pays, as players fire them - unless it does more a turn firing on the move (the Pulse Accelerator), it is its last shot, it finishes
 * its target off or the target is leaving. A charged one spends its charge: its floors are those of the turns it took.
 *
 * SUSTAINED FIRE (plan 10.10 W2, 2026-11-27 - AIView "W2: sustained fire"): a first shot of a Particle Cutter or a Gravitic Lance is valued
 * with the follow-up it should bring next turn (modeRank picks the Lance's mode by it; the score adds it; nothing is booked for it), and
 * the follow-up - at last turn's target alone, an auto-hit after a hit - is held only under its floor, never for a closer turn.
 *
 * COMBINING WEAPONS (plan 10.10 W3, 2026-11-28 - AIView "W3: combining weapons"): the Surge Cannon and the Particle Concentrator fire
 * on their own in mode 1, and in COMBINED shots (combineOptions) - an order for each of N mounts in mode N, one shot fired - weighed per
 * cannon-turn against single shots (the user: "Per cannon-turn"); Hard combines Concentrators across its units within 1 hex too.
 *
 * THE ENEMY'S INTERCEPTION (InterceptModel). A shot is worth what it adds to its target's volley
 * once the target's interceptors have been given out as the server gives them - so the bot neither
 * pretends there is none nor assumes every shot is intercepted, and a slow gun's floor holds on the
 * chance it keeps after interception.
 *
 * THE INTERCEPTION RESERVE - its own. A gun with an intercept rating that is given no order is used
 * by the server to intercept (Firing::automateIntercept), so holding one back is simply not ordering it.
 * Since stage T6a (the user's notes on game 4774, holdBack): a gun with an offensive shot of
 * FIRE_INTERCEPTOR_MIN_CHANCE (15%) or better always fires; one under it stays on defence only while
 * interceptable enemy fire can reach its unit (a laser cannot be intercepted) - one for each such order
 * it could stop from its arc, the unit's interceptors with no offensive shot at all covering first.
 *
 * Ballistics are BallisticDecider's (Initial Orders). NOT YET: called shots, and every weapon
 * AIView::weaponBlock turns away.
 *
 * The decision is made on the bot's own MASKED view of the game (principle P2).
 */
class FireDecider
{
    //One line about the last plan made, for tac_ai_log.
    public static $lastSummary = '';

    //The bot's Firing entries, one per unit it owns. $seat is its DBManager::getCpuSeats row.
    public static function orders(TacGamedata $gamedata, int $botId, array $seat): array
    {
        $gamedata->prepareForPlayer(); //the mask a human in this seat plays behind; also fills what the page reads

        $view = new AIView($gamedata, $botId, AIConfig::seatLevel($seat), AIConfig::seatSeed($seat));
        /* G4a (plan 10.10): the flights' COMBAT PIVOTS come first - a flight turns before it declares its fire, as on the page. They are
           left on the flights, so the plan below aims from the new facings, at the pivot's -1; their rows go on the flights' entries. */
        $pivots = CombatPivotDecider::plan($view);
        $entries = self::entries($view, self::plan($view));
        foreach ($entries as $index => $entry) {
            if (isset($pivots[(int)$entry['id']])) $entries[$index]['movement'] = $pivots[(int)$entry['id']];
        }
        $line = CombatPivotDecider::describe();
        if ($line !== '') self::$lastSummary .= '; ' . $line;

        /* W7: the Plasma Webs (PlasmaWebDecider) - hex orders of their own, Defensive at the hexes the enemy fires at the web's ship from,
           Anti-Fighter at enemy flights within 3 on the batteries' charge. Decided after the guns: neither changes what the other is worth. */
        $webs = PlasmaWebDecider::systems(PlasmaWebDecider::plan($view), $gamedata->turn);
        if (count($webs) > 0) {
            foreach ($entries as $index => $entry) {
                if (!isset($webs[(int)$entry['id']])) continue;
                foreach ($webs[(int)$entry['id']] as $webId => $system) $entries[$index]['systems'][$webId] = $system;
            }
        }
        $line = PlasmaWebDecider::describe();
        if ($line !== '') self::$lastSummary .= '; ' . $line;

        /* N4 (plan 10.10 NEXUS): the Chaff Launchers (ChaffDecider) - hex orders of their own, at the hex the enemy fires at the launcher's
           ship from, when that saves more than the one shot the launcher would intercept held. Decided after the guns, as the webs. */
        $chaff = ChaffDecider::systems(ChaffDecider::plan($view), $gamedata->turn);
        if (count($chaff) > 0) {
            foreach ($entries as $index => $entry) {
                if (!isset($chaff[(int)$entry['id']])) continue;
                foreach ($chaff[(int)$entry['id']] as $launcherId => $system) $entries[$index]['systems'][$launcherId] = $system;
            }
        }
        $line = ChaffDecider::describe();
        if ($line !== '') self::$lastSummary .= '; ' . $line;

        /* N5 (plan 10.10 NEXUS): the Water Casters (WaterCasterDecider) - hex orders of their own, at the hex the enemy fires at the caster's
           ship from (-10 to hit, -2 damage for most classes), the Plasma Web's Defensive measure. Decided after the guns, as the webs. */
        $casters = WaterCasterDecider::systems(WaterCasterDecider::plan($view), $gamedata->turn);
        if (count($casters) > 0) {
            foreach ($entries as $index => $entry) {
                if (!isset($casters[(int)$entry['id']])) continue;
                foreach ($casters[(int)$entry['id']] as $casterId => $system) $entries[$index]['systems'][$casterId] = $system;
            }
        }
        $line = WaterCasterDecider::describe();
        if ($line !== '') self::$lastSummary .= '; ' . $line;

        /* Stage T9, M2: the flights that started the battle in a hangar (the Orieni Hunter-Killers) are launched, as far as the bays'
           launch rates allow (HangarDecider) - a Fire-phase order, resolved at the end of the turn. */
        $launches = HangarDecider::launches($view);
        if (count($launches) > 0) {
            foreach ($entries as $index => $entry) {
                if (!isset($launches[(int)$entry['id']])) continue;
                foreach ($launches[(int)$entry['id']] as $hangarId => $system) $entries[$index]['systems'][$hangarId] = $system;
            }
        }
        $line = HangarDecider::describeLaunches();
        if ($line !== '') self::$lastSummary .= '; ' . $line;
        return $entries;
    }

    //A plan as the entries AIOrderBuilder describes: every unit of the bot, with its fire orders.
    public static function entries(AIView $view, array $plan): array
    {
        $gamedata = $view->gamedata;
        $entries = array();
        foreach (AIFallback::ownUnits($gamedata, $view->botId) as $unit) {
            $entry = AIOrderBuilder::entry($unit);

            foreach ($plan as $shot) {
                if ($shot['unit']->id !== $unit->id) continue;

                $rows = array();
                for ($gun = 0; $gun < $shot['orders']; $gun++) {
                    if (isset($shot['hex'])) {
                        //W8: a Shredder's hex shot - weaponManager.targetHex's plain loop: at no unit, the hex in x / y (as PlasmaWebDecider::systems)
                        $row = AIOrderBuilder::fire($unit->id, -1, $shot['weapon']->id, $gamedata->turn, $shot['mode'], $shot['shots'], $shot['damageclass'], 'normal');
                        $row['x'] = (int)$shot['hex']->q;
                        $row['y'] = (int)$shot['hex']->r;
                        $rows[] = $row;
                        continue;
                    }
                    $rows[] = AIOrderBuilder::fire($unit->id, $shot['target']->id, $shot['weapon']->id, $gamedata->turn, $shot['mode'], $shot['shots'], $shot['damageclass'],
                        'normal', !empty($shot['split']) ? 'Split' : null, //(stage T9) a split order carries the page's note
                        isset($shot['calledid']) ? (int)$shot['calledid'] : -1); //M1/M14: a Sabotage party's system
                }

                //(stage T9) a weapon Hard splits has a row per target: its orders go in together, after one another
                if ($shot['fighter'] !== null) {
                    $fighterId = $shot['fighter']->id;
                    if (!isset($entry['systems'][$fighterId])) $entry['systems'][$fighterId] = array('id' => $fighterId, 'systems' => array());
                    $at = null;
                    foreach ($entry['systems'][$fighterId]['systems'] as $i => $sub) {
                        if ($sub['id'] === $shot['weapon']->id) $at = $i;
                    }
                    if ($at === null) $entry['systems'][$fighterId]['systems'][] = array('id' => $shot['weapon']->id, 'fireOrders' => $rows);
                    else $entry['systems'][$fighterId]['systems'][$at]['fireOrders'] = array_merge($entry['systems'][$fighterId]['systems'][$at]['fireOrders'], $rows);
                } else if (isset($entry['systems'][$shot['weapon']->id])) {
                    $entry['systems'][$shot['weapon']->id]['fireOrders'] = array_merge($entry['systems'][$shot['weapon']->id]['fireOrders'], $rows);
                } else {
                    $entry['systems'][$shot['weapon']->id] = array('id' => $shot['weapon']->id, 'fireOrders' => $rows);
                }
            }

            /* W6: the shells the unit's shell-fed guns fire, posted on their magazine as the page posts them at the commit
               (AmmoMagazine.doIndividualNotesTransfer: a mode name an order, as doVerifyAmmoUsage counted them). The server notes no
               Fire-phase draw from them - a direct-fire shell is drawn when it fires (AmmoDirectWeapon::fire) - so this is the page's POST,
               nothing more. */
            $drawn = array();
            foreach ($plan as $shot) {
                if ($shot['unit']->id !== $unit->id || isset($shot['hex']) || !AIView::shellFed($shot['weapon'])) continue;
                $magazine = $view->shellMagazine($shot['weapon']);
                if ($magazine === null) continue;
                for ($n = 0; $n < (int)$shot['orders']; $n++) $drawn[(int)$magazine->id][] = AIView::shellName($shot['weapon'], $shot['mode']);
            }
            foreach ($drawn as $magazineId => $names) {
                if (!isset($entry['systems'][$magazineId])) $entry['systems'][$magazineId] = array('id' => $magazineId);
                $entry['systems'][$magazineId]['individualNotesTransfer'] = $names;
            }

            $entries[] = $entry;
        }

        return $entries;
    }

    //Set while plan() prices Hard's plan WITHOUT its split (stage T9 - see the end of plan()).
    private static $wholeOnly = false;

    /* The plan: a list of array('unit', 'weapon', 'fighter', 'target', 'mode', 'chance', 'orders',
       'shots', 'damageclass', 'damage', 'score'). One row per weapon that fires - or, for a weapon Hard splits (stage T9), one per
       target it sends guns to, each marked 'split'. */
    public static function plan(AIView $view): array
    {
        $enemies = $view->enemies();
        $plan = array();
        self::$lastSummary = 'no target';
        if (count($enemies) == 0) return $plan;

        $maxThreat = 0;
        $state = array(); //per target: what a kill takes, what the target is worth, what is booked
        foreach ($enemies as $enemy) {
            $state[$enemy->id] = array('health' => $view->healthLeft($enemy), 'value' => $view->value($enemy), 'threat' => $view->threat($enemy), 'booked' => 0);
            $maxThreat = max($maxThreat, $state[$enemy->id]['threat']);
        }

        //Every gun's legal shots, best mode against each target.
        $guns = array();
        $shells = array(); //W6: magazine (spl_object_id) => its shells as the page counts them at commit - openShells
        $held = 0;
        $lastStand = Posture::lastStand($view); //stage T6g: a flight that must fire this turn keeps no gun back to intercept
        $combinable = array(); //W3: the mounts that may join a combined shot (combineOptions) - array('unit', 'weapon') each
        $pacing = (bool)$view->skill('pacing'); //plan 10.15: the slow guns under FIRE_PACE_CHANCE paced
        $pace = array();       //plan 10.15: unit id => how many of its paced guns may fire this turn under the line (paceBudget)
        $paceSpent = array();  //plan 10.15: unit id => weapon (spl_object_id) => true - its paced guns planned to fire, at any chance
        $pacedOut = array();   //plan 10.15: gun index => true - a shot of it turned away by its unit's pace
        foreach ($view->myUnits() as $unit) {
            $unitGuns = array();
            $mounts = $view->weapons($unit);
            foreach ($mounts as $mount) {
                $weapon = $mount['weapon'];
                /* W6 (the user, 2026-12-06: "Fire at main target"): a Grome Targeting Array does no damage - it adds its output to the to-hit of
                   its ship's other guns (an Escort Array's: of the bot's ships within 5 hexes) at the unit it is fired at. It is no gun of
                   the greedy pick (it went in as one at 1 damage, wherever it fell): TargetingArrayDecider aims it after the plan is made.
                   (2026-12-06) The same for an Aegis Sensor Pod (OEW for its own ship's shots at a flight): it too went in as a 1-damage token
                   at 100% (AIView::damagePerHit counts an effect weapon so) - both pods, at any flight in reach, helping or not. */
                if (TargetingArrayDecider::isTargeter($weapon)) continue;
                $options = array();
                $modes = $view->modes($weapon);
                /* W3: a combining weapon fires on its own only in its single mode - any other is a combined shot (combineOptions): an order
                   of it the server finds no partners for is fired singly, after being priced as the page prices it, a combined shot. */
                if (AIView::combines($weapon) !== null) {
                    $modes = array_values(array_filter($modes, function ($mode) use ($weapon) { return AIView::combinedIn($weapon, $mode) === 1; }));
                }
                $shipsOnly = self::shipsOnly($mount, $mounts);

                foreach ($enemies as $enemy) {
                    if ($shipsOnly && $enemy instanceof FighterFlight) continue;
                    $best = null;
                    $bestRank = 0;
                    foreach ($modes as $mode) {
                        $shot = $view->shot($unit, $weapon, $enemy, $mode);
                        /* the least it is ever fired at (holdSlow asks for more) - IN THIS MODE: shot() leaves the weapon in it, and a floor
                           reads the mode's loading time and damage type (the user, 2026-12-10: one minimum taken in whatever mode the weapon
                           was in let a Medium Bolt-Pulse Array's Pulse shot go at Bolt's 20%) */
                        if ($shot === null || $shot['chance'] < self::minimumChance($weapon, true, $view->skill('pulsePremium'))) continue;
                        if ($shot['edge'] && $shot['chance'] < AIConfig::FIRE_MIN_CHANCE_EDGE) continue;
                        $rank = self::modeRank($weapon, $shot); //(the weapon is in $mode: shot() leaves it there)
                        if ($best === null || $rank > $bestRank) {
                            $best = $shot;
                            $bestRank = $rank;
                        }
                    }
                    if ($best !== null) $options[$enemy->id] = $best;
                }

                $intercept = self::interceptRating($weapon);
                //W6: a shell-fed gun's magazine (its shells' ledger - see shellLeft), and what reshell() needs to pick its shot again
                $magazine = $view->shellMagazine($weapon);
                if ($magazine !== null) self::openShells($shells, $magazine);
                $unitGuns[] = array('unit' => $unit, 'weapon' => $weapon, 'fighter' => $mount['fighter'], 'options' => $options, 'intercept' => $intercept,
                    'heavy' => self::isHeavy($weapon) && $view->skill('heavyFocus'), //Easy draws its heavy guns as light ones (stage T5f)
                    'hexes' => ($weapon instanceof AntimatterShredder) ? self::shredderHexes($view, $unit, $weapon, $enemies) : array(), //W8
                    'magazine' => $magazine, 'modes' => $modes,
                    'paced' => $pacing && self::paced($view, $unit, $weapon)); //plan 10.15
                if ($unitGuns[count($unitGuns) - 1]['paced'] && !isset($pace[(int)$unit->id])) $pace[(int)$unit->id] = self::paceBudget(self::paceCounts($view, $unit));
            }

            if (!($lastStand && isset(Posture::$mustShoot[(int)$unit->id]))) $held += self::holdBack($view, $unit, $unitGuns);
            foreach ($unitGuns as $gun) {
                if (count($gun['options']) > 0 || count($gun['hexes']) > 0) $guns[] = $gun;
                //W3: a mount held back to intercept stays on defence; any other usable one may combine, a shot of its own or not
                if ($view->skill('combine') !== 'none' && AIView::combines($gun['weapon']) !== null && empty($gun['held'])) {
                    $combinable[spl_object_id($gun['weapon'])] = array('unit' => $unit, 'weapon' => $gun['weapon']);
                }
            }
        }

        $charging = self::holdCharge($view, $guns, $lastStand); //G1: accelerators that keep charging (before holdSlow, which reads their marks)
        $forShips = self::shipsFirst($view, $guns); //game 4037: a slow gun with a ship shot over its floor takes no flight (after holdCharge's marks)
        $closing = self::holdClosing($view, $guns, $enemies); //W8: a Shredder's Cannon modes wait while an enemy is in (or coming into) its reach
        $kept = self::holdSlow($view, $guns);
        //stage T9 (E1): Hard offers each gun of a split-shot weapon to the greedy pick on its own (the skill 'splitShots')
        $splitWeapons = ($view->skill('splitShots') && !self::$wholeOnly) ? self::splitGuns($view, $guns) : 0;

        /* INTERCEPTION (InterceptModel; the user's feedback, 2026-11-15). Each target's volley is
           valued as the server will leave it once that target's interceptors have taken their pick:
           a shot is worth what it ADDS to its target's volley - which is less than its own damage
           while the target has interceptors to spare, and can be more, when it draws them off a
           shot already planned. The bot's own missiles of this turn are in the volleys from the
           start: they arrive now, and the interceptors that go to them do not go to the guns. */
        $model = new InterceptModel($view);
        $volleys = array();
        foreach ($enemies as $enemy) $volleys[$enemy->id] = array('entries' => array(), 'value' => 0.0);
        foreach (self::ownMissiles($view, $state) as $targetId => $entries) {
            $volleys[$targetId]['entries'] = $entries;
            $volleys[$targetId]['value'] = $model->value($view->gamedata->getShipById($targetId), $entries);
            $state[$targetId]['booked'] += $volleys[$targetId]['value'];
        }

        //Greedy: take the best shot left, book it, judge the rest again.
        $added = array(); //"gun:target" => what the shot adds to its target's volley; forgotten when that volley changes
        $swallowed = array(); //slow guns turned away at some point because the interceptors would have taken too much
        $joint = 0;           //of them, fired together in a joint volley (jointVolley)
        $free = $combinable;  //W3: the mounts still free to combine
        $taken = array();     //W3: "target:mode" => the units of the groups of a 'near' class planned there (combineOptions)
        $combined = 0;        //W3: combined shots planned
        $engaged = array();   //W8: unit id => true - the units a planned Shredder hex shot engages (each only once a turn)
        $friendly = array();  //W8: "gun:unit" => what a Shredder's attacks cost on a unit of the bot's side (friendlyCost)
        $friends = array();   //W8: unit id => a unit of the bot's side on the board (its own and its allies')
        $aims = array();      //W8: turret link (linkKey) => the aims its weapons are planned at (AIView::linkAllows)
        $shredded = 0;        //W8: Shredder hex shots planned
        foreach ($view->gamedata->ships as $unit) {
            if ($view->team !== null && $unit->team == $view->team && $view->onBoard($unit)) $friends[(int)$unit->id] = $unit;
        }
        while (count($guns) > 0 || count($free) > 1) {
            $bestScore = 0;
            $bestGun = null;
            $bestTarget = null;
            $bestAdds = 0;
            $bestGroup = null;

            foreach ($guns as $index => $gun) {
                foreach ($gun['options'] as $targetId => $shot) {
                    //plan 10.15: a poorer shot of a slow gun whose unit has fired all the pace allows waits for next turn
                    if (self::pacedOut($pace, $paceSpent, $gun, $shot)) {
                        $pacedOut[$index] = true;
                        continue;
                    }
                    $key = $index . ':' . $targetId;
                    if (!isset($added[$key])) $added[$key] = self::adds($model, $view, $volleys[$targetId], $targetId, $gun, $shot);
                    $adds = $added[$key];
                    if ($shot['damage'] <= 0) continue;
                    /* A slow weapon's floor holds on the chance the shot keeps once the interceptors have
                       had it, not before: a reload spent on a shot they will swallow is a reload wasted.
                       A one-turn gun loses nothing by firing, and fires for whatever it adds. */
                    if (isset($shot['floor']) && $shot['chance'] * $adds / $shot['damage'] < $shot['floor']) {
                        $swallowed[$index] = true;
                        continue;
                    }

                    /* W2 (the user, 2026-11-27: "Count follow-up"): a sustained sequence's first shot is worth its follow-up too - the share
                       of it the interceptors leave of this shot (AIView::followUp). Booked is this turn's damage alone. */
                    $follow = isset($shot['followUp']) ? $shot['followUp'] * max(0, min(1, $adds / $shot['damage'])) : 0;
                    $score = self::score(array('damage' => $adds + $follow) + $shot, $state[$targetId], $maxThreat, $gun['heavy'], (float)$view->skill('focus'));
                    if ($score > $bestScore) {
                        $bestScore = $score;
                        $bestGun = $index;
                        $bestTarget = $targetId;
                        $bestAdds = $adds;
                    }
                }
            }

            /* W8: the Shredders' HEX shots (shredderHexes): each makes the engine's attacks on every unit within 1 hex of the hex that no
               Shredder planned before engages ($engaged - the engine engages a unit once a turn, whoever's Shredder it is). Worth what they
               add to each enemy's volley (over the die of attacks - volleyValue), scored as a gun's shot at that enemy is, less
               SHREDDER_FRIENDLY_WEIGHT times what they should do to the bot's own and its allies' units there (the user, 2026-12-05: "Allow
               if worth it"). No floor and no hold: there is no range penalty inside its reach, so a closer turn seldom prices it better. */
            $bestHex = null;
            foreach ($guns as $index => $gun) {
                foreach ($gun['hexes'] as $h => $hex) {
                    $score = 0;
                    $parts = array();
                    foreach ($hex['units'] as $unitId) {
                        if (isset($engaged[$unitId])) continue;
                        if (isset($state[$unitId])) {
                            $key = 's' . $index . ':' . $unitId;
                            if (!isset($added[$key])) $added[$key] = self::shredAdds($model, $view, $volleys[$unitId], $view->gamedata->getShipById($unitId), $gun);
                            if ($added[$key] === null) continue; //no attack of it can hit
                            $parts[$unitId] = $added[$key];
                            $score += self::score(array('damage' => $added[$key]), $state[$unitId], $maxThreat, $gun['heavy'], (float)$view->skill('focus'));
                        } else if (isset($friends[$unitId])) {
                            $key = $index . ':' . $unitId;
                            if (!isset($friendly[$key])) $friendly[$key] = self::friendlyCost($view, $gun, $friends[$unitId]);
                            $score -= $friendly[$key];
                        }
                    }
                    if (count($parts) > 0 && $score > $bestScore) {
                        $bestScore = $score;
                        $bestHex = array('gun' => $index, 'hex' => $h, 'parts' => $parts);
                        $bestGun = null;
                    }
                }
            }

            /* W3: the combined shots the free mounts could make (combineOptions), each weighed "PER CANNON-TURN" (the user, 2026-11-28): its
               score over its combineCost - the single shots its mounts' turns would otherwise be - and held to its own floor on what the
               interceptors leave of it, as a slow gun's shot is. */
            if (count($free) > 1) {
                foreach (self::combineOptions($view, $free, $enemies, $taken) as $option) {
                    $targetId = $option['target'];
                    $shot = $option['shot'];
                    $key = 'g' . $option['key'] . ':' . $targetId;
                    $entry = array('unit' => $shot['primary']['unit'], 'weapon' => $shot['primary']['weapon']);
                    if (!isset($added[$key])) $added[$key] = self::adds($model, $view, $volleys[$targetId], $targetId, $entry, $shot);
                    $adds = $added[$key];
                    if ($shot['damage'] <= 0 || $shot['chance'] * $adds / $shot['damage'] < $shot['floor']) continue;
                    $score = self::score(array('damage' => $adds) + $shot, $state[$targetId], $maxThreat, $option['heavy'], (float)$view->skill('focus')) / $shot['cost'];
                    if ($score > $bestScore) {
                        $bestScore = $score;
                        $bestGroup = $option;
                        $bestTarget = $targetId;
                        $bestAdds = $adds;
                    }
                }
            }
            if ($bestGroup !== null) {
                //an order for every member, in its mode, at the target; the volley holds the ONE shot the server fires (its primary's)
                $shot = $bestGroup['shot'];
                $primary = $shot['primary'];
                $volleys[$bestTarget]['entries'][] = array('unit' => $primary['unit'], 'weapon' => $primary['weapon'], 'shot' => $shot, 'ballistic' => false);
                $volleys[$bestTarget]['value'] += $bestAdds;
                $state[$bestTarget]['booked'] += $bestAdds;
                foreach (array_keys($added) as $key) {
                    if (substr($key, strpos($key, ':') + 1) == $bestTarget) unset($added[$key]);
                }
                $target = $view->gamedata->getShipById($bestTarget);
                $n = count($shot['members']);
                $units = array();
                foreach ($shot['members'] as $member) {
                    $plan[] = array(
                        'unit' => $member['unit'], 'weapon' => $member['weapon'], 'fighter' => null, 'target' => $target,
                        'mode' => (int)$shot['combined'], 'chance' => $shot['chance'], 'orders' => 1, 'shots' => (int)$member['weapon']->defaultShots,
                        'damageclass' => $shot['damageclass'], 'damage' => $bestAdds / $n, 'score' => $bestScore * $shot['cost'] / $n,
                        'combined' => array('key' => $bestGroup['key'], 'n' => $n, 'primary' => $member['weapon'] === $primary['weapon'], 'shot' => $shot)
                    );
                    unset($free[spl_object_id($member['weapon'])]);
                    foreach ($guns as $index => $other) {
                        if ($other['weapon'] === $member['weapon']) unset($guns[$index]);
                    }
                    $units[(int)$member['unit']->id] = $member['unit'];
                }
                $rule = AIView::combines($primary['weapon']);
                if ($rule['reach'] === 'near') {
                    foreach ($units as $unit) $taken[$bestTarget . ':' . $n][] = $unit;
                }
                $combined++;
                continue;
            }

            if ($bestHex !== null) {
                //W8: the Shredder fires at the hex - its attacks go into each engaged enemy's volley (their die with them: volleyValue)
                $gun = $guns[$bestHex['gun']];
                $hex = $gun['hexes'][$bestHex['hex']];
                unset($free[spl_object_id($gun['weapon'])]);
                $best = 0;
                foreach ($bestHex['parts'] as $unitId => $adds) {
                    $target = $view->gamedata->getShipById($unitId);
                    $volleys[$unitId]['entries'][] = self::shredEntry($view, $gun, $target);
                    $volleys[$unitId]['value'] += $adds;
                    $state[$unitId]['booked'] += $adds;
                    foreach (array_keys($added) as $key) {
                        if (substr($key, strpos($key, ':') + 1) == $unitId) unset($added[$key]);
                    }
                    $best = max($best, (int)$view->shredderShot($gun['unit'], $gun['weapon'], $target)['chance']);
                }
                foreach ($hex['units'] as $unitId) $engaged[$unitId] = true;
                $plan[] = array(
                    'unit' => $gun['unit'], 'weapon' => $gun['weapon'], 'fighter' => $gun['fighter'], 'target' => null,
                    'hex' => $hex['hex'], 'engages' => $hex['units'], 'parts' => $bestHex['parts'],
                    'mode' => (int)$hex['order']['mode'], 'chance' => $best, 'orders' => $hex['order']['orders'], 'shots' => $hex['order']['shots'],
                    'damageclass' => $hex['order']['damageclass'], 'damage' => array_sum($bestHex['parts']), 'score' => $bestScore
                );
                unset($guns[$bestHex['gun']]);
                self::dropConflicts($guns, $gun);
                self::pruneLinks($view, $guns, $gun, array('bearing' => $hex['bearing'], 'target' => null), $aims);
                $shredded++;
                continue;
            }

            if ($bestGun === null) {
                //(the user, 2026-12-06: "Fix volley test now") slow guns turned away one by one may still clear their floors fired TOGETHER
                $together = self::jointVolley($view, $model, $guns, $volleys, $state, $added, $plan, $shells, $swallowed, $free, $maxThreat, $pace, $paceSpent);
                if ($together > 0) {
                    $joint += $together;
                    continue; //the interceptors they spread may let another gun through: the greedy pick goes on
                }
                break; //nothing left is worth an order: everything in reach is already dead on paper
            }

            $gun = $guns[$bestGun];
            unset($free[spl_object_id($gun['weapon'])]); //(W3: a mount fired singly combines no more)
            if (!empty($gun['paced'])) $paceSpent[(int)$gun['unit']->id][spl_object_id($gun['weapon'])] = true; //plan 10.15: at any chance
            $shot = $gun['options'][$bestTarget];
            //W6: the shell this shot fires leaves the magazine's ledger; a gun of it whose shot needs one no longer there picks again
            if ($gun['magazine'] !== null && self::drawShell($shells, $gun, $shot)) self::reshell($view, $guns, $shells, $gun['magazine'], $added, $bestGun);
            $volleys[$bestTarget]['entries'][] = array('unit' => $gun['unit'], 'weapon' => $gun['weapon'], 'shot' => $shot, 'ballistic' => false);
            $volleys[$bestTarget]['value'] += $bestAdds;
            $state[$bestTarget]['booked'] += $bestAdds;
            foreach (array_keys($added) as $key) {
                if (substr($key, strpos($key, ':') + 1) == $bestTarget) unset($added[$key]);
            }
            $plan[] = array(
                'unit' => $gun['unit'], 'weapon' => $gun['weapon'], 'fighter' => $gun['fighter'],
                'target' => $view->gamedata->getShipById($bestTarget),
                'mode' => $shot['mode'], 'chance' => $shot['chance'], 'orders' => $shot['orders'], 'shots' => $shot['shots'],
                'damageclass' => $shot['damageclass'], 'damage' => $bestAdds, 'score' => $bestScore
            ) + (isset($gun['split']) ? array('split' => $gun['split']) : array());
            unset($guns[$bestGun]);
            self::dropConflicts($guns, $gun);
            //W8: a turret's other weapons may now aim only within its spread of this target (weaponManager.getLinkedFiringBlock)
            self::pruneLinks($view, $guns, $gun, array('bearing' => AIView::aimBearing($gun['unit'], $plan[count($plan) - 1]['target']), 'target' => (int)$bestTarget), $aims);
        }

        /* Stage T6g: a flight that must fire this turn (the side down to its fighters, Posture::$mustShoot) fires every gun it has a
           shot for, at the target it would do most to - into the interceptors too, which the greedy pick above declines (a shot they
           swallow adds nothing): the turn must not go by without a shot. Its guns were kept back for none above either. */
        $forced = 0;
        if ($lastStand && count(Posture::$mustShoot) > 0) {
            foreach (array_keys($guns) as $index) {
                if (!isset($guns[$index])) continue; //an exclusive weapon of its craft took its place (dropConflicts)
                $gun = $guns[$index];
                if (!isset(Posture::$mustShoot[(int)$gun['unit']->id])) continue;
                $pick = null;
                foreach ($gun['options'] as $targetId => $shot) {
                    if ($pick === null || $shot['damage'] > $gun['options'][$pick]['damage']) $pick = $targetId;
                }
                if ($pick === null) continue;
                $shot = $gun['options'][$pick];
                //(W6: a flight carries no shell-fed gun today; were it to, the magazine's ledger holds here too)
                if ($gun['magazine'] !== null) {
                    if (!self::shellLeft($shells, $gun, (int)$shot['mode'], (int)$shot['orders'])) continue;
                    self::drawShell($shells, $gun, $shot);
                }
                $plan[] = array(
                    'unit' => $gun['unit'], 'weapon' => $gun['weapon'], 'fighter' => $gun['fighter'],
                    'target' => $view->gamedata->getShipById($pick),
                    'mode' => $shot['mode'], 'chance' => $shot['chance'], 'orders' => $shot['orders'], 'shots' => $shot['shots'],
                    'damageclass' => $shot['damageclass'], 'damage' => 0, 'score' => 0
                ) + (isset($gun['split']) ? array('split' => $gun['split']) : array());
                unset($guns[$index]);
                self::dropConflicts($guns, $gun);
                $forced++;
            }
        }
        if ($splitWeapons > 0) $plan = self::mergeSplits($plan);

        /* Stage T6d (built at T8): LAST-RESORT RAMMING - a ship Posture::rammer lets ram (the Desperate rule; no usable weapon, or its
           primary down to RAM_PRIMARY_SHARE) rams the enemy SHIP in its own hex it does most to (Posture::ramValue: the ram's damage
           against what comes back), when that is worth anything. Its guns have fired above as any ship's do. */
        $rams = 0;
        $designedRams = 0; //stage T9: rams by units designed to ram (Posture::rammer)
        foreach ($view->myUnits() as $unit) {
            $ram = Posture::rammer($view, $unit);
            if ($ram === null) continue;
            $worth = $view->value($unit) / $view->healthLeft($unit);
            $best = null;
            foreach ($enemies as $enemy) {
                if ($enemy instanceof FighterFlight || !empty($enemy->mine) || $enemy->isTerrain()) continue;
                $value = Posture::ramValue($view, $unit, $ram, $enemy, array($state[$enemy->id]['health'], $state[$enemy->id]['value'] / $state[$enemy->id]['health'],
                    $view->healthLeft($unit), $worth, (float)$view->skill('shipDanger')));
                if ($value > 0 && ($best === null || $value > $best[1])) $best = array($enemy, $value);
            }
            if ($best === null) continue;
            $plan[] = array(
                'unit' => $unit, 'weapon' => $ram, 'fighter' => null, 'target' => $best[0],
                'mode' => 1, 'chance' => (int)round($view->chanceOf($unit, $ram, $best[0], false)), 'orders' => 1, 'shots' => 1,
                'damageclass' => strtolower((string)$ram->weaponClass), 'damage' => $best[1], 'score' => $best[1]
            );
            $rams++;
            if ($ram->designedToRam) $designedRams++;
        }

        /* Stage T9, M2: a flight DESIGNED to ram (the Orieni Hunter-Killers) rams whatever of its quarry shares its hex - every craft with
           its own Ramming Attack, an order each, all at one unit (as AutomatedMovement::createAutomatedRamOrders rams for an Uncontrolled
           one): the largest enemy ship there (Posture::ramClass), the most it does breaking a tie; a fighter flight only once the enemy has
           no ship left (the user, 2026-11-24). An Uncontrolled flight is the server's (Posture::flightRams gives it no craft). */
        $enemyShips = false;
        foreach ($enemies as $enemy) {
            if (!($enemy instanceof FighterFlight) && empty($enemy->mine) && !$enemy->isTerrain()) $enemyShips = true;
        }
        foreach ($view->myUnits() as $unit) {
            $craft = Posture::flightRams($view, $unit);
            if (count($craft) == 0) continue;
            $ram = $craft[0]['ram'];
            $best = null;
            foreach ($enemies as $enemy) {
                if (!empty($enemy->mine) || $enemy->isTerrain()) continue;
                if ($enemy instanceof FighterFlight && $enemyShips) continue;
                $value = Posture::flightRamValue($view, $unit, $ram, $enemy, count($craft), $state[$enemy->id]['health'], $state[$enemy->id]['value'] / $state[$enemy->id]['health']);
                if ($value <= 0) continue;
                $key = array(($enemy instanceof FighterFlight) ? -1 : Posture::ramClass($enemy), $value);
                if ($best === null || $key > $best[1]) $best = array($enemy, $key);
            }
            if ($best === null) continue;
            $target = $best[0];
            foreach ($craft as $one) {
                $plan[] = array(
                    'unit' => $unit, 'weapon' => $one['ram'], 'fighter' => $one['fighter'], 'target' => $target,
                    'mode' => 1, 'chance' => (int)round($view->chanceOf($unit, $one['ram'], $target, false)), 'orders' => 1, 'shots' => 1,
                    'damageclass' => strtolower((string)$one['ram']->weaponClass), 'damage' => $best[1][1] / count($craft), 'score' => $best[1][1] / count($craft)
                );
            }
            $rams++;
            $designedRams++;
        }

        /* W6 (the user, 2026-12-06: "Fire at main target"): the Grome Targeting Arrays, aimed where the guns of the units each helps are now
           planned to fire (TargetingArrayDecider) - decided last: an array adds to-hit to the plan, it changes nothing in it. The Aegis
           Sensor Pods the same way (the user, 2026-12-06: "use it like a Targeting Array"): OEW for its ship's shots at a flight. */
        $arrays = TargetingArrayDecider::plan($view, $plan);
        foreach ($arrays as $row) $plan[] = $row;

        /* M1/M14 (plans/M1_M14_BOARDING_IMPL.md Task 4): BOARDING - a pod flight in a quarry's hex or attached, a claw ship in a grappleable
           ship's hex or attached: each boarder with marines, one order, at one target, Capture or Sabotage (BoardingDecider). Boarders are no
           guns of the pick above (AIView::weaponBlock 'boarding'); a claw ship's guns have fired there as any ship's do. After the arrays: a
           boarding order adds nothing an array helps. */
        $boardRows = BoardingDecider::fireRows($view, $state);
        foreach ($boardRows as $row) $plan[] = $row;

        //each weapon back in the mode its order is in: the volleys were valued with every candidate in turn
        foreach ($plan as $shot) {
            if ((int)$shot['weapon']->firingMode !== (int)$shot['mode']) $shot['weapon']->changeFiringMode((int)$shot['mode']);
        }

        $targets = array();
        $splitting = array(); //stage T9: the weapons ordered in their split mode (Hard)
        foreach ($plan as $shot) {
            if (isset($shot['hex'])) {
                foreach (array_keys($shot['parts']) as $id) $targets[$id] = true; //W8: a Shredder hex shot's enemies
                continue;
            }
            $targets[$shot['target']->id] = true;
            if (!empty($shot['split'])) $splitting[spl_object_id($shot['weapon'])] = true;
        }
        $intercepted = 0; //slow guns left unfired because the interceptors would have swallowed their shot
        foreach (array_keys($swallowed) as $index) {
            if (isset($guns[$index])) $intercepted++;
        }
        $paced = 0; //plan 10.15: slow guns left unfired by their unit's pace
        foreach (array_keys($pacedOut) as $index) {
            if (isset($guns[$index])) $paced++;
        }
        self::$lastSummary = count($plan) . ' weapons at ' . count($targets) . ' of ' . count($enemies) . ' enemies; ' . $held . ' held to intercept'
            . ($charging > 0 ? '; ' . $charging . ' accelerators charging' : '')
            . ($forShips > 0 ? '; ' . $forShips . ' slow weapons kept off flights for a ship' : '')
            . ($kept > 0 ? '; ' . $kept . ' slow weapons kept for a better shot' : '')
            . ($paced > 0 ? '; ' . $paced . ' slow weapons kept to pace the fire' : '')
            . ($joint > 0 ? '; ' . $joint . ' slow weapons fired together into the interceptors' : '')
            . ($intercepted > 0 ? '; ' . $intercepted . ' slow weapons not fired into the interceptors' : '')
            . ($forced > 0 ? '; ' . $forced . ' fired by flights that must fire (the side down to its fighters)' : '')
            . ($rams > 0 ? '; ' . $rams . ' RAMMING (' . ($designedRams == $rams ? 'designed to ram' : 'last resort, Desperate rule') . ')' : '')
            . (count($boardRows) > 0 ? '; ' . count($boardRows) . ' boarding (' . BoardingDecider::$last['attaching'] . ' attaching, ' . BoardingDecider::$last['delivering'] . ' delivering)' : '')
            . (count($splitting) > 0 ? '; ' . count($splitting) . ' weapons splitting their shots' : '')
            . ($combined > 0 ? '; ' . $combined . ' combined shots' : '')
            . ($shredded > 0 ? '; ' . $shredded . ' Shredder hex shots' : '')
            . ($closing > 0 ? '; ' . $closing . ' Shredders holding their Cannon modes while closing' : '')
            . (count($shells) > 0 ? '; ' . self::shellLine($shells) : '')
            . (TargetingArrayDecider::describe() !== '' ? '; ' . TargetingArrayDecider::describe() : '');

        /* Hard's split is kept only where it pays (the user: "whether there's any advantage in damage potential by splitting"): the
           same decision is made again with every weapon whole, and the split plan stands only when it is worth more (planWorth). The
           greedy pick is no optimiser - on one harness board in eight its finer pieces came out worse. */
        if ($splitWeapons > 0) {
            $summary = self::$lastSummary;
            self::$wholeOnly = true;
            try {
                $whole = self::plan($view);
            } finally {
                self::$wholeOnly = false;
            }
            if (self::planWorth($view, $whole) >= self::planWorth($view, $plan)) return $whole; //its weapons already in its modes
            foreach ($plan as $shot) {
                if ((int)$shot['weapon']->firingMode !== (int)$shot['mode']) $shot['weapon']->changeFiringMode((int)$shot['mode']);
            }
            self::$lastSummary = $summary;
        }

        return $plan;
    }

    // ------------------------------------------------------------------ W6: the shell ledger

    /* W6 - MAGAZINE-FED DIRECT FIRE (the Grome rail guns - AIView::shellFed). A shot draws one shell of its mode's kind from its ship's
       magazine, and the page refuses the commit when the Fire-phase orders draw more than the magazine holds of a kind, or more room
       than it has left (AmmoMagazine.doVerifyAmmoUsage). The ledger is that count, per magazine: the shells of each kind and the room
       (remainingAmmo, in sizes), as the page reads them. The E2 ruling ("Just fire freely until empty for now") holds: no shell is kept
       back, and each gun fires the shell its shot is best in (modeRank) while any is left. */
    private static function openShells(array &$shells, AmmoMagazine $magazine): void
    {
        $key = spl_object_id($magazine);
        if (isset($shells[$key])) return;
        $rounds = array();
        foreach ($magazine->ammoCountArray as $name => $count) $rounds[(string)$name] = max(0, (int)$count);
        $shells[$key] = array('rounds' => $rounds, 'start' => $rounds, 'sizes' => $magazine->ammoSizeArray, 'room' => (int)$magazine->remainingAmmo);
    }

    //Can $gun's magazine still give $orders shells for a shot in $mode (the kind, and the room)?
    private static function shellLeft(array $shells, array $gun, int $mode, int $orders = 1): bool
    {
        $entry = $shells[spl_object_id($gun['magazine'])];
        $name = AIView::shellName($gun['weapon'], $mode);
        if ($name === null || !isset($entry['rounds'][$name])) return false;
        $size = isset($entry['sizes'][$name]) ? max(1, (int)$entry['sizes'][$name]) : 1;
        return $entry['rounds'][$name] >= $orders && $entry['room'] >= $orders * $size;
    }

    //The shells a planned shot fires leave the ledger (an order a gun: one shell each). True: done.
    private static function drawShell(array &$shells, array $gun, array $shot): bool
    {
        $key = spl_object_id($gun['magazine']);
        $name = AIView::shellName($gun['weapon'], (int)$shot['mode']);
        $size = isset($shells[$key]['sizes'][$name]) ? max(1, (int)$shells[$key]['sizes'][$name]) : 1;
        $shells[$key]['rounds'][$name] = (isset($shells[$key]['rounds'][$name]) ? $shells[$key]['rounds'][$name] : 0) - (int)$shot['orders'];
        $shells[$key]['room'] -= (int)$shot['orders'] * $size;
        return true;
    }

    /* After a draw from $magazine: every gun it feeds whose shot at a target now needs a shell the ledger no longer holds is given the
       best shot left at that target in a shell still there - its other modes, the same tests as when the options were made (the gun's
       floor, the edge rule, modeRank) - or loses that target; the floor holdSlow set (the weapon's loading time: a shell changes no
       reload) carries over. What a changed shot adds to its target's volley is judged again. */
    private static function reshell(AIView $view, array &$guns, array $shells, AmmoMagazine $magazine, array &$added, ?int $skip): void
    {
        foreach (array_keys($guns) as $index) {
            if ($index === $skip || $guns[$index]['magazine'] !== $magazine) continue;
            $gun = $guns[$index];
            foreach ($gun['options'] as $targetId => $shot) {
                if (self::shellLeft($shells, $gun, (int)$shot['mode'], (int)$shot['orders'])) continue;
                unset($added[$index . ':' . $targetId]);
                $target = $view->gamedata->getShipById($targetId);
                $best = null;
                $bestRank = 0;
                foreach ($gun['modes'] as $mode) {
                    if ((int)$mode === (int)$shot['mode'] || !self::shellLeft($shells, $gun, (int)$mode)) continue;
                    $other = $view->shot($gun['unit'], $gun['weapon'], $target, $mode);
                    if ($other === null || $other['chance'] < self::minimumChance($gun['weapon'], true, $view->skill('pulsePremium'))) continue; //(in $mode: shot() leaves it there)
                    if ($other['edge'] && $other['chance'] < AIConfig::FIRE_MIN_CHANCE_EDGE) continue;
                    $rank = self::modeRank($gun['weapon'], $other);
                    if ($best === null || $rank > $bestRank) {
                        $best = $other;
                        $bestRank = $rank;
                    }
                }
                if ($best === null) {
                    unset($guns[$index]['options'][$targetId]);
                    continue;
                }
                if (isset($shot['floor'])) $best['floor'] = $shot['floor'];
                $guns[$index]['options'][$targetId] = $best;
            }
            if (count($guns[$index]['options']) == 0 && count($guns[$index]['hexes']) == 0) unset($guns[$index]);
        }
    }

    //For tac_ai_log: the shells the plan draws, by kind.
    private static function shellLine(array $shells): string
    {
        $drawn = array();
        foreach ($shells as $entry) {
            foreach ($entry['start'] as $name => $count) {
                $n = $count - (isset($entry['rounds'][$name]) ? $entry['rounds'][$name] : 0);
                if ($n > 0) $drawn[$name] = (isset($drawn[$name]) ? $drawn[$name] : 0) + $n;
            }
        }
        if (count($drawn) == 0) return 'no shells drawn';
        ksort($drawn);
        $parts = array();
        foreach ($drawn as $name => $n) $parts[] = $n . ' ' . $name;
        return 'shells drawn: ' . implode(', ', $parts);
    }

    // ------------------------------------------------------------------ the joint volley (stage T7's hold, revisited with W6)

    /* THE JOINT VOLLEY (the user, 2026-12-06: "Fix volley test now" - W6's self-play: a Grome fleet, every gun of it slow, fired 4 gun
       orders a game at EA). The greedy pick prices each shot alone against its target's free interceptors, and a slow gun (a shot with a
       'floor' - holdSlow) they would take below that floor is turned away ($swallowed): alone, every free interceptor piles on it (a
       direct shot loses only 5% a further interceptor - InterceptModel, the server's own allocation). But each interceptor stops ONE
       shot, so slow guns fired TOGETHER spread them. Asked when the greedy pick has nothing left: for each target, the guns turned away
       that still have a shot at it are valued with the volley planned there already (stableVolley); the best set that holds - every gun
       of it over its floor, two at least (one alone is what the greedy pick refused) - by score() is fired: its shells drawn (reshell for
       the rest), booked, its target's prices forgotten. Returns how many guns it fired (0: none - the pick is over). Left to the greedy
       pick: exclusive weapons, turret links and Hard's split pieces (each rules other shots out). The same at every level.
       Plan 10.15: a unit's slow guns join it under FIRE_PACE_CHANCE only as far as its pace still allows ($pace, $paceSpent - plan()'s),
       the most damaging first, after its members at the line or over it have taken their share. */
    private static function jointVolley(AIView $view, InterceptModel $model, array &$guns, array &$volleys, array &$state, array &$added, array &$plan,
        array &$shells, array $swallowed, array &$free, int|float $maxThreat, array $pace = array(), array &$paceSpent = array()): int
    {
        $byTarget = array(); //target id => gun index => its shot there
        foreach (array_keys($swallowed) as $index) {
            if (!isset($guns[$index])) continue;
            $gun = $guns[$index];
            if ($gun['weapon']->exclusive || isset($gun['split']) || self::linkKey($gun['unit'], $gun['weapon'], $gun['fighter']) !== null) continue;
            foreach ($gun['options'] as $targetId => $shot) {
                if (isset($shot['floor']) && $shot['damage'] > 0 && isset($volleys[$targetId])) $byTarget[$targetId][$index] = $shot;
            }
        }

        $best = null;
        foreach ($byTarget as $targetId => $members) {
            //plan 10.15: each unit's room for poorer shots - its members at the line or over it first, then the poorer ones, most damaging first
            $room = array();
            uasort($members, function ($a, $b) { return $b['damage'] <=> $a['damage']; });
            foreach (array(false, true) as $poorer) {
                foreach ($members as $index => $shot) {
                    $gun = $guns[$index];
                    if (empty($gun['paced']) || !empty($shot['lastShot']) || ($shot['chance'] < AIConfig::FIRE_PACE_CHANCE) !== $poorer) continue;
                    $id = (int)$gun['unit']->id;
                    if (!isset($room[$id])) $room[$id] = self::paceRoom($pace, $paceSpent, $gun);
                    if ($poorer && $room[$id] <= 0) unset($members[$index]);
                    else $room[$id]--;
                }
            }
            if (count($members) < 2) continue;
            $set = self::stableVolley($view, $model, $guns, $volleys[$targetId], $targetId, $members, $shells);
            if ($set === null) continue;
            $heavy = false;
            foreach (array_keys($set['members']) as $index) $heavy = $heavy || $guns[$index]['heavy'];
            $score = self::score(array('damage' => $set['adds']), $state[$targetId], $maxThreat, $heavy, (float)$view->skill('focus'));
            if ($score > 0 && ($best === null || $score > $best['score'])) $best = array('target' => $targetId, 'score' => $score) + $set;
        }
        if ($best === null) return 0;

        $targetId = $best['target'];
        $target = $view->gamedata->getShipById($targetId);
        $magazines = array();
        foreach ($best['members'] as $index => $shot) {
            $gun = $guns[$index];
            if ($gun['magazine'] !== null) {
                self::drawShell($shells, $gun, $shot);
                $magazines[spl_object_id($gun['magazine'])] = $gun['magazine'];
            }
            unset($free[spl_object_id($gun['weapon'])]);
            if (!empty($gun['paced'])) $paceSpent[(int)$gun['unit']->id][spl_object_id($gun['weapon'])] = true; //plan 10.15
            $volleys[$targetId]['entries'][] = array('unit' => $gun['unit'], 'weapon' => $gun['weapon'], 'shot' => $shot, 'ballistic' => false);
            $share = $best['shares'][$index];
            $plan[] = array(
                'unit' => $gun['unit'], 'weapon' => $gun['weapon'], 'fighter' => $gun['fighter'], 'target' => $target,
                'mode' => $shot['mode'], 'chance' => $shot['chance'], 'orders' => $shot['orders'], 'shots' => $shot['shots'],
                'damageclass' => $shot['damageclass'], 'damage' => $share, 'score' => ($best['adds'] > 0) ? $best['score'] * $share / $best['adds'] : 0,
                'joint' => count($best['members'])
            );
            unset($guns[$index]);
            self::dropConflicts($guns, $gun);
        }
        $volleys[$targetId]['value'] += $best['adds'];
        $state[$targetId]['booked'] += $best['adds'];
        foreach (array_keys($added) as $key) {
            if (substr($key, strpos($key, ':') + 1) == $targetId) unset($added[$key]);
        }
        foreach ($magazines as $magazine) self::reshell($view, $guns, $shells, $magazine, $added, -1);
        return count($best['members']);
    }

    /* The joint volley of $members (gun index => its shot) at $targetId, beside the volley planned there: the members the shell ledger
       can feed together (the most damaging first), then, while a member keeps less of its chance than its floor once the target's
       interceptors are given out over the whole volley (InterceptModel - as the greedy pick's test: chance x what it does / its damage),
       the one furthest below goes. Null when fewer than two hold; else array('members', 'adds' - what they add to the volley, 'shares' -
       gun index => what each does in it). */
    private static function stableVolley(AIView $view, InterceptModel $model, array $guns, array $volley, int $targetId, array $members, array $shells): ?array
    {
        $target = $view->gamedata->getShipById($targetId);
        uasort($members, function ($a, $b) { return $b['damage'] <=> $a['damage']; });
        foreach ($members as $index => $shot) {
            $gun = $guns[$index];
            if ($gun['magazine'] === null) continue;
            if (!self::shellLeft($shells, $gun, (int)$shot['mode'], (int)$shot['orders'])) {
                unset($members[$index]);
                continue;
            }
            self::drawShell($shells, $gun, $shot); //(a copy: what the members before it took)
        }

        $entryOf = function ($index, $shot) use ($guns) {
            return array('unit' => $guns[$index]['unit'], 'weapon' => $guns[$index]['weapon'], 'shot' => $shot, 'ballistic' => false);
        };
        while (count($members) >= 2) {
            $entries = $volley['entries'];
            $byWeapon = array(); //weapon (spl_object_id) => gun index
            foreach ($members as $index => $shot) {
                $entries[] = $entryOf($index, $shot);
                $byWeapon[spl_object_id($guns[$index]['weapon'])] = $index;
            }
            $orders = $model->resolve($target, $entries); //(N6: the target's free interceptors and hex defences too)
            $shares = array_fill_keys(array_keys($members), 0.0);
            foreach ($orders as $row) {
                $key = spl_object_id($row['entry']['weapon']);
                if (isset($byWeapon[$key])) $shares[$byWeapon[$key]] += $view->damageAfter($row['entry']['shot'], $row['entry']['weapon'], $row['order']->totalIntercept);
            }
            $whole = self::volleyValue($model, $target, $entries);

            /* Each member's worth is what it ADDS to the volley - the greedy pick's own test (chance x adds / damage against the floor): a
               shot that draws interceptors off the others adds more than it does itself */
            $worst = null;
            $worstRatio = 1.0;
            foreach ($members as $index => $shot) {
                $without = $volley['entries'];
                foreach ($members as $other => $otherShot) if ($other !== $index) $without[] = $entryOf($other, $otherShot);
                $adds = $whole - self::volleyValue($model, $target, $without);
                $ratio = ($shot['chance'] * $adds / $shot['damage']) / max(1, $shot['floor']);
                if ($ratio < $worstRatio) {
                    $worst = $index;
                    $worstRatio = $ratio;
                }
            }
            if ($worst === null) return array('members' => $members, 'shares' => $shares, 'adds' => $whole - $volley['value']);
            unset($members[$worst]);
        }
        return null;
    }

    /* Stage T9 (E9, exclusive weapons - the Sitara's Ion Bolt, the Phalan's Plasma Gun): do two guns exclude each other? On one craft (or
       one ship) a weapon marked exclusive cannot fire beside another weapon of the same kind - direct fire or ballistic - with an order
       (weaponManager.checkConflictingFireOrder). Two pieces of one split weapon never do. */
    public static function conflicts(array $a, array $b): bool
    {
        return $a['unit'] === $b['unit'] && self::excludes($a['weapon'], $a['fighter'], $b['weapon'], $b['fighter']);
    }

    //The same, for two weapons of one unit: each with the craft carrying it (null on a ship).
    private static function excludes(Weapon $a, ?ShipSystem $fighterA, Weapon $b, ?ShipSystem $fighterB): bool
    {
        if ($a === $b || $fighterA !== $fighterB) return false;
        if (!$a->exclusive && !$b->exclusive) return false;
        return (bool)$a->ballistic === (bool)$b->ballistic;
    }

    //The guns $picked now rules out (conflicts): off the list.
    private static function dropConflicts(array &$guns, array $picked): void
    {
        foreach ($guns as $index => $gun) {
            if (self::conflicts($picked, $gun)) unset($guns[$index]);
        }
    }

    /* The user, 2026-11-23: "these more powerful guns will be fired at ships, and the normal paired guns will be fired at fighters or when
       the larger gun is recharging". An exclusive weapon is therefore offered no FLIGHT while its craft has another gun it could fire this
       turn instead ($mounts: the unit's usable weapons, AIView::weapons); with none (the Sitara carries the Ion Bolt alone, or the paired
       guns are lost) it takes a flight as any gun does. While it reloads it is not in $mounts, and the paired guns take every target. */
    private static function shipsOnly(array $mount, array $mounts): bool
    {
        if (!$mount['weapon']->exclusive) return false;
        foreach ($mounts as $other) {
            if (self::excludes($mount['weapon'], $mount['fighter'], $other['weapon'], $other['fighter'])) return true;
        }
        return false;
    }

    /* SHIPS FIRST (the user's notes on test game 4037, 2026-12-10: "generally weapons with more than 1 turn recharge are reserved for
       enemy ships, so we have to make sure the AI doesn't get too fixed on using medium to heavy weapons on cheap fighter units" - ruled
       "B"; the skill 'shipsFirst', Normal and Hard). A slow shot (spends() more than a turn of loading) at a FLIGHT is offered only while
       its gun has no SHIP shot this turn that does damage at or over that shot's floor (minimumChance - not the parting one). Kept for the
       ship, the gun is the ship shot's alone: holdSlow may still hold it for a closer turn, and plan()'s interception floor turn it away -
       either way its reload is not spent on the flight. Game 4037, turn 4: a Dragonship's Particle Cannon took a Thunderbolt flight at 43%
       over the Hyperion at 50%. After holdCharge (an accelerator's shot spends its marked charge). Each shot is judged in ITS mode - the
       loading time and the pulse premium are the mode's: a Medium Bolt-Pulse Array's Bolt shot at a ship asks 25%, its Pulse shot 35%
       (fireHarness, AthenaAM #3) - and the weapon is left in the mode it was in. Empties those options (by reference); returns how many
       guns lost a flight shot.
       ANTI-SHIP GUNS (the user, 2026-12-17, option C - self-play game 7148, a Tigara's Molecular Disruptors at a Thunderbolt flight with an
       EA ship still on the board, out of their arc): a slow shot at a flight whose gun is antiShip() in that mode is dropped while the
       enemy has ANY ship on the board (ShipDecider::enemyShips - flights, mines and terrain are no ships), ship shot this turn or not. */
    private static function shipsFirst(AIView $view, array &$guns): int
    {
        if (!$view->skill('shipsFirst')) return 0;
        $gamedata = $view->gamedata;
        $premium = $view->skill('pulsePremium');
        $enemyShips = count(ShipDecider::enemyShips($view)) > 0;
        $kept = 0;
        foreach ($guns as $index => $gun) {
            $weapon = $gun['weapon'];
            $was = (int)$weapon->firingMode;
            $shipShot = false;
            $flights = array();
            $forShips = array(); //option C: the flights an anti-ship shot is dropped at whatever the gun's ship shots
            foreach ($gun['options'] as $targetId => $shot) {
                self::inShotMode($weapon, $shot);
                if ($gamedata->getShipById($targetId) instanceof FighterFlight) {
                    if (self::spends($weapon, $shot) <= 1) continue;
                    if ($enemyShips && self::antiShip($weapon)) $forShips[] = $targetId;
                    else $flights[] = $targetId;
                } else if ($shot['damage'] > 0 && $shot['chance'] >= self::minimumChance($weapon, false, $premium, self::spends($weapon, $shot))) {
                    $shipShot = true;
                }
            }
            if ((int)$weapon->firingMode !== $was) $weapon->changeFiringMode($was);
            if ($shipShot) $forShips = array_merge($forShips, $flights);
            if (count($forShips) == 0) continue;
            foreach ($forShips as $targetId) unset($guns[$index]['options'][$targetId]);
            $kept++;
        }
        return $kept;
    }

    /* Is $weapon an ANTI-SHIP gun in the mode it is in (option C - shipsFirst; the user, 2026-12-17): its fire control against fighters
       AIConfig::FIRE_ANTI_SHIP_FIGHTER_FC or worse, as the unit carries it (enhancements and officers counted - what the page shows). Null (it
       cannot fire at a fighter at all) is not. Slowness is the caller's to ask (spends(), or the movement's 'slow'). */
    public static function antiShip(Weapon $weapon)
    {
        $fc = isset($weapon->fireControl[0]) ? $weapon->fireControl[0] : null;
        return $fc !== null && (int)$fc <= AIConfig::FIRE_ANTI_SHIP_FIGHTER_FC;
    }

    /* What a plan is worth (stage T9 - Hard's split against the whole weapons): each target's planned damage (its volley, interception
       counted: the rows' 'damage') up to FIRE_OVERKILL times what it has left, as score() counts it, times what a point of it is worth
       and the target's threat weight. Rams are left out (their 'damage' is a value, and both plans hold the same rams). */
    public static function planWorth(AIView $view, array $plan): int|float
    {
        $dealt = array();
        foreach ($plan as $shot) {
            if ($shot['weapon']->isRammingAttack) continue;
            //W8: a Shredder hex shot deals its parts, one to each enemy it engages
            foreach (isset($shot['hex']) ? $shot['parts'] : array((int)$shot['target']->id => $shot['damage']) as $id => $damage) {
                $dealt[$id] = (isset($dealt[$id]) ? $dealt[$id] : 0) + $damage;
            }
        }
        $maxThreat = 0;
        foreach ($view->enemies() as $enemy) $maxThreat = max($maxThreat, $view->threat($enemy));
        $worth = 0;
        foreach ($dealt as $id => $damage) {
            $target = $view->gamedata->getShipById($id);
            $health = $view->healthLeft($target);
            if ($health <= 0) continue;
            $threat = 1 + ($maxThreat > 0 ? AIConfig::FIRE_THREAT_WEIGHT * $view->threat($target) / $maxThreat : 0);
            $worth += min($damage, $health * AIConfig::FIRE_OVERKILL) / $health * $view->value($target) * $threat;
        }
        return $worth;
    }

    /* Stage T9, enabler E1 - HARD'S SPLIT (the skill 'splitShots'; the user, 2026-11-23: "Hard could consider whether there's any
       advantage in damage potential by splitting"). Every gun of a split-shot weapon the bot has a port of (AIView::splitShot) that
       has a shot this turn is replaced, in $guns (by reference), by one candidate per gun: the weapon's split mode, one order, at any
       target the whole weapon had a shot at. The greedy pick then gives each gun the target it does most for - a second gun goes
       elsewhere when its first target is dead on paper, or is not fired at all when it would add nothing. mergeSplits() puts the
       weapon back together. Returns how many weapons were split up. */
    private static function splitGuns(AIView $view, array &$guns): int
    {
        $count = 0;
        foreach (array_keys($guns) as $index) {
            $gun = $guns[$index];
            $weapon = $gun['weapon'];
            if (!in_array(get_class($weapon), AIView::SPLIT_FAMILIES, true) || count($gun['options']) == 0) continue;
            $mode = null;
            foreach (array_keys($weapon->firingModes) as $m) {
                if ($view->splitsIn($weapon, (int)$m)) { $mode = (int)$m; break; }
            }
            if ($mode === null) continue;

            $options = array();
            $parts = 0;
            foreach ($gun['options'] as $targetId => $whole) {
                $shot = $view->splitShot($gun['unit'], $weapon, $view->gamedata->getShipById($targetId), $mode);
                if ($shot === null) continue;
                if (isset($whole['floor'])) $shot['floor'] = $whole['floor'];
                $options[$targetId] = $shot;
                $parts = max($parts, (int)$weapon->guns); //splitShot left the weapon in the split mode: its gun count there
            }
            if (count($options) == 0 || $parts < 2) continue;

            unset($guns[$index]);
            for ($g = 0; $g < $parts; $g++) {
                $guns[] = array('options' => $options, 'split' => array('key' => $index, 'guns' => $parts, 'whole' => $gun['options'])) + $gun;
            }
            $count++;
        }
        return $count;
    }

    /* W3 - COMBINED SHOTS (AIView "W3: combining weapons"; the user's rulings of 2026-11-28 - the skill 'combine'). The candidates the
       greedy pick may take this round, from the mounts still free ($free - weapon object id => array('unit', 'weapon'): the bot's usable
       mounts of a combining class, none held back to intercept, none given an order yet). For every POOL - a unit's mounts of one class,
       or at 'near' (Hard) a 'near' class's mounts on all the bot's units - every enemy and every mode N from 2 to what the pool holds:
         - a unit's pool: the group the server would make of the FIRST N free mounts with a shot of their own in that mode, in the
           server's order - so two groups of one unit at one target in one mode are exactly the pairs the server makes of their orders;
         - Hard's pool: from each unit (closest to the target first), the units within 1 hex of it and of each other, closest first,
           their mounts until there are N - none of the units on an edge of the target when there are several (each one's section is
           then certain: the engine combines only those that hit the same side);
       priced by AIView::groupShot (the engine's own combining), held to a slow gun's floor by the turns it ties its mounts up
       (minimumChance - an edge shot to FIRE_MIN_CHANCE_EDGE at least). A group of a 'near' class is never planned within 1 hex of a group
       of its class planned at the same target in the same mode ($taken: "target:mode" => units): the server would pair their orders
       across the two. A list of array('key', 'target' => id, 'shot' (with 'floor'), 'heavy'). */
    private static function combineOptions(AIView $view, array $free, array $enemies, array $taken): array
    {
        $level = $view->skill('combine');
        $pools = array();
        foreach ($view->serverOrder(array_values($free)) as $mount) {
            $rule = AIView::combines($mount['weapon']);
            $across = ($rule['reach'] === 'near' && $level === 'near');
            $pools[($across ? 'all' : (int)$mount['unit']->id) . '|' . get_class($mount['weapon'])][] = $mount;
        }

        $out = array();
        $seen = array();
        foreach ($pools as $poolKey => $pool) {
            $weapon = $pool[0]['weapon'];
            $rule = AIView::combines($weapon);
            $across = (strpos($poolKey, 'all|') === 0);
            $most = min(count($weapon->firingModes), count($pool));
            foreach ($enemies as $enemy) {
                for ($n = 2; $n <= $most; $n++) {
                    $eligible = array();
                    foreach ($pool as $mount) {
                        if ($view->shot($mount['unit'], $mount['weapon'], $enemy, $n) !== null) $eligible[] = $mount;
                    }
                    if (count($eligible) < $n) continue;
                    foreach ($across ? self::cliques($view, $eligible, $enemy, $n) : array(array_slice($eligible, 0, $n)) as $members) {
                        if ($rule['reach'] === 'near' && !self::isolated($members, $taken, (int)$enemy->id . ':' . $n)) continue;
                        $shot = $view->groupShot($members, $enemy, $n);
                        if ($shot === null) continue;
                        $key = $n . '.' . (int)$enemy->id;
                        foreach ($shot['members'] as $member) $key .= '.' . (int)$member['unit']->id . '-' . (int)$member['weapon']->id;
                        if (isset($seen[$key])) continue;
                        $seen[$key] = true;
                        $first = $shot['members'][0]['weapon'];
                        $floor = self::minimumChance($first, false, $view->skill('pulsePremium'), $shot['load']);
                        if ($shot['edge']) $floor = max($floor, AIConfig::FIRE_MIN_CHANCE_EDGE);
                        if ($shot['chance'] < $floor) continue;
                        $shot['floor'] = $floor;
                        $lead = $shot['primary']['weapon'];
                        if ((int)$lead->firingMode !== $n) $lead->changeFiringMode($n);
                        $out[] = array('key' => $key, 'target' => (int)$enemy->id, 'shot' => $shot, 'heavy' => self::isHeavy($lead) && $view->skill('heavyFocus'));
                    }
                }
            }
        }
        return $out;
    }

    /* Hard's cross-unit groups (combineOptions) out of $eligible (mounts, in the server's order, with a shot of their own at $target in
       mode $n): from each unit as the first, the other units within 1 hex of it and of every unit taken so far - the closest to the target
       first, as the engine fills a group - their mounts in the server's order until $n are found. A unit on an edge of the target is left
       out of a group of several units. Lists of $n mounts; one per first unit that finds them. */
    private static function cliques(AIView $view, array $eligible, $target, $n): array
    {
        $byUnit = array();
        foreach ($eligible as $mount) {
            $id = (int)$mount['unit']->id;
            if (!isset($byUnit[$id])) $byUnit[$id] = array('unit' => $mount['unit'], 'mounts' => array(), 'distance' => $mount['unit']->getHexPos()->distanceTo($target->getHexPos()));
            $byUnit[$id]['mounts'][] = $mount;
        }
        $units = array_values($byUnit);
        usort($units, function ($a, $b) { return $a['distance'] - $b['distance']; }); //a stable sort: the server's order among equals
        $groups = array();
        foreach ($units as $first) {
            $accepted = array($first);
            $members = $first['mounts'];
            foreach ($units as $other) {
                if (count($members) >= $n) break;
                if ($other['unit'] === $first['unit']) continue;
                $fits = true;
                foreach ($accepted as $unit) {
                    if ($unit['unit']->getHexPos()->distanceTo($other['unit']->getHexPos()) > 1) { $fits = false; break; }
                }
                if (!$fits) continue;
                $accepted[] = $other;
                $members = array_merge($members, $other['mounts']);
            }
            if (count($members) < $n) continue;
            if (count($accepted) > 1) {
                $edge = false;
                foreach ($accepted as $unit) $edge = $edge || $view->onEdge($unit['unit'], $target);
                if ($edge) continue;
            }
            $groups[] = array_slice($members, 0, $n); //(groupShot puts them in the server's order)
        }
        return $groups;
    }

    //Are $members' units all more than 1 hex from every unit of the groups of their class planned at the same target in the same mode ($slot)?
    private static function isolated(array $members, array $taken, string $slot): bool
    {
        if (!isset($taken[$slot])) return true;
        foreach ($members as $member) {
            foreach ($taken[$slot] as $unit) {
                if ($member['unit']->getHexPos()->distanceTo($unit->getHexPos()) <= 1) return false;
            }
        }
        return true;
    }

    /* Hard's split weapons put back together (splitGuns): a weapon whose every gun went to ONE target is ordered in its plain mode,
       exactly as Normal orders it (the page's Normal mode: one order a gun, all at that unit); any other is ordered in its split
       mode - for each target, one order for each gun sent there (the page: one click each). */
    private static function mergeSplits(array $plan): array
    {
        $out = array();
        $groups = array();
        foreach ($plan as $row) {
            if (!isset($row['split'])) { $out[] = $row; continue; }
            $groups[$row['split']['key']][] = $row;
        }
        foreach ($groups as $rows) {
            $byTarget = array();
            foreach ($rows as $row) $byTarget[(int)$row['target']->id][] = $row;
            $first = $rows[0];
            if (count($byTarget) == 1 && count($rows) == $first['split']['guns']) {
                $whole = $first['split']['whole'][(int)$first['target']->id];
                $out[] = array(
                    'unit' => $first['unit'], 'weapon' => $first['weapon'], 'fighter' => $first['fighter'], 'target' => $first['target'],
                    'mode' => $whole['mode'], 'chance' => $whole['chance'], 'orders' => $whole['orders'], 'shots' => $whole['shots'],
                    'damageclass' => $whole['damageclass'], 'damage' => array_sum(array_column($rows, 'damage')), 'score' => array_sum(array_column($rows, 'score'))
                );
                continue;
            }
            foreach ($byTarget as $list) {
                $row = $list[0];
                $row['orders'] = count($list);
                $row['damage'] = array_sum(array_column($list, 'damage'));
                $row['score'] = array_sum(array_column($list, 'score'));
                $row['split'] = true;
                $out[] = $row;
            }
        }
        return $out;
    }

    //What a shot adds to its target's volley, interception counted.
    private static function adds(InterceptModel $model, AIView $view, array $volley, int $targetId, array $gun, array $shot): int|float
    {
        $entries = $volley['entries'];
        $entries[] = array('unit' => $gun['unit'], 'weapon' => $gun['weapon'], 'shot' => $shot, 'ballistic' => false);
        return self::volleyValue($model, $view->gamedata->getShipById($targetId), $entries) - $volley['value'];
    }

    /* InterceptModel::value, over the die of a Shredder's attacks (W8): an entry with a 'die' (count => probability - shredEntry) stands
       for that many attack orders, each count valued with the target's interceptors given out over the whole volley, weighed by its
       probability. A unit is engaged by one Shredder at most, so a volley holds one such entry at most; any further one is expanded the
       same way. */
    public static function volleyValue(InterceptModel $model, ?BaseShip $target, array $entries): int|float
    {
        foreach ($entries as $i => $entry) {
            if (!isset($entry['die'])) continue;
            $value = 0;
            foreach ($entry['die'] as $count => $chance) {
                $rolled = $entries;
                $rolled[$i]['shot']['orders'] = (int)$count;
                unset($rolled[$i]['die']);
                $value += $chance * self::volleyValue($model, $target, $rolled);
            }
            return $value;
        }
        return $model->value($target, $entries);
    }

    // ------------------------------------------------------------------ W8: the Antimatter Shredder, turret links

    /* W8 - the hexes a Shredder of $unit may fire its hex mode at that engage an enemy (AIView::shredderHex - the page's targetHex - and
       AIView::shredderEngages - the engine's): every hex within 1 of an enemy within its reach (no other hex reaches one). A list of
       array('hex', 'order' => shredderHex's answer, 'units' => the ids of every unit the engine would attack there, friend or foe,
       'bearing' => its aim's compass bearing for the turret link - AIView::aimBearing). The weapon is left in the mode it was in. */
    private static function shredderHexes(AIView $view, BaseShip $unit, Weapon $weapon, array $enemies): array
    {
        if (empty($weapon->hextargetArray[1])) return array();
        $reach = AIView::shredderReach($weapon);
        $from = $unit->getHexPos();
        $foes = array();
        foreach ($enemies as $enemy) $foes[(int)$enemy->id] = true;
        $seen = array();
        $out = array();
        foreach ($enemies as $enemy) {
            $at = $enemy->getHexPos();
            if ($from->distanceTo($at) > $reach) continue;
            $ring = array($at);
            for ($dir = 0; $dir < 6; $dir++) $ring[] = $at->moveToDirection($dir);
            foreach ($ring as $hex) {
                $key = $hex->q . ',' . $hex->r;
                if (isset($seen[$key])) continue;
                $seen[$key] = true;
                $order = $view->shredderHex($unit, $weapon, $hex);
                if ($order === null) continue;
                $units = array();
                $foe = false;
                foreach ($view->shredderEngages($unit, $weapon, $hex) as $other) {
                    $units[] = (int)$other->id;
                    if (isset($foes[(int)$other->id])) $foe = true;
                }
                if (!$foe) continue;
                $out[] = array('hex' => $hex, 'order' => $order, 'units' => $units, 'bearing' => AIView::aimBearing($unit, null, $hex));
            }
        }
        return $out;
    }

    /* W8 - HOLD WHILE CLOSING (the user, 2026-12-05: "Hold while closing"; "it is generally preferred by players to wait until they get
       into Shredder range for the higher damage potential. At long range, and if there is only a single viable target the alternative
       firing modes do have their uses"). A Shredder's Antimatter Cannon modes (its plain options): while it has a hex shot at an enemy
       now, a Cannon shot only at an enemy inside its reach (the greedy pick then weighs the hex against the Cannon by what each should
       do - the single-target case); with none, a Cannon shot only while no enemy should be inside its reach next turn (both a turn
       straight on - AIView::ahead; no arc, no line asked: a player turns to bring his Shredder to bear). Empties those options (by
       reference) - a gun left with nothing goes; returns how many Shredders hold their Cannon modes. */
    private static function holdClosing(AIView $view, array &$guns, array $enemies): int
    {
        $waiting = array();
        $held = 0;
        foreach ($guns as $index => $gun) {
            if (!($gun['weapon'] instanceof AntimatterShredder) || count($gun['options']) == 0) continue;
            if (count($gun['hexes']) == 0) {
                $waiting[] = $index;
                continue;
            }
            $reach = AIView::shredderReach($gun['weapon']);
            $before = count($gun['options']);
            foreach ($gun['options'] as $targetId => $shot) {
                if ($shot['distance'] > $reach) unset($guns[$index]['options'][$targetId]);
            }
            if (count($guns[$index]['options']) < $before) $held++;
        }
        if (count($waiting) == 0) return $held;

        $near = $view->ahead(function () use ($guns, $waiting, $enemies) {
            $out = array();
            foreach ($waiting as $index) {
                $unit = $guns[$index]['unit'];
                $reach = AIView::shredderReach($guns[$index]['weapon']);
                $out[$index] = false;
                foreach ($enemies as $enemy) {
                    if ($unit->getHexPos()->distanceTo($enemy->getHexPos()) <= $reach) { $out[$index] = true; break; }
                }
            }
            return $out;
        });
        foreach ($waiting as $index) {
            if (!$near[$index]) continue;
            unset($guns[$index]); //(no hex shot either: the gun waits whole)
            $held++;
        }
        return $held;
    }

    /* A Shredder's attacks on $target as ONE volley entry (W8): its attack shot (AIView::shredderShot) with the die of how many the engine
       makes (AIView::shredderDie) - volleyValue rolls it. At a flight each attack is CALLED at a craft (prepareShredderOrders):
       'calledCraft' gives InterceptModel's orders a called id (getBestInterception weighs a called shot 1.1). Null for no chance. */
    private static function shredEntry(AIView $view, array $gun, BaseShip $target): ?array
    {
        $shot = $view->shredderShot($gun['unit'], $gun['weapon'], $target);
        if ($shot === null) return null;
        if ($target instanceof FighterFlight) {
            foreach ($target->systems as $craft) {
                if ($craft instanceof Fighter && !$craft->isDestroyed()) { $shot['calledCraft'] = (int)$craft->id; break; }
            }
        }
        return array('unit' => $gun['unit'], 'weapon' => $gun['weapon'], 'shot' => $shot, 'ballistic' => false, 'die' => AIView::shredderDie($target));
    }

    //What a Shredder's attacks add to $target's volley, interception counted, over their die (W8); null when none can hit.
    private static function shredAdds(InterceptModel $model, AIView $view, array $volley, BaseShip $target, array $gun): int|float|null
    {
        $entry = self::shredEntry($view, $gun, $target);
        if ($entry === null) return null;
        $entries = $volley['entries'];
        $entries[] = $entry;
        return self::volleyValue($model, $target, $entries) - $volley['value'];
    }

    /* What a Shredder's attacks on a unit of the bot's own side should cost (W8, the user's "Allow if worth it"): the damage they should do
       (their mean count x one attack's - its interceptors not counted), as the share of the unit it is times what the unit is worth,
       times AIConfig::SHREDDER_FRIENDLY_WEIGHT. 0 when no attack can hit it. */
    private static function friendlyCost(AIView $view, array $gun, $unit)
    {
        $shot = $view->shredderShot($gun['unit'], $gun['weapon'], $unit);
        if ($shot === null) return 0;
        $health = max(1, $view->healthLeft($unit));
        $damage = min($health, AIView::shredderAttacks($unit) * $shot['damage']);
        return AIConfig::SHREDDER_FRIENDLY_WEIGHT * $damage / $health * $view->value($unit);
    }

    //A weapon's angular-spread turret link (W8): its unit, its craft and its group - null for a weapon in none (AIView::linkAllows).
    private static function linkKey(BaseShip $unit, Weapon $weapon, ?ShipSystem $fighter): ?string
    {
        if ($weapon->linkedFiringGroup === null || $weapon->linkedFiringSpread === null) return null;
        return (int)$unit->id . ':' . ($fighter !== null ? (int)$fighter->id : 0) . ':' . $weapon->linkedFiringGroup;
    }

    /* W8 - TURRET LINKS: $picked's weapon has been given $aim (array('bearing', 'target' => unit id or null for a hex)); the other weapons of
       its turret (linkKey) keep only the options the page would still let them take (AIView::linkAllows against every aim of the turret -
       $aims, by reference). A weapon left with nothing goes (by reference). */
    private static function pruneLinks(AIView $view, array &$guns, array $picked, array $aim, array &$aims): void
    {
        $key = self::linkKey($picked['unit'], $picked['weapon'], $picked['fighter']);
        if ($key === null) return;
        $aims[$key][] = $aim;
        foreach ($guns as $index => $gun) {
            if (self::linkKey($gun['unit'], $gun['weapon'], $gun['fighter']) !== $key) continue;
            foreach ($gun['options'] as $targetId => $shot) {
                $bearing = AIView::aimBearing($gun['unit'], $view->gamedata->getShipById($targetId));
                if (!AIView::linkAllows($gun['weapon'], $bearing, (int)$targetId, $aims[$key])) unset($guns[$index]['options'][$targetId]);
            }
            foreach ($gun['hexes'] as $h => $hex) {
                if (!AIView::linkAllows($gun['weapon'], $hex['bearing'], null, $aims[$key])) unset($guns[$index]['hexes'][$h]);
            }
            if (count($guns[$index]['options']) == 0 && count($guns[$index]['hexes']) == 0) unset($guns[$index]);
        }
    }

    /* The bot's own missiles arriving this turn - its ballistic orders of Initial Orders, at a unit
       it may shoot at - as volley entries by target: what each should do where its target now
       stands, priced from its launch hex (AIView::launched). */
    private static function ownMissiles(AIView $view, array $state): array
    {
        $volleys = array();
        foreach ($view->myUnits() as $unit) {
            foreach ($view->mounts($unit) as $mount) {
                $weapon = $mount['weapon'];
                if (!$weapon->ballistic) continue;
                $byTarget = array(); //target id => array(mode, orders, the system called or -1)
                foreach ($weapon->fireOrders as $fire) {
                    if ((int)$fire->turn !== $view->turn || $fire->type !== 'ballistic' || !isset($state[(int)$fire->targetid])) continue;
                    $targetId = (int)$fire->targetid;
                    if (!isset($byTarget[$targetId])) $byTarget[$targetId] = array((int)$fire->firingMode, 0, (int)$fire->calledid);
                    $byTarget[$targetId][1]++;
                }
                foreach ($byTarget as $targetId => $launch) {
                    /* (stage T9, M8: a Ballistic Torpedo launcher's orders at one unit are one volley - AIView::launched prices them together;
                       W9: a Limpet Bore's call goes with it - it draws interceptors as a called shot, and does no damage on a hit) */
                    $shot = $view->launched($unit, $weapon, $view->gamedata->getShipById($targetId), $launch[0], $launch[1], $launch[2]);
                    if ($shot === null || $shot['chance'] < 1) continue;
                    $shot['orders'] = $launch[1]; //one order is one missile
                    $volleys[$targetId][] = array('unit' => $unit, 'weapon' => $weapon, 'shot' => $shot, 'ballistic' => true);
                }
            }
        }
        return $volleys;
    }

    /* The least hit chance (percent) a weapon is fired at. A shot costs the weapon its reload, so
       a slow weapon asks for more (AIConfig::FIRE_MIN_CHANCE_BY_LOAD). $parting: the floor for a
       slow weapon whose target is drawing away - nothing better is coming. $pulsePremium: the level's skill (stage T5f - Easy
       fires slow pulse weapons at the plain floors). $load (G1): the turns of loading the shot spends, when that is not the weapon's
       loading time - an accelerator's charge (holdCharge marks it): a Plasma Accelerator charged three turns spends three. */
    public static function minimumChance(Weapon $weapon, bool $parting = false, int|float|bool $pulsePremium = true, ?int $load = null): int|float
    {
        $load = ($load !== null) ? (int)$load : (int)$weapon->getLoadingTime();
        if ($load <= 1) return AIConfig::FIRE_MIN_CHANCE;
        /* a slow PULSE weapon's damage grows much faster than its chance: both its floors are higher (user ruling, 2026-11-19) - and so
           does a slow weapon whose every hit grows with the roll (stage T9, M4 - the user, 2026-11-23, on the Antimatter Converter: "Its
           damage does benefit from better hit chances though, so just add a hit chance premium like we do with Pulse weapons") */
        $premium = ($pulsePremium && ($weapon->damageType === 'Pulse' || AIView::rollScaled($weapon))) ? AIConfig::FIRE_PULSE_PREMIUM : 0;

        //the parting floors by loading time too (stage T6a, game 4774: never below the user's line for a slow gun)
        $floor = AIConfig::FIRE_MIN_CHANCE;
        foreach (($parting ? AIConfig::FIRE_MIN_CHANCE_PARTING : AIConfig::FIRE_MIN_CHANCE_BY_LOAD) as $turns => $chance) {
            if ($load >= $turns) $floor = $chance;
        }
        return $floor + $premium;
    }

    // ------------------------------------------------------------------ plan 10.15: pacing the slow guns

    /* A PACED gun (plan 10.15 - the user's notes on game 6515, 2026-12-10: "only slow guns"): a SHIP's direct-fire gun that needs more than
       a turn to load in every mode - "a one-turn gun loses nothing by firing". Left to their own rules: accelerators (holdCharge - a charge
       is its own pace), sustained sequences (W2), combining weapons (W3), the Shredder (W8) and the Targeting Arrays (W6). */
    public static function paced(AIView $view, BaseShip $unit, Weapon $weapon): bool
    {
        if ($unit instanceof FighterFlight || !$view->plainGun($weapon) || AIView::leastLoad($weapon) <= 1) return false;
        return !AIView::accelerator($weapon) && !AIView::sustained($weapon) && AIView::combines($weapon) === null
            && !($weapon instanceof AntimatterShredder) && !TargetingArrayDecider::isTargeter($weapon);
    }

    /* $unit's paced guns this turn: array('battery' => how many it fights with - loaded now or reloading, 'ready' => turns until loaded
       (0 = now, 1 = next turn, 2 = the turn after) => how many). A gun lost, switched off or of a kind the bot never fires is no part of it. */
    public static function paceCounts(AIView $view, BaseShip $unit): array
    {
        $counts = array('battery' => 0, 'ready' => array(0 => 0, 1 => 0, 2 => 0));
        if ($unit instanceof FighterFlight) return $counts;
        foreach ($view->mounts($unit) as $mount) {
            $weapon = $mount['weapon'];
            if (!self::paced($view, $unit, $weapon)) continue;
            $why = $view->weaponBlock($unit, $weapon, null);
            if ($why === null) $in = 0;
            else if ($why === 'not loaded') $in = max(1, (int)$weapon->getLoadingTime() - (int)$weapon->turnsloaded);
            else continue;
            $counts['battery']++;
            if ($in <= 2) $counts['ready'][$in]++;
        }
        return $counts;
    }

    /* How many of a unit's paced guns may fire this turn when some shot is under FIRE_PACE_CHANCE (the user: "fire some ... keep some for
       next turn(s)"; ruled: half): as many as leave half its battery (rounded down) loaded next turn - the guns kept, and those reloaded by
       then. All four of a Sunhawk's Blasters loaded: 2. Two loaded, the other two back next turn: both - the 2-2-2 cadence. A lone gun: 1. */
    public static function paceBudget(array $counts): int
    {
        return max(0, $counts['ready'][0] + $counts['ready'][1] - intdiv($counts['battery'], 2));
    }

    //How many more of $gun's unit's paced guns may fire under the line; a weapon already planned (another piece of Hard's split) is not counted again.
    private static function paceRoom(array $pace, array $spent, array $gun): int|float
    {
        $id = (int)$gun['unit']->id;
        if (!isset($pace[$id])) return PHP_INT_MAX;
        $mine = isset($spent[$id]) ? $spent[$id] : array();
        if (isset($mine[spl_object_id($gun['weapon'])])) return PHP_INT_MAX;
        return $pace[$id] - count($mine);
    }

    //Does the pace turn this shot away: a paced gun's shot under the line (never a last shot - nothing comes after it) with no room left?
    private static function pacedOut(array $pace, array $spent, array $gun, array $shot): bool
    {
        return !empty($gun['paced']) && $shot['chance'] < AIConfig::FIRE_PACE_CHANCE && empty($shot['lastShot']) && self::paceRoom($pace, $spent, $gun) <= 0;
    }

    /* A HEAVY gun (user, 2026-11-19 - "concentrate a fleet's heavy firepower to try and take down an enemy ship"): one
       that takes more than a turn to load, or does FIRE_HEAVY_DAMAGE a shot in its current mode. */
    public static function isHeavy(Weapon $weapon): bool
    {
        if ((int)$weapon->getLoadingTime() > 1) return true;
        return ($weapon->minDamage + $weapon->maxDamage) / 2 >= AIConfig::FIRE_HEAVY_DAMAGE;
    }

    /* FIRE NOW, OR A TURN CLOSER? (user, 2026-11-15.) A weapon that loads in one turn loses
       nothing by firing, so this is only about the slow ones. Each of a slow gun's shots is
       priced a second time where shooter and target will be if both fly straight on - the real
       hit formula again, so the range penalty comes into it, and for a plasma weapon the damage
       the range takes off as well. The arc is not asked next turn: a player expects to keep his
       guns on the target he is closing with. Then, per shot:

         - next turn is enough better (AIConfig::FIRE_HOLD_CONFIDENCE and the weapon's loading
           time - a turn's wait is half a 2-turn gun's fire and a quarter of a 4-turn gun's): wait;
         - not worth waiting for, but under the weapon's floor (minimumChance): wait - unless the
           target is drawing away, when the parting floor is all that is asked.

       Only the SAME target a turn on is looked at, so a gun never waits for an enemy it cannot
       bear on. Empties the options of the guns that wait (by reference); returns how many.

       G1 (2026-11-27): "slow" is per SHOT - the turns of loading it spends (spends()): an accelerator's charge, as holdCharge marked
       it, so a Plasma Accelerator fired at its full three turns waits for a 34% shot like any 3-turn gun, while one cycling at a
       one-turn charge fires as a one-turn gun. A last shot (holdCharge) is never held: there is no next turn for it. */
    private static function holdSlow(AIView $view, array &$guns): int
    {
        $slow = array();
        foreach ($guns as $index => $gun) {
            foreach ($gun['options'] as $shot) {
                self::inShotMode($gun['weapon'], $shot);
                if (self::spends($gun['weapon'], $shot) > 1 && empty($shot['lastShot'])) {
                    $slow[] = $index;
                    break;
                }
            }
        }
        if (count($slow) == 0) return 0;

        $gamedata = $view->gamedata;
        $price = function () use ($view, $gamedata, &$guns, $slow) {
            $worth = array();
            foreach ($slow as $index) {
                $gun = $guns[$index];
                foreach ($gun['options'] as $targetId => $shot) {
                    if ((int)$gun['weapon']->firingMode !== (int)$shot['mode']) $gun['weapon']->changeFiringMode((int)$shot['mode']);
                    $worth[$index][$targetId] = $view->estimate($gun['unit'], $gun['weapon'], $gamedata->getShipById($targetId), false);
                }
            }
            return $worth;
        };
        $now = $price();
        $next = $view->ahead($price);

        $kept = 0;
        foreach ($slow as $index) {
            $weapon = $guns[$index]['weapon'];

            foreach ($guns[$index]['options'] as $targetId => $shot) {
                self::inShotMode($weapon, $shot); //(its load and floors are its mode's: $price left the weapon in another option's)
                $load = self::spends($weapon, $shot);
                if ($load <= 1 || !empty($shot['lastShot'])) continue; //a one-turn shot, or a last one: fired as any gun's
                $wait = AIConfig::FIRE_HOLD_CONFIDENCE * (1 - 1 / $load);
                $floor = self::minimumChance($weapon, false, $view->skill('pulsePremium'), $load);
                $a = $now[$index][$targetId];
                $b = $next[$index][$targetId];
                //W2 (the user, 2026-11-27: "Usual floor"): a sustained sequence's second shot - nothing like it comes next turn (held, the
                //weapon reloads a turn sooner): the floor alone, whatever a turn on would price
                if (!empty($shot['sustaining'])) $hold = ($shot['chance'] < $floor);
                else if ($a <= 0 && $b <= 0) $hold = ($shot['chance'] < $floor);     //nothing to compare (a shot the estimate will not price): the floor alone
                else if ($a < $b * $wait) $hold = true;                          //a turn closer is worth the wait
                else $hold = ($shot['chance'] < $floor && $b >= $a);            //a poor shot that is not getting worse
                if ($hold) unset($guns[$index]['options'][$targetId]);
                //the floor the shot was let through on, which plan() holds a slow gun to again once interception is counted
                else $guns[$index]['options'][$targetId]['floor'] = ($shot['chance'] < $floor) ? self::minimumChance($weapon, true, $view->skill('pulsePremium'), $load) : $floor;
            }

            if (count($guns[$index]['options']) == 0 && count($guns[$index]['hexes']) == 0) { //(W8: a Shredder's hex shot is never held)
                unset($guns[$index]);
                $kept++;
            }
        }

        return $kept;
    }

    /* What a mode's shot is worth when the bot picks a weapon's mode against a target: its damage - or, for the first shot of a sustained
       sequence (W2 - AIView::startsSequence; the user, 2026-11-27: "Count follow-up"), its damage and its follow-up's over the turns the
       sequence holds the weapon, one more than the mode's loading time: a Gravitic Lance's two Lance shots in five turns against its
       Beams' volley in four. */
    private static function modeRank(Weapon $weapon, array $shot): int|float
    {
        if (!isset($shot['followUp'])) return $shot['damage'];
        $load = max(1, (int)$weapon->getLoadingTime());
        return ($shot['damage'] + $shot['followUp']) * $load / ($load + 1);
    }

    /* Put $weapon in $shot's mode (the user, 2026-12-10: "Yes definitely fix this"): a weapon's loading time and damage type are its MODE's,
       so spends() and minimumChance() read the mode it is in - asked for a shot in another mode (a Medium Bolt-Pulse Array left in Bolt by
       the pricing of its other target) they gave its Pulse shot Bolt's floors. Every floor of a shot is asked after this. */
    private static function inShotMode(Weapon $weapon, array $shot): void
    {
        if (isset($shot['mode']) && (int)$weapon->firingMode !== (int)$shot['mode']) $weapon->changeFiringMode((int)$shot['mode']);
    }

    //The turns of loading a shot spends (holdSlow, minimumChance): its weapon's loading time - an accelerator's charge where holdCharge marked it (G1).
    private static function spends(Weapon $weapon, array $shot): int
    {
        return isset($shot['load']) ? max(1, (int)$shot['load']) : (int)$weapon->getLoadingTime();
    }

    //A harness override of AIConfig::FIRE_FORECAST_SECONDS (G1): null = AIConfig's, 0 = no limit (levels / fire-rules harnesses).
    public static $forecastBudget = null;

    /* PLAN 10.10 G1 - ACCELERATOR CHARGE TIMING (the user's general item, 2026-11-26; rulings 2026-11-27). An accelerator (AIView::
       accelerator - the Plasma, Particle, Pulse and Laser Accelerators, the Molecular Pulsar...) can fire once it has loaded and goes on
       charging while it does not: its shot grows with the charge (turnsloaded, up to its normal load). Until G1 the bot fired one the
       moment it could - a Plasma Accelerator every turn at 1d10+4, armour off every small hit, never 4d10+12. Now, per shot, at the
       level's skill 'chargeTiming' ('none' - Easy: on load, as before):
         1. The charge ladder where both stand (AIView::chargeValue - a copy of the weapon at each charge, the usual estimate, armour off
            every hit): it fires as any gun once it holds the charge it CYCLES at against this target (cycleCharge, on what the target's
            interceptors would leave of each charge - afterInterception - the lowest whose
            damage per turn of charging is at least AIConfig::FIRE_SUSTAINED_SHARE of the best charge's: the user, 2026-11-27, "some
            Accelerator weapons CAN be worth firing every [turn] for sustained damage (mainly the Molecular Pulsar and Pulse
            Accelerator)" - a Pulse Accelerator does more a turn on its 1-turn shot; a Molecular Pulsar at a poor chance too).
         2. Below that charge it fires anyway (the user's cases): a LAST SHOT (lastShot - its ship expected destroyed this turn, or the
            section it sits on, or the ship leaving through its jump point), FINISHING OFF its target or the section it hits
            (finishes), or a target LEAVING its reach - which the comparison below finds: no shot next turn, nothing to wait for.
         3. Otherwise the plan's rule: it waits while what a charge more does NEXT turn, everybody a turn straight on (AIView::ahead,
            arcs not asked - holdSlow's convention), is worth more than FIRE_HOLD_CONFIDENCE x this turn's shot ('step' - Normal) - at ANY
            of the gun's targets held to this rule, a charge spent on one being lost to all (game 4037: a target leaving its reach is not
            fired at for 0.1 damage while another is worth the wait). 'full'
            (Hard) looks to every charge up to full, FIRE_HOLD_CONFIDENCE a turn, and stands a target SHIP where its own next move
            should take it (EnemyForecast::nextTurn - the user, 2026-11-27: "Plus escape forecast") with the gun's arc asked, its own ship
            a turn straight on and turned up to one hex side (turnedValue): a target whose likely move takes it out of arc or range is
            fired at now.
       Re-decided every turn, so a gun charges a step at a time. Each option is marked with the charge it spends ('load' -
       min(charge, cycling charge): holdSlow and the floors hold a Plasma Accelerator fired at full to a 3-turn gun's 34%) and a last
       shot 'lastShot' (holdSlow leaves it alone). Units of a last stand (Posture::$mustShoot) fire every gun, as before. Empties the
       options of the accelerators that charge (by reference); returns how many charge. */
    private static function holdCharge(AIView $view, array &$guns, bool $lastStand): int
    {
        $timing = $view->skill('chargeTiming');
        if ($timing === 'none') return 0;
        $hard = ($timing === 'full');
        $gamedata = $view->gamedata;
        $lastShots = array();
        $escapes = array();   //Hard: target id => its forecast row next turn, or null (straight on)
        $hazards = null;
        $started = AIConfig::cpuSeconds();
        $budget = (self::$forecastBudget === null) ? AIConfig::FIRE_FORECAST_SECONDS : max(0, (float)self::$forecastBudget);
        $model = null;        //the targets' interceptors (InterceptModel), once an accelerator is found
        $charging = 0;

        foreach (array_keys($guns) as $index) {
            $weapon = $guns[$index]['weapon'];
            $unit = $guns[$index]['unit'];
            if (!AIView::accelerator($weapon)) continue;
            if ($lastStand && isset(Posture::$mustShoot[(int)$unit->id])) continue;
            $least = AIView::leastLoad($weapon);
            $full = max($least, (int)$weapon->getNormalLoad());
            $charge = max($least, min($full, (int)$weapon->turnsloaded));
            $waiting = array();     //target id => array(this turn's shot, what a charge more is worth) - the options left to the plan's rule

            foreach ($guns[$index]['options'] as $targetId => $shot) {
                $target = $gamedata->getShipById($targetId);
                $ladder = array();  //charge => what the shot should do (for the comparison below, as holdSlow prices: no interception)
                for ($level = $least; $level <= $full; $level++) $ladder[$level] = $view->chargeValue($unit, $weapon, $target, $level);
                if ($model === null) $model = new InterceptModel($view);
                $cycle = self::cycleFor($view, $model, $unit, $weapon, $target);
                $guns[$index]['options'][$targetId]['load'] = min($charge, $cycle);
                if ($charge >= $cycle) continue; //charged as far as pays against this target: it fires as any gun

                if (self::lastShot($view, $unit, $weapon, $lastShots)) {
                    $guns[$index]['options'][$targetId]['lastShot'] = true;
                    continue;
                }
                if (self::finishes($view, $unit, $target, $shot, $ladder[$charge])) continue;

                $rows = array();
                $needArc = false;
                if ($hard) {
                    if (!array_key_exists($targetId, $escapes)) {
                        if ($budget > 0 && AIConfig::cpuSeconds() - $started > $budget) $escapes[$targetId] = null;
                        else {
                            if ($hazards === null) $hazards = new Hazards($view);
                            $escapes[$targetId] = EnemyForecast::nextTurn($view, $target, $hazards);
                        }
                    }
                    if ($escapes[$targetId] !== null) {
                        $rows[$targetId] = $escapes[$targetId];
                        $needArc = true;
                    }
                }
                $levels = $hard ? range($charge + 1, $full) : array($charge + 1);
                $next = $view->ahead(function () use ($view, $unit, $weapon, $target, $levels, $needArc) {
                    $values = array();
                    foreach ($levels as $level) $values[$level] = $needArc ? self::turnedValue($view, $unit, $weapon, $target, $level) : $view->chargeValue($unit, $weapon, $target, $level);
                    return $values;
                }, $rows);

                //(a target leaving its reach - out of range, or out of arc where it is forecast - is worth 0 next turn: it is fired at now)
                $worthWaiting = 0;
                foreach ($next as $level => $value) $worthWaiting = max($worthWaiting, pow(AIConfig::FIRE_HOLD_CONFIDENCE, $level - $charge) * $value);
                $waiting[$targetId] = array($ladder[$charge], $worthWaiting);
            }

            /* A charge spent on one target is lost to EVERY target: a shot is fired only where it is worth what waiting does at any of the
               gun's targets (test game 4037, turn 5: a Plasma Accelerator at one turn of charge fired 0.1 damage at an Apollo leaving its
               reach, where a charge more at the Hyperion 3 hexes off was worth 1.7). */
            $bestWait = 0;
            foreach ($waiting as $pair) $bestWait = max($bestWait, $pair[1]);
            foreach ($waiting as $targetId => $pair) {
                if ($pair[0] < $bestWait) unset($guns[$index]['options'][$targetId]);
            }

            if (count($guns[$index]['options']) == 0) {
                unset($guns[$index]);
                $charging++;
            }
        }
        return $charging;
    }

    /* Hard's escape test (holdCharge, inside ahead()): what $weapon fired at $charge does to $target with the gun's ARC asked, $unit where
       ahead() stood it (a turn straight on) facing as it does or turned one hex side either way - the best of the three. A player keeps his
       guns on the target he closes with (holdSlow's convention); one turn's worth of it is all the bot claims. */
    private static function turnedValue(AIView $view, BaseShip $unit, Weapon $weapon, BaseShip $target, int $charge): int|float
    {
        $last = $unit->getLastMovement();
        if (!$last || !$last->position) return $view->chargeValue($unit, $weapon, $target, $charge, true);
        $best = 0;
        foreach (array(0, -1, 1) as $side) {
            $facing = Mathlib::addToHexFacing((int)$last->facing, $side);
            $heading = Mathlib::addToHexFacing((int)$last->heading, $side);
            $unit->movement[] = new MovementOrder(-1, 'move', new OffsetCoordinate($last->position), 0, 0, (int)$last->speed, $heading, $facing, false, $view->turn, 0, 0);
            try {
                $best = max($best, $view->chargeValue($unit, $weapon, $target, $charge, true));
            } finally {
                array_pop($unit->movement);
            }
        }
        return $best;
    }

    /* What $weapon of $unit fired at $charge should do to $target once the target's interceptors have had it, were it the only shot at
       the target (G1 - InterceptModel, every interceptor of the target that could stop it on it: the lone shot's worst case). A pulse
       weapon loses its EXTRA pulses to interception first, so against an interceptor-armed ship (an EA one) a Molecular Pulsar's
       charged shot keeps less than its 1-turn one a turn, and it fires on the move (game test, 2026-11-27: at 4 hexes from an Omega
       2.4 a turn kept against 2.1). 0 where it has no shot at that charge. */
    private static function afterInterception(AIView $view, InterceptModel $model, BaseShip $unit, Weapon $weapon, BaseShip $target, int $charge): int|float
    {
        $shot = $view->chargeShot($unit, $weapon, $target, $charge);
        if ($shot === null) return 0;
        return $model->value($target, array(array('unit' => $unit, 'weapon' => $view->charged($weapon, $charge), 'shot' => $shot, 'ballistic' => false)));
    }

    /* The charge accelerator $weapon of $unit CYCLES at against $target where both stand (holdCharge, G1): cycleCharge over what the
       target's interceptors would leave of each charge, from the least loading time to the normal load (afterInterception). When they
       would leave nothing of ANY charge (the lone-shot worst case: every interceptor on this one shot), the raw charge ladder
       (chargeValue, interceptors not counted) says how far it charges - "none has a shot" made a Plasma Accelerator a one-turn gun
       (test game 4037: a full charge fired at 5%, a one-turn charge for 0.1 damage; the user's ruling: hold until 2-3 turns of charge). */
    public static function cycleFor(AIView $view, InterceptModel $model, BaseShip $unit, Weapon $weapon, BaseShip $target): int
    {
        $least = AIView::leastLoad($weapon);
        $full = max($least, (int)$weapon->getNormalLoad());
        $kept = array();
        for ($level = $least; $level <= $full; $level++) $kept[$level] = self::afterInterception($view, $model, $unit, $weapon, $target, $level);
        if (max($kept) <= 0) {
            for ($level = $least; $level <= $full; $level++) $kept[$level] = $view->chargeValue($unit, $weapon, $target, $level);
        }
        return self::cycleCharge($kept);
    }

    /* The charge an accelerator CYCLES at against a target (holdCharge, G1): of its $ladder (charge => what the shot should do, the
       target's interceptors counted), the lowest whose damage per turn of charging (the shot / the charge) is at least
       AIConfig::FIRE_SUSTAINED_SHARE of the best charge's - the lowest when none has a shot. */
    public static function cycleCharge(array $ladder): int
    {
        $best = 0;
        foreach ($ladder as $charge => $value) $best = max($best, $value / max(1, $charge));
        if ($best > 0) {
            foreach ($ladder as $charge => $value) {
                if ($value / max(1, $charge) >= AIConfig::FIRE_SUSTAINED_SHARE * $best - 1e-9) return (int)$charge;
            }
        }
        return (int)min(array_keys($ladder));
    }

    /* Is this $weapon's shot its LAST (G1 - "the shooter or the weapon's section expected lost this turn - JumpDecider's 'expected kill'
       measure - or jumping out / surrendering")? Per ship, remembered in $cache (lastShots). A flight's craft never: JumpDecider asks
       no flight, and every gun of a flight could be the target of every enemy gun at once. (A surrendering side is one that can damage
       nobody - Posture: it has no shot to take.) */
    private static function lastShot(AIView $view, BaseShip $unit, Weapon $weapon, array &$cache): bool
    {
        if ($unit instanceof FighterFlight) return false;
        $id = (int)$unit->id;
        if (!isset($cache[$id])) $cache[$id] = self::lastShots($view, $unit);
        $state = $cache[$id];
        return $state['leaving'] || $state['doomed'] || !empty($state['sections'][(int)$weapon->location]);
    }

    /* What $ship has coming this Fire phase, as JumpDecider::reason measures an "expected kill" - but as the units now stand, their EW
       set (everybody has moved): every loaded plain gun of every enemy that has a shot at it (fire is simultaneous - whom each will
       choose is not known), shared out over the sections its hits land on (AIView::sectionEstimate). array('leaving' => the ship has a
       jump point of its own on the board (JumpDecider::pending - it is going), 'doomed' => its primary structure down to
       AIConfig::JUMP_DAMAGED_SHARE and the fire at least what is left of it from any side (healthLeft), 'sections' => location => a
       section down to that share with at least its structure coming at it - whatever it carries goes with it). */
    public static function lastShots(AIView $view, BaseShip $ship): array
    {
        $state = array('leaving' => JumpDecider::pending($view, $ship) !== null, 'doomed' => false, 'sections' => array());
        $incoming = array();
        $total = 0;
        $left = null;
        foreach ($view->enemies() as $enemy) {
            $fire = 0;
            foreach ($view->mounts($enemy) as $mount) {
                $gun = $mount['weapon'];
                if (!$view->plainGun($gun, $mount['fighter']) || !$view->loaded($gun)) continue;
                foreach ($view->sectionEstimate($enemy, $gun, $ship, true) as $loc => $damage) {
                    $incoming[$loc] = (isset($incoming[$loc]) ? $incoming[$loc] : 0) + $damage;
                    $fire += $damage;
                }
            }
            if ($fire <= 0) continue;
            $total += $fire;
            $health = $view->healthLeft($ship, $enemy);
            $left = ($left === null) ? $health : min($left, $health);
        }

        $share = AIConfig::JUMP_DAMAGED_SHARE;
        $primary = $ship->getStructureSystem(0);
        if ($primary && $left !== null && $primary->getRemainingHealth() <= $share * (int)$primary->maxhealth && $total >= $left) $state['doomed'] = true;
        foreach ($incoming as $loc => $damage) {
            if ((int)$loc === 0) continue;
            $structure = $ship->getStructureSystem((int)$loc);
            if (!$structure || $structure->isDestroyed()) continue;
            $remaining = $structure->getRemainingHealth();
            if ($remaining <= $share * (int)$structure->maxhealth && $damage >= $remaining) $state['sections'][(int)$loc] = true;
        }
        return $state;
    }

    /* Does a shot at its present charge FINISH OFF its target (G1 - "this charge likely kills the target or a section")? At least
       AIConfig::FIRE_FINISH_CHANCE to hit, and what a hit should do ($value - what the shot should do - over its chance) at least what is
       left of the target from the shooter's side (healthLeft) or of the section it hits; at a flight, one hit (the shot's 'perHit') at
       least the weakest craft has left - a hit takes one craft. */
    private static function finishes(AIView $view, BaseShip $unit, BaseShip $target, array $shot, int|float $value): bool
    {
        $chance = (int)$shot['chance'];
        if ($chance < AIConfig::FIRE_FINISH_CHANCE || $value <= 0) return false;
        if ($target instanceof FighterFlight) {
            $weakest = null;
            foreach ($target->systems as $fighter) {
                if (!($fighter instanceof Fighter) || $fighter->isDestroyed()) continue;
                $weakest = ($weakest === null) ? $fighter->getRemainingHealth() : min($weakest, $fighter->getRemainingHealth());
            }
            return $weakest !== null && $shot['perHit'] >= $weakest;
        }
        $onHit = $value * 100 / $chance;
        if ($onHit >= $view->healthLeft($target, $unit)) return true;
        $loc = isset($shot['hitLoc']) ? (int)$shot['hitLoc'] : 0;
        if ($loc === 0) return false;
        $structure = $target->getStructureSystem($loc);
        return $structure && !$structure->isDestroyed() && $onHit >= $structure->getRemainingHealth();
    }

    /* What a shot is worth, given what is already booked on its target. Damage beyond
       FIRE_OVERKILL times the target's remaining health counts for nothing. A heavy gun is drawn to a
       target already booked far more than a light one (FIRE_FOCUS_HEAVY): the fleet's heavy fire goes
       in together, to take a ship down. $focusShare: the level's (stage T5f - Easy has no focus-fire bonus at all). */
    public static function score(array $shot, array $target, int|float $maxThreat, bool $heavy = false, int|float $focusShare = 1.0): int|float
    {
        $room = $target['health'] * AIConfig::FIRE_OVERKILL - $target['booked'];
        $useful = min($shot['damage'], max(0, $room));
        if ($useful <= 0) return 0;

        $worth = $useful / $target['health'] * $target['value'];
        $focus = 1 + $focusShare * ($heavy ? AIConfig::FIRE_FOCUS_HEAVY : AIConfig::FIRE_FOCUS) * min(1, $target['booked'] / $target['health']);
        $threat = 1 + ($maxThreat > 0 ? AIConfig::FIRE_THREAT_WEIGHT * $target['threat'] / $maxThreat : 0);

        return $worth * $focus * $threat;
    }

    /* The intercept rating the server would use this gun with if it is left alone - 0 when it
       would not: no rating, or a weapon that takes more than a turn to load (that needs a
       selfIntercept order, which the bot does not give). */
    private static function interceptRating(Weapon $weapon): int
    {
        if ($weapon->intercept <= 0) return 0;
        if (max($weapon->getLoadingTime(), $weapon->normalload) > 1) return 0;
        return (int)$weapon->intercept;
    }

    /* The interception reserve for one unit: empties the offensive options of the guns it holds
       back (by reference). Returns how many were held.

       Stage T6a (the user's notes on game 4774, AIConfig::FIRE_INTERCEPTOR_MIN_CHANCE): a gun with an offensive shot of
       FIRE_INTERCEPTOR_MIN_CHANCE or better always fires it, against missiles too - "where Defensive and Offensive priorities are
       relatively balanced, choose offence". A gun under that stays on defence only while there is something for it to stop:
       one interceptor for each interceptable enemy order that can reach the unit (interceptableIncoming) - the unit's
       interceptors with no offensive shot at all cover what they can first (they are on defence anyway: an Omega's
       Interceptors before any of its Particle Beams), then the guns under the bar, best intercept rating first, each one only
       for an order it could really stop: a shot from inside its arc (the server's own test, Firing::isLegalIntercept - a port
       battery cannot help against fire from starboard). */
    private static function holdBack(AIView $view, BaseShip $unit, array &$unitGuns): int
    {
        $idle = array();       //interceptors with no offensive shot: they intercept whatever is decided here
        $candidates = array();
        foreach ($unitGuns as $index => $gun) {
            if ($gun['intercept'] <= 0) continue;
            if (count($gun['options']) == 0) {
                $idle[] = $gun['weapon'];
                continue;
            }
            $bestChance = 0;
            foreach ($gun['options'] as $shot) $bestChance = max($bestChance, $shot['chance']);
            if ($bestChance < AIConfig::FIRE_INTERCEPTOR_MIN_CHANCE) $candidates[] = $index;
        }
        if (count($candidates) == 0) return 0;

        $open = self::interceptableIncoming($view, $unit); //the orders nothing covers yet
        if (count($open) == 0) return 0;
        foreach ($idle as $weapon) {
            for ($gun = 0; $gun < max(1, (int)$weapon->guns) && count($open) > 0; $gun++) self::cover($view, $weapon, $open);
        }
        if (count($open) == 0) return 0;

        usort($candidates, function ($a, $b) use ($unitGuns) {
            if ($unitGuns[$a]['intercept'] !== $unitGuns[$b]['intercept']) return $unitGuns[$b]['intercept'] - $unitGuns[$a]['intercept'];
            return $a - $b;
        });
        $held = 0;
        foreach ($candidates as $index) {
            if (count($open) == 0) break;
            $weapon = $unitGuns[$index]['weapon'];
            if (!self::cover($view, $weapon, $open)) continue; //nothing it could stop: it fires
            for ($gun = 1; $gun < max(1, (int)$weapon->guns) && count($open) > 0; $gun++) self::cover($view, $weapon, $open);
            $unitGuns[$index]['options'] = array();
            $unitGuns[$index]['held'] = true; //(W3: nor does it join a combined shot)
            $held++;
        }
        return $held;
    }

    //Take the first order of $open that $weapon could intercept off the list (by reference); false when there is none.
    private static function cover(AIView $view, Weapon $weapon, array &$open): bool
    {
        foreach ($open as $key => $order) {
            if (!Firing::isLegalIntercept($view->gamedata, $weapon, $order)) continue;
            unset($open[$key]);
            return true;
        }
        return false;
    }

    /* The enemy ORDERS this Fire phase that $unit's interceptors could stop - what a player looks at before keeping a gun
       back: every gun of a visible enemy that is loaded, can be intercepted (a laser cannot: Weapon::$uninterceptable, nor a
       ram or a field: $doNotIntercept), and has a shot at the unit as both stand (arc, range and the real formula -
       AIView::estimate), as a throwaway order a gun; and every ballistic launched at the unit this turn that can be
       intercepted, the order itself. Fire is simultaneous, so whom each enemy gun will choose is not known: any gun that could
       is counted. A list of FireOrders. */
    public static function interceptableIncoming(AIView $view, BaseShip $unit): array
    {
        $orders = array();
        foreach ($view->enemies() as $enemy) {
            foreach ($view->mounts($enemy) as $mount) {
                $weapon = $mount['weapon'];
                if (!$view->plainGun($weapon, $mount['fighter']) || !$view->loaded($weapon)) continue;
                if (!self::interceptable($weapon) || $view->sustainedHit($weapon, $unit)) continue; //(W2: a sustained follow-up that hits by itself)
                if ($view->estimate($enemy, $weapon, $unit, true) <= 0) continue;
                for ($gun = 0; $gun < max(1, (int)$weapon->guns); $gun++) {
                    $orders[] = new FireOrder(-1, 'normal', $enemy->id, $unit->id, $weapon->id, -1, $view->turn, $weapon->firingMode, 0, 0, $weapon->defaultShots, 0, 0, null, null, null);
                }
            }
        }
        foreach ($view->gamedata->ships as $shooter) {
            if ($shooter->team == $unit->team) continue;
            foreach ($shooter->getAllFireOrders($view->turn) as $fire) {
                if ($fire->type !== 'ballistic' || (int)$fire->targetid !== (int)$unit->id) continue;
                $weapon = $shooter->getSystemById($fire->weaponid);
                if ($weapon instanceof Weapon && !self::interceptable($weapon)) continue;
                for ($shot = 0; $shot < max(1, (int)$fire->shots); $shot++) $orders[] = $fire;
            }
        }
        return $orders;
    }

    /* Can a shot of this weapon, in its current mode, be intercepted at all (Firing::isLegalIntercept's first tests)? Public since
       stage T7: Hard's Interceptor boost keeps Interceptors for the enemy ships' interceptable fire (PowerDecider::interceptors). */
    public static function interceptable(Weapon $weapon): bool
    {
        return !$weapon->doNotIntercept && !$weapon->uninterceptable && !$weapon->hextarget;
    }
}

<?php declare(strict_types=1);

/* M1 MARINES / M14 GRAPPLING CLAW (plans/M1_M14_BOARDING_DESIGN.md section 3, plans/M1_M14_BOARDING_IMPL.md Task 1) - the boarding rules
   in ONE place, for BoardingDecider, AIView::boardShot, FlightDecider and ShipDecider.

   Two refusal rules are kept apart on purpose:
     - pageAttach() / chance() / callable() port the PAGE (weaponManager.getBoardingAttachInfo / calculateBoardingAction / canCalledshot):
       whether a click makes an order, and at what chance. fireOracle.js judges boardShot by them.
     - attachSection() / blockedReason() are the SERVER's (BaseShip::getAttachSection's section, Marines::isAttachBlocked): whether the
       attachment happens. They differ on an MCV (the page keys the raw location 1, the server resolves it to Primary 0); the bot boards
       only where both allow.
   Nothing here calls calculateHitBase / getAttachSection / getHitSection on a live unit: those write activeHitLocations (and pubnotes).
   The same-hex bearing is BaseShip::getBearingOnUnit (public, uncached) on the units' CURRENT rows - a decider that judges a plan stands
   the units on its rows first (AIView::atFireTime, AIView::enteredFrom), as for any arc.

   The odds: delivery (d10 + mod: <= 5 aboard, 6-8 back to the pod, 9+ lost - Marines / GrapplingClaw::onDamagedSystem), the capture fight
   (ShipSystem::doCaptureMission: every attacker and every defender rolls d10 + mod <= 5 at once, hits capped; captured when the defenders
   are gone with a party aboard - checkShipCaptured) and a Sabotage party (ShipSystem::doSabotageMission, +1 a roll every two turns aboard),
   exact over AIConfig::BOARD_HORIZON_TURNS turns. */
class BoardingRules
{
    public static function isBoarder(ShipSystem $weapon): bool
    {
        return $weapon instanceof Marines || $weapon instanceof GrapplingClaw;
    }

    //a hull a boarder may attach to at all, by the page's and the server's opening tests (not a fighter, a mine or terrain)
    public static function boardable(BaseShip $target): bool
    {
        if ($target instanceof FighterFlight || !empty($target->mine) || $target instanceof Mine || $target instanceof Terrain) return false;
        return (int)$target->shipSizeClass !== 5;
    }

    //BaseShip::fillLocationsGUI's outerSections, built without writing them: the outer locations and whether their systems may be called
    public static function outerSections(?BaseShip $target): array
    {
        $call = ((int)$target->shipSizeClass > 1); //MCVs are one big PRIMARY
        $list = array();
        foreach ($target->getLocations() as $loc) {
            if ((int)$loc['loc'] === 0) continue;
            $list[] = array('loc' => (int)$loc['loc'], 'min' => $loc['min'], 'max' => $loc['max'], 'call' => $call);
        }
        return $list;
    }

    /* The raw location a boarder takes: the section whose arc is CENTRED nearest its bearing (BaseShip::doGetAttachSectionBearing, the
       page's getAttachLocation), null when two distinct sections tie (the server rolls), 0 on a hull with no outer section. */
    public static function attachLocation(?BaseShip $target, BaseShip $shooter): ?int
    {
        $outer = self::outerSections($target);
        if (count($outer) === 0) return 0;

        $bearing = $target->getBearingOnUnit($shooter);
        $best = null;
        $bestDist = null;
        $tied = false;
        foreach ($outer as $arc) {
            if (!mathlib::isInArc($bearing, $arc['min'], $arc['max'])) continue;
            $dist = mathlib::getAngleDistance($bearing, mathlib::getArcCentre($arc['min'], $arc['max']));
            if ($bestDist === null || $dist < $bestDist - 0.001) {
                $bestDist = $dist;
                $best = $arc['loc'];
                $tied = false;
            } else if ($dist < $bestDist + 0.001 && $arc['loc'] !== $best) {
                $tied = true;
            }
        }
        if ($best === null || $tied) return null;
        return $best;
    }

    //The SERVER's chosen location (getAttachSection): attachLocation, then getHitSection's redirect - the Structure there destroyed as
    //of last turn -> Primary (0). Null on a tie.
    public static function attachSection(?BaseShip $target, BaseShip $shooter, int|float|null $turn): ?int
    {
        $loc = self::attachLocation($target, $shooter);
        if ($loc === null) return null;
        if ($loc > 0) {
            $structure = $target->getStructureSystem($loc);
            if ($structure && $structure->isDestroyed($turn - 1)) return 0;
        }
        return $loc;
    }

    /* The SERVER's refusal (Marines::isAttachBlocked - its occupancy counts hasAttached; approved orders of a resolution pass only exist
       during Firing), or null. $location null (a tie: the server rolls among the sections that contain the bearing): refused when ANY of
       them is - the bot never gambles a contingent on the roll. */
    public static function blockedReason(BaseShip $target, TacGamedata $g, BaseShip $shooter, ?int $location): ?string
    {
        if ($location !== null) {
            $reason = '';
            return Marines::isAttachBlocked($target, $g, $shooter, $location, $reason) ? $reason : null;
        }
        $bearing = $target->getBearingOnUnit($shooter);
        $seen = array();
        foreach ($target->getLocations() as $loc) {
            if (!mathlib::isInArc($bearing, $loc['min'], $loc['max'])) continue;
            $at = (int)$loc['loc'];
            if ($at > 0) {
                $structure = $target->getStructureSystem($at);
                if ($structure && $structure->isDestroyed($g->turn - 1)) $at = 0;
            }
            if (isset($seen[$at])) continue;
            $seen[$at] = true;
            $reason = '';
            if (Marines::isAttachBlocked($target, $g, $shooter, $at, $reason)) return $reason;
        }
        return null;
    }

    // ------------------------------------------------------------------ the page (weaponManager)

    /* weaponManager.getBoardingAttachInfo: array('section' => the resolved section or null, 'reason' => why the attachment is refused or
       null, 'certain' => whether the section is known). A held attachment keeps its section and is never refused; a tie refuses only when
       EVERY reachable section is blocked. */
    public static function pageAttach(BaseShip $target, BaseShip $shooter, TacGamedata $g): array
    {
        $unknown = array('section' => null, 'reason' => null, 'certain' => false);
        if (!self::boardable($target)) return $unknown;

        if (isset($target->hasAttached[$shooter->id])) {
            return array('section' => Marines::resolveAttachSection($target, $target->hasAttached[$shooter->id]), 'reason' => null, 'certain' => true);
        }

        $occ = self::pageOccupancy($target, $g, $shooter->id);
        $loc = self::attachLocation($target, $shooter);
        if ($loc !== null) {
            $section = self::pageCandidate($target, $loc);
            return array('section' => $section, 'reason' => self::pageBlockedReason($target, $shooter, $section, $occ), 'certain' => true);
        }

        //a tie: getShipHittingSide's sections (the arcs that contain the compass heading, the target's facing added - not mirrored when
        //rolled, as the page asks it), sorted as the page's Array.sort does (as strings). The heading ROUNDED: mathlib.isInArc rounds it
        //(the server's does not - a bearing a hair either side of an arc's edge reads differently)
        $heading = round(mathlib::getCompassHeadingOfShip($target, $shooter));
        $facing = $target->getFacingAngle();
        $candidates = array();
        foreach (self::outerSections($target) as $arc) {
            if (mathlib::isInArc($heading, mathlib::addToDirection($arc['min'], $facing), mathlib::addToDirection($arc['max'], $facing))) $candidates[] = $arc['loc'];
        }
        sort($candidates, SORT_STRING);
        if (count($candidates) === 0) $candidates = array(0);
        $seen = array();
        $last = null;
        foreach ($candidates as $candidate) {
            $section = self::pageCandidate($target, $candidate);
            if (isset($seen[$section])) continue;
            $seen[$section] = true;
            $reason = self::pageBlockedReason($target, $shooter, $section, $occ);
            if ($reason === null) return $unknown;
            $last = $reason;
        }
        return array('section' => null, 'reason' => $last, 'certain' => false);
    }

    //weaponManager.resolveAttachCandidate: the raw location, Primary (0) when it has no Structure of its own or that one is destroyed
    private static function pageCandidate(BaseShip $target, int $loc): int
    {
        $loc = (int)$loc;
        if ($loc === 0) return 0;
        //the page's getStructureSystem has no Primary fallback (the server's hands back the Primary Structure under the asked number):
        //a section with no Structure of its own - an MCV's, an LCV's - is Primary on the page
        $structure = $target->getStructureSystem($loc);
        if (!$structure || (int)$structure->location !== $loc) return 0;
        if ($structure->isDestroyed()) return 0;
        return $loc;
    }

    //weaponManager.getSectionOccupancy (hasAttached only - the page never sees this turn's declarations)
    private static function pageOccupancy(BaseShip $target, TacGamedata $g, ?int $skipId): array
    {
        $occ = array('sections' => array(), 'podTotal' => 0, 'clawTotal' => 0, 'unitTotal' => 0, 'clawSections' => array());
        if (empty($target->hasAttached)) return $occ;
        foreach ($target->hasAttached as $id => $location) {
            if ($id == $skipId) continue;
            $unit = $g->getShipById($id);
            if (!$unit || $unit->isDestroyed()) continue;
            $section = Marines::resolveAttachSection($target, $location);
            if (!isset($occ['sections'][$section])) $occ['sections'][$section] = array('pods' => 0, 'claws' => 0, 'units' => 0);
            $occ['unitTotal']++;
            $occ['sections'][$section]['units']++;
            if ($unit instanceof FighterFlight) {
                $pods = Marines::getAttachFootprint($unit);
                $occ['sections'][$section]['pods'] += $pods;
                $occ['podTotal'] += $pods;
            } else {
                $occ['sections'][$section]['claws']++;
                $occ['clawTotal']++;
                $occ['clawSections'][] = $section;
            }
        }
        return $occ;
    }

    //weaponManager.getAttachBlockedReason for one section
    private static function pageBlockedReason(BaseShip $target, BaseShip $shooter, int $section, array $occ): ?string
    {
        $here = isset($occ['sections'][$section]) ? $occ['sections'][$section] : array('pods' => 0, 'claws' => 0, 'units' => 0);
        $isClaw = !($shooter instanceof FighterFlight);

        if ($target->hangarRequired === 'LCVs' || !empty($target->osat)) {
            return $occ['unitTotal'] >= 1 ? 'This unit can only support a single attached craft.' : null;
        }
        if ($here['claws'] >= 1) return 'A Grappling Claw already holds this section.';

        if ($isClaw) {
            if (empty($target->base) && empty($target->Enormous)) {
                if ((int)$target->shipSizeClass <= 2) {
                    if ($occ['clawTotal'] >= 1) return 'Only one vessel may grapple a medium ship or HCV.';
                } else {
                    if ($occ['clawTotal'] >= 2) return 'A capital ship can be grappled by two vessels only.';
                    if ($occ['clawTotal'] === 1 && !Marines::isOppositeSection($occ['clawSections'][0], $section)) return 'Grappling vessels must attach to opposite ends.';
                }
            }
            return null;
        }

        $footprint = Marines::getAttachFootprint($shooter);
        $cap = ($section === 0) ? self::pagePrimaryPodCap($target) : 2;
        if ($here['pods'] + $footprint > $cap) {
            return ($cap === 0) ? 'Breaching Pods can only reach the Primary section through a destroyed structure section.' : 'No room for more Breaching Pods on this section.';
        }
        if ($occ['podTotal'] + $footprint > Marines::getHullPodCap($target)) return 'This ship cannot support any more Breaching Pods.';
        return null;
    }

    //weaponManager.getPrimaryPodCap: two per breached exterior section (the client's destroyed flag), two on a hull with none
    private static function pagePrimaryPodCap(BaseShip $target): int
    {
        $exterior = 0;
        $breached = 0;
        foreach ($target->systems as $system) {
            if (!($system instanceof Structure) || (int)$system->location === 0) continue;
            $exterior++;
            if ($system->isDestroyed()) $breached++;
        }
        return $exterior === 0 ? 2 : 2 * $breached;
    }

    /* weaponManager.calculateBoardingAction: the page's attach chance, 0-100 (the order's 'chance'; a click below 1 makes no order).
       Not the server's to-hit (Marines / GrapplingClaw::calculateHitBase) - the page's is what a player sees and what decides the click. */
    public static function chance(BaseShip $shooter, BaseShip $target, Weapon $weapon, TacGamedata $g): int
    {
        if (!self::boardable($target)) return 0;
        $attach = self::pageAttach($target, $shooter, $g);
        if (isset($target->hasAttached[$shooter->id])) return 100;
        if (Movement::getJinking($shooter, $g->turn) > 0) return 0;
        if ($attach['reason'] !== null) return 0;

        $sum = 20 + (int)self::fireControl($target, $weapon);
        $targetSpeed = abs((int)$target->getSpeed());
        $ownSpeed = abs((int)$shooter->getSpeed());
        $difference = abs($targetSpeed - $ownSpeed);
        if ($shooter instanceof FighterFlight) {
            if ($difference > $shooter->freethrust) return 0;
            if ($targetSpeed > $ownSpeed) $sum -= 2 * $difference;
        } else {
            if ($target->iniative > $shooter->iniative) return 0;
            if ($difference > 0) {
                $sum -= $difference;
                if (!empty($target->Enormous)) $sum += 2;
            }
        }
        return (int)round($sum * 5);
    }

    //weaponManager.getFireControl (a null fire control counts 0, as JavaScript adds it)
    private static function fireControl(BaseShip $target, Weapon $weapon): int
    {
        $fc = $weapon->fireControl;
        if ((int)$target->shipSizeClass > 1) return isset($fc[2]) ? $fc[2] : 0;
        if ((int)$target->shipSizeClass >= 0 || !empty($target->mine)) return isset($fc[1]) ? $fc[1] : 0;
        return isset($fc[0]) ? $fc[0] : 0;
    }

    /* weaponManager.canCalledshot for a boarding weapon (Sabotage, mode 2): the system targetable; a boarder attached to a ship calls only
       systems of the section it holds (its location's call flag) or primary-targetable ones; any other calls through the section arc that
       faces it (the compass heading, rolled arcs mirrored) or, for a Primary / MCV system, the system's own arc. Plus what the click needs:
       a system still standing, never a subsystem (the page calls one through its parent; the bot never names one). */
    public static function callable(BaseShip $target, ?ShipSystem $system, BaseShip $shooter): bool
    {
        if (!$shooter || !($system instanceof ShipSystem) || $system->isDestroyed()) return false;
        if (isset($system->parentId) && (int)$system->parentId > 0) return false;
        if ($system->isTargetable != true) return false;
        $sysLoc = (isset($system->structureHomeLocation) && $system->structureHomeLocation !== null && !is_array($system->structureHomeLocation))
            ? (int)$system->structureHomeLocation : (int)$system->location;
        if ($target instanceof FighterFlight) return true;
        $outer = self::outerSections($target);

        if (!empty($shooter->attached)) {
            $keys = array_keys($shooter->attached);
            $held = (int)$shooter->attached[$keys[0]];
            if ($held !== 0) {
                if ($sysLoc === $held) {
                    foreach ($outer as $arc) if ($arc['loc'] === $held && $arc['call'] === true) return true;
                }
                if ((int)$system->location === 0 && $system->isPrimaryTargetable) return true;
                return false;
            }
        }

        $heading = round(mathlib::getCompassHeadingOfShip($target, $shooter)); //rounded, as the page's isInArc rounds it
        $facing = $target->getFacingAngle();
        $rolled = Movement::isRolled($target);
        $eligible = false;
        foreach ($outer as $arc) {
            if ($sysLoc != $arc['loc']) continue;
            if ($rolled) {
                $to = mathlib::addToDirection($arc['min'], $arc['min'] * -2);
                $from = mathlib::addToDirection($arc['max'], $arc['max'] * -2);
            } else {
                $from = $arc['min'];
                $to = $arc['max'];
            }
            if (mathlib::isInArc($heading, mathlib::addToDirection($from, $facing), mathlib::addToDirection($to, $facing)) && $arc['call'] === true) return true;
            $eligible = $arc['call'];
        }
        if ($sysLoc > 0 && $eligible === true) return false;
        if ($system->isPrimaryTargetable != true) return false;
        return mathlib::isInArc($heading, mathlib::addToDirection($system->startArc, $facing), mathlib::addToDirection($system->endArc, $facing));
    }

    // ------------------------------------------------------------------ the odds

    //the defenders a capture party must beat (BaseShip::howManyMarines) - asked of the bot's masked view of the unit
    public static function defenders(BaseShip $target): int
    {
        return (int)$target->howManyMarines();
    }

    //array(delivered, back in the pod, lost) for one contingent: d10 + $mod, floored at 0: <= 5 / 6-8 / 9+
    public static function deliveryOdds(int|float $mod): array
    {
        $odds = array(0.0, 0.0, 0.0);
        for ($roll = 1; $roll <= 10; $roll++) {
            $v = max(0, $roll + (int)$mod);
            $odds[$v <= 5 ? 0 : ($v <= 8 ? 1 : 2)] += 0.1;
        }
        return $odds;
    }

    private static function enhancement(BaseShip $unit, string $id): int
    {
        $count = 0;
        if (empty($unit->enhancementOptions)) return 0;
        foreach ($unit->enhancementOptions as $enhancement) {
            if (isset($enhancement[0]) && $enhancement[0] === $id && isset($enhancement[2])) $count += (int)$enhancement[2];
        }
        return $count;
    }

    //the target's defending crew, as every boarding roll counts it: Elite Crew and Markab Fervor +, Poor Crew -, an Expert Security Officer
    private static function crewMod(BaseShip $target): int|float
    {
        return self::enhancement($target, 'ELITE_CREW') - self::enhancement($target, 'POOR_CREW') + self::enhancement($target, 'MARK_FERV')
            + Officers::boardingShift($target);
    }

    /* The delivery roll's modifier (Marines / GrapplingClaw::getDeliveryRollMod) for a delivery to raw location $location: elite marines -1,
       a Narn / Gaim / Sshel'ath target +1 (pods), a Llort / Sshel'ath pod -1, a Yolu pod -2, Primary (not an OSAT) -1, the target's crew; and
       with $g, the pod's officers (read only - never a call that spends). */
    public static function deliveryMod(BaseShip $shooter, Weapon $weapon, BaseShip $target, int $location, ?TacGamedata $g = null): int|float
    {
        $mod = 0;
        if ($weapon instanceof Marines) {
            $elite = $weapon->eliteMarines || ($g !== null && TacGamedata::$officersPresent && Officers::eliteMarines($shooter, $weapon, $g->turn));
            if ($elite) $mod -= 1;
            if (in_array($target->faction, array('Narn Regime', 'Gaim Intelligence', "Escalation Wars Sshel'ath Alliance"), true)) $mod += 1;
            if ($shooter->faction === 'Llort') $mod -= 1;
            if ($shooter->faction === "Escalation Wars Sshel'ath Alliance") $mod -= 1;
            if ($shooter->faction === 'Yolu Confederation') $mod -= 2;
        } else if ($weapon->eliteMarines) {
            $mod -= 1;
        }
        if ((int)$location === 0 && !($target instanceof OSAT)) $mod -= 1;
        $mod += self::crewMod($target);
        if ($weapon instanceof Marines && $g !== null && TacGamedata::$officersPresent) $mod += Officers::troopDeliveryMod($shooter, $weapon, $g);
        return $mod;
    }

    //a capture party's attack roll modifier (ShipSystem::getMarineRollMod, Capture: no turns-aboard increase)
    public static function attackMod(BaseShip $target, bool $elite): int|float
    {
        $mod = $elite ? -1 : 0;
        if (in_array($target->faction, array('Narn Regime', 'Gaim Intelligence'), true)) $mod += 1;
        return $mod + self::crewMod($target);
    }

    //a defender's roll modifier (doCaptureMission: lower is better for them)
    public static function defendMod(BaseShip $target): int|float
    {
        $mod = in_array($target->faction, array('Narn Regime', 'Gaim Intelligence'), true) ? -1 : 0;
        return $mod - self::crewMod($target);
    }

    //a Sabotage party's roll modifier on its first turn aboard (getMarineRollMod without the +1 every two turns, which sabotageKill adds)
    public static function sabotageMod(BaseShip $target, bool $elite): int|float
    {
        return self::attackMod($target, $elite);
    }

    //P(d10 + $mod <= 5)
    private static function hit(int|float $mod): int|float
    {
        return max(0, min(10, 5 - (int)$mod)) / 10;
    }

    private static $memo = array();

    /* P(the target is captured within $turns turns, this one included): $pending contingents still to deliver, up to $perTurn of them
       trying each turn (delivered ones fight from the NEXT turn's fight - their critical starts a turn later), $aboard parties fighting
       already, $defenders. Each turn: the deliveries, then the fight - every party d10+$attackMod <= 5 kills a defender, every defender
       d10+$defendMod <= 5 kills a party, at once, hits capped at the other side - captured when no defender is left with a party aboard. */
    public static function captureChance(int $pending, int $perTurn, int $aboard, int $defenders, int|float $deliverMod, int|float $attackMod, int|float $defendMod, $turns = null): int|float
    {
        $turns = ($turns === null) ? AIConfig::BOARD_HORIZON_TURNS : (int)$turns;
        $ctx = 'c|' . (int)$perTurn . '|' . (int)$deliverMod . '|' . (int)$attackMod . '|' . (int)$defendMod . '|' . $turns;
        if (!isset(self::$memo[$ctx])) self::$memo[$ctx] = array();
        return self::captureStep($ctx, 0, max(0, (int)$pending), max(0, (int)$perTurn), max(0, (int)$aboard), max(0, (int)$defenders),
            self::deliveryOdds($deliverMod), self::hit($attackMod), self::hit($defendMod), $turns);
    }

    private static function captureStep(string $ctx, int $t, int $pending, int $perTurn, int $aboard, int $defenders, array $odds, int|float $pa, int|float $pd, ?int $turns): int|float
    {
        if ($t >= $turns) return 0.0;
        if ($pending <= 0 && $aboard <= 0) return 0.0;
        $key = $t . ':' . $pending . ':' . $aboard . ':' . $defenders;
        if (isset(self::$memo[$ctx][$key])) return self::$memo[$ctx][$key];

        $tries = min($perTurn, $pending);
        $deliveries = self::deliveries($tries, $odds);
        $fights = ($aboard > 0) ? self::fights($aboard, $defenders, $pa, $pd) : array(array(0, 0, 1.0));

        $sum = 0.0;
        foreach ($fights as $fight) {
            list($attackerHits, $defenderHits, $pf) = $fight;
            if ($pf <= 0) continue;
            $leftD = $defenders - $attackerHits;
            $leftA = $aboard - $defenderHits;
            if ($aboard > 0 && $leftD <= 0) { $sum += $pf; continue; }
            foreach ($deliveries as $delivery) {
                list($in, $back, $pdel) = $delivery;
                if ($pdel <= 0) continue;
                $sum += $pf * $pdel * self::captureStep($ctx, $t + 1, $pending - $tries + $back, $perTurn, $leftA + $in, $leftD, $odds, $pa, $pd, $turns);
            }
        }
        self::$memo[$ctx][$key] = $sum;
        return $sum;
    }

    //the outcomes of $tries delivery rolls, as array(delivered, back, probability)
    private static function deliveries(int $tries, array $odds): array
    {
        $out = array();
        for ($in = 0; $in <= $tries; $in++) {
            for ($back = 0; $back + $in <= $tries; $back++) {
                $lost = $tries - $in - $back;
                $ways = self::choose($tries, $in) * self::choose($tries - $in, $back);
                $out[] = array($in, $back, $ways * pow($odds[0], $in) * pow($odds[1], $back) * pow($odds[2], $lost));
            }
        }
        return $out;
    }

    //one fight's outcomes, as array(defenders killed, parties killed, probability) - each side's hits capped at the other's number
    private static function fights(int $attackers, int $defenders, int|float $pa, int|float $pd): array
    {
        $byKey = array();
        $a = self::binomial($attackers, $pa);
        $d = self::binomial($defenders, $pd);
        foreach ($a as $ha => $p1) {
            foreach ($d as $hd => $p2) {
                $k = min($ha, $defenders) . ':' . min($hd, $attackers);
                $byKey[$k] = (isset($byKey[$k]) ? $byKey[$k] : 0.0) + $p1 * $p2;
            }
        }
        $out = array();
        foreach ($byKey as $k => $p) {
            list($x, $y) = explode(':', $k);
            $out[] = array((int)$x, (int)$y, $p);
        }
        return $out;
    }

    private static function binomial(int $n, int|float $p): array
    {
        $out = array();
        for ($k = 0; $k <= $n; $k++) $out[$k] = self::choose($n, $k) * pow($p, $k) * pow(1 - $p, $n - $k);
        return $out;
    }

    private static function choose(int $n, int $k): int|float
    {
        if ($k < 0 || $k > $n) return 0;
        $r = 1.0;
        for ($i = 1; $i <= $k; $i++) $r = $r * ($n - $k + $i) / $i;
        return $r;
    }

    /* P(one Sabotage contingent destroys a system of $health boxes within $turns turns, this one included): it delivers (d10+$deliverMod,
       retried while it comes back to its pod), then from the next turn each turn d10 + $mod + floor(turns aboard / 2): <= 1 3d6+2 and it
       goes on, <= 3 d6+2 and on, <= 5 d6+2 and it is eliminated, 6-8 nothing, 9+ eliminated. (Design 6.1 words it as expected damage; a
       system works until it is destroyed, so the bot prices the chance it is - plans/M1_M14_BOARDING_IMPL.md Task 1.) */
    public static function sabotageKill(int|float $health, int|float $deliverMod, int|float $mod, $turns = null): int|float
    {
        $turns = ($turns === null) ? AIConfig::BOARD_HORIZON_TURNS : (int)$turns;
        $health = max(1, (int)$health);
        $ctx = 's|' . $health . '|' . (int)$deliverMod . '|' . (int)$mod . '|' . $turns;
        if (!isset(self::$memo[$ctx])) self::$memo[$ctx] = array();
        return self::sabotageStep($ctx, 0, -1, 0, $health, self::deliveryOdds($deliverMod), (int)$mod, $turns);
    }

    private static function sabotageStep(string $ctx, int $t, int $aboard, int $damage, int|float $health, array $odds, int $mod, ?int $turns): int|float
    {
        if ($t >= $turns) return 0.0;
        $key = $t . ':' . $aboard . ':' . $damage;
        if (isset(self::$memo[$ctx][$key])) return self::$memo[$ctx][$key];

        if ($aboard < 0) {
            $p = $odds[0] * self::sabotageStep($ctx, $t + 1, 0, 0, $health, $odds, $mod, $turns)
                + $odds[1] * self::sabotageStep($ctx, $t + 1, -1, 0, $health, $odds, $mod, $turns);
            self::$memo[$ctx][$key] = $p;
            return $p;
        }

        $roll = $mod + (int)floor($aboard / 2);
        $p = 0.0;
        for ($d10 = 1; $d10 <= 10; $d10++) {
            $v = max(0, $d10 + $roll);
            if ($v <= 1) $p += 0.1 * self::sabotageDamage($ctx, $t, $aboard, $damage, $health, $odds, $mod, $turns, self::threeD6(), true);
            else if ($v <= 3) $p += 0.1 * self::sabotageDamage($ctx, $t, $aboard, $damage, $health, $odds, $mod, $turns, self::oneD6(), true);
            else if ($v <= 5) $p += 0.1 * self::sabotageDamage($ctx, $t, $aboard, $damage, $health, $odds, $mod, $turns, self::oneD6(), false);
            else if ($v <= 8) $p += 0.1 * self::sabotageStep($ctx, $t + 1, $aboard + 1, $damage, $health, $odds, $mod, $turns);
        }
        self::$memo[$ctx][$key] = $p;
        return $p;
    }

    private static function sabotageDamage(string $ctx, int $t, int $aboard, int $damage, int|float $health, array $odds, int $mod, ?int $turns, array $dist, bool $goesOn): int|float
    {
        $p = 0.0;
        foreach ($dist as $amount => $chance) {
            $now = $damage + $amount;
            if ($now >= $health) $p += $chance;
            else if ($goesOn) $p += $chance * self::sabotageStep($ctx, $t + 1, $aboard + 1, $now, $health, $odds, $mod, $turns);
        }
        return $p;
    }

    private static function oneD6(): array
    {
        $out = array();
        for ($i = 1; $i <= 6; $i++) $out[$i + 2] = 1 / 6;
        return $out;
    }

    private static function threeD6(): array
    {
        static $out = null;
        if ($out !== null) return $out;
        $out = array();
        for ($a = 1; $a <= 6; $a++) for ($b = 1; $b <= 6; $b++) for ($c = 1; $c <= 6; $c++) {
            $k = $a + $b + $c + 2;
            $out[$k] = (isset($out[$k]) ? $out[$k] : 0.0) + 1 / 216;
        }
        return $out;
    }
}

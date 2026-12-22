<?php
/**
 * CPU opponent - AUTO-COMPOSE: a fleet for a CPU slot its creator left empty (TACTICAL_AI_PLAN.md section 8.2, stage T8).
 *
 * The user's ruling of 2026-11-12: an empty CPU slot is auto-composed, and the fleet must pass the Fleet Checker. The checker is
 * client-side (gamelobby.js checkChoices, ~1,300 lines). The user's ruling of 2026-11-22: no PHP port of it now - the composer is
 * built TO the checker's rules (problems() holds the ones a plain fleet of the ready factions can break) and PROVEN against the real
 * checker by tests/ai/fleetCheckOracle.js, which runs checkChoices under node on every fleet tests/ai/fleetComposerHarness.php
 * composes across the factions, point values and in-service dates. The full port waits for the campaign (stage T10), which will
 * have to check fleets it did not build.
 *
 * WHAT IT BUYS: from the faction's own catalogue - static/json/<faction>.json, the file the lobby's Store and checker read - plain
 * combat units only: common, uncommon and rare (no unique or special variant - the checker cautions on both; rare since 2026-12-05,
 * the user: rare variants "are often important ships in a Faction's roster"), official, in service by the game's date, no base /
 * OSAT / mine, nothing out of tier, no craft that needs any hangar but a fighter's or a Hunter-Killer's (stage T9, M2), no hull whose
 * hangars carry a minimum the composer does not fill (Fighter Squadrons, Mapmaker Probes), nothing a CPU player cannot fly
 * (AIConfig::cpuUnitBlock). Fighters in full flights of six. No enhancements, refits or officers (plan 8.2: "auto-composed fleets are
 * plain") - but a missile-armed flight carries a HALF LOAD of its Basic missiles (stage T9, M12 - the user, 2026-11-24; ordnanceOf),
 * bought as the lobby buys them: Ammo & Ordnance, which the checker never counts as an enhancement.
 *
 * HOW: capital ships first (the checker wants one per 5,000 points from 3,000) with a jump engine among them, then ships towards a
 * share of the points drawn from the seed, then fighters until every carrier's hangars are at least half full (a carrier the points
 * cannot fill goes, and the fill is tried again), then Hunter-Killers until the carriers' HK space is at least half full where the
 * points allow (stage T9, M2 - the user, 2026-11-24: "fill HK space"), then whatever still fits, the dearest first. Every pick keeps the per-hull,
 * rarity and deployment-bracket limits. Each attempt is checked (problems()); the seed varies the picks; of the clean attempts the
 * one spending most is kept, and it stops at the first within 2% of the points (plan 8.2).
 * Deterministic for a seed: a generator of its own, so mt_rand's global state is left alone.
 */
class FleetComposer
{
    const TRIES = 24;
    const FLIGHT_SIZE = 6;
    //Hangar categories the checker holds to a MINIMUM (gamelobby.js: 'Fighter Squadrons', and noHangarMaxCraftTypes) - a hull
    //declaring one would need craft the composer does not buy, so it is not bought.
    const MINIMUM_CATEGORIES = array('Fighter Squadrons', 'Mapmaker Probes');
    /* Stage T9, M2 (the user, 2026-11-24: auto-compose should "fill HK space"): the Hunter-Killer category. The checker allows a fleet
       "up to" its carriers' declared Hunter-Killers (a custom category - no minimum, never counted as fighters); the composer buys HK
       flights until that space is at least half full where the points allow it (fillHunterKillers), and never past it. */
    const HK_CATEGORY = 'Hunter-Killers';
    /* What a fleet with no points limit is composed to, a press at a time (the user, 2026-12-12): an Unlimited Points CPU slot's
       auto-compose, and each press of the lobby's Pick Random Fleet button in an Unlimited Points slot (budget()). */
    const UNLIMITED_POINTS = 3500;

    private static $catalogues = array(); //"faction|isd|cpu" => the catalogue as candidates (a static file is megabytes of JSON)

    /* A faction for a CPU slot nobody chose one for: one of AIConfig::READY_FACTIONS, drawn from $seed. */
    public static function factionFor($seed)
    {
        //never a faction FleetComposer does not compose (plan 10.17) - listed at the end of READY_FACTIONS, so every seed draws as before
        $factions = array_values(array_diff(AIConfig::READY_FACTIONS, AIConfig::NEVER_COMPOSED_FACTIONS));
        $rng = self::rng((int)$seed * 31 + 7);
        return $factions[$rng(count($factions))];
    }

    /* The fleet for $faction within $points, in service by $isd (a year; null, 0 or '' for no cutoff), drawn from $seed:
         'faction', 'points' (spent on the units returned, missiles included), 'problems' (what the checker would refuse in the WHOLE
         fleet, fixed units included - EMPTY when it is clean),
         'units': list of array('phpclass', 'name', 'flightSize' (null for a ship), 'pointCost' (the catalogue's, a flight's for six),
                  'ordnance' (stage T9, M12: the missiles a flight buys - ordnanceOf - or null)).
       $options (Pick Random Fleet - plans/RANDOM_FLEET_DESIGN.md, the user 2026-12-12):
         'fixed'  units the player has already bought (fixedUnits()): part of the fleet for every rule and in $points, never dropped
                  or traded, never returned. A rule they already break is left as it is - nothing is added that makes it worse
                  (baseline()). None by default: the AI's fleet, exactly as before.
         'cpu'    true (default): leave out what a CPU player cannot field (AIConfig::cpuUnitBlock); false for a human player's slot.
       Throws when the faction has no catalogue, or is one FleetComposer never composes (AIConfig::NEVER_COMPOSED_FACTIONS, plan 10.17). */
    public static function compose(string $faction, int $points, $isd = null, int $seed = 1, array $options = array()): ?array
    {
        if (in_array($faction, AIConfig::NEVER_COMPOSED_FACTIONS, true))
            throw new Exception($faction . ' fleets are never auto-composed - buy this fleet by hand.');
        $points = max(0, (int)$points);
        $isd = ($isd === null || $isd === '' || (int)$isd <= 0) ? null : (int)$isd;
        $fixed = array_values(isset($options['fixed']) && is_array($options['fixed']) ? $options['fixed'] : array());
        $cpu = !array_key_exists('cpu', $options) || (bool)$options['cpu'];
        $catalogue = self::catalogue($faction, $isd, $cpu);
        $baseline = self::baseline($fixed, $points);

        $best = null;
        for ($try = 0; $try < self::TRIES; $try++) {
            $rng = self::rng((int)$seed * 7919 + $try * 104729 + 17);
            $units = self::attempt($catalogue, $points, $rng, $fixed, $baseline);
            $problems = self::problems($units, $points);
            if (count($problems) == 0) $units = self::polish($catalogue, $units, $points, $baseline);
            $spent = self::spent($units);
            /* (stage T9, M2) among attempts with as few problems, one that fills half the Hunter-Killer space beats one that does not -
               an attempt that spent its points on ships first must not win on points alone (the first sweep: 28 of 96 clean Orieni
               fleets left their HK space under half) */
            $short = self::hkShort($units);
            if ($best === null || count($problems) < count($best['problems'])
                || (count($problems) == count($best['problems']) && !$short && $best['hkShort'])
                || (count($problems) == count($best['problems']) && $short == $best['hkShort'] && $spent > $best['points'])) {
                $best = array('faction' => $faction, 'points' => $spent, 'units' => $units, 'problems' => $problems, 'hkShort' => $short);
            }
            if (count($problems) == 0 && !$short && $spent >= 0.98 * $points) break;
        }
        unset($best['hkShort']);

        $added = array_values(array_filter($best['units'], function ($u) { return empty($u['fixed']); }));
        $best['points'] = self::spent($added);
        $named = array();
        $counts = array();
        foreach ($added as $unit) {
            $counts[$unit['class']] = isset($counts[$unit['class']]) ? $counts[$unit['class']] + 1 : 1;
            $named[] = array('phpclass' => $unit['phpclass'], 'name' => $unit['class'] . ' ' . $counts[$unit['class']],
                'flightSize' => $unit['flight'] ? self::FLIGHT_SIZE : null, 'pointCost' => $unit['cost'], 'ordnance' => $unit['ordnance'] ?? null);
        }
        $best['units'] = $named;
        return $best;
    }

    // ------------------------------------------------------------------ one attempt

    //$fixed: the units already bought (compose's 'fixed') - the attempt starts from them and never takes one away.
    private static function attempt(array $catalogue, int $points, callable $rng, array $fixed, array $baseline): array
    {
        $ships = $catalogue['ships'];
        $flights = $catalogue['flights'];
        $hks = $catalogue['hks'];
        $units = $fixed;
        if (count($ships) == 0) return $units;

        //1. the capital ships the checker wants (one per 5,000 points from 3,000), a jump engine among them; a jump engine whatever
        //   the fleet's size
        $capitals = array_values(array_filter($ships, function ($s) { return $s['size'] >= 3; }));
        $jumpers = array_values(array_filter($ships, function ($s) { return $s['jump']; }));
        for ($i = self::capitalsNeeded($points) - self::capitals($units); $i > 0; $i--) {
            $pool = self::hasJump($units) ? $capitals : array_values(array_filter($capitals, function ($s) { return $s['jump']; }));
            $pick = self::pick($pool, $units, $points, $points - self::spent($units), $rng, $baseline);
            if ($pick === null) break; //problems() will say so
            $units[] = $pick;
        }
        if (!self::hasJump($units)) {
            $pick = self::pick($jumpers, $units, $points, $points - self::spent($units), $rng, $baseline);
            if ($pick !== null) $units[] = $pick;
        }

        //2. ships towards a share of the points - the rest is for fighters and the top-up
        $share = 0.55 + 0.25 * ($rng(1000) / 1000);
        for ($guard = 0; $guard < 80 && self::spent($units) < $share * $points; $guard++) {
            $budget = min($points - self::spent($units), $share * $points - self::spent($units) + 200);
            $pick = self::pick($ships, $units, $points, $budget, $rng, $baseline);
            if ($pick === null) break;
            $units[] = $pick;
        }

        //3. fighters until every hangar is at least half full; a carrier the points cannot fill goes (the last one bought that the
        //   capital-ship and jump-engine rules can spare - never a fixed one), with the fighters bought for it, and the fill is tried
        //   again
        for ($guard = 0; $guard < 12; $guard++) {
            if (self::fillHangars($units, $flights, $points, $rng, $baseline)) break;
            $units = array_values(array_filter($units, function ($u) { return !$u['flight'] || !empty($u['fixed']); }));
            $drop = null;
            foreach ($units as $index => $unit) {
                if ($unit['hangar']['total'] == 0 || !empty($unit['fixed'])) continue;
                $without = $units;
                array_splice($without, $index, 1);
                if (self::hasJump($without) && self::capitals($without) >= self::capitalsNeeded($points)) $drop = $index;
            }
            if ($drop === null) break; //problems() will say so, and the next try draws other carriers
            array_splice($units, $drop, 1);
        }

        //3b. (stage T9, M2) Hunter-Killers until the carriers' HK space is at least half full - as far as the points go
        self::fillHunterKillers($units, $hks, $points, $rng, $baseline);

        //4. whatever still fits, one of the three dearest each time: a ship (a carrier only while the fighters still fill half of
        //   the hangars it adds) or a flight the hangars have room for
        for ($guard = 0; $guard < 80; $guard++) {
            $left = $points - self::spent($units);
            $options = array();
            foreach (array_merge($ships, $flights, $hks) as $candidate) {
                if (self::price($candidate) > $left || !self::allowed($units, $candidate, $points, $baseline)) continue;
                $with = $units;
                $with[] = $candidate;
                $after = self::hangars($with);
                if (!self::within(self::hangarProblems($after), $baseline['hangars']) || self::hkUncontrolled($after, $baseline['hkExcess'])) continue;
                $options[] = $candidate;
            }
            if (count($options) == 0) break;
            usort($options, function ($a, $b) { return self::price($b) <=> self::price($a); });
            $units[] = self::draw(array_slice($options, 0, 3), $rng);
        }
        return $units;
    }

    //A clean fleet short of 98% of the points: one unit at a time (never a fixed one) traded for a dearer one of the catalogue that
    //the points pay for and that leaves the fleet clean - the trade spending most each round, a few rounds at most.
    private static function polish(array $catalogue, array $units, int $points, array $baseline): array
    {
        $all = array_merge($catalogue['ships'], $catalogue['flights'], $catalogue['hks']);
        for ($round = 0; $round < 6 && self::spent($units) < 0.98 * $points; $round++) {
            $left = $points - self::spent($units);
            $best = null;
            $bestGain = 0;
            $hkFilled = !self::hkShort($units);
            foreach ($units as $index => $unit) {
                if (!empty($unit['fixed'])) continue;
                foreach ($all as $candidate) {
                    $gain = self::price($candidate) - self::price($unit);
                    if ($gain <= $bestGain || $gain > $left) continue;
                    $traded = $units;
                    $traded[$index] = $candidate;
                    if (count(self::problems($traded, $points)) > 0) continue;
                    if ($hkFilled && self::hkShort($traded)) continue; //(stage T9, M2) no trade empties the HK space it filled
                    if (self::hkUncontrolled(self::hangars($traded), $baseline['hkExcess'])) continue; //(2026-11-26) nor leaves a flight no node controls
                    $best = $traded;
                    $bestGain = $gain;
                }
            }
            if ($best === null) break;
            $units = array_values($best);
        }
        return $units;
    }

    //One candidate from $pool costing no more than $budget and breaking no limit, drawn from the seed (draw()).
    private static function pick(array $pool, array $units, int $points, int|float $budget, callable $rng, array $baseline): ?array
    {
        $fits = array();
        foreach ($pool as $candidate) {
            if (self::price($candidate) > $budget || !self::allowed($units, $candidate, $points, $baseline)) continue;
            $fits[] = $candidate;
        }
        return (count($fits) == 0) ? null : self::draw($fits, $rng);
    }

    /* One of $options (not empty) drawn from the seed: a common one twice as likely as an uncommon, an uncommon twice as likely as a
       rare (2026-12-05) - every draw, so a cheap rare flight does not take the fleet's rare allowance in the hangar fill every other
       pick (Centauri: Razarik beside Razik, 220 of 261 rare picks before the fill weighed them). */
    private static function draw(array $options, callable $rng): array
    {
        $weights = array('C' => 4, 'U' => 2, 'R' => 1);
        $total = 0;
        foreach ($options as $option) $total += $weights[$option['rarity']];
        $at = $rng($total);
        foreach ($options as $option) {
            $at -= $weights[$option['rarity']];
            if ($at < 0) return $option;
        }
        return end($options);
    }

    //Flights until the hangars are half full: true once they are (or there are none), false when nothing more fits first.
    private static function fillHangars(array &$units, array $flights, int $points, callable $rng, array $baseline): bool
    {
        for ($guard = 0; $guard < 40; $guard++) {
            $h = self::hangars($units);
            if ($h['present'] >= (int)ceil($h['available'] / 2)) return true;
            $left = $points - self::spent($units);
            $options = array();
            foreach ($flights as $flight) {
                if (self::price($flight) > $left || !self::allowed($units, $flight, $points, $baseline)) continue;
                $with = $units;
                $with[] = $flight;
                $after = self::hangars($with);
                if ($after['present'] > $after['available'] || !self::rowsOk($after)) continue;
                $options[] = $flight;
            }
            if (count($options) == 0) return false;
            usort($options, function ($a, $b) { return self::price($a) <=> self::price($b); });
            $units[] = self::draw(array_slice($options, 0, 2), $rng);
        }
        return false;
    }

    /* Stage T9, M2: Hunter-Killer flights (the cheapest two, one drawn from the seed) until the carriers' HK space is at least half
       full, never past it, while the points allow; best effort - the checker asks for no minimum. */
    private static function fillHunterKillers(array &$units, array $hks, int $points, callable $rng, array $baseline): void
    {
        for ($guard = 0; $guard < 40 && self::hkShort($units); $guard++) {
            $left = $points - self::spent($units);
            $options = array();
            foreach ($hks as $hk) {
                if (self::price($hk) > $left || !self::allowed($units, $hk, $points, $baseline)) continue;
                $with = $units;
                $with[] = $hk;
                $after = self::hangars($with);
                if ($after['hkCraft'] > $after['hkCapacity'] || self::hkUncontrolled($after, $baseline['hkExcess'])) continue;
                $options[] = $hk;
            }
            if (count($options) == 0) return;
            usort($options, function ($a, $b) { return self::price($a) <=> self::price($b); });
            $units[] = self::draw(array_slice($options, 0, 2), $rng);
        }
    }

    //Is the fleet's Hunter-Killer space less than half full (none to fill, or no HK Control Node free to control another: no)?
    private static function hkShort(array $units): bool
    {
        $h = self::hangars($units);
        return $h['hkCapacity'] > 0 && $h['hkFlights'] < $h['hkNodes'] && $h['hkCraft'] < (int)ceil($h['hkCapacity'] / 2);
    }

    /* (2026-11-26, live game 7845: a Benevolent's HK hangar bought a Shining Light with no HK Control Node in the fleet, and the flight
       was Uncontrolled - the server's to fly and ram with - all game) More Hunter-Killer flights than the fleet's HK Control Nodes
       control? Not a checker rule (the lobby allows it); the composer's own - it never buys a flight the fleet cannot control.
       $excess: how many more flights than nodes the fixed units already have (baseline()) - left as it is, never made worse. */
    private static function hkUncontrolled(array $h, int $excess = 0): bool
    {
        return $h['hkFlights'] - $h['hkNodes'] > $excess;
    }

    //Does adding $candidate keep every bracket, per-hull and rarity limit - break none the fixed units did not already break, as they
    //broke it (a line of limitProblems names its count, so making a broken limit worse is a new line)?
    private static function allowed(array $units, array $candidate, int $points, array $baseline): bool
    {
        $units[] = $candidate;
        return self::within(self::limitProblems($units, $points), $baseline['limits']);
    }

    /* Pick Random Fleet (2026-12-12): what the fixed units (compose's 'fixed') already break, which the composer leaves as it is - every
       limit and hangar line of theirs, and their Hunter-Killer flights beyond the HK Control Nodes. With no fixed units it is empty, and
       every test that reads it is the AI's own test, unchanged. */
    private static function baseline(array $fixed, int $points): array
    {
        $h = self::hangars($fixed);
        return array('limits' => self::limitProblems($fixed, $points), 'hangars' => self::hangarProblems($h),
            'hkExcess' => max(0, $h['hkFlights'] - $h['hkNodes']));
    }

    //Is every line of $problems among $allowed (both lists of problem lines)?
    private static function within(array $problems, array $allowed): bool
    {
        foreach ($problems as $line) if (!in_array($line, $allowed, true)) return false;
        return true;
    }

    // ------------------------------------------------------------------ the checker's rules (gamelobby.js checkChoices)

    /* What gamelobby.js checkChoices would refuse in this fleet, as short lines - EMPTY when it would pass. Only the rules a fleet of
       the composer's catalogue can break (it leaves out bases, OSATs, non-combat, custom and out-of-tier units, unique / special
       variants, special craft (a carrier's special hangars are bought EMPTY - 2026-12-20), enhancements and officers - and buys every
       flight at six, so none is small).
       tests/ai/fleetCheckOracle.js holds the real checker to it. */
    public static function problems(array $units, int $points): array
    {
        $problems = self::limitProblems($units, $points);
        if (!self::hasJump($units)) $problems[] = 'no jump engine (at least one is required)';
        $needed = self::capitalsNeeded($points);
        if (self::capitals($units) < $needed) $problems[] = 'capital ships ' . self::capitals($units) . " (min. $needed)";
        foreach (self::hangarProblems(self::hangars($units)) as $problem) $problems[] = $problem;
        if (self::spent($units) > $points) $problems[] = 'over the points (' . self::spent($units) . " of $points)";
        if (count($units) == 0) $problems[] = 'no units';
        return $problems;
    }

    //The deployment brackets (10 / 33 / 50% of the points on base cost - the checker's catalogue cost, no missiles - one unit alone in a bracket may break it), the escort a
    //restricted unit needs, the per-hull limit and the uncommon and rare limits per hull and per fleet (gamelobby.js "Variant
    //restrictions": a hull's uncommon + rare within a third of it, its rare within a ninth; the fleet's uncommon within limitU - rare
    //not counted there - and its rare within half of limitU).
    private static function limitProblems(array $units, int $points): array
    {
        $problems = array();
        foreach (array(10 => 0.1, 33 => 0.33, 50 => 0.5) as $bracket => $share) {
            $sum = 0;
            $count = 0;
            foreach ($units as $unit) {
                if ($unit['limited'] != $bracket) continue;
                $sum += $unit['cost'];
                $count++;
            }
            if ($count > 1 && $sum > floor($points * $share)) $problems[] = "$bracket% units $sum points (allowed " . floor($points * $share) . ')';
        }
        foreach ($units as $unit) {
            if ($unit['limited'] == 10 && count($units) < 2) $problems[] = 'a restricted unit needs another unit present';
        }

        $perHull = max(2, (int)floor($points / 1100));
        $hulls = array();
        $totalU = 0;
        $totalR = 0;
        foreach ($units as $unit) {
            $hull = $unit['hull'];
            if (!isset($hulls[$hull])) $hulls[$hull] = array('total' => 0, 'U' => 0, 'R' => 0, 'flight' => false);
            $hulls[$hull]['total']++;
            if ($unit['flight']) $hulls[$hull]['flight'] = true; //hangarRequired: no per-hull limit
            if ($unit['rarity'] === 'U') { $hulls[$hull]['U']++; $totalU++; }
            if ($unit['rarity'] === 'R') { $hulls[$hull]['R']++; $totalR++; }
        }
        foreach ($hulls as $name => $row) {
            if (!$row['flight'] && $row['total'] > $perHull) $problems[] = "$name: $row[total] of the hull (allowed $perHull)";
            if ($row['U'] + $row['R'] > (int)ceil($row['total'] / 3)) $problems[] = "$name: " . ($row['U'] + $row['R']) . " uncommon / rare of $row[total]";
            if ($row['R'] > (int)ceil($row['total'] / 9)) $problems[] = "$name: $row[R] rare of $row[total]";
        }
        $limitU = max(2, (int)floor(($points - 1500) / 1000));
        if ($totalU > $limitU) $problems[] = "uncommon units $totalU (allowed $limitU)";
        $limitR = intdiv($limitU, 2);
        if ($totalR > $limitR) $problems[] = "rare units $totalR (allowed $limitR)";
        return $problems;
    }

    //The fleet's hangar boxes and craft by the checker's sizes ('normal' and 'heavy' hangars are heavy; an ultralight counts
    //one per craft, a half box each).
    private static function hangars(array $units): array
    {
        $capacity = array('heavy' => 0, 'medium' => 0, 'light' => 0, 'ultralight' => 0);
        $craft = array('heavy' => 0, 'medium' => 0, 'light' => 0, 'ultralight' => 0);
        $hkCapacity = 0; //(stage T9, M2) the Hunter-Killers category: its own space, never counted as fighters
        $hkCraft = 0;
        $hkFlights = 0; //(2026-11-26) Hunter-Killer flights against the HK Control Nodes' output (a flight each)
        $hkNodes = 0;
        foreach ($units as $unit) {
            $size = $unit['craft'] ?? self::FLIGHT_SIZE; //(Pick Random Fleet) a flight the player bought short counts at its own size
            if (!empty($unit['hk'])) {
                $hkCraft += $size / $unit['unitSize'];
                $hkFlights++;
                continue;
            }
            $hkNodes += $unit['hkNodes'] ?? 0;
            if ($unit['flight']) {
                //(a fixed flight of no fighter size - shuttles, breaching pods - is no fighter to the checker's four rows)
                if (isset($craft[$unit['craftSize'] ?? ''])) {
                    $craft[$unit['craftSize']] += ($unit['craftSize'] === 'ultralight') ? $size : $size / $unit['unitSize'];
                }
                continue;
            }
            foreach ($capacity as $size => $boxes) $capacity[$size] += $unit['hangar'][$size];
            $hkCapacity += isset($unit['hangar']['hk']) ? $unit['hangar']['hk'] : 0;
        }
        return array('capacity' => $capacity, 'craft' => $craft,
            'available' => $capacity['heavy'] + $capacity['medium'] + $capacity['light'] + $capacity['ultralight'] / 2,
            'present' => $craft['heavy'] + $craft['medium'] + $craft['light'] + $craft['ultralight'] / 2,
            'hkCapacity' => $hkCapacity, 'hkCraft' => $hkCraft, 'hkFlights' => $hkFlights, 'hkNodes' => $hkNodes);
    }

    private static function hangarProblems(array $h): array
    {
        $problems = array();
        $min = (int)ceil($h['available'] / 2);
        if ($h['present'] > $h['available'] || $h['present'] < $min) $problems[] = "fighters $h[present] (between $min and $h[available])";
        if (!self::rowsOk($h)) $problems[] = 'fighters of a size beyond the hangars for it';
        //(stage T9, M2) the checker's custom-category row: "allowed up to" the carriers' declared Hunter-Killers
        if ($h['hkCraft'] > $h['hkCapacity']) $problems[] = "Hunter-Killers $h[hkCraft] (allowed up to $h[hkCapacity])";
        return $problems;
    }

    //Each size of fighter within the hangars of its size and larger (the checker's four rows).
    private static function rowsOk(array $h): bool
    {
        $c = $h['capacity'];
        $f = $h['craft'];
        return $f['heavy'] <= $c['heavy']
            && $f['medium'] <= $c['heavy'] + $c['medium']
            && $f['light'] <= $c['heavy'] + $c['medium'] + $c['light']
            && $f['ultralight'] <= ($c['heavy'] + $c['medium'] + $c['light']) * 2 + $c['ultralight'];
    }

    private static function capitalsNeeded(int $points): int
    {
        return ($points >= 3000) ? (int)ceil($points / 5000) : 0;
    }

    private static function capitals(array $units): int
    {
        $count = 0;
        foreach ($units as $unit) if (!$unit['flight'] && $unit['size'] >= 3) $count++;
        return $count;
    }

    private static function hasJump(array $units): bool
    {
        foreach ($units as $unit) if ($unit['jump']) return true;
        return false;
    }

    //What a unit costs the fleet: the catalogue's price and (stage T9, M12) a flight's missiles - or, for a fixed unit, what the player
    //paid (its enhancements and size included). The brackets alone use the catalogue's.
    private static function price(array $unit): int|float
    {
        if (isset($unit['paid'])) return $unit['paid'];
        return $unit['cost'] + (isset($unit['ordnance']) ? $unit['ordnance']['price'] : 0);
    }

    private static function spent(array $units): int|float
    {
        $sum = 0;
        foreach ($units as $unit) $sum += self::price($unit);
        return $sum;
    }

    // ------------------------------------------------------------------ the catalogue

    /* The faction's catalogue as candidates: 'ships' and 'flights', each a list of array('phpclass', 'class', 'hull', 'cost' (a
       flight's for six craft, as the catalogue prices it), 'limited', 'rarity' ('C' / 'U' / 'R'), 'size', 'flight', 'jump', 'hangar'
       (heavy / medium / light / ultralight boxes and their 'total'), 'craftSize', 'unitSize') - record().
       $cpu: leave out what a CPU player cannot field (cpuBlocked); false for a human player's slot (Pick Random Fleet). */
    private static function catalogue(string $faction, $isd, bool $cpu = true): array
    {
        $key = $faction . '|' . (int)$isd . '|' . (int)$cpu;
        if (isset(self::$catalogues[$key])) return self::$catalogues[$key];

        $file = __DIR__ . '/../../public/static/json/' . $faction . '.json';
        $json = is_file($file) ? json_decode((string)file_get_contents($file), true) : null;
        if (!is_array($json) || !isset($json[$faction]) || !is_array($json[$faction])) throw new Exception("No ship catalogue for $faction.");

        $out = array('ships' => array(), 'flights' => array(), 'hks' => array()); //(stage T9, M2: 'hks' - Hunter-Killer flights)
        $customFaction = in_array($faction, AIConfig::CUSTOM_COMPOSED_FACTIONS, true);
        foreach ($json[$faction] as $s) {
            if (!is_array($s) || empty($s['phpclass']) || !class_exists($s['phpclass'])) continue;
            if (empty($s['isCombatUnit']) || !empty($s['base']) || !empty($s['smallBase']) || !empty($s['osat']) || !empty($s['mine'])) continue;
            if (self::isBreachingPod($s)) continue; //(the user, 2026-12-12: scenario pieces, never picked for pick-up play)
            //Custom units only: the checker's `lship.unofficial == true` - a SEMI-official unit ('S': 102 of them, every jump-engine
            //hull of Earth Alliance (Early) among them) is official to it (stage T9, 2026-11-23). A custom faction the user named
            //composes its own (AIConfig::CUSTOM_COMPOSED_FACTIONS - ruling R1, 2026-12-20).
            if ((($s['unofficial'] ?? false) === true && !$customFaction) || (int)($s['factionAge'] ?? 1) > 2) continue;
            $occurence = (string)($s['occurence'] ?? '');
            $rarity = array('common' => 'C', 'uncommon' => 'U', 'rare' => 'R')[$occurence] ?? null; //(gamelobby.js variantLetter)
            if ($rarity === null) continue;
            if ($isd !== null && (int)($s['isd'] ?? 0) > $isd) continue; //an ISD of 0 or text always passes, as in the lobby
            if (array_sum(array_map('intval', (array)($s['outOfTier'] ?? array()))) > 0) continue;
            /* Custom CRAFT stay out (customFtrName - the checker's special fighters, which must fit special hangars; not modelled
               here). A carrier with custom-craft HANGARS (customFighter) is bought with those bays empty - the user, 2026-12-20, for every
               faction (the checker only fails special craft over their special hangars, never empty ones). */
            if (!empty($s['customFtrName']) || !empty($s['noHangarRequired'])) continue;
            $flight = !empty($s['flight']);
            $hangarRequired = (string)($s['hangarRequired'] ?? '');
            $hk = $flight && $hangarRequired === self::HK_CATEGORY; //(stage T9, M2) a Hunter-Killer flight: its own category
            if ($flight ? ($hangarRequired !== 'fighters' && !$hk) : ($hangarRequired !== '')) continue;
            $maxFlightSize = (int)($s['maxFlightSize'] ?? 0);
            if ($flight && $maxFlightSize > 0 && $maxFlightSize < self::FLIGHT_SIZE) continue;
            $fighters = is_array($s['fighters'] ?? null) ? $s['fighters'] : array();
            if (count(array_intersect(array_keys($fighters), self::MINIMUM_CATEGORIES)) > 0) continue;

            $record = self::record($s);
            if ($flight && $record['unitSize'] <= 0) continue;
            if ($flight && $record['craftSize'] === null && !$hk) continue; //(a Hunter-Killer is no fighter size - the checker classes it by its category)
            if (self::cpuBlocked($s['phpclass'], $cpu)) continue;

            $record['ordnance'] = $flight ? self::ordnanceOf($s['phpclass']) : null; //stage T9, M12
            $out[$hk ? 'hks' : ($flight ? 'flights' : 'ships')][] = $record;
        }
        return self::$catalogues[$key] = $out;
    }

    /* One static-file entry as the composer's record of it (catalogue(), fixedUnits()) - whatever the entry is; catalogue() is what
       decides which entries the composer may buy. 'ordnance' is null here (catalogue() fills a flight's). */
    private static function record(array $s): array
    {
        $flight = !empty($s['flight']);
        $hk = $flight && (string)($s['hangarRequired'] ?? '') === self::HK_CATEGORY; //(stage T9, M2) a Hunter-Killer flight: its own category
        $fighters = is_array($s['fighters'] ?? null) ? $s['fighters'] : array();
        $hangar = array('heavy' => 0, 'medium' => 0, 'light' => 0, 'ultralight' => 0, 'total' => 0, 'hk' => 0);
        foreach ($fighters as $size => $boxes) {
            if ($size === self::HK_CATEGORY) $hangar['hk'] += (int)$boxes; //(stage T9, M2) its own space - not in 'total'
            $slot = ($size === 'normal' || $size === 'heavy') ? 'heavy' : $size;
            if (!in_array($slot, array('heavy', 'medium', 'light', 'ultralight'), true)) continue; //shuttles, assault shuttles, ...
            $hangar[$slot] += (int)$boxes;
            $hangar['total'] += (int)$boxes;
        }
        $jinking = (int)($s['jinkinglimit'] ?? 0);
        $craftSize = ($jinking >= 99) ? 'ultralight' : (($jinking >= 10) ? 'light' : (($jinking >= 8) ? 'medium' : (($jinking >= 6) ? 'heavy' : null)));

        $jump = false;
        $hkNodes = 0; //(2026-11-26) the Hunter-Killer flights its HK Control Nodes control - an output each
        foreach ((array)($s['systems'] ?? array()) as $system) {
            if (is_array($system) && ($system['name'] ?? '') === 'jumpEngine') $jump = true;
            if (is_array($system) && ($system['name'] ?? '') === 'hkControlNode') $hkNodes += (int)($system['output'] ?? 0);
        }

        $class = (string)($s['shipClass'] ?? $s['phpclass']);
        return array(
            'phpclass' => $s['phpclass'], 'class' => $class,
            'hull' => ((string)($s['variantOf'] ?? '') !== '') ? (string)$s['variantOf'] : $class,
            'cost' => (int)$s['pointCost'], 'limited' => (int)($s['limited'] ?? 0),
            'rarity' => array('common' => 'C', 'uncommon' => 'U', 'rare' => 'R')[(string)($s['occurence'] ?? '')] ?? '', //(gamelobby.js variantLetter)
            'size' => (int)($s['shipSizeClass'] ?? 0), 'flight' => $flight, 'jump' => $jump, 'hangar' => $hangar, 'hkNodes' => $hkNodes,
            'craftSize' => $craftSize, 'unitSize' => (float)($s['unitSize'] ?? 1), 'hk' => $hk, 'ordnance' => null);
    }

    /* A BREACHING POD (the user, 2026-12-12: "generally scenario pieces, not for pick-up play" - neither the AI nor Pick Random Fleet
       ever picks one): a static entry in the 'Breaching Pods' hangar class, or one FV names a breaching pod (the Minbari Protectorate's
       and the Nausicaan pods ride shuttle hangars). Officers::isBreachingPod's two tests, without its Marines one. The catalogue's
       other filters already kept every pod out (a flight must use a 'fighters' hangar and come in sixes); this keeps it so. */
    private static function isBreachingPod(array $s): bool
    {
        return (string)($s['hangarRequired'] ?? '') === 'Breaching Pods' || stripos((string)($s['shipClass'] ?? ''), 'Breaching Pod') !== false;
    }

    /* Pick Random Fleet (plans/RANDOM_FLEET_DESIGN.md, the user 2026-12-12: the random picks "work around" what is already bought):
       the units the page has bought for the slot as compose's 'fixed' records. $bought: rows of array('phpclass', 'flightSize' (null
       for a ship), 'count' (a bulk row's units, at least 1), 'cost' (ONE unit's, enhancements folded in - the lobby's pointCost)).
       Each is its class's record() from its faction's static file, whatever the catalogue would make of it, plus 'fixed', 'paid' (the
       cost) and a flight's 'craft' (its size); a class with no static entry still counts what it cost (opaqueRecord()). A name that is
       no ship class is skipped - it is never instantiated (ShipPayload::isShipClass). */
    public static function fixedUnits(array $bought): array
    {
        $records = array();
        $entries = array(); //faction => phpclass => static entry (only the factions of what is bought)
        foreach (array_slice($bought, 0, 300) as $row) {
            if (!is_array($row) || !ShipPayload::isShipClass($row['phpclass'] ?? null)) continue;
            $phpclass = $row['phpclass'];
            try {
                $faction = (string)(new $phpclass(-1, -1, 'composer', 0))->faction;
            } catch (Throwable $e) {
                continue;
            }
            if (!isset($entries[$faction])) {
                $entries[$faction] = array();
                $file = __DIR__ . '/../../public/static/json/' . $faction . '.json';
                $json = ($faction !== '' && is_file($file)) ? json_decode((string)file_get_contents($file), true) : null;
                foreach ((is_array($json) && isset($json[$faction]) && is_array($json[$faction])) ? $json[$faction] : array() as $s) {
                    if (is_array($s) && isset($s['phpclass'])) $entries[$faction][$s['phpclass']] = $s;
                }
            }
            $record = isset($entries[$faction][$phpclass]) ? self::record($entries[$faction][$phpclass]) : self::opaqueRecord($phpclass);
            $record['fixed'] = true;
            $record['paid'] = max(0, (float)($row['cost'] ?? 0));
            $flightSize = (int)($row['flightSize'] ?? 0);
            if ($record['flight']) $record['craft'] = ($flightSize > 0) ? $flightSize : self::FLIGHT_SIZE;
            for ($i = max(1, min(100, (int)($row['count'] ?? 1))); $i > 0; $i--) {
                if (count($records) >= 300) break 2; //no real fleet comes near it; a crafted request must not hand compose() 30,000
                $records[] = $record;
            }
        }
        return $records;
    }

    //A bought class with no static entry: its cost counts, nothing else (a hull of its own, no hangar, no jump engine, not a capital).
    private static function opaqueRecord($phpclass): array
    {
        return array('phpclass' => $phpclass, 'class' => $phpclass, 'hull' => $phpclass, 'cost' => 0, 'limited' => 0, 'rarity' => '',
            'size' => 0, 'flight' => false, 'jump' => false,
            'hangar' => array('heavy' => 0, 'medium' => 0, 'light' => 0, 'ultralight' => 0, 'total' => 0, 'hk' => 0), 'hkNodes' => 0,
            'craftSize' => null, 'unitSize' => 1.0, 'hk' => false, 'ordnance' => null);
    }

    /* Pick Random Fleet: the WHOLE fleet's points for compose() - what the bought units cost plus the points left to spend, or plus
       UNLIMITED_POINTS (3,500 a press, the user 2026-12-12) where the slot has no limit ($left < 0). Rounded down. */
    public static function budget($left, $fixedSpent): int
    {
        return (int)floor((float)$fixedSpent + (((float)$left < 0) ? self::UNLIMITED_POINTS : (float)$left));
    }

    /* Stage T9, M12 (the user, 2026-11-24: auto-compose buys a HALF LOAD of BASIC missiles for a missile-armed flight). What a flight of
       six buys, or null: its Basic missile - or, on a flight that offers none, its Dogfight missile (the Gamma and Atlas Starfuries:
       their only one) - half of what a craft can carry, at least one. Two kinds, each as the lobby buys and prices it:
         'magazine'  an AmmoMagazine flight: the enhancement row AMMO_FB / AMMO_FY, 'count' a craft ('row' the server's own option row),
                     priced count x price x six craft (confirm.enhRowCost - Ammo & Ordnance, never an "enhancement" to the checker);
         'rack'      old missile racks (FighterMissileRack - their rounds in missileArray): 'mode' (the firing mode's key), 'amount' a
                     launcher, on every launcher with that mode; priced amount x cost x launchers x six craft (confirm.getTotalCost,
                     ajaxInterface's pointCostEnh2).
       'price' is the six craft's total; entryExtras() posts it. */
    private static function ordnanceOf(string $phpclass): ?array
    {
        try {
            $flight = new $phpclass(-1, -1, 'composer', 0);
            if (!($flight instanceof FighterFlight)) return null;
            $flight->flightSize = self::FLIGHT_SIZE;
            $flight->populate();
            Enhancements::setEnhancementOptions($flight);
        } catch (Throwable $e) {
            return null;
        }
        $rows = array();
        foreach ($flight->enhancementOptions as $row) $rows[$row[0]] = $row;
        foreach (array('AMMO_FB', 'AMMO_FY') as $enh) {
            if (!isset($rows[$enh]) || (int)$rows[$enh][3] < 1) continue;
            $count = max(1, intdiv((int)$rows[$enh][3], 2));
            $row = $rows[$enh];
            $row[2] = $count;
            return array('kind' => 'magazine', 'enh' => $enh, 'count' => $count, 'row' => $row, 'price' => $count * (int)$row[4] * self::FLIGHT_SIZE);
        }
        $craft = $flight->getSampleFighter();
        foreach (array('FB', 'FY') as $wanted) {
            $launchers = 0;
            $max = 0;
            $cost = 0;
            $mode = null;
            foreach ($craft->systems as $weapon) {
                if (!($weapon instanceof Weapon) || empty($weapon->missileArray)) continue;
                foreach ((array)$weapon->firingModes as $key => $name) {
                    if ($name !== $wanted || !isset($weapon->missileArray[$key])) continue;
                    $launchers++;
                    $max = ($max == 0) ? (int)$weapon->maxAmount : min($max, (int)$weapon->maxAmount);
                    $cost = (int)$weapon->missileArray[$key]->cost;
                    $mode = $key;
                }
            }
            if ($launchers == 0 || $max < 1) continue;
            $amount = max(1, intdiv($max, 2));
            return array('kind' => 'rack', 'mode' => $mode, 'name' => $wanted, 'amount' => $amount, 'launchers' => $launchers,
                'price' => $amount * $cost * $launchers * self::FLIGHT_SIZE);
        }
        return null;
    }

    /* Stage T9, M12: the payload keys a composed unit's missiles add to its buying entry (Manager::autoComposeCpuSlot), shaped as the lobby
       posts a bought flight: a magazine's enhancement row (its cost in pointCostEnh, as doBuyShip books an enhancement), or every rack's
       rounds on every craft ('ammo' by firing mode, its cost in pointCostEnh2 - ajaxInterface). Empty for a unit that buys none. */
    public static function entryExtras(array $unit): array
    {
        $ordnance = $unit['ordnance'] ?? null;
        if ($ordnance === null) return array();
        if ($ordnance['kind'] === 'magazine') {
            return array('enhancementOptions' => array($ordnance['row']), 'pointCostEnh' => $ordnance['price']);
        }
        $flight = new $unit['phpclass'](-1, -1, 'composer', 0);
        $flight->flightSize = (int)$unit['flightSize'];
        $flight->populate();
        $systems = array();
        foreach ($flight->systems as $craft) {
            if (!($craft instanceof Fighter)) continue;
            $racks = array();
            foreach ($craft->systems as $weapon) {
                if (!($weapon instanceof Weapon) || empty($weapon->missileArray)) continue;
                //(gamelobby.js doBuyShip: every launcher's rounds of the firing mode of that NAME)
                $key = array_search($ordnance['name'], (array)$weapon->firingModes, true);
                //(with its - empty - fireOrders, as ajaxInterface posts every craft weapon: ShipPayload reads 'ammo' only beside them)
                if ($key !== false && isset($weapon->missileArray[$key])) $racks[] = array('id' => (int)$weapon->id, 'fireOrders' => array(), 'ammo' => array($key => $ordnance['amount']));
            }
            if (count($racks) > 0) $systems[(int)$craft->id] = array('id' => (int)$craft->id, 'systems' => $racks); //(ShipPayload finds a row's system by its KEY)
        }
        return array('systems' => $systems, 'pointCostEnh2' => $ordnance['price']);
    }

    /* Is this class left out? A unit a CPU player cannot field (AIConfig::cpuUnitBlock: the readiness list, the hulls ShipMover never
       plots, the missing systems), or a CUSTOM design - `unofficial` true as the CLASS says, whatever the static file says (the user,
       2026-11-23: "Prevent the AI FleetComposer from auto-picking any ships marked as custom"; a SEMI-custom 'S' design stays allowed,
       his ruling the same day - the Fleet Checker counts it as official, and every EA (Early) jump-engine hull is one).
       A custom design of a custom faction the user named (AIConfig::CUSTOM_COMPOSED_FACTIONS, ruling R1 2026-12-20) is allowed.
       $cpu false (a human player's Pick Random Fleet): custom designs only. */
    private static function cpuBlocked(string $phpclass, bool $cpu = true): ?bool
    {
        try {
            $unit = new $phpclass(-1, -1, 'composer', 0);
            $custom = ($unit->unofficial ?? false) === true && !in_array($unit->faction ?? '', AIConfig::CUSTOM_COMPOSED_FACTIONS, true);
            return $custom || ($cpu && AIConfig::cpuUnitBlock($unit) !== null);
        } catch (Throwable $e) {
            return true;
        }
    return null; }

    //A generator of its own: $rng($n) is 0..$n-1, the same sequence for the same seed.
    private static function rng(int $seed): Closure
    {
        $state = ((int)$seed & 0x7fffffff) ?: 1;
        return function ($n) use (&$state) {
            $state = ($state * 1103515245 + 12345) & 0x7fffffff;
            return ($n <= 1) ? 0 : (int)(($state >> 8) % $n);
        };
    }
}

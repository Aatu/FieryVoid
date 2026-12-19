<?php declare(strict_types=1);
/* ORDER_VALIDATION_PLAN.md Stage 8 (D3) - WHAT A BUYING-PHASE FLEET COSTS, by the LOBBY's rule, from the SERVER's own numbers.

   BuyingGamePhase asks here before it writes anything - each unit's rows, flight size, bulk count and rack missiles judged against
   what the buy dialog can make, every price the server's own (negative-value enhancements included), the fleet against the slot's
   points - and refuses the whole submission when any unit carries a problem or the fleet is over its points. tac_ship.enhvalue is
   then written from these prices.

   ⭐ THE PRICE IS THE LOBBY'S. Every rule below names its client twin; a change to how the lobby prices a row must land here too, or an
   honest fleet is refused (or a cheap one let through). ⚠️ MIRROR PAIRS:
     unit()              gamelobby rowPointCost / confirm.getTotalCost (ceil of the dialog total) / readBulkPurchase (no ceil)
     rowPrice()          confirm.enhRowCost / officers.flightCost / Officers::rowPrice
     freeRounds()        officers.ballisticFreeRounds / quartermasterFreeRounds
     missiles()          ajaxInterface.construcGamedata's rack missiles (amount x cost x craft without a Ramming Prow)
     fleet()             gamedata.fleetCost (the minefield premium), officers.evangelistPrice / warLeaderPrice (repriceFleet), and
                         setEvangelistPrice's placed rows (pricePlaced - the Evangelist bought in a system)
     maxFlightSize()     confirm.maxFlightSizeOf; validFlightSize() confirm.increaseFlightSize's steps (1-6, then threes)
     unit()'s $desperate lobbyEnhancements.ramProwAllowed (the Ramming Prow row is offered only where Desperate covers the team)
   Prices are the server's own offer (Enhancements::setEnhancementOptions on a fresh instance) - never the client's row. unit() also
   REBINDS the posted unit's enhancementOptions to those server rows with the posted counts, so everything downstream (the rows
   BuyingGamePhase writes, the officers' commit picks, a choice row's stored name) reads the server's prices, limits and lists. */
class FleetPrice
{
    const MINEFIELD_BASE = 100;      //gamedata.fleetCost: "a flat 100pt to lay one at all"
    const MINEFIELD_CLASS_PCT = 10;  //...: "plus 10% for every mine CLASS beyond the first"
    const EVANGELIST_PCT = 5;        //officers.EVANGELIST_PCT: 5% of the slot's points (an Unlimited slot: of the rest of the fleet)
    const FLIGHT_STEP_FROM = 6;      //confirm.increaseFlightSize: "allow 1-6 in flight, then by 3s"
    const FLIGHT_STEP = 3;
    const TWO_SLOT_ROUNDS = array('AMMO_K', 'AMMO_M'); //officers.BALLISTIC_TWO_SLOT: never a Ballistic Officer's free pick
    const CRAFT_COUNTED = array('RAM_PROW');           //lobbyEnhancements.CRAFT_COUNTED: bought craft by craft, never x the flight
    const QM_SHIP_REFITS = array('IMPR_REA', 'JUMP_ACC'); //officers.QM_SHIP_REFITS: his free refit when it is a ship-level row

    /* One posted unit -> its price and what is wrong with it. $cleanPreBattle: PreBattleDamage::sanitise's result for it (computed when
       null). $desperate: the game's Desperate rules cover the unit's team - only then may it carry a Ramming Prow (KS: "scenarios where
       ramming is specifically allowed"; the user, 2026-12-04: checked here, not only by the lobby). Returns:
         hull, enh, enh2   the three buckets as the lobby books them (enh2 = options, and a flight's rack missiles)
         sysEnh            the per-system refits' total (Enhancements::sanitiseSystemEnhancements), 'sysEnhClean' its whole result
         unit, copies, row one unit's lobby pointCost, how many units the row stands for, and unit x copies
         mine, mineType    for the minefield premium (fleet())
         fleetPriced       [id => count] of officers fleet() prices (the Evangelist, the War Leader)
         preBattle         the pre-battle damage used
         problems          string[]: each a reason to refuse, naming the unit */
    public static function unit(BaseShip $ship, $cleanPreBattle = null, bool $desperate = false): array
    {
        $label = self::label($ship);
        $flight = $ship instanceof FighterFlight;
        $out = array('hull' => 0, 'enh' => 0, 'enh2' => 0, 'sysEnh' => 0, 'sysEnhClean' => array('rows' => array(), 'total' => 0),
            'unit' => 0, 'copies' => 1, 'row' => 0, 'mine' => !empty($ship->mine), 'mineType' => null, 'fleetPriced' => array(),
            'preBattle' => array(), 'problems' => array());
        $out['mineType'] = $out['mine'] ? (string)($ship->mineType ?? get_class($ship)) : null;

        $size = 1;
        if ($flight) {
            $size = (int)$ship->flightSize;
            if (!self::validFlightSize($ship, $size)) {
                $out['problems'][] = "$label: a flight size of $size craft is not one it can be bought at (1 to " . self::maxFlightSize($ship) . ')';
            }
        }

        $copies = isset($ship->bulkBuy) ? $ship->bulkBuy : 1;
        if (!is_int($copies) || $copies < 1 || ($copies > 1 && !$ship->isBulkBought())) {
            $out['problems'][] = "$label: a bulk purchase of " . (is_numeric($copies) ? 0 + $copies : '?') . ' copies is not allowed';
            $copies = 1;
        }
        $out['copies'] = $copies;

        self::bindRows($ship, $label, $out['problems']);
        if (!$desperate) foreach ($ship->enhancementOptions as $row) {
            if ($row[0] === 'RAM_PROW' && (int)$row[2] > 0) $out['problems'][] = "$label: a Ramming Prow may be bought only where the game's Desperate rules cover this team";
        }

        if ($cleanPreBattle === null) $cleanPreBattle = PreBattleDamage::sanitise($ship, $ship->preBattleDamage ?? array());
        $out['preBattle'] = $cleanPreBattle;
        $out['sysEnhClean'] = Enhancements::sanitiseSystemEnhancements($ship, $ship->systemEnhancements ?? array(), $cleanPreBattle);
        $out['sysEnh'] = (float)$out['sysEnhClean']['total'];

        //the hull: a flight is priced per craft, whole points (confirm.showShipBuy's Math.floor(pointCost / 6)), unless a single superheavy
        if ($flight && (int)$ship->maxFlightSize !== 1) $out['hull'] = intdiv((int)round($ship->pointCost * 100), 600) * $size;
        else $out['hull'] = (float)$ship->pointCost;

        $free = self::freeRounds($ship);
        $qmRefit = Officers::quartermasterRefit($ship, $out['sysEnhClean']['rows']);
        $qmFree = ($qmRefit !== null && in_array($qmRefit['option'], self::QM_SHIP_REFITS, true)) ? $qmRefit['option'] : null;
        foreach ($ship->enhancementOptions as $row) {
            $count = (int)$row[2];
            if ($count < 1) continue;
            $id = (string)$row[0];
            if (Officers::isOfficerId($id) && Officers::isFleetPriced($id)) { $out['fleetPriced'][$id] = $count; continue; }
            $price = ($id === $qmFree) ? 0 : self::rowPrice($ship, $row, $size) - ($free[$id] ?? 0);
            if (!empty($row[6])) $out['enh2'] += $price;
            else $out['enh'] += $price;
        }

        if ($flight) $out['enh2'] += self::missiles($ship, $label, $out['problems']);

        return self::settle($ship, $out);
    }

    /* The whole slot's fleet -> its total, every unit's price (fleet-priced officers included) and every reason to refuse: each unit's
       problems, and "Fleet too expensive" when a capped slot ($slotPoints > 0; -1 or 0 = Unlimited) is exceeded. $preBattle: the units'
       sanitised pre-battle damage, by the same keys (unit() computes any missing). $desperate: unit()'s - the slot's team is covered. */
    public static function fleet(array $ships, ?int $slotPoints, array $preBattle = array(), bool $desperate = false): array
    {
        //an officer of the fleet's bought IN A SYSTEM (the Evangelist's placed twin, OFF_EVANP): the refit sanitiser keeps his row's [4]
        //as posted - only the fleet knows his price - so it is 0 while the fleet is priced (his price never feeds the Unlimited 5%) and
        //the fleet's below, as officers.setEvangelistPrice gives every placed row of his family
        foreach ($ships as $ship) self::pricePlaced($ship, 0);
        $units = array();
        foreach ($ships as $k => $ship) $units[$k] = self::unit($ship, $preBattle[$k] ?? null, $desperate);
        $capped = (float)$slotPoints > 0;

        //fleet-priced officers (officers.repriceFleet): the Evangelist off the slot's points or, Unlimited, off the rest of the fleet;
        //the War Leader off the slot's points or the fleet's hulls, plus a quarter of his own ship's hull
        $hulls = 0;
        foreach ($units as $u) $hulls += $u['hull'] * $u['copies'];
        $evangelist = $capped ? Officers::price((float)$slotPoints, self::EVANGELIST_PCT) : null;
        if ($evangelist === null) {
            $rest = self::total($units);
            $evangelist = Officers::price(max(0, $rest), self::EVANGELIST_PCT);
        }
        foreach ($units as $k => $u) {
            $ship = $ships[$k];
            if (self::pricePlaced($ship, $evangelist)) {
                $units[$k]['sysEnhClean'] = Enhancements::sanitiseSystemEnhancements($ship, $ship->systemEnhancements, $u['preBattle']);
                $units[$k]['sysEnh'] = (float)$units[$k]['sysEnhClean']['total'];
                $units[$k] = self::settle($ship, $units[$k]);
            }
            if (!$u['fleetPriced']) continue;
            foreach ($u['fleetPriced'] as $id => $count) {
                $price = ($id === 'OFF_WLEAD')
                    ? Officers::warLeaderPrice($capped ? (float)$slotPoints : $hulls, $u['hull'], (string)$ship->faction)
                    : $evangelist;
                foreach ($ship->enhancementOptions as $i => $row) if ($row[0] === $id) $ship->enhancementOptions[$i][4] = $price;
                $units[$k]['enh'] += $price * $count;
            }
            $units[$k] = self::settle($ship, $units[$k]);
        }

        $problems = array();
        foreach ($units as $u) foreach ($u['problems'] as $text) $problems[] = $text;
        $total = self::total($units);
        if ($capped && $total > (float)$slotPoints + 1e-9) {
            $problems[] = 'Fleet too expensive: ' . self::points($total) . ' of ' . self::points((float)$slotPoints) . ' points';
        }
        return array('total' => $total, 'units' => $units, 'problems' => $problems);
    }

    /* A SAVED fleet at TODAY's prices, as Manager::loadSavedFleet hands it to the lobby (the user, 2026-12-04: "things change and may
       change again") - a stored enhvalue is what the rows cost the day the list was saved. Each unit priced by unit() on a CLONE (the
       loaded unit keeps its own rows: the lobby gets those, never the server's rebinding), with what loadSavedFleet has already settled
       left as it settled it: a fleet-priced officer at the price his row carries (the lobby re-prices him to the slot - officers.
       repriceFleet) and the refits at the ship's pointCostSysEnh. No game, so nothing is judged here: Ready does that. Returns:
         units   by the same keys, unit()'s result each ('enh' holding the fleet-priced officers' kept prices too)
         total   the fleet as gamedata.fleetCost totals it, the minefield premium included */
    public static function saved(array $ships): array
    {
        $units = array();
        foreach ($ships as $k => $ship) {
            $u = self::unit(clone $ship, null, true);
            foreach ($u['fleetPriced'] as $id => $count) {
                foreach ($ship->enhancementOptions as $row) if ($row[0] === $id) $u['enh'] += (float)$row[4] * $count;
            }
            $u['sysEnh'] = (float)$ship->pointCostSysEnh;
            $units[$k] = self::settle($ship, $u);
        }
        return array('units' => $units, 'total' => self::total($units));
    }

    //every per-system row of a fleet-priced officer (the Evangelist's placed twin) given $price; true when the unit has one
    private static function pricePlaced(BaseShip $ship, ?int $price): bool
    {
        if (empty($ship->systemEnhancements) || !is_array($ship->systemEnhancements)) return false;
        $found = false;
        foreach ($ship->systemEnhancements as $i => $row) {
            if (!is_array($row) || !isset($row[0]) || !is_string($row[0]) || !Officers::isFleetPriced($row[0])) continue;
            $ship->systemEnhancements[$i][4] = $price;
            $found = true;
        }
        return $found;
    }

    /* ------------------------------------------------------------------ the rows */

    /* The posted rows -> the hull's own offer with the posted counts; every posted row the offer does not allow is a problem. A row
       counted twice, a count that is not a whole number, a row the hull is not offered, a count over its limit - the buy dialog's
       limit: the offer's, a Ballistic Officer's enlarged magazine (officers.ballisticRowLimit), the flight's craft for a row bought
       craft by craft or an officer bought as a count (officers.rowMax, mixesWith included). */
    private static function bindRows(BaseShip $ship, string $label, array &$problems): void
    {
        $posted = array();
        foreach ((array)$ship->enhancementOptions as $row) {
            if (!is_array($row) || !isset($row[0]) || !is_string($row[0])) { $problems[] = "$label: an enhancement row it cannot read"; continue; }
            $raw = $row[2] ?? 0;
            $count = is_numeric($raw) ? $raw + 0 : null;
            if (!is_int($count) || $count < 0) { $problems[] = "$label: " . self::word($row[0]) . ' has a count that is not a whole number'; continue; }
            if ($count === 0) continue;
            if (isset($posted[$row[0]])) { $problems[] = "$label: " . self::word($row[0]) . ' is listed twice'; continue; }
            $posted[$row[0]] = $count;
        }

        $offers = self::offers($ship, $posted);
        $size = ($ship instanceof FighterFlight) ? (int)$ship->flightSize : 1;
        $rows = array();
        foreach ($offers as $offer) {
            $offer[2] = $posted[$offer[0]] ?? 0;
            $rows[$offer[0]] = $offer;
        }
        foreach ($posted as $id => $count) {
            if (!isset($rows[$id])) { $problems[] = "$label: " . self::word($id) . ' is not offered on this unit'; continue; }
            $limit = (int)floor((float)$rows[$id][3]);
            if ($ship instanceof FighterFlight && in_array($id, self::CRAFT_COUNTED, true)) $limit = min($limit, $size);
            $rule = Officers::countRule($id);
            if ($ship instanceof FighterFlight && $rule['multi'] > 0) {
                $taken = 0;
                foreach ($rule['mixesWith'] as $other) $taken += $posted[$other] ?? 0;
                $limit = min($limit, max(1, $size) - $taken);
            }
            if ($count > $limit) $problems[] = "$label: " . $rows[$id][1] . " x$count is over its limit of " . max(0, $limit);
        }
        $ship->enhancementOptions = array_values($rows);
    }

    /* The hull's own offer, built as the lobby's blueprint was: a fresh instance (a flight populated at the posted size), its magazines
       enlarged by a Ballistic Officer's slots when one is bought (Officers::placeBallisticPicks' way), a choice list only when a choice
       that needs one (the Chameleon disguise) is bought - building it scans the faction. */
    private static function offers(BaseShip $ship, array $posted): array
    {
        $class = get_class($ship);
        $blueprint = new $class(-1, -1, 'offers', -1);
        if ($blueprint instanceof FighterFlight) {
            $blueprint->flightSize = max(1, min(12, (int)$ship->flightSize));
            $blueprint->populate();
        }
        if (!empty($posted['OFF_BALL'])) {
            foreach (Officers::ballisticSlots($blueprint) as $pair) $pair[0]->addCapacity($pair[1]);
        }
        $lists = Enhancements::$offerChoiceLists;
        Enhancements::$offerChoiceLists = !empty($posted['CHAM_DISG']);
        try {
            Enhancements::setEnhancementOptions($blueprint);
        } finally {
            Enhancements::$offerChoiceLists = $lists;
        }
        return $blueprint->enhancementOptions;
    }

    /* One bought row's points - confirm.enhRowCost: a row bought craft by craft costs its own sum; a flight's ordnance is x the craft
       without a Ramming Prow, anything else x the flight; an officer his Officers::rowPrice (a fighter officer scaled to the flight, the
       Political Officer's free expert 0); a choice its own price (index 8); otherwise the ladder, n x price + step x n(n-1)/2. */
    private static function rowPrice(BaseShip $ship, array $row, int $size): int|float
    {
        $id = (string)$row[0];
        $count = (int)$row[2];
        if (Officers::isOfficerId($id)) return (float)Officers::rowPrice($ship, $id, $count);
        if (isset($row[8]) && is_array($row[8])) $sum = (float)($row[8][$count] ?? 0);
        else $sum = $count * (float)$row[4] + (float)$row[5] * $count * ($count - 1) / 2;
        if (!($ship instanceof FighterFlight) || in_array($id, self::CRAFT_COUNTED, true)) return $sum;
        if (self::isOrdnance($id)) return $sum * self::ordnanceCraft($ship, $size);
        return $sum * $size;
    }

    /* The rounds an Expert Ballistic Officer and then an Expert Quartermaster make free, in points, by row id: officers.ballisticFreeRounds
       and quartermasterFreeRounds - each the hull's picks of its DEAREST rounds (each round at its own level's price), a tie to the lower id;
       the Ballistic Officer's never Basic nor a two-slot round, the Quartermaster's any priced round past the Ballistic Officer's. */
    private static function freeRounds(BaseShip $ship): array
    {
        $rows = array();
        foreach ($ship->enhancementOptions as $row) {
            if ((int)$row[2] > 0) $rows[] = array('id' => (string)$row[0], 'count' => (int)$row[2], 'price' => (float)$row[4], 'step' => (float)$row[5]);
        }
        $bought = function ($id) use ($rows) {
            foreach ($rows as $row) if ($row['id'] === $id) return true;
            return false;
        };
        $saved = array();
        $ballisticTaken = array();
        if ($bought('OFF_BALL')) {
            $picks = Officers::ballisticPicks($ship);
            $rounds = self::rounds($rows, function ($row) { return self::isBallisticPick($row['id'], $row['price']); });
            foreach (array_slice($rounds, 0, max(0, $picks)) as $round) {
                $ballisticTaken[$round['id']] = ($ballisticTaken[$round['id']] ?? 0) + 1;
                $saved[$round['id']] = ($saved[$round['id']] ?? 0) + $round['price'];
            }
        }
        if ($bought('OFF_QM')) {
            $picks = Officers::quartermasterPicks($ship);
            $rounds = self::rounds($rows, function ($row) { return self::isQuartermasterPick($row['id'], $row['price']); });
            $passed = array();
            $left = array();
            foreach ($rounds as $round) {
                if (($passed[$round['id']] ?? 0) < ($ballisticTaken[$round['id']] ?? 0)) { $passed[$round['id']] = ($passed[$round['id']] ?? 0) + 1; continue; }
                $left[] = $round;
            }
            foreach (array_slice($left, 0, max(0, $picks)) as $round) $saved[$round['id']] = ($saved[$round['id']] ?? 0) + $round['price'];
        }
        return $saved;
    }

    //every round of the rows $wanted keeps, each at its own level's price, dearest first and a tie to the lower id
    private static function rounds(array $rows, callable $wanted): array
    {
        $rounds = array();
        foreach ($rows as $row) {
            if (!$wanted($row)) continue;
            for ($level = 0; $level < $row['count']; $level++) $rounds[] = array('id' => $row['id'], 'price' => $row['price'] + $level * $row['step']);
        }
        usort($rounds, function ($a, $b) {
            if ($a['price'] != $b['price']) return ($b['price'] < $a['price']) ? -1 : 1;
            return strcmp($a['id'], $b['id']);
        });
        return $rounds;
    }

    //officers.isBallisticPick: an AMMO_ row with a price on this hull, never Basic, never a two-slot round
    private static function isBallisticPick($id, $price): bool
    {
        return strpos($id, 'AMMO_') === 0 && $id !== 'AMMO_B' && !in_array($id, self::TWO_SLOT_ROUNDS, true) && $price > 0;
    }

    //officers.isQuartermasterPick: an AMMO_ row with a price on this hull, never Basic - any size
    private static function isQuartermasterPick(string $id, int|float $price): bool
    {
        return strpos($id, 'AMMO_') === 0 && $id !== 'AMMO_B' && $price > 0;
    }

    //lobbyEnhancements.isOrdnance: a flight's ballistic ordnance rows
    private static function isOrdnance(string $id): bool
    {
        return strpos($id, 'AMMO_') === 0 || strpos($id, 'MINE_') === 0;
    }

    //lobbyEnhancements.ordnanceCraft: the craft without a Ramming Prow (prows go on from the first craft)
    private static function ordnanceCraft(BaseShip $ship, int $size): int
    {
        $prows = 0;
        foreach ($ship->enhancementOptions as $row) if ($row[0] === 'RAM_PROW') $prows = (int)$row[2];
        return max(0, $size - $prows);
    }

    /* A flight's rack missiles (FighterMissileRack - their rounds in missileArray, posted as each craft weapon's `ammo`): the first craft's
       load - BuyingGamePhase copies it to every craft without a Ramming Prow - priced amount x cost for each rack and mode, x those craft
       (ajaxInterface.construcGamedata). A rack loaded past its maxAmount, or with a count that is not a whole number, is a problem. */
    private static function missiles(BaseShip $ship, string $label, array &$problems): int|float
    {
        $craft = null;
        foreach ($ship->systems as $system) if ($system instanceof Fighter) { $craft = $system; break; }
        if ($craft === null) return 0;
        $perCraft = 0;
        foreach ($craft->systems as $weapon) {
            if (!($weapon instanceof Weapon) || empty($weapon->missileArray)) continue;
            $loaded = 0;
            foreach ($weapon->missileArray as $ammo) {
                $amount = is_numeric($ammo->amount) ? $ammo->amount + 0 : null;
                if (!is_int($amount) || $amount < 0) { $problems[] = "$label: a missile count that is not a whole number"; continue; }
                $loaded += $amount;
                $perCraft += $amount * (float)$ammo->cost;
            }
            if (isset($weapon->maxAmount) && $loaded > (int)$weapon->maxAmount) {
                $problems[] = "$label: $loaded missiles in a rack that holds " . (int)$weapon->maxAmount;
            }
        }
        return $perCraft * self::ordnanceCraft($ship, (int)$ship->flightSize);
    }

    /* ------------------------------------------------------------------ totals */

    /* One unit's lobby pointCost and its row: the buy dialog's total rounded up (confirm.getTotalCost - hull, rows, missiles), then the
       refits the ship window adds; a bulk row is not rounded (readBulkPurchase), and stands for `copies` units. */
    private static function settle(BaseShip $ship, array $out): array
    {
        $base = $out['hull'] + $out['enh'] + $out['enh2'];
        $out['unit'] = ($ship->isBulkBought() ? $base : ceil($base - 1e-9)) + $out['sysEnh'];
        $out['row'] = $out['unit'] * $out['copies'];
        return $out;
    }

    //gamedata.fleetCost: every row, the mines as a minefield - 100 to lay one at all, +10% for each mine class past the first, rounded
    private static function total(array $units): int|float
    {
        $points = 0;
        $mines = 0;
        $classes = array();
        foreach ($units as $u) {
            if (!$u['mine']) { $points += $u['row']; continue; }
            $mines += $u['row'];
            $classes[$u['mineType']] = true;
        }
        if ($mines > 0) $points += round((self::MINEFIELD_BASE + $mines) * (1 + (count($classes) - 1) * self::MINEFIELD_CLASS_PCT / 100));
        return $points;
    }

    /* ------------------------------------------------------------------ flight sizes */

    //confirm.maxFlightSizeOf: the design's own, else 9 - or 12 for a nimble fighter (jinking limit over 9)
    public static function maxFlightSize(BaseShip $flight): int
    {
        if ((int)$flight->maxFlightSize !== 0) return (int)$flight->maxFlightSize;
        return ((int)$flight->jinkinglimit > 9) ? 12 : 9;
    }

    //the sizes the buy dialog's spinner can reach: 1 to 6, then in threes, up to the flight's largest (a single superheavy: 1)
    public static function validFlightSize(BaseShip $flight, int $size): bool
    {
        $max = self::maxFlightSize($flight);
        if (!is_int($size) || $size < 1 || $size > $max) return false;
        return $size <= self::FLIGHT_STEP_FROM || ($size - self::FLIGHT_STEP_FROM) % self::FLIGHT_STEP === 0;
    }

    /* ------------------------------------------------------------------ text */

    //the unit as a refusal names it: its class, the server's own text (a player-typed name never goes into the message)
    private static function label(BaseShip $ship): string
    {
        return (string)($ship->shipClass ?? get_class($ship));
    }

    /* A client's own string (a posted enhancement id) as a refusal quotes it: the text goes into the page and the error log, so letters,
       digits, _ and - only, 24 at most (OrderGuard's word() rule). */
    private static function word(string $text): string
    {
        $word = substr(preg_replace('/[^A-Za-z0-9_-]/', '', (string)$text), 0, 24);
        return ($word === '') ? '?' : $word;
    }

    private static function points(int|float $n): string
    {
        return (floor($n) == $n) ? number_format($n) : number_format($n, 1);
    }
}

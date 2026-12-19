<?php declare(strict_types=1);

/*
 * HangarOps — static helper for Hangar Operations (B5W §10.1).
 *
 * Stage 1: capacity tracking + initial hangar population.
 * Stage 4+: launch/land flow, damage handling.
 *
 * All hangar state lives on individual Hangar instances (see baseSystems.php),
 * persisted via individualNotes (notekey 'hangarUsage'). HangarOps holds the
 * cross-cutting math: which hangar a craft fits in, capacity per category, etc.
 */
class HangarOps {

	/* Initial population of hangar contents at game start.
	 * Walks $ship->fighters (declared capacity per category) and:
	 *   1. Auto-fills declared shuttle/minesweeping-shuttle slots with shuttle records.
	 *   2. Auto-fills any leftover hangar capacity with shuttle records
	 *      (MinesweepingShuttle if $ship->minesweeperbonus > 0, else Shuttle).
	 *
	 * Deployment-phase docking (Stage 7) is handled via a different path
	 * (Hangar::pendingDeployStartTransfer -> HangarOps::processDeployStartTransfer),
	 * not from here.
	 *
	 * Called from Hangar::onIndividualNotesLoaded by the FIRST hangar on the ship
	 * (idempotency guard via $usagePopulated). All hangars on the ship are
	 * populated in a single pass and marked $usagePopulated = true.
	 */
	public static function populateInitialHangarUsage(BaseShip $ship, TacGamedata $gamedata): void{
		$hangars = self::collectHangars($ship);
		if (empty($hangars)) return;

		//Mark all hangars done up-front so re-entry guards short-circuit
		foreach ($hangars as $h) $h->usagePopulated = true;

		//Stage 16: catapults are Hangars structurally, but their (multiple)
		//boxes are HP only — they hold ONE superheavy fighter and contribute
		//NOTHING to the default-shuttle pool. Partition them out so the shuttle
		//auto-fill (steps 1 & 2) and the leftover-capacity math below see only
		//real hangar boxes. Catapults themselves start EMPTY at turn 1: the
		//superheavy fighter is a combat unit that auto-deploys to space via the
		//fleet-builder flow (like any medium/heavy fighter), then gets recovered
		//into the catapult in-game (Stage 16.4). $shuttleHangars also matches the
		//PRE-Stage-16 behaviour, where catapults weren't `instanceof Hangar` at
		//all and so were never part of collectHangars / the shuttle pool.
		//Fighter Rails get the SAME treatment as catapults here: their boxes are
		//structure-coupled HP that hold combat fighters (auto-deploying to space
		//at turn 1), NOT default-shuttle slots. Partition them out of the shuttle
		//pool and skip their fighter category from $totalDeclared below, exactly
		//as 'superheavy' is skipped for catapults. $railCategories is the set of
		//$ship->fighters keys (e.g. 'light') that ride this ship's rails.
		$hasCatapult   = false;
		$shuttleHangars = array();
		$shadowHangars  = array();   //Stage S: integrated-fighter bays — filled from SHAD_FTRL enhCount, not the shuttle pool
		foreach ($hangars as $h){
			if (!empty($h->isCatapult)) { $hasCatapult = true; continue; }
			if (!empty($h->isRail))     { continue; }
			if (!empty($h->isLCVRail))  { continue; }   //LCV rails hold whole LCVs, never default shuttles
			if (!empty($h->isShadowHangar)) { $shadowHangars[] = $h; continue; }   //integrated-fighter bay — populated from enhCount below
			$shuttleHangars[] = $h;
		}
		$railCategories = self::railFighterCategories($ship);

		//Step 1: explicit shuttle / minesweeping-shuttle / cargo-shuttle declarations
		//get auto-filled (combat fighter declarations are NOT auto-filled here —
		//those auto-deploy to space at turn 1 via the existing fleet-builder flow.)
		$totalDeclared = 0;
		if (is_array($ship->fighters)) {
			foreach ($ship->fighters as $category => $declaredCount){
				//Stage 16: superheavy fighters live in the catapult, not the
				//shuttle-pool hangars — don't count them toward $totalDeclared
				//(which would shrink the leftover shuttle fill) and never try to
				//auto-fill them. Only special-cased when the ship actually has a
				//catapult, so catapult-less ships behave exactly as before.
				if ($hasCatapult && strtolower(trim((string)$category)) === 'superheavy') continue;
				//Rail-borne fighter categories live on the rail, not the shuttle-
				//pool hangars — exclude them from $totalDeclared so the real
				//Hangar's leftover shuttle fill isn't shrunk by rail capacity.
				if (isset($railCategories[strtolower(trim((string)$category))])) continue;
				//LCVs ride LCV rails (DockingCollar), not the shuttle-pool hangars,
				//and never auto-fill as shuttles — don't count them toward
				//$totalDeclared or the leftover shuttle fill would shrink by the
				//LCV count even though no real hangar box is consumed.
				if (strtolower(trim((string)$category)) === 'lcvs') continue;

				$count = (int)$declaredCount;
				$totalDeclared += self::shuttlePoolBoxesFor($category, $count);
				$shuttleClass = self::shuttlePhpclassForCategory($category, $ship);
				if ($shuttleClass === null) continue;   //not a shuttle category

				$shuttleName = self::shuttleDisplayNameFor($shuttleClass);

				while ($count > 0){
					$hangar = self::pickHangarForShuttle($shuttleHangars, 1);
					if (!$hangar) break;

					$free = (int)$hangar->maxhealth - self::occupiedBoxes($hangar);
					$take = min($count, $free, self::fairShareCap($shuttleHangars, $count));

					$hangar->hangarUsage[] = array(
						'phpclass'    => $shuttleClass,
						'name'        => $shuttleName,
						'flightSize'  => $take,
						'hangarType'  => $category,
					);
					$count -= $take;
				}
			}
		}

		//Step 2: leftover capacity → fill with shuttles. Minesweeper carriers get
		//MinesweepingShuttle (faction-agnostic for now); everyone else gets the
		//faction-appropriate shuttle subclass (Flyer for Minbari, Shuttle otherwise).
		//
		//Carriers with HANG_MSW enhancement: re-type that many of the auto-populated
		//default shuttles to MinesweepingShuttle (gated server-side to non-minesweeper
		//carriers, where it would otherwise be a no-op). Default shuttle CAPACITY is
		//unchanged — MinesweepingShuttle still counts as a default shuttle for
		//fleet-check purposes.
		$totalCapacity = 0;
		foreach ($shuttleHangars as $h) $totalCapacity += (int)$h->maxhealth;   //Stage 16: catapult boxes excluded from the shuttle pool

		//Account for HANG_BP enhancement before computing leftover. Enhancements::setEnhancementsShip
		//mutates $ship->fighters["Breaching Pods"] but runs AFTER onIndividualNotesLoaded at game
		//load (TacGamedata::onConstructed fires after ship/note hydration), so we read the
		//enhancement count directly here. Without this, leftover hangar capacity would auto-fill
		//with shuttles instead of leaving the converted slots open for bought Breaching Pods.
		$hangBpExtraDeclared = 0;
		if (isset($ship->enhancementOptions) && is_array($ship->enhancementOptions)) {
			foreach ($ship->enhancementOptions as $opt) {
				if (($opt[0] ?? '') === 'HANG_BP' && (int)($opt[2] ?? 0) > 0) {
					$hangBpExtraDeclared = (int)$opt[2];
					break;
				}
			}
		}

		//Armed-shuttle purchases (FighterFlights with hangarRequired='shuttles' — the
		//Kor-Lyan MerkulAM / MerkulArmedAM, genericArmedShuttle, etc.; NOT 'assault
		//shuttles' / 'Breaching Pods', which own separate pools) are bought in fleet
		//selection and deploy to space at turn 1 like any fighter — but the lobby's
		//checkChoices() accounts for them against this same default-shuttle pool. So
		//each bought armed shuttle must evict one default shuttle, or the carrier ends
		//up with BOTH. The purchase is a fleet-wide total but this fill runs per-carrier;
		//suppressDefaultShuttlesForArmed apportions the fleet-wide debt to THIS carrier's
		//share (drained in ship order, matching the lobby's single-pool accounting).
		//Over-purchase just empties the pool — the player's mistake is accepted, never
		//going negative.
		$leftover = $totalCapacity - $totalDeclared - $hangBpExtraDeclared;
		$leftover -= self::suppressDefaultShuttlesForArmed($ship, $gamedata, $leftover);
		if ($leftover > 0){
			//Explicit "minesweeping shuttles" in $ship->fighters is the designer's
			//authoritative MSW count — leftover falls through to the faction shuttle
			//even on minesweeper-bonus carriers, so the remaining boxes don't double
			//up as more MinesweepingShuttles. Ships with no shuttle declarations on a
			//minesweeper-bonus carrier keep the original "all leftover = MSW" default.
			$hasExplicitMsw = is_array($ship->fighters)
				&& !empty($ship->fighters['minesweeping shuttles']);
			$baseClass = (!$hasExplicitMsw && isset($ship->minesweeperbonus) && $ship->minesweeperbonus > 0)
				? self::factionMinesweepingShuttleClass($ship)				
				: self::factionShuttleClass($ship);
			$baseCategory = self::isMinesweepingShuttleClass($baseClass) ? 'minesweeping shuttles' : 'shuttles';			
			$baseName = self::shuttleDisplayNameFor($baseClass);

			//HANG_MSW retype count — only meaningful when the carrier's default pool
			//is NOT already MinesweepingShuttle. Capped at the leftover total.
			$hangMswRetype = 0;
			if (!self::isMinesweepingShuttleClass($baseClass) && isset($ship->enhancementOptions) && is_array($ship->enhancementOptions)) {			
				foreach ($ship->enhancementOptions as $opt) {
					if (($opt[0] ?? '') === 'HANG_MSW' && (int)($opt[2] ?? 0) > 0) {
						$hangMswRetype = min((int)$opt[2], $leftover);
						break;
					}
				}
			}

			//Place MinesweepingShuttle records first (one per box, so flightSize=1)
			$mswRemaining = $hangMswRetype;
			$mswClass = self::factionMinesweepingShuttleClass($ship);
			$mswName  = self::shuttleDisplayNameFor($mswClass);				
			while ($mswRemaining > 0){
				$hangar = self::pickHangarForShuttle($shuttleHangars, 1);			
				if (!$hangar) break;
				$free = (int)$hangar->maxhealth - self::usageCountFor($hangar);
				$take = min($mswRemaining, $free, self::fairShareCap($shuttleHangars, $mswRemaining));
				$hangar->hangarUsage[] = array(
					'phpclass' => $mswClass,
					'name' => $mswName,
					'flightSize'  => $take,
					'hangarType'  => 'minesweeping shuttles',
				);
				$mswRemaining -= $take;
			}

			/* ⭐ ELITE CREW - ONE DEFAULT SHUTTLE PER LEVEL BECOMES THE FACTION'S ARMED SHUTTLE,
			   free. Built as a RETYPE of the leftover pool, exactly like the HANG_MSW block
			   above, and for the same reason: the armed shuttle takes a box that was already
			   paid for, so default-shuttle CAPACITY is unchanged and the lobby's checkChoices -
			   which never sees this upgrade, because it is not a purchase - still balances.

			   ⚠ TAKEN OUT OF THE *POST-MINESWEEPER* REMAINDER. A carrier that bought HANG_MSW
			   as well must not have the same box retyped twice, so the armed count is capped at
			   what is left after the minesweepers have been placed. On a hull whose leftover pool
			   is Minesweeping Shuttles the upgrade still applies - an armed shuttle is a strictly
			   better use of a box than a minesweeper the player did not ask for - which is why
			   this is NOT gated on isMinesweepingShuttleClass the way $hangMswRetype is.

			   ⚠ THE RECORD HOLDS A FighterFlight PHPCLASS, NOT A Shuttle SUBCLASS. Three things
			   follow, all already handled: shuttleDisplayNameFor labels it through
			   isArmedShuttleClass; game.php's carrier preload must resolve the class or the flight
			   renders as "undefined" on launch (see the armedShuttleClassForFactionName call
			   there); and hangarType stays 'shuttles', so it keeps drawing on the same pool and
			   every capacity gate answers exactly as it did for the shuttle it replaced. */
			$eliteArmedRetype = 0;
			$eliteArmedClass = null;
			$eliteArmedUpgrades = self::crewArmedShuttleUpgrades($ship);
			if ($eliteArmedUpgrades > 0){
				$eliteArmedRetype = min($eliteArmedUpgrades, $leftover - $hangMswRetype);
				$eliteArmedClass  = self::factionArmedShuttleClass($ship);
			}
			if ($eliteArmedRetype > 0){
				$eliteArmedName = self::shuttleDisplayNameFor($eliteArmedClass);
				$armedRemaining = $eliteArmedRetype;
				while ($armedRemaining > 0){
					$hangar = self::pickHangarForShuttle($shuttleHangars, 1);
					if (!$hangar) break;
					$free = (int)$hangar->maxhealth - self::usageCountFor($hangar);
					$take = min($armedRemaining, $free, self::fairShareCap($shuttleHangars, $armedRemaining));
					if ($take <= 0) break;
					$hangar->hangarUsage[] = array(
						'phpclass'    => $eliteArmedClass,
						'name'        => $eliteArmedName,
						'flightSize'  => $take,
						'hangarType'  => 'shuttles',
					);
					$armedRemaining -= $take;
				}
				//whatever could not be placed stays an ordinary default shuttle below
				$eliteArmedRetype -= $armedRemaining;
			}

			$leftoverClass = $baseClass;
			$leftoverCategory = $baseCategory;
			$leftoverName = $baseName;

			$count = $leftover - $hangMswRetype - $eliteArmedRetype;
			while ($count > 0){
				$hangar = self::pickHangarForShuttle($shuttleHangars, 1);
				if (!$hangar) break;

				$free = (int)$hangar->maxhealth - self::usageCountFor($hangar);
				$take = min($count, $free, self::fairShareCap($shuttleHangars, $count));

				$hangar->hangarUsage[] = array(
					'phpclass'    => $leftoverClass,
					'name'        => $leftoverName,
					'flightSize'  => $take,
					'hangarType'  => $leftoverCategory,
				);
				$count -= $take;
			}
		}

		//Step 3 (Stage S): integrated-fighter (ShadowHangar) bays start FULL of the
		//fighters the carrier BOUGHT via the SHAD_FTRL enhancement. Unlike ordinary
		//combat fighters (which auto-deploy to space at turn 1), integrated fighters
		//are formed from the carrier's Structure and begin DOCKED in the ShadowHangar,
		//launching through the normal HangarOps launch path. Each integrated fighter
		//is ONE craft (a flightSize-1 ShadowMediumFighterFlight) so it can bind 1:1 to
		//a structure box in later S-stages.
		//
		//enhCount is read directly off $ship->enhancementOptions (same as HANG_BP
		//above) because Enhancements::setEnhancementsShip runs AFTER this load-time
		//population. Capped at the bay's box capacity (= the hangar icon's fighter
		//max); the lobby already limits SHAD_FTRL to ceil(capacity), so this is a
		//server-side double-guard.
		if (!empty($shadowHangars)) {
			$shadFtrCount = 0;
			if (isset($ship->enhancementOptions) && is_array($ship->enhancementOptions)) {
				foreach ($ship->enhancementOptions as $opt) {
					if (($opt[0] ?? '') === 'SHAD_FTRL') {
						$shadFtrCount = max(0, (int)($opt[2] ?? 0));
						break;
					}
				}
			}
			$remaining = $shadFtrCount;
			$placed = 0;
			foreach ($shadowHangars as $sh) {
				if ($remaining <= 0) break;
				$free = (int)$sh->maxhealth - self::occupiedBoxes($sh);
				$take = min($remaining, max(0, $free));
				for ($i = 0; $i < $take; $i++) {
					$sh->hangarUsage[] = array(
						'phpclass'   => 'ShadowMediumFighterFlight',
						'name'       => 'Integrated Fighter',
						'flightSize' => 1,
						'hangarType' => $sh->hangarType,
					);
				}
				$remaining -= $take;
				$placed += $take;
			}

			//Stage S (S-d): seed the structure-coupling state on the PRIMARY ShadowHangar.
			//Every placed integrated fighter starts ATTACHED (a marked structure box);
			//none are cut off yet. This only runs at genuine game start (population is
			//gated by $usagePopulated, which a mid-game reload sets from the hangarUsage
			//note before we get here), so it never clobbers a persisted shadowIntegratedState.
			if ($placed > 0) {
				$primaryShadow = null;
				foreach ($shadowHangars as $sh) { $primaryShadow = $sh; break; }
				//Prefer the ship's true primary hangar if it's a ShadowHangar (matches the
				//primary-only persistence in generateIndividualNotes); else the first bay.
				$primary = self::primaryHangar($ship);
				if ($primary instanceof Hangar && !empty($primary->isShadowHangar)) $primaryShadow = $primary;
				if ($primaryShadow) {
					$primaryShadow->shadowAttached = $placed;
					$primaryShadow->shadowCutOff   = 0;
				}
			}
		}
	}

	/* How many default-shuttle boxes to SUPPRESS on $ship because the player
	 * bought armed shuttles (FighterFlights with hangarRequired='shuttles').
	 *
	 * The purchase is a fleet-wide total but populateInitialHangarUsage fills
	 * each carrier independently, so we apportion the fleet debt to THIS carrier's
	 * share using the lobby's single-pool model: conceptually one pool of all the
	 * player's default-shuttle boxes, drained in $gamedata->ships order until the
	 * bought-shuttle count is consumed. Computed order-independently (depends only
	 * on the stable ship order, not on which carrier's population runs first) by
	 * summing the leftover-box capacity of every earlier carrier (same userid+slot)
	 * to find how much debt they already absorbed; this carrier covers the rest, up
	 * to its own leftover. Over-purchase just empties this (and prior) pools.
	 *
	 * Only runs at genuine turn-1 game start: populateInitialHangarUsage is gated
	 * by $usagePopulated, which a mid-game reload sets from the hangarUsage note
	 * before this is reached. So every hangarRequired='shuttles' flight in the
	 * fleet is a real purchase here — no in-game launched/docked flights exist yet.
	 *
	 * $thisCarrierLeftover is the pre-suppression leftover already computed by the
	 * caller (capacity − declared − HANG_BP) — reused so this carrier's share never
	 * exceeds it and the two stay in lockstep.
	 */
	public static function suppressDefaultShuttlesForArmed(BaseShip $ship, TacGamedata $gamedata, int|float $thisCarrierLeftover): int|float{
		if ($thisCarrierLeftover <= 0) return 0;
		//POOR CREW cannot accommodate armed shuttles at all, so none of the fleet's purchases can
		//have been meant for this carrier and none of its boxes may be taken to pay for them.
		//Mirrors the exclusion defaultShuttleLeftoverBoxes makes on the apportioning side, and the
		//lobby's Fleet Checker, which leaves this hull out of totalShuttleCapacity.
		if (self::crewBlocksArmedShuttles($ship)) return 0;
		if (!$gamedata || !isset($gamedata->ships) || !is_array($gamedata->ships)) return 0;

		//Total armed-shuttle BOXES this PLAYER bought (matched by userid+slot, same
		//as the carrier the bought flights share). A flight holds flightSize craft,
		//each of which evicts one default shuttle — so the pool cost is the craft
		//count, not 1 per flight. Mirrors the lobby's flightSize/unitSize box math
		//(checkChoices: totalFtrOther += flightSize/unitSize), ceil'd to whole boxes.
		$boughtBoxes = 0;
		foreach ($gamedata->ships as $other){
			if (!($other instanceof FighterFlight)) continue;
			if (!self::isArmedShuttleFlight($other)) continue;
			if ((int)$other->userid !== (int)$ship->userid) continue;
			if ((int)$other->slot   !== (int)$ship->slot)   continue;
			$boughtBoxes += self::armedShuttleBoxesForFlight($other);
		}
		if ($boughtBoxes <= 0) return 0;

		//Debt already absorbed by carriers EARLIER in ship order (same player+slot):
		//each such carrier's full leftover pool is consumed before this one's.
		$absorbedByEarlier = 0;
		foreach ($gamedata->ships as $other){
			if ($other === $ship) break;   //stop at this carrier — only EARLIER ones count
			if (!($other instanceof BaseShip)) continue;
			if ($other instanceof FighterFlight) continue;   //flights aren't carriers
			if ((int)$other->userid !== (int)$ship->userid) continue;
			if ((int)$other->slot   !== (int)$ship->slot)   continue;
			$absorbedByEarlier += self::defaultShuttleLeftoverBoxes($other);
		}

		$remainingDebt = $boughtBoxes - $absorbedByEarlier;
		if ($remainingDebt <= 0) return 0;
		return min($remainingDebt, $thisCarrierLeftover);
	}

	/* True for a bought armed-shuttle flight: a FighterFlight whose
	 * hangarRequired is the 'shuttles' pool (Kor-Lyan MerkulAM / MerkulArmedAM,
	 * genericArmedShuttle, etc.). 'assault shuttles' and 'Breaching Pods' draw
	 * from their OWN pools and are excluded. */
	public static function isArmedShuttleFlight(BaseShip $flight): bool{
		if (!isset($flight->hangarRequired)) return false;
		return strtolower(trim((string)$flight->hangarRequired)) === 'shuttles';
	}

	/* Default-shuttle BOXES a bought armed-shuttle flight consumes from the pool.
	 * One box per craft in the flight (flightSize/unitSize, ceil'd) — mirrors the
	 * lobby's checkChoices() shuttle accounting so server and lobby agree. unitSize<1
	 * craft cost more than one box each; the usual shuttle unitSize is 1 (one craft
	 * per box). Falls back to the actual Fighter-subsystem count if flightSize is
	 * unset, and floors at 1 so a present flight always costs at least one box. */
	public static function armedShuttleBoxesForFlight($flight): int{
		$craft = isset($flight->flightSize) ? (int)$flight->flightSize : 0;
		if ($craft <= 0 && isset($flight->systems) && is_array($flight->systems)){
			$craft = count($flight->systems);
		}
		if ($craft <= 0) $craft = 1;
		$unitSize = (isset($flight->unitSize) && $flight->unitSize > 0) ? (float)$flight->unitSize : 1.0;
		return (int)ceil($craft / $unitSize);
	}

	/* Leftover default-shuttle box capacity for a carrier, computed exactly as
	 * populateInitialHangarUsage's Step-2 leftover (capacity − declared − HANG_BP),
	 * with the same catapult / rail / LCV-rail / ShadowHangar exclusions. Used to
	 * size each earlier carrier's pool when apportioning the armed-shuttle debt.
	 * (getDefaultShuttles() is similar but omits the HANG_BP subtraction, so it
	 * can't be reused for an exact match here.) */
	public static function defaultShuttleLeftoverBoxes(BaseShip $carrier): int|float{
		//POOR CREW berths no armed shuttles - this method exists ONLY to apportion the fleet's
		//armed-shuttle debt across carriers in ship order, so such a hull must contribute 0 or a
		//LATER carrier would be charged for a debt this one never absorbed. See
		//crewBlocksArmedShuttles; its twin guard is in suppressDefaultShuttlesForArmed.
		if (self::crewBlocksArmedShuttles($carrier)) return 0;

		$hasCatapult = false;
		$capacity = 0;
		foreach (self::collectHangars($carrier) as $h){
			if (!empty($h->isCatapult)) { $hasCatapult = true; continue; }
			if (!empty($h->isRail))     { continue; }
			if (!empty($h->isLCVRail))  { continue; }
			if (!empty($h->isShadowHangar)) { continue; }
			$capacity += (int)$h->maxhealth;
		}
		if ($capacity <= 0) return 0;

		$railCategories = self::railFighterCategories($carrier);
		$declared = 0;
		if (isset($carrier->fighters) && is_array($carrier->fighters)){
			foreach ($carrier->fighters as $category => $count){
				if ($hasCatapult && strtolower(trim((string)$category)) === 'superheavy') continue;
				if (isset($railCategories[strtolower(trim((string)$category))])) continue;
				if (strtolower(trim((string)$category)) === 'lcvs') continue;
				$declared += self::shuttlePoolBoxesFor($category, (int)$count);
			}
		}

		$hangBpExtra = 0;
		if (isset($carrier->enhancementOptions) && is_array($carrier->enhancementOptions)){
			foreach ($carrier->enhancementOptions as $opt){
				if (($opt[0] ?? '') === 'HANG_BP' && (int)($opt[2] ?? 0) > 0){
					$hangBpExtra = (int)$opt[2];
					break;
				}
			}
		}

		$leftover = $capacity - $declared - $hangBpExtra;
		return $leftover > 0 ? $leftover : 0;
	}

	/* Hangar boxes consumed by a given ship->fighters declaration. Per
	 * B5W §10.1, ultralight fighters fit two per box (0.5 each); every
	 * other category is one box per craft. ceil() so an odd ultralight
	 * count doesn't yield a free half-box of default-shuttle capacity.
	 * Used by populateInitialHangarUsage and getDefaultShuttles so the
	 * leftover-shuttle math matches the gamelobby's hangar-space check.
	 */
	public static function shuttlePoolBoxesFor(string $category, int|float $count): int|float{
		$count = (int)$count;
		if ($count <= 0) return 0;
		if (strtolower(trim((string)$category)) === 'ultralight') {
			return (int)ceil($count / 2);
		}
		return $count;
	}

	/* Maps a $ship->fighters category key to a shuttle phpclass, or null
	 * if the category isn't a shuttle slot (i.e. it's a fighter category
	 * that auto-deploys instead of staying in hangar).
	 *
	 * Passing $ship lets the 'shuttles' category resolve to a faction-specific
	 * subclass (e.g. Flyer for Minbari) via factionShuttleClass(). Omitting
	 * $ship — or passing one with no faction match — yields the generic
	 * 'Shuttle' class. 'minesweeping shuttles' is faction-agnostic for now.
	 */
	public static function shuttlePhpclassForCategory(string $category, ?BaseShip $ship = null){
		$normalized = strtolower(trim((string)$category));
		switch ($normalized) {
			case 'shuttles':
				return self::factionShuttleClass($ship);				
			case 'minesweeping shuttles':
				//return 'MinesweepingShuttle';
				return self::factionMinesweepingShuttleClass($ship);				
			case 'cargo shuttles':
				//Opt-in only: never auto-populates leftover capacity. Declared
				//count in $ship->fighters becomes that many auto-filled CargoShuttle
				//records via step 1; leftover hangar boxes go to the faction shuttle
				//(or MinesweepingShuttle for minesweeper-bonus carriers) instead.
				return 'CargoShuttle';
			case 'lifeboats':
				return 'Lifeboat';					
			case 'medical shuttles':
				//Opt-in only: never auto-populates leftover capacity. Declared
				//count in $ship->fighters becomes that many auto-filled CargoShuttle
				//records via step 1; leftover hangar boxes go to the faction shuttle
				//(or MinesweepingShuttle for minesweeper-bonus carriers) instead.
				return 'MedicalShuttle';
			case 'presidential shuttle':
				return 'PresidentialShuttle';
			case 'yacht':
				return 'EmperorsYacht';													
			default:
				return null;
		}
	}

	/* Single source of truth for faction-specific default shuttle classes.
	 * Maps a ship faction → phpclass of its non-minesweeping default shuttle.
	 * Anything not listed falls through to the generic 'Shuttle' class.
	 *
	 * Consumed by:
	 *   - factionShuttleClass($ship)        — per-ship lookup at populate time
	 *   - shuttleClassForFactionName($name) — by-faction lookup at blueprint
	 *     preload time (game.php), so we only preload Flyer when a Minbari
	 *     carrier is actually present in the current game, not every game.
	 *
	 * Extend this map when adding a new faction default shuttle subclass;
	 * no other server-side wiring is required.
	 */
	private static $factionShuttleMap = array(
		'Abbai Matriarchate'  => 'ShuttleAbbai',
		'Abbai Matriarchate (WotCR)'  => 'ShuttleAbbai',
		'Alacan Republic'  => 'ShuttleAlacan',
		'Balosian Underdwellers'  => 'ShuttleBalosian',
		'Belt Alliance'  => 'ShuttleBelt',								
		'Brakiri Syndicracy'  => 'ShuttleBrakiri',
		'Cascor Commonwealth'  => 'ShuttleCascor',								
		'Centauri Republic'  => 'ShuttleCent',
		'Centauri Republic (WotCR)'  => 'ShuttleCentWotCR', 
		'Corillani Theocracy'  => 'ShuttleCorillani',
		'Deneth Tribes'  => 'ShuttleDeneth',
		'Descari Committees'  => 'ShuttleDescari',						
		'Dilgar Imperium'  => 'ShuttleDilgar',
		'Drazi Freehold'  => 'ShuttleDrazi',
		'Drazi Freehold (WotCR)'  => 'ShuttleDraziWotCR',		
		'Earth Alliance'  => 'ShuttleEA',
		'Earth Alliance (Early)'  => 'ShuttleEA',	
		'Gaim Intelligence'  => 'ShuttleGaim',	
		'Grome Autocracy'  => 'ShuttleGrome',		
		'Hurr Republic'  => 'ShuttleHurr',
		'Hyach Gerontocracy'  => 'ShuttleHyach',
		'Kor-Lyan Kingdoms'  => 'ShuttleKL',
		'Llort'  => 'ShuttleLlort',	
		'Markab Theocracy'  => 'ShuttleMarkab',																		
		'Minbari Federation'   => 'Flyer',
		'Minbari Protectorate' => 'FlyerProtectorate',
		'Narn Regime'  => 'ShuttleNarn',
		'Orieni Imperium'  => 'ShuttleOrieni',
		"Pak'ma'ra Confederacy"  => 'ShuttlePakMaRa',
		'Rogolon Dynasty'  => 'ShuttleRogolon',		
		'Torata Regency'  => 'ShuttleTorata',
		'Usuuth Coalition'  => 'ShuttleUsuuth',	
		'Vorlon Empire'  => 'ShuttleVorlons',									
		'Vree Conglomerate'  => 'ShuttleVree',	
		'Yolu Confederation'  => 'ShuttleYolu',		
		'Nexus Brixadii Clans (early)' => 'ShuttleBrixadiiEarly',
		'Nexus Brixadii Clans' => 'ShuttleBrixadii',
		'Nexus Dalithorn Commonwealth (early)' => 'ShuttleDalithornEarly',
		'Nexus Dalithorn Commonwealth' => 'ShuttleDalithorn',
		'Nexus Makar Federation (early)' => 'ShuttleMakarEarly',
		'Nexus Makar Federation' => 'ShuttleMakar',
		'Nexus Polaren Confederacy (early)' => 'ShuttlePolarenEarly',
		'Nexus Polaren Confederacy' => 'ShuttlePolaren',
		'Nexus Sal-bez Coalition (early)' => 'ShuttleSalbezEarly',
		'Nexus Sal-bez Coalition' => 'ShuttleSalbez',
		'Nexus Velrax Republic (early)' => 'ShuttleVelraxEarly',
		'Nexus Velrax Republic' => 'ShuttleVelrax',
		'Escalation Wars Chouka Theocracy' => 'ShuttleChouka',
		'Escalation Wars Chouka Raider' => 'ShuttleChoukaRaider',
		'Escalation Wars Circasian Empire' => 'ShuttleCircasian',
		'Escalation Wars Kastan Monarchy' => 'ShuttleKastan',
		'Escalation Wars Blood Sword Raiders' => 'ShuttleBloodSwords',
		"Escalation Wars Sshel'ath Alliance" => 'ShuttleSshelath',
		'Great Crusade Orieni Imperium'  => 'ShuttleGCOrieni',
		'House Valheru' => 'ShuttleValheru',
		'Barada Imperium' => 'ShuttleBarada',

	);

	/* Resolves the right shuttle phpclass for a carrier based on faction.
	 * Used by both shuttlePhpclassForCategory (for explicit 'shuttles' slots)
	 * and by populateInitialHangarUsage's leftover-capacity step. Minesweeping
	 * shuttles bypass this and stay 'MinesweepingShuttle' regardless of faction.
	 */
	public static function factionShuttleClass(BaseShip $ship): string{
		if (!$ship || !isset($ship->faction)) return 'Shuttle';
		if (isset(self::$factionShuttleMap[$ship->faction])) return self::$factionShuttleMap[$ship->faction];
		return 'Shuttle';
	}

	/* Faction-name variant of factionShuttleClass, for callers that don't have
	 * a ship instance (e.g. the blueprint preload pass in game.php).
	 * Returns null when the faction has no specific class — the generic 'Shuttle'
	 * is always part of Hangar's preload defaults, so a null return means
	 * "nothing extra needed beyond the generic". */
	public static function shuttleClassForFactionName($faction){
		if (!is_string($faction) || $faction === '') return null;
		return isset(self::$factionShuttleMap[$faction]) ? self::$factionShuttleMap[$faction] : null;
	}

/* Faction-aware minesweeping shuttle class for a carrier. Mirrors
	 * factionShuttleClass() but returns the faction's *minesweeping* variant.
	 * class_exists() falls back to generic 'MinesweepingShuttle' when a faction
	 * has no shuttle, or its minesweeping variant hasn't been defined — so this
	 * degrades safely rather than producing an unloadable phpclass. */
	public static function factionMinesweepingShuttleClass(BaseShip $ship): string{
		$base = self::factionShuttleClass($ship);
		if ($base === 'Shuttle') return 'MinesweepingShuttle';
		$candidate = 'Minesweeping' . $base;
		return class_exists($candidate) ? $candidate : 'MinesweepingShuttle';
	}

	/* By-faction-name variant, for the game.php blueprint preload pass.
	 * Returns null when nothing extra beyond the generic is needed. */
	public static function minesweepingShuttleClassForFactionName($faction): ?string{
		$base = self::shuttleClassForFactionName($faction);
		if ($base === null) return null;
		$candidate = 'Minesweeping' . $base;
		return class_exists($candidate) ? $candidate : null;
	}

	/* True for the generic MinesweepingShuttle and every faction variant — they
	 * all share the 'Minesweeping' name prefix, so this classifies a stored
	 * phpclass string without instantiating it. */
	public static function isMinesweepingShuttleClass(string $phpclass): bool{
		return is_string($phpclass) && strpos($phpclass, 'Minesweeping') === 0;
	}


	/* True when $phpclass is one of the auto-fill "default" shuttle classes —
	 * the generic Shuttle, every faction variant (ShuttleEA, ShuttleNarn,
	 * Flyer, FlyerProtectorate, ...), and MinesweepingShuttle. They all
	 * extend Shuttle (see source/server/model/ships/Shuttle.php), whereas
	 * armed-shuttle classes (e.g. genericArmedShuttle, drakhShuttle) extend
	 * FighterFlight directly. Stage 18 uses this to exclude free auto-fill
	 * shuttles from the carrier-destruction escape pool while still letting
	 * armed shuttles / Assault Shuttles / Breaching Pods escape normally.
	 */
	public static function isDefaultShuttleClass(string $phpclass): bool{
		if (!is_string($phpclass) || $phpclass === '') return false;
		if ($phpclass === 'Shuttle') return true;
		if (!class_exists($phpclass)) return false;
		return is_subclass_of($phpclass, 'Shuttle');
	}

	/* ⭐ ELITE CREW - THE FACTION'S CHEAPEST ARMED SHUTTLE, one per Elite level, free.
	 *
	 * "If the ship has any default shuttles, one of these is upgraded to the cheapest armed
	 *  shuttle for that faction listing at no additional cost. If the faction has no armed
	 *  shuttles, give it a Civilian Armed shuttle instead."
	 *
	 * A CURATED MAP, exactly like $factionShuttleMap above, and for the same two reasons: it is
	 * read on the hangar-population path of every carrier load, and deriving "cheapest" at
	 * runtime would mean instantiating every armed-shuttle class in a faction (ShipLoader's
	 * faction sweep is the single most expensive thing in the codebase - see
	 * getFactionDirMap). The costs as at 2026-09-20 are in the comments so a future edit can
	 * re-check the choice without opening 16 files.
	 *
	 * ⚠ THE CHEAPEST *GUN-ARMED* SHUTTLE, NOT THE LOWEST pointCost IN THE LISTING. A missile
	 * shuttle's pointCost excludes its ordnance, which is bought separately as an ammo
	 * enhancement - so ArmedMissileShuttleEA (120) is not really cheaper than ArmedShuttleEA
	 * (180), and a free one would hand the player an empty launcher. The missile variants
	 * (ArmedMissileShuttleEA, MerkulMissileAM) are deliberately absent.
	 *
	 * Anything not listed falls through to genericArmedShuttle - the Civilian armed shuttle,
	 * which is what the rule asks for and is already registered in the autoload classmap. */
	private static $factionArmedShuttleMap = array(
		'Brakiri Syndicracy'      => 'ArmedShuttleBrakiri',   //156
		'Centauri Republic'       => 'ArmedShuttleCent',      //168
		'Centauri Republic (WotCR)' => 'ArmedShuttleCent',    //168
		'Drazi Freehold'          => 'ArmedShuttleDrazi',     //144 (ArmoredShuttleDrazi is 192)
		'Drazi Freehold (WotCR)'  => 'ArmedShuttleDrazi',     //144
		'Earth Alliance'          => 'ArmedShuttleEA',        //180 - see the missile-variant note above
		'Earth Alliance (Early)'  => 'ArmedShuttleEA',        //180
		'Gaim Intelligence'       => 'ArmedShuttleGaim',      //132
		'Kor-Lyan Kingdoms'       => 'MerkulArmedAM',         //150 (MerkulAM is the unarmed default)
		'Llort'                   => 'ArmedShuttleLlort',     //96
		'Narn Regime'             => 'ArmedShuttleNarn',      //180
		"Pak'ma'ra Confederacy"   => 'ArmedShuttlePakMaRa',   //144
		'Vree Conglomerate'       => 'ArmedShuttleVree',      //192 (ArmedShuttleVreeCannon is 288)
	);

	/* The armed-shuttle phpclass an Elite Crew carrier of this faction is given.
	 * class_exists() guards the fallback the same way factionMinesweepingShuttleClass does, so a
	 * map entry that loses its autoload key degrades to the Civilian shuttle instead of writing
	 * an unloadable phpclass into a hangarUsage record that has to survive a deserialize. */
	public static function factionArmedShuttleClass(BaseShip $ship){
		$faction = ($ship && isset($ship->faction)) ? $ship->faction : '';
		return self::armedShuttleClassForFactionName($faction);
	}

	/* By-faction-name variant, for game.php's blueprint preload pass. Unlike
	 * shuttleClassForFactionName this never returns null: the Civilian fallback is a real class
	 * the client must be able to resolve, and it is NOT one of Hangar's preload defaults. */
	public static function armedShuttleClassForFactionName($faction){
		$candidate = 'genericArmedShuttle';
		if (is_string($faction) && isset(self::$factionArmedShuttleMap[$faction])){
			$candidate = self::$factionArmedShuttleMap[$faction];
		}
		return class_exists($candidate) ? $candidate : 'genericArmedShuttle';
	}

	/* ⚠⚠ THE SIGNED CREW LEVEL, READ OFF enhancementOptions AND *NOT* OFF getCrewQuality().
	 *
	 * Everything in this file runs from onIndividualNotesLoaded, during ship/note hydration -
	 * and Enhancements::setEnhancementsShip, the only writer of BaseShip::$crewQuality, does not
	 * run until TacGamedata::onConstructed, which fires AFTERWARDS. getCrewQuality() would
	 * therefore read 0 on every carrier in the game and both rules below would silently never
	 * fire. This is the same ordering the HANG_BP and HANG_MSW blocks in
	 * populateInitialHangarUsage already work around, in exactly the same way.
	 *
	 * Everywhere OUTSIDE this file - weapon dice, turn delay - runs long after onConstructed and
	 * must use getCrewQuality(); this array walk is not the general answer, it is the answer for
	 * the load-time hangar pass. */
	private static function crewQualityAtLoad(BaseShip $ship): int{
		if (!$ship || !isset($ship->enhancementOptions) || !is_array($ship->enhancementOptions)) return 0;
		$level = 0;
		foreach ($ship->enhancementOptions as $opt){
			$count = (int)($opt[2] ?? 0);
			if ($count <= 0) continue;
			if (($opt[0] ?? '') === 'ELITE_CREW') $level += $count;
			elseif (($opt[0] ?? '') === 'POOR_CREW') $level -= $count;
		}
		return $level;
	}

	/* How many default shuttles this carrier upgrades to armed shuttles for free: one per ELITE
	 * Crew level, none otherwise. Poor Crew answers 0 through the same expression.
	 * OFFICERS_PLAN.md Stage 25: one more for an Expert Political Officer ("The ship possesses one
	 * armed shuttle"), on top of Elite Crew's (user ruling 2026-10-21) - but never on a Poor Crew
	 * hull, which cannot accommodate one (crewBlocksArmedShuttles). Read off the rows, like the crew
	 * level: the officer list does not exist yet at hangar population. */
	public static function crewArmedShuttleUpgrades(BaseShip $ship): int|float{
		$political = self::crewBlocksArmedShuttles($ship) ? 0 : Officers::politicalArmedShuttles($ship);
		return max(0, self::crewQualityAtLoad($ship)) + $political;
	}

	/* ⭐ POOR CREW - "CANNOT PURCHASE ARMED SHUTTLES, OR ACCOMMODATE THEM IN FLEET CHECKER."
	 *
	 * A Poor Crew hull contributes NO armed-shuttle berths to the fleet. Read in two places that
	 * have to agree or the lobby and the server will disagree about how many default shuttles a
	 * carrier ends up holding:
	 *   - defaultShuttleLeftoverBoxes(), so this carrier's pool is not counted as debt already
	 *     absorbed when a LATER carrier works out its share;
	 *   - suppressDefaultShuttlesForArmed(), so a bought armed shuttle never evicts one of THIS
	 *     carrier's default shuttles.
	 * Mirrored in the lobby's checkChoices (gamelobby.js), which simply does not add a Poor Crew
	 * hull's default-shuttle pool to totalShuttleCapacity.
	 *
	 * The hull still GETS its default shuttles - unarmed ones are not affected by the rule. */
	public static function crewBlocksArmedShuttles(BaseShip $ship){
		return (self::crewQualityAtLoad($ship) < 0);   //see crewQualityAtLoad for why not getCrewQuality()
	}

	/* True for any class $factionArmedShuttleMap can hand out, plus the Civilian fallback. A cheap
	 * string test over the map - shuttleDisplayNameFor runs it per stored record per carrier per
	 * load, so it must not instantiate anything.
	 * ⚠ Deliberately NOT consulted by evictionPriorityFor: every armed shuttle except
	 * MerkulArmedAM already matches that method's `stripos($phpclass, 'shuttle')` test and is
	 * shed before real fighters, which is the behaviour a BOUGHT armed shuttle docking into a bay
	 * has always had. Changing it would re-order eviction in games already in progress. */
	public static function isArmedShuttleClass(string $phpclass): bool{
		if (!is_string($phpclass) || $phpclass === '') return false;
		if ($phpclass === 'genericArmedShuttle') return true;
		return in_array($phpclass, self::$factionArmedShuttleMap, true);
	}

	/* Display name for a shuttle phpclass — used in hangar tooltip aggregation. */
	public static function shuttleDisplayNameFor(string $phpclass){
	if (self::isMinesweepingShuttleClass($phpclass)) return 'Minesweeping Shuttle';	
		switch ($phpclass) {
			case 'MinesweepingShuttle':
				return 'Minesweeping Shuttle';
			case 'CargoShuttle':
				return 'Cargo Shuttle';
			case 'Flyer':
				return 'Cargo Flyer';
			case 'FlyerProtectorate':
				return 'Cargo Flyer';
			case 'MedicalShuttle':
				return 'Medical Shuttle';
			case 'Lifeboat':
				return 'Lifeboat';
			case 'PresidentialShuttle':
				return 'Presidential Shuttle';
			case 'EmperorsYacht':
				return 'Yacht';
			case 'Shuttle':
			default:
				/* Elite Crew's free upgrade puts an ARMED shuttle class into a hangarUsage record,
				   and those are FighterFlights rather than Shuttle subclasses - so without this
				   branch they fall through to the plain "Shuttle" label and the Hangar
				   system-info tooltip hides the one thing that makes them worth having.
				   ⚠ A STRING TEST, NOT A PROBE INSTANCE. evictionPriorityFor may afford a
				   `new $phpclass` because it runs once per eviction; this runs per stored record
				   per carrier per load, so it must stay free. */
				if (self::isArmedShuttleClass($phpclass)) return 'Armed Shuttle';
				return 'Shuttle';
		}
	}

	/* Picks the hangar that should receive the next default-shuttle box —
	 * shuttles per B5W §10.1 may use any fighter box. (A future "shuttle-only"
	 * hangar type would still match here, since it accepts shuttles by definition.)
	 *
	 * Distribution prefers the "distribution set" (see distributionHangars): the
	 * primary-structure hangars if the ship has any, otherwise every hangar.
	 * Within that set we pick the hangar with the lowest current usage so the
	 * pool splits EVENLY rather than piling into whichever appears first — a ship
	 * with several primary hangars (e.g. Pirocia's three) gets 2+2+2, and a ship
	 * with side hangars only (e.g. Marata) gets 3+3. A lone primary hangar is the
	 * whole set, so it still swallows the pool exactly as before. Once the
	 * preferred set is full, overflow falls back to any remaining hangar in
	 * encounter order. Paired with fairShareCap() in the caller to bound how much
	 * each write takes.
	 */
	public static function pickHangarForShuttle(array $hangars, int $flightSize): ShipSystem{
		$best = null;
		$bestUsage = PHP_INT_MAX;
		foreach (self::distributionHangars($hangars) as $h){
			//Free-space gate uses occupiedBoxes (whole boxes); the least-used
			//ordering can stay on the raw (possibly fractional) usage.
			if ((int)$h->maxhealth - self::occupiedBoxes($h) < $flightSize) continue;
			$used = self::usageCountFor($h);
			if ($used < $bestUsage){
				$bestUsage = $used;
				$best = $h;
			}
		}
		if ($best !== null) return $best;
		//Preferred set full — overflow to the LEAST-USED remaining eligible bay
		//(see overflowHangars), so the spillover spreads evenly rather than
		//piling into the first bay in encounter order. This is what turns the
		//EA Babylon5 Refit's 4-shuttle overflow into 2+2 across its two primary
		//fighter bays (8/2/2) instead of 4/0. Flagged ($excludeFromDefaultShuttles)
		//bays are excluded from this set, so they never receive shuttles even once
		//the eligible ones fill.
		$best = null;
		$bestUsage = PHP_INT_MAX;
		foreach (self::overflowHangars($hangars) as $h){
			if ((int)$h->maxhealth - self::occupiedBoxes($h) < $flightSize) continue;
			$used = self::usageCountFor($h);
			if ($used < $bestUsage){
				$bestUsage = $used;
				$best = $h;
			}
		}
		return $best;
	}

	/* The set of bays the default-shuttle pool spills into once the preferred
	 * (distributionHangars) set is full: every eligible bay that is NOT itself in
	 * the distribution set. When a shuttle-only bay claims the pool, the overflow
	 * set is the general fighter bays; when distribution is the primary set, the
	 * overflow set is the non-primary (side) bays. $excludeFromDefaultShuttles
	 * bays are never included. Used by pickHangarForShuttle's fallback and
	 * fairShareCap so overflow spreads EVENLY across the remaining bays (e.g. the
	 * Babylon5 Refit's 4 spill shuttles → 2+2 across its two primary fighter bays)
	 * rather than piling into the first one. Mirrored client-side in systems.js. */
	public static function overflowHangars(array $hangars): array{
		$dist = self::distributionHangars($hangars);
		$inDist = array();
		foreach ($dist as $d) $inDist[spl_object_id($d)] = true;
		$out = array();
		foreach ($hangars as $h){
			if (self::excludesDefaultShuttles($h)) continue;
			if (isset($inDist[spl_object_id($h)])) continue;
			$out[] = $h;
		}
		return $out;
	}

	/* The subset of $hangars the default-shuttle pool is distributed across
	 * first. Narrowing is applied in this order:
	 *
	 *   1. Drop $excludeFromDefaultShuttles bays (see below).
	 *   2. If any eligible bay is shuttle-only (hangarType 'shuttles'/
	 *      'minesweeping shuttles'), the set is JUST those bays — regardless of
	 *      which structure section they sit on.
	 *   3. Otherwise, the primary-structure (location 0) hangars if the ship has
	 *      any, else every eligible hangar.
	 *
	 * Multiple bays in the chosen set share the pool evenly (Pirocia's three
	 * primaries → 2+2+2) while a lone bay takes the whole pool; bays NOT in the
	 * set get only overflow once the set fills (overflowHangars + the least-used
	 * picker in pickHangarForShuttle, so the spillover ALSO spreads evenly).
	 * Mirrored client-side in systems.js getDefaultShuttleCompositionForHangar so
	 * lobby tooltips match the in-game initial population.
	 *
	 * Shuttle-only bays: some ships carry a small dedicated shuttle bay
	 * (hangarType 'shuttles') alongside larger general fighter bays — the Vree
	 * Xeecra/Xaarix/Vyreel and Markab Kowart put it on the SAME (primary) section
	 * as the fighter bays, while EA Babylon5 / Babylon5 Refit put it on the FRONT
	 * section. Step 2 running BEFORE the primary narrowing is what lets the
	 * front-section shuttle bay still claim the pool on the Babylon5 hulls; the
	 * primary-co-located ships resolve to the same bay either way. The general
	 * bays then receive default shuttles only as overflow once the shuttle bays
	 * are full (Babylon5: 8/2; Refit: 8/2/2). Ships with no shuttle-tagged hangar
	 * (the overwhelming majority) skip straight to step 3, unaffected. */
	public static function distributionHangars(array $hangars): array{
		//Hangars flagged $excludeFromDefaultShuttles (e.g. ScoravarefittedAM's
		//dedicated heavy-fighter bay) are steered out of the default-shuttle
		//distribution: their boxes STILL count toward total capacity (so the
		//leftover-shuttle COUNT is unchanged), but the shuttles themselves pile
		//into the other hangar(s), leaving the flagged bay free for a full
		//fighter flight. Dropped first, before primary/shuttle-only narrowing,
		//and also skipped in pickHangarForShuttle's overflow fallback so they
		//never receive shuttles even when the eligible hangars fill. Guarded so
		//a ship whose hangars are ALL flagged still places shuttles somewhere.
		$eligible = array();
		foreach ($hangars as $h){
			if (!self::excludesDefaultShuttles($h)) $eligible[] = $h;
		}
		if (empty($eligible)) $eligible = $hangars;

		//Shuttle-only narrowing takes precedence over the primary-section
		//narrowing below: a dedicated shuttle bay wins the default-shuttle pool
		//no matter which section it sits on. This matters for ships whose
		//shuttle-only bay is NOT on the primary structure — e.g. EA Babylon5,
		//whose 8-box 'shuttles' bay is a FRONT-section system while its big
		//fighter bay is on the primary. If primary-narrowing ran first it would
		//collapse the set to the (location-0) fighter bay and strand the front
		//shuttle bay, dumping the whole pool into the fighter bay. The Vree
		//(Xeecra/Xaarix/Vyreel) and Markab Kowart, whose shuttle-only bay already
		//sits on the primary, are unaffected — they resolve to the same bay
		//either way. General bays still receive overflow once the shuttle bays
		//fill (pickHangarForShuttle's fallback loop).
		$shuttleOnly = array();
		foreach ($eligible as $h){
			if (self::isShuttleOnlyHangar($h)) $shuttleOnly[] = $h;
		}
		if (!empty($shuttleOnly)) return $shuttleOnly;

		$primary = array();
		foreach ($eligible as $h){
			if ((int)$h->location === 0) $primary[] = $h;
		}
		return !empty($primary) ? $primary : $eligible;
	}

	/* True when a hangar opts out of receiving default shuttles (Hangar
	 * constructor's $excludeFromDefaultShuttles flag). Unlike catapult/rail
	 * exclusion, the flagged hangar's boxes STILL count toward total hangar
	 * capacity — only the placement of auto-populated shuttles avoids it, so
	 * the leftover-shuttle COUNT is unchanged but they steer into the other
	 * hangar(s). Catapults/rails are excluded from the shuttle pool wholesale
	 * elsewhere and never reach this flag. Mirrored client-side in systems.js
	 * (excludesDefaultShuttles). */
	public static function excludesDefaultShuttles(ShipSystem $hangar): bool{
		if (!empty($hangar->isCatapult) || !empty($hangar->isRail) || !empty($hangar->isLCVRail)) return false;
		if (!empty($hangar->excludeFromDefaultShuttles)) return true;
		//A per-bay fighter-class allow-list that doesn't permit ANY default-shuttle
		//class steers default shuttles away too — otherwise the auto-fill would pack
		//the bay with shuttles the dock gate then forbids, blocking the very fighters
		//the bay is reserved for (e.g. the Reska-only GaimSuom bays). If the allow-list
		//DOES name a shuttle class, the bay is happy to hold shuttles, so don't exclude.
		if (is_array($hangar->allowedFighterClasses) && !empty($hangar->allowedFighterClasses)){
			foreach ($hangar->allowedFighterClasses as $cls){
				if (self::isDefaultShuttleClass($cls)) return false;
			}
			return true;
		}
		return false;
	}

	/* True when a hangar was explicitly designated in its ship file as a
	 * shuttle-only bay (hangarType 'shuttles' or 'minesweeping shuttles').
	 * inferHangarType deliberately preserves these designer-set values (it only
	 * narrows the universal 'fighters'/'normal' default), so the tag survives a
	 * load. Catapults/rails never qualify — their hangarType is structural. */
	public static function isShuttleOnlyHangar(ShipSystem $hangar): bool{
		if (!empty($hangar->isCatapult) || !empty($hangar->isRail)) return false;
		$t = strtolower(trim((string)$hangar->hangarType));
		return $t === 'shuttles' || $t === 'minesweeping shuttles';
	}

	/* Per-write fair-share cap on $take during initial hangar population.
	 *
	 * Counts the hangars in the distribution set (distributionHangars) that
	 * still have room and returns ceil($remainingTotal / thatCount), so each
	 * loop iteration writes no more than its fair share and the pool rounds out
	 * evenly across them. Returns PHP_INT_MAX when only one such hangar remains
	 * (a lone primary, or the last hangar still taking overflow) — it simply
	 * takes the rest, preserving the historical single-hangar fill. Combined
	 * with pickHangarForShuttle's least-used preference, this yields 2+2+2 across
	 * Pirocia's three primary hangars and 3+3 across Marata's two side hangars.
	 *
	 * Once the distribution set is full, the cap falls through to the OVERFLOW
	 * set (overflowHangars) so spillover also rounds out evenly — e.g. the EA
	 * Babylon5 Refit fills its front shuttle bay to 8, then the remaining 4 shuttles
	 * spread 2+2 across its two primary fighter bays instead of 4+0. */
	public static function fairShareCap(array $hangars, int|float $remainingTotal): int{
		$hangarsWithRoom = 0;
		foreach (self::distributionHangars($hangars) as $h){
			if ((int)$h->maxhealth - self::occupiedBoxes($h) > 0) $hangarsWithRoom++;
		}
		//Distribution set full — we're spilling into the overflow bays; cap by
		//how many of THOSE still have room so the spillover spreads evenly.
		if ($hangarsWithRoom === 0){
			foreach (self::overflowHangars($hangars) as $h){
				if ((int)$h->maxhealth - self::occupiedBoxes($h) > 0) $hangarsWithRoom++;
			}
		}
		if ($hangarsWithRoom <= 1) return PHP_INT_MAX;
		return (int)ceil($remainingTotal / $hangarsWithRoom);
	}

	/* All Hangar systems on a given ship, in encounter order (primary, front, etc.) */
	public static function collectHangars(BaseShip $ship): array{
		$hangars = array();
		if (!isset($ship->systems) || !is_array($ship->systems)) return $hangars;
		foreach ($ship->systems as $sys){
			if ($sys instanceof Hangar) $hangars[] = $sys;
		}
		return $hangars;
	}

	/* Stage S: just the ShadowHangar (integrated-fighter bay) instances on a
	 * ship — a subset of collectHangars (ShadowHangar extends Hangar). */
	public static function collectShadowHangars(BaseShip $ship): array{
		$out = array();
		foreach (self::collectHangars($ship) as $h){
			if (!empty($h->isShadowHangar)) $out[] = $h;
		}
		return $out;
	}

	/* Stage S: true when the ship carries any integrated-fighter (ShadowHangar)
	 * bay. Drives the SHAD_FTRL repricing + structure-mutation branch in
	 * Enhancements and the integrated-fighter initial population below. */
	public static function shipHasShadowHangar(BaseShip $ship): bool{
		foreach (self::collectShadowHangars($ship) as $h) return true;
		return false;
	}

	/* Stage S (multi-bay): the ShadowHangar tagged with $bombGroupIndex == $index — the
	 * bay served by the Fighter Bomb carrying the matching $bombHangarIndex. Used only by
	 * multi-bay hulls (shadowRegenBaseBomb's 4 arc-keyed bays); single-bay hulls pass a
	 * null index to performBombLaunch and never reach here. Returns null if no bay matches
	 * (e.g. that bay was destroyed) so the bomb simply can't fire. */
	public static function shadowHangarByGroupIndex(BaseShip $ship, int $index){
		foreach (self::collectShadowHangars($ship) as $h){
			if (isset($h->bombGroupIndex) && (int)$h->bombGroupIndex === (int)$index) return $h;
		}
		return null;
	}

	/* Stage S (fleet-value attribution): the per-fighter CP cost of this ship's
	 * integrated fighters (the SHAD_FTRL enhPrice) and the COUNT it bought. The
	 * carrier's enhValue covers all of them at full strength; the fleet list values
	 * LAUNCHED integrated fighters on their own flight rows, so it must net the
	 * launched ones off the carrier's value (and vice-versa on dock). Sending the
	 * purchased count + per-craft cost lets the client do that math exactly without
	 * re-deriving it from the opaque enhValue total (which may also fold in IMPR_SR).
	 * Returns [count, perCraft]; count 0 when the ship bought none. */
	public static function integratedFighterPurchase(BaseShip $ship): array{
		$count = 0;
		$perCraft = 150;   //SHAD_FTRL enhPrice (Enhancements::setEnhancementOptionsShip)
		if (isset($ship->enhancementOptions) && is_array($ship->enhancementOptions)){
			foreach ($ship->enhancementOptions as $opt){
				if (($opt[0] ?? '') === 'SHAD_FTRL'){
					$count = max(0, (int)($opt[2] ?? 0));
					if (isset($opt[4]) && (int)$opt[4] > 0) $perCraft = (int)$opt[4];   //live price
					break;
				}
			}
		}
		return array($count, $perCraft);
	}

	/* === Stage S (S-d): integrated-fighter structure coupling ============== */

	/* The ShadowHangar that carries the coupling state ({attached,cutOff,launchedIds}).
	 * Prefers the ship's true primaryHangar if it's a ShadowHangar (matches the
	 * primary-only persistence in generateIndividualNotes); else the first ShadowHangar.
	 * Returns null if the ship has no ShadowHangar. */
	public static function primaryShadowHangar(BaseShip $ship): ?ShipSystem{
		$primary = self::primaryHangar($ship);
		if ($primary instanceof Hangar && !empty($primary->isShadowHangar)) return $primary;
		foreach (self::collectShadowHangars($ship) as $h) return $h;
		return null;
	}

	/* Register a freshly-launched integrated flight on the carrier's primary
	 * ShadowHangar so the per-turn coupling sync can track it. Stores the flight's
	 * ATTACHED-craft count as the baseline (at launch every craft is attached + alive,
	 * so this equals active-craft count). syncIntegratedStructureCoupling compares this
	 * baseline against the flight's CURRENT attached count to detect combat deaths.
	 * Idempotent; re-registering refreshes the baseline. */
	public static function registerLaunchedIntegratedFlight(BaseShip $carrier, $flightId, ?int $activeCount = null): void{
		$ph = self::primaryShadowHangar($carrier);
		if (!$ph) return;
		$flightId = (int)$flightId;
		if ($flightId <= 0) return;
		if (!is_array($ph->shadowLaunched)) $ph->shadowLaunched = array();
		if ($activeCount === null) $activeCount = 1;
		$ph->shadowLaunched[$flightId] = max(0, (int)$activeCount);
	}

	/* Reduce a launched integrated flight's tracked baseline by $n (craft that LANDED
	 * and reabsorbed — NOT a combat loss). When the baseline hits 0 the entry is
	 * dropped (the whole flight landed). Keeps syncIntegratedStructureCoupling from
	 * mistaking a dock for a death. $attached is unchanged (reabsorbed = still tethered). */
	public static function decrementLaunchedIntegratedBaseline(BaseShip $carrier, $flightId, $n): void{
		$ph = self::primaryShadowHangar($carrier);
		if (!$ph || !is_array($ph->shadowLaunched)) return;
		$flightId = (int)$flightId;
		if (!isset($ph->shadowLaunched[$flightId])) return;
		$ph->shadowLaunched[$flightId] = max(0, (int)$ph->shadowLaunched[$flightId] - max(0, (int)$n));
		if ($ph->shadowLaunched[$flightId] <= 0) unset($ph->shadowLaunched[$flightId]);
	}

	/* True if a SPECIFIC fighter carries the ShadowFighterCutOff marker (severed
	 * from its carrier — fights on, can never land). Cut-off is PER-FIGHTER: a flight
	 * of N integrated fighters can have any number 0..N cut off independently. */
	public static function isFighterCutOff($fighter): bool{
		if (!($fighter instanceof Fighter)) return false;
		foreach ($fighter->criticals as $c){
			if ($c->phpclass === 'ShadowFighterCutOff') return true;
		}
		return false;
	}

	/* True if a flight has ANY cut-off fighter. Used by the landing gate to reject a
	 * flight that still holds a cut-off craft (its landable craft are handled per the
	 * dialog; the conservative server gate blocks the whole order if any are cut off). */
	public static function isCutOffIntegratedFlight($flight): bool{
		if (!($flight instanceof FighterFlight)) return false;
		foreach ($flight->systems as $f){
			if (self::isFighterCutOff($f)) return true;
		}
		return false;
	}

	/* Count cut-off fighters in a flight (living or not — a cut-off marker persists). */
	public static function countCutOffFighters($flight): int{
		$n = 0;
		if (!($flight instanceof FighterFlight)) return 0;
		foreach ($flight->systems as $f){
			if (self::isFighterCutOff($f)) $n++;
		}
		return $n;
	}

	/* Count LIVING, NOT-cut-off fighters in a flight — the craft still TETHERED to the
	 * carrier (their structure box is intact). These are the ones whose death damages
	 * the carrier (Direction 2) and the pool Direction 1 cuts off from. */
	public static function countAttachedFightersInFlight($flight, $turn): int{
		$n = 0;
		if (!($flight instanceof FighterFlight)) return 0;
		foreach ($flight->systems as $f){
			if (!($f instanceof Fighter)) continue;
			if ($f->isDestroyed($turn)) continue;
			if (self::isFighterCutOff($f)) continue;
			$n++;
		}
		return $n;
	}

	/* Total Fighter systems in a flight, ALIVE or not (destroyed, dropped-out,
	 * damaged — every craft the flight was built with). For a regenerating
	 * Warrior flight this is the "full potential size" a hangar must reserve so
	 * every craft can be regrown after the dwell. NOT the same as flightSize on a
	 * fragment (which is a subset) — this counts the actual roster objects. */
	public static function fighterRosterCount($flight): int{
		$n = 0;
		if (!($flight instanceof FighterFlight)) return 0;
		foreach ($flight->systems as $f){
			if ($f instanceof Fighter) $n++;
		}
		return $n;
	}

	/* True if $flight's class regenerates while docked (Kirishiac Warrior). Such a
	 * flight docks WHOLE only (no partial) and reserves boxes for its full roster
	 * so destroyed craft have room to regrow. Central predicate so the dock
	 * validation, the entry sizing, and the regen sweep all agree. */
	public static function isDockRegenFlight($flight): bool{
		return ($flight instanceof FighterFlight) && ((int)($flight->dockRegeneration ?? 0) > 0);
	}

	/* Box footprint a dock of $flight must reserve. For an ordinary flight this is
	 * just $dockingCount craft; for a regenerating flight it's the FULL roster
	 * (alive + destroyed + dropout) so post-dwell regeneration always has room —
	 * the hangar reserves the flight's whole potential size up front. Returned in
	 * CRAFT (caller multiplies by bpc). */
	public static function dockReservationCraft($flight, $dockingCount){
		if (self::isDockRegenFlight($flight)) return self::fighterRosterCount($flight);
		return max(1, (int)$dockingCount);
	}

	/* Stamp ShadowFighterCutOff on up to $count LIVING, not-yet-cut-off fighters
	 * INSIDE a flight (cut-off is per-fighter — a flight of N integrated fighters can
	 * have any number cut off). Returns how many were actually stamped. Replay-safe
	 * (like applyLaunchCrits' LaunchedThisTurn). */
	private static function applyCutOffToFighters($flight, $count, TacGamedata $gamedata): int{
		if (!($flight instanceof FighterFlight) || $count <= 0) return 0;
		$done = 0;
		foreach ($flight->systems as $f){
			if ($done >= $count) break;
			if (!($f instanceof Fighter)) continue;
			if ($f->isDestroyed($gamedata->turn)) continue;
			if (self::isFighterCutOff($f)) continue;   //already cut off — skip
			$crit = new ShadowFighterCutOff(-1, $flight->id, $f->id, 'ShadowFighterCutOff', $gamedata->turn);
			$crit->updated = true;
			$crit->newCrit = true;
			$f->criticals[] = $crit;
			$done++;
		}
		return $done;
	}

	/* The per-turn coupling engine. Runs once per carrier (from the primary
	 * ShadowHangar's onHangarCriticalPhase) and enforces the invariant
	 *   carrier-remaining-structure >= attached.
	 *
	 * Order matters (S9): Direction 2 (fighter-loss → structure box) runs FIRST so
	 * a fighter death can cascade into a same-turn cut-off via Direction 1.
	 *
	 * Replay-safe: all outcomes are persisted state. attached/cutOff live in the
	 * shadowIntegratedState note; structure box loss is a DamageEntry; cut-off is a
	 * flight crit. On a replay scrub the counts reload from the note (not recomputed
	 * from scratch), and this method only applies the DELTA since last turn — it is
	 * idempotent because landed/dead flight ids are pruned from shadowLaunched and
	 * the structure damage / cut-off crit it writes are change-detected downstream. */
	public static function syncIntegratedStructureCoupling(BaseShip $ship, TacGamedata $gamedata): void{
		$ph = self::primaryShadowHangar($ship);
		if (!$ph) return;
		if ($ship->isDestroyed()) return;   //carrier already gone — nothing to couple

		//Walk the launched-baseline map {flightId => lastKnownATTACHEDCount}. Cut-off is
		//PER-FIGHTER: a single flight can hold both attached (tethered) and cut-off craft.
		//The baseline stores each flight's ATTACHED count from last sync; the shortfall
		//vs its CURRENT attached count = attached fighters that DIED in combat this turn
		//(landings already decremented the baseline; cut-offs are excluded because a
		//cut-off fighter is no longer attached). Those drive Direction 2. Rebuild the map
		//with refreshed attached counts, and remember each flight's id + spare capacity
		//for Direction 1's per-fighter cut-off distribution.
		$attachedFlights = array();   //[{fid, attachedNow}] flights with ≥1 attached craft, fill order
		$lostAttached    = 0;         //attached integrated craft that died this turn (Direction 2)
		$newLaunched     = array();
		foreach ((array)$ph->shadowLaunched as $fid => $baselineAttached){
			$fid = (int)$fid; $baselineAttached = max(0, (int)$baselineAttached);
			$flight = $gamedata->getShipById($fid);
			if (!($flight instanceof FighterFlight)){
				//Ship row gone entirely — its whole remaining attached baseline is a loss.
				$lostAttached += $baselineAttached;
				continue;
			}
			$attachedNow = self::countAttachedFightersInFlight($flight, $gamedata->turn);
			//Combat deaths since last sync = baselineAttached − attachedNow. This is
			//correct because at THIS point in the loop no NEW cut-offs exist yet (Direction
			//1 applies them AFTER this loop), and PRIOR cut-offs were already removed from
			//the baseline by the sync that created them. So the only way attachedNow can be
			//below the baseline here is a craft DYING. (Landings also lower the baseline, but
			//via decrementLaunchedIntegratedBaseline at dock time, not here.)
			$cutOffNow = self::countCutOffFighters($flight);
			$deaths = max(0, $baselineAttached - $attachedNow);
			$lostAttached += $deaths;
			if ($attachedNow > 0){
				$newLaunched[$fid] = $attachedNow;
				$attachedFlights[] = array('fid' => $fid, 'attached' => $attachedNow);
			} elseif ($cutOffNow > 0) {
				//No attached craft left, but cut-off craft remain in space — keep tracking
				//the flight id (baseline 0) so a later sync still sees it, but it's not in
				//$attachedFlights (nothing to cut off / lose from it).
				$newLaunched[$fid] = 0;
			}
			//else: flight fully gone → pruned (omitted from $newLaunched).
		}
		$ph->shadowLaunched = $newLaunched;

		//---- Direction 2: each lost ATTACHED integrated fighter destroys 1 structure box.
		//Per B5W the box is "marked destroyed" (PERMANENT). We model this by REDUCING the
		//Structure's maxhealth by 1 per loss — and NOTHING ELSE. Because
		//getRemainingHealth = maxhealth - totalDamage, lowering maxhealth by N already
		//drops remaining health by N (e.g. 40→38 max, 0 damage → 38/38 remaining). Adding
		//a separate damage DamageEntry on top would DOUBLE-count (38 max − 2 dmg = 36 —
		//the bug this replaced). SelfRepair heals damage but can't raise maxhealth, so the
		//box is gone for good. The cumulative reduction is tracked in $ph->shadowStructLost
		//(persisted in shadowIntegratedState, re-applied on every load since maxhealth
		//rebuilds fresh from the blueprint).
		//
		//Carrier death: Structure::isDestroyed only fires on a destroyed=true DamageEntry
		//(NOT on remaining<=0), so when the LAST box is consumed (maxhealth hits 0) we must
		//write ONE destroyed=true entry to actually kill the carrier via the normal fold.
		if ($lostAttached > 0){
			$struct = $ship->getStructureSystem(0);
			if ($struct){
				$applicable = min($lostAttached, (int)$struct->maxhealth);   //can't lose more boxes than exist
				$struct->maxhealth = max(0, (int)$struct->maxhealth - $applicable);
				$ph->shadowStructLost = (int)$ph->shadowStructLost + $applicable;

				//Carrier death when NO structure remains — checked on REMAINING health
				//(maxhealth - existing combat damage), not maxhealth alone, so a box loss
				//that pushes an already-damaged structure to 0 also kills the carrier.
				if ((int)$struct->getRemainingHealth() <= 0){
					$dmg = new DamageEntry(
						-1, $ship->id, -1, $gamedata->turn, $struct->id,
						0 /*damage*/, 0 /*armour*/, 0 /*shields*/, -1 /*fireorderid*/,
						true /*destroyed — last box consumed, carrier dies*/, false /*undestroyed*/,
						"Carrier lost its last integrated-fighter structure box", "Integrated", -1, -1
					);
					$dmg->updated = true;
					$struct->damage[] = $dmg;
				}
			}
			$ph->shadowAttached = max(0, (int)$ph->shadowAttached - $lostAttached);
		}

		//Recompute remaining structure AFTER Direction 2's damage so a fighter-loss
		//can cascade into a same-turn cut-off.
		$struct = $ship->getStructureSystem(0);
		$structRemaining = $struct ? max(0, (int)$struct->getRemainingHealth()) : 0;

		//---- Direction 1: if remaining structure < attached, cut off the difference.
		//Cut-off is PER-FIGHTER (not per-flight): with N integrated fighters in one
		//flight, dropping structure from 6→2 must cut off 4 INDIVIDUAL fighters in that
		//flight, each getting its own ShadowFighterCutOff crit (and its own CUT OFF badge).
		//Order (user 2026-06): HELD bay fighters first, then launched-in-space fighters.
		//Rationale: a fighter already deployed and under control should be the LAST to be
		//severed; the surplus that the carrier never had the structure to control are the
		//ones still sitting in the bay. (A combat-damaged carrier that launched up to its
		//free-box cap therefore keeps every launched fighter; only the un-launchable held
		//remainder is shed.) The earlier launched-first order cut off in-space fighters
		//that had just deployed within their structure budget — visibly wrong.
		$needCutOff = (int)$ph->shadowAttached - $structRemaining;
		if ($needCutOff > 0){
			//1a. HELD bay integrated fighters first — remove from hangarUsage (their tether
			//box is gone; nothing to fly, so no crit, just a vanished held fighter).
			$removed = self::removeHeldIntegratedFighters($ship, $needCutOff, $gamedata);
			$ph->shadowAttached = max(0, (int)$ph->shadowAttached - $removed);
			$ph->shadowCutOff   = (int)$ph->shadowCutOff + $removed;
			$needCutOff -= $removed;

			//1b. Launched-in-space attached fighters only if the held pool didn't cover the
			//deficit — distribute across flights' individual fighters. Each fighter cut off:
			//attached--, cutOff++, and the flight's tracked baseline (shadowLaunched[fid])
			//drops so next sync doesn't mistake the now-cut-off fighter for a death.
			if ($needCutOff > 0){
				foreach ($attachedFlights as $af){
					if ($needCutOff <= 0) break;
					$fid    = (int)$af['fid'];
					$flight = $gamedata->getShipById($fid);
					if (!($flight instanceof FighterFlight)) continue;
					$cut = self::applyCutOffToFighters($flight, $needCutOff, $gamedata);
					if ($cut > 0){
						$ph->shadowAttached = max(0, (int)$ph->shadowAttached - $cut);
						$ph->shadowCutOff   = (int)$ph->shadowCutOff + $cut;
						$needCutOff -= $cut;
						//Drop the cut-off fighters from this flight's attached baseline.
						if (isset($ph->shadowLaunched[$fid])){
							$ph->shadowLaunched[$fid] = max(0, (int)$ph->shadowLaunched[$fid] - $cut);
						}
					}
				}
			}
			//Any residual $needCutOff (more boxes lost than fighters exist) just means the
			//structure dropped below even the now-reduced attached count — fine, attached
			//can't go negative and the invariant still holds.
		}
	}

	/* Remove up to $count held (in-bay) integrated fighters from the ship's
	 * ShadowHangar(s) — used by Direction 1 when structure loss cuts off more
	 * fighters than are launched. Returns how many were actually removed. */
	private static function removeHeldIntegratedFighters(BaseShip $ship, $count, TacGamedata $gamedata){
		$count = (int)$count;
		if ($count <= 0) return 0;
		$removed = 0;
		foreach (self::collectShadowHangars($ship) as $sh){
			if ($removed >= $count) break;
			if (!is_array($sh->hangarUsage)) continue;
			$newUsage = array();
			foreach ($sh->hangarUsage as $entry){
				$cls = (string)($entry['phpclass'] ?? '');
				$isHeldIntegrated = ($cls === 'ShadowMediumFighterFlight')
					&& (int)($entry['dockedFlightId'] ?? 0) <= 0;
				if ($isHeldIntegrated && $removed < $count){
					$sz = (int)($entry['flightSize'] ?? 1);
					$take = min($sz, $count - $removed);
					$removed += $take;
					$sz -= $take;
					if ($sz > 0){ $entry['flightSize'] = $sz; $newUsage[] = $entry; }
					//emptied → dropped
				} else {
					$newUsage[] = $entry;
				}
			}
			$sh->hangarUsage = $newUsage;
		}
		return $removed;
	}

	/* Fighter Rails: just the FighterRail instances on a ship (a subset of
	 * collectHangars, since FighterRail extends Hangar). Used by the rail crit
	 * dedup / pickRailToDestroy and the shuttle-pool exclusion below. */
	public static function collectRails(BaseShip $ship): array{
		$rails = array();
		if (!isset($ship->systems) || !is_array($ship->systems)) return $rails;
		foreach ($ship->systems as $sys){
			if (!empty($sys->isRail)) $rails[] = $sys;
		}
		return $rails;
	}

	/* True if $ship mounts any FighterRail. Mirror of the client systems.js
	 * shipHasRail() so the shuttle-pool math stays in lockstep across the
	 * server/client divide. */
	public static function shipHasRail(BaseShip $ship): bool{
		foreach (self::collectRails($ship) as $r) return true;
		return false;
	}

	/* Lowercased set of fighter-category keys (e.g. 'light') that belong to
	 * this ship's rails. Rail-borne fighters auto-deploy to space at turn 1
	 * like any combat fighter, so their declared $ship->fighters capacity must
	 * be excluded from the default-shuttle leftover math (parallel to the
	 * catapult 'superheavy' exclusion). Returns an associative set for O(1)
	 * membership tests. */
	public static function railFighterCategories(BaseShip $ship): array{
		$cats = array();
		foreach (self::collectRails($ship) as $r){
			$cat = strtolower(trim((string)$r->hangarType));
			if ($cat !== '') $cats[$cat] = true;
		}
		return $cats;
	}

	/* ===================================================================== *
	 * LCV Rails (DockingCollar) — whole-ship dock/launch                     *
	 *                                                                       *
	 * An LCV is a full BaseShip (LCV extends MediumShip, hangarRequired      *
	 * 'LCVs'), NOT a FighterFlight. None of the FighterFlight stash pipeline *
	 * (hangarUsage occupancy, phpclass coalescing, escape buckets) applies.  *
	 * Docking removes the LCV's own ship row from the board and records the   *
	 * rail→LCV link in the rail's $lcvDocked note; launching resurrects the   *
	 * same ship at the carrier's hex/facing/speed. State persistence + the    *
	 * $removed restoration live in Hangar::generateIndividualNotes /          *
	 * onIndividualNotesLoaded (the 'lcvDocked' note).                         *
	 * ===================================================================== */

	/* All DockingCollar (LCV-rail) systems on a ship. */
	public static function collectLCVRails(BaseShip $ship): array{
		$rails = array();
		if (!isset($ship->systems) || !is_array($ship->systems)) return $rails;
		foreach ($ship->systems as $sys){
			if (!empty($sys->isLCVRail)) $rails[] = $sys;
		}
		return $rails;
	}

	/* True if $ship mounts any LCV rail. */
	public static function shipHasLCVRail(BaseShip $ship): bool{
		foreach (self::collectLCVRails($ship) as $r) return true;
		return false;
	}

	/* The LCV ship id docked on $rail, or null if the rail is empty. Reads the
	 * rail's persistent $lcvDocked link (set by onIndividualNotesLoaded). The
	 * optional $gamedata is unused here (the link is already hydrated) but kept
	 * for call-site symmetry with the can*/  /* helpers. */
	public static function lcvDockedOn(ShipSystem $rail, $gamedata = null): ?int{
		if (empty($rail->isLCVRail)) return null;
		if (!is_array($rail->lcvDocked)) return null;
		$id = (int)($rail->lcvDocked['shipId'] ?? 0);
		return $id > 0 ? $id : null;
	}

	/* Number of LCVs currently docked on $carrier (sum across all its rails).
	 * Drives the per-docked-LCV penalties (initiative -10/LCV, +1 turn cost/delay
	 * thrust per LCV). Counts a rail's occupant if the LCV ship still exists and
	 * is not damage-DESTROYED.
	 *
	 * IMPORTANT: a docked LCV is $removed (so isDestroyed() returns true — the
	 * Stage-7 docked-unit behaviour). We must NOT use isDestroyed() to exclude it
	 * or the penalty never applies (the same removed→isDestroyed trap that zeroed
	 * the fleet-list value). Only exclude a genuinely wrecked LCV — one whose
	 * PRIMARY structure is actually destroyed. */
	public static function dockedLCVCount(BaseShip $carrier, ?TacGamedata $gamedata = null): int{
		$n = 0;
		foreach (self::collectLCVRails($carrier) as $rail){
			$id = self::lcvDockedOn($rail);
			if ($id === null) continue;
			if ($gamedata){
				$lcv = $gamedata->getShipById($id);
				if (!$lcv) continue;
				$struct = method_exists($lcv, 'getStructureSystem') ? $lcv->getStructureSystem(0) : null;
				if ($struct && $struct->isDestroyed()) continue;   //genuinely wrecked, not just docked
			}
			$n++;
		}
		return $n;
	}

	/* True if $lcv is an LCV-class craft (uses an LCV rail). */
	public static function isLCVUnit($lcv): bool{
		if (!$lcv) return false;
		if ($lcv instanceof LCV) return true;
		return isset($lcv->hangarRequired) && strtolower(trim((string)$lcv->hangarRequired)) === 'lcvs';
	}

	/* Server-side mirror of movement.js getRemainingEngineThrust core for an
	 * LCV (engine output - thrustwasted - assignedThrust this turn). Used as a
	 * conservative backstop; the authoritative value is the client-supplied
	 * thrustLeft in the dock order (per design: client computes, server bounds-
	 * checks). Omits the rare weapon-thrust-boost / tractor-beam deductions that
	 * never apply to a docking LCV. */
	public static function lcvRemainingThrust($lcv, TacGamedata $gamedata): int{
		$rem = 0;
		if (!isset($lcv->systems) || !is_array($lcv->systems)) return 0;
		foreach ($lcv->systems as $sys){
			if ($sys->isDestroyed()) continue;
			if ($sys instanceof Engine)   $rem += (int)$sys->getOutput();
			if ($sys instanceof Thruster) $rem -= (int)$sys->thrustwasted;
		}
		foreach ($lcv->movement as $move){
			if ((int)$move->turn !== (int)$gamedata->turn) continue;
			if (!is_array($move->assignedThrust)) continue;
			if (!empty($move->preturn) && $move->type === 'speedchange') continue; //Engine Shorted's forced acceleration: paid by the offline engine (as in movement.js)
			foreach ($move->assignedThrust as $amt){ $rem -= (int)$amt; }
		}
		return $rem;
	}

	/* Can $lcv dock onto $rail of $carrier RIGHT NOW? Hard-gates the B5W
	 * conditions: rail free + alive, LCV is an LCV unit, carrier stationary,
	 * LCV ends its move in the carrier's hex, matching heading, and >=1 thrust
	 * unspent. $clientThrustLeft is the client's getRemainingEngineThrust for the
	 * LCV (per design); we also compute a server backstop and require BOTH to be
	 * >=1 so a stale/forged "plenty of thrust" client value can't override a
	 * server reading of zero. */
	public static function canLCVDock($rail, BaseShip $carrier, $lcv, $clientThrustLeft, TacGamedata $gamedata, &$reason = null): bool{
		if (empty($rail->isLCVRail)) { $reason = 'not an LCV rail'; return false; }
		if ($rail->isDestroyed())    { $reason = 'rail destroyed';  return false; }
		if (self::lcvDockedOn($rail) !== null) { $reason = 'rail already occupied'; return false; }
		if (!self::isLCVUnit($lcv))  { $reason = 'not an LCV';      return false; }
		if ($lcv->isDestroyed())     { $reason = 'LCV destroyed';   return false; }

		//Launch+land budget: one operation per rail per turn.
		$budget = max(0, (int)$rail->output - ((int)$rail->launchedThisTurn + (int)$rail->landedThisTurn));
		if ($budget <= 0) { $reason = 'rail already used this turn'; return false; }

		$carrierMove = $carrier->getLastMovement();
		$lcvMove     = $lcv->getLastMovement();
		if (!$carrierMove || !$lcvMove) { $reason = 'no movement'; return false; }

		//Carrier must be stationary (B5W: LCVs only dock to a stationary carrier).
		if ((int)$carrierMove->speed !== 0) { $reason = 'carrier not stationary'; return false; }

		//LCV must end its movement in the carrier's hex.
		if (!($carrierMove->position instanceof OffsetCoordinate)
			|| !($lcvMove->position instanceof OffsetCoordinate)
			|| !$lcvMove->position->equals($carrierMove->position)) {
			$reason = 'LCV not in carrier hex'; return false;
		}

		//Headings must match (rail lands craft that share the carrier's heading).
		if ((int)$lcvMove->heading !== (int)$carrierMove->heading) { $reason = 'heading mismatch'; return false; }

		//At least 1 thrust unspent. Require BOTH the client value and the server
		//backstop to clear, so neither a forged client value nor a server edge
		//case alone permits an illegal dock.
		$serverThrust = self::lcvRemainingThrust($lcv, $gamedata);
		if ((int)$clientThrustLeft < 1 || $serverThrust < 1) { $reason = 'no thrust left to dock'; return false; }

		return true;
	}

	/* Dock $lcv onto $rail. Removes the LCV from the board (its $removed flag is
	 * re-derived from the lcvDocked note on reload), records the rail→LCV link,
	 * applies landing-on-a-damaged-rail Structure damage, and charges the rail's
	 * land budget + the carrier's hangar-op crit. Returns true on success. */
	public static function performLCVDock($rail, BaseShip $carrier, $lcv, TacGamedata $gamedata): bool{
		$railDmg = max(0, (int)$rail->maxhealth - (int)$rail->getRemainingHealth());

		$lcv->removed = true;
		$lcv->removedTurn = $gamedata->turn;

		$rail->lcvDocked = array(
			'shipId'        => (int)$lcv->id,
			'dockTurn'      => (int)$gamedata->turn,
			'railDmgAtDock' => (int)$railDmg,
		);
		$rail->landedThisTurn += 1;

		//Landing on a DAMAGED rail deals the rail's sustained damage to the LCV's
		//Structure (B5W). Persisted DamageEntry, mirroring applyCatapultLandingDamage.
		if ($railDmg > 0) self::applyLCVStructureDamage($lcv, $railDmg, 'LCVLandingDamage', $gamedata);

		//Carrier takes the standard hangar-operations -20 initiative for the turn
		//it docks a craft (same as a fighter landing).
		self::applyHangarOperationsCrit($carrier, $gamedata);

		$note = new IndividualNote(
			-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $rail->id,
			'hangarDockEvent', 'LCV rail received LCV', $lcv->id . ':LCV:1'
		);
		Manager::insertIndividualNote($note);
		return true;
	}

	/* Can the LCV docked on $rail launch RIGHT NOW? */
	public static function canLCVLaunch($rail, BaseShip $carrier, TacGamedata $gamedata, &$reason = null): bool{
		if (empty($rail->isLCVRail)) { $reason = 'not an LCV rail'; return false; }
		if ($rail->isDestroyed())    { $reason = 'rail destroyed';  return false; }
		if (self::lcvDockedOn($rail) === null) { $reason = 'rail empty'; return false; }
		$budget = max(0, (int)$rail->output - ((int)$rail->launchedThisTurn + (int)$rail->landedThisTurn));
		if ($budget <= 0) { $reason = 'rail already used this turn'; return false; }
		return true;
	}

	/* Launch the LCV docked on $rail. Resurrects the LCV ship at the carrier's
	 * hex / heading / facing (forward, direction 0) / speed (B5W: a launched LCV
	 * inherits the carrier's facing and starting speed), re-inits its weapon data,
	 * clears the rail link, charges the launch budget, and applies the -10
	 * launch-initiative penalty. Returns the launched LCV id, or null. */
	public static function performLCVLaunch($rail, BaseShip $carrier, TacGamedata $gamedata){
		$lcvId = self::lcvDockedOn($rail);
		if ($lcvId === null) return null;
		$lcv = $gamedata->getShipById($lcvId);
		if (!$lcv) { $rail->lcvDocked = null; return null; }

		$lastMove = $carrier->getLastMovement();
		if (!$lastMove) return null;
		$spawnPos = $lastMove->position;
		$heading  = (int)$lastMove->heading;
		$facing   = (int)$lastMove->facing;   //direction 0 — forward, carrier facing
		$speed    = (int)$lastMove->speed;

		$lcv->removed = false;
		$lcv->removedTurn = null;
		$lcv->spawned = $gamedata->turn;

		$deployMove = new MovementOrder(null, "deploy", $spawnPos, 0, 0, $speed, $heading, $facing, false, $gamedata->turn, 0, 0);
		Manager::insertSingleMovement($gamedata->id, $lcv->id, $deployMove);

		//Re-init per-system data so weapons aren't left uncharged after relaunch
		//(mirrors performLaunch's setInitialSystemData loop for a fresh flight).
		self::reinitLaunchedShipSystems($lcv, $gamedata);

		$rail->lcvDocked = null;
		$rail->launchedThisTurn += 1;

		//B5W: an LCV suffers -10 initiative the turn it is launched.
		self::applyLCVLaunchCrit($lcv, $gamedata);

		$note = new IndividualNote(
			-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $rail->id,
			'hangarLaunchEvent', 'LCV rail launched LCV', $lcv->id . ':LCV:1'
		);
		Manager::insertIndividualNote($note);
		return $lcv->id;
	}

	/* End-of-turn: resolve the queued LCV dock order for $rail (if any). Validates
	 * via canLCVDock; a failed order is dropped with an audit note. */
	public static function processLCVDockOrders($rail, BaseShip $carrier, TacGamedata $gamedata): void{
		if (empty($rail->pendingLcvDockOrder)) return;
		if (!self::isFlowEnabled($gamedata->id)) { $rail->pendingLcvDockOrder = null; return; }

		foreach ($rail->pendingLcvDockOrder as $order){
			$shipId      = (int)($order['shipId'] ?? 0);
			$thrustLeft  = (int)($order['thrustLeft'] ?? 0);
			if ($shipId <= 0) continue;
			$lcv = $gamedata->getShipById($shipId);
			$reason = null;
			if (!$lcv || !self::canLCVDock($rail, $carrier, $lcv, $thrustLeft, $gamedata, $reason)){
				$fail = new IndividualNote(
					-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $rail->id,
					'hangarDockEvent', 'LCV dock failed', 'fail:' . $shipId . ':' . ($reason ?? 'unknown')
				);
				Manager::insertIndividualNote($fail);
				continue;
			}
			self::performLCVDock($rail, $carrier, $lcv, $gamedata);
			break;   //a rail holds one LCV — first valid order wins
		}
		$rail->pendingLcvDockOrder = null;   //consumed
	}

	/* Deployment-phase: resolve a queued LCV deploy-dock onto $rail immediately
	 * (the LCV starts the game docked, with no board position). Unlike the Firing-
	 * phase dock there are no stationary/hex/thrust conditions — the player is
	 * choosing where the LCV begins. Just mark the LCV removed and link it to the
	 * rail; the lcvDocked snapshot in generateIndividualNotes persists it, and
	 * onIndividualNotesLoaded re-applies $removed on the next load. A later launch
	 * follows the normal rail-launch rules (incl. the -10 init that turn). */
	public static function processLcvDeployStartTransfer(ShipSystem $rail, ?BaseShip $carrier, TacGamedata $gamedata): void{
		if (empty($rail->pendingLcvDeployStartTransfer)) { $rail->pendingLcvDeployStartTransfer = null; return; }
		if (empty($rail->isLCVRail)) { $rail->pendingLcvDeployStartTransfer = null; return; }

		//Seed the POST-side rail's lcvDocked from the DB counterpart so a rail that
		//already holds an LCV isn't silently overwritten (defensive — the client
		//only queues onto free rails).
		$dbShip = $gamedata->getShipById($carrier->id);
		if ($dbShip && is_array($dbShip->systems)) {
			foreach ($dbShip->systems as $dbSys) {
				if ((int)$dbSys->id !== (int)$rail->id) continue;
				if (is_array($dbSys->lcvDocked)) $rail->lcvDocked = $dbSys->lcvDocked;
				break;
			}
		}

		foreach ($rail->pendingLcvDeployStartTransfer as $order){
			$shipId = (int)($order['shipId'] ?? 0);
			if ($shipId <= 0) continue;
			if (self::lcvDockedOn($rail) !== null) break;   //rail already occupied
			$lcv = $gamedata->getShipById($shipId);
			if (!$lcv || !self::isLCVUnit($lcv)) continue;
			/* A deploy-docked LCV starts aboard, so it has to join the board on the same turn as
			   its carrier. Both being PLACED this turn is not enough - turn-1 and turn-2 units are
			   both placed on turn 1 (see validateDeployBayOrders for the same guard on the fighter
			   path). The client gate is the only other check on this route, so mirror it here.
			   ⚠️ REINFORCEMENTS_PLAN.md STAGE 7 - $dbShip, not $carrier. The POST-side carrier
			   carries no $arrivalTurn (plan trap 3) and so answers with its slot's deploy turn, not
			   the turn its jump point brings it in on - which would silently drop every deploy-dock
			   onto an arriving reinforcement carrier. Same fix as validateDeployBayOrders. */
			$turnShip = ($dbShip !== null) ? $dbShip : $carrier;
			if ($lcv->getTurnDeployed($gamedata) != $turnShip->getTurnDeployed($gamedata)) continue;

			$lcv->removed = true;
			$lcv->removedTurn = $gamedata->turn;
			$rail->lcvDocked = array(
				'shipId'        => (int)$lcv->id,
				'dockTurn'      => (int)$gamedata->turn,
				'railDmgAtDock' => 0,
			);
			$note = new IndividualNote(
				-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $rail->id,
				'hangarDeployStartEvent', 'LCV deploy-docked', $lcv->id . ':LCV:1'
			);
			Manager::insertIndividualNote($note);
			break;   //one LCV per rail
		}
		$rail->pendingLcvDeployStartTransfer = null;   //consumed
	}

	/* End-of-turn: resolve the queued LCV launch order for $rail (if any). */
	public static function processLCVLaunchOrders($rail, BaseShip $carrier, TacGamedata $gamedata): void{
		if (empty($rail->pendingLcvLaunchOrder)) return;
		if (!self::isFlowEnabled($gamedata->id)) { $rail->pendingLcvLaunchOrder = null; return; }

		foreach ($rail->pendingLcvLaunchOrder as $order){
			$reason = null;
			if (!self::canLCVLaunch($rail, $carrier, $gamedata, $reason)){
				$fail = new IndividualNote(
					-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $rail->id,
					'hangarLaunchEvent', 'LCV launch failed', 'fail:' . ($reason ?? 'unknown')
				);
				Manager::insertIndividualNote($fail);
				continue;
			}
			self::performLCVLaunch($rail, $carrier, $gamedata);
			break;   //one LCV per rail
		}
		$rail->pendingLcvLaunchOrder = null;   //consumed
	}

	/* Apply $amount Matter Structure damage to an LCV's Structure system, as a
	 * persisted DamageEntry (mirrors applyCatapultLandingDamage). $damageClass
	 * tags the source on the replay timeline. Returns true if the LCV is killed. */
	public static function applyLCVStructureDamage($lcv, $amount, string $damageClass, TacGamedata $gamedata): bool{
		$amount = (int)$amount;
		if ($amount <= 0) return false;
		$structure = method_exists($lcv, 'getStructureSystem') ? $lcv->getStructureSystem(0) : null;
		if (!$structure) return false;
		$remaining = (int)$structure->getRemainingHealth();
		$destroyed = ($amount >= $remaining);
		$dmg = new DamageEntry(
			-1, $lcv->id, -1, $gamedata->turn, $structure->id,
			$amount, 0, 0, -1, $destroyed, false, "", $damageClass
		);
		$dmg->updated = true;
		$structure->damage[] = $dmg;
		return $destroyed;
	}

	/* Re-init a relaunched ship's system data (weapons loaded, etc.) — the
	 * whole-ship analogue of performLaunch's per-fighter setInitialSystemData
	 * loop. Safe to call on a resurrected LCV that already has system data; it
	 * tops up start-loading so weapons aren't uncharged on the launch turn. */
	private static function reinitLaunchedShipSystems($ship, TacGamedata $gamedata): void{
		SystemData::initSystemData($gamedata->turn, $gamedata->id);
		foreach ($ship->systems as $sys){
			$sys->setInitialSystemData($ship);
			if ($sys instanceof Weapon){
				$load = $sys->getStartLoading();
				if ($load){
					$load->loading = $sys->loadingtime;   //fully loaded on launch
					SystemData::addDataForSystem($sys->id, 0, $ship->id, $load->toJSON());
				}
			}
		}
		Manager::insertSystemData(SystemData::getAndPurgeAllSystemData());
	}

	/* Apply the -50 launch-initiative penalty to a launched LCV, expiring next
	 * turn. Stamped as an LCVLaunchedThisTurn crit on the LCV's CnC (the LCV is a
	 * full ship; its initiative is governed by getInitiativebonus + criticals). */
	private static function applyLCVLaunchCrit($lcv, TacGamedata $gamedata): void{
		$cnc = $lcv->getSystemByName('CnC');
		if (!$cnc) {
			//Fallback: first non-structure system (LCVs are mostly one big PRIMARY).
			foreach ($lcv->systems as $s){ if (!($s instanceof Structure)){ $cnc = $s; break; } }
		}
		if (!$cnc) return;
		foreach ($cnc->criticals as $c){
			if ($c->phpclass === 'LCVLaunchedThisTurn' && $c->turn === $gamedata->turn) return; //idempotent
		}
		$crit = new LCVLaunchedThisTurn(-1, $lcv->id, $cnc->id, 'LCVLaunchedThisTurn', $gamedata->turn, $gamedata->turn + 1);
		$crit->updated = true;
		$cnc->criticals[] = $crit;
	}

	/* Destroyed-rail forced launch. When $rail (an LCV rail) is destroyed THIS
	 * turn and holds a docked LCV, the LCV is treated as launched (placed back on
	 * the board at the carrier's hex/heading/speed) and takes Structure damage =
	 * the rail's sustained damage + 2d10 Matter (rail fragments). Returns true if
	 * it fired (so criticalPhaseEffects skips the ordinary dock/launch path).
	 *
	 * Replay-safe via the cleared-lcvDocked idempotency (see loadOrRollLCVFrag):
	 * once the rail link is cleared + persisted, a scrub re-loads an empty rail
	 * and never re-enters, so the 2d10 is never re-rolled. */
	public static function onLCVRailDestroyed($rail, BaseShip $carrier, TacGamedata $gamedata): bool{
		if (empty($rail->isLCVRail)) return false;
		if (!$rail->isDestroyed()) return false;
		$lcvId = self::lcvDockedOn($rail);
		if ($lcvId === null) return false;
		$lcv = $gamedata->getShipById($lcvId);
		if (!$lcv){ $rail->lcvDocked = null; return true; }

		//Rail damage at the moment of destruction. A fully destroyed rail's
		//sustained damage is its whole maxhealth.
		$railDmg = max(0, (int)$rail->maxhealth - (int)$rail->getRemainingHealth());

		//Replay-deterministic 2d10 fragment roll (persist once, reuse on scrub).
		$frag = self::loadOrRollLCVFrag($lcv, $gamedata);

		//Forced launch placement (same as performLCVLaunch's placement, but the
		//LCV still takes the -10 launch penalty per the rail-escape rule).
		$lastMove = $carrier->getLastMovement();
		if ($lastMove){
			$lcv->removed = false;
			$lcv->removedTurn = null;
			$lcv->spawned = $gamedata->turn;
			$deployMove = new MovementOrder(null, "deploy", $lastMove->position, 0, 0,
				(int)$lastMove->speed, (int)$lastMove->heading, (int)$lastMove->facing, false, $gamedata->turn, 0, 0);
			Manager::insertSingleMovement($gamedata->id, $lcv->id, $deployMove);
			self::reinitLaunchedShipSystems($lcv, $gamedata);
			self::applyLCVLaunchCrit($lcv, $gamedata);
		}

		//Structure damage = rail's sustained damage + 2d10 Matter fragments.
		self::applyLCVStructureDamage($lcv, $railDmg + $frag, 'LCVRailFragments', $gamedata);

		$rail->lcvDocked = null;

		$note = new IndividualNote(
			-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $rail->id,
			'hangarLaunchEvent', 'LCV forced launch (rail destroyed)', $lcv->id . ':LCV:1:railDmg=' . $railDmg . ':frag=' . $frag
		);
		Manager::insertIndividualNote($note);
		return true;
	}

	/* 2d10 rail-fragment roll for a forced-launched LCV.
	 *
	 * Replay determinism is handled NOT by persisting the roll, but by the same
	 * idempotency the FighterRail escape uses: onLCVRailDestroyed /
	 * processLCVCarrierDestruction clear (and persist) the rail's lcvDocked link
	 * the first time they fire, so a later setCriticals sweep (replay scrub) re-
	 * loads an already-empty rail and never re-enters this path — the roll is
	 * never reached a second time. The per-request memo on $lcv guards the
	 * (rules-impossible) case of both the rail-destroyed and carrier-destroyed
	 * handlers touching the same LCV in one in-memory sweep. */
	private static function loadOrRollLCVFrag($lcv, TacGamedata $gamedata): int|float{
		if (isset($lcv->lcvFragRolledTurn) && (int)$lcv->lcvFragRolledTurn === (int)$gamedata->turn){
			return (int)$lcv->lcvFragRolledValue;
		}
		$frag = Dice::d(10, 2);
		$lcv->lcvFragRolledTurn  = (int)$gamedata->turn;
		$lcv->lcvFragRolledValue = (int)$frag;
		return $frag;
	}

	/* Carrier-destruction disposition of docked LCVs (Pass-3 sibling of
	 * processCarrierDestructionEscapes). When a carrier with docked LCVs is
	 * destroyed, each docked LCV is treated as launched (escapes) and takes the
	 * rail's sustained damage + 2d10 fragments — same as a destroyed rail. Called
	 * once per gamedata sweep from Criticals::setCriticals. */
	public static function processLCVCarrierDestruction(TacGamedata $gamedata): void{
		foreach ($gamedata->ships as $carrier){
			if (!($carrier instanceof BaseShip)) continue;
			if ($carrier instanceof FighterFlight) continue;
			if (empty($carrier->LCVCarrier)) continue;   //fast skip: only LCV carriers
			if (!$carrier->isDestroyed()) continue;
			foreach (self::collectLCVRails($carrier) as $rail){
				$lcvId = self::lcvDockedOn($rail);
				if ($lcvId === null) continue;
				$lcv = $gamedata->getShipById($lcvId);
				if (!$lcv){ $rail->lcvDocked = null; continue; }

				$railDmg = max(0, (int)$rail->maxhealth - (int)$rail->getRemainingHealth());
				$frag = self::loadOrRollLCVFrag($lcv, $gamedata);

				$lastMove = $carrier->getLastMovement();
				if ($lastMove){
					$lcv->removed = false;
					$lcv->removedTurn = null;
					$lcv->spawned = $gamedata->turn;
					$deployMove = new MovementOrder(null, "deploy", $lastMove->position, 0, 0,
						(int)$lastMove->speed, (int)$lastMove->heading, (int)$lastMove->facing, false, $gamedata->turn, 0, 0);
					Manager::insertSingleMovement($gamedata->id, $lcv->id, $deployMove);
					self::reinitLaunchedShipSystems($lcv, $gamedata);
					self::applyLCVLaunchCrit($lcv, $gamedata);
				}
				self::applyLCVStructureDamage($lcv, $railDmg + $frag, 'LCVRailFragments', $gamedata);
				$rail->lcvDocked = null;

				$note = new IndividualNote(
					-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $rail->id,
					'hangarLaunchEvent', 'LCV escaped destroyed carrier', $lcv->id . ':LCV:1:railDmg=' . $railDmg . ':frag=' . $frag
				);
				Manager::insertIndividualNote($note);
			}
		}
	}

	/* ===================================================================== *
	 * DOCKING BAY (WALKERS_OF_SIGMA_PLAN.md 3.14, Stage 16)                  *
	 *                                                                       *
	 * The LCV rail's whole-ship dock above, with a LIST instead of one slot  *
	 * and a box cost per ship. Rulings (user, 2026-09-11): a ship docks on   *
	 * the LCV-rail conditions; each class has its own per-turn launch rate   *
	 * (2 Scribes, 1 Pathfinder or Guideship - launches and recoveries        *
	 * together); partial bay damage never removes a docked ship, while a bay or *
	 * carrier destroyed forces each one out with the bay's damage + 2d10.    *
	 * The Waymarker's two-turn procedure (3.14a) is deferred.                *
	 *                                                                       *
	 * ⚠️ A relaunched ship is NOT re-initialised the way performLCVLaunch    *
	 * re-inits an LCV. System data loads as the latest row at or before the  *
	 * turn, so a docked ship keeps exactly the state it docked with - and    *
	 * the re-init tops every Weapon to loadingtime, which on a Walker hull   *
	 * would reset an Energy Draining Mine's STORE (its turnsloaded is the    *
	 * mine count, WALKERS_OF_SIGMA_PLAN.md Stage 6).                         *
	 * ===================================================================== */

	/* Boxes the whole ships docked in $bay occupy. 0 for anything that is not a Docking Bay.
	 * ⭐ Stage 19: a Waymarker riding the hull mid-manoeuvre counts HERE, not only once it is
	 * inside. The boxes are reserved from the moment the order resolves (plan 3.14a) - otherwise a
	 * player attaches one on turn N and fills the bay with Mapmakers before it arrives on N+1. This
	 * is the single choke point every capacity question goes through, so reserving here reserves
	 * everywhere: effectiveCapacity, bayFreeBoxesForShips and the client's twin all read it. */
	public static function dockedShipBoxes(ShipSystem $bay): int{
		if (empty($bay->isDockingBay)) return 0;
		$n = 0;
		if (is_array($bay->shipsDocked)) foreach ($bay->shipsDocked as $entry) $n += (int)($entry['boxes'] ?? 0);
		if (is_array($bay->shipsAttaching)) foreach ($bay->shipsAttaching as $entry) $n += (int)($entry['boxes'] ?? 0);
		return $n;
	}

	/* Boxes one ship of this class costs - its unitSize, exactly as for a superheavy fighter (D18). */
	public static function bayShipBoxes($ship): int{
		return (int)ceil(self::boxesPerCraftForClass((string)$ship->phpclass));
	}

	/* May $bay take a ship of $phpclass at all? */
	public static function bayDocksShipClass($bay, $phpclass, &$reason = null): bool{
		if (empty($bay->isDockingBay) || !in_array($phpclass, $bay->dockableShipClasses, true)) {
			$reason = 'not dockable in this bay'; return false;
		}
		return true;
	}

	/* WALKERS_OF_SIGMA_PLAN.md 3.14a (Stage 19). Does this class use the TWO-TURN procedure - one
	 * turn riding the carrier's aft on `attached`, then in or out on the turn after? The Waymarker
	 * is 24 boxes and the whole of the bay, and the rules give it two turns each way.
	 * ⚠️ A CLASS QUESTION, NOT A SIZE ONE. It is deliberately not derived from box cost: a future
	 * 24-box hull that docks in one turn would silently inherit the ride. */
	public static function bayShipIsTwoTurn($phpclass): bool{
		return in_array((string)$phpclass, DockingBay::TWO_TURN_SHIP_CLASSES, true);
	}

	/* The ship riding $carrier's aft in the middle of a Docking Bay manoeuvre, or null - the reader
	 * every other Stage 19 rule asks. Cheap by construction: `hasAttached` is empty on every unit in
	 * virtually every game, so the whole question costs one array test before anything else happens.
	 * ⭐ IT TELLS A DOCKING RIDE FROM A BOARDING ACTION, which `attached` alone cannot: a breaching
	 * pod and a docking Waymarker are the same state to the movement mirror, the tooltip and
	 * mathlib. The bay's own shipsAttaching list is the discriminator. */
	public static function attachedBayShipFor($carrier, TacGamedata $gamedata){
		if (!$carrier || empty($carrier->hasAttached) || !is_array($carrier->systems)) return null;
		foreach ($carrier->systems as $bay){
			if (empty($bay->isDockingBay) || empty($bay->shipsAttaching)) continue;
			foreach ($bay->shipsAttaching as $entry){
				$id = (int)($entry['shipId'] ?? 0);
				if ($id <= 0 || !isset($carrier->hasAttached[$id])) continue;
				$rider = $gamedata ? $gamedata->getShipById($id) : null;
				if ($rider && !$rider->isDestroyed()) return $rider;
			}
		}
		return null;
	}

	/* The bay of $carrier that is riding $riderId, or null. */
	public static function attachingBayFor($carrier, ?int $riderId){
		if (!$carrier || !is_array($carrier->systems)) return null;
		foreach ($carrier->systems as $bay){
			if (empty($bay->isDockingBay) || empty($bay->shipsAttaching)) continue;
			foreach ($bay->shipsAttaching as $entry){
				if ((int)($entry['shipId'] ?? 0) === (int)$riderId) return $bay;
			}
		}
		return null;
	}

	/* Is $ship itself riding a carrier in the middle of a Docking Bay manoeuvre? Returns the CARRIER
	 * or null. The mirror of attachedBayShipFor, asked from the rider's side - which is what the
	 * fire withdrawal and the status banner need. */
	public static function bayCarrierAttachedTo(BaseShip $ship, ?TacGamedata $gamedata){
		if (!$ship || empty($ship->attached) || !$gamedata) return null;
		foreach (array_keys($ship->attached) as $hostId){
			$host = $gamedata->getShipById((int)$hostId);
			if (!$host) continue;
			if (self::attachingBayFor($host, $ship->id) !== null) return $host;
		}
		return null;
	}

	/* ⭐ THE LEAST DAMAGED OF FRONT AND AFT, by REMAINING STRUCTURE BOXES (user ruling 2026-09-12).
	 * Not by proportion and not by damage taken: the raw count is what the player reads off the ship
	 * window, and on a Waymarker (Front 60, Aft 56) it means an undamaged hull takes the hit forward
	 * and swings aft only once the bow is five boxes worse off. Ties go FORWARD, which is the same
	 * side an undamaged hull picks, so the rule never changes answer for an unhurt Waymarker.
	 * Falls back to the Primary section (0) if a hull somehow has neither - getStructureSystem's own
	 * fallback, and the one location every hull is guaranteed to have. */
	public static function leastDamagedFrontOrAft($ship): int{
		$front = $ship->getStructureSystem(1);
		$aft   = $ship->getStructureSystem(2);
		$fHp = ($front && !$front->isDestroyed()) ? (int)$front->getRemainingHealth() : -1;
		$aHp = ($aft   && !$aft->isDestroyed())   ? (int)$aft->getRemainingHealth()   : -1;
		if ($fHp < 0 && $aHp < 0) return 0;
		return ($aHp > $fHp) ? 2 : 1;
	}

	/* Free boxes a SHIP could use: remaining health, less the ships already aboard and every
	 * fighter box (occupiedBoxes, which also counts sibling bays' occupancy placed here). */
	public static function bayFreeBoxesForShips(ShipSystem $bay, $carrier){
		return max(0, (int)$bay->getRemainingHealth() - self::dockedShipBoxes($bay) - self::occupiedBoxes($bay, $carrier));
	}

	/* Ships of $phpclass that may still launch or be recovered this turn, launches and recoveries
	 * together. The type lock keeps a turn to one class, so a single counter serves. */
	public static function bayShipRateLeft(ShipSystem $bay, string $phpclass){
		$rate = isset($bay->shipLaunchRates[$phpclass]) ? (int)$bay->shipLaunchRates[$phpclass] : 0;
		return max(0, $rate - (int)$bay->shipsMovedThisTurn);
	}

	public static function findBayShipEntry($bay, $shipId){
		if (!is_array($bay->shipsDocked)) return null;
		foreach ($bay->shipsDocked as $i => $entry) {
			if ((int)($entry['shipId'] ?? 0) === (int)$shipId) return $i;
		}
		return null;
	}

	/* The DB-loaded twin of a POST-side bay, or null. Deployment resolves on the POST side, whose
	 * systems never loaded their notes. */
	public static function dbCounterpartBay($bay, $carrier, TacGamedata $gamedata){
		$dbShip = $gamedata->getShipById($carrier->id);
		if (!$dbShip || !is_array($dbShip->systems)) return null;
		foreach ($dbShip->systems as $sys) {
			if ((int)$sys->id === (int)$bay->id && !empty($sys->isDockingBay)) return $sys;
		}
		return null;
	}

	/* May $docker dock into $bay RIGHT NOW? The LCV-rail conditions (canLCVDock) plus the box
	 * arithmetic, the box-priced launch rate and the one-type-per-turn lock. */
	public static function canBayShipDock(ShipSystem $bay, BaseShip $carrier, $docker, int $clientThrustLeft, TacGamedata $gamedata, &$reason = null): bool{
		if (empty($bay->isDockingBay))                     { $reason = 'not a docking bay'; return false; }
		if ($bay->isDestroyed())                           { $reason = 'bay destroyed'; return false; }
		if ($docker instanceof FighterFlight)              { $reason = 'not a ship'; return false; }
		if ((int)$docker->id === (int)$carrier->id)        { $reason = 'cannot dock into itself'; return false; }
		if (!self::bayDocksShipClass($bay, $docker->phpclass, $reason)) return false;
		if ($docker->isDestroyed())                        { $reason = 'ship destroyed or already docked'; return false; }
		if ((int)$docker->team !== (int)$carrier->team)    { $reason = 'not a friendly carrier'; return false; }
		if ($bay->shipTypeThisTurn !== null && $bay->shipTypeThisTurn !== $docker->phpclass) {
			$reason = 'bay already used by another craft type this turn'; return false;
		}
		$boxes = self::bayShipBoxes($docker);
		if (self::bayShipRateLeft($bay, (string)$docker->phpclass) < 1) { $reason = 'launch rate exceeded'; return false; }

		$carrierMove = $carrier->getLastMovement();
		$dockerMove  = $docker->getLastMovement();
		if (!$carrierMove || !$dockerMove)                 { $reason = 'no movement'; return false; }
		if ((int)$carrierMove->speed !== 0)                { $reason = 'carrier not stationary'; return false; }
		if (!($carrierMove->position instanceof OffsetCoordinate)
			|| !($dockerMove->position instanceof OffsetCoordinate)
			|| !$dockerMove->position->equals($carrierMove->position)) {
			$reason = 'ship not in carrier hex'; return false;
		}
		if ((int)$dockerMove->heading !== (int)$carrierMove->heading) { $reason = 'heading mismatch'; return false; }
		//Both the client's figure and the server backstop must clear, as for an LCV.
		if ((int)$clientThrustLeft < 1 || self::lcvRemainingThrust($docker, $gamedata) < 1) {
			$reason = 'no thrust left to dock'; return false;
		}
		if ($boxes > self::bayFreeBoxesForShips($bay, $carrier)) { $reason = 'bay full'; return false; }
		return true;
	}

	public static function performBayShipDock(ShipSystem $bay, BaseShip $carrier, $docker, TacGamedata $gamedata): void{
		$boxes = self::bayShipBoxes($docker);
		/* Stage 19: a Waymarker does not go in this turn. It grabs the carrier's aft and rides there
		   for a turn (plan 3.14a); completeBayShipAttachments finishes the job next turn. The boxes
		   are claimed NOW either way - dockedShipBoxes counts shipsAttaching. */
		if (self::bayShipIsTwoTurn($docker->phpclass)){
			self::beginBayShipAttach($bay, $carrier, $docker, 'in', $boxes, $gamedata);
			return;
		}
		$docker->removed = true;
		$docker->removedTurn = $gamedata->turn;
		$bay->shipsDocked[] = array(
			'shipId'   => (int)$docker->id,
			'phpclass' => (string)$docker->phpclass,
			'boxes'    => $boxes,
			'dockTurn' => (int)$gamedata->turn,
		);
		$bay->shipsMovedThisTurn++;
		$bay->shipTypeThisTurn = (string)$docker->phpclass;
		self::applyHangarOperationsCrit($carrier, $gamedata);
		Manager::insertIndividualNote(new IndividualNote(
			-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $bay->id,
			'hangarDockEvent', 'Docking bay received ship', $docker->id . ':SHIP:1'
		));
	}

	/* End of turn: every queued ship dock, each validated on its own - a bay holds a list. */
	public static function processBayShipDockOrders(ShipSystem $bay, BaseShip $carrier, TacGamedata $gamedata): void{
		if (empty($bay->pendingBayShipDockOrder)) return;
		if (!self::isFlowEnabled($gamedata->id)) { $bay->pendingBayShipDockOrder = null; return; }
		foreach ($bay->pendingBayShipDockOrder as $order) {
			$shipId = (int)($order['shipId'] ?? 0);
			if ($shipId <= 0) continue;
			$docker = $gamedata->getShipById($shipId);
			$reason = null;
			if (!$docker || !self::canBayShipDock($bay, $carrier, $docker, (int)($order['thrustLeft'] ?? 0), $gamedata, $reason)) {
				Manager::insertIndividualNote(new IndividualNote(
					-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $bay->id,
					'hangarDockEvent', 'Docking bay ship dock failed', 'fail:' . $shipId . ':' . ($reason ?? 'unknown')
				));
				continue;
			}
			self::performBayShipDock($bay, $carrier, $docker, $gamedata);
		}
		$bay->pendingBayShipDockOrder = null;   //consumed (the type lock is latched separately)
	}

	public static function canBayShipLaunch(ShipSystem $bay, BaseShip $carrier, $shipId, TacGamedata $gamedata, &$reason = null): bool{
		if ($bay->isDestroyed()) { $reason = 'bay destroyed'; return false; }
		$idx = self::findBayShipEntry($bay, $shipId);
		if ($idx === null) { $reason = 'not aboard'; return false; }
		$entry = $bay->shipsDocked[$idx];
		//Never out the turn it came in: a Firing-phase dock resolves in this same pass, just ahead of
		//the launches. A DEPLOYMENT dock carries the turn number too but happened before this turn's
		//Firing phase - the ship started the battle aboard - so it is exempt.
		if ((int)($entry['dockTurn'] ?? 0) >= (int)$gamedata->turn && empty($entry['deploy'])) {
			$reason = 'docked this turn'; return false;
		}
		$cls = (string)($entry['phpclass'] ?? '');
		if ($bay->shipTypeThisTurn !== null && $bay->shipTypeThisTurn !== $cls) {
			$reason = 'bay already used by another craft type this turn'; return false;
		}
		if (self::bayShipRateLeft($bay, $cls) < 1) { $reason = 'launch rate exceeded'; return false; }
		return true;
	}

	/* Resurrect a docked ship at the carrier's hex, heading, facing and speed - performLCVLaunch's
	 * placement. See the section note for why it is not re-initialised. */
	private static function resurrectAtCarrier(?BaseShip $docker, $carrier, TacGamedata $gamedata): bool{
		$lastMove = $carrier->getLastMovement();
		if (!$lastMove) return false;
		$docker->removed = false;
		$docker->removedTurn = null;
		$docker->spawned = $gamedata->turn;
		$deployMove = new MovementOrder(null, "deploy", $lastMove->position, 0, 0,
			(int)$lastMove->speed, (int)$lastMove->heading, (int)$lastMove->facing, false, $gamedata->turn, 0, 0);
		Manager::insertSingleMovement($gamedata->id, $docker->id, $deployMove);
		return true;
	}

	public static function performBayShipLaunch(ShipSystem $bay, BaseShip $carrier, $shipId, TacGamedata $gamedata){
		$idx = self::findBayShipEntry($bay, $shipId);
		if ($idx === null) return null;
		$entry = $bay->shipsDocked[$idx];
		$docker = $gamedata->getShipById($shipId);
		if (!$docker) { array_splice($bay->shipsDocked, $idx, 1); return null; }
		if (!self::resurrectAtCarrier($docker, $carrier, $gamedata)) return null;
		array_splice($bay->shipsDocked, $idx, 1);
		/* Stage 19: a Waymarker comes OUT onto the carrier's aft, not onto the board. It is on the
		   map again from this moment - visible, shootable, steered by the Traveler - and separates
		   at the end of NEXT turn, which is where its launch initiative penalty is paid too (it has
		   nothing of its own to decide while it is still attached).
		   ⚠️ BEFORE the rate and type-lock bookkeeping below, not after: beginBayShipAttach does its
		   own, so running both would spend two of the bay's slots on one ship. */
		if (self::bayShipIsTwoTurn($entry['phpclass'] ?? $docker->phpclass)){
			self::beginBayShipAttach($bay, $carrier, $docker, 'out', (int)($entry['boxes'] ?? self::bayShipBoxes($docker)), $gamedata);
			Manager::insertIndividualNote(new IndividualNote(
				-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $bay->id,
				'hangarLaunchEvent', 'Docking bay began two-turn launch', $docker->id . ':SHIP:1'
			));
			return $docker->id;
		}
		$bay->shipsMovedThisTurn++;
		$bay->shipTypeThisTurn = (string)($entry['phpclass'] ?? $docker->phpclass);
		self::applyLCVLaunchCrit($docker, $gamedata);   //-50 initiative the turn it launches
		Manager::insertIndividualNote(new IndividualNote(
			-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $bay->id,
			'hangarLaunchEvent', 'Docking bay launched ship', $docker->id . ':SHIP:1'
		));
		return $docker->id;
	}

	public static function processBayShipLaunchOrders(ShipSystem $bay, BaseShip $carrier, TacGamedata $gamedata): void{
		if (empty($bay->pendingBayShipLaunchOrder)) return;
		if (!self::isFlowEnabled($gamedata->id)) { $bay->pendingBayShipLaunchOrder = null; return; }
		foreach ($bay->pendingBayShipLaunchOrder as $order) {
			$shipId = (int)($order['shipId'] ?? 0);
			if ($shipId <= 0) continue;
			$reason = null;
			if (!self::canBayShipLaunch($bay, $carrier, $shipId, $gamedata, $reason)) {
				Manager::insertIndividualNote(new IndividualNote(
					-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $bay->id,
					'hangarLaunchEvent', 'Docking bay ship launch failed', 'fail:' . $shipId . ':' . ($reason ?? 'unknown')
				));
				continue;
			}
			self::performBayShipLaunch($bay, $carrier, $shipId, $gamedata);
		}
		$bay->pendingBayShipLaunchOrder = null;
	}

	/* Deployment: ships that START the game aboard. Resolved immediately, on the POST-side bay
	 * (already seeded with the DB bay's ships by DockingBay::generateIndividualNotes). No launch
	 * rate and no type lock - a deploy-dock is neither a launch nor a recovery. The fighter half of
	 * the bay is read off the DB twin, because the POST-side bay's hangarUsage is still empty here.
	 * Same-slot and same-arrival-turn, as the fighter path (validateDeployBayOrders) requires. */
	public static function processBayShipDeployStartTransfer($bay, $carrier, TacGamedata $gamedata, ?array $orders): void{
		if (empty($bay->isDockingBay) || !is_array($orders)) return;
		$dbShip = $gamedata->getShipById($carrier->id);
		$dbBay  = self::dbCounterpartBay($bay, $carrier, $gamedata);
		$turnShip = $dbShip ? $dbShip : $carrier;   //the POST-side carrier has no $arrivalTurn (REINFORCEMENTS trap 3)
		$remaining    = (int)($dbBay ? $dbBay->getRemainingHealth() : $bay->getRemainingHealth());
		$fighterBoxes = $dbBay ? self::occupiedBoxes($dbBay, $dbShip) : 0;

		foreach ($orders as $order) {
			$shipId = (int)($order['shipId'] ?? 0);
			if ($shipId <= 0) continue;
			$docker = $gamedata->getShipById($shipId);
			$reason = null;
			if (!$docker || $docker instanceof FighterFlight) {
				$reason = 'not a ship';
			} else if (!self::bayDocksShipClass($bay, $docker->phpclass, $reason)) {
				//reason set
			} else if ((int)$docker->slot !== (int)$turnShip->slot || (int)$docker->userid !== (int)$turnShip->userid) {
				$reason = 'not the same fleet';
			} else if ($docker->getTurnDeployed($gamedata) != $turnShip->getTurnDeployed($gamedata)) {
				$reason = 'does not arrive with the carrier';
			} else if (self::findBayShipEntry($bay, $shipId) !== null) {
				$reason = 'already aboard';
			} else if (self::bayShipBoxes($docker) > $remaining - self::dockedShipBoxes($bay) - $fighterBoxes) {
				$reason = 'bay full';
			}
			if ($reason !== null) {
				Manager::insertIndividualNote(new IndividualNote(
					-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $bay->id,
					'hangarDeployStartEvent', 'Docking bay deploy-dock failed', 'fail:' . $shipId . ':' . $reason
				));
				continue;
			}
			$docker->removed = true;
			$docker->removedTurn = $gamedata->turn;
			$bay->shipsDocked[] = array(
				'shipId'   => (int)$docker->id,
				'phpclass' => (string)$docker->phpclass,
				'boxes'    => self::bayShipBoxes($docker),
				'dockTurn' => (int)$gamedata->turn,
				'deploy'   => true,   //started aboard - may launch this very turn (canBayShipLaunch)
			);
			Manager::insertIndividualNote(new IndividualNote(
				-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $bay->id,
				'hangarDeployStartEvent', 'Docking bay deploy-docked ship', $docker->id . ':SHIP:1'
			));
		}
	}

	/* Put one docked ship back on the board with the bay's damage + 2d10 to Structure and the -50
	 * launch initiative - the LCV rail's destroyed-rail / destroyed-carrier rule (user ruling). The
	 * 2d10 is replay-safe for the same reason the rail's is: the list is cleared and persisted the
	 * first time, so a later sweep never finds the ship aboard to roll for again. */
	private static function forceBayShipOut($bay, $carrier, $entry, TacGamedata $gamedata, string $why): void{
		$docker = $gamedata->getShipById((int)($entry['shipId'] ?? 0));
		if (!$docker) return;
		$bayDmg = max(0, (int)$bay->maxhealth - (int)$bay->getRemainingHealth());
		$frag = self::loadOrRollLCVFrag($docker, $gamedata);
		if (self::resurrectAtCarrier($docker, $carrier, $gamedata)) self::applyLCVLaunchCrit($docker, $gamedata);
		self::applyLCVStructureDamage($docker, $bayDmg + $frag, 'LCVRailFragments', $gamedata);
		Manager::insertIndividualNote(new IndividualNote(
			-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $bay->id,
			'hangarLaunchEvent', $why, $docker->id . ':SHIP:1:bayDmg=' . $bayDmg . ':frag=' . $frag
		));
	}

	/* =====================================================================================
	 * WALKERS_OF_SIGMA_PLAN.md 3.14a (Stage 19) - THE WAYMARKER'S TWO-TURN PROCEDURE
	 * =====================================================================================
	 * The only genuinely new idea in the Docking Bay, and the user's own suggestion for it: FV
	 * already has a "riding on a host, not inside it" state, and it is `attached`. A Waymarker
	 * spends one whole turn clamped to the Traveler's AFT (location 2) before it goes in, and one
	 * whole turn clamped there after it comes out.
	 *
	 * THE SEQUENCE, both ways round. Turn N: the order resolves in the critical phase and the
	 * Waymarker takes hold of the aft (a launch also puts it back on the map at that moment). Turn
	 * N+1: it rides - no movement of its own, no fire (Firing::withdrawFireFromDockingRiders), and
	 * the carrier's aft hits roll on it (Weapon::damageOneSheet) - and at the END of that turn it
	 * goes in, or lets go and is a free ship again from turn N+2.
	 *
	 * WHAT THE RIDE GIVES US FOR NOTHING. Movement is mirrored by MovementGamePhase::advance and
	 * Movement::setPreturnMovementStatusForShip; the client already refuses to plot a move for an
	 * attached unit (movement.js, five sites); the pair is never rammed by its host, and mathlib's
	 * same-hex bearing already knows the shape. Nothing here re-implements any of that.
	 *
	 * WHAT IT DOES NOT GIVE US. `attached` means BOARDING everywhere else in the tree - the map
	 * tooltip says "Ship is being boarded!", the CnC runs pod detach/destroy logic over
	 * `hasAttached`, and Firing spills shots from an attached FLIGHT onto its host. So THIS list is
	 * the discriminator (attachedBayShipFor), and every Stage 19 rule asks it, never `attached`.
	 *
	 * THE LINK ITSELF LIVES IN THE CARRIER'S CnC NOTES, not here. `Attached` / `Detached` notes are
	 * what CnC::onIndividualNotesLoaded replays into ->attached / ->hasAttached on every load,
	 * exactly as a breaching pod's are; shipsAttaching only records that the ride is a DOCKING one.
	 * Keeping the two halves separate is what lets a rider that got detached by something else (an
	 * aft Structure kill, the boarding sweep) be noticed as an ABORT rather than completed. */

	/* Clamp $docker to $carrier's aft and open a two-turn manoeuvre. $dir is 'in' (docking) or
	 * 'out' (launching); the entry's boxes stay claimed for the whole ride either way. */
	private static function beginBayShipAttach(ShipSystem $bay, BaseShip $carrier, $docker, string $dir, int $boxes, TacGamedata $gamedata): void{
		/* Facing offset 0, and it is a fact rather than a simplification: canBayShipDock requires the
		   docking ship to share the carrier's heading, and a launch puts it out on the carrier's own
		   heading (resurrectAtCarrier). The movement mirror adds this offset to the host's facing
		   every turn, so anything else would spin the rider as the Traveler manoeuvred. */
		$docker->attached[$carrier->id] = 2;          //aft
		$docker->attachedFacing[$carrier->id] = 0;
		$carrier->hasAttached[$docker->id] = 2;
		$carrier->hasAttachedFacing[$docker->id] = 0;

		$cnc = $carrier->getSystemByName('CnC');
		if ($cnc){
			Manager::insertIndividualNote(new IndividualNote(
				-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $cnc->id,
				'Attached', 'Attached', $docker->id . '=>2:0'
			));
		}

		$bay->shipsAttaching[] = array(
			'shipId'    => (int)$docker->id,
			'phpclass'  => (string)$docker->phpclass,
			'boxes'     => (int)$boxes,
			'startTurn' => (int)$gamedata->turn,
			'dir'       => ($dir === 'out') ? 'out' : 'in',
		);
		$bay->shipsMovedThisTurn++;
		$bay->shipTypeThisTurn = (string)$docker->phpclass;
		self::applyHangarOperationsCrit($carrier, $gamedata);
		Manager::insertIndividualNote(new IndividualNote(
			-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $bay->id,
			'hangarDockEvent', 'Docking bay began two-turn manoeuvre', $docker->id . ':SHIP:1:' . $dir
		));
	}

	/* Release the clamp. Writes the `Detached` note the CnC replays, and clears both sides in
	 * memory so the rest of THIS resolution pass already sees a free ship. */
	private static function releaseBayShipAttach($carrier, $docker, TacGamedata $gamedata): void{
		unset($docker->attached[$carrier->id], $docker->attachedFacing[$carrier->id]);
		unset($carrier->hasAttached[$docker->id], $carrier->hasAttachedFacing[$docker->id]);
		$cnc = $carrier->getSystemByName('CnC');
		if ($cnc){
			Manager::insertIndividualNote(new IndividualNote(
				-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $cnc->id,
				'Detached', 'Detached', $docker->id . '=>Detach'
			));
		}
	}

	/* Second half of every two-turn manoeuvre, run from DockingBay::criticalPhaseEffects BEFORE this
	 * turn's fresh orders - it is last turn's business, and finishing a launch frees the boxes the
	 * bay needs to accept anything new.
	 *
	 * AN ENTRY WHOSE RIDER IS NO LONGER ATTACHED IS AN ABORT, NOT A COMPLETION. CnC's boarding
	 * sweep writes a `Detached` note when the host's structure at that location dies, and a
	 * destroyed rider leaves the link behind - in both cases the manoeuvre simply stops, the boxes
	 * are released, and a Waymarker that was on its way IN stays on the board where it is. */
	public static function completeBayShipAttachments(ShipSystem $bay, BaseShip $carrier, TacGamedata $gamedata): void{
		if (empty($bay->isDockingBay) || empty($bay->shipsAttaching)) return;
		$kept = array();
		foreach ($bay->shipsAttaching as $entry){
			$shipId = (int)($entry['shipId'] ?? 0);
			$docker = $shipId > 0 ? $gamedata->getShipById($shipId) : null;
			$dir = ((($entry['dir'] ?? 'in')) === 'out') ? 'out' : 'in';

			if (!$docker || $docker->isDestroyed() || !isset($docker->attached[$carrier->id])){
				if ($docker && isset($docker->attached[$carrier->id])) self::releaseBayShipAttach($carrier, $docker, $gamedata);
				Manager::insertIndividualNote(new IndividualNote(
					-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $bay->id,
					'hangarDockEvent', 'Docking bay manoeuvre aborted', 'fail:' . $shipId . ':rider no longer attached'
				));
				continue;   //boxes released by dropping the entry
			}

			//Still riding: it separates or goes in at the END of the turn AFTER the one it started.
			if ((int)($entry['startTurn'] ?? 0) >= (int)$gamedata->turn){ $kept[] = $entry; continue; }

			/* The bay is busy with this rider for the whole completion turn too, so the manoeuvre
			   costs the type lock and one launch-rate slot on BOTH turns. That is the rule the bay
			   already applies to every other craft ("one type per turn"), simply lasting as long as
			   the manoeuvre does. */
			$bay->shipsMovedThisTurn++;
			$bay->shipTypeThisTurn = (string)($entry['phpclass'] ?? $docker->phpclass);

			self::releaseBayShipAttach($carrier, $docker, $gamedata);

			if ($dir === 'in'){
				$docker->removed = true;
				$docker->removedTurn = (int)$gamedata->turn;
				$bay->shipsDocked[] = array(
					'shipId'   => (int)$docker->id,
					'phpclass' => (string)$docker->phpclass,
					'boxes'    => (int)($entry['boxes'] ?? self::bayShipBoxes($docker)),
					'dockTurn' => (int)$gamedata->turn,
				);
				Manager::insertIndividualNote(new IndividualNote(
					-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $bay->id,
					'hangarDockEvent', 'Docking bay received ship', $docker->id . ':SHIP:1'
				));
			} else {
				/* The -50 initiative for launching is paid HERE, the turn it first steers itself.
				   Spending it on the attach turn would have bought nothing: an attached unit plots
				   no movement of its own and its initiative decides nothing. */
				self::applyLCVLaunchCrit($docker, $gamedata);
				Manager::insertIndividualNote(new IndividualNote(
					-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $bay->id,
					'hangarLaunchEvent', 'Docking bay launched ship', $docker->id . ':SHIP:1'
				));
			}
		}
		$bay->shipsAttaching = array_values($kept);
	}

	/* A bay or carrier that dies mid-manoeuvre simply lets go. Deliberately NO fragment damage,
	 * unlike a ship forced out of the bay itself (forceBayShipOut): this one was never inside - it
	 * was clamped to the outside of the hull, and it is already on the board at the carrier's hex. */
	public static function releaseAllBayShipAttachments($bay, $carrier, TacGamedata $gamedata, string $why): bool{
		if (empty($bay->isDockingBay) || empty($bay->shipsAttaching)) return false;
		foreach ($bay->shipsAttaching as $entry){
			$docker = $gamedata->getShipById((int)($entry['shipId'] ?? 0));
			if (!$docker) continue;
			if (isset($docker->attached[$carrier->id])) self::releaseBayShipAttach($carrier, $docker, $gamedata);
			Manager::insertIndividualNote(new IndividualNote(
				-1, $gamedata->id, $gamedata->turn, $gamedata->phase, $carrier->id, $bay->id,
				'hangarLaunchEvent', $why, $docker->id . ':SHIP:1'
			));
		}
		$bay->shipsAttaching = array();
		return true;
	}

	/* A bay destroyed this turn forces every ship it holds out. Returns true if any were aboard. */
	public static function onDockingBayDestroyed($bay, BaseShip $carrier, TacGamedata $gamedata): bool{
		if (empty($bay->isDockingBay) || !$bay->isDestroyed()) return false;
		//Stage 19: a two-turn rider lets go of a dead bay without ever going in, and without the
		//fragment damage a ship that was actually inside one takes.
		$released = self::releaseAllBayShipAttachments($bay, $carrier, $gamedata, 'Manoeuvre abandoned (docking bay destroyed)');
		if (empty($bay->shipsDocked)) return $released;
		foreach ($bay->shipsDocked as $entry) self::forceBayShipOut($bay, $carrier, $entry, $gamedata, 'Ship forced out (docking bay destroyed)');
		$bay->shipsDocked = array();
		return true;
	}

	/* ===================================================================================
	 * WALKERS_OF_SIGMA_PLAN.md 3.15 (Stage 17) - A DOCKED SHIP STILL REPAIRS ITSELF
	 * ===================================================================================
	 * ⚠️⚠️ A docked ship is `removed`, and `BaseShip::isDestroyed()` with no argument answers
	 * TRUE for anything removed - so Criticals::setCriticals' $activeShips snapshot never
	 * contains it and NOTHING on it runs criticalPhaseEffects. Left alone, a Scribe's own
	 * Self Repair would go quiet the instant it docked, which is not the rule the user set:
	 * a docked unit keeps repairing its own hull out of its own pool, and the Traveler's
	 * Self Repair is a SECOND source on top (SelfRepair::gatherDockedUnitRepairs), not a
	 * replacement for it.
	 *
	 * ⭐ ONLY the docked unit's Self Repair is driven, not its whole system list. Running the
	 * full critical-phase sweep on a unit the engine has deliberately excluded would wake its
	 * hangars, its dock orders and its area effects inside a closed bay; this is the one hook
	 * the ruling asks for. StructureSelfRepair is deliberately NOT included either: no
	 * dockable hull carries one, and its cooperative subclass repairs OTHER ships within five
	 * hexes - which, driven from inside a bay, would reach off the carrier.
	 *
	 * ⭐ ONCE PER RESOLUTION, and the guard is on the CARRIER's bay rather than a static,
	 * because two callers want it: the Traveler's own Self Repair (which wants it to have
	 * happened before it builds its queue, so the docked unit's own points are spent first)
	 * and DockingBay::criticalPhaseEffects (which covers a Traveler whose Self Repair is
	 * destroyed). Transient and never serialised - the same shape as
	 * BaseShip::$dockCoalesceDone / $dockRegenSweepDone, but on the BAY rather than the hull,
	 * because a system-level flag can be taken out of the static blueprints by ShipCompactor's
	 * $falseKeys and those two hull-level ones ride 2,580 blueprints as "false".
	 */
	public static function runDockedShipsSelfRepair(BaseShip $carrier, TacGamedata $gamedata): void{
		if (!$carrier || !is_array($carrier->systems)) return;
		foreach ($carrier->systems as $bay) {
			if (empty($bay->isDockingBay) || empty($bay->shipsDocked)) continue;
			if (!empty($bay->dockedSelfRepairDone)) continue;
			$bay->dockedSelfRepairDone = true;
			foreach ($bay->shipsDocked as $entry) {
				$docked = $gamedata->getShipById((int)($entry['shipId'] ?? 0));
				if (!$docked || !is_array($docked->systems)) continue;
				/* ⚠️ A ship that docked THIS turn flew here under its own power, so it was on the
				 * board when setCriticals snapshotted $activeShips and Pass 2 runs its systems in
				 * their own right - repairing it here as well would pay for the same damage twice
				 * out of two pools. A DEPLOYMENT dock is the exception: it was removed before the
				 * snapshot was taken, so on turn 1 this hook is its only source. Written as a test
				 * on the entry rather than left to the order of the carrier's system list, which
				 * decides which of the two callers gets here first. */
				if ((int)$docked->removedTurn === (int)$gamedata->turn && empty($entry['deploy'])) continue;
				foreach ($docked->systems as $sys) {
					if (!($sys instanceof SelfRepair)) continue;
					if ($sys->isDestroyed()) continue;
					$sys->criticalPhaseEffects($docked, $gamedata);
				}
			}
		}
	}

	/* =====================================================================================
	 * WALKERS_OF_SIGMA_PLAN.md 3.14d (Stage 19) - A STOWED UNIT IS STILL SOMEWHERE
	 * =====================================================================================
	 * User ruling 2026-09-12: "Energy Draining Fields are still operational for Docked craft in
	 * Traveler, and docked ships with EW Detectors still contribute their Saved EW to ships within
	 * 20 hexes." Both rules are about a system that keeps working from INSIDE a hull - so both need
	 * the same two answers, and neither is available anywhere in the tree today: is this unit stowed
	 * rather than gone, and where is the hull that is carrying it?
	 *
	 * THE CARRIER'S HEX IS THE ANSWER TO "WHERE". A stowed unit's own last movement row is wherever
	 * it happened to dock, which stops being true the moment the carrier moves; every rule that
	 * measures from a stowed unit has to measure from its carrier instead.
	 *
	 * COSTS NOTHING UNTIL SOMETHING IS ACTUALLY STOWED. Every caller asks the cheap question first -
	 * does this unit carry the system at all - and `removed` rejects the whole fleet in a normal
	 * turn. The walk itself is the server twin of fleetListManager.carrierHolding and
	 * ajaxInterface.isDepartedWithCarrier, and covers the same three homes: a Docking Bay's ships, a
	 * rail's one LCV, and a hangar's stored FLIGHTS (linked by dockedFlightId, the same link
	 * TacGamedata::markJumpedDockedFlights follows). */
	public static function stowedInCarrier(BaseShip $ship, TacGamedata $gamedata){
		if (!$ship || empty($ship->removed) || !$gamedata) return null;
		$id = (int)$ship->id;   //ids are STRINGS on anything spawned mid-battle (LAST_INSERT_ID)
		foreach ($gamedata->ships as $carrier){
			if (!$carrier || $carrier === $ship || !is_array($carrier->systems)) continue;
			foreach ($carrier->systems as $sys){
				if (!empty($sys->isDockingBay) && is_array($sys->shipsDocked)){
					foreach ($sys->shipsDocked as $entry){
						if ((int)($entry['shipId'] ?? 0) === $id) return $carrier;
					}
				}
				if (is_array($sys->lcvDocked ?? null) && (int)($sys->lcvDocked['shipId'] ?? 0) === $id) return $carrier;
				if ($sys instanceof Hangar && is_array($sys->hangarUsage)){
					foreach ($sys->hangarUsage as $entry){
						if ((int)($entry['dockedFlightId'] ?? 0) === $id) return $carrier;
					}
				}
			}
		}
		return null;
	}

	/* Where a unit projects FROM for the purposes of a rule that measures hexes: its own hex, or its
	 * carrier's if it is stowed inside one. Returns null when the unit is out of play for real, or
	 * when the carrier is (destroyed, still in hyperspace, or never placed) - a hull that is not on
	 * the board projects nothing, and neither does anything it is holding.
	 * Shared by TacGamedata::setEdfHexes and EW::collectEwDetectors so the two can never disagree
	 * about which units count; the client twins are PhaseStrategy.isOffBoardForEdf and
	 * ew.collectEwDetectors. */
	public static function projectionOriginFor(BaseShip $ship, TacGamedata $gamedata): ?OffsetCoordinate{
		$from = $ship;
		if (!empty($ship->removed)){
			$carrier = self::stowedInCarrier($ship, $gamedata);
			if (!$carrier) return null;                       //genuinely gone, not stowed
			if ($ship->isDestroyedByDamage()) return null;    //stowed, but a wreck
			$from = $carrier;
		}
		if ($from->isDestroyed()) return null;
		if ($from->isReinforcement()) return null;            //still in hyperspace
		$lastMove = $from->getLastMovement();
		if ($lastMove && $lastMove->type == 'start' && $from->userid != -5) return null;   //never placed
		/* ⚠️ getTurnDeployed() reaches for the unit's SLOT, and EW::collectEwDetectors - unlike
		   TacGamedata::setEdfHexes, which has always been wrapped - has no try/catch of its own. A
		   gamedata with no slot for a ship is not a state this can fix, so it answers the permissive
		   thing (the unit IS on the board) rather than silently deleting a real detector or field. */
		try {
			if ($from->getTurnDeployed($gamedata) > $gamedata->turn) return null;          //not arrived yet
		} catch (Exception $e) { /* no slot - fall through */ }
		return $from->getHexPos();
	}

	/* Fill every hangar's $stowedEdfRadius, so the map can draw a disc for a field projected from
	 * inside a hull. Called once from TacGamedata::setEdfHexes and only when a field exists at all,
	 * so an ordinary game never reaches the loop. */
	public static function publishStowedEdfRadii(TacGamedata $gamedata): void{
		foreach ($gamedata->ships as $carrier){
			if (!is_array($carrier->systems)) continue;
			foreach ($carrier->systems as $sys){
				if (!($sys instanceof Hangar)) continue;
				$sys->setStowedEdfRadius(self::stowedEdfRadius($sys, $carrier, $gamedata));
			}
		}
	}

	/* The largest Energy Draining Field radius projected by the units STOWED in $carrier, or 0.
	 * Published per hangar system (Hangar::stripForJson) purely so the map can draw the disc: the
	 * hexes themselves are already in the public $edfHexes map, so this number discloses nothing
	 * that is not on screen already - and without it the disc would be own-team only, because the
	 * bay's ship list is masked and the client could not find the source. */
	public static function stowedEdfRadius(ShipSystem $hangar, BaseShip $carrier, TacGamedata $gamedata): int{
		$ids = array();
		if (!empty($hangar->isDockingBay) && is_array($hangar->shipsDocked)){
			foreach ($hangar->shipsDocked as $entry) $ids[] = (int)($entry['shipId'] ?? 0);
		}
		if (is_array($hangar->lcvDocked ?? null)) $ids[] = (int)($hangar->lcvDocked['shipId'] ?? 0);
		if (is_array($hangar->hangarUsage)){
			foreach ($hangar->hangarUsage as $entry) if (!empty($entry['dockedFlightId'])) $ids[] = (int)$entry['dockedFlightId'];
		}
		$best = 0;
		foreach ($ids as $id){
			if ($id <= 0) continue;
			$stowed = $gamedata->getShipById($id);
			if (!$stowed || $stowed->isDestroyedByDamage()) continue;
			foreach ($stowed->systems as $system){
				if (!($system instanceof EdfSource)) continue;
				if (!$system->isEdfActive($gamedata->turn)) continue;
				$r = (int)$system->getEdfRadius($gamedata->turn);
				if ($r > $best) $best = $r;
			}
		}
		return $best;
	}

	/* Pass 3 sibling of processLCVCarrierDestruction. ⚠️ A carrier that LEFT through hyperspace is
	 * also "destroyed" (it is removed) - its ships leave WITH it, so it is skipped exactly as
	 * processCarrierDestructionEscapes skips it. */
	public static function processDockingBayCarrierDestruction(TacGamedata $gamedata): void{
		foreach ($gamedata->ships as $carrier) {
			if (!($carrier instanceof BaseShip) || $carrier instanceof FighterFlight) continue;
			if (!$carrier->isDestroyed()) continue;
			if ($carrier->hasJumpedToHyperspace()) continue;
			foreach ($carrier->systems as $bay) {
				if (empty($bay->isDockingBay)) continue;
				//Stage 19: a rider clamped to the outside of a dying hull simply lets go. It is
				//already on the board, so it takes none of the fragment damage a ship INSIDE does.
				self::releaseAllBayShipAttachments($bay, $carrier, $gamedata, 'Ship released from destroyed carrier');
				if (empty($bay->shipsDocked)) continue;
				foreach ($bay->shipsDocked as $entry) self::forceBayShipOut($bay, $carrier, $entry, $gamedata, 'Ship escaped destroyed carrier');
				$bay->shipsDocked = array();
			}
		}
	}

	/* Hangar boxes a single craft of $phpclass occupies. Per B5W §10.1 craft come
	 * in two non-standard sizes:
	 *   - unitSize < 1 (Vorlon Assault Fighter, Drakh Heavy Raider, Nausicaan
	 *     Glider SHF, …): one craft needs MORE than one hangar box
	 *     (e.g. unitSize 0.5 → 2 boxes), so this returns the integer ceil(1/unitSize).
	 *   - unitSize > 1 (ultralights: Zorth, VreeSalvageZorth, LtViper): two (or more)
	 *     craft pack into a single box, so one craft costs a FRACTIONAL 1/unitSize
	 *     boxes (e.g. unitSize 2 → 0.5). The per-box hangarUsage sum is therefore
	 *     fractional; every capacity/free-box gate rounds the hangar's TOTAL
	 *     occupancy UP to a whole box (see freeBoxesByCategory / canShipReceive), so
	 *     12 boxes hold 24 Zorth but a lone Zorth still consumes a whole box.
	 * Ordinary craft (unitSize == 1) occupy exactly one box. Cached per phpclass to
	 * avoid re-instantiating blueprints on every call. Return type is int|float. */
	public static function boxesPerCraftForClass(?string $phpclass): int|float{
		static $cache = array();
		if (!is_string($phpclass) || $phpclass === '') return 1;
		if (isset($cache[$phpclass])) return $cache[$phpclass];
		$boxes = 1;
		if (class_exists($phpclass)) {
			try {
				$probe = new $phpclass(0, 0, '', 0);
				$u = isset($probe->unitSize) ? (float)$probe->unitSize : 1.0;
				if ($u > 0 && $u < 1)      $boxes = (int)ceil(1 / $u);  //superheavy: >1 box/craft
				else if ($u > 1)           $boxes = 1 / $u;             //ultralight: fractional box/craft
			} catch (Exception $e) {}
		}
		$cache[$phpclass] = $boxes;
		return $boxes;
	}

	/* Boxes per craft for a stored hangarUsage entry. Prefers the boxesPerCraft
	 * value stamped at dock time (performLand / performDeployStartDock) so we
	 * avoid re-instantiating the blueprint; falls back to the phpclass lookup
	 * for legacy entries written before the field existed (those resolve to 1
	 * unless the class is a unitSize<1 superheavy or unitSize>1 ultralight).
	 * Read as a FLOAT so a stamped fractional cost (ultralight, 0.5) round-trips. */
	public static function boxesPerCraftForEntry(array $entry): int|float{
		if (isset($entry['boxesPerCraft'])) {
			$bpc = (float)$entry['boxesPerCraft'];
			return $bpc > 0 ? $bpc : 1;
		}
		return self::boxesPerCraftForClass($entry['phpclass'] ?? '');
	}

	/* Hangar boxes occupied by a single stored entry (craft count × per-craft boxes). */
	public static function boxesForEntry(array $entry): int|float{
		$flightSize = (int)($entry['flightSize'] ?? 1);
		if ($flightSize <= 0) return 0;
		return $flightSize * self::boxesPerCraftForEntry($entry);
	}

	/* === Stage 21: occupancy (no-split docking) ========================== */
	/*
	 * A docked flight is ONE ship with ONE stash entry on its PRIMARY bay. When
	 * the flight is too big for that bay, the entry carries an `occupancy` list
	 *   occupancy: [ {systemId, boxes}, … ]
	 * naming every bay (incl. the primary) that holds boxes for it. The sibling
	 * bays do NOT get their own stash entry — their boxes are accounted as
	 * occupied by reading the primary entry's occupancy from the OTHER hangars.
	 *
	 * Legacy compatibility: an entry with NO `occupancy` is a single-bay dock on
	 * its own hangar (the Stage-19 / live shape) — boxesForEntry covers it; it
	 * places no boxes on sibling bays.
	 */

	/* Boxes that entries on OTHER hangars of $ship place on $hangar via their
	 * occupancy lists. Added to $hangar's own usage so free-box math sees a bay
	 * filled by a multi-bay flight whose primary entry lives elsewhere.
	 * Catapults never participate in occupancy (single-fighter, 1:1). */
	public static function foreignOccupancyBoxesOn(ShipSystem $hangar, BaseShip $ship): int{
		if (!empty($hangar->isCatapult)) return 0;
		if (!$ship || !isset($ship->systems) || !is_array($ship->systems)) return 0;
		$myId = (int)$hangar->id;
		$boxes = 0;
		foreach ($ship->systems as $sys){
			if (!($sys instanceof Hangar)) continue;
			if ($sys === $hangar) continue;                 //own usage counted separately
			if (!is_array($sys->hangarUsage)) continue;
			foreach ($sys->hangarUsage as $entry){
				if (empty($entry['occupancy']) || !is_array($entry['occupancy'])) continue;
				foreach ($entry['occupancy'] as $occ){
					if ((int)($occ['systemId'] ?? 0) === $myId){
						$boxes += max(0, (int)($occ['boxes'] ?? 0));
					}
				}
			}
		}
		return $boxes;
	}

	/* Boxes a single entry occupies ON A SPECIFIC hangar id. For an entry with an
	 * occupancy list, the boxes recorded for that systemId; for a legacy/no-occ
	 * entry, its full boxesForEntry only if it lives on that hangar. */
	public static function entryBoxesOnHangar($entry, int $hangarId){
		$hangarId = (int)$hangarId;
		if (!empty($entry['occupancy']) && is_array($entry['occupancy'])){
			$b = 0;
			foreach ($entry['occupancy'] as $occ){
				if ((int)($occ['systemId'] ?? 0) === $hangarId) $b += max(0, (int)($occ['boxes'] ?? 0));
			}
			return $b;
		}
		return 0;   //no-occ entries are counted on their own hangar by boxesForEntry, not here
	}

	/* Total occupied boxes across this hangar. A unitSize<1 craft consumes more
	 * than one box per craft, and a unitSize>1 ultralight consumes a FRACTIONAL
	 * box (0.5) per craft (see boxesPerCraftForClass), so this is NOT simply the
	 * stored craft count and may be fractional. Callers comparing against integer
	 * maxhealth / remaining health round this UP to whole boxes (see
	 * freeBoxesByCategory / canShipReceive); the raw fractional sum is returned
	 * here so multi-bay occupancy math stays exact.
	 *
	 * Catapults are exempt from the per-craft box multiplier: a catapult is a
	 * single-fighter rail that holds exactly ONE craft regardless of unitSize
	 * (its extra boxes are structural HP, and effectiveCapacity() is a flat 1),
	 * so it counts craft 1:1. Without this a unitSize<1 superheavy could never
	 * fit the catapult's single slot. */
	public static function usageCountFor(ShipSystem $hangar, $ship = null): int|float{
		$n = 0;
		if (!is_array($hangar->hangarUsage)) return 0;
		$isCatapult = !empty($hangar->isCatapult);
		$myId = (int)$hangar->id;
		foreach ($hangar->hangarUsage as $entry){
			if ($isCatapult){
				$n += (int)($entry['flightSize'] ?? 1);
				continue;
			}
			//Stage 21: an occupancy-bearing entry (multi-bay no-split dock) counts
			//only the boxes its occupancy assigns to THIS (primary) hangar; the
			//sibling-bay boxes are counted on those bays via foreignOccupancyBoxesOn.
			//A legacy / single-bay entry (no occupancy) counts its full boxes here.
			if (!empty($entry['occupancy']) && is_array($entry['occupancy'])){
				$n += self::entryBoxesOnHangar($entry, $myId);
			} else {
				$n += self::boxesForEntry($entry);
			}
		}
		//Stage 21: add boxes that OTHER bays' multi-bay entries place on this one.
		if (!$isCatapult && $ship === null) $ship = $hangar->getUnit();
		if (!$isCatapult && $ship) $n += self::foreignOccupancyBoxesOn($hangar, $ship);
		return $n;
	}

	/* Occupied boxes ROUNDED UP to whole boxes — the conservative "round up for
	 * safety" capacity unit. With ultralights (fractional per-craft cost) a hangar
	 * can hold 0.5/1.5/… raw boxes of usage; comparing that against the integer
	 * maxhealth / getRemainingHealth must round UP so a partly-filled box still
	 * reserves a whole box (3 Zorth = 1.5 → 2 boxes consumed). For integer usage
	 * (the common case and the unitSize<1 superheavy case) this is a no-op. */
	public static function occupiedBoxes(ShipSystem $hangar, $ship = null): int{
		return (int)ceil(self::usageCountFor($hangar, $ship));
	}

	/* Narrows a Hangar's hangarType from its ship's $fighters declaration when
	 * the Hangar is still using the universal default ('fighters' / 'normal' /
	 * legacy 0). Only runs when the ship declares EXACTLY ONE size-specific
	 * fighter category — multi-size carriers (Cylon Basestar etc.) need
	 * explicit per-Hangar hangarType in the ship file because we can't tell
	 * which Hangar belongs to which size bay from here.
	 *
	 * Without this, ships like Var'Nic (declared $fighters = ['medium'=>6] but
	 * no explicit Hangar hangarType) keep the universal default and accept any
	 * size of fighter through hangarAcceptsCategory's 'fighters' shortcut.
	 */
	public static function inferHangarType(ShipSystem $hangar, BaseShip $ship): void{
		$narrowed = self::narrowedHangarType($hangar, $ship);
		if ($narrowed !== null) $hangar->hangarType = $narrowed;
	}

	/* The size category inferHangarType WOULD narrow this hangar to, or null when it
	 * stays as it is. Changes nothing, so the class blueprint (which never runs the
	 * load-time inferHangarType) can still show the narrowed size in its tooltip.
	 */
	public static function narrowedHangarType(ShipSystem $hangar, BaseShip $ship): ?string{
		//Catapults are fixed at 'superheavy' by design — never narrow them from
		//the ship's $fighters declaration (Stage 16). Fighter Rails carry an
		//explicit category from the ship file (load-bearing for launch/dock
		//eligibility) — leave them untouched too. LCV Rails are fixed at 'LCVs'
		//(whole-ship dock, not a fighter category) — never narrow them either.
		if (!empty($hangar->isCatapult) || !empty($hangar->isRail) || !empty($hangar->isLCVRail) || !empty($hangar->isShadowHangar)) return null;
		$hType = strtolower(trim((string)$hangar->hangarType));
		//Only narrow universal slots. Anything specific (medium, heavy, shuttles,
		//assault shuttles, BPods, custom 'Raiders', etc.) was an intentional
		//ship-file choice and stays.
		if ($hType !== '' && $hType !== 'fighters' && $hType !== 'normal') return null;

		if (!isset($ship->fighters) || !is_array($ship->fighters) || empty($ship->fighters)) return null;

		$sizes = array('heavy', 'medium', 'light', 'ultralight');
		//Categories a narrowed SIZE bay still accepts (shuttle family + BPs) via the
		//hierarchy/shuttle rules in hangarAcceptsCategory — declaring one of these
		//alongside a lone size does NOT make the bay genuinely multi-category, so it
		//must NOT block narrowing (e.g. {light:6, shuttles:4} still narrows to light).
		$sizeBayCompatible = array('shuttles', 'minesweeping shuttles', 'cargo shuttles',
			'medical shuttles', 'lifeboats', 'assault shuttles', 'breaching pods');
		//Categories that live on DEDICATED systems, never in this bay: superheavy
		//rides the catapult, LCVs ride DockingCollar rails. Declaring one alongside
		//a lone size (Stormfalcon {light:12, superheavy:1}) must not keep the real
		//hangar universal — treat them like the shuttle family and skip them.
		$dedicatedSystemCategories = array('superheavy', 'lcvs');
		$declared = array();
		$hasNormal = false;
		$hasCustomCombat = false;
		foreach ($ship->fighters as $cat => $count){
			$catLower = strtolower(trim((string)$cat));
			//'normal' is the universal combat-fighter slot (accepts heavy and
			//smaller). A ship that declares 'normal' alongside a specific size
			//(e.g. gaimSuom's {normal:6, light:6}) is genuinely multi-category —
			//narrowing every bay to the lone specific size ('light') would wrongly
			//reject the larger fighters the 'normal' slots are meant to hold. Treat
			//'normal' as a narrowing-blocker so such ships keep universal bays.
			if ($catLower === 'normal') { $hasNormal = true; continue; }
			if (in_array($catLower, $sizes, true)) { $declared[] = $catLower; continue; }
			if (in_array($catLower, $sizeBayCompatible, true)) continue;
			if (in_array($catLower, $dedicatedSystemCategories, true)) continue;   //catapult / LCV rail cargo — not this bay's
			//Any OTHER declared category is a CUSTOM COMBAT category (e.g.
			//'Hunter-Killers', 'Raiders') that a narrowed size bay would REJECT
			//(hangarAcceptsCategory('light','hunter-killers') is false). A ship that
			//mixes a size with such a category (VigilantHKAM's {light:6,
			//Hunter-Killers:6} single bay) is genuinely multi-category — narrowing to
			//the lone size would strand the custom-category flights. Block narrowing.
			$hasCustomCombat = true;
		}
		//Stay universal when 'normal' is present (multi-size capable), when a custom
		//combat category shares the bay, or when the declaration is ambiguous (0 or
		//>1 specific sizes). Only narrow when the ship declares EXACTLY ONE specific
		//size and no universal 'normal' / custom-combat slots.
		if ($hasNormal) return null;
		if ($hasCustomCombat) return null;
		if (count($declared) !== 1) return null;     //ambiguous — leave universal

		return $declared[0];
	}

	/* Returns the size category a flight physically requires, independent of
	 * which carrier it's docking into. Mirrors the classification used in
	 * checkChoices() (gamelobby.js): explicit $hangarRequired wins; generic
	 * 'fighters'/'normal' falls back to jinkinglimit-based sizing.
	 *
	 * Returned values are the canonical hangarType strings:
	 *   'heavy' | 'medium' | 'light' | 'ultralight'
	 *   'shuttles' | 'minesweeping shuttles' | 'assault shuttles' | 'Breaching Pods'
	 *   'superheavy' | <custom>
	 */
	public static function trueSizeOf(BaseShip $flight){
		$req = isset($flight->hangarRequired) ? $flight->hangarRequired : 'fighters';
		$reqLower = strtolower(trim((string)$req));
		if ($reqLower === '' || $reqLower === 'fighters' || $reqLower === 'normal') {
			$jink = (int)($flight->jinkinglimit ?? 0);
			if ($jink >= 99) return 'ultralight';
			if ($jink >= 10) return 'light';
			if ($jink >= 8)  return 'medium';
			if ($jink >= 6)  return 'heavy';
			return 'medium';                   //safe-ish default for unclassifiable
		}
		return $req;                           //preserve casing for 'Breaching Pods', 'Raiders', etc.
	}

	/* Server-side mirror of getDefaultShuttles() in client systems.js. Default
	 * shuttles aren't usually declared in $ship->fighters — they auto-fill any
	 * hangar capacity not claimed by other categories (see populateInitialHangarUsage
	 * step 2). Returns the leftover count, the matching $ship->fighters slot key
	 * ('shuttles' or 'minesweeping shuttles' when the carrier has minesweeperbonus),
	 * and a display label. Used by Enhancements to gate Shuttle-slot conversions
	 * on the actual auto-populated pool.
	 */
	public static function getDefaultShuttles(BaseShip $ship): array{
		//Stage 16: catapult boxes are HP only and never join the default-shuttle
		//pool, and the catapult-destined 'superheavy' fighters don't consume real
		//hangar boxes. Mirror populateInitialHangarUsage's exclusions so the
		//Enhancements (HANG_BP/HANG_MSW) gating sees the right pool size.
		$capacity = 0;
		$hasCatapult = false;
		foreach (self::collectHangars($ship) as $h) {
			if (!empty($h->isCatapult)) { $hasCatapult = true; continue; }
			if (!empty($h->isRail))     { continue; }   //rail boxes are structure HP, not shuttle pool
			if (!empty($h->isLCVRail))  { continue; }   //LCV rails hold whole LCVs, not the shuttle pool
			if (!empty($h->isShadowHangar)) { continue; }   //integrated-fighter bay — not the shuttle pool
			$capacity += (int)$h->maxhealth;
		}
		if ($capacity <= 0) {
			return array('count' => 0, 'type' => 'Shuttles', 'key' => 'shuttles');
		}
		$railCategories = self::railFighterCategories($ship);
		$declared = 0;
		if (isset($ship->fighters) && is_array($ship->fighters)) {
			foreach ($ship->fighters as $category => $count) {
				if ($hasCatapult && strtolower(trim((string)$category)) === 'superheavy') continue;
				if (isset($railCategories[strtolower(trim((string)$category))])) continue;
				//LCVs ride LCV rails, not the shuttle pool — don't shrink leftover.
				if (strtolower(trim((string)$category)) === 'lcvs') continue;
				$declared += self::shuttlePoolBoxesFor($category, $count);
			}
		}
		$leftover = $capacity - $declared;
		if ($leftover < 0) $leftover = 0;
		$minesweeper = !empty($ship->minesweeperbonus) && (int)$ship->minesweeperbonus > 0;
		if ($minesweeper) {
			return array('count' => $leftover, 'type' => 'Minesweeping Shuttles', 'key' => 'minesweeping shuttles');
		}
		return array('count' => $leftover, 'type' => 'Shuttles', 'key' => 'shuttles');
	}

	/* Evict craft until at least $boxesToFree hangar boxes are freed (lost-box
	 * damage handling: a damaged hangar drops stored craft to fit its reduced
	 * capacity). Priority: shuttles first (cheapest, most fungible), then
	 * anything else in stored order. For partial-flight evictions (e.g. 2 boxes
	 * lost from a stored 6-fighter flight), the record's $flightSize is reduced
	 * rather than the whole record dropped.
	 *
	 * Box-aware: a unitSize<1 craft frees boxesPerCraft boxes per craft evicted,
	 * and the craft count needed is rounded UP — so a 2-box craft is evicted as
	 * soon as even one of its boxes can no longer be held (stored craft never
	 * exceed remaining capacity). Returns the number of CRAFT evicted.
	 *
	 * $gamedata is REQUIRED: when an evicted entry has dockedFlightId, the
	 * same number of active Fighter subsystems are disengaged in the source
	 * flight so its rendered combat value drops to match — and so a fully-
	 * evicted entry leaves the flight hidden via the all-disengaged
	 * isDestroyed fold (see Hangar::onIndividualNotesLoaded) rather than
	 * resurfacing as a ghost row once its dockedFlightId entry compacts away.
	 * Dropping a dockedFlightId entry WITHOUT disengaging would reintroduce
	 * that ghost, so the param is mandatory, not optional.
	 *
	 * Told in the combat log (bayLossLog) by the craft the carrier's escape roll
	 * would count: no default shuttles, no wrecks, no ShadowHangar fighters - so a
	 * bay that only sheds shuttles writes nothing. Once per loss: the evicted craft
	 * leave the stash, so the next turn's check finds it within capacity.
	 */
	public static function evictCraftFromHangar(ShipSystem $hangar, $boxesToFree, TacGamedata $gamedata){
		if ($boxesToFree <= 0 || empty($hangar->hangarUsage)) return 0;
		$carrier = $hangar->getUnit();
		$lostParts = array();
		$lostTotal = 0;

		$indexed = array();
		foreach ($hangar->hangarUsage as $idx => $entry){
			$indexed[] = array(
				'idx'      => $idx,
				'priority' => self::evictionPriorityFor($entry),
			);
		}
		usort($indexed, function($a, $b){
			if ($a['priority'] !== $b['priority']) return $a['priority'] - $b['priority'];
			return $a['idx'] - $b['idx'];   //stable: original order within same priority
		});

		$freed = 0;      //boxes freed so far
		$evicted = 0;    //craft evicted so far (return value)
		foreach ($indexed as $row){
			if ($freed >= $boxesToFree) break;
			$idx = $row['idx'];
			$entry = $hangar->hangarUsage[$idx];
			$available = (int)($entry['flightSize'] ?? 1);
			if ($available <= 0) continue;
			$bpc = self::boxesPerCraftForEntry($entry);
			//Craft needed to cover the remaining box shortfall, rounded UP so a
			//multi-box craft is evicted the moment one of its boxes can't fit.
			$needCraft = (int)ceil(($boxesToFree - $freed) / $bpc);
			$take = min($available, $needCraft);
			$lostHere = $take;
			$flight = null;
			if (isset($entry['dockedFlightId']) && $take > 0) {
				$flight = $gamedata->getShipById((int)$entry['dockedFlightId']);
				if ($flight instanceof FighterFlight) {
					$lostHere = count(self::disengageFighters($flight, $take, $gamedata));
				} else {
					$flight = null;
				}
			}
			$phpclass = (string)($entry['phpclass'] ?? '');
			if ($lostHere > 0 && empty($entry['cannotLaunch']) && !self::isDefaultShuttleClass($phpclass)) {
				$lostParts[] = self::escapeLogPart($flight, $phpclass, $lostHere, $carrier);
				$lostTotal += $lostHere;
			}
			$hangar->hangarUsage[$idx]['flightSize'] = $available - $take;
			$freed   += $take * $bpc;
			$evicted += $take;
		}

		//Compact away records that were fully evicted
		$hangar->hangarUsage = array_values(array_filter($hangar->hangarUsage, function($e){
			return (int)($e['flightSize'] ?? 0) > 0;
		}));

		if ($lostTotal > 0 && $carrier && empty($hangar->isShadowHangar)) {
			$bayName = (string)$hangar->displayName;
			self::bayLossLog($carrier, "'s $bayName is damaged and can no longer hold $lostTotal of its craft.", array(), $lostParts, "the damaged $bayName", 0, $gamedata);
		}

		return $evicted;
	}

	/* Lower priority value = drop first.
	 * Order: empty slots (0), shuttles + faction shuttle variants (10),
	 * MinesweepingShuttle (20), fighters at 1000 + pointCost so cheapest
	 * fighters evict before expensive ones.
	 */
	public static function evictionPriorityFor($entry): int{
		$phpclass = $entry['phpclass'] ?? '';
		if ($phpclass === '') return 0;
		//if ($phpclass === 'MinesweepingShuttle') return 20;
		if (self::isMinesweepingShuttleClass($phpclass)) return 20;		
		if (stripos($phpclass, 'shuttle') !== false) return 10;
		if (self::isDefaultShuttleClass($phpclass)) return 10;
		if (class_exists($phpclass)) {
			try {
				$probe = new $phpclass(0, 0, '', 0);
				return 1000 + (int)($probe->pointCost ?? 0);
			} catch (Exception $e) {}
		}
		return 1000;
	}

	/* End-of-turn hook for a single Hangar — drop stored craft to fit
	 * remaining capacity, and reset per-turn launch/land counters.
	 * Called from Hangar::criticalPhaseEffects.
	 *
	 * $ship/$gamedata are REQUIRED. Eviction of a dockedFlightId stash record
	 * must disengage the matching fighters in the source flight, both to keep
	 * its rendered combat value in sync and so a fully-evicted entry leaves
	 * the flight hidden via the all-disengaged isDestroyed fold rather than
	 * resurfacing as a ghost row. The sole caller (Hangar::criticalPhaseEffects)
	 * always has both in hand.
	 */
	public static function onHangarCriticalPhase(ShipSystem $hangar, BaseShip $ship, TacGamedata $gamedata): int{
		//Reset shared launch+land budget for next turn
		$hangar->launchedThisTurn = 0;
		$hangar->landedThisTurn = 0;

		//Stage 18: defer everything for a destroyed carrier — the Pass 3 sweep
		//(processCarrierDestructionEscapes) owns the destroyed-carrier path. If
		//we let the total-loss disengage branch fire here, it would disengage
		//every dockedFlightId-linked source flight BEFORE Pass 3 had a chance
		//to mark some as escapees. (Normally an already-destroyed carrier isn't
		//in $activeShips and this hook isn't called for it; this guard covers
		//the cascade case where a ship in $activeShips at Pass 1 start gets
		//destroyed mid-Pass-1 by, e.g., ConnectionStrut, and still has its
		//Pass 2 hooks run on the original snapshot.)
		if ($ship->isDestroyed()) return 0;

		if ($hangar->isDestroyed()){
			//Total hangar loss: any dockedFlightId-linked craft also die.
			//Disengage every fighter in their source flights before clearing.
			//Told in the combat log (bayLossLog) by the craft the carrier's escape roll would
			//count: no default shuttles, no wrecks, no ShadowHangar fighters. Runs every turn
			//the bay stays destroyed, but the stash is empty after the first, so it logs once.
			$lostParts = array();
			$lostTotal = 0;
			if (!empty($hangar->hangarUsage)) {
				foreach ($hangar->hangarUsage as $entry) {
					$phpclass = (string)($entry['phpclass'] ?? '');
					$flight = isset($entry['dockedFlightId']) ? $gamedata->getShipById((int)$entry['dockedFlightId']) : null;
					if ($flight instanceof FighterFlight) {
						$n = count(self::disengageFighters($flight, PHP_INT_MAX, $gamedata));
					} else {
						$flight = null;
						$n = self::isDefaultShuttleClass($phpclass) ? 0 : (int)($entry['flightSize'] ?? 0);
					}
					if ($n <= 0 || !empty($entry['cannotLaunch'])) continue;
					$lostParts[] = self::escapeLogPart($flight, $phpclass, $n, $ship);
					$lostTotal += $n;
				}
			}
			if ($lostTotal > 0 && empty($hangar->isShadowHangar)) {
				$bayName = (string)$hangar->displayName;
				self::bayLossLog($ship, "'s $bayName is destroyed with $lostTotal craft aboard.", array(), $lostParts, "the $bayName", 0, $gamedata);
			}
			$hangar->hangarUsage = array();
			return 0;
		}

		//Stage S (S-d): run the integrated-fighter ↔ carrier-Structure coupling ONCE
		//per carrier (only from the primary ShadowHangar) each turn. Gated to flow-
		//enabled games (safeGameID) until verified. This is independent of the bay-
		//eviction below: the coupling is to the carrier's STRUCTURE system, while the
		//eviction below handles damage to the ShadowHangar bay's OWN boxes.
		if (!empty($hangar->isShadowHangar)
			&& self::primaryShadowHangar($ship) === $hangar
			&& self::isFlowEnabled($gamedata->id)) {
			self::syncIntegratedStructureCoupling($ship, $gamedata);
		}

		$remaining = (int)$hangar->getRemainingHealth();
		//A Docking Bay's ships are never evicted by partial damage (user ruling 2026-09-11); the
		//fighters make room around them. Boxes only - NOT effectiveCapacity, which also carries the
		//type lock and would read a bay claimed by a Scribe order as zero.
		if (!empty($hangar->isDockingBay)) $remaining = max(0, $remaining - self::dockedShipBoxes($hangar));
		//Occupied boxes round UP (ultralights leave fractional usage): a half-filled
		//box still needs a whole box to live in, so it's lost when capacity drops to it.
		$stored = self::occupiedBoxes($hangar);
		if ($stored <= $remaining) return 0;

		return self::evictCraftFromHangar($hangar, $stored - $remaining, $gamedata);
	}

	/* Per-turn servicing of flights sitting docked in this hangar. Runs from
	 * Hangar::criticalPhaseEffects every turn. Walks the hangar's dockedFlightId
	 * stash entries, resolves each flight, and calls whileDocked() on every
	 * subsystem of every still-active fighter so reloadable weapons (SlugCannon
	 * et al.) can top up ammo. Docked flights are excluded from
	 * Criticals::setCriticals' $activeShips, so they cannot self-tick — the
	 * live carrier's hangar is the only thing that processes them each turn.
	 *
	 * A flight must be docked a FULL turn before it is serviced: an entry whose
	 * dockedTurn is the current turn (it just docked, or a fragment created this
	 * turn by a partial-launch split) is skipped. A destroyed hangar services
	 * nothing — and a destroyed carrier never reaches here, since it's dropped
	 * from $activeShips, so docked craft on a dead carrier neither rearm nor tick.
	 */
	public static function serviceDockedFlights(ShipSystem $hangar, BaseShip $carrier, TacGamedata $gamedata): void{
		//LCV Rails do NOT rearm a docked LCV. Unlike a docked FighterFlight, a docked
		//LCV is a whole ship parked on the rail (tracked via $lcvDocked, NOT the
		//$hangarUsage stash this method services), so it would never be reached here
		//anyway — but LCV rails extend Hangar, so guard explicitly in case a future
		//change ever routes one through the fighter pipeline. LCVs reload only by
		//launching and re-docking through their own movement, not while docked.
		if (!empty($hangar->isLCVRail)) return;
		if ($hangar->isDestroyed() || empty($hangar->hangarUsage)) return;
		$isRail = !empty($hangar->isRail);
		foreach ($hangar->hangarUsage as $entry){
			if (!isset($entry['dockedFlightId'])) continue;
			//Must have been docked since BEFORE this turn (no rearm on dock turn).
			if (isset($entry['dockedTurn']) && (int)$entry['dockedTurn'] >= $gamedata->turn) continue;
			//Fighter Rails: hangar ops through the narrow airlocks take TWICE as
			//long (B5W §10.1). A docked-turn-T flight services on T+2, T+4, …
			//(elapsed even and > 0) — half the cadence of an ordinary hangar,
			//which services every turn from T+1. Gating the whole entry here
			//halves the rate uniformly across every whileDocked reload hook
			//(matter ammo, ordnance-pool missiles, marines).
			if ($isRail && isset($entry['dockedTurn'])){
				$elapsed = $gamedata->turn - (int)$entry['dockedTurn'];
				if ($elapsed <= 0 || ($elapsed % 2) !== 0) continue;
			}
			$flight = $gamedata->getShipById((int)$entry['dockedFlightId']);
			if (!($flight instanceof FighterFlight)) continue;
			foreach ($flight->systems as $fighter){
				if (!($fighter instanceof Fighter)) continue;
				if ($fighter->isDestroyed($gamedata->turn)) continue;
				if (!isset($fighter->systems) || !is_array($fighter->systems)) continue;
				foreach ($fighter->systems as $sys){
					$sys->whileDocked($flight, $carrier, $hangar, $gamedata);
				}
			}
		}
	}

	/* === Kirishiac Warrior regeneration (dock N full turns → full strength) === */

	/* True when $flight actually has something for the docked-regeneration dwell
	 * to restore: a destroyed or dropped-out craft (Fighter::isDestroyed folds the
	 * DisengagedFighter dropout in) or any net damage on a living craft. Both dock
	 * paths gate the regenTurn stamp on this — a PRISTINE flight (e.g. every
	 * deployment-phase dock) must not carry a dwell clock, or the hangar tooltip
	 * reads "Regenerating — complete end of turn N" for five turns with nothing to
	 * regenerate (2026-07-12 fix). Mechanically the stamp was harmless (the sweep
	 * healed nothing); this is a display-truthfulness gate at the source. */
	public static function flightNeedsRegeneration($flight): bool{
		if (!($flight instanceof FighterFlight)) return false;
		if (!is_array($flight->systems)) return false;
		foreach ($flight->systems as $f){
			if (!($f instanceof Fighter)) continue;
			if ($f->isDestroyed()) return true;          //destroyed or dropped-out craft to regrow
			if ($f->getTotalDamage() > 0) return true;   //living craft carrying damage to heal
		}
		return false;
	}

	/* Carrier-level sweep (once per carrier per turn, same first-bay-triggers-all
	 * pattern as the dock/launch coalescers). A docked flight whose stash entry
	 * carries a regenTurn stamp (performWholeFlightDock, from the flight class's
	 * $dockRegeneration) is restored to FULL strength — destroyed craft regrown,
	 * all damage healed — once the current turn reaches that stamp:
	 *   docked end of turn T, dwell N → regenerates in the end-of-turn processing
	 *   of turn T+N, AFTER docks and BEFORE launches, so a launch ordered on T+N
	 *   itself carries the freshly-regenerated flight out (it spent turns
	 *   T+1..T+N fully aboard). Launching EARLIER simply drops the entry (and its
	 *   stamp) unregenerated — no partial benefit, matching the B5W rule.
	 *
	 * Scope & guards:
	 *  - Only dockedFlightId-linked entries (a real docked ship). On a PARTIAL
	 *    dock only the docked fragment regenerates; craft that stayed in space
	 *    with the remnant (including its destroyed members) are not aboard and
	 *    never regrow.
	 *  - Needs >=1 undestroyed craft still aboard at completion (a bay-eviction
	 *    can kill the whole docked complement mid-dwell; nothing regrows from
	 *    nothing). Craft that LEFT the flight (dropout / partial-dock / split-
	 *    launch markers, cut-off integrated fighters) are excluded entirely.
	 *  - Regrown craft claim hangar boxes like any docked craft: revivals are
	 *    capped by the FREE boxes on the entry's own bay(s) at completion time,
	 *    and the entry's flightSize/occupancy grow to match.
	 *
	 * Replay-safe & deterministic (no dice): healing is a negative DamageEntry
	 * with undestroyed=true — the exact self-persisting mechanism SelfRepair
	 * uses (client damage.js already honours undestroyed entries) — and runs
	 * only in the live Fire Phase advance; replays re-read the persisted
	 * entries. One-shot per dock cycle via $entry['regenerated']. */
	public static function applyDockedRegeneration(BaseShip $carrier, TacGamedata $gamedata): void{
		//Cheap faction gate FIRST — before the once-per-carrier guard is even set.
		//Only Kirishiac craft (Warrior projectiles) regenerate while docked, and a
		//Warrior can only dock in a Kirishiac carrier's hangar (they deploy with
		//Kirishiac fleets), so a non-Kirishiac carrier can NEVER hold a regenTurn-
		//stamped entry. This skips collectHangars + the per-bay/per-entry walk for
		//every other carrier in the game, every turn. If a second faction ever
		//gains a $dockRegeneration flight, widen this to an allow-list (or drop it
		//and let the per-entry regenTurn check below carry the cost).
		if ($carrier->faction !== 'Kirishiac Lords') return;

		if (!empty($carrier->dockRegenSweepDone)) return;
		$carrier->dockRegenSweepDone = true;
		if ($carrier->isDestroyed()) return;   //dead carrier: Stage 18 escape owns its bays

		foreach (self::collectHangars($carrier) as $hangar){
			//Catapults/LCV rails/ShadowHangars never hold a regen-stamped entry
			//(catapults dock via performLand, LCVs aren't FighterFlights, Shadow
			//bays hold anonymous pristine entries) — skip defensively.
			if (!empty($hangar->isCatapult) || !empty($hangar->isLCVRail) || !empty($hangar->isShadowHangar)) continue;
			if ($hangar->isDestroyed() || empty($hangar->hangarUsage)) continue;

			foreach ($hangar->hangarUsage as $idx => $entry){
				if (empty($entry['regenTurn']) || !empty($entry['regenerated'])) continue;
				if (!empty($entry['cannotLaunch'])) continue;
				if ($gamedata->turn < (int)$entry['regenTurn']) continue;
				$flightId = (int)($entry['dockedFlightId'] ?? 0);
				if ($flightId <= 0) continue;
				$flight = $gamedata->getShipById($flightId);
				if (!($flight instanceof FighterFlight)) continue;
				if (!$flight->removed) continue;   //not docked any more — stale entry, leave it alone

				//B5W: at least one undestroyed craft must remain for the flight to regenerate.
				if (self::countAttachedFightersInFlight($flight, $gamedata->turn) <= 0) continue;

				//Boxes for the FULL roster were reserved at dock (dockReservationCraft),
				//so every destroyed craft already has held space to regrow into — no
				//box-cap math and no occupancy growth needed here. The only way a craft
				//can be missing its reserved slot is a bay eviction that destroyed
				//boxes below the reservation; a craft with no surviving box can't
				//regrow, so cap revivals at the reserved-and-still-live box count.
				$bpc = self::boxesPerCraftForEntry($entry);
				if ($bpc <= 0) $bpc = 1;
				$bays = self::occupancyBaysFor($entry, $carrier);
				if (empty($bays)) $bays = array(array('hangar' => $hangar, 'boxes' => self::boxesForEntry($entry)));
				//How many craft-slots this entry's reserved boxes still support after
				//any bay damage (min of reserved boxes vs the bay's surviving capacity).
				$slotsAvailable = 0;
				foreach ($bays as $b){
					$h = $b['hangar'];
					$reservedBoxes = (int)($b['boxes'] ?? 0);
					$surviving = min($reservedBoxes, max(0, (int)$h->getRemainingHealth()));
					$slotsAvailable += (int)floor($surviving / $bpc);
				}

				$oldSize = (int)($entry['flightSize'] ?? 0);
				$revived = 0;
				$healed = 0;
				//Live craft (heal-only) always keep their slot; destroyed craft regrow
				//only while slots remain. Count the currently-alive craft first so the
				//revive budget is (slotsAvailable - alive).
				$aliveNow = self::countAttachedFightersInFlight($flight, $gamedata->turn);
				$reviveCap = max(0, $slotsAvailable - $aliveNow);
				foreach ($flight->systems as $f){
					if (!($f instanceof Fighter)) continue;
					//A regenerating flight docks WHOLE and stays whole, so every craft
					//in the roster is aboard — destroyed, DROPPED-OUT (disengaged), and
					//damaged all regenerate (per user: dropout craft regrow too). The
					//only genuinely-gone states are cut-off (integrated only, never a
					//Warrior) and docked/split (partial ops, which a regen flight can't
					//do) — guarded defensively.
					if (self::isFighterCutOff($f)) continue;
					if ($f->isDocked($gamedata->turn) || $f->isSplitLaunched($gamedata->turn)) continue;
					$destroyed = $f->isDestroyed();   //true for destroyed AND dropped-out (isDisengaged folds in)
					if ($destroyed && $revived >= $reviveCap) continue;   //no reserved slot survived to regrow this one
					//Heal the full NET damage (unclamped — getRemainingHealth floors at 0,
					//which would leave overkill residue behind on a destroyed craft).
					$missing = $f->getTotalDamage();
					if (!$destroyed && $missing <= 0) continue;   //already pristine
					$heal = new DamageEntry(-1, $flight->id, -1, $gamedata->turn, $f->id, -$missing, 0, 0, -1, false, true, 'Regenerated while docked', 'WarriorRegeneration');
					$heal->updated = true;
					$f->damage[] = $heal;
					//A destroyed/dropped-out craft that clears its damage may still carry
					//the DisengagedFighter crit; strip it so the revived craft rejoins the
					//flight cleanly (isDestroyed no longer trips on the stale dropout crit).
					if ($destroyed) { self::clearDropoutCrit($f, $gamedata->turn); $revived++; }
					else $healed++;
				}

				//flightSize = live craft after regen (drives launch size + fleet value);
				//the reserved occupancy boxes are unchanged (space was held all along).
				if ($revived > 0){
					$hangar->hangarUsage[$idx]['flightSize'] = $oldSize + $revived;
				}
				$hangar->hangarUsage[$idx]['regenerated'] = $gamedata->turn;

				if (($revived + $healed) > 0){
					$note = new IndividualNote(
						-1, $gamedata->id, $gamedata->turn, $gamedata->phase,
						$carrier->id, $hangar->id,
						'hangarRegenEvent', 'Docked flight regenerated',
						$flight->id . ':' . ($entry['phpclass'] ?? '') . ':' . $revived . ':' . $healed
					);
					Manager::insertIndividualNote($note);
				}
			}
		}
	}

	/* End any DisengagedFighter (combat dropout) critical on a fighter that has just
	 * been regenerated while docked, so the revived craft rejoins its flight cleanly
	 * (isDestroyed no longer folds in a stale dropout). Uses the same turnend + forceModify
	 * mechanism SelfRepair/repairCritical uses: setting turnend = current turn makes
	 * hasCritical() return false for every LATER turn, and forceModify persists that
	 * turnend to tac_critical (the only field the modify path writes). inEffect=false
	 * clears it for the rest of THIS request too (rendering + the same-turn relaunch).
	 * Only touches DisengagedFighter — a regen flight can't be docked/split/cut-off. */
	private static function clearDropoutCrit($fighter, int|float|null $turn): void{
		if (!($fighter instanceof Fighter) || !is_array($fighter->criticals)) return;
		foreach ($fighter->criticals as $crit){
			if ($crit->phpclass !== 'DisengagedFighter') continue;
			if (!$crit->inEffect) continue;
			if ($crit->turnend > 0 && $crit->turnend < $turn) continue;   //already ended
			$crit->turnend = $turn;
			$crit->inEffect = false;
			$crit->forceModify = true;   //persist the turnend (only meaningful for a crit already in the DB)
			$crit->updated = true;
		}
	}

	/* === Fighter Rails: structure-coupled destruction (B5W §10.1) ========= */

	/* The "owning" rail for a structure block: the lowest-id FighterRail mounted
	 * on $structure. Deterministic across requests (system ids are stable), so a
	 * replay re-derives the same owner. Only the owner rolls/persists the
	 * per-structure 1d20, guaranteeing exactly ONE roll per structure-damage
	 * event even when several rails share a structure. Returns null if no rail
	 * is attached to $structure. */
	public static function railCritOwner(ShipSystem $structure, BaseShip $ship): ?ShipSystem{
		if (!$structure) return null;
		$owner = null;
		foreach (self::collectRails($ship) as $rail){
			if ($rail->getStructureSystem() !== $structure) continue;
			if ($owner === null || (int)$rail->id < (int)$owner->id) $owner = $rail;
		}
		return $owner;
	}

	/* End-of-turn rail crit check, called from Hangar::criticalPhaseEffects for
	 * every rail. When the rail's parent structure took damage this turn, the
	 * OWNING rail (railCritOwner) rolls an unmodified 1d20 — on a natural 16-20
	 * one ENTIRE rail on that structure is destroyed (auto-picked) and its
	 * fighters attempt escape. Non-owning rails on the same structure no-op
	 * (the owner already covered the structure's single roll). There is NO
	 * per-structure-point box attrition — the only in-battle box-loss paths are
	 * this 1d20 and full structure-block destruction (the inherited fall-off).
	 *
	 * Replay-deterministic: the rolled value is read from a railCritRoll note
	 * via FighterRail::onIndividualNotesLoaded (railCritLoadedTurn/Value) when
	 * present for this turn, and only rolled fresh + persisted on the live Fire
	 * Phase advance. */
	public static function onRailStructureDamage(ShipSystem $rail, BaseShip $ship, TacGamedata $gamedata): void{
		$structure = $rail->getStructureSystem();
		if (!$structure) return;

		//Only the owning rail rolls for its structure (per-structure dedup).
		$owner = self::railCritOwner($structure, $ship);
		if ($owner !== $rail) return;

		//Roll only if the structure took post-armour damage THIS turn.
		if ($structure->damageReceivedOnTurn($gamedata->turn) <= 0) return;

		//Replay-deterministic roll: reuse the stored value when this turn's
		//railCritRoll note was loaded; otherwise roll fresh and persist.
		if ($rail->railCritLoadedTurn === (int)$gamedata->turn){
			$roll = (int)$rail->railCritLoadedValue;
		} else {
			$roll = Dice::d(20);   //NO crit modifiers (B5W: ignore weapon bonuses)
			self::recordRailCritRoll($rail, $roll, $gamedata);
			//Stamp the loaded fields so a second pass in the same request (or a
			//re-entry) treats the roll as already taken.
			$rail->railCritLoadedTurn  = (int)$gamedata->turn;
			$rail->railCritLoadedValue = $roll;
		}
		//$roll = 17; //For debugging reasons.		
		if ($roll >= 16){
			$target = self::pickRailToDestroy($structure, $ship);
			if ($target) self::destroyEntireRail($target, $ship, $gamedata);
		}
	}

	/* Full-structure-block loss: when a rail's parent (external) structure is
	 * itself destroyed this turn, EVERY rail on that block is destroyed with it
	 * (the inherited isDestroyed fall-off drops them a turn later, but the boxes
	 * are gone now) and all their docked fighters attempt escape — the second of
	 * the two box-loss paths (the 1d20 whole-rail crit being the first). The
	 * carrier itself is NOT destroyed here (only PRIMARY structure loss kills a
	 * ship; an external block dying leaves the carrier alive) — the destroyed-
	 * CARRIER case is owned by Stage 18's processCarrierDestructionEscapes, which
	 * already covers rails via collectHangars. Called for every rail; per-
	 * structure dedup via railCritOwner so the block's rails are processed once.
	 *
	 * Replay-safe WITHOUT a roll note: railBoxEscape clears each rail's hangarUsage
	 * after spawning, so a replay scrub re-enters with empty usage → zero escape
	 * candidates → no double-spawn (same idempotency the 1d20 path relies on). The
	 * per-rail escape d20 is re-rolled on replay but never reached (no candidates).
	 *
	 * Returns true if the structure was destroyed (so the caller skips the 1d20
	 * crit — the rails are already gone). */
	public static function onRailStructureLost(ShipSystem $rail, BaseShip $ship, TacGamedata $gamedata): bool{
		$structure = $rail->getStructureSystem();
		if (!$structure) return false;

		//Only the owning rail processes the block (per-structure dedup), so N
		//rails on one destroyed block escape exactly once each, not N×.
		$owner = self::railCritOwner($structure, $ship);
		if ($owner !== $rail) {
			//Non-owner: report whether the block is gone so the caller still
			//skips this rail's 1d20 (the owner did the escape work).
			return $structure->isDestroyed($gamedata->turn);
		}

		//Structure intact → nothing to do here; the 1d20 path handles damage.
		if (!$structure->isDestroyed($gamedata->turn)) return false;

		//Every rail on the dead block loses all its boxes. shedBoxesFromBay sheds
		//each rail's craft (escape per d20) and trims the host entries; a flight
		//spanning two rails on THIS block is shed across both per-rail passes (its
		//flightSize reaches 0 and the entry compacts). Re-homing onto a sibling is
		//suppressed for a sibling that is itself a destroyed-block rail (shedBoxes
		//FromBay's getRemainingHealth<=0 guard), so survivors don't migrate onto a
		//dying bay. Stage 21.3: replaces the pre-no-split railBoxEscape + blanket
		//hangarUsage clear, which lost foreign-occupancy survivors hosted elsewhere.
		foreach (self::collectRails($ship) as $r){
			if ($r->getStructureSystem() !== $structure) continue;
			self::shedBoxesFromBay($r, $ship, $gamedata);
		}
		return true;
	}

	/* Which rail on $structure the 16-20 crit destroys. The tabletop lets the
	 * OWNING PLAYER choose; a player-choice dialog is a future polish item
	 * (mirrors the Stage 18.6 auto-pick-then-optional-override note). Auto-pick
	 * heuristic (Stage 21.3, player-favourable):
	 *   1. Prefer an EMPTY rail (no stored craft — own or foreign occupancy): a
	 *      player would sacrifice a bare rail before one carrying fighters. Among
	 *      empties, pick the smallest remaining boxes.
	 *   2. If every rail on the block is occupied, fall back to the smallest
	 *      remaining-boxes rail (smallest sacrifice — e.g. a StrikeCarrier loses a
	 *      3-box rail before a 6-box one).
	 * Ties broken by encounter (collectRails) order for replay determinism. */
	public static function pickRailToDestroy(array|ShipSystem|null $structure, BaseShip $ship){
		$emptyTarget = null;  $emptyBoxes = PHP_INT_MAX;
		$anyTarget   = null;  $anyBoxes   = PHP_INT_MAX;
		foreach (self::collectRails($ship) as $rail){
			if ($rail->getStructureSystem() !== $structure) continue;
			$rem = (int)$rail->getRemainingHealth();
			if ($rem <= 0) continue;
			if ($rem < $anyBoxes){ $anyTarget = $rail; $anyBoxes = $rem; }
			//usageCountFor is occupancy-aware: empty means no own craft AND no foreign
			//occupancy boxes from a sibling-hosted multi-bay flight spilling here.
			//<= 0 (not === 0): a rail holding a single ultralight has fractional usage
			//(0.5) and is NOT empty — it must stay out of the empty-preferred set so a
			//crit sacrifices a bare rail before one carrying a fighter. A strict === 0
			//would also break on the float/int mismatch (0.0 === 0 is false in PHP).
			if (self::usageCountFor($rail) <= 0 && $rem < $emptyBoxes){
				$emptyTarget = $rail; $emptyBoxes = $rem;
			}
		}
		return $emptyTarget !== null ? $emptyTarget : $anyTarget;
	}

	/* Destroy an entire rail: mark all its remaining boxes destroyed via a single
	 * DamageEntry on the rail itself (replay-safe, no new note state — getRemaining
	 * Health recomputes capacity to 0 on reload), then shed every craft that lived
	 * in those boxes (escape attempt + host-entry shrink).
	 *
	 * Stage 21.3 (no-split): the boxes on this rail may belong to entries hosted on
	 * a SIBLING bay (occupancy spilled onto this rail) as well as to entries hosted
	 * here. shedBoxesFromBay handles both — it sheds from the correct host flight
	 * and trims the host entry's occupancy, leaving survivors on intact bays as ONE
	 * ship. Any own-entry stash that survives the shed is then cleared (its boxes are
	 * gone); foreign-occupancy entries were trimmed in place on their host bay. */
	public static function destroyEntireRail($rail, BaseShip $ship, TacGamedata $gamedata): void{
		$remaining = (int)$rail->getRemainingHealth();
		if ($remaining > 0){
			$entry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $rail->id, $remaining, 0, 0, -1, true, false, "Rail destroyed", "RailCrit");
			$entry->updated = true;
			$rail->damage[] = $entry;
		}

		//Shed the craft that occupied this rail's boxes (escape per d20) and trim /
		//re-home the host entries. shedBoxesFromBay owns the stash mutation now (it
		//re-homes a surviving multi-bay entry whose host WAS this rail onto a
		//surviving sibling), so we do NOT blanket-clear $rail->hangarUsage here —
		//that would drop survivors accounted via a sibling's occupancy.
		self::shedBoxesFromBay($rail, $ship, $gamedata);
	}

	/* Stage 21.3 — occupancy-aware lost-box shedding. A bay (rail) lost all its
	 * boxes; shed exactly the craft those boxes held, wherever their host entry
	 * lives. Under the no-split model a flight is ONE entry on its primary bay with
	 * an occupancy list spanning bays, so the boxes on $rail may belong to:
	 *   (a) an entry HOSTED on $rail (with or without occupancy), or
	 *   (b) an entry hosted on a SIBLING bay whose occupancy spills onto $rail.
	 * Either way we shed only the craft on THIS rail's boxes, run the escape d20 on
	 * them, and trim the host entry (occupancy line for $rail + flightSize) — the
	 * survivors stay docked on intact bays as the same ship. A multi-bay entry whose
	 * HOST was this rail but which keeps boxes on a sibling is re-homed onto that
	 * sibling (so it isn't lost when the rail's stash is gone).
	 *
	 * Replay-safe: the trim drops this rail's occupancy AND clears the destroyed
	 * rail's own hangarUsage of anything fully shed, so a replay scrub re-enters
	 * with the boxes already gone → zero candidates → no double spawn (same
	 * idempotency the old whole-rail clear relied on). */
	public static function shedBoxesFromBay($rail, BaseShip $carrier, TacGamedata $gamedata): void{
		$railId = (int)$rail->id;
		//PASS 1 — identify every entry holding boxes on this rail, keyed by a STABLE
		//identity (host hangar id + dockedFlightId|phpclass|index) so the later trim
		//re-resolves the live index (a compaction on the same host shifts indices).
		//Walk ALL of the carrier's hangars (foreign-occupancy hosts live elsewhere);
		//also catch own no-occupancy entries hosted directly on the destroyed rail.
		$affected = array();
		foreach (self::collectHangars($carrier) as $h){
			if (!is_array($h->hangarUsage)) continue;
			foreach ($h->hangarUsage as $idx => $entry){
				$boxesHere = 0;
				if (!empty($entry['occupancy']) && is_array($entry['occupancy'])){
					$boxesHere = self::entryBoxesOnHangar($entry, $railId);
				} elseif ((int)$h->id === $railId){
					//Legacy / single-bay entry hosted directly on the destroyed rail.
					$boxesHere = self::boxesForEntry($entry);
				}
				if ($boxesHere <= 0) continue;
				//Don't clamp bpc to >=1: ultralights cost 0.5 box each, so a 1.5-box
				//rail holds 3 of them — ceil(1.5/0.5)=3 craft to shed, not ceil(1.5/1)=2.
				$bpc   = self::boxesPerCraftForEntry($entry);
				if ($bpc <= 0) $bpc = 1;
				$craftToShed = min((int)($entry['flightSize'] ?? 0), (int)ceil($boxesHere / $bpc));
				if ($craftToShed <= 0) continue;
				$affected[] = array(
					'host'       => $h,
					'dockedId'   => isset($entry['dockedFlightId']) ? (int)$entry['dockedFlightId'] : 0,
					'phpclass'   => (string)($entry['phpclass'] ?? ''),
					'origIdx'    => $idx,
					'entry'      => $entry,
					'shed'       => $craftToShed,
				);
			}
		}
		if (empty($affected)) return;

		//PASS 2 — escape attempt per affected entry (touches only flights/criticals,
		//never the hangarUsage arrays, so indices stay valid through this pass).
		foreach ($affected as $a){
			self::escapeShedCraft($carrier, $rail, $a['entry'], $a['shed'], $gamedata);
		}

		//PASS 3 — trim each host entry (re-resolved by identity, compaction-safe) and
		//re-home a surviving multi-bay entry whose host WAS the destroyed rail.
		foreach ($affected as $a){
			self::trimHostEntryAfterShed($a['host'], $a['dockedId'], $a['phpclass'], $a['origIdx'], $railId, $a['shed']);
		}
	}

	/* Run the escape d20 over the $k craft shed off a destroyed bay for one host
	 * entry: the first $maxEscape (most-ammo / least-damaged first) spawn as a
	 * "<name> - Split" flight at the carrier's hex with the rail-direction facing +
	 * the -50 next-turn penalty (rule 3: a forced evac IS penalised). Mirrors the
	 * partial-launch state-copy path (launchWholeFlight) but with an escape roll
	 * gating which of the $k fly free. The host-entry trim is done separately in
	 * PASS 3 (trimHostEntryAfterShed).
	 *
	 * Stage 21.7: the two fates of a shed craft are now marked DIFFERENTLY so the
	 * fleet list values them correctly:
	 *   - ESCAPEES → spawned onto the "<name> - Split" row (value preserved there) →
	 *     SplitLaunchedFighter on the remnant, so the remnant's base excludes them
	 *     (counting them here would double them against the escape row).
	 *   - NON-ESCAPEES → destroyed with the rail → a real lethal DamageEntry, so they
	 *     stay in the remnant's paid roster at 0 combat value ("0 / their points"),
	 *     exactly like any combat-destroyed craft.
	 * Previously every shed craft got DisengagedFighter, so the remnant double-counted
	 * the escapees as lost while the Split row also showed them.
	 *
	 * Told in the combat log (bayLossLog), one entry per shed entry - each rolls its
	 * own d20. */
	private static function escapeShedCraft(BaseShip $carrier, $rail, $entry, $k, TacGamedata $gamedata): void{
		$dockedId = isset($entry['dockedFlightId']) ? (int)$entry['dockedFlightId'] : 0;
		$flight   = $dockedId > 0 ? $gamedata->getShipById($dockedId) : null;
		$bayName  = (string)$rail->displayName;
		if (!($flight instanceof FighterFlight)){
			//anonymous/auto entry: no per-craft escape, trim only - so all $k are lost (default
			//shuttles left out of the log, as from the carrier's escape roll)
			$phpclass = (string)($entry['phpclass'] ?? '');
			if ($k > 0 && !self::isDefaultShuttleClass($phpclass)){
				self::bayLossLog($carrier, "'s $bayName is destroyed with $k craft aboard.", array(),
					array(self::escapeLogPart(null, $phpclass, $k, $carrier)), "the $bayName", 0, $gamedata);
			}
			return;
		}

		$roll = Dice::randomInt(1, 20);
		$maxEscape = self::computeEscapeCount($roll, $k);

		//Pre-shed active count for the proportional enhancement-value split below.
		$activeBefore = $flight->countActiveCraft($gamedata->turn);

		$shed = self::selectFightersForExtraction($flight, $k, $gamedata);
		if (empty($shed)) return;

		$escapees = ($maxEscape > 0) ? array_slice($shed, 0, $maxEscape) : array();
		//a fighter officer among the escapees takes his cost with him (OFFICERS_PLAN.md Stage 4)
		$officerEscapes = Officers::officerAmong($flight, $escapees, $gamedata->turn);
		$escapeFlight = null;
		if (!empty($escapees)){
			$escapeId = self::spawnRailEscapeFlight($carrier, $rail, $entry, $flight, $escapees, $gamedata);
			if ($escapeId) $escapeFlight = $gamedata->getShipById((int)$escapeId);
		}

		//Set membership of the escapees so we can mark the rest as destroyed.
		$escapeeIds = array();
		foreach ($escapees as $e){ $escapeeIds[(int)$e->id] = true; }

		$escapeeCount = 0;   //left to their own row — excluded from remnant base
		$lostCount = 0;
		foreach ($shed as $f){
			if ($f->isDestroyed($gamedata->turn)) continue;
			if (isset($escapeeIds[(int)$f->id])){
				//Escaped onto the "- Split" row — mark as launched-away (value lives there).
				$crit = new SplitLaunchedFighter(-1, $flight->id, $f->id, 'SplitLaunchedFighter', $gamedata->turn);
				$crit->updated = true; $crit->newCrit = true;
				$f->criticals[] = $crit;
				$escapeeCount++;
			} else {
				$lostCount++;
				//Did NOT escape — destroyed with the rail. Lethal DamageEntry (armour 0,
				//destroyed=true) so it reads as destroyed (0 CV) and stays in the
				//remnant's paid roster: the row shows it as "0 / its points".
				$lethal = max(1, (int)$f->getRemainingHealth());
				$dmg = new DamageEntry(
					-1, $flight->id, -1, $gamedata->turn, $f->id,
					$lethal, 0, 0, -1, true, false, "Lost with destroyed bay", "RailCrit"
				);
				$dmg->updated = true;
				$f->damage[] = $dmg;
			}
		}

		$total = $escapeeCount + $lostCount;
		if ($total > 0){
			self::bayLossLog($carrier,
				"'s $bayName is destroyed (escape roll $roll on 1d20): $escapeeCount of $total craft escaped.",
				($escapeFlight && $escapeeCount > 0) ? array(self::escapeLogPart($escapeFlight, '', $escapeeCount, $carrier)) : array(),
				($lostCount > 0) ? array(self::escapeLogPart($flight, '', $lostCount, $carrier)) : array(),
				"the $bayName", $roll, $gamedata);
		}

		//Stage 21.5/21.7 (value): only the ESCAPEES leave the remnant's value (their
		//enhancement share went with them onto the "- Split" flight, via
		//spawnLaunchedKFlight's pointCostEnh = round(total*E/N)). Subtract exactly that
		//escapee share so the two rows don't double-count it. The NON-escaping dead
		//keep their enhancement share ON the remnant — it's "lost points" shown as
		//0/their-value, not moved to another row. If every craft escaped (no remnant
		//survivors with value to show) the proportional drop still holds.
		if ($escapeeCount > 0 && $activeBefore > 0 && $escapeeCount < $activeBefore){
			$totalEnh = (int)round((float)($flight->pointCostEnh ?? 0) + (float)($flight->pointCostEnh2 ?? 0));
			if ($totalEnh > 0){
				//the remnant keeps a fighter officer's own price only if he did not escape - of several Expert Pilots, the
				//ones who stayed (Officers::shareWithCraft; exactly the old proportion on a flight without one)
				$remnantEnh = Officers::shareWithCraft($flight, $totalEnh, $activeBefore - $escapeeCount, $activeBefore,
					Officers::officersAboard($flight) - $officerEscapes);
				$flight->pointCostEnh  = $remnantEnh;
				$flight->pointCostEnh2 = 0;
				Manager::insertSingleEnhValue($flight->id, $remnantEnh);
			}
		}
	}

	/* PASS 3 of shedBoxesFromBay: re-resolve the host entry by identity (its live
	 * index may have shifted from a prior trim's compaction), trim it by $k craft +
	 * drop the destroyed bay's occupancy line, then re-home it if it was hosted ON
	 * the destroyed rail but still has boxes on a surviving sibling. */
	private static function trimHostEntryAfterShed($host, $dockedId, $phpclass, $origIdx, int $lostBayId, $k): void{
		$idx = self::resolveEntryIndex($host, $dockedId, $phpclass, $origIdx);
		if ($idx === null) return;

		//If the destroyed bay IS this entry's host, capture where the survivor will
		//re-home BEFORE the trim (which may collapse + unset the occupancy list).
		//The re-home target is the first surviving (boxes>0, not-destroyed) sibling
		//bay in the entry's occupancy other than the dead host. Full-block loss
		//destroys sibling rails too — skip any candidate with 0 remaining health so a
		//survivor never migrates onto a dying bay (a later per-rail pass sheds it).
		$reHomeTo = null;
		$hostIsLostBay = ((int)$host->id === (int)$lostBayId);
		if ($hostIsLostBay){
			$e0 = $host->hangarUsage[$idx];
			if (!empty($e0['occupancy']) && is_array($e0['occupancy'])){
				foreach ($e0['occupancy'] as $occ){
					$sid = (int)($occ['systemId'] ?? 0);
					if ($sid === (int)$lostBayId || (int)($occ['boxes'] ?? 0) <= 0) continue;
					$cand = self::hangarById($host->getUnit(), $sid);
					if (!$cand || $cand === $host || (int)$cand->getRemainingHealth() <= 0) continue;
					$reHomeTo = $cand;
					break;
				}
			}
		}

		self::trimEntryForLostBay($host, $idx, $lostBayId, $k);

		if (!$hostIsLostBay) return;   //sibling-hosted entry: trimmed in place, done.

		//The entry (if it survived) is still physically in the dead rail's stash.
		//Move it to the captured surviving sibling; if none survives, drop the residue
		//(its only remaining boxes were on bays that are all gone).
		$idx = self::resolveEntryIndex($host, $dockedId, $phpclass, $idx);
		if ($idx === null) return;   //fully shed (flightSize hit 0) — already compacted.
		$e = $host->hangarUsage[$idx];
		array_splice($host->hangarUsage, $idx, 1);
		$host->hangarUsage = array_values($host->hangarUsage);
		if ($reHomeTo) $reHomeTo->hangarUsage[] = $e;
	}

	/* Find a stash entry's current index on $host by (dockedFlightId, phpclass),
	 * preferring $hintIdx when it still matches (cheap fast path). Returns null if
	 * the entry is gone (fully shed/compacted). */
	private static function resolveEntryIndex($host, $dockedId, $phpclass, $hintIdx){
		if (!is_array($host->hangarUsage)) return null;
		$matches = function($e) use ($dockedId, $phpclass){
			if (($e['phpclass'] ?? '') !== $phpclass) return false;
			return (int)($e['dockedFlightId'] ?? 0) === (int)$dockedId;
		};
		if (isset($host->hangarUsage[$hintIdx]) && $matches($host->hangarUsage[$hintIdx])) return $hintIdx;
		foreach ($host->hangarUsage as $i => $e){
			if ($matches($e)) return $i;
		}
		return null;
	}

	/* Hangar (incl. rail/catapult) on $ship by system id, or null. */
	private static function hangarById($ship, $id){
		if (!$ship) return null;
		foreach (self::collectHangars($ship) as $h){
			if ((int)$h->id === (int)$id) return $h;
		}
		return null;
	}

	/* Spawn a "<name> - Split" escape flight carrying the chosen escapee fighters'
	 * state, at the carrier's current hex with (facing + rail direction) and the
	 * -50 LaunchedThisTurn penalty (rule 3: a forced rail evac IS penalised next
	 * turn, unlike a clean rail launch). Mirrors spawnLaunchedKFlight + the partial
	 * launch state-copy, but applies escape (penalised) crits. Returns the new id. */
	private static function spawnRailEscapeFlight(BaseShip $carrier, $rail, $entry, $sourceFlight, array $escapees, TacGamedata $gamedata){
		$phpclass = (string)($entry['phpclass'] ?? '');
		$count = count($escapees);
		if ($phpclass === '' || !class_exists($phpclass) || $count <= 0) return null;

		$lastMove = $carrier->getLastMovement();
		if (!$lastMove) return null;
		$escDir = (int)$rail->direction;
		if (is_array($rail->directions) && !empty($rail->directions)) $escDir = (int)$rail->directions[0];
		$spawnPos = $lastMove->position;
		$heading  = (int)$lastMove->heading;
		$facing   = ((((int)$lastMove->facing + $escDir) % 6) + 6) % 6;
		$speed    = (int)$lastMove->speed;

		$flightName = self::dockedSplitName($entry);
		if ($flightName === null) $flightName = self::flightNameFor($phpclass, $carrier);
		$escapeFlight = self::spawnLaunchedKFlight($phpclass, $count, $flightName, $carrier, $spawnPos, $heading, $facing, $speed, $sourceFlight, $gamedata,
			Officers::officerAmong($sourceFlight, $escapees, $gamedata->turn));
		if (!$escapeFlight) return null;

		//Copy the chosen escapees' ammo/damage/crit state onto the new flight - a fighter officer among
		//them goes too, his fighter first (OFFICERS_PLAN.md Stage 4, Officers::followFighter).
		self::copyFlightAmmoEnhancements($sourceFlight, $escapeFlight, $gamedata);
		Officers::followFighter($sourceFlight, $escapeFlight, $escapees, $gamedata);
		$targetFighters = array();
		foreach ($escapeFlight->systems as $f){ if ($f instanceof Fighter) $targetFighters[] = $f; }
		for ($i = 0; $i < count($escapees); $i++){
			if (!isset($targetFighters[$i])) break;
			self::copyFighterStateToTarget($escapees[$i], $targetFighters[$i], $escapeFlight, $gamedata);
		}

		//A forced rail evac IS penalised next turn (NOT a clean rail launch).
		self::applyEscapeCrits($escapeFlight, $gamedata);
		self::writeEscapeEventNote($carrier, $rail, $escapeFlight, $count, 'railEvac', $gamedata);
		return $escapeFlight->id;
	}

	/* Trim a host entry because bay $lostBayId was destroyed: flightSize -$k and
	 * remove $k*bpc boxes from the occupancy line for $lostBayId SPECIFICALLY (the
	 * destroyed bay), unlike shrinkDockedEntry which trims smallest-bay-first. If the
	 * entry empties, compact it away. */
	private static function trimEntryForLostBay($host, $entryIdx, int $lostBayId, $k): void{
		if (!is_array($host->hangarUsage) || !isset($host->hangarUsage[$entryIdx])) return;
		$e = $host->hangarUsage[$entryIdx];
		//Fractional-safe bpc (ultralight 0.5); free only whole boxes the removed
		//craft fully vacate (floor) so a leftover half-box stays reserved.
		$bpc = self::boxesPerCraftForEntry($e);
		if ($bpc <= 0) $bpc = 1;
		$e['flightSize'] = max(0, (int)($e['flightSize'] ?? 0) - (int)$k);
		$boxesToFree = (int)floor((int)$k * $bpc);

		if (!empty($e['occupancy']) && is_array($e['occupancy'])){
			$occ = array();
			foreach ($e['occupancy'] as $o){
				$b = (int)($o['boxes'] ?? 0);
				if ((int)($o['systemId'] ?? 0) === (int)$lostBayId && $boxesToFree > 0){
					$drop = min($b, $boxesToFree);
					$b -= $drop; $boxesToFree -= $drop;
				}
				if ($b > 0) $occ[] = array('systemId' => (int)$o['systemId'], 'boxes' => $b);
			}
			//A single surviving bay no longer needs an occupancy list (it's a plain
			//single-bay entry again); >1 keeps the multi-bay shape.
			if (count($occ) > 1) $e['occupancy'] = $occ; else unset($e['occupancy']);
		}

		if ((int)$e['flightSize'] <= 0){
			array_splice($host->hangarUsage, $entryIdx, 1);
			$host->hangarUsage = array_values($host->hangarUsage);
		} else {
			$host->hangarUsage[$entryIdx] = $e;
		}
	}

	/* Persist the rail's 1d20 result on the owning rail for replay determinism.
	 * Written ONLY from setCriticals (the live Fire Phase advance), never from a
	 * player submission, so the Stage-15 POST-side-reconstruction clobber trap
	 * doesn't apply. notekey_human kept <= 40 chars (tac_individual_notes column). */
	private static function recordRailCritRoll(ShipSystem $rail, $roll, TacGamedata $gamedata): void{
		$ship = $rail->getUnit();
		$shipId = $ship ? $ship->id : 0;
		$payload = json_encode(array('roll' => (int)$roll, 'turn' => (int)$gamedata->turn));
		$note = new IndividualNote(
			-1,
			$gamedata->id,
			$gamedata->turn,
			$gamedata->phase,
			$shipId,
			$rail->id,
			'railCritRoll',
			'Fighter rail critical roll',
			$payload
		);
		Manager::insertIndividualNote($note);
	}

	/* === B5W Inadequate Hangars (Unreliable) ============================= */

	/* Replay-deterministic die roll for an inadequate hangar's launch-abort /
	 * landing-damage checks. setCriticals re-runs on every replay scrub and
	 * Dice::d is non-deterministic, so on the LIVE Fire Phase advance we roll
	 * fresh, append the result to the hangar's running hangarInadequateRoll note
	 * for this turn, and stamp the loaded cache; on a replay re-run we consume
	 * the next roll from the cache loaded by Hangar::onIndividualNotesLoaded.
	 * Rolls are consumed FIFO in the same order they were taken, so a turn's
	 * launch and landing rolls reproduce exactly. Mirrors the FighterRail
	 * railCritRoll mechanism, generalised to a multi-roll-per-turn queue. */
	public static function nextInadequateRoll($hangar, int $sides, TacGamedata $gamedata): int|float{
		$turn = (int)$gamedata->turn;
		//Replay path: a cache loaded for THIS turn means the rolls were already
		//taken on the live advance — consume the next one in order.
		if ((int)$hangar->inadequateLoadedTurn === $turn
			&& is_array($hangar->inadequateLoadedRolls)
			&& !empty($hangar->inadequateLoadedRolls)) {
			return (int)array_shift($hangar->inadequateLoadedRolls);
		}
		//Live path: roll fresh and persist. The first live roll of the turn
		//switches the cache out of "loaded" mode (stamp this turn, empty queue)
		//so any stale loaded values can't be re-consumed.
		if ((int)$hangar->inadequateLoadedTurn !== $turn) {
			$hangar->inadequateLoadedTurn  = $turn;
			$hangar->inadequateLoadedRolls = array();
		}
		$roll = Dice::d((int)$sides);
		self::recordInadequateRoll($hangar, $roll, $gamedata);
		return $roll;
	}

	/* Append one inadequate-hangar roll to this hangar's running per-turn note.
	 * Each roll is its own note row (notekey 'hangarInadequateRoll'); on load
	 * Hangar::onIndividualNotesLoaded gathers every note for the current turn
	 * (ordered by id) back into inadequateLoadedRolls. Written ONLY from the live
	 * setCriticals advance (same as recordRailCritRoll), so the POST-side
	 * reconstruction clobber trap doesn't apply. */
	private static function recordInadequateRoll($hangar, int|float $roll, TacGamedata $gamedata): void{
		$ship = $hangar->getUnit();
		$shipId = $ship ? $ship->id : 0;
		$payload = json_encode(array('roll' => (int)$roll, 'turn' => (int)$gamedata->turn));
		$note = new IndividualNote(
			-1,
			$gamedata->id,
			$gamedata->turn,
			$gamedata->phase,
			$shipId,
			$hangar->id,
			'hangarInadequateRoll',
			'Inadequate hangar roll',
			$payload
		);
		Manager::insertIndividualNote($note);
	}

	/* Build the artificial FireOrder used to surface an inadequate-hangar event
	 * in the combat log (launch abort or landing damage). Mirrors the self-ram
	 * convention used by ShipSystem marine missions / HangarOps ShadowReabsorb:
	 * shooter = target = the carrier, weapon = its RammingAttack. The caller fills
	 * $fireOrder->pubnotes with the player-visible message. Returns null when the
	 * carrier somehow has no RammingAttack (every ship normally does) — the event
	 * still resolves mechanically, just without a log line. */
	private static function inadequateLogOrder(BaseShip $carrier, string $label, TacGamedata $gamedata): ?FireOrder{
		$rammingSystem = $carrier->getSystemByName("RammingAttack");
		if (!$rammingSystem) return null;
		$fireOrder = new FireOrder(
			-1, "normal", $carrier->id, $carrier->id,
			$rammingSystem->id, -1, $gamedata->turn, 1,
			100, 100, 1, 1, 0,
			0, 0, $label, 10000
		);
		$fireOrder->addToDB = true;
		$rammingSystem->fireOrders[] = $fireOrder;
		return $fireOrder;
	}

	/* B5W Inadequate Hangars LAUNCH check. Called from the launch executors at the
	 * point a launch is confirmed otherwise-legal but BEFORE any state mutation.
	 * On an inadequate bay, rolls 1d6 "for that flight"; a "1" aborts the launch
	 * this turn (the craft stay docked, the launch budget is NOT charged, and the
	 * player may retry next turn). Records a launch-fail note (so the existing
	 * hangar event log shows the abort) plus an artificial RammingAttack FireOrder
	 * so the abort surfaces in the combat log. Returns true when the launch is
	 * ABORTED (caller must bail), false when it may proceed. A non-inadequate bay
	 * always returns false. */
	public static function inadequateLaunchAborts(BaseShip $carrier, ShipSystem $bay, string $phpclass, int $size, TacGamedata $gamedata): bool{
		if (empty($bay->inadequate)) return false;
		$roll = self::nextInadequateRoll($bay, 6, $gamedata);
		if ($roll != 1) return false;

		self::launchFailNote($carrier, $bay, $phpclass, (int)$size, 'inadequate hangar — launch aborted', $gamedata);
		$label = self::flightNameFor($phpclass, $carrier);
		$fo = self::inadequateLogOrder($carrier, 'InadequateHangar', $gamedata);
		if ($fo) {
			$fo->pubnotes .= " Inadequate Hangar: $label aborted its launch (rolled 1 on 1d6) and stays docked — it may try to launch again next turn.";
		}
		return true;
	}

	/* B5W Inadequate Hangars LANDING damage. "When a flight (or partial flight)
	 * attempts to land, roll 1d6 for each fighter. If a 1 appears, score 1d6
	 * damage on the fighter (ignoring armor)." Selects the (up to) $wantCount
	 * fighters that will actually land — most-damaged first, matching dockFighters'
	 * priority so the rolled craft are exactly the ones that land on a partial
	 * dock — rolls 1d6 per fighter, and on a "1" applies a 1d6 armour-ignoring
	 * DamageEntry. A hit that meets/exceeds the fighter's remaining health destroys
	 * it (destroyed=true) so it drops out of the dockable count and its hangar box
	 * is freed. Each outcome is appended to one RammingAttack FireOrder so the
	 * landing damage surfaces in the combat log. Both rolls go through
	 * nextInadequateRoll so a replay reproduces them exactly. Returns the number
	 * of fighters destroyed on landing. */
	public static function applyInadequateLandingDamage($flight, $bay, $wantCount, BaseShip $carrier, TacGamedata $gamedata): int{
		if (empty($bay->inadequate)) return 0;
		if (!($flight instanceof FighterFlight)) return 0;

		//Candidate landing fighters: live, attached (not cut off) craft, ordered
		//most-damaged first to match dockFighters' selection (so a partial dock
		//rolls for the same craft that actually land).
		$candidates = array();
		foreach ($flight->systems as $idx => $f) {
			if (!($f instanceof Fighter)) continue;
			if ($f->isDestroyed($gamedata->turn)) continue;
			if (self::isFighterCutOff($f)) continue;   //cut-off integrated craft can't land
			$candidates[] = array('fighter' => $f, 'idx' => $idx, 'damage' => (int)$f->getTotalDamage());
		}
		usort($candidates, function($a, $b){
			if ($a['damage'] !== $b['damage']) return $b['damage'] - $a['damage'];
			return $b['idx'] - $a['idx'];
		});

		$landing = max(1, (int)$wantCount);
		if ($landing > count($candidates)) $landing = count($candidates);
		if ($landing <= 0) return 0;

		$label = self::flightNameFor($flight->phpclass, $carrier);
		$fo = null;   //created lazily — only when something actually happens
		$destroyed = 0;
		for ($i = 0; $i < $landing; $i++) {
			$f = $candidates[$i]['fighter'];
			$landRoll = self::nextInadequateRoll($bay, 6, $gamedata);
			if ($landRoll != 1) continue;

			$dmgRoll = self::nextInadequateRoll($bay, 6, $gamedata);
			$remaining = (int)$f->getRemainingHealth();
			$isDestroyed = ($dmgRoll >= $remaining);
			$applied = min($dmgRoll, max(1, $remaining));   //don't log more than it could take
			$dmg = new DamageEntry(
				-1, $flight->id, -1, $gamedata->turn, $f->id,
				$applied, 0 /*armour ignored*/, 0, -1, $isDestroyed, false,
				"Inadequate hangar landing", "InadequateHangar"
			);
			$dmg->updated = true;
			$rammingSystem = $carrier->getSystemByName("RammingAttack");
			if ($rammingSystem) { $dmg->shooterid = $carrier->id; $dmg->weaponid = $rammingSystem->id; }
			$f->damage[] = $dmg;

			if ($fo === null) $fo = self::inadequateLogOrder($carrier, 'InadequateHangar', $gamedata);
			if ($fo) {
				//Lead every line after the first with <br>; the first joins straight
				//onto the combat-log entry text (no leading blank line under short-text).
				$sep = ($fo->pubnotes === '') ? '' : '<br>';
				$fo->pubnotes .= $isDestroyed
					? "{$sep}Inadequate Hangar: a $label fighter bounced off an obstruction whilst landing ($applied damage) and was destroyed."
					: "{$sep}Inadequate Hangar: a $label fighter took $applied damage bouncing off an obstruction while landing.";
			}
			if ($isDestroyed) $destroyed++;
		}
		return $destroyed;
	}

	/* === Stage 15: ordnance reload pool =================================== */

	/* Total purchased reload-pool capacity for $carrier (read from the
	 * HANG_ORD lobby enhancement). Re-derived on every load; the spent
	 * portion persists separately via hangarOrdReserve notes. Returns 0
	 * for carriers that didn't buy any. */
	public static function reloadPoolCapacity(BaseShip $carrier): int{
		if (!isset($carrier->enhancementOptions) || !is_array($carrier->enhancementOptions)) return 0;
		foreach ($carrier->enhancementOptions as $opt){
			if (($opt[0] ?? '') === 'HANG_ORD') return max(0, (int)($opt[2] ?? 0));
		}
		return 0;
	}

	/* Total reload points spent across this carrier's lifetime. Read from
	 * the primary (first) hangar's $reloadPoolSpent field, which is
	 * persisted via the hangarOrdReserve note in generateIndividualNotes. */
	public static function reloadPoolSpent(BaseShip $carrier): int{
		$primary = self::primaryHangar($carrier);
		if (!$primary) return 0;
		return max(0, (int)$primary->reloadPoolSpent);
	}

	public static function reloadPoolRemaining(BaseShip $carrier): int{
		return max(0, self::reloadPoolCapacity($carrier) - self::reloadPoolSpent($carrier));
	}

	/* Try to draw $cost reload points from $carrier's pool. Returns true on
	 * success (with the primary hangar's $reloadPoolSpent incremented), false
	 * if not enough headroom. The mutation persists via the primary hangar's
	 * generateIndividualNotes which writes a hangarOrdReserve note when the
	 * counter changes — same change-detection pattern hangarUsage uses. */
	public static function drawReload(BaseShip $carrier, $cost): bool{
		$cost = (int)$cost;
		if ($cost <= 0) return true;
		if (self::reloadPoolRemaining($carrier) < $cost) return false;
		$primary = self::primaryHangar($carrier);
		if (!$primary) return false;
		$primary->reloadPoolSpent = (int)$primary->reloadPoolSpent + $cost;
		return true;
	}

	/* The single hangar on $carrier responsible for holding the
	 * hangarOrdReserve note. By convention this is the first Hangar in
	 * encounter order — same one used by populateInitialHangarUsage. */
	public static function primaryHangar(BaseShip $carrier): ?ShipSystem{
		//The primary hangar carries the carrier-level ordnance/marine pools
		//(Stage 15/17.1) and the Stage 18 escape-roll note. A FighterRail is
		//structure-coupled and frequently destroyed, so it must never become the
		//primary — pick the first NON-rail hangar regardless of ship-systems
		//order. (Falls back to the first rail only on a hypothetical rails-only
		//carrier; no such ship exists today — the StrikeCarrier has a real Hangar.)
		//Also skip LCV rails: they hold whole LCVs (no fighter stash / escape note)
		//and are ordinary targetable systems that can be destroyed by direct fire,
		//so they must never carry the carrier-level pools or escape note.
		$firstAny = null;
		foreach (self::collectHangars($carrier) as $h){
			if (!empty($h->isLCVRail)) continue;
			if ($firstAny === null) $firstAny = $h;
			if (empty($h->isRail)) return $h;
		}
		return $firstAny;
	}

	/* === Stage 17 ext: marine contingents pool ============================ */

	/* Total purchased marine-pool capacity for $carrier (read from the
	 * MAR_CONT lobby enhancement). Each point = 1 marine unit. Re-derived on
	 * every load; spent portion persists separately via hangarMarineReserve
	 * notes. Returns 0 for carriers that didn't buy any. */
	public static function marinePoolCapacity(BaseShip $carrier): int{
		if (!isset($carrier->enhancementOptions) || !is_array($carrier->enhancementOptions)) return 0;
		foreach ($carrier->enhancementOptions as $opt){
			if (($opt[0] ?? '') === 'MAR_CONT') return max(0, (int)($opt[2] ?? 0));
		}
		return 0;
	}

	/* Total marine pool points spent across this carrier's lifetime. Read
	 * from the primary hangar's $marinePoolSpent (persisted via the
	 * hangarMarineReserve note in generateIndividualNotes). */
	public static function marinePoolSpent(BaseShip $carrier): int{
		$primary = self::primaryHangar($carrier);
		if (!$primary) return 0;
		return max(0, (int)$primary->marinePoolSpent);
	}

	public static function marinePoolRemaining(BaseShip $carrier): int{
		return max(0, self::marinePoolCapacity($carrier) - self::marinePoolSpent($carrier));
	}

	/* Try to draw $cost marine-pool points from $carrier's pool. Returns
	 * true on success (with the primary hangar's $marinePoolSpent
	 * incremented), false if not enough headroom or no primary hangar
	 * exists. Mirrors drawReload exactly. */
	public static function drawMarineReload(BaseShip $carrier, int $cost): bool{
		$cost = (int)$cost;
		if ($cost <= 0) return true;
		if (self::marinePoolRemaining($carrier) < $cost) return false;
		$primary = self::primaryHangar($carrier);
		if (!$primary) return false;
		$primary->marinePoolSpent = (int)$primary->marinePoolSpent + $cost;
		return true;
	}

	/* === Stage 4: launch flow ============================================ */

	/* Spawn a new FighterFlight from a hangar's stored craft.
	 * Mirrors BallisticMineLauncher::createLoiteringMine (missile.php:2352-2412):
	 * insert ship row, set $spawned, write deploy MovementOrder, init
	 * per-system data, write replay note. Also persists tac_flightsize.
	 *
	 * On success: returns the new ship id (and $hangarUsage / $launchedThisTurn
	 * are mutated to reflect the launch). On failure: returns null and the
	 * hangar state is unchanged.
	 *
	 * NOTE: caller is responsible for validating launch eligibility BEFORE
	 * calling this — performLaunch trusts its inputs.
	 */
	public static function performLaunch(ShipSystem $hangar, BaseShip $carrier, $phpclass, $launchSize, TacGamedata $gamedata, $directionOverride = null){
		if (!is_string($phpclass) || $phpclass === '') return null;
		if (!class_exists($phpclass)) return null;
		$launchSize = max(1, (int)$launchSize);

		$lastMove = $carrier->getLastMovement();
		if (!$lastMove) return null;

		//Stage 8.5: per-launch direction override (from the multi-direction
		//picker) wins over the hangar's static $direction. Caller is
		//responsible for validating the override is one of $hangar->directions.
		$effDir = ($directionOverride !== null) ? (int)$directionOverride : (int)$hangar->direction;
		$spawnPos = $lastMove->position;
		$heading  = (int)$lastMove->heading;
		$facing   = ((int)$lastMove->facing + $effDir) % 6;
		if ($facing < 0) $facing += 6;
		$speed    = (int)$lastMove->speed;

		//Resurrect path: if the launched stash entry matches a previously docked
		//flight (carries dockedFlightId AND the launch size matches the entry's
		//flightSize), reuse that flight instead of cloning a fresh one. This
		//preserves ship identity across dock/launch cycles and avoids the DB
		//growing a new row on every relaunch. Falls through to the new-spawn
		//path when no dockedFlightId entry matches the requested phpclass+size.
		$resurrectedFlight = self::resurrectDockedFlight($hangar, $phpclass, $launchSize, $gamedata);
		if ($resurrectedFlight) {
			$resurrectedFlight->removed = false;
			$resurrectedFlight->removedTurn = null;
			//Mark spawned so replay treats this turn as the (re-)appearance.
			$resurrectedFlight->spawned = $gamedata->turn;

			$deployMove = new MovementOrder(null, "deploy", $spawnPos, 0, 0, $speed, $heading, $facing, false, $gamedata->turn, 0, 0);
			Manager::insertSingleMovement($gamedata->id, $resurrectedFlight->id, $deployMove);

			$hangar->launchedThisTurn += $launchSize;

			$note = new IndividualNote(
				-1,
				$gamedata->id,
				$gamedata->turn,
				$gamedata->phase,
				$carrier->id,
				$hangar->id,
				'hangarLaunchEvent',
				'Hangar relaunched docked flight',
				$resurrectedFlight->id . ':' . $phpclass . ':' . $launchSize . ':resurrected'
			);
			Manager::insertIndividualNote($note);

			//Stage 16: a catapult launch carries NO initiative penalty (neither the
			//-50 LaunchedThisTurn on the flight nor the -20 HangarOperations on the
			//carrier). Fighter Rails skip ONLY the flight-side -50 (independent
			//launch, no day-after penalty) but the carrier still eats the -20.
			//Ordinary hangar launches apply both.
			if (empty($hangar->isCatapult)) self::applyLaunchCrits($resurrectedFlight, $carrier, $gamedata, !empty($hangar->isRail));
			return $resurrectedFlight->id;
		}

		//Build the new flight. Constructor populates 1 fighter by default;
		//bump flightSize and re-populate so we get the requested size. The
		//autoid sequence is deterministic (1, 2, ...) so the same call at
		//load time will reproduce the same ids.
		//
		//If this launch is splitting off from a dockedFlightId-linked stash
		//entry (resurrect rejected on size mismatch), name the new flight
		//after the source with a " - Split" suffix so the player can trace
		//where the detachment came from. Falls back to the generic name
		//(phpclass / shipClass) for launches from anonymous orphans or
		//auto-filled shuttle stash.
		$flightName = self::splitFlightNameFor($hangar, $phpclass)
			?? self::flightNameFor($phpclass, $carrier);
		$flight = new $phpclass($gamedata->id, $carrier->userid, $flightName, $carrier->slot);
		$flight->team = $carrier->team;
		if ($launchSize > $flight->flightSize) {
			$flight->flightSize = $launchSize;
			if (method_exists($flight, 'populate')) {
				$flight->populate();
			}
		}

		//Persist ship row and capture the assigned id.
		$shipid = Manager::insertSingleShip($gamedata, $flight, $carrier->userid);
		$flight->id = $shipid;
		$flight->spawned = $gamedata->turn;

		//Persist flight size so getFlightSize() repopulates correctly on reload.
		Manager::insertSingleFlightSize($gamedata->id, $shipid, $flight->flightSize);

		//Deploy MovementOrder at carrier's current hex with hangar-offset facing.
		$deployMove = new MovementOrder(null, "deploy", $spawnPos, 0, 0, $speed, $heading, $facing, false, $gamedata->turn, 0, 0);
		Manager::insertSingleMovement($gamedata->id, $shipid, $deployMove);

		//Initialize per-system data so weapons aren't uncharged on next turn.
		SystemData::initSystemData($gamedata->turn, $gamedata->id);
		foreach ($flight->systems as $craft) {
			$craft->setInitialSystemData($flight);
			if (!isset($craft->systems) || !is_array($craft->systems)) continue;
			foreach ($craft->systems as $sys) {
				$sys->setInitialSystemData($flight);
				if ($sys instanceof Weapon) {
					$load = $sys->getStartLoading();
					if ($load) {
						$load->loading = $sys->loadingtime;   //fully loaded on launch
						SystemData::addDataForSystem($sys->id, 0, $shipid, $load->toJSON());
					}
				}
			}
		}
		Manager::insertSystemData(SystemData::getAndPurgeAllSystemData());

		//Stage 10.5: walk the stash entries this launch consumes; for every
		//dockedFlightId-linked entry, transfer the Fighter-level damage and
		//crits from the OLD fragment's priority-selected fighters onto the
		//freshly-spawned launched flight, then either fully destroy the OLD
		//fragment (full extract) or spawn a NEW fragment carrying the
		//remaining fighters' state (partial extract). Anonymous orphan /
		//auto-shuttle entries are simply consumed — they never had damage
		//history to transfer. Replaces the legacy syncSourceFlightsOnLaunch
		//+ removeFromHangarUsage pair which marked source fighters
		//DockedFighter and left ghost rows on a subsequent relaunch.
		self::consumeStashesForLaunch($hangar, $phpclass, $launchSize, $flight, $carrier, $gamedata);

		$hangar->launchedThisTurn += $launchSize;

		//Replay note tied to the hangar so we can render the launch in history.
		$note = new IndividualNote(
			-1,
			$gamedata->id,
			$gamedata->turn,
			$gamedata->phase,
			$carrier->id,
			$hangar->id,
			'hangarLaunchEvent',
			'Hangar launched flight',
			$shipid . ':' . $phpclass . ':' . $launchSize
		);
		Manager::insertIndividualNote($note);

		//Stage 16: catapult launches carry no initiative penalty (see resurrect path).
		//Fighter Rails skip only the flight-side -50, keep the carrier -20.
		if (empty($hangar->isCatapult)) self::applyLaunchCrits($flight, $carrier, $gamedata, !empty($hangar->isRail));
		return $shipid;
	}

	/* === Stage S (S-f): Fighter Bomb launch ================================ *
	 *
	 * The Fighter Bomb (a separate ShadowFighterBomb weapon — NOT a Hangar) is the
	 * ONLY way integrated fighters leave a ShadowHangar (ordinary bay launch is
	 * disabled for ShadowHangars — see canLaunch). It bursts held integrated
	 * fighters out at a TARGET HEX (not the carrier hex), sharing the carrier's
	 * heading+speed. They can't act until next turn (they're spawned via a deploy
	 * MovementOrder), but — UNLIKE an ordinary launch — the bomb applies NO
	 * initiative penalty: no flight-side LaunchedThisTurn (-50), no carrier-side
	 * HangarOperations (-20) (user 2026-06-11). Fighter DOCKING keeps its penalty.
	 *
	 * Called from ShadowFighterBomb::fire ONCE PER FIRE ORDER on the live Fire-Phase
	 * advance (replay-idempotent via the fire order's rolled>0 guard). A launch
	 * larger than the flight-size cap (e.g. 24 fighters, max 9/flight) spawns
	 * MULTIPLE flights, all stacked at the target hex.
	 *
	 * SPLIT MODEL (no note transport — the client sends fire orders directly):
	 *   - MANUAL split: the client emits ONE fire order PER flight the player chose,
	 *     each with $shots = that flight's size (<=cap). Each fire() call passes that
	 *     order's $shots as $count here, so this spawns ONE flight of that size. The
	 *     combat log groups the same-hex orders into a single "Fighter Bomb" entry.
	 *   - AUTO split: the client emits ONE fire order with $shots = total; this
	 *     auto-splits $count into ceil(n/cap) flights of <=cap each (24 → 9+9+6).
	 *   $flightSizes is an optional explicit list (not currently used by the client —
	 *     manual split rides one-order-per-flight instead — but supported for callers
	 *     that want to pass an exact partition in a single call).
	 *
	 * Returns the FIRST spawned flight id, or null if nothing launched (no surviving
	 * ShadowHangar, or the held pool is empty — e.g. all integrated fighters were lost
	 * a previous turn; the bomb then "cannot fire"). $count is CLAMPED to the held
	 * pool; <=0/null means "the whole remaining pool". A partial launch leaves the
	 * remainder docked. The carrier-hex spawn variant is performLaunch above.
	 */
	public static function performBombLaunch(BaseShip $carrier, OffsetCoordinate $spawnPos, TacGamedata $gamedata, ?int $count = null, $flightSizes = null, ?int $bombHangarIndex = null){
		if (!($spawnPos instanceof OffsetCoordinate)) return null;

		//Which bay does this launch draw from?
		//  - SINGLE-BAY hull (shadowCruiserBomb): $bombHangarIndex null → the primary
		//    ShadowHangar, which also carries the coupling state + held pool.
		//  - MULTI-BAY hull (shadowRegenBaseBomb): each Fighter Bomb passes its own
		//    $bombHangarIndex → the matching ShadowHangar (bombGroupIndex). The bomb
		//    launches/drains ONLY that bay's ≤6 fighters; the structure coupling stays
		//    carrier-wide (read across all bays / registered on the primary) below.
		$hangar = ($bombHangarIndex === null)
			? self::primaryShadowHangar($carrier)
			: self::shadowHangarByGroupIndex($carrier, (int)$bombHangarIndex);
		if (!$hangar) return null;

		//Held pool = all integrated fighters in the bay. Each held entry is a
		//flightSize-1 ShadowMediumFighterFlight (see populateInitialHangarUsage); a
		//wreck (cannotLaunch) never contributes. dockedFlightId-linked entries DO
		//count — a reabsorbed-then-rebombed fighter is fully repaired and launchable.
		$phpclass = 'ShadowMediumFighterFlight';
		$held = 0;
		if (is_array($hangar->hangarUsage)){
			foreach ($hangar->hangarUsage as $e){
				if (($e['phpclass'] ?? '') !== $phpclass) continue;
				if (!empty($e['cannotLaunch'])) continue;
				$held += (int)($e['flightSize'] ?? 1);
			}
		}
		if ($held <= 0) return null;   //empty hangar — bomb cannot fire

		//Stage S (S-d): STRUCTURE-BOX launch cap. Each integrated fighter in space is
		//bound to a marked structure box (it "stays ATTACHED" — see registerLaunched...
		//below); a carrier can therefore never have more fighters in space than it has
		//structure boxes. A combat-reduced carrier (e.g. 4 structure but 6 held) can
		//only launch as many as it has FREE boxes (remaining structure − fighters
		//already in space); the surplus stays held and becomes launchable again only if
		//SelfRepair later restores structure. The boxes already bound to in-space
		//fighters can't be reused. We clamp the launchable pool to that free-box budget;
		//resolveBombFlightSizes then honours it for both the manual-split and auto-split
		//paths since both are bounded by $held.
		//The structure-box cap is CARRIER-WIDE: one Structure binds every bay's fighters,
		//so the in-space count is summed over the PRIMARY ShadowHangar's coupling map
		//(shadowLaunched lives there, not on a per-bay $hangar). This caps a multi-bay
		//base correctly — all bays' launched fighters compete for the same structure boxes.
		$struct = $carrier->getStructureSystem(0);
		$structRemaining = $struct ? max(0, (int)$struct->getRemainingHealth()) : 0;
		$couplingHangar = self::primaryShadowHangar($carrier);
		$inSpaceAttached = 0;
		if ($couplingHangar && is_array($couplingHangar->shadowLaunched)){
			foreach ($couplingHangar->shadowLaunched as $fid => $baseline){
				$flight = $gamedata->getShipById((int)$fid);
				if ($flight instanceof FighterFlight){
					$inSpaceAttached += self::countAttachedFightersInFlight($flight, $gamedata->turn);
				}
			}
		}
		$freeBoxes = max(0, $structRemaining - $inSpaceAttached);
		$held = min($held, $freeBoxes);
		if ($held <= 0) return null;   //no free structure boxes — nothing can launch yet

		//Resolve the per-flight size list. A bomb launch can exceed the flight-size
		//cap (e.g. 24 fighters, max 9/flight), so it spawns MULTIPLE flights:
		//  - explicit $flightSizes (manual split the player chose) — clamp each to the
		//    cap and to the held pool, drop non-positive;
		//  - else auto-split $count (<=0/null ⇒ whole pool) into chunks of the preferred
		//    auto-split size, trailing remainder last (e.g. 24 → 6+6+6+6, 15 → 6+6+3).
		//Cap = min(class flight-size limit, fighters currently HELD) — a bay holding
		//fewer than the limit (ShadowCruiser: 6) can never form a flight bigger than
		//its stock, so the cap tracks the held pool (user 2026-06-11). The auto-split
		//CHUNK (6, user 2026-07-09) is the DEFAULT grouping, distinct from the cap (9):
		//a manual override may still form flights up to the cap.
		$cap   = min(self::bombFlightSizeCap($phpclass), $held);
		$chunk = min(self::bombAutoSplitChunk(), $held);
		$sizes = self::resolveBombFlightSizes($flightSizes, $count, $held, $cap, $chunk);
		if (empty($sizes)) return null;

		//Spawn geometry: TARGET hex, carrier heading/speed/facing. Unlike an
		//ordinary launch there is no hangar-direction offset — the fighters just
		//appear (stacked) at the bombed hex pointing the way the carrier was pointing.
		$lastMove = $carrier->getLastMovement();
		if (!$lastMove) return null;
		$heading = (int)$lastMove->heading;
		$facing  = (((int)$lastMove->facing % 6) + 6) % 6;
		$speed   = (int)$lastMove->speed;

		$firstId = null;
		foreach ($sizes as $sz){
			$sz = (int)$sz;
			if ($sz <= 0) continue;

			$flightName = self::flightNameFor($phpclass, $carrier);
			$flight = self::spawnLaunchedKFlight($phpclass, $sz, $flightName, $carrier, $spawnPos, $heading, $facing, $speed, /*sourceDocked*/ $carrier, $gamedata);
			if (!$flight) continue;
			if ($firstId === null) $firstId = $flight->id;

			//Bombed fighters are integrated — they stay ATTACHED (their structure box is
			//still marked) while in space, exactly like a bay-launched integrated flight.
			//Register each flight's id + active-craft baseline so
			//syncIntegratedStructureCoupling tracks combat losses → +1 structure box and
			//cut-off when structure drops.
			self::registerLaunchedIntegratedFlight($carrier, $flight->id, (int)$flight->countActiveCraft($gamedata->turn));

			//Drain $sz fighters for THIS flight from the held pool.
			self::drainBombPool($hangar, $phpclass, $sz, $gamedata);

			//Stage S (S-f, user 2026-06-11): a Fighter Bomb launch carries NO initiative
			//penalty — NEITHER the flight-side LaunchedThisTurn (-50) NOR the carrier-side
			//HangarOperations (-20). (Fighter DOCKING/landing keeps its penalty; that's a
			//separate path. The bombed fighters still can't act until next turn — that comes
			//from being spawned via a deploy MovementOrder, not from LaunchedThisTurn, which
			//is purely the -50 ini hit.) So we deliberately do NOT call applyLaunchCrits here.

			//Replay note per spawned flight (history render + coupling-baseline re-seed).
			$note = new IndividualNote(
				-1, $gamedata->id, $gamedata->turn, $gamedata->phase,
				$carrier->id, $hangar->id,
				'hangarLaunchEvent', 'Fighter Bomb launched',
				$flight->id . ':' . $phpclass . ':' . $sz . ':bomb'
			);
			Manager::insertIndividualNote($note);
		}

		if ($firstId === null) return null;   //nothing actually spawned
		return $firstId;
	}

	/* Max fighters per flight for a bomb-spawned class. Honors an explicitly-set
	 * $maxFlightSize on the flight class; otherwise derives it from jinkinglimit
	 * the same way the (commented) FighterFlight ctor rule would: >9 ⇒ 12 (light/
	 * ultralight), else 9. ShadowMediumFighterFlight (jink 8) ⇒ 9. */
	public static function bombFlightSizeCap(string $phpclass){
		$cap = 9;
		if (is_string($phpclass) && $phpclass !== '' && class_exists($phpclass)){
			try {
				$probe = new $phpclass(-1, -1, 'probe', 0);
				$mfs = (int)($probe->maxFlightSize ?? 0);
				if ($mfs > 0) return $mfs;
				$jink = (int)($probe->jinkinglimit ?? 0);
				$cap = ($jink > 9) ? 12 : 9;
			} catch (\Throwable $ex) {
				$cap = 9;   //defensive — never let a probe failure break firing
			}
		}
		return max(1, $cap);
	}

	/* Preferred per-flight fighter count for the AUTOMATIC split (user 2026-07-09).
	 * Distinct from bombFlightSizeCap: the cap (9) is the hard rules ceiling a MANUAL
	 * override may reach, while the auto-split groups fighters into flights of 6 with a
	 * trailing remainder (12 → 6+6, 15 → 6+6+3, 7 → 6+1, ≤6 → one flight). */
	public static function bombAutoSplitChunk(): int{
		return 6;
	}

	/* Build the per-flight size list for a bomb launch, each entry <= $cap and the
	 * total <= $held. Prefers an explicit $flightSizes list (the manual split);
	 * otherwise auto-splits $count (<=0/null ⇒ whole $held) into flights of $chunk
	 * (the preferred auto-split size, default = $cap) with the remainder trailing last
	 * (e.g. 15, chunk 6 ⇒ [6,6,3]). Any explicit MANUAL entry over the cap is itself
	 * broken into <=cap pieces (manual honours the cap, not the smaller auto chunk). */
	public static function resolveBombFlightSizes($flightSizes, ?int $count, $held, $cap, $chunk = null): array{
		$cap = max(1, (int)$cap);
		$held = max(0, (int)$held);
		//Auto-split chunk defaults to the cap (old behaviour) when not supplied.
		$chunk = ($chunk === null) ? $cap : max(1, (int)$chunk);
		$out = array();

		if (is_array($flightSizes) && !empty($flightSizes)){
			$budget = $held;
			foreach ($flightSizes as $s){
				$s = (int)$s;
				if ($s <= 0 || $budget <= 0) continue;
				$s = min($s, $budget);
				$budget -= $s;
				//A manual entry larger than the cap is itself broken into <=cap chunks.
				while ($s > 0){
					$piece = min($cap, $s);
					$out[] = $piece;
					$s -= $piece;
				}
			}
			return $out;
		}

		//Auto-split path — group into $chunk-sized flights, remainder trailing.
		$total = ($count === null || (int)$count <= 0) ? $held : min($held, (int)$count);
		while ($total > 0){
			$piece = min($chunk, $total);
			$out[] = $piece;
			$total -= $piece;
		}
		return $out;
	}

	/* Remove $n integrated fighters of $phpclass from a ShadowHangar's held pool
	 * (encounter order). Whole entries are dropped (retiring any backing fragment);
	 * a partially-consumed entry keeps its remainder. Factored out of
	 * performBombLaunch so a multi-flight bomb drains the pool per flight. */
	private static function drainBombPool($hangar, string $phpclass, $n, TacGamedata $gamedata): void{
		$remaining = max(0, (int)$n);
		if ($remaining <= 0 || !is_array($hangar->hangarUsage)) return;
		$newUsage = array();
		foreach ($hangar->hangarUsage as $e){
			if ($remaining > 0 && ($e['phpclass'] ?? '') === $phpclass && empty($e['cannotLaunch'])){
				$entrySize = (int)($e['flightSize'] ?? 1);
				$take = min($entrySize, $remaining);
				$remaining -= $take;
				if ($take >= $entrySize){
					$fragId = (int)($e['dockedFlightId'] ?? 0);
					if ($fragId > 0){
						$frag = $gamedata->getShipById($fragId);
						if ($frag instanceof FighterFlight) self::destroyAllFighters($frag, $gamedata);
					}
				} else {
					$e['flightSize'] = $entrySize - $take;
					$newUsage[] = $e;
				}
			} else {
				$newUsage[] = $e;
			}
		}
		$hangar->hangarUsage = $newUsage;
	}

	/* Apply initiative-penalty criticals after a successful launch:
	 * - LaunchedThisTurn (-50 ini) on the new flight's first fighter
	 * - HangarOperations (-20 ini) on the carrier's CnC (via shared helper)
	 */
	/* Apply launch-time initiative criticals.
	 *
	 * Two penalties exist (B5W §10.1):
	 *   - LaunchedThisTurn (-50) on the launched flight, expiring next turn.
	 *   - HangarOperations (-20) on the carrier's CnC (idempotent per turn).
	 *
	 * $skipFlightCrit suppresses ONLY the flight-side LaunchedThisTurn — used
	 * by Fighter Rails, whose fighters launch independently with NO day-after
	 * penalty, while the carrier STILL takes the normal launch/land -20 that
	 * turn. (Catapults skip BOTH penalties; their call sites suppress this
	 * whole call instead.)
	 */
	private static function applyLaunchCrits(BaseShip $flight, BaseShip $carrier, TacGamedata $gamedata, bool $skipFlightCrit = false): void{
		if (!$skipFlightCrit && $flight instanceof FighterFlight) {
			$firstFighter = $flight->getSampleFighter();
			if ($firstFighter) {
				$crit = new LaunchedThisTurn(-1, $flight->id, $firstFighter->id, 'LaunchedThisTurn', $gamedata->turn, $gamedata->turn + 1);
				$crit->updated = true;
				$firstFighter->criticals[] = $crit;
			}
		}
		self::applyHangarOperationsCrit($carrier, $gamedata);
	}

	/* Apply HangarOperations (-20 ini) to the carrier's CnC. Idempotent within
	 * a single turn: launching multiple flights AND/OR docking craft on the
	 * same turn produces exactly one critical, so the carrier eats -20, not
	 * -40+, regardless of how many launch/dock orders resolved.
	 */
	private static function applyHangarOperationsCrit(BaseShip $carrier, TacGamedata $gamedata): void{
		$cnc = $carrier->getSystemByName('CnC');
		if (!$cnc) return;
		foreach ($cnc->criticals as $c) {
			if ($c->phpclass === 'HangarOperations' && $c->turn === $gamedata->turn) {
				return; //already applied this turn
			}
		}
		$crit = new HangarOperations(-1, $carrier->id, $cnc->id, 'HangarOperations', $gamedata->turn, $gamedata->turn + 1);
		$crit->updated = true;
		$cnc->criticals[] = $crit;
	}

	/* Look for a hangarUsage entry matching $phpclass with a dockedFlightId
	 * AND flightSize equal to $launchSize. If found, removes the entry from
	 * hangarUsage and returns the existing flight ship object. Returns null
	 * if no such entry exists (caller falls through to the new-spawn path).
	 *
	 * Constraint: only resurrects when launchSize matches the docked entry's
	 * flightSize exactly. Splitting a docked flight on relaunch is deferred
	 * to Stage 9 polish — for now a partial relaunch creates a fresh flight
	 * and leaves the original docked.
	 */
	public static function resurrectDockedFlight(ShipSystem $hangar, $phpclass, $launchSize, TacGamedata $gamedata){
		if (empty($hangar->hangarUsage)) return null;
		foreach ($hangar->hangarUsage as $idx => $entry){
			if (($entry['phpclass'] ?? '') !== $phpclass) continue;
			if (!empty($entry['cannotLaunch'])) continue;   //Stage 16.5: wrecked-on-landing — never relaunch
			$flightId = isset($entry['dockedFlightId']) ? (int)$entry['dockedFlightId'] : 0;
			if ($flightId <= 0) continue;
			$entrySize = (int)($entry['flightSize'] ?? 0);
			if ($entrySize !== $launchSize) continue;

			$flight = $gamedata->getShipById($flightId);
			if (!$flight) continue;

			//Drop the entry; rebuild keys so json_encode keeps array form.
			array_splice($hangar->hangarUsage, $idx, 1);
			$hangar->hangarUsage = array_values($hangar->hangarUsage);
			return $flight;
		}
		return null;
	}

	/* If $hangar holds a dockedFlightId-linked stash entry matching $phpclass,
	 * return that source flight's name with a " - Split" suffix so the new
	 * flight is clearly a detachment of the original. Returns null when no
	 * df-linked entry of this phpclass exists (auto-filled shuttles, anonymous
	 * orphans, etc.) — caller should fall back to the generic flightNameFor.
	 *
	 * Picks the first df-linked entry of matching phpclass; if multiple docked
	 * flights of the same type exist on one hangar they'll all share the same
	 * detachment label, which is a minor cosmetic ambiguity but unlikely in
	 * practice (a carrier almost never docks two distinct same-class flights).
	 */
	public static function splitFlightNameFor(ShipSystem $hangar, $phpclass): ?string{
		if (empty($hangar->hangarUsage)) return null;
		foreach ($hangar->hangarUsage as $entry) {
			if (($entry['phpclass'] ?? '') !== $phpclass) continue;
			if (!isset($entry['dockedFlightId'])) continue;
			$base = isset($entry['name']) ? (string)$entry['name'] : '';
			if ($base === '') return null;
			return $base . ' - Split';
		}
		return null;
	}

	/* Generates a name for a launched flight, e.g. "Aurora Flight 1".
	 * Counts existing same-phpclass ships from the same slot to pick the suffix.
	 */
	public static function flightNameFor($phpclass, $carrier){
		$base = $phpclass;
		//Try to use the static blueprint's shipClass for a friendlier name
		if (class_exists($phpclass)) {
			try {
				$probe = new $phpclass(0, $carrier->userid, '', $carrier->slot);
				if (!empty($probe->shipClass)) $base = $probe->shipClass;
			} catch (Exception $e) {
				//fall back to phpclass on construction errors
			}
		}
		return $base;
	}

	/* Hangar Operations is now generally available — the safeGameID gate
	 * (Stages 4–7) was lifted in Stage 9. Kept as a stub so existing call
	 * sites need no rewrite; future re-gating (e.g. a per-feature flag in
	 * varconfig.php) can be plumbed back through here.
	 */
	public static function isFlowEnabled(?int $gameid): bool{
		return true;
	}

	/* === Stage 21: no-split whole-flight launch ========================= */

	/*
	 * Carrier-level launch coalescer (once per carrier per turn). A docked flight
	 * is ONE entry (on its primary bay, occupancy spanning bays), so a launch
	 * order queued on ANY bay must be resolved against the entry wherever it
	 * lives. Each order carries the docked flight's id (dockedFlightId) so it
	 * targets the exact flight (disambiguating two same-class docked flights).
	 *
	 *  - Full launch (size >= entry flightSize): resurrect the docked ship
	 *    (un-remove, deploy move, drop the whole entry incl. occupancy).
	 *  - Partial launch (size < flightSize): spawn a fresh "<source> - Split"
	 *    K-flight with the most-ammo/least-damaged K fighters' state, and shrink
	 *    the original docked ship IN PLACE to N-K (disengage those K fighters on
	 *    it; reduce the entry's flightSize + trim its occupancy boxes). No
	 *    fragment ship — the remnant IS the original docked ship.
	 *
	 * Budget (launchedThisTurn) is charged across the entry's occupancy bays.
	 * Guarded by $carrier->launchCoalesceDone (transient).
	 */
	public static function processWholeFlightLaunches(BaseShip $carrier, TacGamedata $gamedata): void{
		if (!empty($carrier->launchCoalesceDone)) return;
		$carrier->launchCoalesceDone = true;
		if (!self::isFlowEnabled($gamedata->id)) return;

		$hangars = self::collectHangars($carrier);
		if (empty($hangars)) return;

		//Gather every non-catapult bay's launch orders (catapults launch via their
		//own per-bay processLaunchOrders). Preserve order so direction picks apply.
		$orders = array();
		foreach ($hangars as $hangar){
			if (!empty($hangar->isCatapult)) continue;
			if (empty($hangar->pendingLaunchOrder)) continue;
			foreach ($hangar->pendingLaunchOrder as $o){ $orders[] = array('hangar' => $hangar, 'order' => $o); }
			$hangar->pendingLaunchOrder = null;   //consumed by the coalescer
		}

		foreach ($orders as $oi){
			$orderHangar = $oi['hangar'];
			$o = $oi['order'];
			$phpclass = isset($o['phpclass']) ? (string)$o['phpclass'] : '';
			$size     = isset($o['size'])     ? (int)$o['size']        : 0;
			$dfid     = isset($o['dockedFlightId']) ? (int)$o['dockedFlightId'] : 0;
			if ($phpclass === '' || $size <= 0) continue;

			//Direction override validated against the ORDER's hangar advertised dirs.
			$dirOverride = null;
			if (isset($o['direction']) && is_array($orderHangar->directions) && !empty($orderHangar->directions)){
				$d = ((((int)$o['direction']) % 6) + 6) % 6;
				if (in_array($d, array_map('intval', $orderHangar->directions), true)) $dirOverride = $d;
			}

			//ANONYMOUS stash (no dockedFlightId) = auto-filled shuttles / orphans.
			//These aren't a resurrectable docked ship — fresh-spawn a new flight
			//and decrement ONLY the specific anonymous entry (never a docked one).
			if ($dfid <= 0){
				self::launchAnonymousStash($carrier, $orderHangar, $phpclass, $size, $dirOverride, $gamedata);
				continue;
			}

			//TARGETED docked flight — resolve by dockedFlightId across all bays.
			$loc = self::findDockedEntry($carrier, $dfid, $phpclass);
			if (!$loc){
				self::launchFailNote($carrier, $orderHangar, $phpclass, $size, 'no such docked flight', $gamedata);
				continue;
			}
			$entryHangar = $loc['hangar'];
			$entry       = $loc['entry'];
			if (!empty($entry['cannotLaunch'])){
				self::launchFailNote($carrier, $orderHangar, $phpclass, $size, 'craft wrecked — cannot relaunch', $gamedata);
				continue;
			}

			$reason = null;
			if (!self::canLaunchWholeFlight($carrier, $entry, $size, $gamedata, $reason)){
				self::launchFailNote($carrier, $orderHangar, $phpclass, $size, $reason, $gamedata);
				continue;
			}

			self::launchWholeFlight($carrier, $entryHangar, $entry, $size, $dirOverride, $gamedata);
		}
	}

	/* Find the first ANONYMOUS (no dockedFlightId) launchable stash entry of
	 * $phpclass across $carrier's bays — auto-filled shuttles / orphans that
	 * fresh-spawn on launch. Returns {hangar, entry, idx} or null. */
	public static function findAnonymousStash(BaseShip $carrier, $phpclass): ?array{
		foreach (self::collectHangars($carrier) as $h){
			if (!is_array($h->hangarUsage)) continue;
			foreach ($h->hangarUsage as $idx => $entry){
				if (($entry['phpclass'] ?? '') !== $phpclass) continue;
				if (!empty($entry['cannotLaunch'])) continue;
				if ((int)($entry['dockedFlightId'] ?? 0) > 0) continue;   //skip docked flights
				return array('hangar' => $h, 'entry' => $entry, 'idx' => $idx);
			}
		}
		return null;
	}

	/* Launch $size craft of an ANONYMOUS $phpclass stash (auto-shuttles/orphans)
	 * as a fresh flight. Decrements ONLY anonymous entries (never a docked one),
	 * spawns a clean flight, charges launch budget on the draining bay, and
	 * applies launch crits. */
	public static function launchAnonymousStash(BaseShip $carrier, $orderHangar, $phpclass, $size, $dirOverride, TacGamedata $gamedata): void{
		$size = max(1, (int)$size);

		//Total available anonymous craft of this phpclass + first holding bay.
		//Stage S (S-f): ShadowHangar bays are EXCLUDED — integrated fighters launch
		//only via the Fighter Bomb (performBombLaunch), never this ordinary path. A
		//stray/forged launch order for ShadowMediumFighterFlight therefore finds no
		//eligible bay and fails cleanly below.
		$avail = 0; $firstBay = null;
		foreach (self::collectHangars($carrier) as $h){
			if (!empty($h->isShadowHangar)) continue;
			if (!is_array($h->hangarUsage)) continue;
			foreach ($h->hangarUsage as $e){
				if (($e['phpclass'] ?? '') !== $phpclass) continue;
				if (!empty($e['cannotLaunch'])) continue;
				if ((int)($e['dockedFlightId'] ?? 0) > 0) continue;
				$avail += (int)($e['flightSize'] ?? 1);
				if ($firstBay === null) $firstBay = $h;
			}
		}
		if ($firstBay === null || $avail <= 0){
			self::launchFailNote($carrier, $orderHangar, $phpclass, $size, 'no stored craft', $gamedata);
			return;
		}
		if (Movement::isPivoting($carrier, $gamedata->turn, $gamedata) || Movement::isRolling($carrier, $gamedata->turn, $gamedata)){
			self::launchFailNote($carrier, $orderHangar, $phpclass, $size, 'carrier pivoting/rolling', $gamedata);
			return;
		}
		if ($size > $avail) $size = $avail;
		//Budget on the draining bay.
		$head = (int)$firstBay->output - ((int)$firstBay->launchedThisTurn + (int)$firstBay->landedThisTurn);
		if ($head < $size){
			self::launchFailNote($carrier, $orderHangar, $phpclass, $size, 'launch rate exceeded', $gamedata);
			return;
		}

		//B5W Inadequate Hangars: roll the 1d6 launch-abort once the launch is
		//confirmed otherwise-legal. Keyed on the DRAINING bay ($firstBay) — that's
		//the inadequate-flagged hangar the shuttles actually launch from.
		if (self::inadequateLaunchAborts($carrier, $firstBay, $phpclass, $size, $gamedata)) return;

		//Spawn geometry from the carrier's last move + the draining bay's direction.
		$lastMove = $carrier->getLastMovement();
		if (!$lastMove) return;
		$effDir   = ($dirOverride !== null) ? (int)$dirOverride : (int)$firstBay->direction;
		$spawnPos = $lastMove->position;
		$heading  = (int)$lastMove->heading;
		$facing   = ((((int)$lastMove->facing + $effDir) % 6) + 6) % 6;
		$speed    = (int)$lastMove->speed;

		$flightName = self::flightNameFor($phpclass, $carrier);
		$flight = self::spawnLaunchedKFlight($phpclass, $size, $flightName, $carrier, $spawnPos, $heading, $facing, $speed, /*sourceDocked*/ $carrier, $gamedata);
		if (!$flight) return;

		//Stage S (S-f): integrated fighters never reach this ordinary path (ShadowHangar
		//bays are excluded from $avail above), so there is NO ShadowHangar coupling
		//registration here — that lives solely in performBombLaunch now.

		//Decrement $size from anonymous entries (in encounter order), dropping
		//emptied ones. Charge budget on the bays drained. ShadowHangar bays are
		//skipped (their integrated fighters drain only via the Fighter Bomb).
		$remaining = $size;
		foreach (self::collectHangars($carrier) as $h){
			if ($remaining <= 0) break;
			if (!empty($h->isShadowHangar)) continue;
			if (!is_array($h->hangarUsage)) continue;
			$newUsage = array();
			foreach ($h->hangarUsage as $e){
				if ($remaining > 0 && ($e['phpclass'] ?? '') === $phpclass
					&& empty($e['cannotLaunch']) && (int)($e['dockedFlightId'] ?? 0) <= 0){
					$es = (int)($e['flightSize'] ?? 1);
					$take = min($es, $remaining);
					$remaining -= $take;
					$h->launchedThisTurn += $take;
					$es -= $take;
					if ($es > 0){ $e['flightSize'] = $es; $newUsage[] = $e; }
					//emptied → dropped
				} else {
					$newUsage[] = $e;
				}
			}
			$h->hangarUsage = $newUsage;
		}

		$note = new IndividualNote(
			-1, $gamedata->id, $gamedata->turn, $gamedata->phase,
			$carrier->id, $firstBay->id,
			'hangarLaunchEvent', 'Hangar launched flight',
			$flight->id . ':' . $phpclass . ':' . $size
		);
		Manager::insertIndividualNote($note);

		//Shuttles launch from ordinary bays/rails → rail skips flight-side -50.
		self::applyLaunchCrits($flight, $carrier, $gamedata, !empty($firstBay->isRail));
	}

	/* Find the docked-flight stash entry across all of $carrier's bays. Matches
	 * by dockedFlightId when $dfid > 0; otherwise the first df-linked entry of
	 * $phpclass (legacy order with no id). Returns {hangar, entry, idx} or null. */
	public static function findDockedEntry(BaseShip $carrier, int $dfid, string $phpclass): ?array{
		foreach (self::collectHangars($carrier) as $h){
			//Stage S (S-f): a ShadowHangar's held fighters never launch via the
			//ordinary docked-flight path — skip its bay so an integrated entry can't
			//be drained by a stray launch order (Fighter Bomb is the only exit).
			if (!empty($h->isShadowHangar)) continue;
			if (!is_array($h->hangarUsage)) continue;
			foreach ($h->hangarUsage as $idx => $entry){
				if (($entry['phpclass'] ?? '') !== $phpclass) continue;
				$eId = isset($entry['dockedFlightId']) ? (int)$entry['dockedFlightId'] : 0;
				if ($dfid > 0){
					if ($eId === $dfid) return array('hangar' => $h, 'entry' => $entry, 'idx' => $idx);
				} else {
					if ($eId > 0) return array('hangar' => $h, 'entry' => $entry, 'idx' => $idx);
				}
			}
		}
		return null;
	}

	/* Validate a whole-flight launch of $size craft from a docked $entry RIGHT
	 * NOW: carrier not pivoting/rolling, the entry holds >= $size craft, and the
	 * shared launch+land budget across the entry's occupancy bays has headroom. */
	public static function canLaunchWholeFlight(BaseShip $carrier, array $entry, int $size, TacGamedata $gamedata, &$reason = null): bool{
		$size = (int)$size;
		if ($size <= 0){ $reason = 'invalid size'; return false; }
		if (Movement::isPivoting($carrier, $gamedata->turn, $gamedata) || Movement::isRolling($carrier, $gamedata->turn, $gamedata)){
			$reason = 'carrier pivoting/rolling'; return false;
		}
		$have = (int)($entry['flightSize'] ?? 0);
		if ($have < $size){ $reason = 'not enough stored craft'; return false; }

		//Budget: a launch of $size DRAWS $size craft, distributed smallest-bay-
		//first across the entry's occupancy (matching the fighter drain + the
		//client display). Each bay is charged only what is drawn FROM it, and must
		//have that much launch-rate headroom.
		$bays = self::occupancyBaysFor($entry, $carrier);
		if (empty($bays)) return true;   //legacy single-bay; checked in launchWholeFlight
		$bpc = self::boxesPerCraftForEntry($entry);   //fractional-safe (ultralight 0.5)
		$charge = self::distributeCraftAcrossBays($bays, $size, $bpc);   //hangarId => craft
		foreach ($bays as $b){
			$h = $b['hangar'];
			if (!empty($h->isCatapult)) continue;
			$need = (int)($charge[(int)$h->id] ?? 0);
			if ($need <= 0) continue;
			$head = (int)$h->output - ((int)$h->launchedThisTurn + (int)$h->landedThisTurn);
			if ($head < $need){ $reason = 'launch rate exceeded'; return false; }
		}
		return true;
	}

	/* Distribute $k craft across $bays (each {hangar, boxes}) smallest-bay-first,
	 * returning hangarId => craft drawn. Matches shrinkDockedEntry's drain order
	 * and the client's live-budget display. */
	private static function distributeCraftAcrossBays(array $bays, int $k, int|float $bpc): array{
		//bpc may be fractional (ultralight, 0.5) — DON'T clamp to an int, or a bay's
		//box→craft conversion (floor(boxes / bpc)) would halve an ultralight bay's
		//capacity. Only guard a non-positive value.
		$bpc = (float)$bpc;
		if ($bpc <= 0) $bpc = 1;
		$sorted = $bays;
		usort($sorted, function($a, $b){ return (int)$a['boxes'] - (int)$b['boxes']; });
		$out = array();
		$remaining = (int)$k;
		foreach ($sorted as $b){
			if ($remaining <= 0) break;
			$bayCraft = (int)floor((int)$b['boxes'] / $bpc);
			$take = min($remaining, $bayCraft);
			if ($take <= 0) continue;
			$out[(int)$b['hangar']->id] = ($out[(int)$b['hangar']->id] ?? 0) + $take;
			$remaining -= $take;
		}
		return $out;
	}

	/* Resolve an $entry's occupancy bays to [{hangar, boxes}]. For a legacy
	 * single-bay entry (no occupancy) returns [] (caller treats its own hangar
	 * as the sole bay). */
	public static function occupancyBaysFor(array $entry, BaseShip $carrier): array{
		if (empty($entry['occupancy']) || !is_array($entry['occupancy'])) return array();
		$out = array();
		$byId = array();
		foreach (self::collectHangars($carrier) as $h){ $byId[(int)$h->id] = $h; }
		foreach ($entry['occupancy'] as $occ){
			$id = (int)($occ['systemId'] ?? 0);
			if (isset($byId[$id])) $out[] = array('hangar' => $byId[$id], 'boxes' => (int)($occ['boxes'] ?? 0));
		}
		return $out;
	}

	private static function launchFailNote(BaseShip $carrier, $hangar, $phpclass, $size, $reason, TacGamedata $gamedata): void{
		$note = new IndividualNote(
			-1, $gamedata->id, $gamedata->turn, $gamedata->phase,
			$carrier->id, ($hangar ? $hangar->id : 0),
			'hangarLaunchEvent', 'Hangar launch failed',
			'fail:' . $phpclass . ':' . $size . ':' . ($reason ?? 'unknown')
		);
		Manager::insertIndividualNote($note);
	}

	/* Launch $size craft of the docked flight described by $entry (which lives on
	 * $entryHangar->hangarUsage). Full launch = resurrect the original ship and
	 * drop the entry; partial = spawn a "<source> - Split" K-flight + shrink the
	 * original docked ship + entry in place. Charges budget across occupancy bays
	 * and applies launch crits. */
	public static function launchWholeFlight(BaseShip $carrier, ShipSystem $entryHangar, array $entry, int $size, $dirOverride, TacGamedata $gamedata): ?int{
		$phpclass   = (string)($entry['phpclass'] ?? '');
		$dockedId   = isset($entry['dockedFlightId']) ? (int)$entry['dockedFlightId'] : 0;
		$flightSize = (int)($entry['flightSize'] ?? 0);
		$size = max(1, min((int)$size, $flightSize));
		if ($dockedId <= 0 || $size <= 0) return null;

		$docked = $gamedata->getShipById($dockedId);
		if (!($docked instanceof FighterFlight)) return null;

		$lastMove = $carrier->getLastMovement();
		if (!$lastMove) return null;

		//B5W Inadequate Hangars: roll the 1d6 launch-abort AFTER the launch is
		//confirmed otherwise-legal (so a "1" genuinely costs the turn) but before
		//any docked-ship resurrection / budget charge. Keyed on the entry's bay.
		if (self::inadequateLaunchAborts($carrier, $entryHangar, $phpclass, $size, $gamedata)) return null;

		//Spawn geometry. Rails advertise per-launch direction; a multi-bay launch
		//uses the override (validated) or the entry-hangar's static direction.
		$effDir   = ($dirOverride !== null) ? (int)$dirOverride : (int)$entryHangar->direction;
		$spawnPos = $lastMove->position;
		$heading  = (int)$lastMove->heading;
		$facing   = ((((int)$lastMove->facing + $effDir) % 6) + 6) % 6;
		$speed    = (int)$lastMove->speed;

		//Rail discriminator for the day-after init penalty: a launch is rail-only
		//(skips the flight-side -50) when EVERY occupancy bay is a rail. A legacy
		//single-bay entry uses its own hangar's flag.
		$bays = self::occupancyBaysFor($entry, $carrier);
		if (empty($bays)) $bays = array(array('hangar' => $entryHangar, 'boxes' => self::boxesForEntry($entry)));
		$allRail = true;
		foreach ($bays as $b){ if (empty($b['hangar']->isRail)) { $allRail = false; break; } }

		$full = ($size >= $flightSize);

		if ($full){
			//FULL LAUNCH — resurrect the original docked ship; drop the whole entry.
			$docked->removed = false;
			$docked->removedTurn = null;
			$docked->spawned = $gamedata->turn;
			$deployMove = new MovementOrder(null, "deploy", $spawnPos, 0, 0, $speed, $heading, $facing, false, $gamedata->turn, 0, 0);
			Manager::insertSingleMovement($gamedata->id, $docked->id, $deployMove);

			self::removeEntryFromHangar($entryHangar, $dockedId, $phpclass);
			self::chargeLaunchBudget($bays, $size, $entry);

			$note = new IndividualNote(
				-1, $gamedata->id, $gamedata->turn, $gamedata->phase,
				$carrier->id, $entryHangar->id,
				'hangarLaunchEvent', 'Hangar relaunched docked flight',
				$docked->id . ':' . $phpclass . ':' . $size . ':resurrected'
			);
			Manager::insertIndividualNote($note);

			self::applyLaunchCrits($docked, $carrier, $gamedata, $allRail);
			return $docked->id;
		}

		//PARTIAL LAUNCH — spawn a fresh K-flight; shrink the original docked ship.
		$flightName = self::dockedSplitName($entry);
		//Choose the K fighters that leave (most-ammo / least-damaged first) BEFORE the spawn: a
		//fighter officer among them takes his cost with him (OFFICERS_PLAN.md Stage 4).
		$chosen = self::selectFightersForExtraction($docked, $size, $gamedata);
		$launched = self::spawnLaunchedKFlight($phpclass, $size, $flightName, $carrier, $spawnPos, $heading, $facing, $speed, $docked, $gamedata,
			Officers::officerAmong($docked, $chosen, $gamedata->turn));
		if (!$launched) return null;

		//Copy their state onto the launched flight, and disengage them on the docked
		//ship so it shrinks to N-K active craft (the remnant stays the same ship).
		//A fighter officer among them goes too, his fighter first (Officers::followFighter).
		self::copyFlightAmmoEnhancements($docked, $launched, $gamedata);
		Officers::followFighter($docked, $launched, $chosen, $gamedata);
		$launchedFighters = array();
		foreach ($launched->systems as $f){ if ($f instanceof Fighter) $launchedFighters[] = $f; }
		for ($i = 0; $i < count($chosen); $i++){
			if (!isset($launchedFighters[$i])) break;
			self::copyFighterStateToTarget($chosen[$i], $launchedFighters[$i], $launched, $gamedata);
		}
		//Mark the chosen K on the docked ship as gone — they launched away to the new
		//"- Split" flight. Stage 21.7: SplitLaunchedFighter, NOT DisengagedFighter.
		//Both fold into isDestroyed identically (the remnant's active roster shrinks,
		//the launched craft drop off target lists), but DisengagedFighter must stay
		//reserved for its true meaning — a fighter that took too much damage and
		//dropped out of the game (losing its combat value). A launch-departure keeps
		//its value (on the Split row), so it gets the distinct marker; the fleet list
		//uses that to re-base the docked remnant past these craft (→ 402/402, not the
		//306/612 reusing DisengagedFighter produced in game 4151).
		foreach ($chosen as $f){
			if ($f->isDestroyed($gamedata->turn)) continue;
			$crit = new SplitLaunchedFighter(-1, $docked->id, $f->id, 'SplitLaunchedFighter', $gamedata->turn);
			$crit->updated = true; $crit->newCrit = true;
			$f->criticals[] = $crit;
		}

		//Shrink the entry: flightSize -K, trim occupancy boxes K*bpc smallest-bay-first.
		self::shrinkDockedEntry($entryHangar, $dockedId, $phpclass, $size, $entry);
		self::chargeLaunchBudget($bays, $size, $entry);

		//Stage 21.5 (value): the launched K-flight took a proportional share of the
		//enhancement cost (spawnLaunchedKFlight set its pointCostEnh = round(total *
		//K/N)). Subtract exactly that from the docked remnant so the enhancement
		//value isn't double-counted across the two rows (remnant kept the FULL
		//pointCostEnh before this — fleet-list showed the carrier's docked row + the
		//launched row each carrying the whole enhancement). Conserve by remainder
		//(total - launched share) rather than re-rounding, so the two always sum back.
		$totalEnh = (int)round((float)($docked->pointCostEnh ?? 0) + (float)($docked->pointCostEnh2 ?? 0));
		$remnantEnh = max(0, $totalEnh - (int)($launched->pointCostEnh ?? 0));
		if ($remnantEnh !== $totalEnh){
			$docked->pointCostEnh  = $remnantEnh;
			$docked->pointCostEnh2 = 0;
			//Persist on the existing ship row (enhvalue column is the load source).
			Manager::insertSingleEnhValue($docked->id, $remnantEnh);
		}

		$note = new IndividualNote(
			-1, $gamedata->id, $gamedata->turn, $gamedata->phase,
			$carrier->id, $entryHangar->id,
			'hangarLaunchEvent', 'Hangar launched partial flight',
			$launched->id . ':' . $phpclass . ':' . $size . ':split'
		);
		Manager::insertIndividualNote($note);

		self::applyLaunchCrits($launched, $carrier, $gamedata, $allRail);
		return $launched->id;
	}

	/* Name for a partial-launched detachment: "<docked name> - Split" (deduped). */
	private static function dockedSplitName($entry): ?string{
		$base = (string)($entry['name'] ?? '');
		if ($base === '') return null;
		if (strpos($base, ' - Split') !== false) return $base;
		return $base . ' - Split';
	}

	/* Charge $size against launchedThisTurn on each occupancy bay, capped by the
	 * craft that bay physically holds (boxes / boxesPerCraft). */
	private static function chargeLaunchBudget(array $bays, int $size, array $entry): void{
		$bpc = self::boxesPerCraftForEntry($entry);   //fractional-safe (ultralight 0.5)
		//Charge each bay only the craft DRAWN from it (smallest-bay-first),
		//matching the fighter drain + the client's live budget display.
		$charge = self::distributeCraftAcrossBays($bays, $size, $bpc);
		foreach ($bays as $b){
			$h = $b['hangar'];
			$c = (int)($charge[(int)$h->id] ?? 0);
			if ($c > 0) $h->launchedThisTurn += $c;
		}
	}

	/* Drop the whole docked entry (by dockedFlightId) from $entryHangar. */
	private static function removeEntryFromHangar(ShipSystem $entryHangar, int $dockedId, string $phpclass): void{
		if (!is_array($entryHangar->hangarUsage)) return;
		foreach ($entryHangar->hangarUsage as $idx => $e){
			if (($e['phpclass'] ?? '') !== $phpclass) continue;
			if ((int)($e['dockedFlightId'] ?? 0) !== (int)$dockedId) continue;
			array_splice($entryHangar->hangarUsage, $idx, 1);
			$entryHangar->hangarUsage = array_values($entryHangar->hangarUsage);
			return;
		}
	}

	/* Shrink the docked entry by $k craft: flightSize -k and trim k*bpc boxes off
	 * the occupancy (smallest-bay-first, so small rails free up whole). */
	private static function shrinkDockedEntry(ShipSystem $entryHangar, int $dockedId, string $phpclass, $k, array $entryHint): void{
		if (!is_array($entryHangar->hangarUsage)) return;
		foreach ($entryHangar->hangarUsage as $idx => $e){
			if (($e['phpclass'] ?? '') !== $phpclass) continue;
			if ((int)($e['dockedFlightId'] ?? 0) !== (int)$dockedId) continue;

			//bpc may be fractional (ultralight 0.5). Free only WHOLE boxes that the
			//removed craft fully vacate: floor(k*bpc). A leftover half-box (odd
			//ultralight count) stays reserved until its last craft leaves (removeEntry
			//FromHangar handles full removal), so a box is never freed while it still
			//holds a craft.
			$bpc = self::boxesPerCraftForEntry($e);
			if ($bpc <= 0) $bpc = 1;
			$e['flightSize'] = max(0, (int)$e['flightSize'] - (int)$k);
			$boxesToFree = (int)floor((int)$k * $bpc);

			if (!empty($e['occupancy']) && is_array($e['occupancy'])){
				//Smallest-bay-first so a small rail clears entirely.
				usort($e['occupancy'], function($a, $b){ return (int)$a['boxes'] - (int)$b['boxes']; });
				$occ = array();
				foreach ($e['occupancy'] as $o){
					$b = (int)$o['boxes'];
					if ($boxesToFree > 0){
						$drop = min($b, $boxesToFree);
						$b -= $drop; $boxesToFree -= $drop;
					}
					if ($b > 0) $occ[] = array('systemId' => (int)$o['systemId'], 'boxes' => $b);
				}
				if (count($occ) > 1) $e['occupancy'] = $occ; else unset($e['occupancy']);
			}

			if ((int)$e['flightSize'] <= 0){
				array_splice($entryHangar->hangarUsage, $idx, 1);
				$entryHangar->hangarUsage = array_values($entryHangar->hangarUsage);
			} else {
				$entryHangar->hangarUsage[$idx] = $e;
			}
			return;
		}
	}

	/* Spawn a fresh K-fighter launched flight (partial launch). Mirrors the
	 * new-spawn block of performLaunch: insert ship + flightsize + deploy move +
	 * per-system data (weapons fully charged). Carries pointCostEnh proportionally
	 * from the docked source so fleet-list value is right. */
	private static function spawnLaunchedKFlight($phpclass, $k, $flightName, $carrier, $spawnPos, int $heading, int $facing, int $speed, $sourceDocked, TacGamedata $gamedata, int|bool $withOfficer = false){
		if (!is_string($phpclass) || $phpclass === '' || !class_exists($phpclass)) return null;
		$k = max(1, (int)$k);
		if ($flightName === null || $flightName === '') $flightName = self::flightNameFor($phpclass, $carrier);

		$flight = new $phpclass($gamedata->id, $carrier->userid, $flightName, $carrier->slot);
		$flight->team = $carrier->team;
		//Proportional enhancement cost from the source docked flight, when there
		//is one (partial launch). Anonymous shuttle launches pass no real source
		//(no enhancements to carry) — guarded by the FighterFlight check.
		//A fighter officer's own price goes whole to the side that has him ($withOfficer: his fighter is
		//among these K) - Officers::shareWithCraft, which is round(total*K/N) on a flight without one.
		if ($sourceDocked instanceof FighterFlight){
			$srcSize = (int)$sourceDocked->flightSize;
			$srcEnh  = (float)($sourceDocked->pointCostEnh ?? 0) + (float)($sourceDocked->pointCostEnh2 ?? 0);
			if ($srcSize > 0 && $srcEnh > 0){
				$flight->pointCostEnh = Officers::shareWithCraft($sourceDocked, $srcEnh, $k, $srcSize, $withOfficer);
				$flight->pointCostEnh2 = 0;
			}
		}
		if ($k > $flight->flightSize){
			$flight->flightSize = $k;
			if (method_exists($flight, 'populate')) $flight->populate();
		}

		$shipid = Manager::insertSingleShip($gamedata, $flight, $carrier->userid);
		$flight->id = $shipid;
		$flight->spawned = $gamedata->turn;
		Manager::insertSingleFlightSize($gamedata->id, $shipid, $flight->flightSize);

		$deployMove = new MovementOrder(null, "deploy", $spawnPos, 0, 0, $speed, $heading, $facing, false, $gamedata->turn, 0, 0);
		Manager::insertSingleMovement($gamedata->id, $shipid, $deployMove);

		SystemData::initSystemData($gamedata->turn, $gamedata->id);
		foreach ($flight->systems as $craft){
			if (!($craft instanceof Fighter)) continue;
			$craft->setInitialSystemData($flight);
			if (!isset($craft->systems) || !is_array($craft->systems)) continue;
			foreach ($craft->systems as $sys){
				$sys->setInitialSystemData($flight);
				if ($sys instanceof Weapon){
					$load = $sys->getStartLoading();
					if ($load){ $load->loading = $sys->loadingtime; SystemData::addDataForSystem($sys->id, 0, $shipid, $load->toJSON()); }
				}
			}
		}
		Manager::insertSystemData(SystemData::getAndPurgeAllSystemData());
		return $flight;
	}

	/* Resolve queued launch orders for a hangar at end of turn.
	 * Reads $hangar->pendingLaunchOrder (populated from the latest
	 * 'hangarLaunchOrder' note in onIndividualNotesLoaded) and calls
	 * performLaunch for each entry that still passes canLaunch validation.
	 *
	 * Stage 21: this per-bay path is retained ONLY for catapults (single-fighter,
	 * never multi-bay). Ordinary hangars + rails launch via the carrier-level
	 * processWholeFlightLaunches coalescer instead.
	 *
	 * Failed entries are silently dropped with a 'hangarLaunchEvent' note
	 * recording the reason — players can see this in replay.
	 */
	public static function processLaunchOrders(ShipSystem $hangar, BaseShip $carrier, TacGamedata $gamedata): void{
		if (empty($hangar->pendingLaunchOrder)) return;
		if (!self::isFlowEnabled($gamedata->id)) {
			$hangar->pendingLaunchOrder = null;
			return;
		}

		foreach ($hangar->pendingLaunchOrder as $entry) {
			$phpclass = isset($entry['phpclass']) ? (string)$entry['phpclass'] : '';
			$size     = isset($entry['size'])     ? (int)$entry['size']        : 0;
			//Stage 8.5: per-launch direction override is only honoured when the
			//hangar actually advertises a multi-direction picker; an unsolicited
			//direction field from a stale/forged client payload is ignored.
			$dirOverride = null;
			if (isset($entry['direction']) && is_array($hangar->directions) && !empty($hangar->directions)) {
				$d = (int)$entry['direction'];
				$d = (($d % 6) + 6) % 6;
				if (in_array($d, array_map('intval', $hangar->directions), true)) {
					$dirOverride = $d;
				}
			}
			$reason   = null;
			if (!self::canLaunch($hangar, $carrier, $phpclass, $size, $gamedata, $reason)) {
				$failNote = new IndividualNote(
					-1,
					$gamedata->id,
					$gamedata->turn,
					$gamedata->phase,
					$carrier->id,
					$hangar->id,
					'hangarLaunchEvent',
					'Hangar launch failed',
					'fail:' . $phpclass . ':' . $size . ':' . ($reason ?? 'unknown')
				);
				Manager::insertIndividualNote($failNote);
				continue;
			}
			self::performLaunch($hangar, $carrier, $phpclass, $size, $gamedata, $dirOverride);
		}

		$hangar->pendingLaunchOrder = null;   //consumed
	}

	/* Returns true if launching $size craft of $phpclass from $hangar is legal
	 * RIGHT NOW. Used by Hangar::doIndividualNotesTransfer to validate before
	 * queueing, and by criticalPhaseEffects before performing.
	 */
	public static function canLaunch(ShipSystem $hangar, BaseShip $carrier, $phpclass, $size, TacGamedata $gamedata, &$reason = null): bool{
		$size = (int)$size;
		if ($size <= 0) { $reason = 'invalid size'; return false; }
		//Stage S (S-f): a ShadowHangar (integrated-fighter bay) does NOT launch via
		//the ordinary bay path — its fighters leave ONLY through the Fighter Bomb
		//weapon (performBombLaunch). Landing/reabsorption is unaffected (that path
		//does not go through canLaunch). Reject any ordinary launch order outright.
		if (!empty($hangar->isShadowHangar)) { $reason = 'integrated bay — launches only via Fighter Bomb'; return false; }
		//Stage 16: a catapult launches its fighter regardless of any damage it has
		//sustained (even when destroyed), so the destroyed-hangar gate is skipped.
		$isCatapult = !empty($hangar->isCatapult);
		if (!$isCatapult && $hangar->isDestroyed()) { $reason = 'hangar destroyed'; return false; }

		//Carrier may not launch on a turn it pivoted or rolled
		if (Movement::isPivoting($carrier, $gamedata->turn, $gamedata) || Movement::isRolling($carrier, $gamedata->turn, $gamedata)) {
			$reason = 'carrier pivoting/rolling';
			return false;
		}

		//Shared launch+land budget vs hangar output. Catapults have no output
		//budget (no initiative penalty, one fighter) — skip the gate for them.
		if (!$isCatapult) {
			$used = (int)$hangar->launchedThisTurn + (int)$hangar->landedThisTurn;
			if ($used + $size > (int)$hangar->output) { $reason = 'launch rate exceeded'; return false; }
		}

		//Enough stored craft of this class. Stage 16.5: a stash entry flagged
		//cannotLaunch (a fighter destroyed while landing on a damaged catapult)
		//is a permanent wreck — it occupies the bay but contributes nothing to
		//launchable craft.
		$available = 0;
		$blockedByWreck = false;
		if (is_array($hangar->hangarUsage)) {
			foreach ($hangar->hangarUsage as $entry) {
				if (($entry['phpclass'] ?? '') !== $phpclass) continue;
				if (!empty($entry['cannotLaunch'])) { $blockedByWreck = true; continue; }
				$available += (int)($entry['flightSize'] ?? 1);
			}
		}
		if ($available < $size) {
			$reason = $blockedByWreck ? 'craft destroyed on landing — cannot relaunch' : 'not enough stored craft';
			return false;
		}

		return true;
	}

	/* === Stage 5: dock flow ============================================== */

	/* Returns true if $flight can dock $count craft into $hangar on $carrier
	 * RIGHT NOW. Per B5W §10.1.3: same hex, same heading, carrier speed within
	 * the flight's thrust window, hangar healthy, hangar has compatible free
	 * boxes, output budget has headroom, and carrier didn't pivot/roll.
	 */
	public static function canShipReceive($hangar, $carrier, $flight, $count, ?TacGamedata $gamedata, &$reason = null): bool{
		if (!$flight instanceof FighterFlight) { $reason = 'not a flight'; return false; }
		if ($flight->removed || $flight->isDestroyed()) { $reason = 'flight already removed'; return false; }
		//Stage S (S-d): a CUT-OFF integrated fighter has lost its structure tether and
		//can NEVER land/reabsorb (B5W). A flight may hold a MIX of cut-off and still-
		//tethered craft (Direction 1 cuts off per-fighter). We no longer reject the whole
		//flight — instead the dock proceeds for the tethered (non-cut-off) craft only, and
		//the dock execution + count clamps below exclude the cut-off ones. Only reject when
		//there is NOTHING dockable left (every craft cut off / destroyed).
		if (self::countAttachedFightersInFlight($flight, $gamedata->turn) <= 0) {
			$reason = 'no tethered craft to land (all cut off)'; return false;
		}
		//Stage 16: a catapult recovers its fighter regardless of any damage it has
		//sustained (even destroyed), so the destroyed-hangar gate is skipped for it.
		$isCatapult = !empty($hangar->isCatapult);
		if (!$isCatapult && $hangar->isDestroyed()) { $reason = 'hangar destroyed'; return false; }
		//Stage S: a Shadow carrier that HALF-PHASED this turn cannot reabsorb its
		//integrated fighters — they can't merge back into a partly-phased hull (B5W).
		//Only ShadowHangar (integrated) bays are gated; ordinary bays are unaffected.
		if (!empty($hangar->isShadowHangar) && Movement::isHalfPhased($carrier, $gamedata->turn)) {
			$reason = 'carrier half-phased — cannot reabsorb integrated fighters'; return false;
		}
		//Jump-sequencing exception: a carrier killed this turn by its own jump
		//(HyperspaceJump damage class) or jump failure (JumpFailure damage class)
		//can still receive a dock — the fighter completes its dock mid-jump and
		//either jumps along with the carrier or is destroyed with it. Ordinary
		//wreck (no jump-class damage this turn) still rejects.
		if ($carrier->removed) { $reason = 'carrier not in play'; return false; }
		if ($carrier->isDestroyed() && !self::hasJumpDamageThisTurn($carrier, $gamedata)) {
			$reason = 'carrier not in play'; return false;
		}

		$count = (int)$count;
		if ($count <= 0) { $reason = 'invalid count'; return false; }

		if (!self::canApproachCarrier($carrier, $flight, $isCatapult, $gamedata, $reason)) return false;

		//Hangar must have a compatible category with room for the $count craft.
		//A unitSize<1 craft (Vorlon Assault Fighter) needs >1 box each; a unitSize>1
		//ultralight (Zorth) needs a FRACTIONAL box each, so several pack into one box.
		//Use the flight's TRUE size (not carrier-mapped category) so a heavy flight is
		//rejected when the carrier only has medium slots, etc. Pass $carrier so
		//universal hangars derive their permissions from the ship's $fighters
		//declaration (Decurion-style multi-category).
		$category = self::trueSizeOf($flight);
		if (!self::hangarAcceptsCategory($hangar, $category, $carrier)) { $reason = 'hangar full'; return false; }
		//Per-bay fighter-class allow-list (e.g. Reska-only Suom bay).
		if (!self::hangarAcceptsFighterClass($hangar, $flight)) { $reason = 'wrong fighter class'; return false; }

		if ($isCatapult) {
			//Catapults count craft 1:1 (single-fighter rail).
			$free = self::effectiveCapacity($hangar) - (int)self::usageCountFor($hangar);
			if ($free < $count) { $reason = 'hangar full'; return false; }
		} else {
			//Pack against the TOTAL: round up (existing fractional usage + new craft's
			//fractional cost) and compare to integer capacity. Rounding the TOTAL (not
			//each dock separately) is what lets a half-box already in use share with a
			//new half-box, so 12 boxes really hold 24 Zorth rather than 12.
			$bpc = self::boxesPerCraftForClass($flight->phpclass);
			$projected = (int)ceil(self::usageCountFor($hangar, $carrier) + $count * $bpc);
			if ($projected > self::effectiveCapacity($hangar)) { $reason = 'hangar full'; return false; }
		}

		//Shared launch+land budget vs hangar output. The output budget is in
		//CRAFT (one recovered fighter = one against the rate, regardless of how
		//many boxes it occupies). Catapults have no budget (one fighter, no
		//initiative cost) — skip the gate for them.
		if (!$isCatapult) {
			$used = (int)$hangar->launchedThisTurn + (int)$hangar->landedThisTurn;
			if ($used + $count > (int)$hangar->output) { $reason = 'land rate exceeded'; return false; }
		}

		//Stage 10.6.2: per-ship customFighter cap. Thunderbolt-named flights
		//can only dock into carriers that declare $customFighter['Thunderbolt']
		//(and only up to that cap). Non-custom flights get PHP_INT_MAX so the
		//gate is a no-op for them.
		$customName = isset($flight->customFtrName) ? (string)$flight->customFtrName : '';
		if ($customName !== '') {
			$remaining = self::customFighterRemaining($carrier, $customName);
			if ($remaining < $count) { $reason = 'customFighter cap exceeded'; return false; }
		}

		//Per-carrier CUSTOM COMBAT category cap (e.g. Hunter-Killers). A universal
		//bay pools this category's craft with light fighters / AS in the same boxes,
		//but $ship->fighters caps how many of THIS category may dock (Prophet: 18 HK
		//even though the 37-box bay could physically hold more). No-op (PHP_INT_MAX)
		//for size / shuttle-family categories, which share via the box hierarchy.
		$catRemaining = self::categoryCapRemaining($carrier, $category);
		if ($catRemaining < $count) { $reason = 'fighter category cap exceeded'; return false; }

		return true;
	}

	/* The approach half of canShipReceive: what the carrier and the flight did
	 * this turn, whichever bay takes the craft — the carrier did not pivot or
	 * roll, and the flight shares its hex, its heading (a catapult: approaches
	 * from the rear) and its speed within the flight's thrust. buildDockBays asks
	 * it too, so the end-of-turn whole-flight dock re-checks the approach instead
	 * of trusting the client's check when the order was made.
	 */
	private static function canApproachCarrier(BaseShip $carrier, $flight, $isCatapult, ?TacGamedata $gamedata, &$reason = null): bool{
		//Carrier may not land on a turn it pivoted or rolled
		if (Movement::isPivoting($carrier, $gamedata->turn, $gamedata) || Movement::isRolling($carrier, $gamedata->turn, $gamedata)) {
			$reason = 'carrier pivoting/rolling'; return false;
		}

		$carrierMove = $carrier->getLastMovement();
		$flightMove  = $flight->getLastMovement();
		if (!$carrierMove || !$flightMove) { $reason = 'movement missing'; return false; }

		//Same hex
		$carrierPos = $carrierMove->position;
		$flightPos  = $flightMove->position;
		if (!isset($carrierPos->q) || !isset($flightPos->q)
			|| $carrierPos->q != $flightPos->q || $carrierPos->r != $flightPos->r) {
			$reason = 'not in same hex'; return false;
		}

		//Heading. Ordinary hangars require the flight to match the carrier's
		//heading (same velocity vector). A catapult (Stage 16) recovers a fighter
		//only when it enters the carrier's hex from the REAR — i.e. the flight is
		//travelling in the direction the carrier points (flight heading == carrier
		//facing), so it overtakes the carrier from behind onto the launch rail.
		if ($isCatapult) {
			if ((int)$flightMove->heading !== (int)$carrierMove->facing) {
				$reason = 'must approach catapult from rear'; return false;
			}
		} else {
			if ((int)$carrierMove->heading !== (int)$flightMove->heading) {
				$reason = 'heading mismatch'; return false;
			}
		}

		//Speed gap must be within flight thrust budget. Fighters can decelerate
		//up to their freethrust to match a slower carrier, or accelerate up to
		//freethrust to match a faster one. Per the rules dive: |delta| <= thrust.
		//A Redline Pilot's afterburners count this turn, and beyond it his landing
		//holds on a d20 above the excess (OFFICERS_PLAN.md Stage 32).
		//The EFFECTIVE thrust - after an Energy Draining Field's drain and a nebula's -1 - which is the figure the client
		//is sent and offers the Dock option on (shipTooltipFireMenu); the raw freethrust let the server accept one more.
		$baseThrust = method_exists($flight, 'getEffectiveFreeThrust')
		            ? (int)$flight->getEffectiveFreeThrust($gamedata->turn)
		            : (int)($flight->freethrust ?? 0);
		$thrust = $baseThrust + Officers::redlineBurnThrust($flight, $gamedata->turn);
		$delta = abs((int)$carrierMove->speed - (int)$flightMove->speed);
		if ($delta > $thrust && !Officers::redlineLandingHolds($flight, $gamedata)) {
			$reason = 'speed delta exceeds flight thrust'; return false;
		}

		return true;
	}

	/* Free boxes in $hangar that can hold $category. A 'fighters' (universal)
	 * hangar derives its permissions from the carrier $ship's $fighters
	 * declaration when provided (so multi-category ships like Decurion / Falenna
	 * apply the right gate). Other hangars only accept their declared type, with
	 * shuttles allowed everywhere per §10.1 and BPs in AS / medium+ per rules.
	 */
	public static function freeBoxesByCategory($hangar, $category, $ship = null){
		if (!self::hangarAcceptsCategory($hangar, $category, $ship)) return 0;
		$max = self::effectiveCapacity($hangar);
		//Stage 21: usageCountFor now also subtracts boxes that other bays' multi-bay
		//(occupancy) entries place on this hangar — pass $ship so it can see them.
		//Round usage UP to whole boxes (occupiedBoxes): with ultralights the raw
		//usage can be fractional (0.5), and free space is whole boxes — a partly
		//filled box is not free. canShipReceive does the finer-grained packing check
		//(it knows the new craft's fractional cost can share the same partial box).
		return max(0, $max - self::occupiedBoxes($hangar, $ship));
	}

	/* Effective storage capacity in "craft slots". A Catapult holds exactly ONE
	 * fighter no matter how many (structural) boxes it has — its extra boxes are
	 * HP only — and it operates regardless of damage, so its capacity is a flat 1.
	 * Ordinary hangars use remaining (undamaged) health. (Stage 16.) */
	public static function effectiveCapacity($hangar){
		if (!empty($hangar->isCatapult)) return 1;
		//WALKERS_OF_SIGMA_PLAN.md 3.14: a Docking Bay's docked SHIPS sit in the same boxes, and a
		//bay the ships have claimed this turn (one craft type per turn) takes no fighters at all.
		//⚠️ Dock gates only - onHangarCriticalPhase's EVICTION must not see the type lock, or a
		//Scribe ordered to dock would evict every Mapmaker already aboard.
		if (!empty($hangar->isDockingBay)) {
			if ($hangar->hasShipOrdersThisTurn()) return 0;
			return max(0, (int)$hangar->getRemainingHealth() - self::dockedShipBoxes($hangar));
		}
		return (int)$hangar->getRemainingHealth();
	}

	public static function hangarAcceptsCategory($hangar, $category, $ship = null): bool{
		$hType = strtolower(trim((string)$hangar->hangarType));
		$cat   = strtolower(trim((string)$category));
		if ($hType === '' || $cat === '') return false;

		static $sizeRank = array(
			'ultralight' => 1,
			'light'      => 2,
			'medium'     => 3,
			'heavy'      => 4,
		);

		//Exact match (medium-medium, 'Breaching Pods'-'Breaching Pods', 'Raiders'-'Raiders', …)
		if ($hType === $cat) return true;

		//Combat-fighter size hierarchy: a slot accepts its declared size or smaller.
		//Mirrors checkChoices() in gamelobby.js, where heavy hangars also count
		//toward medium/light/ultralight capacity, medium hangars toward light/ultralight,
		//etc. — i.e. larger slots are strictly more permissive than smaller ones.
		if (isset($sizeRank[$hType]) && isset($sizeRank[$cat])) {
			return $sizeRank[$cat] <= $sizeRank[$hType];
		}

		//Shuttles, minesweeping shuttles & cargo shuttles can use any combat-fighter slot per B5W §10.1.
		if (($cat === 'shuttles' || $cat === 'minesweeping shuttles' || $cat === 'cargo shuttles' || $cat === 'medical shuttles' || $cat === 'lifeboats') && isset($sizeRank[$hType])) {
			return true;
		}

		//Breaching Pods (per rules): docked in dedicated BP slot, OR Assault
		//Shuttle slot, OR ANY combat fighter slot (heavy/medium/light/ultralight).
		if ($cat === 'breaching pods') {
			if ($hType === 'assault shuttles') return true;
			if (isset($sizeRank[$hType])) return true;
		}

		//Universal fighter slot: when ship context is available, derive the
		//slot's permissions from the ship's $fighters declaration (since
		//inferHangarType can't always narrow multi-category ships like Decurion
		//(AS+BP) or Falenna (heavy+AS)). Without ship context, fall back to
		//the conservative "combat fighters + shuttles only" set.
		if ($hType === 'fighters' || $hType === 'normal') {
			if ($cat === 'shuttles' || $cat === 'minesweeping shuttles' || $cat === 'cargo shuttles') return true;

			if (!$ship || !is_array($ship->fighters)) {
				//No ship context: combat fighters allowed, AS/BPs/custom rejected.
				if (isset($sizeRank[$cat])) return true;
				return false;
			}

			$declared = array_change_key_case($ship->fighters, CASE_LOWER);

			if (isset($sizeRank[$cat])) {
				//Combat fighter: ship must declare some combat-fighter capacity
				//(heavy/medium/light/ultralight/normal). Apply size hierarchy so
				//a medium fighter is OK if the ship has heavy or normal slots.
				if (!empty($declared['normal'])) return true;
				foreach (array('heavy', 'medium', 'light', 'ultralight') as $size) {
					if (empty($declared[$size])) continue;
					if ($sizeRank[$cat] <= $sizeRank[$size]) return true;
				}
				return false;
			}

			if ($cat === 'assault shuttles') {
				return !empty($declared['assault shuttles']);
			}

			if ($cat === 'breaching pods') {
				//Already handled above for typed slots; this is the universal
				//case. BP allowed if ship declares BP, AS, or ANY combat fighter
				//capacity (heavy/medium/light/ultralight/normal).
				if (!empty($declared['breaching pods'])) return true;
				if (!empty($declared['assault shuttles'])) return true;
				if (!empty($declared['normal'])) return true;
				if (!empty($declared['heavy'])) return true;
				if (!empty($declared['medium'])) return true;
				if (!empty($declared['light'])) return true;
				if (!empty($declared['ultralight'])) return true;
				return false;
			}

			//Categories bound to DEDICATED systems never ride a universal fighter
			//bay: 'superheavy' lives in the catapult, 'lcvs' on DockingCollar rails.
			//Without this the Stormfalcon's {light:12, superheavy:1} declaration
			//would let its 14-box hangar soak the Sky Serpent through the custom-
			//category door below (2026-07-12 fix — the SHF must go to the catapult).
			if ($cat === 'superheavy' || $cat === 'lcvs') return false;

			//Custom combat category (e.g. 'Hunter-Killers', 'Raiders'): a universal
			//bay accepts it when the ship's $fighters declares that exact category
			//(VigilantHKAM's {light:6, Hunter-Killers:6} bay accepts both light
			//fighters and HKs). The per-bay allowedFighterClasses gate still enforces
			//WHICH phpclasses may actually dock, so this only opens the category door.
			if (!empty($declared[$cat])) return true;

			//Other custom names need explicit exact-match (typed hangar) or a
			//customFighter declaration (gated separately by Stage 10.6.2).
			return false;
		}

		return false;
	}

	/* Per-bay fighter-class allow-list gate. A hangar that declares a non-empty
	 * $allowedFighterClasses accepts ONLY flights whose phpclass is in the list,
	 * rejecting every other fighter even when it fits by size category (e.g. the
	 * GaimSuom's bays take 'gaimReskaFighter' and nothing else). An empty list
	 * (the default on every other hangar) is a no-op, so existing ships are
	 * unaffected. This is the carrier-DRIVEN counterpart to $customFtrName
	 * (which is fighter-driven). Called alongside hangarAcceptsCategory at every
	 * bay-eligibility scan and dock gate so the exclusivity is honoured uniformly.
	 */
	public static function hangarAcceptsFighterClass($hangar, $flight): bool{
		if (!is_object($hangar)) return false;
		$allowed = isset($hangar->allowedFighterClasses) ? $hangar->allowedFighterClasses : null;
		if (!is_array($allowed) || empty($allowed)) return true;   //unrestricted bay
		$cls = is_object($flight) ? (string)$flight->phpclass : '';
		return in_array($cls, $allowed, true);
	}

	/* True when $hangar's allow-list SPECIFICALLY reserves $flight's phpclass
	 * (a non-empty allowedFighterClasses that contains the class). Used to sort
	 * fill order so a class-restricted bay is filled BEFORE an unrestricted bay
	 * that could also hold the flight — e.g. a Reska prefers the gaimSuom's
	 * Reska-only aft bay, leaving the universal primary bay free for the medium
	 * Koist that can ONLY use it. Distinct from hangarAcceptsFighterClass, which
	 * returns true for unrestricted bays too. */
	public static function bayReservesFighterClass($hangar, $flight): bool{
		if (!is_object($hangar)) return false;
		$allowed = isset($hangar->allowedFighterClasses) ? $hangar->allowedFighterClasses : null;
		if (!is_array($allowed) || empty($allowed)) return false;   //unrestricted — not a reservation
		$cls = is_object($flight) ? (string)$flight->phpclass : '';
		return in_array($cls, $allowed, true);
	}

	/* True when $hangar is SPECIFICALLY reserved for $flight — either by its
	 * phpclass allow-list (bayReservesFighterClass) OR by an EXACT hangarType
	 * category match (a bay typed 'ultralight' is reserved for ultralight flights,
	 * a 'Breaching Pods' bay for BP flights). This is the auto-fill PRIORITY
	 * predicate: a reserved bay fills ahead of a universal bay that merely accepts
	 * the flight via the size hierarchy — so an ultralight flight prefers the
	 * Qoricc's dedicated aft 'ultralight' bay before spilling into the universal
	 * primary, mirroring how a Reska prefers the gaimSuom's Reska-only bay.
	 *
	 * "Exact" is deliberate: a 'light' bay ACCEPTS ultralights (size hierarchy)
	 * but does NOT reserve them — only a bay whose type equals the flight's own
	 * category is a reservation. Universal 'fighters'/'normal' bays reserve
	 * nothing. This only affects ORDERING among bays that already accept the
	 * flight; it never changes eligibility. */
	public static function bayReservesFlight($hangar, $flight): bool{
		if (!is_object($hangar)) return false;
		if (self::bayReservesFighterClass($hangar, $flight)) return true;   //phpclass allow-list reservation
		//Exact hangarType category match. Skip universal types and structural
		//bays (catapults are fixed 'superheavy', which DOES exact-match a
		//superheavy flight — desirable, the SHF prefers its catapult).
		$hType = strtolower(trim((string)$hangar->hangarType));
		if ($hType === '' || $hType === 'fighters' || $hType === 'normal') return false;
		return $hType === strtolower(trim((string)self::trueSizeOf($flight)));
	}

	/* Stable sort: bays SPECIFICALLY reserved for $flight (bayReservesFlight —
	 * phpclass allow-list OR exact hangarType match) come first, so they fill
	 * before universal bays that merely accept the flight, preserving input
	 * order within each group. Operates on a plain list of Hangar objects. */
	public static function sortBaysReservedFirst(array $bays, $flight): array{
		if (!is_array($bays) || count($bays) < 2) return $bays;
		$ranked = array(array(), array(), array());
		foreach ($bays as $h) $ranked[self::bayFillRank($h, $flight)][] = $h;
		return array_merge($ranked[0], $ranked[1], $ranked[2]);
	}

	/* Auto-fill order for a FIGHTER flight: bays reserved for it (bayReservesFlight) first, ordinary
	 * bays next, and a Docking Bay LAST (WALKERS_OF_SIGMA_PLAN.md 3.14b, user 2026-09-11) - its boxes
	 * are the only ones a ship can use, so fighters leave them free while any other bay has room.
	 * Ordering only, never eligibility. Client mirror: HangarShared.bayFillRank. */
	public static function bayFillRank($hangar, $flight): int{
		if (self::bayReservesFlight($hangar, $flight)) return 0;
		return !empty($hangar->isDockingBay) ? 2 : 1;
	}

	/* Stage 10.6.2: per-ship customFighter cap remaining for $name on $carrier.
	 *
	 * A flight with $customFtrName != '' (e.g. Thunderbolt, Rutarian, Ok-chn)
	 * must dock into a carrier whose $customFighter[$name] declaration covers
	 * the count being docked. The cap is shared across all hangars on the
	 * carrier — Omega's 24 Thunderbolt cap applies to ALL its hangars, not
	 * 24 per hangar.
	 *
	 * Returns:
	 *  - PHP_INT_MAX if $name === '' (no gate to enforce — non-custom flight).
	 *  - 0 if the carrier doesn't declare $customFighter[$name].
	 *  - declared - stored otherwise, where "stored" is the sum of $flightSize
	 *    across every hangarUsage entry on every hangar of $carrier whose
	 *    stamped $customFtrName matches $name.
	 *
	 * The fleet-builder check (gamelobby.js checkChoices) is FLEET-WIDE — it
	 * sums $customFighter across all carriers vs total $customFtrName flights.
	 * This helper is per-CARRIER and enforced at dock time so individual ships
	 * don't accept flights they aren't equipped for.
	 */
	public static function customFighterRemaining($carrier, string $name){
		if ($name === '' || $name === null) return PHP_INT_MAX;
		if (!is_array($carrier->customFighter) || empty($carrier->customFighter)) return 0;
		if (!isset($carrier->customFighter[$name])) return 0;
		$declared = (int)$carrier->customFighter[$name];

		$used = 0;
		foreach (self::collectHangars($carrier) as $h){
			if (!is_array($h->hangarUsage)) continue;
			foreach ($h->hangarUsage as $entry){
				if (!isset($entry['customFtrName'])) continue;
				if ($entry['customFtrName'] !== $name) continue;
				$used += (int)($entry['flightSize'] ?? 1);
			}
		}
		return max(0, $declared - $used);
	}

	/* True when $category is a CUSTOM COMBAT category — one that the fleet-builder
	 * (gamelobby checkChoices) routes through its ISOLATED totalHangarOther pool
	 * (matched strictly by name against totalFtrOther), NOT through the shared
	 * size hierarchy (light/medium/…) or the shuttle/BP families. Currently the
	 * only live example is Orieni 'Hunter-Killers'. Such a category gets its own
	 * hard per-carrier cap from $ship->fighters[$category] (see categoryCapRemaining),
	 * rather than borrowing free boxes from the bay's other categories.
	 * Mirrors the size/shuttle-family exclusion in inferHangarType. */
	public static function isCustomCombatCategory($category): bool{
		$cat = strtolower(trim((string)$category));
		if ($cat === '') return false;
		static $shared = array(
			'heavy', 'medium', 'light', 'ultralight', 'normal',       //size hierarchy
			'shuttles', 'minesweeping shuttles', 'cargo shuttles',    //shuttle family
			'medical shuttles', 'lifeboats', 'assault shuttles', 'breaching pods',
			'superheavy', 'lcvs',                                     //catapult / LCV rail
		);
		return !in_array($cat, $shared, true);
	}

	/* Per-carrier cap remaining for a CUSTOM COMBAT category (e.g. 'Hunter-Killers')
	 * on $carrier. The cap is $ship->fighters[$category] shared across ALL the
	 * carrier's hangars (a universal bay pools light + HK + AS in the same 37 boxes,
	 * but may hold no more HKs than the ship declares). "Used" is the sum of
	 * flightSize across every hangarUsage entry on every hangar whose stamped
	 * hangarType matches $category. Returns PHP_INT_MAX for non-custom categories
	 * (no gate) and 0 when the carrier declares no capacity for that category.
	 *
	 * This is the category-level analogue of customFighterRemaining (which caps by
	 * $customFtrName). HK flights carry NO customFtrName — they're gated purely by
	 * their hangarRequired category — so this closes the gap where a universal bay
	 * would otherwise let HKs spill into the light-fighter box space. */
	public static function categoryCapRemaining($carrier, $category){
		if (!self::isCustomCombatCategory($category)) return PHP_INT_MAX;
		$cat = strtolower(trim((string)$category));
		$declared = 0;
		if (isset($carrier->fighters) && is_array($carrier->fighters)){
			foreach ($carrier->fighters as $k => $v){
				if (strtolower(trim((string)$k)) === $cat){ $declared = (int)$v; break; }
			}
		}
		if ($declared <= 0) return 0;

		$used = 0;
		foreach (self::collectHangars($carrier) as $h){
			if (!is_array($h->hangarUsage)) continue;
			foreach ($h->hangarUsage as $entry){
				if (strtolower(trim((string)($entry['hangarType'] ?? ''))) !== $cat) continue;
				$used += (int)($entry['flightSize'] ?? 1);
			}
		}
		return max(0, $declared - $used);
	}

	/* Pick hangars on $carrier that can receive $flight, in fill order. The
	 * search prefers exact-category matches first, then universal hangars.
	 * Returns a list of [hangar, freeBoxes] pairs.
	 */
	public static function eligibleHangarsForLanding(BaseShip $carrier, $flight, $gamedata){
		$out = array();
		$hangars = self::collectHangars($carrier);
		if (empty($hangars)) return $out;
		//Match against the flight's TRUE size so size hierarchy is honoured
		//regardless of how the carrier's $fighters declaration looks.
		$category = self::trueSizeOf($flight);
		//Returned capacity is in CRAFT, so convert free boxes via the flight's
		//per-craft box cost (unitSize<1 craft fit fewer per box).
		$bpc = self::boxesPerCraftForClass($flight->phpclass);

		//Exact match first. Catapults (hangarType 'superheavy') land here for a
		//superheavy flight; they ignore their own damage and have no output budget.
		foreach ($hangars as $h){
			if (!empty($h->isLCVRail)) continue;   //LCV rails dock whole LCVs, never FighterFlights
			if ($h->hangarType !== $category) continue;
			if (!self::hangarAcceptsFighterClass($h, $flight)) continue;   //per-bay class allow-list
			$isCat = !empty($h->isCatapult);
			if (!$isCat && $h->isDestroyed()) continue;
			$free = self::freeBoxesByCategory($h, $category, $carrier);
			if ($isCat) {
				$capacity = $free;   //catapult counts craft 1:1; no launch+land budget
			} else {
				$budget = max(0, (int)$h->output - ((int)$h->launchedThisTurn + (int)$h->landedThisTurn));
				$capacity = min((int)floor($free / $bpc), $budget);
			}
			if ($capacity > 0) $out[] = array('hangar' => $h, 'capacity' => $capacity);
		}
		//Then any hangar that accepts the category via the size hierarchy
		//(larger fighter slots, universal slots, shuttle-compatible slots).
		foreach ($hangars as $h){
			if (!empty($h->isLCVRail)) continue;                   //LCV rails dock whole LCVs, never FighterFlights
			if ($h->hangarType === $category) continue;            //already considered above
			if (!self::hangarAcceptsCategory($h, $category, $carrier)) continue;
			if (!self::hangarAcceptsFighterClass($h, $flight)) continue;   //per-bay class allow-list
			if ($h->isDestroyed()) continue;
			$free = self::freeBoxesByCategory($h, $category, $carrier);
			$budget = max(0, (int)$h->output - ((int)$h->launchedThisTurn + (int)$h->landedThisTurn));
			$capacity = min((int)floor($free / $bpc), $budget);
			if ($capacity > 0) $out[] = array('hangar' => $h, 'capacity' => $capacity);
		}

		//Prioritise bays SPECIFICALLY reserved for this flight — by phpclass allow-list
		//OR exact hangarType match (bayReservesFlight) — ahead of universal bays that
		//merely accept it: a Reska auto-lands in the Suom's Reska-only bay, and an
		//ultralight flight auto-lands in the Qoricc's dedicated 'ultralight' bay, before
		//consuming the universal primary. Stable partition preserves the exact-match-
		//then-hierarchy ordering within each group.
		//...and a Docking Bay LAST (bayFillRank): its boxes are the only ones a ship can use.
		if (count($out) > 1){
			$ranked = array(array(), array(), array());
			foreach ($out as $entry) $ranked[self::bayFillRank($entry['hangar'], $flight)][] = $entry;
			$out = array_merge($ranked[0], $ranked[1], $ranked[2]);
		}

		//Stage 10.6.2: clamp aggregate capacity to the carrier's remaining
		//customFighter cap for this flight's name. The cap is shared across
		//hangars, so walk in fill order and truncate each entry's capacity
		//until the running total hits the cap; drop entries beyond it.
		$customName = isset($flight->customFtrName) ? (string)$flight->customFtrName : '';
		if ($customName !== '') {
			$cap = self::customFighterRemaining($carrier, $customName);
			if ($cap <= 0) return array();
			$running = 0;
			$clamped = array();
			foreach ($out as $entry) {
				if ($running >= $cap) break;
				$take = min((int)$entry['capacity'], $cap - $running);
				if ($take <= 0) continue;
				$entry['capacity'] = $take;
				$clamped[] = $entry;
				$running += $take;
			}
			return $clamped;
		}

		return $out;
	}

	/* === Stage 21: no-split whole-flight dock ============================ */

	/*
	 * Dock $count craft of $flight into $carrier as ONE ship — no fragments.
	 * $bays is an ordered list of [hangar, freeBoxes] (fill order, primary first)
	 * across which the flight's boxes are spread. Writes ONE stash entry on the
	 * primary bay with an `occupancy` list naming every bay it actually fills.
	 *
	 * Full dock ($count >= active): the flight ship IS the docked unit — mark it
	 * removed, link the entry via dockedFlightId/flightId. Relaunch resurrects
	 * the same ship with all its damage/ammo intact (no copy, no spawn).
	 *
	 * Partial dock ($count < active): the docked $count fighters leave the flight
	 * (DisengagedFighter) and the entry is NOT flightId-linked (relaunch spawns
	 * fresh) — same as the Stage-19 partial semantics, but still ONE entry with
	 * occupancy, never a fragment ship. (Under no-split, a partial relaunch is
	 * handled in 21.2; for 21.1 the partial-dock entry is anonymous as before.)
	 *
	 * Returns the number actually docked. Caller validates fit beforehand.
	 */
	public static function performWholeFlightDock(BaseShip $carrier, $flight, $count, $bays, TacGamedata $gamedata){
		if (!($flight instanceof FighterFlight)) return 0;
		if (empty($bays)) return 0;

		//B5W Inadequate Hangars LANDING check. Applied FIRST — before the dockable
		//count is read below — so any fighter destroyed bouncing off the bay drops
		//out of countActiveCraft/dockFighters automatically and never occupies a
		//stored box (the box is freed). Keyed on the PRIMARY docking bay (fill
		//order, player's preferred bay first); on an inadequate bay each landing
		//fighter rolls 1d6 and a "1" scores 1d6 damage ignoring armour.
		$primaryDockBay = isset($bays[0]['hangar']) ? $bays[0]['hangar'] : null;
		if ($primaryDockBay && !empty($primaryDockBay->inadequate)) {
			self::applyInadequateLandingDamage($flight, $primaryDockBay, $count, $carrier, $gamedata);
		}

		//Stage S (S-d): cut-off integrated fighters can NEVER land — they are excluded
		//from the dockable count and from the chosen-fighter selection below. For an
		//ordinary (non-integrated) flight this equals countActiveCraft, so behaviour is
		//unchanged. A flight that still holds cut-off craft after docking its tethered
		//ones is treated as a PARTIAL dock (the flight ship stays in space carrying the
		//cut-off remnant), never a full dock — so the still-flying cut-off craft aren't
		//removed with the ship row.
		$dockableCount = self::countAttachedFightersInFlight($flight, $gamedata->turn);
		if ($dockableCount <= 0) return 0;
		$hasCutOff = (self::countCutOffFighters($flight) > 0);
		//Total non-destroyed craft (INCLUDING cut-off) — the denominator for splitting the
		//flight's enhancement cost between the docked fragment and the space-side remnant,
		//since cut-off craft still carry cost while flying.
		$activeCount = $flight->countActiveCraft($gamedata->turn);
		$count = max(1, (int)$count);
		if ($count > $dockableCount) $count = $dockableCount;

		//Kirishiac Warrior regeneration: a regenerating flight docks WHOLE ONLY —
		//never a partial. Force $count to the full dockable roster and reserve boxes
		//for the FULL roster (alive + destroyed) so post-dwell regeneration has room.
		//Warriors aren't integrated fighters, so $hasCutOff is always false here; the
		//whole flight ship (with its destroyed members) is what docks and later
		//regrows, so it's always a full dock.
		$isRegenFlight = self::isDockRegenFlight($flight);
		if ($isRegenFlight) $count = $dockableCount;

		//Full dock only when every dockable craft lands AND none are cut off; otherwise
		//partial so the source flight survives in space with the cut-off remnant.
		$partial = (!$isRegenFlight) && (($count < $dockableCount) || $hasCutOff);

		$category = self::trueSizeOf($flight);
		//Fractional-safe per-craft box cost (ultralight 0.5, superheavy >1). Don't
		//clamp to 1 or ultralights would be re-priced at a full box each.
		$bpc = self::boxesPerCraftForClass($flight->phpclass);
		if ($bpc <= 0) $bpc = 1;

		//Boxes to RESERVE. A regenerating flight reserves its full roster (so
		//destroyed craft can regrow into held space); every other flight reserves
		//exactly the craft it docks. Distribution below places this many box-slots
		//even though only $count live craft occupy them right now.
		$reserveCraft = self::dockReservationCraft($flight, $count);

		//Distribute craft across the bays in fill order (primary first), reserving
		//WHOLE boxes per bay (occupancy boxes are read as ints everywhere). Each bay
		//takes min(craft-that-fit, remaining) where craft-that-fit = floor(freeBoxes /
		//bpc); its reserved boxes is ceil(craftHere * bpc) so an odd ultralight count
		//rounds its half-box up to a whole reserved box. For a regen flight
		//$reserveCraft is the FULL roster, so this reserves boxes for craft that are
		//currently destroyed (they hold their space until they regrow); the live
		//$count that actually occupy a slot right now is <= $reserveCraft.
		$occupancy = array();
		$remaining = $reserveCraft;   //craft-slots still to place (full roster for regen)
		$primaryHangar = null;
		foreach ($bays as $b){
			if ($remaining <= 0) break;
			$h = $b['hangar'];
			$freeBoxes = (int)$b['freeBoxes'];
			if ($freeBoxes <= 0) continue;
			$craftFit = (int)floor($freeBoxes / $bpc);
			$craftHere = min($remaining, $craftFit);
			if ($craftHere <= 0) continue;
			$remaining -= $craftHere;
			$occupancy[] = array('systemId' => (int)$h->id, 'boxes' => (int)ceil($craftHere * $bpc));
			if ($primaryHangar === null) $primaryHangar = $h;
		}
		if ($primaryHangar === null || $remaining > 0){
			//Couldn't place all boxes — caller should have validated. Bail safely.
			return 0;
		}

		$entry = array(
			'phpclass'   => $flight->phpclass,
			'name'       => $flight->name,
			'flightSize' => $count,
			'hangarType' => $category,
			'dockedTurn' => $gamedata->turn,
		);
		if (!empty($flight->customFtrName)) $entry['customFtrName'] = $flight->customFtrName;
		if ($bpc != 1) $entry['boxesPerCraft'] = $bpc;   //stamp fractional (0.5) and >1 alike
		//Stage 21: occupancy is only recorded for true multi-bay docks; a
		//single-bay dock leaves it off so legacy readers + the common path are
		//untouched (the entry's boxes are simply counted on its own hangar).
		//EXCEPTION — a regen flight ALWAYS records occupancy (even single-bay) so
		//its reserved full-roster boxes are accounted explicitly: flightSize stays
		//the live docked count (drives launch size + fleet value), while occupancy
		//holds the space for the destroyed craft that will regrow. Without this a
		//single-bay regen entry's footprint would be flightSize*bpc (live count
		//only) and the reserved regen boxes would read as free.
		if (count($occupancy) > 1 || ($isRegenFlight && count($occupancy) >= 1)) $entry['occupancy'] = $occupancy;

		//Kirishiac Warrior regeneration: a flight whose class regenerates while
		//docked (FighterFlight::$dockRegeneration = N full turns) gets the end-of-
		//turn at which its dwell completes stamped on the entry; the carrier-level
		//sweep (applyDockedRegeneration) fires on it. The B5W "at least one
		//undestroyed Warrior at the moment it docks" requirement is enforced by the
		//dock itself: $dockableCount above uses the ABSOLUTE current destroyed
		//state (Fighter::isDestroyed ignores the turn bound), and this runs AFTER
		//Firing::fireWeapons in the advance — so a flight whose last craft died to
		//enemy fire in this very firing phase never docks at all (returned 0 above).
		//A PRISTINE flight gets NO dwell clock — nothing to regenerate, and the
		//stamp would show a misleading "Regenerating" tooltip for N turns.
		$regenAfter = (int)($flight->dockRegeneration ?? 0);
		if ($regenAfter > 0 && self::flightNeedsRegeneration($flight)) $entry['regenTurn'] = $gamedata->turn + $regenAfter;

		$dockedUnit = null;   //Stage S: the FighterFlight that actually docked (full: the flight; partial: the fragment)
		if ($partial){
			//Partial: the docked fighters leave the source flight (it keeps its
			//N-K remnant in space). Spawn a fragment FighterFlight holding the
			//chosen fighters' damage/crit/ammo state and link the entry to it via
			//dockedFlightId — exactly the Stage 10.4 fragment shape performLand
			//produces. This gives the docked portion its OWN removed=true ship row
			//so it appears in the fleet list as a "<name> - Split" Docked row with
			//the right CP value (previously the partial-dock entry was anonymous,
			//so the docked fighters had no ship row and vanished from the fleet
			//list — only an invisible carrier-credit via dockedCraftStashValue).
			//The dockedFlightId link also routes relaunch through the standard
			//resurrectDockedFlight / processWholeFlightLaunches paths, and lets
			//dockedCraftStashValue skip the entry so the carrier isn't double-
			//credited for craft that now have their own row.
			$chosenFighters = self::dockFighters($flight, $count, $gamedata);
			//asked before the spawn: a fighter officer among the docking craft goes with them, cost and all
			$officerDocks = Officers::officerAmong($flight, $chosenFighters, $gamedata->turn);
			$fragment = self::spawnFragmentFlight($flight, $chosenFighters, $carrier, $primaryHangar, $gamedata);
			$dockedUnit = $fragment;   //Stage S: the docked portion is the fragment (remnant $flight stays in space)
			if ($fragment){
				$entry['dockedFlightId'] = $fragment->id;
				$entry['name']           = $fragment->name;   //"<source> - Split"
				//Born removed at the dock turn — never existed on the board as its
				//own flight. onIndividualNotesLoaded uses this to restore
				//spawned==dockedTurn on reload so replay hides the fragment on its
				//dock turn instead of rendering a phantom alongside the remnant.
				$entry['fragment'] = true;

				//Split the enhancement value (pointCostEnh) between the docked
				//fragment and the remnant left in space — the docked K fighters
				//keep their enhancements (spawnFragmentFlight already copies the
				//AMMO_F* magazine loads onto the fragment), so their share of the
				//cost must travel with them. Mirror of the partial-LAUNCH split
				//(Stage 21.5): give the K-craft side round(total*K/N), give the
				//N-K remnant the remainder so the two rows always sum back to the
				//original total (no double-count, no drift from re-rounding).
				//$activeCount is the pre-dock size (captured before dockFighters);
				//$count is K. spawnFragmentFlight doesn't set pointCostEnh, so the
				//fragment starts at 0 and we set its share explicitly here.
				//A fighter officer's own price goes whole to the side that has him (Officers::shareWithCraft,
				//exactly round(total*K/N) on a flight without one).
				$totalEnh = (int)round((float)($flight->pointCostEnh ?? 0) + (float)($flight->pointCostEnh2 ?? 0));
				if ($totalEnh > 0 && $activeCount > 0){
					$fragmentEnh = Officers::shareWithCraft($flight, $totalEnh, $count, $activeCount, $officerDocks);
					$remnantEnh  = max(0, $totalEnh - $fragmentEnh);

					$fragment->pointCostEnh  = $fragmentEnh;
					$fragment->pointCostEnh2 = 0;
					Manager::insertSingleEnhValue($fragment->id, $fragmentEnh);

					if ($remnantEnh !== $totalEnh){
						$flight->pointCostEnh  = $remnantEnh;
						$flight->pointCostEnh2 = 0;
						Manager::insertSingleEnhValue($flight->id, $remnantEnh);
					}
				}
			}
		} else {
			//Full: the flight ship IS the docked unit.
			$entry['dockedFlightId'] = $flight->id;
			$flight->removed = true;
			$flight->removedTurn = $gamedata->turn;
			$dockedUnit = $flight;   //Stage S: the docked portion is the whole flight
		}

		//Stage S (S-c): integrated-fighter REABSORPTION. An integrated fighter that
		//lands is reabsorbed into the carrier's Structure and re-formed fresh — "any
		//damage the fighter had when it landed is repaired", and it "can be launched
		//again as soon as the following turn". So the stored entry must be a PRISTINE
		//ANONYMOUS held record (NO dockedFlightId) — identical in shape to the S-b
		//initial-population entries — so the next launch goes through the fresh-spawn
		//(launchAnonymousStash) path, NOT the docked-resurrect path that would bring
		//the SAME damaged flight back. $entry['flightSize'] is $count = the SURVIVING
		//craft that actually docked (performWholeFlightDock clamps $count to
		//countActiveCraft, so a fighter destroyed by combat is NOT stored and won't
		//relaunch). Retire ONLY the docked unit ($dockedUnit = the whole flight on a
		//full dock, or just the docked FRAGMENT on a partial dock — the N-K remnant
		//$flight stays flying) via destroyAllFighters → combatValue 0 → fleet-list
		//hides it, no ghost. (S-e adds diffuser-energy reabsorption + excess
		//penetration; S-d adds the per-fighter structure-box binding/freeing.)
		if (!empty($primaryHangar->isShadowHangar) && $flight->phpclass === 'ShadowMediumFighterFlight') {
			//Stage S (S-e): reabsorb the landing craft's stored diffuser energy into a
			//carrier diffuser (excess penetrates) — BEFORE destroyAllFighters, while the
			//$dockedUnit tendrils still hold their energy. Gated on the flight ACTUALLY being
			//an integrated fighter (not just the bay being a ShadowHangar) so a foreign flight
			//that somehow reached a ShadowHangar bay isn't reabsorbed / mis-tracked.
			self::applyDiffuserReabsorption($carrier, $dockedUnit, $gamedata);
			//Retire the landed unit as DOCKED (cyan), not DROPOUT — it reabsorbed, it
			//didn't combat-disengage. dockAllFighters hides the removed row the same way.
			if ($dockedUnit instanceof FighterFlight) self::dockAllFighters($dockedUnit, $gamedata);
			unset($entry['dockedFlightId'], $entry['occupancy'], $entry['fragment'], $entry['boxesPerCraft']);
			$entry['phpclass']   = $flight->phpclass;
			$entry['name']       = 'Integrated Fighter';
			$entry['flightSize'] = $count;
			$entry['hangarType'] = $primaryHangar->hangarType;
			//Stage S (S-d): the $count craft that landed REABSORBED — decrement the
			//launched baseline for $flight->id (the source flight, whether the whole
			//flight on a full dock or the remnant on a partial) so the per-turn coupling
			//sync does NOT mistake the dock for a combat death. attached is unchanged
			//(reabsorbed fighters are still tethered, now held in the bay).
			self::decrementLaunchedIntegratedBaseline($carrier, $flight->id, $count);
		}

		$primaryHangar->hangarUsage[] = $entry;
		$primaryHangar->landedThisTurn += $count;

		$note = new IndividualNote(
			-1, $gamedata->id, $gamedata->turn, $gamedata->phase,
			$carrier->id, $primaryHangar->id,
			'hangarDockEvent',
			$partial ? 'Hangar partial dock' : 'Hangar received flight',
			$flight->id . ':' . $flight->phpclass . ':' . $count . ($partial ? ':partial' : '')
		);
		Manager::insertIndividualNote($note);

		self::applyHangarOperationsCrit($carrier, $gamedata);
		return $count;
	}

	/* Carrier-level dock coalescer (Stage 21, approach B). Runs once per carrier:
	 * gathers every hangar's pendingDockOrder, groups by flightId (summing the
	 * per-bay counts the client queued), and docks each WHOLE flight once via
	 * performWholeFlightDock — spreading its boxes across the bays the player
	 * targeted (and, if those don't have room, any other eligible bay). This
	 * replaces the Stage-19 per-bay performLand calls that produced fragments.
	 *
	 * Guarded by $carrier->dockCoalesceDone so only the first hangar to reach the
	 * dock step runs it; the rest no-op. Mirrors the once-per-carrier pattern.
	 */
	public static function processWholeFlightDocks(BaseShip $carrier, TacGamedata $gamedata): void{
		if (!empty($carrier->dockCoalesceDone)) return;
		$carrier->dockCoalesceDone = true;
		if (!self::isFlowEnabled($gamedata->id)) return;

		$hangars = self::collectHangars($carrier);
		if (empty($hangars)) return;

		//Gather per-flight: total requested count + the ordered list of bays that
		//ordered it (preserving the player's bay preference as fill order).
		$byFlight = array();   //flightId => {count, bays:[hangar,…]}
		foreach ($hangars as $hangar){
			//Catapults dock their single fighter through their own per-hangar path
			//(processDockOrders) — exclude from whole-flight coalescing.
			if (!empty($hangar->isCatapult)) continue;
			if (empty($hangar->pendingDockOrder)) continue;
			foreach ($hangar->pendingDockOrder as $order){
				$fid = isset($order['flightId']) ? (int)$order['flightId'] : 0;
				$cnt = isset($order['count'])    ? (int)$order['count']    : 0;
				if ($fid <= 0 || $cnt <= 0) continue;
				if (!isset($byFlight[$fid])) $byFlight[$fid] = array('count' => 0, 'bays' => array());
				$byFlight[$fid]['count'] += $cnt;
				$byFlight[$fid]['bays'][spl_object_hash($hangar)] = $hangar;   //dedup, keep order
			}
			$hangar->pendingDockOrder = null;   //consumed by the coalescer
		}

		foreach ($byFlight as $flightId => $info){
			$flight = $gamedata->getShipById((int)$flightId);
			if (!($flight instanceof FighterFlight)) continue;

			//Validate the WHOLE-flight dock and build the fill-order bay list with
			//live free boxes. Start from the bays the player targeted, then top up
			//from any other eligible bay so the flight always lands as one ship.
			$wanted = (int)$info['count'];
			$reason = null;
			$bays = self::buildDockBays($carrier, $flight, array_values($info['bays']), $wanted, $gamedata, $reason);
			if (empty($bays)){
				$failNote = new IndividualNote(
					-1, $gamedata->id, $gamedata->turn, $gamedata->phase,
					$carrier->id, ($hangars[0]->id ?? 0),
					'hangarDockEvent', 'Hangar dock failed',
					'fail:' . $flightId . ':' . $wanted . ':' . ($reason ?? 'no room')
				);
				Manager::insertIndividualNote($failNote);
				continue;
			}
			self::performWholeFlightDock($carrier, $flight, $wanted, $bays, $gamedata);
		}
	}

	/* Build the fill-order bay list (each {hangar, freeBoxes}) for docking
	 * $count craft of $flight, starting from $preferredHangars (the bays the
	 * player ordered) and topping up from any other eligible bay until the
	 * flight's box requirement is met. Returns [] (and sets $reason) if the
	 * flight's approach fails (canApproachCarrier) or the carrier can't hold
	 * $count after all. */
	public static function buildDockBays(BaseShip $carrier, BaseShip $flight, array $preferredHangars, $count, TacGamedata $gamedata, &$reason = null): array{
		$category = self::trueSizeOf($flight);
		//Fractional-safe per-craft box cost; don't clamp bpc to 1 or 24 Zorth (12
		//boxes) would be mis-priced as 24 boxes and rejected on a 12-box hangar.
		$bpc = self::boxesPerCraftForClass($flight->phpclass);
		if ($bpc <= 0) $bpc = 1;
		//A regenerating flight (Warrior) docks WHOLE only and reserves boxes for its
		//FULL roster (alive + destroyed + dropout) so post-dwell regeneration always
		//has room. $count is ignored for the reservation — the whole flight lands as
		//one unit and the hangar holds space for every craft it could regrow. For an
		//ordinary flight this is just $count craft (unchanged).
		$reserveCraft = self::dockReservationCraft($flight, $count);
		$boxesNeeded = max(1, (int)ceil($reserveCraft * $bpc));   //fractional for ultralights

		//The approach (pivot/roll, hex, heading, speed) is the carrier's and the
		//flight's, not a bay's, so a dock that fails it fails outright. Catapults
		//never come this way, so it is the heading rule, never the rear approach.
		if (!self::canApproachCarrier($carrier, $flight, false, $gamedata, $reason)) return array();

		//canShipReceive against the carrier's best bay only supplies the $reason a
		//shortfall below reports: that one bay may not accept this category at all,
		//so its refusal is not the carrier's - the eligible-bay scan applies
		//hangarAcceptsCategory per bay.
		self::canShipReceive(self::primaryHangar($carrier), $carrier, $flight, 1, $gamedata, $reason);

		$seen = array();
		$ordered = array();
		//Preferred bays first (player intent / fill order).
		foreach ($preferredHangars as $h){
			if (!($h instanceof Hangar)) continue;
			$ordered[] = $h; $seen[spl_object_hash($h)] = true;
		}
		//Then any other eligible bay on the carrier — but with bays that SPECIFICALLY
		//reserve this flight's class (allowedFighterClasses) pulled to the front of the
		//top-up tail, so e.g. a Reska fills the Suom's Reska-only bay before spilling
		//into the universal primary bay (leaving the primary free for a medium Koist
		//that can ONLY use it). Player-preferred bays above are untouched.
		$tail = array();
		foreach (self::collectHangars($carrier) as $h){
			if (!empty($h->isCatapult)) continue;
			if (isset($seen[spl_object_hash($h)])) continue;
			$tail[] = $h;
		}
		foreach (self::sortBaysReservedFirst($tail, $flight) as $h){
			$ordered[] = $h;
		}

		//Stage S: a ShadowHangar (integrated-fighter bay) accepts ONLY its own integrated
		//fighters for docking — a foreign / non-integrated flight must never land there
		//(it would wrongly trip the reabsorption branch in performWholeFlightDock and
		//corrupt the bay's held pool). ShadowHangars keep $name='hangar' so they'd
		//otherwise pass hangarAcceptsCategory like any medium bay.
		$flightIsIntegrated = ($flight->phpclass === 'ShadowMediumFighterFlight');
		//A carrier that half-phased this turn cannot reabsorb its integrated fighters —
		//every ShadowHangar bay is skipped, so a pure-Shadow hull yields no bays and the
		//dock fails with a note (canShipReceive rejects the same case for the jump path).
		$carrierHalfPhased = Movement::isHalfPhased($carrier, $gamedata->turn);

		$bays = array();
		$boxesAvail = 0;
		foreach ($ordered as $h){
			if (!empty($h->isCatapult)) continue;
			if ($h->isDestroyed()) continue;
			if (!empty($h->isShadowHangar) && !$flightIsIntegrated) continue;   //integrated-only bay
			if (!empty($h->isShadowHangar) && $carrierHalfPhased) continue;    //half-phased: cannot reabsorb integrated fighters
			if (!self::hangarAcceptsCategory($h, $category, $carrier)) continue;
			if (!self::hangarAcceptsFighterClass($h, $flight)) continue;   //per-bay class allow-list
			$free = self::freeBoxesByCategory($h, $category, $carrier);
			//Respect the shared launch+land budget per bay. Budget is in CRAFT;
			//convert to its box-equivalent with the real (fractional) bpc so an
			//ultralight bay isn't over-restricted (24-craft budget = 12 boxes).
			$budget = max(0, (int)$h->output - ((int)$h->launchedThisTurn + (int)$h->landedThisTurn));
			$free = min($free, (int)floor($budget * $bpc));
			if ($free <= 0) continue;
			$bays[] = array('hangar' => $h, 'freeBoxes' => (int)$free);
			$boxesAvail += (int)$free;
			if ($boxesAvail >= $boxesNeeded) break;
		}

		if ($boxesAvail < $boxesNeeded){
			$reason = $reason ?? 'not enough free boxes on carrier';
			return array();
		}
		return $bays;
	}

	/* Materialise $count craft from $flight into $hangar's storage.
	 * Returns the actual number docked (capped at the flight's current active
	 * craft count). Caller should validate via canShipReceive first.
	 *
	 * Two paths:
	 *  - Full dock ($count >= active craft): the flight ship is flagged
	 *    $removed/$removedTurn so it vanishes from board/target lists, and
	 *    the stash record carries $dockedFlightId so a future relaunch can
	 *    resurrect the same ship id (preserving damage state across the
	 *    dock cycle).
	 *  - Partial dock ($count < active craft): N individual Fighters are
	 *    flagged DisengagedFighter so they leave the flight, the remainder
	 *    continues in space, and the stash record is NOT linked to a flight
	 *    id (relaunch from this record spawns a fresh flight). Re-using
	 *    DisengagedFighter avoids new client-side critical classes; the
	 *    hangarDockEvent note distinguishes the actual fate in replay.
	 *
	 * Mutates: $hangar->hangarUsage (appends entry), $hangar->landedThisTurn,
	 * and either $flight->removed/$flight->removedTurn (full) or per-fighter
	 * criticals (partial).
	 *
	 * Stage 21: this per-bay primitive is no longer the firing-phase dock entry
	 * point — the carrier-level processWholeFlightDocks coalesces all of a
	 * flight's orders and calls performWholeFlightDock instead. (Both paths now
	 * spawn a "- Split" fragment on a PARTIAL dock — Stage 21.7 — so the docked
	 * portion gets its own fleet-list row; a FULL dock links the source flight
	 * directly.) performLand is retained only for the jumping-carrier dock path.
	 */
	public static function performLand(ShipSystem $hangar, BaseShip $carrier, $flight, $count, TacGamedata $gamedata){
		if (!$flight instanceof FighterFlight) return 0;
		$count = max(1, (int)$count);

		//Clamp to whatever craft are still active in this flight (other dock
		//orders processed earlier this turn may have already disengaged some).
		//Stage S (S-d): cut-off integrated fighters can never land, so the dock is
		//clamped to the dockable (non-cut-off) count and a flight still carrying cut-off
		//craft is forced PARTIAL (the source flight survives in space with the remnant).
		//For ordinary flights dockableCount == countActiveCraft, so behaviour is unchanged.
		$activeCount   = $flight->countActiveCraft($gamedata->turn);
		$dockableCount = self::countAttachedFightersInFlight($flight, $gamedata->turn);
		if ($dockableCount <= 0) return 0;
		$hasCutOff = (self::countCutOffFighters($flight) > 0);
		if ($count > $dockableCount) $count = $dockableCount;

		$partial = ($count < $dockableCount) || $hasCutOff;

		//Bucket the entry under the flight's TRUE size, not the carrier-mapped
		//category — this keeps the hangarUsage record accurate even when the
		//flight is docked in a larger slot via size hierarchy.
		$category = self::trueSizeOf($flight);
		$entry = array(
			'phpclass'    => $flight->phpclass,
			'name'        => $flight->name,
			'flightSize'  => $count,
			'hangarType'  => $category,
			'dockedTurn'  => $gamedata->turn,
		);
		//Stage 10.6.2: stamp the customFtrName (if any) so per-ship cap accounting
		//via customFighterRemaining() can find this entry without re-instantiating
		//the phpclass. Auto-filled shuttles and non-custom flights have '' and
		//are silently ignored by the cap helper.
		if (!empty($flight->customFtrName)) {
			$entry['customFtrName'] = $flight->customFtrName;
		}
		//Stamp per-craft box cost for non-standard craft — unitSize<1 superheavy
		//(>1 box each) AND unitSize>1 ultralight (fractional 0.5 box each) — so
		//usageCountFor / eviction can charge the right number of boxes without
		//re-instantiating the blueprint. Omitted for ordinary 1-box craft to keep
		//the persisted note lean (boxesPerCraftForEntry defaults to 1).
		$bpc = self::boxesPerCraftForClass($flight->phpclass);
		if ($bpc != 1) $entry['boxesPerCraft'] = $bpc;

		$dockedUnit = null;   //Stage S: the FighterFlight that actually docked (full: the flight; partial: the fragment)
		if ($partial) {
			//Stage 10.3: priority-ordered dockFighters returns the actual
			//Fighter objects chosen (most-damaged first, back-of-array tiebreak).
			//Stage S (S-d): dockFighters excludes cut-off craft, so a mixed flight
			//only ever lands its tethered fighters; the cut-off remnant stays in space.
			$chosenFighters = self::dockFighters($flight, $count, $gamedata);

			//Stage 10.4: spawn a fragment FighterFlight holding the chosen
			//fighters' damage and crit state, link the stash entry to it via
			//dockedFlightId. Relaunch goes through the existing
			//resurrectDockedFlight path which brings the fragment back with
			//all its preserved state. Pre-10.4 partial docks dropped damage
			//state entirely on relaunch — fresh fighters spawned undamaged.
			$fragment = self::spawnFragmentFlight($flight, $chosenFighters, $carrier, $hangar, $gamedata);
			$dockedUnit = $fragment;   //the docked portion is the fragment (remnant $flight stays in space)
			if ($fragment) {
				$entry['dockedFlightId'] = $fragment->id;
				$entry['name']           = $fragment->name;     //"$sourceName - Detachment"
				//A fragment is born $removed at the dock turn — it never existed
				//on the board as its own flight. Mark it so onIndividualNotesLoaded
				//can restore $spawned == dockedTurn on reload (spawned isn't a
				//tac_ship column); the replay uses spawned==removedTurn to hide
				//the fragment on its dock turn instead of rendering a phantom
				//detachment alongside the still-full source flight.
				$entry['fragment'] = true;
			}
		} else {
			//Full dock: the source flight IS the docked unit. Stash entry
			//links to its existing ship row directly; resurrectDockedFlight
			//brings it back as-is with all damage/crits already on its
			//system rows.
			$entry['dockedFlightId'] = $flight->id;
			$flight->removed = true;
			$flight->removedTurn = $gamedata->turn;
			$dockedUnit = $flight;
		}

		//Stage S (S-c): integrated-fighter REABSORPTION — same as performWholeFlightDock
		//(this performLand path only runs for a jumping carrier's dock). Store a PRISTINE
		//ANONYMOUS held entry (no dockedFlightId) so relaunch fresh-spawns an undamaged
		//fighter, and retire the old removed flight row so it leaves no ghost. Operates on
		//$dockedUnit (the fragment on a partial dock) so a cut-off remnant left on the
		//source flight is NOT reabsorbed — it stays in space, still flying.
		if (!empty($hangar->isShadowHangar) && $flight->phpclass === 'ShadowMediumFighterFlight') {
			//Stage S (S-e): reabsorb diffuser energy before retiring the landed flight.
			//Gated on the flight actually being an integrated fighter (not just the bay being
			//a ShadowHangar) — a foreign flight that reached this bay isn't reabsorbed.
			self::applyDiffuserReabsorption($carrier, $dockedUnit, $gamedata);
			//DOCKED (cyan) not DROPOUT — reabsorbed, not combat-disengaged.
			if ($dockedUnit instanceof FighterFlight) self::dockAllFighters($dockedUnit, $gamedata);
			unset($entry['dockedFlightId'], $entry['boxesPerCraft']);
			$entry['phpclass']   = $flight->phpclass;
			$entry['name']       = 'Integrated Fighter';
			$entry['flightSize'] = $count;
			$entry['hangarType'] = $hangar->hangarType;
			//Stage S (S-d): reabsorbed craft are not a combat loss — decrement baseline.
			self::decrementLaunchedIntegratedBaseline($carrier, $flight->id, $count);
		}

		//Stage 16.5: landing on a DAMAGED catapult deals damage to the recovered
		//fighter equal to the catapult's destroyed-box count (NOT total accumulated
		//damage points). The craft still counts as recovered (the stash entry is
		//written normally below), but if the landing damage destroys it the entry
		//is flagged cannotLaunch — the wreck permanently occupies the catapult and
		//can never launch again. A catapult only ever full-docks a single fighter
		//(capacity 1, so $count == activeCount, never partial), so this targets
		//$flight — which IS the stored craft via dockedFlightId. The !$partial
		//guard keeps the damage off the wrong ship in the (rules-impossible)
		//multi-craft case, where the stored unit would be a fragment, not $flight.
		if (!empty($hangar->isCatapult) && !$partial) {
			$markedBoxes = max(0, (int)$hangar->maxhealth - (int)$hangar->getRemainingHealth());
			if ($markedBoxes > 0 && self::applyCatapultLandingDamage($flight, $markedBoxes, $gamedata)) {
				$entry['cannotLaunch'] = true;
			}
		}

		$hangar->hangarUsage[] = $entry;
		$hangar->landedThisTurn += $count;

		//Replay note tied to the receiving hangar.
		$note = new IndividualNote(
			-1,
			$gamedata->id,
			$gamedata->turn,
			$gamedata->phase,
			$carrier->id,
			$hangar->id,
			'hangarDockEvent',
			$partial ? 'Hangar partial dock' : 'Hangar received flight',
			$flight->id . ':' . $flight->phpclass . ':' . $count . ($partial ? ':partial' : '')
		);
		Manager::insertIndividualNote($note);

		self::applyHangarOperationsCrit($carrier, $gamedata);

		return $count;
	}

	/* Stage 16.5: deal $markedBoxes damage to every active fighter being recovered
	 * onto a damaged catapult. Damage is written with armour 0 — the destroyed-box
	 * metric is compared directly against the fighter's remaining health, per the
	 * confirmed rule ("remaining health <= marked boxes -> destroyed"). The
	 * DamageEntry is flagged updated (and destroyed, when fatal) so it persists via
	 * FireGamePhase::advance's submitDamages call and shows on the replay timeline,
	 * mirroring the Stage 10.4 persisted-damage pattern.
	 *
	 * A catapult holds exactly one fighter, so in practice this damages the single
	 * recovered craft; the loop is defensive against a >1 flight. Returns true when
	 * EVERY recovered craft is destroyed by the landing damage (caller flags the
	 * stash entry cannotLaunch so the wreck can never relaunch).
	 */
	private static function applyCatapultLandingDamage($flight, $markedBoxes, TacGamedata $gamedata): bool{
		if (!($flight instanceof FighterFlight) || $markedBoxes <= 0) return false;
		$damagedAny   = false;
		$allDestroyed = true;
		foreach ($flight->systems as $fighter) {
			if (!($fighter instanceof Fighter)) continue;
			if ($fighter->isDestroyed($gamedata->turn)) continue;   //already gone — not a recovered craft
			$remaining = (int)$fighter->getRemainingHealth();
			$destroyed = ($markedBoxes >= $remaining);
			$dmg = new DamageEntry(
				-1, $flight->id, -1, $gamedata->turn, $fighter->id,
				(int)$markedBoxes, 0, 0, -1, $destroyed, false, "", "CatapultLanding"
			);
			$dmg->updated = true;
			$fighter->damage[] = $dmg;
			$damagedAny = true;
			if (!$destroyed) $allDestroyed = false;
		}
		return $damagedAny && $allDestroyed;
	}

	/* Stage S (S-e): diffuser-energy reabsorption on an integrated-fighter landing.
	 * Second half of land-and-reabsorb (S-c did box-free + fighter-repair). B5W S5:
	 * "Any energy contained in [the landing fighter's] diffusers must be absorbed into
	 * a single diffuser of the carrier's choice, with any excess penetrating as damage
	 * to a random system, ignoring armor."
	 *
	 * $dockedUnit is the craft that actually landed (the whole FighterFlight on a full
	 * dock, the docked fragment on a partial) — the SAME object S-c retires via
	 * destroyAllFighters. Call this BEFORE that retire so the tendrils' stored energy
	 * is still readable. ShadowHangar-only; the caller gates on $primaryHangar->isShadowHangar.
	 *
	 *  1. Sum getUsedCapacity() across every DiffuserTendrilFtr on the landed craft.
	 *  2. "Carrier's choice" = AUTO most-free-capacity carrier EnergyDiffuser (user
	 *     2026-06-11). Fill its tendrils largest-first (codebase convention) via the
	 *     carrier-side DiffuserTendril::absorbDamage — a persisted DamageEntry, the same
	 *     mechanism a hit uses, so it shows on the diffuser and is replay-safe.
	 *  3. Excess (energy beyond the chosen diffuser's free tendril capacity) penetrates
	 *     as damage to ONE random targetable carrier system, IGNORING ARMOR (armour 0
	 *     DamageEntry, same as the catapult-landing / S-d structure entries). The roll
	 *     runs once here in the live Fire-Phase dock resolution and is baked into the
	 *     persisted DamageEntry (collected by getNewDamages → submitDamages); the dock
	 *     branch does NOT re-run on a replay scrub, so no separate roll-note is needed
	 *     (cf. the catapult-landing damage, which persists the same way).
	 */
	private static function applyDiffuserReabsorption(BaseShip $carrier, $dockedUnit, TacGamedata $gamedata): void{
		if (!($dockedUnit instanceof FighterFlight)) return;

		//1. Energy the landing craft brings into the carrier (B5W S5): BOTH "any damage
		//the fighter had when it landed" (the Fighter's accumulated damage points) AND
		//"any energy contained in its diffusers" (its tendrils' stored capacity). They're
		//distinct, additive sources — the fighter's own armour/structure damage lives in
		//its DamageEntry stack (getTotalDamage), the diffuser charge lives in the
		//DiffuserTendrilFtr `absorb` notes (getUsedCapacity) — so no double-count.
		$incoming = 0;
		foreach ($dockedUnit->systems as $fighter){
			if (!($fighter instanceof Fighter)) continue;
			if ($fighter->isDestroyed($gamedata->turn)) continue;   //destroyed craft don't reabsorb (it never docked)
			$incoming += (int)$fighter->getTotalDamage();           //damage the fighter had when it landed
			foreach ($fighter->systems as $sub){
				if ($sub instanceof DiffuserTendrilFtr){
					$incoming += (int)$sub->getUsedCapacity();       //energy stored in its diffuser
				}
			}
		}
		if ($incoming <= 0) return;   //undamaged + empty diffuser — common case, bail cheap

		//2. "Absorbed into a SINGLE diffuser of the carrier's choice" — read as a SINGLE
		//TENDRIL (the diffuser's absorbing segment), user 2026-06-11: pick the carrier's
		//single most-free live tendril across all its EnergyDiffusers (the "carrier's
		//choice" = the biggest available sink) and fill ONLY that one. The rest penetrates
		//— overflow is NOT spread across the diffuser's other tendrils (that's what made
		//46 vanish into two tendrils with no hull damage in the first cut). Mirrors the
		//in-combat doProtect, which also commits a hit to ONE tendril, not the whole bank.
		$bestTendril = null;
		$bestFree    = 0;
		foreach ($carrier->systems as $sys){
			if (!($sys instanceof EnergyDiffuser)) continue;
			if ($sys->isDestroyed()) continue;
			foreach ($sys->tendrils as $tendril){
				if ($tendril->isDestroyed()) continue;
				$free = (int)$tendril->getRemainingCapacity();
				if ($free > $bestFree){ $bestFree = $free; $bestTendril = $tendril; }
			}
		}

		$remaining = $incoming;
		if ($bestTendril !== null && $bestFree > 0){
			$put = min($remaining, $bestFree);
			$bestTendril->absorbDamage($carrier, $gamedata, $put);   //+DamageEntry, persisted
			$remaining -= $put;
		}

		//3. Excess (beyond that one tendril) penetrates to ONE random carrier system,
		//ignoring armor. Pick the target via the carrier's OWN getHitSystem so a Shadow
		//hull resolves it through its hitChart — every Shadow system is isTargetable=false
		//("cannot be targeted by called shots"), so a plain isTargetable filter yields an
		//EMPTY list and the penetration silently vanished (game 4167: 30 absorbed, 12 lost).
		//Reuse the established self-ram convention (cf. ShipSystem WreakHavoc / baseSystems
		//ramming): shooter = target = the carrier itself, weapon = its RammingAttack (every
		//ship has one), section 0 (Primary). Unlike the marine reroll we do NOT exclude
		//Structure — a Structure hit is a legitimate armour-ignoring random-system outcome.
		if ($remaining <= 0) return;

		$rammingSystem = $carrier->getSystemByName("RammingAttack");
		if (!$rammingSystem) return;   //no weapon to model the hit — vent harmlessly
		$fireOrder = new FireOrder(
			-1, "normal", $carrier->id, $carrier->id,
			$rammingSystem->id, -1, $gamedata->turn, 1,
			100, 100, 1, 1, 0,
			0, 0, "ShadowReabsorb", 10000
		);
		$target = $carrier->getHitSystem($carrier, $fireOrder, $rammingSystem, $gamedata, 0);
		if (!$target) return;

		//Clamp to the target's remaining health and flag destroyed when the overflow
		//meets/exceeds it — the same single-system, no-cascade convention applyMarineDamage
		//uses for internal effects (we don't spill leftover overkill into other systems).
		$maxDamage     = (int)$target->getRemainingHealth();
		$damageCaused  = min((int)$remaining, $maxDamage);
		$systemDestroyed = ((int)$remaining >= $maxDamage);
		$entry = new DamageEntry(
			-1, $carrier->id, -1, $gamedata->turn, $target->id,
			$damageCaused, 0, 0, -1, $systemDestroyed, false, "Diffuser overflow", "ShadowReabsorb"
		);
		$entry->updated      = true;
		$entry->shooterid    = $carrier->id;
		$entry->weaponid     = $rammingSystem->id;
		$target->damage[]    = $entry;
	}

	/* === Stage 7: deployment-phase dock ================================== */

	/* Resolve queued deployment-phase dock orders for a hangar.
	 *
	 * Unlike Fire-Phase docks (resolved at end-of-turn via criticalPhaseEffects),
	 * deploy-start docks are resolved immediately during DeploymentGamePhase::process
	 * — generateIndividualNotes invokes this so the resulting $hangarUsage
	 * mutation is included in the same hangarUsage snapshot the loop is about
	 * to write. The flight ship row is committed in the same request, so by
	 * the next request load the docked flight will be hidden via the existing
	 * dockedFlightId → $removed restoration in Hangar::onIndividualNotesLoaded.
	 *
	 * Failed entries are silently dropped with a hangarDeployStartEvent fail note.
	 */
	/* Stage 21 (no-split): coalesce a flight's per-bay deploy-dock orders — which
	 * may be spread across several POST-side hangars — into ONE occupancy entry,
	 * built from the CLIENT's per-bay counts (the client distributed them against
	 * true capacity; the POST-side sibling hangars have empty hangarUsage, so the
	 * server must NOT re-distribute or recompute free boxes here).
	 *
	 * $hangar is the POST-side hangar currently in generateIndividualNotes (its
	 * usage is already DB-seeded by the caller). $dbCarrier is the DB-loaded ship
	 * (true sibling usage) — used only to seed a sibling primary bay if the
	 * occupancy's primary turns out to be a different bay than $hangar.
	 *
	 * Gathers orders for each flight from $hangar AND its POST-side siblings,
	 * consuming them so the sibling passes no-op.
	 */
	public static function processDeployStartTransfer(ShipSystem $hangar, ?BaseShip $carrier, TacGamedata $gamedata, $dbCarrier = null): void{
		if (empty($hangar->pendingDeployStartTransfer)) {
			$hangar->pendingDeployStartTransfer = null;
			return;
		}

		//Process ONLY the flights THIS bay ($hangar) ordered — its entry is written
		//here, on the bay whose generateIndividualNotes snapshot is still pending,
		//so it reliably persists. For each such flight, gather its per-bay counts
		//across ALL POST-side bays (the client may have spread it across siblings)
		//and consume those sibling orders so they don't double-dock.
		$myFlightIds = array();
		foreach ($hangar->pendingDeployStartTransfer as $order){
			$fid = isset($order['flightId']) ? (int)$order['flightId'] : 0;
			if ($fid > 0) $myFlightIds[$fid] = true;
		}

		$postHangars = self::collectHangars($carrier);
		foreach (array_keys($myFlightIds) as $flightId){
			//Gather this flight's bay orders across all POST-side bays, in bay order,
			//and remove them from each bay's pending list.
			$bayOrders = array();   //[ {hangar, count}, … ]
			foreach ($postHangars as $h){
				if (!is_array($h->pendingDeployStartTransfer)) continue;
				$kept = array();
				foreach ($h->pendingDeployStartTransfer as $order){
					$fid = isset($order['flightId']) ? (int)$order['flightId'] : 0;
					if ($fid === (int)$flightId){
						$cnt = (isset($order['count']) && (int)$order['count'] > 0) ? (int)$order['count'] : null;
						$bayOrders[] = array('hangar' => $h, 'count' => $cnt);
					} else {
						$kept[] = $order;
					}
				}
				$h->pendingDeployStartTransfer = empty($kept) ? null : $kept;
			}
			if (empty($bayOrders)) continue;

			$flight = $gamedata->getShipById((int)$flightId);
			$reason = null;
			if (!$flight || !self::validateDeployBayOrders($carrier, $dbCarrier, $flight, $bayOrders, $gamedata, $reason)){
				$failNote = new IndividualNote(
					-1, $gamedata->id, $gamedata->turn, $gamedata->phase,
					$carrier->id, $hangar->id,
					'hangarDeployStartEvent', 'Hangar deploy-start dock failed',
					'fail:' . $flightId . ':' . ($reason ?? 'unknown')
				);
				Manager::insertIndividualNote($failNote);
				continue;
			}
			//Primary = $hangar (the in-flight bay). Ensure $hangar is in the
			//occupancy list (it ordered this flight, so it is).
			self::performDeployStartDockFromOrders($hangar, $carrier, $flight, $bayOrders, $gamedata, $dbCarrier);
		}

		//Any orders left on THIS bay (none, normally) are cleared.
		$hangar->pendingDeployStartTransfer = null;
	}

	/* Build ONE occupancy deploy-dock entry, server-authoritatively. The client's
	 * per-bay order list is only a PREFERENCE for fill order — the server re-homes
	 * the whole flight across bays using TRUE (DB-side) free boxes, clamping each
	 * bay to what it can actually hold and topping up from any other eligible bay.
	 * This is robust against a stale/over-optimistic client distribution (e.g. one
	 * that offered a bay already full of auto-filled shuttles). The entry is
	 * written to the in-flight $preferredPrimary (snapshot still pending) so it
	 * persists. Returns the number docked (0 on total failure). */
	public static function performDeployStartDockFromOrders($preferredPrimary, $carrier, $flight, $bayOrders, TacGamedata $gamedata, $dbCarrier = null){
		if ($flight->removed) return 0;
		$activeCount = $flight->countActiveCraft($gamedata->turn);
		if ($activeCount <= 0) return 0;

		//Per-craft box cost: <1 for ultralights (Zorth, 0.5), >1 for superheavy
		//(Vorlon, 2). Do NOT clamp to a minimum of 1 — that would silently re-price
		//ultralights at a full box each and defeat the 2-per-box packing on the
		//deploy path. Only guard against a non-positive lookup.
		$bpc = self::boxesPerCraftForClass($flight->phpclass);
		if ($bpc <= 0) $bpc = 1;
		$category = self::trueSizeOf($flight);

		//Stage S: an integrated-fighter bay (ShadowHangar keeps $name='hangar', so it
		//passes hangarAcceptsCategory like any medium bay) accepts ONLY its own
		//integrated fighters — a foreign flight deploy-docked there could never launch
		//(canLaunch blocks integrated bays; they launch only via the Fighter Bomb).
		//Mirrors the buildDockBays gate on the firing-phase dock path.
		$flightIsIntegrated = ($flight->phpclass === 'ShadowMediumFighterFlight');

		//hangarAcceptsCategory reads the carrier's $fighters declaration to decide
		//whether a universal ('fighters'/'normal') bay accepts a category it can't
		//infer from hangarType alone (Breaching Pods, Assault Shuttles, custom). But
		//$carrier here is the POST-side ship rebuilt by getShipsFromJSON, which never
		//runs Enhancements::setEnhancements — so a HANG_BP carrier's $fighters never
		//gains its "Breaching Pods" slot and the bay wrongly rejects the pod ("carrier
		//full"). $dbCarrier IS the gamedata-loaded ship (onConstructed → setEnhancements
		//ran), so its $fighters reflects the enhancement. Use it for the capability
		//check; fall back to $carrier when no DB ship was passed. (Ships that DECLARE
		//the category natively in their constructor — e.g. Omega's "normal" fighters —
		//already pass on $carrier, which is why only HANG_BP/HANG_AS carriers broke.)
		$capabilityCarrier = $dbCarrier ?: $carrier;

		//Fill order: the client's chosen bays first (dedup), then any other
		//eligible bay on the carrier. Free boxes are read from the DB-side bay
		//PLUS this-pass POST-side commits (entries the coalescer already appended).
		$seen = array();
		$ordered = array();
		foreach ($bayOrders as $bo){
			$h = $bo['hangar'];
			$k = spl_object_hash($h);
			if (isset($seen[$k])) continue;
			$seen[$k] = true; $ordered[] = $h;
		}
		//Top-up tail: bays that SPECIFICALLY reserve this flight's class first, so a
		//Reska fills the Suom's Reska-only bay before spilling into the universal
		//primary (keeping the primary free for the medium Koist). Player-chosen bays
		//(above) keep their order.
		$tail = array();
		foreach (self::collectHangars($carrier) as $h){
			$k = spl_object_hash($h);
			if (isset($seen[$k])) continue;
			//Catapults join the candidate list too (2026-07-12): they're the ONLY
			//valid home for a superheavy deploy-dock, and hangarAcceptsCategory in
			//the placement loop keeps every other category out of them.
			$seen[$k] = true; $tail[] = $h;
		}
		foreach (self::sortBaysReservedFirst($tail, $flight) as $h){
			$ordered[] = $h;
		}

		//Occupancy is tracked in WHOLE boxes per bay (every consumer reads
		//occ['boxes'] as an int). For ultralights we therefore reserve craft in
		//bay-sized whole boxes: $remaining counts craft, and each bay takes
		//min(craft-that-fit, remaining) where craft-that-fit = floor(freeBoxes / bpc).
		//A bay's stored boxes is the whole-box ceiling of the craft it actually holds
		//(ceil(craftHere * bpc)) — so a half-box from an odd ultralight count rounds
		//up to a reserved whole box (the "round up for safety" rule).
		$occupancy = array();
		$remaining = $activeCount;   //craft still to place
		foreach ($ordered as $h){
			if ($remaining <= 0) break;
			//Stage 16 (2026-07-12): a catapult IS a valid deploy-dock target for its
			//'superheavy' category — it holds ONE craft, counts craft 1:1 (exempt
			//from the box multiplier) and operates regardless of its own damage,
			//mirroring eligibleHangarsForLanding. hangarAcceptsCategory keeps every
			//other category out (a catapult's hangarType is fixed at 'superheavy').
			$isCat = !empty($h->isCatapult);
			if (!$isCat && $h->isDestroyed()) continue;
			if (!empty($h->isShadowHangar) && !$flightIsIntegrated) continue;   //integrated-only bay (see above)
			if (!self::hangarAcceptsCategory($h, $category, $capabilityCarrier)) continue;
			if (!self::hangarAcceptsFighterClass($h, $flight)) continue;   //per-bay class allow-list

			//TRUE free boxes for this bay = effective capacity − max(DB usage,
			//POST-side this-pass usage). The POST-side bay accumulates entries the
			//coalescer appends this pass; the DB-side bay has pre-existing usage
			//(auto-shuttles, prior docks). Take the larger so neither is missed.
			$cap = self::effectiveCapacity($h);
			$dbUsed = 0;
			if ($dbCarrier && is_array($dbCarrier->systems)){
				foreach ($dbCarrier->systems as $dbSys){
					if (!($dbSys instanceof Hangar) || (int)$dbSys->id !== (int)$h->id) continue;
					$dbUsed = self::usageCountFor($dbSys, $dbCarrier);
					break;
				}
			}
			$postUsed = 0;
			if (is_array($h->hangarUsage)){
				//Catapults count stored craft 1:1 (mirrors usageCountFor's catapult
				//branch); ordinary bays charge the per-craft box cost.
				foreach ($h->hangarUsage as $e){ $postUsed += $isCat ? (int)($e['flightSize'] ?? 1) : self::boxesForEntry($e); }
			}
			//Free WHOLE boxes in this bay = capacity − existing usage rounded UP (a
			//partly-filled box can't be shared with this flight on the deploy path).
			$free = max(0, $cap - (int)ceil(max($dbUsed, $postUsed)));
			if ($free <= 0) continue;
			//Craft that fit in those whole boxes, then the whole boxes they actually
			//reserve (ceil so an odd ultralight count rounds its half-box up).
			//Catapult: craft 1:1, exempt from the box multiplier — otherwise a
			//unitSize<1 superheavy (2 boxes/craft) could never fit its single slot.
			$craftFit = $isCat ? $free : (int)floor($free / $bpc);
			$craftHere = min($remaining, $craftFit);
			if ($craftHere <= 0) continue;
			$boxesHere = $isCat ? $craftHere : (int)ceil($craftHere * $bpc);
			$occupancy[] = array('systemId' => (int)$h->id, 'boxes' => $boxesHere);
			$remaining -= $craftHere;
		}

		if ($remaining > 0 || empty($occupancy)){
			//Carrier truly can't hold the whole flight — fail cleanly, leave it on
			//the map (don't mark removed).
			$note = new IndividualNote(
				-1, $gamedata->id, $gamedata->turn, $gamedata->phase,
				$carrier->id, $preferredPrimary->id,
				'hangarDeployStartEvent', 'Hangar deploy-start dock failed',
				'fail:' . $flight->id . ':carrier full'
			);
			Manager::insertIndividualNote($note);
			return 0;
		}

		$totalCraft = $activeCount;

		//Entry host = the in-flight $preferredPrimary ($hangar), whose snapshot is
		//still pending this request so the entry reliably persists. The host need
		//NOT be one of the occupancy bays: usageCountFor counts an occupancy
		//entry's boxes only on the bays named in its occupancy list (via
		//entryBoxesOnHangar / foreignOccupancyBoxesOn), so hosting the metadata
		//record on a bay that contributes 0 boxes is correct (it adds 0 to that
		//bay's own usage). This avoids ever writing to a bay whose snapshot may
		//have already run.
		$entryHost = $preferredPrimary;

		//Seed the entry host's POST-side usage from DB so its existing entries
		//(auto-shuttles, prior docks) survive its snapshot write.
		if ($dbCarrier && is_array($dbCarrier->systems) && empty($entryHost->hangarUsage)){
			foreach ($dbCarrier->systems as $dbSys){
				if (!($dbSys instanceof Hangar) || (int)$dbSys->id !== (int)$entryHost->id) continue;
				if (is_array($dbSys->hangarUsage)) $entryHost->hangarUsage = $dbSys->hangarUsage;
				break;
			}
		}

		$entry = array(
			'phpclass'       => $flight->phpclass,
			'name'           => $flight->name,
			'flightSize'     => $totalCraft,
			'hangarType'     => $category,
			'dockedTurn'     => $gamedata->turn,
			'dockedFlightId' => $flight->id,
		);
		if (!empty($flight->customFtrName)) $entry['customFtrName'] = $flight->customFtrName;
		if ($bpc != 1) $entry['boxesPerCraft'] = $bpc;   //stamp fractional (0.5) and >1 alike; 1 stays lean
		//A regen flight always records occupancy (mirrors performWholeFlightDock) so
		//its reserved boxes are explicit even single-bay; a deploy-docked fresh flight
		//is at full roster, so $activeCount already equals the reservation.
		//The lean no-occupancy shape is ONLY valid when the single occupancy bay IS
		//the entry host — every reader charges a no-occupancy entry's boxes to the
		//bay holding it. When the re-home placed the flight on a DIFFERENT single bay
		//than the client's preferred host (ordered bay full/ineligible), the list
		//must be stamped or the host bay mis-reports the boxes (2026-07-12 fix).
		$singleOnHost = (count($occupancy) === 1 && (int)$occupancy[0]['systemId'] === (int)$preferredPrimary->id);
		if (!$singleOnHost || self::isDockRegenFlight($flight)) $entry['occupancy'] = $occupancy;
		//Regen dwell clock — only when the flight actually has damage/losses to
		//regenerate. A deployment-phase dock is virtually always PRISTINE; stamping
		//it anyway made the hangar tooltip read "Regenerating — complete end of
		//turn N" for the whole dwell with nothing to heal (2026-07-12 fix).
		$regenAfter = (int)($flight->dockRegeneration ?? 0);
		if ($regenAfter > 0 && self::flightNeedsRegeneration($flight)) $entry['regenTurn'] = $gamedata->turn + $regenAfter;

		$flight->removed = true;
		$flight->removedTurn = $gamedata->turn;

		if (!is_array($entryHost->hangarUsage)) $entryHost->hangarUsage = array();
		$entryHost->hangarUsage[] = $entry;

		$note = new IndividualNote(
			-1, $gamedata->id, $gamedata->turn, $gamedata->phase,
			$carrier->id, $entryHost->id,
			'hangarDeployStartEvent', 'Hangar received flight (deployment)',
			$flight->id . ':' . $flight->phpclass . ':' . $totalCraft
		);
		Manager::insertIndividualNote($note);
		return $totalCraft;
	}

	/* Returns true if $flight can be docked into $hangar on $carrier during
	 * Deployment Phase. Lighter rules than canShipReceive (no same-hex/heading
	 * check — flight isn't placed yet, carrier may or may not be):
	 *   - Both ships belong to the same player slot
	 *   - Flight is a FighterFlight that isn't already removed/destroyed
	 *   - Flight AND carrier are both deploying THIS turn — a reinforcement
	 *     flight cannot dock into a previously-deployed carrier
	 *   - Carrier hangar isn't destroyed and has compatible free boxes for the
	 *     flight's full size
	 */
	/* Stage 21: validate a coalesced multi-bay deploy-dock against the client's
	 * per-bay distribution. The per-flight gates (slot / owner / both-deploying-
	 * this-turn / category fit / customFighter cap) are checked once; each bay's
	 * slice is checked against THAT bay's TRUE (DB-side) free boxes — the POST-
	 * side carrier's sibling bays have empty hangarUsage so we must read capacity
	 * from $dbCarrier. Returns false + sets $reason on the first failing gate.
	 *
	 * Boxes already committed to OTHER flights earlier in THIS deploy pass are
	 * tracked via the POST-side bays' hangarUsage (which the coalescer appends
	 * to as it docks), so two big flights deploying into the same bays this pass
	 * don't both think the bay is empty. */
	public static function validateDeployBayOrders($carrier, $dbCarrier, $flight, $bayOrders, TacGamedata $gamedata, &$reason = null): bool{
		if (!($flight instanceof FighterFlight)) { $reason = 'not a flight'; return false; }
		if ($flight->removed || $flight->isDestroyed()) { $reason = 'flight already removed'; return false; }
		if ($carrier->isDestroyed() || $carrier->removed) { $reason = 'carrier not in play'; return false; }
		if ((int)$flight->slot   !== (int)$carrier->slot)   { $reason = 'slot mismatch';  return false; }
		if ((int)$flight->userid !== (int)$carrier->userid) { $reason = 'owner mismatch'; return false; }
		/* PLACEMENT turn, not arrival turn: a late slot picks its entry hexes (and queues its
		   deploy-start docks) the turn BEFORE it arrives - see BaseShip::getTurnPlaced.

		   ⚠️ REINFORCEMENTS_PLAN.md STAGE 7 - THE CARRIER MUST BE THE DB-SIDE ONE. $carrier is the
		   POST-side object and a POST-side ship carries neither $reinforcement nor $arrivalTurn
		   (Manager::getShipsFromJSON writes $reinforcementClaim instead - plan trap 3), so a
		   reinforcement carrier answers with its SLOT's placement turn here: 1, on a turn it is
		   arriving on by jump point. Every deploy-start dock on an arriving carrier would be
		   refused with 'carrier not placing this turn', silently, and its fighters would appear at
		   their off-board 'start' markers. $flight is already resolved (the caller looks it up
		   through getShipById), which is why only the carrier needs this. */
		$turnShip = ($dbCarrier !== null) ? $dbCarrier : $carrier;

		if ($flight->getTurnPlaced($gamedata) != $gamedata->turn) { $reason = 'flight not placing this turn'; return false; }
		if ($turnShip->getTurnPlaced($gamedata) != $gamedata->turn) { $reason = 'carrier not placing this turn'; return false; }
		/* ...and they must ARRIVE together, which the two placement tests above do NOT imply.
		   Turn-1 and turn-2 units are both PLACED on turn 1, so without this a turn-1 fighter
		   could be docked into a turn-2 carrier (and vice versa) - it would have to be aboard a
		   ship that does not exist yet. The old code tested getTurnDeployed on both sides and got
		   this for free. Same-slot is not a substitute: a base/OSAT arrives on turn 1 even in a
		   late slot, so one slot can hold two arrival turns. */
		if ($flight->getTurnDeployed($gamedata) != $turnShip->getTurnDeployed($gamedata)) { $reason = 'flight and carrier arrive on different turns'; return false; }

		$activeCount = $flight->countActiveCraft($gamedata->turn);
		if ($activeCount <= 0) { $reason = 'flight has no craft'; return false; }

		//customFighter cap (shared across bays) against the whole-flight count.
		$customName = isset($flight->customFtrName) ? (string)$flight->customFtrName : '';
		if ($customName !== ''){
			$remaining = self::customFighterRemaining($carrier, $customName);
			if ($remaining < $activeCount) { $reason = 'customFighter cap exceeded'; return false; }
		}

		//Custom combat category cap (e.g. Hunter-Killers), shared across bays,
		//against the whole-flight count — the Prophet's 37-box bay pools HK with
		//light fighters but holds no more HKs than $ship->fighters declares.
		$catRemaining = self::categoryCapRemaining($carrier, self::trueSizeOf($flight));
		if ($catRemaining < $activeCount) { $reason = 'fighter category cap exceeded'; return false; }

		//Per-BAY capacity is NOT checked here — performDeployStartDockFromOrders is
		//server-authoritative: it re-homes the whole flight across bays using TRUE
		//(DB-side) free boxes, drops full/incompatible bays, tops up elsewhere, and
		//fail-notes only if the carrier genuinely can't hold the flight. This keeps
		//the validation robust against a stale/over-optimistic client distribution.
		return true;
	}

	/* (Tier-1/3 cleanup 2026-07-12: the old per-bay canDeployStartDock — the
	 * legacy single-bay deploy-dock validator — was removed as dead code; no
	 * callers remained. Deploy-dock validation is validateDeployBayOrders above
	 * + the server-authoritative re-home in performDeployStartDockFromOrders.) */

	/* (Stage 21: the old per-bay performDeployStartDock — which re-distributed
	 * boxes server-side and, pre-21.1, split into fragments — was replaced by the
	 * coalescing processDeployStartTransfer → performDeployStartDockFromOrders
	 * pair, which builds ONE occupancy entry from the client's per-bay counts.
	 * Server-side re-distribution was wrong on the POST-side because sibling bays
	 * have empty hangarUsage there, so it couldn't see their true occupancy.) */

	/* Collect flight IDs queued for deployment-phase dock across every hangar
	 * on every ship in $ships. Used by DeploymentGamePhase::validateDeployment
	 * to exempt docked flights from the "must have a deploy MovementOrder"
	 * check — they don't get placed on the board.
	 */
	public static function collectQueuedDeployStartFlightIds(array $ships): array{
		$ids = array();
		foreach ($ships as $ship) {
			if (!isset($ship->systems) || !is_array($ship->systems)) continue;
			foreach ($ship->systems as $sys) {
				if (!($sys instanceof Hangar)) continue;
				if (!empty($sys->pendingDeployStartTransfer)) {
					foreach ($sys->pendingDeployStartTransfer as $entry) {
						if (isset($entry['flightId'])) $ids[(int)$entry['flightId']] = true;
					}
				}
				//LCV Rails: a deploy-docked LCV likewise has no board position, so
				//its ship id must be exempted from the deployment movement check.
				if (!empty($sys->isLCVRail) && !empty($sys->pendingLcvDeployStartTransfer)) {
					foreach ($sys->pendingLcvDeployStartTransfer as $entry) {
						if (isset($entry['shipId'])) $ids[(int)$entry['shipId']] = true;
					}
				}
				//Docking Bay (WALKERS_OF_SIGMA_PLAN.md 3.14): so does a ship starting aboard one.
				if (!empty($sys->isDockingBay)) {
					foreach ($sys->getQueuedDeployDockShipIds() as $shipId) $ids[(int)$shipId] = true;
				}
			}
		}
		return $ids;
	}

	/* Apply $critClass critical to $count active Fighter subsystems of
	 * $flight. The crit is flagged updated so it persists via
	 * getUpdatedCriticals/submitCriticals at the end of FireGamePhase.
	 * Shared between the dock / launch-split / hangar-loss paths; the thin
	 * wrappers below pick the right crit class.
	 *
	 * Stage 10.3 priority order:
	 *   1. Most damage first (getTotalDamage DESC) — players save hurt
	 *      craft preferentially when partial-docking. The same priority is
	 *      applied to the hangar-damage disengage path so worst-off craft
	 *      die first (which matches the "they were already battered"
	 *      reading of stash eviction; if the rules-lawyer view is "random
	 *      losses," swap to shuffle here without touching callers).
	 *   2. Back-of-array tiebreak (highest array index first) so the
	 *      visual front of the flight stays intact for continuing combat
	 *      operations when only some craft can dock.
	 *
	 * Returns the list of chosen Fighter objects (ordered by application).
	 * Stage 10.4 uses the returned list to copy the same fighters' damage
	 * and crit history onto a freshly-spawned fragment FighterFlight so
	 * partial-dock damage persists through the dock/relaunch cycle.
	 */
	private static function applyFighterStateCritical($flight, $count, $critClass, TacGamedata $gamedata, bool $excludeCutOff = false): array{
		if ($count <= 0) return array();

		$candidates = array();
		foreach ($flight->systems as $idx => $fighter) {
			if (!($fighter instanceof Fighter)) continue;
			if ($fighter->isDestroyed($gamedata->turn)) continue;   //already disengaged/docked/destroyed
			//Stage S (S-d): a cut-off integrated fighter can never land/reabsorb, so it is
			//NOT a docking candidate (callers that dock pass $excludeCutOff=true). Combat
			//disengagement does NOT exclude it — a cut-off craft can still drop out / die.
			if ($excludeCutOff && self::isFighterCutOff($fighter)) continue;
			$candidates[] = array(
				'fighter' => $fighter,
				'idx'     => $idx,
				'damage'  => (int)$fighter->getTotalDamage(),
			);
		}

		usort($candidates, function($a, $b){
			if ($a['damage'] !== $b['damage']) return $b['damage'] - $a['damage'];   //damage DESC
			return $b['idx'] - $a['idx'];                                            //index DESC
		});

		$chosen = array();
		foreach ($candidates as $c) {
			if (count($chosen) >= $count) break;
			$fighter = $c['fighter'];
			$crit = new $critClass(-1, $flight->id, $fighter->id, $critClass, $gamedata->turn);
			$crit->updated = true;
			$fighter->criticals[] = $crit;
			$chosen[] = $fighter;
		}
		return $chosen;
	}

	/* Dock $count active fighters in $flight (intentionally entering a
	 * hangar — partial-dock keeps the rest in space; partial-launch leaves
	 * these behind as the dock-side stash). Renders as cyan "DOCKED" in
	 * the flight window and is distinguishable from combat disengagement
	 * in the replay audit trail.
	 *
	 * Returns the list of chosen Fighter objects (Stage 10.3 priority order).
	 */
	private static function dockFighters($flight, $count, TacGamedata $gamedata): array{
		return self::applyFighterStateCritical($flight, $count, 'DockedFighter', $gamedata, /*excludeCutOff*/ true);
	}

	/* Disengage $count active fighters in $flight (combat disengagement,
	 * or — currently — fighters killed by hangar damage when the carrier
	 * is hit). Renders as green "DISENGAGED" in the flight window. Hangar-
	 * damage callers may eventually want real destruction instead, but
	 * disengagement preserves the existing replay shape.
	 *
	 * Returns the list of chosen Fighter objects (Stage 10.3 priority order).
	 */
	private static function disengageFighters($flight, $count, TacGamedata $gamedata): array{
		return self::applyFighterStateCritical($flight, $count, 'DisengagedFighter', $gamedata);
	}

	/* === Stage 10.4: partial-dock damage preservation =================== */

	/* Spawn a fragment FighterFlight at partial-dock time so the docked
	 * fighters' damage and crit history can be preserved across the dock /
	 * relaunch cycle via the existing dockedFlightId resurrect mechanism.
	 *
	 * Before Stage 10.4, partial-dock stash entries had no dockedFlightId so
	 * relaunch fell through to the new-spawn path, producing a fresh flight
	 * with no damage history — a 3-of-6 partial dock of a battered Sentinel
	 * flight relaunched as pristine Sentinels. With this helper, partial-dock
	 * stash entries link to a fragment that holds the chosen fighters'
	 * state, and resurrectDockedFlight treats them identically to full-dock
	 * stash entries.
	 *
	 * The fragment is born $removed=true at the dock turn so it never appears
	 * on the board between spawn and relaunch (or game end). resurrectDockedFlight
	 * clears $removed and inserts a fresh deploy MovementOrder when the
	 * player relaunches at the matching exact size.
	 */
	private static function spawnFragmentFlight($sourceFlight, $chosenFighters, BaseShip $carrier, $hangar, TacGamedata $gamedata){
		$phpclass = $sourceFlight->phpclass;
		$count = count($chosenFighters);
		if ($count <= 0 || !is_string($phpclass) || $phpclass === '') return null;
		if (!class_exists($phpclass)) return null;

		//Dedup the suffix so chained partial-extracts (Stage 10.5) don't end
		//up as "Sentinel-1 - Detachment - Detachment". Single suffix is enough
		//to tell the player a fragment is a partial; further splits inherit
		//the same name.
		$fragmentName = $sourceFlight->name;
		if (strpos($fragmentName, ' - Split') === false) {
			$fragmentName .= ' - Split';
		}
		$fragment = new $phpclass($gamedata->id, $sourceFlight->userid, $fragmentName, $sourceFlight->slot);
		$fragment->team = $sourceFlight->team;

		//Constructor populates the default flightSize (typically 1). Bump to
		//$count and re-populate so the fragment has exactly the right number
		//of Fighter subsystems. Mirrors performLaunch's new-spawn pattern.
		if ($count > $fragment->flightSize) {
			$fragment->flightSize = $count;
			if (method_exists($fragment, 'populate')) {
				$fragment->populate();
			}
		}

		//Persist ship row and capture the new id.
		$shipid = Manager::insertSingleShip($gamedata, $fragment, $sourceFlight->userid);
		$fragment->id = $shipid;
		$fragment->spawned = $gamedata->turn;

		//Persist flight size so getFlightSize() repopulates correctly on reload.
		Manager::insertSingleFlightSize($gamedata->id, $shipid, $fragment->flightSize);

		//Insert a deploy MovementOrder at the carrier's current hex so any
		//consumer that reads the fragment's position between dock and
		//relaunch (replay scrub, getTurnDeployed checks) gets a sensible
		//answer. The fragment is $removed so it never renders on the board;
		//the movement entry is purely for ship-state consistency.
		$lastMove = $carrier->getLastMovement();
		if ($lastMove) {
			$deployMove = new MovementOrder(
				null, "deploy", $lastMove->position, 0, 0,
				(int)$lastMove->speed, (int)$lastMove->heading, (int)$lastMove->facing,
				false, $gamedata->turn, 0, 0
			);
			Manager::insertSingleMovement($gamedata->id, $shipid, $deployMove);
		}

		//Initialize per-system data so weapons aren't uncharged on relaunch
		//(mirrors performLaunch's new-spawn path). The damage state will be
		//layered on by copyFighterStateToTarget below; setInitialSystemData
		//doesn't write damage records.
		SystemData::initSystemData($gamedata->turn, $gamedata->id);
		foreach ($fragment->systems as $craft) {
			$craft->setInitialSystemData($fragment);
			if (!isset($craft->systems) || !is_array($craft->systems)) continue;
			foreach ($craft->systems as $sys) {
				$sys->setInitialSystemData($fragment);
				if ($sys instanceof Weapon) {
					$load = $sys->getStartLoading();
					if ($load) {
						$load->loading = $sys->loadingtime;
						SystemData::addDataForSystem($sys->id, 0, $shipid, $load->toJSON());
					}
				}
			}
		}
		Manager::insertSystemData(SystemData::getAndPurgeAllSystemData());

		//Stage 15: carry the source flight's AMMO_F* enhancements onto the
		//fragment so its magazines have modes registered + base load applied
		//on next-turn relaunch. copyFighterStateToTarget below writes
		//per-magazine balancing notes for the actual current state.
		self::copyFlightAmmoEnhancements($sourceFlight, $fragment, $gamedata);
		//A fighter officer among the chosen goes with his fighter, which is put first so it becomes
		//the fragment's first craft - his post there (OFFICERS_PLAN.md Stage 4, Officers::followFighter).
		Officers::followFighter($sourceFlight, $fragment, $chosenFighters, $gamedata);

		//Copy damage and crits from each chosen source fighter onto the
		//corresponding fragment fighter. Pairing is BY ORDER: chosenFighters[i]
		//→ fragmentFighters[i]. Both flights are constructed from the same
		//phpclass so the structures are identical (same fighter count, same
		//subsystem layout per fighter, same id-by-index assignment within
		//FighterFlight->systems). System ids within a Fighter are not
		//set explicitly — Fighter-level damage is what matters for dropout
		//rolls and for the player's "this fighter is hurt" view, and that's
		//all we preserve.
		$fragmentFighters = array();
		foreach ($fragment->systems as $f) {
			if ($f instanceof Fighter) $fragmentFighters[] = $f;
		}
		$copies = min(count($chosenFighters), count($fragmentFighters));
		for ($i = 0; $i < $copies; $i++) {
			self::copyFighterStateToTarget($chosenFighters[$i], $fragmentFighters[$i], $fragment, $gamedata);
		}

		//Mark removed so the fragment is hidden from board / target lists.
		//The dockedFlightId stash entry's resurrectDockedFlight clears these
		//flags on relaunch. Hangar::onIndividualNotesLoaded also re-applies
		//$removed at load time by walking hangarUsage entries with
		//dockedFlightId, so the state survives reload between dock and
		//relaunch.
		$fragment->removed = true;
		$fragment->removedTurn = $gamedata->turn;

		return $fragment;
	}

	/* Copy a source fighter's damage history, damage-related criticals, and
	 * weapon ammo onto a target fighter (newly-spawned, no prior history). State
	 * markers used by the dock pipeline itself — DockedFighter,
	 * DisengagedFighter, LaunchedThisTurn — are intentionally NOT copied:
	 * the target is born "clean" of those flight-control crits and its
	 * parent's $removed flag (or own life status) handles in-play state.
	 *
	 * Used by:
	 *   - spawnFragmentFlight (Stage 10.4) — copying from source-flight
	 *     fighters to the dock-time fragment's fighters.
	 *   - consumeStashesForLaunch (Stage 10.5) — copying from an old
	 *     fragment's fighters to the freshly-spawned launched flight's
	 *     fighters (and to the new mini-fragment's fighters for partial
	 *     extracts).
	 *
	 * Damage entries are created with $updated=true so they persist via
	 * FireGamePhase::advance's submitDamages call; crits with $newCrit=true
	 * so submitCriticals inserts them even though their turn matches the
	 * current turn.
	 */
	private static function copyFighterStateToTarget($sourceFighter, $targetFighter, $targetFlight, TacGamedata $gamedata): void{
		foreach ($sourceFighter->damage as $src) {
			$newDmg = new DamageEntry(
				-1,
				$targetFlight->id,
				$src->gameid,
				$src->turn,
				$targetFighter->id,
				$src->damage,
				$src->armour,
				$src->shields,
				$src->fireorderid,
				$src->destroyed,
				$src->undestroyed,
				$src->pubnotes,
				$src->damageclass,
				$src->shooterid,
				$src->weaponid
			);
			$newDmg->updated = true;
			$targetFighter->damage[] = $newDmg;
		}

		static $skipPhpclasses = array(
			'DisengagedFighter'    => true, //combat dropout state marker, source-only
			'DockedFighter'        => true, //dock state marker, source-only
			'SplitLaunchedFighter' => true, //partial-launch split marker, source-only
			'LaunchedThisTurn'     => true, //initiative penalty, turn-specific event
			'ShadowFighterCutOff'  => true, //Stage S: cut-off marker, source-only (a cut-off fighter never copies forward)
		);
		foreach ($sourceFighter->criticals as $crit) {
			if (isset($skipPhpclasses[$crit->phpclass])) continue;
			$critClass = $crit->phpclass;
			if (!class_exists($critClass)) continue;
			$newCrit = new $critClass(
				-1,
				$targetFlight->id,
				$targetFighter->id,
				$critClass,
				(int)$crit->turn,
				(int)$crit->turnend
			);
			$newCrit->updated = true;
			$newCrit->newCrit = true;       //force DB insert
			$targetFighter->criticals[] = $newCrit;
		}

		//Copy weapon ammo so a split / partial relaunch reflects the docked
		//flight's depleted-and-rearmed ammo rather than a fresh full clip.
		//(The new-spawn launch path inits weapons to a full default load; this
		//runs afterwards and overrides it for dockedFlightId-linked launches.)
		//Subsystems pair by order — source and target share a phpclass, so the
		//layout is identical. Only scalar-ammo weapons (SlugCannon family) carry
		//over here; AmmoMagazine state is handled by the Stage 15 block below.
		//Persisted via the same updateAmmoInfo path fire()/whileDocked use; the
		//target is a runtime-spawned flight whose enhancementOptions were just
		//copied by copyFlightAmmoEnhancements, so there is no EXT_AMMO surprise
		//to strip before saving.
		$srcSubs = is_array($sourceFighter->systems) ? array_values($sourceFighter->systems) : array();
		$tgtSubs = is_array($targetFighter->systems) ? array_values($targetFighter->systems) : array();
		$pairs = min(count($srcSubs), count($tgtSubs));
		for ($s = 0; $s < $pairs; $s++) {
			$srcSub = $srcSubs[$s];
			$tgtSub = $tgtSubs[$s];
			if (!($tgtSub instanceof Weapon)) continue;
			if (!isset($srcSub->ammunition) || !isset($tgtSub->ammunition)) continue;
			$tgtSub->ammunition = $srcSub->ammunition;
			Manager::updateAmmoInfo($targetFlight->id, $tgtSub->id, $gamedata->id, $tgtSub->firingMode, $tgtSub->ammunition, $gamedata->turn);
		}

		//Stage 17: copy FighterMissileRack-class missileArray amounts. The
		//new-spawn path constructs racks with $missileArray[$mode]->amount = 0
		//(the legacy default), so without this a partial-relaunch from a
		//restocked-while-docked fragment would emerge with empty racks.
		//Persisted via the same updateAmmoInfo path fire() and whileDocked use,
		//mode-by-mode in case a ship file ever wires multi-mode racks (the
		//common case is a single mode 1 — fire() and updateAmmoInfo both treat
		//mode 1 specially, but we walk the array for full coverage).
		for ($s = 0; $s < $pairs; $s++) {
			if (!($srcSubs[$s] instanceof FighterMissileRack)) continue;
			if (!($tgtSubs[$s] instanceof FighterMissileRack)) continue;
			$srcRack = $srcSubs[$s];
			$tgtRack = $tgtSubs[$s];
			if (!is_array($srcRack->missileArray) || !is_array($tgtRack->missileArray)) continue;
			foreach ($srcRack->missileArray as $mode => $srcAmmo) {
				if (!$srcAmmo) continue;
				if (!isset($tgtRack->missileArray[$mode])) continue;
				$tgtAmmo = $tgtRack->missileArray[$mode];
				if (!$tgtAmmo) continue;
				$tgtAmmo->amount = (int)$srcAmmo->amount;
				Manager::updateAmmoInfo(
					$targetFlight->id,
					$tgtRack->id,
					$gamedata->id,
					$tgtRack->firingMode,
					$tgtAmmo->amount,
					$gamedata->turn
				);
			}
		}

		//Stage 15: balance target magazines to match source's CURRENT effective
		//missile count per mode. copyFlightAmmoEnhancements (called once per
		//flight pair before this loop) added the enhancement count to target's
		//magazines; per-mode delta = source_current - target_current. Positive
		//delta means source has MORE than the as-purchased baseline (impossible
		//absent restocks — write AmmoReplenished notes); negative means source
		//has spent some — write AmmoUsed notes. Pairing by subsystem order is
		//valid since source and target share phpclass / populate() layout.
		for ($s = 0; $s < $pairs; $s++) {
			if (!($srcSubs[$s] instanceof AmmoMagazine)) continue;
			if (!($tgtSubs[$s] instanceof AmmoMagazine)) continue;
			$srcMag = $srcSubs[$s];
			$tgtMag = $tgtSubs[$s];
			if (!is_array($srcMag->ammoCountArray)) continue;
			foreach ($srcMag->ammoCountArray as $modeName => $srcCount) {
				$srcCount = (int)$srcCount;
				$tgtCount = (int)($tgtMag->ammoCountArray[$modeName] ?? 0);
				$delta = $srcCount - $tgtCount;
				if ($delta === 0) continue;
				if ($delta > 0) {
					$noteKey   = 'AmmoReplenished';
					$noteHuman = 'Ammunition Magazine - a round restocked';
					$count     = $delta;
				} else {
					$noteKey   = 'AmmoUsed';
					$noteHuman = 'Ammunition Magazine - a round is drawn';
					$count     = -$delta;
				}
				for ($i = 0; $i < $count; $i++) {
					$note = new IndividualNote(
						-1,
						$gamedata->id,
						$gamedata->turn,
						$gamedata->phase,
						$targetFlight->id,
						$tgtMag->id,
						$noteKey,
						$noteHuman,
						$modeName
					);
					Manager::insertIndividualNote($note);
				}
				if (!array_key_exists($modeName, $tgtMag->ammoCountArray)) {
					$tgtMag->ammoCountArray[$modeName] = 0;
				}
				$tgtMag->ammoCountArray[$modeName] += $delta;
			}
		}
	}

	/* === Stage 10.5: partial-launch-from-fragment damage transfer ======== */

	/* Replaces the legacy syncSourceFlightsOnLaunch + removeFromHangarUsage
	 * pair for performLaunch's new-spawn path. Walks every stash entry the
	 * launch consumes; for dockedFlightId-linked entries, transfers Fighter-
	 * level damage and crits from the OLD fragment's priority-selected
	 * fighters onto the newly-spawned launched flight, then either fully
	 * destroys the OLD fragment (full extract) or spawns a NEW fragment
	 * carrying the remaining fighters' state (partial extract).
	 *
	 * Before Stage 10.5, the legacy path just marked source fighters
	 * DockedFighter and reduced the stash flightSize — partial-launch
	 * lost the launched fighters' damage AND left ghost DOCKED rows in
	 * the fragment for the next relaunch's flight window.
	 *
	 * For non-fragment stash entries (anonymous orphans, auto-shuttles),
	 * just consume the count — those entries never had damage history to
	 * transfer, so the launched flight's corresponding fighter slots stay
	 * fresh-spawned.
	 *
	 * Mutates $hangar->hangarUsage in place. Caller increments
	 * $hangar->launchedThisTurn afterwards.
	 */
	private static function consumeStashesForLaunch(ShipSystem $hangar, $phpclass, $launchCount, $launchedFlight, BaseShip $carrier, TacGamedata $gamedata): void{
		if ($launchCount <= 0 || empty($hangar->hangarUsage)) return;

		//Collect launched flight's Fighter subsystems in order — copy targets.
		$launchedFighters = array();
		foreach ($launchedFlight->systems as $f) {
			if ($f instanceof Fighter) $launchedFighters[] = $f;
		}
		$cursor = 0;

		$remaining = $launchCount;
		$newEntries = array();
		$ammoCopiedFromFlightId = 0;   //Stage 15: copy AMMO_F* once per launchedFlight

		foreach ($hangar->hangarUsage as $entry) {
			//Stage 16.5: a cannotLaunch wreck is never consumed by a launch — keep
			//it in place so it continues to occupy the catapult.
			if ($remaining <= 0 || ($entry['phpclass'] ?? '') !== $phpclass || !empty($entry['cannotLaunch'])) {
				$newEntries[] = $entry;
				continue;
			}

			$entrySize = (int)($entry['flightSize'] ?? 1);
			$take = min($entrySize, $remaining);
			$remaining -= $take;

			if (isset($entry['dockedFlightId']) && $take > 0) {
				$fragmentId = (int)$entry['dockedFlightId'];
				$fragment = $gamedata->getShipById($fragmentId);
				if ($fragment instanceof FighterFlight) {
					//Stage 15: copy AMMO_F* enhancements from the (first) fragment
					//to the launched flight ONCE so its magazines have the modes
					//registered + base load applied. Per-fighter balancing notes
					//written by copyFighterStateToTarget below adjust for actual
					//current state (restocked + spent).
					if ($ammoCopiedFromFlightId !== $fragment->id) {
						self::copyFlightAmmoEnhancements($fragment, $launchedFlight, $gamedata);
						$ammoCopiedFromFlightId = $fragment->id;
					}

					//Priority-select $take fighters from fragment (Stage 15:
					//missile-count DESC, then damage DESC, back-of-array tiebreak).
					$chosen = self::selectFightersForExtraction($fragment, $take, $gamedata);

					//A fighter officer among them goes with his fighter (OFFICERS_PLAN.md Stage 4) when it
					//can head the launched flight - its first craft is his post there. (This per-bay path
					//serves catapults, single craft, so a second fragment in one launch is not met.)
					if ($cursor === 0) Officers::followFighter($fragment, $launchedFlight, $chosen, $gamedata);

					//Transfer damage/crits onto the next slice of launched
					//flight fighters. Pairing is by ORDER — chosen[i] maps to
					//launchedFighters[cursor + i].
					for ($i = 0; $i < count($chosen); $i++) {
						if (!isset($launchedFighters[$cursor])) break;
						self::copyFighterStateToTarget($chosen[$i], $launchedFighters[$cursor], $launchedFlight, $gamedata);
						$cursor++;
					}

					if ($take < $entrySize) {
						//Partial extract: the remaining (entrySize - take)
						//fighters keep their state via a brand-new fragment.
						$chosenIds = array();
						foreach ($chosen as $f) $chosenIds[$f->id] = true;
						$remainingFighters = array();
						foreach ($fragment->systems as $f) {
							if (!($f instanceof Fighter)) continue;
							if ($f->isDestroyed($gamedata->turn)) continue;
							if (isset($chosenIds[$f->id])) continue;
							$remainingFighters[] = $f;
						}
						$newFragment = self::spawnFragmentFlight($fragment, $remainingFighters, $carrier, $hangar, $gamedata);
						self::destroyAllFighters($fragment, $gamedata);

						$newEntry = $entry;
						$newEntry['flightSize'] = $entrySize - $take;
						if ($newFragment) {
							$newEntry['dockedFlightId'] = $newFragment->id;
							$newEntry['name']           = $newFragment->name;
							//This fragment is born $removed THIS (launch) turn —
							//like the partial-dock fragment, it never existed on
							//the board on its own. Stamp the marker + the current
							//turn so onIndividualNotesLoaded restores spawned ==
							//removedTurn == this turn and the replay hides it on
							//the turn it was split off. (Inherited dockedTurn from
							//the original dock would be the WRONG turn here.)
							$newEntry['fragment']   = true;
							$newEntry['dockedTurn'] = $gamedata->turn;
						}
						$newEntries[] = $newEntry;
					} else {
						//Full extract: OLD fragment fully destroyed, stash
						//entry consumed (omitted from $newEntries).
						self::destroyAllFighters($fragment, $gamedata);
					}
				} else {
					//Fragment ship missing (shouldn't happen) — fall back to
					//the legacy reduce/drop behaviour so the launch isn't
					//completely stuck.
					$cursor += $take;
					if ($take < $entrySize) {
						$newEntry = $entry;
						$newEntry['flightSize'] = $entrySize - $take;
						$newEntries[] = $newEntry;
					}
				}
			} else if ($take > 0) {
				//Anonymous orphan or auto-filled shuttle — no damage state
				//to transfer. Just consume the count; the launched flight's
				//corresponding fighter slots stay fresh.
				$cursor += $take;
				if ($take < $entrySize) {
					$newEntry = $entry;
					$newEntry['flightSize'] = $entrySize - $take;
					$newEntries[] = $newEntry;
				}
			} else {
				$newEntries[] = $entry;
			}
		}

		$hangar->hangarUsage = $newEntries;
	}

	/* Priority-ordered fighter pick WITHOUT applying any crit. Used by
	 * consumeStashesForLaunch when extracting fighters from an OLD
	 * fragment — the OLD fragment's selected fighters are NOT crit'd
	 * directly; instead they're either fully destroyed (via
	 * destroyAllFighters) or their state is copied to a new fragment.
	 *
	 * Priority (Stage 15 update):
	 *   1. Loaded missile count DESC — fighters carrying carrier-pool
	 *      restocks are extracted first so split-launches actually carry
	 *      the restocked ordnance into combat (rather than leaving it in
	 *      the leftover stashed fragment, which is the user-facing rule).
	 *   2. Damage DESC — Stage 10.3 priority preserved as secondary.
	 *   3. Index DESC — back-of-array tiebreak.
	 */
	private static function selectFightersForExtraction($flight, $count, TacGamedata $gamedata): array{
		if ($count <= 0) return array();

		$candidates = array();
		foreach ($flight->systems as $idx => $fighter) {
			if (!($fighter instanceof Fighter)) continue;
			if ($fighter->isDestroyed($gamedata->turn)) continue;
			$candidates[] = array(
				'fighter' => $fighter,
				'idx'     => $idx,
				'damage'  => (int)$fighter->getTotalDamage(),
				'ammo'    => self::countLoadedMissiles($fighter),
			);
		}

		usort($candidates, function($a, $b){
			if ($a['ammo']   !== $b['ammo'])   return $b['ammo']   - $a['ammo'];     //missiles DESC
			if ($a['damage'] !== $b['damage']) return $b['damage'] - $a['damage'];   //damage DESC
			return $b['idx'] - $a['idx'];                                            //index DESC
		});

		$chosen = array();
		foreach ($candidates as $c) {
			if (count($chosen) >= $count) break;
			$chosen[] = $c['fighter'];
		}
		return $chosen;
	}

	/* Sum of all loaded missiles across a Fighter's AmmoMagazines and any
	 * legacy FighterMissileRack-class launchers (Stage 17). Used by
	 * selectFightersForExtraction to surface "has carrier-pool restocked
	 * missiles" as the primary extraction priority. */
	private static function countLoadedMissiles($fighter){
		if (!isset($fighter->systems) || !is_array($fighter->systems)) return 0;
		$total = 0;
		foreach ($fighter->systems as $sys) {
			if ($sys instanceof AmmoMagazine) {
				if (!is_array($sys->ammoCountArray)) continue;
				foreach ($sys->ammoCountArray as $count) {
					if ($count > 0) $total += (int)$count;
				}
			} elseif ($sys instanceof FighterMissileRack) {
				//Stage 17: each legacy launcher's $missileArray[$mode]->amount
				//is the per-launcher current round count; folding it in lets
				//selectFightersForExtraction prefer restocked legacy-rack
				//fighters at partial-launch time the same way it does for
				//AmmoMagazine fighters.
				if (!is_array($sys->missileArray)) continue;
				foreach ($sys->missileArray as $ammo) {
					if (!$ammo) continue;
					$amt = (int)$ammo->amount;
					if ($amt > 0) $total += $amt;
				}
			}
		}
		return $total;
	}

	/* Stage 15 carry-over: copies the source flight's purchased AMMO_F*
	 * enhancements onto a runtime-spawned target flight (split-launch in
	 * consumeStashesForLaunch, partial-dock/extract fragment in
	 * spawnFragmentFlight). Runtime spawns don't inherit tac_enhancements
	 * rows, so without this the target's magazines load with no modes
	 * registered beyond populate()'s default and setEnhancementsFighter
	 * applies nothing on next-turn load — any AMMO_F* state from the source
	 * (including carrier-pool restocks) would vanish.
	 *
	 * Three side effects, each load-stage critical:
	 *   1. Insert tac_enhancements rows so next-turn getEnhancementsForGame
	 *      rebuilds target->enhancementOptions correctly.
	 *   2. Mirror onto target->enhancementOptions in memory so current-turn
	 *      callers (HangarOps::reloadPoolCapacity, future feature checks)
	 *      see the same shape next-turn load will produce.
	 *   3. Apply the enhancement count to target's magazines in memory so
	 *      current-turn display + fire orders work — mirrors what
	 *      setEnhancementsFighter does at load time.
	 *
	 * copyFighterStateToTarget then writes per-magazine balancing notes so
	 * the rebuilt state reflects the source's *actual current* count
	 * (post-firing, post-restocks), not just the as-purchased baseline.
	 */
	private static function copyFlightAmmoEnhancements($sourceFlight, $targetFlight, TacGamedata $gamedata): void{
		if (!is_array($sourceFlight->enhancementOptions)) return;
		static $ammoFmap = array(
			'AMMO_FB'  => 'AmmoMissileFB',
			'AMMO_FL'  => 'AmmoMissileFL',
			'AMMO_FH'  => 'AmmoMissileFH',
			'AMMO_FY'  => 'AmmoMissileFY',
			'AMMO_FD'  => 'AmmoMissileFD',
			'AMMO_DUM' => 'AmmoMissileFDum',
		);
		foreach ($sourceFlight->enhancementOptions as $opt){
			$enhID    = (string)($opt[0] ?? '');
			$enhName  = (string)($opt[1] ?? '');
			$enhCount = (int)($opt[2] ?? 0);
			if ($enhCount <= 0)                continue;
			if (!isset($ammoFmap[$enhID]))     continue;
			$cls = $ammoFmap[$enhID];
			if (!class_exists($cls))           continue;

			Manager::insertSingleEnhancement($gamedata, $targetFlight->id, $enhID, $enhCount, $enhName);
			$targetFlight->enhancementOptions[] = array($enhID, $enhName, $enhCount, 0, 0, 0);

			foreach ($targetFlight->systems as $craft) {
				if (!($craft instanceof Fighter)) continue;
				if (!isset($craft->systems) || !is_array($craft->systems)) continue;
				foreach ($craft->systems as $sys) {
					if (!($sys instanceof AmmoMagazine)) continue;
					$sys->addAmmoEntry(new $cls(), $enhCount, true);
				}
			}
		}
	}

	/* Apply DisengagedFighter to every active fighter on $flight. Used by
	 * consumeStashesForLaunch on the OLD fragment after its state has been
	 * transferred elsewhere — once a fragment has been split-or-extracted,
	 * its ship row is effectively dead. FighterFlight::isDestroyed folds
	 * in fighter-disengage state, so the OLD fragment becomes hidden from
	 * the board, target lists, and (per Stage 9 polish) the fleet list.
	 *
	 * Crits are flagged updated + newCrit so submitCriticals inserts them
	 * even on the current turn.
	 */
	private static function destroyAllFighters($flight, TacGamedata $gamedata): void{
		foreach ($flight->systems as $f) {
			if (!($f instanceof Fighter)) continue;
			if ($f->isDestroyed($gamedata->turn)) continue;
			$crit = new DisengagedFighter(-1, $flight->id, $f->id, 'DisengagedFighter', $gamedata->turn);
			$crit->updated = true;
			$crit->newCrit = true;
			$f->criticals[] = $crit;
		}
	}

	/* Stage S (S-c/S-e): retire a REABSORBED integrated-fighter flight. Identical in
	 * effect to destroyAllFighters (every fighter is marked inactive so the old removed
	 * flight row leaves no ghost — Fighter::isDestroyed folds in DockedFighter exactly
	 * as it does DisengagedFighter), but stamps DockedFighter so the replay renders the
	 * landed craft as cyan DOCKED, not DROPOUT — a reabsorbed fighter LANDED, it didn't
	 * disengage from combat. Mirrors dockFighters' marker choice for the ordinary path. */
	private static function dockAllFighters($flight, TacGamedata $gamedata): void{
		foreach ($flight->systems as $f) {
			if (!($f instanceof Fighter)) continue;
			if ($f->isDestroyed($gamedata->turn)) continue;
			//Stage S (S-d): never mark a cut-off integrated fighter as docked — it lost
			//its structure tether and stays in space fighting (the partial-dock path keeps
			//the source flight alive to carry it). Skipping it here leaves it on the board.
			if (self::isFighterCutOff($f)) continue;
			$crit = new DockedFighter(-1, $flight->id, $f->id, 'DockedFighter', $gamedata->turn);
			$crit->updated = true;
			$crit->newCrit = true;
			$f->criticals[] = $crit;
		}
	}

	/* End-of-turn: walks $hangar->pendingDockOrders, validates each, and lands
	 * eligible flights. Failed entries are dropped with a 'hangarDockEvent'
	 * note recording the reason — players see this in replay.
	 *
	 * Pending orders are pre-attached to a single hangar; cross-hangar splits
	 * are encoded as separate orders on each receiving hangar by the client.
	 */
	public static function processDockOrders(ShipSystem $hangar, BaseShip $carrier, TacGamedata $gamedata): void{
		if (empty($hangar->pendingDockOrder)) return;
		if (!self::isFlowEnabled($gamedata->id)) {
			$hangar->pendingDockOrder = null;
			return;
		}

		foreach ($hangar->pendingDockOrder as $entry) {
			$flightId = isset($entry['flightId']) ? (int)$entry['flightId'] : 0;
			$count    = isset($entry['count'])    ? (int)$entry['count']    : 0;
			//$gamedata->ships is numerically-indexed when loaded from DB; only
			//newly-spawned ships (Manager::insertSingleShip) are keyed by id.
			//Always go through getShipById for correctness.
			$flight   = ($flightId > 0) ? $gamedata->getShipById($flightId) : null;
			$reason   = null;
			if (!$flight || !self::canShipReceive($hangar, $carrier, $flight, $count, $gamedata, $reason)) {
				$failNote = new IndividualNote(
					-1,
					$gamedata->id,
					$gamedata->turn,
					$gamedata->phase,
					$carrier->id,
					$hangar->id,
					'hangarDockEvent',
					'Hangar dock failed',
					'fail:' . $flightId . ':' . $count . ':' . ($reason ?? 'unknown')
				);
				Manager::insertIndividualNote($failNote);
				continue;
			}
			self::performLand($hangar, $carrier, $flight, $count, $gamedata);
		}

		$hangar->pendingDockOrder = null;
	}

	/* === Jump-sequencing fix: dock onto a jumping/JumpFailed carrier ====== */

	/* True when $carrier's primary structure has a damage entry of class
	 * 'HyperspaceJump' or 'JumpFailure' dated to the current turn — i.e. the
	 * destruction this turn was a jump event, not ordinary fire. Used by
	 * canShipReceive and processJumpingCarrierDockOrders to identify carriers
	 * that should still complete pending docks despite being isDestroyed().
	 */
	public static function hasJumpDamageThisTurn(BaseShip $carrier, TacGamedata $gamedata): bool{
		$struct = $carrier->getStructureSystem(0);
		if (!$struct || !is_array($struct->damage)) return false;
		foreach ($struct->damage as $entry) {
			if ((int)$entry->turn !== (int)$gamedata->turn) continue;
			if ($entry->damageclass === 'HyperspaceJump' || $entry->damageclass === 'JumpFailure') {
				return true;
			}
		}
		return false;
	}

	/* True when $carrier was destroyed this turn specifically by JumpFailure
	 * (damaged Jump Drive rolled a failure in doHyperspaceJump). Used by
	 * processCarrierDestructionEscapes to force 0 escape — every craft in
	 * the hangar dies with the ship, no d20 roll, no survivors.
	 */
	public static function hasJumpFailureDamage(BaseShip $carrier, TacGamedata $gamedata): bool{
		$struct = $carrier->getStructureSystem(0);
		if (!$struct || !is_array($struct->damage)) return false;
		foreach ($struct->damage as $entry) {
			if ((int)$entry->turn !== (int)$gamedata->turn) continue;
			if ($entry->damageclass === 'JumpFailure') return true;
		}
		return false;
	}

	/* Resolve pending dock orders on carriers that jumped (or JumpFailed) this
	 * turn. Firing::fireWeapons applies the jump damage entry at the END of
	 * weapon fire (firing.php:1015-1028), so by the time Criticals::setCriticals
	 * runs the jumping carrier already reads isDestroyed() and is excluded from
	 * the $activeShips snapshot. That means Hangar::criticalPhaseEffects — the
	 * usual entry point for processDockOrders — never fires on a jumping
	 * carrier's hangars, and any queued hangarDockOrder is silently dropped.
	 *
	 * Per B5W §10.1 and the project spec: a fighter ordered to dock with a
	 * carrier on the turn it jumps SHOULD complete the dock. Outcome:
	 *   - HyperspaceJump (successful) → fighter is in the hangar and jumps
	 *     along with the carrier (fleetList's getJumpedDockedFlightIds path
	 *     preserves its CV, escape pass is skipped via hasJumped()).
	 *   - JumpFailure (damaged Jump Drive) → fighter is in the hangar at the
	 *     moment of destruction, then dies with the ship (no escape roll —
	 *     see processCarrierDestructionEscapes' JumpFailure handling).
	 *
	 * Carriers killed by ordinary fire on the same turn are NOT covered here
	 * (no jump-class damage entry); their pending dock orders remain ignored
	 * so the docking flight stays in space, matching the "don't dock with a
	 * normal wreck" rule.
	 *
	 * Called from Criticals::setCriticals BEFORE the $activeShips snapshot, so
	 * processCarrierDestructionEscapes' Pass-3 sweep sees the post-dock state.
	 */
	public static function processJumpingCarrierDockOrders(TacGamedata $gamedata): void{
		foreach ($gamedata->ships as $carrier) {
			if ($carrier instanceof FighterFlight) continue;
			if (!$carrier->isDestroyed()) continue;
			if (!self::hasJumpDamageThisTurn($carrier, $gamedata)) continue;

			foreach (self::collectHangars($carrier) as $hangar) {
				self::processDockOrders($hangar, $carrier, $gamedata);
			}
		}
	}

	/* === Stage 18: hangar craft escape from a destroyed carrier =========== */

	/* Walks $gamedata->ships looking for destroyed carriers that still hold
	 * docked craft, rolls a d20 for each, spawns up to maxEscape craft as
	 * live FighterFlights at the carrier's last hex/heading/(facing +
	 * hangar->direction)/speed, and disengages the non-escapees so they
	 * properly count as destroyed for fleetList / calculateCombatValue.
	 *
	 * Triggered from Criticals::setCriticals as a Pass 3 sweep AFTER the
	 * standard $activeShips passes. The destroyed carrier isn't in
	 * $activeShips so its hangars never see Pass 2's Hangar::criticalPhaseEffects;
	 * Stage 18 owns the destroyed-carrier path end-to-end.
	 *
	 * One-shot per carrier: when the roll fires, a 'hangarEscapeRoll' note is
	 * written on the carrier's primary hangar and Hangar->escapeRolled is
	 * set. Subsequent loads reapply the flag from the note so this pass
	 * skips already-rolled carriers.
	 *
	 * Carriers that successfully jumped to hyperspace are excluded — the
	 * existing fleetList.getJumpedDockedFlightIds path preserves their
	 * docked flights' combat value verbatim (matches the user spec). */
	public static function processCarrierDestructionEscapes(TacGamedata $gamedata): void{
		//Snapshot the ship list — performEscapeSpawns mutates $gamedata->ships
		//via Manager::insertSingleShip when spawning escape fragments / new flights.
		$ships = array();
		foreach ($gamedata->ships as $s) $ships[] = $s;

		foreach ($ships as $carrier) {
			if ($carrier instanceof FighterFlight) continue;
			if (!$carrier->isDestroyed()) continue;

			//A carrier that LEFT through hyperspace is excluded, however it left: by the boost
			//path, or through a jump vortex - which a carrier with no jump engine of its own can
			//also use (JUMP_POINTS_PLAN.md Stage 4, section 2.5). Asking the ship rather than the
			//engine is what covers the second case; the first is unchanged.
			if ($carrier->hasJumpedToHyperspace()) continue;

			$hangars = self::collectHangars($carrier);
			if (empty($hangars)) continue;

			$primary = self::primaryHangar($carrier);
			if (!$primary) continue;

			//One-shot gate. The flag is set when the note loads at the top of
			//each request (see Hangar::onIndividualNotesLoaded), so once we
			//roll for a given carrier we never roll again.
			if (!empty($primary->escapeRolled)) continue;

			$virtuals = self::buildEscapeCandidates($hangars, $gamedata);
			$totalDocked = count($virtuals);

			//JumpFailure short-circuit: a carrier destroyed by its own jump
			//failure leaves NO chance to escape for craft in the hangar — they
			//die with the ship. Skip the d20 roll, force $maxEscape = 0, and
			//explicitly disengage every dockedFlightId-linked source flight so
			//their combat value folds to 0 (the regular destroyed-carrier path
			//only disengages non-escapees via performCarrierEscapeSpawns, which
			//we're not running). Roll persists as 0 in the replay note so the
			//forensic record shows "no roll, JumpFailure" rather than a real d20.
			$isJumpFailure = self::hasJumpFailureDamage($carrier, $gamedata);
			if ($isJumpFailure) {
				$roll = 0;
				$maxEscape = 0;
				self::markAllDockedFlightsDestroyed($hangars, $gamedata);
			} else {
				//Roll d20. random_int draws from the OS CSPRNG, independent of
				//any mt_srand state elsewhere in the request. The result is
				//persisted immediately via the hangarEscapeRoll note in
				//recordEscapeRoll (Manager::insertIndividualNote inserts to DB
				//synchronously), so replay scrubs read the stored value rather
				//than re-rolling. An earlier deterministic-seed (crc32) approach
				//produced a uniform AGGREGATE distribution but clustered nearby
				//seeds into the same outcome bucket — same carrier across
				//consecutive turns kept rolling in the 11-18 range — so the
				//player saw "half escape" every time. Rolling fresh fixes that.
				$roll = Dice::randomInt(1, 20);
				$maxEscape = self::computeEscapeCount($roll, $totalDocked);
			}

			$escapes = array();
			if ($maxEscape > 0) {
				$chosen = self::chooseEscapees($virtuals, $maxEscape);
				$escapes = self::performCarrierEscapeSpawns($carrier, $hangars, $chosen, $gamedata);
			}
			$escapedNames = array();
			foreach ($escapes as $e) $escapedNames[] = $e['flight']->name;
			self::carrierEscapeLog($carrier, $roll, $isJumpFailure, $virtuals, $escapes, $gamedata);

			//The wreck holds nothing now — every escapee is in space and the
			//rest are dead with the ship. Default shuttles that were excluded
			//from the escape pool die here too (auto-fill shuttles don't get
			//to clutter the post-destruction picture per the user's call).
			//Clears even when nothing escaped so the destroyed carrier's row
			//doesn't keep stale stash data dangling.
			//
			//Stage S (fleet-value): a ShadowHangar bay is EXEMPT from the wipe.
			//Integrated fighters are formed from the carrier's Structure and were
			//PAID FOR via the carrier's enhValue, so the ones still aboard at
			//destruction went DOWN WITH THE SHIP — their combat value belongs on
			//the destroyed carrier's fleet-list row (it must NOT be netted off as
			//"launched"). Keeping their held hangarUsage records lets the client's
			//integratedFighterCarrierAdjust count them as held, so the destroyed
			//row keeps their CP (e.g. a base with 3 fighters aboard reads 10,450
			//not 10,000). They were already excluded from the escape pool
			//(buildEscapeCandidates), so they spawn nothing — they're value-only.
			foreach ($hangars as $h) {
				if (!empty($h->isShadowHangar)) continue;
				$h->hangarUsage = array();
			}

			self::recordEscapeRoll($primary, $roll, $maxEscape, $totalDocked, $escapedNames, $carrier, $gamedata);
		}
	}

	/* Disengage every fighter on every dockedFlightId-linked source flight
	 * across $hangars. Used by the JumpFailure path in processCarrierDestructionEscapes
	 * where no escape roll is rolled and every craft in the hangar dies — the
	 * normal markNonEscapeesDestroyed helper is bypassed (it runs from inside
	 * performCarrierEscapeSpawns), so this guarantees the combat-value fold
	 * still happens for the destroyed source flights.
	 */
	private static function markAllDockedFlightsDestroyed($hangars, TacGamedata $gamedata): void{
		foreach ($hangars as $hangar) {
			if (!is_array($hangar->hangarUsage)) continue;
			foreach ($hangar->hangarUsage as $entry) {
				if (!isset($entry['dockedFlightId'])) continue;
				$flightId = (int)$entry['dockedFlightId'];
				if ($flightId <= 0) continue;
				$flight = $gamedata->getShipById($flightId);
				if (!($flight instanceof FighterFlight)) continue;
				self::disengageFighters($flight, PHP_INT_MAX, $gamedata);
			}
		}
	}

	/* B5W d20 table for carrier-destruction escape:
	 *   1–5   → 0 escape
	 *   6–10  → 1/4 (drop fractions)
	 *   11–18 → 1/2 (drop fractions)
	 *   19–20 → all escape
	 */
	public static function computeEscapeCount(int $roll, int $totalDocked): int{
		if ($totalDocked <= 0) return 0;
		if ($roll >= 19) return $totalDocked;
		if ($roll >= 11) return (int)floor($totalDocked / 2);
		if ($roll >= 6)  return (int)floor($totalDocked / 4);
		return 0;
	}

	/* Per-craft virtual records used to drive the escape priority sort. Each
	 * stash entry contributes one virtual per still-active craft it holds.
	 * dockedFlightId-linked entries also carry the per-fighter damage (for
	 * least-damaged-first tiebreak); other entries (anonymous orphan,
	 * auto-shuttle) get damage 0 — they have no per-fighter granularity.
	 *
	 * cannotLaunch wrecks (Stage 16.5) are excluded from eligibility — they
	 * are already CV=0 and can never be in flight again. */
	private static function buildEscapeCandidates(array $hangars, TacGamedata $gamedata): array{
		$virtuals = array();
		foreach ($hangars as $hangar) {
			if (!is_array($hangar->hangarUsage)) continue;
			//Stage S: integrated fighters are FORMED FROM the carrier's Structure, so they
			//cannot escape a dead carrier — they die with it. Exclude every ShadowHangar
			//bay's held fighters from the escape pool entirely (user 2026-06-12). (Launched
			//integrated fighters already in space are their own flight rows and are
			//unaffected by the carrier's destruction; only the bay-held ones are dropped.)
			if (!empty($hangar->isShadowHangar)) continue;
			foreach ($hangar->hangarUsage as $entryIdx => $entry) {
				if (!empty($entry['cannotLaunch'])) continue;
				$phpclass = (string)($entry['phpclass'] ?? '');
				//Stage 18: default (auto-fill) shuttles don't count toward the
				//escape pool and can't escape. Per user call (2026-05-25): only
				//combat fighters, armed shuttle variants, Assault Shuttles, and
				//Breaching Pods are eligible — default shuttles that come free
				//with a ship shouldn't clutter the wreck with survivors.
				if (self::isDefaultShuttleClass($phpclass)) continue;
				$size = max(1, (int)($entry['flightSize'] ?? 1));
				$pcPerCraft = self::entryPointCostPerCraft($entry);

				if (isset($entry['dockedFlightId']) && (int)$entry['dockedFlightId'] > 0) {
					$flight = $gamedata->getShipById((int)$entry['dockedFlightId']);
					if ($flight instanceof FighterFlight) {
						foreach ($flight->systems as $idx => $f) {
							if (!($f instanceof Fighter)) continue;
							if ($f->isDestroyed($gamedata->turn)) continue;
							$virtuals[] = array(
								'hangarRef'  => $hangar,
								'entryIdx'   => $entryIdx,
								'phpclass'   => $phpclass,
								'pointCost'  => $pcPerCraft,
								'damage'     => (int)$f->getTotalDamage(),
								'flightId'   => (int)$entry['dockedFlightId'],
								'fighter'    => $f,
								'fighterIdx' => $idx,
							);
						}
						continue;
					}
					//Linked flight missing — fall through as if anonymous.
				}

				//Anonymous orphan / auto-shuttle / missing-linked-flight: one
				//virtual per declared craft, all with damage 0.
				for ($i = 0; $i < $size; $i++) {
					$virtuals[] = array(
						'hangarRef'  => $hangar,
						'entryIdx'   => $entryIdx,
						'phpclass'   => $phpclass,
						'pointCost'  => $pcPerCraft,
						'damage'     => 0,
						'flightId'   => 0,
						'fighter'    => null,
						'fighterIdx' => $i,
					);
				}
			}
		}
		return $virtuals;
	}

	/* Per-craft pointCost for an entry. fleetList.js renders flights as
	 * pointCost * flightSize/6, but per-craft sorting only needs the relative
	 * ranking — the absolute number doesn't matter, just that a 60-PV
	 * Thunderbolt ranks above a 0-PV auto-shuttle. We use the raw class
	 * pointCost directly. */
	private static function entryPointCostPerCraft($entry){
		$phpclass = (string)($entry['phpclass'] ?? '');
		if ($phpclass === '' || !class_exists($phpclass)) return 0;
		try {
			$probe = new $phpclass(0, 0, '', 0);
			return (int)($probe->pointCost ?? 0);
		} catch (Exception $e) {
			return 0;
		}
	}

	/* Choose which $maxEscape of the $virtuals fly free, SPREAD across the docked
	 * flights rather than draining one flight before touching the next (user call
	 * 2026-06-01). Two identical 12-flights with a 12-escape budget each contribute
	 * ~6 (one "- Split" per flight) instead of one whole resurrect + one whole loss.
	 *
	 * Method: bucket virtuals by source stash entry ("{hangarId}:{entryIdx}"),
	 * priority-sort WITHIN each bucket (pointCost DESC, damage ASC — best craft of
	 * each flight escape first), order the buckets by their top craft's priority
	 * (so when the budget divides unevenly the more valuable flight gets the spare),
	 * then round-robin one craft per bucket until $maxEscape is filled. */
	private static function chooseEscapees($virtuals, $maxEscape): array{
		if ($maxEscape <= 0 || empty($virtuals)) return array();

		$prio = function($a, $b){
			if ($a['pointCost'] !== $b['pointCost']) return $b['pointCost'] - $a['pointCost'];
			if ($a['damage']    !== $b['damage'])    return $a['damage']    - $b['damage'];
			return 0;
		};

		//Bucket by stash entry. Key matches performCarrierEscapeSpawns' bucketing so
		//each docked flight is one bucket (a multi-bay no-split flight is one entry).
		$buckets = array();
		foreach ($virtuals as $v){
			$key = (int)$v['hangarRef']->id . ':' . (int)$v['entryIdx'];
			$buckets[$key][] = $v;
		}
		foreach ($buckets as &$b){ usort($b, $prio); } unset($b);

		//Order buckets by their best (first, post-sort) craft so an uneven split
		//favours the higher-value flight.
		$ordered = array_values($buckets);
		usort($ordered, function($x, $y) use ($prio){ return $prio($x[0], $y[0]); });

		//Round-robin draw across buckets until the budget is spent.
		$chosen = array();
		$cursor = array_fill(0, count($ordered), 0);
		$progress = true;
		while (count($chosen) < $maxEscape && $progress){
			$progress = false;
			foreach ($ordered as $i => $bucket){
				if (count($chosen) >= $maxEscape) break;
				$c = $cursor[$i];
				if ($c >= count($bucket)) continue;
				$chosen[] = $bucket[$c];
				$cursor[$i] = $c + 1;
				$progress = true;
			}
		}
		return $chosen;
	}

	/* Group the chosen virtuals by stash entry, spawn one escape flight per
	 * bucket, then disengage every non-escapee source flight so the
	 * fleet-list 0-CV fold hides their rows.
	 *
	 * Returns one record per escape flight actually spawned - the flight, the craft
	 * it carried off and the escapeGroupKey of the docked craft they came from (the
	 * replay note takes the names, carrierEscapeLog all three). */
	private static function performCarrierEscapeSpawns($carrier, $hangars, $chosen, TacGamedata $gamedata): array{
		//Bucket key "{hangarId}:{entryIdx}" — chosen virtuals from the same
		//stash entry all spawn together (resurrect or single fragment).
		$buckets = array();
		foreach ($chosen as $v) {
			$key = (int)$v['hangarRef']->id . ':' . (int)$v['entryIdx'];
			if (!isset($buckets[$key])) {
				$buckets[$key] = array(
					'hangar'   => $v['hangarRef'],
					'entryIdx' => (int)$v['entryIdx'],
					'virtuals' => array(),
				);
			}
			$buckets[$key]['virtuals'][] = $v;
		}

		$escapes = array();
		foreach ($buckets as $bucket) {
			$hangar = $bucket['hangar'];
			$entry  = $hangar->hangarUsage[$bucket['entryIdx']] ?? null;
			if (!is_array($entry)) continue;
			$flight = self::spawnEscapeForBucket($carrier, $hangar, $entry, $bucket['virtuals'], $gamedata);
			if ($flight !== null) $escapes[] = array(
				'flight' => $flight,
				'count'  => count($bucket['virtuals']),
				'group'  => self::escapeGroupKey($bucket['virtuals'][0]),
			);
		}

		self::markNonEscapeesDestroyed($hangars, $buckets, $gamedata);

		return $escapes;
	}

	/* Spawn the escape from a single stash entry. Three paths (Stage 21.4
	 * no-split rewrite — partial escape no longer spawns a fragment ship):
	 *
	 *  - dockedFlightId AND chosen-count >= source-flight active count →
	 *    resurrect the linked flight directly (clear $removed, deploy
	 *    MovementOrder, LaunchedThisTurn). Source flight IS the escape flight.
	 *  - dockedFlightId AND partial → spawn ONE "<name> - Split" K-flight via
	 *    spawnLaunchedKFlight (proportional pointCostEnh) carrying only the
	 *    escapees' ammo/damage/crit state — exactly like the rail-escape path
	 *    (spawnRailEscapeFlight). NO fragment ship: the source flight dies with
	 *    the carrier, so markNonEscapeesDestroyed disengages its whole roster
	 *    (CV → 0); the K escapees live on the new K-flight.
	 *  - anonymous orphan / auto-shuttle / missing-linked-flight → fresh
	 *    FighterFlight via the new-spawn path (mirror performLaunch).
	 *
	 * Returns the escape flight, or null on failure. */
	private static function spawnEscapeForBucket($carrier, $hangar, $entry, $virtuals, TacGamedata $gamedata){
		$phpclass = (string)($entry['phpclass'] ?? '');
		if ($phpclass === '' || !class_exists($phpclass)) return null;
		$count = count($virtuals);
		if ($count <= 0) return null;

		$lastMove = $carrier->getLastMovement();
		if (!$lastMove) return null;
		//Stage 8.5: multi-direction hangar — players never choose for escape
		//(carrier is gone), so pick directions[0] as a sensible default. A
		//side-launch hangar (eg. Hyperion, directions = [1,5]) keeps its $direction
		//at 0 by default; without this fallback escape pods would eject forward
		//out of a bay that doesn't open forward.
		$escDir = (int)$hangar->direction;
		if (is_array($hangar->directions) && !empty($hangar->directions)) {
			$escDir = (int)$hangar->directions[0];
		}
		$spawnPos = $lastMove->position;
		$heading  = (int)$lastMove->heading;
		$facing   = ((int)$lastMove->facing + $escDir) % 6;
		if ($facing < 0) $facing += 6;
		$speed    = (int)$lastMove->speed;

		$flightId = isset($entry['dockedFlightId']) ? (int)$entry['dockedFlightId'] : 0;
		if ($flightId > 0) {
			$sourceFlight = $gamedata->getShipById($flightId);
			if ($sourceFlight instanceof FighterFlight) {
				$sourceActive = $sourceFlight->countActiveCraft($gamedata->turn);

				if ($count >= $sourceActive) {
					//Full escape — resurrect the source flight. The flight ship
					//row IS the escape flight (no new ship inserted), so all
					//its damage / crit state survives unchanged.
					$sourceFlight->removed     = false;
					$sourceFlight->removedTurn = null;
					$sourceFlight->spawned     = $gamedata->turn;

					$deployMove = new MovementOrder(null, "deploy", $spawnPos, 0, 0, $speed, $heading, $facing, false, $gamedata->turn, 0, 0);
					Manager::insertSingleMovement($gamedata->id, $sourceFlight->id, $deployMove);

					self::applyEscapeCrits($sourceFlight, $gamedata);
					self::writeEscapeEventNote($carrier, $hangar, $sourceFlight, $count, 'resurrected', $gamedata);
					return $sourceFlight;
				}

				//Partial escape — spawn ONE "<name> - Split" K-flight carrying
				//only the chosen escapees' state (Stage 21.4: no fragment ship,
				//mirrors spawnRailEscapeFlight). The non-escapees die with the
				//carrier — markNonEscapeesDestroyed disengages the whole source
				//roster afterwards so its row folds to CV 0.
				$chosenFighters = array();
				foreach ($virtuals as $v) {
					if ($v['fighter'] instanceof Fighter) $chosenFighters[] = $v['fighter'];
				}
				if (empty($chosenFighters)) return null;

				$flightName = self::dockedSplitName($entry);
				if ($flightName === null) $flightName = self::flightNameFor($phpclass, $carrier);
				$escapeFlight = self::spawnLaunchedKFlight($phpclass, $count, $flightName, $carrier, $spawnPos, $heading, $facing, $speed, $sourceFlight, $gamedata,
					Officers::officerAmong($sourceFlight, $chosenFighters, $gamedata->turn));
				if (!$escapeFlight) return null;

				//Copy the chosen escapees' ammo/damage/crit state onto the new
				//K-flight (same state-copy the rail-escape + partial-launch use).
				//A fighter officer among them goes too, his fighter first (OFFICERS_PLAN.md Stage 4).
				self::copyFlightAmmoEnhancements($sourceFlight, $escapeFlight, $gamedata);
				Officers::followFighter($sourceFlight, $escapeFlight, $chosenFighters, $gamedata);
				$targetFighters = array();
				foreach ($escapeFlight->systems as $f){ if ($f instanceof Fighter) $targetFighters[] = $f; }
				for ($i = 0; $i < count($chosenFighters); $i++){
					if (!isset($targetFighters[$i])) break;
					self::copyFighterStateToTarget($chosenFighters[$i], $targetFighters[$i], $escapeFlight, $gamedata);
				}

				self::applyEscapeCrits($escapeFlight, $gamedata);
				self::writeEscapeEventNote($carrier, $hangar, $escapeFlight, $count, 'split', $gamedata);
				return $escapeFlight;
			}
			//Linked flight missing — fall through to new-spawn.
		}

		//New-spawn path (anonymous orphan, auto-shuttle, or missing-linked-flight):
		//no source flight to copy state from, so spawn a fresh K-flight via the
		//shared spawner (Stage 21.4 — same no-split helper the partial path uses;
		//null source = no pointCostEnh carry, matching the old hand-rolled spawn).
		$flightName = self::flightNameFor($phpclass, $carrier);
		$flight = self::spawnLaunchedKFlight($phpclass, $count, $flightName, $carrier, $spawnPos, $heading, $facing, $speed, null, $gamedata);
		if (!$flight) return null;

		self::applyEscapeCrits($flight, $gamedata);
		self::writeEscapeEventNote($carrier, $hangar, $flight, $count, 'newspawn', $gamedata);
		return $flight;
	}

	/* Apply LaunchedThisTurn (-50 init next turn) to an escapee. UNLIKE
	 * applyLaunchCrits, this does NOT apply HangarOperations to the carrier:
	 * the carrier is dead, it can't take an initiative penalty. The flight
	 * gets the standard penalty so an escapee can't immediately seize the
	 * initiative on the turn after escaping. */
	private static function applyEscapeCrits($flight, TacGamedata $gamedata): void{
		if (!($flight instanceof FighterFlight)) return;
		$firstFighter = $flight->getSampleFighter();
		if (!$firstFighter) return;
		$crit = new LaunchedThisTurn(-1, $flight->id, $firstFighter->id, 'LaunchedThisTurn', $gamedata->turn, $gamedata->turn + 1);
		$crit->updated = true;
		$firstFighter->criticals[] = $crit;
	}

	/* For every dockedFlightId-linked stash entry on the destroyed carrier,
	 * disengage the source flight's fighters that did NOT escape (so the
	 * 0-CV fold in fleetList hides those rows). $escapeBuckets is keyed by
	 * "{hangarId}:{entryIdx}" and identifies which entries were resurrected
	 * (full escape — DON'T disengage; the source IS the escape flight).
	 *
	 * Partial-escape entries (Stage 21.4 no-split): the chosen escapees' state
	 * was copied onto a separate "<name> - Split" K-flight (spawnLaunchedKFlight).
	 * The source flight is NOT the escape flight and dies with the carrier, so
	 * disengage its ENTIRE roster here (CV → 0). No fragment ship is left behind;
	 * the escapees live only on the new K-flight. */
	private static function markNonEscapeesDestroyed($hangars, array $escapeBuckets, TacGamedata $gamedata): void{
		foreach ($hangars as $hangar) {
			if (!is_array($hangar->hangarUsage)) continue;
			foreach ($hangar->hangarUsage as $entryIdx => $entry) {
				if (!isset($entry['dockedFlightId'])) continue;
				$flightId = (int)$entry['dockedFlightId'];
				if ($flightId <= 0) continue;
				$flight = $gamedata->getShipById($flightId);
				if (!($flight instanceof FighterFlight)) continue;

				$key = (int)$hangar->id . ':' . (int)$entryIdx;
				$resurrected = false;
				if (isset($escapeBuckets[$key])) {
					$bucket = $escapeBuckets[$key];
					$sourceActive = $flight->countActiveCraft($gamedata->turn);
					$bucketCount = count($bucket['virtuals']);
					if ($bucketCount >= $sourceActive) {
						//Full extract via resurrect — source flight IS the
						//escape flight, already cleared $removed. Skip.
						$resurrected = true;
					}
				}
				if ($resurrected) continue;

				self::disengageFighters($flight, PHP_INT_MAX, $gamedata);
			}
		}
	}

	/* Which docked craft a candidate is, for counting them in and out of the escape log: its
	 * docked flight, or its class for an anonymous entry (no ship of its own to name). */
	private static function escapeGroupKey($virtual): string{
		return ((int)$virtual['flightId'] > 0) ? 'f' . (int)$virtual['flightId'] : 'c' . $virtual['phpclass'];
	}

	/* A destroyed carrier's escape in the combat log (bayLossLog): the roll, what flew free and what
	 * went down with the ship. Counts only the craft the roll counts (no default shuttles, no
	 * ShadowHangar fighters - buildEscapeCandidates), so it never discloses more of an enclosed bay
	 * than the public escapeTotal does. Once per carrier: the escapeRolled gate keeps a later sweep
	 * from reaching here. */
	private static function carrierEscapeLog(BaseShip $carrier, int $roll, bool $isJumpFailure, array $virtuals, array $escapes, TacGamedata $gamedata): void{
		$total = count($virtuals);
		if ($total <= 0) return;

		//Every candidate starts lost; each escape flight takes its craft back off its source.
		$groups = array();
		foreach ($virtuals as $v){
			$key = self::escapeGroupKey($v);
			if (!isset($groups[$key])){
				$flight = ((int)$v['flightId'] > 0) ? $gamedata->getShipById((int)$v['flightId']) : null;
				$groups[$key] = array('flight' => $flight, 'phpclass' => $v['phpclass'], 'lost' => 0);
			}
			$groups[$key]['lost']++;
		}
		$escaped = 0;
		$escapedParts = array();
		foreach ($escapes as $e){
			$escaped += $e['count'];
			if (isset($groups[$e['group']])) $groups[$e['group']]['lost'] -= $e['count'];
			$escapedParts[] = self::escapeLogPart($e['flight'], '', $e['count'], $carrier);
		}
		$lostParts = array();
		foreach ($groups as $g){
			if ($g['lost'] > 0) $lostParts[] = self::escapeLogPart($g['flight'], $g['phpclass'], $g['lost'], $carrier);
		}

		$opening = $isJumpFailure
			? "'s hangar is lost with the ship in the failed jump: $escaped of $total craft escaped."
			: "'s hangar crews scramble as the ship is destroyed (escape roll $roll on 1d20): $escaped of $total craft escaped.";
		self::bayLossLog($carrier, $opening, $escapedParts, $lostParts, 'the ship', $roll, $gamedata);
	}

	/* A bay's loss told in the combat log - a destroyed carrier (carrierEscapeLog), a Fighter Rail
	 * shed off a destroyed rail or structure block (escapeShedCraft), an enclosed bay destroyed on a
	 * carrier that survives (onHangarCriticalPhase), craft a damaged bay can no longer hold
	 * (evictCraftFromHangar). One entry per event: $opening, then who escaped,
	 * then what was lost with $lostWith. A log line wearing a fire order's clothes
	 * ([[howto_create_fire_orders]]): on the carrier's own RammingAttack, at itself, rolled = the d20
	 * (1 when the event has none) so the printed log keeps it, no shot - so no damage can ever link to
	 * it. 'HangarEscape' is in weaponManager.doShortLogText, so $opening continues the
	 * "FIRE: <carrier>" header with "'s", and in combatLog.STANDALONE_LOG_KINDS, so two of these on one
	 * carrier in one turn print as two entries. Every unit is a bare shiplink, coloured per reader by
	 * the client. Written only from the live Fire Phase advance (setCriticals), whose
	 * submitFireorders persists it. */
	private static function bayLossLog(?BaseShip $carrier, string $opening, array $escapedParts, $lostParts, string $lostWith, int $roll, TacGamedata $gamedata): void{
		$ram = $carrier->getSystemByName('RammingAttack');
		if (!$ram) return;

		$notes = $opening;
		if (!empty($escapedParts)) $notes .= '<br>Escaped: ' . implode(', ', $escapedParts) . '.';
		if (!empty($lostParts)) $notes .= '<br>Lost with ' . $lostWith . ': ' . implode(', ', $lostParts) . '.';

		$order = new FireOrder(-1, 'normal', $carrier->id, $carrier->id, $ram->id, -1, (int)$gamedata->turn, 1, 0, max(1, (int)$roll), 0, 0, 0, 0, 0, 'HangarEscape', 10000);
		$order->pubnotes = $notes;
		$order->addToDB = true;
		$ram->fireOrders[] = $order;
	}

	/* "<flight> (n)" as the bay-loss log lists it: a bare shiplink, or the class name for an
	 * anonymous entry (no ship of its own to name). */
	private static function escapeLogPart($flight, $phpclass, $count, ?BaseShip $carrier): string{
		$label = ($flight instanceof FighterFlight)
			? '<span class="shiplink" data-id="' . (int)$flight->id . '">' . $flight->name . '</span>'
			: self::flightNameFor($phpclass, $carrier);
		return $label . ' (' . (int)$count . ')';
	}

	/* Persist the escape roll on the carrier's primary hangar and write a
	 * single 'hangarEscapeRoll' note for replay. The in-memory $escapeRolled
	 * flag short-circuits future Pass 3 sweeps in this request; the note
	 * carries the same gate across requests via Hangar::onIndividualNotesLoaded. */
	private static function recordEscapeRoll(ShipSystem $primary, int $roll, int $maxEscape, int $totalDocked, array $escapedNames, BaseShip $carrier, TacGamedata $gamedata): void{
		$primary->escapeRolled = true;
		$primary->escapeRoll   = (int)$roll;
		$primary->escapeMax    = (int)$maxEscape;
		$primary->escapeTotal  = (int)$totalDocked;
		$primary->escapeNames  = $escapedNames;

		$payload = json_encode(array(
			'roll'  => (int)$roll,
			'max'   => (int)$maxEscape,
			'total' => (int)$totalDocked,
			'names' => $escapedNames,
			'turn'  => (int)$gamedata->turn,
		));
		$note = new IndividualNote(
			-1,
			$gamedata->id,
			$gamedata->turn,
			$gamedata->phase,
			$carrier->id,
			$primary->id,
			'hangarEscapeRoll',
			'Hangar escape roll',
			$payload
		);
		Manager::insertIndividualNote($note);
	}

	/* Per-escapee replay note. $kind ∈ {'resurrected', 'split', 'newspawn',
	 * 'railEvac'} for forensic clarity in DB inspection. */
	private static function writeEscapeEventNote($carrier, $hangar, $flight, int $count, string $kind, TacGamedata $gamedata): void{
		$note = new IndividualNote(
			-1,
			$gamedata->id,
			$gamedata->turn,
			$gamedata->phase,
			$carrier->id,
			$hangar->id,
			'hangarEscapeEvent',
			'Hangar craft escaped destroyed carrier',
			$flight->id . ':' . $flight->phpclass . ':' . $count . ':' . $kind
		);
		Manager::insertIndividualNote($note);
	}

}

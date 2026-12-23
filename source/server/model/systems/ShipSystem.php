<?php declare(strict_types=1);

class ShipSystem {
    public bool $jsClass = false;
    public bool $destroyed = false;
    public ?int $startArc = null;
    public ?int $endArc = null;
    public ?int $location = null; //0:primary, 1:front, 2:rear, 3:left, 4:right;
    public ?int $id = null;
    public $armour;
    public int|float|null $maxhealth = null;
    public ?int $powerReq = null;
    public $output;
    public ?string $name = null;
    public int|string|null $displayName = null;
    private ?ShipSystem $parentFighter = null; // reference to parent fighter for flight-based weapons -- GTS
	public $outputDisplay = ''; //if not empty - overrides default on-icon display text
    public ?string $outputType = null;
    public array $specialAbilities = array();
	public int|bool|null $specialAbilityValue = null;
    public array $damage = array();
    public int|float $outputMod = 0;
    public int|bool $boostable = false;
    public $boostEfficiency = null;
    public ?int $maxBoostLevel = null;
	//public $boostOtherPhases = array(); //To allow boosting in other Phases by listing phase numbers in this array. Not used anymore
	public bool $preFires = false; //Denotes whether weapon fires in pre-firing phase on normal firing phase
    public $power = array();
    public $fireOrders = array();
    public bool $canOffLine = false;
	public bool $fighter = false; //important for actual fighters

    public array $data = array();
    public array $critData = array();
    //public $destructionAnimated = false; //Not used anywhere, commented out.
    public ?string $imagePath = null;
    public ?string $iconPath = null;
    public int|float $critRollMod = 0; //penalty tu critical damage roll: positive means crit is more likely, negative less likely (for this system)
    
    protected array $possibleCriticals = array();

    /* ⭐ EXTRA criticals a player may AUTHOR on this system in the gamelobby, on top of
       what its own hit chart ($possibleCriticals above) can roll. A FLAT list of class
       names — no roll keys, because nothing rolls these:

           protected $preBattleCriticals = array('AmmoExplosion', 'ReducedArcs');

       Why it exists (user request 2026-08-08). Two gaps $possibleCriticals cannot fill:
         1. effects real battles produce through BESPOKE code and no hit chart lists —
            AmmoExplosion, OSATThrusterCrit, LimpetBore. They used to be reachable through
            the editor's "All" switch, back when that offered every storable class in the
            game; "All" is now a short curated general list
            (PreBattleDamage::$generalCriticals), so anything system-specific belongs here,
            on the system it is specific TO.
         2. FIGHTERS, which have no hit chart at all — see Fighter::$preBattleCriticals.

       ⚠️ Before adding a name, check the engine actually READS that critical in this
       system's context: `grep -rn 'hasCritical("Foo"' source/server`. Most criticals are
       scoped — PenaltyToHit and ReducedIniative are read off the ship's C&C, HalfEfficiency
       off a thruster — so a plausible-looking entry can store a wound that does nothing.

       PROTECTED like $possibleCriticals, and exposed only as the derived list below: these
       tables must not ride the static ship JSON (the generators json_encode the object) or
       stripForJson. The lobby gets them from systemCriticals.php. */
    protected array $preBattleCriticals = array('ArmorReduced');

    public bool $primary = false; //is this a core system?
    public bool $isPrimaryTargetable = false; //can this system be targeted by called shot if it's on PRIMARY?	
    public bool $isTargetable = true; //false means it cannot be targeted at all by called shots! - good for technical systems :)
    public ?string $hitChartName = null; //optional alias matched by hit chart entries in addition to displayName (getSystemsByNameLoc) - lets per-instance displayNames ('Orbital A') coexist with a shared chart entry ('Kirishiac Orbital')
    public bool $hideInShipWindow = false; //if true, system is omitted from ship-window icon grid (technical-only systems with no gameplay interaction)

    public bool $forceCriticalRoll = false; //true forces critical roll even if no damage was done
	
    public array $criticals = array();
	public bool $advancedArmor = false; //indicates that system has advanced armor
	public bool $hardAdvancedArmor = false; //indicates that system has hardened advanced armor
    
    protected array|ShipSystem|null $structureSystem = null;
    /* Stays PROTECTED, like $alwaysHideFireOrders and $hideFireOrdersFromEnemies above:
       a public property here serialises into every raw-embedded weapon object (a
       launcher's missileArray entries are json_encoded whole, not through stripForJson),
       so making it public put `survivesStructureDestruction:false` on every ammo entry of
       every gamedata poll. The gamelobby's damage preview needs it on the STATIC blueprint
       only, and gets it there through getSurvivesStructureDestruction() +
       ShipCompactor::annotateSystems - never through live gamedata. */
    protected bool $survivesStructureDestruction = false;

    /* OFFICERS_PLAN.md §4.4 - this system's last critical roll as array(turn, total), written by
       testCritical and read by Officers::rollKills: an officer posted here is killed by the post's
       own roll of 20 or more. PROTECTED for the reason above - no blueprint or payload may carry it.
       No dice are involved in keeping it, so no replay line moves. */
    protected ?array $lastCritRoll = null;

    //the total of this system's critical roll on $turn, or null when it made none
    public function getCritRollOnTurn(int $turn): ?int{
        if ($this->lastCritRoll === null || $this->lastCritRoll[0] !== (int)$turn) return null;
        return $this->lastCritRoll[1];
    }

    /* Does this system stay alive when its structure block is destroyed? Read by
       ShipCompactor so the lobby's pre-battle damage preview can mirror isDestroyed()'s
       structure cascade for it (the client's isDestroyed reads a server-computed boolean
       and never re-derives one). */
    public function getSurvivesStructureDestruction(): bool{
        return $this->survivesStructureDestruction;
    }

    /* Set it from OUTSIDE the class hierarchy - a SETTER rather than a public property,
       deliberately, so the flag keeps the serialisation properties documented above.
       Used by BaseShip::addSystem for hulls whose structure blocks are an outer RING
       around the systems rather than the compartment holding them (the Vree saucers -
       see $systemsSurviveStructureLoss in ShipClasses.php), where losing a block does not
       take its systems with it. A subclass that hard-codes `true` (the shield
       projections) is unaffected - nothing ever sets this to false. */
    public function setSurvivesStructureDestruction(bool $survives = true): void{
        $this->survivesStructureDestruction = (bool)$survives;
    }

    /* Carried by a Kirishiac Orbital (its weapon, Self Repair or refit module) - set by the orbital's
       wiring. Such a system is isTargetable = false by RULE (no called shots on orbital systems) but is
       still a real box, and the lobby's pre-battle damage pseudo-system test reads this to tell it from
       an ability (RammingAttack and friends). PROTECTED for the reason given on
       $survivesStructureDestruction above; reaches the static blueprint only, via
       ShipCompactor::annotateSystems. */
    protected bool $orbitalMounted = false;

    public function getOrbitalMounted(): bool{
        return $this->orbitalMounted;
    }

    public function setOrbitalMounted(bool $mounted = true): void{
        $this->orbitalMounted = (bool)$mounted;
    }

    /* The critical classes this system's hit chart can produce, flattened and deduped.
       $possibleCriticals stays PROTECTED - only the derived list is exposed, and only for
       the lobby's pre-battle crit picker (systemCriticals.php -> Manager::getSystemCriticals).
       Keys of the table are rolls, values are a class name or an array of them. */
    public function getPossibleCriticalTypes(): array{
        $out = array();
        foreach ($this->possibleCriticals as $value){
            foreach ((is_array($value) ? $value : array($value)) as $type){
                if (is_string($type) && $type !== '') $out[$type] = true;
            }
        }

        return array_keys($out);
    }

    /* SILENCE THIS SYSTEM'S CRITICAL CHART FROM OUTSIDE THE CLASS HIERARCHY
       (JUMP_GATES_PLAN.md section 2.5). A jump gate's Reactor rolls no criticals at all: the
       gate's whole damage model is the AMOUNT of damage on that Reactor - recharge time, hold
       cap, destruction - and not a table of named wounds. JumpgateCapital is a ship file and so
       cannot reach a protected property, hence a setter rather than making $possibleCriticals
       public - for exactly the reason its own comment gives, that these tables must never ride a
       payload or a static blueprint.

       Costs the static tree nothing: $possibleCriticals is protected and is not serialised, so a
       blueprint whose Reactor has been silenced encodes byte-for-byte as it did before.

       ⚠️ It does NOT touch $preBattleCriticals - what a battle can ROLL and what the lobby may
       AUTHOR are the two different questions getPreBattleCriticalTypes exists to keep apart.

       Returns $this so the one-liner form works: addPrimarySystem((new Reactor(...))->clear...()). */
    public function clearPossibleCriticals(): ShipSystem{
        $this->possibleCriticals = array();
        return $this;
    }

    /* What the lobby's pre-battle editor may OFFER on this system: the hit chart above
       PLUS $preBattleCriticals. Kept separate from getPossibleCriticalTypes(), which keeps
       meaning exactly "what this system's hit chart can roll" - the two questions are
       different and only one of them is a rules statement. */
    public function getPreBattleCriticalTypes(): array{
        $out = array();
        foreach ($this->getPossibleCriticalTypes() as $type) $out[$type] = true;
        foreach ($this->preBattleCriticals as $type){
            if (is_string($type) && $type !== '') $out[$type] = true;
        }

        return array_keys($out);
    }
	
    protected $parentSystem = null;
    protected ?BaseShip $unit = null; //unit on which system is mounted
	
	protected array $individualNotes = array();
	public string|bool|array $individualNotesTransfer = "";//variable for transferring individual notes from interface to server layer
	
	public int|float $repairPriority = 4;//priority at which system is repaired (by self repair system); higher = sooner; 0 indicates that system cannot be repaired

	/*additive: true means an UNRESTRICTED (whole-ship) Self Repair may NOT service this system - only a Self
	Repair whose repairRestrictedTo list names it may. Used for a DEPLOYED Kirishiac Heavy Orbital (orbital,
	weapon and its own attached Self Repair): out of the mother ship's reach, serviced only by its on-board SR.
	Default false = normal (any eligible SR may repair). Docked, the flag is cleared and the hull-wide SR resumes.*/
	public bool $privateRepairOnly = false;

	protected bool $doCountForCombatValue = true; //false means this system is skipped when evaluating ships' combat value!
	
	protected array $tagList = array(); //tags for TAG hit chart entry; REMEMBER TAGS SHOULD BE MADE USING CAPITAL LETTERS!

	/*additive: system belongs to ANOTHER section's structure block than the one it is displayed/located in
	(Kirishiac orbitals shown on the L/R sections while docking to the front/aft blocks). Default null = own
	location. Drives structureSystem assignment (destruction coupling) and SelfRepair's block check.*/
	public $structureHomeLocation = null;

	/*additive: side systems shown on a display-only Port/Stbd section (loc 3/4) that carries no
	Structure of its own (Vree/Mindrider side thrusters). Holds the adjacent quarter-structure
	section locations, e.g. array(31,32) for Port. On overkill the excess spills into whichever of
	those quarter Structures lies in the arc of the incoming shot (random if several) instead of
	dropping straight through to PRIMARY. Default null = normal flow. Consumed in
	Weapon::getArcOverkillStructure.*/
	public ?array $overkillArcStructures = null;

	protected int $calledShotBonus = 0;//Some systems, like Aegis Sensor Pod are easier to hit with called shots.
	protected bool $active = false;	//Needs to be passed to front end in stripForJson.  Denotes a system being active for any number of purposes / show as boosted
	protected bool $initializeOnLoad	= false; //Runs initialisationUpdate() immediately on page loading, useful for updating tooltips immediately.  Needs passed in strpForJson().

	/*A system MOUNTED BY AN ENHANCEMENT rather than by the hull's constructor (currently only
	  Extra Tendrils - Enhancements::addEnhancementSystems, which sets this on everything it
	  creates). It matters for one reason: such a system has NO entry in window.staticShips.

	  That bundle is built per phpclass from a pristine hull (ShipLoader::getShipsByClass, which
	  applies enhancement OPTIONS but never the enhancements themselves), and the client merges each
	  system's lean gamedata payload ONTO its blueprint entry, falling back to the payload alone when
	  there is no entry to merge (SystemFactory.createSystemsFromJson). stripForJson leans on that
	  merge heavily - it omits maxhealth, armour, location, arcs, displayName, iconPath and the rest,
	  because the blueprint already has them. With no blueprint, the payload IS the whole system,
	  so those fields have to be sent explicitly: see addBlueprintFieldsForJson below.*/
	public bool $addedByEnhancement = false;



public function getParentFighter(): ?ShipSystem {
    return $this->parentFighter;
}

public function setParentFighter(ShipSystem $fighter): void {
    $this->parentFighter = $fighter;
}





    function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float|null $output){
        if (ShipVariant::$building !== null) ShipVariant::$building->onNewSystem($this); //records the arguments it was made with
        $this->armour = $armour;
        $this->maxhealth = (int)$maxhealth;
        $this->powerReq = (int)$powerReq;
        $this->output = (int)$output;
    }

    public function stripForJson(): stdClass{
        $strippedSystem = new stdClass();
        $strippedSystem->id = $this->id;
        $strippedSystem->name = $this->name;

        // Optimization #2 and #4: Prune Historical Damage Entries and empty arrays
        if (!empty($this->damage)) {
            $currentTurn = TacGamedata::$currentTurn;
            // The client needs the immediate previous turn's damage for Replay Animations and the immediate Combat Log
            $thresholdTurn = $currentTurn - 1; 
            
            $newDamageArray = [];
            $sumDamage = 0;
            $sumArmour = 0;
            $lastDestroyed = false;
            $lastUndestroyed = false;
            $lastTurnDestroyed = 0;

            foreach ($this->damage as $entry) {
                /* JUMP_POINTS_PLAN.md Stage 6 - A HYPERSPACE JUMP IS NEVER AGGREGATED.
                 *
                 * The synthetic entry below sums damage and DROPS the damageclass (it becomes
                 * "Historical"), which is right for ordinary damage and silently wrong for this
                 * one: shipManager.hasJumpedNotDestroyed and BaseShip::hasHyperspaceJumpDamage
                 * both work by SUBTRACTING the HyperspaceJump entry from the total and asking
                 * whether what is left would have killed the unit. Fold it into the sum and there
                 * is nothing left to subtract, so a unit that left through a jump point read
                 * "Destroyed" (red) instead of "Jumped" (orange) from two turns after it jumped -
                 * on its own fleet-list row, in the replay, everywhere that asks.
                 *
                 * (The FLIGHTS docked inside a jumping carrier stayed orange throughout, because
                 * the server answers for them off the jump engine's own note, which no aggregation
                 * touches. That asymmetry was the tell.)
                 *
                 * Costs one extra damage entry per jumped unit for the rest of the game, which is
                 * as cheap as this gets: the unit is off the board and takes no further damage.
                 * JumpFailure is deliberately NOT exempted - that unit really was destroyed, and
                 * it is meant to count toward the total. */
                if ($entry->damageclass === 'HyperspaceJump') {
                    $newDamageArray[] = clone $entry;
                    continue;
                }

                // Aggregate any damage older than the required animation threshold
                if ($entry->turn < $thresholdTurn) {
                    $sumDamage += $entry->damage;
                    $sumArmour += $entry->armour;
                    
                    if ($entry->destroyed) {
                        $lastDestroyed = true;
                        $lastUndestroyed = false;
                        $lastTurnDestroyed = $entry->turn;
                    }
                    if ($entry->undestroyed) {
                        $lastDestroyed = false;
                        $lastUndestroyed = true;
                        // Turn destroyed tracking is only kept for actual destruction
                        // Undestroy clears it in the front-end, let's clear it here too just in case.
                        $lastTurnDestroyed = $entry->turn;
                    }
                } else {
                    // Current turn AND Previous turn damage entries are included in full for Replay Animations & Combat Log
                    $newDamageArray[] = clone $entry;
                }
            }

            // Provide the synthetic historical summary entry if relevant damages occurred
            if ($sumDamage != 0 || $lastDestroyed || $lastUndestroyed || $sumArmour != 0) {
                // We use the first entry as a base to clone from, ensuring properties exist
                $synthetic = clone $this->damage[0];
                $synthetic->id = -1;
                $synthetic->turn = $lastDestroyed ? $lastTurnDestroyed : ($thresholdTurn - 1);
                $synthetic->damage = $sumDamage;
                $synthetic->armour = $sumArmour;
                $synthetic->destroyed = $lastDestroyed;
                $synthetic->undestroyed = $lastUndestroyed;
                $synthetic->fireorderid = -1;
                $synthetic->pubnotes = "";
                $synthetic->damageclass = "Historical";
                $synthetic->shooterid = -1;
                $synthetic->weaponid = -1;
                
                array_unshift($newDamageArray, $synthetic);
            }
            
            if (!empty($newDamageArray)) {
                $strippedSystem->damage = $newDamageArray;
            }
        }
		//Don't send empty arrays in JSON payload
        if (!empty($this->criticals)) {
            $strippedSystem->criticals = array_map(function($crit) {
                $c = clone $crit;
                if ($c->param === null || $c->param === '') unset($c->param);
                //OFFICERS_PLAN.md Stage 24: which capture party a Breaching Expert sent is never sent (D4 - the officer stays hidden) - nor
                //(Stage 27) the pod a party left, which only an Expert Troop Leader's rules read
                else if (is_array($c->param)) unset($c->param[Officers::BREACH_PARTY_KEY], $c->param[Officers::TROOP_PARTY_KEY]);
                return $c;
            }, $this->criticals);
        }
        if (!empty($this->critData)) $strippedSystem->critData = $this->critData;
        if (!empty($this->power)) $strippedSystem->power = $this->power;
        if (!empty($this->specialAbilities)) $strippedSystem->specialAbilities = $this->specialAbilities;

        $strippedSystem->output = $this->output;
        if ($this->outputMod !== 0) $strippedSystem->outputMod = $this->outputMod;
        if ($this->destroyed) $strippedSystem->destroyed = $this->destroyed;
        if ($this->individualNotesTransfer !== '' && $this->individualNotesTransfer !== null) {
            $strippedSystem->individualNotesTransfer = $this->individualNotesTransfer;
        }

		//ship enhancements - check if this system is affected...
		$strippedSystem = Enhancements::addSystemEnhancementsForJSON($this->unit, $this, $strippedSystem);//modifies $strippedSystem object
		
		//Hyach Specialists sometimes require additional info to be sent to front end.
		$ship = $this->unit;
		if ($ship->getSystemByName("HyachSpecialists")){ //Does ship have Specialists system?
			$specialists = $ship->HyachSpecialists;
			$specAllocatedArray = $specialists->specAllocatedCount;
			foreach ($specAllocatedArray as $specsUsed=>$specValue){
				if ($specsUsed == 'Thruster'){
					$strippedSystem->boostEfficiency = $this->boostEfficiency; 				
				}		
			}
		}	

		if ($ship->getSystemByName("MindriderEngine")){ //Mind's Eye Contraction CAN increase armour!
			$strippedSystem->armour = $this->armour;
		}			
		
		if ($ship instanceof Mine && $ship->getCommandControl()){ 
			$strippedSystem->canOffline = $this->canOffLine; 		
		}

        return $strippedSystem;
    }

	/*The BLUEPRINT half of a system's client-side data - everything the static bundle would have
	  supplied, which stripForJson deliberately leaves out to keep gamedata polls small. Only ever
	  called for an $addedByEnhancement system (see that property for why it has no bundle entry);
	  an ordinary system must keep sending the lean payload.

	  Deliberately an explicit list rather than get_object_vars($this): several properties in scope
	  here are object references that would recurse ($unit, $structureSystem, $parentSystem) or
	  tables that must never ride a payload at all ($possibleCriticals / $preBattleCriticals - see
	  the notes on those). Fields stripForJson has already decided are left alone, so a live value
	  (a current outputDisplay, an enhancement-modified output) always wins over the static one.*/
	protected function addBlueprintFieldsForJson($strippedSystem){
		$blueprintFields = array(
			'jsClass', 'displayName', 'iconPath', 'imagePath', 'location', 'startArc', 'endArc',
			'armour', 'maxhealth', 'powerReq', 'outputType', 'outputDisplay', 'data',
			'boostable', 'boostEfficiency', 'maxBoostLevel', 'preFires', 'canOffLine', 'fighter',
			'primary', 'isPrimaryTargetable', 'isTargetable', 'hitChartName', 'hideInShipWindow',
			'forceCriticalRoll', 'advancedArmor', 'hardAdvancedArmor', 'critRollMod',
			'repairPriority', 'privateRepairOnly', 'structureHomeLocation', 'overkillArcStructures'
		);
		foreach ($blueprintFields as $field){
			if (isset($strippedSystem->$field)) continue; //never clobber what stripForJson already sent
			$strippedSystem->$field = $this->$field;
		}
		return $strippedSystem;
	}

	public function getCountForCombatValue(): bool{
		return $this->doCountForCombatValue;
	}
	
	public function addTag(string $tag): void{
		$tag = strtoupper($tag);
		$this->tagList[] = $tag;
	}
		
	/** The tags a TAG: hit chart entry finds this system by (beside its displayName). */
	public function getTags(): array{
		return $this->tagList;
	}

	public function checkTag(string $tag): bool{
		$toReturn = false;
		$tag = strtoupper($tag);
		if(in_array($tag,$this->tagList)) $toReturn = true;		
		return $toReturn;
	}

	public function checkforCalledShotBonus(): int{
		return 0;
	}

	/*true when the CURRENT VIEWER (the player this gamedata load / JSON build is for - gamedata
	is built and APCu-cached per player) may see this system's private state: the owner and
	their teammates. Used by stripForJson overrides to prune hidden orders (Kirishiac Orbital
	dock/deploy, Shading Field shading) from enemy payloads. Returns REVEALED when there is no
	viewer context (server-side turn processing, static ship generation) - so only ever use
	this to mask OUTGOING JSON, never in game logic.*/
	protected function isRevealedToCurrentViewer(): bool{
		if (TacGamedata::$currentForPlayer === null) return true; //no viewer context
		$ship = $this->getUnit();
		if ($ship === null) return true;
		if ($ship->userid == TacGamedata::$currentForPlayer) return true; //owner
		if (TacGamedata::$currentForPlayerTeam !== null && $ship->team == TacGamedata::$currentForPlayerTeam) return true; //teammate
		return false;
	}

	/*isRevealedToCurrentViewer() widened by the post-mortem. Gate for the masks that hide standing
	LOGISTICS state - AmmoMagazine's ordnance load, Hangar contents and queued launch/dock orders -
	as opposed to a single turn's orders. The distinction matters because an ammo count never becomes
	public with age the way a resolved fire order does, so those masks deliberately also run on the
	replay path; without a FINISHED exemption they would never let go, and the post-mortem of a
	completed game is exactly where players want to see what the other side was actually carrying.
	Same "no viewer context = reveal" contract as its parent: only ever mask OUTGOING JSON with it.*/
	protected function isDisclosedToCurrentViewer(): bool{
		if (TacGamedata::$currentGameFinished) return true; //game over - nothing left to hide
		return $this->isRevealedToCurrentViewer();
	}

	/*hit allocation sub-roll hook: a system chosen by hit allocation (chart, dice or called shot)
	may redirect the hit elsewhere - roll its own sub-chart (Kirishiac Orbital) or divert to
	Structure while stowed. Default: the hit stays where it landed.
	Consumed at the end of BaseShip::getHitSystem.*/
	public function resolveSubHitChart(): ?ShipSystem{
		return $this;
	}

	/*overkill redirect hook, consumed in Weapon::getOverkillSystem when the damaged system is
	destroyed: null = normal flow (section Structure), a system = redirect overkill there
	(Antigravity Beam -> its Orbital), false = overkill is lost entirely (deployed Kirishiac
	Orbital - excess damage dissipates into space rather than hitting the ship)*/
	public function getOverkillDestination(?BaseShip $target): bool|ShipSystem|null{
		return null;
	}

	/*called-shot fire control override: non-null forces the given fireControl index (0=fighter)
	when this system is the target of a called shot - Kirishiac Orbitals are "targeted as if
	they were fighters". Consumed in Weapon hit chance calculation and client
	weaponManager.computeFireControl.*/
	public function getFireControlIndexOverride(): ?int{
		return null;
	}

	/*flat target profile override: non-null means a called shot at this system resolves against
	this profile INSTEAD of the ship's bearing profile, with no called-shot penalty or bonus -
	Kirishiac Orbitals are "targeted as if they were fighters" (standard 8, Light 7, Heavy 10).
	Consumed in Weapon::calculateHitBase and client weaponManager (calculateHitChange /
	computeShotModifiers, via the targetProfile JSON field).*/
	public function getTargetProfileOverride(): ?int{
		return null;
	}

	public function doIndividualNotesTransfer(){//optionally to be redefined if system can receive any private data from front endthat need immediate attention		
	}

	/*//Not currently used
	public function doIndividualNotesTransferGD($gamedata){
	}		
	*/

    public function onConstructed(?BaseShip $ship, int|float|null $turn, int|float|null $phase): void{
        if($ship->getAdvancedArmor()==true){
            $this->advancedArmor = true;
        }
        if($ship->getHardAdvancedArmor()==true){  // GTS Hardened Advanced Armor
            $this->hardAdvancedArmor = true;
        }
        $loc = $this->getStructureLocation();
        if (is_array($loc)) {
            $this->structureSystem = array();
            foreach ($loc as $l) {
                $this->structureSystem[] = $ship->getStructureSystem($l);
            }
        } else {
            $this->structureSystem = $ship->getStructureSystem($loc);
        }
        $this->effectCriticals();
        $this->destroyed = $this->isDestroyed();
    }
    
	public function setStructureHome(int|array $location): void{
		$this->structureHomeLocation = $location;
	}

    /*the section whose structure block this system belongs to - usually its own location,
    unless $structureHomeLocation redirects it (systems displayed apart from their block)*/
    public function getStructureLocation(): int|array|null{
        return ($this->structureHomeLocation !== null) ? $this->structureHomeLocation : $this->location;
    }

    /* Hangar Ops: per-turn hook for a subsystem of a flight sitting docked
     * in a hangar. Driven by HangarOps::serviceDockedFlights (from
     * Hangar::criticalPhaseEffects) for every subsystem of every flight
     * docked a FULL turn. Default no-op; Weapon overrides it to reload ammo
     * (gated on $reloadable). $carrier/$hangar give the rearm context for
     * future rules (e.g. carrier-owned replacement ammo).
     */
    public function whileDocked(BaseShip $flight, BaseShip $carrier, ShipSystem $hangar, TacGamedata $gamedata): void{ }
	
	public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void{
	    	    
	    if ($this->isDestroyed()){ // no point if the system is actually destroyed already - but a Sabotage party aboard it has to go somewhere
	    	$this->sabotageTargetsLost($ship, $gamedata);
	    	return;
	    }
	    			
	    foreach ($this->criticals as $critical) {
	    	  	
	    //Limpet Bore criticals 	    	
	    	if ($critical->phpclass == "LimpetBore" && $critical->turn <= $gamedata->turn) {//Has Limpet Bore crit AND active.
				$this->doLimpetBore($critical, $ship, $gamedata);
			}
			
		//Marine Mission-related Criticals:		
			//Sabotage/Wreak Havoc criticals  	    	
			$missionEnded = ($critical->turnend != 0 && $critical->turnend <= $gamedata->turn); //ended earlier in this phase (e.g. back to its pod at a capture): no more action
			if (($critical->phpclass == "Sabotage" || $critical->phpclass == "SabotageElite") && $critical->turn <= $gamedata->turn && !$missionEnded){//Sabotage crit AND active	
				if($this instanceof CnC){//Sabotage crit has been placed on CnC, therefore they are trying to sabotage the ship generally via Wreak Havoc.
					$this->doWreakHavocMission($critical, $ship, $gamedata);
				}else{//Not CnC, so marines have been targeted by Called Shot at a specific system.
					if(!$this->isDestroyed()){//Only continue sabotage if system is not destroyed by other sabotages.
						$this->doSabotageMission($critical, $ship, $gamedata);					
					}else{//System has sabotage mission AND system is now destroyed (by another party this phase): back to a pod, else on to Wreak Havoc.
						$this->sabotageTargetLost($critical, $ship, $gamedata);
					}
				}
			}				
			//Capture Ship criticals  	    	
			if (($critical->phpclass == "CaptureShip" || $critical->phpclass == "CaptureShipElite") && $critical->turn <= $gamedata->turn && !$missionEnded){//CaptureShip crit AND active
				$this->doCaptureMission($critical, $ship, $gamedata);
			}				
			//Rescue Mission criticals  	    	
			if (($critical->phpclass == "RescueMission" || $critical->phpclass == "RescueMissionElite") && $critical->turn <= $gamedata->turn && !$missionEnded){//RescueMission crit AND active
				$this->doRescueMission($critical, $ship, $gamedata);	
			}//endof Marine Mission criticals
																
		} //End of search for specific Critical effects		
			
	} //Endof criticalPhaseEffects - A hook for special effects that should happen in Critical phase/end of turn


	public function doLimpetBore(Critical $critical, BaseShip $ship, TacGamedata $gamedata): void{
	    			
		$explodeRoll = Dice::d(10);
		$turnsAttached = $gamedata->turn - $critical->turn;
		$explodesOn = 7 - $turnsAttached;	//Initial success chance is 7 on a d10, improved by -1 for each turn Limpet is attached.				
		$explodechance = (11 - $explodesOn) * 10;	//For fireorder to display correct % in combat log.			           

		$rammingSystem = $ship->getSystemByName("RammingAttack");
		$newFireOrder = null;
		
		    if ($rammingSystem) { // actually exists! - it should on every ship!
		        $shotsHit = 0;
			        if ($explodeRoll >= $explodesOn) { // actual explosion
			            $shotsHit = 1;
			    	}
				    	
		        $newFireOrder = new FireOrder(
		            -1, "normal", $ship->id, $ship->id,
		            $rammingSystem->id, -1, $gamedata->turn, 1,
		            $explodechance, $explodeRoll*10, 1, $shotsHit, 0,
		            0, 0, 'LimpetBore', 10000
		        );
		        $newFireOrder->pubnotes = "<br>Limpet Bore attempts to damage " . $this->displayName ."!  Needed: $explodesOn, Rolled: $explodeRoll.";
		        $newFireOrder->addToDB = true;
		        $rammingSystem->fireOrders[] = $newFireOrder;
		    }

		    if ($explodeRoll >= $explodesOn) { // actual explosion	      
		        $maxDamage = $this->getRemainingHealth();
		        $damageDealt = Dice::d(10, 2) + 10;
				$damageCaused = min($damageDealt, $maxDamage); //Don't cause more damage than system's health remaining.
				    
			    if ($damageDealt >= $maxDamage){	//Deals enough to destroy system	        
			        $damageEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $this->id, $damageCaused, 0, 0, -1, true, false, "", "LimpetBore");
			        $damageEntry->updated = true;
			        $this->damage[] = $damageEntry;
			    }else{ //Not enough to destroy, just damage system instead.
			        $damageEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $this->id, $damageCaused, 0, 0, -1, false, false, "", "LimpetBore");
			        $damageEntry->updated = true;
			        $this->damage[] = $damageEntry;
			        $crits = array(); 
					$crits = $this->testCritical($ship, $gamedata, $crits); //Damage caused, need to force critical test outside normal routine
					        
			        $critical->turnend = $gamedata->turn;//End Limpet Bore crit this turn, it blew up!
					$critical->forceModify = true; //actually save the change.
					$critical->updated = true; //actually save the change cd!	        	      	
			    }
					        
			    if ($rammingSystem) { // add extra data to damage entry - so the firing order can be identified!
			        $damageEntry->shooterid = $ship->id; // additional field
			        $damageEntry->weaponid = $rammingSystem->id; // additional field
			    }
		 	 }

		    if ($explodeRoll < $explodesOn) {
				if ($turnsAttached >= 4){ //After initial +4 attempts Limpet Bore drops off / fails.
					$critical->turnend = $gamedata->turn;//End Limpet Bore crit this turn
					$critical->forceModify = true; //actually save the change.
					$critical->updated = true; //actually save the change cd!
				}
			}		
	}//endof doLimpetBore()	

	public function getMarineRollMod(Critical $critical, BaseShip $ship, TacGamedata $gamedata): int|float{
	
		$rollMod = 0;//Modify based on different factors. 		

		if(($critical->phpclass == "SabotageElite" || $critical->phpclass == "CaptureShipElite" || $critical->phpclass == "RescueMissionElite") && $critical->turn <= $gamedata->turn) $rollMod -= 1; //If attacking Marines are Elite, easier to complete missions
		if($ship->faction == "Narn Regime" || $ship->faction == "Gaim Intelligence" )	$rollMod += 1; //Certain factions defend harder!
					
		foreach ($ship->enhancementOptions as $enhancement) {//ID,readableName,numberTaken,limit,price,priceStep
			$enhID = $enhancement[0];
			$enhCount = $enhancement[2];		        
				if($enhCount > 0) {		            
					if ($enhID == 'ELITE_CREW') $rollMod += $enhCount;	//Elite Crews are better at defending.
					if ($enhID == 'POOR_CREW') $rollMod -= $enhCount; //Poor Crews are worse.
		        	if ($enhID == 'MARK_FERV') $rollMod += $enhCount; //Markab Fervor causes defenders to fight harder.
				}
		}
		$rollMod += Officers::boardingShift($ship); //An Expert Security Officer moves every boarding roll 2 in the defender's favour.
		if (TacGamedata::$officersPresent) $rollMod += Officers::troopPartyRollMod($critical, $gamedata); //an Expert Troop Leader's pod, or his ship's (OFFICERS_PLAN.md Stage 27)
		
		//Capture Ship missions chances of getting 'caught' doesn't increase every two turns, they are in open battle from the start!
		if(!($critical->phpclass == "CaptureShip" || $critical->phpclass == "CaptureShipElite") && $critical->turn <= $gamedata->turn){
			$turnsAttempted = $gamedata->turn - $critical->turn;							
			$rollMod += floor($turnsAttempted/2);//If marines have been trying sabotage or a rescue for a while, increase roll by 1 every two turns.
		}
			
		return $rollMod;
	
	}//endof getMarineRollMod	

	public function initMarineMission(Critical $critical, BaseShip $ship, TacGamedata $gamedata, string $name, bool $checkCaptured = true): ?FireOrder {
		if ($checkCaptured) {
			$cnc = $ship->getSystemByName("CnC");
			if ($cnc) {
				foreach ($cnc->criticals as $critDisabled) {
					if ($critDisabled->phpclass == "ShipDisabled" && $critDisabled->turn <= $gamedata->turn) {
						return null; // Already captured, no more work here.
					}
				}
			}
		}

		$rammingSystem = $ship->getSystemByName("RammingAttack");
		if (!$rammingSystem) return null; // Should not happen on ships.

		$newFireOrder = new FireOrder(
			-1, "normal", $ship->id, $ship->id,
			$rammingSystem->id, -1, $gamedata->turn, 1,
			100, 100, 1, 1, 0,
			0, 0, $name, 10000
		);

		$newFireOrder->addToDB = true;
		$rammingSystem->fireOrders[] = $newFireOrder;

		return $newFireOrder;
	}

	public function endMarineMission(Critical $critical, TacGamedata $gamedata, ?FireOrder $fireOrder = null, string $note = ""): void {
		$critical->turnend = $gamedata->turn;
		$critical->forceModify = true;
		$critical->updated = true;
		if ($fireOrder && $note) {
			$fireOrder->pubnotes .= $note;
		}
	}

	public function applyMarineDamage(BaseShip $ship, TacGamedata $gamedata, ShipSystem $targetSystem, int|float $damageAmount, ?string $missionName, ?FireOrder $fireOrder): bool {
		$maxDamage = $targetSystem->getRemainingHealth();
		$damageCaused = min($damageAmount, $maxDamage);
		$systemDestroyed = ($damageAmount >= $maxDamage);

		$damageEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $targetSystem->id, $damageCaused, 0, 0, -1, $systemDestroyed, false, "", $missionName);
		$damageEntry->updated = true;
		
		$rammingSystem = $ship->getSystemByName("RammingAttack");
		if ($rammingSystem) {
			$damageEntry->shooterid = $ship->id;
			$damageEntry->weaponid = $rammingSystem->id;
		}

		$targetSystem->damage[] = $damageEntry;

		if (!$systemDestroyed) {
			$crits = array();
			$targetSystem->testCritical($ship, $gamedata, $crits);
		}

		return $systemDestroyed;
	}

	public function returnMarines(TacGamedata $gamedata, BaseShip $ship, $podInfo): bool {
		if (!$podInfo || !is_array($podInfo)) return false;

		$shooterId = (int)$podInfo['id'];
		$userid = $podInfo['userid'];
		$team = $podInfo['team'];

		// 1. Try to find the original pod first (Priority)
		$originalPod = $gamedata->getShipById($shooterId);
		if ($originalPod && !$originalPod->isDestroyed() && $originalPod->team == $team && isset($originalPod->attached[$ship->id])) {
			if ($this->incrementMarineAmmo($originalPod, $gamedata)) return true;
		}

		// 2. Identify all other attached ships for fallback
		$attachedSameUser = array();
		$attachedSameTeam = array();

		foreach ($ship->hasAttached as $attachedShipId => $loc) {
			if ($attachedShipId == $shooterId) continue; // Skip as already checked in step 1

			$attachedShip = $gamedata->getShipById($attachedShipId);
			if (!$attachedShip || $attachedShip->isDestroyed()) continue;

			if ($attachedShip->userid == $userid && $attachedShip->team == $team) {
				$attachedSameUser[] = $attachedShip;
			} else if ($attachedShip->team == $team) {
				$attachedSameTeam[] = $attachedShip;
			}
		}

		// 3. Fallback Priority 1: Same User's pods attached to this ship
		foreach ($attachedSameUser as $fallbackShip) {
			if ($this->incrementMarineAmmo($fallbackShip, $gamedata)) return true;
		}

		// 4. Fallback Priority 2: Any Team pod attached to this ship
		foreach ($attachedSameTeam as $fallbackShip) {
			if ($this->incrementMarineAmmo($fallbackShip, $gamedata)) return true;
		}

		return false;
	}

	private function incrementMarineAmmo(BaseShip $pod, TacGamedata $gamedata): bool {
		// If it is a fighter flight, the Marines system is on individual fighters
		if ($pod instanceof FighterFlight) {
			foreach ($pod->systems as $fighter) {
				if ($fighter instanceof Fighter && !$fighter->isDestroyed()) {
					foreach ($fighter->systems as $system) {
						if ($system->name == "Marines") {
							$system->ammunition++;
							Manager::updateAmmoInfo($pod->id, $system->id, $gamedata->id, $system->firingMode, $system->ammunition, $gamedata->turn);
							return true;
						}
					}
				}
			}
		} else {
			// Normal ship
			foreach ($pod->systems as $system) {
				if ($system->name == "Marines") {
					$system->ammunition++;
					Manager::updateAmmoInfo($pod->id, $system->id, $gamedata->id, $system->firingMode, $system->ammunition, $gamedata->turn);
					return true;
				}
			}
		}
		return false;
	}

	public function doWreakHavocMission(Critical $critical, BaseShip $ship, TacGamedata $gamedata): void{
		$newFireOrder = $this->initMarineMission($critical, $ship, $gamedata, 'WreakHavoc');
		if (!$newFireOrder) return;

		$rollMod = $this->getMarineRollMod($critical, $ship, $gamedata);					    			
		$wreakHavocRoll = max(0, Dice::d(10) + $rollMod);

		switch (true) {
			case ($wreakHavocRoll <= 1): //Damage to a random primary system.
				$rammingSystem = $ship->getSystemByName("RammingAttack");
				do {
					$attackedSystem = $ship->getHitSystem($ship, $newFireOrder, $rammingSystem, $gamedata, 0);
				} while ($attackedSystem instanceof Structure);
	
				$damageDealt = Dice::d(6, 1);
				$damageDealt = min($damageDealt, $attackedSystem->getRemainingHealth()); //the hit system's, not this C&C's				
				$newFireOrder->pubnotes .= "<br>Roll(Mod): $wreakHavocRoll($rollMod) - WREAK HAVOC - A marine unit deals $damageDealt damage to the " . $attackedSystem->displayName .".";
				$this->applyMarineDamage($ship, $gamedata, $attackedSystem, $damageDealt, 'WreakHavoc', $newFireOrder);
				break;

			case ($wreakHavocRoll == 2): //Reduce initiative next turn.
				$cnc = $ship->getSystemByName("CnC");
				$effectInitiative = Dice::d(6,1);
				$newFireOrder->pubnotes .= "<br>Roll(Mod): $wreakHavocRoll($rollMod) - WREAK HAVOC - Marines disrupt internal operations, initiative reduced by " . ($effectInitiative * 5) . " next turn.";						
				if ($cnc) {
					for ($i=1; $i<=$effectInitiative; $i++) {
						$this->addCritical($ship->id, 'tmpinidown', $gamedata);
					}				
				}		
				break;

			case ($wreakHavocRoll == 3): //Reduce EW next turn
				$scanner = $ship->getSystemByName("Scanner");
				$effectSensors = Dice::d(3,1);
				$newFireOrder->pubnotes .= "<br>Roll(Mod): $wreakHavocRoll($rollMod) - WREAK HAVOC - Marine set up a jamming device, EW reduced by $effectSensors next turn.";						
				if ($scanner) {
					for ($i=1; $i<=$effectSensors; $i++) {
						$crit = new OutputReduced1(-1, $ship->id, $scanner->id, 'OutputReduced1', $gamedata->turn+1, $gamedata->turn+1); 
						$crit->updated = true;
						$scanner->criticals[] = $crit;
					}				
				}
				break;

			case ($wreakHavocRoll == 4): //reduce thrust next turn
				$newFireOrder->pubnotes .= "<br>Roll(Mod): $wreakHavocRoll($rollMod) - WREAK HAVOC - Marines sabotage engine conduits, thrust reduced next turn.";
				if ($ship->gravitic || $ship instanceof OSAT) {
					$newFireOrder->pubnotes .= " No effect on this vessel.";
					return;
				}
				$engine = $ship->getSystemByName("Engine");
				$effectEngine = Dice::d(3,1);
				if ($engine) {
					for ($i=1; $i<=$effectEngine; $i++) {
						$crit = new OutputReduced1(-1, $ship->id, $engine->id, 'OutputReduced1', $gamedata->turn+1, $gamedata->turn+1); 
						$crit->updated = true;
						$engine->criticals[] = $crit;
					}				
				}												
				break;

			case ($wreakHavocRoll == 5): //Increase hit profile next turn
				$newFireOrder->pubnotes .= "<br>Roll(Mod): $wreakHavocRoll($rollMod) - WREAK HAVOC - Marines place a signal emitter on target ship, its defence profile is increased by 5% next turn.";				
				$cnc = $ship->getSystemByName("CnC");				
				if ($cnc) {
					$crit = new ProfileIncreased(-1, $ship->id, $cnc->id, 'ProfileIncreased', $gamedata->turn+1, $gamedata->turn+1);
					$crit->updated = true;
					$cnc->criticals[] = $crit;					
				}							
				break;
									
			case ($wreakHavocRoll >= 6 && $wreakHavocRoll <= 8): //No effect this turn
				$newFireOrder->pubnotes .= "<br>Roll(Mod): $wreakHavocRoll($rollMod) - WREAK HAVOC - Marine fail to sabotage ship this turn. They will try again next turn.";
				break;

			case ($wreakHavocRoll >= 9): //Eliminated
				$this->endMarineMission($critical, $gamedata, $newFireOrder, "<br>Roll(Mod): $wreakHavocRoll($rollMod) - WREAK HAVOC - Marines eliminated whilst attempting to sabotage enemy ship.");
				if (TacGamedata::$officersPresent) Officers::troopPartyLost($critical, $gamedata, true); //no escape on Wreak Havoc (Stage 27)
				break;
		}
	}



	public function doSabotageMission(Critical $critical, BaseShip $ship, TacGamedata $gamedata): void{
		$newFireOrder = $this->initMarineMission($critical, $ship, $gamedata, 'Sabotage');
		if (!$newFireOrder) return;

		$rollMod = $this->getMarineRollMod($critical, $ship, $gamedata);						    			
		$sabotageRoll = max(0, Dice::d(10) + $rollMod);

		$damageDealt = 0;
		$eliminated = false;
		$canMoveToCnC = false;
		$msg = "";

		if ($sabotageRoll <= 1) {
			$damageDealt = Dice::d(6, 3) + 2;
			$damageDealt = min($damageDealt, $this->getRemainingHealth());			
			$canMoveToCnC = true;
			$msg = "causes $damageDealt damage";
		} else if ($sabotageRoll <= 3) {
			$damageDealt = Dice::d(6, 1) + 2;
			$damageDealt = min($damageDealt, $this->getRemainingHealth());
			$canMoveToCnC = true;
			$msg = "causes $damageDealt damage";
		} else if ($sabotageRoll <= 5) {
			$damageDealt = Dice::d(6, 1) + 2;
			$damageDealt = min($damageDealt, $this->getRemainingHealth());			
			$eliminated = true;
			$msg = "causes $damageDealt damage, but is eliminated.";
		} else if ($sabotageRoll <= 8) {
			$newFireOrder->pubnotes .= "<br>Roll(Mod): $sabotageRoll($rollMod) - SABOTAGE - Marine unit fails to damage " . $this->displayName . ". They will try again next turn.";
			return;
		} else {
			$eliminated = true;
			$msg = "is eliminated.";
		}

		$newFireOrder->pubnotes .= "<br>Roll(Mod): $sabotageRoll($rollMod) - SABOTAGE - A marine unit $msg";

		if ($damageDealt > 0) {
			$destroyed = $this->applyMarineDamage($ship, $gamedata, $this, $damageDealt, 'Sabotage', $newFireOrder);
			if ($destroyed && $canMoveToCnC) {
				if ($this->returnMarines($gamedata, $ship, $critical->param)) {
                    $newFireOrder->pubnotes .= " and returns to a friendly pod.";
                    $this->endMarineMission($critical, $gamedata);
                    return;
                }

				$cnc = $ship->getSystemByName("CnC");				
				if ($cnc) {
					$critClass = ($critical->phpclass == "SabotageElite") ? 'SabotageElite' : 'Sabotage';
					$wreackCrit = new $critClass(-1, $ship->id, $cnc->id, $critClass, $gamedata->turn+1);
					$wreackCrit->param = $critical->param; // Pass on the pod info!
					$wreackCrit->updated = true;
					$cnc->criticals[] = $wreackCrit;
                    $newFireOrder->pubnotes .= " and switches to Wreak Havoc mission.";
				}
				$this->endMarineMission($critical, $gamedata); // Terminate this specific system sabotage, moved to CnC.
				return;
			}else{
				if ($sabotageRoll <= 5 && ($sabotageRoll >= 4)){
				//No extra note here, Marines were eliminated.
				}else{				
					$newFireOrder->pubnotes .= " and will continue sabotage operations next turn.";
				}
			}
		}

		if ($eliminated) {
			$this->endMarineMission($critical, $gamedata);
			if (TacGamedata::$officersPresent) Officers::troopPartyLost($critical, $gamedata); //his pod's Expert Troop Leader's escape roll (Stage 27)
		}
	}
	
		

	/* A Sabotage party aboard a system that is already destroyed - by other fire before its roll, or by another party earlier this phase - has
	   nothing left to sabotage (user request 2026-10-23, OFFICERS_PLAN.md §9.34): back to an attached pod that can take it (returnMarines - its own
	   pod first, then its player's, then its team's), and only with none on to the C&C, Wreak Havoc from the next turn, its pod's info passed on - as
	   doSabotageMission does when a party destroys its own target. Either way its sabotage critical ends here. A destroyed C&C's own Wreak Havoc
	   parties are not this. */
	public function sabotageTargetsLost(BaseShip $ship, TacGamedata $gamedata): void{
		if ($this instanceof CnC) return;
		foreach ($this->criticals as $critical){
			if (($critical->phpclass == "Sabotage" || $critical->phpclass == "SabotageElite") && $critical->turn <= $gamedata->turn
				&& ($critical->turnend == 0 || $critical->turnend > $gamedata->turn)) {
				$this->sabotageTargetLost($critical, $ship, $gamedata);
			}
		}
	}

	public function sabotageTargetLost(Critical $critical, BaseShip $ship, TacGamedata $gamedata): void{
		$newFireOrder = $this->initMarineMission($critical, $ship, $gamedata, 'Sabotage');
		if (!$newFireOrder) return; //the ship is captured already
		$this->endMarineMission($critical, $gamedata);
		$newFireOrder->pubnotes .= "<br>SABOTAGE - Marine attempted to damage " . $this->displayName . ", but it was already destroyed.";
		if ($this->returnMarines($gamedata, $ship, $critical->param)) {
			$newFireOrder->pubnotes .= " The marine unit returns to a friendly pod.";
			return;
		}
		$cnc = $ship->getSystemByName("CnC");
		if (!$cnc) return;
		$critClass = ($critical->phpclass == "SabotageElite") ? 'SabotageElite' : 'Sabotage';
		$wreackCrit = new $critClass(-1, $ship->id, $cnc->id, $critClass, $gamedata->turn+1); //Takes effect next turn.
		$wreackCrit->param = $critical->param; // Pass on the pod info!
		$wreackCrit->updated = true;
		$cnc->criticals[] = $wreackCrit;
		$newFireOrder->pubnotes .= " No pods available, the marine unit switches to Wreak Havoc.";
	}


	public function doCaptureMission(Critical $critical, BaseShip $ship, TacGamedata $gamedata): void{ 
		$rammingSystem = $ship->getSystemByName("RammingAttack");
		if ($rammingSystem) {
			foreach ($rammingSystem->fireOrders as $fo) {
				if ($fo->turn == $gamedata->turn && $fo->damageclass == 'Capture') {
					return; // Already resolved this turn!
				}
			}
		}

		$cnc = $ship->getSystemByName("CnC");
		if (!$cnc) return;

		$attackers = array();
		foreach ($cnc->criticals as $crit) {
			if (($crit->phpclass == "CaptureShip" || $crit->phpclass == "CaptureShipElite") && $crit->turn <= $gamedata->turn && ($crit->turnend == 0 || $crit->turnend > $gamedata->turn)) {
				$attackers[] = $crit;
			}
		}

		if (empty($attackers)) return;

		$currentMarines = $ship->howManyMarines(); 

		$newFireOrder = $this->initMarineMission($critical, $ship, $gamedata, 'Capture');
		if (!$newFireOrder) return;

		$attackerHits = 0;
		foreach ($attackers as $attacker) {
			$rollMod = $this->getMarineRollMod($attacker, $ship, $gamedata);
			//A Breaching Expert's capture party attacks three times on its first turn aboard - still one attacker to the defenders (OFFICERS_PLAN.md Stage 24)
			for ($attack = Officers::captureRolls($attacker, $gamedata); $attack > 0; $attack--) {
				$roll = Dice::d(10);
				$modifiedRoll = $roll + $rollMod;
				if ($modifiedRoll <= 5) {
					$attackerHits++;
				}
			}
		}

		$defenderRollMod = 0;
		if ($ship->faction == "Narn Regime" || $ship->faction == "Gaim Intelligence") $defenderRollMod -= 1;
		foreach ($ship->enhancementOptions as $enhancement) {
			$enhID = $enhancement[0];
			$enhCount = $enhancement[2];
			if ($enhCount > 0) {
				if ($enhID == 'ELITE_CREW') $defenderRollMod -= $enhCount;
				if ($enhID == 'POOR_CREW') $defenderRollMod += $enhCount;
				if ($enhID == 'MARK_FERV') $defenderRollMod -= $enhCount;
			}
		}
		$defenderRollMod -= Officers::boardingShift($ship); //An Expert Security Officer helps his own defenders too (lower is better for them).

		$defenderHits = 0;
		for ($i = 0; $i < $currentMarines; $i++) {
			$roll = Dice::d(10);
			$modifiedRoll = $roll + $defenderRollMod;
			if ($modifiedRoll <= 5) {
				$defenderHits++;
			}
		}

		$attackerHits = min($attackerHits, $currentMarines);
		$defenderHits = min($defenderHits, count($attackers));

		$newFireOrder->pubnotes .= "<br><b>Boarding Combat Summary: </b>" . count($attackers) . " attackers eliminated $attackerHits defender(s). $currentMarines defenders eliminated $defenderHits attacker(s).";

		// Eliminate defenders
		for ($i = 0; $i < $attackerHits; $i++) {
			if ($currentMarines > 0) {
				$this->addCritical($ship->id, 'DefenderLost', $gamedata);
				$currentMarines--;
			}
		}

		// Eliminate attackers
		for ($i = 0; $i < $defenderHits; $i++) {
			if (count($attackers) > 0) {
				$killedAttacker = array_pop($attackers);
				$this->endMarineMission($killedAttacker, $gamedata);
				if (TacGamedata::$officersPresent) Officers::troopPartyLost($killedAttacker, $gamedata); //his pod's Expert Troop Leader's escape roll (Stage 27)
			}
		}
			
		$this->checkShipCaptured($critical, $ship, $gamedata);
	}



	public function checkShipCaptured(Critical $critical, BaseShip $ship, TacGamedata $gamedata): void{
		$cnc = $ship->getSystemByName("CnC");//$this should be CnC, but just in case.
		if($cnc){
			foreach($cnc->criticals as $critDisabled){
				if($critDisabled->phpclass == "ShipDisabled"  && $critDisabled->turn <= $gamedata->turn) return;//Already captured, no more work!					
			}
		}		
		
		$rammingFactor = $ship->getRammingFactor();
		$startingMarines = floor($rammingFactor/20);//Get base level of Marines, after any damage.
		$currentMarines = $ship->howManyMarines();//How many Marines are there currently?   Base level - 'DefenderLost' crits basically.
		$defendersLost = 0;//Initialise
		$defendersLost = $startingMarines - $currentMarines; //If 0 currentMarines, bascially that means all are gone.
		
		$attackersOnboard = 0;//Initialise								
		foreach($cnc->criticals as $critCapture){ 										
			if(($critCapture->phpclass == "CaptureShip" || $critCapture->phpclass == "CaptureShipElite")
			   && $critCapture->turn <= $gamedata->turn && ($critCapture->turnend == 0 || $critCapture->turnend > $gamedata->turn))
				$attackersOnboard += 1; //still aboard, as doCaptureMission counts them: not a party this round has just eliminated		
		}
			
		//Check if Marine Defenders eliminated AND if attackers still onboard e.g. defenders weren't lost to structure damage being boarded in a previous turn.		
		if(($defendersLost >= $startingMarines) && ($attackersOnboard > 0)){ //Ship's defenders have been eliminated and attackers onboard.  Ship is disabled.

			if($cnc){
				//If not disabled, apply the crit to do so.						
				$crit = new ShipDisabled(-1, $ship->id, $cnc->id, 'ShipDisabled', $gamedata->turn);
				$crit->updated = true;
				$cnc->criticals[] =  $crit;	
				
				//create fireOrder				
				$rammingSystem = $ship->getSystemByName("RammingAttack");
				$newFireOrder = null;

				if ($rammingSystem) { // actually exists! - it should on every ship!
									
					$newFireOrder = new FireOrder(
						-1, "normal", $ship->id, $ship->id,
						$rammingSystem->id, -1, $gamedata->turn, 1,
						100, 100, 1, 1, 0,
						0, 0, 'Captured', 10000
					);
									
					$newFireOrder->addToDB = true;
					$rammingSystem->fireOrders[] = $newFireOrder;
				}				
				
				$newFireOrder->pubnotes = "<br>Attacking Marines overcome defenders and disable the ship for the rest of the scenario.";

				// All but one marine unit should return to their pods if they can.
				$marineUnits = array();
				foreach ($ship->systems as $system) {
					foreach ($system->criticals as $crit) {
						if (in_array($crit->phpclass, array('CaptureShip', 'CaptureShipElite', 'Sabotage', 'SabotageElite', 'RescueMission', 'RescueMissionElite'))) {
							if ($crit->turnend == 0 || $crit->turnend > $gamedata->turn) {
								$marineUnits[] = $crit;
							}
						}
					}
				}

				if (count($marineUnits) > 1) {
					$stayIndex = 0;
					foreach ($marineUnits as $i => $unit) {
						if ($unit->phpclass == "CaptureShip" || $unit->phpclass == "CaptureShipElite") {
							$stayIndex = $i;
							break;
                        }
                    }

					foreach ($marineUnits as $i => $unit) {
						if ($i == $stayIndex) continue;
						if ($this->returnMarines($gamedata, $ship, $unit->param)) {
							$this->endMarineMission($unit, $gamedata);
							$newFireOrder->pubnotes .= "<br>A marine unit returns to its pod.";
                        }
                    }
                }
			}										
		}
	}//endof checkShipCaptured()


	public function doRescueMission(Critical $critical, BaseShip $ship, TacGamedata $gamedata): void{ 
		$capturedTurn = null; //the turn the ship was captured, if it was
		$cnc = $ship->getSystemByName("CnC");
		if ($cnc) {
			foreach ($cnc->criticals as $critDisabled) {
				if ($critDisabled->phpclass == "ShipDisabled" && $critDisabled->turn <= $gamedata->turn) $capturedTurn = $critDisabled->turn;
			}
		}
		if ($capturedTurn !== null) { //ship captured: the rescue is complete
			if ($this->returnMarines($gamedata, $ship, $critical->param)) {
				$newFireOrder = $this->initMarineMission($critical, $ship, $gamedata, 'Rescue', false);
				if (!$newFireOrder) return;
				$this->endMarineMission($critical, $gamedata, $newFireOrder, "<br>RESCUE - Enemy ship captured, marines automatically complete rescue mission! Marines return to pod.");
			} else if ($capturedTurn == $gamedata->turn) { //no pod free: they stay aboard (as the capture's other leftover parties do) - said once
				$newFireOrder = $this->initMarineMission($critical, $ship, $gamedata, 'Rescue', false);
				if (!$newFireOrder) return;
				$newFireOrder->pubnotes .= "<br>RESCUE - Enemy ship captured, marines automatically complete rescue mission! No pod free: they stay aboard.";
			}
			return;
		}

		$newFireOrder = $this->initMarineMission($critical, $ship, $gamedata, 'Rescue', false);
		if (!$newFireOrder) return;

		$rollMod = $this->getMarineRollMod($critical, $ship, $gamedata);										    			
		$rescueRoll = max(0, Dice::d(10) + $rollMod);

		switch (true) {
			case ($rescueRoll <= 2):
				$this->endMarineMission($critical, $gamedata, $newFireOrder, "<br>Roll(Mod): $rescueRoll($rollMod) - RESCUE - Marines successfully complete their rescue mission!");
				if ($this->returnMarines($gamedata, $ship, $critical->param)) {
                    $newFireOrder->pubnotes .= " Marines return to pod.";
                } else {
					$cnc = $ship->getSystemByName("CnC");				
					if ($cnc) {
						$critClass = (strpos($critical->phpclass, 'Elite') !== false) ? 'SabotageElite' : 'Sabotage';
						$wreackCrit = new $critClass(-1, $ship->id, $cnc->id, $critClass, $gamedata->turn+1);
						$wreackCrit->param = $critical->param; // Pass on the pod info!
						$wreackCrit->updated = true;
						$cnc->criticals[] = $wreackCrit;
						$newFireOrder->pubnotes .= " No pods available, marines switch to Wreak Havoc mission.";
					}
				}
				break;
			case ($rescueRoll <= 4):
				$this->endMarineMission($critical, $gamedata, $newFireOrder, "<br>Roll(Mod): $rescueRoll($rollMod) - RESCUE - Marines complete their rescue mission, but take heavy causalties.");
				if (TacGamedata::$officersPresent) Officers::troopPartyLost($critical, $gamedata); //not back in a pod: his escape roll (Stage 27)
				break;
			case ($rescueRoll <= 6):
				$newFireOrder->pubnotes .= "<br>Roll(Mod): $rescueRoll($rollMod) - RESCUE - Marines fail to complete a rescue mission. They will try again next turn.";
				break;
			default:
				$this->endMarineMission($critical, $gamedata, $newFireOrder, "<br>Roll(Mod): $rescueRoll($rollMod) - RESCUE - Marines are eliminated attempting a rescue mission.");
				if (TacGamedata::$officersPresent) Officers::troopPartyLost($critical, $gamedata); //his pod's Expert Troop Leader's escape roll (Stage 27)
				break;
		}
	}
	
	
	/*saves individual notes (if any new ones exist) to database*/
	public function saveIndividualNotes(DBManager $dbManager): void{ //loading exisiting notes is done in dbmanager->getSystemDataForShips()
		foreach ($this->individualNotes as $currNote){
			$dbManager->insertIndividualNote($currNote);//function itself will decide whether this note really needs saving
		}
		//...and delete them, after saving they serve no more function
		$this->individualNotes = array();
	}
	
	/*generates individual notes (if necessary)
	base version is empty, to be redefined by systems as necessary
	*/
	public function generateIndividualNotes(TacGamedata $gamedata, ?DBManager $dbManager): void{	}

	/* A per-system DECLARATION made in the Fire phase, persisted so the advance can read it back.
	   Called from FireGamePhase::process, for the submitting player's own ships only, immediately
	   before saveIndividualNotes(). Push IndividualNote objects onto $this->individualNotes; the
	   base version does nothing, which is the answer for every system but one.

	   ⚠️⚠️ THIS IS DELIBERATELY NOT generateIndividualNotes(), and the difference is the whole
	   reason it exists. Every other phase runs the generic generateIndividualNotes sweep, but the
	   Fire phase never has - and 34 of the ~80 overrides in this codebase have NO phase guard at
	   all (plus one with an explicit `case 3`), so switching that sweep on here would wake all of
	   them in a phase they have never run in. A narrow hook that answers "nothing" by default
	   cannot do that. See WALKERS_OF_SIGMA_PLAN.md 3.3; the Wide-Beam Lightning Array toggle is
	   the only user today.

	   ⚠️ The system this runs on is a POST-SIDE rebuild - no enhancements, no loaded notes
	   (arch_post_side_ship_reconstruction). Write what the client asked for; judge it on the real
	   ship when the note is read back. */
	public function saveFirePhaseDeclaration(TacGamedata $gamedata, DBManager $dbManager): void{	}
	
	public function addIndividualNote(IndividualNote $noteObject): void{
		$this->individualNotes[] = $noteObject;
	}
	
	/*act on notes just loaded - to be redefined by systems as necessary*/
	public function onIndividualNotesLoaded(TacGamedata $gamedata): void{
		$this->individualNotes = array();//delete notes, after reaction on their load they serve no further purpose
	}
		public function getIndividualNotes(): array{
		return $this->individualNotes;
	}
	
	
    public function setUnit(BaseShip $unit): void{
		$this->unit = $unit;    
    }
	
    public function getUnit(): ?BaseShip{
		return $this->unit;
    }

    /* The Structure system this system is mounted on (resolved in onConstructed
     * from $this->location). Public accessor so external coordinators — e.g.
     * HangarOps, which couples Fighter Rails to their parent structure for the
     * 1d20 whole-rail crit — can read it without violating the protected
     * visibility of $structureSystem. Returns null for ships/sections without a
     * matching Structure (or before onConstructed has run). */
    public function getStructureSystem(): array|ShipSystem|null{
		return $this->structureSystem;
    }

    public function getSpecialAbilityList(array $list): ?array
    {
        if ($this instanceof SpecialAbility)
        {
            if ($this->isDestroyed() || $this->isOfflineOnTurn())
                return null;

            foreach ($this->specialAbilities as $effect)
            {
                if (!isset($list[$effect]))
                {
                    $list[$effect] = $this->id;
                }
            }
        }
        
        return $list;
    }
 
	/*function called before PREfiring orders are resolved; weapons with special actions (like auto-fire, combination fire, etc)
		will have their special before firing logic here (like creating additional fire orders!)
		In future, other systems may have similar needs
	*/
    public function beforePreFiringOrderResolution(TacGamedata $gamedata): void
    {
    }	

	/*function called before firing orders are resolved; weapons with special actions (like auto-fire, combination fire, etc)
		will have their special before firing logic here (like creating additional fire orders!)
		In future, other systems may have similar needs
	*/
    public function beforeFiringOrderResolution(TacGamedata $gamedata): void
    {
    }
	
    public function beforeTurn(?BaseShip $ship, int|float|null $turn, ?int $phase): void{
        $this->setSystemDataWindow($turn);
    }
    
    public function setDamage(DamageEntry $damage): void{ //$damage object 
        $this->damage[] = $damage;
    }
    
    
//    public function setPowers($power){
//        $this->power = $power;
//    }
//    
    public function setPower(PowerManagementEntry $power): void{
        $this->power[] = $power;
    }
    
    public function getFireOrders(int|float|null $turn = -1): array{
	if($turn<1){
        	return $this->fireOrders;
	}else{ //indicated a particular turn
		$fireOrders = array();
		foreach($this->fireOrders as $fireOrder){
			if($fireOrder->turn == $turn){
				$fireOrders[] = $fireOrder;
			}
		}
		return $fireOrders;
	}
    }
    
    public function setFireOrder(FireOrder $fireOrder): void{
        $this->fireOrders[] = $fireOrder;
    }
    
    public function setFireOrders(array $fireOrders): void{
        $this->fireOrders = $fireOrders;
    }
    
    public function setId(?int $id): void{
        $this->id = $id;
    }
    
    public function setCritical(?Critical $critical, int|float|null $turn = 0): void{ //turn no longer relevant
		/* obsolete now that Criticals are considered with turn restriction
        if ($critical->param){            
            $currentTurn = TacGamedata::$currentTurn;
            if ($currentTurn > $critical->turn + $critical->param){
                return;
            }
        }        
        if (!$critical->oneturn || ($critical->oneturn && $critical->turn >= $turn-1))
			*/
            $this->criticals[] = $critical; 
    }
    
    public function setCriticals($criticals, $turn = 0): void{ 
        foreach( $criticals as $crit){
            $this->setCritical($crit, $turn);
        }
    }
    
	/*used by estiamtions only, doesn't take all things into account - do not use in actual damage dealing routines!*/
    public  function getArmourComplete(?BaseShip $target, BaseShip $shooter, string $dmgClass, array|OffsetCoordinate|null $pos=null): int|float{ //gets armour - from indicated direction if necessary direction 
		//$pos is to be included if launch position is different than firing unit position
		$armour = $this->getArmourBase($target, $shooter, $dmgClass, $pos);    
		$armour += $this->getArmourAdaptive($target, $shooter, $dmgClass, $pos);    
		return $armour;
    }
		
    public  function getArmourBase(?BaseShip $target, BaseShip $shooter, string $dmgClass, array|OffsetCoordinate|null $pos=null): int|float|array{ //gets armour - from indicated direction if necessary direction 
		//$pos is to be included if launch position is different than firing unit position
		$armour = $this->armour;    
		return $armour;
    }
	
    public function getArmourAdaptive(?BaseShip $target, BaseShip $shooter, string $dmgClass, array|OffsetCoordinate|null $pos=null): int|string{ //gets adaptive part of armour
		$armour = 0;
		$AAController = $this->unit->getAdaptiveArmorController(); 
		if($AAController){
			$armour = $AAController->getArmourValue($dmgClass);			
		}
		return $armour;
	}
	    
	
    
    public function setSystemDataWindow(int|float|null $turn): void{
		//now with advent of self repair - system ID might get important...
		$this->data["ID"] = $this->id;
		
		if($this->startArc !== null){
			$this->data["Arc"] = $this->startArc . ".." . $this->endArc;
		}
			
		if($this->powerReq > 0){
			$this->data["Power Used"] = $this->powerReq;
		} else {
			$this->data["Power Used"] = 'None';
		}
	    
		/* no longer needed, info available in Notes
			if($this->advancedArmor == true){
				$this->data["Others"] = "Advanced Armor";
			}
		*/
	    
        $counts = array();
        
        foreach ($this->criticals as $crit)
		{
            if (isset($counts[$crit->phpclass])){
                $counts[$crit->phpclass]++;
            }else{
                $counts[$crit->phpclass] = 1;
            }            
            
            $forturn = "";
            if ($crit->oneturn && $crit->turn == $turn)
                $forturn = " next turn.";
            
            if ($crit->oneturn && $crit->turn+1 == $turn)
                $forturn = " this turn.";
                
            $this->critData[$crit->phpclass] = $crit->description .$forturn ;
        }
    }
    
    public function testCritical(?BaseShip $ship, ?TacGamedata $gamedata, array $crits, int|float $add = 0): array{
		//use additional value to critical!
		$bonusCrit = $this->critRollMod + $ship->critRollMod;	
		$crits = array_values($crits); //in case some criticals were deleted!		
	    
        $damageMulti = 1;

        if ($ship instanceof OSAT){ //leaving instanceof OSAT here - MicroSATs will have crits appropriate for their size (eg. dropout tests)
            if ($this->displayName == "Thruster" && sizeof($this->criticals) == 0){
                if ($this->getTotalDamage()+$bonusCrit > ($this->maxhealth/2)){
                    $crit = $this->addCritical($ship->id, "OSatThrusterCrit", $gamedata);
                    $crits[] = $crit;
                }
            }
        }        

	/*moved to potentially exploding systems themselves
        if ($this instanceof MissileLauncher || $this instanceof ReloadRack){
            $crit = $this->testAmmoExplosion($ship, $gamedata);
            $crits[] = $crit;
        }
        else */
	/*SubReactor is now obsoleted, replaced by SubReactorUniversal
	if ($this instanceof SubReactor){
            //debug::log("subreactor, multiple damage by 0.5");
            $damageMulti = 0.5;
        }
	*/

        $die = Dice::d(20);
        $roll = $die + floor(($this->getTotalDamage())*$damageMulti) + $add +$bonusCrit;
        //OFFICERS_PLAN.md Stage 37: a Lucky Captain's Lucky Escape may set this d20 to 1 when the roll is catastrophic (Officers::luckyEscape decides)
        if (TacGamedata::$officersPresent && $die > Officers::LUCKY_ESCAPE_DIE) $roll = Officers::luckyEscape($ship, $this, $gamedata, $roll, $roll - $die + Officers::LUCKY_ESCAPE_DIE);
        $this->lastCritRoll = array((int)$gamedata->turn, (int)$roll); //an officer posted here dies on 20+ (Officers::rollKills)
        $criticalTypes = -1;

        foreach ($this->possibleCriticals as $i=>$value){
            if ($roll >= $i){
                $criticalTypes = $value;
            }
        }
        //OFFICERS_PLAN.md Stage 30: the first critical an Expert Quartermaster's ship receives is patched - none of this roll's is added
        if ($criticalTypes != -1 && Officers::patchCritical($ship, $gamedata)) return $crits;
        if ($criticalTypes != -1){
            if (is_array($criticalTypes)){
                foreach ($criticalTypes as $phpclass){
                    $crit = $this->addCritical($ship->id, $phpclass, $gamedata);
                    if ($crit)
                        $crits[] = $crit;
                }
            }else{
                $crit = $this->addCritical($ship->id, $criticalTypes, $gamedata);
                if ($crit)
                    $crits[] = $crit;
            }
        }
        return $crits;         
    }
	
    
    /* The highest step of this system's critical table a critical roll of $roll reaches (its threshold), or -1 for none - testCritical's own reading
       of possibleCriticals, for a rule that compares two rolls (OFFICERS_PLAN.md Stage 37: Officers::luckyEscape). */
    public function criticalTier(int|float $roll){
        $tier = -1;
        foreach ($this->possibleCriticals as $threshold => $value){
            if ($roll >= $threshold) $tier = max($tier, (int)$threshold);
        }
        return $tier;
    }

    public function addCritical(?int $shipid, string $phpclass, ?TacGamedata $gamedata){
        $crit = new $phpclass(-1, $shipid, $this->id, $phpclass, $gamedata->turn);
        $crit->updated = true;
		$this->setCritical($crit);
//        $this->criticals[] =  $crit;
        return $crit;
    }

// add GTS
	//Standard procedure for repairing a critical, called from selfRepair system.
    public function repairCritical(Critical $critDmg, int|float|null $turn): void{
        $critDmg->turnend = $turn;//actual repair 😉
        $critDmg->forceModify = true; //actually save the repair...
        $critDmg->updated = true; //actually save the repair cd!...

    }//endof repairCritical()    
// end add GTS	
    
    public function hasCritical(string $type, int|float|bool|null $turn = false): int{
        $count = 0;
		if($turn===false){ //this only means it should be checked for CURRENT turn, not ANY turn!
			$turn=TacGamedata::$currentTurn;
		}
        foreach ($this->criticals as $critical){
            if (strcmp($critical->phpclass, $type) == 0 && $critical->inEffect){
                if ($turn === false){ //now should never go here...
                    $count++;
                }else if ((($critical->oneturn && $critical->turn+1 == $turn) || !$critical->oneturn) && $critical->turn<= $turn){
			//additional test for turn of ending effect!
			if(($critical->turnend==0) || ($critical->turnend>=$turn)){
				$count++;
			}
                }
            }
        }
        return $count;
    }

    //Like hasCritical, but SUMS the numeric $param of matching in-effect crits instead of counting them.
    //For crits that carry an amount in $param (e.g. DamageReductionReduced,
    //where one crit represents a whole 1d10 reduction rather than one point). Same turn/turnend filter.
    public function sumCriticalParam(string $type, int|float|bool|null $turn = false): int{
        $total = 0;
        if($turn===false){
            $turn=TacGamedata::$currentTurn;
        }
        foreach ($this->criticals as $critical){
            if (strcmp($critical->phpclass, $type) == 0 && $critical->inEffect){
                if ((($critical->oneturn && $critical->turn+1 == $turn) || !$critical->oneturn) && $critical->turn<= $turn){
                    if(($critical->turnend==0) || ($critical->turnend>=$turn)){
                        $total += (int)$critical->param;
                    }
                }
            }
        }
        return $total;
    }

    public function getOutput(): int|float|string|null{        
        if ($this->isOfflineOnTurn())
            return 0;
        
        if ($this->isDestroyed())
            return 0;
        
        $output = $this->output;
        $output += $this->outputMod; //outputMod negative is negative in itself!
		$output = max(0,$output); //don't let output be negative!
        return $output;
    }

    public function getOutputWhenOffline(): int|float|null{        
        
        $output = $this->output;
        $output += $this->outputMod; //outputMod negative is negative in itself!
		$output = max(0,$output); //don't let output be negative!
        return $output;
    }
    
    
    public function effectCriticals(): void{ 
        $percentageMod = 0;
        foreach ($this->criticals as $crit){
            $this->outputMod += $crit->outputMod;
			$percentageMod += $crit->outputModPercentage;
        }
        //convert percentage mod to absolute value...
        if($percentageMod != 0){
            //$this->outputMod += round($percentageMod * $this->output /100 );
		$this->outputMod += round($percentageMod * $this->output /100 );
        }    
    }
	
    
    public function getTotalDamage(bool $turn = false): int|float{
        $totalDamage = 0;
        
        foreach ($this->damage as $damage){
			if($turn && $damage->turn > $turn) continue; //if damage is from turn further than called for - skip it!
            $d = ($damage->damage - $damage->armour); //procedure of creating DamageEntry objects guarantees that this is non-negative unless actual healing happened!
            //if ( $d < 0 && ($damage->turn <=$turn || $turn === false)) $d = 0;
                
            $totalDamage += $d;
        }        
        return $totalDamage;    
    }
    

    public function isDestroyed(int|float|bool|null $turn = false): bool{
	    /*system is destroyed if it was destroyed directly, up to indicated turn*/
	    /*or if it's Structure system is destroyed AT LEAST ONE TURN EARLIER*/
	    $currTurn = TacGamedata::$currentTurn;
	    if($turn !== false) $currTurn = $turn;
		if($currTurn < TacGamedata::$currentTurn){ //if we're looking for past game state, system is destroyed even if structure was destroyed on the same turn
			$prevTurn = $currTurn;
		}else{ //system has fallen off if structure was destroyed a turn earlier
			$prevTurn = $currTurn-1; 
		}
        
		/*18.02.2023: DO check base Structure for Structure, stopping at PRIMARY Structure :) */
        //if ( (!($this instanceof Structure)) && $this->structureSystem && $this->structureSystem->isDestroyed($prevTurn)) return true;
		if ( !($this instanceof Structure) ) { //not Structure
			if ($this->structureSystem && !$this->survivesStructureDestruction) {
                if (is_array($this->structureSystem)) {
                    $allDestroyed = true;
                    foreach ($this->structureSystem as $struct) {
                        if ($struct && !$struct->isDestroyed($prevTurn)) {
                            $allDestroyed = false;
                            break;
                        }
                    }
                    if ($allDestroyed) return true;
                } else {
                    if ($this->structureSystem->isDestroyed($prevTurn)) return true; //underlying Structure is destroyed
                }
            }
		} else if ($this->location!=0) { //Structure (checked earlier) but not PRIMARY one
			$primaryStruct = $this->unit->getStructureSystem(0);
			if($primaryStruct && $primaryStruct->isDestroyed($prevTurn)) return true;
		}
  
		$isDestroyed=false;
        foreach ($this->damage as $damage){ //was actually destroyed up to indicated turn
			//allow undestroying, too!
            if (($damage->turn <= $currTurn) && $damage->destroyed) $isDestroyed=true;
            if (($damage->turn <= $currTurn) && $damage->undestroyed) $isDestroyed=false;			
        }
  
        return $isDestroyed;        
    }
	
	

    public function wasDestroyedThisTurn(int|float|null $turn): bool{
        foreach ($this->damage as $damage){
            if ($damage->turn == $turn && $damage->destroyed){
                return true;
            }
        }  
        return false;
    }

    
    public function isDamagedOnTurn(int|float|null $turn): bool{
		if($this->forceCriticalRoll) return true; //allow forced crit roll        
        foreach ($this->damage as $damage){
            if ($damage->turn == $turn || $damage->turn == -1){
                if ($damage->damage > $damage->armour)
                    return true;
            }
        }        
        return false;    
    }
	
	public function damageReceivedOnTurn(int|float|null $turn): int|float{
		$damageReceived = 0;
        foreach ($this->damage as $damage){
            if ($damage->turn == $turn || $damage->turn == -1){
                if ($damage->damage > $damage->armour){
                    $damageReceived += $damage->damage - $damage->armour;
				}
            }
        }        
        return $damageReceived;    
    }
	
    
    public function getRemainingHealth(): int|float{
        $damage = $this->getTotalDamage();
        
        $rem = $this->maxhealth - $damage;
        if ($rem < 0 ) $rem = 0;
            
        return $rem;
    }
      
    public function isOfflineOnTurn(int|float|null $turn = null): bool{
        if ($turn === null)
            $turn = TacGamedata::$currentTurn;
        /* Cleaned 19.8.25 - DK	        
        if ($this->parentSystem && $this->parentSystem instanceof DualWeapon)
            return $this->parentSystem->isOfflineOnTurn($turn);
		*/
        foreach ($this->power as $power){
            if ($power->type == 1 && $power->turn == $turn){
                return true;
            }
        }

		/* no longer needed... I think...
        if ($this->hasCritical("ForcedOfflineOneTurn", $turn-1)){
            return true;
        }*/

		/* Authoritative cooldown check, independent of the client-supplied power
		 * array. The type:1 power entry above is created client-side (power.js
		 * applyForcedOfflineEntry / setPowerClasses) and the server otherwise
		 * trusts it; if the client ever fails to send it (e.g. a ship whose status
		 * window was never opened after the lazy-window change), the cooldown would
		 * silently break and the player could re-enable the weapon. So we also read
		 * the ForcedOfflineForTurns/ForcedOfflineOneTurn crit directly.
		 *
		 * Window: the crit's `turn` is the FIRING turn (weapon legitimately fired
		 * that turn); cooldown begins the turn AFTER, through `turnend` inclusive.
		 * Hence `crit->turn < turn` (strictly greater), NOT `hasCritical()`'s
		 * inclusive window which would wrongly mark the firing turn offline and
		 * corrupt that turn's loading calculation. A turnend of 0 means indefinite.
		 * (NB: the previous code checked "ForcedOfflineForTurn" — singular — which
		 * never matched the plural crit class, so this branch was effectively dead.)
		 */
		foreach ($this->criticals as $critical){
			if (!$critical->inEffect) continue;
			if (strcmp($critical->phpclass, "ForcedOfflineForTurns") != 0
				&& strcmp($critical->phpclass, "ForcedOfflineOneTurn") != 0) continue;
			if ($critical->turn < $turn && (($critical->turnend == 0) || ($critical->turnend >= $turn))){
				return true;
			}
		}

        return false;

    }
    
    public function isOverloadingOnTurn(int|float|null $turn = null): bool{
        if ($turn === null)
            $turn = TacGamedata::$currentTurn;
        
//        if ($this->parentSystem && $this->parentSystem instanceof DualWeapon)
//            return $this->parentSystem->isOverloadingOnTurn($turn);
        
        foreach ($this->power as $power){
            if ($power->type == 3 && $power->turn == $turn){
                return true;
            }
        }
        
        return false;
    
    }
    
    public function onAdvancingGamedata(BaseShip $ship, TacGamedata $gamedata): void
    {
    }
    
    public function setSystemData(string $data, int $subsystem): void
    {
    }
    
    public function setInitialSystemData(?BaseShip $ship): void
    {
    }
	
	
	/* $shooter was added 2026-09-04 so a capacity-pool shield can size its pool against the
	   fleet actually shooting at it (Walkers of Sigma-957 CPD adaptation - see
	   Shield::getCapacityAgainstShooter). It is LAST and OPTIONAL so every existing caller and
	   override stays valid; getSystemProtectingFromDamage() and the three fighter-flight damage
	   estimators pass it. Anything that needs the shooter here must tolerate null - the value is
	   advisory (it only ranks candidate protectors), and doProtect() has always had the real one. */
	public function doesProtectFromDamage(int|float|null $expectedDmg, ?ShipSystem $systemProtected = null, int|bool|null $damageWasDealt = false, int|float|null $inflictingShots = 1, bool $isUnderShield = false, ?BaseShip $shooter = null): int|float|null{ //hook - systems that can affect damage dealing will return positive value; strongest one will be chosen to interact
		return 0;
	}
	public function doProtect(?TacGamedata $gamedata, FireOrder $fireOrder, ?BaseShip $target, ?BaseShip $shooter, ShipSystem $weapon, ?ShipSystem $systemProtected, int|float|null $effectiveDamage,int|float $effectiveArmor): int|array{ //hook for actual effect of protection - return modified values of damage and armor that should be used in further calculations
		$returnValues=array('dmg'=>$effectiveDamage, 'armor'=>$effectiveArmor);
		return $returnValues;
	}

	public function damagesUnderShield(): bool{ //hook - systems that can affect damage dealing will return positive value; strongest one will be chosen to interact
		return false;
	}	
	
	/*first attempt at StarTrek shield
	public function doesReduceImpactDamage($expectedDmg){ //hook - systems that can affect damage dealing at the moment of impact will return positive value; strongest one will be chosen to interact
		return 0;
	}
	public function doReduceImpactDamage($gamedata, $fireOrder, $target, $shooter, $weapon, $effectiveDamage){ //hook for actual effect of protection - return modified value of damage that should be used in further calculations
		return $effectiveDamage;
	}
	*/
	
	/*assigns damage, returns remaining (overkilling) damage and how much armor was actually pierced
	all extra data needed for defensive modifying damage as it's being dealt - like Shadow Energy Diffusers and Gaim Bulkheads
	returns array: dmgDealt, dmgRemaining, armorPierced
	special treatment for Flash: assign only as much damage as necessary to destroy system and treat it as an entire shot! (important for defensive systems such as Diffusers and Bulkheads)
	*/
	//public function assignDamageReturnOverkill($target, $shooter, $weapon, $gamedata, $fireOrder, $damage, $armour, $pos = null){ //earlier version
	public function assignDamageReturnOverkill(?BaseShip $target, ?BaseShip $shooter, ShipSystem $weapon, ?TacGamedata $gamedata, FireOrder $fireOrder, int|float|null $damage, int|float $armour, array|OffsetCoordinate|null $pos, int|bool|null $damageWasDealt): array{
		$returnArray = array("dmgDealt"=>0, "dmgRemaining"=>0, "armorPierced"=>0);
		$effectiveDamage = $damage;
		$remainingDamage = 0;
		$overkillDamage = 0;
		$effectiveArmor = $armour;
		$systemHealth = $this->getRemainingHealth();
		$systemDestroyed = false;

		//Before we look at armour, make any reductions due to Sustained fire from a previous turn(s)	
		if ($weapon->isOverloadingOnTurn($gamedata->turn) && $weapon->loadingtime <= $weapon->overloadturns) {		
			$sustainedSystemsHit = $weapon->getsustainedSystemsHit();
			if($sustainedSystemsHit != null){			
				$intSustainedSystemsHit = array_map('intval', $sustainedSystemsHit); // Convert strings to integers					
				$counts = array_count_values($intSustainedSystemsHit); // Count occurrences
				
				$armourPiercedAlready = isset($counts[$this->id]) ? $counts[$this->id] : 0; // Get count for $this->id				
//				$effectiveArmor = max(0, $effectiveArmor - $armourPiercedAlready); //Reduce armour by amount pierced n previous turns by Sustained shots.	

                // GTS: hardened advanced armor check for sustained weapons
				if($this->hardAdvancedArmor){
					$halfArmour = floor($this->armour/2);
					$effectiveArmor = max($halfArmour, $effectiveArmor - $armourPiercedAlready); //Reduce armour by amount pierced n previous turns by Sustained shots.
				}else{
					$effectiveArmor = max(0, $effectiveArmor - $armourPiercedAlready); //Reduce armour by amount pierced n previous turns by Sustained shots.
				}

			}        
		}
		//OFFICERS_PLAN.md Stage 26: an Expert Software Engineer's Hyach Computer ignores the first point of every hit - armour nothing pierces or wears
		if(TacGamedata::$officersPresent) $effectiveArmor += Officers::computerArmour($target, $this, $gamedata);

		if($weapon->damageType =='Flash'){//treat only enough damage to destroy system as entire shot! the rest is only overkill 
			$maxDamageToDeal = $systemHealth +$effectiveArmor;
			if ($maxDamageToDeal < $effectiveDamage){
				$overkillDamage = $effectiveDamage - $maxDamageToDeal;
				$effectiveDamage = $maxDamageToDeal;
			}
		}
		$expectedDmg = max(0,$effectiveDamage-$effectiveArmor);
		
		
		//CALL SYSTEMS PROTECTING FROM DAMAGE HERE! 
		$systemProtectingDmg = $target->getSystemProtectingFromDamage($shooter, $pos, $gamedata->turn, $weapon, $this, $expectedDmg, $damageWasDealt);
		if($systemProtectingDmg){
			$effectOfProtection = $systemProtectingDmg->doProtect($gamedata, $fireOrder, $target, $shooter,$weapon,$this,$effectiveDamage,$effectiveArmor);
			$effectiveDamage = $effectOfProtection['dmg'];
			$effectiveArmor = $effectOfProtection['armor'];
		}
		//OFFICERS_PLAN.md Stage 5: the Expert Scavenger's once-per-game save - the last resort, on what any protector left
		if(TacGamedata::$officersPresent) $effectiveDamage = Officers::scavengerSave($target, $this, $gamedata, $effectiveDamage, $effectiveArmor);
		
		
		//if damage is more than system has structure left - mark rest as overkilling
		if ($effectiveDamage-$effectiveArmor >= $systemHealth){
			$systemDestroyed = true;
			$remainingDamage = $effectiveDamage-$effectiveArmor - $systemHealth;
			$effectiveDamage = $effectiveDamage-$remainingDamage;
		}
				
		//if damage remaining is less than affecting armor - decrease armor appropriately
		if ($effectiveDamage < $effectiveArmor) $effectiveArmor = $effectiveDamage;
		
		//mark damage done
		$damageEntry = new DamageEntry(-1, $target->id, -1, $fireOrder->turn, $this->id, $effectiveDamage, $effectiveArmor, 0, $fireOrder->id, $systemDestroyed, false, "", $weapon->weaponClass, $shooter->id, $weapon->id);
		$damageEntry->updated = true;
		$this->damage[] = $damageEntry;
		
		//Flash vs fighters: if fighter was not destroyed and not all damage was allocated, overkill into SAME fighter immediately! (until damage pool is depleted or fighter is destroyed)
		if( ($weapon->damageType =='Flash')
		  && ($overkillDamage > 0)
		  && (!$systemDestroyed)
		  && ($this instanceOf Fighter)
		){
			$remainingDamage = $remainingDamage+$overkillDamage;
			$overkillDamage = 0; //just poured into remaining damage
			
			$receivedArray = $this->assignDamageReturnOverkill($target, $shooter, $weapon, $gamedata, $fireOrder, $remainingDamage, $armour, $pos, $damageWasDealt);
			
			$effectiveDamage += $receivedArray["dmgDealt"]; //sum of dealt now and in recursive call
			$remainingDamage = $receivedArray["dmgRemaining"]; //should be 0 unless fighter was destroyed
			//armor pierced stays the same...
		}		

		$returnArray["dmgDealt"] = $effectiveDamage;
		$returnArray["dmgRemaining"] = $remainingDamage+$overkillDamage; //add damage set aside at the start of the procedure
		$returnArray["armorPierced"] = $effectiveArmor;
		return $returnArray;
	}

	public function removePowerEntriesForTurn($gamedata): void{
			$ship = $this->getUnit();
			$systemid = $this->id;
			Manager::removePowerEntriesForTurn($gamedata->id, $ship->id, $systemid, $gamedata->turn);
	}
		
	//Safety fallback function, only applicable system is Torvalus Shading Field atm. 
	public function checkStealthNextPhase($gamedata): void{				
		return;				
	}		

}


?>

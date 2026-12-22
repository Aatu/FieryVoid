<?php declare(strict_types=1);


class Weapon extends ShipSystem
{
    /*all (or almost all) variables will come in array form too - so they can change with mode changes*/
    /*array should be either empty (attribute does not change) or filled for all firing modes*/
    public bool $weapon = true;

    public ?string $name = null;
    public int|string|null $displayName = "";
    public int $priority = 1; //array may be skipped, in which case this variable value will be used for all modes
    public array $priorityArray = array();
    public int $priorityAF = 0; //array must be set explicitly - otherwise it will be generated, ignoring this variable! 
    public array $priorityAFArray = array();
	
	public bool $checkAmmoMagazine = false; //does this weapon require actual ammunition in AmmoMagazine to fire?

	/*not used any more
    public $animationImg = null;
    public $animationImgArray = array();
    public $animationImgSprite = 0;
    public $animationImgSpriteArray = array();
    public $animationColor2 = array(255, 255, 255);
    public $animationColor2Array = array();
    public $animationWidth = 3;
    public $animationWidthArray = array();
    public $animationExplosionType = "normal";
    public $animationExplosionTypeArray = array();
    public $explosionColor = array(250, 230, 80);
    public $explosionColorArray = array();
    public $trailLength = 40;
    public $trailLengthArray = array();
    public $trailColor = array(248, 216, 65);
    public $trailColorArray = array();
    public $projectilespeed = 17;
    public $projectilespeedArray = array();
	*/

    public string $animation = "none"; //options: "laser" (continuous beam), "torpedo" (a glowing oscillating ball), "bolt" (a discrete bolt/projectile of elongated shape), "ball" (area of effect - simply a sphere (well, circle), with radius equal to number of hexes to be encompassed)
	 //any other value equals "bolt"
	 //unless weapon is hextargeted, in which case any entry equals "ball"...
    public array $animationArray = array();
    public array $animationColor = array(0, 0, 0); //if not redefined - make it completely black, just to suggest something is wrong ;)
    public array $animationColorArray = array();
    public int|float $animationExplosionScale = 0; //0 means it will be set automatically by standard constructor, based on average damage yield
    public array $animationExplosionScaleArray = array();
	public bool $noProjectile = false; //Marker for front end to make projectile invisible for weapons that shouldn't have one.   

	public bool $doubleRangeIfNoLock = false; //in case of no lock-on default procedure is to double range penalty; some weapons (notably most Antimatter ones) double range itself instead
    public int|float $rangePenalty = 0;
    public array $rangePenaltyArray = array();
    public bool $specialRangeCalculation = false; //set to true if weapon should use its own range calculation IN FRONT END (server side range calculation is in weapon class anyway)
    public array $specialRangeCalculationArray = array(); //set to true if weapon should use its own range calculation IN FRONT END (server side range calculation is in weapon class anyway)    
    public bool $specialHitChanceCalculation = false; //set to true for HARM missiles to allow front-end to show correct hitchance.
  	public array $specialHitChanceCalculationArray = array();
    public int|float $rangeDamagePenalty = 0;
    public array $rangeDamagePenaltyArray = array();
    private $dp = 0; //damage penalty - fraction of shot that gets wasted!
    private array $dpArray = array(); //array of damage penalties for all modes! - filled automatically
    private int $rp = 0; //range penalty - number of crits ! effect is reflected on $range anyway, no need to hold an array
    public int|float $range = 0;
    public array $rangeArray = array();
    public int $distanceRange = 0;
    public array $distanceRangeArray = array();
    public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
    public array $fireControlArray = array();
    public bool $isModified = false; //generic "this system was changed mid-game, force it to serialize" flag (e.g. Gravitic Augmenter Mode 1 alters fireControl); each class decides WHAT to send in stripForJson.


    public int|float|null $loadingtime = 1;
    public array $loadingtimeArray = array();
    //Hangar Ops: 0 = not reloadable while docked; >0 = base (starting) ammo
    //count, used as the reload cap (plus any EXT_AMMO bonus). Reloadable
    //weapons set this to match their starting $ammunition.
    protected int $reloadable = 0;
    public $turnsloaded = null;
    public $turnsloadedArray = array();
	public int $maxVariableShots = 0; //For front end to know how many shots weapon CAN fire for variable-shot weapons. 	  
	public bool $canSplitShots = false; //For Front end to allow weapons to target different enemies in same firing round. 
	public array $canSplitShotsArray = array(); 
    protected bool $multiModeSplit = false; //If you want the Front End to see this, pass it in strpForJson() in weapon :)
    /*this mount has 2 or more arcs LIVE AT ONCE, listed in startArcArray/endArcArray (see the
    invariant documented there). PUBLIC, unlike most of these flags, because it decides how those
    arrays are to be read and every reader needs it: changeFiringMode here, Firing::isLegalIntercept,
    and the client - which gets it from the static blueprint as well as from stripForJson, so the
    lobby reads the arrays the same way an in-game turn does.*/
    public bool $splitArcs = false;
    public bool $overloadable = false;

    public int|float|null $normalload = 0;
    /* "This weapon deliberately opens the battle with LESS than getNormalLoad()" - set by the
       classes that override getStartLoading() to seed a partial charge, and read only by
       getStartLoadingForShip() below, which is what lets the Wanderer's copies ignore it (3.10e).
       PROTECTED on purpose: json_encode drops protected properties, and a public flag here would
       land on every one of the ~57,000 system objects in the static blueprint tree for nothing
       (see ShipCompactor::annotateSystems for the trap a public flag walks into). */
    protected bool $seedsBelowFullCharge = false;
    public bool $alwaysoverloading = false;
    public bool $autoFireOnly = false; //ture for weapons that should never be fired manually
    public array $autoFireOnlyArray = array(); //per-mode override of autoFireOnly (applied in changeFiringMode)
    public ?int $overloadturns = 0;
    public ?int $overloadshots = 0;
    public int $extraoverloadshots = 0;
    public array $extraoverloadshotsArray = array();

    public bool $doNotIntercept = false; //for attacks that are not subject to interception at all - like fields and ramming
    public array $doNotInterceptArray = array(); //for attacks that are not subject to interception at all - like fields and ramming
    public bool $uninterceptable = false;
    public array $uninterceptableArray = array();
    public bool $canInterceptUninterceptable = false; //able to intercept shots that are normally uninterceptable, eg. Lasers
    public bool $noInterceptDegradation = false; //if true, this weapon will be intercepted without degradation!
	public bool $doInterceptDegradation = false; //if true, this weapon will be intercepted with normal degradation, even if a ballistic
    public int|float $intercept = 0; //intercept rating
    public bool $freeintercept = false;  //can intercept fire directed at other unit?
    public bool $freeinterceptspecial = false;  //has its own routine for handling decision whether it's capable of interception - for freeintercept only?
    public bool $hidetarget = false;
	public array $hidetargetArray = array();  //for weapons that do not show their target
	/*true = blank this weapon's fire-order ->notes in enemy/spectator payloads for as long as
	$hidetarget is masking its x/y and targetid (TacGamedata::hideSystemFireOrders).
	OPT-IN rather than blanket: ->notes is a general-purpose channel and most of what rides it is
	either already public or written at resolution, so only a weapon that encodes part of its AIM
	POINT there needs this. The Sensor Charge Transceiver does - its waypoint token can carry the
	id of the unit the player chose to hit in a shared hex, which is exactly the information
	$hidetarget exists to withhold. PROTECTED like $alwaysHideFireOrders so a raw-embedded weapon
	object (a launcher's missileArray) does not serialize it into the payload.*/
	protected bool $hideNotesFromEnemies = false;
	protected bool $alwaysHideFireOrders = false; //To not show animtaiton in replay, e.g. for launched mines.
	/*true = this weapon's use is completely invisible to enemies until it resolves: its pending
	current-turn fire orders are stripped from enemy/spectator gamedata in every live phase
	(TacGamedata::hideSystemFireOrders via the getter below), not just the declaration phase -
	no launch hex, no icon. For activation-style weapons with no physical launch (Thought Wave,
	Second Sight). Owner and teammates still see the order; the resolved order is public next
	turn (replay/log intact). PROTECTED like $alwaysHideFireOrders so raw-embedded weapon
	objects (e.g. a launcher's missileArray) don't serialize it into the payload.*/
	protected bool $hideFireOrdersFromEnemies = false;
    public bool $canChangeShots = false;
    public bool $isPrimaryTargetable = true; //can this system be targeted by called shot if it's on PRIMARY?
	public bool $isRammingAttack = false; //true means hit chance calculations are completely different, relying on speed
	public int $raking = 10;//size of rake (for Raking weapons only)
	public array $rakingArray = array();//size of rake (for multi-mode weapons with variable rake size)
	public bool $noLockPenalty = true;
	public array $noLockPenaltyArray = array();	

//	protected $overrideCallingRestrictions = false; //when set to true overrides default Called Shot setting (e.g., make a ballistic do a called shot)
//	protected $canOnlyCalledShot = false;	
	protected bool $hasSpecialLaunchHexCalculation = false; //Weapons like Proximty Laser use a separate launcher system to determine point of shot.
    public bool $ignoresLoS = false;
    public bool $canModesIntercept = false;	//Some missile launchers can have Interceptor missiles. variable for Front End so it knows to use weapon-specific function to search for intercept rating across firing modes e.g. Interceptor Missile on missile launcher.
		
    public int|float|null $shots = 1;
    public array $shotsArray = array();
    public int|float $defaultShots = 1;
    public array $defaultShotsArray = array();

    public int $rof = 1; 
	

    public int|float $grouping = 0;
    public array $groupingArray = array();
    public int|float $guns = 1;
    public array $gunsArray = array();

    // Used to indicate a parent in case of dualWeapons
    public int $parentId = -1;
	public bool $preFires = false; //Denotes whether weapon fires in pre-firing phase on normal firing phase
	public bool $revealAfterPreFire = false; //If true, hidetarget reveals fire-order target info to opponents in phases 3/4 (after PreFire resolution at end of phase 5).
    public int|string|null $firingMode = 1;
    public array $firingModes = array(1 => "Standard"); //just a convenient name for firing mode
    public int $modeLetters = 1;//Default to show only first letter of alt firing modes.  Up to 3 letter looks ok.
	public array $modeLettersArray = array();    
    public string $damageType = ""; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    public array $damageTypeArray = array();
    public string $weaponClass = "Particle"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set! Make Particle default to prevent AA bugs when "" passed.
    public array $weaponClassArray = array();

    //damage type-related variables
    public bool $isLinked = false; //for linked weapons - they will all hit the exact same system!
    //Front-end firing-link: weapons sharing the same non-null tag ON THE SAME PARENT UNIT are
    //constrained, at targeting time, by any sibling in the group that has already declared fire.
    //Enforced client-side in weaponManager.getLinkedFiringBlock (called from targetShip and the
    //targeting tooltip). Distinct from $isLinked (which is about damage all landing on one SYSTEM,
    //not about sharing a target UNIT). Null = not link-grouped; pruned from the static blueprint
    //when null (see the static generators).
    public ?string $linkedFiringGroup = null;
    //How the group is constrained:
    //  null   -> all members must fire at the SAME target unit (e.g. Thunderbolt's twin racks).
    //  number -> each member's target must lie within this many DEGREES of every already-targeted
    //            sibling's target, measured from the firing unit (e.g. Vree linked primaries = 60;
    //            their turrets are 360 deg so weapon arcs can't express this on their own).
    //Only meaningful alongside a non-null $linkedFiringGroup. Pruned from the static blueprint when null.
    public ?int $linkedFiringSpread = null;
    /* A FIGHTER's TAIL GUN (OFFICERS_PLAN.md Stage 21): a rear-arc gun beside its craft's forward weapons, flagged by the
       fighter's own file with setTailGun(). It fires at -TAIL_GUN_PENALTY on a turn its craft fires another direct-fire weapon, unless
       the flight has a navigator, and an Expert Tailgunner trains it (getTailGunMod). PROTECTED, like $seedsBelowFullCharge:
       the client reads it off the static blueprint, where ShipCompactor::annotateSystems writes it (isTailGun). */
    protected bool $tailGun = false;
    /* A weapon on a craft fitted with a RAMMING PROW (Fighter::fitRamProw, user rulings 2026-11-01): held to the row of hexes
       straight ahead for the whole game, at -RAM_PROW_PENALTY to hit, and never fired at all if it is ballistic. PROTECTED, like
       $tailGun - the static blueprint never has a prow, so the live payload carries it (stripForJson: `ramProw` and the arc). */
    protected bool $ramProw = false;
    /* Firing modes whose fire control NOTHING may raise - no Gunsights, no Expert Gunner, Turret Officer or Matter Weapons Expert: a mode
       with a hit calculation of its own (the Antimatter Shredder's Shredder mode keeps its 0/0/0, user 2026-10-21). Asked through
       hasFixedFireControl by every fire control raiser; PROTECTED, like $tailGun - the lobby reads it off the static blueprint, where
       ShipCompactor::annotateSystems writes it (getFixedFireControlModes). */
    protected array $fixedFireControlModes = array();
    public bool $noOverkill = false; //this will let simplify entire Matter line enormously!
    protected array $noOverkillArray = array();
    public bool $doOverkill = false; //opposite of $noOverkill - allows Piercing shots to overkill (eg. Shadow Heavy Molecular Slicer Beam has such ability)
    public bool $ballistic = false; //this is a ballistic weapon, not direct fire
    public bool $ballisticIntercept = false; //can intercept, but only ballistics
    public bool $hextarget = false; //this weapon is targeted on hex, not unit
   	public array $hextargetArray = array(); //For AntimatterShredder
   	protected bool $noTargetHexIcon = false;

	/* A shot at an ATTACHED breaching pod normally also lands an automatic hit on the host
	   it is riding (Firing::fire). Set true on weapons that must never damage a ship, so
	   they damage the pod only.

	   Stays PROTECTED, like $survivesStructureDestruction in ShipSystem and for the same
	   reason: a launcher's missileArray entries are json_encoded WHOLE rather than through
	   stripForJson, so a public property here puts `skipsAttachedHostHit:false` on every
	   ammo entry of every gamedata poll. Read it through doesSkipAttachedHostHit(). */
	protected bool $skipsAttachedHostHit = false;

	/* Should a shot at an attached pod skip the automatic hit on its host? $hextarget is an
	   implicit opt-out on top of the explicit flag: the shooter aimed at a HEX and never at
	   the pod, so spilling onto the host is conceptually wrong for every such weapon. */
	public function doesSkipAttachedHostHit(): bool{
		return ($this->skipsAttachedHostHit || $this->hextarget);
	}
		
    public bool $noPrimaryHits = false; //PRIMARY removed from outer charts if true
	
	public bool $ignoreAllEW = false;//weapon ignores EW and lock-ons completely (at the moment Antimatter Shredder does so)
	public array $ignoreAllEWArray = array();
	public bool $ignoreJinking = false;//weapon ignores jinking completely (at the moment Antimatter Shredder does so)
	public array $ignoreJinkingArray = array();

    public int|float|array|null $minDamage = null;
    public int|float|null $maxDamage = null;
    public array $minDamageArray = array();
    public array $maxDamageArray = array();

	/*VARIABLE FIRING ARCS. These arrays carry one of TWO meanings, and $splitArcs is what says
	which:

	  $splitArcs = false - PER FIRING MODE, keyed by mode number (1-based, as every other
	    *Array on this class is). changeFiringMode() swaps the live startArc/endArc to the
	    entry for the new mode. Example: BSGLtKineticEnergyWeaponVA, wide in mode 1 and
	    narrow in mode 2.

	  $splitArcs = true - the mount's COMPLETE LIST of arcs, all live at once, keyed from 0
	    (entry 0 repeats the constructor's startArc/endArc). Example: the Shadow
	    Battlecruiser's Heavy Slicer, forward 300-60 plus aft 150-210.

	The two keyings overlap at index 1, so applying the per-mode swap to a split mount used to
	select arc [1] the moment mode 1 was chosen - which is every mount, since construction ends
	in changeFiringMode(1). The live startArc/endArc then held the mount's SECOND arc, and
	everything reading it single-arc (skindance front-arc test here, arc overlays and hex
	targeting in the client) quietly described the wrong side of the ship. changeFiringMode()
	now applies the swap only when the arrays mean modes.*/
    public array $startArcArray = array();
	public array $endArcArray = array();
	
    public bool $exclusive = false; //for fighter guns - exclusive weapon can't bve fired together with others

    public bool $stowed = false; //weapon is physically stowed and non-operational (Antigravity Beam whose Kirishiac Orbital is docked): cannot fire, cannot intercept; set from orbital state on notes load, sent to client via stripForJson

    /*stowed firing arcs (Kirishiac HEAVY Orbital weapon): non-null means the weapon remains
    OPERATIONAL while stowed/docked, just with this reduced arc. applyStowedArcs() swaps the
    live startArc/endArc to match the current $stowed state - all arc consumers (server fire
    validation, client arc display & targeting) then follow automatically. The client learns
    the current arcs via stripForJson (sent whenever stowed arcs are configured).*/
    public ?int $stowedArcStart = null;
    public ?int $stowedArcEnd = null;
    private ?int $deployedArcStart = null; //ctor arcs, remembered on the first swap
    private ?int $deployedArcEnd = null;

    public function setStowedArcs(int $startArc, int $endArc): void{
        $this->stowedArcStart = $startArc;
        $this->stowedArcEnd = $endArc;
    }

    /*call AFTER setting $this->stowed (notes-load time) to point the live arcs at the right set*/
    public function applyStowedArcs(): void{
        if ($this->stowedArcStart === null) return; //no stowed arc set - stowed means non-operational, arcs irrelevant
        if ($this->deployedArcStart === null){
            $this->deployedArcStart = $this->startArc;
            $this->deployedArcEnd = $this->endArc;
        }
        $this->startArc = $this->stowed ? $this->stowedArcStart : $this->deployedArcStart;
        $this->endArc = $this->stowed ? $this->stowedArcEnd : $this->deployedArcEnd;
    }

    /*restricted firing arcs (TURRET JAM - Vree saucer turrets). Non-null means this MOUNT can jam:
    every turn it is damaged it rolls its own d20 (see testArcRestriction) and on
    $arcRestrictionThreshold+ it takes a ReducedArcs critical that locks it to this arc for good
    (until repaired). Declared per weapon INSTANCE from the ship blueprint - the same weapon class
    is used both on 360-degree primary mounts and on ordinary sectional mounts, so this can never
    live on the class. The jam is applied in changeFiringMode (via $arcRestricted) rather than
    directly on $startArc, so a per-mode arc array or a mid-game firing-mode switch cannot restore
    the full mount arc.
    PROTECTED deliberately: the client needs none of this - it learns the jam from the live
    startArc/endArc in stripForJson and the "Turret Mount" tooltip line - and a public property with
    a non-null default would be serialised onto every weapon in the static ship blueprint.*/
    protected ?int $reducedArcStart = null;
    protected ?int $reducedArcEnd = null;
    protected int $arcRestrictionThreshold = 17; //d20 result needed to jam the mount
    protected bool $arcRestricted = false; //true once a ReducedArcs crit is in effect (set in effectCriticals)

    public function setArcRestriction(int $startArc, int $endArc, int $threshold = 17): void{
        $this->reducedArcStart = (int)$startArc;
        $this->reducedArcEnd = (int)$endArc;
        $this->arcRestrictionThreshold = (int)$threshold;
    }

    /*is this mount currently JAMMED? True means $startArc/$endArc are the reduced arc and are the
    only arcs this weapon has - any per-mode/split entry in $startArcArray is a leftover of the
    mount's original arcs and must be ignored (see Firing::isLegalIntercept). A method rather than a
    public property on purpose: methods aren't serialised into the static ship blueprint.*/
    public function isArcRestricted(): bool{
        return $this->arcRestricted || $this->ramProw;
    }

    /*is this weapon TURRET-MOUNTED - a mount that can jam (setArcRestriction)? Its turret is getTurretMates. The Expert Turret
    Officer's posts (OFFICERS_PLAN.md Stage 22). A method, like isArcRestricted, so it never reaches the static blueprint.*/
    public function isTurretMount(): bool{
        return $this->reducedArcStart !== null;
    }

    //may nothing raise this firing mode's fire control ($fixedFireControlModes)? ⚠️ MIRROR PAIR with the client's fixedFireControlModes readers
    public function hasFixedFireControl(int|string|null $mode): bool{
        return in_array((int)$mode, $this->fixedFireControlModes, true);
    }

    public function getFixedFireControlModes(): array{
        return $this->fixedFireControlModes;
    }

    public bool $useOEW = true;
    public array $useOEWArray = array();
    /* WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 3.11/3.13, Stage 12) - A FIGHTER WEAPON THAT
       LOCKS ON WITH THE FLIGHT'S EW INSTEAD OF ITS OFFENSIVE BONUS, and is contested by the
       target's defensive EW down to (never below) the ordinary fighter-versus-profile chance.
       The Mapmaker's Medium Lightning Array (Stage 14) is its only intended user; every other
       fighter weapon in the game keeps offensive bonus PLUS any OEW the flight allocated (D25).
       Read in exactly two places, which are a mirror pair: the FighterFlight branch of
       Weapon::calculateHitBase below, and weaponManager.computeOEW in public/client/weaponManager.js.

       ⚠️ AN ORDINARY INSTANCE PROPERTY, NOT A STATIC - see arch_public_static_on_weapon: a public
       static on a base system class is read back as an instance property by MissileRack's
       stripForJson and takes every missile ship's payload with it.
       Stripped from the client payload when false (ShipCompactor::compactSystem $falseKeys), where
       every read is a truthy test. */
    public bool $useFlightEW = false;
    public int $calledShotMod = -8;
	public array $calledShotModArray = array();     
	public int $factionAge = 1; //1 - Young, 2 - Middleborn, 3 - Ancient, 4 - Primordial

    protected array $possibleCriticals = array(14 => "ReducedRange", 19 => "ReducedDamage", 25 => array("ReducedRange", "ReducedDamage"));

    protected int $firedDefensivelyAlready = 0; //marker used for weapons capable of firing multiple defensive shots, but suffering backlash once
    protected array $incomingPosCache = array(); //memoized launch/source pixel pos per fire order (for getIncomingBearing/getIncomingPos)
	protected bool $autoHit = false;//To show 100% hit chance in front end, Need to pass in strpForJson			        
    protected array $autoHitArray = array(); //Need to pass in strpForJson    
	protected bool $shootsStraight = true; //Denotes for Front End to use Line Arcs, not circles. Need to pass in strpForJson
	protected bool $specialArcs = true;	//Denotes for Front End to redirect to weapon specific function to get arcs. Need to pass in strpForJson
	protected bool $canTargetAllies = false; //To allow front end to target allies.
	protected array $canTargetAlliesArray = array(); //To allow front end to target allies.
    public bool $canTargetAll = false; //Allows weapon to target allies AND enemies, pass to Front End in strpForJson()
	protected bool $canShootMines = false; //marker to let weapons that normally can't shoot MCVs to shoot mines.    
    protected bool $noCollateral = false; //To denote Flash weapons that don't cause collateral damage in hex.
	//Weapons are repaired before "average system", but after really important things! 
	public int|float $repairPriority = 5;//priority at which system is repaired (by self repair system); higher = sooner, default 4; 0 indicates that system cannot be repaired
    

    function __construct(int|float|array $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc, int|float|string|null $output = 0)
    {
        parent::__construct($armour, $maxhealth, $powerReq, $output);

        $this->startArc = (int)$startArc;
        $this->endArc = (int)$endArc;
	    
        //things that are calculated and can change with mode (and are displayed in GUI) - for all modes...
        foreach ($this->firingModes as $i => $modeName) {
            $this->changeFiringMode($i);
            $this->setMinDamage();
            $this->minDamageArray[$i] = $this->minDamage;
            $this->setMaxDamage();
            $this->maxDamageArray[$i] = $this->maxDamage;

			//set AF priority, too!
			$this->setPriorityAF(); 
			if(!isset($this->priorityAFArray[$i])) {
			  $this->priorityAFArray[$i] = $this->priorityAF;
			}
			
			//...and scale!
			if (!isset($this->animationExplosionScaleArray[$i]) || ($this->animationExplosionScaleArray[$i]<=0)){
				if($this->animationExplosionScale>0){ //default exists - use it!
					$this->animationExplosionScaleArray[$i] = $this->animationExplosionScale;
				}else{ //no default - calculate from scratch
					$this->animationExplosionScaleArray[$i] = $this->dynamicScale(0);
				}
			}
        }
        $this->changeFiringMode(1); //reset mode to basic
    }

	/*dynamic assignment of animation scale - based on damage dealt
	  $avgDmg - average damage of weapon 
	   - if provided - function will just use it directly (not modifying it in any way)
	   - if provided as 0 - function will look for it on its own, taking weapon properties into account
	  $multiplier - additional modifier for damage calculation (will be used only if $avgDmg is 0
	
	*/
	public function dynamicScale(int|float $avgDmg, int|float $multiplier = 1): int|float{
		$toReturn = 0.15;		
		if($avgDmg<=0){ //no damage passed - calculate average!
			$avgDmg = $this->getAvgDamage() * $multiplier;
		
			//modify by mode!
			if( ($this->damageType == 'Raking') || ($this->damageType == 'Piercing') ){ //Raking weapons usually have higher yield than comparable Standard weapons, tone this down
				$avgDmg = $avgDmg*0.75; 
			}
			if($this->damageType == 'Flash'){ //make Flash bigger!
				$avgDmg = $avgDmg*1.25; 
			}
			//low Raking mode indicates weaker weapon/thinner beam than damage would suggest, while high Raking mode larger one!
			if($this->raking <10){
				$avgDmg = $avgDmg*0.9; 
			}elseif($this->raking >10){
				$avgDmg = $avgDmg*1.1; 
			}
			//Matter weapons score relatively low damage, but ignore armor - make them more notable ;)
			if($this->weaponClass == 'Matter') {
				$avgDmg = min($avgDmg+6, $avgDmg*1.5); //multiply by 1.5, but no more than +6 
			}
		}
		
		//assign correct size
		/*values changed after discussion with Douglas
		if($avgDmg<4.5){ //REALLY light - even less than d6+1!
			$toReturn = 0.1; 
		}elseif($avgDmg<7.5){ //very light - less than d6+4
			$toReturn = 0.15; 
		}elseif($avgDmg<10){ //light
			$toReturn = 0.2;
		}elseif($avgDmg<12){ //light/medium
			$toReturn = 0.25;
		}elseif($avgDmg<14){ //medium
			$toReturn = 0.3;
		}elseif($avgDmg<17){ //medium/heavy
			$toReturn = 0.35;
		}else{ //heavy and very heavy
			$toReturn = 0.3+(0.1*floor($avgDmg/10)); //0.3 +1 per every full 10 points of average damage
		}
		*/		
		if($avgDmg<4.5){ //REALLY light - even less than d6+1!
			$toReturn = 0.08; 
		}elseif($avgDmg<7.5){ //very light - less than d6+4
			$toReturn = 0.12; 
		}elseif($avgDmg<10){ //light
			$toReturn = 0.15;
		}elseif($avgDmg<12){ //light/medium
			$toReturn = 0.2;
		}elseif($avgDmg<14){ //medium
			$toReturn = 0.25;
		}elseif($avgDmg<17){ //medium/heavy
			$toReturn = 0.3;
		}else{ //heavy and very heavy
			$toReturn = 0.25+(0.1*floor($avgDmg/10)); //0.3 +1 per every full 10 points of average damage
		}
		
		return $toReturn;
	}//endof function dynamicScale()
    
    public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson();

		if ($this instanceof Weapon) {
			$strippedSystem->turnsloaded = $this->turnsloaded;
			//Don't send empty arrays/strings in JSON payload
			if ($this->stowed) $strippedSystem->stowed = true; //non-operational (Kirishiac Orbital docked)
			if (!empty($this->turnsloadedArray)) $strippedSystem->turnsloadedArray = $this->turnsloadedArray;
			//Sustained (alwaysoverloading) classes default these to NON-zero, and game.php fills an
			//absent key from the static blueprint - so their 0 must be sent, or it reads as e.g. "S2".
			if ($this->overloadturns !== 0 || $this->alwaysoverloading) $strippedSystem->overloadturns = $this->overloadturns;
			if ($this->overloadshots !== 0 || $this->alwaysoverloading) $strippedSystem->overloadshots = $this->overloadshots;
			if ($this->extraoverloadshots !== 0) $strippedSystem->extraoverloadshots = $this->extraoverloadshots;
			if (!empty($this->extraoverloadshotsArray)) $strippedSystem->extraoverloadshotsArray = $this->extraoverloadshotsArray;
			if ($this->overloadHiddenFromViewer()) $this->maskOverload($strippedSystem); //OFFICERS_PLAN.md Stage 35
			$strippedSystem->fireOrders = $this->fireOrders;         
			
			if(isset($this->ammunition)){
				$strippedSystem->ammunition = $this->ammunition;
				$strippedSystem->data = $this->data;
			}
			/*this needs to be sent only if weapon suffered crits!*/
			if (count($this->criticals)>0) { //if there was a critical, send all potentially changed data; otherwise, they should be standard and don't need to be sent extra!				
				$strippedSystem->range = $this->range;
				if (!empty($this->rangeArray)) $strippedSystem->rangeArray = $this->rangeArray;	
				$strippedSystem->rangePenalty = $this->rangePenalty;
   				if (!empty($this->rangePenaltyArray)) $strippedSystem->rangePenaltyArray = $this->rangePenaltyArray;    
				$strippedSystem->minDamage = $this->minDamage;
				$strippedSystem->maxDamage = $this->maxDamage;
				if (!empty($this->minDamageArray)) $strippedSystem->minDamageArray = $this->minDamageArray;
				if (!empty($this->maxDamageArray)) $strippedSystem->maxDamageArray = $this->maxDamageArray;
				$strippedSystem->data = $this->data;    
			}
		//Hyach Specialists sometimes require additional info to be sent to front end.
		$ship = $this->unit;
		if ($ship->getSystemByName("HyachSpecialists")){ //Does ship have Specialists system?
			$specialists = $ship->HyachSpecialists;
			$specAllocatedArray = $specialists->specAllocatedCount;
			foreach ($specAllocatedArray as $specsUsed=>$specValue){
				if ($specsUsed == 'Defence'){ //Defence modifies intercept rating, show in system window.
					$strippedSystem->data = $this->data; 				
				}
				if ($specsUsed == 'Weapon'){ //Weapon modifies damage, show in system window.
					if ($this->maxDamage > 0){
											
						$newMinDamage = $this->minDamage+3;
						$newMaxDamage = $this->maxDamage+3;	
       				if ($this->minDamage != $this->maxDamage){								
					$this->data["Damage"] = $newMinDamage . "-" . $newMaxDamage;
					}else{
						$this->data["Damage"] = $newMaxDamage;						
					}					
						$strippedSystem->data = $this->data; 
						$strippedSystem->data["Damage"] = $this->data["Damage"]; 				
					}
				}		
			}
		}

        if($ship instanceof Mine && ($ship->mineType == 'DEW' || $ship->mineType == 'Captor')){ 
            //Need to send updated Fire Control values for DEW/Captor mine weapons.
			$strippedSystem->fireControl = $this->fireControl;
			if (!empty($this->fireControlArray)) $strippedSystem->fireControlArray = $this->fireControlArray;  
			$strippedSystem->autoFireOnly = $this->autoFireOnly; //DEW weapons need to know they are actually autofire on a mine. 
            $strippedSystem->canTargetAll = $this->canTargetAll;                        
        }elseif ($ship instanceof Mine && $ship->getCommandControl()){ 
            //Command Controller can change certain variables, so we need to pass in JSON.
            if (isset($this->preFires)) $strippedSystem->preFires = $this->preFires; 	 
            $strippedSystem->autoFireOnly = $this->autoFireOnly;                                            
        }

        if (isset($this->fireControlArray) && !empty($this->fireControlArray) && !isset($strippedSystem->fireControlArray)) {
            $strippedSystem->fireControlArray = $this->fireControlArray;
        }

        //A system altered this weapon's fire control mid-game (e.g. Gravitic Augmenter Mode 1).
        //Force-send the modified values so the client hit chance reflects them (the client Ship
        //ctor copies JSON fireControl over the static blueprint value).
        if ($this->isModified) {
            $strippedSystem->fireControl = $this->fireControl;
            if (!empty($this->fireControlArray)) $strippedSystem->fireControlArray = $this->fireControlArray;
            $strippedSystem->isModified = $this->isModified;
        }

        /* An officer's added firing mode (OFFICERS_PLAN.md Stage 10): every per-mode field it filled, and the mode list -
           to his own team, and to anyone else only in the data of the turn it was FIRED (a replay, the printed combat
           log, which label the shot by it) or once the game is over. Until then a Piercing mode on a gun that has none
           would point at the Gunner, so anyone else gets the fire control list without it, too. */
        if ($this->addedMode !== null) {
            if ($this->addedModePublic || TacGamedata::$currentGameFinished || $ship->isRevealedToCurrentViewer()
                || Officers::analystReveals($ship, 'arming')) { //Stage 35: an Expert Analyst's arming scan detects "piercing"
                foreach ($this->addedModeFields as $field) {
                    $strippedSystem->$field = $this->$field;
                }
            } else if (isset($strippedSystem->fireControlArray) && is_array($strippedSystem->fireControlArray)) {
                $withoutIt = $strippedSystem->fireControlArray;
                unset($withoutIt[$this->addedMode]);
                $strippedSystem->fireControlArray = $withoutIt;
            }
        }

        /* Officers (OFFICERS_PLAN.md): an Expert Laser Technician aboard (Stage 11) - his team is told this laser may be
           boosted, and everyone else gets its power entries without the boosts, which would name him; an Expert Plasma
           Scientist (Stage 12) - a Plasma Web's longer range, to everyone. Behind the static. */
        if (TacGamedata::$officersPresent && $ship instanceof BaseShip) Officers::weaponForJson($ship, $this, $strippedSystem);

        //Turret jam (ReducedArcs crit): the static blueprint still carries the mount's FULL arc, so
        //the live reduced arc has to travel with the payload - the client merges JSON over the
        //blueprint, and every arc consumer (targeting, "Not In Arc", the hover arc) reads these.
        if ($this->arcRestricted || $this->ramProw) {
            $strippedSystem->startArc = $this->startArc;
            $strippedSystem->endArc = $this->endArc;
        }
        //Ramming Prow: the flag the client's hit chance and weapon selection read, and the tooltip's Arc and "Ramming Prow" lines
        if ($this->ramProw) {
            $strippedSystem->ramProw = true;
            $strippedSystem->data = $this->data;
        }

        /* NEBULA_PLAN.md #12 - a missile's launch and distance ranges, HALVED, so every client range check (they all
           read weapon.range / distanceRange, and shipSystem.js copies the arrays on a mode change) sees the nebula's.
           Halved in the payload, never in the arrays: an ammo rack rebuilds those from its ammo whenever its magazine
           changes. Nebula games only. */
        if (TacGamedata::$nebulaPresent && Nebula::isMissile($this)) Nebula::missileRangesForJson($this, $strippedSystem);

		}
        return $strippedSystem;
    }

	/* OFFICERS_PLAN.md Stage 35 (user's note 2026-10-29: "hidden until the moment a sustained weapon fires") - is this weapon's overload charge
	   hidden from the CURRENT VIEWER? An overloadable weapon charging an overload, or charged and not yet fired (overloadshots still the full
	   extraoverloadshots - the "S2" before its first sustained shot), from anyone but its own team: until the game is over, or an Expert Analyst
	   of the viewer's team scans its arming that turn ("Any special weapon arming modes (sustained, piercing, etc.) currently active are
	   detected"). Once it has fired a sustained shot (0 < overloadshots < extraoverloadshots) the opponent watched it fire: public. The
	   always-sustained classes are sustained by nature, not by an arming choice, and are never hidden. No viewer context: never hidden. */
	private function overloadHiddenFromViewer(): bool{
		if (!$this->overloadable || $this->alwaysoverloading) return false;
		if ($this->overloadshots > 0 && $this->overloadshots < $this->extraoverloadshots) return false;
		$ship = $this->getUnit();
		if (!($ship instanceof BaseShip) || TacGamedata::$currentGameFinished || $ship->isRevealedToCurrentViewer()) return false;
		return !(TacGamedata::$officersPresent && Officers::analystReveals($ship, 'arming'));
	}

	/* ...and its payload without it: no overload counters (the static blueprint's 0 fills them, so the icon reads ordinary loading - turnsloaded
	   climbs alike either way) and its power entries without the overload ones (type 3), every turn's - a past turn's would tell the same. */
	private function maskOverload(stdClass $strippedSystem): void{
		unset($strippedSystem->overloadturns, $strippedSystem->overloadshots);
		if (empty($strippedSystem->power)) return;
		$kept = array();
		foreach ($strippedSystem->power as $power){
			if ((int)$power->type !== 3) $kept[] = $power;
		}
		if (empty($kept)) unset($strippedSystem->power);
		else $strippedSystem->power = $kept;
	}

	//when intercepting shot directed at another ship - can the weapon do it? (called if $freeintercept == true && $freeinterceptspecial == true)
	public function canFreeInterceptShot(?TacGamedata $gd, ?FireOrder $fire, ?BaseShip $shooter, ?BaseShip $target, ?BaseShip $interceptingShip, ?ShipSystem $firingweapon): bool
	{
		return false;
	}
	
    //can intercept at all? true means standard rules apply, false blocks interception
	//added for Vorlon weapons that need to check whether they have power available to continue firing, but interface is large to enable possible further needs
	public function canInterceptAtAll(?TacGamedata $gd, ?FireOrder $fire, ?BaseShip $shooter, ?BaseShip $target, ?BaseShip $interceptingShip, ?ShipSystem $firingweapon): bool
	{
		return true;
	}

	public function getAlwaysHideFireOrders(): bool{
		return $this->alwaysHideFireOrders;
	}

	public function getHideFireOrdersFromEnemies(): bool{
		return $this->hideFireOrdersFromEnemies;
	}

	public function getHideNotesFromEnemies(): bool{
		return $this->hideNotesFromEnemies;
	}

    public function getRange($fireOrder): int|float
    {
        return $this->range;
    }

    public function getWeaponForIntercept(): ShipSystem
    {
        return $this;
    }

    public function getCalledShotMod(): int
    {
        return $this->calledShotMod;
    }

    protected function getWeaponHitChanceMod(int|float|null $turn): int|float
    {
        return 0;
    }

    public function getRakeSize(): int
    {
        return $this->raking;
    }

    public function getAvgDamage(): int|float
    {
        $min = $this->minDamage;
        $max = $this->maxDamage;
        $avg = round(($min + $max) / 2);
        return $avg;
    }
	
	//reimplemented by weapons that have special interaction with shields - eg. SHadow Phasing Pulse Cannon line
    public function shieldInteractionDefense(BaseShip $target, ?BaseShip $shooter, ?array $pos, int|float|null $turn, ShipSystem $shield, int|float $mod): int|float {
		return $mod; //default - just return shield value		
	}
	
	//reimplemented by weapons that have special interaction with shields - eg. SHadow Phasing Pulse Cannon line
    public function shieldInteractionDamage(BaseShip $target, ?BaseShip $shooter, ?array $pos, int|float|null $turn, ShipSystem $shield, int|float $mod) {
		return $mod; //default - just return shield value		
	}
	
    protected function setPriorityAF(): void{
	//sets AF priority if not set explicitly by weapon creator
	//attempt to put high-damage weapons first, to attempt to kill fighters outright or cause heavy damage (so light guns can concentrate on smaller number of craft or finish off damaged one)
	//priorities:
	// 1,2,10 - no change, those are kind of special
	//then Raking, they tend to have high damage output and against fighters they become effectively Standard
	//then heavy Standard weapons
	//then everything else in reverse order (note there's no need to put Matter at the end!)
	if ($this->priorityAF > 0) return;
	switch($this->priority){
		case 7: //heavy Raking
			$this->priorityAF = 3;
			break;
			
		case 8: //light Raking
			$this->priorityAF = 4; 
			break;
			
		case 6: //heavy Standard 
			$this->priorityAF = 5;
			break;
			
		case 9: //Matter and such
			$this->priorityAF = 6;
			break;			
			
		case 5: //medium Standard
			$this->priorityAF = 7;
			break;
			
		case 4: //light Standard
			$this->priorityAF = 8;
			break;
			
		case 3: //very light Standard
			$this->priorityAF = 9;
			break;
			
		default: //no change needed, go for $priority (1,2,10)
			$this->priorityAF = $this->priority;
	}	    
    }


    public function effectCriticals(): void
    {
        $this->dp = 0;
        $this->rp = 0;
        parent::effectCriticals();

        foreach ($this->criticals as $crit) {
            if ($crit instanceof ReducedRange) $this->rp++;
            if ($crit instanceof ReducedDamage) $this->dp++;
        }
        $rp = $this->rp;
        $dp = $this->dp;
        //min/max damage arrays are created automatically, so they will always be present
        if ($dp > 0) {
            $this->effectCriticalDamgeReductions($dp);
            /* //Moved to be it's owned function for it can be called separately from setSystemDataWindow() as well as onConstructed() - DK Apr 2025         
            foreach ($this->firingModes as $dmgMode => $modeName) {
                $mod = $dp * max(2, 0.2 * ($this->maxDamageArray[$dmgMode] - $this->minDamageArray[$dmgMode]));//2 or 20% of variability, whichever is higher
                $avgDmg = ($this->maxDamageArray[$dmgMode] + $this->minDamageArray[$dmgMode]) / 2;
                if ($avgDmg > 0) {
                    $this->dpArray[$dmgMode] = $mod / $avgDmg;//convert to fraction -  of average result
                } else {
                    $this->dpArray[$dmgMode] = 1; //100% reduction
                }
                $this->dpArray[$dmgMode] = min(0.9, $this->dpArray[$dmgMode]); //let's not allow to reduce below something ;) - say, max damage reduction is 90%
                $this->minDamageArray[$dmgMode] = floor($this->minDamageArray[$dmgMode] * (1 - $this->dpArray[$dmgMode]));
                $this->maxDamageArray[$dmgMode] = floor($this->maxDamageArray[$dmgMode] * (1 - $this->dpArray[$dmgMode]));
            } */
        }

        /* ReducedRange makes the shot fall off faster. A weapon that HAS a range penalty gets a
           steeper one; a weapon with NO penalty has nothing to steepen, so it loses 20% of its
           RANGE instead - that is the case the player sees on a Plasma Wave or any other ballistic.

           ⚠️ Drive the per-mode walk from $firingModes, NOT from $rangePenaltyArray. Unlike the
           damage arrays (which __construct fills in for every mode), the range arrays exist only
           when a subclass declares them - so on a single-mode weapon the old foreach had nothing to
           iterate and the whole critical did nothing at all, silently.

           ⚠️ And judge each mode on ITS OWN penalty. The old inner test read the live scalar, so a
           mode whose own penalty was 0 took the "steepen" branch and divided by zero - fatal on
           PHP 8 (a Flak Array sitting in Offensive mode 500s the game on load). */
        while ($rp > 0) {
            $baseline = $this->rangePenalty; //live value, used for any mode that carries no array entry
            $modes = array_unique(array_merge(array_keys($this->firingModes), array_keys($this->rangePenaltyArray)));

            /* A PARTIAL $rangeArray is a trap: changeFiringMode only overwrites $range for a mode
               that HAS an entry, so a mode left out would keep whichever other mode's reduced range
               was applied last. If any mode is about to lose range, give every mode an entry first -
               $range is mode-independent for a weapon that declares no array. */
            foreach ($modes as $dmgMode) {
                $penalty = isset($this->rangePenaltyArray[$dmgMode]) ? $this->rangePenaltyArray[$dmgMode] : $baseline;
                if ($penalty > 0) continue;
                foreach ($modes as $seedMode) {
                    if (!isset($this->rangeArray[$seedMode])) $this->rangeArray[$seedMode] = $this->range;
                }
                break;
            }

            foreach ($modes as $dmgMode) {
                $hasEntry = isset($this->rangePenaltyArray[$dmgMode]);
                $penalty = $hasEntry ? $this->rangePenaltyArray[$dmgMode] : $baseline;

                if ($penalty >= 1) { //long range: -1 per hex becomes -2 per hex
                    $penalty += 1;
                } else if ($penalty > 0) { //short range: -1 per 3 hexes becomes -1 per 2 hexes
                    $penalty = 1 / (round(1 / $penalty) - 1);
                } else { //no range penalty - range itself will be reduced!
                    $this->rangeArray[$dmgMode] = floor($this->rangeArray[$dmgMode] * 0.8); //loss 20% range for very crit
                }

                if ($hasEntry) $this->rangePenaltyArray[$dmgMode] = $penalty;
            }

            //Live scalars, for a weapon that declares no arrays at all - changeFiringMode below
            //re-reads the arrays for one that does.
            if ($baseline >= 1) {
                $this->rangePenalty += 1;
            } else if ($baseline > 0) {
                $this->rangePenalty = 1 / (round(1 / $baseline) - 1);
            }
            $rp--;
        }

        //Turret jam: a ReducedArcs critical locks this mount to its restricted arc. Only a flag is
        //set here - changeFiringMode below does the actual swap, so a per-mode arc array can't win.
        if ($this->reducedArcStart !== null && $this->hasCritical("ReducedArcs", false)) {
            $this->arcRestricted = true;
        }

        //make sure data from table is transferred to current variables
        $this->changeFiringMode($this->firingMode);
    } //endof function effectCriticals

    public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void
    {
        parent::criticalPhaseEffects($ship, $gamedata);
        //Deliberately OUTSIDE the parent's isDestroyed() early return: the turret mount was hit even
        //if this particular gun died, and its surviving turret mate still jams.
        $this->testArcRestriction($ship, $gamedata);
    }

    /* TURRET JAM. A SEPARATE d20, rolled independently of the weapon critical chart: any turn an
       arc-restrictable mount takes damage it rolls, and on $arcRestrictionThreshold+ the turret jams
       to its restricted arc (Vree: 17+, forward 330..30). Because a turret is ONE physical mount, the
       ReducedArcs crit is stamped on every weapon sharing this weapon's linkedFiringGroup, not just
       the gun that was hit.

       Rolled here (crit phase, Pass 2) rather than in testCritical for two reasons: the rule is
       explicitly independent of the crit chart, and several subclasses (missile racks) conditionally
       SKIP parent::testCritical when their ammo explodes, which would silently swallow the roll.

       Once jammed, further hits don't roll again - a turret already locked forward cannot jam harder,
       and this also keeps the crit from being duplicated when both guns on a turret are hit the same
       turn. Crits are flagged updated so getUpdatedCriticals/submitCriticals persists them. */
    protected function testArcRestriction(BaseShip $ship, TacGamedata $gamedata): void
    {
        if ($this->reducedArcStart === null) return; //mount cannot jam
        if (!$this->isDamagedOnTurn($gamedata->turn)) return; //only a hit this turn triggers the roll
        if ($this->hasCritical("ReducedArcs", false)) return; //already jammed

        //an Expert Turret Officer on this turret: "subtract 2 from the die roll" (OFFICERS_PLAN.md Stage 22)
        $relief = TacGamedata::$officersPresent ? Officers::turretJamRelief($ship, $this, $gamedata->turn) : 0;
        if (Dice::d(20) - $relief < $this->arcRestrictionThreshold) return;

        foreach ($this->getTurretMates($ship) as $mate){
            if ($mate->hasCritical("ReducedArcs", false)) continue; //don't double up on a mate already jammed
            $crit = new ReducedArcs(-1, $ship->id, $mate->id, "ReducedArcs", $gamedata->turn);
            $crit->updated = true;
            $mate->setCritical($crit);
        }
    }

    /* This weapon plus every other weapon sharing its turret - same non-null linkedFiringGroup on the
       same unit. An unlinked mount is a turret of one. Public for the Expert Turret Officer, who aids
       every weapon on his turret (Officers, Stage 22). */
    public function getTurretMates($ship): array
    {
        $mates = array($this);
        if ($this->linkedFiringGroup === null) return $mates;

        foreach ($ship->systems as $system){
            if ($system === $this) continue;
            if (!($system instanceof Weapon)) continue;
            if ($system->linkedFiringGroup !== $this->linkedFiringGroup) continue;
            $mates[] = $system;
        }
        return $mates;
    }

    public function effectCriticalDamgeReductions(int $dp, bool $repeat = false): void{
        //damage penalty: 20% of variance or straight 2, whichever is bigger; hold that as a fraction, however! - low rolls should be affected lefss than high ones, after all        
        foreach ($this->firingModes as $dmgMode => $modeName) {
            $variance = $this->maxDamageArray[$dmgMode] - $this->minDamageArray[$dmgMode];
            $mod = $dp * max(2, 0.2 * $variance);
        
            $avgDmg = ($this->maxDamageArray[$dmgMode] + $this->minDamageArray[$dmgMode]) / 2;
        
            if ($avgDmg > 0) {
                $this->dpArray[$dmgMode] = $mod / $avgDmg;
            } else {
                $this->dpArray[$dmgMode] = 1;
            }
        
            $this->dpArray[$dmgMode] = min(0.9, $this->dpArray[$dmgMode]);
        
            $this->minDamageArray[$dmgMode] = floor($this->minDamageArray[$dmgMode] * (1 - $this->dpArray[$dmgMode]));
            $this->maxDamageArray[$dmgMode] = floor($this->maxDamageArray[$dmgMode] * (1 - $this->dpArray[$dmgMode]));
        }
    }

    public function getNormalLoad(): int|float|null
    {
        if ($this->normalload == 0) {
            return $this->getLoadingTime();
        }
        return $this->normalload;
    }

    public function getLoadingTime(): int|float|null
    {
        return $this->loadingtime;
    }

    public function getTurnsloaded()
    {
        return $this->turnsloaded;
    }

    /*if this weapon was to be used for interception of indicated shot - how high intercept mod would be?
        assume that intercept itself is legal
    */
    public function getInterceptionMod(?TacGamedata $gamedata, ?FireOrder $intercepted): int|float
    {
        $interceptMod = 0;
        $shooter = $gamedata->getShipById($intercepted->shooterid);
        $interceptedWeapon = $shooter->getSystemById($intercepted->weaponid);
        if ($interceptedWeapon->hextarget) return 0;//can't intercept uninterceptable or hextarget weapon!
        if ($this->ballisticIntercept && (!($interceptedWeapon->ballistic))) return 0;//can't intercept non-ballistic if weapon can intercept only ballistics!

        $interceptMod = $this->getInterceptRating($gamedata->turn);
        //"intercept ratings reduced by 1" in a nebula - taken off the rating every class reports (NEBULA_PLAN.md #8)
        if (TacGamedata::$nebulaPresent) $interceptMod = Nebula::interceptRating($interceptMod);

// Commenting out this fragmant as it's is duplicated below, and seemed to be causing intercept degradation to apply twice - DK - 4 Jan 24        
 /*       if (!($interceptedWeapon->ballistic || $interceptedWeapon->noInterceptDegradation)) {//target is neither ballistic weapon nor has lifted degradation, so apply degradation!
            for ($i = 0; $i < $intercepted->numInterceptors; $i++) {
                $interceptMod -= 1; //-1 for each already intercepting weapon
            }
        }  */

		if( ($interceptedWeapon->doInterceptDegradation) || (!($interceptedWeapon->ballistic || $interceptedWeapon->noInterceptDegradation)) ) {//target is neither ballistic weapon nor has lifted degradatoin, so apply degradation!
            for ($i = 0; $i < $intercepted->numInterceptors; $i++) {
                $interceptMod -= 1; //-1 for each already intercepting weapon
			}
		}
 
        $interceptMod = max(0, $interceptMod) * 5;//*5: d20->d100
        return $interceptMod;
    }//endof  getInterceptionMod


    public function firedOnTurn(int|float|null $turn): int|float|bool
    {
        foreach ($this->fireOrders as $fire) {
            if ($fire->type != "selfIntercept" && $fire->weaponid == $this->id && $fire->turn == $turn) {
                return true;
            } else if ($fire->type == "selfIntercept" && checkForSelfInterceptFire::checkFired($this->getUnit()->id, $this->id, $turn)) {
                return true;
            }
        }
        return false;
    }
	
	/*mode of fire used - needed to determine whether fire can be sustained*/
    public function firedUsingMode(int|float $turn): int|string|bool|null
    {
        foreach ($this->fireOrders as $fire) {
            if ($fire->type != "selfIntercept" && $fire->weaponid == $this->id && $fire->turn == $turn) {
                return $fire->firingMode;
            } else { //should not happen
                return 0;
            }
        }
        return false;
    }
	
    public function firedOffensivelyOnTurn(int|float|null $turn): bool
    {
        //if ($this instanceof DualWeapon && isset($this->turnsFired[$turn])) return true;
        foreach ($this->fireOrders as $fire) {
            if ($fire->type === 'meteorDefence') continue; //defensive fire, like interception - it must not reveal a stealthed unit
            if ( (strpos($fire->type, 'ntercept') == false) && $fire->weaponid == $this->id && $fire->turn == $turn) {
                return true;
            }
        }
        return false;
    }

    /* This weapon's Meteor Defence declaration for $turn, or null (METEOR_DEFENCE_PLAN.md). A declared
       weapon is committed for the WHOLE turn, whether or not a meteor ever arrives (D1): it may not fire
       or intercept, and firedOnTurn() already counts the declaration, so it also loses its charge (D4). */
    public function getMeteorDefenceOrder(int|float|null $turn): ?FireOrder
    {
        foreach ($this->fireOrders as $fire) {
            if ($fire->type === 'meteorDefence' && $fire->turn == $turn) return $fire;
        }
        return null;
    }

    public function formatFCValue(int|float|null $fc): string
    {
        if ($fc === null)
            return "-";

        return number_format(($fc * 5), 0);
    }

    public function setSystemDataWindow(int|float|null $turn): void
    {			
		//re-create damage arrays, so they reflect loading time...
		foreach ($this->firingModes as $i => $modeName) {
			$this->changeFiringMode($i);
			$this->setMinDamage();
			$this->minDamageArray[$i] = $this->minDamage;
			$this->setMaxDamage();
			$this->maxDamageArray[$i] = $this->maxDamage;
			//set AF priority, too!
			$this->setPriorityAF(); 
			if(!isset($this->priorityAFArray[$i])) {
				$this->priorityAFArray[$i] = $this->priorityAF;
			}
		} 

        //re-apply damage penalties, if any!
        $dp = 0;
        foreach ($this->criticals as $crit) {
            if ($crit instanceof ReducedDamage) $dp++;
        }
        if ($dp > 0) {
            $this->effectCriticalDamgeReductions($dp);
        }

		$this->changeFiringMode(1); //reset mode to basic
            
        if ($this->damageType != '') $this->data["Damage type"] = $this->damageType;
        if ($this->weaponClass != '') $this->data["Weapon type"] = $this->weaponClass;
		
		//this is shown visually, and showing current values would require overriding cache - I'll disable it
        //$this->data["Loading"] = $this->getTurnsloaded() . "/" . $this->getNormalLoad();

        $dam = $this->minDamage . "-" . $this->maxDamage;
        if ($this->minDamage == $this->maxDamage)
            $dam = $this->maxDamage;

        $this->data["Damage"] = $dam;

        if ($this->rangePenalty > 0) {
            $this->data["Range penalty"] = number_format(($this->rangePenalty * 5), 2) . " per hex";
        } 
		if ($this->range > 0) {
            $this->data["Range"] = $this->range;
            if ($this->distanceRange > $this->range) $this->data["Range"] .= '/' . $this->distanceRange;
        }

        $fcfight = $this->formatFCValue($this->fireControl[0]);
        $fcmed = $this->formatFCValue($this->fireControl[1]);
        $fccap = $this->formatFCValue($this->fireControl[2]);
        $this->data["Fire control (fighter/med/cap)"] = "$fcfight/$fcmed/$fccap";
		
        if ($this->guns > 1) {
            $this->data["Number of guns"] = $this->guns;
        }

        if (!($this instanceof Pulse) && $this->shots > 1) {
            $this->data["Number of shots"] = $this->shots;
        }

        if ($this->intercept > 0) {
            $this->data["Intercept"] = "-" . $this->intercept * 5;
        }
		
		//Fighter guns only (weaponManager.checkConflictingFireOrder): blocks the same craft's other weapons of the SAME kind
		//(direct-fire vs ballistic), and once fired the whole flight cannot intercept (Firing::getUnassignedInterceptors)
		if($this->exclusive){
			$kind = $this->ballistic ? 'ballistic' : 'direct-fire';
			$this->data["Exclusive"] = "Cannot fire on the same turn as its fighter's other " . $kind
				. " weapons; if fired, the fighter also cannot intercept";
		}
		//Firing-linked weapons that share a turret (an angular-spread group) note which turret they
		//are mounted on, so the player sees their fire is tied to the turret's other weapon(s). The
		//group tag doubles as the turret's display name here. See weaponManager.getLinkedFiringBlock.
		if ($this->linkedFiringGroup !== null && $this->linkedFiringSpread !== null) {
			$this->data["Firing Link"] = "Mounted on " . $this->linkedFiringGroup;
		}
		//A fighter's tail gun (OFFICERS_PLAN.md Stage 21) - the client rewrites the line for a Navigator bought in the lobby and
		//for an Expert Tailgunner (officers.tailGunLine)
		if ($this->tailGun) {
			$unit = $this->getUnit();
			$this->data["Tail Gun"] = ($unit && !empty($unit->hasNavigator)) ? 'No penalty (navigator)'
				: '-' . (self::TAIL_GUN_PENALTY * 5) . '% on a turn its fighter fires another direct-fire weapon';
		}
		//Turret jam - tell the player the mount can lock up before it happens, and confirm it after.
		//The "Arc" line (set by the parent call below) always shows the arc currently in effect.
		if ($this->reducedArcStart !== null) {
			$this->data["Turret Mount"] = $this->arcRestricted
				? "JAMMED - locked to " . $this->reducedArcStart . ".." . $this->reducedArcEnd
				: "Whole turret may jam to " . $this->reducedArcStart . ".." . $this->reducedArcEnd
					. " on a " . $this->arcRestrictionThreshold . "+ (d20) whenever damaged";
		}
		if ($this->ramProw) {
			$this->data["Ramming Prow"] = $this->ballistic ? "Cannot be fired"
				: "Fires straight ahead only, -" . (self::RAM_PROW_PENALTY * 5) . "% to hit";
		}
        $this->data["Resolution Priority (ship/fighter)"] = $this->priority . '/' . $this->priorityAF;

/*no longer used
        $misc = array();

        if ($this->overloadturns > 0) {
            $misc[] = " OVERLOADABLE";
        }
        if ($this->uninterceptable)
            $misc[] = " UNINTERCEPTABLE";

        //if (sizeof($misc)>0)
        //$this->data["Misc"] = $misc;
*/		

        parent::setSystemDataWindow($turn);
    }

    public function onAdvancingGamedata(BaseShip $ship, TacGamedata $gamedata): void
    {
        $data = $this->calculateLoading($gamedata);
        //OFFICERS_PLAN.md Stage 10 - a weapon an officer reloads faster starts the new turn one turn further on
        if ($data && TacGamedata::$officersPresent && $ship instanceof BaseShip)
            Officers::fasterReload($ship, $this, $data, $gamedata);
        if ($data)
            SystemData::addDataForSystem($this->id, 0, $ship->id, $data->toJSON());
    }

    /* OFFICERS_PLAN.md Stage 10 - an officer's ADDED firing mode (the Expert Gunner's Piercing mode,
       Officers::addPiercingMode): its number, the per-mode fields it filled - the static blueprint has never heard of
       the mode, so stripForJson sends each field whole (the client merges a system's payload over its blueprint key by
       key) - and whether anyone may see it ($addedModePublic: it was fired on the turn this data is for). PROTECTED, so
       no blueprint carries any of it. */
    protected $addedMode = null;
    protected array $addedModeFields = array();
    protected bool $addedModePublic = false;

    public function markAddedMode($mode, array $fields, bool $public): void
    {
        $this->addedMode = $mode;
        $this->addedModeFields = $fields;
        $this->addedModePublic = (bool)$public;
    }


    public function setSystemData(string $data, ?int $subsystem): void
    {
        $array = json_decode($data, true);
        if (!is_array($array))
            return;

        foreach ($array as $i => $entry) {
            if ($i == "loading") {
                if (sizeof($entry) == 4) {
                    $loading = new WeaponLoading(
                        $entry[1],
                        $entry[2],
                        $entry[3],
                        $entry[4],
                        $this->loadingtime,
                        $this->firingMode
                    );
                } elseif (sizeof($entry) == 5) {
                    $loading = new WeaponLoading(
                        $entry[1],
                        $entry[2],
                        $entry[3],
                        $entry[4],
                        $entry[5],
                        $this->firingMode
                    );
                } else {
                    $loading = new WeaponLoading(
                        $entry[1],
                        $entry[2],
                        $entry[3],
                        $entry[4],
                        $entry[5],
                        $entry[6]
                    );
                }

                $this->setLoading($loading);
            }
        }
    }

    public function setInitialSystemData(?BaseShip $ship): void
    {
        $data = $this->getStartLoadingForShip($ship);
        if ($data)
            SystemData::addDataForSystem($this->id, 0, $ship->id, $data->toJSON());
    }

    /* ⭐ THE ONE SEED THAT KNOWS WHAT IT IS MOUNTED ON (WALKERS_OF_SIGMA_PLAN.md 3.10e).
     *
     * User ruling 2026-09-09: "Unlike other Walker ships, the Wanderer phpclass ship's weapons DO
     * start the battle fully charged." A Walker weapon that charges over turns seeds LESS than
     * getNormalLoad() (MediumLightningArray, ChromaticPulseDriver), and the Wanderer is the
     * exception to that - which is a fact about the HULL, not about the weapon.
     *
     * ⭐ getStartLoading() IS THE WRONG PLACE TO ASK, because it does not know its ship and other
     * callers rely on that: HangarOps re-seeds launched craft through it in four places, and
     * dualWeapon/duoWeapon call it on their sub-weapons. Its one caller that DOES have the hull is
     * setInitialSystemData($ship), so the exception lives here and getStartLoading() keeps its
     * no-argument signature everywhere.
     *
     * ⚠️⚠️ setInitialSystemData RUNS ONCE, AT SHIP CREATION (BuyingGamePhase), and writes
     * straight into tac_systemdata. An existing game does not re-seed, so testing this needs a
     * FRESH game rather than a reload, and any Wanderer already on a board keeps the charge it was
     * created with.
     */
    public function getStartLoadingForShip(?BaseShip $ship): WeaponLoading
    {
        if ($this->seedsBelowFullCharge && self::hullStartsFullyCharged($ship)) {
            return $this->getFullStartLoading();
        }
        return $this->getStartLoading();
    }

    /* Hulls whose weapons ignore a restricted seed and open the battle fully charged.
     * ⚠️ KEYED ON phpclass, NEVER ON FACTION: every other Walker hull shares
     * "Walkers of Sigma-957" and must keep the restricted seed.
     *
     * ⚠️⚠️ A CONST, NOT A PUBLIC STATIC PROPERTY, and the replay harness is what proved it has to
     * be. MissileRack::stripForJson walks its ammo objects with
     * ReflectionObject::getProperties(IS_PUBLIC) and then reads each one as `$missile->$key` -
     * and reflection lists public STATICS alongside the instance properties, so a
     * `public static` here threw "Accessing static property LightBallisticTorpedo::
     * $fullyChargedHullClasses as non static" and took the whole gamedata payload of every
     * missile-armed ship down with it (game 4151). The same trap in its other form is why
     * ShipCompactor::annotateSystems reads protected flags through an accessor: a public
     * property on Weapon lands on every ammo entry of every poll. A constant is neither
     * iterated nor serialised. */
    const FULLY_CHARGED_HULL_CLASSES = array('Wanderer');

    public static function hullStartsFullyCharged(?BaseShip $ship): bool
    {
        if (!$ship || !isset($ship->phpclass)) return false;
        return in_array($ship->phpclass, self::FULLY_CHARGED_HULL_CLASSES, true);
    }
/*
    public function getStartLoading()
    {
//        return new WeaponLoading($this->getNormalLoad(), 0, 0, 0, $this->getLoadingTime(), $this->firingMode);
        return new WeaponLoading($this->getNormalLoad(), $this->overloadshots, 0, $this->overloadturns, $this->getLoadingTime(), $this->firingMode);
    }
*/
public function getStartLoading(): WeaponLoading
{
    return $this->getFullStartLoading();
}

/* THE UNRESTRICTED SEED - a weapon at getNormalLoad(), which is what every weapon that does not
   override getStartLoading() opens the battle with. Split out of getStartLoading() so a class that
   DOES override it (to seed less) can still reach the full one for the Wanderer exception above;
   the body is otherwise the method it always was.
   ⚠️ Never override THIS to restrict a seed - override getStartLoading(), or the exception has
   nothing left to return. */
public function getFullStartLoading(): WeaponLoading
{
    $overloadTurns = $this->overloadturns;

    // At game start, no power entries exist yet.
    // If this weapon can overload and we're initializing (Turn 1 setup),
    // start overloadturns at 1 so that Turn 1 displays correctly.
    if ($overloadTurns === 0 && $this->overloadable) {
        $overloadTurns = 1;
    }

    return new WeaponLoading(
        $this->getNormalLoad(),
        $this->overloadshots,
        0,
        $overloadTurns,
        $this->getLoadingTime(),
        $this->firingMode
    );
}

    public function setLoading(?WeaponLoading $loading): void
    {
        if (!$loading)
            return;

        $this->overloadturns = $loading->overloading;
        $this->overloadshots = $loading->extrashots;
	   
	  
        // turnsloaded is set by boostable weapons that are ready.
        // Keep your hands of in that case.
        if (!($this->boostable && ($this->loadingtime <= $this->getTurnsloaded()))) {
            $this->turnsloaded = $loading->loading;
        }else{ //Marcin Sawicki, January 2019: phase 4 loading is now skipped, moved to calculateLoadingFromLastTurn - was just called... so there should be no difference?
	  //so - boostable weapons... behaving the same!
	  $this->turnsloaded = $loading->loading;	
	}	

        $this->loadingtime = $loading->loadingtime;
        $this->firingMode = $loading->firingmode;
    }

    protected function getAmmo(FireOrder $fireOrder): ?ShipSystem
    {
        return null;
    }

    protected function getLoadedAmmo(): int
    {
        return 0;
    }


    public function calculateLoading(TacGamedata $gamedata)
    {
        $phase = $gamedata->phase;
        $normalload = $this->getNormalLoad();
        if ($phase == 2) {
            if ($this->isOfflineOnTurn(TacGamedata::$currentTurn)) {
                return new WeaponLoading(0, 0, $this->getLoadedAmmo(), 0, $this->getLoadingTime(), $this->firingMode);
            } else if ($this->ballistic && $this->firedOnTurn(TacGamedata::$currentTurn)) {
                return new WeaponLoading(0, 0, $this->getLoadedAmmo(), 0, $this->getLoadingTime(), $this->firingMode);
            } else if (!$this->isOverloadingOnTurn(TacGamedata::$currentTurn)) {
                return new WeaponLoading($this->getTurnsloaded(), 0, $this->getLoadedAmmo(), 0, $this->getLoadingTime(), $this->firingMode);
            }
        } else if ($phase == 3) {
            if ($this->preFires && $this->firedOnTurn(TacGamedata::$currentTurn)) {
                return new WeaponLoading(0, 0, $this->getLoadedAmmo(), 0, $this->getLoadingTime(), $this->firingMode);
            }else if ($this->ballistic && $this->firedOnTurn(TacGamedata::$currentTurn)) {
                return new WeaponLoading(0, 0, $this->getLoadedAmmo(), 0, $this->getLoadingTime(), $this->firingMode);
            }
        } else if ($phase == -1) {
            $weaponLoading = $this->calculateLoadingFromLastTurn($gamedata);                   
            $this->setLoading($weaponLoading);

            if ($this->overloadshots === -1) {
                return new WeaponLoading(0, 0, $this->getLoadedAmmo(), 0, $this->getLoadingTime(), $this->firingMode);
            } else {
                $newloading = $this->getTurnsloaded() + 1;            
                if ($newloading > $normalload)
                    $newloading = $normalload;
 
                $newExtraShots = $this->overloadshots;
                $overloading = $this->overloadturns + 1;
                if ($overloading >= $normalload && $newExtraShots == 0)
                    $newExtraShots = $this->extraoverloadshots;

                if ($overloading > $normalload)
                    $overloading = $normalload;

                return new WeaponLoading($newloading, $newExtraShots, $this->getLoadedAmmo(), $overloading, $this->getLoadingTime(), $this->firingMode);
            }

        }

        return new WeaponLoading($this->getTurnsloaded(), $this->overloadshots, $this->getLoadedAmmo(), $this->overloadturns, $this->getLoadingTime(), $this->firingMode);
    }


    private function calculateLoadingFromLastTurn(TacGamedata $gamedata): ?WeaponLoading
    {
        if ($this->ballistic && !(checkForSelfInterceptFire::checkFired($this->getUnit()->id, $this->id, $gamedata->turn -1))) {
            $ship = $this->getUnit();              
            if ($ship instanceof Mine) {
                $firedNormal = false;
               
                foreach ($this->fireOrders as $fire) {
                    if ($fire->type == "normal" && $fire->weaponid == $this->id && $fire->turn == ($gamedata->turn - 1)) {
                        $firedNormal = true;
                        break;
                    }
                }
                
                if (!$firedNormal) {
                    return null;
                }
            } else {
                return null;
            }
        }

        /* Accelerator-type weapons (normalload > 0, e.g. Molecular Slicer Beam) charge up
         * over several turns; getStartLoading() sets them to full normalload. But while a
         * weapon is destroyed it should not keep holding charge - a destroyed accelerator
         * revived by Self Repair would otherwise come back at full turnsloaded (e.g. 3/3).
         * Reset it to base loading so it must charge back up from the bottom, same as a fresh
         * mount. This fires whether the weapon is still destroyed as of the turn we advance
         * FROM, OR was destroyed during that turn and revived the same turn (Self Repair stamps
         * its undestroy on the destroying turn, so isDestroyed() alone would miss it).
         * NB: the caller (calculateLoading, phase -1) adds +1 to the returned loading, so we
         * return getLoadingTime()-1 to LAND on getLoadingTime() (e.g. 1/3 for a Slicer). */
        if ($this->normalload > 0
            && ($this->isDestroyed($gamedata->turn - 1) || $this->wasDestroyedThisTurn($gamedata->turn - 1))) {
            $baseLoad = max(0, $this->getLoadingTime() - 1);
            return new WeaponLoading($baseLoad, 0, $this->getLoadedAmmo(), 0, $this->getLoadingTime(), $this->firingMode);
        }


        //OFFICERS_PLAN.md Stage 17 - a gun an Expert Ion Technician boosted with thrust that did not fire "discharges and is treated as having fired anyway"
        if ($this->firedOnTurn($gamedata->turn -1) || (TacGamedata::$officersPresent && Officers::ionDischarged($this, $gamedata->turn -1))) {
            if ($this->firedUsingMode($gamedata->turn -1)==1) {//only basic mode counts for sustaining! otherwise shot was just not sustained
                if ($this->overloadshots > 0) {
                    $newExtraShots = $this->overloadshots - 1;
                    //if you have extra shots use them
                    if ($newExtraShots === 0) {
                        //if extra shots are reduced to zero, go to cooldown
                        //return new WeaponLoading(0, -1, $this->getLoadedAmmo(), 0, $this->getLoadingTime(), $this->firingMode);
                        //...which SHOULD mean - go to normal loading and throw a crit forcing shutdown ! 	
                        //proper loading calculation below, critical here would not be saved - it needs to be thrown right after firing
                        return new WeaponLoading(0, 0, $this->getLoadedAmmo(), 0, $this->getLoadingTime(), $this->firingMode);
                    } else {
                        //if you didn't use the last extra shot, keep on going.
                        return new WeaponLoading($this->getTurnsloaded(), $newExtraShots, $this->getLoadedAmmo(), $this->overloadturns, $this->getLoadingTime(), $this->firingMode);
                    }
                } else {
                    //Situation normal, no overloading -> lose loading
                    return new WeaponLoading(0, 0, $this->getLoadedAmmo(), 0, $this->getLoadingTime(), $this->firingMode);
                }
            } else {
                //Situation normal, no overloading -> lose loading
                return new WeaponLoading(0, 0, $this->getLoadedAmmo(), 0, $this->getLoadingTime(), $this->firingMode);
            }
        } else {
            //cannot save the extra shots from everload -> lose loading and cooldown
            if ($this->overloadshots > 0 && $this->overloadshots < $this->extraoverloadshots) {
                if ($this->isOverloadingOnTurn(TacGamedata::$currentTurn)) {
                    return new WeaponLoading(0, 0, $this->getLoadedAmmo(), 1, $this->getLoadingTime(), $this->firingMode);
                } else {
                    return new WeaponLoading(0, 0, $this->getLoadedAmmo(), 0, $this->getLoadingTime(), $this->firingMode);
                }
            }
        }

        return new WeaponLoading($this->getTurnsloaded(), $this->overloadshots, $this->getLoadedAmmo(), $this->overloadturns, $this->getLoadingTime(), $this->firingMode);
    }

	
	//returns $turnsloaded if >0 and weapon is enabled; 
	//if weapon is disabled, returns 0
	//if $turnsloaded is 0 and weapon is enabled (meaning it has just been fired) - returns time that passed from most recent shot (or being disabled)
	//..for some reason does not work - possibly loaded date does not contain proper historical firing references...
	/*
	public function getLoadingBeforeCurrentShot()
	{
		if ($this->turnsloaded >=1 ) return $this->turnsloaded;
		if ($this->isOfflineOnTurn(TacGamedata::$currentTurn)) return 0;
		//weapon is enabled and has just been fired... calculate time that passed from most recent shot
		$turnsArmed = 1; //current turn, at the very least
		for($turnToCheck = TacGamedata::$currentTurn -1; $turnToCheck >= 0; $turnToCheck--){
			if ($turnToCheck == 0) { //start of game - meaning weapon is fully charged
				$turnsArmed = $this->loadingtime;
				break;
			}
			if ($this->isOfflineOnTurn($turnToCheck)) break; //weapon was disabled
			if ($this->firedOnTurn($turnToCheck)) break; //weapon was fired
			$turnsArmed++; //weapon was armed, increase loading time
			if($turnsArmed >= $this->loadingtime) break; //full loading time reached, no point checking further
		}
		return $turnsArmed;
	} //endof function getLoadingBeforeCurrentShot
	*/
	
    public function beforeTurn(?BaseShip $ship, int|float|null $turn, ?int $phase): void
    {
        parent::beforeTurn($ship, $turn, $phase);
    }

    public function getDamage(?FireOrder $fireOrder): int|float|null
    {
        return 0;
    }

    public function setMinDamage()
    {

    }

    public function setMaxDamage()
    {

    }
    
     public function getBonusDamage(): int{
		$bonusDamage = 0;	
		//Hyach Specialists sometimes require additional info to be sent to front end.
		$ship = $this->unit;			
		if ($ship->getSystemByName("HyachSpecialists")){ //Does ship have Specialists system?
			$specialists = $ship->HyachSpecialists;
			$specAllocatedArray = $specialists->specAllocatedCount;
			foreach ($specAllocatedArray as $specsUsed=>$specValue){
				if ($specsUsed == 'Weapon'){ //Weapon Specialists add 3 damage.
				$bonusDamage = 3;									
				}		
			}
		}	
		//Matter Weapons Expert (OFFICERS_PLAN.md Stage 3; in this weapon, Stage 8): +1 on a shot in a Matter
		//mode - weaponClass is the fired mode's by now. Behind the static, so an ordinary game pays one read per shot.
		if (TacGamedata::$officersPresent && $this->weaponClass === 'Matter' && $ship instanceof BaseShip){
			$bonusDamage += Officers::matterDamageBonus($ship, $this);
		}
		//Expert Laser Technician (Stage 11): +3 Spinal, +2 Blast, +1 any other laser - on a shot in a Laser mode. Behind the static.
		if (TacGamedata::$officersPresent && $this->weaponClass === 'Laser' && $ship instanceof BaseShip){
			$bonusDamage += Officers::laserDamageBonus($ship, $this);
		}
		return $bonusDamage;
    }   

/*replacing this with function just accepting distance as parameter and returning penalty!
    public function calculateRangePenalty(OffsetCoordinate $pos, BaseShip $target)
    {
        $targetPos = $target->getHexPos();
        $dis = mathlib::getDistanceHex($pos, $targetPos);

        $rangePenalty = ($this->rangePenalty * $dis);
        $notes = "shooter: " . $pos->q . "," . $pos->r . " target: " . $targetPos->q . "," . $targetPos->r . " dis: $dis, rangePenalty: $rangePenalty";
        return Array("rp" => $rangePenalty, "notes" => $notes);
    }
*/
    /* A to-hit goal on the d20 scale -> the percentage a shot needs. ⚠️ MIRROR PAIR with
       weaponManager.goalToPercent (JS): the two MUST round alike, or the page shows one chance and
       the server rolls against another.
       The goal is a sum of fractions (a 0.33 or 0.66 range penalty per hex, half and third points
       of ELINT support), and the page and the server add its terms in different orders - so a goal
       that is exactly on a half percent (a Gravitic Cannon, 0.33 a hex, at 10 hexes: x.5) came out
       as 18.499999... on one side and 18.5 on the other, and rounded apart. The value is therefore
       snapped to six decimals first, which takes the adding order out of it, and only then rounded
       (a half away from zero, as round() always did here). Still a float, as round() returned. */
    public static function goalToPercent(int|float $goal): int|float
    {
        return round(round($goal * 5, 6));
    }

    public function calculateRangePenalty(int|float $distance): int|float
    {
        $rangePenalty = $this->rangePenalty * $distance;
        return $rangePenalty;
    }

    /* ================= WALKERS OF SIGMA-957 - ENERGY DRAINING FIELD =====================
       Three small helpers, kept together because they are one rule read three ways. The
       client mirrors the first two in weaponManager (getEdfPenaltyHexes / getEdfPenalty).

       ⭐ WHAT "ESPECIALLY DISRUPTIVE TO PLASMA AND ANTIMATTER" MEANS (user ruling, 2026-09-04).
       Every INTERVENING hex of somebody else's field is -1 to hit for every weapon in the game.
       For a young or middleborn race's Plasma and Antimatter, each of those hexes counts TWICE:
         - BOTH classes: -2 to hit per hex instead of -1.
         - PLASMA also: each hex counts twice for the rangeDamagePenalty, so it adds one hex of
           range apiece at damage time. Antimatter's range is NOT touched anywhere.
       Nothing else in the range arithmetic changes - $distanceForPenalty is the real distance
       for every weapon in the game, EDF or no EDF.
       ==================================================================================== */

    /* How many hexes of somebody ELSE'S field lie between the two ends. INTERVENING ONLY -
       neither endpoint counts; TacGamedata::getEdfPenaltyHexes is the authority.
       ⚠️ GATED ON THE STATIC, NOT ON THE MAP. Every caller of this sits on a path that runs
       for every shot of every weapon in every game, so an ordinary game must pay one false
       boolean read and nothing else - no hex-line walk, no map lookups. Do not "simplify"
       the gate away. */
    protected function getEdfCrossedHexes(BaseShip $shooter, OffsetCoordinate $fromPos, OffsetCoordinate $toPos, TacGamedata $gamedata): int
    {
        if (!TacGamedata::$edfPresent) return 0;
        if ($gamedata === null) return 0;
        if (!($fromPos instanceof OffsetCoordinate) || !($toPos instanceof OffsetCoordinate)) return 0;
        return (int)$gamedata->getEdfPenaltyHexes($fromPos, $toPos, isset($shooter->team) ? $shooter->team : null);
    }

    /* The two weapon classes the field is "especially disruptive" to, and only for young and
       middleborn races - an advanced race's plasma is not affected. */
    protected function isEdfDisruptedClass(BaseShip $shooter): bool
    {
        if (!$shooter || !isset($shooter->factionAge) || $shooter->factionAge >= 3) return false;
        return ($this->weaponClass == 'Plasma' || $this->weaponClass == 'Antimatter');
    }

    /* The to-hit penalty in d20 units: the hex count, doubled for the two disrupted classes.
       Mirrored client-side by weaponManager.getEdfPenalty - keep the pair in step. */
    public function getEdfHitPenalty(BaseShip $shooter, int $edfHexes): int
    {
        if ($edfHexes <= 0) return 0;
        return $this->isEdfDisruptedClass($shooter) ? ($edfHexes * 2) : $edfHexes;
    }

    /* Extra hexes of range for the rangeDamagePenalty: PLASMA ONLY. Antimatter's half of the
       rule is spent entirely on the to-hit penalty above and its range is left alone.
       ⚠️ Recomputed here rather than carried from calculateHitBase: damage is resolved in a
       separate pass (Firing::fireWeapons -> getDamageMod) with no access to that method's
       locals, and a ballistic's damage is scored from the hex it flew in from, which is the
       $pos the caller already resolved. */
    protected function getEdfDamageRangeBonus($shooter, $target, $sourcePos, $gamedata): int
    {
        if (!TacGamedata::$edfPresent) return 0;
        if ($this->weaponClass != 'Plasma') return 0;
        if (!$this->isEdfDisruptedClass($shooter)) return 0;
        $targetPos = ($target instanceof BaseShip) ? $target->getHexPos() : $target;
        return $this->getEdfCrossedHexes($shooter, $sourcePos, $targetPos, $gamedata);
    }


	protected function isFtrFiringNonBallisticWeapons(BaseShip $shooter, FireOrder $fireOrder): bool
    {
        // first get the fighter that is armed with this weapon
        // We have to go looking for it because the shooter is a flight,
        // not an individual fighter.
        $fighterSys = $shooter->getFighterBySystem($fireOrder->weaponid);

        // now recheck all the fighter's weapons
	///but do NOT count defensive fire!
        foreach ($fighterSys->systems as $weapon) {
			if ($weapon instanceOf Weapon){
				//if (!$weapon->ballistic && $weapon->firedOnTurn(TacGamedata::$currentTurn)) {
				if (!$weapon->ballistic && $weapon->firedOffensivelyOnTurn(TacGamedata::$currentTurn)) { //defensive fire is out of player control, mostly, so should not be penalized
					return true;
				}
			}
        }

        return false;
    } //endof function isFtrFiringNonBallisticWeapons

    const TAIL_GUN_PENALTY = 2; //-10%: the tabletop -2 for firing a tail gun "together with main gun" (FV_factions.txt, the Tiqincc)

    public function setTailGun(): void{
        $this->tailGun = true;
    }

    public function isTailGun(): bool{
        return $this->tailGun;
    }

    /* RAMMING PROW (Fighter::fitRamProw): "its weapons firing arc is reduced to the row of hexes extending directly ahead of the
       fighter. In addition, any weapons fire is at a -2 penalty" - and (user ruling 2026-11-01) no ballistic weapon may be used
       at all, which the client refuses (weaponManager.selectWeapon), as it enforces every arc. The row ahead is 359..1, not
       0..0 or 360..0: Mathlib::isInArc reads start == end as a full circle, and so does the client once mathlib.addToDirection
       has turned 360..0 by the craft's facing. Bearings are whole degrees on both ends, so only the hexes dead ahead fall in it
       until 33 hexes out. ⚠️ MIRROR PAIR with weaponManager.getRamProwMod (JS) for the to-hit. */
    const RAM_PROW_PENALTY = 2; //-10%
    const RAM_PROW_ARC_START = 359;
    const RAM_PROW_ARC_END = 1;

    public function fitRamProw(): void{
        $this->ramProw = true;
        $this->startArc = self::RAM_PROW_ARC_START;
        $this->endArc = self::RAM_PROW_ARC_END;
    }

    public function hasRamProw(): bool{
        return $this->ramProw;
    }

    //in calculateHitBase's fighter branch
    public function getRamProwMod(): int{
        return $this->ramProw ? -self::RAM_PROW_PENALTY : 0;
    }

    /* ⭐ A tail gun's to-hit modifier (OFFICERS_PLAN.md Stage 21), in calculateHitBase's fighter branch: -TAIL_GUN_PENALTY on a
       turn its craft also fires another DIRECT-FIRE weapon - "not ballistic weapons fired in Initial Orders phase like Torpedoes, only
       other direct fire weapons fired during Firing Phase" (user ruling 2026-10-21); an interception, a Meteor Defence declaration and
       the ramming attack are not firing it either - isFtrFiringNonBallisticWeapons' own filter - unless the flight has a navigator to work it
       (user ruling 2026-10-21: the Badger, the Rogolon Vostor, a Navigator bought on an ARC). An Expert Tailgunner serving that
       turn waives the penalty; a tail gun without one gains Officers::TAILGUNNER_BONUS instead, "with that gun only", and a
       penalised one fired alone gains nothing (user ruling). ⚠️ MIRROR PAIR with weaponManager.getTailGunMod (JS). */
    public function getTailGunMod(BaseShip $flight, int|float|null $turn): int|float{
        if (!$this->tailGun || !($flight instanceof FighterFlight)) return 0;
        $penalised = !$flight->hasNavigator;
        if (TacGamedata::$officersPresent && Officers::hasTailgunner($flight, $turn)) return $penalised ? 0 : Officers::TAILGUNNER_BONUS;
        if (!$penalised || !$this->craftFiresOtherWeapon($flight, $turn)) return 0;
        return -self::TAIL_GUN_PENALTY;
    }

    protected function craftFiresOtherWeapon(BaseShip $flight, int|float|null $turn): bool{
        $craft = $flight->getFighterBySystem($this->id);
        if ($craft === null) return false;
        foreach ($craft->systems as $system){
            if ($system === $this || !($system instanceof Weapon) || $system->isRammingAttack || $system->ballistic) continue;
            if ($system->firedOffensivelyOnTurn($turn)) return true;
        }
        return false;
    }

    public function getFiringHex(?TacGamedata $gamedata, ?FireOrder $fireOrder){
        $shooter = $gamedata->getShipById($fireOrder->shooterid);
		$pos = $shooter->getHexPos();
		$launchPos = null;

        if ($this->ballistic) {
            $movement = $shooter->getLastTurnMovement($fireOrder->turn);
            $launchPos = $movement->position;
        } else {
            $launchPos = $pos;
        }
       return $launchPos;
	}//endof getFiringHex

    /*
     * Relative bearing of an incoming shot from $observer's perspective.
     * Replaces the repeated `if ($weapon->ballistic) getBearingOnPos(launchPos) else getBearingOnUnit(shooter)` pattern.
     * $sourceOverride (pixel coords) lets callers force a synthetic source - used by Piercing 3rd-part to model
     * the exit slug coming from the target's interior, not the original shooter.
     * Non-ballistic path keeps getBearingOnUnit($shooter) so the same-hex initiative tiebreak still applies.
     */
    public function getIncomingBearing(?BaseShip $observer, ?FireOrder $fireOrder, ?TacGamedata $gamedata, $sourceOverride = null): int|float
    {
        if ($sourceOverride !== null) {
            return $observer->getBearingOnPos($sourceOverride);
        }
        if ($this->ballistic) {
            $launchPos = $this->getIncomingPos($fireOrder, $gamedata);
            return $observer->getBearingOnPos($launchPos);
        }
        $shooter = $gamedata->getShipById($fireOrder->shooterid);
        return $observer->getBearingOnUnit($shooter);
    }

    /*
     * Pixel-space source position of an incoming shot. Memoized per fire order.
     * Ballistic: launch hex from getFiringHex (polymorphic - covers BallisticMineLauncher, ProximityLaser etc).
     * Non-ballistic: shooter's current hex position in pixel coords.
     */
    public function getIncomingPos(?FireOrder $fireOrder, ?TacGamedata $gamedata, $sourceOverride = null): ?array
    {
        if ($sourceOverride !== null) return $sourceOverride;
        $key = spl_object_id($fireOrder);
        if (!isset($this->incomingPosCache[$key])) {
            if ($this->ballistic) {
                $launchHex = $this->getFiringHex($gamedata, $fireOrder);
                $this->incomingPosCache[$key] = mathlib::hexCoToPixel($launchHex);
            } else {
                $shooter = $gamedata->getShipById($fireOrder->shooterid);
                $this->incomingPosCache[$key] = $shooter->getCoPos();
            }
        }
        return $this->incomingPosCache[$key];
    }

    /*Marcin Sawicki: is there a chance that defender has choice of target section? */
    public function isTargetAmbiguous(TacGamedata $gamedata, FireOrder $fireOrder): bool
    {
        if ($fireOrder->calledid != -1) return false; //no choice for called shot
        $shooter = $gamedata->getShipById($fireOrder->shooterid);
        $target = $gamedata->getShipById($fireOrder->targetid);


        if ($target == null) return true; //target is a hex rather than unit, probability of ambiguosness is relatively high
        if ($target instanceof FighterFlight) return false; //shot at fighter may be ambiguous, but there's no point in postponing the decision!

        $pos = $shooter->getCoPos();
        $ambiguous = false;

		$launchHex = $this->getFiringHex($gamedata, $fireOrder);	
		$launchPos = mathlib::hexCoToPixel($launchHex);
/*
		if($this->ballistic){
			$movement = $shooter->getLastTurnMovement($fireOrder->turn);
			$launchPos = mathlib::hexCoToPixel($movement->position);
		}else{
			$launchPos = $pos;
		}
*/		
		if($this->ballistic){
			$ambiguous = $target->isHitSectionAmbiguousPos($launchPos, $fireOrder->turn);
		}else{
			$ambiguous = $target->isHitSectionAmbiguous($shooter, $fireOrder->turn);
		}
		return $ambiguous;
	} //endof function isTargetAmbiguous
	

	/*calculate base chance to hit for ramming attack*/
	public function calculateHitBaseRam(TacGamedata $gamedata, FireOrder $fireOrder): ?int{
		if ($fireOrder->calledid != -1) return 0;//can't call ramming attack!
		$shooter = $gamedata->getShipById($fireOrder->shooterid);
		$target = $gamedata->getShipById($fireOrder->targetid);
		if (($target instanceof FighterFlight) && (!($shooter instanceof FighterFlight))) return 0;//ship has no chance to ram a fighter!

		//half-phased and non-half-phased ship cannot ram each other
		$shooterHalfphased = Movement::isHalfPhased($shooter, $gamedata->turn);
		$targetHalfphased = Movement::isHalfPhased($target, $gamedata->turn);
		if ($shooterHalfphased != $targetHalfphased) return 0;

		$hitChance = 8; //base: 40%

		if ($target->Enormous) $hitChance+=6;//+6 vs Enormous units
		if ($shooter->Enormous) $hitChance+=6;//+6 if ramming unit is Enormous
		
		//after re-reading the rules - this bonuss does not apply when the unit interacting is a fighter - adding appropriate restriction 
		if ( (!($shooter instanceof FighterFlight)) && ($target->shipSizeClass >= 3) && ($shooter->shipSizeClass <3)) $hitChance += 2;//+2 if target is Capital and ramming unit is not
		
		if ( ($shooter->shipSizeClass >= 3) && ($target->shipSizeClass <3)) $hitChance -= 2;//-2 if shooter is Capital and rammed unit is not
		
		if (($shooter instanceof FighterFlight) && (!($target instanceof FighterFlight))) $hitChance += 4;//+4 for fighter trying to ram a ship
		
		$targetSpeed = abs($target->getSpeed()); //I think speed cannot be negative, but just in case ;)
		switch($targetSpeed) {
		    case 0: //+5 if the target is not moving.
			$hitChance += 5;
			break;
		    case 1://+3 if the target is moving speed 1.
			$hitChance += 3;
			break;
		    case 2://+2 if the target is moving speed 2 or 3.
		    case 3:
			$hitChance += 2;
			break;
		    case 4://+1 if the target is moving speed 4 or 5.
		    case 5:
			$hitChance += 1;
			break;
		    default: //this means >5; ‐1 for every 5 points of speed (or fraction thereof) that the target is moving faster than 5.
			$hitChance -= ceil(($targetSpeed-5)/5);
		}
		//‐1 for every level of jinking the ramming or target unit is using
		$hitChance -= Movement::getJinking($shooter, $gamedata->turn);
		$hitChance -= Movement::getJinking($target, $gamedata->turn);
		//fire control: usually 0, but units specifically designed for ramming may have some bonus!
		$hitChance += $this->fireControl[$target->getFireControlIndex()];

		//range penalty - based on ramming units' speed (typical ramming has no range penalty, but HKs do!
		//The Orieni Hunter-Killers take a "HK Targeting" penalty per hex moved this turn to reach the
		//ramming hex (speed == hexes moved). Normally -1/3 (each class' own rangePenalty); when the flight
		//is UNCONTROLLED (command link severed - node shortfall or ELINT jamming) it worsens to -1/2,
		//reflecting the loss of the control node's firing-solution computers. Gated to the three HK classes.
		$ownSpeed = abs($shooter->getSpeed());
		$rangePenalty = $this->rangePenalty;
		$hkClasses = array("HkShiningStar", "HkShiningLight", "hkBlazingStarGC");
		if (in_array($shooter->phpclass, $hkClasses, true)){
			$sample = $shooter->getSampleFighter();
			if ($sample && $sample->hasCritical("Uncontrolled", $gamedata->turn) > 0){
				$rangePenalty = 0.5; //-1/2 hexes when uncontrolled
			}
		}
		$speedPenalty = $rangePenalty * $ownSpeed;
		$hitChance -= $speedPenalty;
		
		$hitChance = round($hitChance * 5); //convert d20->d100

		$hitLoc = null;
		$hitLoc = $target->getHitSection($shooter, $fireOrder->turn);
	    	$target->setExpectedDamage($hitLoc, $hitChance, $this, $shooter);


		$notes = $fireOrder->notes . "RAMMING, final hit chance: $hitChance";
		$fireOrder->chosenLocation = $hitLoc;
		$fireOrder->needed = $hitChance;
		$fireOrder->notes = $notes;
		$fireOrder->updated = true;
	return null; }//endof function calculateHitBaseRam



 /*calculate base chance to hit (before any interception is applied) - Marcin Sawicki*/
    public function calculateHitBase(TacGamedata $gamedata, FireOrder $fireOrder){
		$this->changeFiringMode($fireOrder->firingMode);//changing firing mode may cause other changes, too! - certainly important for calculating hit chance...
		if ($this->isRammingAttack) return $this->calculateHitBaseRam($gamedata, $fireOrder);
        $shooter = $gamedata->getShipById($fireOrder->shooterid);
        $target = $gamedata->getShipById($fireOrder->targetid);

        if($target == null){ //Somehow a hex targeted weapon made it to the normal fire function, don't proceed as it'll bug out.
                    $fireOrder->needed = 0; // Auto-miss!
                    $fireOrder->updated = true;
                    $this->uninterceptable = true;
                    $this->doNotIntercept = true;
                    $fireOrder->pubnotes .= "<br>ERROR: Null target shot attempted in normal fire routines.";
    
                    return null;
                }
        /* //Handled in Front End        
        // Attached pod facing restriction: pod can only be shot if its attachment location on the host ship faces the shooter
        if (!empty($target->attached)) {
            $hostShipId = key($target->attached);
            $podLocation = (int)$target->attached[$hostShipId];
            
            if ($podLocation !== 0) {
                $hostShip = $gamedata->getShipById($hostShipId);
                if ($hostShip) {
                    $relativeBearing = $hostShip->getBearingOnUnit($shooter);
                    $locs = $hostShip->getLocations();
                    $locationFacesShooter = false;
                    foreach ($locs as $loc) {
                        if ($loc['loc'] === $podLocation && mathlib::isInArc($relativeBearing, $loc['min'], $loc['max'])) {
                            $locationFacesShooter = true;
                            break;
                        }
                    }
                    if (!$locationFacesShooter) {
                        $fireOrder->needed = 0;
                        $fireOrder->updated = true;
                        $fireOrder->pubnotes .= "<br>Boarding pod is on an unexposed facing and cannot be targeted from this angle.";
                        return;
                    }
                }
            }
        }
        */
        /*
        // Firing Arc Blocker for Grappling Claws - Also handled in Front End
        if (!$this->isBoardingAction && $this->isTargetInGrapplingClawBlindSpot($shooter, $target)) {
            $notes = ' Cannot Target: in a Grappling Claw blind spot. ';
            $fireOrder->needed = 0; //auto-miss
            $fireOrder->notes .= $notes;
            $fireOrder->updated = true;
            return;
        }
        */

        $pos = $shooter->getHexPos();
		$targetPos = $target->getHexPos();
        $jammermod = 0;
        $jinkSelf = 0;
        $jinkTarget = 0;
        $defence = 0;
        $mod = 0;
        $oew = 0;
		
		$launchPos = $this->getFiringHex($gamedata, $fireOrder);
/*			
        if ($this->ballistic) {
            $movement = $shooter->getLastTurnMovement($fireOrder->turn);
            $launchPos = $movement->position;

        } else {
            $launchPos = $pos;
        }
*/
        if (!$this->isInDistanceRange($shooter, $target, $fireOrder)) {
            // Target is not in distance range. Auto-miss.
            $notes = ' Target moved out of range. ';
            $fireOrder->needed = 0; //auto-miss
            $fireOrder->notes .= $notes;
            $fireOrder->updated = true;
            return null;
        }

        /*replaced by different calculation later
		$rp = $this->calculateRangePenalty($launchPos, $target);		
        $rangePenalty = $rp["rp"];
		*/

        /*//Old Jinking logic
        if ($shooter instanceof FighterFlight) $jinkSelf = Movement::getJinking($shooter, $gamedata->turn);  //count own jinking always

        if ($target instanceof FighterFlight) {
            if ((!($shooter instanceof FighterFlight)) || $this->ballistic) //non-fighters and ballistics always affected by jinking
            {
                $jinkTarget = Movement::getJinking($target, $gamedata->turn);
            } elseif ($jinkSelf > 0 || mathlib::getDistance($shooter->getCoPos(), $target->getCoPos()) > 0) { //fighter direct fire unaffected at range 0
                $jinkTarget = Movement::getJinking($target, $gamedata->turn);
            }
        }
		// if jinking is ignored - make it so
		if($this->ignoreJinking){
			$jinkTarget = 0;
			$jinkSelf = 0;
		}	
        */
        //New block to take into account jinking ships!
        if ($shooter instanceof FighterFlight || $shooter->jinkinglimit > 0) $jinkSelf = Movement::getJinking($shooter, $gamedata->turn);  //count own jinking always

        if ($target instanceof FighterFlight || $target->jinkinglimit > 0) {
            if ((!($shooter instanceof FighterFlight)) || $this->ballistic) //non-fighters and ballistics always affected by jinking
            {
                $jinkTarget = Movement::getJinking($target, $gamedata->turn);
            } elseif ($jinkSelf > 0 || mathlib::getDistance($shooter->getCoPos(), $target->getCoPos()) > 0) { //fighter direct fire unaffected at range 0
                $jinkTarget = Movement::getJinking($target, $gamedata->turn);
            }
        }
		// if jinking is ignored - make it so
		if($this->ignoreJinking){
			$jinkTarget = 0;
			$jinkSelf = 0;
		}	


        $dew = $target->getDEW($gamedata->turn);
        /*Chameleon Sensor Suite (D4, extended): resolve DEW off the SIMULACRUM's sensor suite for a
          shooter who still believes the deception. Returns null - one static boolean - otherwise.
          The enemy's client never reads the stored DEW entry: ew.getDefensiveEW() is an alias for
          getEWLeft(), i.e. "capacity minus everything spent on something else", and the capacity it
          sees is the simulacrum's. A Dargan spending OEW 8 + DEW 2 inside a 9-EW Demos therefore
          DISPLAYS as DEW 1 while the server was using 2 - a permanent preview/resolution
          disagreement (measured in playtest: 103% vs 99%).
          Matching the client here rather than revealing on the overflow keeps the reveal rule as
          "all EW except DEW" (a 10-EW Dargan would otherwise be exposed inside almost every
          Centauri hull), and it is the same principle D4 already applies to the defence profile:
          the enemy resolves against the ship they believe they are shooting at.

          STAGE 7 (D3b): this no longer OVERRIDES $dew - it feeds the SECOND threshold only. $dew
          stays real and governs the real hull, because the suite is an information weapon and must
          never make the real ship harder to hit. $dewFake shadows it from here to the goal
          calculation and has to be zeroed wherever $dew is (two sites below).*/
        $disguisedDEW = $target->getDisguisedDEWFor($shooter, $gamedata->turn);
        $dewFake = ($disguisedDEW !== null) ? $disguisedDEW : $dew;
        $bdew = EW::getBlanketDEW($gamedata, $target, $this->ballistic); //a ballistic: an Expert ELINT Officer's blanket counts a third (OFFICERS_PLAN.md Stage 20)
        $sdew = EW::getSupportedDEW($gamedata, $target);
        /* STEALTH COATING - THE LOCK (SHIP_ENHANCEMENTS_PLAN.md D9, §2.2.4): a weapon that uses OEW,
           fired by a unit holding OEW >= 1 on the target after disruption EW. Captured HERE, straight
           after the DIST subtraction: further down a fighter's $oew becomes its offensive bonus
           (the FighterFlight branch), and reading it there would let every fighter "lock" through
           its OB. A Mapmaker flight locks through its own OEW, a mine allocates none. The coating
           never touches $oew itself - a shooter on exactly 1 OEW keeps its lock and its SOEW.
           ⚠️ MIRROR PAIR with the coatingLock weaponManager.computeOEW returns (JS). */
        $coatingLock = false;
        if ($this->useOEW) {
            $oew = $shooter->getOEW($target, $gamedata->turn);
            $soew = EW::getSupportedOEW($gamedata, $shooter, $target);
			$dist = EW::getDistruptionEW($gamedata, $shooter);
            $oew -= $dist;
            $coatingLock = ($oew >= 1);
            if ($oew < 1) { //less than required for a lock-on
				$oew = max(0,$oew); //OEW cannot be negative
				$soew = 0; //no lock-on negates SOEW, if any
			}	
        } else {
            $soew = 0;
            $oew = 0;
        }

		if (!($shooter instanceof FighterFlight) && !$shooter->ignoreManoeuvreMods) {//Mindriders ignore pivot and roll penalties - DK 17.7.24
            if ((!$shooter->agile) && Movement::isRolling($shooter, $gamedata->turn, $gamedata)) { //non-agile ships suffer as long as they're ROLLING
                $mod -= 3;
            } else if ($shooter->agile && Movement::hasRolled($shooter, $gamedata->turn, $gamedata)) { //Agile ships suffer on the turn they actually rolled!
				$mod -= 3;
			}
            if (Movement::hasPivoted($shooter, $gamedata->turn, $gamedata) /*&& !$this->ballistic*/) {
                $mod -= 3;
            }
            //an Expert Graviton Controller's rotation of the gravitic drive this turn (OFFICERS_PLAN.md Stage 31): -3, stacking as the pivot's does
            if (TacGamedata::$officersPresent) $mod -= Officers::rotationPenalty($shooter, $gamedata->turn);
        }

        $calledProfileOverride = null; //flat fighter-style profile of the called system (Kirishiac Orbitals - "targeted as if they were fighters")
        /*Null when this is not a called shot. Chameleon (D9): a call at a disguised ship has had
          calledid withdrawn so it cannot land on an arbitrary real system, and this resolves the
          declared id on the SIMULACRUM instead - the sheet the shooter aimed at and the one their
          client priced the shot against.*/
        $calledSystem = $target->getCalledSystemAsAimed($fireOrder);
        if ($calledSystem !== null) {
            $calledProfileOverride = $calledSystem->getTargetProfileOverride();
            if ($calledProfileOverride === null) { //standard called shot
                $mod += $this->getCalledShotMod();
                if ($target->base) $mod += $this->getCalledShotMod();//called shots vs bases suffer double penalty!
                //Add bonus to hit on Called Shots for certain systems, like Aegis Sensor Pod
                $mod += $calledSystem->checkforCalledShotBonus();
            }
            //else: the system's own flat profile replaces the ship's bearing profile below - no called-shot penalty, no bonus
        }

        /* OFFICERS_PLAN.md Stage 10 - an Expert Gunner's once-per-battle shot: +4 on his gun's first native Piercing
           shot, +3 on its first called shot (Officers::gunnerShotBonus spends it). One static read for every other
           shot in the game. ⚠️ MIRROR PAIR with officers.gunnerShotBonus, in weaponManager.computeShotModifiers.
           Stage 19: and an Expert Targeter's +4 on a standard called shot by a weapon he covers (officers.targeterShotBonus). */
        if (TacGamedata::$officersPresent) {
            $standardCalledShot = ($calledSystem !== null && $calledProfileOverride === null);
            /* Stage 28: an Expert Warrior's once-per-battle precision strike - his ship's first called shot, the penalty above taken off
               again (before the Gunner's, whose +3 gives way to it) - and +2 at the unit his charge holds against (his +1 is fire control).
               ⚠️ MIRROR PAIR with officers.precisionStrike / chargeHitBonus. */
            $mod += Officers::precisionStrike($shooter, $this, $target, $fireOrder, $standardCalledShot, $gamedata);
            $mod += Officers::gunnerShotBonus($shooter, $this, $standardCalledShot, $gamedata);
            $mod += Officers::targeterShotBonus($shooter, $this, $standardCalledShot, $gamedata);
            $mod += Officers::chargeHitBonus($shooter, $this, $target, $gamedata);
            /* Stage 34: this turn's Expert War Leader abilities - +1 at the unit of his wrath for his fleet's ships, +2 for the center of glory's
               every shot, and his taunt's +1 at his ship / -1 at his fleet's other ships for the enemy. ⚠️ MIRROR PAIR with officers.warLeaderShotBonus. */
            $mod += Officers::warLeaderShotBonus($shooter, $this, $target, $fireOrder, $gamedata);
        }

        if ($shooter instanceof OSAT && Movement::hasTurned($shooter, $gamedata->turn)) { //leaving instanceof OSAT here - assuming MicroSATs will not suffer this penalty (Dovarum seems to be able to turn/pivot like a superheavy fighter it's based on)
            $mod -= 1;
        }

        if ($this->ballistic) { //getHitChanceMod should get explicit position only if it cannot be derived from shooter - otherwise results at rng 0 are incorrect!
            $posmod = $launchPos; //$pos;
        } else {
            $posmod = null;
        }
        $mod += $target->getHitChanceMod($shooter, $posmod, $gamedata->turn, $this);
        $mod += $this->getWeaponHitChanceMod($gamedata->turn);
		$mod += $shooter->toHitBonus;//Some ships have bonuses or minuses to hit on all weapons e.g. Elite Crew, Poor Crew and Markab Fervor

        $ammo = $this->getAmmo($fireOrder);
        if ($ammo !== null) {
            $mod += $ammo->getWeaponHitChanceMod($gamedata->turn);
        }

        //Fighters direct fire ignore all defensive EW, be it DEW, SDEW or BDEW
        //and use OB instead of OEW
        if ($shooter instanceof FighterFlight) {
            if (Movement::getCombatPivots($shooter, $gamedata->turn) > 0) {
                //an Expert Coordinator waives it short of a full 180 (OFFICERS_PLAN.md Stage 9)
                $coordinated = TacGamedata::$officersPresent && Officers::waivesCombatPivotPenalty($shooter, $gamedata->turn);
                //tripled after a Redline Pilot's pivot made without the thrust for it (Stage 32)
            	 if(!$shooter->ignoreManoeuvreMods && !$coordinated) $mod -= TacGamedata::$officersPresent ? Officers::combatPivotPenalty($shooter, $gamedata->turn) : 1;
            }
            $mod += $this->getTailGunMod($shooter, $gamedata->turn); //a tail gun fired with its craft's other direct-fire weapons (Stage 21)
            $mod += $this->getRamProwMod(); //a weapon on a craft with a Ramming Prow

            $effectiveOB = $shooter->offensivebonus;
            //a nebula halves it, rounding up, before anything else (NEBULA_PLAN.md #7). ⚠️ MIRROR PAIR with computeOEW's baseOB (JS).
            if (TacGamedata::$nebulaPresent) $effectiveOB = Nebula::offensiveBonus($effectiveOB);
            /* FIGHTER MISSIONS (FIGHTER_MISSIONS_PLAN.md D5): the mission's term goes on the bonus BEFORE the crit and
               mine-detection deductions, for the turn the shot belongs to. ⚠️ MIRROR PAIR with weaponManager.computeOEW. */
            if (TacGamedata::$fighterMissionsPresent) $effectiveOB = FighterMissions::adjustOffensiveBonus($shooter, $target, $this, $fireOrder->turn, $effectiveOB);
            /* OFFICERS_PLAN.md Stage 36 - an Expert Electrician's shunted power: the OB his flight put into this turn's DIRECT fire ("not ballistic
               weapons"), on the bonus before the crit and mine-detection deductions, as the mission's term. ⚠️ MIRROR PAIR with weaponManager.computeOEW. */
            if (!$this->ballistic && TacGamedata::$officersPresent) $effectiveOB += Officers::shuntOb($shooter, $fireOrder->turn);
            $firstFighter = $shooter->getSampleFighter();
            $OBcrit = $firstFighter->hasCritical("tmpsensordown");
            /* EM_STORM_PLAN.md #2 - an EM storm's 1d3, already capped at half the (nebula-halved) bonus when it was rolled,
               so it comes off with the crit deductions. ⚠️ MIRROR PAIR with weaponManager.computeOEW's stormOB (JS). */
            if (TacGamedata::$emStormPresent) $OBcrit += (int)$firstFighter->sumCriticalParam("EMStormOffensive", $gamedata->turn);
            $mdew = $shooter->getEWByType("Detect Mines", $gamedata->turn); //-1 OB for each point of Mine Detect
            //Every point of mdew costs 2 OB - 1 for a minesweeping flight ($minesweeper, e.g. Minesweeping Shuttles; user ruling 2026-12-03).
            //⚠️ MIRROR PAIR with weaponManager.computeOEW (JS) and the OB shown by SystemInfo / ShipInfo.
            $mdewCost = !empty($shooter->minesweeper) ? 1 : 2;
            $effectiveOB = $effectiveOB - $OBcrit - ($mdew * $mdewCost);
            
            //if ($OBcrit > 0) {
            $effectiveOB = max(0, $effectiveOB); //cannot bring OB below 0!
            //}
  
            if (!$this->ballistic) {
                /* ⭐⭐ WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 3.11/3.13c) - THE FLIGHT'S OWN
                   OEW, and the two ways a fighter weapon may use it. CORRECTED 2026-09-11 from the
                   rulebook text; the Stage 12 build had the DEW contest on the wrong weapon.

                   $oew currently holds getOEW($target) - DIST, floored at 0, computed by the
                   useOEW block far above. For every flight in the game except a Mapmaker that is 0,
                   because nothing else can write a flight OEW row - which is exactly what makes
                   both terms below free everywhere else.

                     ordinary fighter weapon   offensive bonus PLUS (flight OEW - target DEW, min 0),
                                               and defensive EW otherwise ignored, as always. The
                                               target's DEW + BDEW + SDEW can cancel the OEW term
                                               but never eat into the bonus ("an EW bonus of +0,
                                               not -2").
                     $useFlightEW weapon       SHIP RULES: flight OEW is the lock, the target's
                                               DEW/BDEW/SDEW apply as they would against a ship,
                                               no offensive bonus, and no OEW means the ordinary
                                               no-lock penalty further down ("range penalties
                                               doubled for lack of a lock-on as usual").

                   ⚠️ FOR THE ORDINARY ROW THE SUBTRACTION MUST HAPPEN BEFORE THE ZEROING; it reads
                   the three values the zeroing then throws away.

                   ⚠️ THE BALLISTIC BRANCH BELOW IS DELIBERATELY UNTOUCHED. Its $oew is not a lock
                   at all but a CONDITIONAL GRANT of the offensive bonus (navigator, arc, LoS,
                   skindancing), and no flight with an EW pool carries a ballistic.

                   ⚠️ MIRROR PAIR with weaponManager.computeBaseDefenceBreakdown (the waiver) and
                   weaponManager.computeOEW (the lock) in public/client/weaponManager.js. */
                $flightOew = max(0, $oew);
                if ($this->useFlightEW) {
                    $oew = $flightOew; //defensive EW is NOT waived for this shot - it stays in $hitPenalties
                } else {
                    $oew = $effectiveOB + max(0, $flightOew - ($dew + $bdew + $sdew));
                    $dew = 0;
                    $dewFake = 0; //D3b: defensive EW does not apply to this shot at all, on either sheet
                    $bdew = 0;
                    $sdew = 0;
                }
                //$soew = 0; //fighters CAN receive SOEW (fractional, SOEW calculation takes this into account)
            } else { //ballistics use of OB is more complicated
                $oew = 0;
                /* The OB a launch gets when it gets one: an Expert Missileer adds 1 (OFFICERS_PLAN.md
                   Stage 4). ⚠️ MIRROR PAIR with weaponManager's two fighter-ballistic branches. */
                $ballisticOB = $effectiveOB;
                if (TacGamedata::$officersPresent) $ballisticOB += Officers::missileObBonus($shooter);
                $shooterlosBlocked  = $this->isLoSBlocked($pos, $targetPos, $gamedata); //Defaults false e.g. line of sight NOT blocked.
                //$soew = 0; //fighters CAN receive SOEW (fractional, SOEW calculation takes this into account)
                if (!($shooter->isDestroyed() || $shooter->getFighterBySystem($fireOrder->weaponid)->isDestroyed())) {

                    // Check if skindancing is Active (True) or Failed. (Aborted counts as inactive).
                    $isSkindancing = false;
                    foreach ($shooter->skinDancing as $status) {
                        if ($status === true || $status === 'Failed') {
                            $isSkindancing = true;
                            break;
                        }
                    }

                    if ($shooter->hasNavigator && !$shooterlosBlocked && !$isSkindancing) {// Fighter has navigator and Line of Sight. Flight always benefits from offensive bonus.
                        $oew = $ballisticOB;
                    } else { // Check if target is in current weapon arc
                        $relativeBearing = $shooter->getBearingOnUnit($target);
                        if (mathlib::isInArc($relativeBearing, $this->startArc, $this->endArc) && !$shooterlosBlocked && !$isSkindancing) {
                            // Target is in current launcher arc and has Line of Sight and is NOT skindancing. Flight benefits from offensive bonus.
                            // Now check if the fighter is not firing any non-ballistic weapons
                            if (!$this->isFtrFiringNonBallisticWeapons($shooter, $fireOrder)) {
								$oew = $ballisticOB;
							}
                        }
                    }
                }
            }
			if($oew <1) $soew = 0;//if OEW is negated, so is SOEW
        }
	
		/* replaced by code allowing partial locks
			if (($oew < 1) && (!($shooter instanceof FighterFlight))) {
				$rangePenalty = $rangePenalty * 2;
			} elseif ($shooter->faction != $target->faction) {
		*/
		$noLockPenalty = 0;
		$noLockMod = 0;
		if ($oew < 0.5){
			$noLockPenalty = 1;
		}else if ($oew < 1){ //OEW beteen 0.5 and 1 is achievable for targets of Distortion EW
			$noLockPenalty = 0.5;
		}
        if($shooter instanceof Mine) $noLockPenalty = 0; //A lock-on is assumed for Mines, but Jammer may still apply below.

		/* WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 3.13c): a $useFlightEW shot takes this
		   penalty exactly like a ship does - "range penalties doubled for lack of a lock-on as
		   usual". Its $oew is the flight's allocated OEW, no longer cancelled by the target's DEW
		   (that is a to-hit penalty now), so it lands below 1 only when no OEW was allocated.
		   The Stage 14 exemption that used to sit here was a patch over the wrong DEW rule. */

		//$noLockMod =  $rangePenalty * $noLockPenalty; //moved lower!
			
		$jammerValue = 0;
		//if ($shooter->faction != $target->faction) { //checked by ability itself now!
			//jammerValue takes Jammer state, criticals, Advanced and Improved sensors into account
			$jammerValue = $target->getSpecialAbilityValue("Jammer", array("shooter" => $shooter, "target" => $target));
			
			if ($jammerValue>0) {
				$soew = 0; //no lock-on negates SOEW, if any
			}
			
			/*no longer needed, Advanced/Improved Sensors moved to Jammer special ability itself
			$jammerValue = $target->getSpecialAbilityValue("Jammer", array("shooter" => $shooter, "target" => $target));
			//Improved/Advanced Sensors
			if ($jammerValue > 0){ //else no point
				if ($shooter->hasSpecialAbility("AdvancedSensors")) {
					$jammerValue = 0; //negated
				} else if ($shooter->hasSpecialAbility("ImprovedSensors")) {
					$jammerValue = $jammerValue * 0.5; //halved
				}
			}
			*/		
		//}			
		//$jammermod = $rangePenalty * max(0,($jammerValue-$noLockPenalty));//no lock and jammer work on the same thing, but they still need to be separated (for jinking). //moved lower!

		//new calculation of range penalty - with different way of counting for weapons that double range itself (...antimatter...)
		$distanceForPenalty = mathlib::getDistanceHex($launchPos, $targetPos);
		$rangePenalty = $this->calculateRangePenalty($distanceForPenalty);
		$noLockMod = 0;
		$jammermod = 0; //no lock and jammer work on the same thing, but they still need to be separated (for jinking).
		
		// if EW is ignored - make it so (and also Jammer and no lock modifier, which are derived from EW as well)
		if($this->ignoreAllEW){
			$noLockPenalty = 0;
			$jammerValue = 0;
			$dew = 0;
			$dewFake = 0; //D3b: as above - a weapon that ignores all EW ignores the simulacrum's too
			$bdew = 0;
			$sdew = 0;
			$oew = 0;
			$soew = 0;
			$coatingLock = false; //a weapon that ignores EW holds no lock for a coating to spoil
		}

        //Special to-hit bonuses when shooting mines
        if($target instanceof Mine){
            $mdew = $shooter->getEWByType("Detect Mines", $gamedata->turn);
            $mineBonus = ($mdew + $shooter->minesweeperbonus) - $distanceForPenalty - $target->signature;
            $mod += max(0, $mineBonus);
        }        

		$rngPenaltyMultiplier = max($noLockPenalty,$jammerValue);
		if(!$this->noLockPenalty) $rngPenaltyMultiplier = 0;
		if($rngPenaltyMultiplier > 0){			
			if($this->doubleRangeIfNoLock){//double range (mostly Antimatter weapons)
				$modifiedDistance = $distanceForPenalty * (1+$noLockPenalty);
				$noLockMod = $this->calculateRangePenalty($modifiedDistance)-$rangePenalty;//modifier: difference between penalty at modified range and original range
				$modifiedDistance = $distanceForPenalty * (1+max(0,($jammerValue-$noLockPenalty)));
				$jammermod = $this->calculateRangePenalty($modifiedDistance)-$rangePenalty;	//modifier: difference between penalty at modified range and original range			
			}else{//double penalty (standard)
				$noLockMod =  $rangePenalty * $noLockPenalty;
				$jammermod = $rangePenalty * max(0,($jammerValue-$noLockPenalty));
			}
		}

        if (!($shooter instanceof FighterFlight) && !($shooter instanceof OSAT)) {//leaving instanceof OSAT here - MicroSATs will be omitted as they're SHFs
            $CnC = $shooter->getSystemByName("CnC");
            if($CnC){
                $mod -= ($CnC->hasCritical("PenaltyToHit", $gamedata->turn - 1));
                $mod -= ($CnC->hasCritical("tmphitreduction", $gamedata->turn, $gamedata->turn));
                $mod -= ($CnC->hasCritical("ShadowPilotPain", $gamedata->turn));
            }
        }
        $fcIndex = $target->getFireControlIndex();
        if ($calledSystem !== null) { //called shot at a system that overrides FC category (Kirishiac Orbital: "targeted as if a fighter")
            if ($calledSystem->getFireControlIndexOverride() !== null) {
                $fcIndex = $calledSystem->getFireControlIndexOverride();
            }
        }
        $firecontrol = $this->fireControl[$fcIndex];
        /* A nebula halves a fire control bonus (rounding up) and doubles a penalty (NEBULA_PLAN.md #5) - the weapon's
           own figure only: the Hyach Computer's bonus below is "not affected by ... nebulas" (KS).
           ⚠️ MIRROR PAIR with weaponManager.computeFireControl (JS), which applies it at the same point. */
        if (TacGamedata::$nebulaPresent) $firecontrol = Nebula::fireControl($firecontrol);

		if ($shooter->hasSpecialAbility("HyachComputer")) { //Does ship have a Hyach Computer that might add bonus FC?
			$bonusFireControl = 0; //initialise
			$computer = $shooter->getSystemByName("HyachComputer"); //Find computer.
			$FCIndex = $fcIndex; //Find out FC category of the target.
			$bonusFireControl = $computer->getFCBonus($FCIndex, $gamedata->turn);  //Use FCIndex to check if Computer has any BFCP allocated to that FC category.
			$firecontrol += $bonusFireControl; //Add to $firecontrol.
		}

        //Check Line of Sight has been maintained by ship for Ballistic weapons after launch (Fighters checked separately above).
        if($this->ballistic && (!$shooter instanceof FighterFlight) && !$this->hasSpecialLaunchHexCalculation){
            if(!$firecontrol <= 0){ //No point checking for LoS if FC is a 0 or lower anyway!
                $losBlocked  = $this->isLoSBlocked($pos, $targetPos, $gamedata); //Defaults false e.g. line of sight NOT blocked.
               
                if($losBlocked ){ //Line of Sight is blocked!
                    if($this instanceof AmmoMissileRackS) { //Only zero LAUNCHER FC on AmmoMissileLaunchers, missiles have own guidance e.g. bonus. 
                        if (property_exists($this, 'basicFC') && is_array($this->basicFC) && !empty($this->basicFC)) {
                            $basicFC = $this->basicFC[$target->getFireControlIndex()];
                            $firecontrol -= TacGamedata::$nebulaPresent ? Nebula::fireControl($basicFC) : $basicFC; //the launcher's share, as halved above
                        }                     
                    } else { //Everything else e.g. torpedoes, just has it's FC zeroed
                        $firecontrol = 0; //Null weapon firecontrol when no Line of Sight.                       
                    }
                }
            }    
        }        

		if (TargetingArrayHandler::targetingArraysExist()){ //Do Targeting Array exist in game?		
			$mod += TargetingArrayHandler::getHitBonus($gamedata, $fireOrder, $shooter, $target);
		}

		/* WALKERS OF SIGMA-957 - ENERGY DRAINING FIELD targeting penalty
		   (WALKERS_OF_SIGMA_PLAN.md 2.1, Stage 4).

		   -1 to hit for every INTERVENING hex of somebody else's Energy Draining Field - the
		   shooter's own hex and the target's do not count - DOUBLED for a young or middleborn
		   race's Plasma and Antimatter, which is all "especially disruptive" means on this roll.
		   In d20 units like every other term here; the *5 to d100 happens once at the bottom.
		   ⚠️ Plasma pays a SECOND time at damage time (getEdfDamageRangeBonus); Antimatter does
		   not, and NEITHER of them changes $distanceForPenalty. The range arithmetic above is
		   the same for every weapon in the game.

		   ⚠️ Gated on the static, not on the map: this method runs for every shot in every game
		   of every faction and an ordinary game must pay one false read and nothing more. The
		   hex-line walk and the map lookups happen only when a field is actually on the board.
		   Do not turn this into an unconditional call.

		   ⚠️ It uses $launchPos, not $pos - a ballistic is drained along the line it actually
		   flew, from where it was launched, which is the same hex every other range and
		   line-of-sight term in this method is measured from.

		   The client mirrors it in weaponManager.getEdfPenalty(); the doubling rule is
		   duplicated there and the two must be changed together. */
		$edfPenalty = $this->getEdfHitPenalty($shooter,
		                  $this->getEdfCrossedHexes($shooter, $launchPos, $targetPos, $gamedata));

        		
		//advanced sensors: negates BDEW and SDEW, unless target is unit of advanced race
		if ( ($target->factionAge < 3) && ($shooter->hasSpecialAbility("AdvancedSensors")) ){
			$bdew = 0;
			$sdew = 0;
		}			
		
		//half-phasing: +4 vs gunfire, +8 vs ballistics, -10 to own fire
		$halfphasemod = 0;
		$shooterHalfphased = Movement::isHalfPhased($shooter, $gamedata->turn);
		$targetHalfphased = Movement::isHalfPhased($target, $gamedata->turn);
		if ($shooterHalfphased) $halfphasemod = 10;
		if ($targetHalfphased) {
			if($this->ballistic){
				$halfphasemod += 8;
			}else{
				$halfphasemod += 4;
			}
		}
		


        $hitPenalties = $dew + $bdew + $sdew + $rangePenalty + $jinkSelf + max($jammermod, $jinkTarget) + $noLockMod + $halfphasemod + $edfPenalty;
        $hitBonuses = $oew + $soew + $firecontrol + $mod;
        $hitLoc = null;

        if ($this->ballistic) {
            $hitLoc = $target->getHitSectionPos(mathlib::hexCoToPixel($launchPos), $fireOrder->turn);
            $defence = $target->getHitSectionProfilePos(mathlib::hexCoToPixel($launchPos));
        } else {
            $hitLoc = $target->getHitSection($shooter, $fireOrder->turn);
            $defence = $target->getHitSectionProfile($shooter);
        }

        /*Chameleon Sensor Suite (D4): a shooter who still believes the deception is shooting at the
          simulacrum's silhouette, so it is the simulacrum's defence profile they resolve against.
          Returns null - and costs one static boolean - for every shot in a game with no disguised
          ship. The enemy's client already previews with these numbers (it reads the fake blueprint,
          finding #10), so this is what makes prediction and resolution agree.
          Placed BEFORE the ProfileIncreased modifier deliberately: a C&C crit on the REAL ship still
          applies, since that is about the hull actually being shot at, not the image of it.

          STAGE 7 (D3b): as with DEW above, this feeds the SECOND threshold only. $defence stays real
          - a Dargan (side 16) wearing a Demos (14) must still be hit as a Dargan.*/
        $disguisedProfile = $target->getDisguisedProfileFor($shooter, $this->ballistic ? $launchPos : null);
        $defenceFake = ($disguisedProfile !== null) ? $disguisedProfile : $defence;

        /* STEALTH COATING (SHIP_ENHANCEMENTS_PLAN.md §2.2.4): -1 profile on a covered facing, judged
           from the launch hex for a ballistic (D12). Gated on the static, so an ordinary game pays one
           false read per shot. BEFORE the ProfileIncreased block and the flat-profile override below,
           so a called shot at a system with its own profile (Kirishiac orbitals) still replaces it.
           $defenceFake is left alone: the coating is on the real hull, not on the simulacrum.
           ⚠️ MIRROR PAIR with the 'Stealth Coating' row in weaponManager.calculateHitChange (JS). */
        if (TacGamedata::$profileCoatingPresent && $coatingLock) {
            $defence -= $target->getProfileCoatingReduction($shooter, $this->ballistic ? $launchPos : null);
        }


        //This section added to count new critical that raises Defence profiles and add to hit chance - June 2024 DK
        if(!$target instanceof FighterFlight){
	        $defenceMod = 0;
	        $targetCnC = $target->getSystemByName("CnC");
	        if($targetCnC) $defenceMod = $targetCnC->hasCritical("ProfileIncreased"); //some satellites have no C&C
	        $defence += $defenceMod;
	        $defenceFake += $defenceMod;
		}else{
            if ($target->hasSpecialAbility("Petals")){ //Does ship have Petals system?
                $petals = $target->getSystemByName("FtrPetals");
                if($petals->isActive()){
	                $defence += 1;
	                $defenceFake += 1;
                }
            }
            //a flight on Scout Penetration: both profiles -1 (FIGHTER_MISSIONS_PLAN.md §3.5). ⚠️ MIRROR PAIR with the
            //'Fighter Mission' row in weaponManager.calculateHitChange. A flat called-shot profile below replaces it.
            if (TacGamedata::$fighterMissionsPresent){
                $scoutMod = FighterMissions::profileModifier($target, $fireOrder->turn);
                $defence += $scoutMod;
                $defenceFake += $scoutMod;
            }
        }

        //called shot at a system with a flat target profile ("targeted as if they were fighters" -
        //Kirishiac Orbitals): the system's own profile replaces the ship's bearing profile entirely
        if ($calledProfileOverride !== null) {
            $defence = $calledProfileOverride;
            $defenceFake = $calledProfileOverride; //a flat system profile leaves no room for divergence
        }

        $goal = $defence + $hitBonuses - $hitPenalties;

		
        $change = self::goalToPercent($goal); //d20 to d100: ($goal/20)*100
		$target->setExpectedDamage($hitLoc, $change, $this, $shooter);

        //range penalty already logged in calculateRangePenalty... rpenalty: $rangePenalty,
        //interception penalty not yet calculated, will be logged later
        //$notes = $rp["notes"] . ", defence: $defence, DEW: $dew, BDEW: $bdew, SDEW: $sdew, Jammermod: $jammermod, no lock: $noLockMod, jink: $jinkSelf/$jinkTarget, OEW: $oew, SOEW: $soew, F/C: $firecontrol, mod: $mod, goal: $goal, chance: $change";
		$notes = $distanceForPenalty . ", defence: $defence, DEW: $dew, BDEW: $bdew, SDEW: $sdew, Jammermod: $jammermod, no lock: $noLockMod, jink: $jinkSelf/$jinkTarget, OEW: $oew, SOEW: $soew, F/C: $firecontrol, mod: $mod, EDF: $edfPenalty, goal: $goal, chance: $change, ";
        
		//update by arc - this caused some trouble and I want it logged...		
        $relativeBearing = $target->getBearingOnUnit($shooter);
		$notes .= 'bearing from target ' . $relativeBearing . ', ';

        $fireOrder->chosenLocation = $hitLoc;
        $fireOrder->needed = $change;
        $fireOrder->notes = $notes;
        $fireOrder->updated = true;

        /*Chameleon Sensor Suite (D3b, Stage 7) - the second threshold. Identical arithmetic to
          $goal above with the simulacrum's profile and DEW swapped in, so the two differ by exactly
          the two terms the deception controls and by nothing else. Rounded separately rather than
          derived as a delta: $hitBonuses carries fractional SOEW, and round() at an exact half is
          where the pre-existing client/server +-1 lives.
          Left null unless this ship is actually disguised from this shooter - which is what keeps
          Weapon::fire() on its single-threshold path for every shot in every ordinary game.*/
        if ($disguisedProfile !== null || $disguisedDEW !== null) {
            $goalFake = $defenceFake + $hitBonuses - ($hitPenalties - $dew + $dewFake);
            $fireOrder->chameleonFake = array(
                'needed' => self::goalToPercent($goalFake),
                'hit'    => 0,
                'mirror' => true,
            );
        }
    return null; } //endof calculateHitBase
    
    /*
    protected function isTargetInGrapplingClawBlindSpot($shooter, $target) {
        if ($shooter instanceof FighterFlight) return false;
        
        $hasClawAttached = false;
        foreach ($shooter->systems as $system) {
            if ($system instanceof GrapplingClaw && !$system->isDestroyed()) {
                if (isset($system->hostShipId) && $system->hostShipId > 0) {
                    $hasClawAttached = true;
                    break;
                }
            }
        }
        
        if (!$hasClawAttached) return false;
        
        $relativeBearing = $shooter->getBearingOnUnit($target);
        
        foreach ($shooter->systems as $system) {
            if ($system instanceof GrapplingClaw && !$system->isDestroyed()) {
                if (isset($system->hostShipId) && $system->hostShipId > 0) {
                    // Check if target is in this claw's arc
                    if (mathlib::isInArc($relativeBearing, $system->startArc, $system->endArc)) {
                        return true;
                    }
                }
            }
        }
        
        return false;
    }
    */

    /* DEAD CODE, commented out 2026-08-18. A parallel, never-called reimplementation of
    interception accounting. The authoritative number is $fireOrder->totalIntercept, summed by
    Firing::addToInterceptionTotal (which uses getInterceptionMod above) and applied in
    fireOrderResolution below. Verified dead: `getIntercept(` appears nowhere in the repo except
    this declaration - no overrides, no call_user_func, no variable-method dispatch.

    Kept rather than deleted because it records the ORIGINAL intent for two things this plan
    relies on: interception is counted against a FIRE ORDER id (`$fire->targetid == $fireOrder->id`
    with `type == "intercept"` only - never selfIntercept, whose targetid is a SHIP id), and
    degradation is skipped for ballistic / noInterceptDegradation targets. Note it never grew the
    $doInterceptDegradation clause that getInterceptionMod has, which is one reason it must not be
    revived as-is. See MANUAL_INTERCEPTION_PLAN.md.

    public function getIntercept($gamedata, $fireOrder)
    {
        $count = 0;
        $intercept = 0;
        if ($this->uninterceptable)
            return 0;

        $shooter = $gamedata->getShipById($fireOrder->shooterid);
        foreach ($gamedata->ships as $ship) {
            $fireOrders = $ship->getAllFireOrders();
            foreach ($fireOrders as $fire) {

                if ($fire->type == "intercept" && $fire->targetid == $fireOrder->id) {

                    $deg = $count;
                    if ($this->ballistic || $this->noInterceptDegradation)
                        $deg = 0;

                    $interceptWeapon = $ship->getSystemById($fire->weaponid);
                    if (!$interceptWeapon instanceof Weapon) {
                        //debug::log("DING. You cant intercept with a non-weapon....");
                        //debug::log($interceptWeapon->displayName);
                        continue;
                    }
                    $i = $interceptWeapon->getInterceptRating(TacGamedata::$currentTurn) - $deg;

                    if ($i < 0
                        || $interceptWeapon->destroyed
                        || $interceptWeapon->isOfflineOnTurn(TacGamedata::$currentTurn)) {
                        $i = 0;
                    }

                    if ($shooter instanceof FighterFlight) $deg--;

                    $intercept += $i;
                    $count++;
                }
            }
        }

        return $intercept;
    }
    */


    public function getInterceptRating(int|float|null $turn): int|float
    {
        return $this->intercept;
    }


    public function getNumberOfIntercepts($gamedata, $fireOrder): int
    {
        $count = 0;
        foreach ($gamedata->ships as $ship) {
            $fireOrders = $ship->getAllFireOrders();
            foreach ($fireOrders as $fire) {
                if ($fire->type == "intercept" && $fire->targetid == $fireOrder->id) {
                    $count++;
                }
            }
        }
        return $count;
    }

    /*some weapons have different hit chance for further shots*/
    /*default - use grouping*/
    public function getShotHitChanceMod(int $shotInSequence): int|float
    {
        $mod = $this->grouping * $shotInSequence;
        return $mod;
    }

    /*Marcin Sawicki - September 2019 - method called when weapon is firing defensively;
    	basically doing nothing, but some weapon may need to put some special effects here
	called in firing.php addToInterceptionTotal - if a weapon is for some reason NOT automatically assigned to intercept, 
		does not use this method and needs a backlash - it should call fireDefensively on its own (or devise own method of adding said backlash)
    */
    public function fireDefensively(?TacGamedata $gamedata, ?FireOrder $interceptedWeapon): void
    {
    	$this->firedDefensivelyAlready++; //may be used to check if weapon was already fired, in case of multiple defensive shots but only single backlash effect
    }
	
	
    /*Marcin Sawicki - October 2017 - new version of firing procedure - assuming all data is already prepared*/
    public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void
    {
        $shooter = $gamedata->getShipById($fireOrder->shooterid);
        $target = $gamedata->getShipById($fireOrder->targetid);
        if($target == null) {
            $rolled = Dice::d(100);
            $fireOrder->notes .= " FIRING SHOT: rolled: $rolled, needed: $fireOrder->needed\n";
            $fireOrder->rolled = $rolled; //I think this is needed to generate a combat log note.           
            return; //Somehow a hex targeted weapon made it to the normal fire function, don't proceed.
        } 
        
        if ($shooter instanceof Mine){ //Don't fire if hit chances are less than 0, and remove fireOrder so shot isn't saved to db.
            if ($fireOrder->needed <= 0){
                foreach ($this->fireOrders as $key => $fo) {
                    if ($fo->id === $fireOrder->id) {
                        unset($this->fireOrders[$key]);
                        break;
                    }
                }
                return;
            }
        }

        /*D3b: no phantom sheet, no second threshold. calculateHitBase only needs the blueprint to
          produce one, but there is nothing for it to GOVERN unless a phantom was built (it is not,
          on a POST-side rebuild) - and a fake hit tally against a sheet that does not exist would
          promise the enemy damage they will never be shown. Collapsing to null here puts the shot
          back on the single real threshold, which is the correct answer for the real hull anyway.*/
        if ($fireOrder->chameleonFake !== null && $target->chameleonPhantom === null) $fireOrder->chameleonFake = null;

        $fireOrder->needed -= $fireOrder->totalIntercept;
        //D3b: interception is a property of the shot, not of the target's silhouette, so it costs
        //both thresholds the same. Keeping them in step here is what makes the two differ by a
        //CONSTANT the serve-time mask can apply to every per-shot line in $notes.
        if ($fireOrder->chameleonFake !== null) $fireOrder->chameleonFake['needed'] -= $fireOrder->totalIntercept;
        $notes = "Interception: " . $fireOrder->totalIntercept . " sources:" . $fireOrder->numInterceptors . ", final to hit: " . $fireOrder->needed;
        $fireOrder->notes .= $notes;

        $pos = null; //functions will properly calculate from firing unit, which is important at range 0
        //$pos = $shooter->getCoPos();
        if ($this->ballistic) {
//            $movement = $shooter->getLastTurnMovement($fireOrder->turn);
//            $pos = $movement->position;
            $pos = $this->getFiringHex($gamedata, $fireOrder);	
        }

        $shotsFired = $fireOrder->shots; //number of actual shots fired
        if ($this->damageType == 'Pulse') {//Pulse mode always fires one shot of weapon - while 	$fireOrder->shots marks number of pulses for display purposes
            $shotsFired = 1;
			$fireOrder->shots = $this->maxpulses;
        }
        /* An Expert Graviton Controller (OFFICERS_PLAN.md Stage 31): a gravitic weapon's pulses, once it has hit, are counted as though
           the roll were 5 lower ("after they hit, they determine their result as though the to-hit die roll was 5% lower"). Behind the static. */
        $pulseShift = (TacGamedata::$officersPresent && $shooter instanceof BaseShip) ? Officers::gravitonPulseShift($shooter, $this) : 0;
        for ($i = 0; $i < $shotsFired; $i++) {
            $needed = $fireOrder->needed;
            $neededFake = ($fireOrder->chameleonFake !== null) ? $fireOrder->chameleonFake['needed'] : null;
            if ($this->damageType != 'Pulse') {//non-Pulse weapons may use $grouping, too!
                $needed = $fireOrder->needed - $this->getShotHitChanceMod($i);
                if ($neededFake !== null) $neededFake -= $this->getShotHitChanceMod($i);
            }

            //for linked shot: further shots will do the same as first!
            if ($i == 0) { //clear variables that may be relevant for further shots in line
                $fireOrder->linkedHit = null;
            }
            //OFFICERS_PLAN.md Stage 37: the die a Lucky Captain's armed feat rolled ahead for this shot, if one did (Officers::toHitRoll)
            $rolled = TacGamedata::$officersPresent ? Officers::toHitRoll($fireOrder, $i) : Dice::d(100);
            if ($this->isLinked && $i > 0) { //linked shot - number rolled (and effect) for furthr shots will be just the same as for first
                $rolled = $fireOrder->rolled;
            }

            //interception?
            if ($rolled > $needed && $rolled <= $needed + ($fireOrder->totalIntercept)) { //$fireOrder->pubnotes .= "Shot intercepted. ";
                if ($this->damageType == 'Pulse') {
                    $fireOrder->intercepted += $this->maxpulses;
                } else {
                    $fireOrder->intercepted += 1;
                }
            }

            //If skin-dancing shots which have a front arc automatically hit.
            if (!$this->ballistic && isset($shooter->skinDancing[$target->id]) && $shooter->skinDancing[$target->id] === true) {
                $inFrontArc = mathlib::isInArc(0, $this->startArc, $this->endArc);

                if ($inFrontArc) {
                    $rolled = 1;//Automatically roll best result when skindancing
                }
            }            

            $fireOrder->notes .= " FIRING SHOT " . ($i + 1) . ": rolled: $rolled, needed: $needed\n";
            $fireOrder->rolled = $rolled; //might be useful for weapon itself, too - like counting damage for Anti-Matter



            /*hit? Chameleon Sensor Suite (D3b, Stage 7): ONE roll, TWO thresholds. $needed is the
              real one and always governs the real hull; $neededFake is the simulacrum's and governs
              the phantom. Both directions of divergence then fall out by construction:
                - small simulacrum ($neededFake < $needed): a roll in between hits the real ship
                  while the enemy watches their shot miss - the deception paying off, with no
                  defensive discount for the real hull;
                - large simulacrum ($neededFake > $needed): the phantom takes a hit the real hull
                  does not. The phantom is a fiction; that is exactly its job.
              $neededFake is null for every shot that is not at a disguised ship, which collapses
              this to the original single test.*/
            $hitReal = ($rolled <= $needed);
            $hitFake = ($neededFake === null) ? $hitReal : ($rolled <= $neededFake);

            if ($hitReal) {
                $hitsRemaining = 1;

                if ($this->damageType == 'Pulse') { //possibly more than 1 hit from a shot
                    $hitsRemaining = $this->rollPulses($gamedata->turn, $needed, $rolled - $pulseShift); //this takes care of all details
                }

                while ($hitsRemaining > 0) {
                    $hitsRemaining--;
                    $fireOrder->shotshit++;
					//19.12.2024 - clear any previous location for Vree-layout ships; this will be for entire volley - eg. single Pulse, but entire Raking shot
					$target->clearVreeHitSectionChoice($shooter->id, $fireOrder);

                    if ($fireOrder->chameleonFake !== null) {
                        //the mirror in damage() rides this shot only when the simulacrum was hit too
                        if ($hitFake) $fireOrder->chameleonFake['hit']++;
                        $fireOrder->chameleonFake['mirror'] = $hitFake;
                    }
                    $this->beforeDamage($target, $shooter, $fireOrder, $pos, $gamedata);
                    if ($fireOrder->chameleonFake !== null) $fireOrder->chameleonFake['mirror'] = true;
                }
            } elseif ($hitFake) {
                //Missed the real hull, beat the simulacrum's profile: the enemy watches their shot
                //land on a ship that is not there. Resolved entirely on the phantom sheet.
                $hitsRemaining = 1;
                if ($this->damageType == 'Pulse') {
                    $hitsRemaining = $this->rollPulses($gamedata->turn, $neededFake, $rolled - $pulseShift);
                }
                while ($hitsRemaining > 0) {
                    $hitsRemaining--;
                    $fireOrder->chameleonFake['hit']++;
                    $this->fireChameleonPhantomOnly($target, $shooter, $fireOrder, $pos, $gamedata);
                }
            }
        }
	    /*
        //MOVED TO CRITICALS.PHP to CAPTURE SUSTAINED WEAPONS THAT DIDN@T FIRE THEIR LAST SHOT - DK - Dec 2025
		//for last segment of Sustained shot - force shutdown!
		$newExtraShots = $this->overloadshots - 1; 	
		if( $newExtraShots == 0 ) {
			$crit = new ForcedOfflineOneTurn(-1, $this->unit->id, $this->id, "ForcedOfflineOneTurn", $gamedata->turn);
			$crit->updated = true;
			$crit->newCrit = true; //force save even if crit is not for current turn
			$this->criticals[] =  $crit;
		}
        */
        $fireOrder->rolled = max(1, $fireOrder->rolled);//Marks that fire order has been handled, just in case it wasn't marked yet!
		TacGamedata::$lastFiringResolutionNo++;    //note for further shots
		$fireOrder->resolutionOrder = TacGamedata::$lastFiringResolutionNo;//mark order in which firing was handled!

        /*D3b persistence. tac_fireorder stores ONE needed and ONE shotshit, and those stay REAL -
          they are authoritative for the real hull and they are what the disguised ship's own player
          must see (the Stage 5 playtest complaint was precisely that the owner could not see their
          true vulnerability). The simulacrum's pair rides along as a tag on $notes, which is already
          a machine-parsed channel (the client regexes "Interception: n sources:m" and
          "rolled: x, needed: y" out of it) and is already persisted and already deleted with the
          order - so the fake pair can never outlive or desync from the shot it belongs to.
          Deliberately NOT the note-blob-keyed-by-fireorderid the plan sketched: orders created
          DURING resolution (reactor self-destruct, ramming transfers, AoE children) still carry
          id -1 at this point, so an id-keyed store silently loses them.
          TacGamedata::maskChameleonFireOrders() strips this for every viewer without exception.*/
        if ($fireOrder->chameleonFake !== null) {
            //cast: round() hands back an integral FLOAT, and a stray ".0" would fall outside the
            //strip regex and leave debris in the notes a viewer can read
            $fireOrder->notes .= ' CHAM:' . (int)$fireOrder->chameleonFake['needed']
                . ':' . (int)$fireOrder->chameleonFake['hit'];
        }

    } //endof fire

    protected function beforeDamage(?BaseShip $target, ?BaseShip $shooter, FireOrder $fireOrder, ?OffsetCoordinate $pos, TacGamedata $gamedata): void
    {
        $damage = $this->getFinalDamage($shooter, $target, $pos, $gamedata, $fireOrder);        
        $this->damage($target, $shooter, $fireOrder, $gamedata, $damage);
    }

    protected function getOverkillSystem(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, FireOrder $fireOrder, ?TacGamedata $gamedata, ?bool $damageWasDealt, ?int $location = null): ?ShipSystem
    {
        /*Location only relevant for Flash damage, which overkills to a new roll on hit table rather than to Structure*/
        /*$damageWasDealt=true indicates this is actual overkill, instead of just passing through previously destroyed system that nevertheless was chosen as target*/
        $okSystem = null;
        $noOverkill = (!$this->doOverkill) && ($this->noOverkill || ($this->damageType == 'Piercing'));//either explicitly stated or Piercing mode shot

        if ($target instanceof FighterFlight) {
			return null;
        }

        if ($noOverkill && $damageWasDealt) {  //weapon trait: no overkill (if this is true overkill only!)
            return null;
        }

        if ($this->damageType == 'Flash') {// If overkill comes from flash damage, pick a new target in default way instead of typicaloverkill!
            $okSystem = $target->getHitSystem($shooter, $fireOrder, $this, $gamedata, $location); //for Flash it won't return destroyed system other than PRIMARY Structure
        }

        if ($this->overkillTargetInvalid($okSystem)) { //destroyed system may redirect its overkill (Kirishiac Orbital rules)
            $redirect = $system->getOverkillDestination($target);
            if ($redirect === false) return null; //overkill is lost entirely (deployed Orbital killed - excess dissipates)
            if ($redirect !== null) $okSystem = $redirect; //e.g. Antigravity Beam -> its Orbital's structure
        }

        if ($this->overkillTargetInvalid($okSystem)) { //arc-aware routing for display-only side sections (Vree/Mindrider side thrusters)
            $okSystem = $this->getArcOverkillStructure($target, $shooter, $system, $fireOrder);
        }

        if ($this->overkillTargetInvalid($okSystem)) { //overkill to the Structure block this system belongs to (structureHomeLocation-aware, so systems shown apart from their block spill into the home block - Orbitals already redirect earlier via getOverkillDestination)
            $okSystem = $target->getStructureSystem($system->getStructureLocation());
        }

        if ($this->overkillTargetInvalid($okSystem)) { //overkill to PRIMARY Structure
            if ($this->damageType == 'Piercing') { //Piercing does not overkill to PRIMARY
                return null;
            } else {
                $okSystem = $target->getStructureSystem(0);
            }
        }

        if ($this->overkillTargetInvalid($okSystem)) return null; //nowhere to overkill to

        return $okSystem;
    }//endof function getOverkillSystem

    /*true when an overkill target candidate cannot absorb damage - missing, destroyed, or already
    at 0 health - so getOverkillSystem should fall through to the next source in the chain.*/
    protected function overkillTargetInvalid(?ShipSystem $sys): bool
    {
        return ($sys == null) || $sys->isDestroyed() || ($sys->getRemainingHealth() == 0);
    }

    /*Side systems mounted on a display-only Port/Stbd section (loc 3/4) that has no Structure of
    its own declare $overkillArcStructures - the adjacent quarter sections (e.g. 31/32 for Port).
    Overkill spills into whichever of those quarter Structures is in the arc of the incoming shot,
    chosen at random if more than one, rather than dropping straight through to PRIMARY. Returns
    null (normal flow) when the system opts out, or when no live quarter Structure is in arc.*/
    protected function getArcOverkillStructure(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, FireOrder $fireOrder): ?ShipSystem
    {
        if (empty($system->overkillArcStructures)) return null;

        //bearing of the incoming shot - same derivation the hit chart uses (getHitSystemByTable)
        if ($this->ballistic){
            $movement = $shooter->getLastTurnMovement($fireOrder->turn);
            $bearing = $target->getBearingOnPos(mathlib::hexCoToPixel($movement->position));
        } else {
            $bearing = $target->getBearingOnUnit($shooter);
        }

        $candidates = array();
        foreach ($system->overkillArcStructures as $structLoc){
            $struct = $target->getStructureSystem($structLoc);
            //getStructureSystem falls back to PRIMARY when a section carries no Structure - reject that
            //if (($struct == null) || ($struct->location != $structLoc)) continue; //It's actually fine if we transfer to Primary Structure if the exterior structure is already destroyed!
            if (($struct == null)) continue;            
            if ($struct->isDestroyed() || ($struct->getRemainingHealth() == 0)) continue;
            if (mathlib::isInArc($bearing, $struct->startArc, $struct->endArc)) $candidates[] = $struct;
        }
        if (sizeof($candidates) == 0) return null; //none live and in arc - fall through to normal flow

        return $candidates[Dice::d(sizeof($candidates)) - 1];
    }//endof function getArcOverkillStructure


    /* Does an Energy Draining Field standing on the TARGET'S hex suppress this weapon's flash
       collateral entirely? True for every ordinary flash weapon - see the rules quote in
       doCollateralDamage() below, which is the only caller. A hook rather than an inline test so
       that a weapon the rules exempt can say so in its own file; the Wide-Beam Lightning Array
       (WALKERS_OF_SIGMA_PLAN.md 3.3) is the only one today.
       ⚠️ Keep the TacGamedata::$edfPresent short-circuit first in every override: a game with no
       field in it must not pay for a hex lookup on every flash hit. */
    protected function edfSuppressesCollateral(?BaseShip $target, FireOrder $fireOrder, ?TacGamedata $gamedata): bool
    {
        return TacGamedata::$edfPresent && $gamedata->isHexInEdfField($target->getHexPos());
    }

    /* How much collateral a flash hit splashes onto everything else in the target's hex, as a
       function of the damage the DIRECT hit scored. 25%, rounded half up, for every ordinary flash
       weapon.
       ⚠️ A hook, and overrides must recompute from $damage rather than scaling the 25% figure:
       rounding an already-rounded number is systematically high (10 damage gives 3, and doubling
       that is 6, where 50% of 10 is 5). */
    protected function getFlashCollateralAmount(int|float $damage, ?BaseShip $target, FireOrder $fireOrder, ?TacGamedata $gamedata): int
    {
        return (int)round($damage / 4, 0, PHP_ROUND_HALF_UP);
    }

    /*collateral damage from a Flash explosion (if any), called from function damage*/
    public function doCollateralDamage(?BaseShip $target, ?BaseShip $shooter, FireOrder $fireOrder, ?TacGamedata $gamedata, int $flashDamageAmount): void
    {
        if ($this->noCollateral) return; //Some flash weapons don't actually damage ships in hex e.g. Gravitic Mines.
        /* WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 2.1): "Flash weapons are extremely
           sensitive to the dampening of the field. If they strike a unit located within the
           field, they will only affect the target (collateral damage will not be scored). The
           first unit will still take full damage, however. This applies to advanced race weapons
           as well."
           So: the TARGET being in a field hex suppresses the splash entirely; the direct hit is
           unchanged, and it has already been dealt by the time this is reached.
           ⚠️ ANY field hex, with no own-fleet exemption. The exemption in the drain and the
           targeting penalty is about who the field is aimed at; this is the field dampening an
           explosion, which is a property of the hex - and the rules stress it applies even to
           advanced-race weapons.
           ⚠️ Gated on the static, so an ordinary game pays one property read per flash hit.
           ⚠️ The test itself is a HOOK - see edfSuppressesCollateral() - because the Wide-Beam
           Lightning Array (WALKERS_OF_SIGMA_PLAN.md 3.3) is the one weapon the rules explicitly
           exempt: a wide beam still scores its collateral inside a field. */
        if ($this->edfSuppressesCollateral($target, $fireOrder, $gamedata)) {
            $fireOrder->pubnotes .= "<br>Energy Draining Field dampens the explosion - no collateral damage. ";
            return;
        }


        $explosionPos = $target->getCoPos();
        $ships1 = $gamedata->getShipsInDistance($target, 0);
        foreach ($ships1 as $ship) {
            if ($ship === $target) continue;// make certain the target doesn't get the damage twice
            if ($ship->isDestroyed()) continue; //no point allocating
            if ($ship->mine) return; //Immune to collateral damage
            $relativeBearing = $ship->getBearingOnUnit($target);//actual direction the damage comes from is from unit directly hit!
            if ($ship instanceof FighterFlight) {
                foreach ($ship->systems as $fighter) {
                    if ($fighter == null || $fighter->isDestroyed()) {
                        continue;
                    }
                    //this will not be entirely correct (may allocate to inappropriate armor) - but to allocate to appropriate armor, function accepting bearing (or section hit as array) would be needed
                    $this->doDamage($ship, $shooter, $fighter, $flashDamageAmount, $fireOrder, $explosionPos, $gamedata, false);
                }
            } else {
                $loc = $ship->doGetHitSectionBearing($relativeBearing); //full array
                $tmpLocation = $loc["loc"];
                $system = $ship->getHitSystem($target, $fireOrder, $this, $gamedata, $tmpLocation);
                $this->doDamage($ship, $shooter, $system, $flashDamageAmount, $fireOrder, null, $gamedata, false, $tmpLocation);
            }
        }
    }//endof function doCollateralDamage


	/*forcePrimary = true means PRIMARY indication is not rechecked*/
    /*Chameleon Sensor Suite (D3) - "damage to the disguised vessel should be rolled normally and
      marked publicly on the false control sheet, but secretly recorded (using the appropriate hit
      location rolls) on the CSS ship's sheet at the same time."

      This is the seam for that: ONE to-hit roll and ONE damage amount (both already decided by the
      caller), allocated TWICE - pass 1 on the real hull, pass 2 on the phantom. The two sheets see
      identical shots and identical totals and diverge only in WHERE the damage lands and how much
      armour eats it, which is exactly what the deception is for.

      Split out from damageOneSheet() so the mirror is written once and both allocation strategies
      inherit it - MatterCannon overrides the body (always hits Structure) and would otherwise need
      its own copy. Every subclass reaches damage() through beforeDamage(), so overriding the body
      rather than the entry point is also what the 35 beforeDamage overrides already expect.

      ⚠️ A weapon with its own allocation strategy overrides damageOneSheet(), NEVER this. Replacing
      damage() drops the mirror pass silently - no error, no warning, just a simulacrum that quietly
      stops taking hits from that one weapon while every other weapon keeps updating it.*/
    public function damage(?BaseShip $target, ?BaseShip $shooter, FireOrder $fireOrder, ?TacGamedata $gamedata, int|float $damage, bool $forcePrimary = false): void{
        $this->damageOneSheet($target, $shooter, $fireOrder, $gamedata, $damage, $forcePrimary);
        $this->mirrorChameleonDamage($target, $shooter, $fireOrder, $gamedata, $damage, $forcePrimary);
    }

    /*Pass 2 of D3: the same shot, the same damage, allocated on the phantom sheet.

      The phantom is one sheet shared by every enemy team, so it mirrors whenever the ship is still
      projecting a disguise to ANYONE - including shots fired by a team that has already seen
      through it. That is correct: a team who still believes needs to watch the simulacrum take the
      hits everybody else can see landing.

      Everything the real fire order carries is saved and restored around the pass. The order is a
      single shared object threaded through the whole resolution and then persisted, so any state
      pass 2 leaves behind - a hit location chosen against the phantom's sections, a doubled damage
      narrative, a linked-shot system memory - would corrupt the REAL shot's record. chosenLocation
      is deliberately cleared rather than copied: the sheets have different sections, and the
      phantom must pick its own.*/
    protected function mirrorChameleonDamage(?BaseShip $target, ?BaseShip $shooter, FireOrder $fireOrder, ?TacGamedata $gamedata, int|float $damage, bool $forcePrimary = false): void{
        if (!TacGamedata::$chameleonPresent) return;
        if ($target === null) return;
        if ($target->chameleonPhantom === null) return;
        if (!$target->isChameleonDisguised()) return;   //deception over for everyone: nothing to mirror
        if ($target->chameleonPhantom->isDestroyed()) return;
        /*D3b (Stage 7): this shot beat the real threshold. It only reaches the simulacrum as well if
          it beat the simulacrum's - otherwise the enemy is watching a hull they think they missed.
          Defaults true, so every caller of damage() that is not Weapon::fire()'s per-shot loop
          (collateral chains, sub-orders, weapons with their own roll loop) keeps mirroring exactly
          as it did in Stage 5.*/
        if (is_array($fireOrder->chameleonFake) && !$fireOrder->chameleonFake['mirror']) return;

        $saved = array(
            'chosenLocation' => $fireOrder->chosenLocation,
            'linkedHit'      => $fireOrder->linkedHit,
            'armorIgnored'   => $fireOrder->armorIgnored,
            'notes'          => $fireOrder->notes,
            'pubnotes'       => $fireOrder->pubnotes,
            'updated'        => $fireOrder->updated,
            'calledid'       => $fireOrder->calledid,
        );

        //Aim pass 2 where the shooter actually aimed. calledid was WITHDRAWN for the real hull
        //(D9) - the real ship rolls this hit on its own chart - but the declared id is a system on
        //the simulacrum by construction, so here the enemy sees their called shot land where they
        //called it.
        if ($fireOrder->chameleonCalledId !== null) $fireOrder->calledid = $fireOrder->chameleonCalledId;
        $fireOrder->chosenLocation = null;              //the phantom picks its own section
        $fireOrder->linkedHit = null;

        $this->damageOneSheet($target->chameleonPhantom, $shooter, $fireOrder, $gamedata, $damage, $forcePrimary);

        $fireOrder->chosenLocation = $saved['chosenLocation'];
        $fireOrder->linkedHit      = $saved['linkedHit'];
        $fireOrder->armorIgnored   = $saved['armorIgnored'];
        $fireOrder->notes          = $saved['notes'];
        $fireOrder->pubnotes       = $saved['pubnotes'];
        $fireOrder->updated        = $saved['updated'];
        $fireOrder->calledid       = $saved['calledid'];

        //D3a: a phantom that would die while the real ship flies on is a worse tell than the truth.
        $target->checkChameleonDivergentDestruction($gamedata);
    }

    /*D3b (Stage 7), the other direction: this shot MISSED the real hull but beat the simulacrum's
      profile, so it exists only on the false control sheet. A large simulacrum (a Dargan wearing an
      Octurion or a Kraken) makes this common, and it is the deception over-performing rather than
      failing - the enemy watches damage accumulate on a ship that never took it.

      The phantom is passed as the TARGET through the ordinary beforeDamage() machinery rather than
      the real ship, which is what keeps the 35 beforeDamage overrides honest: EM shields, dropout
      criticals and every other on-hit side effect land on the sheet the shot actually hit, and the
      real hull is not touched by a shot that missed it. The phantom carries the real ship's movement
      (buildChameleonPhantom), so every geometric read those overrides make still works.

      damage() then allocates on the phantom and its own mirror is a no-op, since a phantom has no
      phantom of its own. Fire-order state is saved and restored exactly as the mirror does it, for
      the same reason: the order is one shared object that is later persisted.*/
    protected function fireChameleonPhantomOnly(?BaseShip $target, ?BaseShip $shooter, FireOrder $fireOrder, $pos, TacGamedata $gamedata): void{
        $phantom = $target->chameleonPhantom;
        if ($phantom === null) return;          //no sheet built (POST-side rebuild): the shot simply misses
        if ($phantom->isDestroyed()) return;

        $saved = array(
            'chosenLocation' => $fireOrder->chosenLocation,
            'linkedHit'      => $fireOrder->linkedHit,
            'armorIgnored'   => $fireOrder->armorIgnored,
            'notes'          => $fireOrder->notes,
            'pubnotes'       => $fireOrder->pubnotes,
            'updated'        => $fireOrder->updated,
            'calledid'       => $fireOrder->calledid,
        );

        if ($fireOrder->chameleonCalledId !== null) $fireOrder->calledid = $fireOrder->chameleonCalledId;
        $fireOrder->chosenLocation = null;      //the phantom picks its own section
        $fireOrder->linkedHit = null;
        $phantom->clearVreeHitSectionChoice($shooter->id, $fireOrder);

        $this->beforeDamage($phantom, $shooter, $fireOrder, $pos, $gamedata);

        $fireOrder->chosenLocation = $saved['chosenLocation'];
        $fireOrder->linkedHit      = $saved['linkedHit'];
        $fireOrder->armorIgnored   = $saved['armorIgnored'];
        $fireOrder->notes          = $saved['notes'];
        $fireOrder->pubnotes       = $saved['pubnotes'];
        $fireOrder->updated        = $saved['updated'];
        $fireOrder->calledid       = $saved['calledid'];

        $target->checkChameleonDivergentDestruction($gamedata);
    }

    protected function damageOneSheet(?BaseShip $target, ?BaseShip $shooter, FireOrder $fireOrder, ?TacGamedata $gamedata, int|float $damage, bool $forcePrimary = false): void{
	    /*find details of shot, proceed to doDamage*/

        $flashDamageAmount = 0; //also read further down, for other fighters in a hit flight - keep it defined on every path
        $redirectedToDockRider = false; //Stage 19 - see the aft-hit redirect below
        if($this->damageType=='Flash'){
            //other units on target hex receive 25% of damage dealt to target, rounded up from .5.
            //Via a hook so a weapon can score a different fraction - see getFlashCollateralAmount.
            $flashDamageAmount = $this->getFlashCollateralAmount($damage, $target, $fireOrder, $gamedata);

            /*Flash splash is dealt to the REAL ships sharing the target's hex, and a phantom sits in the
              same hex as the ship it impersonates - so running this on the mirrored pass would deal the
              collateral a second time, to real hulls, from one shot. The simulacrum's own sheet is the
              only thing the phantom pass is allowed to write.*/
            if(empty($target->chameleonIsPhantom)){ //damage units other than base target
	            $this->doCollateralDamage($target, $shooter, $fireOrder, $gamedata, $flashDamageAmount);
            }
        }

	    
        if ($target->isDestroyed()) return;    
		$tmpLocation = $fireOrder->chosenLocation;

		$launchPos = null;
		if ($this->ballistic){
//			$movement = $shooter->getLastTurnMovement($fireOrder->turn);
//			$launchPos = mathlib::hexCoToPixel($movement->position);			
			$launchHex = $this->getFiringHex($gamedata, $fireOrder);	
			$launchPos = mathlib::hexCoToPixel($launchHex);
			if((!($tmpLocation > 0)) && (!$forcePrimary)){ //location not yet found or PRIMARY (reassignment causes no problem)
				$tmpLocation = $target->getHitSectionPos($launchPos, $fireOrder->turn);
			}
		}else{
			if((!($tmpLocation > 0)) && (!$forcePrimary)){ //location not yet found or PRIMARY (reassignment causes no problem)
				$tmpLocation = $target->getHitSection($shooter, $fireOrder->turn);
			}
		}

		/* ⭐⭐ WALKERS_OF_SIGMA_PLAN.md 3.14a (Stage 19) - THE AFT-HIT REDIRECT (user ruling
		   2026-09-12). "When a Waymarker is attached, and the Traveler takes any hits on its Aft
		   section (use normal hit calculations to see if the Traveler is hit), these Aft hits are
		   rolled on the least damaged section (front or aft) of the docking/launching Waymarker."

		   So the SHOT is never redirected - only the hit that has already landed aft. Everything
		   above this line has run against the carrier exactly as it would with no rider at all: the
		   profile, the to-hit, beforeDamage and all 35 of its overrides, and the hit-location roll
		   itself. Only once that roll has said "aft" does the damage change sheets.

		   ⚠️ IT MUST SIT AFTER $tmpLocation IS RESOLVED AND BEFORE ANYTHING READS $target AGAIN.
		   The Piercing branch below counts the TARGET's structures and re-derives its own entry and
		   exit sections; the Raking and standard branches call $target->getHitSystem(). Redirecting
		   here means every one of them is already talking about the Waymarker, which is what makes
		   this seven lines rather than a fork of the whole function.

		   ⚠️ $forcePrimary shots are exempt, because there is no location roll to read: they are
		   internal effects (reactor explosions, some collateral) aimed at the carrier's Primary, not
		   incoming fire that happened to strike the aft.

		   The DamageEntry follows $target (ShipSystem::assignDamageReturnOverkill files against
		   $target->id), so the rows land on the Waymarker's own sheet and persist there. */
		if ((!$forcePrimary) && ($tmpLocation == 2) && (!empty($target->hasAttached))) {
			$dockRider = HangarOps::attachedBayShipFor($target, $gamedata);
			if ($dockRider !== null && $dockRider !== $target) {
				$target = $dockRider;
				$tmpLocation = HangarOps::leastDamagedFrontOrAft($dockRider);
				$redirectedToDockRider = true;
			}
		}
		
		//let's recognize "MCV sized" by number of structures rather than technical target size! (important for eg. Shadows, which are laid out damaged as MCVs even if they use larger ship sizes)
		$noOfStructures = 0;		
		if(($this->damageType == 'Piercing') && (!$target instanceOf FighterFlight)){ //irrelevant for non-Piercing shots!
			foreach ($target->systems as $struct) if ($struct instanceOf Structure) $noOfStructures++;
		}
        
        //if (($target->shipSizeClass > 1) && ($this->damageType == 'Piercing')) { //Piercing damage will be split into 3 parts vs units larger thgan MCVs
		if (($noOfStructures > 1) && ($this->damageType == 'Piercing')) {//special handling of Piercing on ships with 2 or more Structures - otherwise it will degenerate to Standard (no overkill)
            if($this->ballistic){
                $facingLocation = $target->getHitSectionPos($launchPos, $fireOrder->turn, true);
            }else{
                $facingLocation = $target->getHitSection($shooter, $fireOrder->turn, true); //do accept destroyed section as location
            }
            /* Stage 19: a redirected aft hit has already been TOLD which section it lands on, so a
               Piercing shot enters through that one rather than re-rolling the rider's facing. The
               exit section is still derived from the bearing below, which is what keeps a piercing
               shot behaving like a piercing shot once it is inside the Waymarker. */
            if ($redirectedToDockRider) $facingLocation = $tmpLocation;
            
            //find out opposite section...
            $relativeBearing = $this->getIncomingBearing($target, $fireOrder, $gamedata);
            
            //Rules update: piercing shots on HCVs coming from the side should split into 2 parts, not 3.
            //Check for HCV / HCVLeftRight and modify outLocation to match facingLocation if angle is from the side.
            $forceTwoWaySplit = false; 
            if ($target instanceof HeavyCombatVesselLeftRight) {
                //HCV Left/Right have 3-way split on 60-120 and 240-300 arcs. Everything else is 2-way.
                if (!Mathlib::isInArc($relativeBearing, 30, 150) && !Mathlib::isInArc($relativeBearing, 210, 330)) {
                    $forceTwoWaySplit = true;
                }
            } elseif ($target instanceof HeavyCombatVessel) { //Standard HCV
                //Standard HCV have 3-way split on Forward (300-30) and Aft (150-210) arcs. Everything else is 2-way.
                if (!Mathlib::isInArc($relativeBearing, 330, 30) && !Mathlib::isInArc($relativeBearing, 150, 210)) {
                    $forceTwoWaySplit = true;
                }
            }

            if ($forceTwoWaySplit){
                $outLocation = $facingLocation;
            }else{
                //Standard logic: Find opposite section
                $oppositeBearing = Mathlib::addToDirection($relativeBearing, 180);
                $outLocation = $target->doGetHitSectionBearing($oppositeBearing); 
                $outLocation = $outLocation["loc"];
            }


            //find how big damage is done - split to 3 equal parts; if can't be equal, bigger portions will go to PRIMARY and facing parts
            if ($outLocation == $facingLocation) { //shot enters and exits through the same section - narrow point - split into 2 parts only!
                $damageOut = 0;
                $damagePRIMARY = floor($damage / 2);
                $damageEntry = ceil($damage / 2);
            } else { //standard split to 3 parts; defender allocates, so protecting Primary
                $damageEntry = ceil($damage / 3);
                $damagePRIMARY = floor($damage / 3);
                $damageOut = $damage - $damageEntry - $damagePRIMARY;
            }
            //first part: facing structure
            $system = $target->getHitSystem($shooter, $fireOrder, $this, $gamedata, $facingLocation);
            $this->doDamage($target, $shooter, $system, $damageEntry, $fireOrder, $launchPos, $gamedata, false, $facingLocation);
            //second part: PRIMARY Structure
            $system = $target->getHitSystem($shooter, $fireOrder, $this, $gamedata, 0);
            $this->doDamage($target, $shooter, $system, $damagePRIMARY, $fireOrder, $launchPos, $gamedata, false, 0);
            //last part: opposite Structure - exit slug appears to come from inside the target,
            //so synthesize a source position by reflecting the incoming source through target centre.
            //Used only for getHitSystem's in-arc system filtering (so exit-side systems are preferred).
            //NOT passed to doDamage: per-system armor is flat, Bulkheads/Diffusers are location-keyed
            //(filtered by $outLocation already), and a rear-arc external shield (ThirdspaceShield/
            //ThoughtShield) would falsely register as in-arc to the synthetic source - shields are not
            //meant to block internal damage escaping outward.
            $exitSourceOverride = null;
            $incomingPos = $this->getIncomingPos($fireOrder, $gamedata);
            $targetCenter = $target->getCoPos();
            if ($incomingPos['x'] != $targetCenter['x'] || $incomingPos['y'] != $targetCenter['y']) {
                $exitSourceOverride = array(
                    'x' => 2 * $targetCenter['x'] - $incomingPos['x'],
                    'y' => 2 * $targetCenter['y'] - $incomingPos['y']
                );
            }
            $system = $target->getHitSystem($shooter, $fireOrder, $this, $gamedata, $outLocation, $exitSourceOverride);
            $this->doDamage($target, $shooter, $system, $damageOut, $fireOrder, $launchPos, $gamedata, false, $outLocation);
        } elseif (($this->damageType == 'Raking') && (!($target instanceof FighterFlight))) { //Raking hit... but not at fighters - that's effectively Standard shot!
            //split into rakes; armor will not need to be penetrated twice!
			$fireOrder->armorIgnored = array();//reset info about pierced armor 
            while ($damage > 0) {
                $rake = min($damage, $this->getRakeSize());
                $system = $target->getHitSystem($shooter, $fireOrder, $this, $gamedata, $tmpLocation);
                $this->doDamage($target, $shooter, $system, $rake, $fireOrder, $launchPos, $gamedata, false, $tmpLocation);
                $damage = $damage - $rake;
            }
        } else { //standard mode of dealing damage
            if ($fireOrder->linkedHit == null) {
                $system = $target->getHitSystem($shooter, $fireOrder, $this, $gamedata, $tmpLocation);
            } else {
                $system = $fireOrder->linkedHit;
            }
            if ($this->isLinked) { //further linked weapons will hit the exact same system!
                $fireOrder->linkedHit = $system;
            }			
            $this->doDamage($target, $shooter, $system, $damage, $fireOrder, $launchPos, $gamedata, false, $tmpLocation);
			//Flash weapon will cause collateral damage to other fighters in flight hit (collateral damage to other units was already handled) 
			if( ($this->damageType=='Flash') && ($target instanceof FighterFlight) ){ 
				foreach ($target->systems as $otherFighter) {
					if ($otherFighter == null || $otherFighter->isDestroyed() || $otherFighter->id==$system->id) {//do not damage destroyed fighter, or fighter hit directly
						continue;
					}
					$this->doDamage($target, $shooter, $otherFighter, $flashDamageAmount, $fireOrder, $launchPos, $gamedata, false, $tmpLocation);
				}		    
			}
        }
    }//endof function damage



	
    /* returns armor protection of system 
    */
    public function getSystemArmourComplete(?BaseShip $target, ?ShipSystem $system, ?TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos = null): int|float
    { 
		$armor = $this->getSystemArmourBase($target, $system, $gamedata, $fireOrder, $pos);
		//modify by AdvancedArmor if relevant
		$armor = $this->applyAdvancedArmor($system, $armor);
		$armor += $this->getSystemArmourAdaptive($target, $system, $gamedata, $fireOrder, $pos);
        return $armor;
    }//endof function getSystemArmourComplete
		
    public function getSystemArmourAdaptive(?BaseShip $target, ?ShipSystem $system, ?TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos = null): int|string
    { 
		$shooter = $gamedata->getShipById($fireOrder->shooterid);
/*$ss = $this->weaponClass;
throw new Exception("getSystemArmourAdaptive! $ss");	*/			
		$armor = $system->getArmourAdaptive($target, $shooter, $this->weaponClass, $pos);
        return $armor;
    }//endof function getSystemArmourAdaptive
	
	
    public function getSystemArmourBase(?BaseShip $target, ?ShipSystem $system, ?TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos = null)
    { 
        $shooter = $gamedata->getShipById($fireOrder->shooterid);
        $armor = 0;
        if (($pos == null) && ($this->ballistic)) { //source of attack not explicitly defined, and weapon is ballistic
 //           $movement = $shooter->getLastTurnMovement($fireOrder->turn);
 //           $pos = mathlib::hexCoToPixel($movement->position);
				$launchHex = $this->getFiringHex($gamedata, $fireOrder);	
				$pos = mathlib::hexCoToPixel($launchHex);
        }
        $armor = $system->getArmourBase($target, $shooter, $this->weaponClass, $pos);

        //$mod = $system->hasCritical("ArmorReduced", $gamedata->turn - 1);
		$mod = $system->hasCritical("ArmorReduced", $gamedata->turn ); //$inEffect variable should distinguish effect that are not immediately in effect
        $armor -= $mod;

        $armor = max(0, $armor); //at least 0

        return $armor;
    }//endof function getSystemArmourBase


    /* The hexes a shot's RANGE DAMAGE penalty counts, from $sourcePos to $target. Every range damage rule reads it: the
       one in getDamageMod below, and the weapons that override getDamageMod with a rule of their own (the Plasma
       Bolters, the Nexus Enhanced Plasmas and Charged Plasma Guns, the Nexus Heavy Plasma Charge). A plasma shot from a
       ship with a serving Expert Plasma Scientist (OFFICERS_PLAN.md Stage 12) ignores its first two hexes - behind the
       static, so every other shot pays one read. */
    protected function getRangeDamageDistance(?BaseShip $shooter, ?OffsetCoordinate $sourcePos, int|float|BaseShip|null $target): int|float
    {
        $dis = mathlib::getDistanceHex($sourcePos, $target);
        if (TacGamedata::$officersPresent && $this->weaponClass === 'Plasma' && $shooter instanceof BaseShip) {
            $dis = max(0, $dis - Officers::plasmaRangeRelief($shooter));
        }
        return $dis;
    }

    /* NEBULA_PLAN.md #11 - "Plasma weapons suffer double the usual heat dissipation per hex of range": the factor
       every range-damage RATE is multiplied by - here and in the eleven plasma classes that work out their own
       (plasma.php's bolters, customNexus.php's charges and enhanced plasmas), so a weapon's free range stays free
       and only the loss per hex doubles. 1 outside a nebula and for any shot that is not Plasma. */
    protected function getRangeDamageFactor(): int
    {
        return (TacGamedata::$nebulaPresent && $this->weaponClass === 'Plasma') ? 2 : 1;
    }

    /*returns modified damage, NOT damage modifier*/
    /*this is different function that getDamageMod of unit!*/
    protected function getDamageMod(int|float|null $damage, ?BaseShip $shooter, int|float|BaseShip|null $target, OffsetCoordinate|ShipSystem|null $pos, TacGamedata $gamedata)
    {               
        $damage = $damage - $damage * $this->dp; //$dp is fraction of shot that gets wasted!

        if ($this->rangeDamagePenalty > 0) {
            if ($pos != null) {
                $sourcePos = $pos;
            } else {
                $sourcePos = $shooter->getHexPos();
            }
            $dis = $this->getRangeDamageDistance($shooter, $sourcePos, $target);
            /* WALKERS OF SIGMA-957 - PLASMA ONLY: every INTERVENING hex of somebody else's
               Energy Draining Field the shot crossed counts as TWO hexes of range here, so it
               adds one apiece. Plasma's second helping on top of the doubled to-hit penalty both
               classes take; Antimatter's range is untouched. Free when no field is on the board
               - see the gate in getEdfDamageRangeBonus. */
            //$dis += $this->getEdfDamageRangeBonus($shooter, $target, $sourcePos, $gamedata); //Remove EDF penalty for now, can always be re-added.
            $damage -= round($dis * $this->rangeDamagePenalty * $this->getRangeDamageFactor()); //round to avoid damage loss at minimal ranges!
        }

        //for Piercing shots at small targets (MCVs and smaller) - reduce damage by ~10% (by rules: -2 per die)
		//actually recognize this by number of structures instead of formal ship size - Shadow HCvs and MCVs are damaged as MCVs would have!
        //if (($this->damageType == 'Piercing') && ($target->shipSizeClass < 2)) $damage = $damage * 0.9;
		if ($this->damageType == 'Piercing'){
			$noOfStructures=0;
			if(!$target instanceOf FighterFlight){
				foreach ($target->systems as $struct) if ($struct instanceOf Structure) $noOfStructures++;
			}
			if($noOfStructures<2){ //damaged as MCV (or smaller)
				$damage = $damage * 0.9; 
			}				
		}

		$damage += $this->getBonusDamage();//For bonus damage such as Weapon Specialists.   

        $damage = max(0, $damage); //at least 0	    
        $damage = floor($damage); //drop fractions, if any were generated
        return $damage;
    } //endof function getDamageMod


    protected function getFinalDamage(?BaseShip $shooter, ?BaseShip $target, ?OffsetCoordinate $pos, TacGamedata $gamedata, FireOrder $fireOrder): int|float
    {          
        /* ⭐ ELITE CREW - "+1 POINT OF DAMAGE PER DIE", AND THIS IS THE ONLY PLACE IT CAN GO.
           getDamage() is overridden ~900 times across the weapon tree and rolls its dice inline;
           this method is the one choke point every one of those rolls passes through on its way to
           a target (Weapon::beforeDamage, plus the handful of classes that call getFinalDamage
           themselves - customNexus, gravitic, specialWeapons, torpedo). Dice::$perDieBonus caps
           each die at its own face value; see the property for why the bonus cannot be added to
           the returned total instead.

           ⚠ SET AND RESTORED AROUND EXACTLY ONE CALL, in a finally, because it is a static:
           anything getDamage() does downstream that rolls for a reason OTHER than this shot's
           damage would otherwise inherit the bonus too, and so would every later roll in the
           request if getDamage() threw. Restores the PREVIOUS value rather than 0 so a nested
           getFinalDamage (an AoE child order resolved inside a parent's damage call) cannot strip
           its parent's bonus on the way out.

           ⚠ READ OFF $shooter, NOT $this->unit: a ballistic's damage is resolved from the object
           that owns the shot, and $shooter is what every other rule in this method already judges
           (getDamageMod's range and EDF terms both take it). A crew's training belongs to the unit
           that fired, so the two must agree. Flights and mines answer 0 - ELITE_CREW is only ever
           offered to ships (Enhancements::setEnhancementOptionsShip). */
        $dieBonus = ($shooter instanceof BaseShip) ? $shooter->getCrewDieDamageBonus() : 0;
        /* An Expert Gunner in THIS weapon (OFFICERS_PLAN.md Stage 8): +1 per die more, on top of Elite Crew's
           (not an officer, so they stack) - each die still capped at its face. An Expert Ion Technician's +1 per die on an
           ion weapon's dice (Stage 17), likewise - but not on a Gunner's weapon, whose +1 replaces his. An Expert Warrior's +1 per die on
           every weapon (Stage 28), likewise not on a Gunner's weapon. Behind the static. */
        if (TacGamedata::$officersPresent && $shooter instanceof BaseShip) $dieBonus += Officers::gunnerDieBonus($shooter, $this) + Officers::ionDieBonus($shooter, $this)
            + Officers::warriorDieBonus($shooter, $this);
        /* An Expert Anticipator (Stage 23): a damage roll of two or more dice rolls one more and drops the lowest (Dice::$extraDie) -
           on a Gunner's weapon too, with his +1 on every die (user ruling 2026-10-21). Set and restored with the per-die bonus. */
        $extraDie = (TacGamedata::$officersPresent && $shooter instanceof BaseShip) ? Officers::extraDamageDie($shooter, $this) : 0;
        /* NEBULA_PLAN.md #9/#10 - "All weapons suffer -1 on each die of damage they roll. Pulse weapons do -1 point of
           damage for each pulse that hits." A pulse's damage is flat, so its -1 goes on the result below (this method
           runs once per pulse hit); everything else loses 1 on each die, on the die (Dice::$perDiePenalty - after
           Elite Crew's +1, floored at 0). Rams and terrain collisions (dust, meteors, asteroids) are RammingAttack
           orders, not a weapon's dice (D6). Set and restored with the bonus, for the same reason. */
        $nebulaDamage = TacGamedata::$nebulaPresent && !$this->isRammingAttack;
        $nebulaPulse = $nebulaDamage && $this->damageType === 'Pulse';
        $previousDieBonus = Dice::$perDieBonus;
        $previousExtraDie = Dice::$extraDie;
        $previousDiePenalty = Dice::$perDiePenalty;
        Dice::$perDieBonus = $dieBonus;
        Dice::$extraDie = $extraDie;
        Dice::$perDiePenalty = ($nebulaDamage && !$nebulaPulse) ? 1 : 0;
        try {
            $damage = $this->getDamage($fireOrder);
        } finally {
            Dice::$perDieBonus = $previousDieBonus;
            Dice::$extraDie = $previousExtraDie;
            Dice::$perDiePenalty = $previousDiePenalty;
        }
        $rolled = $damage;
        $damage = $this->getDamageMod($damage, $shooter, $target, $pos, $gamedata);
        if ($nebulaPulse) $damage = max(0, $damage - 1);
        /* An Expert Laser Technician's power boost (OFFICERS_PLAN.md Stage 11): +1 per point the player put into this
           laser, at most half of $rolled, from one pool for the turn - added after the weapon's own reductions, as
           getDamageMod adds the flat bonuses. An Expert Plasma Scientist's +1 (+2 for a Fuser, Stage 12) - here, not
           in getBonusDamage, because six plasma weapons override getDamageMod and drop the parent's result. An Expert Religious
           Leader's +1 on every hit (Stage 14) - this method runs once per hit, which is his "per volley". An Expert Surge
           Officer's +1 on every Electromagnetic hit, +1 per cannon on a combined Surge Cannon shot (Stage 16). An Expert Ion
           Technician's +1 on an ion hit whose damage is one number, and his thrust boost's 1d10+1 a level (Stage 17). Behind the static. */
        if (TacGamedata::$officersPresent && $shooter instanceof BaseShip){
            $damage += Officers::laserBoostDamage($shooter, $this, $rolled, $target, $fireOrder);
            $damage += Officers::plasmaDamageBonus($shooter, $this);
            $damage += Officers::religiousDamageBonus($shooter, $this, $rolled);
            $damage += Officers::surgeDamageBonus($shooter, $this, $rolled);
            $damage += Officers::ionFlatBonus($shooter, $this, $rolled);
            $damage += Officers::ionBoostDamage($shooter, $this, $target, $fireOrder);
            $damage += Officers::gravitonBeamBonus($shooter, $this, $rolled); //an Expert Graviton Controller's +1 on a Raking gravitic hit (Stage 31)
        }
        $damage -= $target->getDamageMod($shooter, $pos, $gamedata->turn, $this);
		
		/* first attempt of StarTrek shield
		$impactProtectionSystem = $target->getSystemProtectingFromImpactDamage($shooter, $pos, $gamedata->turn, $this, $damage);//damage-reducing system activating at weapon impact - other than shield (eg. Star Trek shield)
		if($impactProtectionSystem){ //some system can actually affect damage at this stage
			$damage = $impactProtectionSystem->doReduceImpactDamage($gamedata, $fireOrder, $target, $shooter, $this, $damage);
		}
		*/
		
        return $damage;
    }

/*
full Advanced Armor effects (by rules) for reference:
 - !!!Weapons fired by other advanced races ignore all of these advantages. 
 - !!!effective armor cannot get lower than 0 (before applying Adaptive part, if any)
 - Plasma weapons do not ignore half the value of advanced armor.
 - Matter weapons treat advanced armor as though it were two points less than listed. 
 - Armor-damaging weapons (e.g., molecular disruptors) do not use these abilities against advanced armor.
 - Electromagnetic weapons that cause effects other than damage do not affect a ship or fighter protected by advanced armor. 
 - EM weapons that cause damage still score this damage normally, but if they are listed as ignoring armor, they ignore only half of advanced armor (rounded up).
 - Breaching pods and docking clamps cannot attach to advanced armor. 
 - Tractor beams, gravitic shifters and the like will still function normally.
 - Ballistic weapons are anticipated by advanced armor due to their slower rate of approach. The armor’s value is considered 2 points higher versus any ballistic device (missile, torpedo, energy mine, etc.).
*/
	protected function applyAdvancedArmor(?ShipSystem $system, int|float $armour): int|float{
		$returnArmour = $armour;
		//only do this if target is actually protected by advanced armor
		//and firing WEAPON age is not very advanced (<3 - less than Ancient)
		//Ancients themselves do not care!
		if( ($this->factionAge < 3) && ($system->advancedArmor)){
			if($this->ballistic){ //extra protection against ballistics
				$returnArmour += 2;
			}
			if($this->weaponClass == 'Matter'){ //slight vulnerability vs Matter
				$returnArmour += -2;
			}
			if($this->damageType == 'Flash' && ($system->hardAdvancedArmor)){
				$returnArmour = floor($returnArmour*2); 
			}
		}elseif($this->factionAge >= 3 && $system->hardAdvancedArmor){
			if($this->ballistic){ //extra protection against ballistics
				$returnArmour += 2;
			}
			if($this->weaponClass == 'Matter'){ //slight vulnerability vs Matter
				$returnArmour = floor($returnArmour/2);
			}
			if($this->damageType == 'Flash'){
				$returnArmour = floor($returnArmour*2);
			}   
//			if($this->weaponClass == 'Molecular'){
//				$returnArmour = floor($returnArmour/2);
//			}
		}else{ //NO ADVANCED ARMOR (effectively) - apply effect explicitly tied to damage type
			if($this->weaponClass == 'Matter'){ //Matter weapons ignore armor
				$returnArmour = 0;
			}
			if($this->weaponClass == 'Plasma'){ //Plasma weapons ignore (better) half of armor
				$returnArmour = floor($returnArmour/2);
			}
		}
		$returnArmour = max(0,$returnArmour);
		return $returnArmour;
	}

    protected function doDamage(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, int|float|null $damage, FireOrder $fireOrder, array|OffsetCoordinate|null $pos, ?TacGamedata $gamedata, int|bool|null $damageWasDealt, ?int $location = null): void
    {
        /*$pos ONLY relevant for FIGHTER armor if damage source position is different than one from weapon itself*/
        /*otherwise best leave null BUT fill $location!*/
        /*damageWasDealt indicates whether this hit already caused damage - important for overkill for some damage modes*/
        //if (!$system->isDestroyed()) { //else system was already destroyed, proceed to overkill
		if ($system->getRemainingHealth() > 0) { //Vree Structure systems are considered not there despite not being formally destroyed
            $damage = floor($damage);//make sure damage is a whole number, without fractions!
            $armour = $this->getSystemArmourComplete($target, $system, $gamedata, $fireOrder, $pos); //handles standard and Adaptive armor, as well as Advanced armor and weapon class modifiers
			// ...if armor-related modifications are needed, they should extend appropriate method (Complete or Base, as Adaptive should not be affected)
			// ...and doDamage should always call Complete


            //armor may be ignored for some reason... usually because of Raking mode :)
            $armourIgnored = 0;
            if (isset($fireOrder->armorIgnored[$system->id])) {
                if ($system->hardAdvancedArmor){
					$armourEffective = floor($system->armour/2);
					$armour = max(0,$armourEffective-$armourIgnored);
                }else{
                    $armourIgnored = $fireOrder->armorIgnored[$system->id];
                    $armour = $armour - $armourIgnored;
                }
            }
            $armour = max($armour, 0);

			//returned array: dmgDealt, dmgRemaining, armorPierced	
			$damage = $this->beforeDamagedSystem($target, $system, $damage, $armour, $gamedata, $fireOrder);
			$effects = $system->assignDamageReturnOverkill($target, $shooter, $this, $gamedata, $fireOrder, $damage, $armour, $pos, $damageWasDealt); //Also applies armor pierced for sustained shots  - DK 02.25
			$this->onDamagedSystem($target, $system, $effects["dmgDealt"], $effects["armorPierced"], $gamedata, $fireOrder);//weapons that do effects on hitting something
			//EM hardening (tabletop, OFFICERS_PLAN.md §9.22): -2 on the critical roll of a hardened unit's system an EM shot affects, once a turn
			if ($this->weaponClass === 'Electromagnetic') WeaponEM::hardenedCriticalRoll($target, $system, $gamedata->turn);
			$damage = $effects["dmgRemaining"];
			if ($this->damageType == 'Raking'){ //note armor already pierced so further rakes have it easier. All Sustained weapons are currently raking, so they can use standard method here - DK
				$armourIgnored = $armourIgnored + $effects["armorPierced"]; 
				$fireOrder->armorIgnored[$system->id] = $armourIgnored;
			}			
			
            $damageWasDealt = true; //actual damage was done! might be relevant for overkill allocation
        }

        if (($damage > 0) || (!$damageWasDealt)) {//overkilling!
            $overkillSystem = $this->getOverkillSystem($target, $shooter, $system, $fireOrder, $gamedata, $damageWasDealt, $location);
            if ($overkillSystem != null)
                $this->doDamage($target, $shooter, $overkillSystem, $damage, $fireOrder, $pos, $gamedata, $damageWasDealt, $location);
        }

    }

	/*weapons with special effects affecting damage done to system will redefine this - if effect should happen just before actual damage dealing*/
    protected function beforeDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float|null $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): int|float|null
    {
        return $damage;
    }

	/*weapons with special effects affecting system hit will redefine this*/
    protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void
    {
        if($system instanceof Fighter && $damage >= 2) $system->checkMissileLoss($ship, $gamedata); //Damage to fighters carrying missiles can 
        return;
    }

	/*allow limited ammo */
	public function setAmmo(int $firingMode, int $amount): void{
		if (isset($this->ammunition)){
			$this->ammunition = $amount;
		}
	}

	/* Hangar Ops: reload 1 round/turn while this weapon's flight sits docked
	 * in a hangar (driven by HangarOps::serviceDockedFlights). Gated on
	 * $reloadable (0 = never reloads). The cap is the starting ammo —
	 * $reloadable plus any EXT_AMMO enhancement the flight bought, mirroring
	 * how setEnhancementsShip tops up $ammunition at game start. The saved
	 * value EXCLUDES the EXT_AMMO bonus because setEnhancementsShip re-adds it
	 * on every load, exactly as fire() persists it. No carrier ammo cost in
	 * this first pass (matter-weapon rounds are free to replace). */
	public function whileDocked(BaseShip $flight, BaseShip $carrier, ShipSystem $hangar, TacGamedata $gamedata): void{
		if ((int)$this->reloadable <= 0) return;
		if (!isset($this->ammunition)) return;
		if ($this->isDestroyed($gamedata->turn)) return;

		$bonus = 0;
		if (isset($flight->enhancementOptions) && is_array($flight->enhancementOptions)){
			foreach ($flight->enhancementOptions as $enh){
				if (($enh[0] ?? '') === 'EXT_AMMO' && (int)($enh[2] ?? 0) > 0){
					$bonus += (int)$enh[2];
				}
			}
		}
		$max = (int)$this->reloadable + $bonus;
		if ($this->ammunition >= $max) return;

		$this->ammunition = min($max, $this->ammunition + 1);
		//Persist the base count (minus the EXT_AMMO bonus); setEnhancementsShip
		//re-adds the bonus on load — same convention fire() uses.
		Manager::updateAmmoInfo($flight->id, $this->id, $gamedata->id, $this->firingMode, $this->ammunition - $bonus, $gamedata->turn);
	}


        public function isInDistanceRange(BaseShip $shooter, BaseShip $target, FireOrder $fireOrder): bool
        {
			if(!$this->ballistic) return true; //non-ballistic weapons don't risk target moving out of range
            $distanceRange = max($this->range, $this->distanceRange); //just in case distanceRange is not filled! Then it's assumed to be the same as launch range
            if($distanceRange <=0 ) return true; //0 means unlimited range
            //a missile's range is halved in a nebula (NEBULA_PLAN.md #12) - as the client was sent it, before the officer's bonus
            if (TacGamedata::$nebulaPresent && Nebula::isMissile($this)) $distanceRange = Nebula::missileRange($distanceRange);
            $distanceRange += Officers::distanceRangeBonus($this); //OFFICERS_PLAN.md Stage 29: an Expert Ballistic Officer's +5 (never the launch range)


            $movement = $shooter->getLastTurnMovement($fireOrder->turn);
            if(mathlib::getDistanceHex($movement->position,  $target) > $distanceRange )
            {
                $fireOrder->pubnotes .= " FIRING SHOT: Target moved out of distance range.";
                return false;
            }

            return true;
        }


    /*allow changing of basic parameters for different firing modes...
        called in method fire()
    */
    public function changeFiringMode(int|string|null $newMode): void
    { //change parameters with mode change
        //to display correctly in GUI, shipSystem.js changeFiringMode function also needs to be redefined
        $this->firingMode = $newMode;
        $i = $newMode;
        if (isset($this->priorityArray[$i])) $this->priority = $this->priorityArray[$i];
        if (isset($this->priorityAFArray[$i])){
			$this->priorityAF = $this->priorityAFArray[$i];
		}else{ //this means appropriate AF priority array entry is not set yet - THI IS ALL RIGHT and should not be addressed here, it will be filled in time!
		}

		/*not used any more!
        if (isset($this->animationArray[$i])) $this->animation = $this->animationArray[$i];
        if (isset($this->animationImgArray[$i])) $this->animationImg = $this->animationImgArray[$i];
        if (isset($this->animationImgSpriteArray[$i])) $this->animationImgSprite = $this->animationImgSpriteArray[$i];
        if (isset($this->animationColor2Array[$i])) $this->animationColor2 = $this->animationColor2Array[$i];
        if (isset($this->animationWidthArray[$i])) $this->animationWidth = $this->animationWidthArray[$i];
        if (isset($this->animationExplosionTypeArray[$i])) $this->animationExplosionType = $this->animationExplosionTypeArray[$i];
        if (isset($this->explosionColorArray[$i])) $this->explosionColor = $this->explosionColorArray[$i];
        if (isset($this->trailLengthArray[$i])) $this->trailLength = $this->trailLengthArray[$i];
        if (isset($this->trailColorArray[$i])) $this->trailColor = $this->trailColorArray[$i];
        if (isset($this->projectilespeedArray[$i])) $this->projectilespeed = $this->projectilespeedArray[$i];
		*/

        if (isset($this->animationColorArray[$i])) $this->animationColor = $this->animationColorArray[$i];
        if (isset($this->animationExplosionScaleArray[$i])) $this->animationExplosionScale = $this->animationExplosionScaleArray[$i];

        if (isset($this->rangePenaltyArray[$i])) $this->rangePenalty = $this->rangePenaltyArray[$i];
        if (isset($this->rangeDamagePenaltyArray[$i])) $this->rangeDamagePenalty = $this->rangeDamagePenaltyArray[$i];
        if (isset($this->rangeArray[$i])) $this->range = $this->rangeArray[$i];
        if (isset($this->distanceRangeArray[$i])) $this->distanceRange = $this->distanceRangeArray[$i];
        if (isset($this->fireControlArray[$i])) $this->fireControl = $this->fireControlArray[$i];
        if (isset($this->loadingtimeArray[$i])) $this->loadingtime = $this->loadingtimeArray[$i];
        if (isset($this->turnsloadedArray[$i])) $this->turnsloaded = $this->turnsloadedArray[$i];
        if (isset($this->extraoverloadshotsArray[$i])) $this->extraoverloadshots = $this->extraoverloadshotsArray[$i];
        if (isset($this->uninterceptableArray[$i])) $this->uninterceptable = $this->uninterceptableArray[$i];
        if (isset($this->doNotInterceptArray[$i])) $this->uninterceptable = $this->doNotInterceptArray[$i];
        if (isset($this->shotsArray[$i])) $this->shots = $this->shotsArray[$i];
        if (isset($this->defaultShotsArray[$i])) $this->defaultShots = $this->defaultShotsArray[$i];
        if (isset($this->maxpulsesArray[$i])) $this->maxpulses = $this->maxpulsesArray[$i];
        if (isset($this->groupingArray[$i])) $this->grouping = $this->groupingArray[$i];
        if (isset($this->gunsArray[$i])) $this->guns = $this->gunsArray[$i];

        if (isset($this->damageTypeArray[$i])) $this->damageType = $this->damageTypeArray[$i];
        if (isset($this->weaponClassArray[$i])) $this->weaponClass = $this->weaponClassArray[$i];
        if (isset($this->minDamageArray[$i])) $this->minDamage = $this->minDamageArray[$i];
        if (isset($this->maxDamageArray[$i])) $this->maxDamage = $this->maxDamageArray[$i];
        if (isset($this->dpArray[$i])) $this->dp = $this->dpArray[$i];

        if (isset($this->noOverkillArray[$i])) $this->noOverkill = $this->noOverkillArray[$i];
				
        if (isset($this->rakingArray[$i])) $this->raking = $this->rakingArray[$i];
        
        if (isset($this->hextargetArray[$i])) $this->hextarget = $this->hextargetArray[$i];

		//ONLY when the arc arrays are keyed by mode. On a split-arc mount they are the list of arcs
		//the weapon has all at once and index 1 is its second arc, not "the arc in mode 1" - see the
		//invariant on $startArcArray. Such a mount keeps the constructor's arcs as its live pair.
		if (!$this->splitArcs) {
			if (isset($this->startArcArray[$i])) $this->startArc = $this->startArcArray[$i];
			if (isset($this->endArcArray[$i])) $this->endArc = $this->endArcArray[$i];
		}

		if (isset($this->ignoreAllEWArray[$i])) $this->ignoreAllEW = $this->ignoreAllEWArray[$i];
		if (isset($this->ignoreJinkingArray[$i])) $this->ignoreJinking = $this->ignoreJinkingArray[$i];

		if (isset($this->hidetargetArray[$i])) $this->hidetarget = $this->hidetargetArray[$i];  // GTS
		if (isset($this->noLockPenaltyArray[$i])) $this->noLockPenalty = $this->noLockPenaltyArray[$i];  // DK
				
		if (isset($this->calledShotModArray[$i])) $this->calledShotMod = $this->calledShotModArray[$i];  // DK		
		if (isset($this->specialRangeCalculationArray[$i])) $this->specialRangeCalculation = $this->specialRangeCalculationArray[$i];  // DK
		if (isset($this->specialHitChanceCalculationArray[$i])) $this->specialHitChanceCalculation = $this->specialHitChanceCalculationArray[$i];  // DK
			
		if (isset($this->interceptArray[$i])) $this->intercept = $this->interceptArray[$i];  // DK		
		if (isset($this->ballisticInterceptArray[$i])) $this->ballisticIntercept = $this->ballisticInterceptArray[$i];  // DK
        
		if (isset($this->canSplitShotsArray[$i])) $this->canSplitShots = $this->canSplitShotsArray[$i];  // DK
		if (isset($this->autoFireOnlyArray[$i])) $this->autoFireOnly = $this->autoFireOnlyArray[$i];  // DK  
		if (isset($this->canTargetAlliesArray[$i])) $this->canTargetAllies = $this->canTargetAlliesArray[$i];  // DK

		//Turret jam (ReducedArcs critical) - applied LAST, after every per-mode arc assignment above,
		//so neither a startArcArray entry nor a mid-game firing-mode switch can restore the full arc.
		if ($this->arcRestricted){
			$this->startArc = $this->reducedArcStart;
			$this->endArc = $this->reducedArcEnd;
		}
		//Ramming Prow - the same reason, for the whole game (fitRamProw)
		if ($this->ramProw){
			$this->startArc = self::RAM_PROW_ARC_START;
			$this->endArc = self::RAM_PROW_ARC_END;
		}

    }//endof function changeFiringMode


	public function switchModeForIntercept(): void
	{
		return;
	}

	public function notActuallyHexTargeted(?FireOrder $fireOrder): void
	{
		return;
	}

    //Called from core firing routines to check if any armour should be bypassed by a sustained shot.
    public function getsustainedSystemsHit(): ?array
    {
        return null;    
    }     

    public function hasSustainedCooldown(): bool
    {
        return true;    
    }         

    public function isLoSBlocked(?OffsetCoordinate $shooterPos, ?OffsetCoordinate $targetPos, ?TacGamedata $gamedata): bool {
        //$blockedLosHex = $gamedata->getBlockedHexes();
		$blockedLosHex = $gamedata->blockedHexes; //Just do this once outside loop	        

        $noLoS = false;
        if (!empty($blockedLosHex)) {            
            $noLoS = Mathlib::isLoSBlocked($shooterPos, $targetPos, $blockedLosHex);
        }
        
        return $noLoS;
    }

} //end of class Weapon




class checkForSelfInterceptFire
{
    //Per-request record of which (ship, weapon) actually fired defensively via a
    //selfIntercept nomination, keyed by the turn it happened on.
    //
    //IMPORTANT: the turn MUST be stored in each entry and matched on it. This
    //record is read during loading calculation (calculateLoadingFromLastTurn,
    //via firedOnTurn) which runs in the SAME request as automateIntercept - but
    //AFTER Manager::changeTurn has already advanced TacGamedata::$currentTurn to
    //the next turn. An older version reset the whole record whenever the queried
    //turn != TacGamedata::$currentTurn; that wiped the firing record the instant
    //the turn rolled over, so a multi-turn-recharge interceptor (e.g. MLPA) that
    //fired via selfIntercept was never seen as having fired and skipped cooldown.
    //Keying entries by their own turn keeps the record valid across the in-request
    //turn change (and across the multi-turn advanceGameState loop).
    private static $fired = array();

    public static function setFired(?int $shipid, ?int $weaponid, int|float|null $turn): void
    {
        checkForSelfInterceptFire::$fired[] = array('shipid' => $shipid, 'weaponid' => $weaponid, 'turn' => $turn);
    }

    public static function checkFired(?int $shipid, ?int $weaponid, int|float|null $turn): bool
    {
        foreach (checkForSelfInterceptFire::$fired as $weapon) {
            if ($weapon['shipid'] == $shipid && $weapon['weaponid'] == $weaponid && $weapon['turn'] == $turn) {
                return true;
            }
        }
        return false;
    }
} //endof class checkForSelfInterceptFire



 



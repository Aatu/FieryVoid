<?php declare(strict_types=1);

class Critical{
    public ?int $id = null;
    public ?int $shipid = null;
    public ?int $systemid = null;
    public ?string $phpclass = null;
    public ?int $turn = null;
    public $param;
    public bool $updated = false;
    public int|float $outputMod = 0;
    public int $outputModPercentage = 0; //if output is percentage-based rather than absolute
    public ?string $description = "";
    public bool $oneturn = false; //technically superseded by $turnend, but there are many exiting references to $oneturn - I'm leaving it fully functional rather than overhaul   
    public bool $inEffect = true;
    public bool $newCrit = false; //true forces database insert even out of current turn! (obsolete ATM, code checks presence of ID instead!
	//criticals remake
	public bool $forceModify = false; //true forces modification of critical already existing in the database
	public int|float|null $turnend = 0; //last turn when critical is in efect; 0 = indefinitely
	public int $repairCost = 1; //how many self repair points are needed to repair it;
	//official: all crits cost 1, except C&C cost 4; FV: except C&C and nastier Reactor crits, cost 2; no partial repairs!
	public int|float $repairPriority = 4;//0-9; lower = lower priority, 0 means it's irrepairable
    public bool $forInfo = false; // For crits that actually don't directly affect weapon, but inform player of other statuses
		
    public function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0, bool $forInfo = false, ?int $param = null){
        $this->id = (int)$id;
        $this->shipid = (int)$shipid;
        $this->systemid = (int)$systemid;
        $this->phpclass = $phpclass;
        $this->turn = (int)$turn;
        $this->turnend = (int)$turnend;
        $this->forInfo = (bool)$forInfo; // Always store as a boolean        
        $this->setParam($param);
		if($this->oneturn) $this->turnend = $this->turn + 1; //set appropriate ending for "one turn" criticals, even if not called to explicitly		
    }
        
        
    protected function setParam(?int $param): void{
        $this->param = $param;
    }

    public function getDescription(): ?string{
        return $this->description;
    }
}
	
class DisengagedFighter extends Critical{
    public ?string $description = "DISENGAGED";
	public int|float $repairPriority = 0;//disengaged fighter will remain disengaged
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}

/* Hangar Ops Stage 9.1: applied to Fighter subsystems that left a flight
 * by entering a hangar (partial-dock, or partial-launch split where the
 * remaining fighters stayed behind). Mirrors DisengagedFighter's lifetime
 * (turnend=0 → permanent until relaunch) but renders as cyan "DOCKED"
 * instead of green "DISENGAGED" in the flight window, and lets the replay
 * audit trail distinguish docking from combat-disengagement.
 */
class DockedFighter extends Critical{
    public ?string $description = "DOCKED";
	public int|float $repairPriority = 0;//docked fighter will remain docked
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}

/* Hangar Ops Stage 21.7: applied to the fighters that LEFT a docked flight via a
 * partial LAUNCH — they spawned as their own "<name> - Split" flight row (which
 * carries their value), so they are gone from THIS docked-remnant flight. Behaves
 * like DisengagedFighter/DockedFighter for every gameplay purpose (isDestroyed folds
 * it in → permanent until relaunch, off target lists, etc.), but is a DISTINCT class
 * for two reasons: (1) DisengagedFighter must stay reserved for its true meaning — a
 * fighter that took too much damage and DROPPED OUT of the game, permanently losing
 * its combat value; (2) the fleet list re-bases a flight's value past craft that left
 * to their OWN row (Docked + this), but keeps dropped-out/destroyed craft in the paid
 * roster (full base, 0 current value). Before this, partial-launch reused
 * DisengagedFighter, so the docked remnant double-counted the launched craft as
 * "lost" while the Split row also showed them — 306/612 instead of 402/402 (game 4151). */
class SplitLaunchedFighter extends Critical{
    public ?string $description = "LAUNCHED";
	public int|float $repairPriority = 0;//launched fighter is gone from this flight until relaunch
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}

//Stage S (S-d): an integrated (Shadow) fighter whose carrier-structure tether box was
//destroyed in combat. It is SEVERED — keeps fighting but can never land/reabsorb (the
//carrier has no box to receive it into). Permanent (repairPriority 0, no turnend).
//Set by HangarOps::applyCutOffCrit; read by isCutOffIntegratedFlight (landing gate +
//per-turn coupling). Marker only — no stat effect; carries a "CUT OFF" tooltip.
class ShadowFighterCutOff extends Critical{
    public ?string $description = "CUT OFF";
	public int|float $repairPriority = 0;//severed permanently — never repaired
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}

/*Kirishiac Orbital regeneration marker: created when an orbital docks with damage to repair
(turn = first docked turn, turnend = fifth). Pure status display - the actual restoration is
driven by the turnsDocked note in KirishiacOrbital::criticalPhaseEffects. Cancelled (turnend
pulled in) if the orbital redeploys early or its structure block is destroyed, so a dead
orbital can never regenerate post-mortem.*/
class OrbitalRepairing extends Critical{
    public ?string $description = "Regenerating";
	public int|float $repairPriority = 0;//not a real crit - SelfRepair must never clear it; expires on its own
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float $turn, int|float $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, true); //forInfo: status marker only, no effect on the system's function
    }
}
	
	

class OutputHalved extends Critical{
    public ?string $description = "Output halved";
    public int $outputModPercentage = -50; //output modified by -50%
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}

class OutputHalvedOneTurn extends Critical{
    public ?string $description = "Output halved";
    public int $outputModPercentage = -50; //output modified by -50%
    public bool $oneturn = true;    
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}
	
class OutputReduced extends Critical{
    public ?string $description = "Output reduced";
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
    function setParam(?int $param): void{
        parent::setParam($param);
    }
}

class OutputReducedOneTurn extends Critical{
    public ?string $description = "Output reduced";
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
        //$this->description = $this->description." ".($turn+1).".";
		if($turnend == 0) $turnend = $turn + 1;
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}

class OutputReduced1 extends Critical{
    public ?string $description = null;
    public int|float $outputMod = -1;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend = 0){
        $this->description = "Output altered by ".$this->outputMod;
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}
	
	
class OutputReduced2 extends OutputReduced1{
    public int|float $outputMod = -2;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class OutputReduced3 extends OutputReduced1{
    public int|float $outputMod = -3;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class OutputReduced4 extends OutputReduced1{
    public int|float $outputMod = -4;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class OutputReduced6 extends OutputReduced1{
    public int|float $outputMod = -6;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }

}
class OutputReduced8 extends OutputReduced1{
    public int|float $outputMod = -8;
	public int $repairCost = 2;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class OutputReduced10 extends OutputReduced1{
    public int|float $outputMod = -10;
	public int $repairCost = 2;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class PartialBurnout extends Critical{
    public ?string $description = "Efficiency halved";
    public int|float $outputMod = -0.5;
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class SevereBurnout extends Critical{
    public ?string $description = "System non-functional";
    public int|float $outputMod = -1;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class DamageReductionRemoved extends Critical{
    public ?string $description = "Damage reduction disabled";
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

//Phased Gravitic Torpedo phasing vs shields. ONE crit per torpedo; the amount reduced is carried in
//$param (not one crit per point). Consumers must SUM $param across these crits, not count them.
//On an EM Shield it reduces the shield's damage reduction. On a Thought Shield this SAME crit reduces
//BOTH the base absorption pool (baseRating/capacity) AND any EM-Shield reinforcement it gained from
//Shield Reinforcement - a single crit type so it doesn't bloat the Mindrider Self Repair menu.
class DamageReductionReduced extends Critical{
    public ?string $description = "Damage reduction reduced";
	public int|float $repairPriority = 0; //0-9; lower = lower priority, 0 means it's irrepairable    
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0, bool $forInfo = false, ?int $param = null){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, $forInfo, $param);
    }
    public function getDescription(): string{
        return "Damage reduction reduced by " . (int)$this->param;
    }
}

class ForcedOfflineOneTurn extends Critical{
    public ?string $description = "Forced offline";
    public bool $oneturn = true;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class ForcedOfflineForTurns extends Critical{
    public ?string $description = "";
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend){
        $this->description = "Forced offline.";
		parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class FirstThrustIgnored extends Critical{
    public ?string $description = "First channeled thrust lost";
    public int|float $outputMod = -1;
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}

class FirstThrustIgnoredOneTurn extends Critical{
    public ?string $description = "First channeled thrust lost";
    public int|float $outputMod = -1;    
    public bool $oneturn = true;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}

class HalfEfficiency extends Critical{
    public ?string $description = "Double thrust required";
    public int|float $outputMod = 0;
    public int $priority = 3; //nastiest of Thruster crits, so should be removed first!
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class OSATThrusterCrit extends Critical{
    public ?string $description = "Can only turn once per turn";
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class AmmoExplosion extends Critical{
    public ?string $description = "Stored ammunition exploded";
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class CommunicationsDisruptedOneTurn extends Critical{
    public ?string $description = "Comms disrupted. -5 Initiative";
    public bool $oneturn = true;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class CommunicationsDisrupted extends Critical{
    public ?string $description = "Comms disrupted. -5 Initiative";
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class PenaltyToHitOneTurn extends Critical{
    public ?string $description = "-1 penalty to hit for all weapons";
    public bool $oneturn = true;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class PenaltyToHit extends Critical{
    public ?string $description = "-1 penalty to hit for all weapons";
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int|float $turn, int|float $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class RestrictedEWOneTurn extends Critical{
    public ?string $description = "-2 EW. Only up to half EW offensively";
    public bool $oneturn = true;
//	public $priority = 1; //probably the nastiest C&C crit, to be fixed at first priority
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class RestrictedEW extends Critical{
    public ?string $description = "-2 EW. Only up to half EW offensively";
	public int $priority = 1; //probably the nastiest C&C crit, to be fixed at first priority
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class ReducedIniativeOneTurn extends Critical{
    public ?string $description = "-10 Initiative";
    public bool $oneturn = true;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class ReducedIniative extends Critical{
    public ?string $description = "-10 Initiative";
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

/* HK Jamming: applied to a remote-controlled fighter flight (Orieni Hunter-Killer)
 * whose command link was severed by ELINT Jamming (disruption roll 19+). The flight
 * is "Uncontrolled" for ONE turn: the player loses control and (Strategy B) it drifts
 * straight-line at a -3 initiative penalty. Placed on the flight's sample fighter
 * (systems[1]) during the crit phase, in effect the FOLLOWING turn (oneturn semantics,
 * matching the ReducedIniativeOneTurn that accompanies it). The -3 ini for the
 * uncontrolled turn is carried by this crit's outputMod-independent read in
 * BaseShip::getCommonIniModifiers. */
class Uncontrolled extends Critical{
    public ?string $description = "Uncontrolled!";
    public bool $oneturn = true;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class ShipDisabledOneTurn extends Critical{
    public ?string $description = "Ship disabled for 1 turn";
    public bool $oneturn = true;
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class ShipDisabled extends Critical{
    public ?string $description = "Ship disabled";
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
    parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}
//Reduces $rangePenalty
class ReducedRange extends Critical{
    public ?string $description = "Range penalty increased";
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class ReducedDamage extends Critical{
    public ?string $description = "Damage reduced";
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

//Twin Array special crit (roll 20+): one of the two guns is destroyed (-1 gun).
//Applied in TwinArray::effectCriticals (reduces $guns); two of these destroys the
//whole weapon (handled in TwinArray::criticalPhaseEffects). Permanent - can't repair.
class GunLost extends Critical{
    public ?string $description = "Gun Lost";
	public int|float $repairPriority = 0;//Can't repair.
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int|float $turn, int|float $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

//Reduce number of dice available to the Hyperplasma Cutter  GTS_Triad
class DiceLost extends Critical{
    public ?string $description = "Dice Lost";
    public int|float $repairPriority = 5; //Can be repaired - each lost d10 is a separate repairable critical
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}        

/*Turret jam: the mount is locked to a restricted firing arc (Vree saucer turrets jam to the
forward 330..30). Scored by a SEPARATE d20 whenever an arc-restrictable mount is damaged - it is
NOT an entry on the weapon critical chart, so it can land alongside a normal crit from the same
hit. The restricted arc itself is a property of the MOUNT, declared per weapon instance with
Weapon::setArcRestriction, and applied in Weapon::effectCriticals/changeFiringMode; this crit is
purely the "jammed" marker. A turret is one physical mount, so Weapon::testArcRestriction stamps
the crit on every weapon sharing the linkedFiringGroup, not only the one that was hit.*/
class ReducedArcs extends Critical{
    public ?string $description = "Turret jammed - firing arc restricted";
	public int|float $repairPriority = 6;//worth clearing ahead of an average system, behind the really important ones
    function __construct(int $id, ?int $shipid, int $systemid, string $phpclass, int|float|null $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

//Antimatter has special ReducedRange critical
class ReducedRangeAntimatter extends Critical{
    public ?string $description = "Range penalty increased";//increase range by 3
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

//Reduces $range
class ReducedRangeValue extends Critical{
    public ?string $description = "Offensive mode range reduced";//decrease range by 2
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
} 

//Antimatter has special ReducedDamage critical
class ReducedDamageAntimatter extends Critical{
    public ?string $description = "Damage reduced"; //reduce X by 2 (not below 0)
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class ArmorReduced extends Critical{
    public ?string $description = "Armor reduced";
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}


class FieldFluctuations extends Critical{ /*reduced power output for MagGrav Reactor*/
    public ?string $description = "Field Fluctuations (-10% Power)";
    public int $outputModPercentage = -10; //output modified by -10%
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}


class GravThrusterCritIgnored extends Critical{ /*Gravitic Thruster - first critical is ignored*/
    public ?string $description = "Critical damage negated";
	public int $priority = 6; //in itself does nothing, last priority to fix
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}


class swtargetheld extends Critical{ /*next turn target is being held by tractor beam!*/
    public ?string $description = "Held by tractor beam! Reduced Initiative (-20/hit) and remaining thrust (-1/hit)";
    public bool $oneturn = true;		
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}



class tmpsensordown extends Critical{ /*next turn target Sensors/OB are down by 1, to a minimum of 0 - place on C&C or FIRST FIGHTER! (may be destroyed)!*/
    public ?string $description = "-1 Sensors / -5 OB";
    public bool $oneturn = true;		
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class tmpinidown extends Critical{ /*next turn target Initiative is down by 1, to a minimum of 0 - place on C&C or FIRST FIGHTER! (may be destroyed)!*/
    public ?string $description = "-5 Initiative"; //-1 in d20 system
    public bool $oneturn = true;		
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int $turnend =0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}


class tmppowerdown extends Critical{ /*next turn target Power is down by 1 - place on C&C (may be destroyed)!*/
    public ?string $description = "-1 Power"; 
    public bool $oneturn = true;		
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}


class tmphitreduction extends Critical{ /*immediate reduction in target's chance to hit for all fire*/
    public ?string $description = "Chaff Missile Hit! -15% chance to hit to all fire, except ballistics";
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}



class TendrilDestroyed extends Critical{
    public ?string $description = "Tendril destroyed";
	public int|float $repairPriority = 0; //cannot be fixed
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class TendrilCapacityReduced extends Critical{
    public ?string $description = "Capacity of all tendrils reduced by 2";
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class ShadowPilotPain extends Critical{
    public ?string $description = "Pilot feels pain"; //-1 penalty on weapons fire, has a -1 penalty to initiative and loses 1 point of free thrust
	public int|float $repairPriority = 0; //cannot be fixed
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}


class ChargeHalve extends Critical{ //charge halved - instant effect, to be received in appropriate crit-phase method; no lasting effect
    public ?string $description = "Stored power is halved";
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
		$turnend=$turn;//ALWAYS - immediate end of effect! 
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class ChargeEmpty extends Critical{ //charge emptied - instant effect, to be received in appropriate crit-phase method; no lasting effect
    public ?string $description = "Stored power is lost";
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
		$turnend=$turn;//ALWAYS - immediate end of effect! 
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

//for Reactor - it will check for explosion every turn (including turn the critical was added, as officially this is done at start of turn; in FV there is no option to voluntarily shut down the Reactor to prevent that)
//-10 Power that comes with the crit officially will be applied as a separate critical
class ContainmentBreach extends Critical{
     public ?string $description = "Containment Breach";
	public int $repairCost = 2;
	public int|float $repairPriority = 9; //it's REALLY important to prevent reactor explosion :)
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class SensorLoss extends Critical{
	//Used by the Cylon Hybrid
    public ?string $description = "Sensor loss: -3 EW";
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class LimpetBore extends Critical{
	//Used by the Limpet Bore Torpedo
    public ?string $description = "Limpet Bore attached to system"; 
	public int|float $repairPriority = 0;//Can't repair.'       
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float $turn, int $turnend = 0){
		if($turnend == 0) $turnend = $turn + 4;    	
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, true );
    }
} 

class LimpetBoreTravelling extends Critical{
	//Used by the Limpet Bore Torpedo to mark when travelling to target system
    public ?string $description = "A Limpet Bore is travelling to attack this system"; 
	public int|float $repairPriority = 0;//Can't repair.'       
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){  	
            parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, true );
    }
} 

class MayOverheat extends Critical { 
    public ?string $description = "May overheat";
    public int|float $repairPriority = 0; // Can't repair.
    public function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend = 0) {
        // Always pass $forInfo as true for this crit
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, true);
    }
}

/* Walkers of Sigma-957 (WALKERS_OF_SIGMA_PLAN.md 3.4) - the marker a Chromatic Pulse Driver
   scan leaves on the RACE it analysed. Purely a label: the actual reduction lives in
   CpdScanRegistry and is applied to the aggregated defensive bucket, never to this system.
   ⚠⚠ NEVER PERSISTED. CpdScanRegistry::applyScanMarkers() rebuilds these from the registry
   on every payload-building load and leaves $updated / $newCrit false, so
   TacGamedata::getUpdatedCriticals() cannot pick them up and nothing reaches tac_critical.
   The source of truth stays the CPDSCAN IndividualNotes. forInfo = true also keeps it out of
   pre-battle damage (PreBattleDamage::isValidCriticalType refuses forInfo classes) and out of
   Save Fleet (battleDamage.summariseCriticals refuses them client-side for the same reason).
   The instance overwrites $description with the magnitude - see applyScanMarkers(). */
class ScannedByWalkers extends Critical{
    public ?string $description = "Scanned by Walkers";
    public int|float $repairPriority = 0; //not a real crit - nothing can repair being understood
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, true); //forInfo: display only
    }
}

/* ===================================================================================
   WALKERS OF SIGMA-957 - Energy Draining Field criticals (WALKERS_OF_SIGMA_PLAN.md 3.5).

   Both escalate on the hasCritical() COUNT rather than on a param, so there is no per-crit
   bookkeeping: the field asks "how many of these do I carry" and shrinks accordingly.
   ⚠️ They are ORDINARY, PERSISTED criticals (not forInfo, not oneturn) - a damaged projector
   stays damaged until repaired, which is what makes the count meaningful. Contrast
   ScannedByWalkers above, which is rebuilt from scratch every load and never saved.
   =================================================================================== */

/* One step of radius off a fixed-radius Energy Draining Field. Floors at radius 1 -
   EnergyDrainingField::getEdfRadius() owns that clamp, not this class. */
class EdfRadiusReduced extends Critical{
    public ?string $description = "Field radius reduced by 1";
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}

/* A Variable EDF loses its boost bonus first; every further hit is a radius step, floor 0.
   Same class for both stages - the field reads the count and spends the first one on the
   boost. See EnergyDrainingField::getEdfRadius(). */
class EdfBoostLost extends Critical{
    public ?string $description = "Field cannot be boosted";
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}

/* WALKERS OF SIGMA-957 - Energy Draining Net critical (WALKERS_OF_SIGMA_PLAN.md 3.7, Stage 7).
   "On a result of 20+, the power required to operate the EDN doubles. On successive rolls the
   power requirement triples, then 4x power, then 5x, and so on."

   The third member of the family above: ORDINARY and PERSISTED (not forInfo, not oneturn),
   escalating on the hasCritical() COUNT rather than on a param, so there is no per-crit
   bookkeeping and repairing one steps the multiplier back down by itself.
   ⚠️ The description cannot name the multiplier - one crit does not know how many siblings it
   has. EnergyDrainingNet::setSystemDataWindow publishes the actual figure as its own tooltip
   key, which is where a player reads it. */
class EdnPowerDoubled extends Critical{
    public ?string $description = "Power requirement increased";
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}

/* ===================================================================================
   WALKERS OF SIGMA-957 - Energy Draining Field EXPOSURE criticals
   (WALKERS_OF_SIGMA_PLAN.md 2.2, Stage 4b). Applied by EdfExposure::resolve().

   ⭐ ALL SIX ARE `oneturn`, AND THAT IS THE MECHANISM, NOT A DETAIL. hasCritical() and
   sumCriticalParam() report a oneturn critical ONLY when `crit->turn + 1 == the turn being
   asked about`, so a drain rolled in the Critical Hit step of turn N is invisible on turn N
   and lands on turn N+1 - which is exactly the rules' "starting next turn". It also expires
   by itself: nothing has to clean these up.

   ⚠️ FOUR OF THEM CARRY THEIR MAGNITUDE IN `param` and must be read with
   sumCriticalParam(), never hasCritical(). One crit is a whole Nd10 roll, not one point -
   the same convention DamageReductionReduced uses. Counting them instead of summing them
   silently reads every drain as 1.

   ⚠️ DO NOT give any of these an `$outputMod`. ShipSystem::effectCriticals() sums outputMod
   across EVERY critical with NO turn filter (it is built for permanent OutputReduced* crits
   and is called once from onConstructed), so a one-turn crit with an outputMod would apply
   from the turn it was rolled and then forever. The Engine and Reactor read their drain
   through sumCriticalParam() in getOutput() instead, which IS turn-filtered.
   =================================================================================== */

/* Thrust drain. Lands on the victim's Engine (ships) or on the flight's sample fighter
   (flights, which have no Engine - FighterFlight reduces its published freethrust instead).
   Read by Engine::getOutput(). Thrusters are untouched, per plan decision D1. */
class EdfThrustDrain extends Critical{
    public ?string $description = "Engine output drained";
    public bool $oneturn = true;
    public int|float $repairPriority = 0; //nothing to repair - it lapses on its own
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0, bool $forInfo = false, ?int $param = null){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, $forInfo, $param);
        if ($param !== null) $this->description = "Engine output drained by " . (int)$param;
    }
}

/* Energy drain. Lands on the victim's Reactor. Read by Reactor::getOutput(). */
class EdfPowerDrain extends Critical{
    public ?string $description = "Reactor output drained";
    public bool $oneturn = true;
    public int|float $repairPriority = 0;
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0, bool $forInfo = false, ?int $param = null){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, $forInfo, $param);
        if ($param !== null) $this->description = "Reactor output drained by " . (int)$param;
    }
}

/* Initiative drain. Lands on the victim's CnC (flight: sample fighter, which is where
   getCommonIniModifiers already reads a flight's initiative crits).
   ⚠️ The param is in TABLETOP points. FV initiative is d100, so the reader multiplies by 5 -
   plan trap 5. The rules' -20 cap is therefore -100 there, and the reader owns the clamp. */
class EdfIniDrain extends Critical{
    public ?string $description = "Initiative drained";
    public bool $oneturn = true;
    public int|float $repairPriority = 0;
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0, bool $forInfo = false, ?int $param = null){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, $forInfo, $param);
        if ($param !== null) $this->description = "Initiative reduced by " . ((int)$param * 5);
    }
}

/* Total-EW drain. Lands on the victim's SCANNER (user, 2026-09-04 - it used to ride the CnC),
   which is what lets the client see it: Scanner::getOutput() subtracts it and
   Scanner::stripForJson() publishes it as edfDrain, exactly as Engine and Reactor do for their
   own drains. EW::getScannerOutput() picks it up for free by summing those outputs. */
class EdfEwDrain extends Critical{
    public ?string $description = "EW capacity drained";
    public bool $oneturn = true;
    public int|float $repairPriority = 0;
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0, bool $forInfo = false, ?int $param = null){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, $forInfo, $param);
        if ($param !== null) $this->description = "EW capacity drained by " . (int)$param;
    }
}

/* "The flight will not be able to shoot the next turn." Lands on the flight's sample fighter.
   Read by Firing::withdrawGroundedFighterFireOrders(), on the ADVANCE path - ⚠️ NOT on the
   POST path, where a reconstructed ship carries no criticals at all
   (arch_post_side_ship_reconstruction) and any check would silently never fire.
   The description says no WHEN (user, 2026-11-16): ShipSystem::setSystemDataWindow already
   appends " this turn." / " next turn." to a oneturn crit's text, and a "... this turn" of its
   own read "cannot fire this turn this turn." on the system card and the fighter hover. */
class EdfFighterGrounded extends Critical{
    public ?string $description = "Disrupted by an Energy Draining Field - cannot fire";
    public bool $oneturn = true;
    public int|float $repairPriority = 0;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int $turn, int $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}

/* The escalation counter, and the once-per-turn idempotency marker.
   `param` is the number of CONSECUTIVE turns this unit has now been in a field: turn N+1 reads
   turn N's marker and adds one, or starts at 1 if there is none. That is the whole escalation
   mechanism - no new storage, no per-unit table.
   ⚠️ forInfo, so it never reaches pre-battle damage or Save Fleet, but it IS persisted (unlike
   ScannedByWalkers) because the count has to survive to next turn. */
class EdfExposed extends Critical{
    public ?string $description = "Caught in an Energy Draining Field";
    public bool $oneturn = true;
    public int|float $repairPriority = 0;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int $turn, int $turnend = 0, bool $forInfo = true, ?int $param = null){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, true, $param);
        if ($param !== null && (int)$param > 1){
            $this->description = "Caught in an Energy Draining Field (" . (int)$param . " turns running)";
        }
    }
}

/* ===================================================================================
   ELECTROMAGNETIC STORM criticals (EM_STORM_PLAN.md). Applied by EMStorm::resolve().

   The EDF exposure family's shape exactly (read its header above): ALL FOUR ARE `oneturn`,
   so a crit stamped turn N is reported by hasCritical()/sumCriticalParam() on turn N+1 only -
   "these effects are temporary and end at the conclusion of the current turn" - and each
   CARRIES ITS AMOUNT IN `param` (one crit = one whole roll; sum it, never count it).

   ⚠️ Separate classes, not the EDF's: EdfExposure::accumulate() reads last turn's crit of the
   same class as its running total, so a storm drain filed as an EDF one would inflate the
   field's escalation.
   ⚠️ No $outputMod on any of them (effectCriticals sums outputMod with no turn filter). Their
   readers sit behind TacGamedata::$emStormPresent.
   =================================================================================== */

/* Sensors. Lands on the ship's Scanner; Scanner::getOutput() subtracts it and publishes it in
   edfDrain, which the client already subtracts. Not rolled in a nebula (no EW there anyway). */
class EMStormSensors extends Critical{
    public ?string $description = "EM storm: sensors reduced";
    public bool $oneturn = true;
    public int|float $repairPriority = 0; //nothing to repair - it lapses on its own
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0, bool $forInfo = false, ?int $param = null){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, $forInfo, $param);
        if ($param !== null) $this->description = "EM storm: sensors -" . (int)$param;
    }
}

/* Power. Lands on the Reactor; Reactor::getOutput() subtracts it and publishes it in edfDrain. */
class EMStormPower extends Critical{
    public ?string $description = "EM storm: power reduced";
    public bool $oneturn = true;
    public int|float $repairPriority = 0;
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0, bool $forInfo = false, ?int $param = null){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, $forInfo, $param);
        if ($param !== null) $this->description = "EM storm: power -" . (int)$param;
    }
}

/* Initiative. Lands on the CnC (a flight's: its sample fighter, where getCommonIniModifiers reads
   a flight's initiative crits). ⚠️ param is in TABLETOP points - the reader multiplies by 5.
   Every unit the storm touches gets one (2d6, or 2d6-1, is never 0), so it doubles as the sweep's
   "already resolved for this turn" marker - EMStorm::alreadyResolved. */
class EMStormInitiative extends Critical{
    public ?string $description = "EM storm: initiative reduced";
    public bool $oneturn = true;
    public int|float $repairPriority = 0;
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0, bool $forInfo = false, ?int $param = null){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, $forInfo, $param);
        if ($param !== null) $this->description = "EM storm: initiative -" . ((int)$param * 5);
    }
}

/* A fighter's or shuttle's offensive bonus. Lands on the flight's sample fighter; already capped
   at half the (nebula-halved) bonus when rolled. ⚠️ MIRROR PAIR: Weapon::calculateHitBase and
   weaponManager.computeOEW both take it off. */
class EMStormOffensive extends Critical{
    public ?string $description = "EM storm: offensive bonus reduced";
    public bool $oneturn = true;
    public int|float $repairPriority = 0;
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int|float $turn, int|float $turnend = 0, bool $forInfo = false, ?int $param = null){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, $forInfo, $param);
        if ($param !== null) $this->description = "EM storm: offensive bonus -" . ((int)$param * 5); //x5, as FV shows a bonus
    }
}

class Sabotage extends Critical{
	//Used by Breaching Pods to mark when Marines are trying to sabotage a system / wreck havoc.
    public ?string $description = "Marine are sabotaging this system"; 
	public int|float $repairPriority = 0;//Can't repair.'       
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float $turn, int $turnend = 0, bool $forInfo = false, ?int $param = null){  	
    parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, true, $param);
    }
} 

class SabotageElite extends Critical{
	//Used by Breaching Pods to mark when Marines are trying to sabotage a system / wreck havoc.
    public ?string $description = "Elite Marines are sabotaging this system"; 
	public int|float $repairPriority = 0;//Can't repair.'       
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0, bool $forInfo = false, ?int $param = null){  	
    parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, true, $param);
    }
} 

class ProfileIncreased extends Critical{
	//Used to increase ship profiles during firing, and make them easier to hit.
    public ?string $description = "Ship defence profile increased";      
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){  	
    parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class CaptureShip extends Critical{
	//Used by Breaching Pods to mark when Marines are conducting a Rescue mission for scenarios etc
    public ?string $description = "Marines attempting to capture this ship"; 
	public int|float $repairPriority = 0;//Can't repair.'       
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float $turn, int $turnend = 0, bool $forInfo = false, ?int $param = null){  	
    parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, true, $param);
    }
} 

class CaptureShipElite extends Critical{
	//Used by Breaching Pods to mark when Marines are conducting a Rescue mission for scenarios etc
    public ?string $description = "Elite marines attempting to capture this ship"; 
	public int|float $repairPriority = 0;//Can't repair.'       
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0, bool $forInfo = false, ?int $param = null){  	
    parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, true, $param);
    }
} 

class RescueMission extends Critical{
	//Used by Breaching Pods to mark when Marines are conducting a Rescue mission for scenarios etc
    public ?string $description = "Marines are conducting a rescue mission"; 
	public int|float $repairPriority = 0;//Can't repair.'       
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float $turn, int $turnend = 0, bool $forInfo = false, ?int $param = null){  	
    parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, true, $param);
    }
} 

class RescueMissionElite extends Critical{
	//Used by Breaching Pods to mark when Marines are conducting a Rescue mission for scenarios etc
    public ?string $description = "Marines are conducting a rescue mission"; 
	public int|float $repairPriority = 0;//Can't repair.'       
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0, bool $forInfo = false, ?int $param = null){  	
    parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, true, $param);
    }
} 

class DefenderLost extends Critical{
	//To record when defending marines are killed.
    public ?string $description = "Defender lost"; 
	public int|float $repairPriority = 0;//Can't repair.'       
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0, bool $forInfo = false, ?int $param = null){  	
    parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend, true, $param);
    }
} 

class EngineShorted extends Critical{
	//Serious engine critical to roll for whether to offline or force full acceleration.
    public ?string $description = "Engine Shorted";
    public bool $oneturn = true;     
	public int|float $repairPriority = 0;//Can't repair.'       
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend = 0){  	
    parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
} 

class ControlsStuck extends Critical{
	//Serious engine critical to roll for whether to offline or force full acceleration.
    public ?string $description = "Involuntary Acceleration";  
	public int|float $repairPriority = 0;//Can't repair.'       
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend = 0){  	
    parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
} 

class DamageSystem extends Critical{
	//Sometimes a critical effect is to actually cause damage to a system, the idea here is create a critical on that turn and then resolve the actual damage in CriticalPhaseEffects() on same turn.
    public ?string $description = "Damage a system";  
	public int|float $repairPriority = 0;//Can't repair.'       
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){  	
    parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turn, true );
    }
} 

class IncreasedRecharge1 extends Critical{
    //This one requires quite a bit of work within the weapon class to work properly, see Transverse Drive for an example.
    public ?string $description = "Weapon recharge increased by one turn";
	public int|float $repairPriority = 6;//0-9; lower = lower priority, 0 means it's irrepairable    
    function __construct(int $id, int $shipid, int $systemid, string $phpclass, int $turn, int $turnend = 0){
		parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class MissileLost extends Critical{
    //This one requires quite a bit of work within the weapon class to work properly, see Transverse Drive for an example.
    public ?string $description = "A missile was lost to damage";
	public int|float $repairPriority = 0;//Can't repair.'
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int $turnend = 0){
    parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend );
    }
}

class HangarOperations extends Critical{
    public ?string $description = "-20 Initiative";
    public int|float $repairPriority = 0;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}

class LaunchedThisTurn extends Critical{
    public ?string $description = "-50 Initiative";
    public int|float $repairPriority = 0;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}

//LCV Rails (B5W §10.1): an LCV suffers -50 initiative the turn it is launched
//from a rail (same as a launched fighter flight). Stamped on the launched LCV's
//CnC by HangarOps::applyLCVLaunchCrit; the -50 is applied in BaseShip::getIniativeMod's
//CnC crit block. Expires the following turn (turnend = launch turn + 1).
class LCVLaunchedThisTurn extends Critical{
    public ?string $description = "-50 Initiative";
    public int|float $repairPriority = 0;
    function __construct(int $id, ?int $shipid, ?int $systemid, string $phpclass, int|float|null $turn, int|float|null $turnend = 0){
        parent::__construct($id, $shipid, $systemid, $phpclass, $turn, $turnend);
    }
}


?>

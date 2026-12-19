<?php declare(strict_types=1);
    class Particle extends Weapon{
        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle"; 
	    
        public string $animation = "bolt";
        public array $animationColor = array(255, 102, 0); 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
        }

        public int $priority = 6;

    }



    class StdParticleBeam extends Particle{ 
        public ?string $name = "stdParticleBeam";
        public int|string|null $displayName = "Standard Particle Beam";
        public string $animation = "bolt";
	    /*
        public $animationColor = array(255, 102, 0);
        public $trailColor = array(255, 102, 0);
        public $animationExplosionScale = 0.15;
        public $projectilespeed = 12;
        public $animationWidth = 3;
        public $trailLength = 10;
*/
        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(4, 4, 4); // fighters, <mediums, <capitals
        public int $priority = 5; //it's medium weapon already

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc){
	    if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 1;
            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 7 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 16 ;      }
    }


    class QuadParticleBeam extends StdParticleBeam {
        public ?string $name = "quadParticleBeam";
        public int|string|null $displayName = "Quad Particle Beam";
	   public  ?string $iconPath = "quadParticleBeam.png";
        public int|float $guns = 4;

        public array $firingModes = array( 1 => "Normal", 2=> "Split");
        public bool $canSplitShots = false; //Allows Firing Mode 2 to split shots.
        public array $canSplitShotsArray = array(1=>false, 2=>true );         
        
        public function setSystemDataWindow(int|float|null $turn): void{			
            parent::setSystemDataWindow($turn);   
            $this->data["Special"] = "Can use 'Split' Firing Mode to target different enemy units.";
        }

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
	    if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 4;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
    }


    class ParticleBlaster extends Particle{

        public ?string $name = "particleBlaster";
        public int|string|null $displayName = "Particle Blaster";
        public string $animation = "bolt";
	    /*
        public $animationColor = array(255, 102, 0);
        public $trailColor = array(255, 102, 0);
        public $animationExplosionScale = 0.25;
        public $projectilespeed = 15;
        public $animationWidth = 5;
        public $trailLength = 10;
	*/
        public int $priority = 6;

        public int|float|null $loadingtime = 2;


        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(0, 4, 4); // fighters, <mediums, <capitals


        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+12;   }
        public function setMinDamage(): void{     $this->minDamage = 13 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 22 ;      }

    }
    

/*fighter-mounted variant*/
    class ParticleBlasterFtr extends Particle{

        public ?string $name = "particleBlasterFtr";
        public int|string|null $displayName = "Particle Blaster";
        public ?string $iconPath = "particleBlaster.png";
        public string $animation = "bolt";
	    /*
        public $animationColor = array(255, 102, 0);
        public $trailColor = array(255, 102, 0);
        public $animationExplosionScale = 0.25;
        public $projectilespeed = 12;
        public $animationWidth = 5;
        public $trailLength = 10;
	*/
        public int $priority = 6;

        public int|float|null $loadingtime = 3;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(-4, 0, 0); // fighters, <mediums, <capitals

	function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+12;   }
        public function setMinDamage(): void{     $this->minDamage = 13 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 22 ;      }

    }


    class AdvParticleBeam extends Particle{
        public ?string $name = "advParticleBeam";
        public int|string|null $displayName = "Advanced Particle Beam";
        public string $animation = "beam";
        public ?string $iconPath = "advParticleBeam.png";        
	    /*
        public $animationColor = array(255, 102, 0);
        public $trailColor = array(255, 102, 0);
        public $animationExplosionScale = 0.20;
        public $projectilespeed = 14;
        public $animationWidth = 5;
        public $trailLength = 10;
        public $iconPath = "stdParticleBeam.png";
	*/
        public int $priority = 5;

        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;
        public int|float $rangePenalty = 0.66;
        public array $fireControl = array(5, 5, 5); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+8;   }
        public function setMinDamage(): void{     $this->minDamage = 9 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 18 ;      }
    }



    class TwinArray extends Particle{
        public ?string $name = "twinArray";
        public int|string|null $displayName = "Twin Array";
        public string $animation = "bolt";
	    /*
        public $animationColor = array(255, 163, 26);
        public $trailColor = array(255, 163, 26);
        public $animationExplosionScale = 0.15;
        public $projectilespeed = 12;
        public $animationWidth = 3;
        public $trailLength = 10;
*/
        public int|float $intercept = 2;

        public int|float|null $loadingtime = 1;
        public int|float $guns = 2;
        protected int $originalGuns = 2; //starting number of guns, before any GunLost crits; used to gate the "both guns lost = destroyed" check
        public int $priority = 4;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(6, 5, 4); // fighters, <mediums, <capitals

        //Twin Array uses the standard weapon crit chart PLUS a special 20+ result (GunLost):
        //one of the two guns is destroyed. 25+ adds GunLost on top of ReducedRange+ReducedDamage.
        protected array $possibleCriticals = array(14 => "ReducedRange", 19 => "ReducedDamage", 20 => "GunLost", 25 => array("ReducedRange", "ReducedDamage", "GunLost"));

        public array $firingModes = array( 1 => "Normal", 2=> "Split");
        public bool $canSplitShots = false; //Allows Firing Mode 2 to split shots.
        public array $canSplitShotsArray = array(1=>false, 2=>true );
        public array $startArcArray = array();
        public array $endArcArray = array();
        public bool $splitArcs = false; //two arcs live at once when the ctor is given a second pair - see Weapon::$startArcArray

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, ?int $startArc2 = null, ?int $endArc2 = null){
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 2;

            if($startArc2 !== null || $endArc2 !== null){      
                $this->startArcArray[0] = $startArc; //Set rear arcs manually
                $this->endArcArray[0] = $endArc; 
                $this->startArcArray[1] = $startArc2;
                $this->endArcArray[1] = $endArc2; 
                $this->splitArcs = true;                          
            }                                   
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{			
            parent::setSystemDataWindow($turn);   
            $this->data["Special"] = "Can use 'Split' Firing Mode to target different enemy units.";
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }

        //Each GunLost critical destroys one of the two guns, so the Twin Array fires one
        //less shot for each. Runs via onConstructed (and setSystemDataWindow), translating
        //the GunLost crits into the actual reduced $guns count used when fire orders are built.
        public function effectCriticals(): void{
            parent::effectCriticals();//apply ReducedRange/ReducedDamage etc.
            $gunsLost = $this->hasCritical("GunLost", false);//count GunLost crits in effect up to the current turn
            $this->guns = max(0, $this->originalGuns - $gunsLost);
        }

        //If every gun has been destroyed by GunLost crits, the whole weapon is destroyed.
        //Runs in Pass 2 of the crit phase (after Pass 1 has added all GunLost crits), so two
        //GunLost crits scored the same turn are both seen here.
        public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void{
            parent::criticalPhaseEffects($ship, $gamedata);//Some critical effects like Limpet Bore might destroy weapon in this phase.

            if($this->isDestroyed()) return;//already destroyed - also guards replay re-runs from adding a duplicate destroy entry.

            $gunsLost = $this->hasCritical("GunLost", false);//count GunLost crits in effect up to the current turn
            if($gunsLost >= $this->originalGuns){//all guns gone - destroy the weapon.
                $damageCaused = $this->getRemainingHealth();
                $damageEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $this->id, $damageCaused, 0, 0, -1, true, false, "", "GunLost");
                $damageEntry->updated = true;
                $this->damage[] = $damageEntry;
            }
        }

    public function stripForJson(): stdClass {
        $strippedSystem = parent::stripForJson();
        $strippedSystem->splitArcs = $this->splitArcs;
        if ($this->guns != $this->originalGuns) $strippedSystem->guns = $this->guns;//send reduced gun count (GunLost crit) so the client shows the right Split shot count.
        return $strippedSystem;
	}

    }

    class HeavyArray extends Particle{
        public ?string $name = "heavyArray";
        public int|string|null $displayName = "Heavy Array";
        public string $animation = "bolt";

        public int|float $intercept = 2;

        public int|float|null $loadingtime = 1;
        public int|float $guns = 2;
        protected int $originalGuns = 2; //starting number of guns, before any GunLost crits; used to gate the "both guns lost = destroyed" check
        public int $priority = 6;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(2, 3, 4); // fighters, <mediums, <capitals

        //Heavy Array uses the standard weapon crit chart PLUS a special 20+ result (GunLost):
        //one of the two guns is destroyed. 25+ adds GunLost on top of ReducedRange+ReducedDamage.
        protected array $possibleCriticals = array(14 => "ReducedRange", 19 => "ReducedDamage", 20 => "GunLost", 25 => array("ReducedRange", "ReducedDamage", "GunLost"));

        public array $firingModes = array( 1 => "Normal", 2=> "Split");
        public bool $canSplitShots = false; //Allows Firing Mode 2 to split shots.
        public array $canSplitShotsArray = array(1=>false, 2=>true );           


        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		if ( $maxhealth == 0 ) $maxhealth = 8;
		if ( $powerReq == 0 ) $powerReq = 4;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{			
            parent::setSystemDataWindow($turn);   
            $this->data["Special"] = "Can use 'Split' Firing Mode to target different enemy units.";
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 26 ;      }

        //Each GunLost critical destroys one of the two guns, so the Heavy Array fires one
        //less shot for each. Runs via onConstructed (and setSystemDataWindow), translating
        //the GunLost crits into the actual reduced $guns count used when fire orders are built.
        public function effectCriticals(): void{
            parent::effectCriticals();//apply ReducedRange/ReducedDamage etc.
            $gunsLost = $this->hasCritical("GunLost", false);//count GunLost crits in effect up to the current turn
            $this->guns = max(0, $this->originalGuns - $gunsLost);
        }

        //If every gun has been destroyed by GunLost crits, the whole weapon is destroyed.
        //Runs in Pass 2 of the crit phase (after Pass 1 has added all GunLost crits), so two
        //GunLost crits scored the same turn are both seen here.
        public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void{
            parent::criticalPhaseEffects($ship, $gamedata);//Some critical effects like Limpet Bore might destroy weapon in this phase.

            if($this->isDestroyed()) return;//already destroyed - also guards replay re-runs from adding a duplicate destroy entry.

            $gunsLost = $this->hasCritical("GunLost", false);//count GunLost crits in effect up to the current turn
            if($gunsLost >= $this->originalGuns){//all guns gone - destroy the weapon.
                $damageCaused = $this->getRemainingHealth();
                $damageEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $this->id, $damageCaused, 0, 0, -1, true, false, "", "GunLost");
                $damageEntry->updated = true;
                $this->damage[] = $damageEntry;
            }
        }

		public function stripForJson(): stdClass {
			$strippedSystem = parent::stripForJson();
			if ($this->guns != $this->originalGuns) $strippedSystem->guns = $this->guns;//send reduced gun count (GunLost crit) so the client shows the right Split shot count.
			return $strippedSystem;
		}

    }



//half a Heavy Array ;)
    class HeavyParticleBeam extends Particle{
        public ?string $name = "HeavyParticleBeam";
        public int|string|null $displayName = "Heavy Particle Beam";
        public string $animation = "bolt";
        public ?string $iconPath = "HeavyParticleBeam.png";        

        public int|float $guns = 1; //main difference - single mount

        public int|float $intercept = 2;

        public int|float|null $loadingtime = 1;
        public int $priority = 6;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(2, 3, 4); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 6;
			if ( $powerReq == 0 ) $powerReq = 2;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+6;   }
        public function setMinDamage(): void{     $this->minDamage = 8 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 26 ;      }

    }



    class ParticleCannon extends Raking{
        public ?string $name = "particleCannon";
        public int|string|null $displayName = "Particle Cannon";
	    
	public string $animation = "laser";
        public array $animationColor = array(255, 163, 26);
	    /*
        public $trailColor = array(255, 163, 26);
        public $animationExplosionScale = 0.25;
        public $animationWidth = 4;
        public $animationWidth2 = 0.3;
*/
        public int|float $intercept = 1;
        public int|float|null $loadingtime = 2;
        public int $priority = 8;

        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(2, 4, 5); // fighters, <mediums, <capitals

        public string $damageType = "Raking"; 
        public string $weaponClass = "Particle";
        public array $firingModes = array( 1 => "Raking");
        
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+15;   }
        public function setMinDamage(): void{     $this->minDamage = 17 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 35 ;      }
    }



    class LightParticleCannon extends Raking{

        public ?string $name = "lightParticleCannon";
        public int|string|null $displayName = "Light Particle Cannon";
	public string $animation = "laser";
        public array $animationColor = array(255, 163, 26);
	    /*
        public $trailColor = array(255, 163, 26);
        public $animationExplosionScale = 0.2;
        public $animationWidth = 3;
        public $animationWidth2 = 0.3;
*/
        public int|float $intercept = 2;
        public int|float|null $loadingtime = 2;
        public int $priority = 8;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(0, 2, 4); // fighters, <mediums, <capitals

        public string $damageType = "Raking"; 
        public string $weaponClass = "Particle";
        public array $firingModes = array( 1 => "Raking");
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+8;   }
        public function setMinDamage(): void{     $this->minDamage = 10 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 28 ;      }
    }
    


    class HvyParticleCannon extends Raking{

        public ?string $name = "hvyParticleCannon";
        public int|string|null $displayName = "Heavy Particle Cannon";
        public string $animation = "laser";
        public array $animationColor = array(255, 163, 26);
	    /*
        public $animationColor2 = array(255, 163, 26);
        public $trailColor = array(255, 163, 26);
        public $animationExplosionScale = 0.45;
        public $animationWidth = 7;
	*/
        public int $priority = 7;

        public int|float|null $loadingtime = 6;

        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(0, 4, 6); // fighters, <mediums, <capitals

        public string $damageType = "Raking"; 
        public string $weaponClass = "Particle";
        public array $firingModes = array( 1 => "Raking");
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 6)+60;   }
        public function setMinDamage(): void{     $this->minDamage = 66 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 120 ;      }
    }



    class ParticleCutter extends Raking{
        public ?string $name = "particleCutter";
        public int|string|null $displayName = "Particle Cutter";
	    
	public string $animation = "laser";
        public array $animationColor = array(255, 153, 102);
	    /*
        public $trailColor = array(255, 153, 102);
        public $animationExplosionScale = 0.45;
        public $animationWidth = 3;
        public $animationWidth2 = 0.3;
	    */
        public array $firingModes = array( 1 => "Sustained");
        
        public string $damageType = "Raking"; 
        public string $weaponClass = "Particle";
        
        // Set to make the weapon start already overloaded.
        public bool $alwaysoverloading = true;
        public ?int $overloadturns = 2;
        public int $extraoverloadshots = 2;
        public ?int $overloadshots = 2;
        public int|float|null $loadingtime = 2;
        public int $priority = 8;

        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(2, 3, 4); // fighters, <mediums, <capitals

        private array $sustainedTarget = array(); //To track for next turn which ship was fired at in Sustained Mode and whether it was hit.
        private array $sustainedSystemsHit = array(); //For tracking systems that were hit and how much armour they should be reduced by following turn if hit again. 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{			
            parent::setSystemDataWindow($turn);        
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
            $this->data["Special"] .= 'This weapon is always in sustained mode.';
            $this->data["Special"] .= '<br>As a Sustained weapon, if the first shot hits then the next turns shot will hit automatically.';
            $this->data["Special"] .= '<br>Subsequent Sustained shots ignore any armour/shields that have applied to previous shots.';                                                               
		}                            


        public function calculateHitBase(TacGamedata $gamedata, FireOrder $fireOrder): void {
            if (
                $this->isOverloadingOnTurn($gamedata->turn) &&
                isset($this->sustainedTarget[$fireOrder->targetid]) &&
                $this->sustainedTarget[$fireOrder->targetid] == 1
            ) {
                $fireOrder->needed = 100; // Auto-hit!
                $fireOrder->updated = true;
                $this->uninterceptable = true;
                $this->doNotIntercept = true;
                $fireOrder->pubnotes .= " Sustained shot automatically hits.";
        
                return;
            }
        
            parent::calculateHitBase($gamedata, $fireOrder); // Default routine if not an auto-hit.
        }
 

        public function generateIndividualNotes(TacGamedata $gameData, ?DBManager $dbManager): void {
            switch($gameData->phase) {
                case 4: // Post-Firing phase
                    $firingOrders = $this->getFireOrders($gameData->turn); // Get fire orders for this turn
                    if (!$firingOrders) {
                        break; // No fire orders, nothing to process
                    }

                    $ship = $this->getUnit(); // Ensure ship is defined before use

                    if($this->isDestroyed() || $ship->isDestroyed()) break;                    
        
                    foreach ($firingOrders as $firingOrder) { //Should only be 1.
                        $didShotHit = $firingOrder->shotshit; //1 or 0 depending on hit or miss.
                        $targetid = $firingOrder->targetid;

                        // Check for sustained mode condition
                        if ($this->isOverloadingOnTurn($gameData->turn) && $this->loadingtime <= $this->overloadturns) {
                            if (($this->overloadshots - 1) > 0) { // Ensure not the last sustained shot
                                $notekey = 'targetinfo';
                                $noteHuman = 'ID of Target fired at';
                                $notevalue = $targetid . ';' . $didShotHit;
                                $this->individualNotes[] = new IndividualNote(
                                    -1, TacGamedata::$currentGameID, $gameData->turn, $gameData->phase,
                                    $ship->id, $this->id, $notekey, $noteHuman, $notevalue
                                );
                            }
                        
         
                            if ($didShotHit == 0) {
                                continue; // Shot missed, no need to track damage
                            }
        
                            // Process damage to target systems
                            $target = $gameData->getShipById($targetid);
                            if (!$target || !is_array($target->systems) || empty($target->systems)) {
                                continue; // Ensure valid target and systems exist
                            }

                            foreach ($target->systems as $system) {
                                $systemDamageThisTurn = 0;
                                $notes = 0; // Tracks how much armor should be ignored next turn
        
                                foreach ($system->damage as $damage) {
                                
                                    if ($damage->turn == $gameData->turn){  // Only consider this turn’s damage
                                    
                                        if ($damage->shooterid == $ship->id && $damage->weaponid == $this->id) {

                                            $systemDamageThisTurn += $damage->damage; // Accumulate total damage dealt this turn
                                        }
                                    }
                                }
                
                                if ($systemDamageThisTurn > 0) { // Ensure damage was dealt
                                    if ($systemDamageThisTurn >= $system->armour) {
                                        $notes = $system->armour; // All armor used up
                                    } else {
                                        $notes = $systemDamageThisTurn; // Partial armor penetration
                                    }
            
                                    // Create note(s) for armor ignored next turn
                                    while ($notes > 0) {
                                        $notekey = 'systeminfo';
                                        $noteHuman = 'ID of System fired at';
                                        $notevalue = $system->id;
                                        $this->individualNotes[] = new IndividualNote(
                                            -1, TacGamedata::$currentGameID, $gameData->turn, $gameData->phase,
                                            $ship->id, $this->id, $notekey, $noteHuman, $notevalue
                                        );
                                        $notes--;
                                    }
                                }
                            }    
                        }
                    }
                    break;
            }
        } // end of function generateIndividualNotes


        public function onIndividualNotesLoaded(TacGamedata $gamedata): void
        {
            // Process rearrangements made by player					
            foreach ($this->individualNotes as $currNote) {
                if ($currNote->turn == $gamedata->turn - 1) { // Only interested in last turn’s notes               
                    if ($currNote->notekey == 'targetinfo') {
                        if (strpos($currNote->notevalue, ';') === false) {
                            continue; // Skip notes with invalid format
                        }
        
                        $explodedValue = explode(';', $currNote->notevalue);
                        if (count($explodedValue) === 2) { // Ensure correct format
                            $targetId = $explodedValue[0];
                            $didHit = $explodedValue[1];
        
                            $this->sustainedTarget[$targetId] = $didHit; // Store target ID and hit status
                        }
                    }
            
                    // Process armor reductions
                    if ($currNote->notekey == 'systeminfo') {
                        $this->sustainedSystemsHit[] = $currNote->notevalue; // Store system ID
                    }    
                }
            }				

            //and immediately delete notes themselves, they're no longer needed (this will not touch the database, just memory!)
            $this->individualNotes = array();
                   
        }//endof onIndividualNotesLoaded               

        //Called from core firing routines to check if any armour should be bypassed by a sustained shot.
        public function getsustainedSystemsHit(): ?array
        {
            if(!empty($this->sustainedSystemsHit) && is_array($this->sustainedSystemsHit)){
                return $this->sustainedSystemsHit; 
            } else{
                return null;
            }
        }    

        // Sustained shots only apply shield damage reduction once.
        public function shieldInteractionDamage(BaseShip $target, ?BaseShip $shooter, ?array $pos, int|float|null $turn, ShipSystem $shield, int|float $mod): int|float {
            $toReturn = max(0, $mod);
         
            // Ensure sustainedTarget is set and not an empty array before checking its keys
            if (!empty($this->sustainedTarget) && is_array($this->sustainedTarget) && array_key_exists($target->id, $this->sustainedTarget)) {
                $toReturn = 0;
            }
               
            return $toReturn;
        }

        public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
            if (isset($this->sustainedTarget) && !empty($this->sustainedTarget)) {
                $strippedSystem->sustainedTarget = $this->sustainedTarget;
            }                       			
			return $strippedSystem;
		}    

        public function isOverloadingOnTurn(int|float|null $turn = null): bool{
            return true;
        }  

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2)+12;   }
        public function setMinDamage(): void{     $this->minDamage = 14 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 32 ;      }

    }//endof ParticleCutter



    class ParticleRepeater extends Particle{
        public ?string $name = "particleRepeater";
        public int|string|null $displayName = "Particle Repeater";
	    
        public string $animation = "bolt";
        public array $animationColor = array(255, 163, 26);

        public int|float|null $loadingtime = 1;
        public int|bool $boostable = true;
        public $boostEfficiency = 1;
        public int $priority = 5;
	    public int|float $intercept = 1;
        public int|float $rangePenalty = 1;
        public array $fireControl = array(4, 2, 2); // fighters, <mediums, <capitals
        public bool $canSplitShots = false; //Defaults false without Gunsights
        public bool $specialHitChanceCalculation = false;        
        private int|float $hitChanceMod = 0;
        private int|float $shotsFiredSoFar = 0;    
       
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, int $baseGuns = 1){
            $this->guns = $baseGuns; //Mine version needs to manually set 2 as it can't boost.
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Standard power: 1 shot, intercept -5.";
            $this->data["Special"] .= "<br>Each extra +1 power: -5 more intercept, or 1 more offensive shot (needs an OEW lock).";
            $this->data["Special"] .= "<br>Each pair of shots above 2 forces a turn of cooldown (rounded up).";
            $this->data["Special"] .= "<br>Shots may target different units, with a cumulative to-hit penalty; once one misses, the rest miss automatically.";
            $this->data["Special"] .= "<br>With gunsights, shots may be split between targets within 1 hex of each other.";
            parent::setSystemDataWindow($turn);
        } 
                   
	protected function applyCooldown(?TacGamedata $gamedata): void{
		$currBoostlevel = $this->getBoostLevel($gamedata->turn);
		//if boosted, cooldown (1 per 2 extra shots above first 2)
		$turnToAdd = 0;
		 $cooldownLength = ceil(($currBoostlevel-1)/2);//actual numbers of turns of cooldown
		 while($cooldownLength > 0){ 		     
			$crit = new ForcedOfflineOneTurn(-1, $this->unit->id, $this->id, "ForcedOfflineOneTurn", $gamedata->turn+$turnToAdd);
			$crit->updated = true;
			$crit->newCrit = true; //force save even if crit is not for current turn
			$this->criticals[] =  $crit;
			$turnToAdd++;    
			$cooldownLength--;
		 }
	}
        
        public function beforeFiringOrderResolution(TacGamedata $gamedata): void{
            if(!$this->canSplitShots) return; //Only relevant for split shots.
        
            //Gather all valid fire orders for this turn
            $validOrders = array();
            foreach($this->fireOrders as $fireOrder){
                if($fireOrder->turn != $gamedata->turn) continue;
                if($fireOrder->type == 'intercept' || $fireOrder->type == 'selfIntercept') continue;
                $validOrders[] = $fireOrder;
            }
            
            $count = count($validOrders);
            if($count == 0) return;
            
            $maxShots = $this->getMaxShots($gamedata->turn);
            
            //Distribute shots: 1 per valid order, remainder to last order.
            //We reset shots here, so fire() doesn't need to guess.
            $shotsUsed = 0;
            for($i=0; $i<$count; $i++){
                $order = $validOrders[$i];
                $order->shots = 1; //Base 1 shot per target
                $shotsUsed++;
                
                if($i == ($count-1)){ //Last order gets the rest
                    $remaining = $maxShots - $shotsUsed;
                    if($remaining > 0){
                        $order->shots += $remaining;
                    }
                }
            }
        }

        public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ 
            // If this order was already handled (e.g. by a previous call in the same turn resolving the whole volley), skip it.
            if ($fireOrder->rolled > 0) return;

            $currBoostlevel = $this->getBoostLevel($gamedata->turn);


            // If we can't split shots, then this is a fresh volley every time we enter fire (standard behavior).
            if (!$this->canSplitShots) {
                $this->shotsFiredSoFar = 0;
                $this->hitChanceMod = 0;
				$fireOrder->shots = 1 + $currBoostlevel; 
                
                $shooter = $this->getUnit();
                $target = $gamedata->getShipById($fireOrder->targetid);
                $oew = $shooter->getOEW($target, $gamedata->turn);                                 
                if ($oew < 1) $fireOrder->shots = 1; //Only 1 shot if no OEW lock.
                
                parent::fire($gamedata, $fireOrder);
                
                $this->shotsFiredSoFar += $fireOrder->shots;
                $this->applyCooldown($gamedata);
            } else {
                // Split shots / Gunsight logic
                // We resolve ALL shots for this weapon/turn NOW, to ensure correct sequence.

                // 1. Gather all valid fire orders for this weapon, this turn.
                $allOrders = array();
                foreach($this->fireOrders as $fo){
                    if($fo->turn == $gamedata->turn && $fo->type != 'intercept' && $fo->type != 'selfIntercept'){
                         $allOrders[] = $fo;
                    }
                }
                
                // 2. Sort by ID to ensure creation order (user click order).
                usort($allOrders, function($a, $b){
                    return $a->id - $b->id;
                });

                // 3. Reset state
                $this->shotsFiredSoFar = 0;
                $this->hitChanceMod = 0;

                // 4. Iterate and fire
                foreach($allOrders as $currOrder){
                     // Skip if somehow already rolled
                     if($currOrder->rolled > 0) continue;

                     // Calculate mod logic same as before but inside loop
                     // If splitting shots, calculate modifier for this specific shot and apply it to fire order
				     $mod = $this->getPrevShotHitChanceMod($this->shotsFiredSoFar);
				     $currOrder->needed -= $mod;

                     // Check broken chain
                     if($this->hitChanceMod >= 10000){
                         $currOrder->needed = 0;
                         $currOrder->totalIntercept = 0; //Prevent weird log entries
                         $currOrder->numInterceptors = 0;
                         $currOrder->pubnotes .= "<br>Automatic miss due to previous miss in chain.";
                     }

                     // Execute
                     parent::fire($gamedata, $currOrder);

                     // Check if miss occurred to break chain
                     if ($currOrder->shotshit < $currOrder->shots){
                        $this->hitChanceMod = 10000;
                     }

                     // Update accumulator
                     $this->shotsFiredSoFar += $currOrder->shots;
                }
                
                // 5. Apply cooldown once for the volley
                $this->applyCooldown($gamedata);
            }
        }
	    
    //applying cooldown when firing defensively, too
    public function fireDefensively(?TacGamedata $gamedata, ?FireOrder $interceptedWeapon): void
    {
		if ($this->firedDefensivelyAlready==0){ //in case of multiple interceptions during one turn - suffer backlash only once
			$this->applyCooldown($gamedata);	
		}
		parent::fireDefensively($gamedata, $interceptedWeapon);
    }
        
        //if previous shot missed, next one misses automatically
        /*so if current mod is not equal to one of previous shot, then it's clearly a miss - return suitably high mod*/
        public function getShotHitChanceMod(int $shotInSequence): int|float{ 
            $effectiveShotIndex = $this->shotsFiredSoFar + $shotInSequence;
            $prevExpectedChance = $this->getPrevShotHitChanceMod($effectiveShotIndex-1);
            
            if($prevExpectedChance != $this->hitChanceMod){ //something missed in between
                $this->hitChanceMod = 10000; //clear miss!!!
            }else{
                $this->hitChanceMod = $this->getPrevShotHitChanceMod($effectiveShotIndex);
            }
            
            //Subtract the modifier that was already applied to the FireOrder in fire()
            //This avoids double-counting the penalty for the first shot(s) in the sequence
            $baseMod = 0;
            if($this->canSplitShots){
                 $baseMod = $this->getPrevShotHitChanceMod($this->shotsFiredSoFar);
            }
            
            return $this->hitChanceMod - $baseMod;
        }
        
        public function getPrevShotHitChanceMod(int|float $shotInSequence): int|float{ //just finds hit chance for a given shot - what it should be
            if($shotInSequence <=0) return 0;
            // Formula: No mod (0) on 1st shot (index 0). -1 (5) on 2nd (index 1). -2 (10) more on each subsequent.
            // Index 0: 0
            // Index 1: 5
            // Index 2: 5 + 10 = 15
            // Index 3: 5 + 20 = 25
            
            $mod = 5 + 10 * ($shotInSequence - 1);
            return $mod;
        }                
        
        protected function getWeaponHitChanceMod(int|float|null $turn): int|float{
            return $this->hitChanceMod;
        }
        
        protected function doDamage(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, int|float|null $damage, FireOrder $fireOrder, array|OffsetCoordinate|null $pos, ?TacGamedata $gamedata, int|bool|null $damageWasDealt, ?int $location = null): void{ 
            //if target is fighter flight, ensure that the same fighter is hit every time if no Gunsights!
            if($target instanceof FighterFlight && !$this->canSplitShots){
                $fireOrder->linkedHit = $system;
            }            
            parent::doDamage($target, $shooter, $system, $damage, $fireOrder, $pos, $gamedata, $damageWasDealt, $location);
        }        
        
        protected function getBoostLevel(int|float|null $turn): int|float{
            $boostLevel = 0;
            foreach ($this->power as $i){
                    if ($i->turn != $turn)
                            continue;
                    if ($i->type == 2){
                            $boostLevel += $i->amount;
                    }
            }
            return $boostLevel;
        }
        protected function getMaxShots(int|float|null $turn): int|float{
            return 1 + $this->getBoostLevel($turn);
        }
        public function getInterceptRating(int|float|null $turn): int|float{
            return 1 + $this->getBoostLevel($turn);            
        }
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 2);   }
        public function setMinDamage(): void{     $this->minDamage = 2 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20 ;      }
    } //endof class ParticleRepeater
    
	
    class RepeaterGun extends Particle{
        public ?string $name = "repeaterGun";
        public int|string|null $displayName = "Repeater Gun";
	    
        public string $animation = "bolt";
        public array $animationColor = array(255, 163, 26);
	    
        public int|float|null $loadingtime = 1;
        public int|bool $boostable = true;
        public $boostEfficiency = 2;
        public int $priority = 4;
	public int|float $intercept = 1;
        public int|float $rangePenalty = 0.5; //-1/2 hexes
        public array $fireControl = array(2, 2, 2); // fighters, <mediums, <capitals
        
        private int|float $hitChanceMod = 0;
        
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
	    $this->data["Special"] = "Standard power: 1 shot, intercept -5.";
	    $this->data["Special"] .= "<br>Each additional +2 Power adds -5 intercept or 1 shot in offensive mode.";
	    $this->data["Special"] .= "<br>Each additional shot forces a turn of cooldown.";
	    $this->data["Special"] .= "<br>All shots hit the same target. If a shot misses, further ones miss automatically. Otherwise they have cumulative to hit penalty.";
            //$this->defaultShots = 1+$this->getBoostLevel(TacGamedata::$currentTurn); //default shots is 1, so interception is correct!
            
            parent::setSystemDataWindow($turn);
        } 
        
	protected function applyCooldown(?TacGamedata $gamedata): void{
		$currBoostlevel = $this->getBoostLevel($gamedata->turn);
		//if boosted, cooldown (1 per extra shot)
		$turnToAdd = 0;
		 $cooldownLength = $currBoostlevel;//actual numbers of turns of cooldown
		 while($cooldownLength > 0){ 		     
			$crit = new ForcedOfflineOneTurn(-1, $this->unit->id, $this->id, "ForcedOfflineOneTurn", $gamedata->turn+$turnToAdd);
			$crit->updated = true;
			$crit->newCrit = true; //force save even if crit is not for current turn
			$this->criticals[] =  $crit;
			$turnToAdd++;    
			$cooldownLength--;
		 }
	}
	    
        public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ 
	    $currBoostlevel = $this->getBoostLevel($gamedata->turn);
            $this->hitChanceMod = 0;
            $fireOrder->shots = 1 + $currBoostlevel;
            parent::fire($gamedata, $fireOrder);
		
			$this->applyCooldown($gamedata);
        }
        
    /* applying cooldown when firing defensively, too
    */
    public function fireDefensively(?TacGamedata $gamedata, ?FireOrder $interceptedWeapon): void
    {
    	if ($this->firedDefensivelyAlready==0){ //in case of multiple interceptions during one turn - suffer backlash only once
			$this->applyCooldown($gamedata);	
		}
	parent::fireDefensively($gamedata, $interceptedWeapon);
    }
	    
        /*if previous shot missed, next one misses automatically*/
        /*so if current mod is not equal to one of previous shot, then it's clearly a miss - return suitably high mod*/
        public function getShotHitChanceMod(int $shotInSequence): int|float{ 
            $prevExpectedChance = $this->getPrevShotHitChanceMod($shotInSequence-1);
            if($prevExpectedChance != $this->hitChanceMod){ //something missed in between
                $this->hitChanceMod = 10000; //clear miss!!!
            }else{
                $this->hitChanceMod = $this->getPrevShotHitChanceMod($shotInSequence);
            }
            return $this->hitChanceMod;
        }
        
        public function getPrevShotHitChanceMod(int $shotInSequence): int{ //just finds hit chance for a given shot - what it should be
            if($shotInSequence <=0) return 0;
            if($shotInSequence ==1) return 5;
            $mod= 5+10*($shotInSequence-2);
            return $mod;
        }                
        
        protected function getWeaponHitChanceMod(int|float|null $turn): int|float{
            return $this->hitChanceMod;
        }
        
        protected function doDamage(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, int|float|null $damage, FireOrder $fireOrder, array|OffsetCoordinate|null $pos, ?TacGamedata $gamedata, int|bool|null $damageWasDealt, ?int $location = null): void{ 
            //if target is fighter flight, ensure that the same fighter is hit every time!
            if($target instanceof FighterFlight){
                $fireOrder->linkedHit = $system;
            }            
            parent::doDamage($target, $shooter, $system, $damage, $fireOrder, $pos, $gamedata, $damageWasDealt, $location);
        }        
        
        protected function getBoostLevel(int|float|null $turn): int|float{
            $boostLevel = 0;
            foreach ($this->power as $i){
                    if ($i->turn != $turn)
                            continue;
                    if ($i->type == 2){
                            $boostLevel += $i->amount;
                    }
            }
            return $boostLevel;
        }
        protected function getMaxShots(int|float|null $turn): int|float{
            return 1 + $this->getBoostLevel($turn);
        }
        public function getInterceptRating(int|float|null $turn): int|float{
            return 1 + $this->getBoostLevel($turn);            
        }
        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+3;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 13 ;      }
    } //endof class RepeaterGun


    class PairedParticleGun extends LinkedWeapon{
        public ?string $name = "pairedParticleGun";
        public int|string|null $displayName = "Particle Gun"; //it's not 'paired' in any way, except being usually mounted twin linked - like most fighter weapons...
        public string $animation = "bolt";
        public array $animationColor = array(255, 163, 26);

        public int|float $intercept = 2;

        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;
	public int $priority = 3; //correct for d6+2 and lighter

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle";         

        function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots = 2){
            $this->damagebonus = $damagebonus;
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            $this->intercept = $nrOfShots;		

            if ($damagebonus >= 3) $this->priority++; //heavier varieties fire later in the queue
            if ($damagebonus >= 5) $this->priority++;
            if ($damagebonus >= 7) $this->priority++;

            if($nrOfShots === 1){
                $this->iconPath = "particleGun.png";
            }
            if($nrOfShots >2){//no special icon for more than 3 linked weapons
                $this->iconPath = "pairedParticleGun3.png";
            }

            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6)+$this->damagebonus;   }
        public function setMinDamage(): void{     $this->minDamage = 1+$this->damagebonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6+$this->damagebonus ;      }
    } //endof PairedParticleGun



    class SolarCannon extends Particle{
        public ?string $name = "solarCannon";
        public int|string|null $displayName = "Solar Cannon";
	    
        public string $animation = "bolt";
        public array $animationColor = array(204, 204, 0);
	    public int|float $animationExplosionScale = 0.5;//re-scaled automatically in constructor!
	    /*
        public $animationExplosionScale = 0.45;
        public $projectilespeed = 15;
        public $animationWidth = 8;
        public $trailLength = 14;
	*/
        public int $priority = 6;

        public int|float|null $loadingtime = 3;

        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(0, 3, 5); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle"; 
        public bool $noOverkill = true; // The damage of a solar cannon does not overkill.
		public array $firingModes = array( 1 => "Melt"); 
        private int|float $damageToRepeat = 0;
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);   	    
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= "No overkill.<br>Reduce armor by 2 (on ships only)."; //tabletop: facing armor on a fighter as well!
			$this->data["Special"] .= "<br>Damage scored is repeated on appropriate Structure.";
		
		$this->animationExplosionScale = $this->dynamicScale(0,2);//scale weapon using double damage output - as base damage output is low-ish, but it's repeated on Structure for overall impressive total
        }
		
		/*actually repeating damage scored on appropriate Structure*/
		private function doRepeatDamageOnStructure(FireOrder $fireOrder,?BaseShip $target,?ShipSystem $systemHit, int|float|null $damage, ?TacGamedata $gamedata): void{
            //Debug::log(json_encode($damageToRepeat));
            $damageToRepeat = $this->damageToRepeat;

			if(!$target instanceof FighterFlight){
				$struct = null;
				if($systemHit instanceof Structure){
					$struct = $systemHit;
				}else{
					$struct = $target->getStructureSystem($systemHit->location);
				}
                if($struct && (!$struct->isDestroyed())){
                    $shooter = $this->getUnit();
                    
                    //Determine if the shot successfully penetrated (dealt damage) to trigger internal effects
                    $isUnderShield = ($damage > 0);

                    //CALL SYSTEMS PROTECTING FROM DAMAGE HERE! 
                    //Pass true for isUnderShield to indicate this is internal/under-shield damage
                    $systemProtectingDmg = $target->getSystemProtectingFromDamage($shooter, null, $gamedata->turn, $this, $struct, $damageToRepeat, false, $isUnderShield);
                    if($systemProtectingDmg){
                        $effectOfProtection = $systemProtectingDmg->doProtect($gamedata, $fireOrder, $target, $shooter,$this,$struct,$damageToRepeat, 0);
                        $damageToRepeat = $effectOfProtection['dmg'];
                        //$effectiveArmor = $effectOfProtection['armor'];
                    }
                    //Debug::log(json_encode($damageToRepeat));

					$destroyed = false;
					$remHealth = $struct->getRemainingHealth();	
					if($damageToRepeat >= $remHealth) $destroyed = true;
					$damageToMark = min($damageToRepeat, $remHealth);
					$damageEntry = new DamageEntry(-1, $target->id, -1, $fireOrder->turn, $struct->id, $damageToMark, 0, 0, $fireOrder->id, $destroyed, false, "", $this->weaponClass, $fireOrder->shooterid, $this->id);
					$damageEntry->updated = true;
					$struct->damage[] = $damageEntry;
				}
			}
		}//endof function doRepeatDamageOnStructure
		
		/*repeat damage on structure (ignoring armor); 
              system hit will have its armor reduced by 2
              for non-fighter targets
        */

        protected function beforeDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float|null $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): int|float|null{
            //Debug::log(json_encode($damage));
            $this->damageToRepeat = $damage-$armour; //Saved damage amount before any protection from Diffusers/shields etc.
            return $damage;
        }

		protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void
		{
			$target = $ship;
			if(!$target instanceof FighterFlight){
				//reduce armor of system hit
				if (!$system->advancedArmor) { //Advanced Armor prevents armor reduction
					$crit = new ArmorReduced(-1, $target->id, $system->id, "ArmorReduced", $gamedata->turn);
					$crit->updated = true;
					$crit->inEffect = false; //in effect only on next turn
					$system->criticals[] = $crit;
					$crit = new ArmorReduced(-1, $target->id, $system->id, "ArmorReduced", $gamedata->turn);
					$crit->updated = true;
					$crit->inEffect = false; //in effect only on next turn
					$system->criticals[] = $crit;
				}               
				$this->doRepeatDamageOnStructure($fireOrder,$target,$system,$damage, $gamedata);
			}
			parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);            
		}//endof onDamagedSystem
		
		//overkill should return damaged system itself, even if it is destroyed! - necessary for redefined doDamage to work properly
		protected function getOverkillSystem(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, FireOrder $fireOrder, ?TacGamedata $gamedata, ?bool $damageWasDealt, ?int $location = null): ?ShipSystem
		{
			if($damageWasDealt){
				if(!$target instanceof FighterFlight){
					return $system;
				}else{
					return null;
				}
			}else{ //if damage was NOT dealt yet - regular looking for system hit should happen
				return parent::getOverkillSystem($target, $shooter, $system, $fireOrder, $gamedata, $damageWasDealt, $location );
			}
		}//endof function getOverkillSystem
		
		//if damage was already dealt - proceed immediately to melting effect (of overkill) - else regular behavior
		protected function doDamage(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, int|float|null $damage, FireOrder $fireOrder, array|OffsetCoordinate|null $pos, ?TacGamedata $gamedata, int|bool|null $damageWasDealt, ?int $location = null): void
		{
			if($damageWasDealt){
				$this->doRepeatDamageOnStructure($fireOrder,$target,$system,$damage, $gamedata);
			}else{
				parent::doDamage($target, $shooter, $system, $damage, $fireOrder, $pos, $gamedata, $damageWasDealt, $location);
			}			
		}//endof function doDamage
		
		
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(5)+12;   }
        public function setMinDamage(): void{     $this->minDamage = 13 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 17 ;      }

    }//endof class SolarCannon




    class LightParticleBlaster extends LinkedWeapon{
        public ?string $name = "lightParticleBlaster";
        public int|string|null $displayName = "Light Particle Blaster";
        public string $animation = "bolt";
        public array $animationColor = array(230, 115, 0);
	    /*
        public $trailColor = array(230, 115, 0);
        public $animationExplosionScale = 0.10;
        public $projectilespeed = 12;
        public $animationWidth = 2;
        public $trailLength = 10;
*/
        public int|float $intercept = 2;

        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;
		public int $priority = 3;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle"; 
        

        function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots = 2){
            $this->damagebonus = $damagebonus;
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            $this->intercept = $nrOfShots;		


            if ($damagebonus >= 4) $this->priority++; //heavier varieties fire later in the queue
            if ($damagebonus >= 6) $this->priority++;
            if ($damagebonus >= 8) $this->priority++;

            if($nrOfShots === 3){
                $this->iconPath = "pairedParticleGun3.png";
            }

            parent::__construct(0, 1, 0, $startArc, $endArc);

        }

        public function setSystemDataWindow(int|float|null $turn): void{

            //$this->data["Weapon type"] = "Particle";
            //$this->data["Damage type"] = "Standard";

            parent::setSystemDataWindow($turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(3)+$this->damagebonus;   }
        public function setMinDamage(): void{     $this->minDamage = 1+$this->damagebonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 3+$this->damagebonus ;      }

    }



    class LightParticleBeam extends LinkedWeapon{
        public ?string $name = "lightParticleBeam";
        public ?string $iconPath = "lightParticleBeam.png";
        public int|string|null $displayName = "Light Particle Beam";
        public string $animation = "bolt";
        public array $animationColor = array(230, 115, 0);
	    /*
        public $trailColor = array(230, 115, 0);
        public $animationExplosionScale = 0.10;
        public $projectilespeed = 12;
        public $animationWidth = 2;
        public $trailLength = 10;
	*/
	    
        public int $priority = 3;
        public int|float $intercept = 2;

        public int|float|null $loadingtime = 1;
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;

        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle"; 
        
        function __construct(int $startArc, int $endArc, int $damagebonus, int $nrOfShots = 2){
            $this->damagebonus = $damagebonus;
            $this->defaultShots = $nrOfShots;
            $this->shots = $nrOfShots;
            $this->intercept = $nrOfShots;

            if ($damagebonus >= 3) $this->priority++; //heavier varieties fire later in the queue
            if ($damagebonus >= 5) $this->priority++;
            if ($damagebonus >= 7) $this->priority++;
			
            if($nrOfShots === 1){
                $this->iconPath = "lightParticleBeam1.png";
            }
            if($nrOfShots >2){//no special icon for more than 3 linked weapons
                $this->iconPath = "lightParticleBeam3.png";
            }
			
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6)+$this->damagebonus;   }
        public function setMinDamage(): void{     $this->minDamage = 1+$this->damagebonus ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6+$this->damagebonus ;      }

    }



    class HeavyBolter extends Particle{
        public ?string $name = "heavyBolter";
        public int|string|null $displayName = "Heavy Bolter";
        public string $animation = "bolt";
        public array $animationColor = array(204, 122, 0);
	    /*
        public $animationExplosionScale = 0.5;
        public $projectilespeed = 12;
        public $animationWidth = 6;
        public $trailLength = 6;
	*/
	    
        public int $priority = 6;
        public int|float|null $loadingtime = 3;

        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-1, 2, 3); // fighters, <mediums, <capitals


        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int{  
			return 24;   		
		}
        public function setMinDamage(): void{     $this->minDamage = 24 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 24 ;      }
    }
    


    class MediumBolter extends Particle{
        public ?string $name = "mediumBolter";
        public int|string|null $displayName = "Medium Bolter";
        public string $animation = "bolt";
        public array $animationColor = array(204, 122, 0);
	    /*
        public $animationExplosionScale = 0.4;
        public $projectilespeed = 14;
        public $animationWidth = 4;
        public $trailLength = 4;
	*/

	    public int $priority = 6;
        public int|float|null $loadingtime = 2;

        public int|float $intercept = 1;

        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(1, 2, 3); // fighters, <mediums, <capitals


        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int{        return 18;   }
        public function setMinDamage(): void{     $this->minDamage = 18 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 18 ;      }
    }
    
    class LightBolter extends Particle{
        public ?string $name = "lightBolter";
        public int|string|null $displayName = "Light Bolter";
        public string $animation = "bolt";
        public array $animationColor = array(204, 122, 0);
	    /*
        public $animationExplosionScale = 0.3;
        public $projectilespeed = 16;
        public $animationWidth = 3;
        public $trailLength = 3;
	*/
	    
        public int $priority = 5;  
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 1;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(3, 2, 2); // fighters, <mediums, <capitals


        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int{        return 12;   }
        public function setMinDamage(): void{     $this->minDamage = 12 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }
    }
    

    class LightParticleBeamShip extends StdParticleBeam{
        public ?string $name = "lightParticleBeamShip";
        public int|string|null $displayName = "Light Particle Beam";
        public ?string $iconPath = "lightParticleBeamShip.png";
	    /*inherited
        public $animation = "beam";
        public $animationColor = array(255, 153, 51);
        public $trailColor = array(255, 153, 51);
        public $animationExplosionScale = 0.12;
        public $projectilespeed = 12;
        public $animationWidth = 3;
        public $trailLength = 8;

        public $intercept = 2;
        public $loadingtime = 1;
	*/
        public int $priority = 4;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(3, 3, 3); // fighters, <mediums, <capitals

	    /*
        function __construct($armour, $maxhealth, $powerReq, $startArc, $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	*/

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
    }


        /*Belt Alliance version of Mk I Interceptor - identical to EA one, but without EWeb*/
    class BAInterceptorMkI extends Particle{
        public ?string $name = "BAInterceptorMkI";
        public int|string|null $displayName = "BA Interceptor I";
        public ?string $iconPath = "interceptor.png";
        
        public string $animation = "bolt";
        public array $animationColor = array(255, 163, 26);
	    /*
        public $trailColor = array(255, 163, 26);
        public $animationExplosionScale = 0.15;
        public $animationWidth = 1;
            */
	    
        public int $priority = 4;	    
        public int|float $intercept = 3;
        public int|float|null $loadingtime = 1;
  
        public int|float $rangePenalty = 2;
        public array $fireControl = array(6, null, null); // fighters, <mediums, <capitals 
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle";
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 4;
            }
            if ( $powerReq == 0 ){
                $powerReq = 1;
            }	
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+5;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 15 ;      }
        
    }



        /*Belt Alliance version of Interceptor Prototype - identical to EA one, but without EWeb*/
    class BAInterceptorPrototype extends Particle{
        public ?string $name = "BAInterceptorPrototype";
        public int|string|null $displayName = "BA Interceptor Prototype";
        public ?string $iconPath = "interceptor.png";
        
        public string $animation = "bolt";
        public array $animationColor = array(255, 163, 26);
	    /*
        public $trailColor = array(255, 163, 26);
        public $animationExplosionScale = 0.15;
        public $animationWidth = 1;
            */
	    
        public int $priority = 3;	    
        public int|float $intercept = 2;
        public int|float|null $loadingtime = 1;
  
        public int|float $rangePenalty = 2;
        public array $fireControl = array(4, null, null); // fighters, <mediums, <capitals 
        
        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle";
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 4;
            }
            if ( $powerReq == 0 ){
                $powerReq = 1;
            }	
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+3;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 13 ;      }
        
    }



        /*Abbai weapon - Twin Array on steroids and with overheating problems*/
    class QuadArray extends Particle{
        public ?string $name = "quadArray";
        public int|string|null $displayName = "Quad Array";
        public ?string $iconPath = "quadArray.png";
        public string $animation = "bolt";

        public int|float $intercept = 2;
        public int $priority = 4;

        public int|float|null $loadingtime = 1;
        public int|float $guns = 4;
        protected int $originalGuns = 4; //starting number of guns, before any GunLost crits; used to gate the "all guns lost = destroyed" check
        public int|float $rangePenalty = 2;
        public array $fireControl = array(6, 5, 4); // fighters, <mediums, <capitals

        public array $firingModes = array(1=>'4Quad', 2=>'3Triple', 3=>'2Dual', 4=>'1Single', 5=>'Split');

        public bool $canSplitShots = false; //Allows Firing Mode 2 to split shots.
        public array $canSplitShotsArray = array(1=>false, 2=>false, 3=>false, 4=>false, 5=>true  );
        public array $gunsArray = array(1=>4,2=>3,3=>2,4=>1,5=>4);
        protected array $originalGunsArray = array(1=>4,2=>3,3=>2,4=>1,5=>4); //pristine per-mode gun counts; GunLost crits cap gunsArray against this

        //Quad Array uses the standard weapon crit chart PLUS a special 20+ result (GunLost):
        //one of the four guns is destroyed. 25+ adds GunLost on top of ReducedRange+ReducedDamage.
        protected array $possibleCriticals = array(14 => "ReducedRange", 19 => "ReducedDamage", 20 => "GunLost", 25 => array("ReducedRange", "ReducedDamage", "GunLost"));

	    private bool $firedThisTurn = false; //to avoid re-rolling criticals!

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 8;
            }
            if ( $powerReq == 0 ){
                $powerReq = 4;
            }            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "'Split' firing mode can target different enemy units.";
            $this->data["Special"] .= "<br>Overheating: firing 3 or 4 shots gives May Overheat critical(s) next turn. Dual or single shots do not, nor does defensive fire unless 'Split' mode was used.";
            $this->data["Special"] .= "<br>While May Overheat, offensive fire forces a critical roll: +2 per shot fired this turn, and -2 if there is only one May Overheat critical.";
        }

        //Each GunLost critical destroys one of the four guns, capping how many shots ANY firing
        //mode can fire. Caps every gunsArray entry at (originalGuns - gunsLost); modes that already
        //fire fewer than the cap are unaffected. Runs via onConstructed (and setSystemDataWindow);
        //parent::effectCriticals re-derives $guns from the (now capped) gunsArray for the current mode.
        public function effectCriticals(): void{
            $gunsLost = $this->hasCritical("GunLost", false);//count GunLost crits in effect up to the current turn
            $maxGuns = max(0, $this->originalGuns - $gunsLost);
            foreach ($this->originalGunsArray as $mode => $modeGuns){
                $this->gunsArray[$mode] = min($modeGuns, $maxGuns);
            }
            parent::effectCriticals();//apply ReducedRange/ReducedDamage etc. + changeFiringMode -> sets $guns from capped gunsArray.
        }

	//Fire function for Quad Array
	public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{
	// If fires 3 or 4 shots, Quad Array might overheat next turn. Make a crit roll taking into account number of shots fired this turn and last.
	 
		parent::fire($gamedata, $fireOrder);

		 	if ($this->firedThisTurn) return; //Crits already accounted for (if necessary)
			$this->firedThisTurn = true; //To avoid rolling and adding crits for every shot fired, just once.


			$shotsThisTurn = count($this->getFireOrders($gamedata->turn)); //How many shots were fired this turn?, if so roll critical as before:
			$overheatLevel = $this->hasCritical("MayOverheat", $gamedata->turn);//Check for criticals from last turn firing. 		
			
			if(($shotsThisTurn > 0) && ($overheatLevel > 0)){//Check that weapon fired (it should have) and there's at least one 'May Overheat' critical.
			 $this->critRollMod += $shotsThisTurn * 2; // +2 for every shot fired this turn.
			 if ($overheatLevel == 1) $this->critRollMod -= 2; // -2 to crit roll if 3 or fewer shots were fired last turn. 
			 	
			 // Now roll for possible crits this turn. 
 		     $shooter = $gamedata->getShipById($fireOrder->shooterid);
			 $crits = array(); 
			 $crits = $this->testCritical($shooter, $gamedata, $crits);//Added $shooter for ship variable.
			}

		}//end of function Fire

    public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void {
            parent::criticalPhaseEffects($ship, $gamedata);//Some critical effects like Limpet Bore might destroy weapon in this phase

            if($this->isDestroyed()) return;//Quad Array is destroyed, no further action.

            //If every gun has been destroyed by GunLost crits, the whole weapon is destroyed.
            //Runs in Pass 2 of the crit phase (after Pass 1 added all GunLost crits), so multiple
            //GunLost crits scored the same turn are all seen here.
            $gunsLost = $this->hasCritical("GunLost", false);//count GunLost crits in effect up to the current turn
            if($gunsLost >= $this->originalGuns){//all guns gone - destroy the weapon.
                $damageCaused = $this->getRemainingHealth();
                $damageEntry = new DamageEntry(-1, $ship->id, -1, $gamedata->turn, $this->id, $damageCaused, 0, 0, -1, true, false, "", "GunLost");
                $damageEntry->updated = true;
                $this->damage[] = $damageEntry;
                return;//destroyed this turn - skip overheat bookkeeping.
            }

			$shotsThisTurn = count($this->getFireOrders($gamedata->turn)); //How many offensive & defensive shots were fired this turn?

            if($shotsThisTurn == 0) return;//No shots, no further action.            

            $interceptsThisTurn = $this->firedDefensivelyAlready;  //Defensive shots this turn.
            if($this->firingMode != 5) $shotsThisTurn -= $interceptsThisTurn;  //If split mode wasn't used, don't add automated intercepts.                   
		
        //Add any new crits for next turn. 
		if($shotsThisTurn == 4){//Quad 
            $crit1 = new MayOverheat(-1, $ship->id, $this->id, "MayOverheat", $gamedata->turn, $gamedata->turn+1);
            $crit1->updated = true;
            $crit1->newCrit = true; //force save even if crit is not for current turn
            $this->criticals[] =  $crit1;
            //Add second critical when 4 shots are fired.
            $crit2 = clone $crit1;
            $this->criticals[] =  $crit2;
        }else if ($shotsThisTurn == 3){//Triple 
            $crit = new MayOverheat(-1, $ship->id, $this->id, "MayOverheat", $gamedata->turn, $gamedata->turn+1);
            $crit->updated = true;
            $crit->newCrit = true; //force save even if crit is not for current turn
            $this->criticals[] =  $crit;
        }  
    }    
                    
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();
            if ($this->gunsArray != $this->originalGunsArray) {
                $strippedSystem->gunsArray = $this->gunsArray;//send capped per-mode gun counts (GunLost crit) so the client fires/displays the right shot count.
                $strippedSystem->guns = $this->guns;//also send the current-mode count - the client only re-derives guns from gunsArray on a mode change, not at load.
            }
            return $strippedSystem;
        }

    } //endof class QuadArray
	

    class ParticleHammer extends Particle{     
        
        public ?string $name = "particleHammer";
        public int|string|null $displayName = "Particle Hammer";
        public ?string $iconPath = "ParticleHammer.png";

        public string $animation = "bolt";
        public array $animationColor = array(255, 163, 26);   
	    /*
        public $trailColor = array(255, 163, 26);
        public $animationExplosionScale = 0.5;
        public $projectilespeed = 12;
        public $animationWidth = 10;
        */
        public int|float|null $loadingtime = 4;
	    
        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle"; 
        
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-2, 1, 3); // fighters, <mediums, <capitals
        public int $priority = 6;
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 12;
            if ( $powerReq == 0 ) $powerReq = 5;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+15;   }
        public function setMinDamage(): void{     $this->minDamage = 17 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 35 ;      }
        
    }//End of Particle Hammer
	

/*AoG did only Particle Projector. Nexus custom ships use other weights of this line as well.
EDIT: other weapons in the line do indeed exist, on Usuuth ships.
Nonetheless two copies of Particle Projector lines now exist in FV, in customNexus and particle files. They should be have the same properties.
*/
    class ParticleProjector extends Particle{
        public ?string $name = "particleProjector";
        public int|string|null $displayName = "Particle Projector";
        public string $animation = "beam";
        public array $animationColor = array(255, 163, 26);
	    /*
        public $trailColor = array(255, 163, 26);
        public $animationExplosionScale = 0.15;
        public $projectilespeed = 12;
        public $animationWidth = 4;
        public $trailLength = 10;
*/
        public int|float $intercept = 2;
        public int|float|null $loadingtime = 2;
        public int $priority = 4;

        public int|float $rangePenalty = 1;
        public array $fireControl = array(1, 2, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 6;
            if ( $powerReq == 0 ) $powerReq = 1;		
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 1)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 14 ;      }
    }

    class HvyParticleProjector extends Particle{        
        public ?string $name = "hvyParticleProjector";
        public int|string|null $displayName = "Heavy Particle Projector";
        public ?string $iconPath = "HeavyParticleProjector.png";
        public string $animation = "beam";
        public array $animationColor = array(255, 163, 26);    
	    /*
        public $trailColor = array(255, 163, 26);
        public $animationExplosionScale = 0.4;
        public $projectilespeed = 15;
        public $animationWidth = 4;
        */
        public int|float $intercept = 1;
        
        public int|float|null $loadingtime = 3;
        
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(-1, 2, 3); // fighters, <mediums, <capitals
        public int $priority = 6;
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 8;
            if ( $powerReq == 0 ) $powerReq = 3;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+8;   }
        public function setMinDamage(): void{     $this->minDamage = 10 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 28 ;      }
        
    }//End of Heavy Particle Projector
    
	
    class LightParticleProjector extends Particle{        
        public ?string $name = "lightParticleProjector";
        public int|string|null $displayName = "Light Particle Projector";
        public ?string $iconPath = "LightParticleProjector.png";       
        public string $animation = "trail";
        public array $animationColor = array(255, 163, 26);  
	    /*
        public $trailColor = array(255, 163, 26);
        public $animationExplosionScale = 0.15;
        public $projectilespeed = 12;
        public $animationWidth = 1;
        public $trailLength = 5;
        */
        public int|float|null $loadingtime = 1;
        public int|float $intercept = 2;
        
        public int|float $rangePenalty = 2;
        public array $fireControl = array(3, 2, 2); // fighters, <mediums, <capitals
        public int $priority = 4;
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            if ( $maxhealth == 0 ) $maxhealth = 3;
            if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6)+4;   }
        public function setMinDamage(): void{     $this->minDamage = 5 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10 ;      }
        
    }//End of Light Particle Projector

    
 //New version that switches to Pulse damage against fighters - DK Dec 25  
class PentagonArray extends Raking{
	public ?string $name = "PentagonArray";
	public int|string|null $displayName = "Pentagon Array";
	public ?string $iconPath = "PentagonArray.png";
	public string $animation = "bolt";
	//public $animation = "laser"; //by the fluff it's five LPBs firing a hail of bolts, but damage is rolled and resolved as a single raking attack - so beam animation seems more appropriate
	public array $animationColor = array(255, 153, 51);
    public int|float $animationExplosionScale = 0.2; //The potential damage makes this a bit too big, set manually

	public array $rakes = array();
	public int $priority = 6; //light Raking weapon, effectively
	public int|float|null $loadingtime = 1;
	public int|float $rangePenalty = 1; //-1 per hex
	public array $fireControl = array(3, 3, 3); // fighters, <mediums, capitals
	public int|float $intercept = 5; //interception of -5
		
	public array $firingModes = array(1=>'Raking'); //Actually switch to Pulse against fighters!

	public string $damageType = "Raking"; //Actually switch to Pulse against fighters!
	public string $weaponClass = "Particle";

    public int|float $grouping = 0;
    public int|float $maxpulses = 5;
    public int $rof = 1;
    private bool $targetedFighters = false; //tracks if fighters were targetd for damage roll.
    private array $fighterArmourIgnored = array(); //Tracks armour already dealt with when doing pulse damage to fighters

	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		if ( $maxhealth == 0 ) $maxhealth = 8;
		if ( $powerReq == 0 ) $powerReq = 5;
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}

	public function getRakeSize(): int{
			$rakesize = array_shift($this->rakes);
			$rakesize = max(1,$rakesize);//return 1 if no rakes remain
			return $rakesize;
	}

	public function rollPulses(int|float|null $turn, int|float|null $needed, int|float $rolled): int|float{
		return 5; //Always 5 pulses/rakes against fighters
	}

    public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{
        $target = $gamedata->getShipById($fireOrder->targetid);        
        if($target instanceof FighterFlight){
            $this->damageType = 'Pulse';
            $this->targetedFighters = true;                        
        }

        parent::fire($gamedata, $fireOrder);
    }    

	public function getDamage(?FireOrder $fireOrder): int|float{
        $damage = 0;
        if($this->targetedFighters){
            $damage = Dice::d(10);
        }else{
            $this->rakes = array();
            for ($i = 0; $i < 5; $i++) $this->rakes[] = Dice::d(10);
            //Expert Anticipator (OFFICERS_PLAN.md Stage 23): six rakes rolled, the lowest dropped - his rules' own example
            $this->rakes = Dice::keepBest($this->rakes, 10);
            $damage = array_sum($this->rakes);
        }
		return $damage;
	}			

	protected function doDamage(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, int|float|null $damage, FireOrder $fireOrder, array|OffsetCoordinate|null $pos, ?TacGamedata $gamedata, int|bool|null $damageWasDealt, ?int $location = null): void
    {
		if ($system->getRemainingHealth() > 0) { //Vree Structure systems are considered not there despite not being formally destroyed
            $damage = floor($damage);//make sure damage is a whole number, without fractions!
            $armour = $this->getSystemArmourComplete($target, $system, $gamedata, $fireOrder, $pos); //handles standard and Adaptive armor, as well as Advanced armor and weapon class modifiers
			// ...if armor-related modifications are needed, they should extend appropriate method (Complete or Base, as Adaptive should not be affected)
			// ...and doDamage should always call Complete


            //armor may be ignored for some reason... usually because of Raking mode :)
            $armourIgnored = 0;
            $fighterArmourIgnored = 0;
            if (isset($fireOrder->armorIgnored[$system->id])) {
                $armourIgnored = $fireOrder->armorIgnored[$system->id];
                $armour = $armour - $armourIgnored;
            }

            //Against fighters we have to keep a separate tracker since it hits in Pulse mode. 	
            if ($target instanceof FighterFlight) {		
                if (isset($this->fighterArmourIgnored[$system->id])) {		
                    $fighterArmourIgnored = $this->fighterArmourIgnored[$system->id];
                    $armour = $armour - $fighterArmourIgnored;          
                }        
            }     

            $armour = max($armour, 0);

			//returned array: dmgDealt, dmgRemaining, armorPierced	
			$damage = $this->beforeDamagedSystem($target, $system, $damage, $armour, $gamedata, $fireOrder);
			$effects = $system->assignDamageReturnOverkill($target, $shooter, $this, $gamedata, $fireOrder, $damage, $armour, $pos, $damageWasDealt); //Also applies armor pierced for sustained shots  - DK 02.25
			$this->onDamagedSystem($target, $system, $effects["dmgDealt"], $effects["armorPierced"], $gamedata, $fireOrder);//weapons that do effects on hitting something
			$damage = $effects["dmgRemaining"];
			if ($this->damageType == 'Raking'){ //note armor already pierced so further rakes have it easier. All Sustained weapons are currently raking, so they can use standard method here - DK
				$armourIgnored = $armourIgnored + $effects["armorPierced"]; 
				$fireOrder->armorIgnored[$system->id] = $armourIgnored;
			}			

            if ($target instanceof FighterFlight) {	 //note armor for the separate fighter tracker - DK
				$fighterArmourIgnored = $fighterArmourIgnored + $effects["armorPierced"]; 
				$this->fighterArmourIgnored[$system->id] = $fighterArmourIgnored;
			}	

            $damageWasDealt = true; //actual damage was done! might be relevant for overkill allocation
        }

        if (($damage > 0) || (!$damageWasDealt)) {//overkilling!
            $overkillSystem = $this->getOverkillSystem($target, $shooter, $system, $fireOrder, $gamedata, $damageWasDealt, $location);
            if ($overkillSystem != null)
                $this->doDamage($target, $shooter, $overkillSystem, $damage, $fireOrder, $pos, $gamedata, $damageWasDealt, $location);
        }

    } //function doDamage

		
	public function setMinDamage(): void{
		$this->minDamage = 5;
	}

	public function setMaxDamage(): void{
		$this->maxDamage = 50;
	}

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		$this->data["Special"] = "Causes always 5 rakes, each dealing 1d10 damage.";
		$this->data["Special"] .= "<br>Against fighters weapon deals damage in Pulse mode, with 5 pulses causing 1d10 damage each."; 
	}    

} //end of class PentagonArray

/* //OLD VERSION - Keep until I'm sure new version works ok!	
class PentagonArray extends Raking{
	public $name = "PentagonArray";
	public $displayName = "Pentagon Array";
	public $iconPath = "PentagonArray.png";
	//public $animation = "bolt";
	public $animation = "laser"; //by the fluff it's five LPBs firing a hail of bolts, but damage is rolled and resolved as a single raking attack - so beam animation seems more appropriate
	public $animationColor = array(255, 153, 51);

	public $rakes = array();
	public $priority = 8; //light Raking weapon, effectively
	public $loadingtime = 1;
	public $rangePenalty = 1; //-1 per hex
	public $fireControl = array(3, 3, 3); // fighters, <mediums, <capitals
	public $intercept = 5; //interception of -5
		
	public $firingModes = array(1=>'Raking');

	public $damageType = "Raking"; 
	public $weaponClass = "Particle";

	function __construct($armour, $maxhealth, $powerReq, $startArc, $endArc){
		if ( $maxhealth == 0 ) $maxhealth = 8;
		if ( $powerReq == 0 ) $powerReq = 5;
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}

	public function getRakeSize(){
			$rakesize = array_shift($this->rakes);
			$rakesize = max(1,$rakesize);//return 1 if no rakes remain
			return $rakesize;
	}

	public function getDamage($fireOrder){
		$this->rakes = array();
		$damage = 0;
		$rake = Dice::d(10);
		$damage+=$rake;
		$this->rakes[] = $rake;
		$rake = Dice::d(10);
		$damage+=$rake;
		$this->rakes[] = $rake;
		$rake = Dice::d(10);
		$damage+=$rake;
		$this->rakes[] = $rake;
		$rake = Dice::d(10);
		$damage+=$rake;
		$this->rakes[] = $rake;
		$rake = Dice::d(10);
		$damage+=$rake;
		$this->rakes[] = $rake;

		return $damage;
	}			
		
	public function setMinDamage(){
		$this->minDamage = 5;
	}

	public function setMaxDamage(){
		$this->maxDamage = 50;
	}

	public function setSystemDataWindow($turn){
		parent::setSystemDataWindow($turn);
		$this->data["Special"] = "Causes always 5 rakes, each dealing 1d10 damage.";
		$this->data["Special"] .= "<br>Can sweep multiple fighters, but single rake will not overkill into another fighter."; //simplification, every rake should be assigned separately - but FV wouldn't actually recognize benefit of spreading damage among multiple fighters unless toughness+armor>=10 (eg. Tzymm and larger)
	}

	//if target is fighter and damage was already dealt (eg. it's overkill):
	// - account for rake size (single rake cannot overkill)
	// - account for shields (again - separate fighter is NOT same shield pierced)
	protected function doDamage($target, $shooter, $system, $damage, $fireOrder, $pos, $gamedata, $damageWasDealt, $location = null)
    {
		if ($damageWasDealt && ($target instanceof FighterFlight)) {
			//account for proper rake size
			$acceptedDamage = 0;
			$tryingDamage = 0;
			for($i=4;$i>=0;$i--){//starting with last possible rake and going backwards 
				if (isset($this->rakes[$i])){
					$tryingDamage += $this->rakes[$i];
					if ($tryingDamage <= $damage){ //damage fits remaining rakes
						$acceptedDamage = $tryingDamage;
					} else {//too much!
						$tryingDamage = 1000; //just in case
						break; //don't check further rakes, obviously
					}
				}
			}			
			$damage = $acceptedDamage; //this much damage fits remaining rake sizes! any more was part of rake already allocated to previous fighter
			//account for target fighter's shields (and similar damage-reducing mechanisms that affect entire shot)
			$damage -= $target->getDamageMod($shooter, $pos, $gamedata->turn, $this);
			$damage = max(0,$damage);
		}
		//then standard :)
		parent::doDamage($target, $shooter, $system, $damage, $fireOrder, $pos, $gamedata, $damageWasDealt, $location );
    } //function doDamage

	//this weapon CAN overkill into another fighter in flight!
	protected function getOverkillSystem($target, $shooter, $system, $fireOrder, $gamedata, $damageWasDealt, $location = null){
		if ($target instanceof FighterFlight){//if target is fighter flight (usually no overkill), overkill into another fighter instead
			$newTarget = $target->getHitSystem($shooter, $fireOrder, $this, $gamedata, $location);
			return $newTarget;
		}else{ //standard
			return parent::getOverkillSystem($target, $shooter, $system, $fireOrder, $gamedata, $damageWasDealt, $location);
		}
	}

} //end of class PentagonArray
*/
	
	
	
class ParticleAccelerator extends Raking{
		public ?string $name = "ParticleAccelerator";
        public int|string|null $displayName = "Particle Accelerator";
        public ?string $iconPath = "ParticleAccelerator.png";
	
        public string $animation = "laser";
        public array $animationColor = array(255, 163, 26);
	/*
		public $animationExplosionScale = 0.25;
		public $animationWidth = 4;
		public $animationWidth2 = 0.3;
        */
        public int|float $intercept = 2;
		public int $priority = 8; //light Raking		
		
        public int|float|null $loadingtime = 1;
		public int|float|null $normalload = 2;
		
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(2, 4, 4);

        public string $damageType = "Raking";
		public string $weaponClass = "Particle";
		public array $firingModes = array( 1 => "Raking");

	 	public function getInterceptRating(int|float|null $turn): int{
			if ($this->turnsloaded == 1)
			{
				return 2;
			}
			else
			{
				return 1;
			}
		}

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 8;
			if ( $powerReq == 0 ) $powerReq = 8;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);   
			$this->data["Special"] = "Can fire accelerated ROF for less damage:";  
			$this->data["Special"] .= "<br> - 1 turn: 1d10+6, intercept -10"; 
			$this->data["Special"] .= "<br> - 2 turns: 2d10+14, intercept -5"; 
		}
	
		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->turnsloaded){
            	case 0:
            	case 1:
                	return Dice::d(10)+6;
			    	break;
            	default:
                	return Dice::d(10,2)+14;
			    	break;
        	}
		return null; }

 		public function setMinDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->minDamage = 7 ;
                    break;
                default:
                    $this->minDamage = 16 ;  
                    break;
            }
		}
             
        public function setMaxDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->maxDamage = 16 ;
                    break;
                default:
                    $this->maxDamage = 34 ;  
                    break;
            }
		}

		public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->data = $this->data;
			$strippedSystem->minDamage = $this->minDamage;
			$strippedSystem->minDamageArray = $this->minDamageArray;
			$strippedSystem->maxDamage = $this->maxDamage;
			$strippedSystem->maxDamageArray = $this->maxDamageArray;				
			return $strippedSystem;
		}

}//end of class Particle Accelerator
	

//Custome weapon for Abraxas Gaim Campaign
class BoltAccelerator extends Raking{
		public ?string $name = "BoltAccelerator";
        public int|string|null $displayName = "Bolt Accelerator";
        public ?string $iconPath = "BoltAccelerator.png";
	
        public string $animation = "bolt";
        public array $animationColor = array(255, 163, 26);
	/*
		public $animationExplosionScale = 0.25;
		public $animationWidth = 4;
		public $animationWidth2 = 0.3;
        */
        public int|float $intercept = 3;
		public int $priority = 8; //light Raking		
		
        public int|float|null $loadingtime = 1;
		public int|float|null $normalload = 3;
		
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(1, 3, 5);

        public string $damageType = "Standard";
		public string $weaponClass = "Particle";
		public array $firingModes = array( 1 => "Standard");

	 	public function getInterceptRating(int|float|null $turn): int{
			if ($this->turnsloaded == 1)
			{
				return 3;
			}
			else if ($this->turnsloaded == 2)
			{
				return 2;
			} 
			else{
				return 1;
			}
		}

    public function calculateRangePenalty(int|float $distance): int|float
    {
			if ($this->turnsloaded == 1)
			{
				return 1;
			}
			else if ($this->turnsloaded == 2)
			{
				return 0.5;
			} 
			else{
				return 0.33;
			}
    }

		function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){ //maxhealth and power reqirement are fixed; left option to override with hand-written values
			if ( $maxhealth == 0 ) $maxhealth = 9;
			if ( $powerReq == 0 ) $powerReq = 7;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);   
			$this->data["Special"] = "Can fire accelerated ROF for less damage:";  
			$this->data["Special"] .= "<br> - 1 turn: 11 damage, intercept -5"; 
			$this->data["Special"] .= "<br> - 2 turns: 17 damage, intercept -10";
			$this->data["Special"] .= "<br> - 3 turns: 23 damage, intercept -15"; 			 
		}
	
		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->turnsloaded){
            	case 0:
            	case 1:
                	return 11;
			    	break;
            	case 2:
                	return 17;
			    	break;			    	
            	default:
                	return 23;
			    	break;
        	}
		return null; }

 		public function setMinDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->minDamage = 11 ;
                    break;
                case 2:
                    $this->minDamage = 17 ;
                    break;                    
                default:
                    $this->minDamage = 24 ;  
                    break;
            }
		}
             
        public function setMaxDamage(): void{
            switch($this->turnsloaded){
                case 1:
                    $this->maxDamage = 11 ;
                    break;
                case 2:
                    $this->maxDamage = 17 ;
                    break;                    
                default:
                    $this->maxDamage = 24 ;  
                    break;
            }
		}

		public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->data = $this->data;
			$strippedSystem->minDamage = $this->minDamage;
			$strippedSystem->minDamageArray = $this->minDamageArray;
			$strippedSystem->maxDamage = $this->maxDamage;
			$strippedSystem->maxDamageArray = $this->maxDamageArray;				
			return $strippedSystem;
		}

}//end of class Heavy Bolt Accelerator	
	
//Torata fighter weapon - with OPTIONAL ability of a powerful antiship shot if armed for two turns.	
class LightParticleAccelerator extends LinkedWeapon{		
		public ?string $name = "LightParticleAccelerator";
		public int|string|null $displayName = "Light Particle Accelerator";
		public ?string $iconPath = "LightParticleAccelerator.png";
		public string $animation = "trail";
		public array $trailColor = array(255, 163, 26);
	/*
		public $animationColor = array(255, 163, 26);
		public $animationExplosionScaleArray = array(1=>0.10, 2=>0.15);
		public $animationWidthArray = array(1=>2, 2=>3);
		public $trailLengthArray = array(1=>10, 2=>15);
        */
		
        public int|float|null $loadingtime = 1;
		public int|float|null $normalload = 2;
		
        public array $loadingtimeArray = array(1=>1, 2=>2);
		public int|float|null $shots = 2;
		public int|float $defaultShots = 2;
		public int|float $intercept = 2;
		public int|string|null $firingMode = 1;
		public array $firingModes = array(1 =>'Standard', 2=>'Charged');
		
		public array $priorityArray = array(1=>3, 2=>6); //standard shot is very light, but charged almost equals Gatling Pulse Cannon (and LPA is twin-linked...)
	    public int|float $rangePenalty = 2;
        public array $fireControlArray = array(1=>array(0, 0, 0), 2=>array(-4, 0, 2) );
		
		public string $damageType = "Standard";
		public string $weaponClass = "Particle";  

		function __construct(int $startArc, int $endArc, int $nrOfShots = 2){
			$this->defaultShots = $nrOfShots;
			$this->shots = $nrOfShots;
			$this->intercept = $nrOfShots;
			parent::__construct(0, 1, 0, $startArc, $endArc);
		}	

		public function setSystemDataWindow(int|float|null $turn): void{
			parent::setSystemDataWindow($turn);   
			$this->data["Special"] = "If not fired for one turn, can fire a charged shot:";  
			$this->data["Special"] .= "<br> - Standard: 1d6+2"; 
			$this->data["Special"] .= "<br> - Charged (alternate mode!): 2d6+4, with -20/0/10 fire control (i.e. optimised for ships)"; 
			$this->data["Special"] .= "<br>REMINDER: as an Accelerator weapon, it will not be used for interception unless specifically ordered to do so!"; 
		}
		
	
		public function getDamage(?FireOrder $fireOrder): int|float|null{
        	switch($this->firingMode){ 
            	case 1:
                	return Dice::d(6)+2;
			    			break;
            	case 2:
            	   	return Dice::d(6,2)+4;
			    			break;
        	}
		return null; }

		public function setMinDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->minDamage = 3;
								break;
						case 2:
								$this->minDamage = 6;
								break;
				}
				$this->minDamageArray[$this->firingMode] = $this->minDamage;
		}							
		
		public function setMaxDamage(): void{
				switch($this->firingMode){
						case 1:
								$this->maxDamage = 8;
								break;
						case 2:
								$this->maxDamage = 16;
								break;
				}
				$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
		}
		
		public function stripForJson(): stdClass{
			$strippedSystem = parent::stripForJson();
			$strippedSystem->data = $this->data;
			$strippedSystem->minDamage = $this->minDamage;
			$strippedSystem->minDamageArray = $this->minDamageArray;
			$strippedSystem->maxDamage = $this->maxDamage;
			$strippedSystem->maxDamageArray = $this->maxDamageArray;				
			return $strippedSystem;
		}			
}//end of class Light Particle Accelerator	


    class LightParticleBolt extends Particle{
        public ?string $name = "LightParticleBolt";
        public int|string|null $displayName = "Light Particle Bolt";
   		public ?string $iconPath = "LightParticleBolt.png";
        public string $animation = "trail";
        public array $animationColor = array(255, 163, 26);
	    /*
        public $animationExplosionScale = 0.2;
        public $projectilespeed = 16;
        public $animationWidth = 2;
        public $trailLength = 2;
	*/
        public int $priority = 5;

        public int|float|null $loadingtime = 1;

        public int|float $intercept = 1;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(2, 2, 1); // fighters, <mediums, <capitals


        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
        if ( $maxhealth == 0 ) $maxhealth = 3;
		if ( $powerReq == 0 ) $powerReq = 1;
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 3 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }
    }	
	

class UnreliableTwinArray extends TwinArray{

    public ?string $name = "UnreliableTwinArray";
    public int|string|null $displayName = "Unreliable Twin Array";
    public ?string $iconPath = "twinArray.png";

	protected $misfire3;

    public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		$this->data["Special"] = "This Twin Array is prone to misfires."; 
		$this->data["Special"] .= "<br>10% chance of misfire and doing no damage."; 
	}
	
	public function getDamage(?FireOrder $fireOrder): int|float{
		$misfire3 = Dice::d(10,1);
		if ($misfire3 == 1) {
			$fireOrder->pubnotes .= "<br> Weapon misfire! No damage.";
			return (Dice::d(10)+4) * 0;
		}else{
			return Dice::d(10)+4;
		}
	}
	public function setMinDamage(): void{		$this->minDamage = 5;	}
	public function setMaxDamage(): void{		$this->maxDamage = 14;	}
	
} //endof class UnreliableTwinArray
	

class TelekineticCutter extends Raking{
    public ?string $name = "TelekineticCutter";
    public int|string|null $displayName = "Telekinetic Cutter";
    public ?string $iconPath = "TelekineticCutter.png";
        	    
	public string $animation = "laser";
    public array $animationColor = array(204, 102, 0);

    public int|float $intercept = 4;
    public int|float|null $loadingtime = 1;
    public int $priority = 6;
    public int|float $guns = 2;
    
    public int|float $rangePenalty = 0.33;
    public array $fireControl = array(4, 4, 4); // fighters, <mediums, <capitals

    public string $damageType = "Raking"; 
    public string $weaponClass = "Particle";
    public array $firingModes = array( 1 => "Normal", 2=> "Split");
    public bool $canSplitShots = false; //Allows Firing Mode 2 to split shots.
    public array $canSplitShotsArray = array(1=>false, 2=>true );        
        
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
		if ( $maxhealth == 0 ) $maxhealth = 12;
		if ( $powerReq == 0 ) $powerReq = 4;
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
	}

    public function setSystemDataWindow(int|float|null $turn): void{			
        parent::setSystemDataWindow($turn);   
        $this->data["Special"] = "Can use 'Split' Firing Mode to target different enemy units.";
    }

    public function getDamage(?FireOrder $fireOrder): int|float{ return Dice::d(10, 4);   }
    public function setMinDamage(): void{     $this->minDamage = 4 ;      }
    public function setMaxDamage(): void{     $this->maxDamage = 40 ;      }

}//endof TelekineticCutter	


class MinorThoughtPulsar extends LinkedWeapon{
    public ?string $name = "MinorThoughtPulsar";
    public int|string|null $displayName = "Minor Thought Pulsar";
    public ?string $iconPath = "MinorThoughtPulsar.png";

    public string $damageType = "Standard"; 
    public string $weaponClass = "Particle"; 
	    
    public string $animation = "bolt";
    public array $animationColor = array(204, 102, 0);
        
	public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!

    public int|float $intercept = 1; //weapon can (..probably...) intercept at default rules... probably intended as a single shot of -2/-3 - but in FV these shots are separate, so that's a lot of separate -1s
    public int|float|null $loadingtime = 1;
	public int|float $guns = 2;

    public int|float $rangePenalty = 2; //-2/hex
    public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
    public int $priority = 5; 

	public int|string|null $firingMode = 1;	
    public array $firingModes = array( 1 => "RoF", 2 => "Damage", 3 => "Hitchance", 4 => "1Combo1",  5 => "2Combo2");

	public int|float $bonusDamageShots = 0;//Effectively a counter for shots.
	public bool $specialHitChanceCalculation = true;    

    function __construct(int $startArc, int $endArc, int $shots=1){
        $this->shots = $shots;
        $this->defaultShots = $shots;
        parent::__construct(0, 1, 0, $startArc, $endArc);
    }

	private function getSpareThrust(BaseShip $ship, TacGamedata $gamedata): int|float{
		$thrustUsed = 0;
		
		foreach($ship->movement as $shipMove){ //Update position and facing. Assume handled in order.			
			if($shipMove->turn != $gamedata->turn) continue; //Only interested in this turn.

            foreach ($shipMove->assignedThrust as $i=>$value){
				if (empty($value))
					continue;
					
				if ($ship instanceof FighterFlight){ //Check if fighter, just in case weapon ends up on a ship.
					$thrustUsed += $value;
				}					
			}
		}
			
		return $thrustUsed;
	}//endof getSpareThrust


    public function beforeFiringOrderResolution(TacGamedata $gamedata): void{

      $firingOrders = $this->getFireOrders($gamedata->turn);
    	
      $originalFireOrder = null;
              foreach ($firingOrders as $fireOrder) { 
              	   if ($fireOrder->type == 'normal') { 
                    $originalFireOrder = $fireOrder;
                    break; //no need to search further
                    }
				}    			
				
        if($originalFireOrder==null) return; //no appropriate fire order, end of work

		$ship = $this->getUnit();
		$target = $gamedata->getShipById($originalFireOrder->targetid);

		$freeThrust = $ship->freethrust; //Should be 16.
		$thrustUsed = $this->getSpareThrust($ship, $gamedata);	//16 - used
		$thrustForBoost = $freeThrust - $thrustUsed;
		if($thrustForBoost < 3) return; //Not enough spare thrust to do anything, no boosts.
		$noOfBoosts = (int)floor($thrustForBoost/3);	//Divide remaining thrust by 3, rounded down = max steps affordable.

		//NEW: free thrust allocation. The client React menu (MinorThoughtPulsarMenu) encodes the
		//player's chosen allocation into the order's notes as "MTP|<hit5>|<shots>|<dmg5>" where
		//  hit5  = the % bonus shown in the menu, in multiples of 5; each 5 = one 3-thrust step = +2 OB
		//  shots = extra shots, +1 per step
		//  dmg5  = extra damage in multiples of 5; each 5 = one 3-thrust step = +5 damage
		//Each step costs 3 spare thrust. The server is authoritative: we re-derive the affordable
		//step budget ($noOfBoosts) from real spare thrust and CLAMP the requested allocation to it,
		//dropping damage first, then shots, then hit chance if the client over-allocated (tampering
		//or thrust that changed after the allocation was set).
		$alloc = $this->parseBoostNotes($originalFireOrder->notes);

		$hitSteps  = intdiv($alloc['hit5'], 5);   //each = +2 OB
		$shotSteps = $alloc['shots'];             //each = +1 shot
		$dmgSteps  = intdiv($alloc['dmg5'], 5);   //each = +5 damage (via bonusDamageShots)

		//Clamp to the affordable budget: drop hit chance, then damage, then shots.
		$requested = $hitSteps + $shotSteps + $dmgSteps;
		if($requested > $noOfBoosts){
			$overspend = $requested - $noOfBoosts;
			$trim = min($overspend, $hitSteps);  $hitSteps  -= $trim; $overspend -= $trim;
			$trim = min($overspend, $dmgSteps);  $dmgSteps  -= $trim; $overspend -= $trim;
			$trim = min($overspend, $shotSteps); $shotSteps -= $trim; $overspend -= $trim;
			error_log("MinorThoughtPulsar: allocation trimmed to fit thrust budget (had $requested steps, budget $noOfBoosts) on ship {$ship->id} weapon {$this->id}.");
		}

		//Damage boosts a SINGLE shot by +5 each and is NOT cumulative, so the number of damage
		//steps cannot exceed the number of shots that will actually fire (base guns + extra shots).
		//The client caps this too; this is the authoritative backstop.
		$totalShots = $this->guns + $shotSteps;
		if($dmgSteps > $totalShots) $dmgSteps = $totalShots;

		//Apply hit chance: +2 OB per step (matches the old per-boost hit value).
		$OBBoost = $hitSteps * 2;
		$this->fireControl[0] += $OBBoost;
		$this->fireControl[1] += $OBBoost;
		$this->fireControl[2] += $OBBoost;

		//Apply extra shots: one cloned fire order per step.
		for($i = 0; $i < $shotSteps; $i++){
			$this->createNewFireOrder($ship, $target, $gamedata, $originalFireOrder);
		}

		//Apply extra damage: +5 per step, consumed one-per-shot in getDamage().
		$this->bonusDamageShots += $dmgSteps;

	}//endof beforeFiringOrderResolution

	/* Parse the client's "MTP|<hit5>|<shots>|<dmg5>" notes payload into an allocation array.
	 * Returns zeroed allocation if the notes are absent/foreign (e.g. an old client). */
	private function parseBoostNotes(string $notes): array{
		$out = array('hit5' => 0, 'shots' => 0, 'dmg5' => 0);
		if(!is_string($notes) || strpos($notes, 'MTP') !== 0) return $out;
		$segs = explode('|', $notes);
		$out['hit5']  = isset($segs[1]) ? max(0, (int)$segs[1]) : 0;
		$out['shots'] = isset($segs[2]) ? max(0, (int)$segs[2]) : 0;
		$out['dmg5']  = isset($segs[3]) ? max(0, (int)$segs[3]) : 0;
		return $out;
	}

	/* --- OLD firing-mode preset distribution (replaced by free thrust allocation above,
	 *     kept for reference). Distributed $noOfBoosts across shots/damage/hitchance using
	 *     preset priorities selected via the firingMode. Superseded by the MTP notes payload.

		$this->changeFiringMode($originalFireOrder->firingMode);//Change Firing Mode, just in case.

			switch($this->firingMode){

				case 1: //Prioritise RoF then hitchance

					if($noOfBoosts < 3){
						$newShots = $noOfBoosts;
						for($i = 0; $i < $newShots; $i++){
							$this->createNewFireOrder($ship, $target, $gamedata, $originalFireOrder);
						}
					}else{
						$newShots = 2;//Create extra two shots to max 4.
						for($i = 0; $i < $newShots; $i++){
							$this->createNewFireOrder($ship, $target, $gamedata, $originalFireOrder);
						}

						$OBBoost = max(0, $noOfBoosts-$newShots) * 2;//Dump any remaining into hitchance, ensure not a minus.
						$this->fireControl[0] += $OBBoost;
						$this->fireControl[1] += $OBBoost;
						$this->fireControl[2] += $OBBoost;
					}
					break;


				case 2: //Priortise Damage then hitchance

					if($noOfBoosts < 3){
						$this->bonusDamageShots += $noOfBoosts; //First two boosts go into Damage.
					}else{
						$this->bonusDamageShots += 2; //First two boosts go into Damage.
						$OBBoost = max(0, $noOfBoosts-2) * 2;//Dump any remaining into hitchance, ensure not a minus.

						$this->fireControl[0] += $OBBoost;
						$this->fireControl[1] += $OBBoost;
						$this->fireControl[2] += $OBBoost;
					}
					break;


				case 3: //Prioritise only Hitchance

					$OBBoost = $noOfBoosts * 2;//Dump all into hitchance.

						$this->fireControl[0] += $OBBoost;
						$this->fireControl[1] += $OBBoost;
						$this->fireControl[2] += $OBBoost;

					break;


				case 4://Prioritise Damage, Shots then Hitchance

					if($noOfBoosts <= 1){//1 boost
						$this->bonusDamageShots += 1; //Boost damage of first shot.
					}else if($noOfBoosts == 2){//2 boosts
						$this->bonusDamageShots += 1; //Split first two boosts go into damage and an extra shot.
						$this->createNewFireOrder($ship, $target, $gamedata, $originalFireOrder);//Then add extra shot
					}else if($noOfBoosts == 3){//3 boosts
						$this->bonusDamageShots += 2; //First two boosts go into damage.
						$this->createNewFireOrder($ship, $target, $gamedata, $originalFireOrder);//Then add extra shot(3)
					}else if($noOfBoosts == 4){//4 boosts
						$this->createNewFireOrder($ship, $target, $gamedata, $originalFireOrder);//Add extra shot(3)
						$this->bonusDamageShots += 3; //Then three boosts into damage.
					}else{//5 or more Boosts
						$this->createNewFireOrder($ship, $target, $gamedata, $originalFireOrder);//Add extra shot
						$this->bonusDamageShots += 3; //Then three boosts into damage.
						$OBBoost = 1*2;//Dump remaining into hitchance, ensure not a minus.

						$this->fireControl[0] += $OBBoost;
						$this->fireControl[1] += $OBBoost;
						$this->fireControl[2] += $OBBoost;
					}
					break;


				case 5://Prioritise Shots, and Damage equally.

					if($noOfBoosts <= 1){//1 boost - extra shot(3)
						$this->createNewFireOrder($ship, $target, $gamedata, $originalFireOrder);
					}else if($noOfBoosts == 2){//2 boosts
						$this->bonusDamageShots += 1; //Split first two boosts into damage and an extra shot.
						$this->createNewFireOrder($ship, $target, $gamedata, $originalFireOrder);
					}else if($noOfBoosts == 3){//3 boosts
						$this->bonusDamageShots += 1; //First boosts goes into damage.
						$newShots = 2; //Then create two extra shots
						for($i = 0; $i < $newShots; $i++){
							$this->createNewFireOrder($ship, $target, $gamedata, $originalFireOrder);
						}
					}else if($noOfBoosts == 4){//4 boosts
						$this->bonusDamageShots += 2; //Two boosts go into damage.
						$newShots = 2;//Then create two extra shots
						for($i = 0; $i < $newShots; $i++){
							$this->createNewFireOrder($ship, $target, $gamedata, $originalFireOrder);
						}
					}else{//5 of more Boosts
						$this->bonusDamageShots += 3; //Three boosts go into damage.
						$newShots = 2;//Then create two extra shots
						for($i = 0; $i < $newShots; $i++){
							$this->createNewFireOrder($ship, $target, $gamedata, $originalFireOrder);
						}
					}
					break;


				default://Same as Case 1.
					if($noOfBoosts < 3){
						// Create a new FireOrders
						$newShots = $noOfBoosts;
						for($i = 0; $i < $newShots; $i++){
							$this->createNewFireOrder($ship, $target, $gamedata, $originalFireOrder);
						}
					}else{
						$newShots = 2;
						for($i = 0; $i < $newShots; $i++){
							$this->createNewFireOrder($ship, $target, $gamedata, $originalFireOrder);
						}

						$OBBoost = max(0, $noOfBoosts-$newShots) * 2;//Dump any remaining into hitchance, ensure not a minus.
						$this->fireControl[0] += $OBBoost;
						$this->fireControl[1] += $OBBoost;
						$this->fireControl[2] += $OBBoost;
					}
					break;

			}
	--- end OLD firing-mode preset distribution --- */

	public function createNewFireOrder(?BaseShip $ship, ?BaseShip $target, TacGamedata $gamedata, $originalFireOrder): void{
		
		$newFireOrder = new FireOrder(
		    -1, "normal", $ship->id, $target->id,
		    $this->id, -1, $gamedata->turn, $originalFireOrder->firingMode, 
		    0, 0, 1, 0, 0, // needed, rolled, shots, shotshit, intercepted
		    0, 0, $this->weaponClass, -1 // X, Y, damageclass, resolutionorder
		);        

		$newFireOrder->addToDB = true;
		$this->fireOrders[] = $newFireOrder;			
	}

        
    public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Spend Thrust left after Movement to improve it, 3 Thrust per step - allocate freely in the firing menu:";
			$this->data["Special"] .= "<br> - Hit Chance: +2 OB (~+10% to hit) per 3 Thrust.";
			$this->data["Special"] .= "<br> - Shots: +1 shot per 3 Thrust.";
			$this->data["Special"] .= "<br> - Damage: +5 per 3 Thrust, max one per shot fired.";
			$this->data["Special"] .= "<br>Propagate to flight: copies the allocation to every Minor Thought Pulsar in the flight.";
    }

    public function getDamage(?FireOrder $fireOrder): int|float{
		$damage = Dice::d(6,1)+ 5;

	    if($this->bonusDamageShots > 0){
	    	$damage +=5;
	    	$this->bonusDamageShots -= 1;
	    }

	    return $damage;
    }
    
    public function setMinDamage(): void{     $this->minDamage = 6 ;      }
    public function setMaxDamage(): void{     $this->maxDamage = 11 ;      }

	public function stripForJson(): stdClass{
		$strippedSystem = parent::stripForJson();
		$strippedSystem->data = $this->data;		
		$strippedSystem->guns = $this->guns;		
		return $strippedSystem;
	}

}//endof MinorThoughtPulsar	
	
	
	      
    class AdvParticleBlastGun extends Particle{
        public ?string $name = "AdvParticleBlastGun";
        public int|string|null $displayName = "Advanced Particle Blast Gun";
        public ?string $iconPath = "AdvPartBlastGun.png";
        public string $animation = "bolt";

		public int $factionAge = 4;//Ancient weapon, which sometimes has consequences!

        public int|float $intercept = 4;

        public int|float|null $loadingtime = 1;
        public int|float $guns = 2;
        public int $priority = 6;

        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(2, 3, 5); // fighters, <mediums, <capitals

        public array $firingModes = array( 1 => "Normal", 2=> "Split");
        public bool $canSplitShots = false; //Allows Firing Mode 2 to split shots.
        public array $canSplitShotsArray = array(1=>false, 2=>true );
        public array $startArcArray = array();
        public array $endArcArray = array();
        public bool $splitArcs = false; //two arcs live at once when the ctor is given a second pair - see Weapon::$startArcArray

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, $startArc2 = null, $endArc2 = null){
            if ( $maxhealth == 0 ) $maxhealth = 16;
            if ( $powerReq == 0 ) $powerReq = 7;

            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function setSystemDataWindow(int|float|null $turn): void{			
            parent::setSystemDataWindow($turn);   
            $this->data["Special"] = "Can use 'Split' Firing Mode to target different enemy units.";
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+15;   }
        public function setMinDamage(): void{     $this->minDamage = 17 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 35 ;      }

    }




    class SolarBlaster extends Particle{
        public ?string $name = "SolarBlaster";
        public int|string|null $displayName = "Solar Blaster";
        public ?string $iconPath = "SolarBlaster.png";

		public int $factionAge = 4;//Ancient weapon, which sometimes has consequences!
	    
        public string $animation = "bolt";
        public array $animationColor = array(204, 204, 0);
	    public int|float $animationExplosionScale = 0.5;//re-scaled automatically in constructor!

        public int $priority = 6;

        public int|float|null $loadingtime = 1;

        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(2, 5, 5); // fighters, <mediums, <capitals

        public string $damageType = "Standard"; 
        public string $weaponClass = "Particle"; 
        public bool $noOverkill = true; // The damage of a solar cannon does not overkill.
		public array $firingModes = array( 1 => "Melt"); 
        private int|float $damageToRepeat = 0;
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);   	    
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
			$this->data["Special"] .= "Damage scored is repeated on appropriate Structure.";
		
		$this->animationExplosionScale = $this->dynamicScale(0,2);//scale weapon using double damage output - as base damage output is low-ish, but it's repeated on Structure for overall impressive total
        }
		
		/*actually repeating damage scored on appropriate Structure*/
		private function doRepeatDamageOnStructure(FireOrder $fireOrder,?BaseShip $target,?ShipSystem $systemHit, int|float|null $damage, ?TacGamedata $gamedata): void{
            //Debug::log(json_encode($damageToRepeat));
            $damageToRepeat = $this->damageToRepeat;

			if(!$target instanceof FighterFlight){
				$struct = null;
				if($systemHit instanceof Structure){
					$struct = $systemHit;
				}else{
					$struct = $target->getStructureSystem($systemHit->location);
				}
                if($struct && (!$struct->isDestroyed())){
                    $shooter = $this->getUnit();
                    
                    //Determine if the shot successfully penetrated (dealt damage) to trigger internal effects
                    $isUnderShield = ($damage > 0);

                    //CALL SYSTEMS PROTECTING FROM DAMAGE HERE! 
                    //Pass true for isUnderShield to indicate this is internal/under-shield damage
                    $systemProtectingDmg = $target->getSystemProtectingFromDamage($shooter, null, $gamedata->turn, $this, $struct, $damageToRepeat, false, $isUnderShield);
                    if($systemProtectingDmg){
                        $effectOfProtection = $systemProtectingDmg->doProtect($gamedata, $fireOrder, $target, $shooter,$this,$struct,$damageToRepeat, 0);
                        $damageToRepeat = $effectOfProtection['dmg'];
                        //$effectiveArmor = $effectOfProtection['armor'];
                    }
                    //Debug::log(json_encode($damageToRepeat));

					$destroyed = false;
					$remHealth = $struct->getRemainingHealth();	
					if($damageToRepeat >= $remHealth) $destroyed = true;
					$damageToMark = min($damageToRepeat, $remHealth);
					$damageEntry = new DamageEntry(-1, $target->id, -1, $fireOrder->turn, $struct->id, $damageToMark, 0, 0, $fireOrder->id, $destroyed, false, "", $this->weaponClass, $fireOrder->shooterid, $this->id);
					$damageEntry->updated = true;
					$struct->damage[] = $damageEntry;
				}
			}
		}//endof function doRepeatDamageOnStructure
		
        protected function beforeDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float|null $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): int|float|null{
            //Debug::log(json_encode($damage));
            $this->damageToRepeat = $damage-$armour; //Saved damage amount before any protection from Diffusers/shields etc.
            return $damage;
        }

		protected function onDamagedSystem(?BaseShip $ship, ?ShipSystem $system, int|float $damage, int|float $armour, ?TacGamedata $gamedata, FireOrder $fireOrder): void
		{
			$target = $ship;
			if(!$target instanceof FighterFlight){
				$this->doRepeatDamageOnStructure($fireOrder,$target,$system,$damage, $gamedata);
			}
			parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);            
		}//endof onDamagedSystem
		
		//overkill should return damaged system itself, even if it is destroyed! - necessary for redefined doDamage to work properly
		protected function getOverkillSystem(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, FireOrder $fireOrder, ?TacGamedata $gamedata, ?bool $damageWasDealt, ?int $location = null): ?ShipSystem
		{
			if($damageWasDealt){
				return null;
			}
			return parent::getOverkillSystem($target, $shooter, $system, $fireOrder, $gamedata, $damageWasDealt, $location );
		}//endof function getOverkillSystem
		
		//if damage was already dealt - proceed immediately to melting effect (of overkill) - else regular behavior
		protected function doDamage(?BaseShip $target, ?BaseShip $shooter, ?ShipSystem $system, int|float|null $damage, FireOrder $fireOrder, array|OffsetCoordinate|null $pos, ?TacGamedata $gamedata, int|bool|null $damageWasDealt, ?int $location = null): void
		{
			if($damageWasDealt){
				$this->doRepeatDamageOnStructure($fireOrder,$target,$system,$damage, $gamedata);
			}else{
				parent::doDamage($target, $shooter, $system, $damage, $fireOrder, $pos, $gamedata, $damageWasDealt, $location);
			}			
		}//endof function doDamage
        
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3)+20;   }
        public function setMinDamage(): void{     $this->minDamage = 23 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 50 ;      }

    }//endof class SolarBlaster

	
?>

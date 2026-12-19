<?php declare(strict_types=1);

    class Matter extends Weapon
    {	    
        public bool $noOverkill = true;//Matter weapons do not overkill
    	public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Matter"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!  
        public int $priority = 9;     //most Matter weapons are best fired late in the queue, when systems are already stripped by other weapons
	    	    
        public string $animation = "bolt";
        public array $animationColor = array(250, 250, 190);
	    
        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc)
        {
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

		//Matter ignores armor! - now this is hadled by defromault routines, $weaponClass= 'Matter' is enough
	/*no need due to noOverkill trait
        protected function getOverkillSystem($target, $shooter, $system, $pos, $fireOrder, $gamedata)
        {
            return null;
        }
	*/

        public function setSystemDataWindow(int|float|null $turn): void
        {
            //$this->data["Weapon type"] = "Matter";
            //$this->data["Damage type"] = "Standard";
            parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Ignores armor, does not overkill.";
        }
    } //endof class Matter



    class MatterCannon extends Matter
    {
        public ?string $name = "matterCannon";
        public int|string|null $displayName = "Matter Cannon";
	    /*
        public $animation = "trail";
        public $animationColor = array(250, 250, 190);
        public $projectilespeed = 25;
        public $animationWidth = 4;
        public $animationExplosionScale = 0.20;
        */
	    
        public int|float|null $loadingtime = 2;
		
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(-2, 3, 3); // fighters, <mediums, <capitals 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc)
        {
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 2)+2;   }
        public function setMinDamage(): void{     $this->minDamage = 4 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 22 ;      }
    }
    

    class HeavyRailGun extends Matter
    {
        public ?string $name = "heavyRailGun";
        public int|string|null $displayName = "Heavy Railgun";
        public ?string $iconPath = "HeavyRailgun.png";
	    /*
        public $animation = "trail";
        public $animationColor = array(250, 250, 190);
        public $projectilespeed = 20;
        public $animationWidth = 6;
        public $animationExplosionScale = 0.30;
*/
        public int|float|null $loadingtime = 4;

        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(-3, 2, 2); // fighters, <mediums, <capitals

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 5)+7;   }
        public function setMinDamage(): void{     $this->minDamage = 12 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 57 ;      }    
    }
    

    class RailGun extends Matter
    {
        public ?string $name = "railGun";
        public int|string|null $displayName = "Railgun";
        public ?string $iconPath = "Railgun.png";
	    /*
        public $animation = "trail";
        public $animationColor = array(250, 250, 190);
        public $projectilespeed = 25;
        public $animationWidth = 5;
        public $animationExplosionScale = 0.25;
        */
        public int|float|null $loadingtime = 3;
		
        public int|float $rangePenalty = 0.5;
        public array $fireControl = array(-3, 2, 2); // fighters, <mediums, <capitals
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{  return Dice::d(10, 3)+3;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 33 ;      }    
    }
    

    class LightRailGun extends Matter
    {
        public ?string $name = "lightRailGun";
        public int|string|null $displayName = "Light Railgun";
        public ?string $iconPath = "LightRailgun.png";
	    /*
        public $animation = "trail";
        public $animationColor = array(250, 250, 190);
        public $projectilespeed = 30;
        public $animationWidth = 4;
        public $animationExplosionScale = 0.20;
	*/
	    
        public int $priority = 5;    //small enough damage that it's worth firing earlier - together with regular Medium weapons, I think    
        public int|float|null $loadingtime = 2;
		
        public int|float $rangePenalty = 1.0;
        public array $fireControl = array(3, 2, 0); // fighters, <mediums, <capitals
        
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
    	public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+5;   }
        public function setMinDamage(): void{     $this->minDamage = 6 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 15 ;      }    
    }
    


    class MassDriver extends Matter
    {
        public ?string $name = "massDriver";
        public int|string|null $displayName = "Mass Driver";
	    /*
        public $animation = "trail";
        public $animationColor = array(250, 250, 190);
        public $projectilespeed = 10;
        public $animationWidth = 6;
        public $animationExplosionScale = 0.90;
	*/
		public bool $noInterceptDegradation = true;
        public bool $targetsImmobile = true;
        
        public int|float|null $loadingtime = 4;
		
        public int|float $rangePenalty = 0.17;
        public array $fireControl = array(null, null, 2); // fighters, <mediums, <capitals 

	    public function setSystemDataWindow(int|float|null $turn): void{ 
		parent::setSystemDataWindow($turn);
		if (!isset($this->data["Special"])) {
			$this->data["Special"] = '';
		}else{
			$this->data["Special"] .= '<br>';
		}
		$this->data["Special"] .= "Weapon misses automatically except vs Speed 0 Enormous units. "     
			."<br>Weapon also misses automatically if launching unit speed is > 0. "  
			."<br>If weapon hits target, it always damages structure."
			."<br>Weapon can be intercepted without degradation (like ballistics)."; 
	}	    

	    
	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void{ //auto-miss if restrictions not met
		$canHit = true;
		$pubnotes = '';
		
		$shooter = $gamedata->getShipById($fireOrder->shooterid);
		$target = $gamedata->getShipById($fireOrder->targetid);
		
		if(!$target->Enormous){	$canHit=false; $pubnotes.= ' Target is not Enormous. '; }
		if($target->getSpeed()>0){ $canHit=false; $pubnotes.= ' Target speed >0. '; }
		if($shooter->getSpeed()>0){ $canHit=false; $pubnotes.= ' Shooter speed >0. '; }
			
		if($canHit){
			parent::calculateHitBase($gamedata, $fireOrder);
		}else{ //accurate targeting with this weapon not possible!
			$fireOrder->needed = 0;
        		$fireOrder->notes = 'ACCURATE FIRING CRITERIA NOT MET';
			$fireOrder->pubnotes .= $pubnotes;   
        		$fireOrder->updated = true;
		}
	}
	    
	    
	//The ALLOCATION strategy only - Weapon::damage() is the entry point and adds the Chameleon
	//mirror pass (D3) around whichever strategy the weapon uses.
	protected function damageOneSheet(?BaseShip $target, BaseShip $shooter, FireOrder $fireOrder, TacGamedata $gamedata, int|float $damage, bool $forcePrimary = false): void{ //always hit Structure...
		if ($target->isDestroyed()) return;
		$tmpLocation = $fireOrder->chosenLocation;	

		$system = $target->getStructureSystem($tmpLocation);
		if ($system == null || $system->isDestroyed()) $system = $target->getStructureSystem(0);//facing Structure nonexistent, go to PRIMARY
		if ($system == null || $system->isDestroyed()) return; //PRIMARY Structure nonexistent also
		$this->doDamage($target, $shooter, $system, $damage, $fireOrder, null, $gamedata, $tmpLocation);
	}	    
	    	    
	    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 8)+ 60;   }
        public function setMinDamage(): void{     $this->minDamage = 68 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 140 ;      }
    } //end of Mass Driver


    class GaussCannon extends MatterCannon
    {
        public ?string $name = "gaussCannon";
        public int|string|null $displayName = "Gauss Cannon";
	    /*
        public $animation = "trail";
        public $animationColor = array(250, 250, 190);
        public $projectilespeed = 28;
        public $animationWidth = 4;
        public $animationExplosionScale = 0.20;
        public $trailLength = 8;
        */
	    
        public int|float|null $loadingtime = 2;        
        public int|float $rangePenalty = 1;
        public array $fireControl = array(-3, 1, 2); // fighters, <mediums, <capitals 

        function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc)
        {
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1)+10;   }
        public function setMinDamage(): void{     $this->minDamage = 11 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 20 ;      }
    }


    class HeavyGaussCannon extends GaussCannon{
        public ?string $name = "heavyGaussCannon";
        public int|string|null $displayName = "Heavy Gauss Cannon";
	    /*
        public $animation = "trail";
        public $animationColor = array(250, 250, 190);
        public $projectilespeed = 25;
        public $animationWidth = 5;
        public $animationExplosionScale = 0.30;
        public $trailLength = 12;
        */
        public int|float|null $loadingtime = 3;
        
        public int|float $rangePenalty = 0.66;
        public array $fireControl = array(-2, 2, 3); // fighters, <mediums, <capitals 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 3)+10;   }
        public function setMinDamage(): void{     $this->minDamage = 13;      }
        public function setMaxDamage(): void{     $this->maxDamage = 40 ;      }
	}


    class RapidGatling extends Matter{
        public ?string $name = "rapidGatling";
        public int|string|null $displayName = "Rapid Gatling Railgun";
        public ?string $iconPath = "rapidGatling.png";
	    /*
        public $animation = "trail";
        public $trailColor = array(225, 255, 150);
        public $animationColor = array(225, 225, 150);
        public $projectilespeed = 16;
        public $animationWidth = 2;
        public $trailLength = 40;
        public $animationExplosionScale = 0.15;
	*/
        public int|float $guns = 2;
        public int|float $intercept = 1;
        public int|float|null $loadingtime = 1;
        public bool $ballisticIntercept = true;
        public int $priority = 5; //low damage, worth firing early!
        
        public int|float $rangePenalty = 2;
        public array $fireControl = array(4, 2, 0); // fighters, <mediums, <capitals 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
			if (!isset($this->data["Special"])) {
				$this->data["Special"] = '';
			}else{
				$this->data["Special"] .= '<br>';
			}
            $this->data["Special"] .= "Can intercept ballistic weapons only.";
        }
	    
        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(6, 2);   }
        public function setMinDamage(): void{     $this->minDamage = 2 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 12 ;      }
    }
    

    class OrieniGatlingRG extends RapidGatling{
    	/*RapidGatling's predecessor*/ 
        public int|string|null $displayName = "Gatling Railgun";
    	public int|float $guns = 1;
	    /*
    	function __construct($armour, $maxhealth, $powerReq, $startArc, $endArc)
        {
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage($fireOrder){        return Dice::d(6, 2);   }
        public function setMinDamage(){     $this->minDamage = 2 ;      }
        public function setMaxDamage(){     $this->maxDamage = 12 ;      }
	*/
    }

    
	/*Orieni fighter weapon*/
    class PairedGatlingGun extends LinkedWeapon{
        public ?string $name = "pairedGatlingGun";
        protected int $reloadable = 6;     //Hangar Ops: reloads 1/turn while docked, cap = starting ammo (+EXT_AMMO)
        public int|string|null $displayName = "Paired Gatling Guns";
        public string $animation = "trail";
        public array $animationColor = array(250, 250, 190);
	    /*
        public $projectilespeed = 24;
        public $animationWidth = 2;
        public $trailLength = 12;
        public $animationExplosionScale = 0.15;
	*/
	    
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;
        public int $ammunition = 6;        
        public int|float|null $loadingtime = 1;
	    
		/* multi-mode ammo use tests 	
        public $firingModes = array(
            1 => "First",
            2 => "Second"
        );
		*/
		
        public int|float $intercept = 2;
        public bool $ballisticIntercept = true;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;
	    
	    public bool $noOverkill = true;	    
	    public int $priority = 4;//more or less equivalent of d6+4, due to Matter properties
	    
	    public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Matter"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!  
	  

        function __construct(int $startArc, int $endArc){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }        
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Ignores armor, does not overkill.";
            $this->data["Special"] .= "<br>Can intercept ballistic weapons only.";
            $this->data["Ammunition"] = $this->ammunition;
        }

        public function getSystemArmourStandard(BaseShip $target, ShipSystem $system, TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos=null): int{
            return 0; //Matter ignores armor!
        }

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }


       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
        	//debug::log("fire function");
            parent::fire($gamedata, $fireOrder);

			$ship = $gamedata->getShipById($fireOrder->shooterid);
            $this->ammunition--;//Deduct round just fired!			
			//Now need to remove Enhancement bonuses from saved ammo count, as these will be re-added in onConstructed()			
			foreach ($ship->enhancementOptions as $enhancement) {
			    $enhID = $enhancement[0];
				$enhCount = $enhancement[2];		        
				if($enhCount > 0) {		            
			        if ($enhID == 'EXT_AMMO') $this->ammunition -= $enhCount;     	
				}
			}		
			Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);			
			
        }
    
        public function getDamage(?FireOrder $fireOrder): int|float{
            $dmg = Dice::d(6, 1);
            return $dmg;
        }
        public function setMinDamage(): void{     $this->minDamage = 1;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6;      }

    }

	/*Orieni assault shuttle weapon*/
    class LtGatlingGun extends LinkedWeapon{
        public ?string $name = "LtGatlingGun";
        protected int $reloadable = 6;     //Hangar Ops: reloads 1/turn while docked, cap = starting ammo (+EXT_AMMO)
        public int|string|null $displayName = "Light Gatling Gun";
        public ?string $iconPath = "LightGatlingGun.png";
        public string $animation = "trail";
        public array $animationColor = array(250, 250, 190);
	    
        public int|float|null $shots = 1;
        public int|float $defaultShots = 1;
        public int $ammunition = 6;        
        public int|float|null $loadingtime = 1;
		
        public int|float $intercept = 1;
        public bool $ballisticIntercept = true;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;
	    
	    public bool $noOverkill = true;	    
	    public int $priority = 4;//more or less equivalent of d6+4, due to Matter properties
	    
	    public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Matter"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!  

        function __construct(int $startArc, int $endArc){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }        
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Ignores armor, does not overkill.";
            $this->data["Special"] .= "<br>Can intercept ballistic weapons only.";
            $this->data["Ammunition"] = $this->ammunition;
        }

        public function getSystemArmourStandard(BaseShip $target, ShipSystem $system, TacGamedata $gamedata, FireOrder $fireOrder, array|OffsetCoordinate|null $pos=null): int{
            return 0; //Matter ignores armor!
        }

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }

       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
        	//debug::log("fire function");
            parent::fire($gamedata, $fireOrder);

			$ship = $gamedata->getShipById($fireOrder->shooterid);
            $this->ammunition--;//Deduct round just fired!			
			//Now need to remove Enhancement bonuses from saved ammo count, as these will be re-added in onConstructed()			
			foreach ($ship->enhancementOptions as $enhancement) {
			    $enhID = $enhancement[0];
				$enhCount = $enhancement[2];		        
				if($enhCount > 0) {		            
			        if ($enhID == 'EXT_AMMO') $this->ammunition -= $enhCount;     	
				}
			}		
			Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $this->ammunition, $gamedata->turn);			
			
        }
    
        public function getDamage(?FireOrder $fireOrder): int|float{
            $dmg = Dice::d(6, 1);
            return $dmg;
        }
        public function setMinDamage(): void{     $this->minDamage = 1;      }
        public function setMaxDamage(): void{     $this->maxDamage = 6;      }

    }

   class MatterGun extends PairedGatlingGun{
	   /*Belt Alliance fighter weapon, with limited ammo - poorer cousin of Orieni fighter weapon*/
        public ?string $name = "MatterGun";
        public int|string|null $displayName = "Matter Gun";  
	    public ?string $iconPath = 'pairedGatlingGun.png';
        protected int $reloadable = 6;     //Hangar Ops: reloads 1/turn while docked, cap = starting ammo (+EXT_AMMO)	   
		public int $priority = 3; //equivalent of d6+2, due to Matter properties
        public int|float $intercept = 0; //Specifically stated it can't intercept in rules
	  
        public function getDamage(?FireOrder $fireOrder): int|float{ //d6-1, minimum 1
            $dmg = Dice::d(6, 1) -1;
			$dmg = max(1,$dmg);
            return $dmg;
        }
		public function setMinDamage(): void{     $this->minDamage = 1;      }
        public function setMaxDamage(): void{     $this->maxDamage = 5;      }
    }


//New Version of Grome Flak Cannon which is more Tabletop Accurate - DK - April 2024
class GromeFlakCannon extends Weapon{ 
    public ?string $name = "GromeFlakCannon";
    public int|string|null $displayName = "Flak Cannon";
	public  ?string $iconPath = "FlakCannon.png";

	 public string $animation = "bolt";
    public array $animationColor = array(255, 250, 230);
    public int|float $animationExplosionScale = 0.5;
        
    public int $priority = 1;
	//public $uninterceptableArray = array(1=>false, 2=>true);
	//public $doNotInterceptArray = array(1=>false, 2=>true);
    public int|float $intercept = 3;
    public bool $freeintercept = true; //can intercept fire directed at different unit
    public bool $freeinterceptspecial = true; //has own custom routine for deciding whether third party interception is legal
    public int|float|null $loadingtime = 1;
	public bool $canInterceptUninterceptable = true;

	//public $rangeArray = array(1=>0, 2=>100); //let's put maximum range here, but generous one
    //public $rangePenaltyArray = array(1=>2, 2=>0);
    public int|float $rangePenalty = 2;    
    //public $fireControlArray = array( 1=>array(4, null, null), 2=>array(0, 0, 0)); // fighters, <mediums, <capitals 
    public array $fireControl = array(4, null, null); // fighters, <mediums, <capitals 	
	//public $firingModes = array(1=>'Anti-Fighter', 2=>'Defensive');
	public array $firingModes = array(1=>'Anti-Fighter');    
	//public $damageTypeArray = array(1=>'Flash', 2=>'Standard');
	public string $damageType = 'Flash';    
    //public $weaponClassArray = array(1=>'Matter', 2=>'Matter'); //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	
    public string $weaponClass = 'Matter'; //(first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!	    
	protected bool $autoHit = false;//To show 100% hit chance in front end.    
	//protected $autoHitArray = array(1=>false, 2=>true); //To show 100% hit chance in front end.   
	
    function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
			if ( $maxhealth == 0 ) $maxhealth = 4;
            if ( $powerReq == 0 ) $powerReq = 2;            
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
    }

	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
			$this->data["Special"] = "Intercepts all shots from an enemy ship automatically if not fired.";
			$this->data["Special"] .= "<br>Will also automatically intercept for friendly units. Must have friendly and enemy unit in arc and have friendly unit within 5 hexes.";
			$this->data["Special"] .= "<br>Can intercept uninterceptable weapons at 50% effectiveness, but not when intercepting for other units.";			
			//$this->data["Special"] .= "<br>Can also be MANUALLY targeted to intercept specific units in Defensive firing mode";
			//$this->data["Special"] .= "<br>In this mode it will automatically hit and intercept all fire from targeted ship at the Flak Cannon-firing ship (except ballistics).";
	}


	public function calculateHitBase(?TacGamedata $gamedata, FireOrder $fireOrder): void{
			$this->changeFiringMode($fireOrder->firingMode);  //needs to be outside the switch routine

			switch($this->firingMode){
				case 1:
		
				parent::calculateHitBase($gamedata, $fireOrder);
				break;
		
			case 2: 		
				//hit chance always 100 - so it always hits and is correctly animated
				$fireOrder->needed = 100; //auto hit!
				$fireOrder->updated = true;

				//while we're at it - we may add appropriate interception orders!	
				if ($fireOrder->targetid >= 0) {//actual target is chosen...				
				$targetShip = $gamedata->getShipById($fireOrder->targetid);
				$allOrders = $targetShip->getAllFireOrders($gamedata->turn);
				
					foreach($allOrders as $subOrder) {
						if (($subOrder->type == 'normal') && ($subOrder->targetid == $fireOrder->shooterid) ){ //something is firing at protected unit - except ballistics!
							$subWeapon = $targetShip->getSystemById($subOrder->weaponid);
							if(!$subWeapon->doNotIntercept){//just those that outright cannot be intercepted - like ramming or mass driver - will not be affected
								$subOrder->totalIntercept += $this->getInterceptionMod($gamedata, $subOrder);//50% effectiveness for lasers etc handled here.
								$subOrder->numInterceptors++;
							}
						}
					}		
				}
				break;
			}
	}//endof function calculateHitBase
  

	public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void { 

			switch($this->firingMode){
				case 1:
					parent::fire($gamedata, $fireOrder);
					break;
				//Leave old manual method for legacy games
				case 2:
					$shooter = $gamedata->getShipById($fireOrder->shooterid);
					$movement = $shooter->getLastTurnMovement($fireOrder->turn);
					$posLaunch = $movement->position;//at moment of launch!!!		
					$rolled = Dice::d(100);
					$fireOrder->rolled = $rolled; ///and auto-hit ;)
					$fireOrder->shotshit++;
					$fireOrder->pubnotes .= "<br>Interception applied to all weapons on target unit that are firing at Flak Cannon-firing ship. ";

					$fireOrder->rolled = max(1, $fireOrder->rolled);//Marks that fire order has been handled, just in case it wasn't marked yet!
					TacGamedata::$lastFiringResolutionNo++;    //note for further shots
					$fireOrder->resolutionOrder = TacGamedata::$lastFiringResolutionNo;//mark order in which firing was handled!

					break;
			}
	} //endof function fire
    
			
	public function canFreeInterceptShot(?TacGamedata $gamedata, FireOrder $fireOrder, ?BaseShip $shooter, ?BaseShip $target, ?BaseShip $interceptingShip, ?ShipSystem $firingWeapon): bool{
			$distance = mathlib::getDistanceHex($interceptingShip, $target);
			if ($distance > 5) return false;//target must be within 5 hexes			
			if ($firingWeapon->uninterceptable) return false; //Cannot free intercept lasers etc.  Only matters for first shot.
            if ($target instanceof Terrain) return false;
								
			//both source and target of fire must be in arc
			//first check target
			$targetBearing = $interceptingShip->getBearingOnUnit($target);
			if (!mathlib::isInArc($targetBearing, $this->startArc, $this->endArc)) return false;
			//check on source - launch hex for ballistics, current position for direct fire
			$sourceBearing = $firingWeapon->getIncomingBearing($interceptingShip, $fireOrder, $gamedata);
			if (!mathlib::isInArc($sourceBearing, $this->startArc, $this->endArc)) return false;
						
			return true;
			
	}//endof function canFreeInterceptShot


	public function getInterceptionMod(TacGamedata $gamedata, FireOrder $fireOrder): int|float{
		
		$interceptMod = parent::getInterceptionMod($gamedata, $fireOrder);

        $shooter = $gamedata->getShipById($fireOrder->shooterid);
        $firingweapon = $shooter->getSystemById($fireOrder->weaponid);		

		if($firingweapon->uninterceptable) $interceptMod = $interceptMod/2;	//It is marked uninterceptable e.g. lasers 50 % effectiveness.	
		
		return $interceptMod;
	}
	
	
	//on weapon being ordered to intercept - note which shot (fireorder, actually) was intercepted and intercept others at same target!
	public function fireDefensively(TacGamedata $gamedata, FireOrder $intercepted): void //Gamedata and a fireOrder passed.
	{		
        $shooter = $gamedata->getShipById($intercepted->shooterid);
		$ship = $this->getUnit();      					

		$allOrders = $shooter->getAllFireOrders($gamedata->turn);
		
			foreach($allOrders as $subOrder) {
				//Now intercept everything else fired by Shooter at protected unit - but not original shot!								
				if (($subOrder->targetid == $intercepted->targetid) && ($subOrder->id != $intercepted->id) ){ 
					$subWeapon = $shooter->getSystemById($subOrder->weaponid);
					if(!$subWeapon->doNotIntercept){//Can be intercepted e.g. not Ramming / Mass Driver.
							if(!$subWeapon->uninterceptable){//Not marked uninterceptable, no further checks.		
								$subOrder->totalIntercept += $this->getInterceptionMod($gamedata, $subOrder);
								$subOrder->numInterceptors++;						
							}else{//It is marked uninterceptable e.g. lasers
								if($subOrder->targetid == $ship->id){ //Has shooter targeted ship with the Flak Cannon e.g. Not free intercept!, if so intercept at 50% effectiveness.
									$subOrder->totalIntercept += $this->getInterceptionMod($gamedata, $subOrder);//50% effectiveness handled here.
									$subOrder->numInterceptors++;
								}
							}
					}					
				}
			}					
	}//endof function fireDefensively	

    public function getDamage(?FireOrder $fireOrder): int|float|null{ 
		switch($this->firingMode){
			case 1:
		return Dice::d(10, 1)+2; //Anti-fighter shot
				break;	

			case 2:
				return 0; //Manual intercept
				break;
		}
	return null; }
	
    public function setMinDamage(): void{ 
		switch($this->firingMode){
			case 1:
				$this->minDamage = 3; //Anti-fighter shot
				break;	
			case 2: //Leave old manual method for legacy games
				$this->minDamage = 0; //Manual intercept
				break;
		}
		$this->minDamageArray[$this->firingMode] = $this->minDamage;
	}
	
    public function setMaxDamage(): void{
		switch($this->firingMode){
			case 1:
				$this->maxDamage = 12; //Anti-fighter shot
				break;	
			case 2: //Leave old manual method for legacy games
				$this->maxDamage = 0; //Manual intercept
				break;
		}
		$this->maxDamageArray[$this->firingMode] = $this->maxDamage;
	}

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            //$strippedSystem->autoHit = $this->autoHit;
            //$strippedSystem->autoHitArray = $this->autoHitArray;                                       
            return $strippedSystem;
		}

}	//endof class GromeFlakCannon


	/*Grome fighter weapon*/
class SlugCannon extends LinkedWeapon{
        public ?string $name = "SlugCannon";
        protected int $reloadable = 6;     //Hangar Ops: reloads 1/turn while docked, cap = starting ammo (+EXT_AMMO)
        public int|string|null $displayName = "Slug Cannon";
        public string $animation = "trail";
        public array $animationColor = array(250, 250, 190);
	    /*
        public $projectilespeed = 24;
        public $animationWidth = 2;
        public $trailLength = 12;
        public $animationExplosionScale = 0.15;
	*/
        public int|float|null $shots = 2;
        public int|float $defaultShots = 2;
        public int $ammunition = 6;
	    public ?string $iconPath = 'pairedGatlingGun.png';
        
        public int|float|null $loadingtime = 1;

        public int|float $intercept = 2; //"fighter mounted railgun" - and these don't generally intercept... more advanced Orieni designs can intercept ballistics, so let's allow that here too, as guidelines aren't clear...
        public bool $ballisticIntercept = true;

        public int|float $rangePenalty = 2;
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals
        private int|float $damagebonus = 0;
	    
	    public bool $noOverkill = true;
	    
	    public int $priority = 3;//equivalent of d6+4, due to Matter properties 
		
	    public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    	public string $weaponClass = "Matter"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!  

        function __construct(int $startArc, int $endArc){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

        public function stripForJson(): stdClass {
            $strippedSystem = parent::stripForJson();    
            $strippedSystem->ammunition = $this->ammunition;           
            return $strippedSystem;
        }
	    
        public function setSystemDataWindow(int|float|null $turn): void{
            parent::setSystemDataWindow($turn);
            $this->data["Special"] = "Ignores armor, does not overkill.";
            $this->data["Special"] .= "<br>Can intercept ballistic weapons only.";
            $this->data["Ammunition"] = $this->ammunition;
        }

	    /*no longer needed
        public function getSystemArmourStandard($target, $system, $gamedata, $fireOrder, $pos=null){
            return 0; //Matter ignores armor!
        }
	*/

        public function setAmmo(int $firingMode, int $amount): void{
            $this->ammunition = $amount;
        }

       public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{ //note ammo usage
        	//debug::log("fire function");
            parent::fire($gamedata, $fireOrder);

			$ship = $gamedata->getShipById($fireOrder->shooterid);
			$ammo = $this->ammunition;
            $ammo--;//Deduct round just fired!			
			//Now need to remove Enhancement bonuses from saved ammo count, as these will be re-added in onConstructed()			
			foreach ($ship->enhancementOptions as $enhancement) {
			    $enhID = $enhancement[0];
				$enhCount = $enhancement[2];		        
				if($enhCount > 0) {		            
			        if ($enhID == 'EXT_AMMO') $ammo -= $enhCount;     	
				}
			}		
			Manager::updateAmmoInfo($fireOrder->shooterid, $this->id, $gamedata->id, $this->firingMode, $ammo, $gamedata->turn);
        }
    
        public function getDamage(?FireOrder $fireOrder): int{        return 3;   }
        public function setMinDamage(): void{     $this->minDamage = 3;      }
        public function setMaxDamage(): void{     $this->maxDamage = 3;      }

}  //end SlugCannon


// Sshel'ath fighter weapon
class SingleSlugCannon extends SlugCannon{
	    public ?string $iconPath = 'GatlingGun.png';
		public int|float|null $shots = 1;
		public int|float $intercept = 1;
        public int|float $defaultShots = 1;
} //endof class SingleSlugCannon




class UnreliableMatterCannon extends MatterCannon{

    public ?string $name = "UnreliableMatterCannon";
    public int|string|null $displayName = "Unreliable Matter Cannon";
    public ?string $iconPath = "matterCannon.png";

	protected $misfire1;

    public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		$this->data["Special"] .= "<br>This Matter Cannon is prone to misfires."; 
		$this->data["Special"] .= "<br>10% chance of misfire and doing no damage."; 
	}
	
	public function getDamage(?FireOrder $fireOrder): int|float{
		$misfire1 = Dice::d(10,1);
		if ($misfire1 == 1) {
			$fireOrder->pubnotes .= "<br> Weapon misfire! No damage.";
			return (Dice::d(10, 2)+2) * 0;
		}else{
			return Dice::d(10, 2)+2;
		}
	}
	
	public function setMinDamage(): void{		$this->minDamage = 4;	}
	public function setMaxDamage(): void{		$this->maxDamage = 22;	}
	
} //endof class UnreliableMatterCannon




class UltraMatterCannon extends Matter{
    /*Kirishiac Weapon*/
        public ?string $name = "UltraMatterCannon";
        public int|string|null $displayName = "Ultra Matter Cannon";
		public ?string $iconPath = "UltraMatterCannon.png";   
        public string $animation = "bolt";
        public array $animationColor = array(250, 250, 190);
        public int $priority = 9;   

		public int $factionAge = 3;//Ancient weapon, which sometimes has consequences!
        public int|float|null $loadingtime = 1;
        
        public int|float $rangePenalty = 0.33;
        public array $fireControl = array(0, 5, 5); // fighters, <mediums, <capitals 

        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc)
        {
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 13;
            }
            if ( $powerReq == 0 ){
                $powerReq = 7;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }

        public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 5)+5;   }
        public function setMinDamage(): void{     $this->minDamage = 10 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 55 ;      }
} //UltraMatterCannon


    class SniperCannon extends Matter{
        public ?string $name = "SniperCannon";
        public int|string|null $displayName = "Sniper Cannon";        
	    public ?string $iconPath = "SniperCannon.png";
		
        public string $animation = "torpedo";
        public array $animationColor = array(192, 192, 192);
        
        public int|float|null $loadingtime = 4;

        public int $priority = 2; //Piercing shots go early, to do damage while sections aren't detroyed yet!
        
        public array $firingModes = array(
            1 => "Piercing"
        );
        public string $damageType = 'Piercing';
        public string $weaponClass = "Matter"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!
                
        public int|float $rangePenalty = 0.25; //-1/4 hexes
        public array $fireControl = array(null, 4, 6); // fighters, <mediums, <capitals 
    
        function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc){
            //maxhealth and power reqirement are fixed; left option to override with hand-written values
            if ( $maxhealth == 0 ){
                $maxhealth = 12;
            }
            if ( $powerReq == 0 ){
                $powerReq = 10;
            }
            parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc);
        }
        
        public function getDamage(?FireOrder $fireOrder): int|float{
			return Dice::d(10, 4)+30;   
		}
        public function setMinDamage(): void{     $this->minDamage = 34 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 70 ;      }
        
    } //endof class SniperCannon


	/* Kirishiac Weapon */
	class GlancingRam extends Matter{

        public array $trailColor = array(206, 206, 83);
        public ?string $name = "GlancingRam";
        public int|string|null $displayName = "Glancing Ram";
		public ?string $iconPath = "GlancingRam.png";
	    public string $animation = "ball";
		
		public int $factionAge = 3; //Ancient weapon, which sometimes has consequences!
        public int|float|null $loadingtime = 1;
		public int|float|null $shots = 1;
        public int $priority = 1;

		public bool $doNotIntercept = true; //unit hurls itself at the enemy - this cannot be intercepted!

		public int|float $intercept = 0; //cannot intercept
        
		public int|float $rangePenalty = 0; //no range penalty
		public int|float $range = 0.1; //attacks units on same hex only; range = 0 is treated as unlimited
        public array $fireControl = array(0, 0, 0); // fighters, <mediums, <capitals

		public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
		public string $weaponClass = "Matter"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!

		function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

		public function getDamage(?FireOrder $fireOrder): int|float{        return Dice::d(10, 1);  }
        public function setMinDamage(): void{     $this->minDamage = 1 ;      }
        public function setMaxDamage(): void{     $this->maxDamage = 10 ;      }
		
	}// endof GlancingRam


	/* Kirishiac Weapon */
	class WarriorRam extends Matter{

        public array $trailColor = array(206, 206, 83);
        public ?string $name = "WarriorRam";
        public int|string|null $displayName = "Warrior Ram";
		public ?string $iconPath = "DirectRam.png";
	    public string $animation = "ball";
        public int|float|null $lastCalculatedDamage = null;		
		public int $factionAge = 3; //Ancient weapon, which sometimes has consequences!
        public int|float|null $loadingtime = 1;
		public int|float|null $shots = 1;
        public int $priority = 1;

		public bool $doNotIntercept = true; //unit hurls itself at the enemy - this cannot be intercepted!
		public bool $exclusive = true;

		public int|float $intercept = 0; //cannot intercept
		private ?TacGamedata $gamedata = null; //gamedata is needed in places normally unavailable - this variable will be filled before any calculations happen!

		public int|float $rangePenalty = 0; //no range penalty
		public int|float $range = 0.1; //attacks units on same hex only; range = 0 is treated as unlimited
        public array $fireControl = array(null, 0, 0); // fighters, <mediums, <capitals

		public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
		public string $weaponClass = "Matter"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set!



private function findThisFighter(): ?ShipSystem {
    return $this->getParentFighter();
}


public function setSystemDataWindow(int|float|null $turn): void{
    $thisFighter = $this->getParentFighter();
    if ($thisFighter !== null) {
        $this->lastCalculatedDamage = $thisFighter->getRemainingHealth();
    }
    $this->setMinDamage();
    $this->setMaxDamage();
    parent::setSystemDataWindow($turn);
    $this->data["Special"] = "The Warrior Projectile attempts to punch straight through the target.";
    $this->data["Special"] .= "<br>Damage equals total number or remaining structure boxes on the Warrior.";
    $this->data["Special"] .= "<br>If the system is not destroyed, the Warrior suffers two times the system's armor value.";
    $this->data["Special"] .= "<br>The Warrior also suffers a +4 drop out penalty.";
    $this->data["Special"] .= "<br>Cannot be used on fighters.";
}

		function __construct(int $startArc, int $endArc, int $nrOfShots = 1){
            parent::__construct(0, 1, 0, $startArc, $endArc);
        }

public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void{
    $this->gamedata = $gamedata;
    parent::fire($gamedata, $fireOrder);
}





public function onDamagedSystem(BaseShip $ship, ShipSystem $system, int|float $damage, int|float $armour, TacGamedata $gamedata, FireOrder $fireOrder): void{

        $warrior = $this->getParentFighter(); //The fighter this weapon belongs to.

		//$pos = mathlib::hexCoToPixel($this->getFiringHex($gamedata, $fireOrder));
		//$adaptive = $system->getArmourAdaptive($gamedata->getShipById($fireOrder->targetid), $gamedata->getShipById($fireOrder->shooterid), $this->weaponClass = "Matter", $pos); // Need to get any adaptive armor values set to matter too!
        //$base = $system->getArmourBase($gamedata->getShipById($fireOrder->targetid), $gamedata->getShipById($fireOrder->shooterid), $this->weaponClass = "Particle", $pos);  // Need to change the weapon class to particle so the returned armor value isn't zero
        
        //$armour = $base + $adaptive;  

        // To Geoff - Warrior recoil needs the target system's RAW armour value (the armour the
        // projectile punched through), NOT the Matter-adjusted 0 the damage pipeline uses.
        // getArmourComplete = getArmourBase + getArmourAdaptive; the $dmgClass arg is inert
        // for the base value (base armour ignores class; Matter-zeroing lives in weapon.php),
        // so passing $weaponClass is fine and the old "Particle trick" was never necessary.
        // Estimation-only path: excludes ArmorReduced crits / advanced-armour / raking mods - intentional here.
        // The 2nd arg is the SHOOTER and must be the firing SHIP, not $warrior (the Fighter
        // *system*): when the target is a fighter flight, Fighter::getArmourBase resolves armour
        // by bearing (doGetHitSection -> getCompassHeadingOfShip -> shooter->getCoPos()), which
        // a Fighter system lacks -> fatal "undefined method Fighter::getCoPos()". Use the actual
        // shooter ship, exactly as the standard damage path (getSystemArmourBase) does.
        $shooterShip = $gamedata->getShipById($fireOrder->shooterid);
        $armour = $system->getArmourComplete($ship, $shooterShip, $this->weaponClass);

        //Warrior only takes recoil if the system it hit survived.
        if ($warrior !== null && !$system->isDestroyed($gamedata->turn)){
            //Warrior suffers 2x the punched-through system's armour value.
            $warriorFlight = $this->getUnit();
            $maxDamage = $warrior->getRemainingHealth();
            $damageCaused = min((2 * $armour) - 6, $maxDamage); //Don't cause more damage than the warrior has left. Also, the -6 is to account for the Warrior's armor. Currently a jury-rigged fix

            if ($damageCaused > 0){
                $destroyed = $damageCaused >= $maxDamage;
                $damageEntry = new DamageEntry(-1, $warriorFlight->id, -1, $gamedata->turn, $warrior->id, $damageCaused, 0, 0, -1, $destroyed, false, "", "Warrior");
                $damageEntry->updated = true;
                $warrior->damage[] = $damageEntry;
				
				$warrior->forceCriticalRoll = true;
				$warrior->critRollMod += 4;							
            }
        }

        parent::onDamagedSystem($ship, $system, $damage, $armour, $gamedata, $fireOrder);
    }


public function getDamage(?FireOrder $fireOrder): int|float {
    $gd = $this->gamedata;
    $target = $gd->getShipById($fireOrder->targetid);

    $thisFighter = $this->getParentFighter();

    $damage = 0;
    if ($thisFighter !== null) {
        $damage = $thisFighter->getRemainingHealth();
        $this->lastCalculatedDamage = $damage; // store it
    }
    return $damage;
}


        public function setMinDamage(): void{     $this->minDamage = 1 ;      }
//       public function setMaxDamage(){     $this->maxDamage = $thisFighter->getRemainingHealth() ;      }



public function setMaxDamage(): void {
    $this->maxDamage = ($this->lastCalculatedDamage !== null) 
        ? $this->lastCalculatedDamage 
        : $this->maxhealth;
}


		
	}// endof WarriorRam


// GTS_Triad

class MatterBolt extends Weapon {

    public ?string $name = "MatterBolt";
    public int|string|null $displayName = "Matter Bolt";
    public ?string $iconPath = "GatlingGun.png";

	public int $factionAge = 4;//Primordial

    public string $damageType = "Standard";
    public string $weaponClass = "Matter";
    public int|float|null $shots = 1;
    public int|float|null $loadingtime = 1;
	public int|float|null $normalload = 2; // Done to trigger the manual defensive fire mode
    public bool $noOverkill = true;	    
		
    public int|float $range = 0; // unlimited
    public int|float $rangePenalty = 1.0; // -1 per hex
    public array $fireControl = array(0, 0, 0);
    public int|float $intercept = 2;

    public array $firingModes = array(1 => "Matter Bolt");

    function __construct(int $startArc, int $endArc, int $powerReq = 0) {
        parent::__construct(0, 0, $powerReq, $startArc, $endArc);
    }

    public function setSystemDataWindow(int|float|null $turn): void {
        parent::setSystemDataWindow($turn);
        if (!isset($this->data["Special"])) {
            $this->data["Special"] = '';
        } else {
            $this->data["Special"] .= '<br>';
        }
        $this->data["Special"] .= 'Matter Bolt: firing (offensive or defensive) causes 1 damage to this fighter, bypassing armor.';
        $this->data["Special"] .= '<br>If not fired this turn, fighter auto-repairs 2 structure points. Unlimited ability.';
        $this->data["Special"] .= '<br>Offensive bonus equals number of alive fighters in the flight.';
    }

    public function getDamage(?FireOrder $fireOrder): int|float {
        return Dice::d(6, 3) + 2;
    }

    public function setMinDamage(): void { $this->minDamage = 5; }
    public function setMaxDamage(): void { $this->maxDamage = 20; }

    public function criticalPhaseEffects(BaseShip $ship, TacGamedata $gamedata): void {
        parent::criticalPhaseEffects($ship, $gamedata);

        if (!($ship instanceof FighterFlight)) return;

        $shuttle = $ship->getFighterBySystem($this->id);
        if (!$shuttle) return;
        if ($shuttle->isDestroyed($gamedata->turn)) return;

        $firedThisTurn = count($this->getFireOrders($gamedata->turn)) > 0;

        if ($firedThisTurn) {
            // Self-damage: 1 point bypassing armor
            // Replay guard
            foreach ($shuttle->damage as $existing) {
                if ($existing->turn == $gamedata->turn && $existing->damageclass === "MatterBoltSelfDamage") {
                    return;
                }
            }

            $remaining = (int)$shuttle->getRemainingHealth();
            $damageCaused = min(1, max(1, $remaining));
            $isDestroyed = (1 >= $remaining);

            $dmg = new DamageEntry(
                -1, $ship->id, -1, $gamedata->turn, $shuttle->id,
                $damageCaused, 0, 0, -1, $isDestroyed, false,
                "Matter Bolt self-damage", "MatterBoltSelfDamage"
            );
            $dmg->updated = true;
            $dmg->shooterid = $ship->id;
            $dmg->weaponid = $this->id;
            $shuttle->damage[] = $dmg;

        } else {
            // Auto-repair 2 structure points if not fired
            // Replay guard
            foreach ($shuttle->damage as $existing) {
                if ($existing->turn == $gamedata->turn && $existing->damageclass === "MatterBoltSelfRepair") {
                    return;
                }
            }

            $maxHealth = $shuttle->maxhealth;
            $remaining = (int)$shuttle->getRemainingHealth();
            $repairAmount = min(2, $maxHealth - $remaining);

            if ($repairAmount <= 0) return;

            $repair = new DamageEntry(
                -1, $ship->id, -1, $gamedata->turn, $shuttle->id,
                -$repairAmount, 0, 0, -1, false, false,
                "Matter Bolt self-repair", "MatterBoltSelfRepair"
            );
            $repair->updated = true;
            $repair->shooterid = $ship->id;
            $repair->weaponid = $this->id;
            $shuttle->damage[] = $repair;
        }
    }
}






	
?>

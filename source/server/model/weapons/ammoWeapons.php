<?php declare(strict_types=1);

class AmmoDirectWeapon extends Weapon{        
	public ?string $name = "AmmoDirectWeapon";
	public int|string|null $displayName = 'SOMEONE DID NOT OVERLOAD TEMPLATE WEAPON FULLY!'; //should never be shown ;)   
			
	public bool $checkAmmoMagazine = true;
    public string $animation = "bolt";
    public array $animationArray = array();
    public int|float $animationExplosionScale = 0; //0 means it will be set automatically by standard constructor, based on average damage yield
    public array $animationExplosionScaleArray = array();    
    
    public array $animationColor = array(50, 50, 50);
    public $firingMode = 1;
    public int $priority = 6;
    
    public string $damageType = "Standard"; //MANDATORY (first letter upcase) actual mode of dealing damage (Standard, Flash, Raking, Pulse...) - overrides $this->data["Damage type"] if set!
    public string $weaponClass = "Particle"; //MANDATORY (first letter upcase) weapon class - overrides $this->data["Weapon type"] if set! 
	
	//basic weapon data, before being modified by actual ammo.
	protected array $basicFC=array(0,0,0);
	private array $dpArray = array(); //array of damage penalties for all modes! - filled automatically
	
	public array $firingModes = array(); //equals to available ammo
	public array $damageTypeArray = array(); //indicates that this weapon does damage in Pulse mode
    public array $fireControlArray = array(); // fighters, <mediums, <capitals ; INCLUDES MISSILE WARHEAD (and FC if present)! as effectively it is the same and simpler

	protected array $ammoClassesArray = array();//FILLED IN CONSTRUCTOR! classes representing POTENTIALLY available ammo - so firing modes are always shown in the same order

	protected bool $availableAmmoAlreadySet = false;	
	
	private int|float|ShipSystem|null $ammoMagazine = null; //reference to ammo magazine
	private array $ammoClassesUsed = array();

//Matter variables
    public bool $noOverkill = false; 
    protected array $noOverkillArray = array();	
//Adding Pulse variables
	public int|float $maxpulses = 0;    
	public array $maxpulsesArray = array();
    public int|float $grouping = 0;
    public array $groupingArray = array();		   		  
//Extra variables Long Range
	public int|float $rangePenalty = 0;	
	public array $rangePenaltyArray = array(); 		
		
    //ATYPICAL constructor: takes ammo magazine class and (optionally) information about being fitted to stable platform
	function __construct(int|float $armour, int|float $maxhealth, int|float $powerReq, int|float $startArc, int|float $endArc, ShipSystem $magazine, bool $base=false)
	{
		//VERY IMPORTANT: fill $ammoClassesArray (cannot be done as constants!
		//classes representing POTENTIALLY available ammo - so firing modes are always shown in the same order
		//remember that appropriate enhancements need to be enabled on ship itself, too!
		
		if(!$this->availableAmmoAlreadySet){ //This weapon should never be used, so just list all ammo in game.
			//GROME SHELLS
			$this->ammoClassesArray[] =  new AmmoHShellBasic();
			$this->ammoClassesArray[] =  new AmmoMShellBasic();
			$this->ammoClassesArray[] =  new AmmoLShellBasic();
			$this->ammoClassesArray[] =  new AmmoHShellFlash();
			$this->ammoClassesArray[] =  new AmmoMShellFlash();
			$this->ammoClassesArray[] =  new AmmoLShellFlash();
			$this->ammoClassesArray[] =  new AmmoHShellScatter();
			$this->ammoClassesArray[] =  new AmmoMShellScatter();			
			$this->ammoClassesArray[] =  new AmmoLShellScatter();
			$this->ammoClassesArray[] =  new AmmoHShellHeavy();
			$this->ammoClassesArray[] =  new AmmoMShellHeavy();
			$this->ammoClassesArray[] =  new AmmoLShellHeavy();
			$this->ammoClassesArray[] =  new AmmoHShellLRange();
			$this->ammoClassesArray[] =  new AmmoMShellLRange();
			$this->ammoClassesArray[] =  new AmmoHShellULRange();									
			$this->availableAmmoAlreadySet = true;
		}
	
		$this->ammoMagazine = $magazine;
		$this->recompileFiringModes();
		
		if ( $maxhealth == 0 ) $maxhealth = 6;         	
		if ( $powerReq == 0 ) $powerReq = 0;
			
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc); //class-S launcher: structure 6, power usage 0
		$magazine->subscribe($this); //subscribe to any further changes in ammo availability
	}
    

    protected function getAmmoMagazine(): int|float|ShipSystem|null{
        return $this->ammoMagazine;
    }	
	
	public function setSystemDataWindow(int|float|null $turn): void{
		parent::setSystemDataWindow($turn);
		
		$this->data["Special"] = 'Available firing modes depend on ammo bought as unit enhancements. Ammunition available is tracked by central Ammunition Magazine system.';
	}
	
	//prepare firing modes - in order as indicated by $ammoCLassesArray (so every time the order is the same and classes aren't mixed), but use only classes actually held by magazine (no matter the count - 0 rounds is fine) if magazine holds no ammo - still list first entry on the list (weapon has to have SOME data!)
	
 	public function recompileFiringModes(): void{
		//clear existing arrays
		$this->firingModes = array(); //equals to available missiles
		$this->damageTypeArray = array(); //indicates that this weapon does damage in Pulse mode
		$this->weaponClassArray = array();
    		$this->fireControlArray = array(); // fighters, <mediums, <capitals ; INCLUDES MISSILE WARHEAD (and FC if present)! as effectively it is the same and simpler
		$this->priorityArray = array();
		$this->dpArray = array();
		$this->damageTypeArray = array();
		$this->weaponClassArray = array();
		$this->noOverkillArray = array();
		$this->minDamageArray = array();
		$this->maxDamageArray = array();
		$this->ammoClassesUsed = array();
		$this->maxpulsesArray = array();//Adding Pulse functions
		$this->groupingArray = array();//Adding Pulse functions	
		$this->rangePenaltyArray = array();
		$this->animationArray = array();											
		$this->animationExplosionScaleArray = array();							
		//add data for all modes to arrays
		$currMode = 0;
		foreach ($this->ammoClassesArray as $currAmmo){
			$isPresent = $this->ammoMagazine->getAmmoPresence($currAmmo->modeName);//does such ammo exist in magazine?
			if($isPresent){
				$currMode++;
				//fill all arrays for indicated mode
				$this->ammoClassesUsed[$currMode] = $currAmmo;
				$this->firingModes[$currMode] = $currAmmo->modeName;
				$this->damageTypeArray[$currMode] = $currAmmo->damageType; 
				$this->weaponClassArray[$currMode] = $currAmmo->weaponClass; 	
				
				$fc0 = 0;
				if(($this->basicFC[0] === null) || ($currAmmo->fireControlMod[0]===null)) {
					$fc0 = null;
				}else{
					$fc0 = $this->basicFC[0] + $currAmmo->fireControlMod[0];
				}
				$fc1 = $this->basicFC[1];
				if(($this->basicFC[1] === null) || ($currAmmo->fireControlMod[1]===null)) {
					$fc1 = null;
				}else{
					$fc1 = $this->basicFC[1] + $currAmmo->fireControlMod[1];
				}
				$fc2 = $this->basicFC[2];
				if(($this->basicFC[2] === null) || ($currAmmo->fireControlMod[2]===null)) {
					$fc2 = null;
				}else{
					$fc2 = $this->basicFC[2] + $currAmmo->fireControlMod[2];
				}
				$this->fireControlArray[$currMode] = array($fc0, $fc1, $fc2); // fighters, <mediums, <capitals ; INCLUDES MISSILE WARHEAD (and FC if present)! as effectively it is the same and simpler
				

				$this->priorityArray[$currMode] = $currAmmo->priority;
				$this->noOverkillArray[$currMode] = $currAmmo->noOverkill;
				$this->minDamageArray[$currMode] = $currAmmo->minDamage;
				$this->maxDamageArray[$currMode] = $currAmmo->maxDamage;							
				$this->maxpulsesArray[$currMode] = $currAmmo->maxpulses;//Adding Pulse functions
				$this->groupingArray[$currMode] = $currAmmo->grouping;//Adding Pulse functions				
				$this->rangePenaltyArray[$currMode] = $currAmmo->rangePenalty;
				$this->animationArray[$currMode] = $currAmmo->animation;
				$this->animationExplosionScaleArray[$currMode] = $currAmmo->animationExplosionScale;									
			}
		}
			
		//if there is no ammo available - add entry for first ammo on the list... or don't, just fill firingModes (this one is necessary) - assume basic weapons data resemble something like basic desired mode
		if ($currMode < 1){
			$this->FiringModes[1] = 'NoAmmunitionAvailable';
		}
			
		//change mode to 1, to call all appropriate routines connected with mode change
		$this->changeFiringMode(1);		
		//remember about effecting criticals, too!
	//	$this->effectCriticals(); //This was applying criticals twice! DK			
	}//endof function recompileFiringModes
	
	
	
	
 	public function stripForJson(): stdClass{
		$strippedSystem = parent::stripForJson();
		$strippedSystem->firingModes = $this->firingModes; 
		$strippedSystem->damageTypeArray = $this->damageTypeArray; 
		$strippedSystem->weaponClassArray = $this->weaponClassArray; 
		$strippedSystem->fireControlArray = $this->fireControlArray; 
		$strippedSystem->priorityArray = $this->priorityArray; 
		$strippedSystem->dpArray = $this->dpArray; 
		$strippedSystem->noOverkillArray = $this->noOverkillArray; 
		$strippedSystem->minDamageArray = $this->minDamageArray; 
		$strippedSystem->maxDamageArray = $this->maxDamageArray; 			
		$strippedSystem->maxpulsesArray = $this->maxpulsesArray;//Adding Pulse functions
		$strippedSystem->groupingArray = $this->groupingArray;//Adding Pulse functions				
		$strippedSystem->rangePenaltyArray = $this->rangePenaltyArray; //Adding Range and No Lock variables for KK Missiles
		$strippedSystem->animationArray = $this->animationArray;
		$strippedSystem->animationExplosionScaleArray = $this->animationExplosionScaleArray;				
		return $strippedSystem;
	} 

	//actually use getDamage() method of ammo!
    public function getDamage(?FireOrder $fireOrder): int|float
    {
		$currAmmo = null;
        //find appropriate ammo
		if (array_key_exists($this->firingMode,$this->ammoClassesUsed)){
			$currAmmo = $this->ammoClassesUsed[$this->firingMode];
		}
	    
		//execute getDamage()
		if($currAmmo){
			return $currAmmo->getDamage($fireOrder);
		}else{
			return 0;	
		}
    }

     public function fire(TacGamedata $gamedata, FireOrder $fireOrder): void	//For Multiwarhead & Jammer missiles
    {		
        parent::fire($gamedata, $fireOrder);
        
		$magazine =  $this->getAmmoMagazine();
    	$modeName = $this->firingModes[$this->firingMode];
    			
		if($magazine){ //else something is wrong - weapon is put on a ship without Ammo Magazine!
			$magazine->doDrawAmmo($gamedata,$modeName);
		}
		
	}//endof function fire	


	
    //Adding Pulse functions
    protected function getPulses(int|float|null $turn): int|float
        {
           $currAmmo = null;
        //find appropriate ammo
		if (array_key_exists($this->firingMode,$this->ammoClassesUsed)){
			$currAmmo = $this->ammoClassesUsed[$this->firingMode];
		} 
		//execute getPulses()
		if($currAmmo){
			return $currAmmo->getPulses($turn);
		}else{
			return 0;	
			}
    	 }
    	 
    protected function getExtraPulses(int|float $needed, int|float $rolled): int|float
   		 {
		$currAmmo = null;
        //find appropriate ammo
		if (array_key_exists($this->firingMode,$this->ammoClassesUsed)){
			$currAmmo = $this->ammoClassesUsed[$this->firingMode];
		}
		//execute getExtraPulses()
		if($currAmmo){
			return $currAmmo->getExtraPulses($needed, $rolled);
		}else{
			return 0;	
			}
	    }	    
	public function rollPulses(int|float|null $turn, int|float $needed, int|float $rolled): int|float
	    {
			$currAmmo = null;
	        //find appropriate ammo
			if (array_key_exists($this->firingMode,$this->ammoClassesUsed)){
				$currAmmo = $this->ammoClassesUsed[$this->firingMode];
			}
			//execute rollPulses()
			if($currAmmo){
				return $currAmmo->rollPulses($turn, $needed, $rolled);
			}else{
				return 0;	
			}
	    }

}//endof AmmoDirectTemplate



class AmmoHeavyRailGun extends AmmoDirectWeapon{
	public ?string $name = "AmmoHeavyRailGun";
    public int|string|null $displayName = "Heavy Railgun";
    public ?string $iconPath = "HeavyRailgun.png";    
    public array $animationColor = array(250, 250, 190);
	
    public int $priority = 9;
    public int|float|null $loadingtime = 4;

    public int|float $rangePenalty = 0.33;
	protected array $basicFC = array(-3, 2, 2); // fighters, <mediums, <capitals
	
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, ShipSystem $magazine)
	{
		if ( $maxhealth == 0 ) $maxhealth = 12;
            	if ( $powerReq == 0 ) $powerReq = 9;
            		
		//reset shell availability! (Parent sets way too much)
		if(!$this->availableAmmoAlreadySet){
			$this->ammoClassesArray = array();
			$this->ammoClassesArray[] =  new AmmoHShellBasic();
			$this->ammoClassesArray[] =  new AmmoHShellFlash();
			$this->ammoClassesArray[] =  new AmmoHShellScatter();
			$this->ammoClassesArray[] =  new AmmoHShellHeavy();
			$this->ammoClassesArray[] =  new AmmoHShellLRange();
			$this->ammoClassesArray[] =  new AmmoHShellULRange();								
			$this->availableAmmoAlreadySet = true;
		}            						
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc, $magazine); //Parent routines take care of the rest
	}
	
        public function setSystemDataWindow(int|float|null $turn): void{		
		parent::setSystemDataWindow($turn);	
			$this->data["Special"] .= '<br>Shell types:';
			$this->data["Special"] .= "<br> - Flash: Plasma damage, Flash mode.";
			$this->data["Special"] .= "<br> - Scatter: Pulse mode, 25% grouping.";
			$this->data["Special"] .= "<br> - Heavy: +15 damage.";
			$this->data["Special"] .= "<br> - Long Range: -5% per 4 hexes, 3d10+3 damage.";
			$this->data["Special"] .= "<br> - Ultra Long Range: -5% per 5 hexes, 1d10+5 damage.";
		}	
	
} //endof class AmmoHeavyRailGun

class AmmoMediumRailGun extends AmmoDirectWeapon{
	public ?string $name = "AmmoMediumRailGun";
    public int|string|null $displayName = "Medium Railgun";
    public ?string $iconPath = "Railgun.png";    
    public array $animationColor = array(250, 250, 190);
    	
    public int $priority = 9;
    public int|float|null $loadingtime = 3;

    public int|float $rangePenalty = 0.5;
	protected array $basicFC = array(-3, 2, 2); // fighters, <mediums, <capitals
	
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, ShipSystem $magazine)
	{
		if ( $maxhealth == 0 ) $maxhealth = 9;
            	if ( $powerReq == 0 ) $powerReq = 6;
            		
		//reset shell availability! (Parent sets way too much)
		if(!$this->availableAmmoAlreadySet){
			$this->ammoClassesArray = array();
			$this->ammoClassesArray[] =  new AmmoMShellBasic();
			$this->ammoClassesArray[] =  new AmmoMShellFlash();
			$this->ammoClassesArray[] =  new AmmoMShellScatter();			
			$this->ammoClassesArray[] =  new AmmoMShellHeavy();
			$this->ammoClassesArray[] =  new AmmoMShellLRange();					
			$this->availableAmmoAlreadySet = true;
		}              						
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc, $magazine); //Parent routines take care of the rest
	}
	
        public function setSystemDataWindow(int|float|null $turn): void{		
		parent::setSystemDataWindow($turn);	
			$this->data["Special"] .= '<br>Can fire different shells, effects are outlined below:';
			$this->data["Special"] .= "<br>  - Flash: Deals Plasma damage in Flash mode."; 
			$this->data["Special"] .= "<br>  - Scatter: Pulse mode with 25% grouping "; 
			$this->data["Special"] .= "<br>  - Heavy: Deals +10 damage"; 
			$this->data["Special"] .= "<br>  - Long Range: Range penalty -5 per 3 hex, damage 3d10+3.";
		}		
	
	
} //endof class AmmoMediumRailGun

class AmmoLightRailGun extends AmmoDirectWeapon{
	public ?string $name = "AmmoLightRailGun";
    public int|string|null $displayName = "Light Railgun";
    public ?string $iconPath = "LightRailgun.png";    
    public array $animationColor = array(250, 250, 190);	
    
    public int $priority = 5;
    public int|float|null $loadingtime = 2;

    public int|float $rangePenalty = 1;
	protected array $basicFC = array(3, 2, 0); // fighters, <mediums, <capitals
	
	function __construct(int $armour, int $maxhealth, int $powerReq, int $startArc, int $endArc, ShipSystem $magazine)
	{
		if ( $maxhealth == 0 ) $maxhealth = 6;
            	if ( $powerReq == 0 ) $powerReq = 3;
            		
		//reset shell availability! (Parent sets way too much)
		if(!$this->availableAmmoAlreadySet){
			$this->ammoClassesArray = array();
			$this->ammoClassesArray[] =  new AmmoLShellBasic();
			$this->ammoClassesArray[] =  new AmmoLShellFlash();
			$this->ammoClassesArray[] =  new AmmoLShellScatter();	
			$this->ammoClassesArray[] =  new AmmoLShellHeavy();	
												
			$this->availableAmmoAlreadySet = true;
		}                						
		parent::__construct($armour, $maxhealth, $powerReq, $startArc, $endArc, $magazine); //Parent routines take care of the rest
	}
	
        public function setSystemDataWindow(int|float|null $turn): void{		
		parent::setSystemDataWindow($turn);	
			$this->data["Special"] .= '<br>Can fire different shells, effects are outlined below:';
			$this->data["Special"] .= "<br>  - Flash: Deals Plasma damage in Flash mode."; 
			$this->data["Special"] .= "<br>  - Scatter: Pulse mode with 25% grouping "; 
			$this->data["Special"] .= "<br>  - Heavy: Deals +5 damage"; 
		}		
	
} //endof class AmmoLightRailGun




//Ammunition Types for Direct Fire Weapons below
//ammunition for AmmoMagazine - template; using template assures that all variables are filled even if a particular missile does not need them
class AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoTemplateDirectWeapons';
	public ?string $displayName = 'SOMEONE DID NOT OVERLOAD TEMPLATE FULLY!'; //should never be shown ;)
	public string $modeName = 'Template';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'AMMO_DDDD'; //enhancement name to be enabled
	public string $enhancementDescription = '(ammo) TEMPLATE'; //enhancement description
	public int $enhancementPrice = 1;//price per missile
	
	public array $fireControlMod = array(0, 0, 0); //MODIFIER for weapon fire control!
	public int $minDamage = 0;
	public int $maxDamage = 0;	
	public string $damageType = 'Standard';//mode of dealing damage
	public string $weaponClass = 'Particle';//weapon class
	public int $priority = 1;
	public bool $noOverkill = false;

    //Adding Pulse variables
	public int $maxpulses = 0;
    public int $grouping = 0;		
   
    public string $animation = "bolt";
    public int|float $animationExplosionScale = 0; //0 means it will be set automatically by standard constructor, based on average damage yield    
	public int|float $rangePenalty = 0;
	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return 0;
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	}

    
    //Adding Pulse functions
    protected function getPulses(int|float|null $turn): int
        {
            return 0;
        }//endof function getPulses
	
    protected function getExtraPulses(int|float $needed, int|float $rolled): int|float
        {
            return 0;
        }//endof function getExtraPulses
	
	public function rollPulses(int|float|null $turn, int|float $needed, int|float $rolled): int|float
		{
		return 0;
		}//endof function rollPulses
	 
		    
} //endof class AmmoTemplateDirectWeapons


//Basic Ammo for Heavy Railgun
class AmmoHShellBasic extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoHShellBasic';
	public ?string $displayName = 'Basic Heavy Shell'; //should never be shown ;)
	public string $modeName = 'Basic Heavy Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_HBSC'; //enhancement name to be enabled
	public string $enhancementDescription = '(HEAVY AMMO) Basic Shell'; //enhancement description
	public int $enhancementPrice = 1;//officially 0, but if it was 0 then there would be no reason not to load it
	
	public array $fireControlMod = array(0, 0, 0); //MODIFIER for weapon fire control!
	public int $minDamage = 12;
	public int $maxDamage = 57;	
	public string $damageType = 'Standard';//mode of dealing damage
	public string $weaponClass = 'Matter';//weapon class
	public int $priority = 9;
	public bool $noOverkill = true;  
    public int|float $rangePenalty = 0.33;
    public string $animation = "bolt";

	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 5)+7; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
		    
} //endof class AmmoHShellBasic

//Basic Ammo for Medium Railgun
class AmmoMShellBasic extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoMShellBasic';
	public ?string $displayName = 'Basic Medium Shell'; //should never be shown ;)
	public string $modeName = 'Basic Medium Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_MBSC'; //enhancement name to be enabled
	public string $enhancementDescription = '(MEDIUM AMMO) Basic Shell'; //enhancement description
	public int $enhancementPrice = 1;//officially 0, but if it was 0 then there would be no reason not to load it
	
	public array $fireControlMod = array(0, 0, 0); //MODIFIER for weapon fire control!
	public int $minDamage = 6;
	public int $maxDamage = 33;	
	public string $damageType = 'Standard';//mode of dealing damage
	public string $weaponClass = 'Matter';//weapon class
	public int $priority = 9;
	public bool $noOverkill = true;  
    public int|float $rangePenalty = 0.5;
    public string $animation = "bolt";

	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 3)+3; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
		    
} //endof class AmmoMShellBasic

//Basic Ammo for Light Railgun
class AmmoLShellBasic extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoLShellBasic';
	public ?string $displayName = 'Basic Light Shell'; //should never be shown ;)
	public string $modeName = 'Basic Light Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_LBSC'; //enhancement name to be enabled
	public string $enhancementDescription = '(LIGHT AMMO) Basic Shell'; //enhancement description
	public int $enhancementPrice = 1;//officially 0, but if it was 0 then there would be no reason not to load it
	
	public array $fireControlMod = array(0, 0, 0); //MODIFIER for weapon fire control!
	public int $minDamage = 6;
	public int $maxDamage = 15;	
	public string $damageType = 'Standard';//mode of dealing damage
	public string $weaponClass = 'Matter';//weapon class
	public int $priority = 5;
	public bool $noOverkill = true;  
    public int|float $rangePenalty = 1;
    public string $animation = "bolt";

	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 1)+5; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
		    
} //endof class AmmoLShellBasic

//Flash Ammo for Heavy Railgun
class AmmoHShellFlash extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoHShellFlash';
	public ?string $displayName = 'Flash Heavy Shell'; //should never be shown ;)
	public string $modeName = 'Flash Heavy Flash Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_HFLH'; //enhancement name to be enabled
	public string $enhancementDescription = '(HEAVY AMMO) Flash Shell'; //enhancement description
	public int $enhancementPrice = 10;
	
	public array $fireControlMod = array(0, 0, 0); //MODIFIER for weapon fire control!
	public int $minDamage = 12;
	public int $maxDamage = 57;	
	public string $damageType = 'Flash';//mode of dealing damage
	public string $weaponClass = 'Plasma';//weapon class
	public int $priority = 9;
	public bool $noOverkill = false;  
    public int|float $rangePenalty = 0.33;
    public string $animation = "bolt";

	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 5)+7; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
		    
} //endof class AmmoHShellFlash

//Flash Ammo for Medium Railgun
class AmmoMShellFlash extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoMShellFlash';
	public ?string $displayName = 'Flash Medium Shell'; //should never be shown ;)
	public string $modeName = 'Flash Medium Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_MFLH'; //enhancement name to be enabled
	public string $enhancementDescription = '(MEDIUM AMMO) Flash Shell'; //enhancement description
	public int $enhancementPrice = 6;
	
	public array $fireControlMod = array(0, 0, 0); //MODIFIER for weapon fire control!
	public int $minDamage = 6;
	public int $maxDamage = 33;	
	public string $damageType = 'Flash';//mode of dealing damage
	public string $weaponClass = 'Plasma';//weapon class
	public int $priority = 9;
	public bool $noOverkill = false;  
    public int|float $rangePenalty = 0.5;
    public string $animation = "bolt";

	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 3)+3; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
		    
} //endof class AmmoMShellFlash

//Flash Ammo for Light Railgun
class AmmoLShellFlash extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoLShellFlash';
	public ?string $displayName = 'Flash Light Shell'; //should never be shown ;)
	public string $modeName = 'Flash Light Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_LFLH'; //enhancement name to be enabled
	public string $enhancementDescription = '(LIGHT AMMO) Flash Shell'; //enhancement description
	public int $enhancementPrice = 3;
	
	public array $fireControlMod = array(0, 0, 0); //MODIFIER for weapon fire control!
	public int $minDamage = 6;
	public int $maxDamage = 15;	
	public string $damageType = 'Flash';//mode of dealing damage
	public string $weaponClass = 'Plasma';//weapon class
	public int $priority = 5;
	public bool $noOverkill = false;  
    public int|float $rangePenalty = 1;
    public string $animation = "bolt";

	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 1)+5; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
		    
} //endof class AmmoLShellFlash

//Scatter Ammo for Heavy Railgun
class AmmoHShellScatter extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoHShellScatter';
	public ?string $displayName = 'Scatter Heavy Shell'; //should never be shown ;)
	public string $modeName = 'Scatter Heavy Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_HSCT'; //enhancement name to be enabled
	public string $enhancementDescription = '(HEAVY AMMO) Scatter Shell'; //enhancement description
	public int $enhancementPrice = 10;
	
	public array $fireControlMod = array(-2, -2, -2); //MODIFIER for weapon fire control!
	public int $minDamage = 12;
	public int $maxDamage = 57;	
	public string $damageType = 'Pulse';//mode of dealing damage
	public string $weaponClass = 'Matter';//weapon class
	public int $priority = 9;
	public bool $noOverkill = true;  
    public int|float $rangePenalty = 0.33;
    public string $animation = "bolt";
    public int|float $animationExplosionScale = 0.4; //0 means it will be set automatically by standard constructor, based on average damage yield    

    //Adding Pulse variables
	public int $maxpulses = 4; //
    public int $grouping = 25;
	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 5)+7; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
	    
    //Adding Pulse functions
    protected function getPulses(int|float|null $turn): int
    {
        return 1;
    }//endof function getPulses
	
    protected function getExtraPulses(int|float $needed, int|float $rolled): int|float
    {
        return floor(($needed - $rolled) / ($this->grouping));
    }
	
	public function rollPulses(int|float|null $turn, int|float $needed, int|float $rolled): int|float
	{
		$pulses = $this->getPulses($turn);
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}
			    
} //endof class AmmoHShellScatter

//Scatter Ammo for Medium Railgun
class AmmoMShellScatter extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoMShellScatter';
	public ?string $displayName = 'Scatter Medium Shell'; //should never be shown ;)
	public string $modeName = 'Scatter Medium Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_MSCT'; //enhancement name to be enabled
	public string $enhancementDescription = '(MEDIUM AMMO) Scatter Shell'; //enhancement description
	public int $enhancementPrice = 5;
	
	public array $fireControlMod = array(-2, -2, -2); //MODIFIER for weapon fire control!
	public int $minDamage = 6;
	public int $maxDamage = 33;	
	public string $damageType = 'Pulse';//mode of dealing damage
	public string $weaponClass = 'Matter';//weapon class
	public int $priority = 9;
	public bool $noOverkill = true;  
    public int|float $rangePenalty = 0.5;
    public string $animation = "bolt";
    public int|float $animationExplosionScale = 0.3; //0 means it will be set automatically by standard constructor, based on average damage yield    

    //Adding Pulse variables
	public int $maxpulses = 4; //
    public int $grouping = 25;
	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 3)+3; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
	    
    //Adding Pulse functions
    protected function getPulses(int|float|null $turn): int
    {
        return 1;
    }//endof function getPulses
	
    protected function getExtraPulses(int|float $needed, int|float $rolled): int|float
    {
        return floor(($needed - $rolled) / ($this->grouping));
    }
	
	public function rollPulses(int|float|null $turn, int|float $needed, int|float $rolled): int|float
	{
		$pulses = $this->getPulses($turn);
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}
			    
} //endof class AmmoMShellScatter

//Scatter Ammo for Light Railgun
class AmmoLShellScatter extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoLShellScatter';
	public ?string $displayName = 'Scatter Light Shell'; //should never be shown ;)
	public string $modeName = 'Scatter Light Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_LSCT'; //enhancement name to be enabled
	public string $enhancementDescription = '(LIGHT AMMO) Scatter Shell'; //enhancement description
	public int $enhancementPrice = 2;
	
	public array $fireControlMod = array(-2, -2, -2); //MODIFIER for weapon fire control!
	public int $minDamage = 6;
	public int $maxDamage = 15;	
	public string $damageType = 'Pulse';//mode of dealing damage
	public string $weaponClass = 'Matter';//weapon class
	public int $priority = 5;
	public bool $noOverkill = true;  
    public int|float $rangePenalty = 1;
    public string $animation = "bolt";
    public int|float $animationExplosionScale = 0.2; //0 means it will be set automatically by standard constructor, based on average damage yield    

    //Adding Pulse variables
	public int $maxpulses = 4; //
    public int $grouping = 25;
	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 1)+5; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
	    
    //Adding Pulse functions
    protected function getPulses(int|float|null $turn): int
    {
        return 1;
    }//endof function getPulses
	
    protected function getExtraPulses(int|float $needed, int|float $rolled): int|float
    {
        return floor(($needed - $rolled) / ($this->grouping));
    }
	
	public function rollPulses(int|float|null $turn, int|float $needed, int|float $rolled): int|float
	{
		$pulses = $this->getPulses($turn);
		$pulses+= $this->getExtraPulses($needed, $rolled);
		$pulses=min($pulses,$this->maxpulses);
		return $pulses;
	}
			    
} //endof class AmmoLShellScatter


//Heavy Ammo for Heavy Railgun
class AmmoHShellHeavy extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoHShellHeavy';
	public ?string $displayName = 'Heavy Heavy Shell'; //should never be shown ;)
	public string $modeName = 'Heavy Heavy Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_HHVY'; //enhancement name to be enabled
	public string $enhancementDescription = '(HEAVY AMMO) Heavy Shell'; //enhancement description
	public int $enhancementPrice = 18;
	
	public array $fireControlMod = array(0, 0, 0); //MODIFIER for weapon fire control!
	public int $minDamage = 27;
	public int $maxDamage = 72;	
	public string $damageType = 'Standard';//mode of dealing damage
	public string $weaponClass = 'Matter';//weapon class
	public int $priority = 9;
	public bool $noOverkill = true;  
    public int|float $rangePenalty = 0.33;
    public string $animation = "bolt";

	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 5)+ 22; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
		    
} //endof class AmmoHShellHeavy

//Heavy Ammo for Medium Railgun
class AmmoMShellHeavy extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoMShellHeavy';
	public ?string $displayName = 'Heavy Medium Shell'; //should never be shown ;)
	public string $modeName = 'Heavy Medium Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_MHVY'; //enhancement name to be enabled
	public string $enhancementDescription = '(MEDIUM AMMO) Heavy Shell'; //enhancement description
	public int $enhancementPrice = 12;
	
	public array $fireControlMod = array(0, 0, 0); //MODIFIER for weapon fire control!
	public int $minDamage = 16;
	public int $maxDamage = 43;	
	public string $damageType = 'Standard';//mode of dealing damage
	public string $weaponClass = 'Matter';//weapon class
	public int $priority = 9;
	public bool $noOverkill = true;  
    public int|float $rangePenalty = 0.5;
    public string $animation = "bolt";

	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 3)+13; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
		    
} //endof class AmmoMShellHeavy

//Heavy Ammo for Light Railgun
class AmmoLShellHeavy extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoLShellHeavy';
	public ?string $displayName = 'Heavy Light Shell'; //should never be shown ;)
	public string $modeName = 'Heavy Light Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_LHVY'; //enhancement name to be enabled
	public string $enhancementDescription = '(LIGHT AMMO) Heavy Shell'; //enhancement description
	public int $enhancementPrice = 6;
	
	public array $fireControlMod = array(0, 0, 0); //MODIFIER for weapon fire control!
	public int $minDamage = 11;
	public int $maxDamage = 20;	
	public string $damageType = 'Standard';//mode of dealing damage
	public string $weaponClass = 'Matter';//weapon class
	public int $priority = 6;
	public bool $noOverkill = true;  
    public int|float $rangePenalty = 1;
    public string $animation = "bolt";

	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 1)+10; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
		    
} //endof class AmmoLShellHeavy

//Long Range Ammo for Heavy Railgun
class AmmoHShellLRange extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoHShellLRange';
	public ?string $displayName = 'Long Range Heavy Shell'; //should never be shown ;)
	public string $modeName = 'Long Range Heavy Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_HLR'; //enhancement name to be enabled
	public string $enhancementDescription = '(HEAVY AMMO) Long Range Shell'; //enhancement description
	public int $enhancementPrice = 4;
	
	public array $fireControlMod = array(0, 0, 0); //MODIFIER for weapon fire control!
	public int $minDamage = 6;
	public int $maxDamage = 33;	
	public string $damageType = 'Standard';//mode of dealing damage
	public string $weaponClass = 'Matter';//weapon class
	public int $priority = 9;
	public bool $noOverkill = true;  
    public int|float $rangePenalty = 0.25;
    public string $animation = "bolt";

	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 3)+3; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
		    
} //endof class AmmoHShellLRange

//Long Range Ammo for Medium Railgun
class AmmoMShellLRange extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoMShellLRange';
	public ?string $displayName = 'Long Range Medium Shell'; //should never be shown ;)
	public string $modeName = 'Long Range Medium Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_MLR'; //enhancement name to be enabled
	public string $enhancementDescription = '(MEDIUM AMMO) Long Range Shell'; //enhancement description
	public int $enhancementPrice = 2;
	
	public array $fireControlMod = array(0, 0, 0); //MODIFIER for weapon fire control!
	public int $minDamage = 6;
	public int $maxDamage = 15;	
	public string $damageType = 'Standard';//mode of dealing damage
	public string $weaponClass = 'Matter';//weapon class
	public int $priority = 5;
	public bool $noOverkill = true;  
    public int|float $rangePenalty = 0.33;
    public string $animation = "bolt";

	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 1)+5; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
		    
} //endof class AmmoMShellLRange

//Ultra Long Range Ammo for Heavy Railgun
class AmmoHShellULRange extends AmmoTemplateDirectWeapons{	
	public string $name = 'AmmoHShellULRange';
	public ?string $displayName = 'Ultra Long Range Heavy Shell'; //should never be shown ;)
	public string $modeName = 'Ultra Long Range Heavy Shell';
	public int $size = 1; //how many store slots are required for a single round
	public string $enhancementName = 'SHELL_HULR'; //enhancement name to be enabled
	public string $enhancementDescription = '(HEAVY AMMO) Ultra Long Range Shell'; //enhancement description
	public int $enhancementPrice = 6;
	
	public array $fireControlMod = array(0, 0, 0); //MODIFIER for weapon fire control!
	public int $minDamage = 6;
	public int $maxDamage = 15;	
	public string $damageType = 'Standard';//mode of dealing damage
	public string $weaponClass = 'Matter';//weapon class
	public int $priority = 8;
	public bool $noOverkill = true;  
    public int|float $rangePenalty = 0.2;
    public string $animation = "bolt";

	
    function __construct(){}
	
    public function getDamage(?FireOrder $fireOrder): int|float //actual function to be called, as with weapon!
    {
        return Dice::d(10, 1)+5; 
    }		
	
	function getPrice(BaseShip $unit): int //some ammo might have different price depending on unit being fitted!
	{
		return $this->enhancementPrice;
	} 
		    
} //endof class AmmoHShellULRange

?>

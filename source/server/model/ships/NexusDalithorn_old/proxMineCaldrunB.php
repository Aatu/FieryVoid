<?php declare(strict_types=1);
class proxMineCaldrunB extends Mine{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 17;
		$this->faction = "Nexus Dalithorn Commonwealth (early)";
        $this->phpclass = "proxMineCaldrunB";
        $this->imagePath = "img/ships/eaMine.png";
        $this->shipClass = "Caldrun-B Proximity Mine";
		$this->occurence = "common";
		$this->variantOf = "Caldrun-A Proximity Mine";
        $this->isd = 2037;
		$this->unofficial = true;
 
        $this->notes = 'Has IFF System';  
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        $this->signature = 2;        
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = -200; 
        $this->mineType = 'Proximity';         
        $this->IFFSystem = true;            
       		    	    	    	    
        //Block all enhancements for Mine units when bought
		Enhancements::nonstandardEnhancementSet($this, 'Mines');	 

		// Remove IFF_SYS from enabled array because it's added by the 'Mines' set, but this unit already has one.
		$iffIndex = array_search('IFF_SYS', $this->enhancementOptionsEnabled);
		if ($iffIndex !== false) {
			unset($this->enhancementOptionsEnabled[$iffIndex]);
		}

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new MagGravReactorTechnical(0, 1, 0, 2));
        $this->addPrimarySystem(2, new mineStealth(0, 1, 1));
        $this->addPrimarySystem(3, new ProximityMine(0, 1, 1, 0, 360, 1, 1, 0, 30)); //$armour, $maxhealth, $powerReq, $startArc, $endArc, $range, $diceType, $dice, $damageBonus 
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(5, new Structure(0, 1));
        
        	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    20 => "Structure",
            )
        );
        
    }
}
?>

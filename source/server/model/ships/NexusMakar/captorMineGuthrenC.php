<?php declare(strict_types=1);
class captorMineGuthrenC extends Mine{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 14;
	    $this->faction = "Nexus Makar Federation";
        $this->phpclass = "captorMineGuthrenC";
        $this->imagePath = "img/ships/centauriMine.png";
        $this->shipClass = "Guthren-C Captor Mine";
		$this->occurence = "common";
		$this->variantOf = "Guthren-B Captor Mine";
        $this->isd = 2106;
		$this->unofficial = true;
  
        $this->notes = 'Has IFF System';  
       
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        $this->signature = 1;         
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = -200; 
        $this->mineType = 'Captor';         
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
        $this->addPrimarySystem(3, new CaptorMine(0, 1, 1, 0, 360, 8, 4, 1, 0, 16)); //$armour, $maxhealth, $powerReq, $startArc, $endArc, $range, $accuracy, $diceType, $dice, $damageBonus 
        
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

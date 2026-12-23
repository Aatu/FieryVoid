<?php declare(strict_types=1);
class dewMineColtuCorillani extends Mine{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 32;
		$this->faction = "Corillani Theocracy";
        $this->phpclass = "dewMineColtuCorillani";
        $this->imagePath = "img/ships/corillaniMine.png";
        $this->shipClass = "Colt'u DEW Mine";
		$this->occurence = "common";
		//$this->variantOf = "Type-BT DEW Mine";
        $this->isd = 2200;
        $this->notes = 'Has IFF System';  
        $this->notes .= '<br>Has Command Controller';                  
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        $this->signature = 7;
        $this->detectedSignature = 5;           
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = -200; 
        $this->mineType = 'DEW';   
        $this->IFFSystem = true;
        $this->commandControl = true;               
       		    	    	    	    
        //Block all enhancements for Mine units when bought
		Enhancements::nonstandardEnhancementSet($this, 'Mines');
        
		// Remove IFF_SYS from enabled array because it's added by the 'Mines' set, but this unit already has one.
		$iffIndex = array_search('IFF_SYS', $this->enhancementOptionsEnabled);
		if ($iffIndex !== false) {
			unset($this->enhancementOptionsEnabled[$iffIndex]);
		}
        
		// Remove MINE_CTRL from enabled array because it's added by the 'Mines' set, but this unit already has one.
		$contIndex = array_search('MINE_CTRL', $this->enhancementOptionsEnabled);
		if ($contIndex !== false) {
			unset($this->enhancementOptionsEnabled[$contIndex]);
		}        

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new MagGravReactorTechnical(0, 1, 0, 3));
        $this->addPrimarySystem(2, new mineStealth(0, 1, 1));
        $this->addPrimarySystem(3, new MineControllerDEW(0, 1, 0, 1, 0, false, array('Fighters'))); //$armour, $maxhealth, $powerReq, $startArc, $endArc, $range/output, $accuracy 
        $this->addPrimarySystem(4, new PakmaraPlasmaWeb(0, 1, 1, 0, 360));
        $this->addPrimarySystem(5, new PakmaraPlasmaWeb(0, 1, 1, 0, 360));        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(7, new Structure(2, 8));
        
        	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    20 => "Structure",
            )
        );
        
    }
}
?>

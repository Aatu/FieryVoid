<?php declare(strict_types=1);
class dewMineSonoraqReev extends Mine{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->unofficial = true;     //official design with unofficial price change, to get the faction to balanced Tier 2 power level
		
		$this->pointCost = 40;
        $this->faction = "Cascor Commonwealth (reevaluated)";
        $this->phpclass = "dewMineSonoraqReev";
        $this->imagePath = "img/ships/cascorMine.png";
        $this->shipClass = "Sonoraq DEW Mine";
		$this->occurence = "common";
        $this->isd = 2200;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        $this->signature = 2;
        $this->detectedSignature = -2;           
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = -200; 
        $this->mineType = 'DEW';              
       		    	    	    	    
        //Block all enhancements for Mine units when bought
		Enhancements::nonstandardEnhancementSet($this, 'Mines');       

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new MagGravReactorTechnical(0, 1, 0, 2));
        $this->addPrimarySystem(2, new mineStealth(0, 1, 1));
        $this->addPrimarySystem(3, new MineControllerDEW(0, 1, 0, 25, 4)); //$armour, $maxhealth, $powerReq, $startArc, $endArc, $range/output, $accuracy 
        $this->addPrimarySystem(4, new IonTorpedo(0, 1, 1, 0, 360, 3));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(6, new Structure(2, 8));
        
        	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    20 => "Structure",
            )
        );
        
    }
}
?>

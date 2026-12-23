<?php declare(strict_types=1);
class dewMine41 extends Mine{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 64;
		$this->faction = "Torata Regency";
        $this->phpclass = "dewMine41";
        $this->imagePath = "img/ships/torataMine.png";
        $this->shipClass = "Class 4-1 DEW Mine";
		$this->occurence = "common";
		$this->variantOf = "Class 3-1 DEW Mine";
        $this->isd = 2200;
        $this->notes .= 'Has Command Controller';            
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        $this->signature = 2;
        $this->detectedSignature = -1;           
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = -200; 
        $this->mineType = 'DEW'; 
        $this->commandControl = true;                 
       		    	    	    	    
        //Block all enhancements for Mine units when bought
		Enhancements::nonstandardEnhancementSet($this, 'Mines');
        
		// Remove MINE_CTRL from enabled array because it's added by the 'Mines' set, but this unit already has one.
		$contIndex = array_search('MINE_CTRL', $this->enhancementOptionsEnabled);
		if ($contIndex !== false) {
			unset($this->enhancementOptionsEnabled[$contIndex]);
		}                

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new MagGravReactorTechnical(0, 1, 0, 6));
        $this->addPrimarySystem(2, new mineStealth(0, 1, 1));
        $this->addPrimarySystem(3, new MineControllerDEW(0, 1, 0, 8, 4)); //$armour, $maxhealth, $powerReq, $startArc, $endArc, $range/output, $accuracy 
        $this->addPrimarySystem(4, new LightParticleBeamShip(0, 1, 1, 0, 360));
        $this->addPrimarySystem(5, new LightParticleBeamShip(0, 1, 1, 0, 360));          
        $this->addPrimarySystem(6, new LaserAccelerator(0, 1, 1, 0, 360)); 
        $this->addPrimarySystem(7, new LightParticleBeamShip(0, 1, 1, 0, 360));
        $this->addPrimarySystem(8, new LightParticleBeamShip(0, 1, 1, 0, 360));                
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(10, new Structure(3, 18));
        
        	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    20 => "Structure",
            )
        );
        
    }
}
?>

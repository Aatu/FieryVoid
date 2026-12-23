<?php declare(strict_types=1);
class dewMineTerrainMissile extends Mine{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 35;
		$this->faction = "Terrain";
        $this->phpclass = "dewMineTerrainMissile";
        $this->imagePath = "img/ships/korlyan_mine.png";
        $this->shipClass = "DEW Mine (Missile)";
		$this->occurence = "common";
		//$this->variantOf = "DEW Mine (Beam)";
		$this->variantOf = 'NONE';        
        $this->isd = 2200;
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        $this->signature = 3;
        $this->detectedSignature = 2;           
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = -200; 
        $this->notes = 'Has IFF System';
        $this->mineType = 'DEW';         

        $this->IFFSystem = true; //Comes with IFF as standard
       		    	    	    	    
        //Block all enhancements for Mine units when bought
		Enhancements::nonstandardEnhancementSet($this, 'Mines');	
		
		// Remove IFF_SYS from enabled array because it's added by the 'Mines' set, but this unit already has one.
		$iffIndex = array_search('IFF_SYS', $this->enhancementOptionsEnabled);
		if ($iffIndex !== false) {
			unset($this->enhancementOptionsEnabled[$iffIndex]);
		}
        
	    //ammo magazine itself (AND its missile options)
	    $ammoMagazine = new AmmoMagazine(4); //pass magazine capacity 
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
	    $ammoMagazine->addAmmoEntry(new AmmoMissileB(), 4); //add full load of basic missiles                 


        $this->addPrimarySystem(1, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(2, new MagGravReactorTechnical(0, 1, 0, 1));
        $this->addPrimarySystem(3, new mineStealth(0, 1, 1));
        $this->addPrimarySystem(4, new MineControllerDEW(0, 1, 0, 20, 2, true)); //$armour, $maxhealth, $powerReq, $startArc, $endArc, $range/output, $accuracy 
        $this->addPrimarySystem(5, new AmmoMissileRackS(0, 1, 0, 0, 360, $ammoMagazine, false));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(7, new Structure(0, 6));
        
        	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    20 => "Structure",
            )
        );
        
    }
}
?>

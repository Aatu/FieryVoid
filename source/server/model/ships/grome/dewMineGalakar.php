<?php declare(strict_types=1);
class dewMineGalakar extends Mine{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 36;
		$this->faction = "Grome Autocracy";
        $this->phpclass = "dewMineGalakar";
        $this->imagePath = "img/ships/gromeMine.png";
        $this->shipClass = "Galakar DEW Mine";
		$this->occurence = "common";
		$this->variantOf = "Lektha DEW Mine";
        $this->isd = 2200;          
        
        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        $this->signature = 4;
        $this->detectedSignature = 2;           
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = -200; 
        $this->mineType = 'DEW';                
       		    	    	    	    
        //Block all enhancements for Mine units when bought
		Enhancements::nonstandardEnhancementSet($this, 'Mines');

 	    //ammo magazine itself (AND its missile options)
	    $ammoMagazine = new AmmoMagazine(20); //pass magazine capacity 
	    $this->addPrimarySystem(0, $ammoMagazine); //fit to ship immediately
	    $ammoMagazine->addAmmoEntry(new AmmoMShellBasic(), 20); //add full load of basic shells 

	    //$this->enhancementOptionsEnabled[] = 'SHELL_MFLH';//add enhancement options for ammo - Medium Flash Shell  
	    //$this->enhancementOptionsEnabled[] = 'SHELL_MSCT';//add enhancement options for ammo - Medium Scatter Shell		    
	    //$this->enhancementOptionsEnabled[] = 'SHELL_MHVY';//add enhancement options for ammo - Medium Heavy Shell		    
	    //$this->enhancementOptionsEnabled[] = 'SHELL_MLR';//add enhancement options for ammo - Medium Long Range Shell	     

        $this->addPrimarySystem(1, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(2, new MagGravReactorTechnical(0, 1, 0, 2));
        $this->addPrimarySystem(3, new mineStealth(0, 1, 1));
        $this->addPrimarySystem(4, new MineControllerDEW(0, 1, 0, 10, 0)); //$armour, $maxhealth, $powerReq, $startArc, $endArc, $range/output, $accuracy 
        $this->addPrimarySystem(5, new AmmoMediumRailGun(0, 1, 1, 0, 360, $ammoMagazine));      
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(7, new Structure(2, 15));
        
        	//d20 hit chart
        $this->hitChart = array(
            0=> array(
                    20 => "Structure",
            )
        );
        
    }
}
?>

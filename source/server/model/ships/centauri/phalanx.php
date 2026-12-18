<?php declare(strict_types=1);
class Phalanx extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 250;
	$this->faction = "Centauri Republic";
        $this->phpclass = "Phalanx";
        $this->imagePath = "img/ships/phalanx.png";
        $this->shipClass = 'Phalanx OSAT';
	    $this->isd = 2210;
	    
        
        $this->forwardDefense = 9;
        $this->sideDefense = 9;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;
	
        $this->addPrimarySystem(new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(new Reactor(5, 7, 0, 0));
        $this->addPrimarySystem(new Scanner(5, 7, 2, 8)); 
        $this->addAftSystem(new Thruster(4, 6, 0, 0, 2)); 

        $this->addFrontSystem(new BattleLaser(4, 6, 6, 270, 90)); 
        $this->addFrontSystem(new BattleLaser(4, 6, 6, 270, 90)); 
        $this->addFrontSystem(new TwinArray(3, 6, 2, 180, 360));
        $this->addFrontSystem(new TwinArray(3, 6, 2, 0, 180));  
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(new Structure(5, 26));

        //Block some enhancements for OSAT units when bought
		Enhancements::nonstandardEnhancementSet($this, 'OSAT');        
	    

	//d20 hit chart
        $this->hitChart = array(
            0=> array( //PRIMARY
				9 => "Structure",
				11 => "2:Thruster",
				14 => "1:Battle Laser",
				16 => "1:Twin Array",
				18 => "Scanner",
				20 => "Reactor",
            )
        );
	    
	    
    }
}

?>

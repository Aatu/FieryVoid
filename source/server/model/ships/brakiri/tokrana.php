<?php declare(strict_types=1);
class Tokrana extends OSAT{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 200;
		$this->faction = "Brakiri Syndicracy";
        $this->phpclass = "Tokrana";
        $this->imagePath = "img/ships/tokrana.png";
        $this->shipClass = "Tokrana Satellite";
        $this->isd = 2216;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 10;
        
        $this->turncost = 0;
        $this->turndelaycost = 0;
        $this->accelcost = 0;
        $this->rollcost = 0;
        $this->pivotcost = 0;	
        $this->iniativebonus = 60;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 7, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 7, 3, 6)); 
		
        $this->addAftSystem(3, new GraviticShield(0, 6, 0, 2, 0, 360));
        $this->addAftSystem(4, new Thruster(4, 6, 0, 0, 2)); 

        $this->addFrontSystem(5, new GraviticCannon(4, 6, 5, 270, 90)); 
        $this->addFrontSystem(6, new GraviticCannon(4, 6, 5, 270, 90)); 
        $this->addFrontSystem(7, new GraviticBolt(3, 5, 2, 180, 360));  
        $this->addFrontSystem(8, new GraviticBolt(3, 5, 2, 0, 180));  

        $this->addPrimarySystem(9, new ShieldGenerator(4, 8, 2, 1));
        

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        
        $this->addPrimarySystem(11, new Structure(5, 30));

        //Block some enhancements for OSAT units when bought
        Enhancements::nonstandardEnhancementSet($this, 'OSAT');
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "2:Thruster",
					13 => "1:Gravitic Cannon",
					14 => "1:Gravitic Bolt",
					15 => "2:Gravitic Shield",
					17 => "Scanner",
					19 => "Reactor",
					20 => "Shield Generator",
			),
		);
    }
}

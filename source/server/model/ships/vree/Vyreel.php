<?php declare(strict_types=1);
class Vyreel extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 350;
		$this->faction = "Vree Conglomerate";
        $this->phpclass = "Vyreel";
        $this->imagePath = "img/ships/VreeVymish.png";
        $this->shipClass = "Vyreel Patrol Cruiser";
  	    $this->canvasSize = 100;
        $this->fighters = array("normal"=>6);
 
  		$this->occurence = "common";
    	$this->variantOf = 'Vymish Armed Trader';;        	
 		$this->unofficial = 'S'; //design released after AoG demise
	    
	    $this->isd = 2212;

        $this->forwardDefense = 12;
        $this->sideDefense = 12;
        
        $this->turncost = 0.50;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 0;
        $this->gravitic = true;             
        
        $this->iniativebonus = 12 *5;

        
        $this->addPrimarySystem(0, new Reactor(3, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 6, 6));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 6, 2));
		$this->addPrimarySystem(4, new Hangar(3, 2, 1, 0, "shuttles"));		
		$this->addPrimarySystem(5, new Hangar(3, 6, 6, 0, "fighters"));
		$this->addPrimarySystem(6, new CargoBay(3, 20));		
		$thrust = new GraviticThruster(3, 12, 0, 6, 3);
		$thrust->startArc = 240;
		$thrust->endArc = 300;
		$this->addPrimarySystem(7, $thrust);
        $thrust = new GraviticThruster(3, 12, 0, 6, 1);
		$thrust->startArc = 300;
		$thrust->endArc = 60;
		$this->addPrimarySystem(8, $thrust); 
        $thrust = new GraviticThruster(3, 12, 0, 6, 2);
		$thrust->startArc = 120;
		$thrust->endArc = 240;
		$this->addPrimarySystem(9, $thrust);   
        $thrust = new GraviticThruster(3, 12, 0, 6, 4);
		$thrust->startArc = 60;
		$thrust->endArc = 120;
		$this->addPrimarySystem(10, $thrust);                    
        //setArcRestriction: every primary-mounted Vree weapon can JAM. Whenever it is damaged it rolls
        //a separate d20 (17+) and locks to the forward 330..30. See Weapon::testArcRestriction.
        $gun = new AntiprotonGun(2, 0, 0, 0, 360);
        $gun->setArcRestriction(330, 30);
        $this->addPrimarySystem(11, $gun);
        $gun = new AntiprotonGun(2, 0, 0, 0, 360);
        $gun->setArcRestriction(330, 30);
        $this->addPrimarySystem(12, $gun);
		        
        $this->addFrontSystem(13, new AntiprotonDefender(2, 0, 0, 240, 0));
        $this->addFrontSystem(14, new AntiprotonDefender(2, 0, 0, 0, 120));

        $this->addAftSystem(15, new AntiprotonDefender(2, 0, 0, 180, 300));
        $this->addAftSystem(16, new AntiprotonDefender(2, 0, 0, 60, 180));        
       

		//structures
        $this->addPrimarySystem(18, new Structure(3, 60));
		
		$this->hitChart = array(
			0=> array(
				11 => "Hangar",
				14 => "Scanner",
				17 => "Engine",
				19 => "Reactor",
				20 => "C&C",
			),
			1=> array(
				6 => "TAG:Thruster",			
				9 => "TAG:Weapon",			
				17 => "Structure",
				20 => "Primary",
			),
			2=> array(
				6 => "TAG:Thruster",			
				9 => "TAG:Weapon",			
				17 => "Structure",
				20 => "Primary",
			),
		); 
    }
}

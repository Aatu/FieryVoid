<?php declare(strict_types=1);
class swBulkTransport extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 80;
	$this->faction = "StarWars";
        $this->phpclass = "swBulkTransport";
        $this->imagePath = "img/starwars/BulkTransport.png";
        $this->shipClass = "Action VI Bulk Transport";
	    
      
		$this->isd = "Galactic Republic";
		$this->notes = "Primary users: Common (civilian).";
      
	$this->unofficial = true;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 15;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 4;
	$this->iniativebonus = 2 *5; //as semi-civilian ship, initiative isn't what it would be for a true warship
        
        $this->addPrimarySystem(0, new Reactor(3, 10, 0, 3));
        $this->addPrimarySystem(1, new SWScanner(3, 8, 3, 2));
        $this->addPrimarySystem(2, new Engine(3, 13, 0, 8, 3));
        $this->addPrimarySystem(3, new CnC(3, 8, 0, 0));
	$this->addPrimarySystem(4, new Thruster(2, 10, 0, 4, 3));
	$this->addPrimarySystem(5, new Thruster(2, 10, 0, 4, 4));
	$this->addPrimarySystem(6, new CargoBay(1, 80));
	$this->addPrimarySystem(7, new CargoBay(1, 80));
	    
	$hyperdrive = new JumpEngine(3, 8, 4, 10);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addPrimarySystem(8, $hyperdrive);
	    
	//$this->addPrimarySystem(new SWMediumTLaser(2, 0, 360, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	//$this->addPrimarySystem(new SWMediumTLaser(2, 0, 360, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
			    
        $this->addFrontSystem(9, new Thruster(1, 10, 0, 3, 1));
        $this->addFrontSystem(10, new Thruster(1, 10, 0, 3, 1));
	$this->addFrontSystem(11, new Hangar(1, 6));
	$this->addFrontSystem(12, new SWRayShield(2,6,3,2,270,90)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
		
        $this->addAftSystem(13, new Thruster(2, 10, 0, 4, 2));
	$this->addAftSystem(14, new Thruster(2, 10, 0, 4, 2));
	$this->addAftSystem(15, new SWRayShield(2,6,1,1,90,270)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
       
        $this->addPrimarySystem(17, new Structure( 2, 40));
	    
	    
	    
        $this->hitChart = array(
        		0=> array(
        				7 => "Thruster",
        				13 => "Cargo Bay",
        				15 => "Scanner",
        				17 => "Engine",
        				18 => "Hyperdrive",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				3 => "Thruster",
        				4 => "Ray Shield",
        				5 => "Hangar",
        				10 => "0:Cargo Bay",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				4 => "Thruster",
        				5 => "Ray Shield",
        				10 => "0:Cargo Bay",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
	    
	    
    }
}
?>

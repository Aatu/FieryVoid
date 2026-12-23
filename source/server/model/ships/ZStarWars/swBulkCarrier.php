<?php declare(strict_types=1);
class swBulkCarrier extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 400;
	$this->faction = "StarWars";
        $this->phpclass = "swBulkCarrier";
        $this->imagePath = "img/starwars/BulkCarrier.png";
	    //$this->canvasSize = 100;
        $this->shipClass = "Neutron Star Bulk Carrier";	
	$this->variantOf = "Neutron Star Bulk Cruiser";
	$this->fighters = array("Fighter Squadrons"=>3);
  
  
		$this->isd = "Galactic Civil War";
		$this->notes = "Primary users: Galactic Empire, Rebel Alliance.";
	    
    
	$this->unofficial = true;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 3;
	$this->iniativebonus = 4 *5; 
        
	$this->addPrimarySystem(0, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 14, 0, 4));
        $this->addPrimarySystem(2, new SWScanner(4, 16, 8, 5));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 9, 3));
	$this->addPrimarySystem(4, new Hangar(2, 38));   
	$this->addPrimarySystem(5, new Thruster(3, 12, 0, 4, 3));
	$this->addPrimarySystem(6, new Thruster(3, 12, 0, 4, 4));
	$hyperdrive = new JumpEngine(4, 14, 5, 15);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addPrimarySystem(7, $hyperdrive);

        $this->addFrontSystem(8, new Thruster(2, 15, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(2, 15, 0, 4, 1));
	$this->addFrontSystem(10, new SWRayShield(2,10,6,1,270,90)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(11, new CargoBay(2, 80));
	$this->addFrontSystem(12, new SWMediumLaser(1, 240, 360, 4)); //armor, arc and number of weapon in common housing!
	$this->addFrontSystem(13, new SWMediumLaser(1, 300, 60, 4)); //armor, arc and number of weapon in common housing!
	$this->addFrontSystem(14, new SWMediumLaser(1, 300, 60, 4)); //armor, arc and number of weapon in common housing!
	$this->addFrontSystem(15, new SWMediumLaser(1, 0, 120, 4)); //armor, arc and number of weapon in common housing!


        $this->addAftSystem(16, new Thruster(3, 10, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(3, 10, 0, 3, 2));
	$this->addAftSystem(18, new Thruster(3, 10, 0, 3, 2));
	$this->addAftSystem(19, new SWRayShield(2,10,6,1,90,270)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addAftSystem(20, new CargoBay(2, 80));
	$this->addAftSystem(21, new SWMediumLaser(1, 180, 300, 4)); //armor, arc and number of weapon in common housing!
	$this->addAftSystem(22, new SWMediumLaser(1, 120, 240, 4)); //armor, arc and number of weapon in common housing!
	$this->addAftSystem(23, new SWMediumLaser(1, 120, 240, 4)); //armor, arc and number of weapon in common housing!
	$this->addAftSystem(24, new SWMediumLaser(1, 60, 180, 4)); //armor, arc and number of weapon in common housing!
    
        $this->addFrontSystem(25, new Structure( 3, 40));
        $this->addAftSystem(26, new Structure( 4, 36));
        $this->addPrimarySystem(28, new Structure( 3, 44));
	    
	    
        $this->hitChart = array(
        		0=> array(
					7 => "Structure",
        				9 => "Thruster",
		        		10 => "Hyperdrive",
					14=> "Hangar",
        				16 => "Scanner",
        				18 => "Engine",
        				19 => "Reactor",
					20 => "C&C",
        		),
        		1=> array(
        				4 => "Thruster",
        				6 => "Ray Shield",
        				9 => "Medium Laser",
					13 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				5 => "Thruster",
        				7 => "Ray Shield",
        				10 => "Medium Laser",	
					14 => "Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
	    
	    
    }
}
?>

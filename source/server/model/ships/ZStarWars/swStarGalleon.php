<?php declare(strict_types=1);
class swStarGalleon extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 425;
	$this->faction = "StarWars";
        $this->phpclass = "swStarGalleon";
        $this->imagePath = "img/starwars/StarGalleon.png";
	    //$this->canvasSize = 100;
        $this->shipClass = "Star Galleon";
	
		$this->isd = "Galactic Civil War";
		$this->notes = "Primary users: Galactic Empire.";
    
	$this->unofficial = true;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 14;
        
        $this->turncost = 0.75;
        $this->turndelaycost = 0.75;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
	$this->iniativebonus = 6 *5; 
        
	$this->addPrimarySystem(0, new CnC(4, 9, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 14, 0, 4));
        $this->addPrimarySystem(2, new SWScanner(4, 12, 5, 4));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 9, 3));
	$this->addPrimarySystem(4, new Hangar(2, 2));   
	$this->addPrimarySystem(5, new Thruster(3, 12, 0, 4, 3));
	$this->addPrimarySystem(6, new Thruster(3, 12, 0, 4, 4));
	$hyperdrive = new JumpEngine(4, 14, 5, 15);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addPrimarySystem(7, $hyperdrive);
	$this->addPrimarySystem(8, new CargoBay(2, 80));
	$this->addPrimarySystem(9, new CargoBay(2, 80));

        $this->addFrontSystem(10, new Thruster(3, 15, 0, 4, 1));
        $this->addFrontSystem(11, new Thruster(3, 15, 0, 4, 1));
	$this->addFrontSystem(12, new SWRayShield(2,12,6,2,270,90)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(13, new SWCapitalConcussion(3, 240, 120, 2)); 
	$this->addFrontSystem(14, new SWMediumTLaser(3, 240, 360, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(15, new SWMediumTLaser(3, 0, 120, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!

        $this->addAftSystem(16, new Thruster(3, 10, 0, 3, 2));
        $this->addAftSystem(17, new Thruster(3, 10, 0, 3, 2));
	$this->addAftSystem(18, new Thruster(3, 10, 0, 3, 2));
	$this->addAftSystem(19, new SWRayShield(2,12,6,2,90,270)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addAftSystem(20, new SWMediumTLaser(3, 180, 360, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(21, new SWMediumTLaser(3, 60, 300, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(22, new SWMediumTLaser(3, 0, 180, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
    
        $this->addFrontSystem(23, new Structure( 4, 40));
        $this->addAftSystem(24, new Structure( 4, 40));
        $this->addPrimarySystem(26, new Structure( 4, 40));
	    
	    
        $this->hitChart = array(
        		0=> array(
					8 => "Structure",
        				10 => "Thruster",
		        		11 => "Hyperdrive",
					12=> "Hangar",
        				16 => "Cargo Bay",
        				17 => "Scanner",
        				18 => "Engine",
        				19 => "Reactor",
					20 => "C&C",
        		),
        		1=> array(
        				3 => "Thruster",
        				4 => "Ray Shield",
        				5 => "Capital Concussion Missile",	
        				7 => "Medium Turbolaser",
					11 => "0:Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				4 => "Thruster",
        				5 => "Ray Shield",
        				7 => "Medium Turbolaser",	
					11 => "0:Cargo Bay",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
	    
	    
    }
}
?>

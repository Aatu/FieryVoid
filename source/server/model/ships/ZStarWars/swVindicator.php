<?php declare(strict_types=1);
class swVindicator extends BaseShipNoFwd{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 550;
	$this->faction = "StarWars";
        $this->phpclass = "swVindicator";
        $this->imagePath = "img/starwars/vindicator.png";
	    //$this->canvasSize = 100;
        $this->shipClass = "Vindicator Patrol Ship";
	    
	    
		$this->isd = "early Galactic Civil War";
		$this->notes = "Primary users: Galactic Empire";

	$this->fighters = array("Fighter Squadrons"=>2);
	
	$this->unofficial = true;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 4;
	$this->iniativebonus = 2 *5; 

	$this->addPrimarySystem(0, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(1, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(4, 16, 6, 6));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 10, 3));
	$this->addPrimarySystem(4, new Hangar(3, 24));   
	$hyperdrive = new JumpEngine(4, 16, 5, 15);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addPrimarySystem(5, $hyperdrive);

        $this->addLeftSystem(6, new Thruster(3, 15, 0, 4, 1));
        $this->addLeftSystem(7, new Thruster(3, 15, 0, 6, 3));
	$this->addLeftSystem(8, new SWRayShield(3,15,9,3,210,360)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addLeftSystem(9, new SWLightLaser(2, 240, 60, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(10, new SWLightTLaser(3, 240, 0, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(11, new SWMediumTLaser(3, 240, 0, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!	
	$this->addLeftSystem(12, new SWMediumTLaser(3, 270, 30, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(13, new SWMediumTLaser(3, 300, 60, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!

        $this->addRightSystem(14, new Thruster(3, 15, 0, 4, 1));     	    
	$this->addRightSystem(15, new Thruster(3, 15, 0, 6, 4));
	$this->addRightSystem(16, new SWRayShield(3,15,9,3,0,150)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addRightSystem(17, new SWLightLaser(2, 300, 120, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(18, new SWLightTLaser(3, 0, 120, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(19, new SWMediumTLaser(3, 0, 120, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(20, new SWMediumTLaser(3, 300, 60, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(21, new SWMediumTLaser(3, 330, 90, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!

        $this->addAftSystem(22, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(23, new Thruster(3, 12, 0, 4, 2));
	$this->addAftSystem(24, new Thruster(3, 12, 0, 4, 2));
	$this->addAftSystem(25, new SWRayShield(2,12,3,2,150,210)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addAftSystem(26, new SWLightLaser(2, 180, 0, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(27, new SWLightLaser(2, 120, 300, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(28, new SWLightTLaser(3, 180, 300, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(29, new SWLightTLaser(3, 60, 180, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
        $this->addAftSystem(30, new SWLightLaser(2, 60, 240, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(31, new SWLightLaser(2, 0, 180, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	
	    
        $this->addRightSystem(32, new Structure( 4, 50));
        $this->addLeftSystem(33, new Structure( 4, 50));
        $this->addAftSystem(34, new Structure( 4, 36));
        $this->addPrimarySystem(36, new Structure( 4, 50));
	    
	    
        $this->hitChart = array(
        		0=> array(
					9 => "Structure",
		        		11 => "Hyperdrive",
					14=> "Hangar",
        				16 => "Scanner",
        				18 => "Engine",
        				19 => "Reactor",
					20 => "C&C",
        		),
        		2=> array(
        				4 => "Thruster",
        				5 => "Ray Shield",
					7 => "Light Turbolaser",
		        		9 => "Light Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster", //that's both Retro and Side thruster!
        				5 => "Ray Shield",
        				7 => "Medium Turbolaser",
					9 => "Light Turbolaser",
					10 => "Light Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster", //that's both Retro and Side thruster!
        				5 => "Ray Shield",
        				7 => "Medium Turbolaser",
					9 => "Light Turbolaser",
					10 => "Light Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
	    
	    
    }
}
?>

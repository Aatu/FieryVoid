<?php declare(strict_types=1);
class swDreadnought extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 550;
	$this->faction = "StarWars";
        $this->phpclass = "swDreadnought";
        $this->imagePath = "img/starwars/dreadnaught.png";
	    //$this->canvasSize = 100;
        $this->shipClass = "Dreadnought";	
	    
	$this->fighters = array("Fighter Squadrons"=>1);
	    
	    
		$this->isd = "100 BBY";
		$this->notes = "Primary users: common";
    
	$this->unofficial = true;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 4;
	$this->iniativebonus = 5 *5; 
        
	$this->addPrimarySystem(0, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(1, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(4, 12, 5, 4));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 9, 3));
	$this->addPrimarySystem(4, new Hangar(1, 12));   
	$this->addPrimarySystem(5, new Thruster(3, 14, 0, 4, 3));
	$this->addPrimarySystem(6, new Thruster(3, 14, 0, 4, 4));
	$hyperdrive = new JumpEngine(4, 16, 5, 15);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addPrimarySystem(7, $hyperdrive);

        $this->addFrontSystem(8, new Thruster(3, 15, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(3, 15, 0, 4, 1));
	$this->addFrontSystem(10, new SWRayShield(2,12,6,2,270,90)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(11, new SWLightTLaser(3, 240, 0, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!	
	$this->addFrontSystem(12, new SWLightTLaser(3, 240, 0, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated! 
	$this->addFrontSystem(13, new SWMediumTLaserE(3, 300, 60, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(14, new SWMediumTLaserE(3, 300, 60, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(15, new SWMediumTLaserE(3, 300, 60, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(16, new SWLightTLaser(3, 0, 120, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(17, new SWLightTLaser(3, 0, 120, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	    
        $this->addAftSystem(18, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(3, 12, 0, 3, 2));
	$this->addAftSystem(20, new Thruster(3, 12, 0, 3, 2));
	$this->addAftSystem(21, new SWRayShield(2,12,6,2,90,270)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addAftSystem(22, new SWLightTLaser(3, 180, 300, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(23, new SWLightTLaser(3, 60, 180, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(24, new SWHeavyLaser(3, 180, 0, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(25, new SWHeavyLaser(3, 180, 0, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(26, new SWHeavyLaser(3, 0, 180, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(27, new SWHeavyLaser(3, 0, 180, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(28, new SWMediumTLaserE(3, 120, 240, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(29, new SWMediumTLaserE(3, 120, 240, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(30, new SWMediumTLaserE(3, 120, 240, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!

    
	    
        $this->addFrontSystem(31, new Structure( 4, 55));
        $this->addAftSystem(32, new Structure( 4, 55));
        $this->addPrimarySystem(34, new Structure( 4, 55));
	    
	    
        $this->hitChart = array(
        		0=> array(
					8 => "Structure",
        				10 => "Thruster",
		        		12 => "Hyperdrive",
					14=> "Hangar",
        				16 => "Scanner",
        				18 => "Engine",
        				19 => "Reactor",
					20 => "C&C",
        		),
        		1=> array(
        				2 => "Thruster",
        				3 => "Ray Shield",
        				6 => "Medium Turbolaser (Early)",
						9 => "Light Turbolaser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				4 => "Thruster",
        				5 => "Ray Shield",
        				8 => "Medium Turbolaser (Early)",	
						9 => "Light Turbolaser",
		        		11 => "Heavy Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
	    
	    
    }
}
?>

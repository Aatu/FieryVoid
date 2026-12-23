<?php declare(strict_types=1);
class swAssaultFrigateSmallCap extends BaseShipNoAft{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 750;
	$this->faction = "StarWars";
        $this->phpclass = "swAssaultFrigateSmallCap";
        $this->imagePath = "img/starwars/assaultfrigate.png";
	    //$this->canvasSize = 100;
        $this->shipClass = "Rebel Assault Frigate";
	    
	    
		$this->isd = "1 BBY";
		$this->notes = "Primary users: Rebel Alliance, New Republic";
	
	$this->fighters = array("Assault Squadrons" => 0.5); //Wookiepedia: "at least one assault transport". Dreadnought (on which Assult Frigate is loosely based) could house a squadron.

	$this->unofficial = true;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.75;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 4;
	$this->iniativebonus = 10; 
        
	$this->addPrimarySystem(0, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(1, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(4, 12, 6, 6));
        $this->addPrimarySystem(3, new Engine(4, 15, 0, 10, 3));
	$this->addPrimarySystem(4, new Catapult(1, 6));   
        $this->addPrimarySystem(5, new Thruster(3, 12, 0, 4, 2));
        $this->addPrimarySystem(6, new Thruster(3, 12, 0, 4, 2));
	$this->addPrimarySystem(7, new Thruster(3, 12, 0, 4, 2));
	$hyperdrive = new JumpEngine(4, 16, 5, 15);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addPrimarySystem(8, $hyperdrive);

        $this->addFrontSystem(9, new Thruster(3, 15, 0, 4, 1));
        $this->addFrontSystem(10, new Thruster(3, 15, 0, 4, 1));
	$this->addFrontSystem(11, new SWRayShield(3,15,9,3,300,60)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(12, new SWLightTLaser(2, 240, 0, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated! 
	$this->addFrontSystem(13, new SWHeavyTLaser(3, 270, 30, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(14, new SWHeavyTLaser(3, 300, 60, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(15, new SWHeavyTLaser(3, 330, 90, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(16, new SWLightTLaser(2, 0, 120, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!

	$this->addLeftSystem(17, new Thruster(3, 14, 0, 6, 3));
	$this->addLeftSystem(18, new SWRayShield(2,12,6,2,180,300)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addLeftSystem(19, new SWLightTLaser(2, 240, 0, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(20, new SWLightTLaser(2, 240, 0, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(21, new SWHeavyLaser(2, 180, 0, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(22, new SWHeavyLaser(2, 180, 0, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(23, new SWHeavyTLaser(3, 240, 0, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!

	$this->addRightSystem(24, new Thruster(3, 14, 0, 6, 4));
	$this->addRightSystem(25, new SWRayShield(2,12,6,2,60,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addRightSystem(26, new SWLightTLaser(2, 0, 120, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!	    
	$this->addRightSystem(27, new SWLightTLaser(2, 0, 120, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(28, new SWHeavyLaser(2, 0, 180, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(29, new SWHeavyLaser(2, 0, 180, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(30, new SWHeavyTLaser(3, 0, 120, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
    
	    
        $this->addFrontSystem(31, new Structure( 4, 50));
        $this->addLeftSystem(32, new Structure( 4, 40));
        $this->addRightSystem(33, new Structure( 4, 40));
        $this->addPrimarySystem(35, new Structure( 4, 50));
	    
	    
        $this->hitChart = array(
        		0=> array(
					10 => "Structure",
        				12 => "Thruster",
		        		13 => "Hyperdrive",
					14=> "Catapult",
        				16 => "Scanner",
        				18 => "Engine",
        				19 => "Reactor",
					20 => "C&C",
        		),
        		1=> array(
        				2 => "Thruster",
        				3 => "Ray Shield",
        				7 => "Heavy Turbolaser",
						9 => "Light Turbolaser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				2 => "Thruster",
        				3 => "Ray Shield",
        				5 => "Heavy Turbolaser",	
						7 => "Light Turbolaser",
		        		9 => "Heavy Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				2 => "Thruster",
        				3 => "Ray Shield",
        				5 => "Heavy Turbolaser",	
						7 => "Light Turbolaser",
		        		9 => "Heavy Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
	    
	    
    }
}
?>

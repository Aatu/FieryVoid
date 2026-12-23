<?php declare(strict_types=1);
class swMonCalMC30c extends HeavyCombatVesselLeftRight{
	/*eggshell torpedo frigate*/
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 600; 
	$this->faction = "StarWars";
        $this->phpclass = "swMonCalMC30c";
        $this->imagePath = "img/starwars/mc30.png";
	    //$this->canvasSize = 100;
        $this->shipClass = "Mon Calamari MC 30c Torpedo Frigate";
        $this->limited = 33; //limited deployment

		$this->isd = "Galactic Civil War";
		$this->notes = "Primary users: Rebel Alliance, New Republic";
	
	$this->unofficial = true;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
	$this->iniativebonus = 8 *5; 
        
	$this->addAftSystem(0, new Thruster(2, 8, 0, 4, 1));
	$this->addAftSystem(1, new Thruster(2, 8, 0, 4, 1));
	$this->addFrontSystem(2, new SWRayShield(3,8,4,2,270,90)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addPrimarySystem(3, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(4, new Reactor(3, 14, 0, 0));
        $this->addPrimarySystem(5, new SWScanner(3, 12, 6, 6));
        $this->addPrimarySystem(6, new Engine(3, 8, 0, 5, 3));
        $this->addPrimarySystem(7, new Engine(3, 8, 0, 5, 3));
	$hyperdrive = new JumpEngine(3, 14, 5, 15);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addAftSystem(8, $hyperdrive);
	$this->addFrontSystem(9, new SWRayShield(3,8,4,2,90,270)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addAftSystem(10, new Thruster(2, 8, 0, 4, 2));
	$this->addAftSystem(11, new Thruster(2, 8, 0, 4, 2));
	$this->addAftSystem(12, new Thruster(2, 8, 0, 4, 2));

        $this->addLeftSystem(13, new Thruster(2, 6, 0, 3, 3));
        $this->addLeftSystem(14, new Thruster(2, 6, 0, 3, 3));
	$this->addLeftSystem(15, new SWRayShield(2,12,8,3,180,360)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addLeftSystem(16, new SWMediumTLaser(2, 210, 360, 2));
	$this->addLeftSystem(17, new SWMediumTLaser(2, 210, 360, 2));
	$this->addLeftSystem(18, new SWCapitalProton(2, 210, 360, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(19, new SWCapitalProton(2, 210, 360, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(20, new SWCapitalProton(2, 180, 330, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(21, new SWMediumLaser(2, 180, 0, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(22, new SWMediumLaser(2, 180, 0, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	    
        $this->addRightSystem(23, new Thruster(2, 6, 0, 3, 4));
	$this->addRightSystem(24, new Thruster(2, 6, 0, 3, 4));
	$this->addRightSystem(25, new SWRayShield(2,12,8,3,0,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addRightSystem(26, new SWMediumTLaser(2, 0, 150, 2));
	$this->addRightSystem(27, new SWMediumTLaser(2, 0, 150, 2));
	$this->addRightSystem(28, new SWCapitalProton(2, 0, 150, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(29, new SWCapitalProton(2, 0, 150, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(30, new SWCapitalProton(2, 30, 180, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(31, new SWMediumLaser(2, 0, 180, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(32, new SWMediumLaser(2, 0, 180, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	    
    
	    
        $this->addLeftSystem(33, new Structure( 2, 40));
        $this->addRightSystem(34, new Structure( 2, 40));
        $this->addPrimarySystem(36, new Structure( 3, 40));
	    
	    
        $this->hitChart = array(
        		0=> array(
					8 => "Structure",
        				10 => "1:Ray Shield",
        				13 => "2:Thruster",
		        		14 => "2:Hyperdrive",
        				16 => "Scanner",
        				18 => "Engine",
        				19 => "Reactor",
					20 => "C&C",
        		),
            
        		3=> array(
        				2 => "Thruster",
        				3 => "Ray Shield",
        				6 => "Capital Proton Torpedo",	
						8 => "Medium Turbolaser",
		        		10 => "Medium Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
            
        		4=> array(
        				2 => "Thruster",
        				3 => "Ray Shield",
        				6 => "Capital Proton Torpedo",	
						8 => "Medium Turbolaser",
		        		10 => "Medium Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
            
        );
	    
	    
    }
}
?>

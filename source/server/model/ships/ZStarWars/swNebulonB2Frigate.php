<?php declare(strict_types=1);
class swNebulonB2Frigate extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 525;
	$this->faction = "StarWars";
        $this->phpclass = "swNebulonB2Frigate";
        $this->imagePath = "img/starwars/Nebulon-B2.png";
	$this->canvasSize = 200;
        $this->shipClass = "Nebulon-B2 Frigate";
        

		$this->isd = "Galactic Civil War";
		$this->notes = "Primary users: Galactic Empire";
	    
	$this->fighters = array("Fighter Squadrons"=>2);
	    
	$this->unofficial = true;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.75;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 4;
	$this->iniativebonus = 6 *5; 
        
	$this->addPrimarySystem(0, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(3, 12, 6, 5));
        $this->addPrimarySystem(3, new Engine(3, 15, 0, 6, 3));
	$this->addPrimarySystem(4, new Thruster(2, 15, 0, 5, 3));
	$this->addPrimarySystem(5, new Thruster(2, 15, 0, 5, 4));

        $this->addFrontSystem(6, new Thruster(2, 12, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(2, 12, 0, 4, 1));
	$this->addFrontSystem(8, new Hangar(1, 14));        
	$this->addFrontSystem(9, new SWRayShield(2,12,4,2,270,90)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(10, new SWMediumTLaser(2, 240, 360, 3)); //armor, arc and number of weapon in common housing!
	$this->addFrontSystem(11, new SWHeavyTLaser(2, 270, 30, 2)); //armor, arc and number of weapon in common housing!
	$this->addFrontSystem(12, new SWMediumTLaser(2, 300, 60, 3)); //armor, arc and number of weapon in common housing!
	$this->addFrontSystem(13, new SWHeavyTLaser(2, 330, 90, 2)); //armor, arc and number of weapon in common housing!
	$this->addFrontSystem(14, new SWMediumTLaser(2, 0, 120, 3)); //armor, arc and number of weapon in common housing!
	$this->addFrontSystem(15, new SWMediumLaser(2, 240, 60, 2)); //armor, arc and number of weapon in common housing!
	$this->addFrontSystem(16, new SWMediumLaser(2, 300, 120, 2)); //armor, arc and number of weapon in common housing!
	    
	$this->addAftSystem(17, new Engine(3, 14, 0, 5, 3));
	$hyperdrive = new JumpEngine(3, 16, 5, 15);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addAftSystem(18, $hyperdrive);
        $this->addAftSystem(19, new Thruster(2, 12, 0, 4, 2));
        $this->addAftSystem(20, new Thruster(2, 12, 0, 4, 2));
	$this->addAftSystem(21, new Thruster(2, 12, 0, 4, 2));
	$this->addAftSystem(22, new SWRayShield(2,12,4,2,90,270)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addAftSystem(23, new SWMediumLaser(2, 180, 360, 2)); //armor, arc and number of weapon in common housing!
	$this->addAftSystem(24, new SWMediumLaser(2, 120, 300, 2)); //armor, arc and number of weapon in common housing!
	$this->addAftSystem(25, new SWMediumLaser(2, 60, 240, 2)); //armor, arc and number of weapon in common housing!
	$this->addAftSystem(26, new SWMediumLaser(2, 0, 180, 2)); //armor, arc and number of weapon in common housing!
	$this->addAftSystem(27, new SWAntifighterConcussion(2, 240, 120, 2)); //armor, arc and number of weapon in common housing!
	    
        $this->addFrontSystem(28, new Structure( 4, 50));
        $this->addAftSystem(29, new Structure( 4, 36));
        $this->addPrimarySystem(31, new Structure( 4, 36));
	    
	    
        $this->hitChart = array(
        		0=> array(
					10 => "Structure",
        				13 => "Thruster",
        				15 => "Scanner",
        				18 => "Engine",
        				19 => "Reactor",
					20 => "C&C",
        		),
        		1=> array(
        				2 => "Thruster",
        				3 => "Ray Shield",
						7 => "Hangar",
        				9 => "Heavy Turbolaser",
        				11 => "Medium Turbolaser",
        				12 => "Medium Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				4 => "Thruster",
					6 => "Engine",		
		        		8 => "Hyperdrive",
					9 => "Ray Shield",
					11 => 'Medium Laser',
					12 => 'Antifighter Missile',
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
	    
	    
    }
}
?>

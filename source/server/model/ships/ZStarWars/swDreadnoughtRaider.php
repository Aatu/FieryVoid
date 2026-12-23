<?php declare(strict_types=1);
class swDreadnoughtRaider extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 600;
	$this->faction = "StarWars";
        $this->phpclass = "swDreadnoughtRaider";
        $this->imagePath = "img/starwars/dreadnaught.png";
	    //$this->canvasSize = 100;
        $this->shipClass = "Raider Dreadnought";	
	    
	$this->fighters = array("Fighter Squadrons"=>2);
	    
	$this->isd = "early Galactic Civil War";
	$this->notes = "Common (civilian/pirate).";

	$this->occurence = "uncommon";
	$this->variantOf = "Dreadnought";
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
        $this->addPrimarySystem(2, new SWScanner(4, 14, 5, 4));
        $this->addPrimarySystem(3, new Engine(4, 18, 0, 9, 3));
	$this->addPrimarySystem(4, new Hangar(1, 12));   
	$this->addPrimarySystem(5, new Thruster(3, 15, 0, 5, 3));
	$this->addPrimarySystem(6, new Thruster(3, 15, 0, 5, 4));
	$hyperdrive = new JumpEngine(4, 16, 5, 15);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addPrimarySystem(7, $hyperdrive);

        $this->addFrontSystem(8, new Thruster(3, 16, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(3, 16, 0, 4, 1));
	$this->addFrontSystem(10, new SWRayShield(2,12,6,2,270,90)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(11, new SWMediumIon(3, 240, 30, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(12, new SWMediumIon(3, 330, 120, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(13, new SWMediumTLaser(3, 300, 60, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(14, new SWMediumTLaser(3, 300, 60, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(15, new SWMediumTLaser(3, 300, 60, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(16, new SWHeavyLaser(3, 240, 60, 3));
	$this->addFrontSystem(17, new SWHeavyLaser(3, 300, 120, 3));	

    
        $this->addAftSystem(18, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(19, new Thruster(3, 12, 0, 3, 2));
	$this->addAftSystem(20, new Thruster(3, 12, 0, 3, 2));
	$this->addAftSystem(21, new SWRayShield(2,12,6,2,90,270)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addAftSystem(22, new Hangar(1, 12));
	$this->addAftSystem(23, new SWHeavyLaser(3, 180, 0, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(24, new SWHeavyLaser(3, 180, 0, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(25, new SWHeavyLaser(3, 120, 300, 3));
	$this->addAftSystem(26, new SWHeavyLaser(3, 60, 240, 3));
	$this->addAftSystem(27, new SWHeavyLaser(3, 0, 180, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(28, new SWHeavyLaser(3, 0, 180, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(29, new SWMediumTLaser(3, 120, 240, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(30, new SWMediumTLaser(3, 120, 240, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!

    
	    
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
        				3 => "Thruster",
        				4 => "Ray Shield",
        				7 => "Medium Turbolaser",
					8 => "Medium Ion Cannon",
		        		11 => "Heavy Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				4 => "Thruster",
        				5 => "Ray Shield",
        				7 => "Medium Turbolaser",	
					9 => "Hangar",
		        		12 => "Heavy Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
	    
	    
    }
}
?>
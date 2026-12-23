<?php declare(strict_types=1);
class swArquitensCommandCruiser extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 430;
	$this->faction = "StarWars";
        $this->phpclass = "swArquitensCommandCruiser";
        $this->imagePath = "img/starwars/ArquitensLightCruiser.png";
	$this->canvasSize = 200;
        $this->shipClass = "Arquitens Command Cruiser";
        

		$this->isd = "Galactic Civil War";
		$this->notes = "Primary users: Galactic Empire";
	    
	$this->fighters = array("Fighter Squadrons"=>0.5);
	    
	$this->unofficial = true;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 15;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 4;
	$this->iniativebonus = 6 *5; 
        
	$this->addPrimarySystem(0, new CnC(4, 14, 0, 0));
        $this->addPrimarySystem(1, new Reactor(4, 22, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(3, 12, 6, 5));
        $this->addPrimarySystem(3, new Engine(3, 18, 0, 8, 3));
	$this->addPrimarySystem(4, new Thruster(2, 15, 0, 5, 3));
	$this->addPrimarySystem(5, new Thruster(2, 15, 0, 5, 4));

        $this->addFrontSystem(6, new Thruster(2, 12, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(2, 12, 0, 4, 1));
     
	$this->addFrontSystem(8, new SWRayShield(2,12,6,3,270,90)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(9, new SWMediumTLaser(3, 240, 360, 2)); //armor, arc and number of weapon in common housing!
	$this->addFrontSystem(10, new SWMediumTLaser(3, 270, 60, 2)); //armor, arc and number of weapon in common housing!
	$this->addFrontSystem(11, new SWMediumTLaser(3, 300, 90, 2)); //armor, arc and number of weapon in common housing!
	$this->addFrontSystem(12, new SWMediumTLaser(3, 0, 120, 2)); //armor, arc and number of weapon in common housing!
	$this->addFrontSystem(13, new SWCapitalConcussion(2, 240, 360, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(14, new SWCapitalConcussion(2, 0, 120, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!

	    
	$hyperdrive = new JumpEngine(3, 16, 5, 15);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addAftSystem(15, $hyperdrive);
	$this->addAftSystem(16, new Hangar(2, 4));  
        $this->addAftSystem(17, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(3, 12, 0, 3, 2));
	$this->addAftSystem(19, new Thruster(3, 12, 0, 3, 2));
	$this->addAftSystem(20, new SWRayShield(2,12,4,2,90,270)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addAftSystem(21, new SWMediumLaser(2, 180, 360, 4)); //armor, arc and number of weapon in common housing!
	$this->addAftSystem(22, new SWMediumLaser(2, 180, 360, 4)); //armor, arc and number of weapon in common housing!
	$this->addAftSystem(23, new SWMediumLaser(2, 0, 180, 4)); //armor, arc and number of weapon in common housing!
	$this->addAftSystem(24, new SWMediumLaser(2, 0, 180, 4)); //armor, arc and number of weapon in common housing!
	//$this->addAftSystem(new SWAntifighterConcussion(2, 240, 120, 2)); //armor, arc and number of weapon in common housing!
	    
        $this->addFrontSystem(25, new Structure( 4, 48));
        $this->addAftSystem(26, new Structure( 4, 40));
        $this->addPrimarySystem(28, new Structure( 4, 36));
	    
	    
        $this->hitChart = array(
        		0=> array(
					9 => "Structure",
        				13 => "Thruster",
        				15 => "Scanner",
        				17 => "Engine",
        				19 => "Reactor",
					20 => "C&C",
        		),
        		1=> array(
        				3 => "Thruster",
        				4 => "Ray Shield",
        				8 => "Medium Turbolaser",
					10 => "Capital Concussion Missile",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				4 => "Thruster",
        				5 => "Ray Shield",
					6 => "Hangar",	
		        		8 => "Hyperdrive",
					11 => "Medium Laser",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
	    
	    
    }
}
?>
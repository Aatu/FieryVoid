<?php declare(strict_types=1);
class swCorellianGunship extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 425;
	$this->faction = "StarWars";
        $this->phpclass = "swcorelliangunship";
        $this->imagePath = "img/starwars/dp20.png";
	    $this->canvasSize = 100;
        $this->shipClass = "DP20 Corellian Gunship";
	    
	    
		$this->isd = "early Galactic Empire";
		$this->notes = "Primary users: common";
	    
	$this->unofficial = true;
        // $this->agile = true;
        
        $this->forwardDefense = 11;
        $this->sideDefense = 13;
        
        $this->turncost = 0.33;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 1;
        $this->pivotcost = 2;
	$this->iniativebonus = 12 *5; //true warship
        
        $this->addPrimarySystem(0, new Reactor(4, 16, 0, 3));
        $this->addPrimarySystem(1, new SWScanner(3, 8, 4, 4));
        $this->addPrimarySystem(2, new Engine(3, 12, 0, 8, 2));
        $this->addPrimarySystem(3, new CnC(4, 8, 0, 0));
	$this->addPrimarySystem(4, new Thruster(2, 8, 0, 4, 3));
	$this->addPrimarySystem(5, new Thruster(2, 8, 0, 4, 4));
	$this->addPrimarySystem(6, new SWLightLaser(1, 0, 360, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	    
	$hyperdrive = new JumpEngine(3, 6, 4, 10);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addPrimarySystem(7, $hyperdrive);
	    
	    
        $this->addFrontSystem(8, new Thruster(2, 8, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(2, 8, 0, 3, 1));
	$this->addFrontSystem(10, new SWCapitalConcussion(3, 300, 60, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(11, new SWRayShield(3,8,3,2,270,90)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(12, new SWMediumTLaser(3, 240, 60, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(13, new SWMediumTLaser(3, 240, 60, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(14, new SWMediumTLaser(3, 300, 120, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(15, new SWMediumTLaser(3, 300, 120, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
		
        $this->addAftSystem(16, new Thruster(3, 8, 0, 4, 2));
   	$this->addAftSystem(17, new Thruster(3, 8, 0, 4, 2));
	$this->addAftSystem(18, new SWRayShield(1,4,2,1,90,270)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addAftSystem(19, new SWLightLaser(1, 180, 0, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(20, new SWLightLaser(1, 0, 180, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!       

        $this->addPrimarySystem(22, new Structure(4, 38));
	    
	    
	    
        $this->hitChart = array(
        		0=> array(
        				7 => "Thruster",
						9 => "Light Laser", 
        				11 => "Hyperdrive",
						13 => "Scanner",
        				16 => "Engine",
       					19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				2 => "Thruster",
        				3 => "Ray Shield",
						5 => "Capital Concussion Missile",
        				8 => "Medium Turbolaser",
        				17 => "Structure",
           				20 => "Primary",
        		),
        		2=> array(
        				3 => "Thruster",
        				4 => "Ray Shield",
						6 => "Light Laser", 
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
	    
	    
    }
}
?>

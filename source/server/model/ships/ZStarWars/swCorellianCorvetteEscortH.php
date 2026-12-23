<?php declare(strict_types=1);
class swCorellianCorvetteEscortH extends MediumShip{
	/*anti-ship escort variant: additional turbolasers*/
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 275;
	$this->faction = "StarWars";
        $this->phpclass = "swcorelliancorvetteescorth";
        $this->imagePath = "img/starwars/cr90.png";
	    $this->canvasSize = 100;
        $this->shipClass = "Corellian Heavy Escort Corvette";
	    $this->variantOf = "Corellian Corvette";
	    $this->occurence = 'common';
	    
		$this->isd = "early Galactic Empire";
		$this->notes = "Primary users: common";
	    
	    
	$this->unofficial = true;
        // $this->agile = true;
        
        $this->forwardDefense = 10;
        $this->sideDefense = 15;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 4;
	$this->iniativebonus = 12 *5; 
        
        $this->addPrimarySystem(0, new Reactor(3, 10, 0, 0));
        $this->addPrimarySystem(1, new SWScanner(3, 8, 4, 4));
        $this->addPrimarySystem(2, new Engine(3, 13, 0, 9, 3));
	$this->addPrimarySystem(3, new Hangar(1, 2));
	$this->addPrimarySystem(4, new Thruster(2, 10, 0, 4, 3));
	$this->addPrimarySystem(5, new Thruster(2, 10, 0, 4, 4));
	$this->addPrimarySystem(6, new CargoBay(1, 10));
	$this->addPrimarySystem(7, new CargoBay(1, 10));
	    
	$hyperdrive = new JumpEngine(3, 8, 4, 10);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addPrimarySystem(8, $hyperdrive);
	    
	$this->addPrimarySystem(9, new SWMediumTLaser(2, 0, 360, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addPrimarySystem(10, new SWMediumTLaser(2, 0, 360, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
			    
	    

        $this->addFrontSystem(11, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(12, new Thruster(2, 10, 0, 3, 1));
        $this->addFrontSystem(13, new CnC(3, 8, 0, 0));
	$this->addFrontSystem(14, new SWRayShield(2,6,3,2,270,90)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(15, new SWLightTLaser(1, 180, 0, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(16, new SWLightTLaser(1, 0, 180, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	    
	    
        $this->addAftSystem(17, new Thruster(2, 9, 0, 3, 2));
        $this->addAftSystem(18, new Thruster(2, 11, 0, 4, 2));
	$this->addAftSystem(19, new Thruster(2, 9, 0, 3, 2));
	$this->addAftSystem(20, new SWRayShield(2,6,3,2,90,270)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addAftSystem(21, new SWLightTLaser(1, 180, 0, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(22, new SWLightTLaser(1, 0, 180, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	    
	    
        $this->addPrimarySystem(24, new Structure( 3, 50));
	    
	    
	    
        $this->hitChart = array(
        		0=> array(
        				7 => "Thruster",
        				11 => "Cargo Bay",
        				13 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				18 => "Hyperdrive",
        				20 => "Reactor",
        		),
        		1=> array(
        				2 => "Thruster",
						3 => "Ray Shield",
						5 => 'Light Turbolaser',
        				8 => "0:Medium Turbolaser",
        				16 => "Structure",
        				17 => "C&C",
        				20 => "Primary",
        		),
        		2=> array(
        				4 => "Thruster",
						5 => "Ray Shield",
						7 => 'Light Turbolaser',
        				10 => "0:Medium Turbolaser",	
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
	    
	    
    }
}
?>

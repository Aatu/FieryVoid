<?php declare(strict_types=1);
class swVictorySD extends BaseShip{
    /*StarWars Victory class Star Destroyer*/
	
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1050;
	$this->faction = "StarWars";
        $this->phpclass = "swVictorySD";
        $this->imagePath = "img/starwars/victory1.png";
        $this->shipClass = "Victory Star Destroyer";
        $this->shipSizeClass = 3;
        $this->limited = 33; //Limited Deployment
	    
	$this->fighters = array("Fighter Squadrons"=>2, "Assault Squadrons"=>2);

		$this->isd = "20 BBY";
		$this->notes = "Primary users: Galactic Republic, Galactic Empire, later common.";
	    
	$this->unofficial = true;
	    
	    //$this->isd = 2246;
        
        $this->forwardDefense = 17;
        $this->sideDefense = 19;
        
        $this->turncost = 1.25;
        $this->turndelaycost = 1.25;
        $this->accelcost = 5;
        $this->rollcost = 4;
        $this->pivotcost = 6;
	$this->iniativebonus = 0 *5; 
		
	    
	    
	$this->addPrimarySystem(0, new CnC(5, 20, 0, 0));
        $this->addPrimarySystem(1, new Reactor(5, 26, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(4, 14, 4, 3)); //split to Aft, too
        $this->addPrimarySystem(3, new Engine(4, 20, 0, 6, 5)); //split to Aft, too
	$hyperdrive = new JumpEngine(4, 24, 8, 20);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addPrimarySystem(4, $hyperdrive);
	$this->addPrimarySystem(5, new Hangar(3, 30, 12));
         

        
		
        $this->addFrontSystem(6, new Thruster(3, 18, 0, 4, 1));
        $this->addFrontSystem(7, new Thruster(3, 18, 0, 4, 1));
	$this->addFrontSystem(8, new SWRayShield(3,13,8,4,330,30)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(9, new SWCapitalConcussion(3, 300, 60, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(10, new SWHeavyTLaser(3, 300, 60, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(11, new SWHeavyTLaser(3, 300, 60, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(12, new SWHeavyLaser(3, 300, 60, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	    

	    
        $this->addAftSystem(13, new Thruster(2, 18, 0, 4, 2));
	$this->addAftSystem(14, new Thruster(2, 18, 0, 4, 2));
	$this->addAftSystem(15, new Thruster(2, 18, 0, 4, 2));
        $this->addAftSystem(16, new SWScanner(3, 12, 4, 3)); //split to Primary, too
        $this->addAftSystem(17, new Engine(4, 15, 0, 4, 5)); //split to Primary, too
	$this->addAftSystem(18, new SWRayShield(2,10,5,3,150,210)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addAftSystem(19, new SWHeavyLaser(2, 120, 240, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(20, new SWHeavyLaser(2, 120, 240, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	    
        
	    
	$this->addLeftSystem(21, new Thruster(3, 20, 0, 4, 3));
	$this->addLeftSystem(22, new SWRayShield(3,13,8,3,210,330)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addLeftSystem(23, new SWHeavyTLaser(3, 270, 30, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(24, new SWHeavyTLaser(3, 240, 0, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(25, new SWHeavyTLaser(3, 240, 0, 2));
	$this->addLeftSystem(26, new SWHeavyTLaser(3, 240, 0, 2));
	$this->addLeftSystem(27, new SWHeavyLaser(3, 240, 0, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(28, new SWCapitalConcussion(3, 240, 0, 4));
	$this->addLeftSystem(29, new SWCapitalConcussion(3, 240, 0, 4));

		
	    
	$this->addRightSystem(30, new Thruster(3, 20, 0, 4, 4));
	$this->addRightSystem(31, new SWRayShield(3,13,8,3,30,150)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addRightSystem(32, new SWHeavyTLaser(3, 330, 90, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(33, new SWHeavyTLaser(3, 0, 120, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(34, new SWHeavyTLaser(3, 0, 120, 2));
	$this->addRightSystem(35, new SWHeavyTLaser(3, 0, 120, 2));
	$this->addRightSystem(36, new SWHeavyLaser(3, 0, 120, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(37, new SWCapitalConcussion(3, 0, 120, 4));
	$this->addRightSystem(38, new SWCapitalConcussion(3, 0, 120, 4));
	    
	    
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(39, new Structure( 4, 60));
        $this->addAftSystem(40, new Structure( 3, 60));
        $this->addLeftSystem(41, new Structure( 4, 60));
        $this->addRightSystem(42, new Structure( 4, 60));
        $this->addPrimarySystem(44, new Structure( 5, 60));
	    
	    
        $this->hitChart = array(
            0=> array(
                    7 => "Structure",
                    9 => "Hyperdrive",
                    10 => "Scanner",
                    12 => "Engine",
                    16 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    2 => "Thruster",
					3 => "Ray Shield",
                    6 => "Heavy Turbolaser",
                    7 => "Heavy Laser",
                    9 => "Capital Concussion Missile",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    4 => "Thruster",
					5 => "Ray Shield",
                    7 => "Heavy Laser",
                    10 => "Scanner",
                    11 => "Engine",
                    17 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    2 => "Thruster",
					3 => "Ray Shield",
                    6 => "Heavy Turbolaser",
                    7 => "Heavy Laser",
                    9 => "Capital Concussion Missile",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    2 => "Thruster",
					3 => "Ray Shield",
                    6 => "Heavy Turbolaser",
                    7 => "Heavy Laser",
                    9 => "Capital Concussion Missile",
                    18 => "Structure",
                    20 => "Primary",
            ),
       );
	    
	    
    }
}
?>

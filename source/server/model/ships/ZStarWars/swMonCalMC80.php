<?php declare(strict_types=1);
class swMonCalMC80 extends BaseShip{
  /*StarWars Mon Calamari MC80 Battlecruiser*/
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1600;
	$this->faction = "StarWars";
        $this->phpclass = "swMonCalMC80";
        $this->imagePath = "img/starwars/mc80.png";
        $this->shipClass = "Mon Calamari MC80 Battlecruiser";
        $this->shipSizeClass = 3;
        $this->limited = 10; //Restricted Deployment
	    
		$this->isd = "Galactic Civil War";
		$this->notes = "Primary users: Rebel Alliance, New Republic";
	    
	$this->fighters = array("Fighter Squadrons"=>3);
	    
	$this->unofficial = true;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1.25;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 5;
	$this->iniativebonus = 0 *5; 
		
	    
	    
	$this->addPrimarySystem(0, new CnC(5, 36, 0, 0));
        $this->addPrimarySystem(1, new Reactor(5, 45, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(4, 30, 8, 8));
        $this->addPrimarySystem(3, new Engine(5, 28, 0, 12, 4));
	$this->addPrimarySystem(4, new SWRayShield(3,10,5,2,180,0)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addPrimarySystem(5, new SWRayShield(3,10,5,2,0,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$hyperdrive = new JumpEngine(5, 24, 8, 20);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addPrimarySystem(6, $hyperdrive);
	$this->addPrimarySystem(7, new Hangar(3, 36, 12));
         
        
		
        $this->addFrontSystem(8, new Thruster(3, 20, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(3, 20, 0, 4, 1));
	$this->addFrontSystem(10, new SWRayShield(3,18,8,4,300,60)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(11, new SWMediumIon(3, 240, 120, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(12, new SWMediumIon(3, 240, 120, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(13, new SWHeavyTLaser(3, 270, 30, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(14, new SWHeavyTLaser(3, 300, 60, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(15, new SWHeavyTLaser(3, 330, 90, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!

        $this->addAftSystem(16, new Thruster(3, 20, 0, 4, 2));
	$this->addAftSystem(17, new Thruster(3, 20, 0, 4, 2));
	$this->addAftSystem(18, new Thruster(3, 20, 0, 4, 2));
 	$this->addAftSystem(19, new SWRayShield(3,18,8,4,120,240)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addAftSystem(20, new SWMediumIon(3, 60, 300, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(21, new SWMediumIon(3, 60, 300, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(22, new SWHeavyTLaser(3, 150, 270, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(23, new SWHeavyTLaser(3, 120, 240, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(24, new SWHeavyTLaser(3, 90, 210, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
        
	$this->addLeftSystem(25, new Thruster(3, 16, 0, 3, 3));
	$this->addLeftSystem(26, new Thruster(3, 16, 0, 3, 3));
	$this->addLeftSystem(27, new SWRayShield(3,18,8,4,210,330)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addLeftSystem(28, new SWHeavyTLaser(3, 210, 330, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(29, new SWHeavyTLaser(3, 210, 330, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(30, new SWHeavyTLaser(3, 210, 330, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(31, new SWMediumIon(3, 210, 330, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(32, new SWMediumIon(3, 210, 330, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!		
	$this->addLeftSystem(33, new SWTractorBeam(2,210,330,1));
	$this->addLeftSystem(34, new SWTractorBeam(2,210,330,1));
	    
	$this->addRightSystem(35, new Thruster(3, 16, 0, 3, 4));
	$this->addRightSystem(36, new Thruster(3, 16, 0, 3, 4));
	$this->addRightSystem(37, new SWRayShield(3,18,8,4,30,150)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addRightSystem(38, new SWHeavyTLaser(3, 30, 150, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(39, new SWHeavyTLaser(3, 30, 150, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(40, new SWHeavyTLaser(3, 30, 150, 4)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(41, new SWMediumIon(3, 30, 150, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(42, new SWMediumIon(3, 30, 150, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(43, new SWTractorBeam(2,30,150,1));
	$this->addRightSystem(44, new SWTractorBeam(2,30,150,1));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(45, new Structure( 4, 60));
        $this->addAftSystem(46, new Structure( 4, 60));
        $this->addLeftSystem(47, new Structure( 4, 75));
        $this->addRightSystem(48, new Structure( 4, 75));
        $this->addPrimarySystem(50, new Structure( 5, 70));
	    
	    
            $this->hitChart = array(
            0=> array(
                    7 => "Structure",
					8 => "Ray Shield",
                    10 => "Hyperdrive",
                    12 => "Scanner",
                    14 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    2 => "Thruster",
					3 => "Ray Shield",
                    6 => "Heavy Turbolaser",
                    9 => "Medium Ion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    4 => "Thruster",
					5 => "Ray Shield",
                    8 => "Heavy Turbolaser",
                    11 => "Medium Ion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    3 => "Thruster",
					4 => "Ray Shield",
                    7 => "Heavy Turbolaser",
                    9 => "Medium Ion Cannon",
					11 => "Tractor Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    3 => "Thruster",
					4 => "Ray Shield",
                    7 => "Heavy Turbolaser",
                    9 => "Medium Ion Cannon",
					11 => "Tractor Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
    );
    }
}
?>

<?php declare(strict_types=1);
class swMonCalMC75 extends BaseShip{
  /*StarWars Mon Calamari MC75 Starcruiser*/
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 1250;
	$this->faction = "StarWars";
        $this->phpclass = "swMonCalMC75";
        $this->imagePath = "img/starwars/mc75.png";
        $this->shipClass = "Mon Calamari MC75 Star Cruiser";
        $this->shipSizeClass = 3;
        $this->limited = 10; //Restricted Deployment
	    
		$this->isd = "Galactic Civil War";
		$this->notes = "Primary users: Rebel Alliance, New Republic";
	    
	$this->fighters = array("Fighter Squadrons"=>3);
	    
	$this->unofficial = true;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
	$this->iniativebonus = -1 *5; 
		
	    
	    
	$this->addPrimarySystem(0, new CnC(5, 30, 0, 0));
        $this->addPrimarySystem(1, new Reactor(5, 40, 0, 0));
        $this->addPrimarySystem(2, new SWScanner(4, 26, 7, 7));
        $this->addPrimarySystem(3, new Engine(5, 26, 0, 10, 4));
	$this->addPrimarySystem(4, new SWRayShield(2,10,5,2,180,0)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addPrimarySystem(5, new SWRayShield(2,10,5,2,0,180)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$hyperdrive = new JumpEngine(4, 24, 8, 20);
	$hyperdrive->displayName = 'Hyperdrive';
	$hyperdrive->markLegacy(); //JUMP_POINTS_PLAN.md section 9 - this setting jumps by boost, not by vortex
	$this->addPrimarySystem(6, $hyperdrive);
	$this->addPrimarySystem(7, new Hangar(3, 36, 12));
        
		
        $this->addFrontSystem(8, new Thruster(3, 15, 0, 4, 1));
        $this->addFrontSystem(9, new Thruster(3, 15, 0, 4, 1));
	$this->addFrontSystem(10, new SWRayShield(3,18,6,3,300,60)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addFrontSystem(11, new SWHeavyIon(3, 240, 120, 1)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(12, new SWHeavyIon(3, 240, 120, 1)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(13, new SWMediumLaser(2, 240, 60, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(14, new SWMediumLaser(2, 300, 120, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addFrontSystem(15, new SWTractorBeam(2,240,0,1));
	$this->addFrontSystem(16, new SWTractorBeam(2,300,60,1));
	$this->addFrontSystem(17, new SWTractorBeam(2,0,120,1));

        $this->addAftSystem(18, new Thruster(3, 14, 0, 3, 2));
	$this->addAftSystem(19, new Thruster(3, 16, 0, 4, 2));
	$this->addAftSystem(20, new Thruster(3, 14, 0, 3, 2));
 	$this->addAftSystem(21, new SWRayShield(3,18,6,3,120,240)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addAftSystem(22, new SWHeavyIon(3, 60, 300, 1)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(23, new SWHeavyIon(3, 60, 300, 1)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(24, new SWMediumLaser(2, 120, 300, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(25, new SWMediumLaser(2, 60, 240, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addAftSystem(26, new SWTractorBeam(2,180,300,1));
	$this->addAftSystem(27, new SWTractorBeam(2,120,240,1));
	$this->addAftSystem(28, new SWTractorBeam(2,60,180,1));

	$this->addLeftSystem(29, new Thruster(3, 12, 0, 3, 3));
	$this->addLeftSystem(30, new Thruster(3, 12, 0, 3, 3));
	$this->addLeftSystem(31, new SWRayShield(3,18,8,4,210,330)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addLeftSystem(32, new SWHeavyTLaser(3, 210, 330, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(33, new SWHeavyTLaser(3, 210, 330, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(34, new SWCapitalProton(3, 210, 360, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(35, new SWCapitalProton(3, 210, 360, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(36, new SWCapitalProton(3, 180, 330, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(37, new SWMediumLaser(2, 180, 0, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addLeftSystem(38, new SWMediumLaser(2, 180, 0, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!	
	    
	$this->addRightSystem(39, new Thruster(3, 12, 0, 3, 4));
	$this->addRightSystem(40, new Thruster(3, 12, 0, 3, 4));
	$this->addRightSystem(41, new SWRayShield(3,18,8,4,30,150)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	$this->addRightSystem(42, new SWHeavyTLaser(3, 30, 150, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(43, new SWHeavyTLaser(3, 30, 150, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(44, new SWCapitalProton(3, 0, 150, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(45, new SWCapitalProton(3, 0, 150, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(46, new SWCapitalProton(3, 30, 180, 2)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(47, new SWMediumLaser(2, 0, 180, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
	$this->addRightSystem(48, new SWMediumLaser(2, 0, 180, 3)); //armor, arc and number of weapon in common housing: structure and power data are calculated!
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(49, new Structure( 4, 50));
        $this->addAftSystem(50, new Structure( 4, 50));
        $this->addLeftSystem(51, new Structure( 4, 60));
        $this->addRightSystem(52, new Structure( 4, 60));
        $this->addPrimarySystem(54, new Structure( 5, 60));
	    
	    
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
                    3 => "Thruster",
		    4 => "Ray Shield",
                    6 => "Heavy Ion Cannon",
                    8 => "Medium Laser",
		    11 => "Tractor Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    4 => "Thruster",
		    5 => "Ray Shield",
                    7 => "Heavy Ion Cannon",
                    9 => "Medium Laser",
		    12 => "Tractor Beam",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    3 => "Thruster",
		    4 => "Ray Shield",
                    6 => "Heavy Turbolaser",
                    9 => "Capital Proton Torpedo",
		    11 => "Medium Laser",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    3 => "Thruster",
		    4 => "Ray Shield",
                    6 => "Heavy Turbolaser",
                    9 => "Capital Proton Torpedo",
		    11 => "Medium Laser",
                    18 => "Structure",
                    20 => "Primary",
            ),
    );
    }
}
?>
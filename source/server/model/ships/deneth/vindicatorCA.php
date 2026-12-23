<?php declare(strict_types=1);
class VindicatorCA extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 745;
        $this->faction = "Deneth Tribes";
        $this->phpclass = "vindicatorca";
        $this->imagePath = "img/ships/DenethVindicator.png";
	$this->canvasSize = 200;
        $this->shipClass = "Vindicator Heavy Cruiser";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>12);
	    $this->isd = 2243;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
         
        $this->addPrimarySystem(0, new Reactor(5, 27, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 17, 5, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 12, 2));
        $this->addPrimarySystem(4, new Hangar(5, 14));
        $this->addPrimarySystem(5, new JumpEngine(5, 15, 4, 24));
  
        $this->addFrontSystem(6, new Thruster(4, 15, 0, 4, 1));
	$this->addFrontSystem(7, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(8, new HeavyLaser(4, 8, 6, 300, 60));
        $this->addFrontSystem(9, new TwinArray(2, 6, 2, 240, 60));
        $this->addFrontSystem(10, new AssaultLaser(4, 6, 4, 300, 60));
	$this->addFrontSystem(11, new AssaultLaser(4, 6, 4, 300, 60));
        $this->addFrontSystem(12, new TwinArray(2, 6, 2, 300, 120));
        $this->addFrontSystem(13, new HeavyLaser(4, 8, 6, 300, 60));
	    
        $this->addAftSystem(14, new TwinArray(2, 6, 2, 120, 300));
        $this->addAftSystem(15, new TwinArray(2, 6, 2, 60, 240));
        $this->addAftSystem(16, new Thruster(4, 16, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(4, 16, 0, 4, 2));
                
        $this->addLeftSystem(18, new Thruster(4, 15, 0, 6, 3));
        $this->addLeftSystem(19, new MediumPulse(3, 6, 3, 180, 360));
        $this->addLeftSystem(20, new TwinArray(2, 6, 2, 180, 360));
  
        $this->addRightSystem(21, new Thruster(4, 15, 0, 6, 4));
        $this->addRightSystem(22, new MediumPulse(3, 6, 3, 0, 180));
        $this->addRightSystem(23, new TwinArray(2, 6, 2, 0, 180));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 5, 52));
        $this->addAftSystem(25, new Structure( 4, 52));
        $this->addLeftSystem(26, new Structure( 5, 52));
        $this->addRightSystem(27, new Structure( 5, 52));
        $this->addPrimarySystem(29, new Structure( 5, 55));
        
        $this->hitChart = array(
        		0=> array(
        				8 => "Structure",
        				10 => "Jump Engine",
        				13 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				4 => "Thruster",
        				6 => "Heavy Laser",
        				10 => "Assault Laser",
        				12 => "Twin Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				8 => "Thruster",
        				10 => "Twin Array",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster",
        				5 => "Twin Array",
					7 => "Medium Pulse Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				5 => "Twin Array",
					7 => "Medium Pulse Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}

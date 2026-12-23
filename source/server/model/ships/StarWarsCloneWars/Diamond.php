<?php declare(strict_types=1);
class Diamond extends MediumShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 175;
	$this->faction = "Star Wars Clone Wars";
        $this->phpclass = "Diamond";
        $this->imagePath = "img/starwars/CloneWars/diamond.png";
	    $this->canvasSize = 60;
        $this->shipClass = "Separatist Diamond Transport";
	    
	$this->unofficial = true;

	    $this->notes = 'Atmospheric capable';
        
        $this->forwardDefense = 12;
        $this->sideDefense = 14;
        
        $this->turncost = 0.5;
        $this->turndelaycost = 0.5;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
		$this->iniativebonus = 12 *5; 
	
	$this->addPrimarySystem(0, new Reactor(4, 10, 0, 0));
    $this->addPrimarySystem(1, new Scanner(4, 10, 3, 5));
    $this->addPrimarySystem(2, new Engine(4, 12, 0, 8, 4));
    $this->addPrimarySystem(3, new CnC(4, 6, 0, 0));
	$this->addPrimarySystem(4, new Hangar(4, 2));
	$this->addPrimarySystem(5, new Thruster(2, 10, 0, 3, 3));
	$this->addPrimarySystem(6, new Thruster(2, 10, 0, 3, 4));
	$this->addPrimarySystem(7, new JumpEngine(4, 10, 3, 36));
	$this->addPrimarySystem(8, new EMShield(4,6,0,2,0,360)); //$armour, $maxhealth, $powerReq, $shieldFactor, $startArc, $endArc
	    
    $this->addFrontSystem(9, new Thruster(2, 8, 0, 4, 1));
    $this->addFrontSystem(10, new Thruster(2, 8, 0, 4, 1));
    $this->addFrontSystem(11, new CWQuadLaserCannon(2, 6, 3, 180, 60));
    $this->addFrontSystem(12, new CWQuadLaserCannon(2, 6, 3, 300, 180));
		
    $this->addAftSystem(13, new Thruster(3, 12, 0, 8, 2));
    $this->addAftSystem(14, new CargoBay(2, 15));
    $this->addAftSystem(15, new CargoBay(2, 15));
       
    $this->addPrimarySystem(17, new Structure( 3, 45));

        $this->hitChart = array(
        		0=> array(
        				8 => "Thruster",
						9 => "EM Shield",
						11 => "Jump Engine",
        				13 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",

        		),
        		1=> array(
        				8 => "Thruster",
        				10 => "Quad Laser Cannon",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				8 => "Thruster",
        				12 => "Cargo Bay",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
	    
	    
    }
}
?>

<?php declare(strict_types=1);
class Talvan extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 600;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Talvan";
        $this->imagePath = "img/ships/talvan.png";
        $this->shipClass = "Talvan Attack Cruiser";
        //$this->variantOf = "Talvan Attack Cruiser";
        $this->shipSizeClass = 3;
        //$this->limited = 33; //limited deployment
        //$this->fighters = array("heavy"=>12);
	    $this->isd = 1860;
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 1*5;  
         
        $this->addPrimarySystem(0, new Reactor(6, 22, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 18, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 20, 4, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(5, 2, 1));
        
        $this->addFrontSystem(5, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(7, new ImperialLaser(3, 8, 5, 300, 60));
        $this->addFrontSystem(8, new ParticleProjector(3, 0, 0, 240, 60));
        $this->addFrontSystem(9, new ParticleProjector(3, 0, 0, 240, 60));
        $this->addFrontSystem(10, new ParticleProjector(3, 0, 0, 300, 120));
        $this->addFrontSystem(11, new ParticleProjector(3, 0, 0, 300, 120));
		
        $this->addAftSystem(12, new Thruster(4, 14, 0, 5, 2));
        $this->addAftSystem(13, new Thruster(4, 14, 0, 5, 2));
		$this->addAftSystem(14, new JumpEngine(4, 20, 3, 20));      
	    
		$this->addLeftSystem(15, new Thruster(4, 15, 0, 5, 3));
        $this->addLeftSystem(16, new HeavyPlasma(3, 8, 5, 300, 0));
        $this->addLeftSystem(17, new TacLaser(3, 5, 4, 240, 360));
	    
		$this->addRightSystem(18, new Thruster(4, 15, 0, 5, 4));
        $this->addRightSystem(19, new HeavyPlasma(3, 8, 5, 0, 60));
        $this->addRightSystem(20, new TacLaser(3, 5, 4, 0, 120));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 4, 42));
        $this->addAftSystem(22, new Structure( 4, 40));
        $this->addLeftSystem(23, new Structure( 4, 54));
        $this->addRightSystem(24, new Structure( 4, 54));
        $this->addPrimarySystem(26, new Structure( 6, 36));
	    
	    
	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			10 => "Structure",
			13 => "Scanner",
			16 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			3 => "Thruster",
			5 => "Imperial Laser",
			9 => "Particle Projector",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			7 => "Thruster",
			12 => "Jump Engine",
			18 => "Structure",
			20 => "Primary",
		),
		3=> array(
			3 => "Thruster",
			6 => "Heavy Plasma Cannon",
			9 => "Tactical Laser",
			18 => "Structure",
			20 => "Primary",
		),
		4=> array(
			3 => "Thruster",
			6 => "Heavy Plasma Cannon",
			9 => "Tactical Laser",
			18 => "Structure",
			20 => "Primary",
		),
	);
	    
    }
}
?>

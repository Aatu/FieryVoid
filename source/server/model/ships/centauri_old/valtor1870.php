<?php declare(strict_types=1);
class Valtor1870 extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 675;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Valtor1870";
        $this->imagePath = "img/ships/optine.png";
        $this->shipClass = "Valtor Strike Cruiser (1870)";
        $this->shipSizeClass = 3;
	    
        $this->variantOf = "Optine Battlecruiser";
        $this->occurence = "rare";
	    $this->isd = 1870;
        $this->forwardDefense = 16;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 4;       
         
        $this->addPrimarySystem(0, new Reactor(6, 25, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 23, 4, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(4, 2, 2));
        
	$this->addFrontSystem(5, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(7, new TacLaser(3, 5, 4, 240, 360));
        $this->addFrontSystem(8, new HeavyPlasma(3, 8, 5, 300, 60));
        $this->addFrontSystem(9, new HeavyPlasma(3, 8, 5, 300, 60));
        $this->addFrontSystem(10, new TacLaser(3, 5, 4, 0, 120));
        $this->addFrontSystem(11, new ParticleProjector(3, 6, 1, 270, 90));
		
        $this->addAftSystem(12, new Thruster(2, 10, 0, 3, 2));
        $this->addAftSystem(13, new Thruster(3, 12, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(2, 10, 0, 3, 2));
	$this->addAftSystem(15, new JumpEngine(5, 25, 3, 20));
	$this->addAftSystem(16, new TacLaser(3, 5, 4, 60, 180));
	$this->addAftSystem(17, new TacLaser(3, 5, 4, 180, 300));
	$this->addAftSystem(18, new ParticleProjector(3, 6, 1, 60, 240));
	$this->addAftSystem(19, new ParticleProjector(3, 6, 1, 120, 300));
        
        $this->addLeftSystem(20, new Thruster(4, 14, 0, 5, 3));
        $this->addLeftSystem(21, new HeavyPlasma(3, 8, 5, 300, 360));
	  $this->addLeftSystem(22, new ParticleProjector(3, 6, 1, 240, 0));
	  $this->addLeftSystem(23, new ParticleProjector(3, 6, 1, 180, 300));
    
        $this->addRightSystem(24, new Thruster(4, 14, 0, 5, 4));
        $this->addRightSystem(25, new HeavyPlasma(3, 8, 5, 0, 60));
	  $this->addRightSystem(26, new ParticleProjector(3, 6, 1, 0, 120));
	  $this->addRightSystem(27, new ParticleProjector(3, 6, 1, 60, 180));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure( 5, 38));
        $this->addAftSystem(29, new Structure( 5, 35));
        $this->addLeftSystem(30, new Structure( 4, 48));
        $this->addRightSystem(31, new Structure( 4, 48));
        $this->addPrimarySystem(33, new Structure( 6, 55));
	    
	    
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
			5 => "Thruster",
			8 => "Heavy Plasma Cannon",
			9 => "Particle Projector",
			11 => "Tactical Laser",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			5 => "Thruster",
			8 => "Jump Engine",
			10 => "Tactical Laser",
			12 => "Particle Projector",
			18 => "Structure",
			20 => "Primary",
		),
		3=> array(
			4 => "Thruster",
			6 => "Heavy Plasma Cannon",
			9 => "Particle Projector",
			18 => "Structure",
			20 => "Primary",
		),
		4=> array(
			4 => "Thruster",
			6 => "Heavy Plasma Cannon",
			9 => "Particle Projector",
			18 => "Structure",
			20 => "Primary",
		),
	);
	    
	    
    }
}
?>

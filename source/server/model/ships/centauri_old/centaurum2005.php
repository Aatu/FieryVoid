<?php declare(strict_types=1);
class Centaurum2005 extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 850;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Centaurum2005";
        $this->imagePath = "img/ships/CentauriCentaurum.png";
        $this->shipClass = "Centaurum Battleship (2005)";
        $this->variantOf = "Centaurum Battleship";
        $this->shipSizeClass = 3;
        $this->limited = 33; //limited deployment
        $this->fighters = array("heavy"=>12);
	    $this->isd = 2005;
        $this->forwardDefense = 17;
        $this->sideDefense = 19;
        
        $this->turncost = 1;
        $this->turndelaycost = 1.33;
        $this->accelcost = 5;
        $this->rollcost = 4;
        $this->pivotcost = 4;
        
         
        $this->addPrimarySystem(0, new Reactor(6, 30, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 25, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 25, 4, 8));
        $this->addPrimarySystem(3, new Engine(6, 25, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(5, 16));
        
        $this->addFrontSystem(5, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(6, new Thruster(4, 15, 0, 4, 1));
        $this->addFrontSystem(7, new LightParticleBeamShip(3, 2, 1, 240, 120));
		$this->addFrontSystem(8, new AssaultLaser(4, 6, 4, 300, 60));
        $this->addFrontSystem(9, new AssaultLaser(4, 6, 4, 300, 60));
        $this->addFrontSystem(10, new HeavyPlasma(3, 8, 5, 300, 60));
        $this->addFrontSystem(11, new HeavyPlasma(3, 8, 5, 300, 60));
		
        $this->addAftSystem(12, new Thruster(4, 10, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(4, 12, 0, 3, 2));
        $this->addAftSystem(15, new Thruster(4, 10, 0, 2, 2));
	$this->addAftSystem(16, new JumpEngine(6, 24, 4, 20));      
        $this->addAftSystem(17, new LightParticleBeamShip(3, 2, 1, 90, 270));  
        $this->addAftSystem(18, new AssaultLaser(4, 6, 4, 180, 300));
	$this->addAftSystem(19, new AssaultLaser(4, 6, 4, 120, 240));
        $this->addAftSystem(20, new AssaultLaser(4, 6, 4, 120, 240));
        $this->addAftSystem(21, new AssaultLaser(4, 6, 4, 60, 180));
	    
		$this->addLeftSystem(22, new Thruster(4, 20, 0, 6, 3));
        $this->addLeftSystem(23, new AssaultLaser(4, 6, 4, 240, 360));
        $this->addLeftSystem(24, new LightParticleBeamShip(3, 2, 1, 180, 360));
        $this->addLeftSystem(25, new LightParticleBeamShip(3, 2, 1, 180, 360));
        $this->addLeftSystem(26, new LightParticleBeamShip(3, 2, 1, 180, 360));
        $this->addLeftSystem(27, new LightParticleBeamShip(3, 2, 1, 180, 360));
	    
		$this->addRightSystem(28, new Thruster(4, 20, 0, 6, 4));
        $this->addRightSystem(29, new AssaultLaser(4, 6, 4, 0, 120));
        $this->addRightSystem(30, new LightParticleBeamShip(3, 2, 1, 0, 180));
        $this->addRightSystem(31, new LightParticleBeamShip(3, 2, 1, 0, 180));
        $this->addRightSystem(32, new LightParticleBeamShip(3, 2, 1, 0, 180));
        $this->addRightSystem(33, new LightParticleBeamShip(3, 2, 1, 0, 180));
       
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(34, new Structure( 5, 55));
        $this->addAftSystem(35, new Structure( 5, 48));
        $this->addLeftSystem(36, new Structure( 5, 60));
        $this->addRightSystem(37, new Structure( 5, 60));
        $this->addPrimarySystem(39, new Structure( 6, 56));
	    

	    
	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			9 => "Structure",
			12 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			5 => "Thruster",
			8 => "Assault Laser",
			9 => "Light Particle Beam",
			11 => "Heavy Plasma Cannon",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			5 => "Thruster",
			8 => "Jump Engine",
			13 => "Assault Laser",
			14 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
		3=> array(
			5 => "Thruster",
			7 => "Assault Laser",
			10 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
		4=> array(
			5 => "Thruster",
			7 => "Assault Laser",
			10 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
	);
	    
    }
}
?>

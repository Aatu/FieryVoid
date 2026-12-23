<?php declare(strict_types=1);
class Ventrus2007 extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 560;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Ventrus2007";
        $this->imagePath = "img/ships/kendari.png";
        $this->shipClass = "Ventrus Light Cruiser (2007)";
	$this->variantOf = "Kendari Fleet Scout";
        $this->occurence = "uncommon";
	    $this->isd = 2007;
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>6);
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 3;
		       
        $this->addPrimarySystem(0, new Reactor(6, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 4, 8));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 10, 2));
	$this->addPrimarySystem(4, new Hangar(4, 8));       
		
        $this->addFrontSystem(5, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(4, 8, 0, 3, 1));
        $this->addFrontSystem(7, new LightParticleBeamShip(2, 2, 1, 270, 90));
        $this->addFrontSystem(8, new MediumPlasma(3, 5, 3, 240, 60));
        $this->addFrontSystem(9, new MediumPlasma(3, 5, 3, 300, 120));
        
        $this->addAftSystem(10, new Thruster(4, 15, 0, 5, 2));
        $this->addAftSystem(11, new Thruster(4, 15, 0, 5, 2));
        $this->addAftSystem(12, new JumpEngine(5, 25, 3, 20));
        $this->addAftSystem(13, new LightParticleBeamShip(2, 2, 1, 60, 300));
        $this->addAftSystem(14, new LightParticleBeamShip(2, 2, 1, 60, 300));
        
	$this->addLeftSystem(15, new Thruster(5, 15, 0, 5, 3));
        $this->addLeftSystem(16, new AssaultLaser(3, 6, 4, 240, 360));
        $this->addLeftSystem(17, new LightParticleBeamShip(2, 2, 1, 180, 360));
		
	$this->addRightSystem(18, new Thruster(5, 15, 0, 5, 4));
        $this->addRightSystem(19, new AssaultLaser(3, 6, 4, 0, 120));
        $this->addRightSystem(20, new LightParticleBeamShip(2, 2, 1, 0 , 180));
		        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 4, 40));
        $this->addAftSystem(22, new Structure( 4, 44));
        $this->addLeftSystem(23, new Structure( 4, 45));
        $this->addRightSystem(24, new Structure( 4, 45));
        $this->addPrimarySystem(26, new Structure( 5, 40));
	    
	    
	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			10 => "Structure",
			13 => "Scanner",
			15 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			6 => "Thruster",
			9 => "Medium Plasma Cannon",
			10 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			6 => "Thruster",
			8 => "Light Particle Beam",
			12 => "Jump Engine",
			18 => "Structure",
			20 => "Primary",
		),
		3=> array(
			6 => "Thruster",
			8 => "Assault Laser",
			9 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
		4=> array(
			6 => "Thruster",
			8 => "Assault Laser",
			9 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
	);
    }
}
?>

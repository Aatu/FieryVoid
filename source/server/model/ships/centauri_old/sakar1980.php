<?php declare(strict_types=1);
class Sakar1980 extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 500;
        $this->faction = "Centauri Republic (WotCR)";
        $this->phpclass = "Sakar1980";
        $this->imagePath = "img/ships/sakar.png"; 
        $this->shipClass = "Sakar Carrier (1980)";
        $this->variantOf = "Sakar Carrier";
        $this->shipSizeClass = 3;
        $this->limited = 33;
        $this->fighters = array("normal"=>48);
	    $this->isd = 1980;
        $this->forwardDefense = 17;
        $this->sideDefense = 17;
        
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 3;
                 
        $this->addPrimarySystem(0, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 25, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 4, 7));
        $this->addPrimarySystem(3, new Engine(5, 20, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(5, 4, 2));
        
        $this->addFrontSystem(5, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 4, 1));
        $this->addFrontSystem(7, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(8, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 300, 120));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 300, 120));
        $this->addFrontSystem(11, new Hangar(4, 12));
        $this->addFrontSystem(12, new Hangar(4, 12));
        
        $this->addAftSystem(13, new Thruster(2, 8, 0, 2, 2));
        $this->addAftSystem(14, new Thruster(3, 8, 0, 2, 2));
        $this->addAftSystem(15, new Thruster(3, 8, 0, 2, 2));
        $this->addAftSystem(16, new Thruster(3, 8, 0, 2, 2));
        $this->addAftSystem(17, new Thruster(2, 8, 0, 2, 2));
        $this->addAftSystem(18, new JumpEngine(5, 24, 3, 20));      
        $this->addAftSystem(19, new LightParticleBeamShip(2, 2, 1, 90, 270));
        $this->addAftSystem(20, new LightParticleBeamShip(2, 2, 1, 120, 240));
        $this->addAftSystem(21, new LightParticleBeamShip(2, 2, 1, 90, 270));
        
		$this->addLeftSystem(22, new Thruster(4, 15, 0, 5, 3));
        $this->addLeftSystem(23, new LightParticleBeamShip(2, 2, 1, 180, 360));
        $this->addLeftSystem(24, new Hangar(4, 12));
        
		$this->addRightSystem(25, new Thruster(4, 15, 0, 5, 4));
        $this->addRightSystem(26, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addRightSystem(27, new Hangar(4, 12));
                
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(28, new Structure( 5, 56));
        $this->addAftSystem(29, new Structure( 4, 48));
        $this->addLeftSystem(30, new Structure( 4, 48));
        $this->addRightSystem(31, new Structure( 4, 48));
        $this->addPrimarySystem(33, new Structure( 5, 48));
	    
	    
	//d20 hit chart
	$this->hitChart = array(
		
		0=> array(
			11 => "Structure",
			14 => "Scanner",
			16 => "Engine",
			17 => "Hangar",
			19 => "Reactor",
			20 => "C&C",
		),
		1=> array(
			5 => "Thruster",
			8 => "Light Particle Beam",
			12 => "Hangar",
			18 => "Structure",
			20 => "Primary",
		),
		2=> array(
			6 => "Thruster",
			9 => "Jump Engine",
			11 => "Light Particle Beam",
			18 => "Structure",
			20 => "Primary",
		),
		3=> array(
			6 => "Thruster",
			8 => "Light Particle Beam",
			12 => "Hangar",
			18 => "Structure",
			20 => "Primary",
		),
		4=> array(
			6 => "Thruster",
			8 => "Light Particle Beam",
			12 => "Hangar",
			18 => "Structure",
			20 => "Primary",
		),
	);
	    
    }
}
?>

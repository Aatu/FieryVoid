<?php declare(strict_types=1);
class Ruffian1972 extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
  		$this->pointCost = 320;
  		$this->faction = "Raiders";
        $this->phpclass = "Ruffian1972";
        $this->imagePath = "img/ships/RaiderRuffian.png"; //needs to be changed
        $this->shipClass = "Ruffian Cruiser (1972)";
			$this->variantOf = "Ruffian Cruiser";	    
			$this->occurence = "common";
        $this->shipSizeClass = 3;
        $this->fighters = array("normal"=>18);
		$this->canvasSize = 175;		
        
		$this->notes = "Generic raider unit.";

		$this->isd = 1972;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1.5;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 5;
        $this->iniativebonus = -5;
         
        $this->addPrimarySystem(0, new Reactor(4, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 15, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 12, 3, 4));
        $this->addPrimarySystem(3, new Hangar(3, 13, 6));
		$this->addPrimarySystem(4, new CargoBay(2, 15));
		$this->addPrimarySystem(5, new CargoBay(2, 15));
		
        $this->addFrontSystem(6, new Thruster(3, 6, 0, 2, 1));
        $this->addFrontSystem(7, new Thruster(3, 6, 0, 2, 1));
        $this->addFrontSystem(8, new Thruster(3, 6, 0, 2, 1));
		$this->addFrontSystem(9, new CustomStrikeLaser(2, 7, 4, 240, 120));
		$this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 240, 60));
		$this->addFrontSystem(11, new LightParticleBeamShip(2, 2, 1, 300, 120));
        
        $this->addAftSystem(12, new Thruster(3, 10, 0, 3, 2));
        $this->addAftSystem(13, new Thruster(3, 10, 0, 3, 2));
        $this->addAftSystem(14, new Thruster(3, 10, 0, 3, 2));
        $this->addAftSystem(15, new Hangar(2, 3));
        $this->addAftSystem(16, new Hangar(2, 3));
        $this->addAftSystem(17, new Engine(4, 14, 0, 9, 3));
        
        $this->addLeftSystem(18, new Thruster(3, 15, 0, 4, 3));
		$this->addLeftSystem(19, new LightParticleCannon(2, 6, 5, 180, 360));
		$this->addLeftSystem(20, new LightParticleBeamShip(2, 2, 1, 180, 360));
		
		$this->addRightSystem(21, new Thruster(3, 15, 0, 4, 4));
        $this->addRightSystem(22, new LightParticleCannon(2, 6, 5, 0, 180));
        $this->addRightSystem(23, new LightParticleBeamShip(2, 2, 1, 0, 180));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(24, new Structure( 3, 32));
        $this->addAftSystem(25, new Structure( 3, 36));
        $this->addLeftSystem(26, new Structure( 3, 30));
        $this->addRightSystem(27, new Structure( 3, 30));
        $this->addPrimarySystem(29, new Structure( 4, 30));
        
        $this->hitChart = array(
        		0=> array(
        				10 => "Structure",
        				12 => "Scanner",
        				14 => "Cargo Bay",
						16 => "Hangar",
        				18 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				5 => "Thruster",
        				8 => "Strike Laser",
						10 => "Light Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Engine",
        				10 => "Hangar",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				6 => "Thruster",
        				7 => "Light Particle Beam",
        				9 => "Light Particle Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				6 => "Thruster",
        				7 => "Light Particle Beam",
        				9 => "Light Particle Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}

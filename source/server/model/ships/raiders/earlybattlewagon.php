<?php declare(strict_types=1);
class EarlyBattlewagon extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 450;
        $this->faction = "Raiders";
        $this->phpclass = "EarlyBattlewagon";
        $this->imagePath = "img/ships/RaiderEarlyBattlewagon.png";
        $this->shipClass = "Early Battlewagon";
        $this->shipSizeClass = 3;
		$this->fighters = array("cargo shuttles"=>2);   
        $this->fighters = array("light"=>18);
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";
		
		$this->unofficial = true;

		$this->isd = 1980;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1;
        $this->turndelaycost = 1.33;
        $this->accelcost = 3;
        $this->rollcost = 1;
        $this->pivotcost = 3;
         
        $this->addPrimarySystem(0, new Reactor(3, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 12, 3, 5));
        $this->addPrimarySystem(3, new Engine(3, 12, 0, 8, 3));
        $this->addPrimarySystem(4, new Hangar(3, 20, 6));
        $this->addPrimarySystem(5, new CargoBay(2, 45));
        $this->addPrimarySystem(6, new JumpEngine(5, 15, 4, 24));
  
        $this->addFrontSystem(7, new Thruster(2, 9, 0, 2, 1));
        $this->addFrontSystem(8, new Thruster(2, 9, 0, 2, 1));
        $this->addFrontSystem(9, new HeavyPlasma(3, 8, 5, 300, 60));
        $this->addFrontSystem(10, new LightParticleCannon(2, 6, 5, 240, 360));
        $this->addFrontSystem(11, new LightParticleBeamShip(2, 1, 1, 240, 360));
        $this->addFrontSystem(12, new LightParticleCannon(2, 6, 5, 0, 120));
        $this->addFrontSystem(13, new LightParticleBeamShip(2, 1, 1, 0, 120));

        $this->addAftSystem(14, new LightParticleBeamShip(2, 1, 1, 120, 300));
        $this->addAftSystem(15, new LightParticleBeamShip(2, 1, 1, 60, 240));
        $this->addAftSystem(16, new Thruster(3, 9, 0, 4, 2));
        $this->addAftSystem(17, new Thruster(3, 9, 0, 4, 2));
		
		
        
        $this->addLeftSystem(18, new Thruster(3, 13, 0, 4, 3));
        $this->addLeftSystem(19, new LightParticleCannon(2, 6, 5, 180, 360));
  
        $this->addRightSystem(20, new Thruster(3, 13, 0, 4, 4));
        $this->addRightSystem(21, new LightParticleCannon(2, 6, 5, 0, 180));
        
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 4, 36));
        $this->addAftSystem(23, new Structure( 4, 39));
        $this->addLeftSystem(24, new Structure( 4, 39));
        $this->addRightSystem(25, new Structure( 4, 39));
        $this->addPrimarySystem(27, new Structure( 4, 50));
        
        $this->hitChart = array(
        		0=> array(
        				7 => "Structure",
        				8 => "Cargo Bay",
        				10 => "Jump Engine",
        				13 => "Scanner",
        				15 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				4 => "Thruster",
        				6 => "Heavy Plasma Cannon",
        				7 => "Light Particle Cannon",
        				10 => "Light Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Light Particle Beam",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster",
        				7 => "Light Particle Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				7 => "Light Particle Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}

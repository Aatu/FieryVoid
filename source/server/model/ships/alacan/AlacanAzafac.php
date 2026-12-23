<?php declare(strict_types=1);
class AlacanAzafac extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 340;
	$this->faction = "Alacan Republic";
        $this->phpclass = "AlacanAzafac";
        $this->imagePath = "img/ships/AlacanAzafac.png";
        $this->shipClass = "Azafac Armed Freighter";
		$this->isd = 2208;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
		$this->fighters = array("cargo shuttles"=>3); 

        $this->forwardDefense = 18;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
        $this->iniativebonus = -20;
        
        $this->addPrimarySystem(0, new Reactor(3, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 2, 4));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 6, 4));
        $this->addPrimarySystem(4, new Thruster(3, 12, 0, 4, 3));
        $this->addPrimarySystem(5, new Thruster(3, 12, 0, 4, 4));
		$this->addPrimarySystem(6, new CargoBay(3, 28));
		$this->addPrimarySystem(7, new CargoBay(3, 28));
        $this->addPrimarySystem(8, new LightParticleBeamShip(2, 2, 1, 240, 360));
        $this->addPrimarySystem(9, new LightParticleBeamShip(2, 2, 1, 0, 120));
   
        $this->addFrontSystem(10, new Thruster(3, 6, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(3, 6, 0, 3, 1));
        $this->addFrontSystem(12, new LightParticleBeamShip(2, 2, 1, 240, 360));
        $this->addFrontSystem(13, new CustomLightSoMissileRack(3, 6, 0, 300, 60));
		$this->addFrontSystem(14, new CargoBay(3, 28));
		$this->addFrontSystem(15, new CargoBay(3, 28));
        $this->addFrontSystem(16, new CustomLightSoMissileRack(3, 6, 0, 300, 60));
        $this->addFrontSystem(17, new LightParticleBeamShip(2, 2, 1, 0, 120));

        $this->addAftSystem(18, new LightParticleBeamShip(2, 2, 1, 180, 0));
		$this->addAftSystem(19, new CargoBay(3, 28));
		$this->addAftSystem(20, new Hangar(3, 3, 1));
		$this->addAftSystem(21, new CargoBay(3, 28));
        $this->addAftSystem(22, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addAftSystem(23, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(24, new Thruster(3, 8, 0, 3, 2));


        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure(3, 32));
        $this->addAftSystem(26, new Structure(3, 32));
        $this->addPrimarySystem(28, new Structure(3, 36));
		
		$this->hitChart = array(
			0=> array(
					5 => "Structure",
					7 => "Thruster",
					8 => "Light Particle Beam",
					12 => "Cargo Bay",
					14 => "Scanner",
					16 => "Engine",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					3 => "Thruster",
					5 => "Light SO-Missile Rack",
					6 => "Light Particle Beam",
					10 => "Cargo Bay",
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					4 => "Thruster",
					6 => "Light Particle Beam",
					10 => "Cargo Bay",
					11 => "Hangar",
					17 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>

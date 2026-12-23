<?php declare(strict_types=1);
class AlacanAzan extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 425;
	$this->faction = "Alacan Republic";
        $this->phpclass = "AlacanAzan";
        $this->imagePath = "img/ships/AlacanAzafac.png";
        $this->shipClass = "Azan Auxiliary Cruiser";
		$this->variantOf = "Azafac Armed Freighter";
		$this->occurence = "common";
		$this->unofficial = true;
		$this->fighters = array("light"=>12);		
		$this->isd = 2224;
		$this->fighters = array("cargo shuttles"=>3);         
        
        $this->forwardDefense = 18;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
        $this->iniativebonus = 5;
        
        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 8, 6, 5));
        $this->addPrimarySystem(3, new Engine(4, 9, 0, 6, 3));
        $this->addPrimarySystem(4, new Thruster(4, 12, 0, 4, 3));
        $this->addPrimarySystem(5, new Thruster(4, 12, 0, 4, 4));
        $this->addPrimarySystem(6, new LightParticleBeamShip(2, 2, 1, 240, 360));
        $this->addPrimarySystem(7, new LightParticleBeamShip(2, 2, 1, 0, 120));
   
        $this->addFrontSystem(8, new Thruster(4, 6, 0, 3, 1));
        $this->addFrontSystem(9, new Thruster(3, 6, 0, 3, 1));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 240, 360));
        $this->addFrontSystem(11, new CustomLightSoMissileRack(3, 6, 0, 300, 60));
        $this->addFrontSystem(12, new LaserCutter(4, 6, 4, 240, 360));
        $this->addFrontSystem(13, new LaserCutter(4, 6, 4, 0, 120));
        $this->addFrontSystem(14, new CustomLightSoMissileRack(3, 6, 0, 300, 60));
        $this->addFrontSystem(15, new LightParticleBeamShip(2, 2, 1, 0, 120));

        $this->addAftSystem(16, new LightParticleBeamShip(2, 2, 1, 180, 300));
		$this->addAftSystem(17, new Hangar(3, 6));
		$this->addAftSystem(18, new Hangar(3, 3, 3));
		$this->addAftSystem(19, new Hangar(3, 6));
        $this->addAftSystem(20, new LightParticleBeamShip(2, 2, 1, 60, 180));
        $this->addAftSystem(21, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(22, new Thruster(3, 8, 0, 3, 2));


        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(23, new Structure(4, 32));
        $this->addAftSystem(24, new Structure(3, 32));
        $this->addPrimarySystem(26, new Structure(4, 36));
		
		$this->hitChart = array(
			0=> array(
					7 => "Structure",
					10 => "Thruster",
					12 => "Light Particle Beam",
					14 => "Scanner",
					16 => "Engine",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					3 => "Thruster",
					6 => "Light SO-Missile Rack",
					7 => "Light Particle Beam",
					10 => "Laser Cutter",
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					4 => "Thruster",
					6 => "Light Particle Beam",
					11 => "Hangar",
					17 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>

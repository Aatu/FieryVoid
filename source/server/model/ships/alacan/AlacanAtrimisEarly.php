<?php declare(strict_types=1);
class AlacanAtrimisEarly extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 510;
	$this->faction = "Alacan Republic";
        $this->phpclass = "AlacanAtrimisEarly";
        $this->imagePath = "img/ships/AlacanAtrimis.png";
        $this->shipClass = "Early Atrimis Cruiser";
		$this->variantOf = "Atrimis Cruiser";
		$this->occurence = "common";
        $this->shipSizeClass = 3;
		$this->fighters = array("light"=>24);

	$this->isd = 2215;
        
        $this->forwardDefense = 16;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(5, 14, 0, 8, 3));
   
        $this->addFrontSystem(4, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(5, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(6, new LaserCutter(3, 6, 4, 240, 0));
        $this->addFrontSystem(7, new AssaultLaser(3, 6, 4, 300, 60));
        $this->addFrontSystem(8, new LaserCutter(3, 6, 4, 0, 120));
        $this->addFrontSystem(9, new LightParticleBeamShip(2, 2, 1, 240, 60));
        $this->addFrontSystem(10, new LightParticleBeamShip(2, 2, 1, 300, 120));

        $this->addAftSystem(11, new LightParticleBeamShip(2, 2, 1, 180, 0));
        $this->addAftSystem(12, new LightParticleBeamShip(2, 2, 1, 0, 180));
        $this->addAftSystem(13, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(14, new Hangar(3, 26, 6, 3));
        $this->addAftSystem(15, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(16, new CustomLightSoMissileRack(3, 6, 0, 60, 240));
        $this->addAftSystem(17, new CustomLightSoMissileRack(3, 6, 0, 120, 300));

        $this->addLeftSystem(18, new CustomLightSoMissileRack(3, 6, 0, 240, 60));
        $this->addLeftSystem(19, new Thruster(3, 13, 0, 4, 3));

        $this->addRightSystem(20, new CustomLightSoMissileRack(3, 6, 0, 300, 120));
        $this->addRightSystem(21, new Thruster(3, 13, 0, 4, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure(4, 39));
        $this->addAftSystem(23, new Structure(4, 39));
        $this->addLeftSystem(24, new Structure(4, 40));
        $this->addRightSystem(25, new Structure(4, 40));
        $this->addPrimarySystem(27, new Structure(5, 28));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					13 => "Scanner",
					16 => "Engine",
					18 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					5 => "Assault Laser",
					7 => "Laser Cutter",
					9 => "Light Particle Beam",
					17 => "Structure",
					20 => "Primary",
			),
			2=> array(
					4 => "Thruster",
					6 => "Light SO-Missile Rack",	
					8 => "Light Particle Beam",
					11 => "Hangar",
					17 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "Light SO-Missile Rack",
					17 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Light SO-Missile Rack",
					17 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>

<?php declare(strict_types=1);
class Freebooter extends HeavyCombatVesselLeftRight{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 450;
		$this->faction = "Raiders";
        $this->phpclass = "Freebooter";
        $this->imagePath = "img/ships/RaiderFreebooter.png";
        $this->shipClass = "Freebooter";
	    $this->fighters = array("normal"=>12);
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";		
		$this->isd = 2230;
		
        $this->forwardDefense = 15;
        $this->sideDefense = 14;
        
		$this->unofficial = true;
		
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 4;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;

        $this->addPrimarySystem(0, new Reactor(3, 16, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 4, 6));
		$this->addPrimarySystem(3, new Engine(6, 14, 0, 10, 3));
        $this->addPrimarySystem(4, new Hangar(2, 4));
        
		$this->addFrontSystem(5, new Thruster(3, 12, 0, 3, 1));
		
        $this->addAftSystem(6, new StdParticleBeam(4, 4, 1, 90, 270));
        $this->addAftSystem(7, new Thruster(3, 10, 0, 4, 2));
        $this->addAftSystem(8, new Thruster(3, 10, 0, 4, 2));

        $this->addLeftSystem(9, new MediumLaser(6, 6, 5, 240, 60));
        $this->addLeftSystem(10, new StdParticleBeam(2, 4, 1, 240, 60));
        $this->addLeftSystem(11, new LightParticleBeamShip(2, 1, 1, 240, 60));
        $this->addLeftSystem(12, new Hangar(3, 6, 6, 5));
        $this->addLeftSystem(13, new Thruster(3, 13, 0, 4, 3));
		$this->addLeftSystem(14, new CargoBay(2, 20)); 

        $this->addRightSystem(15, new MediumLaser(6, 6, 5, 300, 120));
        $this->addRightSystem(16, new StdParticleBeam(2, 4, 1, 300, 120));
        $this->addRightSystem(17, new LightParticleBeamShip(2, 1, 1, 300, 120));
        $this->addRightSystem(18, new Hangar(3, 6, 6, 1));
        $this->addRightSystem(19, new Thruster(3, 13, 0, 4, 4));
		$this->addRightSystem(20, new CargoBay(2, 20)); 

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addPrimarySystem(22, new Structure(5, 50));
        $this->addLeftSystem(23, new Structure(4, 40));
        $this->addRightSystem(24, new Structure(4, 40));
		
		$this->hitChart = array(
			0=> array(
					7 => "Structure",
					11 => "TAG:Thruster",
					15 => "Scanner",
					16 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			3=> array(
					4 => "Thruster",
					6 => "Standard Particle Beam",
					8 => "Medium Laser",
					10 => "Light Particle Beam",
					11 => "Hangar",
					12 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "Standard Particle Beam",
					8 => "Medium Laser",
					10 => "Light Particle Beam",
					11 => "Hangar",
					12 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
		);
		
    }
}

<?php declare(strict_types=1);
class Aspar extends HeavyCombatVessel{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
        $this->pointCost = 360;
        $this->faction = "Raiders";
        $this->phpclass = "Aspar";
//        $this->imagePath = "img/ships/brigantine.png"; //need to change
        $this->imagePath = "img/ships/RaiderAspar.png"; //need to change
        $this->shipClass = "Aspar Corvette";
        $this->occurence = "common";
        $this->fighters = array("normal"=>6, "cargo shuttles"=>3);
        
		$this->notes = "Generic raider unit.";
		$this->notes .= "<br> ";
		$this->notes .= "<br>More detailed deployment restrictions are in the Faction List document.";
		$this->notes .= "<br> ";

		$this->isd = 2227;

        $this->forwardDefense = 18;
        $this->sideDefense = 18;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 999;
        $this->pivotcost = 999;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(3, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 8, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 8, 4, 4));
        $this->addPrimarySystem(3, new Engine(3, 9, 0, 6, 4));
        $tempAdd = new CargoBay(2, 28);
        $tempAdd->displayName = "Cargo Bay A";
        $this->addPrimarySystem(4, $tempAdd);
        $tempAdd2 = new CargoBay(2, 28);
        $tempAdd2->displayName = "Cargo Bay B";
		$this->addPrimarySystem(5, $tempAdd2);       
        $this->addPrimarySystem(6, new Thruster(3, 11, 0, 4, 3));
        $this->addPrimarySystem(7, new Thruster(3, 11, 0, 4, 4));
		$this->addPrimarySystem(8, new LightParticleBeamShip(1, 2, 1, 240, 0));
		$this->addPrimarySystem(9, new LightParticleBeamShip(1, 2, 1, 0, 120));
		
        $this->addFrontSystem(10, new Thruster(3, 6, 0, 3, 1));
        $this->addFrontSystem(11, new Thruster(3, 6, 0, 3, 1));
		$this->addFrontSystem(12, new PlasmaTorch(1, 4, 2, 240, 0));
		$this->addFrontSystem(13, new PlasmaTorch(1, 4, 2, 0, 120));
		$this->addFrontSystem(14, new LightLaser(2, 4, 3, 270, 90));		
		$this->addFrontSystem(15, new MediumLaser(2, 6, 5, 240, 0));
		$this->addFrontSystem(16, new MediumLaser(2, 6, 5, 0, 120));
		$this->addFrontSystem(17, new LightParticleBeamShip(1, 2, 1, 240, 0));
		$this->addFrontSystem(18, new LightParticleBeamShip(1, 2, 1, 0, 120));
		
        $this->addAftSystem(19, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(20, new Thruster(3, 8, 0, 3, 2));
        $this->addAftSystem(21, new LightParticleBeamShip(1, 2, 1, 180, 300));
        $this->addAftSystem(22, new LightParticleBeamShip(1, 2, 1, 60, 180));
        $this->addAftSystem(23, new LightLaser(2, 4, 3, 90, 270));
        $this->addAftSystem(24, new Hangar(3, 3, 3, 0, 'fighters', array(), true));
        $this->addAftSystem(25, new Hangar(3, 3, 1));
        $this->addAftSystem(26, new Hangar(3, 3, 3, 0, 'fighters', array(), true));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(27, new Structure( 3, 32));
        $this->addPrimarySystem(29, new Structure( 3, 36));
        $this->addAftSystem(30, new Structure( 3, 32));
        
        $this->hitChart = array(
        		0=> array(
        				5 => "Structure",
        				7 => "Thruster",
        				8 => "Light Particle Beam",
        				10 => "Cargo Bay A",
        				12 => "Cargo Bay B",
        				14 => "Scanner",
        				16 => "Engine",
        				18 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				3 => "Thruster",
        				5 => "Plasma Torch",
        				6 => "Light Particle Beam",
        				7 => "Light Laser",
        				10 => "Medium Laser",
        				17 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				4 => "Thruster",
        				6 => "Light Particle Beam",
        				8 => "Light Laser",
        				10 => "Hangar",
        				17 => "Structure",
        				20 => "Primary",
        		),
        );
    }
}


?>

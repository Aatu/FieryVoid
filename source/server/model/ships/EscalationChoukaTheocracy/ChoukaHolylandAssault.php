<?php declare(strict_types=1);
class ChoukaHolylandAssault extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 315;
	$this->faction = "Escalation Wars Chouka Theocracy";
        $this->phpclass = "ChoukaHolylandAssault";
        $this->imagePath = "img/ships/EscalationWars/ChoukaScripture.png";
        $this->shipClass = "Holyland Assault Cruiser";
			$this->variantOf = "Scripture Intelligence Cruiser";
			$this->occurence = "common";
        $this->shipSizeClass = 3;
		$this->canvasSize = 150; //img has 200px per side
		$this->unofficial = true;
        $this->limited = 33;
		
        $this->fighters = array("assault shuttles"=>6);

	$this->isd = 1944;
        
        $this->forwardDefense = 13;
        $this->sideDefense = 14;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 2*5;
        
        $this->addPrimarySystem(0, new Reactor(4, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 14, 5, 5));
        $this->addPrimarySystem(3, new Engine(4, 13, 0, 10, 3));
		$this->addPrimarySystem(4, new Hangar(4, 8, 6));
   
        $this->addFrontSystem(5, new Thruster(3, 13, 0, 5, 1));
		$this->addFrontSystem(6, new HeavyPlasma(3, 8, 5, 300, 60));
		$this->addFrontSystem(7, new EWPointPlasmaGun(2, 3, 2, 180, 360));
		$this->addFrontSystem(8, new EWPointPlasmaGun(2, 3, 2, 0, 180));

        $this->addAftSystem(9, new Thruster(3, 15, 0, 10, 2));
		$this->addAftSystem(10, new LightLaser(1, 4, 3, 180, 360));
		$this->addAftSystem(11, new LightLaser(1, 4, 3, 0, 180));
        $this->addAftSystem(12, new Quarters(2, 24));

        $this->addLeftSystem(13, new LightPlasma(2, 4, 2, 240, 360));
        $this->addLeftSystem(14, new Thruster(3, 11, 0, 3, 3));
		$this->addLeftSystem(15, new CargoBay(1, 12));

        $this->addRightSystem(16, new LightPlasma(2, 4, 2, 0, 120));
        $this->addRightSystem(17, new Thruster(3, 11, 0, 3, 4));
		$this->addRightSystem(18, new CargoBay(1, 12));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(19, new Structure(3, 30));
        $this->addAftSystem(20, new Structure(3, 32));
        $this->addLeftSystem(21, new Structure(3, 30));
        $this->addRightSystem(22, new Structure(3, 30));
        $this->addPrimarySystem(24, new Structure(4, 32));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					12 => "Scanner",
					14 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					7 => "Heavy Plasma Cannon",
					9 => "Point Plasma Gun",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					5 => "Thruster",
					7 => "Light Laser",
					10 => "Quarters",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					8 => "Light Plasma Cannon",
					9 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					8 => "Light Plasma Cannon",
					9 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>

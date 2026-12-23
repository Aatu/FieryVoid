<?php declare(strict_types=1);
class CivilianTolona extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 225;
	$this->faction = "Escalation Wars Support Units";
        $this->phpclass = "CivilianTolona";
        $this->imagePath = "img/ships/EscalationWars/CircasianRollan.png";
        $this->shipClass = "Circasian Tolona Transport Cruiser";
        $this->shipSizeClass = 3;
		$this->canvasSize = 175; //img has 200px per side
		$this->unofficial = true;
		$this->limited = 10;
 		$this->notes = 'Circasian Empire';

		$this->isd = 1931;
        
        $this->forwardDefense = 15;
        $this->sideDefense = 16;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(3, 10, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 10, 0, 0));
        $this->addPrimarySystem(2, new Scanner(3, 12, 3, 4));
        $this->addPrimarySystem(3, new Engine(3, 13, 0, 6, 4));
		$this->addPrimarySystem(4, new Hangar(3, 3, 1));
   
        $this->addFrontSystem(5, new Thruster(2, 8, 0, 2, 1));
        $this->addFrontSystem(6, new Thruster(2, 8, 0, 2, 1));
		$this->addFrontSystem(7, new NexusUltralightRailgun(1, 3, 2, 270, 90));
		$this->addFrontSystem(8, new NexusUltralightRailgun(1, 3, 2, 270, 90));
		$this->addFrontSystem(9, new CargoBay(2, 18));
		$this->addFrontSystem(10, new CargoBay(2, 18));
		$this->addFrontSystem(11, new CargoBay(2, 18));

        $this->addAftSystem(12, new Thruster(1, 8, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(2, 15, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(1, 8, 0, 2, 2));
        $this->addAftSystem(15, new NexusUltralightRailgun(1, 3, 2, 90, 270));
        $this->addAftSystem(16, new NexusUltralightRailgun(1, 3, 2, 90, 270));
        $this->addAftSystem(17, new CargoBay(2, 18));
        $this->addAftSystem(18, new CargoBay(2, 18));

        $this->addLeftSystem(19, new NexusUltralightRailgun(1, 3, 2, 180, 360));
        $this->addLeftSystem(20, new LightRailGun(2, 6, 3, 240, 360));
        $this->addLeftSystem(21, new Thruster(2, 13, 0, 3, 3));
		
        $this->addRightSystem(22, new NexusUltralightRailgun(1, 3, 2, 0, 180));
        $this->addRightSystem(23, new LightRailGun(2, 6, 3, 0, 120));
        $this->addRightSystem(24, new Thruster(2, 13, 0, 3, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure(3, 32));
        $this->addAftSystem(26, new Structure(3, 30));
        $this->addLeftSystem(27, new Structure(3, 34));
        $this->addRightSystem(28, new Structure(3, 34));
        $this->addPrimarySystem(30, new Structure(3, 30));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					12 => "Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					6 => "Ultralight Railgun",
					11 => "Cargo Bay",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Cargo Bay",
					11 => "Ultralight Railgun",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					8 => "Light Railgun",
					10 => "Ultralight Railgun",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					8 => "Light Railgun",
					10 => "Ultralight Railgun",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>

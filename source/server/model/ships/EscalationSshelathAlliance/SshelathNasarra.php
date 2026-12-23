<?php declare(strict_types=1);
class SshelathNasarra extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 525;
	$this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathNasarra";
        $this->imagePath = "img/ships/EscalationWars/SshelathNasarra.png";
        $this->shipClass = "Nasarra Attack Cruiser";
        $this->shipSizeClass = 3;
		$this->canvasSize = 160; //img has 200px per side
		$this->unofficial = true;

        $this->fighters = array("light"=>6);

		$this->isd = 1967;
        
        $this->forwardDefense = 14;
        $this->sideDefense = 16;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 10;
        
        $this->addPrimarySystem(0, new Reactor(4, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 14, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 13, 3, 6));
        $this->addPrimarySystem(3, new Engine(4, 16, 0, 9, 4));
		$this->addPrimarySystem(4, new Hangar(3, 7, 6));
		
        $this->addFrontSystem(5, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
		$this->addFrontSystem(8, new EWEMTorpedo(3, 6, 5, 300, 60));
		$this->addFrontSystem(9, new LaserCutter(3, 6, 4, 300, 60));
		$this->addFrontSystem(10, new LaserCutter(3, 6, 4, 300, 60));

        $this->addAftSystem(11, new Thruster(3, 20, 0, 4, 2));
        $this->addAftSystem(12, new Thruster(3, 20, 0, 4, 2));
        $this->addAftSystem(13, new Thruster(3, 20, 0, 4, 2));

        $this->addLeftSystem(14, new EWEMTorpedo(3, 6, 5, 240, 360));
		$this->addLeftSystem(15, new LaserCutter(3, 6, 4, 240, 360));
		$this->addLeftSystem(16, new LaserCutter(3, 6, 4, 240, 360));
        $this->addLeftSystem(17, new Thruster(3, 15, 0, 5, 3));

        $this->addRightSystem(18, new EWEMTorpedo(3, 6, 5, 0, 120));
		$this->addRightSystem(19, new LaserCutter(3, 6, 4, 0, 120));
		$this->addRightSystem(20, new LaserCutter(3, 6, 4, 0, 120));
        $this->addRightSystem(21, new Thruster(3, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure(4, 36));
        $this->addAftSystem(23, new Structure(4, 36));
        $this->addLeftSystem(24, new Structure(4, 36));
        $this->addRightSystem(25, new Structure(4, 36));
        $this->addPrimarySystem(27, new Structure(4, 40));
		
		$this->hitChart = array(
			0=> array(
					10 => "Structure",
					13 => "Scanner",
					15 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					7 => "EM Torpedo",
					10 => "Laser Cutter",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					9 => "Thruster",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "EM Torpedo",
					10 => "Laser Cutter",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "EM Torpedo",
					10 => "Laser Cutter",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>

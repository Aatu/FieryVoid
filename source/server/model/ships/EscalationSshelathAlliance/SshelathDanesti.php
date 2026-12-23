<?php declare(strict_types=1);
class SshelathDanesti extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 900;
	$this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathDanesti";
        $this->imagePath = "img/ships/EscalationWars/SshelathDanesti.png";
        $this->shipClass = "Danesti Battlecruiser";
			$this->limited = 10;
        $this->shipSizeClass = 3;
		$this->canvasSize = 170; //img has 200px per side
		$this->unofficial = true;

		$this->isd = 1978;
		$this->fighters = array("normal"=>6);
	
        $this->forwardDefense = 17;
        $this->sideDefense = 17;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(5, 20, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 15, 4, 8));
        $this->addPrimarySystem(3, new Engine(5, 18, 0, 12, 4));
		$this->addPrimarySystem(4, new Hangar(5, 8, 6));
   
        $this->addFrontSystem(5, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(7, new Thruster(3, 8, 0, 3, 1));
        $this->addFrontSystem(8, new LaserCutter(3, 6, 4, 300, 60));
        $this->addFrontSystem(9, new LaserCutter(3, 6, 4, 300, 60));
        $this->addFrontSystem(10, new EWElectronPolarizer(3, 8, 5, 300, 60));
        $this->addFrontSystem(11, new EWElectronPolarizer(3, 8, 5, 300, 60));

        $this->addAftSystem(12, new Thruster(3, 12, 0, 3, 2));
        $this->addAftSystem(13, new Thruster(4, 15, 0, 6, 2));
        $this->addAftSystem(14, new Thruster(3, 12, 0, 3, 2));
		$this->addAftSystem(15, new EWGatlingLaser(2, 7, 4, 90, 270));
		$this->addAftSystem(16, new EWGatlingLaser(2, 7, 4, 90, 270));
		$this->addAftSystem(17, new EWGatlingLaser(2, 7, 4, 90, 270));
		$this->addAftSystem(18, new EWGatlingLaser(2, 7, 4, 90, 270));
		$this->addAftSystem(19, new JumpEngine(4, 15, 5, 32));

		$this->addLeftSystem(20, new EWGatlingLaser(2, 7, 4, 270, 90));
		$this->addLeftSystem(21, new EWGatlingLaser(2, 7, 4, 270, 90));
        $this->addLeftSystem(22, new Thruster(3, 15, 0, 5, 3));

		$this->addRightSystem(23, new EWGatlingLaser(2, 7, 4, 270, 90));
		$this->addRightSystem(24, new EWGatlingLaser(2, 7, 4, 270, 90));
        $this->addRightSystem(25, new Thruster(3, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure(4, 48));
        $this->addAftSystem(27, new Structure(4, 48));
        $this->addLeftSystem(28, new Structure(4, 50));
        $this->addRightSystem(29, new Structure(4, 50));
        $this->addPrimarySystem(31, new Structure(5, 60));
		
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
					7 => "Electron Polarizer",
					9 => "Laser Cutter",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Gatling Laser",
					11 => "Jump Engine",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					8 => "Gatling Laser",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					8 => "Gatling Laser",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>

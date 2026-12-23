<?php declare(strict_types=1);
class SshelathVulshara2018 extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
		$this->pointCost = 900;
		$this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathVulshara2018";
        $this->imagePath = "img/ships/EscalationWars/SshelathVulshara.png";
        $this->shipClass = "Vulshara Heavy Cruiser (refit)";
			$this->variantOf = "Vulshara Heavy Cruiser";
			$this->occurence = "common";		
        $this->shipSizeClass = 3;
		$this->canvasSize = 170; //img has 200px per side
		$this->unofficial = true;

		$this->isd = 2018;
		$this->fighters = array("medium"=>12, "light"=>6);

        $this->forwardDefense = 16;
        $this->sideDefense = 17;
        
        $this->turncost = 1.0;
        $this->turndelaycost = 1.0;
        $this->accelcost = 4;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 0;
        
        $this->addPrimarySystem(0, new Reactor(6, 23, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 18, 5, 8));
        $this->addPrimarySystem(3, new Engine(5, 18, 0, 16, 4));
		$this->addPrimarySystem(4, new Hangar(5, 21, 12));
   
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(3, 10, 0, 3, 1));
        $this->addFrontSystem(7, new EWHvyEMLaser(4, 8, 7, 300, 60));
        $this->addFrontSystem(8, new EWHvyEMLaser(4, 8, 7, 300, 60));
        $this->addFrontSystem(9, new EWDefenseLaser2(1, 2, 1, 180, 60));
        $this->addFrontSystem(10, new EWDefenseLaser2(1, 2, 1, 240, 120));
        $this->addFrontSystem(11, new EWDefenseLaser2(1, 2, 1, 300, 180));

        $this->addAftSystem(12, new Thruster(4, 20, 0, 4, 2));
        $this->addAftSystem(13, new Thruster(4, 20, 0, 4, 2));
        $this->addAftSystem(14, new Thruster(4, 20, 0, 4, 2));
        $this->addAftSystem(15, new Thruster(4, 20, 0, 4, 2));
		$this->addAftSystem(16, new EWGatlingLaser(3, 7, 4, 90, 270));
		$this->addAftSystem(17, new EWGatlingLaser(3, 7, 4, 90, 270));
		$this->addAftSystem(18, new JumpEngine(5, 20, 5, 32));
        $this->addAftSystem(19, new EWEMLaser(4, 6, 5, 180, 300));
        $this->addAftSystem(20, new EWEMLaser(4, 6, 5, 60, 180));

		$this->addLeftSystem(21, new EWGatlingLaser(4, 7, 4, 180, 360));
        $this->addLeftSystem(22, new EWEMTorpedo(4, 6, 5, 240, 360));
        $this->addLeftSystem(23, new LaserCutter(3, 6, 4, 240, 360));
        $this->addLeftSystem(24, new LaserCutter(3, 6, 4, 240, 360));
        $this->addLeftSystem(25, new Thruster(3, 15, 0, 5, 3));

		$this->addRightSystem(26, new EWGatlingLaser(4, 7, 4, 0, 180));
        $this->addRightSystem(27, new EWEMTorpedo(4, 6, 5, 0, 120));
        $this->addRightSystem(28, new LaserCutter(3, 6, 4, 0, 120));
        $this->addRightSystem(29, new LaserCutter(3, 6, 4, 0, 120));
        $this->addRightSystem(30, new Thruster(3, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(31, new Structure(5, 41));
        $this->addAftSystem(32, new Structure(4, 50));
        $this->addLeftSystem(33, new Structure(4, 58));
        $this->addRightSystem(34, new Structure(4, 58));
        $this->addPrimarySystem(36, new Structure(5, 50));
		
		$this->hitChart = array(
			0=> array(
					8 => "Structure",
					11 => "Scanner",
					14 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					3 => "Thruster",
					6 => "Heavy EM Laser",
					8 => "Defense Laser II",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					7 => "Thruster",
					9 => "Jump Engine",
					11 => "EM Laser",
					13 => "Gatling Laser",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					4 => "Thruster",
					6 => "EM Torpedo",
					8 => "Gatling Laser",
					11 => "Laser Cutter",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					4 => "Thruster",
					6 => "EM Torpedo",
					8 => "Gatling Laser",
					11 => "Laser Cutter",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>

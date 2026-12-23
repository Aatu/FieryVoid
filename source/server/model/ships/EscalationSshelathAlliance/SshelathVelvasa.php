<?php declare(strict_types=1);
class SshelathVelvasa extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 700;
	$this->faction = "Escalation Wars Sshel'ath Alliance";
        $this->phpclass = "SshelathVelvasa";
        $this->imagePath = "img/ships/EscalationWars/SshelathVipindra.png";
        $this->shipClass = "Velvasa Heavy Cruiser";
			$this->variantOf = "Vipindra Heavy Cruiser";
			$this->occurence = "rare";		
        $this->shipSizeClass = 3;
		$this->canvasSize = 150; //img has 200px per side
		$this->unofficial = true;

		$this->isd = 1997;
		$this->fighters = array("light"=>18);

	    $this->notes = "Yhabn'l Faction only";
	
        $this->forwardDefense = 15;
        $this->sideDefense = 17;
        
        $this->turncost = 0.66;
        $this->turndelaycost = 1.0;
        $this->accelcost = 3;
        $this->rollcost = 4;
        $this->pivotcost = 3;
        $this->iniativebonus = 1;
        
        $this->addPrimarySystem(0, new Reactor(5, 17, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 15, 4, 7));
        $this->addPrimarySystem(3, new Engine(5, 16, 0, 10, 4));
		$this->addPrimarySystem(4, new Hangar(5, 20, 12));
   
        $this->addFrontSystem(5, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(6, new Thruster(4, 10, 0, 3, 1));
        $this->addFrontSystem(7, new EWEMLaser(4, 6, 5, 300, 60));
        $this->addFrontSystem(8, new EWEMLaser(4, 6, 5, 300, 60));
        $this->addFrontSystem(9, new EWFlakBattery(2, 4, 1, 240, 60));
        $this->addFrontSystem(10, new EWFlakBattery(2, 4, 1, 300, 120));
        $this->addFrontSystem(11, new EWGatlingLaser(2, 7, 4, 240, 60));
        $this->addFrontSystem(12, new EWGatlingLaser(2, 7, 4, 300, 120));

        $this->addAftSystem(13, new Thruster(4, 20, 0, 5, 2));
        $this->addAftSystem(14, new Thruster(4, 20, 0, 5, 2));
		$this->addAftSystem(15, new EWGatlingLaser(3, 7, 4, 90, 270));
		$this->addAftSystem(16, new JumpEngine(4, 15, 5, 36));

		$this->addLeftSystem(17, new EWHeavyGatlingLaser(2, 8, 6, 240, 60));
		$this->addLeftSystem(18, new EWHeavyGatlingLaser(2, 8, 6, 120, 300));
        $this->addLeftSystem(19, new EWEMTorpedo(3, 6, 5, 240, 360));
        $this->addLeftSystem(20, new Thruster(3, 15, 0, 4, 3));

		$this->addRightSystem(21, new EWHeavyGatlingLaser(2, 8, 6, 300, 120));
		$this->addRightSystem(22, new EWHeavyGatlingLaser(2, 8, 6, 60, 240));
        $this->addRightSystem(23, new EWEMTorpedo(3, 6, 5, 0, 120));
        $this->addRightSystem(24, new Thruster(3, 15, 0, 4, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(25, new Structure(4, 48));
        $this->addAftSystem(26, new Structure(4, 45));
        $this->addLeftSystem(27, new Structure(4, 50));
        $this->addRightSystem(28, new Structure(4, 50));
        $this->addPrimarySystem(30, new Structure(5, 44));
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "Scanner",
					14 => "Engine",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					4 => "Thruster",
					7 => "EM Laser",
					10 => "Gatling Laser",
					12 => "Flak Battery",
					18 => "Structure",
					20 => "Primary",
			),
			2=> array(
					6 => "Thruster",
					9 => "Jump Engine",
					10 => "Gatling Laser",
					18 => "Structure",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					7 => "EM Torpedo",
					11 => "Heavy Gatling Laser",
					18 => "Structure",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					7 => "EM Torpedo",
					11 => "Heavy Gatling Laser",
					18 => "Structure",
					20 => "Primary",
			),
		);
    }
}

?>

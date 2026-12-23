<?php declare(strict_types=1);
class MakarHalicin extends BaseShip{
    
    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);
        
	$this->pointCost = 550;
	$this->faction = "Nexus Makar Federation (early)";
        $this->phpclass = "MakarHalicin";
        $this->imagePath = "img/ships/Nexus/makar_halicin2.png";
        $this->shipClass = "Halicin Cruiser";
        $this->shipSizeClass = 3;
		$this->canvasSize = 170; 
		$this->unofficial = true;

		$this->isd = 1936;

		$this->critRollMod += 1;
	    $this->notes = '<br>Unreliable Ship:';
 	    $this->notes .= '<br> - Sensor Fluctuations';
 	    $this->notes .= '<br> - Sluggish';
		$this->notes .= '<br> - Connecting Struts';
// 	    $this->notes .= '<br> - Vulnerable to Criticals';
		$this->enhancementOptionsDisabled[] = 'VULN_CRIT';
		$this->enhancementOptionsDisabled[] = 'SLUGGISH';
		$this->enhancementOptionsDisabled[] = 'IMPR_SENS';
        
        $this->forwardDefense = 17;
        $this->sideDefense = 17;
        
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 4;
        $this->rollcost = 4;
        $this->pivotcost = 4;
        $this->iniativebonus = -7;
        
        $this->addPrimarySystem(0, new Reactor(4, 24, 0, 0));
        $this->addPrimarySystem(1, new CnC(3, 20, 0, 0));
 		$sensors = new Scanner(3, 16, 4, 6);
			$sensors->markSensorFlux();
			$this->addPrimarySystem(2, $sensors);
		$this->addPrimarySystem(3, new Hangar(0, 6, 6));
		
        $this->addFrontSystem(4, new Thruster(2, 12, 0, 2, 1));
        $this->addFrontSystem(5, new Thruster(2, 12, 0, 2, 1));
		$this->addFrontSystem(6, new EWRocketLauncher(2, 4, 1, 270, 90));
		$this->addFrontSystem(7, new EWHeavyRocketLauncher(3, 6, 2, 300, 60));
		$this->addFrontSystem(8, new EWRocketLauncher(2, 4, 1, 270, 90));
        $this->addFrontSystem(9, new ConnectionStrut(3));
        $this->addFrontSystem(10, new Thruster(2, 12, 0, 2, 1));
        $this->addFrontSystem(11, new Thruster(2, 12, 0, 2, 1));

        $this->addAftSystem(12, new Thruster(2, 12, 0, 2, 2));
        $this->addAftSystem(13, new Thruster(2, 12, 0, 2, 2));
        $this->addAftSystem(14, new Engine(4, 16, 0, 8, 4));
		$this->addAftSystem(15, new PlasmaTorch(1, 4, 2, 180, 360));
		$this->addAftSystem(16, new EWRocketLauncher(2, 4, 1, 90, 270));
		$this->addAftSystem(17, new EWHeavyRocketLauncher(3, 6, 2, 120, 240));
		$this->addAftSystem(18, new EWRocketLauncher(2, 4, 1, 90, 270));
		$this->addAftSystem(19, new PlasmaTorch(1, 4, 2, 0, 180));
        $this->addAftSystem(20, new ConnectionStrut(3));
        $this->addAftSystem(21, new Thruster(2, 12, 0, 2, 2));
        $this->addAftSystem(22, new Thruster(2, 12, 0, 2, 2));

		$this->addLeftSystem(23, new NexusDefenseGun(2, 4, 1, 120, 360));
		$this->addLeftSystem(24, new NexusDefenseGun(2, 4, 1, 180, 60));
		$this->addLeftSystem(25, new NexusDefenseGun(2, 4, 1, 180, 60));
		$this->addLeftSystem(26, new EWHeavyRocketLauncher(3, 6, 2, 240, 360));
        $this->addLeftSystem(27, new ConnectionStrut(3));
        $this->addLeftSystem(28, new Thruster(3, 15, 0, 5, 3));

		$this->addRightSystem(29, new NexusDefenseGun(2, 4, 1, 0, 240));
		$this->addRightSystem(30, new NexusDefenseGun(2, 4, 1, 300, 180));
		$this->addRightSystem(31, new NexusDefenseGun(2, 4, 1, 300, 180));
		$this->addRightSystem(32, new EWHeavyRocketLauncher(3, 6, 2, 0, 120));
        $this->addRightSystem(33, new ConnectionStrut(3));
        $this->addRightSystem(34, new Thruster(3, 15, 0, 5, 4));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(35, new Structure(3, 75));
        $this->addAftSystem(36, new Structure(3, 68));
        $this->addLeftSystem(37, new Structure(3, 80));
        $this->addRightSystem(38, new Structure(3, 80));
        $this->addPrimarySystem(40, new Structure(3, 72));
		
		$this->hitChart = array(
			0=> array(
					12 => "Structure",
					15 => "Scanner",
					17 => "Hangar",
					19 => "Reactor",
					20 => "C&C",
			),
			1=> array(
					5 => "Thruster",
					8 => "Heavy Rocket Launcher",
					10 => "Rocket Launcher",
					16 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			2=> array(
					4 => "Thruster",
					6 => "Heavy Rocket Launcher",
					8 => "Rocket Launcher",
					10 => "Plasma Torch",
					12 => "Engine",
					16 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			3=> array(
					5 => "Thruster",
					8 => "Heavy Rocket Launcher",
					10 => "Defense Gun",
					16 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
			4=> array(
					5 => "Thruster",
					8 => "Heavy Rocket Launcher",
					10 => "Defense Gun",
					16 => "Structure",
					18 => "Connection Strut",
					20 => "Primary",
			),
		);
    }
}

?>

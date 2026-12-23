<?php declare(strict_types=1);
class HighguardB2003 extends OSAT
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 150;
		//$this->faction = "Orieni Imperium (defenses)";
        $this->faction = "Orieni Imperium";	
		$this->phpclass = "HighguardB2003";
		$this->shipClass = "Highguard-B Orbital Satellite (2003)";
		$this->imagePath = "img/ships/OrieniHighguardOSAT.png";
		$this->canvasSize = 80;
		$this->isd = 2003;
        $this->variantOf = "Highguard-B Orbital Satellite";		

		$this->forwardDefense = 9;
		$this->sideDefense = 9;
		
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->accelcost = 0;
		$this->rollcost = 0;
		$this->pivotcost = 0;
		$this->iniativebonus = 12 *5;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));		
		$this->addPrimarySystem(1, new Reactor(4, 6, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 4, 2, 4));
		$this->addAftSystem(3, new Thruster(4, 4, 0, 0, 2));
		$this->addFrontSystem(4, new HeavyLaserLance(4, 6, 0, 270, 90));
		$this->addFrontSystem(5, new HeavyLaserLance(4, 6, 0, 270, 90));
		$this->addFrontSystem(6, new OrieniGatlingRG(1, 4, 1, 180, 360));
		$this->addFrontSystem(7, new OrieniGatlingRG(1, 4, 1, 0, 180));

		//0:primary, 1:front, 2:rear, 3:left, 4:right;

		$this->addPrimarySystem(9, new Structure(4, 20));

		//Block some enhancements for OSAT units when bought
		Enhancements::nonstandardEnhancementSet($this, 'OSAT');

			$this->hitChart = array(
                0=> array(
                        9 => "Structure",
                        11 => "2:Thruster",
						14 => "1:Heavy Laser Lance",
						16 => "1:Gatling Railgun",
						18 => "Scanner",
                        20 => "Reactor",
                ),
        );

	}

}

?>
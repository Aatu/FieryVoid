<?php declare(strict_types=1);
class HyachTakaltiKam extends OSAT
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 250;
		$this->faction = "Hyach Gerontocracy";
		$this->phpclass = "HyachTakaltiKam";
		$this->shipClass = "Takalti Kam OSAT";
		$this->imagePath = "img/ships/HyachTakaltiKamOSAT.png";
		$this->canvasSize = 100;
		$this->isd = 2212;

		$this->forwardDefense = 10;
		$this->sideDefense = 10;
		
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->accelcost = 0;
		$this->rollcost = 0;
		$this->pivotcost = 0;
		$this->iniativebonus = 60;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));		
		$this->addPrimarySystem(1, new Reactor(4, 9, 0, 0));
		$sensors = new Scanner(4, 9, 2, 7);
			$sensors->markHyach();
			$this->addPrimarySystem(2, $sensors); 
		$this->addAftSystem(3, new Thruster(4, 6, 0, 0, 2));
		$this->addAftSystem(4, new Maser(3, 6, 3, 180, 360));
		$this->addFrontSystem(5, new BlastLaser(4, 10, 5, 270, 90));
		$this->addFrontSystem(6, new Interdictor(2, 4, 1, 0, 360));
		$this->addFrontSystem(7, new BlastLaser(4, 10, 5, 270, 90));
		$this->addAftSystem(8, new Maser(3, 6, 3, 0, 180));

		//0:primary, 1:front, 2:rear, 3:left, 4:right;

		$this->addPrimarySystem(10, new Structure(5, 35));

		//Block some enhancements for OSAT units when bought
		Enhancements::nonstandardEnhancementSet($this, 'OSAT');

			$this->hitChart = array(
                0=> array(
					9 => "Structure",
                    11 => "2:Thruster",
					13 => "1:Blast Laser",
					15 => "2:Maser",
					17 => "Scanner",
                    19 => "Reactor",
					20 => "1:Interdictor",
                ),						
       		);

	}

}

?>
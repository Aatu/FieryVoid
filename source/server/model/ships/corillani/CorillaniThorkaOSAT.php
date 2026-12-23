<?php declare(strict_types=1);
class CorillaniThorkaOSAT extends OSAT
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 225;
		$this->faction = "Corillani Theocracy";
		$this->phpclass = "CorillaniThorkaOSAT";
		$this->shipClass = "Thor'ka Orbital Satellite";
		$this->imagePath = "img/ships/CorillaniThorka.png";	
		$this->canvasSize = 80;
		$this->isd = 2223;
		$this->notes = 'The Corillani have access to Pakmara OSATs';		

		$this->forwardDefense = 11;
		$this->sideDefense = 11;
		
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->accelcost = 0;
		$this->rollcost = 0;
		$this->pivotcost = 0;
		$this->iniativebonus = 10 *5;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));		
		$this->addPrimarySystem(1, new Reactor(5, 9, 0, 2));
		$this->addPrimarySystem(2, new Scanner(4, 7, 2, 5));
		$this->addAftSystem(3, new Thruster(4, 6, 0, 0, 2));
		$this->addFrontSystem(4, new RangedFuser(4, 12, 12, 300, 60));
		$this->addFrontSystem(5, new MediumPlasma(3, 5, 3, 270, 90));
		$this->addFrontSystem(6, new MediumPlasma(3, 5, 3, 270, 90));
		$this->addAftSystem(7, new PakmaraPlasmaWeb(2, 4, 2, 0, 180));
		$this->addAftSystem(8, new PakmaraPlasmaWeb(2, 4, 2, 180, 360));		


		//0:primary, 1:front, 2:rear, 3:left, 4:right;

		$this->addPrimarySystem(10, new Structure(5, 30));

		//Block some enhancements for OSAT units when bought
		Enhancements::nonstandardEnhancementSet($this, 'OSAT');

			$this->hitChart = array(
                0=> array(
                        9 => "Structure",
                        11 => "2:Thruster",
						12 => "1:Ranged Fuser",
						14 => "1:Medium Plasma Cannon",
						16 => "2:Plasma Web",
						18 => "Scanner",
                        20 => "Reactor",
                ),
        );

	}

}

?>

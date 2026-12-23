<?php declare(strict_types=1);
class Hemsar extends OSAT
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 125;
		$this->faction = "Descari Committees";
		$this->phpclass = "Hemsar";
		$this->shipClass = "Hemsar Orbital Satellite";
		$this->imagePath = "img/ships/DescariHemsar.png";
		$this->canvasSize = 80;
		$this->isd = 2228;

		$this->forwardDefense = 10;
		$this->sideDefense = 10;
		
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->accelcost = 0;
		$this->rollcost = 0;
		$this->pivotcost = 0;
		$this->iniativebonus = 12 *5;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));		
		$this->addPrimarySystem(1, new Reactor(4, 7, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 7, 2, 4));
		$this->addAftSystem(3, new Thruster(3, 6, 0, 0, 2));
		$this->addFrontSystem(4, new DualPlasmaCannon(3, 0, 0, 270, 90));
		$this->addFrontSystem(5, new LightPlasma(3, 4, 2, 270, 90));
		$this->addFrontSystem(6, new LightPlasma(3, 4, 2, 270, 90));
		$this->addFrontSystem(7, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addFrontSystem(8, new LightParticleBeamShip(2, 2, 1, 0, 180));

		//0:primary, 1:front, 2:rear, 3:left, 4:right;

		$this->addPrimarySystem(10, new Structure(4, 25));

		//Block some enhancements for OSAT units when bought
		Enhancements::nonstandardEnhancementSet($this, 'OSAT');

			$this->hitChart = array(
                0=> array(
                        8 => "Structure",
                        10 => "2:Thruster",
						12 => "1:Dual Plasma Cannon",
						14 => "1:Light Plasma Cannon",
						16 => "1:Light Particle Beam",
						18 => "Scanner",
                        20 => "Reactor",
                ),
        );

	}

}

?>

<?php declare(strict_types=1);
class TorataTumalOSAT extends OSAT
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 200;
		$this->faction = "Torata Regency";
		$this->phpclass = "TorataTumalOSAT";
		$this->shipClass = "Tumal Orbital Satellite";
		$this->imagePath = "img/ships/TorataTumal.png";
		$this->canvasSize = 80;
		$this->isd = 2240;

		$this->forwardDefense = 10;
		$this->sideDefense = 10;
		
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->accelcost = 0;
		$this->rollcost = 0;
		$this->pivotcost = 0;
		$this->iniativebonus = 12 *5;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));		
		$this->addPrimarySystem(1, new Reactor(4, 8, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 7, 2, 5));
		$this->addAftSystem(3, new Thruster(4, 6, 0, 0, 2));
		$this->addFrontSystem(4, new LaserAccelerator(3, 7, 6, 270, 90));
		$this->addFrontSystem(5, new LaserAccelerator(3, 7, 6, 270, 90));
		$this->addFrontSystem(6, new ParticleAccelerator(3, 8, 8, 180, 0));
		$this->addFrontSystem(7, new ParticleAccelerator(3, 8, 8, 0, 180));
		$this->addFrontSystem(8, new LightParticleBeamShip(2, 2, 1, 0, 360));

		//0:primary, 1:front, 2:rear, 3:left, 4:right;

		$this->addPrimarySystem(10, new Structure(4, 30));

		//Block some enhancements for OSAT units when bought
		Enhancements::nonstandardEnhancementSet($this, 'OSAT');
		
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "2:Thruster",
					13 => "1:Laser Accelerator",
					15 => "1:Particle Accelerator",
					16 => "1:Light Particle Beam",
					18 => "Scanner",
					20 => "Reactor",
			),
		);
		
	}
}

?>

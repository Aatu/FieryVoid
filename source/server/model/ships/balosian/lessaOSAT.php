<?php declare(strict_types=1);
class LessaOSAT extends OSAT
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 150;
		$this->faction = "Balosian Underdwellers";
		$this->phpclass = "LessaOSAT";
		$this->shipClass = "Lessa Orbital Satellite";
		$this->imagePath = "img/ships/Lessa.png";
		$this->canvasSize = 200;
		$this->isd = 2237;

		$this->forwardDefense = 10;
		$this->sideDefense = 10;
		
		$this->turncost = 0;
		$this->turndelaycost = 0;
		$this->accelcost = 0;
		$this->rollcost = 0;
		$this->pivotcost = 0;
		$this->iniativebonus = 12 *5;

        $this->addPrimarySystem(0, new OSATCnC(0, 1, 0, 0));		
		$this->addPrimarySystem(1, new Reactor(4, 6, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 6, 3, 5));
		$this->addAftSystem(3, new Thruster(4, 6, 0, 0, 2));
		$this->addFrontSystem(4, new IonCannon(4, 6, 4, 270, 90));
		$this->addFrontSystem(5, new IonCannon(4, 6, 4, 270, 90));
		$this->addFrontSystem(6, new StdParticleBeam(3, 4, 1, 240, 120));
		$this->addFrontSystem(7, new StdParticleBeam(3, 4, 1, 240, 120));

		$this->addPrimarySystem(9, new Structure(4, 36));

		//Block some enhancements for OSAT units when bought
		Enhancements::nonstandardEnhancementSet($this, 'OSAT');
		
		
		
		$this->hitChart = array(
			0=> array(
					9 => "Structure",
					11 => "2:Thruster",
					14 => "1:Ion Cannon",
					16 => "1:Standard Particle Beam",
					18 => "Scanner",
					20 => "Reactor",
			),
		);
	}
}

?>

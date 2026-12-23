<?php declare(strict_types=1);
class Cruscava extends MediumShip
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 375;
		$this->faction = "Descari Committees";
		$this->phpclass = "Cruscava";
		$this->imagePath = "img/ships/DescariCruscava.png";
		$this->shipClass = "Cruscava Escort Frigate";
		$this->canvasSize = 100;
		$this->isd = 2243;
		

		$this->forwardDefense = 12;
		$this->sideDefense = 13;

		$this->turncost = 0.33;
		$this->turndelaycost = 0.5;
		$this->accelcost = 2;
		$this->rollcost = 1;
		$this->pivotcost = 1;
		$this->iniativebonus = 12 *5;

		$this->addPrimarySystem(0, new Reactor(4, 13, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 9, 0, 0));
		$this->addPrimarySystem(2, new Scanner(4, 12, 3, 5));
		$this->addPrimarySystem(3, new Engine(4, 11, 0, 8, 2));
		$this->addPrimarySystem(4, new Hangar(4, 2));	
		$this->addPrimarySystem(5, new Thruster(3, 13, 0, 4, 3));
		$this->addPrimarySystem(6, new Thruster(3, 13, 0, 4, 4));
		$this->addPrimarySystem(7, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addPrimarySystem(8, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addPrimarySystem(9, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addPrimarySystem(10, new LightParticleBeamShip(2, 2, 1, 180, 360));
		$this->addPrimarySystem(11, new LightParticleBeamShip(2, 2, 1, 0, 180));
		$this->addPrimarySystem(12, new LightParticleBeamShip(2, 2, 1, 0, 180));


		$this->addFrontSystem(13, new Thruster(3, 7, 0, 3, 1));
		$this->addFrontSystem(14, new Thruster(3, 7, 0, 3, 1));
		$this->addFrontSystem(15, new LightPlasmaBolter(2, 0, 0, 300, 60));
		$this->addFrontSystem(16, new MediumPlasmaBolter(2, 0, 0, 300, 60));		
		$this->addFrontSystem(17, new LightPlasmaBolter(2, 0, 0, 300, 60));
		
		$this->addAftSystem(18, new Thruster(4, 8, 0, 4, 2));
		$this->addAftSystem(19, new Thruster(4, 8, 0, 4, 2));
	

		$this->addPrimarySystem(21, new Structure(4, 38));


			$this->hitChart = array(
					0=> array(
						8 => "Thruster",
						11 => "Scanner",
						14 => "Engine",
						16 => "Hangar",
						19 => "Reactor",
						20 => "C&C",
					),
					1=> array(
						6 => "Thruster",
						8 => "Light Plasma Bolter",
						10 => "Medium Plasma Bolter",
						12 => "0:Light Particle Beam",
						17 => "Structure",
						20 => "Primary",
					),
					2=> array(
						8 => "Thruster",
						11 => "0:Light Particle Beam",
						17 => "Structure",
						20 => "Primary",
					),
			);
	}
}



?>
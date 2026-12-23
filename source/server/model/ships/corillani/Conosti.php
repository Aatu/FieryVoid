<?php declare(strict_types=1);
class Conosti extends MediumShip
{

	function __construct(int $id, int $userid, string $name,  int $slot)
	{
		parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 300;
		$this->faction = "Corillani Theocracy";
		$this->phpclass = "Conosti";
		$this->imagePath = "img/ships/CorillaniConosti.png";
		$this->shipClass = "Conosti Patrol Frigate";
		$this->canvasSize = 100;
		$this->isd = 2230;
		$this->notes = "Corillani People's Navy (CPN)";
		

		$this->forwardDefense = 11;
		$this->sideDefense = 13;

		$this->turncost = 0.66;
		$this->turndelaycost = 0.66;
		$this->accelcost = 2;
		$this->rollcost = 2;
		$this->pivotcost = 1;
		$this->iniativebonus = 12 *5;

		$this->addPrimarySystem(0, new Reactor(3, 8, 0, 0));
		$this->addPrimarySystem(1, new CnC(4, 9, 0, 0));
		$this->addPrimarySystem(2, new Scanner(3, 8, 3, 5));
		$this->addPrimarySystem(3, new Engine(3, 10, 0, 8, 2));
		$this->addPrimarySystem(4, new Hangar(2, 1, 1));	
		$this->addPrimarySystem(5, new Thruster(3, 3, 0, 2, 3));
		$this->addPrimarySystem(6, new Thruster(3, 3, 0, 2, 3));
		$this->addPrimarySystem(7, new Thruster(3, 3, 0, 2, 4));
		$this->addPrimarySystem(8, new Thruster(3, 3, 0, 2, 4));						


		$this->addFrontSystem(9, new LightParticleCannon(3, 6, 5, 240, 60));
		$this->addFrontSystem(10, new MediumPlasma(3, 5, 3, 270, 90));		
		$this->addFrontSystem(11, new LightParticleCannon(3, 6, 5, 300, 120));
		$this->addFrontSystem(12, new TwinArray(2, 6, 2, 240, 120));
		$this->addFrontSystem(13, new Thruster(3, 5, 0, 3, 1));
		$this->addFrontSystem(14, new Thruster(3, 5, 0, 3, 1));

		
		$this->addAftSystem(15, new Thruster(3, 8, 0, 4, 2));
		$this->addAftSystem(16, new Thruster(3, 8, 0, 4, 2));
	

		$this->addPrimarySystem(18, new Structure(4, 48));


			$this->hitChart = array(
					0=> array(
						8 => "Thruster",
						11 => "Scanner",
						14 => "Engine",
						15 => "Hangar",
						18 => "Reactor",
						20 => "C&C",
					),
					1=> array(
						6 => "Thruster",
						8 => "Light Particle Cannon",
						9 => "Medium Plasma Cannon",
						10 => "Twin Array",
						17 => "Structure",
						20 => "Primary",
					),
					2=> array(
						8 => "Thruster",
						17 => "Structure",
						20 => "Primary",
					),
			);
	}
}



?>
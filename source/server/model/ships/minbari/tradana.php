<?php declare(strict_types=1);
class Tradana extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 575;
		$this->faction = "Minbari Federation";
        $this->phpclass = "Tradana";
        $this->imagePath = "img/ships/tradana.png";
        $this->shipClass = "Tradana Combat Frigate";
        $this->canvasSize = 100;
        $this->gravitic = true;
        $this->occurence = "rare";
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
		$this->iniativebonus = 65;
		$this->isd = 2266;
		$this->variantOf = "Torotha Assault Frigate";
        $this->fighters = array("flyers"=>2);

        $this->addPrimarySystem(0, new Reactor(5, 18, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 4, 9));
        $this->addPrimarySystem(3, new Engine(5, 14, 0, 8, 2));
	$this->addPrimarySystem(4, new Hangar(5, 2, 2));
	$this->addPrimarySystem(5, new GraviticThruster(4, 10, 0, 4, 3));
	$this->addPrimarySystem(6, new GraviticThruster(4, 10, 0, 4, 4));
        $this->addPrimarySystem(7, new Jammer(4, 8, 5));

        $this->addFrontSystem(8, new GraviticThruster(4, 12, 0, 5, 1));
        $this->addFrontSystem(9, new NeutronLaser(3, 10, 6, 240, 360));
        $this->addFrontSystem(10, new NeutronLaser(3, 10, 6, 0, 120));
        $this->addFrontSystem(11, new ElectroPulseGun(2, 6, 3, 240, 360));
        $this->addFrontSystem(12, new ElectroPulseGun(2, 6, 3, 0, 120));
        $this->addFrontSystem(13, new FusionCannon(3, 8, 1, 240, 360));
        $this->addFrontSystem(14, new FusionCannon(3, 8, 1, 0, 120));

        $this->addAftSystem(15, new GraviticThruster(4, 21, 0, 8, 2));
        $this->addAftSystem(16, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(17, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(18, new ElectroPulseGun(2, 6, 3, 120, 240));

        $this->addPrimarySystem(20, new Structure( 6, 60));
		
				$this->hitChart = array(
            0=> array(
					8 => "Thruster",
                    10 => "Jammer",
					12 => "Scanner",
                    14 => "Engine",
                    16 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    6 => "Thruster",
					9 => "Neutron Laser",
					11 => "Fusion Cannon",
					13 => "Electro-Pulse Gun",
                    17 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					7 => "Electro-Pulse Gun",
                    10 => "Fusion Cannon",
                    17 => "Structure",
                    20 => "Primary",
            ),
        );
    }

}
?>

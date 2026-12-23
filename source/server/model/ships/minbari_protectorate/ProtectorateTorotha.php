<?php declare(strict_types=1);
class ProtectorateTorotha extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 495;
		$this->faction = "Minbari Protectorate";
        $this->phpclass = "ProtectorateTorotha";
        $this->imagePath = "img/ships/torotha.png";
        $this->shipClass = "Torotha Assault Frigate";
        $this->canvasSize = 100;
        $this->gravitic = true;
        $this->forwardDefense = 15;
        $this->sideDefense = 15;
        $this->turncost = 0.66;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 2;
        $this->pivotcost = 2;
		$this->iniativebonus = 65;
		$this->isd = 2006;
        $this->fighters = array("flyers"=>2);

        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 16, 4, 9));
        $this->addPrimarySystem(3, new Engine(5, 14, 0, 8, 2));
		$this->addPrimarySystem(4, new Hangar(5, 2, 1));
		$this->addPrimarySystem(5, new GraviticThruster(4, 10, 0, 4, 3));
		$this->addPrimarySystem(6, new GraviticThruster(4, 10, 0, 4, 4));

        $this->addFrontSystem(7, new GraviticThruster(4, 12, 0, 5, 1));
        $this->addFrontSystem(8, new FusionCannon(3, 8, 1, 240, 360));
        $this->addFrontSystem(9, new MolecularDisruptor(3, 8, 6, 240, 360));
        $this->addFrontSystem(10, new ElectroPulseGun(2, 6, 3, 300, 60));
        $this->addFrontSystem(11, new MolecularDisruptor(3, 8, 6, 0, 120));
        $this->addFrontSystem(12, new FusionCannon(3, 8, 1, 0, 120));

        $this->addAftSystem(13, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(14, new GraviticThruster(4, 21, 0, 8, 2));
        $this->addAftSystem(15, new FusionCannon(3, 8, 1, 120, 240));

        $this->addPrimarySystem(17, new Structure( 6, 60));
		
		$this->hitChart = array(
            0=> array(
					10 => "Thruster",
					13 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    6 => "Thruster",
					9 => "Molecular Disruptor",
					11 => "Fusion Cannon",
					13 => "Electro-Pulse Gun",
                    17 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    7 => "Thruster",
                    10 => "Fusion Cannon",
                    17 => "Structure",
                    20 => "Primary",
            ),
        );
    }

}
?>

<?php declare(strict_types=1);
class Torotha extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 550;
		$this->faction = "Minbari Federation";
        $this->phpclass = "Torotha";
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
        $this->fighters = array("flyers"=>2); //actually NO room for regular shuttles, and only 2 Assault ones... most unusual for an assault ship!
		//actually SCS lists 'Flyers' (eg. shuttle equivalent), but also shows a pair of Assault Flyers, so I assume they are intended loadout...

        $this->addPrimarySystem(new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(new CnC(6, 16, 0, 0));
        $this->addPrimarySystem(new Scanner(5, 16, 4, 9));
        $this->addPrimarySystem(new Engine(5, 14, 0, 8, 2));
		$this->addPrimarySystem(new Hangar(5, 2, 1));
		$this->addPrimarySystem(new GraviticThruster(4, 10, 0, 4, 3));
		$this->addPrimarySystem(new GraviticThruster(4, 10, 0, 4, 4));
        $this->addPrimarySystem(new Jammer(4, 8, 5));

        $this->addFrontSystem(new GraviticThruster(4, 12, 0, 5, 1));
        $this->addFrontSystem(new MolecularDisruptor(3, 8, 6, 240, 360));
        $this->addFrontSystem(new MolecularDisruptor(3, 8, 6, 0, 120));
        $this->addFrontSystem(new FusionCannon(3, 8, 1, 240, 360));
        $this->addFrontSystem(new FusionCannon(3, 8, 1, 0, 120));
        $this->addFrontSystem(new ElectroPulseGun(2, 6, 3, 300, 60));

        $this->addAftSystem(new GraviticThruster(4, 21, 0, 8, 2));
        $this->addAftSystem(new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(new FusionCannon(3, 8, 1, 120, 240));

        $this->addPrimarySystem(new Structure( 6, 60));
		
		$this->hitChart = array(
            0=> array(
					8 => "Thruster",
                    10 => "Jammer",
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

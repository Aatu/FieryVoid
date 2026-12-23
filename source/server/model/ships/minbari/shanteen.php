<?php declare(strict_types=1);
class Shanteen extends HeavyCombatVessel{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 900;
        $this->faction = "Minbari Federation";
        $this->phpclass = "Shanteen";
        $this->imagePath = "img/ships/tinashi.png";
        $this->shipClass = "Shanteen Patrol Frigate";
        $this->gravitic = true;
        $this->forwardDefense = 14;
        $this->sideDefense = 17;
        $this->turncost = 1.0;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 35;
        $this->isd = 2268;
        $this->unofficial = true;
        $this->variantOf = "Tinashi War Frigate";
        $this->fighters = array("flyers"=>2);

        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 7));
        $this->addPrimarySystem(1, new CnC(6, 24, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 22, 4, 12));
        $this->addPrimarySystem(3, new Engine(6, 20, 0, 10, 3));
        $this->addPrimarySystem(4, new JumpEngine(5, 20, 3, 12));
        $this->addPrimarySystem(5, new Hangar(4, 2));
        $this->addPrimarySystem(6, new GraviticThruster(4, 13, 0, 4, 3));
        $this->addPrimarySystem(7, new GraviticThruster(4, 13, 0, 4, 4));
        $this->addPrimarySystem(8, new Jammer(4, 8, 5));

        $this->addFrontSystem(9, new GraviticThruster(4, 8, 0, 4, 1));
        $this->addFrontSystem(10, new MolecularPulsar(3, 8, 2, 240, 0));
        $this->addFrontSystem(11, new ImprovedNeutronLaser(4, 11, 7, 300, 60));
        $this->addFrontSystem(12, new MolecularPulsar(3, 8, 2, 0, 120));
        $this->addFrontSystem(13, new GraviticThruster(4, 8, 0, 4, 1));

        $this->addAftSystem(14, new FusionCannon(3, 8, 1, 240, 0));
        $this->addAftSystem(15, new MolecularPulsar(3, 8, 2, 240, 0));
        $this->addAftSystem(16, new MolecularPulsar(3, 8, 2, 120, 240));
        $this->addAftSystem(17, new GraviticThruster(4, 35, 0, 10, 2));
        $this->addAftSystem(18, new MolecularPulsar(3, 8, 2, 120, 240));
        $this->addAftSystem(19, new MolecularPulsar(3, 8, 2, 0, 120));
        $this->addAftSystem(20, new FusionCannon(3, 8, 1, 0, 120));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(21, new Structure( 6, 60));
        $this->addAftSystem(22, new Structure( 4, 56));
        $this->addPrimarySystem(24, new Structure( 6, 60));
		
		$this->hitChart = array(
            0=> array(
                    7 => "Structure",
					9 => "Thruster",
                    10 => "Jump Engine",
                    12 => "Jammer",
					14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
					6 => "Improved Neutron Laser",
                    9 => "Molecular Pulsar",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					9 => "Molecular Pulsar",
                    12 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>

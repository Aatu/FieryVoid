<?php declare(strict_types=1);
class ProtectorateTinashi extends HeavyCombatVessel{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 765;
        $this->faction = "Minbari Protectorate";
        $this->phpclass = "ProtectorateTinashi";
        $this->imagePath = "img/ships/tinashi.png";
        $this->shipClass = "Tinashi War Frigate";
        $this->gravitic = true;
        $this->forwardDefense = 14;
        $this->sideDefense = 17;
        $this->turncost = 1.0;
        $this->turndelaycost = 0.66;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 3;
        $this->iniativebonus = 35;
        $this->isd = 2052;
        $this->limited = 10;
        $this->fighters = array("flyers"=>2);

        $this->addPrimarySystem(0, new Reactor(5, 25, 0, 4));
        $this->addPrimarySystem(1, new CnC(6, 24, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 22, 4, 12));
        $this->addPrimarySystem(3, new Engine(6, 20, 0, 10, 3));
        $this->addPrimarySystem(4, new JumpEngine(5, 20, 3, 12));
        $this->addPrimarySystem(5, new Hangar(4, 2, 2));
        $this->addPrimarySystem(6, new GraviticThruster(4, 13, 0, 4, 3));
        $this->addPrimarySystem(7, new GraviticThruster(4, 13, 0, 4, 4));

        $this->addFrontSystem(8, new GraviticThruster(4, 8, 0, 4, 1));
        $this->addFrontSystem(9, new ElectroPulseGun(2, 6, 3, 240, 0));
        $this->addFrontSystem(10, new FusionCannon(3, 8, 1, 240, 0));
        $this->addFrontSystem(11, new NeutronLaser(4, 10, 6, 300, 60));
        $this->addFrontSystem(12, new FusionCannon(3, 8, 1, 0, 120));
        $this->addFrontSystem(13, new ElectroPulseGun(2, 6, 3, 0, 120));
        $this->addFrontSystem(14, new GraviticThruster(4, 8, 0, 4, 1));

        $this->addAftSystem(15, new FusionCannon(3, 8, 1, 240, 0));
        $this->addAftSystem(16, new NeutronLaser(4, 10, 6, 240, 0));
        $this->addAftSystem(17, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(18, new GraviticThruster(4, 35, 0, 10, 2));
        $this->addAftSystem(19, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(20, new NeutronLaser(4, 10, 6, 0, 120));
        $this->addAftSystem(21, new FusionCannon(3, 8, 1, 0, 120));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(22, new Structure( 6, 60));
        $this->addAftSystem(23, new Structure( 4, 56));
        $this->addPrimarySystem(25, new Structure( 6, 60));
		
		$this->hitChart = array(
            0=> array(
                    9 => "Structure",
					11 => "Thruster",
                    12 => "Jump Engine",
					14 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    3 => "Thruster",
					5 => "Neutron Laser",
                    8 => "Fusion Cannon",
                    10 => "Electro-Pulse Gun",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
					9 => "Neutron Laser",
                    12 => "Fusion Cannon",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>

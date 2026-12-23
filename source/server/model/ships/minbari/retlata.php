<?php declare(strict_types=1);
class Retlata extends HeavyCombatVessel{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

        $this->pointCost = 600;
        $this->faction = "Minbari Federation";
        $this->phpclass = "Retlata";
        $this->imagePath = "img/ships/rogata.png";
        $this->shipClass = "Retlata Transport";
        $this->gravitic = true;
        $this->occurence = "common";
        $this->forwardDefense = 17;
        $this->sideDefense = 17;
        $this->turncost = 1.33;
        $this->turndelaycost = 1.33;
        $this->accelcost = 3;
        $this->rollcost = 3;
        $this->pivotcost = 4;
        $this->iniativebonus = 15;
        $this->isd = 2006;
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
        //$this->fighters = array("flyers"=>4);

        $this->addPrimarySystem(0, new FusionCannon(3, 8, 1, 180, 0));
        $this->addPrimarySystem(1, new CargoBay(3, 35));
        $this->addPrimarySystem(2, new Reactor(5, 30, 0, 2));
        $this->addPrimarySystem(3, new CnC(5, 24, 0, 0));
        $this->addPrimarySystem(4, new Scanner(5, 16, 4, 8));
        $this->addPrimarySystem(5, new Engine(5, 28, 0, 14, 3));
        $this->addPrimarySystem(6, new Jammer(4, 8, 5));
        $this->addPrimarySystem(7, new TractorBeam(4, 10, 0, 0));
        $this->addPrimarySystem(8, new Hangar(4, 4, 2));
        $this->addPrimarySystem(9, new GraviticThruster(4, 15, 0, 6, 3));
        $this->addPrimarySystem(10, new GraviticThruster(4, 15, 0, 6, 4));
        $this->addPrimarySystem(11, new CargoBay(3, 35));
        $this->addPrimarySystem(12, new FusionCannon(3, 8, 1, 0, 180));

        $this->addFrontSystem(13, new FusionCannon(3, 8, 1, 240, 0));
        $this->addFrontSystem(14, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(15, new GraviticThruster(4, 20, 0, 8, 1));
        $this->addFrontSystem(16, new ElectroPulseGun(2, 6, 3, 300, 60));
        $this->addFrontSystem(17, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(18, new FusionCannon(3, 8, 1, 0, 120));

        $this->addAftSystem(19, new FusionCannon(3, 8, 1, 300, 60));
        $this->addAftSystem(20, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(21, new CargoBay(3, 20));
        $this->addAftSystem(22, new GraviticThruster(4, 35, 0, 10, 2));
        $this->addAftSystem(23, new CargoBay(3, 20));
        $this->addAftSystem(24, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(25, new FusionCannon(3, 8, 1, 300, 60));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(26, new Structure( 5, 36));
        $this->addAftSystem(27, new Structure( 5, 36));
        $this->addPrimarySystem(29, new Structure( 5, 45));
		
		$this->hitChart = array(
            0=> array(
                    5 => "Structure",
					6 => "Tractor Beam",
					7 => "Fusion Cannon",
					9 => "Cargo Bay",
					11 => "Thruster",
                    13 => "Jammer",
					15 => "Scanner",
                    16 => "Engine",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
                    8 => "Fusion Cannon",
                    10 => "Electro-Pulse Gun",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    8 => "Fusion Cannon",
					12 => "Cargo Bay",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>

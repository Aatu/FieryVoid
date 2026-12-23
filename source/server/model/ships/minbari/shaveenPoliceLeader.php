<?php declare(strict_types=1);
class ShaveenPoliceLeader extends MediumShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 600;
		$this->faction = "Minbari Federation";
        $this->phpclass = "ShaveenPoliceLeader";
        $this->imagePath = "img/ships/shaveen.png";
        $this->shipClass = "Shaveen Police Leader";
        $this->agile = true;
        $this->gravitic = true;
        $this->canvasSize = 100;
        $this->occurence = "uncommon";
        $this->forwardDefense = 11;
        $this->sideDefense = 13;
        $this->turncost = 0.33;
        $this->turndelaycost = 0.33;
        $this->accelcost = 2;
        $this->rollcost = 2;
        $this->pivotcost = 2;
		$this->iniativebonus = 75;
		$this->isd = 2254;
		$this->variantOf = "Shaveen Patrol Cutter";
        $this->fighters = array("flyers"=>1);

        $this->addPrimarySystem(0, new Reactor(4, 13, 0, 0));
        $this->addPrimarySystem(1, new CnC(4, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(4, 13, 3, 9));
        $this->addPrimarySystem(3, new Engine(3, 13, 0, 8, 2));
		$this->addPrimarySystem(4, new Hangar(4, 1, 1));
		$this->addPrimarySystem(5, new GraviticThruster(4, 12, 0, 4, 3));
		$this->addPrimarySystem(6, new GraviticThruster(4, 12, 0, 4, 4));
        $this->addPrimarySystem(7, new Jammer(4, 8, 5));
        $this->addPrimarySystem(8, new TractorBeam(4, 4, 0, 0));

        $this->addFrontSystem(9, new GraviticThruster(4, 12, 0, 6, 1));
        $this->addFrontSystem(10, new FusionCannon(3, 8, 1, 270, 90));
        $this->addFrontSystem(11, new MolecularPulsar(3, 8, 2, 270, 90));
        $this->addFrontSystem(12, new ShockCannon(3, 6, 4, 270, 90));
        $this->addFrontSystem(13, new FusionCannon(3, 8, 1, 270, 90));

        $this->addAftSystem(14, new FusionCannon(3, 8, 1, 180, 0));
        $this->addAftSystem(15, new GraviticThruster(4, 10, 0, 4, 2));
        $this->addAftSystem(16, new GraviticThruster(4, 10, 0, 4, 2));
        $this->addAftSystem(17, new FusionCannon(3, 8, 1, 0, 180));

        $this->addPrimarySystem(19, new Structure( 4, 48));
		
		$this->hitChart = array(
            0=> array(
					11 => "Thruster",
                    13 => "Jammer",
					14 => "Tractor Beam",
					15 => "Scanner",
                    16 => "Reactor",
                    17 => "Hangar",
                    19 => "Engine",
                    20 => "C&C",
            ),
            1=> array(
                    4 => "Thruster",
					5 => "Molecular Pulsar",
					7 => "Fusion Cannon",
					9 => "Shock Cannon",
                    17 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    8 => "Fusion Cannon",
                    17 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>

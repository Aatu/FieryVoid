<?php declare(strict_types=1);
class GreySharlin extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 2100;
		$this->faction = "Minbari Federation";
        $this->phpclass = "GreySharlin";
        $this->imagePath = "img/ships/sharlin.png";
        $this->shipClass = "Grey Sharlin";
        $this->shipSizeClass = 3;
        $this->gravitic = true;
		$this->canvasSize = 280;
        $this->fighters = array("normal"=>24, "flyers"=>4);
        $this->forwardDefense = 15;
        $this->sideDefense = 19;
        $this->turncost = 1.33;
        $this->turndelaycost = 1.0;
        $this->accelcost = 5;
        $this->rollcost = 4;
        $this->pivotcost = 5;
        $this->iniativebonus = 5;
        $this->isd = 2058;
        $this->occurence = "unique";
        $this->variantOf = "Sharlin War Cruiser";
	    $this->isCombatUnit = false; //not a combat unit, it will never be present in a regular battlegroup
	    //this is dedicated transport for Grey Council, and they are not regularly brought into harms way

        // Ship system arguments: armor, health, power req, output
        $this->addPrimarySystem(0, new Reactor(6, 35, 0, 0));
        $this->addPrimarySystem(1, new CnC(7, 30, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 35, 4, 14));
        $this->addPrimarySystem(3, new Engine(6, 31, 0, 15, 4));
        $this->addPrimarySystem(4, new JumpEngine(6, 30, 4, 10));
		$this->addPrimarySystem(5, new Hangar(6, 28, 12));
        $this->addPrimarySystem(6, new Jammer(6, 10, 5));
        $this->addPrimarySystem(7, new TractorBeam(6, 10, 0, 0));

        // weapons arguments: armor, health, power, start arc, end arc
		$this->addFrontSystem(8, new GraviticThruster(5, 12, 0, 5, 1));
        $this->addFrontSystem(9, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(10, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(11, new NeutronLaser(4, 10, 6, 300, 60));
        $this->addFrontSystem(12, new ElectroPulseGun(2, 6, 3, 300, 60));
        $this->addFrontSystem(13, new NeutronLaser(4, 10, 6, 300, 60));
        $this->addFrontSystem(14, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(15, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(16, new GraviticThruster(5, 12, 0, 5, 1));

        $this->addAftSystem(17, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(18, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(19, new NeutronLaser(4, 10, 6, 120, 240));
        $this->addAftSystem(20, new GraviticThruster(5, 56, 0, 15, 2));
        $this->addAftSystem(21, new NeutronLaser(4, 10, 6, 120, 240));
        $this->addAftSystem(22, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(23, new FusionCannon(3, 8, 1, 120, 240));

        $this->addLeftSystem(24, new NeutronLaser(4, 10, 6, 300, 60));
        $this->addLeftSystem(25, new FusionCannon(3, 8, 1, 180, 300));
        $this->addLeftSystem(26, new FusionCannon(3, 8, 1, 180, 300));
        $this->addLeftSystem(27, new FusionCannon(3, 8, 1, 240, 0));
        $this->addLeftSystem(28, new GraviticThruster(5, 16, 0, 7, 3));
        $this->addLeftSystem(29, new FusionCannon(3, 8, 1, 240, 0));
        $this->addLeftSystem(30, new FusionCannon(3, 8, 1, 240, 0));

        $this->addRightSystem(31, new NeutronLaser(4, 10, 6, 300, 60));
		$this->addRightSystem(32, new FusionCannon(3, 8, 1, 60, 180));
        $this->addRightSystem(33, new FusionCannon(3, 8, 1, 60, 180));
        $this->addRightSystem(34, new FusionCannon(3, 8, 1, 0, 120));
        $this->addRightSystem(35, new GraviticThruster(5, 16, 0, 7, 4));
        $this->addRightSystem(36, new FusionCannon(3, 8, 1, 0, 120));
        $this->addRightSystem(37, new FusionCannon(3, 8, 1, 0, 120));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(38, new Structure( 6, 70));
        $this->addAftSystem(39, new Structure( 5, 70));
        $this->addLeftSystem(40, new Structure( 6, 96));
        $this->addRightSystem(41, new Structure( 6, 96));
        $this->addPrimarySystem(43, new Structure( 6, 80));
		
		$this->hitChart = array(
            0=> array(
                    6 => "Structure",
					8 => "Engine",
                    10 => "Jump Engine",
					11 => "Tractor Beam",
					13 => "Jammer",
                    15 => "Scanner",
                    17 => "Hangar",
                    19 => "Reactor",
                    20 => "C&C",
            ),
            1=> array(
                    3 => "Thruster",
                    7 => "Neutron Laser",
                    11 => "Fusion Cannon",
					12 => "Electro-Pulse Gun",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    9 => "Fusion Cannon",
                    12 => "Neutron Laser",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    3 => "Thruster",
                    8 => "Fusion Cannon",
                    12 => "Neutron Laser",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    3 => "Thruster",
                    8 => "Fusion Cannon",
                    12 => "Neutron Laser",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>

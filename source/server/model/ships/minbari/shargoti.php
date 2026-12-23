<?php declare(strict_types=1);
class Shargoti extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

		$this->pointCost = 2500;
		$this->faction = "Minbari Federation";
        $this->phpclass = "Shargoti";
        $this->imagePath = "img/ships/sharlin.png";
        $this->shipClass = "Shargoti Battlecruiser";
        $this->shipSizeClass = 3;
        $this->gravitic = true;
        $this->canvasSize = 310;
        $this->fighters = array("normal"=>24, "flyers"=>6);
        $this->limited = 10;
        $this->forwardDefense = 16;
        $this->sideDefense = 20;
        $this->turncost = 1.5;
        $this->turndelaycost = 1.33;
        $this->accelcost = 6;
        $this->rollcost = 5;
        $this->pivotcost = 5;
        $this->iniativebonus = 5;
		$this->isd = 2112;
        
        // Ship system arguments: armor, health, power req, output
        $this->addPrimarySystem(0, new Reactor(6, 40, 0, 0));
        $this->addPrimarySystem(1, new CnC(7, 36, 0, 0));
        $this->addPrimarySystem(2, new Scanner(6, 33, 4, 13));
        $this->addPrimarySystem(3, new Engine(6, 33, 0, 16, 5));
        $this->addPrimarySystem(4, new JumpEngine(6, 30, 4, 10));
		$this->addPrimarySystem(5, new Hangar(6, 30, 12));
        $this->addPrimarySystem(6, new Jammer(6, 10, 5));
        $this->addPrimarySystem(7, new TractorBeam(6, 10, 0, 0));

        // weapons arguments: armor, health, power, start arc, end arc
        $this->addFrontSystem(8, new FusionCannon(3, 8, 1, 240, 360));
        $this->addFrontSystem(9, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(10, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(11, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(12, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(13, new FusionCannon(3, 8, 1, 300, 60));
        $this->addFrontSystem(14, new FusionCannon(3, 8, 1, 0, 120));
        $this->addFrontSystem(15, new NeutronLaser(4, 10, 6, 300, 60));
        $this->addFrontSystem(16, new NeutronLaser(4, 10, 6, 300, 60));
        $this->addFrontSystem(17, new ElectroPulseGun(2, 6, 3, 300, 60));
        $this->addFrontSystem(18, new ElectroPulseGun(2, 6, 3, 300, 60));
		$this->addFrontSystem(19, new GraviticThruster(4, 14, 0, 5, 1));
        $this->addFrontSystem(20, new GraviticThruster(4, 14, 0, 5, 1));

        $this->addAftSystem(21, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(22, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(23, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(24, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(25, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(26, new FusionCannon(3, 8, 1, 120, 240));
        $this->addAftSystem(27, new NeutronLaser(4, 10, 6, 120, 240));
        $this->addAftSystem(28, new NeutronLaser(4, 10, 6, 120, 240));
        $this->addAftSystem(29, new GraviticThruster(4, 56, 0, 16, 2));

        $this->addLeftSystem(30, new FusionCannon(3, 8, 1, 180, 300));
        $this->addLeftSystem(31, new FusionCannon(3, 8, 1, 180, 300));
        $this->addLeftSystem(32, new FusionCannon(3, 8, 1, 180, 300));
        $this->addLeftSystem(33, new FusionCannon(3, 8, 1, 240, 360));
        $this->addLeftSystem(34, new FusionCannon(3, 8, 1, 240, 360));
        $this->addLeftSystem(35, new GravityNet(4, 8, 5, 240, 360));
        $this->addLeftSystem(36, new NeutronLaser(4, 10, 6, 300, 60));
        $this->addLeftSystem(37, new GraviticThruster(4, 20, 0, 7, 3));

        $this->addRightSystem(38, new FusionCannon(3, 8, 1, 60, 180));
        $this->addRightSystem(39, new FusionCannon(3, 8, 1, 60, 180));
        $this->addRightSystem(40, new FusionCannon(3, 8, 1, 60, 180));
        $this->addRightSystem(41, new FusionCannon(3, 8, 1, 0, 120));
        $this->addRightSystem(42, new FusionCannon(3, 8, 1, 0, 120));
        $this->addRightSystem(43, new GravityNet(4, 8, 5, 0, 120));
        $this->addRightSystem(44, new NeutronLaser(4, 10, 6, 300, 60));
        $this->addRightSystem(45, new GraviticThruster(4, 20, 0, 7, 4));
        
        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(46, new Structure( 6, 80));
        $this->addAftSystem(47, new Structure( 6, 80));
        $this->addLeftSystem(48, new Structure( 6, 108));
        $this->addRightSystem(49, new Structure( 6, 108));
        $this->addPrimarySystem(51, new Structure( 7, 96));
		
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
					13 => "Electro-Pulse Gun",
                    18 => "Structure",
                    20 => "Primary",
            ),
            2=> array(
                    6 => "Thruster",
                    10 => "Fusion Cannon",
                    12 => "Neutron Laser",
                    18 => "Structure",
                    20 => "Primary",
            ),
            3=> array(
                    3 => "Thruster",
                    8 => "Fusion Cannon",
                    11 => "Neutron Laser",
                    12 => "Gravity Net",
                    18 => "Structure",
                    20 => "Primary",
            ),
            4=> array(
                    3 => "Thruster",
                    8 => "Fusion Cannon",
                    11 => "Neutron Laser",
                    12 => "Gravity Net",
                    18 => "Structure",
                    20 => "Primary",
            ),
        );
    }
}
?>

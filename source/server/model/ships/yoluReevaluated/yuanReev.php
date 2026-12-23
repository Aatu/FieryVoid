<?php declare(strict_types=1);
class YuanReev extends BaseShip{

    function __construct(int $id, int $userid, string $name,  int $slot){
        parent::__construct($id, $userid, $name,  $slot);

		$this->unofficial = true;     //official design with unffofficial price change, to get the faction to proper Tier 1 power
        $this->pointCost = 2400;
        $this->faction = "Yolu Confederation (reevaluated)";
        $this->phpclass = "YuanReev";
        $this->imagePath = "img/ships/yuan.png";
        $this->shipClass = "Yuan Dreadnought";
        $this->gravitic = true;
        $this->fighters = array("normal"=>12);
        $this->canvasSize = 280;

        $this->isd = 2100;

        $this->forwardDefense = 18;
        $this->sideDefense = 19;
		$this->limited = 10;
        $this->turncost = 1;
        $this->turndelaycost = 1;
        $this->accelcost = 5;
        $this->rollcost = 4;
        $this->pivotcost = 6;
        $this->iniativebonus = 0;

        $this->addPrimarySystem(0, new Reactor(7, 35, 0, 6));
        $this->addPrimarySystem(1, new CnC(7, 28, 0, 0));
        $this->addPrimarySystem(2, new Scanner(7, 32, 5, 13));
        $this->addPrimarySystem(3, new Engine(7, 30, 0, 16, 6));
        $this->addPrimarySystem(4, new Hangar(6, 16));

        $this->addFrontSystem(5, new JumpEngine(6, 25, 6, 18));
        $this->addFrontSystem(6, new GraviticThruster(5, 28, 0, 10, 1));
        $this->addFrontSystem(7, new FusionCannon(4, 8, 1, 240, 60));
        $this->addFrontSystem(8, new FusionCannon(4, 8, 1, 240, 60));
        $this->addFrontSystem(9, new MolecularFlayer(5, 8, 4, 300, 0));
        $this->addFrontSystem(10, new DestabilizerBeam(5, 10, 8, 300, 60));
        $this->addFrontSystem(11, new MolecularDisruptor(5, 8, 6, 300, 60));
        $this->addFrontSystem(12, new FusionAgitator(5, 10, 4, 300, 60));
        $this->addFrontSystem(13, new FusionAgitator(5, 10, 4, 300, 60));
        $this->addFrontSystem(14, new MolecularDisruptor(5, 8, 6, 300, 60));
        $this->addFrontSystem(15, new DestabilizerBeam(5, 10, 8, 300, 60));
        $this->addFrontSystem(16, new MolecularFlayer(5, 8, 4, 0, 60));
        $this->addFrontSystem(17, new FusionCannon(4, 8, 1, 300, 120));
        $this->addFrontSystem(18, new FusionCannon(4, 8, 1, 300, 120));

        $this->addAftSystem(19, new GraviticThruster(6, 40, 0, 16, 2));
        $this->addAftSystem(20, new FusionCannon(4, 8, 1, 120, 300));
        $this->addAftSystem(21, new FusionCannon(4, 8, 1, 120, 300));
        $this->addAftSystem(22, new MolecularDisruptor(5, 8, 6, 120, 240));
        $this->addAftSystem(23, new MolecularDisruptor(5, 8, 6, 120, 240));
        $this->addAftSystem(24, new FusionCannon(4, 8, 1, 60, 240));
        $this->addAftSystem(25, new FusionCannon(4, 8, 1, 60, 240));

        $this->addLeftSystem(26, new GraviticThruster(5, 25, 0, 8, 3));
        $this->addLeftSystem(27, new FusionCannon(4, 8, 1, 180, 0));
        $this->addLeftSystem(28, new FusionCannon(4, 8, 1, 180, 0));
        $this->addLeftSystem(29, new MolecularFlayer(5, 8, 4, 240, 300));
        $this->addLeftSystem(30, new MolecularDisruptor(4, 8, 6, 240, 360));
        $this->addLeftSystem(31, new FusionAgitator(5, 10, 4, 240, 0));
        $this->addLeftSystem(32, new MolecularDisruptor(4, 8, 6, 180, 300));
        $this->addLeftSystem(33, new FusionAgitator(5, 10, 4, 180, 300));

        $this->addRightSystem(34, new GraviticThruster(5, 25, 0, 8, 4));
        $this->addRightSystem(35, new FusionCannon(4, 8, 1, 0, 180));
        $this->addRightSystem(36, new FusionCannon(4, 8, 1, 0, 180));
        $this->addRightSystem(37, new MolecularFlayer(5, 8, 4, 60, 120));
        $this->addRightSystem(38, new MolecularDisruptor(4, 8, 6, 0, 120));
        $this->addRightSystem(39, new FusionAgitator(5, 10, 4, 0, 120));
        $this->addRightSystem(40, new MolecularDisruptor(4, 8, 6, 60, 180));
        $this->addRightSystem(41, new FusionAgitator(5, 10, 4, 60, 180));

        //0:primary, 1:front, 2:rear, 3:left, 4:right;
        $this->addFrontSystem(42, new Structure( 7, 80));
        $this->addAftSystem(43, new Structure( 6, 80));
        $this->addPrimarySystem(45, new Structure( 7, 90 ));
        $this->addLeftSystem(46, new Structure( 6, 96));
        $this->addRightSystem(47, new Structure( 6, 96 ));

        $this->hitChart = array(
        		0=> array(
        				12 => "Structure",
        				14 => "Scanner",
        				16 => "Engine",
        				17 => "Hangar",
        				19 => "Reactor",
        				20 => "C&C",
        		),
        		1=> array(
        				3 => "Thruster",
        				5 => "Fusion Agitator",
        				6 => "Molecular Flayer",
        				7 => "Fusion Cannon",
        				9 => "Destabilizer Beam",
        				11 => "Molecular Disruptor",
        				13 => "Jump Engine",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		2=> array(
        				6 => "Thruster",
        				8 => "Molecular Disruptor",
        				11 => "Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		3=> array(
        				4 => "Thruster",
        				6 => "Molecular Flayer",
        				8 => "Molecular Disruptor",
        				10 => "Fusion Agitator",
        				12 => "Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        		4=> array(
        				4 => "Thruster",
        				6 => "Molecular Flayer",
        				8 => "Molecular Disruptor",
        				10 => "Fusion Agitator",
        				12 => "Fusion Cannon",
        				18 => "Structure",
        				20 => "Primary",
        		),
        );
    }

}



?>
